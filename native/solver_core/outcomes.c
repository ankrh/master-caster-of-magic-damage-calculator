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
    if(prior->kind[0]==out->kind[0]&&prior->kind[1]==out->kind[1]&&
      prior->kind[2]==out->kind[2]){
      prior->probability+=out->probability;return SOLVE_OK;
    }
  }
  SolveStatus status=buffer_fit(*list,(int64_t)*count+1);
  if(status)return status;
  list->at[(*count)++]=*out;
  return SOLVE_OK;
}
// The strike cache entry's outcomes, at `*outcomes`, `*count` of them, which hold until the next
// strike is built; on the card's run with its rider captures in scratch.capture.
static SolveStatus strike_kept(int32_t index,const FrontierOutcome **outcomes,int32_t *count){
  const CacheEntry *kept=&scratch.strike_cache.entries.at[index];
  *outcomes=scratch.strike_pool.at+kept->start;*count=kept->count;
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