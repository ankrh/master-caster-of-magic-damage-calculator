// The click's terminal: each side's HP at the start of the attack and on a final record the
// planned click (click_plan, native/caster/click.c) leaves, which both sinks read, and the matrix's
// means: solved with the plan's last step taken into them (native_click_solve_means), or over the
// bank a sample leaves (native_click_means). A side's net HP loss is its HP at the start of the
// attack less its HP on its final record, each `TotalHpLeft` floored at zero (CLAUDE.md,
// *Architecture*): the means' expectation of it is the card's expected total (card_final,
// native/caster/card_sink.c).
// Part of the engine module; included by native/caster/engine.c after the click and its sampler,
// not compiled alone.

// Each side's record as the routine's closing `RecalculateUnits(True, -1, -1, -1)` leaves it
// (`Combat.PerformAttacks.pas`:123, :330), for the HP the published total reads. The recalculation
// runs on the side's own prepared state, as its preparation did (CLAUDE.md, *Architecture*: each
// unit is prepared from its own card and the fixed settings), with the side's row words stored on
// its unit. In combat it reads none of the three damage words (`Totaldamage` only where `Iscombat`
// is false, native/caster/recalculate.c, $005A76D3..$005A79D6), so what it leaves for
// `TotalHpLeft` is kept per side and its other row words: `HpPerFigure` and `Units.figures`. A
// side's entries were made from its kept state (click_input), and are forgotten when another state
// is kept for it (closing_forget).
#define CLOSING_KEPT 32
static struct {
  int32_t count;
  struct { int64_t words[SIDE_WORDS]; int64_t hp_per_figure,figures; } entry[CLOSING_KEPT];
} closing[2];
static CasterEngineState closing_state;

static void closing_forget(int side){closing[side].count=0;}

// Side `side`'s `TotalHpLeft` on its row words `w` after the closing recalculation, unclamped.
static int64_t closing_hp(int side,const int64_t *w){
  int32_t found=-1;
  for(int32_t n=0;n<closing[side].count&&found<0;n++){
    int same=1;
    for(int k=0;k<SIDE_WORDS&&same;k++)
      same=k==ROW_Totaldamage||k==ROW_Irrecoverabledamage||k==ROW_Undeaddamage||
        closing[side].entry[n].words[k]==w[k];
    if(same)found=n;
  }
  int64_t hp_per_figure,figures;
  if(found>=0){
    hp_per_figure=closing[side].entry[found].hp_per_figure;
    figures=closing[side].entry[found].figures;
  }else{
    CasterEngineState *g=&closing_state;
    const int64_t u=side+1;
    *g=click_input[side];
    Rec_BaseUnits *b=base_unit(g,u);
    #define CLOSING_PUT(field,word) PUT_STATED(b,field,w[word],CAUSE_CONVENTION, \
      "convention:the click's record at its closing RecalculateUnits")
    CLOSING_PUT(Totaldamage,ROW_Totaldamage);
    CLOSING_PUT(Irrecoverabledamage,ROW_Irrecoverabledamage);
    CLOSING_PUT(Undeaddamage,ROW_Undeaddamage);
    CLOSING_PUT(bonushp,ROW_bonushp);
    CLOSING_PUT(dead,ROW_dead);
    CLOSING_PUT(undeaded,ROW_undeaded);
    CLOSING_PUT(irrecoverable,ROW_irrecoverable);
    CLOSING_PUT(ammo,ROW_ammo);
    #undef CLOSING_PUT
    RecalculateUnits(g,1,-1,-1,-1);                             // $005B3599, $005B3E4F
    hp_per_figure=HpPerFigure(g,u);
    figures=calc_unit(g,u)->figures;
    if(closing[side].count<CLOSING_KEPT){
      int32_t n=closing[side].count++;
      for(int k=0;k<SIDE_WORDS;k++)closing[side].entry[n].words[k]=w[k];
      closing[side].entry[n].hp_per_figure=hp_per_figure;
      closing[side].entry[n].figures=figures;
    }
  }
  return checked_add(checked_mul(hp_per_figure,figures,"TotalHpLeft: the product overflows."),
    -w[ROW_Totaldamage],"TotalHpLeft: the difference overflows.");
}

// Side `side`'s HP at the start of the attack: `TotalHpLeft` of the click's seed record, floored at
// zero.
static SolveStatus click_start_hp(int side,int64_t *hp){
  int64_t w[SIDE_WORDS];
  for(int k=0;k<SIDE_WORDS;k++)w[k]=click_plan.seed[side][k];
  return row_remaining_hp(side,w,hp);
}

// Side `side`'s HP on its final record `record`, floored at zero: after an admitted click, read on
// the closing recalculation's record (closing_hp); a refused click's record is its seed's.
static SolveStatus click_final_hp(int side,const int64_t *record,int64_t *hp){
  if(click_plan.status!=CLICK_ADMITTED)return row_remaining_hp(side,record,hp);
  int64_t value=closing_hp(side,record);
  *hp=value>0?value:0;
  return SOLVE_OK;
}

// --- The matrix's means ---

// A sum kept with its rounding error (Neumaier's compensated summation): a means' solve weighs
// millions of small terms into a total near a side's HP, and each plain addition would round away
// a part of the term below half the total's last place.
typedef struct { double sum,error; } Sum;
static void sum_add(Sum *s,double x){
  double t=s->sum+x;
  if(__builtin_fabs(s->sum)>=__builtin_fabs(x))s->error+=(s->sum-t)+x;
  else s->error+=(x-t)+s->sum;
  s->sum=t;
}
static double sum_value(const Sum *s){return s->sum+s->error;}

// Each side's HP at the start of the attack and the mean of its net HP loss, from the last means'
// solve or over the bank the last sample left, and on a solve the probability it has weighed.
static struct { int64_t start_hp[2]; Sum mean[2],mass; } click_means;

// Side `side`'s net HP loss on its final record `record`, into `*loss`.
static SolveStatus click_loss(int side,const int64_t *record,double *loss){
  int64_t remaining;
  SolveStatus status=click_final_hp(side,record,&remaining);
  if(!status)*loss=(double)(click_means.start_hp[side]-remaining);
  return status;
}

// Empties the means and states each side's HP at the start of the attack.
static SolveStatus click_means_begin(void){
  click_means=(typeof(click_means)){0};
  for(int side=0;side<2;side++){
    SolveStatus status=click_start_hp(side,&click_means.start_hp[side]);
    if(status)return status;
  }
  return SOLVE_OK;
}

// The final record pair `next`, made from the current bank's row `row` with probability `p` by the
// plan's last step, weighed into each side's mean at the row's probability times `p`.
static SolveStatus click_fold(const FrontierRow *row,const FrontierRow *next,double p){
  const double weight=row->mass*p;
  for(int side=0;side<2;side++){
    double loss;
    SolveStatus status=click_loss(side,next->side[side],&loss);
    if(status)return status;
    sum_add(&click_means.mean[side],weight*loss);
  }
  sum_add(&click_means.mass,weight);
  return SOLVE_OK;
}

// The exchange's means where it holds nothing (click_exchange_held), from the bank before its
// first step: A's melee `dam` (step `melee`), its Haste repeat `dam3` (`haste`, or none) and B's
// counterattack `dam2` (`counter`), each taken over the outcomes of the one before as click_row
// runs them over the rows. The melee and its repeat are dealt to B at once, and the counterattack
// reads of B its `Totaldamage` before them (or after First Strike's deal), which it writes none
// of, and of A the record A's heals in the melee and its repeat leave. So B's final record is the
// one the melee and its repeat leave, and A's the counterattack's deal on A's healed record: each
// pair of the melee's and repeat's outcomes weighs B's net HP loss on the record they leave, and
// A's expected net HP loss over the counterattack's outcomes from A's healed record and the
// `Totaldamage` the counterattack reads (exchange_counter_loss), into the means. No row is kept.
static struct {
  Cache counter;                 // A's expected net HP loss, by A's words and B's read Totaldamage
  Doubles loss;                  // the values the counter cache names, one per entry
  int32_t loss_count;
} exchange;

// A's expected net HP loss over the counterattack's outcomes (step `counter`) where A's record is
// `a` and B's is `b` with its `Totaldamage` read as `read_total`: kept in exchange.counter by A's
// words and `read_total`, the counterattack reading nothing else of B (it cannot heal B,
// click_exchange_held). SOLVE_INVALID_OUTCOME where its outcomes' probability is not 1.
static SolveStatus exchange_counter_loss(const CasterStep *counter,const int64_t *a,
                                         const int64_t *b,int64_t read_total,double *loss){
  int64_t key[CACHE_KEY_WORDS]={0};
  for(int i=0;i<SIDE_WORDS;i++)key[i]=a[i];
  key[SIDE_WORDS]=read_total;
  const CacheEntry *kept=cache_find(&exchange.counter,key);
  if(kept){*loss=exchange.loss.at[kept->start];return SOLVE_OK;}
  int64_t view[SIDE_WORDS],figs;
  for(int i=0;i<SIDE_WORDS;i++)view[i]=b[i];
  view[ROW_Totaldamage]=read_total;
  if(LivingFigures(counter->as,view,&figs))return SOLVE_NATIVE_GAP;
  const CallOutcome *outcomes;
  int32_t count;
  SolveStatus status=click_call_outcomes(counter,view,a,figs,&outcomes,&count);
  if(status)return status;
  Sum sum={0},weighed={0};
  for(int32_t n=0;n<count;n++){
    if((status=exchange_work()))return status;
    int64_t w[SIDE_WORDS];
    for(int i=0;i<SIDE_WORDS;i++)w[i]=a[i];
    double each;
    if((status=click_deal_words(counter->ts,w,outcomes[n].kind))||
      (status=click_loss(counter->ts,w,&each)))return status;
    sum_add(&sum,outcomes[n].probability*each);
    sum_add(&weighed,outcomes[n].probability);
  }
  const double mass=sum_value(&weighed);
  if(!__builtin_isfinite(mass)||mass<1-1e-9||mass>1+1e-9)return SOLVE_INVALID_OUTCOME;
  const int32_t at=exchange.loss_count;
  if((status=buffer_fit(exchange.loss,(int64_t)at+1))||
    (status=cache_add(&exchange.counter,key,at,1)))return status;
  exchange.loss.at[at]=sum_value(&sum);
  exchange.loss_count=at+1;
  *loss=exchange.loss.at[at];
  return SOLVE_OK;
}

// The exchange's means (above) from the bank's row `row`.
static SolveStatus exchange_row(const CasterStep *melee,const CasterStep *haste,
                                const CasterStep *counter,const FrontierRow *row){
  const int as=melee->as,ts=melee->ts;
  const int64_t *a0=row->side[as],*b0=row->side[ts];
  SolveStatus status;
  int64_t figs;
  if(LivingFigures(as,a0,&figs))return SOLVE_NATIVE_GAP;
  // First Strike's gate: `HpPerFigure(du) - TopFigureDamage(du) <= FirstStrikeCap` ($005B3B00).
  int first=0;
  if(melee->first_strike){
    int64_t top;
    if(TopFigureDamage(ts,b0,&top))return SOLVE_NATIVE_GAP;
    first=row_side[ts].hp_per_figure-top<=VAR_FIRSTSTRIKECAP;
  }
  const CallOutcome *outcomes;
  int32_t count;
  if((status=click_call_outcomes(melee,a0,b0,figs,&outcomes,&count)))return status;
  const int32_t start=(int32_t)(outcomes-kernel.pool.at);
  for(int32_t n=0;n<count;n++){
    const CallOutcome *o=&kernel.pool.at[start+n];
    const double p1=o->probability;
    int64_t a1[SIDE_WORDS],b1[SIDE_WORDS];
    call_outcome_attacker(&melee->call,o,a0,a1);
    for(int i=0;i<SIDE_WORDS;i++)b1[i]=b0[i];
    // `dam` dealt at once; First Strike's deal is one the exchange's reads see ($005B3B32).
    if((status=click_deal_words(ts,b1,o->kind)))return status;
    const int64_t read_total=first?b1[ROW_Totaldamage]:b0[ROW_Totaldamage];
    if(!haste){
      double lb,la;
      if((status=exchange_work())||(status=click_loss(ts,b1,&lb))||
        (status=exchange_counter_loss(counter,a1,b1,read_total,&la)))return status;
      sum_add(&click_means.mean[ts],row->mass*p1*lb);
      sum_add(&click_means.mean[as],row->mass*p1*la);
      sum_add(&click_means.mass,row->mass*p1);
      continue;
    }
    int64_t view[SIDE_WORDS],figs3;
    for(int i=0;i<SIDE_WORDS;i++)view[i]=b1[i];
    view[ROW_Totaldamage]=read_total;
    if(LivingFigures(as,a1,&figs3))return SOLVE_NATIVE_GAP;
    const CallOutcome *repeats;
    int32_t repeat_count;
    if((status=click_call_outcomes(haste,a1,view,figs3,&repeats,&repeat_count)))return status;
    const int32_t repeat_start=(int32_t)(repeats-kernel.pool.at);
    for(int32_t r=0;r<repeat_count;r++){
      const CallOutcome *o3=&kernel.pool.at[repeat_start+r];
      const double p=p1*o3->probability;
      int64_t a2[SIDE_WORDS],b2[SIDE_WORDS];
      call_outcome_attacker(&haste->call,o3,a1,a2);
      for(int i=0;i<SIDE_WORDS;i++)b2[i]=b1[i];
      double lb,la;
      if((status=exchange_work())||(status=click_deal_words(ts,b2,o3->kind))||
        (status=click_loss(ts,b2,&lb))||
        (status=exchange_counter_loss(counter,a2,b2,read_total,&la)))return status;
      sum_add(&click_means.mean[ts],row->mass*p*lb);
      sum_add(&click_means.mean[as],row->mass*p*la);
      sum_add(&click_means.mass,row->mass*p);
    }
  }
  return SOLVE_OK;
}

// The planned click's means, solved with a negative `deadline` none: the plan's steps run over the
// frontier as click_run runs them, until the last, whose record pairs are final and are folded
// into the means (click_step_fold); where the exchange holds nothing (click_exchange_held), the
// bank before it is taken into the means through the exchange's outcomes instead (exchange_row).
// A refused click's means are its seed's. SOLVE_INVALID_OUTCOME where the probability weighed is
// not 1.
static SolveStatus click_solve_means(double deadline){
  if(click_plan.status==CLICK_NONE)HALT("click_solve_means: no click is planned.");
  SolveStatus status=frontier_start(click_plan.seed,deadline,0);
  if(!status)status=click_means_begin();
  if(status)return status;
  exchange=(typeof(exchange)){0};
  if(click_plan.status==CLICK_REFUSED)
    return click_fold(&frontier.rows[0].at[0],&frontier.rows[0].at[0],1);
  const int32_t last=click_plan.step_count-1;
  int32_t melee=-1;
  for(int32_t k=0;k<=last;k++)if(click_plan.step[k].kind==CSTEP_MELEE)melee=k;
  const int direct=melee>=0&&!click_plan.step[melee].held;
  const int32_t steps=direct?melee:last;
  for(int32_t k=0;k<steps;k++)
    if((status=click_step_run(&click_plan.step[k])))return status;
  if(direct){
    const CasterStep *haste=melee+1<last?&click_plan.step[melee+1]:0;
    if((haste&&haste->kind!=CSTEP_HASTE)||click_plan.step[last].kind!=CSTEP_COUNTER)
      return SOLVE_INVALID_DESCRIPTOR;
    const int src=frontier.current;
    for(int n=0;n<frontier.row_count[src];n++){
      if((n&31)==0&&frontier_deadline_hit())return SOLVE_DEADLINE;
      if((status=exchange_row(&click_plan.step[melee],haste,&click_plan.step[last],
        &frontier.rows[src].at[n])))return status;
    }
  }else if((status=click_step_fold(&click_plan.step[last])))return status;
  const double mass=sum_value(&click_means.mass);
  if(!__builtin_isfinite(mass)||mass<1-1e-9||mass>1+1e-9)return SOLVE_INVALID_OUTCOME;
  return SOLVE_OK;
}

// Solves the planned click's means (click_solve_means), a negative `deadline` none: its
// SolveStatus. On SOLVE_OK native_click_mean and native_click_start_hp read the result. It leaves
// no bank of final records.
__attribute__((export_name("native_click_solve_means")))
int32_t native_click_solve_means(double deadline){
  trace_begin(0);
  return click_solve_means(deadline);
}

// The means over the frontier's current bank, which native_click_solve's SOLVE_OK or
// native_click_sample leaves holding the final records of the planned click, each row with its
// probability: each side's mean net HP loss, weighed row by row. Its SolveStatus; on SOLVE_OK
// native_click_mean and native_click_start_hp read the result.
__attribute__((export_name("native_click_means")))
int32_t native_click_means(void){
  if(click_plan.status==CLICK_NONE)HALT("native_click_means: no click is planned.");
  if(frontier.card)HALT("native_click_means: the bank is the card's run, whose rows carry histories.");
  trace_begin(0);
  SolveStatus status=click_means_begin();
  if(status)return status;
  const int bank=frontier.current;
  for(int side=0;side<2;side++)
    for(int n=0;n<frontier.row_count[bank];n++){
      const FrontierRow *row=&frontier.rows[bank].at[n];
      double loss;
      if((status=click_loss(side,row->side[side],&loss)))return status;
      sum_add(&click_means.mean[side],row->mass*loss);
    }
  return SOLVE_OK;
}
__attribute__((export_name("native_click_mean")))
double native_click_mean(int32_t side){
  if(side<0||side>1)HALT("native_click_mean: no card of that side.");
  return sum_value(&click_means.mean[side]);
}
__attribute__((export_name("native_click_start_hp")))
int32_t native_click_start_hp(int32_t side){
  if(side<0||side>1)HALT("native_click_start_hp: no card of that side.");
  return (int32_t)click_means.start_hp[side];
}
