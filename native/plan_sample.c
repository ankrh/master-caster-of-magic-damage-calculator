// Plan sample: the admitted plan (native/plan.c) mapped to the sampler's input (native/sampler.c),
// and the export that samples it for a cell whose exact solve stopped.
// Part of the engine module; included by native/engine.c after the plan and the sampler.

// The sampler's thresholds are words of Random's MOM131_RANDOM_WORDS. A plan probability is
// words/MOM131_RANDOM_WORDS, so the product is exact.
static i64 plan_words(double probability){
  double words=probability*MOM131_RANDOM_WORDS;
  if(!(words>=0&&words<=MOM131_RANDOM_WORDS)||words!=(double)(i64)words)__builtin_trap();
  return (i64)words;
}
// An Area spell call the sampler makes: none where it was not called, is not active or exits.
static Area plan_sample_area(const FrontierArea *area,int active){
  if(!active||area->exit)return (Area){0};
  return (Area){.strength=area->strength,.hit=plan_words(area->hit),.defense=area->defense,
    .block=plan_words(area->block),.automatic=area->automatic,
    .invuln=area->invulnerability?INVULNERABILITY_DAMAGE_REDUCTION:0,.active=1};
}
// One call's sampler row: its phase's attack, touch riders, Life Steal drain, gaze kill loops and
// Immolation (`area_active`), with the Haste repeat the sampler's sequence reads (`haste`, and
// `reread` for A's melee, whose repeat rereads its figures). A Doom gaze's damage is its automatic
// Doom strength (FrontierKill.doom_strength).
static Plan plan_sample_row(int slot,int haste,int reread,int area_active){
  const FrontierPhase *p=&native_plan.phase[slot];
  const FrontierAttack *a=&p->attack;
  int doom=p->kill.doom_strength>0;
  return (Plan){
    .strength=doom?p->kill.doom_strength:a->strength,.hit=plan_words(a->hit),
    .defense=a->defense,.block=plan_words(a->block),.invuln=a->invulnerability,
    .blur=plan_words(a->blur),.automatic=doom||a->automatic,.kind=a->kind,
    .poisonKind=p->touch.poison_kind,.poisonStr=p->touch.poison_strength,
    .poisonFail=plan_words(p->touch.poison_fail),.stone=plan_words(p->touch.stoning_fail),
    .dispel=plan_words(p->touch.dispel_fail),.death=plan_words(p->touch.death_fail),
    .destruction=plan_words(p->touch.destruction_fail),
    .steal=p->heal.active,.resistance=p->heal.eff_res,.modifier=0,
    .haste=haste,.reread=reread,.iterates=native_plan.delivers[slot],
    .area=plan_sample_area(&p->area,area_active&&p->area_active),
    .gazeStone=plan_words(p->kill.kill_fail),.gazeDeath=plan_words(p->kill.death_fail)};
}
// The sampler's input for the admitted plan. A Black-Sleeping attacker's click is refused; a
// Black-Sleeping defender makes no counterattack call, so its counter row is the zero phase.
static void plan_sample_input(Input *in){
  const NativePlan *plan=&native_plan;
  *in=(Input){0};
  for(int side=0;side<2;side++){
    Side *s=side?&in->b:&in->a;
    const int32_t *r=plan->seed[side];
    // The applied record: damage[3], figures, front figure damage, Extra_Hits; none pending.
    s->s[0]=r[0];s->s[1]=r[1];s->s[2]=r[2];
    s->s[FIGS]=r[4];s->s[FRONT]=r[3];s->s[EXTRA]=r[5];
    s->base=r[6]-r[5];s->maximum=plan->max_figures[side];s->cap=native_cell.cap[side];
  }
  in->ranged=plan->ranged;
  in->refused=plan->black_sleep[0];
  if(plan->ranged){
    in->volley=plan_sample_row(SLOT_A_RANGED,plan->phase[SLOT_A_RANGED].attack.haste,0,1);
    return;
  }
  in->melee=plan_sample_row(SLOT_A_MELEE,plan->haste[0],1,1);
  in->counter=plan_sample_row(SLOT_B_MELEE,plan->phase[SLOT_B_MELEE].attack.haste,0,1);
  if(plan->thrown){
    in->hasThrown=1;
    in->thrown=plan_sample_row(SLOT_A_SHARED,plan->haste[0],0,1);
  }
  if(plan->gaze[0]){in->hasAGaze=1;in->aGaze=plan_sample_row(SLOT_A_SHARED,0,0,1);}
  if(plan->gaze[1]){in->hasBGaze=1;in->bGaze=plan_sample_row(SLOT_B_SHARED,0,0,1);}
  in->wall=plan_sample_area(&plan->wall,plan->wall_of_fire);
  in->firstStrike=plan->first_strike;
  in->fear=plan->fear_active?plan_words(plan->fear):0;
}

// The sample count whose damage sums stay exact: each sample's damage is at most a cap, below 2^31,
// so 2^22 samples sum below 2^53.
#define PLAN_SAMPLE_LIMIT (1<<22)

// Samples the admitted plan `samples` times from the FNV-1a hash of its sampler input, and
// publishes the seed and the two mean damages in the cell result.
__attribute__((export_name("native_plan_sample")))
void native_plan_sample(int32_t samples){
  if(!native_plan_admitted||samples<1||samples>PLAN_SAMPLE_LIMIT)__builtin_trap();
  plan_sample_input(&input);
  u32 seed=2166136261u;
  const unsigned char *bytes=(const unsigned char *)&input;
  for(unsigned i=0;i<sizeof input;i++)seed=(seed^bytes[i])*16777619u;
  sample_prepare();
  sample_seed(seed);
  sample_run(samples,0,0);
  native_cell.sample_seed=seed;
  native_cell.mean[0]=result[0]/samples;
  native_cell.mean[1]=result[1]/samples;
}
