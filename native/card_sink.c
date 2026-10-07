// Card sink: the card's distributions, accumulated as the plan's phase sequence (plan_run,
// native/plan.c) runs over the frontier in card mode, and the card result native_card_resolve
// publishes (NativeCardResult, declared by DOS_NATIVE_CARD_RESULT in Calculator/dos_native.js).
// Part of the engine module; included by native/engine.c, not compiled alone.
// The frontier's steps call it where they book an outcome (frontier_expand), finish a bank
// (frontier_finish), build a strike's components and draw its Fear and heals (the riders and
// Cause Fear records, below), and, in the terminal passes, where each side's final record and
// histories are known (native/terminal.c). Every distribution is a sum of row probabilities times
// outcome probabilities; nothing is sampled and nothing is pruned.

// A distribution over the integers from `low`: `count` bins in `bins`.
typedef struct { BUFFER(double) bins; int64_t low; int32_t count; } CardDist;
static struct {
  CardDist dist[CARD_DIST_COUNT];
  double destroyed[CARD_DESTROYED_COUNT];
  int32_t phase_count,phase_kind[CARD_PHASE_CAP];
  // Each record's placed riders per striking side, and the open Cause Fear record (-1 for none).
  uint32_t rider_present[2*CARD_PHASE_CAP];
  int32_t fear_record;
  // The row frontier_run is on: its probability, and each side's remaining HP on it.
  double row_mass;
  int64_t row_remaining[2];
} card;

// The remaining HP of `record` (SIDE_WORDS words: the record and its pending damage) with its
// pending damage applied: Cur_Figures times hits less the front figure's damage, floored at zero.
// SOLVE_NATIVE_GAP where the application divides by zero hits.
static SolveStatus remaining_hp(const int64_t *record,int64_t *hp){
  int64_t applied[REC_WORDS];
  if(record_apply(record,applied))return SOLVE_NATIVE_GAP;
  int64_t value=applied[REC_CUR_FIGURES]*applied[REC_HITS]-applied[REC_FRONT_FIGURE_DAMAGE];
  *hp=value>0?value:0;
  return SOLVE_OK;
}

static void card_start(void){card=(typeof(card)){.fear_record=-1};}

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
// The strike builds capture each target rider's distribution as they build its components
// (touch_build, touch_component, touch_add_area and gaze_row, native/frontier_steps.c): in
// scratch.capture, by value. The strike cache keeps each entry's capture with its outcomes
// (capture_store), and a strike taken from the cache restores it (capture_restore, strike_entry).
// The step then tallies the capture (card_riders), weighted by the
// probability of its row and of the strike's own draws (its Fear, the heals before it), into the
// open record's riders of the striking side; given those, each rider's value is independent of
// the strike's other components, so the weighted sum is its marginal. Life Steal's two riders are
// tallied from the strike's heal paths (card_rider_heal).

// Each capture the rider at 0 with certainty.
static SolveStatus capture_reset(void){
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    SolveStatus status=buffer_fit(scratch.capture[key],1);
    if(status)return status;
    scratch.capture[key].at[0]=1;
    scratch.capture_width[key]=1;
  }
  return SOLVE_OK;
}
// Captures rider `key` as the `width` probabilities `dist`, entry k at the value k * stride.
static SolveStatus capture_set(int key,const double *dist,int64_t width,int64_t stride){
  int64_t span=(width-1)*stride+1;
  if(width<1||stride<0||span>INT32_MAX)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(scratch.capture[key],span);
  if(status)return status;
  double *at=scratch.capture[key].at;
  for(int64_t v=0;v<span;v++)at[v]=0;
  for(int64_t k=0;k<width;k++)at[k*stride]+=dist[k];
  scratch.capture_width[key]=(int32_t)span;
  return SOLVE_OK;
}
// Adds to rider `key`'s capture an independent component of the `width` probabilities `dist`,
// entry k at the value k * stride + shift.
static SolveStatus capture_convolve(int key,const double *dist,int64_t width,int64_t stride,
                                    int64_t shift){
  int64_t had=scratch.capture_width[key],span=had+(width-1)*stride+shift;
  if(width<1||stride<0||shift<0||span>INT32_MAX)return SOLVE_CAPACITY;
  SolveStatus status=buffer_fit(scratch.capture_work,span);
  if(!status)status=buffer_fit(scratch.capture[key],span);
  if(status)return status;
  double *work=scratch.capture_work.at;
  const double *at=scratch.capture[key].at;
  for(int64_t v=0;v<span;v++)work[v]=0;
  for(int64_t i=0;i<had;i++)if(at[i]>0)
    for(int64_t k=0;k<width;k++)if(dist[k]>0)work[i+k*stride+shift]+=at[i]*dist[k];
  for(int64_t v=0;v<span;v++)scratch.capture[key].at[v]=work[v];
  scratch.capture_width[key]=(int32_t)span;
  return SOLVE_OK;
}
// Keeps the capture as the first of two strikes whose riders add (card_riders_pair).
static SolveStatus capture_keep(void){
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    int32_t width=scratch.capture_width[key];
    SolveStatus status=buffer_fit(scratch.first_capture[key],width);
    if(status)return status;
    for(int32_t v=0;v<width;v++)scratch.first_capture[key].at[v]=scratch.capture[key].at[v];
    scratch.first_width[key]=width;
  }
  return SOLVE_OK;
}
// Keeps the capture in scratch.capture_pool as a strike cache entry's rider captures, whose index
// + 1 in scratch.captures is `*kept`.
static SolveStatus capture_store(int32_t *kept){
  RiderCaptures made;
  int64_t end=scratch.capture_pool_count;
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    if(end>INT32_MAX)return SOLVE_CAPACITY;
    made.start[key]=(int32_t)end;made.width[key]=scratch.capture_width[key];
    end+=made.width[key];
  }
  SolveStatus status;
  if(end>INT32_MAX)return SOLVE_CAPACITY;
  if((status=buffer_fit(scratch.capture_pool,end))||
    (status=buffer_fit(scratch.captures,(int64_t)scratch.captures_count+1)))return status;
  for(int key=0;key<CARD_RIDER_TARGETS;key++)
    for(int32_t v=0;v<made.width[key];v++)
      scratch.capture_pool.at[made.start[key]+v]=scratch.capture[key].at[v];
  scratch.capture_pool_count=(int32_t)end;
  scratch.captures.at[scratch.captures_count]=made;
  *kept=++scratch.captures_count;
  return SOLVE_OK;
}
// Makes the capture the rider captures `kept` (an index + 1 in scratch.captures) capture_store kept.
static SolveStatus capture_restore(int32_t kept){
  const RiderCaptures *made=&scratch.captures.at[kept-1];
  for(int key=0;key<CARD_RIDER_TARGETS;key++){
    int32_t width=made->width[key];
    SolveStatus status=buffer_fit(scratch.capture[key],width);
    if(status)return status;
    const double *at=scratch.capture_pool.at+made->start[key];
    for(int32_t v=0;v<width;v++)scratch.capture[key].at[v]=at[v];
    scratch.capture_width[key]=width;
  }
  return SOLVE_OK;
}

// The riders the strike of `p` on the target record `target` places: its call's, less Immolation
// where the target has no figure for the spell to strike (touch_add_area).
static uint32_t card_present(const FrontierPhase *p,const int64_t *target){
  return p->riders&~(target[REC_CUR_FIGURES]>0?0u:1u<<CARD_RIDER_IMMOLATION);
}
static int card_rider_dist(int record,int source,int key){
  return CARD_DIST_RIDER+(2*record+source)*CARD_RIDER_COUNT+key;
}
// The captured target riders `present` of a strike by `source`, of probability `weight`, into the
// open record, which they mark placed; with `pair`, each the sum of the kept first strike's
// (capture_keep) and the capture's. Life Steal's drain is its heal paths' (card_rider_heal).
static SolveStatus card_strike_riders(int source,uint32_t present,double weight,int pair){
  int record=card.phase_count-1;
  card.rider_present[2*record+source]|=present;
  if(!(weight>0))return SOLVE_OK;
  for(int key=0;key<CARD_RIDER_TARGETS;key++)if(key!=CARD_RIDER_LIFE_STEAL&&present>>key&1){
    const double *at=scratch.capture[key].at,*first=scratch.first_capture[key].at;
    int32_t width=scratch.capture_width[key],first_width=pair?scratch.first_width[key]:1;
    int index=card_rider_dist(record,source,key);
    for(int32_t f=0;f<first_width;f++){
      double before=pair?first[f]:1;
      if(!(before>0))continue;
      for(int32_t v=0;v<width;v++)if(at[v]>0){
        SolveStatus status=card_add(index,f+v,weight*before*at[v]);
        if(status)return status;
      }
    }
  }
  return SOLVE_OK;
}
static SolveStatus card_riders(int source,uint32_t present,double weight){
  return card_strike_riders(source,present,weight,0);
}
static SolveStatus card_riders_pair(int source,uint32_t present,double weight){
  return card_strike_riders(source,present,weight,1);
}
// A heal path of the strike by `source`, of probability `weight`, leaving the source's record
// `state` after `raw` drained, into the open record's Life Steal riders where `present` places
// them: the drain on the target, and on the source the HP the heals restored (its remaining HP on
// `state` less its remaining HP on the row).
// Life Steal's healing is not a second view of its drain: the engine heals the attacker's
// record with it (Battle_Unit_Heal, 131:0x9A196), so it is its own rider on a source-HP axis.
// PROVENANCE[touchSourceHealing]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
// ENGINE-CLAIM[touchSourceHealing]
static SolveStatus card_rider_heal(int source,uint32_t present,const int64_t *state,int64_t raw,
                                   double weight){
  if(!(present>>CARD_RIDER_LIFE_STEAL&1)||!(weight>0))return SOLVE_OK;
  int64_t healed;
  if(remaining_hp(state,&healed))return SOLVE_NATIVE_GAP;
  int record=card.phase_count-1;
  SolveStatus status=card_add(card_rider_dist(record,source,CARD_RIDER_LIFE_STEAL),raw,weight);
  return status?status:card_add(card_rider_dist(record,source,CARD_RIDER_LIFE_STEAL_HEAL),
    healed-card.row_remaining[source],weight);
}
// Each placed rider's mass on the rows that did not make its strike, at 0.
static SolveStatus card_riders_finish(void){
  for(int record=0;record<card.phase_count;record++)for(int source=0;source<2;source++)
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

// The frontier's history metrics: each side's damage, then each side's raw drain, then each
// side's healed HP (FRONTIER_CARD_HISTORIES, native/frontier_state.c), as card metrics.
static int card_history_metric(int history){
  static const int metric[3]={CARD_METRIC_DAMAGE,CARD_METRIC_RAW_DRAIN,CARD_METRIC_HEALED};
  return card_side_dist(history&1,metric[history>>1]);
}

// Readies the row `row` of the current bank: its probability, the mass of its first history,
// and each side's remaining HP.
static SolveStatus card_row(const FrontierRow *row){
  card.row_mass=0;
  for(int32_t h=row->hist_head[0];h;h=frontier.hist[frontier.current].at[h].next)
    card.row_mass+=frontier.hist[frontier.current].at[h].mass;
  for(int side=0;side<2;side++)
    if(remaining_hp(row->side[side],&card.row_remaining[side]))return SOLVE_NATIVE_GAP;
  return SOLVE_OK;
}

// An outcome `out` booked against `target` on the current row: the phase's capped marginal, and
// the shifts of the Life Steal path `heal` of `heal_source` (unless negative) in the source's
// raw drain and healed histories (`shift`, indexed by history).
static SolveStatus card_transition(int target,const FrontierOutcome *out,int heal_source,
                                   const HealPath *heal,int64_t *shift){
  int64_t damage=out->kind[0]+out->kind[1]+out->kind[2];
  SolveStatus status=card_add(card_phase_dist(target),
    card_shown(damage,card.row_remaining[target]),card.row_mass*out->probability);
  if(status||heal_source<0||!heal)return status;
  int64_t healed;
  if(remaining_hp(heal->state,&healed))return SOLVE_NATIVE_GAP;
  shift[2+heal_source]=heal->raw;
  shift[4+heal_source]=healed-card.row_remaining[heal_source];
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
      int64_t applied[REC_WORDS];
      if(record_apply(row->side[side],applied))return SOLVE_NATIVE_GAP;
      if(applied[REC_CUR_FIGURES]<=0)destroyed[side]+=mass;
    }
  }
  return SOLVE_OK;
}

// The current row's history `history`, each entry shifted by `shift`, weighted by `weight` and,
// for a damage history, floored at zero and capped at `cap`, into its side's metric.
static SolveStatus card_history(const FrontierRow *row,int history,int64_t shift,double weight,
                                int64_t cap){
  const FrontierHist *hists=frontier.hist[frontier.current].at;
  for(int32_t h=row->hist_head[history];h;h=hists[h].next){
    int64_t value=hists[h].damage+shift;
    if(history<2)value=card_shown(value,cap);
    SolveStatus status=card_add(card_history_metric(history),value,hists[h].mass*weight);
    if(status)return status;
  }
  return SOLVE_OK;
}
// The current row's raw drain and healed histories of `side`, shifted by `raw` and `healed`.
static SolveStatus card_heal_histories(const FrontierRow *row,int side,int64_t raw,
                                       int64_t healed,double weight){
  SolveStatus status=card_history(row,2+side,raw,weight,0);
  return status?status:card_history(row,4+side,healed,weight,0);
}

// A final record of `side` (SIDE_WORDS words: the record and its pending damage) of probability
// `p`: the categories and Extra_Hits BU_ApplyDamage leaves, and whether a figure stands.
static SolveStatus card_final(int side,const int64_t *record,double p){
  int64_t applied[REC_WORDS];
  if(record_apply(record,applied))return SOLVE_NATIVE_GAP;
  SolveStatus status;
  if((status=card_add(card_side_dist(side,CARD_METRIC_REGULAR),applied[REC_DAMAGE+DMG_REGULAR],p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_UNDEAD),applied[REC_DAMAGE+DMG_UNDEATH],p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_IRREVERSIBLE),
      applied[REC_DAMAGE+DMG_IRREVERSIBLE],p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_EXTRA_HITS),applied[REC_EXTRA_HITS],p)))
    return status;
  if(applied[REC_CUR_FIGURES]<=0)card.destroyed[side]+=p;
  return SOLVE_OK;
}

// The terminal outcome (`normal`, `undead`, `irreversible`: the narrowed pending words of `state`,
// booked; `damage`: their unnarrowed sum, `shift`: the change in its pending total) of probability
// `p` against `target` on the current row: the target's damage history shifted and capped at
// `cap`, the phase's marginal capped at the target's remaining HP on entry, `entry`, and, where
// `final`, the target's final record.
static SolveStatus card_terminal(const FrontierRow *row,int target,const int64_t *state,
  int64_t normal,int64_t undead,int64_t irreversible,int64_t damage,int64_t shift,double p,
  int64_t cap,int64_t entry,int final){
  SolveStatus status=card_history(row,target,shift,p,cap);
  if(!status)status=card_add(card_phase_dist(target),card_shown(damage,entry),card.row_mass*p);
  if(status||!final)return status;
  int64_t record[SIDE_WORDS];
  for(int i=0;i<REC_WORDS;i++)record[i]=state[i];
  record[REC_PENDING+DMG_REGULAR]=normal;record[REC_PENDING+DMG_UNDEATH]=undead;
  record[REC_PENDING+DMG_IRREVERSIBLE]=irreversible;
  return card_final(target,record,card.row_mass*p);
}

static NativeCardResult native_card;
__attribute__((export_name("native_card_result_ptr")))
int32_t native_card_result_ptr(void){return (int32_t)(uintptr_t)&native_card;}

// Publishes the card result of a run that ended on `status`, for the click records `seed`, their
// units' figure counts `max_figures` and summon tests `post_elimination`, and the click's flags
// `click_flags` and `slot_flags`. The bins stay in the arena until the next run.
static void card_publish(SolveStatus status,const int32_t seed[2][SIDE_WORDS],
  const int32_t *max_figures,const int32_t *post_elimination,int32_t click_flags,
  const int32_t *slot_flags){
  if(!status)status=card_riders_finish();
  native_card=(NativeCardResult){.status=status};
  if(status)return;
  native_card.phase_count=card.phase_count;
  for(int j=0;j<card.phase_count;j++)native_card.phase_kind[j]=card.phase_kind[j];
  for(int i=0;i<2*CARD_PHASE_CAP;i++)native_card.rider_present[i]=(int32_t)card.rider_present[i];
  native_card.click_flags=click_flags;
  for(int slot=0;slot<ATTACK_SLOT_COUNT;slot++)native_card.slot_flags[slot]=slot_flags[slot];
  for(int side=0;side<2;side++){
    native_card.figures[side]=max_figures[side];
    native_card.hits[side]=seed[side][REC_HITS];
    native_card.damage[side]=(seed[side][REC_DAMAGE+DMG_REGULAR]&255)
      +(seed[side][REC_DAMAGE+DMG_UNDEATH]&255)+(seed[side][REC_DAMAGE+DMG_IRREVERSIBLE]&255);
    native_card.post_elimination[side]=post_elimination[side];
  }
  for(int i=0;i<CARD_DIST_COUNT;i++){
    native_card.dist_low[i]=(int32_t)card.dist[i].low;
    native_card.dist_count[i]=card.dist[i].count;
    native_card.dist_bins[i]=(int32_t)(uintptr_t)card.dist[i].bins.at;
  }
  for(int i=0;i<CARD_DESTROYED_COUNT;i++)native_card.destroyed[i]=card.destroyed[i];
}
