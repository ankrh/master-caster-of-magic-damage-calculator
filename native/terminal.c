// The exchange's steps and the terminal pass: BU_AttackTarget's counterattack (counter_row) and A's
// melee with its Haste repeat (melee_row), run over the frontier in its order, and the terminal
// pass of the rows' damage (direct_row). Each exchange step is one transition for both sinks:
// which figures strike, which Fear draws and heal paths follow, and which records the next step
// reads. A sink chooses only what a kept row holds and what it records. The means sink reads each
// strike by its totals (strike_totals) and weighs a side's capped damage into its mean once nothing
// later changes it; the card sink (native/card_sink.c) takes the strike's outcomes as
// distributions, with each side's final record, and each strike's riders and Fear draws where the
// strike is made.
// Part of the engine module; included by native/engine.c, not compiled alone.
// The counter is A's last damage, so the means weigh it into A's mean and keep no damage of A on a
// row, and the card records A's damage at once. It keeps rows only where a later step reads what it
// changes: B's healed record, and on the card A's bookings, deferred off A's record (FrontierRow)
// where A's melee heals A (`deferred`). A's melee is the last strike: its expectation, or its
// outcomes, are taken against each row, and no row is kept.
// The melee's `mode` is 0 for an ordinary exchange, 1 after a First Strike without Haste (A does not
// strike again), and 2 after one with Haste (A's repeat reads its retained Fear draw).

// Ranged and already-resolved phase frontiers have no terminal exchange: each side's damage on the
// row, capped, weighs into its mean, and the row's probability into `mass`. On the card each damage
// history's mass goes into `mass`, and each side's record on the row is final.
static SolveStatus direct_row(const FrontierStep *s,const FrontierRow *row,double *mass){
  int src=frontier.current;
  for(int side=0;side<2;side++){
    int32_t cap=s->cap[side];
    if(!frontier.card){
      int64_t shown=row->damage[side];
      if(shown<0)shown=0;if(shown>cap)shown=cap;
      s->mean[side]+=row->mass*(double)shown;
      mass[side]+=row->mass;
      continue;
    }
    for(int h=row->hist_head[side];h;h=frontier.hist[src].at[h].next)
      mass[side]+=frontier.hist[src].at[h].mass;
    SolveStatus status;
    if((status=card_history(row,side,0,1,cap))||(status=card_heal_histories(row,side,0,0,1))||
      (status=card_final(side,row->side[side],card.row_mass)))return status;
  }
  return SOLVE_OK;
}
// One outcome's work in the exchange, which polls the deadline every 4096.
static SolveStatus exchange_work(void){
  return (++frontier.add_work&4095)==0&&frontier_deadline_hit()?SOLVE_DEADLINE:SOLVE_OK;
}
// Books the outcome (`normal`, `undead`, `irreversible`) of probability `p` against `target`'s
// record `state` (record_book) into the card sink (card_terminal), with the target's remaining HP
// on entry, `entry`, and, where `final`, as the target's final record.
static SolveStatus terminal_add(const FrontierRow *row,int target,const int64_t *state,
  int64_t normal,int64_t undead,int64_t irreversible,double p,int cap,int64_t entry,int final){
  SolveStatus status=exchange_work();
  if(status||p==0)return status;
  int64_t record[SIDE_WORDS];
  for(int i=0;i<SIDE_WORDS;i++)record[i]=state[i];
  if((status=record_book(record,normal,undead,irreversible)))return status;
  return card_terminal(row,target,record,normal+undead+irreversible,p,cap,entry,final);
}

// The means' strikes, by their totals, without booking each outcome: an outcome moves the target's
// damage on the row by its total, and record_book's two tests are made over the outcomes booked
// together, the bound from each category's least and greatest damage among them.
// Booking `t`'s outcomes, each with `raw` more undeath, on `state`: SOLVE_INVALID_OUTCOME where a
// pending word would leave its range, and SOLVE_NATIVE_GAP where the booked record reaches the
// native division by zero.
static SolveStatus totals_check(const int64_t *state,const StrikeTotals *t,int64_t raw){
  int64_t low[3]={t->kind_min[0],t->kind_min[1]+raw,t->kind_min[2]};
  int64_t high[3]={t->kind_max[0],t->kind_max[1]+raw,t->kind_max[2]};
  if(!pending_fits(state,low,high))return SOLVE_INVALID_OUTCOME;
  const TotalBin *bins=scratch.total_bins.at+t->bins;
  for(int32_t i=0;record_zero_hits(state)&&i<t->width;i++)
    if(bins[i].probability>0&&record_divides_by_zero(state,t->low+i+raw))return SOLVE_NATIVE_GAP;
  return SOLVE_OK;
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
// Weighs `t`'s outcomes, each with `raw` more undeath, of probability `weight` against `target`'s
// record `state` into the target's mean: its damage on the row moved by their totals, capped at
// `cap`.
static SolveStatus means_add(const FrontierStep *s,const FrontierRow *row,int target,
  const int64_t *state,const StrikeTotals *t,int64_t raw,double weight,int64_t cap){
  SolveStatus status=exchange_work();
  if(!status)status=totals_check(state,t,raw);
  if(status)return status;
  s->mean[target]+=row->mass*weight*totals_expectation(t,row->damage[target]+raw,cap);
  return SOLVE_OK;
}
// Weighs each pair of `first`'s and `second`'s outcomes, booked together with `raw` more undeath,
// of probability `weight` against `target`'s record `state` into the target's mean: for each of
// the first's totals, the expectation over the second's.
static SolveStatus means_pair(const FrontierStep *s,const FrontierRow *row,int target,
  const int64_t *state,const StrikeTotals *first,const StrikeTotals *second,int64_t raw,
  double weight,int64_t cap){
  int64_t low[3],high[3];
  for(int i=0;i<3;i++){
    low[i]=first->kind_min[i]+second->kind_min[i]+(i==1?raw:0);
    high[i]=first->kind_max[i]+second->kind_max[i]+(i==1?raw:0);
  }
  if(!pending_fits(state,low,high))return SOLVE_INVALID_OUTCOME;
  const TotalBin *one=scratch.total_bins.at+first->bins,*two=scratch.total_bins.at+second->bins;
  for(int32_t i=0;record_zero_hits(state)&&i<first->width;i++)
    if(one[i].probability>0)
    for(int32_t j=0;j<second->width;j++)
      if(two[j].probability>0&&record_divides_by_zero(state,first->low+i+second->low+j+raw))
        return SOLVE_NATIVE_GAP;
  double sum=0;
  for(int32_t i=0;i<first->width;i++)if(one[i].probability>0){
    SolveStatus status=exchange_work();
    if(status)return status;
    sum+=one[i].probability*
      totals_expectation(second,row->damage[target]+raw+first->low+i,cap);
  }
  s->mean[target]+=row->mass*weight*sum;
  return SOLVE_OK;
}

// A strike as the run's sink reads it: its totals on the means' run, and on the card's its
// outcomes, which hold until the next strike is built, with its rider captures. Its target is the
// record `target`, whose hits its overflow reads.
typedef struct { StrikeTotals totals; const FrontierOutcome *outcomes; int32_t count; } StrikeRead;
static SolveStatus strike_read(const FrontierPhase *p,const int64_t *target,int figures,
                               int repeats,StrikeRead *read){
  int hp=(int)target[REC_HITS];
  return frontier.card?strike_outcomes(p,hp,target,figures,repeats,&read->outcomes,&read->count)
    :strike_totals(p,hp,target,figures,repeats,&read->totals);
}
// Fear's failed rolls when `rolled` of the target's figures roll, in scratch.fear_pmf: a strike
// of `figures` figures strikes with max(figures - failed, 0) after `failed` failures.
static SolveStatus fear_draws(const FrontierFear *fear,int rolled){
  if(rolled<0)return SOLVE_INVALID_DESCRIPTOR;
  SolveStatus status=buffer_fit(scratch.fear_pmf,(int64_t)rolled+1);
  if(!status)binomial(rolled,words_probability(fear->fail),scratch.fear_pmf.at);
  return status;
}
// On the card, a strike of `p` by `source` of probability `weight` on the row, with the riders
// `present`, that a Fear draw left `removed` figures short: its riders, and the draw into the open
// Cause Fear record.
static SolveStatus card_strike(const FrontierPhase *p,int source,uint32_t present,int removed,
                               double weight){
  if(!frontier.card)return SOLVE_OK;
  SolveStatus status=present?card_riders(source,present,card.row_mass*weight):SOLVE_OK;
  if(!status&&p->riders)status=card_fear(source,removed,card.row_mass*weight);
  return status;
}
// On the card, the mixture of strike outcomes: `read`'s, each with `raw` more undeath, of
// probability `weight`, merged into the `*mixed` outcomes of scratch.mix.
static SolveStatus card_mix(const StrikeRead *read,int64_t raw,double weight,int32_t *mixed){
  for(int32_t d=0;d<read->count;d++){
    FrontierOutcome out=read->outcomes[d];
    out.kind[DMG_UNDEATH]+=raw;
    out.probability*=weight;
    SolveStatus status=outcome_add(&scratch.mix,mixed,&out);
    if(status)return status;
  }
  return SOLVE_OK;
}
// On the card, the `mixed` outcomes of scratch.mix booked on `target`'s record on the row as its
// final records (terminal_add), and the target's healing histories, which its strike leaves.
static SolveStatus card_mix_final(const FrontierStep *s,const FrontierRow *row,int target,
                                  int32_t mixed){
  for(int32_t d=0;d<mixed;d++){
    const FrontierOutcome *out=&scratch.mix.at[d];
    SolveStatus status=terminal_add(row,target,row->side[target],out->kind[0],out->kind[1],
      out->kind[2],out->probability,s->cap[target],card.row_remaining[target],1);
    if(status)return status;
  }
  return card_heal_histories(row,target,0,0,1);
}
// On the card, A's records once its melee's heals leave its record `state` after `raw` drained,
// of probability `weight` on the row, with the riders `present`: its healing histories, its Life
// Steal riders and its final records, each with each of the row's deferred bookings on A booked,
// at its probability, or with none where the row defers none. Each heal is measured with every
// damage pending against A at it: the counter's (131:0x99823) is booked before A's melee heals
// (131:0x99939, Battle_Unit_Heal at 0x9A196), so A's remaining HP before and after its heals are
// both read with the booking applied. Given the row, its bookings are the counter's outcomes,
// drawn apart from the healing histories the row carries.
static SolveStatus card_melee_finals(const FrontierRow *row,uint32_t present,
                                     const int64_t *state,int64_t raw,double weight){
  const FrontierBooking *bookings=frontier.booking[frontier.current].at;
  int32_t b=row->booking_head[0];
  static const FrontierBooking none={0,{0,0,0},0};
  for(const FrontierBooking *booking=b?&bookings[b]:&none;booking;
      booking=booking->next?&bookings[booking->next]:0){
    double mass=b?booking->mass:card.row_mass;
    int64_t before[SIDE_WORDS],after[SIDE_WORDS],entry,healed;
    for(int i=0;i<SIDE_WORDS;i++){before[i]=row->side[0][i];after[i]=state[i];}
    SolveStatus status;
    if((status=record_book(before,booking->kind[0],booking->kind[1],booking->kind[2]))||
      (status=record_book(after,booking->kind[0],booking->kind[1],booking->kind[2])))
      return status;
    if(remaining_hp(before,&entry)||remaining_hp(after,&healed))return SOLVE_NATIVE_GAP;
    double share=card.row_mass>0?mass/card.row_mass:0;
    if((status=card_heal_histories(row,0,raw,healed-entry,weight*share))||
      (status=card_rider_heal(0,present,after,raw,entry,mass*weight))||
      (status=card_final(0,after,mass*weight)))return status;
    if(!b)break;
  }
  return SOLVE_OK;
}

// Merges A's healing branches that leave the same repeat figure count and summed raw drain.
static SolveStatus terminal_raw_add(int32_t *count,int figures,int64_t raw,double p){
  if((++frontier.raw_work&4095)==0&&frontier_deadline_hit())return SOLVE_DEADLINE;
  for(int i=0;i<*count;i++)if(scratch.raw.at[i].figures==figures&&
    scratch.raw.at[i].raw==raw){scratch.raw.at[i].probability+=p;return SOLVE_OK;}
  SolveStatus status=buffer_fit(scratch.raw,(int64_t)*count+1);
  if(status)return status;
  scratch.raw.at[(*count)++]=(DrainGroup){figures,raw,p};
  return SOLVE_OK;
}
// A's healing paths through its Haste repeat after its first strike's healing path `first`, in
// scratch.heal[0], `*count` of them, and the figures the repeat strikes with, `*repeat_figures`:
// the first strike struck with `figures` from A's record `initial`, and the repeat is made where
// `repeat`. A repeat of no figures heals nothing: its one path is `first`, with no further drain.
static SolveStatus repeat_heals(const FrontierHeal *heal,const int64_t *initial,int figures,
  int repeat,const HealPath *first,int *repeat_figures,int32_t *count){
  // The attacker's Haste repeat reads Cur_Figures again and takes off the first strike's
  // Feared_Figures (131:0x9996C..0x9999D), which counted the fear failures and the
  // pending damage's figures before the heals: it strikes with the first strike's
  // figures plus those the heals restored. The counterattacker's repeat passes the first
  // strike's Figs again (131:0x99876), so B's repeats add no restored figure.
  // PROVENANCE[touchRepeatFigures]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891 | Reference docs/DOS reconstructed/combat.c@span:16:639009db4ac0e6e81124ebaf | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
  // ENGINE-CLAIM[touchRepeatFigures]
  int second_figures=repeat
    ?figures+(int)first->state[REC_CUR_FIGURES]-(int)initial[REC_CUR_FIGURES]:0;
  if(second_figures<0)second_figures=0;
  *repeat_figures=second_figures;
  if(second_figures>0)return heal_paths(heal,first->state,second_figures,count);
  SolveStatus status=buffer_fit(scratch.heal[0],1);
  if(status)return status;
  scratch.heal[0].at[0]=*first;
  scratch.heal[0].at[0].raw=0;
  scratch.heal[0].at[0].probability=1;
  *count=1;
  return SOLVE_OK;
}
// A's drain groups for its first strike of `figures` figures from its record `initial` and, where
// `repeat`, its Haste repeat: its healing paths through both merged on the repeat's figure count
// and summed raw drain (terminal_raw_add), in their order, which is all the strikes on B read of
// them. At `*groups`, `*count` of them, which hold until the next call. They read the heal,
// `figures`, `initial`'s record and `repeat`, so an active heal's are made once per heal cache
// entry and repeat.
static SolveStatus drain_groups(const FrontierHeal *heal,const int64_t *initial,int figures,
  int repeat,const DrainGroup **groups,int32_t *count){
  SolveStatus status;
  int32_t entry=-1;
  if(heal->active){
    if((status=heal_entry(heal,initial,figures,&entry)))return status;
    int32_t made=scratch.heal_cache.entries.at[entry].drains[repeat];
    if(made){
      const DrainGroups *kept=&scratch.drains.at[made-1];
      *groups=scratch.drain_pool.at+kept->start;*count=kept->count;
      return SOLVE_OK;
    }
  }
  int32_t first_heals,merged=0;
  if((status=heal_paths(heal,initial,figures,&first_heals))||
    (status=buffer_fit(scratch.drain_paths,first_heals)))return status;
  for(int32_t i=0;i<first_heals;i++)scratch.drain_paths.at[i]=scratch.heal[0].at[i];
  for(int32_t ah=0;ah<first_heals;ah++){
    const HealPath *first=&scratch.drain_paths.at[ah];
    int second_figures;
    int32_t second_heals;
    if((status=repeat_heals(heal,initial,figures,repeat,first,&second_figures,&second_heals)))
      return status;
    for(int32_t sh=0;sh<second_heals;sh++){
      const HealPath *second=&scratch.heal[0].at[sh];
      if((status=terminal_raw_add(&merged,second_figures,first->raw+second->raw,
          first->probability*second->probability)))return status;
    }
  }
  if(entry<0){*groups=scratch.raw.at;*count=merged;return SOLVE_OK;}
  DrainGroups made={scratch.drain_pool_count,merged};
  if((status=buffer_fit(scratch.drains,(int64_t)scratch.drains_count+1))||
    (status=buffer_fit(scratch.drain_pool,(int64_t)made.start+merged)))return status;
  for(int32_t g=0;g<merged;g++)scratch.drain_pool.at[made.start+g]=scratch.raw.at[g];
  scratch.drain_pool_count=made.start+merged;
  scratch.drains.at[scratch.drains_count]=made;
  scratch.heal_cache.entries.at[entry].drains[repeat]=++scratch.drains_count;
  *groups=scratch.drain_pool.at+made.start;*count=merged;
  return SOLVE_OK;
}

// On the card, the counter's outcomes `read`, each with the heal path `path`'s raw drain as more
// undeath, of probability `weight` on the row, with the row `kept` of bank `dst` that holds B's
// healed record: each booked against A's record on the row into A's damage history and the
// exchange's marginal on A, and as A's final record or, where `deferred`, as a booking deferred
// on the kept row. The kept row's histories are the row's, B's healing histories shifted by the
// path; A's damage history on it does not move, as the counter records A's damage at once.
static SolveStatus counter_keep(const FrontierStep *s,const FrontierRow *row,int src,int dst,
  int32_t kept,const StrikeRead *read,const HealPath *path,double weight){
  int64_t healed;
  if(remaining_hp(path->state,&healed))return SOLVE_NATIVE_GAP;
  int64_t shift[FRONTIER_CARD_HISTORIES]={0};
  shift[2+1]=path->raw;
  shift[4+1]=healed-card.row_remaining[1];
  SolveStatus status=frontier_shift_histories(src,dst,row,kept,(1u<<FRONTIER_CARD_HISTORIES)-1,
    shift,weight);
  for(int32_t d=0;!status&&d<read->count;d++){
    const FrontierOutcome *out=&read->outcomes[d];
    int64_t kind[3]={out->kind[0],out->kind[1]+path->raw,out->kind[2]};
    double p=weight*out->probability;
    status=terminal_add(row,0,row->side[0],kind[0],kind[1],kind[2],p,s->cap[0],
      card.row_remaining[0],!s->deferred);
    if(!status&&s->deferred&&p!=0)status=frontier_add_booking(dst,kept,0,kind,card.row_mass*p);
  }
  return status;
}
// BU_AttackTarget's counterattack, B on A, with its Haste repeat, on the row `row` of bank `src`
// (131:0x9975E..0x99894). A step that keeps its rows (`keeps`) keeps in bank `dst` each row with
// B's record as each heal path leaves it, and A's record as the row has it, without the counter's
// booking: A's melee reads its figures from it. The means weigh A's capped damage into A's mean,
// and a kept row holds no damage of A. The card records A's damage, and A's final records unless it
// defers A's bookings on the kept rows (`deferred`, counter_keep).
// The counter (B on A, 131:0x99823) is made before the melee (A on B, 0x99939). Neither call
// sees the other's damage, which stays pending, but the counter's Life Steal heals B's record
// (131:0x9A196) before the melee reads it, so the melee's target is B as the counter left it.
// A's melee figures are counted after the counter from A's record and the gaze counter's
// damage alone (Feared_Figures, 131:0x998F3), neither of which the counter changes.
// PROVENANCE[stateCounterBeforeMelee]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:27:4e9d30b247207a03ac463531 | Reference docs/DOS reconstructed/combat.c@span:27:d4a7e975b6bfd718bb6073e3 | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
// ENGINE-CLAIM[stateCounterBeforeMelee]
static SolveStatus counter_row(const FrontierStep *s,const FrontierRow *row,int src,int dst){
  const FrontierPhase *b=s->phase;
  int64_t applied[REC_WORDS];
  if(record_apply(row->side[1],applied))return SOLVE_NATIVE_GAP;
  int figures=(int)applied[REC_CUR_FIGURES],repeats=b->attack.haste+1;
  // The counterattack subtracts BU_CauseFear(attacker, defender) from the defender's remaining
  // Figs (131:0x997FB..0x99800).
  // PROVENANCE[phaseCounterFear]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:8d850c29e94dcf12a2986840
  // ENGINE-CLAIM[phaseCounterFear]
  // The living count (`figures`) and B's record figure count (`rolled`) are separate: the latter
  // bounds BU_CauseFear's rolls, and its failed count comes off the striking count at the
  // caller's subtraction.
  // PROVENANCE[resolveFearFigureBounds]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:4d383df2cd78159fb82d9d6d | Reference docs/DOS reconstructed/combat.c@span:10:d37165276cfdf544efc6c269 | Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071
  // ENGINE-CLAIM[resolveFearFigureBounds]
  int rolled=s->fear->active?(int)row->side[1][REC_CUR_FIGURES]:0;
  SolveStatus status=fear_draws(s->fear,rolled);
  if(status)return status;
  const int64_t *target=row->side[0];
  // On the card: the counter's riders where it strikes with figures.
  uint32_t present=frontier.card&&figures>0?card_present(b,target):0;
  int32_t mixed=0;
  for(int failed=0;failed<=rolled;failed++){
    double draw=scratch.fear_pmf.at[failed];
    if(!(draw>0))continue;
    int k=figures-failed;if(k<0)k=0;
    StrikeRead read;
    int32_t heals;
    if((status=strike_read(b,target,k,repeats,&read))||
      (status=card_strike(b,1,present,figures-k,draw))||
      (status=heal_paths(&b->heal,row->side[1],k*repeats,&heals)))return status;
    for(int32_t h=0;h<heals;h++){
      const HealPath *path=&scratch.heal[0].at[h];
      double weight=draw*path->probability;
      if(b->heal.active&&(status=card_rider_heal(1,present,path->state,path->raw,
          card.row_remaining[1],card.row_mass*weight)))return status;
      // The means check the booking against A's record on the row alone. A's later heals keep its
      // pending damage, never lower its hits and leave no negative front figure damage, so a healed
      // record reaches BU_ApplyDamage's division by zero exactly where the row's does.
      if(!frontier.card&&(status=means_add(s,row,0,target,&read.totals,path->raw,weight,
          s->cap[0])))return status;
      if(!s->keeps){
        if(frontier.card&&(status=card_mix(&read,path->raw,weight,&mixed)))return status;
        continue;
      }
      FrontierRow next=*row;
      for(int i=0;i<SIDE_WORDS;i++)next.side[1][i]=path->state[i];
      next.damage[0]=0;
      int32_t kept;
      if((status=frontier_keep(dst,&next,row->mass*weight,&kept))||
        (frontier.card&&(status=counter_keep(s,row,src,dst,kept,&read,path,weight))))return status;
    }
  }
  // On the card A's healing histories are final where its bookings are not deferred.
  if(!frontier.card)return SOLVE_OK;
  if(!s->keeps)return card_mix_final(s,row,0,mixed);
  return s->deferred?SOLVE_OK:card_heal_histories(row,0,0,0,1);
}
// A's melee and its Haste repeat with Life Steal on the row `row` (melee_row), from A's `figures`
// figures, the Fear draws in scratch.fear_pmf of which `rolled` B figures make (none where `mode` is
// 2), and the riders `present`. Its first strike's heals restore A's figures before its repeat
// reads them (repeat_heals); the means read the heal paths by their drain groups.
static SolveStatus melee_heal_row(const FrontierStep *s,const FrontierRow *row,int figures,
                                  int rolled,uint32_t present){
  const FrontierPhase *a=s->phase;
  const int64_t *target=row->side[1];
  int repeat=s->mode==0&&a->attack.haste;
  SolveStatus status;
  for(int failed=0;failed<=rolled;failed++){
    double draw=scratch.fear_pmf.at[failed];
    if(!(draw>0))continue;
    int k=figures-failed;if(k<0)k=0;
    // A's first strike, its outcomes kept on the card for its repeat's.
    // The counter's Life Steal heals B's record (131:0x9A196) before A's strike and its repeat
    // (131:0x9999D) reach it, so their target is B as the counter left it.
    // PROVENANCE[stateCounterHealBeforeRepeat]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090 | Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891
    // ENGINE-CLAIM[stateCounterHealBeforeRepeat]
    StrikeRead first;
    if((status=strike_read(a,target,k,1,&first))||
      (frontier.card&&(status=buffer_fit(scratch.first,first.count))))return status;
    for(int32_t d=0;frontier.card&&d<first.count;d++)scratch.first.at[d]=first.outcomes[d];
    if((present&&(status=capture_keep()))||
      (frontier.card&&a->riders&&(status=card_fear(0,figures-k,card.row_mass*draw))))
      return status;
    // On the card, each of A's healing paths through its first strike and repeat: its healing
    // histories, its Life Steal riders and its final records.
    int32_t first_heals;
    if(frontier.card){
      if((status=heal_paths(&a->heal,row->side[0],k,&first_heals))||
        (status=buffer_fit(scratch.first_paths,first_heals)))return status;
      for(int32_t i=0;i<first_heals;i++)scratch.first_paths.at[i]=scratch.heal[0].at[i];
      for(int32_t ah=0;ah<first_heals;ah++){
        const HealPath *path=&scratch.first_paths.at[ah];
        int second_figures;
        int32_t second_heals;
        if((status=repeat_heals(&a->heal,row->side[0],k,repeat,path,&second_figures,
            &second_heals)))return status;
        for(int32_t sh=0;sh<second_heals;sh++){
          const HealPath *second=&scratch.heal[0].at[sh];
          if((status=card_melee_finals(row,present,second->state,path->raw+second->raw,
              draw*path->probability*second->probability)))return status;
        }
      }
    }
    // A's strikes on B read its healing paths only by their drain groups.
    const DrainGroup *groups;
    int32_t group_count;
    if((status=drain_groups(&a->heal,row->side[0],k,repeat,&groups,&group_count)))return status;
    for(int32_t g=0;g<group_count;g++){
      DrainGroup group=groups[g];
      double p=draw*group.probability;
      // A repeat of no figures books nothing: for the means, the first strike's totals alone.
      if(!frontier.card){
        StrikeTotals second;
        if(group.figures==0?(status=means_add(s,row,1,target,&first.totals,group.raw,p,
            s->cap[1]))
          :(status=strike_totals(a,(int)target[REC_HITS],target,group.figures,1,&second))||
          (status=means_pair(s,row,1,target,&first.totals,&second,group.raw,p,s->cap[1])))
          return status;
        continue;
      }
      static const FrontierOutcome no_strike={{0,0,0},1};
      StrikeRead second={.outcomes=&no_strike,.count=1};
      if(group.figures==0){
        if(present&&(status=capture_reset()))return status;
      }else if((status=strike_read(a,target,group.figures,1,&second)))return status;
      if(present&&(status=card_riders_pair(0,present,card.row_mass*p)))return status;
      for(int32_t d1=0;d1<first.count;d1++)
        if(scratch.first.at[d1].probability>0)
        for(int32_t d2=0;d2<second.count;d2++)
          if(second.outcomes[d2].probability>0){
          const FrontierOutcome *one=&scratch.first.at[d1],*two=&second.outcomes[d2];
          if((status=terminal_add(row,1,target,one->kind[0]+two->kind[0],
              group.raw+one->kind[1]+two->kind[1],one->kind[2]+two->kind[2],
              p*one->probability*two->probability,s->cap[1],card.row_remaining[1],1)))
            return status;
        }
    }
  }
  return SOLVE_OK;
}
// A's melee on B with its Haste repeat, the exchange's last strike, against the row `row`
// (131:0x998C7..0x999BB, or the First Strike block's repeat, 0x9996C): the means weigh B's capped
// damage into B's mean, and the card books A's strikes as B's final records. A strike that does not
// heal, without Life Steal or of no figures, strikes its repeat with the same figures, as one strike
// of both. On the card, where the counter deferred A's bookings (`deferred`), A's records on the
// row are final once A's own heals are made: its healing histories and its final records.
static SolveStatus melee_row(const FrontierStep *s,const FrontierRow *row){
  const FrontierPhase *a=s->phase;
  int64_t applied[REC_WORDS];
  if(record_apply(row->side[0],applied))return SOLVE_NATIVE_GAP;
  int figures=s->mode==1?0:(int)applied[REC_CUR_FIGURES];
  // The repeat after a First Strike with Haste reuses Feared_Figures: it subtracts the same local
  // without another BU_CauseFear call (131:0x99996), the row's retained draw.
  // PROVENANCE[resolveFirstStrikeFearReuse]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:17:e1390492fcea3ecd3481da5e | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
  // ENGINE-CLAIM[resolveFirstStrikeFearReuse]
  // After a First Strike with Haste, A's repeat reads Cur_Figures again and takes off the First
  // Strike's Feared_Figures (131:0x9996C..0x9999D): the draw the row retained, plus the figures
  // the First Strike's heals restored to A's record.
  // PROVENANCE[stateFirstStrikeFearReuse]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:37:19bf70dd7cd83d8741f7c2d4 | Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891 | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
  // ENGINE-CLAIM[stateFirstStrikeFearReuse]
  if(s->mode==2){
    if(row->fear_k<0||row->origin_figs<0)return SOLVE_INVALID_DESCRIPTOR;
    figures=row->fear_k+(int)row->side[0][REC_CUR_FIGURES]-row->origin_figs;
    if(figures<0)figures=0;
  }
  int rolled=s->mode==0&&s->fear->active?(int)row->side[1][REC_CUR_FIGURES]:0;
  SolveStatus status=fear_draws(s->fear,rolled);
  if(status)return status;
  const int64_t *target=row->side[1];
  // On the card: A's riders where it strikes with figures.
  uint32_t present=frontier.card&&figures>0?card_present(a,target):0;
  int32_t mixed=0,heals=a->heal.active&&figures>0;
  if(heals)status=melee_heal_row(s,row,figures,rolled,present);
  else for(int failed=0;!status&&failed<=rolled;failed++){
    double draw=scratch.fear_pmf.at[failed];
    if(!(draw>0))continue;
    int k=figures-failed;if(k<0)k=0;
    StrikeRead read;
    if((status=strike_read(a,target,k,a->attack.haste+1,&read))||
      (status=card_strike(a,0,present,figures-k,draw)))break;
    status=frontier.card?card_mix(&read,0,draw,&mixed)
      :means_add(s,row,1,target,&read.totals,0,draw,s->cap[1]);
  }
  if(status||!frontier.card)return status;
  if(heals)status=card_heal_histories(row,1,0,0,1);
  else status=card_mix_final(s,row,1,mixed);
  if(status||!s->deferred||heals)return status;
  return card_melee_finals(row,0,row->side[0],0,1);
}
