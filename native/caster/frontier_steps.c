// The Caster step driver of the solver core (native/solver_core/), included after it: the kernel of
// one `ApplyAttack` call on a frontier row, its scratch buffers, and the start of a run. On the
// card's run the kernel also tallies the call's Cause Fear draws and riders into the card sink
// (native/solver_core/card.c; native/caster/card_sink.c).
// Part of the engine module; included by native/caster/engine.c, not compiled alone.

// One `ApplyAttack` call's outcome on a row: its result's damage by kind, the attacker's row words
// after the call's heals (`Combatheal` writes the healer's record inside the call,
// `Combat.ApplyAttack.pas`:515, :637), on the card's run the summed Life Steal margins its heals
// drained (`raw`, 0 on the means' run), and its probability.
typedef struct {
  int64_t kind[FRONTIER_OUTCOME_KINDS];
  int64_t attacker[SIDE_WORDS];
  int64_t raw;
  double probability;
} CallOutcome;

// The card sink's tallies of the call the kernel runs on the card's run (native/caster/card_sink.c):
// the probability of the row it runs on (`card_call.weight`, 0 on the means' run), the row's
// attacker side, and the rider `key` (CARD_RIDER_*) placed with `value` at probability `weight`.
static struct { double weight; int as; } card_call;
static void card_call_rider(int key,int64_t value,double weight);
// Side `side`'s HP on its row words `w` as the card reads a heal's (card_heal_hp,
// native/caster/card_sink.c).
static int64_t card_heal_hp(int side,const int64_t *w);
// A list of call outcomes, each distinct by its damage and attacker words, found through an
// open-addressed table of `slot_count` indices + 1 that doubles before it is half full.
typedef struct {
  BUFFER(CallOutcome) list;
  int32_t *slots;
  int32_t count,slot_count;
} CallTable;
// An attacker's row words after a run of Life Steal heals, with the drained damage the heals'
// margins add to the result's undead kind.
typedef struct { int64_t attacker[SIDE_WORDS],undead; double probability; } DrainPath;

// One figure's strike transitions from a front figure (strike_from): each entry's probability, the
// damage it adds to TotalDamage, and the `topfdam` it leaves.
typedef struct {
  Doubles p;
  BUFFER(int64_t) inc,top;
} StrikeTransitions;
// The parts of an `ApplyAttack` call's figure strike that no row changes, built once per step of a
// run (strike_table_open, strike_table_reach): `DefenseRoll`'s ($00595E7C) blocks and their dice,
// the first strike's dam2 distribution (strike_first) over 0..dmax with the Doom arm's `offset`,
// and, once a row's figure loop reaches a strike, the spill count, the smallest block count of
// nonzero probability `block_min`, the spill loop (spill_build) and the transitions from each front
// figure of 0..hp damage, the target's HpPerFigure, one per distinct (damage added, `topfdam`
// left): those from front figure t at entries start[t] to start[t + 1] - 1, the largest damage any
// of them adds `inc_max`. `ready` is 0 before the first part, 1 after it, and 2 after the
// transitions.
typedef struct {
  int32_t ready;
  int64_t def_dice,dmax,offset,spills,block_min,inc_max;
  Doubles block,first,spill;
  StrikeTransitions trans;
  BUFFER(int32_t) start;
} StrikeTable;

// The Caster kernels' scratch buffers, in the arena, emptied per run (frontier_engine_start): the
// kernels' working buffers, each step's strike table (by its index in the plan), and the pool of
// the call outcomes the core's strike cache names (scratch.strike_cache, click_call_outcomes).
typedef struct {
  Doubles hit,block,blur,excess,spilled,chain[2],totals,poison,alive,kills,touch,f00[2],f08,work;
  StrikeTransitions row_trans;
  BUFFER(DrainPath) drain[2];
  CallTable target,out;
  Doubles spell_figure,spell_sum[2],spell_spill;
  Outcomes spell;
  Doubles card_touch[2];
  StrikeTable table[CLICK_MAX_STEPS];
  BUFFER(CallOutcome) pool;
  int32_t pool_count;
} CasterKernelScratch;
static CasterKernelScratch kernel;

// The Caster start of a run (frontier_start): the kernels' buffers emptied, and on a card run the
// card sink started (card_start, native/solver_core/card.c).
static void frontier_engine_start(int card_run){
  kernel=(CasterKernelScratch){0};
  card_call.weight=0;
  if(card_run)card_start();
}

static uint32_t call_hash(const int64_t *kind,const int64_t *attacker,int64_t raw){
  uint32_t h=2166136261u;
  for(int i=0;i<=FRONTIER_OUTCOME_KINDS+SIDE_WORDS;i++){
    uint64_t value=(uint64_t)(i<FRONTIER_OUTCOME_KINDS?kind[i]:
      i<FRONTIER_OUTCOME_KINDS+SIDE_WORDS?attacker[i-FRONTIER_OUTCOME_KINDS]:raw);
    h=(h^(uint32_t)value)*16777619u;
    h=(h^(uint32_t)(value>>32))*16777619u;
  }
  return h;
}
static void call_clear(CallTable *t){
  t->count=0;
  for(int32_t i=0;i<t->slot_count;i++)t->slots[i]=0;
}
// Adds probability `p` to the outcome of damage `kind`, attacker words `attacker` and drain `raw`
// in `t`.
static SolveStatus call_add(CallTable *t,const int64_t *kind,const int64_t *attacker,int64_t raw,
                            double p){
  if(p==0)return SOLVE_OK;
  if(t->slot_count){
    int32_t mask=t->slot_count-1,slot=(int32_t)(call_hash(kind,attacker,raw)&(uint32_t)mask);
    for(;t->slots[slot];slot=(slot+1)&mask){
      CallOutcome *o=&t->list.at[t->slots[slot]-1];
      int same=o->raw==raw;
      for(int i=0;i<FRONTIER_OUTCOME_KINDS&&same;i++)same=o->kind[i]==kind[i];
      for(int i=0;i<SIDE_WORDS&&same;i++)same=o->attacker[i]==attacker[i];
      if(same){o->probability+=p;return SOLVE_OK;}
    }
  }
  SolveStatus status=buffer_fit(t->list,(int64_t)t->count+1);
  if(status)return status;
  if(((int64_t)t->count+1)*2>t->slot_count){
    int64_t grown=t->slot_count?(int64_t)t->slot_count*2:1024;
    if(grown>INT32_MAX)return SOLVE_CAPACITY;
    int32_t *slots=arena_allocate((uint64_t)grown*sizeof *slots),mask=(int32_t)grown-1;
    if(!slots)return SOLVE_CAPACITY;
    for(int32_t i=0;i<=mask;i++)slots[i]=0;
    for(int32_t n=0;n<t->count;n++){
      const CallOutcome *o=&t->list.at[n];
      int32_t slot=(int32_t)(call_hash(o->kind,o->attacker,o->raw)&(uint32_t)mask);
      while(slots[slot])slot=(slot+1)&mask;
      slots[slot]=n+1;
    }
    t->slots=slots;t->slot_count=(int32_t)grown;
  }
  CallOutcome *o=&t->list.at[t->count];
  for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++)o->kind[i]=kind[i];
  for(int i=0;i<SIDE_WORDS;i++)o->attacker[i]=attacker[i];
  o->raw=raw;
  o->probability=p;
  int32_t mask=t->slot_count-1,slot=(int32_t)(call_hash(kind,attacker,raw)&(uint32_t)mask);
  while(t->slots[slot])slot=(slot+1)&mask;
  t->slots[slot]=++t->count;
  return SOLVE_OK;
}

// Whether a call of `c` can write its attacker's record: Life Steal's `Combatheal(au, i, True,
// False)` ($005B2D3D) or Blood Sucker's `Combatheal(au, BloodsuckerHealing, False, True)`
// ($005B3290), each made unless simul, in a call its exits do not end.
static int call_heals(const ApplyAttackCall *c){
  return !c->exits&&!c->simul&&(c->lifesteal||c->bloodsucker);
}
// The attacker's row words after the outcome `o` of a call of `c` on a row whose attacker words are
// `attacker`, into `out`: where the call heals, the words `Combatheal` ($005B1260..$005B15BE)
// writes (Totaldamage, Irrecoverabledamage, Undeaddamage and bonushp) as its heals left them in
// `o`, and every other the row's, which no call writes; else the row's.
static void call_outcome_attacker(const ApplyAttackCall *c,const CallOutcome *o,
                                  const int64_t *attacker,int64_t *out){
  for(int i=0;i<SIDE_WORDS;i++)out[i]=attacker[i];
  if(!call_heals(c))return;
  out[ROW_Totaldamage]=o->attacker[ROW_Totaldamage];
  out[ROW_Irrecoverabledamage]=o->attacker[ROW_Irrecoverabledamage];
  out[ROW_Undeaddamage]=o->attacker[ROW_Undeaddamage];
  out[ROW_bonushp]=o->attacker[ROW_bonushp];
}

// The words of `ResistanceRoll` at threshold `save` returning more than 0: `Random(10) + 1 > save`,
// the faces v >= save of `Random(10)` ($00595D1A..$00595D48).
static RandomWords resistance_fail_words(int64_t save){
  return RANDOM_WORDS-Random_words_below(10,save);
}
// The words of `ResistanceRoll` at threshold `save` returning the margin `m` >= 1: the face
// save + m - 1 of `Random(10)`.
static RandomWords resistance_margin_words(int64_t save,int64_t m){
  int64_t v=save+m-1;
  return v<0||v>9?0:Random_face_words(10,v);
}
// The words of `Random(100) < bound`.
static RandomWords percent_words(int64_t bound){
  return Random_words_below(100,bound);
}
// The distribution of `rolls` independent rolls each succeeding on `words`, in `out` (rolls + 1
// entries); none where `rolls` <= 0.
static SolveStatus successes(Doubles *out,int64_t rolls,RandomWords words){
  if(rolls<0)rolls=0;
  if(rolls>INT32_MAX-1)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(*out,rolls+1);
  if(status)return status;
  binomial((int)rolls,words_probability(words),out->at);
  return SOLVE_OK;
}

// `@Units@DefenseRoll(def, todef)`'s blocks ($00595E7C..$00595EE9), in `out`, def + 1 entries (one
// where def <= 0): its dice past `ToDefendCap` roll at `ToDefendCappedValue` where To Defend exceeds
// it ($00595E9E..$00595EBD).
static SolveStatus defense_pmf(int64_t def,int64_t todef,Doubles *blocks,int64_t *dice){
  if(def<0)def=0;
  if(def>INT32_MAX-1)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(*blocks,def+1);
  if(status)return status;
  int64_t near=def<VAR_TODEFENDCAP?def:VAR_TODEFENDCAP;
  if(near<0)near=0;
  double *out=blocks->at;
  binomial((int)near,words_probability(percent_words(todef)),out);
  for(int64_t k=near+1;k<=def;k++)out[k]=0;
  double p=words_probability(percent_words(todef>VAR_TODEFENDCAPPEDVALUE?
    VAR_TODEFENDCAPPEDVALUE:todef));
  for(int64_t die=near;die<def;die++)for(int64_t k=die+1;k>=0;k--)
    out[k]=out[k]*(1-p)+(k?out[k-1]*p:0);
  *dice=def;
  return SOLVE_OK;
}

// `Round(x / 100.0)` of an integer x: `@System@@ROUND` rounds to nearest, ties to even
// ($005B2ED9..$005B2F1E; `Reference docs/CoM2 data tables.md`, *Supernatural minimum damage*).
static int64_t round_hundredths(int64_t x){
  int64_t q=x/100,r=x%100;
  if(r>50||(r==50&&(q&1)))q++;
  else if(r<-50||(r==-50&&(q&1)))q--;
  return q;
}

// One figure's strike ($005B2E6F..$005B3145) up to its spill loop, against the table `t`'s blocks:
// dam2's distribution, in t->first, over 0..t->dmax, and the damage the Doom arm adds to TotalDamage
// before it, t->offset.
static SolveStatus strike_first(const ApplyAttackCall *c,StrikeTable *t){
  SolveStatus status;
  if(c->doom){
    // The Doom arm: dam2 := 0 and TotalDamage gains the Doom damage ($005B2E76..$005B2EAF).
    if((status=buffer_fit(t->first,1)))return status;
    t->first.at[0]=1;t->dmax=0;t->offset=c->doom_damage;
    return SOLVE_OK;
  }
  int64_t atk=c->atk<0?0:c->atk;
  // `AttackRoll(atk, tohit)` ($00595E24..$00595E7C): each die hits on `Random(100) < tohit`, To Hit
  // floored at 10.
  if((status=successes(&kernel.hit,atk,percent_words(c->tohit<10?10:c->tohit))))return status;
  int64_t top=atk;
  for(int64_t h=0;h<=atk;h++){
    int64_t sd=round_hundredths(checked_mul(h-VAR_SUPERNATURALSTARTS,VAR_SUPERNATURALRATIO,
      "ApplyAttack: the Supernatural product overflows."));
    if(c->supernatural&&sd>top)top=sd;
  }
  if(top>INT32_MAX-1)return SOLVE_CAPACITY;
  if((status=buffer_fit(t->first,top+1))||(status=buffer_fit(kernel.work,atk+1)))return status;
  double *first=t->first.at,*hit=kernel.hit.at;
  const double *block=t->block.at;
  for(int64_t d=0;d<=top;d++)first[d]=0;
  for(int64_t h=0;h<=atk;h++)if(hit[h]>0){
    // Blur and Invisibility's loop removes each of the dam3 hits on `Random(100) < redper`
    // ($005B2FD7..$005B3010).
    double *left=kernel.work.at;
    for(int64_t n=0;n<=h;n++)left[n]=0;
    if(c->redper>0&&h>0){
      if((status=successes(&kernel.blur,h,percent_words(c->redper))))return status;
      for(int64_t r=0;r<=h;r++)left[h-r]=kernel.blur.at[r];
    }else left[h]=1;
    int64_t sd=round_hundredths((h-VAR_SUPERNATURALSTARTS)*VAR_SUPERNATURALRATIO);
    for(int64_t n=0;n<=h;n++)if(left[n]>0)for(int64_t b=0;b<=t->def_dice;b++){
      double w=hit[h]*left[n]*block[b];
      if(w==0)continue;
      int64_t d=n-b-c->invulnerability;                         // $005B3018..$005B3066
      if(d<0)d=0;                                               // $005B3066..$005B3071
      if(c->supernatural&&d<sd)d=sd;                            // $005B3075..$005B308E
      first[d]+=w;
    }
  }
  t->dmax=top;t->offset=0;
  return SOLVE_OK;
}

// The spill loop from a front figure of no damage ($005B309E..$005B3145, `topfdam` 0), against the
// table `t`: for each dam2 d in 0..t->dmax, the distribution of the spills it books and the
// remainder it leaves, in t->spill at [(d * (spills + 1) + n) * (hp + 1) + r], n spills of hp and
// remainder r.
static SolveStatus spill_build(const ApplyAttackCall *c,int64_t hp,StrikeTable *t){
  int64_t spills=t->spills,stride=(spills+1)*(hp+1);
  int64_t size=(t->dmax+1)*stride;
  if(size>INT32_MAX)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(t->spill,size);
  if(status)return status;
  double *g=t->spill.at;
  for(int64_t i=0;i<size;i++)g[i]=0;
  for(int64_t d=0;d<=t->dmax;d++){
    double *gd=g+d*stride;
    if(d<=hp){gd[d]=1;continue;}
    // `while dam2 + topfdam > enemyhpperfigure`: the front figure's hp booked, and a fresh
    // DefenseRoll and Invulnerability off the rest ($005B30A0..$005B3130).
    for(int64_t b=0;b<=t->def_dice;b++){
      double w=t->block.at[b];
      if(w==0)continue;
      int64_t rest=d-hp-b-c->invulnerability;
      if(rest<0)rest=0;
      const double *gr=g+rest*stride;
      for(int64_t n=0;n<spills;n++)for(int64_t r=0;r<=hp;r++)
        gd[(n+1)*(hp+1)+r]+=w*gr[n*(hp+1)+r];
    }
  }
  return SOLVE_OK;
}

// The spill loop after the first spill from an excess e = dam2 + topfdam - hp of 1 or more: the
// first spill books the rest of the front figure, hp - topfdam ($005B30A0..$005B30E3), then
// topfdam := 0, and a fresh DefenseRoll and Invulnerability come off the rest, e
// ($005B30E3..$005B3130), so the spills and remainder that follow depend on dam2 and topfdam only
// through e. For each e in lo..hi, their distribution in kernel.excess at
// [((e - lo) * (spills + 1) + s) * (hp + 1) + r], s further spills of hp and remainder r. A block
// count that leaves more than t->dmax adds nothing here; strike_from refuses the excesses that
// reach one.
static SolveStatus excess_build(const ApplyAttackCall *c,int64_t hp,const StrikeTable *t,int64_t lo,
                                int64_t hi){
  if(hi<lo)return SOLVE_OK;
  int64_t stride=(t->spills+1)*(hp+1);
  if(hi-lo+1>INT32_MAX/stride)return SOLVE_CAPACITY;
  int64_t size=(hi-lo+1)*stride;
  SolveStatus status=buffer_fit(kernel.excess,size);
  if(status)return status;
  double *x=kernel.excess.at;
  for(int64_t i=0;i<size;i++)x[i]=0;
  for(int64_t e=lo;e<=hi;e++){
    double *xe=x+(e-lo)*stride;
    for(int64_t b=0;b<=t->def_dice;b++){
      double w=t->block.at[b];
      if(w==0)continue;
      int64_t rest=e-b-c->invulnerability;
      if(rest<0)rest=0;
      if(rest>t->dmax)continue;
      const double *gr=t->spill.at+rest*stride;
      for(int64_t i=0;i<stride;i++)xe[i]+=w*gr[i];
    }
  }
  return SOLVE_OK;
}

// Appends to `out` at entry `at` the transition of probability `p` that adds `inc` to TotalDamage
// and leaves `topfdam` `top`.
static SolveStatus transition_add(StrikeTransitions *out,int32_t at,double p,int64_t inc,
                                  int64_t top){
  SolveStatus status;
  if((status=buffer_fit(out->p,(int64_t)at+1))||(status=buffer_fit(out->inc,(int64_t)at+1))||
    (status=buffer_fit(out->top,(int64_t)at+1)))return status;
  out->p.at[at]=p;out->inc.at[at]=inc;out->top.at[at]=top;
  return SOLVE_OK;
}

// One figure's strike from a front figure of `top` damage, against the table `t` and the spill
// loop from each excess in kernel.excess (excess_build, its first excess `lo`), as transitions in
// `out` from entry `start`, `*count` of them, one per distinct (damage added, `topfdam` left): the
// damage it adds to TotalDamage, the `topfdam := dam2` it leaves ($005B3158), and its probability.
// SOLVE_INVALID_DESCRIPTOR where a transition adds negative damage, or where a spill's DefenseRoll
// of nonzero probability leaves more than t->dmax.
static SolveStatus strike_from(const ApplyAttackCall *c,int64_t hp,int64_t top,const StrikeTable *t,
                               int64_t lo,StrikeTransitions *out,int32_t start,int32_t *count){
  int64_t spills=t->spills,stride=(spills+1)*(hp+1);
  int32_t n=0;
  SolveStatus status;
  if((status=buffer_fit(kernel.spilled,stride)))return status;
  double *z=kernel.spilled.at;
  for(int64_t i=0;i<stride;i++)z[i]=0;
  int spilled=0;
  for(int64_t d=0;d<=t->dmax;d++){
    double w=t->first.at[d];
    if(w==0)continue;
    if(d+top<=hp){
      // No spill: TotalDamage gains dam2 and topfdam := dam2 ($005B3145..$005B315B).
      if((status=transition_add(out,start+n,w,t->offset+d,d)))return status;
      n++;
      continue;
    }
    // A spill ($005B30A0..$005B3130): the loop from the excess e (excess_build).
    int64_t e=d+top-hp;
    if(e-t->block_min-c->invulnerability>t->dmax)return SOLVE_INVALID_DESCRIPTOR;
    const double *xe=kernel.excess.at+(e-lo)*stride;
    for(int64_t i=0;i<stride;i++)z[i]+=w*xe[i];
    spilled=1;
  }
  // The spills' TotalDamage gains hp - topfdam + s * hp + r, and topfdam := r. Only from a front
  // figure of hp does one, (0 spills, remainder 0), add what a no-spill dam2 adds and leave its
  // topfdam: dam2 0's, the first transition, which it joins where dam2 0 has one.
  if(spilled)for(int64_t s=0;s<=spills;s++)for(int64_t r=0;r<=hp;r++){
    double p=z[s*(hp+1)+r];
    if(p==0)continue;
    int64_t inc=t->offset+hp-top+s*hp+r;
    if(n&&out->inc.at[start]==inc&&out->top.at[start]==r){out->p.at[start]+=p;continue;}
    if((status=transition_add(out,start+n,p,inc,r)))return status;
    n++;
  }
  for(int32_t e=start;e<start+n;e++)if(out->inc.at[e]<0)return SOLVE_INVALID_DESCRIPTOR;
  *count=n;
  return SOLVE_OK;
}

// The first part of step `t`'s strike table for the call `c`: `DefenseRoll`'s blocks and the first
// strike's dam2 (strike_first), made where the table has neither.
static SolveStatus strike_table_open(const ApplyAttackCall *c,StrikeTable *t){
  if(t->ready)return SOLVE_OK;
  SolveStatus status;
  if((status=defense_pmf(c->def,c->todef,&t->block,&t->def_dice))||(status=strike_first(c,t)))
    return status;
  t->ready=1;
  return SOLVE_OK;
}
// The rest of the strike table `t` of the call `c` against a target of HpPerFigure `hp`, made where
// the table lacks it: the spill count, the spill loop and the transitions from each front figure of
// 0..hp damage, whose excesses lie in 1..dmax. SOLVE_NATIVE_GAP where the spill loop
// ($005B309E..$005B3145) would not end, a spill taking no HP off.
static SolveStatus strike_table_reach(const ApplyAttackCall *c,int64_t hp,StrikeTable *t){
  if(t->ready==2)return SOLVE_OK;
  // `while dam2 + topfdam > enemyhpperfigure` ends only where each spill takes hp >= 1 off.
  if(hp<1)return SOLVE_NATIVE_GAP;
  if(hp+2>INT32_MAX/2)return SOLVE_CAPACITY;
  t->spills=t->dmax/hp+1;
  t->block_min=0;
  while(t->block_min<t->def_dice&&t->block.at[t->block_min]==0)t->block_min++;
  SolveStatus status=spill_build(c,hp,t);
  if(!status)status=excess_build(c,hp,t,1,t->dmax);
  if(!status)status=buffer_fit(t->start,hp+2);
  if(status)return status;
  int32_t used=0;
  t->inc_max=0;
  for(int64_t top=0;top<=hp;top++){
    int32_t n;
    t->start.at[top]=used;
    if((status=strike_from(c,hp,top,t,1,&t->trans,used,&n)))return status;
    for(int32_t e=used;e<used+n;e++)if(t->trans.inc.at[e]>t->inc_max)t->inc_max=t->trans.inc.at[e];
    used+=n;
  }
  t->start.at[hp+1]=used;
  t->ready=2;
  return SOLVE_OK;
}

// The figure loop's Destruction and touch chain on Result.field_00 ($005B29A6..$005B2DC8): from
// the distribution in kernel.f00[*bank] over 0..*width - 1, each of `figures` figures adds
// HpPerFigure on each failed Exorcise and Stoning Touch roll, then a failed Destruction roll
// assigns field_00 := 150 ($005B2DC2).
static SolveStatus f00_chain(const ApplyAttackCall *c,int64_t hp,int64_t figures,int32_t *bank,
                             int64_t *width){
  double pe=c->exorcise?words_probability(resistance_fail_words(c->exorcise_save)):0;
  double ps=c->stoningtouch?words_probability(resistance_fail_words(c->stoningtouch_save)):0;
  double pd=c->destruction?words_probability(resistance_fail_words(c->destruction_save)):0;
  SolveStatus status;
  for(int64_t f=0;f<figures;f++){
    int64_t next=*width+2*hp;
    if(next<151)next=151;
    if(next>INT32_MAX)return SOLVE_CAPACITY;
    int32_t to=1-*bank;
    if((status=buffer_fit(kernel.f00[to],next))||(status=buffer_fit(kernel.f00[*bank],next)))
      return status;
    double *src=kernel.f00[*bank].at,*dst=kernel.f00[to].at;
    for(int64_t v=*width;v<next;v++)src[v]=0;
    for(int64_t v=0;v<next;v++)dst[v]=0;
    for(int64_t v=0;v<*width;v++)if(src[v]>0){
      double w=src[v];
      double e[2]={1-pe,pe},s[2]={1-ps,ps};
      for(int i=0;i<2;i++)for(int j=0;j<2;j++){
        double p=w*e[i]*s[j];
        if(p==0)continue;
        dst[150]+=p*pd;
        dst[v+(i+j)*hp]+=p*(1-pd);
      }
    }
    *width=next;*bank=to;
  }
  return SOLVE_OK;
}

// The non-area spill of one attack's `dam` past a front figure ($005C1750..$005C188C): while
// `dam + topfdam > hp`, the front figure's rest `hp - topfdam` is booked, `dam` loses it, a fresh
// DefenseRoll and Invulnerability come off it, floored at 0, and `topfdam` is 0; then the rest is
// booked. From `topfdam` 0, the distribution of the booked total for each `dam` d in 0..dmax, in
// kernel.spell_spill at [d * (dmax + 1) + v]: a spill leaves d - hp or less, so each row reads
// only rows below it.
static SolveStatus DamageSpell_spill_build(const DamageSpellCall *c,int64_t hp,int64_t dmax,
                                           int64_t def_dice){
  const int64_t stride=dmax+1;
  if(stride>46340)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(kernel.spell_spill,stride*stride);
  if(status)return status;
  double *g=kernel.spell_spill.at;
  for(int64_t i=0;i<stride*stride;i++)g[i]=0;
  for(int64_t d=0;d<=dmax;d++){
    double *gd=g+d*stride;
    if(d<=hp){gd[d]=1;continue;}                                // $005C1850..$005C186D false
    for(int64_t b=0;b<=def_dice;b++){                           // $005C1785..$005C184B
      double w=kernel.block.at[b];
      if(w==0)continue;
      int64_t rest=d-hp-b-c->invulnerability;
      if(rest<0)rest=0;
      const double *gr=g+rest*stride;
      for(int64_t v=0;v+hp<=dmax;v++)gd[v+hp]+=w*gr[v];
    }
  }
  return SOLVE_OK;
}

// The outcomes of one `DamageSpell` call of `c` ($005C133D..$005C1926) on a row whose target side
// `ts` has words `target`: in *outcomes, *count of them, which hold until the next DamageSpell call.
// An area spell's attack count is the target's LivingFigures ($005C133D..$005C1355), and another's
// 1; each attack is `AttackRoll(str, hitchance) - DefenseRoll(def, defendchance)`, less
// Invulnerability, floored at 0; an area spell's attack is capped at HpPerFigure and the attacks
// added, and another's spills past the front figure's damage `TopFigureDamage` ($005C165B) as
// DamageSpell_spill_build books it; Doom's total is `str * nofattacks`. SOLVE_NATIVE_GAP where
// LivingFigures or TopFigureDamage divides by zero, or an attack meets no HP.
static SolveStatus DamageSpell_outcomes(const DamageSpellCall *c,int ts,const int64_t *target,
  const FrontierOutcome **outcomes,int32_t *count){
  SolveStatus status;
  *outcomes=0;*count=0;
  int32_t n_out=0;
  FrontierOutcome o={{0},1};
  if(c->immune){                                                // $005C12E5..$005C133D
    if((status=outcome_add(&kernel.spell,&n_out,&o)))return status;
    *outcomes=kernel.spell.at;*count=n_out;
    return SOLVE_OK;
  }
  int64_t n=1,top;
  if(c->area&&LivingFigures(ts,target,&n))return SOLVE_NATIVE_GAP;  // $005C133D..$005C1355
  if(TopFigureDamage(ts,target,&top))return SOLVE_NATIVE_GAP;   // $005C165B..$005C1663
  if(c->doom){                                                  // $005C1666..$005C167C
    o.kind[c->kind]=checked_mul(c->str,n,"DamageSpell: the Doom total overflows.");
    if((status=outcome_add(&kernel.spell,&n_out,&o)))return status;
    *outcomes=kernel.spell.at;*count=n_out;
    return SOLVE_OK;
  }
  if(n<=0){                                                     // the loop runs no attack
    if((status=outcome_add(&kernel.spell,&n_out,&o)))return status;
    *outcomes=kernel.spell.at;*count=n_out;
    return SOLVE_OK;
  }
  int64_t hp=row_side[ts].hp_per_figure;
  if(hp<1)return SOLVE_NATIVE_GAP;
  int64_t str=c->str<0?0:c->str,cap=str<hp?str:hp,def_dice;
  if(!c->area){
    if(top<0||top>=hp)return SOLVE_NATIVE_GAP;
    if((status=successes(&kernel.hit,str,percent_words(c->hitchance<10?10:c->hitchance)))||
      (status=defense_pmf(c->def,c->todef,&kernel.block,&def_dice))||
      (status=buffer_fit(kernel.spell_figure,str+1)))return status;
    double *first=kernel.spell_figure.at;
    for(int64_t d=0;d<=str;d++)first[d]=0;
    for(int64_t h=0;h<=str;h++)for(int64_t b=0;b<=def_dice;b++){  // $005C1696..$005C174C
      double w=kernel.hit.at[h]*kernel.block.at[b];
      if(w==0)continue;
      int64_t d=h-b-c->invulnerability;
      if(d<0)d=0;
      first[d]+=w;
    }
    if((status=DamageSpell_spill_build(c,hp,str,def_dice)))return status;
    const double *g=kernel.spell_spill.at;
    for(int64_t v=0;v<=str;v++){
      double p=0;
      for(int64_t d=0;d<=str;d++)if(first[d]>0){
        if(d+top<=hp){if(v==d)p+=first[d];continue;}            // $005C1850..$005C186D false
        // The first spill books the front figure's rest, hp - topfdam, and the rest, d - hp +
        // topfdam, loses a fresh DefenseRoll and Invulnerability ($005C1785..$005C184B).
        for(int64_t b=0;b<=def_dice;b++){
          double w=kernel.block.at[b];
          if(w==0)continue;
          int64_t rest=d-hp+top-b-c->invulnerability;
          if(rest<0)rest=0;
          const int64_t u=v-(hp-top);
          if(u>=0&&u<=str)p+=first[d]*w*g[rest*(str+1)+u];
        }
      }
      if(p>0){                                                  // $005C18B6..$005C1926
        FrontierOutcome t={{0},p};
        t.kind[c->kind]=v;
        if((status=outcome_add(&kernel.spell,&n_out,&t)))return status;
      }
    }
    *outcomes=kernel.spell.at;*count=n_out;
    return SOLVE_OK;
  }
  if((status=successes(&kernel.hit,str,percent_words(c->hitchance<10?10:c->hitchance)))||
    (status=defense_pmf(c->def,c->todef,&kernel.block,&def_dice))||
    (status=buffer_fit(kernel.spell_figure,cap+1)))return status;
  double *figure=kernel.spell_figure.at;
  for(int64_t d=0;d<=cap;d++)figure[d]=0;
  for(int64_t h=0;h<=str;h++)for(int64_t b=0;b<=def_dice;b++){  // $005C1696..$005C176E
    double w=kernel.hit.at[h]*kernel.block.at[b];
    if(w==0)continue;
    int64_t d=h-b-c->invulnerability;
    if(d<0)d=0;
    if(d>hp)d=hp;
    figure[d]+=w;
  }
  int64_t width=n*cap+1;
  if(width>INT32_MAX)return SOLVE_CAPACITY;
  if((status=buffer_fit(kernel.spell_sum[0],width))||(status=buffer_fit(kernel.spell_sum[1],width)))
    return status;
  int32_t bank=0;
  double *sum=kernel.spell_sum[0].at;
  for(int64_t v=0;v<width;v++)sum[v]=0;
  sum[0]=1;
  for(int64_t f=0;f<n;f++){
    double *src=kernel.spell_sum[bank].at,*dst=kernel.spell_sum[1-bank].at;
    for(int64_t v=0;v<width;v++)dst[v]=0;
    for(int64_t v=0;v<=f*cap;v++)if(src[v]>0)for(int64_t d=0;d<=cap;d++)dst[v+d]+=src[v]*figure[d];
    bank=1-bank;
  }
  sum=kernel.spell_sum[bank].at;
  for(int64_t v=0;v<width;v++)if(sum[v]>0){                     // $005C18B6..$005C1926
    FrontierOutcome t={{0},sum[v]};
    t.kind[c->kind]=v;
    if((status=outcome_add(&kernel.spell,&n_out,&t)))return status;
  }
  *outcomes=kernel.spell.at;*count=n_out;
  return SOLVE_OK;
}

// On the card's run, a touch rider of the figure loop's Result.field_00 chain (f00_chain) over
// `figures` figures, into the card sink as rider `key` at probability `weight`: the HpPerFigure
// `hp` each figure's failed roll of chance `p` adds, as the last failed Destruction roll's
// assignment `field_00 := 150` ($005B2DC2) (chance `pd` per figure, after the figure's own touches)
// leaves it.
static SolveStatus card_touch_rider(int key,double p,double pd,int64_t figures,int64_t hp,
                                    double weight){
  if(figures>INT32_MAX-1)return SOLVE_CAPACITY;
  SolveStatus status;
  if((status=buffer_fit(kernel.card_touch[0],figures+1))||
    (status=buffer_fit(kernel.card_touch[1],figures+1)))return status;
  int bank=0;
  double *dist=kernel.card_touch[0].at;
  for(int64_t c=0;c<=figures;c++)dist[c]=0;
  dist[0]=1;
  for(int64_t f=0;f<figures;f++){
    const double *src=kernel.card_touch[bank].at;
    double *dst=kernel.card_touch[1-bank].at;
    for(int64_t c=0;c<=figures;c++)dst[c]=0;
    for(int64_t c=0;c<=f;c++)if(src[c]>0){
      dst[0]+=src[c]*pd;
      dst[c]+=src[c]*(1-pd)*(1-p);
      dst[c+1]+=src[c]*(1-pd)*p;
    }
    bank=1-bank;
  }
  dist=kernel.card_touch[bank].at;
  for(int64_t c=0;c<=figures;c++)if(dist[c]>0)card_call_rider(key,c*hp,weight*dist[c]);
  return SOLVE_OK;
}

// The outcomes of one `ApplyAttack` call of `c` with `figs` attacking figures, on a row whose
// attacker side `as` has words `attacker` and whose target side `ts` has words `target`, with the
// call's step's strike table `t` (StrikeTable): in *outcomes, *count of them, which hold until the
// next call. `immolation` lists the `DamageSpell` outcomes of Immolation's call ($005B2527) against
// the target, `immolation_count` of them, where c->immolation; its dice are its own. Of the target
// it reads `Totaldamage` alone (TopFigureDamage, LivingFigures), and of the attacker the words
// `Combatheal` reads, where it heals (call_heals); an outcome's attacker words are its heals'
// (call_outcome_attacker). SOLVE_NATIVE_GAP where the call divides by zero or its spill loop does
// not end, on any outcome of nonzero probability. On the card's run it tallies into the card sink,
// at the row's probability, the Cause Fear draws that remove the attacker's figures (card_fear),
// and each rider's marginal: given the row and the figures Fear leaves, each rider is the sum of
// its own draws, so its marginal is its draws' distribution weighted by the figures'
// (card_call_rider).
// `part` (CALL_*) is the part of the outcomes made: their joint; their damage alone, each with the
// row's attacker words, as the call's heals do not change what it deals (a figure's strikes,
// touches and Life Steal margins read the target and `figs`, never the healed record); or the
// attacker's heals alone, each with no damage, for which the target's outcomes are made only where
// Blood Sucker's heal reads whether the result is positive.
enum { CALL_JOINT, CALL_DAMAGE, CALL_HEALS };
static SolveStatus ApplyAttack_outcomes(const ApplyAttackCall *c,StrikeTable *t,int as,
  const int64_t *attacker,int ts,const int64_t *target,int64_t figs,
  const FrontierOutcome *immolation,int32_t immolation_count,int part,
  const CallOutcome **outcomes,int32_t *count){
  SolveStatus status;
  int64_t zero[FRONTIER_OUTCOME_KINDS]={0};
  call_clear(&kernel.out);
  *outcomes=0;*count=0;
  int64_t top;
  if(TopFigureDamage(ts,target,&top))return SOLVE_NATIVE_GAP;   // $005B199E
  const int card_run=frontier.card;
  if(card_run&&part!=CALL_JOINT)HALT("ApplyAttack_outcomes: the card's run makes the joint.");
  const int healing=part!=CALL_DAMAGE,targets=part!=CALL_HEALS||c->bloodsucker;
  const double w=card_call.weight;
  if(c->exits||figs<=0){                                        // $005B19D9..$005B19DD
    if((status=call_add(&kernel.out,zero,attacker,0,1)))return status;
    if(card_run){
      if(c->fear&&!c->exits&&(status=card_fear(as,0,w)))return status;
      card_call_rider(CARD_RIDER_MELEE,0,w);
    }
    *outcomes=kernel.out.list.at;*count=kernel.out.count;
    return SOLVE_OK;
  }
  if(c->immolation&&!immolation_count)return SOLVE_INVALID_DESCRIPTOR;
  FrontierOutcome none={{0},1};
  if(!c->immolation){immolation=&none;immolation_count=1;}
  int64_t hp=row_side[ts].hp_per_figure;
  // Melee Fear: each figure that fails `ResistanceRoll(au, Death, -3)` is lost ($005B1D37..$005B1D8D).
  if((status=successes(&kernel.touch,figs,c->fear?resistance_fail_words(c->fear_save):0)))
    return status;
  if((status=buffer_fit(kernel.alive,figs+1)))return status;
  double *alive=kernel.alive.at;
  for(int64_t k=0;k<=figs;k++)alive[k]=kernel.touch.at[figs-k];
  if(card_run&&c->fear)for(int64_t k=0;k<=figs;k++)
    if(alive[k]>0&&(status=card_fear(as,figs-k,w*alive[k])))return status;
  if(card_run&&c->immolation)for(int32_t m=0;m<immolation_count;m++)
    card_call_rider(CARD_RIDER_IMMOLATION,outcome_total(immolation[m].kind),
      w*immolation[m].probability);
  // The strike's parts that hold for every figure, from the step's table.
  if((status=strike_table_open(c,t)))return status;
  int64_t reached=0;
  for(int64_t k=1;k<=figs;k++)if(alive[k]>0)reached=1;
  if(reached&&(status=strike_table_reach(c,hp,t)))return status;
  // The chain's index: 0 for the row's front figure `top` where the table has no transitions from
  // it, then i for front figure i - 1 in 0..hp. A row whose front figure lies in 0..hp starts at
  // its table index, and index 0 has no transitions.
  int64_t tops=hp+2;
  if(tops>INT32_MAX/2)return SOLVE_CAPACITY;
  int64_t inc_max=reached?t->inc_max:0,first_index=0;
  int32_t row_count=0;
  if(reached){
    if(top>=0&&top<=hp)first_index=top+1;
    else{
      // The row's excesses: dam2 + top - hp over the dam2 that spill.
      int64_t lo=top-hp>1?top-hp:1,hi=t->dmax+top-hp;
      if((status=excess_build(c,hp,t,lo,hi))||
        (status=strike_from(c,hp,top,t,lo,&kernel.row_trans,0,&row_count)))return status;
      for(int32_t e=0;e<row_count;e++)
        if(kernel.row_trans.inc.at[e]>inc_max)inc_max=kernel.row_trans.inc.at[e];
    }
  }
  int64_t width=figs*inc_max+1;
  if(width*tops>INT32_MAX)return SOLVE_CAPACITY;
  if((status=buffer_fit(kernel.chain[0],width*tops))||(status=buffer_fit(kernel.chain[1],width*tops)))
    return status;
  int32_t chain=0;
  for(int64_t i=0;i<width*tops;i++)kernel.chain[0].at[i]=0;
  kernel.chain[0].at[first_index*width]=1;
  // The attacker's Life Steal heals: `Combatheal(au, i, True, False)` on each margin unless simul
  // ($005B2D15..$005B2D3D).
  int32_t drains=0,drain_count=1;
  if((status=buffer_fit(kernel.drain[0],1)))return status;
  for(int i=0;i<SIDE_WORDS;i++)kernel.drain[0].at[0].attacker[i]=attacker[i];
  kernel.drain[0].at[0].undead=0;kernel.drain[0].at[0].probability=1;
  // The gaze kill loops over LivingFigures(du), each failure HpPerFigure ($005B25AB..$005B275B).
  int64_t living=0;
  if((c->death_gaze||c->stoning_gaze)&&LivingFigures(ts,target,&living))return SOLVE_NATIVE_GAP;
  for(int64_t f=0;f<=figs;f++){
    if(alive[f]>0&&!targets){
      // The heals alone, without Blood Sucker: each drain path's attacker words.
      for(int32_t a=0;a<drain_count;a++){
        const DrainPath *dp=&kernel.drain[drains].at[a];
        if((status=call_add(&kernel.out,zero,dp->attacker,0,alive[f]*dp->probability)))
          return status;
      }
    }else if(alive[f]>0){
      // The figure loop's TotalDamage after f figures, with f figures' Poison rolls
      // ($005B2E17..$005B2E6D), each failure 1.
      if((status=successes(&kernel.poison,f*c->poison_rolls,c->poison_rolls?
        resistance_fail_words(c->poison_save):0)))return status;
      int64_t poison_n=f*c->poison_rolls,total_width=width+poison_n;
      if(total_width>INT32_MAX)return SOLVE_CAPACITY;
      if((status=buffer_fit(kernel.totals,total_width)))return status;
      double *totals=kernel.totals.at;
      for(int64_t v=0;v<total_width;v++)totals[v]=0;
      for(int64_t i=0;i<tops;i++)for(int64_t v=0;v<width;v++){
        double pv=kernel.chain[chain].at[i*width+v];
        if(pv>0)for(int64_t k=0;k<=poison_n;k++)totals[v+k]+=pv*kernel.poison.at[k];
      }
      // The riders of f figures: their strikes' TotalDamage (Doom's included), and Poison's.
      const double wf=w*alive[f];
      if(card_run){
        for(int64_t v=0;v<width;v++){
          double pv=0;
          for(int64_t i=0;i<tops;i++)pv+=kernel.chain[chain].at[i*width+v];
          if(pv>0)card_call_rider(CARD_RIDER_MELEE,v,wf*pv);
        }
        if(c->poison_rolls)for(int64_t k=0;k<=poison_n;k++)
          card_call_rider(CARD_RIDER_POISON,k,wf*kernel.poison.at[k]);
      }
      // Result.field_08's kill and touch damage: Death Gaze's and f figures' Death Touch.
      int64_t l=c->death_gaze&&living>0?living:0;
      if((status=successes(&kernel.kills,l,c->death_gaze?resistance_fail_words(c->death_gaze_save):0))||
        (status=successes(&kernel.touch,f,c->deathtouch?resistance_fail_words(c->deathtouch_save):0)))
        return status;
      if(card_run){
        if(c->death_gaze)for(int64_t a=0;a<=l;a++)
          card_call_rider(CARD_RIDER_DEATH_GAZE,a*hp,wf*kernel.kills.at[a]);
        if(c->deathtouch)for(int64_t b=0;b<=f;b++)
          card_call_rider(CARD_RIDER_DEATH_TOUCH,b*hp,wf*kernel.touch.at[b]);
      }
      if((status=buffer_fit(kernel.f08,l+f+1)))return status;
      double *f08=kernel.f08.at;
      for(int64_t v=0;v<=l+f;v++)f08[v]=0;
      for(int64_t a=0;a<=l;a++)for(int64_t b=0;b<=f;b++)f08[a+b]+=kernel.kills.at[a]*kernel.touch.at[b];
      // Result.field_00's: Stoning Gaze's kills, then the touch and Destruction chain.
      int64_t sl=c->stoning_gaze&&living>0?living:0;
      if((status=successes(&kernel.kills,sl,c->stoning_gaze?
        resistance_fail_words(c->stoning_gaze_save):0)))return status;
      if(card_run){
        double pd=c->destruction?words_probability(resistance_fail_words(c->destruction_save)):0;
        if(c->stoning_gaze)for(int64_t a=0;a<=sl;a++)
          card_call_rider(CARD_RIDER_STONING_GAZE,a*hp,wf*kernel.kills.at[a]);
        if(c->exorcise&&(status=card_touch_rider(CARD_RIDER_EXORCISE,
          words_probability(resistance_fail_words(c->exorcise_save)),pd,f,hp,wf)))return status;
        if(c->stoningtouch&&(status=card_touch_rider(CARD_RIDER_STONING_TOUCH,
          words_probability(resistance_fail_words(c->stoningtouch_save)),pd,f,hp,wf)))return status;
        if(c->destruction){
          double none=1;
          for(int64_t k=0;k<f;k++)none*=1-pd;
          card_call_rider(CARD_RIDER_DESTRUCTION,0,wf*none);
          card_call_rider(CARD_RIDER_DESTRUCTION,150,wf*(1-none));
        }
      }
      // The target's kinds, per Immolation outcome: Immolation's damage, then the kills, the
      // touches, Destruction's assignment and the routed TotalDamage ($005B316A..$005B320C).
      call_clear(&kernel.target);
      int64_t noone[SIDE_WORDS]={0};
      for(int32_t m=0;m<immolation_count;m++){
        const FrontierOutcome *im=&immolation[m];
        if(im->probability==0)continue;
        int64_t f00_width=im->kind[DAMAGE_irrecoverable]+sl*hp+1;
        if(im->kind[DAMAGE_irrecoverable]<0||f00_width>INT32_MAX)return SOLVE_INVALID_OUTCOME;
        int32_t bank=0;
        if((status=buffer_fit(kernel.f00[0],f00_width)))return status;
        for(int64_t v=0;v<f00_width;v++)kernel.f00[0].at[v]=0;
        for(int64_t a=0;a<=sl;a++)
          kernel.f00[0].at[im->kind[DAMAGE_irrecoverable]+a*hp]+=kernel.kills.at[a];
        if((status=f00_chain(c,hp,f,&bank,&f00_width)))return status;
        for(int64_t x=0;x<f00_width;x++){
          double px=kernel.f00[bank].at[x];
          if(px==0)continue;
          for(int64_t y=0;y<=l+f;y++){
            double py=px*f08[y];
            if(py==0)continue;
            for(int64_t v=0;v<total_width;v++){
              double p=py*totals[v]*im->probability;
              if(p==0)continue;
              int64_t kind[FRONTIER_OUTCOME_KINDS];
              kind[DAMAGE_irrecoverable]=x;
              kind[DAMAGE_undead]=im->kind[DAMAGE_undead]+(c->createundead?v:0);
              kind[DAMAGE_normal]=im->kind[DAMAGE_normal]+y*hp+(c->createundead?0:v);
              if((status=call_add(&kernel.target,kind,noone,0,p)))return status;
            }
          }
        }
      }
      // With the attacker's heals: Life Steal's drain joins the undead kind, then Blood Sucker on
      // a positive result: its damage, and `Combatheal(au, BloodsuckerHealing, False, True)`
      // unless simul ($005B3216..$005B3295).
      for(int32_t a=0;a<drain_count;a++){
        const DrainPath *dp=&kernel.drain[drains].at[a];
        if(card_run&&c->lifesteal){
          // The drain, and the HP its heals restored to the attacker, read on the attacker's row
          // words before and after them (card_heal_hp).
          card_call_rider(CARD_RIDER_LIFE_STEAL,dp->undead,wf*dp->probability);
          card_call_rider(CARD_RIDER_LIFE_STEAL_HEAL,card_heal_hp(as,dp->attacker)
            -card_heal_hp(as,attacker),wf*dp->probability);
        }
        for(int32_t n=0;n<kernel.target.count;n++){
          const CallOutcome *t=&kernel.target.list.at[n];
          int64_t kind[FRONTIER_OUTCOME_KINDS],healed[SIDE_WORDS];
          for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++)kind[i]=t->kind[i];
          for(int i=0;i<SIDE_WORDS;i++)healed[i]=dp->attacker[i];
          kind[DAMAGE_undead]+=dp->undead;
          double p=alive[f]*dp->probability*t->probability;
          if(p==0)continue;
          int sucked=outcome_total(kind)>0&&c->bloodsucker;
          if(sucked){
            kind[DAMAGE_normal]+=VAR_BLOODSUCKERDAMAGE;
            if(healing&&!c->simul&&(status=Combatheal(as,healed,VAR_BLOODSUCKERHEALING,0,1)))
              return status;
          }
          if(card_run&&c->bloodsucker)
            card_call_rider(CARD_RIDER_BLOOD_SUCKER,sucked?VAR_BLOODSUCKERDAMAGE:0,w*p);
          if((status=call_add(&kernel.out,part==CALL_HEALS?zero:kind,
            healed,card_run?dp->undead:0,p)))return status;
        }
      }
    }
    if(f==figs)break;
    // The next figure's strike on the chain over (front figure, TotalDamage).
    int32_t to=1-chain;
    double *src=kernel.chain[chain].at,*dst=kernel.chain[to].at;
    for(int64_t i=0;i<width*tops;i++)dst[i]=0;
    if(reached&&targets)for(int64_t i=0;i<tops;i++){
      // Index 0's transitions are the row's own; index i's the table's from front figure i - 1.
      const StrikeTransitions *from=i?&t->trans:&kernel.row_trans;
      int32_t begin=i?t->start.at[i-1]:0,end=i?t->start.at[i]:row_count;
      for(int64_t v=0;v<width;v++){
        double w=src[i*width+v];
        if(w==0)continue;
        for(int32_t e=begin;e<end;e++){
          int64_t nv=v+from->inc.at[e];
          if(nv>=width)return SOLVE_INVALID_DESCRIPTOR;
          dst[(from->top.at[e]+1)*width+nv]+=w*from->p.at[e];
        }
      }
    }
    chain=to;
    // The next figure's Life Steal: margin m of `ResistanceRoll`, healed at once.
    if(c->lifesteal){
      int32_t next=1-drains,next_count=0;
      for(int32_t a=0;a<drain_count;a++){
        const DrainPath *dp=&kernel.drain[drains].at[a];
        // The margins 1..10 - save of `Random(10) + 1 - save`, and 0 on every other face, which
        // is every face where the save is 10 or more.
        const int64_t top=c->lifesteal_save<10?10-c->lifesteal_save:0;
        for(int64_t m=0;m<=top;m++){
          RandomWords words=m?resistance_margin_words(c->lifesteal_save,m):
            RANDOM_WORDS-resistance_fail_words(c->lifesteal_save);
          if(!words)continue;
          DrainPath step=*dp;
          step.undead+=m;
          step.probability*=words_probability(words);
          if(healing&&!c->simul&&(status=Combatheal(as,step.attacker,m,1,0)))return status;
          int32_t found=-1;
          for(int32_t e=0;e<next_count&&found<0;e++){
            const DrainPath *o=&kernel.drain[next].at[e];
            int same=o->undead==step.undead;
            for(int i=0;i<SIDE_WORDS&&same;i++)same=o->attacker[i]==step.attacker[i];
            if(same)found=e;
          }
          if(found>=0){kernel.drain[next].at[found].probability+=step.probability;continue;}
          if((status=buffer_fit(kernel.drain[next],(int64_t)next_count+1)))return status;
          kernel.drain[next].at[next_count++]=step;
        }
      }
      drains=next;drain_count=next_count;
    }
  }
  *outcomes=kernel.out.list.at;*count=kernel.out.count;
  return SOLVE_OK;
}
