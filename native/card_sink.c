// Card sink, the DOS part: the riders, each side's final record, and the card result
// native_card_resolve publishes (NativeCardResult, declared by DOS_NATIVE_CARD_RESULT in
// Calculator/dos_abi.js). The card's distributions, phase records and captures they fill are the
// solver core's (native/solver_core/card.c).
// Part of the engine module; included by native/engine.c, not compiled alone.

// --- Riders ---
// The strike builds capture each target rider's distribution as they build its components
// (touch_build, touch_component, touch_add_area and gaze_row, native/frontier_steps.c): in
// capture_scratch.capture, by value. The strike cache keeps each entry's capture with its
// outcomes (capture_store), and a strike taken from the cache restores it (capture_restore,
// strike_entry). The step then tallies the capture (card_riders), weighted by the
// probability of its row and of the strike's own draws (its Fear, the heals before it), into the
// open record's riders of the striking side; given those, each rider's value is independent of
// the strike's other components, so the weighted sum is its marginal. Life Steal's two riders are
// tallied from the strike's heal paths (card_rider_heal).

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
// (capture_keep) and the capture's. Life Steal's riders are its heal paths' (card_rider_heal).
static SolveStatus card_strike_riders(int source,uint32_t present,double weight,int pair){
  int record=card.phase_count-1;
  card.rider_present[2*record+source]|=present;
  if(!(weight>0))return SOLVE_OK;
  uint32_t captured=present&~ATTACK_ROLL_RIDERS[ATTACK_ROLL_LIFE_STEAL];
  for(int key=0;key<CARD_RIDER_TARGETS;key++)if(captured>>key&1){
    const double *at=capture_scratch.capture[key].at;
    const double *first=capture_scratch.first_capture[key].at;
    int32_t width=capture_scratch.capture_width[key];
    int32_t first_width=pair?capture_scratch.first_width[key]:1;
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
// `state` less `entry`, its remaining HP before the heals with the same pending damage).
// Life Steal's healing is not a second view of its drain: the engine heals the attacker's
// record with it (Battle_Unit_Heal, 131:0x9A196), so it is its own rider on a source-HP axis.
// PROVENANCE[touchSourceHealing]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:14:4dcbf5d48fa6762060b37090
// ENGINE-CLAIM[touchSourceHealing]
static SolveStatus card_rider_heal(int source,uint32_t present,const int64_t *state,int64_t raw,
                                   int64_t entry,double weight){
  if(!(present&ATTACK_ROLL_RIDERS[ATTACK_ROLL_LIFE_STEAL])||!(weight>0))return SOLVE_OK;
  int64_t healed;
  if(remaining_hp(state,&healed))return SOLVE_NATIVE_GAP;
  int record=card.phase_count-1;
  SolveStatus status=card_add(card_rider_dist(record,source,CARD_RIDER_LIFE_STEAL),raw,weight);
  return status?status:card_add(card_rider_dist(record,source,CARD_RIDER_LIFE_STEAL_HEAL),
    healed-entry,weight);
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

// A final record of `side` (SIDE_WORDS words: the record and its pending damage) of probability
// `p`: the side's net HP loss, its HP at the start of the attack less its remaining HP on the
// record, Extra_Hits included, negative where the click's heals added more than its damage removed
// (CLAUDE.md, *Architecture*); the categories and Extra_Hits BU_ApplyDamage leaves; and whether a
// figure stands.
static SolveStatus card_final(int side,const int64_t *record,double p){
  int64_t applied[REC_WORDS],remaining;
  if(record_apply(record,applied)||remaining_hp(record,&remaining))return SOLVE_NATIVE_GAP;
  SolveStatus status;
  if((status=card_add(card_side_dist(side,CARD_METRIC_DAMAGE),card.start_hp[side]-remaining,p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_REGULAR),applied[REC_DAMAGE+DMG_REGULAR],p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_UNDEAD),applied[REC_DAMAGE+DMG_UNDEATH],p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_IRREVERSIBLE),
      applied[REC_DAMAGE+DMG_IRREVERSIBLE],p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_EXTRA_HITS),applied[REC_EXTRA_HITS],p)))
    return status;
  if(applied[REC_CUR_FIGURES]<=0)card.destroyed[side]+=p;
  return SOLVE_OK;
}

static NativeCardResult native_card;
__attribute__((export_name("native_card_result_ptr")))
int32_t native_card_result_ptr(void){return (int32_t)(uintptr_t)&native_card;}

// Publishes the card result of a run that ended on `status`, for the click records `seed`, their
// units' figure counts `max_figures`, and the click's flags `click_flags` and `slot_flags`. The
// bins stay in the arena until the next run.
static void card_publish(SolveStatus status,const int32_t seed[2][SIDE_WORDS],
  const int32_t *max_figures,int32_t click_flags,const int32_t *slot_flags){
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
#if BUILD == COM1
    // CoM 1's total is the one the figures state (battle_damage, native/prepare.c).
    native_card.damage[side]=(max_figures[side]-seed[side][REC_CUR_FIGURES])*seed[side][REC_HITS]
      +seed[side][REC_FRONT_FIGURE_DAMAGE];
#else
    native_card.damage[side]=(seed[side][REC_DAMAGE+DMG_REGULAR]&255)
      +(seed[side][REC_DAMAGE+DMG_UNDEATH]&255)+(seed[side][REC_DAMAGE+DMG_IRREVERSIBLE]&255);
#endif
  }
  for(int i=0;i<CARD_DIST_COUNT;i++){
    native_card.dist_low[i]=(int32_t)card.dist[i].low;
    native_card.dist_count[i]=card.dist[i].count;
    native_card.dist_bins[i]=(int32_t)(uintptr_t)card.dist[i].bins.at;
  }
  for(int i=0;i<CARD_DESTROYED_COUNT;i++)native_card.destroyed[i]=card.destroyed[i];
}
