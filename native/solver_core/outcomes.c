// The solver core's outcome lists: the binomial law, merging an outcome into a list, a kept
// strike's outcomes, the exchange's deadline poll, and the expectation over a strike's totals.
// Part of the engine module; included by native/engine.c, not compiled alone.
static void binomial(int n,double p,double *out){
  for(int k=0;k<=n;k++)out[k]=0;
  out[0]=1;
  for(int die=0;die<n;die++)for(int k=die+1;k>=0;k--)
    out[k]=out[k]*(1-p)+(k?out[k-1]*p:0);
}
// Merges `out` into the `*count` outcomes of `list`.
static SolveStatus outcome_add(Outcomes *list,int32_t *count,const FrontierOutcome *out){
  for(int n=0;n<*count;n++){
    FrontierOutcome *prior=&list->at[n];
    if(outcome_kinds_same(prior->kind,out->kind)){
      prior->probability+=out->probability;return SOLVE_OK;
    }
  }
  SolveStatus status=buffer_fit(*list,(int64_t)*count+1);
  if(status)return status;
  list->at[(*count)++]=*out;
  return SOLVE_OK;
}
// The strike cache entry's outcomes, at `*outcomes`, `*count` of them, which hold until the next
// strike is built; on the card's run with its rider captures in capture_scratch.capture.
static SolveStatus strike_kept(int32_t index,const FrontierOutcome **outcomes,int32_t *count){
  const CacheEntry *kept=&scratch.strike_cache.entries.at[index];
  *outcomes=scratch.strike_pool.at+kept->start;*count=kept->count;
  return SOLVE_OK;
}
// The totals of the `count` outcomes `outcomes` (StrikeTotals), their bins appended to
// scratch.total_bins and the totals to scratch.totals, whose index + 1 is `*index`;
// SOLVE_INVALID_OUTCOME where no outcome has nonzero probability.
static SolveStatus outcomes_totals(const FrontierOutcome *outcomes,int32_t count,int32_t *index){
  StrikeTotals made={0};
  int64_t high=0;
  int any=0;
  for(int32_t n=0;n<count;n++)if(outcomes[n].probability>0){
    const int64_t *kind=outcomes[n].kind;
    int64_t total=outcome_total(kind);
    if(!any||total<made.low)made.low=total;
    if(!any||total>high)high=total;
    for(int i=0;i<FRONTIER_OUTCOME_KINDS;i++){
      if(!any||kind[i]<made.kind_min[i])made.kind_min[i]=kind[i];
      if(!any||kind[i]>made.kind_max[i])made.kind_max[i]=kind[i];
    }
    any=1;
  }
  if(!any)return SOLVE_INVALID_OUTCOME;
  if(high-made.low+1>INT32_MAX)return SOLVE_CAPACITY;
  made.width=(int32_t)(high-made.low+1);
  made.bins=scratch.total_bin_count;
  SolveStatus status;
  if((status=buffer_fit(scratch.total_bins,(int64_t)made.bins+made.width))||
    (status=buffer_fit(scratch.totals,(int64_t)scratch.totals_count+1)))return status;
  TotalBin *bins=scratch.total_bins.at+made.bins;
  for(int32_t i=0;i<made.width;i++)bins[i]=(TotalBin){0,0,0,0};
  for(int32_t n=0;n<count;n++)if(outcomes[n].probability>0)
    bins[outcome_total(outcomes[n].kind)-made.low].probability+=outcomes[n].probability;
  double below=0,moment=0,above=0;
  for(int32_t i=0;i<made.width;i++){
    below+=bins[i].probability;moment+=bins[i].probability*(double)(made.low+i);
    bins[i].below=below;bins[i].moment=moment;
  }
  for(int32_t i=made.width-1;i>=0;i--){bins[i].above=above;above+=bins[i].probability;}
  scratch.total_bin_count=made.bins+made.width;
  scratch.totals.at[scratch.totals_count]=made;
  *index=++scratch.totals_count;
  return SOLVE_OK;
}
// One outcome's work in the exchange, which polls the deadline every 4096.
static SolveStatus exchange_work(void){
  return (++frontier.add_work&4095)==0&&frontier_deadline_hit()?SOLVE_DEADLINE:SOLVE_OK;
}
// The expectation over `t`'s totals of `offset` + the total, floored at 0 and capped at `cap`, from
// its running sums: the totals below -offset weigh 0, those above cap - offset weigh `cap`, and
// those between their own damage.
static double totals_expectation(const StrikeTotals *t,int64_t offset,int64_t cap){
  const TotalBin *bins=scratch.total_bins.at+t->bins;
  int64_t last=t->width-1,hi=cap-offset-t->low,lo=-offset-t->low;
  if(hi<0)return (double)cap*bins[last].below;
  if(hi>last)hi=last;
  if(lo<0)lo=0;
  double mean=(double)cap*bins[hi].above;
  if(lo>hi)return mean;
  double probability=bins[hi].below,moment=bins[hi].moment;
  if(lo>0){probability-=bins[lo-1].below;moment-=bins[lo-1].moment;}
  return mean+(double)offset*probability+moment;
}