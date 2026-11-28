// The solver core's card sink: the card's distributions, accumulated as the plan's phase sequence
// (plan_run, native/plan.c) runs over the frontier in card mode, its phase and Cause Fear records,
// the riders' distributions, and the rider captures (native/card_sink.c tallies them).
// Part of the engine module; included by native/engine.c, not compiled alone.
// The frontier's steps call it where they book an outcome (frontier_expand), finish a bank that
// ends a phase (card_destroyed, after frontier_finish), build a strike's components and draw its
// Fear and heals, and, in the exchange's steps and the terminal pass, where each side's final
// record and histories are known (native/terminal.c). Every distribution is a sum of row
// probabilities times outcome probabilities; nothing is sampled and nothing is pruned.

// A distribution over the integers from `low`: `count` bins in `bins`.
typedef struct { BUFFER(double) bins; int64_t low; int32_t count; } CardDist;
static struct {
  CardDist dist[CARD_DIST_COUNT];
  double destroyed[CARD_DESTROYED_COUNT];
  int32_t phase_count,phase_kind[CARD_PHASE_CAP];
  // Each rider slot's placed riders per striking side, and the open Cause Fear record (-1 for
  // none).
  uint32_t rider_present[2*CARD_PHASE_CAP];
  int32_t fear_record;
  // The row frontier_run is on: its probability, and each side's remaining HP on it.
  double row_mass;
  int64_t row_remaining[2];
  // Each side's remaining HP at the start of the attack, the plan's cap (plan_run, native/plan.c).
  int64_t start_hp[2];
} card;

// A strike's rider captures as the strike cache keeps them on the card's run (capture_store): each
// target rider's `width` probabilities from `start` of capture_scratch.capture_pool.
typedef struct { int32_t start[CARD_RIDER_TARGETS],width[CARD_RIDER_TARGETS]; } RiderCaptures;
// The card's scratch buffers, in the arena: each target rider's damage distribution, by value, in
// the strike last built (capture_reset) or taken from the strike cache (capture_restore), a copy of
// an earlier strike's, and a convolution's work; and each strike cache entry's rider captures and
// their probabilities.
static struct {
  Doubles capture[CARD_RIDER_TARGETS],first_capture[CARD_RIDER_TARGETS],capture_work;
  int32_t capture_width[CARD_RIDER_TARGETS],first_width[CARD_RIDER_TARGETS];
  BUFFER(RiderCaptures) captures;
  Doubles capture_pool;
  int32_t captures_count,capture_pool_count;
} capture_scratch;

// Starts the card's run (frontier_engine_start): its records and its scratch buffers emptied.
static void card_start(void){
  card=(typeof(card)){.fear_record=-1};
  capture_scratch=(typeof(capture_scratch)){0};
}

// Adds `p` at `value` of distribution `index`, growing it at either end.
static SolveStatus card_add(int index,int64_t value,double p){
  CardDist *d=&card.dist[index];
  SolveStatus status;
  if(!d->count){
    if((status=buffer_fit(d->bins,1)))return status;
    d->low=value;d->count=1;d->bins.at[0]=0;
  }else if(value<d->low){
    int64_t shift=d->low-value,count=d->count+shift;
    if(count>INT32_MAX)return SOLVE_CAPACITY;
    if((status=buffer_fit(d->bins,count)))return status;
    for(int64_t i=d->count-1;i>=0;i--)d->bins.at[i+shift]=d->bins.at[i];
    for(int64_t i=0;i<shift;i++)d->bins.at[i]=0;
    d->low=value;d->count=(int32_t)count;
  }else if(value-d->low>=d->count){
    int64_t count=value-d->low+1;
    if(count>INT32_MAX)return SOLVE_CAPACITY;
    if((status=buffer_fit(d->bins,count)))return status;
    for(int64_t i=d->count;i<count;i++)d->bins.at[i]=0;
    d->count=(int32_t)count;
  }
  d->bins.at[value-d->low]+=p;
  return SOLVE_OK;
}
static int card_side_dist(int side,int metric){return side*CARD_METRIC_COUNT+metric;}
static int card_phase_dist(int side){return CARD_DIST_PHASE+2*(card.phase_count-1)+side;}
static int64_t card_shown(int64_t damage,int64_t cap){
  if(damage<0)damage=0;
  return damage>cap?cap:damage;
}

// Opens the phase record of kind `kind` (CARD_PHASE_*), which the steps after it fill.
static SolveStatus card_phase(int kind){
  if(card.phase_count>=CARD_PHASE_CAP)return SOLVE_INVALID_DESCRIPTOR;
  card.phase_kind[card.phase_count++]=kind;
  return SOLVE_OK;
}

// Opens the Cause Fear record of kind `kind` where `open`, which the next step's Fear draws fill
// (card_fear); otherwise the next step fills none.
static SolveStatus card_fear_phase(int kind,int open){
  card.fear_record=-1;
  if(!open)return SOLVE_OK;
  SolveStatus status=card_phase(kind);
  if(!status)card.fear_record=card.phase_count-1;
  return status;
}
// A Fear draw of probability `weight` (the row's and the draw's) that removes `removed` figures of
// `side` from its strike, into the open Cause Fear record's marginal on that side.
static SolveStatus card_fear(int side,int64_t removed,double weight){
  if(card.fear_record<0||!(weight>0))return SOLVE_OK;
  return card_add(CARD_DIST_PHASE+2*card.fear_record+side,removed,weight);
}

// --- Riders ---
// The distribution of rider `key` of side `source`'s strikes in rider slot `record`, which the
// engine's card sink fills and marks placed in card.rider_present. A slot is the engine's: DOS's
// is a phase record, the Caster's a step of the plan (native/caster/card_sink.c).
static int card_rider_dist(int record,int source,int key){
  return CARD_DIST_RIDER+(2*record+source)*CARD_RIDER_COUNT+key;
}
// Each placed rider's mass on the rows that did not make its strike, at 0.
static SolveStatus card_riders_finish(void){
  for(int record=0;record<CARD_PHASE_CAP;record++)for(int source=0;source<2;source++)
    for(int key=0;key<CARD_RIDER_COUNT;key++)
      if(card.rider_present[2*record+source]>>key&1){
        int index=card_rider_dist(record,source,key);
        const CardDist *d=&card.dist[index];
        double total=0;
        for(int32_t i=0;i<d->count;i++)total+=d->bins.at[i];
        if(1-total>1e-12){
          SolveStatus status=card_add(index,0,1-total);
          if(status)return status;
        }
      }
  return SOLVE_OK;
}

// --- Rider captures ---
// Each target rider's distribution in the strike a build makes, in capture_scratch.capture, by
// value (native/card_sink.c, *Riders*).

// Each capture the rider at 0 with certainty.
static SolveStatus capture_reset(void){
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    SolveStatus status=buffer_fit(capture_scratch.capture[key],1);
    if(status)return status;
    capture_scratch.capture[key].at[0]=1;
    capture_scratch.capture_width[key]=1;
  }
  return SOLVE_OK;
}
// Captures rider `key` as the `width` probabilities `dist`, entry k at the value k * stride.
static SolveStatus capture_set(int key,const double *dist,int64_t width,int64_t stride){
  int64_t span=(width-1)*stride+1;
  if(width<1||stride<0||span>INT32_MAX)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(capture_scratch.capture[key],span);
  if(status)return status;
  double *at=capture_scratch.capture[key].at;
  for(int64_t v=0;v<span;v++)at[v]=0;
  for(int64_t k=0;k<width;k++)at[k*stride]+=dist[k];
  capture_scratch.capture_width[key]=(int32_t)span;
  return SOLVE_OK;
}
// Adds to rider `key`'s capture an independent component of the `width` probabilities `dist`,
// entry k at the value k * stride + shift.
static SolveStatus capture_convolve(int key,const double *dist,int64_t width,int64_t stride,
                                    int64_t shift){
  int64_t had=capture_scratch.capture_width[key],span=had+(width-1)*stride+shift;
  if(width<1||stride<0||shift<0||span>INT32_MAX)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(capture_scratch.capture_work,span);
  if(!status)status=buffer_fit(capture_scratch.capture[key],span);
  if(status)return status;
  double *work=capture_scratch.capture_work.at;
  const double *at=capture_scratch.capture[key].at;
  for(int64_t v=0;v<span;v++)work[v]=0;
  for(int64_t i=0;i<had;i++)if(at[i]>0)
    for(int64_t k=0;k<width;k++)if(dist[k]>0)work[i+k*stride+shift]+=at[i]*dist[k];
  for(int64_t v=0;v<span;v++)capture_scratch.capture[key].at[v]=work[v];
  capture_scratch.capture_width[key]=(int32_t)span;
  return SOLVE_OK;
}
// Keeps the capture as the first of two strikes whose riders add (card_riders_pair).
static SolveStatus capture_keep(void){
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    int32_t width=capture_scratch.capture_width[key];
    SolveStatus status=buffer_fit(capture_scratch.first_capture[key],width);
    if(status)return status;
    for(int32_t v=0;v<width;v++)
      capture_scratch.first_capture[key].at[v]=capture_scratch.capture[key].at[v];
    capture_scratch.first_width[key]=width;
  }
  return SOLVE_OK;
}
// Keeps the capture in capture_scratch.capture_pool as a strike cache entry's rider captures,
// whose index + 1 in capture_scratch.captures is `*kept`.
static SolveStatus capture_store(int32_t *kept){
  RiderCaptures made;
  int64_t end=capture_scratch.capture_pool_count;
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    if(end>INT32_MAX)return SOLVE_CAPACITY;
    made.start[key]=(int32_t)end;made.width[key]=capture_scratch.capture_width[key];
    end+=made.width[key];
  }
  SolveStatus status;
  if(end>INT32_MAX)return SOLVE_CAPACITY;
  if((status=buffer_fit(capture_scratch.capture_pool,end))||
    (status=buffer_fit(capture_scratch.captures,(int64_t)capture_scratch.captures_count+1)))
    return status;
  for(int key=0;key<CARD_RIDER_TARGETS;key++)
    for(int32_t v=0;v<made.width[key];v++)
      capture_scratch.capture_pool.at[made.start[key]+v]=capture_scratch.capture[key].at[v];
  capture_scratch.capture_pool_count=(int32_t)end;
  capture_scratch.captures.at[capture_scratch.captures_count]=made;
  *kept=++capture_scratch.captures_count;
  return SOLVE_OK;
}
// Makes the capture the rider captures `kept` (an index + 1 in capture_scratch.captures)
// capture_store kept.
static SolveStatus capture_restore(int32_t kept){
  const RiderCaptures *made=&capture_scratch.captures.at[kept-1];
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    int32_t width=made->width[key];
    SolveStatus status=buffer_fit(capture_scratch.capture[key],width);
    if(status)return status;
    const double *at=capture_scratch.capture_pool.at+made->start[key];
    for(int32_t v=0;v<width;v++)capture_scratch.capture[key].at[v]=at[v];
    capture_scratch.capture_width[key]=width;
  }
  return SOLVE_OK;
}

// The frontier's history metrics: each side's raw drain, then each side's healed HP
// (FRONTIER_CARD_HISTORIES, native/solver_core/frontier.c), as card metrics.
static int card_history_metric(int history){
  static const int metric[2]={CARD_METRIC_RAW_DRAIN,CARD_METRIC_HEALED};
  return card_side_dist(history&1,metric[history>>1]);
}

// Readies the row `row` of the current bank: its probability, the mass of its first history,
// and each side's remaining HP.
static SolveStatus card_row(const FrontierRow *row){
  card.row_mass=0;
  for(int32_t h=row->hist_head[0];h;h=frontier.hist[frontier.current].at[h].next)
    card.row_mass+=frontier.hist[frontier.current].at[h].mass;
  for(int side=0;side<2;side++)
    if(row_remaining_hp(side,row->side[side],&card.row_remaining[side]))return SOLVE_NATIVE_GAP;
  return SOLVE_OK;
}

// An outcome `out` booked against `target` on the current row: the phase's capped marginal, and
// the shifts of the Life Steal path `heal` of `heal_source` (unless negative) in the source's
// raw drain and healed histories (`shift`, indexed by history).
static SolveStatus card_transition(int target,const FrontierOutcome *out,int heal_source,
                                   const HealPath *heal,int64_t *shift){
  int64_t damage=outcome_total(out->kind);
  SolveStatus status=card_add(card_phase_dist(target),
    card_shown(damage,card.row_remaining[target]),card.row_mass*out->probability);
  if(status||heal_source<0||!heal)return status;
  int64_t healed;
  if(row_remaining_hp(heal_source,heal->state,&healed))return SOLVE_NATIVE_GAP;
  shift[heal_source]=heal->raw;
  shift[2+heal_source]=healed-card.row_remaining[heal_source];
  return SOLVE_OK;
}

// Each side's probability of having no figure standing on the bank `bank`, into the open phase
// record.
static SolveStatus card_destroyed(int bank){
  double *destroyed=&card.destroyed[CARD_DESTROYED_PHASE+2*(card.phase_count-1)];
  destroyed[0]=destroyed[1]=0;
  for(int n=0;n<frontier.row_count[bank];n++){
    const FrontierRow *row=&frontier.rows[bank].at[n];
    double mass=0;
    for(int32_t h=row->hist_head[0];h;h=frontier.hist[bank].at[h].next)
      mass+=frontier.hist[bank].at[h].mass;
    for(int side=0;side<2;side++){
      int none;
      if(row_destroyed(side,row->side[side],&none))return SOLVE_NATIVE_GAP;
      if(none)destroyed[side]+=mass;
    }
  }
  return SOLVE_OK;
}

// The current row's history `history`, each entry shifted by `shift` and weighted by `weight`,
// into its side's metric.
static SolveStatus card_history(const FrontierRow *row,int history,int64_t shift,double weight){
  const FrontierHist *hists=frontier.hist[frontier.current].at;
  for(int32_t h=row->hist_head[history];h;h=hists[h].next){
    SolveStatus status=card_add(card_history_metric(history),hists[h].value+shift,
      hists[h].mass*weight);
    if(status)return status;
  }
  return SOLVE_OK;
}
// The current row's raw drain and healed histories of `side`, shifted by `raw` and `healed`.
static SolveStatus card_heal_histories(const FrontierRow *row,int side,int64_t raw,
                                       int64_t healed,double weight){
  SolveStatus status=card_history(row,side,raw,weight);
  return status?status:card_history(row,2+side,healed,weight);
}

// The engine's final-record hook (native/card_sink.c).
static SolveStatus card_final(int side,const int64_t *record,double p);

// The terminal outcome of `damage` in all, booked on `target`'s record as `record` (SIDE_WORDS
// words), of probability `p` on the current row: the phase's marginal capped at the target's
// remaining HP on entry, `entry`, and, where `final`, the target's final record.
static SolveStatus card_terminal(int target,const int64_t *record,int64_t damage,double p,
  int64_t entry,int final){
  SolveStatus status=card_add(card_phase_dist(target),card_shown(damage,entry),card.row_mass*p);
  if(status||!final)return status;
  return card_final(target,record,card.row_mass*p);
}
