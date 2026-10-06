// Plan: the per-cell plan built from BU_AttackTarget's calls, the solve that runs it, and the cell
// result the JavaScript worker reads.
// Part of the matrix module; included by native/matrix.c, not compiled alone.
// The plan is combat resolution's numeric projection of the attack calls (the JavaScript
// projection is dosClickContext and its helpers, Calculator/combat_phases.js) into the solver's
// own descriptors, so a cell needs one admission/plan call and one solve call.

// The published cell result: the admission, each side's remaining HP at the click and the two
// terminal means. Its layout is declared again by DOS_NATIVE_CELL_RESULT
// (dos_matrix_native_abi.js), which compares native_cell_result_size on load.
typedef struct {
  ClickAdmission admission;
  int32_t cap[2];
  double mean[2];
} NativeCellResult;
static NativeCellResult native_cell;
__attribute__((export_name("native_cell_result_ptr")))
int32_t native_cell_result_ptr(void){return (int32_t)(uintptr_t)&native_cell;}
__attribute__((export_name("native_cell_result_size")))
int32_t native_cell_result_size(void){return (int32_t)sizeof native_cell;}

// Random(10)'s faces as numerators over its 512 equiprobable words: face f has (512-f)/10+1.
// The words of the faces at least `threshold`, or above it when `greater`.
static int random10_words(int threshold,int greater){
  int count=0;
  for(int face=1;face<=10;face++)if(greater?face>threshold:face>=threshold)
    count+=(512-face)/10+1;
  return count;
}
// CMB_AttackRoll counts a d10 at least 8 - to_hit, and always counts 10 (dosHitChance).
static int hit_words(int to_hit){
  return random10_words(8-to_hit,0)+(8-to_hit>10?51:0);
}
// CMB_DefenseRoll counts a d10 at least 8 - to_block (dosBlockChance).
static int block_words(int to_block){return random10_words(8-to_block,0);}
// Combat_Resistance_Check fails when the d10 exceeds resistance plus the save modifier
// (dosResistanceFailChance).
static int fail_words(const ResistanceRoll *roll){
  return roll->reached?random10_words(roll->resistance+roll->save_modifier,1):0;
}
static double words_probability(int words){return (double)words/512;}

// A call delivers when it has no exit; its automatic damage overrides its strength
// (dosCallDelivers, dosCallStrength).
static int call_delivers(const AttackCall *c){return c->exit==ATTACK_EXIT_NONE;}
static int call_strength(const AttackCall *c){
  return call_delivers(c)?(c->automatic_damage>=0?c->automatic_damage:c->attack_strength):0;
}
// A Fireball call as an Area step (dosSpellDamageDist's parameters). `enclosing_exit` is the
// exit of the attack that made the call: it books nothing of the spell.
static FrontierArea spell_area(const SpellCall *spell,int enclosing_exit){
  int exit=spell->called&&(spell->exit||enclosing_exit);
  return (FrontierArea){
    .strength=exit?0:spell->strength,
    .defense=exit?0:(spell->defense>0?spell->defense:0),
    .invulnerability=spell->invulnerability,.automatic=spell->automatic,.exit=exit,
    .hit=!spell->called||exit?0:words_probability(hit_words(0)),
    .block=!spell->called||exit?0:words_probability(block_words(spell->to_block))};
}

// One slot's phase parameters, as the solver's descriptors.
typedef struct {
  FrontierAttack attack;
  FrontierTouch touch;
  FrontierArea area;
  int32_t area_active;
  FrontierHeal heal;
  FrontierKill kill;
} PlanPhase;
typedef struct {
  int32_t seed[2][10];
  int32_t ranged,first_strike,haste[2],black_sleep[2];
  int32_t thrown;                // A's thrown or breath call
  int32_t gaze[2];               // each side's gaze call
  int32_t wall_of_fire;
  int32_t fear_active;           // A causes Fear
  double fear;                   // a B figure's chance of failing A's Fear roll
  FrontierArea wall;
  PlanPhase phase[ATTACK_SLOT_COUNT];
  uint32_t input_end;
} NativePlan;
static NativePlan native_plan;

// Gaze kill loops: Stoning for types 103 and 104, Death for 104 and 105 (dosGazeKillParams).
static int gaze_kill_loops(int type){
  return (type==103||type==104?1:0)|(type==104||type==105?2:0);
}
static int is_gaze_slot(const AttackTarget *t,int slot){
  return (slot==SLOT_A_SHARED||slot==SLOT_B_SHARED)&&t->call[slot].attack_ranged_type>=103;
}
static PlanPhase plan_phase(const AttackTarget *t,int slot,int invulnerability,int blur,
                            int haste,const FrontierHeal *source_heal){
  const AttackCall *c=&t->call[slot];
  int source=ATTACK_SLOTS[slot].source,target=1-source;
  int delivers=call_delivers(c),gaze=is_gaze_slot(t,slot);
  int strength=call_strength(c),doom=gaze&&c->attack_ranged_type==104;
  int hits=t->side[target].record[6];
  PlanPhase p={0};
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
  int drains=delivers&&c->life_steal.reached&&drain<10;
  p.heal=*source_heal;
  p.heal.eff_res=drains?drain:0;
  p.heal.active=drains;
  p.kill=(FrontierKill){
    .kill_fail=words_probability(delivers?fail_words(&c->stoning_gaze):0),
    .kill_hp=hits,.kill_kind=2,
    .death_fail=words_probability(delivers?fail_words(&c->death_gaze):0),
    .doom_strength=doom?strength:0};
  return p;
}

// Build the plan from the admitted click's BU_AttackTarget calls.
static void plan_build(const NativeUnit *a,const NativeUnit *b,const AttackTarget *t,
                       int ranged,uint32_t input_end){
  NativePlan *plan=&native_plan;
  *plan=(NativePlan){0};
  plan->input_end=input_end;
  plan->ranged=ranged;
  const NativeUnit *const unit[2]={a,b};
  for(int side=0;side<2;side++){
    const AttackSide *s=&t->side[side];
    for(int i=0;i<7;i++)plan->seed[side][i]=s->record[i];
    int damage=(s->record[0]&255)+(s->record[1]&255)+(s->record[2]&255);
    int cap=s->max_figures*s->record[6]-damage;
    native_cell.cap[side]=cap>0?cap:0;
    plan->haste[side]=s->haste;
    plan->black_sleep[side]=s->black_sleep;
  }
  plan->first_strike=!ranged&&t->side[0].first_strike&&!t->side[1].negate_first_strike;
  plan->wall_of_fire=t->wall_of_fire.called;
  plan->wall=spell_area(&t->wall_of_fire,0);
  plan->fear_active=t->fear.fears;
  plan->fear=words_probability(fail_words(&t->fear.roll));
  // The healing source is each unit's prepared record, which dosHealingSource copies, read where
  // one of its calls drains with Life Steal.
  int life_steal[2]={0,0};
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++)if(t->made[slot]){
    const AttackCall *c=&t->call[slot];
    if(call_delivers(c)&&c->life_steal.reached)life_steal[ATTACK_SLOTS[slot].source]=1;
  }
  FrontierHeal heal[2]={{0},{0}};
  for(int side=0;side<2;side++)if(life_steal[side]){
    heal[side].max_figures=unit[side]->battle.Max_Figures;
    heal[side].base_hits=unit[side]->battle.hits-unit[side]->battle.Extra_Hits;
  }
  // A target's Invulnerability and Blur are those of the last call made against it.
  int last[2]={-1,-1};
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++)
    if(t->made[slot])last[1-ATTACK_SLOTS[slot].source]=slot;
  int haste[ATTACK_SLOT_COUNT]={t->side[0].haste_ranged_repeat,plan->haste[0],0,
    plan->haste[0]&&!plan->first_strike,plan->haste[1]};
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++){
    if(!t->made[slot])continue;
    int source=ATTACK_SLOTS[slot].source,on=last[1-source];
    const AttackCall *target_call=on>=0?&t->call[on]:0;
    int on_delivers=target_call&&call_delivers(target_call);
    int invulnerability=on_delivers&&target_call->invulnerability?2:0;
    int blur=on_delivers&&target_call->blur?random10_words(10,0):0;
    plan->phase[slot]=plan_phase(t,slot,invulnerability,blur,haste[slot],&heal[source]);
  }
  if(t->made[SLOT_A_SHARED]){
    const AttackCall *c=&t->call[SLOT_A_SHARED];
    int type=c->attack_ranged_type;
    plan->thrown=!ranged&&type>=100&&type<=102&&call_strength(c)>0&&!plan->black_sleep[0];
  }
  for(int side=0;side<2;side++){
    int slot=side?SLOT_B_SHARED:SLOT_A_SHARED;
    if(!t->made[slot])continue;
    const AttackCall *c=&t->call[slot];
    int type=c->attack_ranged_type;
    if(type<103)continue;
    int strength=call_delivers(c)?(type==104?c->automatic_damage:c->attack_strength):0;
    plan->gaze[side]=!plan->black_sleep[side]&&(gaze_kill_loops(type)||strength>0);
  }
}

// The matchup of the units packed at `a` and `b` under the context packed at `context`;
// `input_end` is the end of the packed input, past which the solver allocates. Returns 0 for an
// admitted plan, 1 for a semantic refusal, -1 for a pointer that names no packed struct or a
// matchup past the square-pair capacity. A separate status means the solver never invents a zero
// plan.
__attribute__((export_name("native_plan_pair")))
int32_t native_plan_pair(int32_t a,int32_t b,int32_t context,int32_t input_end){
  const NativeUnit *unit_a=native_input_at(a,sizeof(NativeUnit));
  const NativeUnit *unit_b=native_input_at(b,sizeof(NativeUnit));
  const NativeContext *ctx=native_input_at(context,sizeof(NativeContext));
  native_cell=(NativeCellResult){0};
  if(!unit_a||!unit_b||!ctx)return -1;
  if(match_prepared_units(ctx,unit_a,unit_b,&native_cell.admission))return -1;
  if(native_cell.admission.click.status!=CLICK_ATTACK)return 1;
  AttackTarget target;
  if(BU_AttackTarget(ctx,unit_a,unit_b,&native_cell.admission,&target))return 1;
  plan_build(unit_a,unit_b,&target,native_cell.admission.click.ranged,(uint32_t)input_end);
  return 0;
}

// Load one slot's descriptors into the solver's state.
static void plan_load(int slot){
  const PlanPhase *p=&native_plan.phase[slot];
  frontier_attack=p->attack;
  frontier_touch=p->touch;
  frontier_area=p->area;
  frontier_immolation_active=p->area_active;
  int side=ATTACK_SLOTS[slot].source;
  heal_max_figures[side]=p->heal.max_figures;
  heal_base_hits[side]=p->heal.base_hits;
  heal_eff_res[side]=p->heal.eff_res;
  heal_active[side]=p->heal.active;
}

// The plan's numeric fields are the only combat input here. The existing
// frontier transitions retain the exact state and correlation semantics.
static int32_t plan_solve(double deadline){
  const NativePlan *plan=&native_plan;
  for(int side=0;side<2;side++)for(int i=0;i<10;i++)
    frontier_seed_cell[side][i]=plan->seed[side][i];
  frontier_reset();
  if(plan->input_end>frontier_heap_cursor)
    frontier_heap_cursor=(plan->input_end+7u)&~7u;
  frontier_work_reset();frontier_set_deadline(deadline);
  if(frontier_deadline_hit())return 5;
  int cap_a=native_cell.cap[0],cap_b=native_cell.cap[1];
  if(plan->black_sleep[0]){
    frontier_terminal_mean[0]=frontier_terminal_mean[1]=0;
    return 0;
  }
  frontier_fear_active=plan->fear_active&&plan->fear>0;
  frontier_fear_probability=plan->fear;
  if(plan->ranged){
    plan_load(SLOT_A_RANGED);
    int status=heal_active[0]?frontier_step_life(0,1):frontier_step_touch(0,1);
    return status?status:frontier_direct_means(cap_a,cap_b);
  }
  int status=0;
  if(plan->thrown){
    plan_load(SLOT_A_SHARED);
    status=heal_active[0]?frontier_step_life(0,1):frontier_step_touch(0,1);
    if(status)return status;
  }
  for(int side=0;side<2;side++)if(plan->gaze[side]){
    int slot=side?SLOT_B_SHARED:SLOT_A_SHARED;
    plan_load(slot);
    const FrontierKill *kill=&plan->phase[slot].kill;
    frontier_kill_fail=kill->kill_fail;frontier_kill_hp=kill->kill_hp;
    frontier_kill_kind=kill->kill_kind;
    frontier_death_fail=kill->death_fail;frontier_doom_strength=kill->doom_strength;
    status=frontier_step_gaze(side,1-side);
    if(status)return status;
  }
  if(plan->wall_of_fire){
    frontier_area=plan->wall;
    status=frontier_step_area(0,1);
    if(status)return status;
  }
  if(plan->first_strike){
    plan_load(SLOT_A_MELEE);frontier_attack.haste=0;
    status=heal_active[0]?frontier_step_first_life():frontier_step_first();
    if(status)return status;
  }
  for(int side=0;side<2;side++){
    plan_load(side?SLOT_B_MELEE:SLOT_A_MELEE);
    frontier_terminal_attack[side]=frontier_attack;
    frontier_terminal_touch[side]=frontier_touch;
    frontier_terminal_area[side]=frontier_area;
    frontier_terminal_area_active[side]=frontier_immolation_active;
  }
  if(plan->black_sleep[1])frontier_terminal_attack[1].strength=0;
  int mode=plan->first_strike?(plan->haste[0]?2:1):0;
  return heal_active[0]||heal_active[1]
    ?frontier_terminal_heal_means(cap_a,cap_b,mode)
    :frontier_terminal_means(cap_a,cap_b,mode);
}
// Solves the last admitted plan; on status 0 the cell result holds the two means.
__attribute__((export_name("native_plan_solve")))
int32_t native_plan_solve(double deadline){
  int32_t status=plan_solve(deadline);
  if(status==0){
    native_cell.mean[0]=frontier_terminal_mean[0];
    native_cell.mean[1]=frontier_terminal_mean[1];
  }
  return status;
}
