// Card sink, the Caster part: the card's phase records, the riders, each side's final record, and
// the card result native_click_card publishes (CasterCardResult, declared by
// CASTER_NATIVE_CARD_RESULT in Calculator/caster_abi.js). The card's distributions, phase records
// and Cause Fear marginals they fill are the solver core's (native/solver_core/card.c). The plan's
// run (click_run, native/caster/click.c) feeds it on the card's run: each step opens its records
// (card_step_open), books each call's result on its target (card_book), the kernel tallies the
// call's Cause Fear draws and riders (ApplyAttack_outcomes, native/caster/frontier_steps.c), and
// the step closes its records (card_step_close). The terminal pass (card_terminal_run) reads each
// side's final record as the means' terminal does (native/caster/terminal.c).
// Part of the engine module; included by native/caster/engine.c, not compiled alone.

// Each record's attacking side, attack type and Haste repeat (CASTER_NATIVE_CARD_RESULT), and the
// first record whose destroyed probabilities are not yet stated.
static struct {
  int32_t attacker[CARD_PHASE_CAP],at[CARD_PHASE_CAP],repeat[CARD_PHASE_CAP];
  int32_t destroyed_from;
} card_records;

// The record kind (CARD_PHASE_*) of the call step `s`.
static int card_step_kind(const CasterStep *s){
  switch(s->kind){
    case CSTEP_SPELL: return CARD_PHASE_WALL_OF_FIRE;
    case CSTEP_VOLLEY: return CARD_PHASE_RANGED;
    case CSTEP_MELEE: return s->first_strike?CARD_PHASE_FIRST_STRIKE:CARD_PHASE_MELEE;
    case CSTEP_HASTE: return CARD_PHASE_HASTE;
    case CSTEP_COUNTER: return CARD_PHASE_COUNTER;
  }
  switch(s->call.at){
    case AT_DOOMGAZE: case AT_DEATHGAZE: case AT_STONINGGAZE: return CARD_PHASE_GAZE;
    case AT_FIREBREATH: case AT_LIGHTNINGBREATH: return CARD_PHASE_BREATH;
    case AT_THROWN: return CARD_PHASE_THROWN;
  }
  HALT("card_step_kind: a call step of no card record kind.");
  return 0;
}
// Notes the record just opened as of step `s`.
static void card_record_note(const CasterStep *s){
  int j=card.phase_count-1;
  card_records.attacker[j]=s->as;
  card_records.at[j]=s->kind==CSTEP_SPELL?0:(int32_t)s->call.at;
  card_records.repeat[j]=s->repeat;
}

// Opens step `s`'s records: the Cause Fear record of the draws inside its call, where Melee Fear's
// loop runs, then the call's.
static SolveStatus card_step_open(const CasterStep *s){
  SolveStatus status=card_fear_phase(CARD_PHASE_FEAR,s->kind!=CSTEP_SPELL&&s->call.fear&&
    !s->call.exits);
  if(status)return status;
  if(card.fear_record>=0)card_record_note(s);
  if((status=card_phase(card_step_kind(s))))return status;
  card_record_note(s);
  return SOLVE_OK;
}
// Closes step `s`'s records: each record from card_records.destroyed_from states each side's
// probability of being `dead` on the bank the step leaves, except after the exchange's `melee` and
// `haste` calls, whose results the counterattack's step deals or reads.
static SolveStatus card_step_close(const CasterStep *s){
  if((s->kind==CSTEP_MELEE&&!s->first_strike)||s->kind==CSTEP_HASTE)return SOLVE_OK;
  if(card_destroyed(frontier.current))return SOLVE_NATIVE_GAP;
  int last=card.phase_count-1;
  for(int j=card_records.destroyed_from;j<last;j++)for(int side=0;side<2;side++)
    card.destroyed[CARD_DESTROYED_PHASE+2*j+side]=card.destroyed[CARD_DESTROYED_PHASE+2*last+side];
  card_records.destroyed_from=card.phase_count;
  return SOLVE_OK;
}

// Readies the current bank's row `row` (card_row) for a call by side `as`: the kernel tallies at
// the row's probability (card_call).
static SolveStatus card_row_begin(const FrontierRow *row,int as){
  SolveStatus status=card_row(row);
  card_call.weight=card.row_mass;
  card_call.as=as;
  return status;
}
// A result of `damage` in all booked on `target` with probability `p` on the current row, into the
// open record's marginal, capped at the target's remaining HP on entry, `entry`.
static SolveStatus card_book(int target,int64_t damage,int64_t entry,double p){
  return card_add(card_phase_dist(target),card_shown(damage,entry),card.row_mass*p);
}

// --- Riders ---

static int card_rider_dist(int record,int source,int key){
  return CARD_DIST_RIDER+(2*record+source)*CARD_RIDER_COUNT+key;
}
// Rider `key` of the call the kernel runs, of `value` at probability `weight`, into the open
// record's riders of the call's attacking side, which it marks placed.
static void card_call_rider(int key,int64_t value,double weight){
  int record=card.phase_count-1;
  card.rider_present[2*record+card_call.as]|=1u<<key;
  if(!(weight>0))return;
  if(card_add(card_rider_dist(record,card_call.as,key),value,weight))
    HALT("card_call_rider: a rider's distribution cannot grow.");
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

// --- The final records ---

// Side `side`'s HP on its row words `w` where the card measures a heal: as the closing
// recalculation would leave it (closing_hp), floored at zero, so a heal's raising of `bonushp`
// counts as the HP the published total reads it to add.
static int64_t card_heal_hp(int side,const int64_t *w){
  int64_t hp=closing_hp(side,w);
  return hp>0?hp:0;
}

// A final record `record` (SIDE_WORDS row words) of `side`, of probability `p`: the side's net HP
// loss, its HP at the start of the attack less its HP on the record (click_final_hp,
// native/caster/terminal.c); the categories and `bonushp` the record holds; and whether it is
// `dead`.
static SolveStatus card_final(int side,const int64_t *record,double p){
  int64_t remaining;
  SolveStatus status=click_final_hp(side,record,&remaining);
  if(status)return status;
  int64_t irrec=record[ROW_Irrecoverabledamage],undead=record[ROW_Undeaddamage];
  if((status=card_add(card_side_dist(side,CARD_METRIC_DAMAGE),card.start_hp[side]-remaining,p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_REGULAR),
      record[ROW_Totaldamage]-irrec-undead,p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_UNDEAD),undead,p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_IRREVERSIBLE),irrec,p))
    ||(status=card_add(card_side_dist(side,CARD_METRIC_EXTRA_HITS),record[ROW_bonushp],p)))
    return status;
  if(record[ROW_dead])card.destroyed[side]+=p;
  return SOLVE_OK;
}

// The terminal pass over the bank the plan leaves: each row's final records (card_final) and its
// raw drain and healed histories, at the row's probability.
static SolveStatus card_terminal_run(void){
  const int bank=frontier.current;
  for(int n=0;n<frontier.row_count[bank];n++){
    const FrontierRow *row=&frontier.rows[bank].at[n];
    SolveStatus status=card_row(row);
    for(int side=0;side<2&&!status;side++)
      if(!(status=card_final(side,row->side[side],card.row_mass)))
        status=card_heal_histories(row,side,0,0,1);
    if(status)return status;
  }
  return SOLVE_OK;
}

// --- The card result ---

static CasterCardResult native_card;
__attribute__((export_name("native_card_result_ptr")))
int32_t native_card_result_ptr(void){return (int32_t)(uintptr_t)&native_card;}

// Publishes the card result of a run that ended on `status`. The bins stay in the arena until the
// next run.
static void card_publish(SolveStatus status){
  if(!status)status=card_riders_finish();
  native_card=(CasterCardResult){.status=status};
  if(status)return;
  native_card.phase_count=card.phase_count;
  for(int j=0;j<card.phase_count;j++){
    native_card.phase_kind[j]=card.phase_kind[j];
    native_card.phase_attacker[j]=card_records.attacker[j];
    native_card.phase_at[j]=card_records.at[j];
    native_card.phase_repeat[j]=card_records.repeat[j];
  }
  for(int i=0;i<2*CARD_PHASE_CAP;i++)native_card.rider_present[i]=(int32_t)card.rider_present[i];
  for(int side=0;side<2;side++){
    native_card.figures[side]=(int32_t)row_side[side].figures;
    native_card.hits[side]=(int32_t)row_side[side].hp_per_figure;
    native_card.damage[side]=click_plan.seed[side][ROW_Totaldamage];
    native_card.start_hp[side]=(int32_t)card.start_hp[side];
  }
  for(int i=0;i<CARD_DIST_COUNT;i++){
    native_card.dist_low[i]=(int32_t)card.dist[i].low;
    native_card.dist_count[i]=card.dist[i].count;
    native_card.dist_bins[i]=(int32_t)(uintptr_t)card.dist[i].bins.at;
  }
  for(int i=0;i<CARD_DESTROYED_COUNT;i++)native_card.destroyed[i]=card.destroyed[i];
}

// The card of the planned click (native_click_plan): the plan run once into the card sink with no
// deadline, then the terminal pass; its SolveStatus, and the card result native_card_result_ptr
// reads.
__attribute__((export_name("native_click_card")))
int32_t native_click_card(void){
  trace_begin(0);
  card_records=(typeof(card_records)){0};
  closing_begin();
  SolveStatus status=click_run(-1,1);
  for(int side=0;side<2&&!status;side++)status=click_start_hp(side,&card.start_hp[side]);
  if(!status)status=card_terminal_run();
  card_publish(status);
  return status;
}
