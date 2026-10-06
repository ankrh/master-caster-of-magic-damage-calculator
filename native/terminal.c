// Terminal passes: the rows of the passes that read the frontier into the run's sink, with and
// without Life Steal in the final melee exchange. Each pass is one implementation for both sinks,
// which part at each strike: the means sink weighs each side's capped damage on the row into its
// mean, reading each strike by its totals (strike_totals), and the card sink (native/card_sink.c)
// takes the strike's outcomes as distributions, with each side's final record, and each strike's
// riders and Fear draws where the strike is made.
// Part of the engine module; included by native/engine.c, not compiled alone.
// The exchanges' `mode` is 0 for an ordinary exchange, 1 after a First Strike without Haste (A
// does not strike again), and 2 after one with Haste (A's repeat reads its retained Fear draw).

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
// Books the outcome (`normal`, `undead`, `irreversible`) of probability `p` against `target`'s
// record `state` into the card sink (card_terminal), with the target's remaining HP on entry,
// `entry`, and, where `final`, as the target's final record. SOLVE_NATIVE_GAP where the booked
// record reaches the native division by zero.
static SolveStatus terminal_add(const FrontierRow *row,int target,const int64_t *state,
  int64_t normal,int64_t undead,int64_t irreversible,double p,int cap,int64_t entry,int final){
  frontier.add_work++;
  if((frontier.add_work&4095)==0&&frontier_deadline_hit())return SOLVE_DEADLINE;
  if(p==0)return SOLVE_OK;
  int64_t n0=word(state[7]+normal);
  int64_t n1=word(state[8]+undead);
  int64_t n2=word(state[9]+irreversible);
  if(state[4]>0&&state[6]==0){
    int64_t total=word(word(word(n0+n1)+n2));
    if(total>0&&word(total+state[3])>0)return SOLVE_NATIVE_GAP;
  }
  int64_t shift=(n0-state[7])+(n1-state[8])+(n2-state[9]);
  return card_terminal(row,target,state,n0,n1,n2,normal+undead+irreversible,shift,p,cap,entry,
    final);
}

// The means' strikes, by their totals. An outcome moves the target's damage on the row by its
// pending words' moves, which sum to its total where no word wraps. A category's pending damage
// never reaches the 16-bit word bound (user, 2026-10-07): an outcome whose pending word would
// leave the signed word's range is SOLVE_INVALID_OUTCOME, found from each category's least and
// greatest damage among the outcomes booked together.
static int pending_fits(const int64_t *state,const int64_t *low,const int64_t *high){
  for(int i=0;i<3;i++)
    if(word(state[7+i]+low[i])!=state[7+i]+low[i]||word(state[7+i]+high[i])!=state[7+i]+high[i])
      return 0;
  return 1;
}
// Whether booking `added` more pending damage on `state` reaches the native division by zero, as
// terminal_add finds it, where no pending word wraps.
static int pending_gap(const int64_t *state,int64_t added){
  if(state[4]<=0||state[6]!=0)return 0;
  int64_t total=word(state[7]+state[8]+state[9]+added);
  return total>0&&word(total+state[3])>0;
}
// Booking `t`'s outcomes, each with `raw` more undeath, on `state`: SOLVE_INVALID_OUTCOME where a
// pending word would leave its range, and SOLVE_NATIVE_GAP where the booked record reaches the
// native division by zero.
static SolveStatus totals_check(const int64_t *state,const StrikeTotals *t,int64_t raw){
  int64_t low[3]={t->kind_min[0],t->kind_min[1]+raw,t->kind_min[2]};
  int64_t high[3]={t->kind_max[0],t->kind_max[1]+raw,t->kind_max[2]};
  if(!pending_fits(state,low,high))return SOLVE_INVALID_OUTCOME;
  const TotalBin *bins=scratch.total_bins.at+t->bins;
  for(int32_t i=0;state[4]>0&&state[6]==0&&i<t->width;i++)
    if(bins[i].probability>0&&pending_gap(state,t->low+i+raw))return SOLVE_NATIVE_GAP;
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
// One expectation's work, which polls the deadline every 4096.
static SolveStatus means_work(void){
  return (++frontier.add_work&4095)==0&&frontier_deadline_hit()?SOLVE_DEADLINE:SOLVE_OK;
}
// Weighs `t`'s outcomes, each with `raw` more undeath, of probability `weight` against `target`'s
// record `state` into the target's mean: its damage on the row moved by their totals, capped at
// `cap`.
static SolveStatus means_add(const FrontierStep *s,const FrontierRow *row,int target,
  const int64_t *state,const StrikeTotals *t,int64_t raw,double weight,int64_t cap){
  SolveStatus status=means_work();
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
  for(int32_t i=0;state[4]>0&&state[6]==0&&i<first->width;i++)if(one[i].probability>0)
    for(int32_t j=0;j<second->width;j++)
      if(two[j].probability>0&&pending_gap(state,first->low+i+second->low+j+raw))
        return SOLVE_NATIVE_GAP;
  double sum=0;
  for(int32_t i=0;i<first->width;i++)if(one[i].probability>0){
    SolveStatus status=means_work();
    if(status)return status;
    sum+=one[i].probability*
      totals_expectation(second,row->damage[target]+raw+first->low+i,cap);
  }
  s->mean[target]+=row->mass*weight*sum;
  return SOLVE_OK;
}
// Factorized terminal exchange when neither attack changes its source record.
// Both sides read the same pre-exchange row, and each side's damage on it. A First Strike row
// retains its sampled Fear count through Haste; ordinary bilateral Fear makes one native sample
// per call. On the card each target's booked record is final, and neither side's healing
// histories move.
static SolveStatus exchange_row(const FrontierStep *s,const FrontierRow *row){
  const FrontierFear *fear=s->fear;
  for(int source=0;source<2;source++){
    int target=1-source,cap=s->cap[target];
    const FrontierPhase *p=s->strike[source];
    int64_t applied[7];
    if(record_apply(row->side[source],applied))return SOLVE_NATIVE_GAP;
    int figures=(int)applied[4];
    if(source==0&&s->mode==1)figures=0;
    // The repeat after a First Strike with Haste reuses Feared_Figures: it subtracts the same local
    // without another BU_CauseFear call (131:0x99996), the row's retained draw.
    // PROVENANCE[resolveFirstStrikeFearReuse]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:17:e1390492fcea3ecd3481da5e | Reference docs/DOS reconstructed/combat.c@span:14:2c609f3c6e8913b5edf87c34
    // ENGINE-CLAIM[resolveFirstStrikeFearReuse]
    if(source==0&&s->mode==2){
      if(row->fear_k<0||row->origin_figs<0)return SOLVE_INVALID_DESCRIPTOR;
      figures=row->fear_k+(int)row->side[0][4]-row->origin_figs;
      if(figures<0)figures=0;
    }
    // The living count (`figures`) and B's record figure count (`rolled`) are separate: the latter
    // bounds BU_CauseFear's rolls, and its failed count comes off the striking count at the
    // caller's subtraction.
    // PROVENANCE[resolveFearFigureBounds]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:4d383df2cd78159fb82d9d6d | Reference docs/DOS reconstructed/combat.c@span:10:d37165276cfdf544efc6c269 | Reference docs/DOS reconstructed/combat.c@span:38:1f59c58e8a9ba05dd711c071
    // ENGINE-CLAIM[resolveFearFigureBounds]
    int rolled=(fear->active&&!(source==0&&s->mode!=0))?(int)row->side[1][4]:0;
    if(rolled<0)return SOLVE_INVALID_DESCRIPTOR;
    SolveStatus status=buffer_fit(scratch.fear_pmf,(int64_t)rolled+1);
    if(status)return status;
    double *fear_pmf=scratch.fear_pmf.at;
    binomial(rolled,fear->probability,fear_pmf);
    int32_t count=0;
    // On the card: the source's strike riders where it strikes with figures, and the figures
    // each Fear draw removes from a strike that is made, into the open Cause Fear record.
    uint32_t present=frontier.card&&figures>0?card_present(p,row->side[target]):0;
    int fears=frontier.card&&p->riders;
    for(int failed=0;failed<=rolled;failed++)if(fear_pmf[failed]>0){
      int k=figures-failed;if(k<0)k=0;
      if(!frontier.card){
        StrikeTotals totals;
        if((status=strike_totals(p,p->attack.hp,row->side[target],k,p->attack.haste+1,&totals))||
          (status=means_add(s,row,target,row->side[target],&totals,0,fear_pmf[failed],cap)))
          return status;
        continue;
      }
      const FrontierOutcome *outcomes;
      int32_t current;
      if((status=strike_outcomes(p,p->attack.hp,row->side[target],k,p->attack.haste+1,
          &outcomes,&current)))return status;
      double weight=card.row_mass*fear_pmf[failed];
      if((present&&(status=card_riders(source,present,weight)))
        ||(fears&&(status=card_fear(source,figures-k,weight))))return status;
      for(int d=0;d<current;d++){
        FrontierOutcome out=outcomes[d];
        out.probability*=fear_pmf[failed];
        if((status=outcome_add(&scratch.mix,&count,&out)))return status;
      }
    }
    if(!frontier.card)continue;
    for(int d=0;d<count;d++){
      const FrontierOutcome *out=&scratch.mix.at[d];
      if((status=terminal_add(row,target,row->side[target],out->kind[0],out->kind[1],
          out->kind[2],out->probability,cap,card.row_remaining[target],1)))return status;
    }
    if((status=card_heal_histories(row,target,0,0,1)))return status;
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
  scratch.raw.at[(*count)++]=(TerminalRawGroup){figures,raw,p};
  return SOLVE_OK;
}
// Exact means for the coupled terminal counter→melee exchange with Life Steal
// on either side. Counter healing changes B before A reads target figures/hits;
// counter damage is booked against A's pre-strike state. A's Haste repeat
// rereads figures restored by its first heal. First Strike mode 2 uses its
// retained Fear draw for one post-counter strike. A side without Life Steal has
// the one healing path that changes nothing. On the card each side's final record is its healed
// record with the other's damage booked: B's at B's strike outcomes (its healed record before A's
// strike, which is final after a First Strike without Haste), A's at the loop the means run over
// A's healed records, or its row record after a First Strike without Haste.
static SolveStatus healing_exchange_row(const FrontierStep *s,const FrontierRow *row){
  const FrontierFear *fear=s->fear;
  const FrontierPhase *a=s->strike[0],*b=s->strike[1];
  int mode=s->mode;
  SolveStatus status;
  if(mode==1&&frontier.card){
    // A does not strike again: its healing histories stay the row's.
    if((status=card_history(row,1,0,1,s->cap[1]))||(status=card_heal_histories(row,0,0,0,1))||
      (status=card_add(card_phase_dist(1),0,card.row_mass)))return status;
  }else if(mode==1){
    int64_t shown=row->damage[1];
    if(shown<0)shown=0;if(shown>s->cap[1])shown=s->cap[1];
    s->mean[1]+=row->mass*(double)shown;
  }
  int64_t applied[7];
  // The counter (B on A, 131:0x99823) is made before the melee (A on B, 0x99939). Neither call
  // sees the other's damage, which stays pending, but the counter's Life Steal heals B's record
  // (131:0x9A196) before the melee reads it, so the melee's target is B as the counter left it.
  // A's melee figures are counted after the counter from A's record and the gaze counter's
  // damage alone (Feared_Figures, 131:0x998F3), neither of which the counter changes.
  // PROVENANCE[stateCounterBeforeMelee]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:27:4e9d30b247207a03ac463531 | Reference docs/DOS reconstructed/combat.c@span:27:d4a7e975b6bfd718bb6073e3 | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
  // ENGINE-CLAIM[stateCounterBeforeMelee]
  if(record_apply(row->side[1],applied))return SOLVE_NATIVE_GAP;
  int b_figures=(int)applied[4];
  int b_rolled=fear->active?(int)row->side[1][4]:0;
  if(b_rolled<0)return SOLVE_INVALID_DESCRIPTOR;
  if((status=buffer_fit(scratch.fear_pmf,(int64_t)b_rolled+1))||
    (status=buffer_fit(scratch.counter_fear,(int64_t)b_figures+1)))return status;
  binomial(b_rolled,fear->probability,scratch.fear_pmf.at);
  // The counterattack subtracts BU_CauseFear(attacker, defender) from the defender's remaining
  // Figs (131:0x997FB..0x99800).
  // PROVENANCE[phaseCounterFear]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:12:8d850c29e94dcf12a2986840
  // ENGINE-CLAIM[phaseCounterFear]
  for(int kb=0;kb<=b_figures;kb++)
    scratch.counter_fear.at[kb]=fear_weight(fear,b_figures,b_rolled,kb);
  // On the card: B's counter riders where it strikes with figures, each Fear draw's figures removed
  // from a counter that is made, and below A's riders and draws likewise.
  uint32_t b_present=frontier.card&&b_figures>0?card_present(b,row->side[0]):0;
  for(int kb=0;kb<=b_figures;kb++){
    double fear_b=scratch.counter_fear.at[kb];
    if(fear_b==0)continue;
    // The counter's outcomes on the card, and its totals for the means.
    const FrontierOutcome *b_outcomes;
    int32_t b_count=0,b_heals;
    StrikeTotals b_totals;
    int b_repeats=b->attack.haste+1;
    if(frontier.card
      ?(status=strike_outcomes(b,(int)row->side[0][6],row->side[0],kb,b_repeats,
        &b_outcomes,&b_count))||(status=buffer_fit(scratch.counter,b_count))
      :(status=strike_totals(b,(int)row->side[0][6],row->side[0],kb,b_repeats,&b_totals)))
      return status;
    if((b_present&&(status=card_riders(1,b_present,card.row_mass*fear_b)))
      ||(frontier.card&&b->riders&&(status=card_fear(1,b_figures-kb,card.row_mass*fear_b))))
      return status;
    for(int d=0;d<b_count;d++)scratch.counter.at[d]=b_outcomes[d];
    if((status=heal_paths(&b->heal,row->side[1],kb*b_repeats,&b_heals))||
      (status=buffer_fit(scratch.counter_paths,b_heals)))return status;
    for(int i=0;i<b_heals;i++)scratch.counter_paths.at[i]=scratch.heal[0].at[i];
    const FrontierOutcome *counter=scratch.counter.at;
    for(int bh=0;bh<b_heals;bh++){
      HealPath bpath=scratch.counter_paths.at[bh];
      double b_probability=fear_b*bpath.probability;
      if(b_present&&(status=card_rider_heal(1,b_present,bpath.state,bpath.raw,
          card.row_mass*b_probability)))return status;
      if(!frontier.card&&(status=means_add(s,row,0,row->side[0],&b_totals,bpath.raw,
          b_probability,s->cap[0])))return status;
      for(int db=0;db<b_count;db++)
        if(counter[db].probability>0){
        const FrontierOutcome *bout=&counter[db];
        if((status=terminal_add(row,0,row->side[0],bout->kind[0],
            bout->kind[1]+bpath.raw,bout->kind[2],
            b_probability*bout->probability,s->cap[0],card.row_remaining[0],mode==1)))
          return status;
      }
      // B's healed record: its remaining HP on entry to A's strike, and its healing histories.
      int64_t b_entry=0;
      if(frontier.card){
        if(remaining_hp(bpath.state,&b_entry))return SOLVE_NATIVE_GAP;
        if((status=card_heal_histories(row,1,bpath.raw,b_entry-card.row_remaining[1],
            b_probability)))return status;
        if(mode==1&&(status=card_final(1,bpath.state,card.row_mass*b_probability)))
          return status;
      }
      if(mode==1)continue;
      if(record_apply(row->side[0],applied))return SOLVE_NATIVE_GAP;
      int a_figures=(int)applied[4];
      // After a First Strike with Haste, A's repeat reads Cur_Figures again and takes off the First
      // Strike's Feared_Figures (131:0x9996C..0x9999D): the draw the row retained, plus the figures
      // the First Strike's heals restored to A's record.
      // PROVENANCE[stateFirstStrikeFearReuse]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:37:19bf70dd7cd83d8741f7c2d4 | Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891 | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
      // ENGINE-CLAIM[stateFirstStrikeFearReuse]
      if(mode==2){
        if(row->fear_k<0||row->origin_figs<0)return SOLVE_INVALID_DESCRIPTOR;
        a_figures=row->fear_k+(int)row->side[0][4]-row->origin_figs;
        if(a_figures<0)a_figures=0;
      }
      int a_rolled=mode==0&&fear->active?(int)bpath.state[4]:0;
      if(a_rolled<0)return SOLVE_INVALID_DESCRIPTOR;
      if((status=buffer_fit(scratch.fear_pmf,(int64_t)a_rolled+1)))return status;
      binomial(a_rolled,fear->probability,scratch.fear_pmf.at);
      // A's strike riders, its first strike's kept to add to its repeat's.
      uint32_t a_present=frontier.card&&a_figures>0?card_present(a,bpath.state):0;
      for(int ka=0;ka<=a_figures;ka++){
        double fear_a=mode==2?(ka==a_figures?1:0)
          :fear_weight(fear,a_figures,a_rolled,ka);
        if(fear_a==0)continue;
        // A's first strike's outcomes on the card, and its totals for the means.
        const FrontierOutcome *first_outcomes;
        int32_t first_count=0,first_heals;
        StrikeTotals first_totals;
        // The counter's Life Steal heals B's record (131:0x9A196) before A's strike and its repeat
        // (131:0x9999D) reach it, so their target is B as the counter left it.
        // PROVENANCE[stateCounterHealBeforeRepeat]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090 | Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891
        // ENGINE-CLAIM[stateCounterHealBeforeRepeat]
        if(frontier.card
          ?(status=strike_outcomes(a,(int)bpath.state[6],bpath.state,ka,1,
            &first_outcomes,&first_count))||(status=buffer_fit(scratch.first,first_count))
          :(status=strike_totals(a,(int)bpath.state[6],bpath.state,ka,1,&first_totals)))
          return status;
        if((a_present&&(status=capture_keep()))
          ||(frontier.card&&(status=card_fear(0,a_figures-ka,
            card.row_mass*b_probability*fear_a))))return status;
        for(int d=0;d<first_count;d++)scratch.first.at[d]=first_outcomes[d];
        if((status=heal_paths(&a->heal,row->side[0],ka,&first_heals))||
          (status=buffer_fit(scratch.first_paths,first_heals)))return status;
        for(int i=0;i<first_heals;i++)scratch.first_paths.at[i]=scratch.heal[0].at[i];
        // Healing state controls the repeat's figure count, but attack
        // damage reads only that count and the sum of raw drains. Aggregate
        // the healing branches on those two values before rolling damage.
        int32_t raw_count=0;
        for(int ah=0;ah<first_heals;ah++){
          HealPath first=scratch.first_paths.at[ah];
          // The attacker's Haste repeat reads Cur_Figures again and takes off the first strike's
          // Feared_Figures (131:0x9996C..0x9999D), which counted the fear failures and the
          // pending damage's figures before the heals: it strikes with the first strike's
          // figures plus those the heals restored. The counterattacker's repeat passes the first
          // strike's Figs again (131:0x99876), so B's repeats above add no restored figure.
          // PROVENANCE[touchRepeatFigures]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:25:4b8c2cb9632aad1e9a281891 | Reference docs/DOS reconstructed/combat.c@span:16:639009db4ac0e6e81124ebaf | Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
          // ENGINE-CLAIM[touchRepeatFigures]
          int second_figures=mode==0&&a->attack.haste
            ?ka+(int)first.state[4]-(int)row->side[0][4]:0;
          if(second_figures<0)second_figures=0;
          int32_t second_heals;
          if(second_figures==0){
            if((status=buffer_fit(scratch.heal[0],1)))return status;
            scratch.heal[0].at[0]=first;
            scratch.heal[0].at[0].raw=0;
            scratch.heal[0].at[0].probability=1;
            second_heals=1;
          }else if((status=heal_paths(&a->heal,first.state,second_figures,&second_heals)))
            return status;
          for(int sh=0;sh<second_heals;sh++){
            const HealPath *second=&scratch.heal[0].at[sh];
            // A's healed record and its healing histories, on the card.
            double a_probability=b_probability*fear_a*first.probability*second->probability;
            if(frontier.card){
              int64_t healed;
              if(remaining_hp(second->state,&healed))return SOLVE_NATIVE_GAP;
              if((status=card_heal_histories(row,0,first.raw+second->raw,
                  healed-card.row_remaining[0],a_probability))
                ||(status=card_rider_heal(0,a_present,second->state,first.raw+second->raw,
                  card.row_mass*a_probability)))return status;
            }
            // The counter was pending while A healed. Validate its native
            // application against the healed A record before finalizing it; on the card it is
            // A's final record.
            if(!frontier.card&&(status=totals_check(second->state,&b_totals,bpath.raw)))
              return status;
            for(int db=0;db<b_count;db++)
              if(counter[db].probability>0){
              int64_t record[10];
              for(int i=0;i<10;i++)record[i]=second->state[i];
              const FrontierOutcome *bout=&counter[db];
              record_book(record,bout->kind[0],bout->kind[1]+bpath.raw,bout->kind[2]);
              if(record_divides_by_zero(record))return SOLVE_NATIVE_GAP;
              if(frontier.card&&(status=card_final(0,record,
                  card.row_mass*a_probability*bout->probability)))return status;
            }
            int64_t raw=first.raw+second->raw;
            if((status=terminal_raw_add(&raw_count,second_figures,raw,
                first.probability*second->probability)))return status;
          }
        }
        for(int g=0;g<raw_count;g++){
          TerminalRawGroup group=scratch.raw.at[g];
          double p=b_probability*fear_a*group.probability;
          // A repeat of no figures books nothing: for the means, the first strike's totals alone.
          if(!frontier.card){
            StrikeTotals second_totals;
            if(group.figures==0?(status=means_add(s,row,1,bpath.state,&first_totals,group.raw,p,
                s->cap[1]))
              :(status=strike_totals(a,(int)bpath.state[6],bpath.state,group.figures,1,
                &second_totals))||(status=means_pair(s,row,1,bpath.state,&first_totals,
                &second_totals,group.raw,p,s->cap[1])))return status;
            continue;
          }
          static const FrontierOutcome no_strike={{0,0,0},1};
          const FrontierOutcome *second_outcomes;
          int32_t second_count;
          if(group.figures==0){
            second_outcomes=&no_strike;
            second_count=1;
            if(a_present&&(status=capture_reset()))return status;
          }else if((status=strike_outcomes(a,(int)bpath.state[6],bpath.state,group.figures,1,
              &second_outcomes,&second_count)))return status;
          if(a_present&&(status=card_riders_pair(0,a_present,card.row_mass*p)))return status;
          const FrontierOutcome *first_kept=scratch.first.at;
          for(int d1=0;d1<first_count;d1++)
            if(first_kept[d1].probability>0)
            for(int d2=0;d2<second_count;d2++)
              if(second_outcomes[d2].probability>0){
              const FrontierOutcome *first_out=&first_kept[d1];
              const FrontierOutcome *second_out=&second_outcomes[d2];
              if((status=terminal_add(row,1,bpath.state,
                  first_out->kind[0]+second_out->kind[0],
                  group.raw+first_out->kind[1]+second_out->kind[1],
                  first_out->kind[2]+second_out->kind[2],
                  p*first_out->probability*second_out->probability,s->cap[1],b_entry,1)))
                return status;
            }
        }
      }
    }
  }
  return SOLVE_OK;
}
