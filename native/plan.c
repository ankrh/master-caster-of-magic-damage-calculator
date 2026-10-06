// Plan: the per-cell plan built from BU_AttackTarget's calls, its phase sequence (plan_run), the
// matrix's solve and the card's resolve that run it, and the cell result the JavaScript worker
// reads.
// Part of the engine module; included by native/engine.c, not compiled alone.
// The plan is combat resolution's numeric projection of the attack calls (the JavaScript
// projection is dosClickContext and its helpers, Calculator/combat_phases.js) into the solver's
// own descriptors, so a cell needs one admission/plan call and one solve call, and a cell whose
// solve stops one sample call (native/plan_sample.c). A card click needs one resolve call.

// The published cell result: the admission, each side's remaining HP at the click, a sampled
// cell's RNG seed (native/plan_sample.c) and the two means, terminal or sampled. Its layout is
// declared again by DOS_NATIVE_CELL_RESULT (Calculator/dos_native.js), which compares
// native_cell_result_size on load.
typedef struct {
  ClickAdmission admission;
  int32_t cap[2];
  uint32_t sample_seed;
  double mean[2];
} NativeCellResult;
static NativeCellResult native_cell;
__attribute__((export_name("native_cell_result_ptr")))
int32_t native_cell_result_ptr(void){return (int32_t)(uintptr_t)&native_cell;}
__attribute__((export_name("native_cell_result_size")))
int32_t native_cell_result_size(void){return (int32_t)sizeof native_cell;}

// Random(D10_SIDES)'s faces as numerators over its MOM131_RANDOM_WORDS equiprobable words
// (mom131RandomFaceChance): face f has (MOM131_RANDOM_WORDS-f)/D10_SIDES+1.
// The words of the faces at least `threshold`, or above it when `greater`.
static int random10_words(int threshold,int greater){
  int count=0;
  for(int face=1;face<=D10_SIDES;face++)if(greater?face>threshold:face>=threshold)
    count+=(MOM131_RANDOM_WORDS-face)/D10_SIDES+1;
  return count;
}
// CMB_AttackRoll counts a d10 at least ROLL_TARGET_BASE - to_hit, and always counts its top face
// (dosHitChance).
// PROVENANCE[phaseHitRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:881150149b6fcaddd2698f7b
// ENGINE-CLAIM[phaseHitRoll]
static int hit_words(int to_hit){
  return random10_words(ROLL_TARGET_BASE-to_hit,0)
    +(ROLL_TARGET_BASE-to_hit>D10_SIDES?(MOM131_RANDOM_WORDS-D10_SIDES)/D10_SIDES+1:0);
}
// CMB_DefenseRoll counts a d10 at least ROLL_TARGET_BASE - to_block (dosBlockChance).
// Defense below 1 rolls no dice (131:0x98FA6..0x98FC1).
// PROVENANCE[phaseBlockRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:7cfe6bf43ec5e2a8156d7fa8
// ENGINE-CLAIM[phaseBlockRoll]
static int block_words(int to_block){return random10_words(ROLL_TARGET_BASE-to_block,0);}
// Combat_Resistance_Check fails when the d10 exceeds resistance plus the save modifier
// (dosResistanceFailChance).
// PROVENANCE[phaseResistanceRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:15:0156ae3b61d6f7c5b6a5f25f
// ENGINE-CLAIM[phaseResistanceRoll]
static int fail_words(const ResistanceRoll *roll){
  return roll->reached?random10_words(roll->resistance+roll->save_modifier,1):0;
}
static double words_probability(int words){return (double)words/MOM131_RANDOM_WORDS;}

// A call delivers when it has no exit; its automatic damage overrides its strength
// (dosCallDelivers, dosCallStrength).
static int call_delivers(const AttackCall *c){return c->exit==ATTACK_EXIT_NONE;}
static int call_strength(const AttackCall *c){
  return call_delivers(c)?(c->automatic_damage>=0?c->automatic_damage:c->attack_strength):0;
}
// A Fireball call as an Area step (dosSpellDamageDist's parameters). `enclosing_exit` is the
// exit of the attack that made the call: it books nothing of the spell.
// BU_ProcessAttack's Immolation call writes local_damage before the strength <= 0 exit; the
// per-Figs loop flushes those buckets into damage_types, so that early exit books none of the
// spell damage (131:0x99D6B, 0x99ED4, 0x9A544).
// PROVENANCE[phaseImmolationBooking]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:3f6b0100e33b1503e1504157 | Reference docs/DOS reconstructed/combat.c@span:12:765c61dc39c98e7efba714b8 | Reference docs/DOS reconstructed/combat.c@span:18:ccbd40be96f75abedba14a9a
// ENGINE-CLAIM[phaseImmolationBooking]
static FrontierArea spell_area(const SpellCall *spell,int enclosing_exit){
  int exit=spell->called&&(spell->exit||enclosing_exit);
  return (FrontierArea){
    .strength=exit?0:spell->attack_strength,
    .defense=exit?0:(spell->defense>0?spell->defense:0),
    .invulnerability=spell->invulnerability,.automatic=spell->automatic,.exit=exit,
    .hit=!spell->called||exit?0:words_probability(hit_words(0)),
    .block=!spell->called||exit?0:words_probability(block_words(spell->to_block))};
}

typedef struct {
  int32_t seed[2][10];
  int32_t max_figures[2];
  int32_t ranged,first_strike,haste[2],black_sleep[2];
  int32_t thrown;                // A's thrown or breath call
  int32_t gaze[2];               // each side's gaze call
  int32_t wall_of_fire;
  int32_t fear_active;           // A causes Fear
  double fear;                   // a B figure's chance of failing A's Fear roll
  FrontierArea wall;
  FrontierPhase phase[ATTACK_SLOT_COUNT];
  int32_t delivers[ATTACK_SLOT_COUNT]; // each made call delivers (call_delivers)
  int32_t refused;               // a refused click's plan: its records alone
  int32_t counterattacks;        // B's counterattack call is made
  // The card's flags (CARD_CLICK_*, CARD_SLOT_*) and each side's summon test
  // (native_card_resolve).
  int32_t click_flags,slot_flags[ATTACK_SLOT_COUNT];
  int32_t post_elimination[2];
} NativePlan;
static NativePlan native_plan;
// Whether native_plan is the last pair's admitted plan.
static int32_t native_plan_admitted;

// Gaze kill loops: Stoning (1) for the Stoning and multiple gazes, Death (2) for the multiple and
// Death gazes (dosGazeKillParams).
static int gaze_kill_loops(int type){
  return (type==RAT_STONING_GAZE||type==RAT_MULTIPLE_GAZE?1:0)
    |(type==RAT_MULTIPLE_GAZE||type==RAT_DEATH_GAZE?2:0);
}
static int is_gaze_slot(const AttackTarget *t,int slot){
  return (slot==SLOT_A_SHARED||slot==SLOT_B_SHARED)
    &&t->call[slot].attack_ranged_type>=RAT_STONING_GAZE;
}
static FrontierPhase plan_phase(const AttackTarget *t,int slot,int invulnerability,int blur,
                            int haste,const FrontierHeal *source_heal){
  const AttackCall *c=&t->call[slot];
  int source=ATTACK_SLOTS[slot].source,target=1-source;
  int delivers=call_delivers(c),gaze=is_gaze_slot(t,slot);
  int strength=call_strength(c),doom=gaze&&c->attack_ranged_type==RAT_MULTIPLE_GAZE;
  int hits=t->side[target].record[6];
  FrontierPhase p={0};
  // Conventional damage is rolled inside BU_ProcessAttack's Figs loop (131:0x99F5A..0x9A57E).
  // Automatic damage jumps over the attack rolls, Blur and defense (131:0x9A1E6..0x9A204); the
  // target's Black Sleep sets that flag (131:0x99EBD), which a gaze's `automatic` reads. The gaze
  // kill loops run before the Figs loop and consult no defense (`kill` below).
  // PROVENANCE[specialGazeDefense]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:9:ee1d0f982653e516a3df4f34 | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:22:efa05d08bbd825b91ac3fa5b | Reference docs/DOS reconstructed/combat.c@span:12:094b897d2d91784cc0d1c49b | Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:20:c906572ff36f0d0682bbcc6c
  // ENGINE-CLAIM[specialGazeDefense]
  // An automatic call's base roll consults no defense, so the card shows no defense chain on it
  // (dosNativeRowChains, Calculator/dos_native.js).
  // PROVENANCE[resolveMeleeDoomChain]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
  // ENGINE-CLAIM[resolveMeleeDoomChain]
  p.attack=(FrontierAttack){
    .strength=doom?0:strength,
    .defense=delivers?(c->defense_special>0?c->defense_special:0):0,
    .hp=hits,.invulnerability=invulnerability,.haste=gaze?0:haste,
    .kind=delivers?c->conventional_kind:0,
    .automatic=gaze?t->side[target].black_sleep:delivers&&c->automatic_damage>=0,
    .hit=words_probability(delivers?hit_words(c->to_hit):0),
    .block=words_probability(delivers?block_words(c->defender_to_block):0),
    .blur=words_probability(blur)};
  p.touch=(FrontierTouch){
    .poison_strength=delivers?c->poison_strength:0,
    .poison_kind=delivers&&c->poison.reached?c->conventional_kind:0,
    .poison_fail=words_probability(delivers?fail_words(&c->poison):0),
    .stoning_fail=words_probability(delivers?fail_words(&c->stoning_touch):0),
    .death_fail=words_probability(delivers?fail_words(&c->death_touch):0),
    .dispel_fail=words_probability(delivers?fail_words(&c->dispel_evil):0),
    .destruction_fail=words_probability(delivers?fail_words(&c->destruction):0)};
  p.area_active=c->immolation.called;
  p.area=spell_area(&c->immolation,!delivers);
  int drain=c->life_steal.resistance+c->life_steal.save_modifier;
  int drains=delivers&&c->life_steal.reached&&drain<D10_SIDES;
  p.heal=*source_heal;
  p.heal.eff_res=drains?drain:0;
  p.heal.active=drains;
  // BU_ProcessAttack runs the Stoning and Death Gaze loops over the target's unchanged
  // Cur_Figures; failed saves add hits to local_damage[2] and [0]. Magic Immunity skips both
  // loops; each loop also tests its own immunity. The strength <= 0 exit follows them, before the
  // per-Figs loop can flush local_damage (131:0x99D3F..0x99ED4, 0x9A544), so a call that exits
  // books no kill: its reached roll is placed (the riders below) with no chance of failing.
  // PROVENANCE[phaseGazeBooking]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:11:3f6b0100e33b1503e1504157 | Reference docs/DOS reconstructed/combat.c@span:23:b64f541b20c4ed8453756665 | Reference docs/DOS reconstructed/combat.c@span:24:aca86b95ad5185ec9f42760a | Reference docs/DOS reconstructed/combat.c@span:12:765c61dc39c98e7efba714b8 | Reference docs/DOS reconstructed/combat.c@span:18:ccbd40be96f75abedba14a9a
  // ENGINE-CLAIM[phaseGazeBooking]
  p.kill=(FrontierKill){
    .kill_fail=words_probability(delivers?fail_words(&c->stoning_gaze):0),
    .kill_hp=hits,.kill_kind=DMG_IRREVERSIBLE,
    .death_fail=words_probability(delivers?fail_words(&c->death_gaze):0),
    .doom_strength=doom?strength:0};
  // The riders the call places: its base roll, its Immolation call, a gaze's Stoning kill loop
  // where reached, and the rolls a delivering call reaches, Poison where it rolls (dosTouchParams,
  // dosGazeKillParams, Calculator/combat_phases.js).
  p.riders=1u<<CARD_RIDER_MELEE;
  if(c->immolation.called)p.riders|=1u<<CARD_RIDER_IMMOLATION;
  if(gaze&&c->stoning_gaze.reached)p.riders|=1u<<CARD_RIDER_STONING_GAZE;
  if(delivers){
    if(c->dispel_evil.reached)p.riders|=1u<<CARD_RIDER_DISPEL_EVIL;
    if(c->stoning_touch.reached)p.riders|=1u<<CARD_RIDER_STONING_TOUCH;
    if(c->death_touch.reached)p.riders|=1u<<CARD_RIDER_DEATH_TOUCH;
    if(c->life_steal.reached)
      p.riders|=1u<<CARD_RIDER_LIFE_STEAL|1u<<CARD_RIDER_LIFE_STEAL_HEAL;
    if(c->destruction.reached)p.riders|=1u<<CARD_RIDER_DESTRUCTION;
    if(c->poison.reached&&c->poison_strength>0)p.riders|=1u<<CARD_RIDER_POISON;
  }
  return p;
}
// The card's flags of a made call `c` and its phase `p`: its strength, and which of its rolls can
// fail and which spell it makes.
static int32_t plan_slot_flags(const AttackCall *c,const FrontierPhase *p){
  int32_t flags=CARD_SLOT_MADE;
  if(call_strength(c)>0)flags|=CARD_SLOT_STRENGTH;
  if(p->riders>>CARD_RIDER_POISON&1)flags|=CARD_SLOT_POISON_ROLLS;
  if(p->touch.poison_fail>0)flags|=CARD_SLOT_POISON_FAILS;
  if(p->touch.stoning_fail>0)flags|=CARD_SLOT_STONING_TOUCH_FAILS;
  if(p->touch.death_fail>0)flags|=CARD_SLOT_DEATH_TOUCH_FAILS;
  if(p->touch.dispel_fail>0)flags|=CARD_SLOT_DISPEL_EVIL_FAILS;
  if(p->touch.destruction_fail>0)flags|=CARD_SLOT_DESTRUCTION_FAILS;
  if(p->heal.active)flags|=CARD_SLOT_LIFE_STEAL_DRAINS;
  if(p->area_active)flags|=CARD_SLOT_IMMOLATION;
  return flags;
}

// A new plan of the click records `side` and their units' states, and each side's remaining HP
// at the click into the cell result.
static void plan_seed(NativePlan *plan,const AttackSide side[2]){
  *plan=(NativePlan){0};
  for(int k=0;k<2;k++){
    const AttackSide *s=&side[k];
    for(int i=0;i<7;i++)plan->seed[k][i]=s->record[i];
    int damage=(s->record[0]&255)+(s->record[1]&255)+(s->record[2]&255);
    int cap=s->max_figures*s->record[6]-damage;
    native_cell.cap[k]=cap>0?cap:0;
    plan->max_figures[k]=s->max_figures;
    plan->haste[k]=s->haste;
    plan->black_sleep[k]=s->black_sleep;
  }
}
// Build the plan from the admitted click's BU_AttackTarget calls.
static void plan_build(const NativeUnit *a,const NativeUnit *b,const AttackTarget *t,
                       int ranged){
  NativePlan *plan=&native_plan;
  plan_seed(plan,t->side);
  plan->ranged=ranged;
  const NativeUnit *const unit[2]={a,b};
  // First Strike needs the attacker's flag and no Negate First Strike on the defender
  // (131:0x9969A, 0x996B3).
  // PROVENANCE[resolveFirstStrike]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:33:417d660211acc935e88cba0f
  // ENGINE-CLAIM[resolveFirstStrike]
  plan->first_strike=!ranged&&t->side[0].first_strike&&!t->side[1].negate_first_strike;
  plan->wall_of_fire=t->wall_of_fire.called;
  plan->wall=spell_area(&t->wall_of_fire,0);
  plan->fear_active=t->fear.fears;
  plan->fear=words_probability(fail_words(&t->fear.roll));
  // A unit one of whose calls drains with Life Steal heals its own record (Battle_Unit_Heal).
  int life_steal[2]={0,0};
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++)if(t->made[slot]){
    const AttackCall *c=&t->call[slot];
    if(call_delivers(c)&&c->life_steal.reached)life_steal[ATTACK_SLOTS[slot].source]=1;
  }
  FrontierHeal heal[2]={{0},{0}};
  for(int side=0;side<2;side++)if(life_steal[side]){
    heal[side].max_figures=unit[side]->battle.Max_Figures;
  }
  // Haste repeats the ranged volley after its resource gate (haste_ranged_repeat), repeats the
  // thrown or breath call (a gaze call has none: plan_phase), and repeats both the melee and the
  // counterattack, A's through the First Strike block where A strikes first.
  // PROVENANCE[resolveHaste]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:29:0141d4ddac75745296b8cd29 | Reference docs/DOS reconstructed/combat.c@span:15:a4b4bd5d8020c411ecdd2061 | Reference docs/DOS reconstructed/combat.c@span:14:096d6fd9d6459b1e8f5e50b4 | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
  // ENGINE-CLAIM[resolveHaste]
  int haste[ATTACK_SLOT_COUNT]={t->side[0].haste_ranged_repeat,plan->haste[0],0,
    plan->haste[0]&&!plan->first_strike,plan->haste[1]};
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++){
    int source=ATTACK_SLOTS[slot].source;
    // A call not made is the phase of no strikes; its descriptor still names the target's hits.
    if(!t->made[slot]){plan->phase[slot].attack.hp=t->side[1-source].record[6];continue;}
    // A delivering call's Invulnerability and Blur are the ones its BU_ProcessAttack read.
    const AttackCall *c=&t->call[slot];
    // BU_ProcessAttack subtracts 2 for the target's Invulnerability after a defense roll
    // (131:0x9A2C9; repeated at a figure boundary, 0x9A4BF).
    // PROVENANCE[phaseInvulnerability]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:10:7a62d6a6df99730726b1d29b
    // ENGINE-CLAIM[phaseInvulnerability]
    int invulnerability=call_delivers(c)&&c->invulnerability?INVULNERABILITY_DAMAGE_REDUCTION:0;
    // Blur negates a hit on the top face (mom131RandomFaceChance(10, 10), dosClickContext).
    int blur=call_delivers(c)&&c->blur?random10_words(D10_SIDES,0):0;
    plan->phase[slot]=plan_phase(t,slot,invulnerability,blur,haste[slot],&heal[source]);
    plan->delivers[slot]=call_delivers(&t->call[slot]);
    plan->slot_flags[slot]=plan_slot_flags(c,&plan->phase[slot]);
  }
  plan->counterattacks=t->made[SLOT_B_MELEE];
  plan->click_flags=(plan->first_strike?CARD_CLICK_FIRST_STRIKE:0)
    |(plan->haste[0]?CARD_CLICK_HASTE_A:0)|(plan->haste[1]?CARD_CLICK_HASTE_B:0)
    |(plan->counterattacks?CARD_CLICK_COUNTERATTACKS:0)|(plan->fear_active?CARD_CLICK_FEAR:0)
    |(plan->fear>0?CARD_CLICK_FEAR_FAILS:0)
    |(t->side[0].haste_ranged_repeat?CARD_CLICK_HASTE_RANGED_REPEAT:0);
  // The melee branch dispatches the shared thrown, breath or gaze call on ranged_type >=
  // RAT_THROWN (131:0x99499), independently of melee strength; the thrown phase runs only for a
  // positive-strength call, as BU_ProcessAttack aborts the call at 131:0x99ED4 after its
  // preliminary spell and gaze work.
  // PROVENANCE[resolveThrownAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:71d45ff45a406d63d3b373eb | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveThrownAdmission]
  if(t->made[SLOT_A_SHARED]){
    const AttackCall *c=&t->call[SLOT_A_SHARED];
    int type=c->attack_ranged_type;
    plan->thrown=!ranged&&type>=RAT_THROWN&&type<=RAT_LIGHTNING_BREATH&&call_strength(c)>0
      &&!plan->black_sleep[0];
  }
  for(int side=0;side<2;side++){
    int slot=side?SLOT_B_SHARED:SLOT_A_SHARED;
    if(!t->made[slot])continue;
    const AttackCall *c=&t->call[slot];
    int type=c->attack_ranged_type;
    if(type<RAT_STONING_GAZE)continue;
    int strength=call_delivers(c)?(type==RAT_MULTIPLE_GAZE?c->automatic_damage:c->attack_strength)
      :0;
    plan->gaze[side]=!plan->black_sleep[side]&&(gaze_kill_loops(type)||strength>0);
  }
}

// The matchup of the units packed at `a` and `b` under the context packed at `context`, its
// BU_AttackTarget calls stated in `target` and traced into `trace`. Returns PAIR_ADMITTED for an
// admitted plan, PAIR_REFUSED for a semantic refusal, PAIR_INVALID_INPUT for a pointer that names
// no packed struct or a matchup past the square-pair capacity. A separate status means the solver
// never invents a zero plan.
static int32_t plan_pair(int32_t a,int32_t b,int32_t context,AttackTarget *target,
                         Trace *trace){
  const NativeUnit *unit_a=native_input_at(a,sizeof(NativeUnit));
  const NativeUnit *unit_b=native_input_at(b,sizeof(NativeUnit));
  const NativeContext *ctx=native_input_at(context,sizeof(NativeContext));
  native_cell=(NativeCellResult){0};
  native_plan_admitted=0;
  if(!unit_a||!unit_b||!ctx)return PAIR_INVALID_INPUT;
  if(match_prepared_units(ctx,unit_a,unit_b,&native_cell.admission))return PAIR_INVALID_INPUT;
  if(native_cell.admission.click.status!=CLICK_ATTACK)return PAIR_REFUSED;
  if(BU_AttackTarget(ctx,unit_a,unit_b,&native_cell.admission,target,trace))return PAIR_REFUSED;
  plan_build(unit_a,unit_b,target,native_cell.admission.click.ranged);
  native_plan_admitted=1;
  return PAIR_ADMITTED;
}
// The matrix's pair, untraced.
__attribute__((export_name("native_plan_pair")))
int32_t native_plan_pair(int32_t a,int32_t b,int32_t context){
  AttackTarget target;
  return plan_pair(a,b,context,&target,0);
}

// Runs the step `s` as the phase of kind `kind` (CARD_PHASE_*): on a card run its marginals,
// riders and destroyed probabilities are that phase record's (native/card_sink.c). Where `fear`
// is a Cause Fear record's kind, that record opens before it where `open`, and the step's Fear
// draws fill it.
static SolveStatus plan_phase_run(int kind,const FrontierStep *s,int fear,int open){
  SolveStatus status=SOLVE_OK;
  if(frontier.card&&fear>=0)status=card_fear_phase(fear,open);
  if(!status&&frontier.card)status=card_phase(kind);
  return status?status:frontier_run(s);
}

// The plan's phase sequence, run once over the frontier into its sink: the matrix's terminal means
// into `mean`, or on a `card_run` the card sink's distributions. The plan's numeric fields are the
// only combat input here; the frontier steps retain the exact state and correlation semantics. A
// refused click's plan, and a Black-Sleeping attacker's, has only the terminal pass of its
// records.
static SolveStatus plan_run(const NativePlan *plan,int card_run,double deadline,double mean[2]){
  SolveStatus status=frontier_start(plan->seed,deadline,card_run);
  if(status)return status;
  if(frontier_deadline_hit())return SOLVE_DEADLINE;
  const int32_t *cap=native_cell.cap;
  const FrontierStep direct={.kind=STEP_DIRECT,.cap={cap[0],cap[1]},.mean=mean};
  if(plan->refused||plan->black_sleep[0])return frontier_run(&direct);
  const FrontierFear fear={.active=plan->fear_active&&plan->fear>0,.probability=plan->fear};
  if(plan->ranged){
    status=plan_phase_run(CARD_PHASE_RANGED,&(FrontierStep){.kind=STEP_ATTACK,.source=0,
      .target=1,.phase=&plan->phase[SLOT_A_RANGED]},-1,0);
    return status?status:frontier_run(&direct);
  }
  // The frontier carries the living figures between the opening phases. BU_AttackTarget orders
  // the shared attacker slot, the defender's gaze, Wall of Fire, First Strike, the counterattack,
  // ordinary melee and the Haste repeat.
  // PROVENANCE[resolveOpeningOrder]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:28:376e9a0289423769f1fb8c8b | Reference docs/DOS reconstructed/combat.c@span:37:add4fb7fb38667e01ca404aa | Reference docs/DOS reconstructed/combat.c@span:37:3a494cd686fbb20398f2e96e | Reference docs/DOS reconstructed/combat.c@span:25:b473ea9cda4d3593ef596d62 | Reference docs/DOS reconstructed/combat.c@span:30:238807295293870e8dd465a8 | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
  // ENGINE-CLAIM[resolveOpeningOrder]
  if(plan->thrown&&(status=plan_phase_run(CARD_PHASE_THROWN,&(FrontierStep){.kind=STEP_ATTACK,
      .source=0,.target=1,.phase=&plan->phase[SLOT_A_SHARED]},-1,0)))return status;
  for(int side=0;side<2;side++)if(plan->gaze[side]&&(status=plan_phase_run(
      side?CARD_PHASE_GAZE_B:CARD_PHASE_GAZE_A,&(FrontierStep){
      .kind=STEP_GAZE,.source=side,.target=1-side,
      .phase=&plan->phase[side?SLOT_B_SHARED:SLOT_A_SHARED]},-1,0)))return status;
  // Wall of Fire burns the attacker, applied at once.
  // Check_Wall_Of_Fire_Attack calls Fireball on the attacker, then at once BU_ApplyDamage on its
  // record (131:0x9EE6C, 0x9EE79).
  // PROVENANCE[phaseWallOfFireApply]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:34:bdab6d9787f362772e5e8190
  // ENGINE-CLAIM[phaseWallOfFireApply]
  if(plan->wall_of_fire&&(status=plan_phase_run(CARD_PHASE_WALL_OF_FIRE,&(FrontierStep){
      .kind=STEP_AREA,.target=0,.immediate=1,.area=&plan->wall},-1,0)))return status;
  // The card's Cause Fear records: the First Strike block's draw where a B figure can fail it,
  // which removes A's figures; and the exchange's draws where A's Fear meets a counterattack, or
  // without First Strike where a B figure can fail it (resolveCombat, Calculator/combat.js).
  // The FS step's `mode` is the card's only: whether the block has a Haste repeat.
  if(plan->first_strike){
    FrontierPhase first=plan->phase[SLOT_A_MELEE];
    first.attack.haste=0;
    if((status=plan_phase_run(CARD_PHASE_FIRST_STRIKE,&(FrontierStep){.kind=STEP_FIRST_STRIKE,
        .phase=&first,.fear=&fear,.mode=plan->haste[0]?2:1},CARD_PHASE_FEAR_FIRST_STRIKE,
        plan->fear_active&&plan->fear>0)))return status;
  }
  int exchange_fear=plan->fear_active
    &&(plan->counterattacks||(!plan->first_strike&&plan->fear>0));
  // A click without the counterattack call (a Black-Sleeping defender, BU_AttackTarget) has the
  // zero phase in its slot: no strength, riders, Immolation or Life Steal.
  FrontierPhase strike[2]={plan->phase[SLOT_A_MELEE],plan->phase[SLOT_B_MELEE]};
  int healing=strike[0].heal.active||strike[1].heal.active;
  status=plan_phase_run(CARD_PHASE_EXCHANGE,&(FrontierStep){
    .kind=healing?STEP_HEALING_EXCHANGE:STEP_EXCHANGE,
    .fear=&fear,.strike={&strike[0],&strike[1]},.cap={cap[0],cap[1]},
    .mode=plan->first_strike?(plan->haste[0]?2:1):0,.mean=mean},CARD_PHASE_FEAR_EXCHANGE,
    exchange_fear);
  // The exchange ends the click: its destroyed probabilities are the click's.
  if(!status&&frontier.card)for(int side=0;side<2;side++)
    card.destroyed[CARD_DESTROYED_PHASE+2*(card.phase_count-1)+side]=card.destroyed[side];
  return status;
}
// Solves the last admitted plan; on SOLVE_OK the cell result holds the two means.
__attribute__((export_name("native_plan_solve")))
int32_t native_plan_solve(double deadline){
  double mean[2]={0,0};
  SolveStatus status=plan_run(&native_plan,0,deadline,mean);
  if(status==SOLVE_OK){
    native_cell.mean[0]=mean[0];
    native_cell.mean[1]=mean[1];
  }
  return status;
}

// Battle_Unit_Is_Summoned_Creature, the summon test BU_ApplyDamage makes on a unit left with no
// figure (dosCombatSummonPredicateMatches, Calculator/combat.js): the persistent unit's type
// against SUMMON_PREDICATE_TYPES (131:0x9F0B2..0x9F12C).
// The types are five SPELLDAT unit_type words and Demon's literal 169; their raw records and
// extraction are in Reference docs/DOS reconstructed/G06.R.1.evidence.md, Spell-table words.
// PROVENANCE[dosCombatSummonPredicate]: UNVERIFIED versions=mom_1.31; gap=the predicate's spell-table words have an evidence home but no implementation-span anchor; pointer=Reference docs/DOS reconstructed/G06.R.1.evidence.md#spell-table-words
// ENGINE-CLAIM[dosCombatSummonPredicate]
static int Battle_Unit_Is_Summoned_Creature(const NativeUnit *unit){
  static const int types[SUMMON_PREDICATE_COUNT]=SUMMON_PREDICATE_TYPES;
  for(int i=0;i<SUMMON_PREDICATE_COUNT;i++)if(unit->unit.type==types[i])return 1;
  return 0;
}

// The card click's BU_AttackTarget calls (AttackTarget, declared by DOS_NATIVE_CLICK_STRUCTS in
// Calculator/dos_native.js, which decodes them: dosNativeCardClick). A refused click states its
// sides alone.
static AttackTarget native_card_target;
__attribute__((export_name("native_card_target_ptr")))
int32_t native_card_target_ptr(void){return (int32_t)(uintptr_t)&native_card_target;}
__attribute__((export_name("native_card_target_size")))
int32_t native_card_target_size(void){return (int32_t)sizeof native_card_target;}

// The card click of the units packed at `a` and `b` under the context packed at `context`: the
// pair's admission into the cell result (native_plan_pair), its BU_AttackTarget calls into
// native_card_target, traced into the routine area's trace, and the card result of its plan run
// once into the card sink, exactly, with no deadline (NativeCardResult, native/card_sink.c). A
// refused click's card result is its records'. Returns the pair status; the card result's status
// is the run's, SOLVE_CAPACITY where memory cannot hold the frontier.
__attribute__((export_name("native_card_resolve")))
int32_t native_card_resolve(int32_t a,int32_t b,int32_t context){
  native_card=(NativeCardResult){.status=SOLVE_INVALID_DESCRIPTOR};
  native_card_target=(AttackTarget){0};
  routine_area.trace.count=0;
  int32_t pair=plan_pair(a,b,context,&native_card_target,&routine_area.trace);
  if(pair==PAIR_INVALID_INPUT)return pair;
  if(pair==PAIR_REFUSED){
    AttackSide *side=native_card_target.side;
    side[0]=attack_side(native_input_at(a,sizeof(NativeUnit)),0);
    side[1]=attack_side(native_input_at(b,sizeof(NativeUnit)),0);
    plan_seed(&native_plan,side);
    native_plan.refused=1;
  }
  const NativeUnit *const unit[2]={native_input_at(a,sizeof(NativeUnit)),
    native_input_at(b,sizeof(NativeUnit))};
  // After zeroing Cur_Figures, BU_ApplyDamage tests the summon predicate and writes the
  // persistent unit's wp = 9 (131:0x87536..0x8755B): the card publishes that conditional
  // transition beside its result.
  // PROVENANCE[resolveSummonElimination]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:0d4b88daee0dd6fbaec9dab8
  // ENGINE-CLAIM[resolveSummonElimination]
  for(int side=0;side<2;side++)
    native_plan.post_elimination[side]=Battle_Unit_Is_Summoned_Creature(unit[side]);
  double unused[2]={0,0};
  SolveStatus status=plan_run(&native_plan,1,-1,unused);
  card_publish(status,native_plan.seed,native_plan.max_figures,native_plan.post_elimination,
    native_plan.click_flags,native_plan.slot_flags);
  return pair;
}
