// The click's sampler: complete clicks of the planned routine (click_plan, native/caster/click.c)
// run with the engine's dice drawn, for a matrix cell whose exact solve stopped (CLAUDE.md,
// *Architecture*). Each sample walks the plan's steps as click_row runs them on one row: the same
// calls in the same order, the exchange held or dealt at once with the same reads, the volleys
// gated on and spending the attacker's ammunition; and runs each `ApplyAttack` and `DamageSpell`
// call as its reconstruction does, die by die (`Combat.ApplyAttack.pas`, `Spells.DamageSpells.pas`).
// The records' routines are the row routines the exact solve calls (Dealdamage, Combatheal,
// LivingFigures and TopFigureDamage, native/caster/frontier_state.c).
// A die is one word of the generator (native/solver_core/sampler_rng.h), standing for the seed
// `@System@Random` steps to ($0040495F..$00404972): a roll whose words (Random_words_below) are k
// succeeds where the word is below k, and a face is `(n * word) shr 32`, as `Random(n)` computes it
// from the seed. A count of dice at one threshold may be drawn from its binomial law
// (native/solver_core/sampler_binomial.h).
// The sink is the frontier: the run leaves its current bank holding each distinct pair of final
// records with the fraction of the samples that ended in it, as click_run leaves the exact joint
// distribution, so whatever reads the exact bank reads the sampled one.
// Part of the engine module; included by native/caster/engine.c after the click, not compiled
// alone.
typedef uint32_t u32;
typedef uint64_t u64;
#define INLINE static __attribute__((always_inline)) inline
#include "../solver_core/sampler_rng.h"
#include "../solver_core/sampler_binomial.h"

// How many of `n` dice succeed, each on `words`; none where n <= 0 (a Pascal `for` loop to a
// bound below 1 runs no pass).
INLINE int64_t sample_dice(Random *r,int64_t n,RandomWords words){
  if(n<=0)return 0;
  if(n>INT32_MAX||!words_valid(words))HALT("sample_dice: a dice count or threshold is outside its range.");
  return count(r,(int)n,words);
}
// One die: whether it succeeds on `words`.
INLINE int sample_roll(Random *r,RandomWords words){return (RandomWords)random_word(r)<words;}
// `Random(n)` of the word drawn: `(n * RandSeed) shr 32`.
INLINE int64_t sample_Random(Random *r,int64_t n){
  return (int64_t)(((u64)random_word(r)*(u64)n)>>32);
}

// `AttackRoll(str, hit)` ($00595E24..$00595E7C): each of `str` dice hits on `Random(100) < hit`,
// To Hit floored at 10.
INLINE int64_t sample_AttackRoll(Random *r,int64_t str,int64_t hit){
  return sample_dice(r,str,percent_words(hit<10?10:hit));
}
// `DefenseRoll(def, todef)` ($00595E7C..$00595EE9): each of `def` dice blocks on `Random(100) <
// todef`, the dice past `ToDefendCap` at `ToDefendCappedValue` where To Defend exceeds it.
INLINE int64_t defense_near(int64_t def){
  return def<VAR_TODEFENDCAP?def:VAR_TODEFENDCAP;
}
INLINE int64_t defense_tail_todef(int64_t todef){
  return todef>VAR_TODEFENDCAPPEDVALUE?VAR_TODEFENDCAPPEDVALUE:todef;
}
INLINE int64_t sample_DefenseRoll(Random *r,int64_t def,int64_t todef){
  int64_t near=defense_near(def);
  return sample_dice(r,near,percent_words(todef))
    +sample_dice(r,def-near,percent_words(defense_tail_todef(todef)));
}
// `ResistanceRoll` at threshold `save` ($00595CE8..$00595DA4) with `fate` False: `Random(10) + 1 -
// save` where that is positive, else 0.
INLINE int64_t sample_ResistanceRoll(Random *r,int64_t save){
  int64_t j=sample_Random(r,10)+1;
  return j>save?j-save:0;
}

// Prepares the binomial tables for the dice counts at one threshold that the plan's calls draw
// whatever the rows: each `AttackRoll` and `DefenseRoll`. Another count is drawn die by die.
static void sample_prepare_defense(int64_t def,int64_t todef){
  int64_t near=defense_near(def);
  if(near>0&&near<=INT32_MAX)bin_prepare((int)near,percent_words(todef));
  if(def-near>0&&def-near<=INT32_MAX)bin_prepare((int)(def-near),percent_words(defense_tail_todef(todef)));
}
static void sample_prepare_spell(const DamageSpellCall *c){
  if(c->immune||c->doom)return;
  if(c->str>0&&c->str<=INT32_MAX)bin_prepare((int)c->str,percent_words(c->hitchance<10?10:c->hitchance));
  sample_prepare_defense(c->def,c->todef);
}
static void sample_prepare(void){
  bin_reset();
  for(int32_t k=0;k<click_plan.step_count;k++){
    const CasterStep *s=&click_plan.step[k];
    if(s->kind==CSTEP_SPELL){sample_prepare_spell(&s->spell);continue;}
    const ApplyAttackCall *c=&s->call;
    if(c->exits)continue;
    if(c->immolation)sample_prepare_spell(&s->spell);
    if(!c->doom&&c->atk>0&&c->atk<=INT32_MAX)
      bin_prepare((int)c->atk,percent_words(c->tohit<10?10:c->tohit));
    sample_prepare_defense(c->def,c->todef);
  }
}

// One `DamageSpell` call of `c` (`Spells.DamageSpells.pas`, $005C133D..$005C1926) on target side
// `ts`, whose row words are `target`: its result by kind, in `kind`. The native gaps are
// DamageSpell_outcomes' (native/caster/frontier_steps.c).
static SolveStatus sample_DamageSpell(const DamageSpellCall *c,int ts,const int64_t *target,
                                      Random *r,int64_t kind[FRONTIER_OUTCOME_KINDS]){
  for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)kind[k]=0;
  if(c->immune)return SOLVE_OK;                                 // $005C12E5..$005C133D
  int64_t n=1,top;
  if(c->area&&LivingFigures(ts,target,&n))return SOLVE_NATIVE_GAP;  // $005C133D..$005C1355
  if(TopFigureDamage(ts,target,&top))return SOLVE_NATIVE_GAP;   // $005C165B..$005C1663
  if(c->doom){                                                  // $005C1666..$005C167C
    kind[c->kind]=checked_mul(c->str,n,"DamageSpell: the Doom total overflows.");
    return SOLVE_OK;
  }
  if(n<=0)return SOLVE_OK;
  int64_t hp=row_side[ts].hp_per_figure,total=0;
  if(hp<1)return SOLVE_NATIVE_GAP;
  if(!c->area&&(top<0||top>=hp))return SOLVE_NATIVE_GAP;
  for(int64_t i=0;i<n;i++){                                     // $005C1696..$005C18AA
    int64_t dam=sample_AttackRoll(r,c->str,c->hitchance)-sample_DefenseRoll(r,c->def,c->todef);
    dam-=c->invulnerability;                                    // $005C1702..$005C1741
    if(dam<0)dam=0;                                             // $005C1741..$005C174C
    if(c->area){
      if(dam>hp)dam=hp;                                         // $005C174C..$005C176E
      total+=dam;
      continue;
    }
    while(dam+top>hp){                                          // $005C1850..$005C186D
      total+=hp-top;                                            // $005C1785..$005C17A1
      dam=dam-hp+top;                                           // $005C17A4..$005C17C2
      dam-=sample_DefenseRoll(r,c->def,c->todef);               // $005C17C2..$005C17FE
      dam-=c->invulnerability;                                  // $005C1801..$005C1840
      if(dam<0)dam=0;                                           // $005C1840..$005C184B
      top=0;                                                    // $005C184B..$005C1850
    }
    total+=dam;                                                 // $005C186D..$005C188C
  }
  kind[c->kind]=total;                                          // $005C18B6..$005C1926
  return SOLVE_OK;
}

// One `ApplyAttack(au, du, at, figs, counter, simul)` call of `c` (`Combat.ApplyAttack.pas`) with
// `figs` attacking figures, on attacker side `as`, whose row words `attacker` its heals write, and
// target side `ts`, whose row words are `target`; Immolation's `DamageSpell` is `spell`. Its result
// by kind, in `kind`. The native gaps are ApplyAttack_outcomes'.
static SolveStatus sample_ApplyAttack(const ApplyAttackCall *c,const DamageSpellCall *spell,
  int as,int64_t *attacker,int ts,const int64_t *target,int64_t figs,Random *r,
  int64_t kind[FRONTIER_OUTCOME_KINDS]){
  SolveStatus status;
  for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)kind[k]=0;
  int64_t topfdam;
  if(TopFigureDamage(ts,target,&topfdam))return SOLVE_NATIVE_GAP;  // $005B199E
  if(c->exits||figs<=0)return SOLVE_OK;                         // $005B19C4..$005B19DD
  if(c->fear)                                                   // $005B1D37..$005B1D8D
    for(int64_t i=0,n=figs;i<n;i++)
      if(sample_roll(r,resistance_fail_words(c->fear_save)))figs--;
  if(c->immolation){                                            // $005B2527, $005B2535
    int64_t im[FRONTIER_OUTCOME_KINDS];
    if((status=sample_DamageSpell(spell,ts,target,r,im)))return status;
    for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)kind[k]+=im[k];
  }
  int64_t hp=row_side[ts].hp_per_figure;
  if(c->death_gaze){                                            // $005B25AB..$005B2648
    int64_t living;
    if(LivingFigures(ts,target,&living))return SOLVE_NATIVE_GAP;
    for(int64_t i=0;i<living;i++)
      if(sample_roll(r,resistance_fail_words(c->death_gaze_save)))kind[DAMAGE_normal]+=hp;
  }
  if(c->stoning_gaze){                                          // $005B26BF..$005B275B
    int64_t living;
    if(LivingFigures(ts,target,&living))return SOLVE_NATIVE_GAP;
    for(int64_t i=0;i<living;i++)
      if(sample_roll(r,resistance_fail_words(c->stoning_gaze_save)))kind[DAMAGE_irrecoverable]+=hp;
  }
  int64_t total=0;                                              // TotalDamage, $005B297F
  for(int64_t f=0;f<figs;f++){                                  // $005B2994..$005B3164
    // The riders, each off for a gaze call ($005B2994..$005B2E6D).
    if(c->exorcise&&sample_roll(r,resistance_fail_words(c->exorcise_save)))
      kind[DAMAGE_irrecoverable]+=hp;                           // $005B2AD3
    if(c->stoningtouch&&sample_roll(r,resistance_fail_words(c->stoningtouch_save)))
      kind[DAMAGE_irrecoverable]+=hp;                           // $005B2B9A
    if(c->deathtouch&&sample_roll(r,resistance_fail_words(c->deathtouch_save)))
      kind[DAMAGE_normal]+=hp;                                  // $005B2C61
    if(c->lifesteal){
      int64_t i=sample_ResistanceRoll(r,c->lifesteal_save);     // $005B2D15
      kind[DAMAGE_undead]+=i;                                   // $005B2D23
      if(!c->simul&&(status=Combatheal(as,attacker,i,1,0)))return status;  // $005B2D3D
    }
    if(c->destruction&&sample_roll(r,resistance_fail_words(c->destruction_save)))
      kind[DAMAGE_irrecoverable]=150;                           // $005B2DC2
    for(int64_t i=0;i<c->poison_rolls;i++)                      // $005B2E17..$005B2E6D
      if(sample_roll(r,resistance_fail_words(c->poison_save)))total++;
    // The strike ($005B2E6F..$005B308E).
    int64_t dam2;
    if(c->doom){
      dam2=0;
      total+=c->doom_damage;                                    // $005B2E83..$005B2EAF
    }else{
      int64_t dam3=sample_AttackRoll(r,c->atk,c->tohit);        // $005B2ECB
      dam2=dam3;
      int64_t supernaturaldam=round_hundredths(checked_mul(dam3-VAR_SUPERNATURALSTARTS,
        VAR_SUPERNATURALRATIO,"ApplyAttack: the Supernatural product overflows."));
      if(c->redper>0&&dam3>0)                                   // $005B2FD7..$005B3010
        for(int64_t i=0;i<dam3;i++)if(sample_roll(r,percent_words(c->redper)))dam2--;
      dam2-=sample_DefenseRoll(r,c->def,c->todef);              // $005B3018
      dam2-=c->invulnerability;                                 // $005B3055
      if(dam2<0)dam2=0;                                         // $005B3066..$005B3071
      if(c->supernatural&&dam2<supernaturaldam)dam2=supernaturaldam;  // $005B3075..$005B308E
    }
    // The spill ($005B309E..$005B3145): ends only where each pass takes hp >= 1 off.
    while(dam2+topfdam>hp){
      if(hp<1)return SOLVE_NATIVE_GAP;
      total+=hp-topfdam;
      dam2=dam2-hp+topfdam-sample_DefenseRoll(r,c->def,c->todef);  // $005B30BE..$005B30E3
      dam2-=c->invulnerability;                                 // $005B3114
      if(dam2<0)dam2=0;                                         // $005B3125..$005B3130
      topfdam=0;
    }
    total+=dam2;
    topfdam=dam2;                                               // $005B3158..$005B315B
  }
  if(c->createundead)kind[DAMAGE_undead]+=total;                // $005B31FA
  else kind[DAMAGE_normal]+=total;                              // $005B320C
  if(outcome_total(kind)>0&&c->bloodsucker){                    // $005B3216..$005B325D
    kind[DAMAGE_normal]+=VAR_BLOODSUCKERDAMAGE;                 // $005B3271
    if(!c->simul&&(status=Combatheal(as,attacker,VAR_BLOODSUCKERHEALING,0,1)))return status;  // $005B3290
  }
  return SOLVE_OK;
}

// `Dealdamage(u, normal, undead, irrec, False)` of the result `kind` on side `side` of `rows`.
static SolveStatus sample_deal(int64_t rows[2][SIDE_WORDS],int side,const int64_t *kind){
  return Dealdamage(side,rows[side],kind[DAMAGE_normal],kind[DAMAGE_undead],
    kind[DAMAGE_irrecoverable]);
}

// Step `s` on the sampled row `rows` with its exchange state `ext`, as click_row runs it.
static SolveStatus sample_step(const CasterStep *s,int64_t rows[2][SIDE_WORDS],
                               FrontierRowExtension *ext,Random *r){
  SolveStatus status;
  int64_t kind[FRONTIER_OUTCOME_KINDS];
  if(s->kind==CSTEP_SPELL){
    // `ApplyDamageSpell(u, sp, ov)` ($005C1974..$005C1C45), as click_row runs it.
    if((status=sample_DamageSpell(&s->spell,s->ts,rows[s->ts],r,kind)))return status;
    int amplified=0;
    for(int side=0;side<2;side++)if(s->amplifier[side]&&!rows[side][ROW_dead])amplified=1;
    if(amplified){                                              // $005C19A4..$005C19DB
      if(kind[DAMAGE_normal]>0)kind[DAMAGE_normal]++;
      else if(kind[DAMAGE_irrecoverable]>0)kind[DAMAGE_irrecoverable]++;
      else if(kind[DAMAGE_undead]>0)kind[DAMAGE_undead]++;
    }
    return sample_deal(rows,s->ts,kind);
  }
  // A volley is made only while the attacker's `BaseUnits.ammo` is positive ($005B342C).
  if(s->kind==CSTEP_VOLLEY&&rows[s->as][ROW_ammo]<=0)return SOLVE_OK;
  int64_t figs=1;
  if(!s->one_figure&&LivingFigures(s->as,rows[s->as],&figs))return SOLVE_NATIVE_GAP;
  // First Strike's gate: `HpPerFigure(du) - TopFigureDamage(du) <= FirstStrikeCap` ($005B3B00).
  int first=0;
  if(s->kind==CSTEP_MELEE&&s->first_strike){
    int64_t top;
    if(TopFigureDamage(s->ts,rows[s->ts],&top))return SOLVE_NATIVE_GAP;
    first=row_side[s->ts].hp_per_figure-top<=VAR_FIRSTSTRIKECAP;
  }
  // B's record as the exchange reads it where it deals at once: its `Totaldamage` before the
  // exchange's deals (click_exchange_held, native/caster/click.c).
  int64_t view[SIDE_WORDS];
  int64_t *attacker=rows[s->as];
  const int64_t *target=rows[s->ts];
  int viewed=!s->held&&(s->kind==CSTEP_HASTE||s->kind==CSTEP_COUNTER);
  if(viewed){
    int b=s->kind==CSTEP_HASTE?s->ts:s->as;
    for(int i=0;i<SIDE_WORDS;i++)view[i]=rows[b][i];
    view[ROW_Totaldamage]=ext->read_total;
    if(b==s->ts)target=view;
    else attacker=view;
    if(s->kind==CSTEP_COUNTER&&LivingFigures(s->as,view,&figs))return SOLVE_NATIVE_GAP;
  }
  if((status=sample_ApplyAttack(&s->call,&s->spell,s->as,attacker,s->ts,target,figs,r,kind)))
    return status;
  // The counterattack writes none of B's record here (click_exchange_held).
  if(viewed&&s->kind==CSTEP_COUNTER)for(int i=0;i<SIDE_WORDS;i++)
    if(view[i]!=(i==ROW_Totaldamage?ext->read_total:rows[s->as][i]))return SOLVE_INVALID_OUTCOME;
  switch(s->kind){
    case CSTEP_CALL:                                            // dealt at once
      return sample_deal(rows,s->ts,kind);
    case CSTEP_VOLLEY:                                          // $005B3462, $005B34BF
      if((status=sample_deal(rows,s->ts,kind)))return status;
      rows[s->as][ROW_ammo]--;
      return SOLVE_OK;
    case CSTEP_MELEE:
      if(first){                                                // $005B3B32; `dam` := 0
        status=sample_deal(rows,s->ts,kind);
        ext->read_total=rows[s->ts][ROW_Totaldamage];
      }
      else if(s->held)for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)ext->held[HELD_dam][k]=kind[k];
      else{
        ext->read_total=rows[s->ts][ROW_Totaldamage];
        status=sample_deal(rows,s->ts,kind);
      }
      if(s->held)ext->read_total=0;
      return status;
    case CSTEP_HASTE:
      if(s->held){
        for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)ext->held[HELD_dam3][k]=kind[k];
        return SOLVE_OK;
      }
      return sample_deal(rows,s->ts,kind);
    case CSTEP_COUNTER:
      if(!s->held){                                             // $005B3BD4
        status=sample_deal(rows,s->ts,kind);
        row_extension_start(ext);
        return status;
      }
      // `dam` to B, `dam2` to A, then `dam3` to B ($005B3BC0, $005B3BD4, $005B3BEE), each
      // `Dealdamage` skipping a target already `dead`.
      status=sample_deal(rows,s->as,ext->held[HELD_dam]);
      if(!status)status=sample_deal(rows,s->ts,kind);
      if(!status&&s->haste)status=sample_deal(rows,s->as,ext->held[HELD_dam3]);
      row_extension_start(ext);
      return status;
  }
  HALT("sample_step: a step of no kind.");
  return SOLVE_INVALID_DESCRIPTOR;
}

// The sample count whose kept counts stay exact as probabilities' numerators: below 2^53.
#define CLICK_SAMPLE_LIMIT (1<<22)

// Runs `samples` clicks of the plan with the generator seeded by `seed`, into the frontier: on
// SOLVE_OK its current bank holds each distinct pair of final records with the fraction of the
// samples that ended in it. A refused click's bank is its seed. A sample that reaches a native gap
// or a store outside its word stops the run with that status, as the exact solve stops on an
// outcome of nonzero probability.
static SolveStatus click_sample(int32_t samples,u32 seed){
  if(click_plan.status==CLICK_NONE)HALT("click_sample: no click is planned.");
  SolveStatus status=frontier_start(click_plan.seed,-1,0);
  if(status||click_plan.status==CLICK_REFUSED)return status;
  int dst=1-frontier.current;
  if((status=frontier_begin(dst)))return status;
  sample_prepare();
  Random rng;
  random_init(&rng,seed);
  for(int32_t n=0;n<samples;n++){
    FrontierRow row;
    for(int side=0;side<2;side++)for(int i=0;i<SIDE_WORDS;i++)
      row.side[side][i]=click_plan.seed[side][i];
    row_extension_start(&row.ext);
    for(int32_t k=0;k<click_plan.step_count;k++)
      if((status=sample_step(&click_plan.step[k],row.side,&row.ext,&rng)))return status;
    FrontierRowExtension none;
    row_extension_start(&none);
    if(!row_extension_same(&row.ext,&none))HALT("click_sample: the plan ends inside the exchange.");
    int32_t kept;
    if((status=frontier_keep(dst,&row,1,&kept)))return status;
  }
  for(int32_t n=0;n<frontier.row_count[dst];n++)frontier.rows[dst].at[n].mass/=samples;
  return frontier_finish(dst);
}

// Samples the planned click (native_click_plan) `samples` times from `seed` (click_sample): its
// SolveStatus. On SOLVE_OK the frontier's current bank holds the sampled records, read as
// native_click_solve's are (native_click_row_count, native_click_row_word, native_click_row_mass).
__attribute__((export_name("native_click_sample")))
int32_t native_click_sample(int32_t samples,uint32_t seed){
  if(samples<1||samples>CLICK_SAMPLE_LIMIT)
    halt_value(HALT_ERROR,"native_click_sample: %d samples is outside 1..CLICK_SAMPLE_LIMIT.",samples);
  trace_begin(0);
  return click_sample(samples,seed);
}
