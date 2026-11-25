// Plan: the per-cell plan built from BU_AttackTarget's calls, its phase sequence (plan_run), the
// matrix's solve and the card's resolve that run it, and the cell result the JavaScript worker
// reads.
// Part of the engine module; included by native/engine.c, not compiled alone.
// The plan is combat resolution's numeric projection of the attack calls into the descriptors
// both the exact solve and the sampler (native/sampler.c) read, so a cell needs one
// admission/plan call and one solve call, and a cell whose solve stops one sample call
// (native/plan_sample.c). A card click needs one resolve call.

// The published cell result (NativeCellResult, declared by DOS_NATIVE_CELL_STRUCTS in
// Calculator/dos_abi.js): the admission, each side's remaining HP at the click, a sampled
// cell's RNG seed (native/plan_sample.c) and the two means, terminal or sampled.
static NativeCellResult native_cell;
__attribute__((export_name("native_cell_result_ptr")))
int32_t native_cell_result_ptr(void){return (int32_t)(uintptr_t)&native_cell;}

// Random(faces)'s faces as numerators over its RANDOM_WORDS equiprobable words
// (the word mod faces, plus 1, 0x10022..0x10029; native/engine_constants.h): face f has
// (RANDOM_WORDS-f)/faces+1.
// The words of Random(D10_SIDES)'s faces at least `threshold`, or above it when `greater`.
static int random10_words(int threshold,int greater){
  int count=0;
  for(int face=1;face<=D10_SIDES;face++)if(greater?face>threshold:face>=threshold)
    count+=(RANDOM_WORDS-face)/D10_SIDES+1;
  return count;
}
#if BUILD == COM1
// The words of Random(100)'s faces up to `chance` (com1:0x9A282..0x9A28A).
static int random100_words(int chance){
  int count=0;
  for(int face=1;face<=chance&&face<=COM1_D100_SIDES;face++)
    count+=(RANDOM_WORDS-face)/COM1_D100_SIDES+1;
  return count;
}
#endif
// CMB_AttackRoll counts a d10 at least ROLL_TARGET_BASE - to_hit, and always counts its top face.
// PROVENANCE[phaseHitRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:881150149b6fcaddd2698f7b
// ENGINE-CLAIM[phaseHitRoll]
static int hit_words(int to_hit){
  return random10_words(ROLL_TARGET_BASE-to_hit,0)
    +(ROLL_TARGET_BASE-to_hit>D10_SIDES?(RANDOM_WORDS-D10_SIDES)/D10_SIDES+1:0);
}
// CMB_DefenseRoll counts a d10 at least ROLL_TARGET_BASE - to_block.
// Defense below 1 rolls no dice (131:0x98FA6..0x98FC1).
// PROVENANCE[phaseBlockRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:7cfe6bf43ec5e2a8156d7fa8
// ENGINE-CLAIM[phaseBlockRoll]
static int block_words(int to_block){return random10_words(ROLL_TARGET_BASE-to_block,0);}
// A defense die's block words from CoM 1's sixteenth on, where To Block does not lower the
// threshold (com1:0x9A8CA); in the other builds every die's, `block_words`.
static int block_tail_words(int to_block){
#if BUILD == COM1
  (void)to_block;
  return block_words(0);
#else
  return block_words(to_block);
#endif
}
// Combat_Resistance_Check fails when the d10 exceeds resistance plus the save modifier.
// PROVENANCE[phaseResistanceRoll]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:15:0156ae3b61d6f7c5b6a5f25f
// ENGINE-CLAIM[phaseResistanceRoll]
static int fail_words(const ResistanceRoll *roll){
  return roll->reached?random10_words(roll->resistance+roll->save_modifier,1):0;
}

// A call delivers when it has no exit; its automatic damage overrides its strength.
static int call_delivers(const AttackCall *c){return c->exit==ATTACK_EXIT_NONE;}
static int call_strength(const AttackCall *c){
  return call_delivers(c)?(c->automatic_damage>=0?c->automatic_damage:c->attack_strength):0;
}
// A Fireball call as an Area step. `enclosing_exit` is the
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
    .hit=!spell->called||exit?0:hit_words(0),
    .block=!spell->called||exit?0:block_words(spell->to_block),
    .block_tail=!spell->called||exit?0:block_tail_words(spell->to_block)};
}

typedef struct {
  int32_t seed[2][SIDE_WORDS];   // each side's click record, none pending
  int32_t max_figures[2];
  int32_t ranged,first_strike,haste[2],black_sleep[2];
  int32_t thrown;                // A's thrown or breath call
  int32_t gaze[2];               // each side's gaze call
  int32_t wall_of_fire;
  // The Cause Fear checks whose failures come off A's strikes (FEAR_STRIKE) and off B's
  // counterattack (FEAR_COUNTER): whether the check's source causes Fear, a figure's words of
  // failing its roll, and the side whose record figures roll (its target).
  int32_t fear_active[2],fear[2],fear_side[2];
  FrontierArea wall;
  FrontierPhase phase[ATTACK_SLOT_COUNT];
  int32_t delivers[ATTACK_SLOT_COUNT]; // each made call delivers (call_delivers)
  int32_t refused;               // a refused click's plan: its records alone
  int32_t invalid;               // a descriptor holds a value its build cannot take
  int32_t gap;                   // a test the plan states once can differ by row (plan_build)
  int32_t counterattacks;        // B's counterattack call is made
  // The card's flags (CARD_CLICK_*, CARD_SLOT_*).
  int32_t click_flags,slot_flags[ATTACK_SLOT_COUNT];
} NativePlan;
static NativePlan native_plan;
enum { FEAR_STRIKE=0, FEAR_COUNTER=1 };
// Whether native_plan is the last pair's admitted plan.
static int32_t native_plan_admitted;

// Gaze kill loops: Stoning (1) for the Stoning and multiple gazes (131:0x99D73..0x99D7F), Death (2)
// for the multiple and Death gazes (131:0x99E11..0x99E1D).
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
  int strength=call_strength(c);
  int hits=t->side[target].record[REC_HITS];
  FrontierPhase p={0};
  // Conventional damage is rolled inside BU_ProcessAttack's Figs loop (131:0x99F5A..0x9A57E).
  // Automatic damage jumps over the attack rolls, Blur and defense (131:0x9A1E6..0x9A204). A gaze
  // call's flag is set as any other call's: by the attacker's stored Doom, Multiple Gaze's Doom
  // (131:0x99B55..0x99B61) or the target's Black Sleep (131:0x99EBD). The gaze kill loops run
  // before the Figs loop and consult no defense (`kill` below).
  // PROVENANCE[specialGazeDefense]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:9:ee1d0f982653e516a3df4f34 | Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f | Reference docs/DOS reconstructed/combat.c@span:8:4e0df464ad8b118f7ed4ea7f | Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:22:efa05d08bbd825b91ac3fa5b | Reference docs/DOS reconstructed/combat.c@span:12:094b897d2d91784cc0d1c49b | Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:20:c906572ff36f0d0682bbcc6c
  // ENGINE-CLAIM[specialGazeDefense]
  // An automatic call's base roll consults no defense, so the card shows no defense chain on it
  // (dosNativeRowChains, Calculator/dos_card.js).
  // PROVENANCE[resolveMeleeDoomChain]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:f6697023a16d91f1f637a58f
  // ENGINE-CLAIM[resolveMeleeDoomChain]
  p.attack=(FrontierAttack){
    .strength=strength,
    .defense=delivers?(c->defense_special>0?c->defense_special:0):0,
    .invulnerability=invulnerability,.haste=gaze?0:haste,
    .kind=delivers?c->conventional_kind:0,
    .automatic=delivers&&c->automatic_damage>=0,
    .hit=delivers?hit_words(c->to_hit):0,
    .block=delivers?block_words(c->defender_to_block):0,
    .blur=blur,
    .block_tail=delivers?block_tail_words(c->defender_to_block):0,
#if BUILD == COM1
    // Destruction's floor needs a defense below 80 (com1:0x9985B..0x99866).
    .floor=delivers&&(c->attack_flags&ATT_DESTRUCTION)
      &&c->defense_special<COM1_DESTRUCTION_FLOOR_GATE,
#endif
  };
  p.touch=(FrontierTouch){
    .poison_strength=delivers?c->poison_strength:0,
    .poison_kind=delivers&&c->poison.reached?c->conventional_kind:0,
    .poison_fail=delivers?fail_words(&c->poison):0,
    .stoning_fail=delivers?fail_words(&c->stoning_touch):0,
    .death_fail=delivers?fail_words(&c->death_touch):0,
    .dispel_fail=delivers?fail_words(&c->dispel_evil):0,
    .destruction_fail=delivers?fail_words(&c->destruction):0,
#if BUILD == COM1
    .destruction_damage=COM1_DESTRUCTION_DAMAGE,                               // com1:0x9A1E0
#endif
  };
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
    .kill_fail=delivers?fail_words(&c->stoning_gaze):0,
    .kill_hp=hits,.kill_kind=DMG_IRREVERSIBLE,
    .death_fail=delivers?fail_words(&c->death_gaze):0};
  // The riders the call places: its base roll, its Immolation call, a gaze's kill loops where
  // reached, and the rolls a delivering call reaches, Poison where it rolls; each roll's riders
  // are ATTACK_ROLL_RIDERS'.
  p.riders=1u<<CARD_RIDER_MELEE;
  if(c->immolation.called)p.riders|=1u<<CARD_RIDER_IMMOLATION;
  if(gaze){
    if(c->stoning_gaze.reached)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_STONING_GAZE];
    if(c->death_gaze.reached)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_DEATH_GAZE];
  }
  if(delivers){
    if(c->dispel_evil.reached)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_DISPEL_EVIL];
    if(c->stoning_touch.reached)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_STONING_TOUCH];
    if(c->death_touch.reached)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_DEATH_TOUCH];
    if(c->life_steal.reached)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_LIFE_STEAL];
    if(c->destruction.reached)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_DESTRUCTION];
    if(c->poison.reached&&c->poison_strength>0)p.riders|=ATTACK_ROLL_RIDERS[ATTACK_ROLL_POISON];
  }
  return p;
}
// The card's flags of a made call `c`: whether its strength is positive.
static int32_t plan_slot_flags(const AttackCall *c){
  return call_strength(c)>0?CARD_SLOT_STRENGTH:0;
}

// A new plan of the click records `side` and their units' states, and each side's remaining HP
// at the click into the cell result.
static void plan_seed(NativePlan *plan,const AttackSide side[2]){
  *plan=(NativePlan){0};
  for(int k=0;k<2;k++){
    const AttackSide *s=&side[k];
    for(int i=0;i<REC_WORDS;i++)plan->seed[k][i]=s->record[i];
#if BUILD == COM1
    // CoM 1's total is the one the figures state (battle_damage, native/prepare.c): a return
    // restores figures and leaves the damage kinds as the unit died with them.
    int damage=(int)((s->max_figures-s->record[REC_CUR_FIGURES])*s->record[REC_HITS]
      +s->record[REC_FRONT_FIGURE_DAMAGE]);
#else
    int damage=(s->record[REC_DAMAGE+DMG_REGULAR]&255)+(s->record[REC_DAMAGE+DMG_UNDEATH]&255)
      +(s->record[REC_DAMAGE+DMG_IRREVERSIBLE]&255);
#endif
    int cap=s->max_figures*s->record[REC_HITS]-damage;
    native_cell.cap[k]=cap>0?cap:0;
    plan->max_figures[k]=s->max_figures;
    plan->haste[k]=s->haste;
    plan->black_sleep[k]=s->black_sleep;
  }
}
#if BUILD == COM1
// Whether the Life Steal heals of B's gaze call `c` (com1:0x99635) can change CoM 1's First
// Strike test of B's record `br`, (int8)((int8)hits - (int8)front_figure_damage) < 25
// (com1:0x9969C..0x996B2), for a B of `max_figures` figures. The call heals B once per figure of
// its Figs loop, at most the record's Cur_Figures (com1:0x995CA..0x9961A), by the margin
// Combat_Resistance_Check returns, Random(10) less the drain resistance, at most 10 less it
// (com1:0x98FF1..0x99001, Battle_Unit_Heal at 0x9A196): `total` bounds the healing. Each
// Battle_Unit_Heal(B, h, 1) (combat.c; com1:0x7FCC2..0x7FF3D) moves R = hits - front_figure_damage
// as follows, given 0 <= Extra_Hits' signed byte <= COM1_EXTRA_HITS_CAP and front_figure_damage
// >= 0, which its stores keep:
// - h <= front_figure_damage: front_figure_damage falls by h and hits is unchanged (0x7FD99), so
//   R rises by h;
// - otherwise front_figure_damage is cleared (0x7FDEC) and figures are restored while
//   Cur_Figures < Max_Figures (0x7FE00). Where they leave a remainder of at least 0, it is
//   front_figure_damage, at most hits (0x7FE68), and its low-byte clear (0x7FE5B) leaves no
//   Extra_Hits for hits <= 255: R falls to between 0 and hits. Where the excess outlasts the
//   figures, Extra_Hits rises by it divided by the figures, capped at COM1_EXTRA_HITS_CAP
//   (0x7FEA0..0x7FECA), and hits by the same (0x7FF10): R, now hits, rises by at most h and
//   does not fall.
// So R ends within [R, R + total], or [min(R, 0), R + total] where a heal can restore a figure:
// the healing must exceed front_figure_damage, and a figure must be missing. Where hits + total
// and front_figure_damage fit a signed byte, the test's casts change no value of R, and the
// test's outcome is fixed when the range lies on one side of 25.
static int com1_first_strike_heal_moves(const int32_t *br,int max_figures,const AttackCall *c){
  int drain=c->life_steal.resistance+c->life_steal.save_modifier;
  int64_t per_call=drain<D10_SIDES?D10_SIDES-drain:0;
  int64_t figures=br[REC_CUR_FIGURES]>0?br[REC_CUR_FIGURES]:0;
  int64_t total=figures*per_call;
  if(total==0)return 0;
  int64_t hits=br[REC_HITS],front=br[REC_FRONT_FIGURE_DAMAGE],extra=br[REC_EXTRA_HITS];
  if(hits<1||front<0||front>INT8_MAX||hits+total>INT8_MAX
     ||extra<INT8_MIN||extra>COM1_EXTRA_HITS_CAP)return 1;
  int64_t remaining=hits-front;
  int restores=total>front&&br[REC_CUR_FIGURES]<max_figures;
  int64_t low=restores&&remaining>0?0:remaining,high=remaining+total;
  return !(high<COM1_FIRST_STRIKE_HP_CEILING||low>=COM1_FIRST_STRIKE_HP_CEILING);
}
#endif
// Build the plan from the admitted click's BU_AttackTarget calls.
static void plan_build(const ClickBattle *bt,const AttackTarget *t,int ranged){
  NativePlan *plan=&native_plan;
  plan_seed(plan,t->side);
  plan->ranged=ranged;
  // First Strike needs the attacker's flag and no Negate First Strike on the defender
  // (131:0x9969A, 0x996B3).
  // PROVENANCE[resolveFirstStrike]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:33:417d660211acc935e88cba0f
  // ENGINE-CLAIM[resolveFirstStrike]
  plan->first_strike=!ranged&&t->side[0].first_strike&&!t->side[1].negate_first_strike;
#if BUILD == COM1
  // CoM 1 also needs the defender's (int8)(hits - front_figure_damage) below 25, read from its
  // record after the shared calls (com1:0x9969C..0x996B2): the record at the click, which only B's
  // own gaze call's Life Steal heal changes before the test. Where that heal can change the
  // test's outcome (com1_first_strike_heal_moves), the plan's one test would not hold on every
  // row: the plan is a native gap.
  if(plan->first_strike){
    const int32_t *br=t->side[1].record;
    int8_t remaining=(int8_t)((int8_t)br[REC_HITS]-(int8_t)br[REC_FRONT_FIGURE_DAMAGE]);
    const AttackCall *gaze=&t->call[SLOT_B_SHARED];
    if(t->made[SLOT_B_SHARED]&&call_delivers(gaze)&&gaze->life_steal.reached
        &&com1_first_strike_heal_moves(br,bt->unit[1]->battle.Max_Figures,gaze))plan->gap=1;
    else if(remaining>=COM1_FIRST_STRIKE_HP_CEILING)plan->first_strike=0;
  }
#endif
  plan->wall_of_fire=t->wall_of_fire.called;
  plan->wall=spell_area(&t->wall_of_fire,0);
  // MoM 1.31's one check, A's on B, comes off every melee strike; CP 1.60's B's check on A comes
  // off A's strikes and A's check on B off the counterattack (BU_AttackTarget,
  // native/attack_calls.c).
#if BUILD == MOM131
  const int check[2]={FEAR_A,FEAR_A};
#elif BUILD == CP160 || BUILD == COM1
  const int check[2]={FEAR_B,FEAR_A};
#endif
  for(int k=0;k<2;k++){
    const CauseFear *fear=&t->fear[check[k]];
    plan->fear_active[k]=fear->fears;
    plan->fear[k]=fail_words(&fear->roll);
    plan->fear_side[k]=check[k]==FEAR_A?1:0;
  }
  // A unit one of whose calls drains with Life Steal heals its own record (Battle_Unit_Heal).
  int life_steal[2]={0,0};
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++)if(t->made[slot]){
    const AttackCall *c=&t->call[slot];
    if(call_delivers(c)&&c->life_steal.reached)life_steal[ATTACK_SLOTS[slot].source]=1;
  }
  FrontierHeal heal[2]={{0},{0}};
  for(int side=0;side<2;side++)if(life_steal[side]){
    heal[side].max_figures=bt->unit[side]->battle.Max_Figures;
  }
  // Haste repeats the ranged volley after its resource gate (haste_ranged_repeat), repeats the
  // thrown or breath call (a gaze call has none: plan_phase), and repeats both the melee and the
  // counterattack, A's through the First Strike block where A strikes first. CoM 1's
  // counterattack has no repeat (com1:0x99849).
  // PROVENANCE[resolveHaste]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:29:0141d4ddac75745296b8cd29 | Reference docs/DOS reconstructed/combat.c@span:15:a4b4bd5d8020c411ecdd2061 | Reference docs/DOS reconstructed/combat.c@span:14:096d6fd9d6459b1e8f5e50b4 | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
  // ENGINE-CLAIM[resolveHaste]
#if BUILD == COM1
  const int counter_haste=0;
#else
  const int counter_haste=plan->haste[1];
#endif
  int haste[ATTACK_SLOT_COUNT]={t->side[0].haste_ranged_repeat,plan->haste[0],0,
    plan->haste[0]&&!plan->first_strike,counter_haste};
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++){
    int source=ATTACK_SLOTS[slot].source;
    // A call not made is the phase of no strikes.
    if(!t->made[slot])continue;
    // A delivering call's Invulnerability and Blur are the ones its BU_ProcessAttack read.
    const AttackCall *c=&t->call[slot];
    // BU_ProcessAttack subtracts 2 for the target's Invulnerability after a defense roll
    // (131:0x9A2C9; repeated at a figure boundary, 0x9A4BF).
    // PROVENANCE[phaseInvulnerability]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:10:3044c1148946b222eed83c0b | Reference docs/DOS reconstructed/combat.c@span:10:7a62d6a6df99730726b1d29b
    // ENGINE-CLAIM[phaseInvulnerability]
    int invulnerability=call_delivers(c)&&c->invulnerability?INVULNERABILITY_DAMAGE_REDUCTION:0;
    // Blur negates a hit on one face of Random(D10_SIDES): MoM 1.31's top face (131:0x9A29A),
    // CP 1.60's face 1 (160:0x9A297). CoM 1's call states its chance, which Random(100) at most
    // meets (com1:0x9A288).
#if BUILD == MOM131
    const int blur_face=D10_SIDES;
#elif BUILD == CP160
    const int blur_face=1;
#endif
#if BUILD == COM1
    int blur=call_delivers(c)&&c->blur?random100_words(c->blur):0;
#else
    int blur=call_delivers(c)&&c->blur
      ?random10_words(blur_face,0)-random10_words(blur_face+1,0):0;
#endif
    plan->phase[slot]=plan_phase(t,slot,invulnerability,blur,haste[slot],&heal[source]);
    plan->delivers[slot]=call_delivers(&t->call[slot]);
    plan->slot_flags[slot]=plan_slot_flags(c);
  }
  // The builds' descriptor checks, once for the plan (native/frontier_steps.c).
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++)
    if(!phase_valid(&plan->phase[slot]))plan->invalid=1;
  if(plan->wall_of_fire&&!area_valid(&plan->wall))plan->invalid=1;
  for(int k=0;k<2;k++)if(!words_valid(plan->fear[k]))plan->invalid=1;
  plan->counterattacks=t->made[SLOT_B_MELEE];
  plan->click_flags=(plan->first_strike?CARD_CLICK_FIRST_STRIKE:0)
    |(plan->haste[0]?CARD_CLICK_HASTE_A:0)|(plan->haste[1]?CARD_CLICK_HASTE_B:0)
    |(plan->counterattacks?CARD_CLICK_COUNTERATTACKS:0)
    |(t->side[0].haste_ranged_repeat?CARD_CLICK_HASTE_RANGED_REPEAT:0);
  // The melee branch dispatches the shared thrown, breath or gaze call on ranged_type >=
  // RAT_THROWN (131:0x99499), independently of melee strength. In MoM 1.31 the thrown phase runs
  // only for a positive-strength call, as BU_ProcessAttack aborts the call at 131:0x99ED4 after
  // its preliminary spell and gaze work; CP 1.60 and CoM 1 make no such abort (160:0x99ED2
  // com1:=), so the phase runs for every delivering call.
  // PROVENANCE[resolveThrownAdmission]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:71d45ff45a406d63d3b373eb | Reference docs/DOS reconstructed/combat.c@span:22:55099a577b99cec484ad62e5
  // ENGINE-CLAIM[resolveThrownAdmission]
  if(t->made[SLOT_A_SHARED]){
    const AttackCall *c=&t->call[SLOT_A_SHARED];
    int type=c->attack_ranged_type;
#if BUILD == MOM131
    int strikes=call_strength(c)>0;
#elif BUILD == CP160 || BUILD == COM1
    int strikes=call_delivers(c);
#endif
    plan->thrown=!ranged&&type>=RAT_THROWN&&type<=RAT_LIGHTNING_BREATH&&strikes
      &&!plan->black_sleep[0];
  }
  for(int side=0;side<2;side++){
    int slot=side?SLOT_B_SHARED:SLOT_A_SHARED;
    if(!t->made[slot])continue;
    const AttackCall *c=&t->call[slot];
    int type=c->attack_ranged_type;
    if(type<RAT_STONING_GAZE)continue;
    int strength=call_strength(c);
    plan->gaze[side]=!plan->black_sleep[side]&&(gaze_kill_loops(type)||strength>0);
  }
}

// The matchup of the input region's units at `a` and `b` (native_input_battle) under the context
// packed at `context`, in the battle click_battle makes from them, its BU_AttackTarget calls
// stated in `target` and, where `traced`, traced (native/common/recorder.c); the admission is not.
// Returns PAIR_ADMITTED for an admitted plan, PAIR_REFUSED for a semantic refusal,
// PAIR_INVALID_INPUT for a pointer that names no admitted unit or packed context, or a matchup
// past the square-pair capacity. A separate status means the solver
// never invents a zero plan.
static int32_t plan_pair(int32_t a,int32_t b,int32_t context,AttackTarget *target,int traced){
  trace_begin(0);
  const NativeUnit *unit_a=native_input_unit(a);
  const NativeUnit *unit_b=native_input_unit(b);
  const NativeContext *ctx=native_input_at(context,sizeof(NativeContext));
  native_cell=(NativeCellResult){0};
  native_plan_admitted=0;
  if(!unit_a||!unit_b||!ctx)return PAIR_INVALID_INPUT;
  ClickBattle bt;
  click_battle(&bt,ctx,unit_a,unit_b);
  if(match_prepared_units(&bt,&native_cell.admission))return PAIR_INVALID_INPUT;
  if(native_cell.admission.click.status!=CLICK_ATTACK)return PAIR_REFUSED;
  trace_begin(traced);
  int refused=BU_AttackTarget(&bt,&native_cell.admission,target);
  trace_end();
  if(refused)return PAIR_REFUSED;
  plan_build(&bt,target,native_cell.admission.click.ranged);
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
// riders and destroyed probabilities are that phase record's (native/solver_core/card.c). Where
// `fear` is a Cause Fear record's kind, that record opens before it where `open`, and the step's
// Fear draws fill it.
static SolveStatus plan_phase_run(int kind,const FrontierStep *s,int fear,int open){
  SolveStatus status=SOLVE_OK;
  if(frontier.card&&fear>=0)status=card_fear_phase(fear,open);
  if(!status&&frontier.card)status=card_phase(kind);
  return status?status:frontier_run(s);
}

// The plan's phase sequence, run once over the frontier into its sink: the matrix's means into
// `mean`, or on a `card_run` the card sink's distributions. The plan's numeric fields are the
// only combat input here; the frontier steps retain the exact state and correlation semantics. A
// refused click's plan, and a Black-Sleeping attacker's, has only the terminal pass of its
// records.
static SolveStatus plan_run(const NativePlan *plan,int card_run,double deadline,double mean[2]){
  if(plan->invalid)return SOLVE_INVALID_DESCRIPTOR;
  if(plan->gap)return SOLVE_NATIVE_GAP;
  mean[0]=mean[1]=0;
  SolveStatus status=frontier_start(plan->seed,deadline,card_run);
  if(status)return status;
  if(frontier_deadline_hit())return SOLVE_DEADLINE;
  const int32_t *cap=native_cell.cap;
  // Each side's cap is its remaining HP at the start of the attack, from which its net HP loss is
  // measured (card_final, native/card_sink.c; native/terminal.c): the seed record's remaining HP.
  for(int side=0;side<2;side++){
    int64_t record[SIDE_WORDS],start;
    for(int i=0;i<SIDE_WORDS;i++)record[i]=plan->seed[side][i];
    if(remaining_hp(record,&start))return SOLVE_NATIVE_GAP;
    if(start!=cap[side])return SOLVE_INVALID_DESCRIPTOR;
    if(card_run)card.start_hp[side]=start;
  }
  const FrontierStep direct={.kind=STEP_DIRECT,.cap={cap[0],cap[1]},.mean=mean};
  if(plan->refused||plan->black_sleep[0])return frontier_run(&direct);
  FrontierFear fear[2];
  for(int k=0;k<2;k++)fear[k]=(FrontierFear){.active=plan->fear_active[k]&&plan->fear[k]>0,
    .fail=plan->fear[k],.side=plan->fear_side[k]};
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
  // BU_AttackTarget then returns where the wall left A inactive (131:0x99683  160:0x99683): the
  // steps below make no strike and no Cause Fear check on such a row (attack_target_returned,
  // native/frontier_steps.c), so its records reach the terminal pass as the wall left them.
  // The card's Cause Fear records: the First Strike block's draw where a target figure can fail
  // the check off A's strikes, which removes A's figures; and the exchange's draws where the
  // counterattack's check meets a counterattack, or without First Strike where a target figure can
  // fail the check off A's strikes.
  // The FS step's `mode` is the card's only: whether the block has a Haste repeat.
  if(plan->first_strike){
    FrontierPhase first=plan->phase[SLOT_A_MELEE];
    first.attack.haste=0;
    if((status=plan_phase_run(CARD_PHASE_FIRST_STRIKE,&(FrontierStep){.kind=STEP_FIRST_STRIKE,
        .phase=&first,.fear=&fear[FEAR_STRIKE],.mode=plan->haste[0]?2:1},
        CARD_PHASE_FEAR_FIRST_STRIKE,fear[FEAR_STRIKE].active)))return status;
  }
  int exchange_fear=(plan->fear_active[FEAR_COUNTER]&&plan->counterattacks)
    ||(!plan->first_strike&&fear[FEAR_STRIKE].active);
  // The exchange: the counterattack, then A's melee and its Haste repeat (native/terminal.c). A
  // click without the counterattack call (a Black-Sleeping defender, BU_AttackTarget) has the zero
  // phase in its slot: no strength, riders, Immolation or Life Steal. The counter keeps its rows
  // where A's melee reads what it changes: B's record, which its Life Steal heals; and A's
  // bookings, deferred off A's record where A's melee heals A.
  const FrontierPhase *counter=&plan->phase[SLOT_B_MELEE],*melee=&plan->phase[SLOT_A_MELEE];
  int deferred=melee->heal.active,keeps=counter->heal.active||deferred;
  status=plan_phase_run(CARD_PHASE_EXCHANGE,&(FrontierStep){.kind=STEP_COUNTER,.source=1,
    .target=0,.phase=counter,.fear=&fear[FEAR_COUNTER],.cap={cap[0],cap[1]},.keeps=keeps,
    .deferred=deferred,
    .mean=mean},CARD_PHASE_FEAR_EXCHANGE,exchange_fear);
  if(!status)status=frontier_run(&(FrontierStep){.kind=STEP_MELEE,.source=0,.target=1,
    .phase=melee,.fear=&fear[FEAR_STRIKE],.cap={cap[0],cap[1]},
    .mode=plan->first_strike?(plan->haste[0]?2:1):0,.deferred=deferred,.mean=mean});
  // The exchange ends the click: its destroyed probabilities are the click's.
  if(!status&&frontier.card)for(int side=0;side<2;side++)
    card.destroyed[CARD_DESTROYED_PHASE+2*(card.phase_count-1)+side]=card.destroyed[side];
  return status;
}
// Solves the last admitted plan; on SOLVE_OK the cell result holds the two means. Halts where the
// last pair was not admitted, whose plan is another pair's.
__attribute__((export_name("native_plan_solve")))
int32_t native_plan_solve(double deadline){
  if(!native_plan_admitted)HALT("native_plan_solve: the last pair is not admitted, so no plan is current.");
  trace_begin(0);
  double mean[2]={0,0};
  SolveStatus status=plan_run(&native_plan,0,deadline,mean);
  if(status==SOLVE_OK){
    native_cell.mean[0]=mean[0];
    native_cell.mean[1]=mean[1];
  }
  return status;
}

// The card click's BU_AttackTarget calls (AttackTarget, declared by DOS_NATIVE_CLICK_STRUCTS in
// Calculator/dos_abi.js, decoded by dosNativeCardClick, Calculator/dos_card.js). A refused click states its
// sides alone.
static AttackTarget native_card_target;
__attribute__((export_name("native_card_target_ptr")))
int32_t native_card_target_ptr(void){return (int32_t)(uintptr_t)&native_card_target;}

// The card click of the units packed at `a` and `b` under the context packed at `context`: the
// pair's admission into the cell result (native_plan_pair), its BU_AttackTarget calls into
// native_card_target, traced (native/common/recorder.c), and the card result of its plan run
// once into the card sink, exactly, with no deadline (NativeCardResult, native/card_sink.c). A
// refused click's card result is its records'. Returns the pair status; the card result's status
// is the run's, SOLVE_CAPACITY where memory cannot hold the frontier.
__attribute__((export_name("native_card_resolve")))
int32_t native_card_resolve(int32_t a,int32_t b,int32_t context){
  native_card=(NativeCardResult){.status=SOLVE_INVALID_DESCRIPTOR};
  native_card_target=(AttackTarget){0};
  int32_t pair=plan_pair(a,b,context,&native_card_target,1);
  if(pair==PAIR_INVALID_INPUT)return pair;
  if(pair==PAIR_REFUSED){
    AttackSide *side=native_card_target.side;
    side[0]=attack_side(native_input_unit(a),0);
    side[1]=attack_side(native_input_unit(b),0);
    plan_seed(&native_plan,side);
    native_plan.refused=1;
  }
  double unused[2]={0,0};
  SolveStatus status=plan_run(&native_plan,1,-1,unused);
  card_publish(status,native_plan.seed,native_plan.max_figures,native_plan.click_flags,
    native_plan.slot_flags);
  return pair;
}
