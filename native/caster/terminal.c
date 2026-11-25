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
// its unit. In Warlord it runs `UnitCalcPre.CAS` and `UnitCalc.CAS` (native/caster/
// scripts_warlord.c). What it leaves for `TotalHpLeft`, `HpPerFigure` and `Units.figures`,
// depends on none of the three damage words: the compiled recalculation reads `Totaldamage` only where
// `Iscombat` is false (native/caster/recalculate.c, $005A76D3..$005A79D6), and Warlord's scripts
// read the damage (`GETDAMAGE`) only for Rage's attack and ranged strength and for the Red Button's
// and Tactical Retreat's charges, and write the hit points in combat only for Xenoveterinary,
// which reads the owner's research and the unit's Fantastic, and the figures only in
// `CreateUnit.CAS`; none of these reads another unit, which the closing recalculation of a
// side's own state does not hold. So what it leaves for `TotalHpLeft` is kept, by the kept
// state it was made from (click_input, named by its pointer and click_input_tag,
// native/caster/click.c) and its other row words. So a state kept again, as each matrix row's is
// for every cell it is in, finds the recalculations made from it before. The entries are an
// open-addressed table of CLOSING_SLOTS, emptied before it is half full.
#define CLOSING_SLOTS 4096
typedef struct {
  const CasterEngineState *state;
  uint32_t tag;
  int64_t words[SIDE_WORDS],hp_per_figure,figures;
} ClosingEntry;
static ClosingEntry closing_entry[CLOSING_SLOTS];
static uint8_t closing_used[CLOSING_SLOTS];
static int32_t closing_count;
static CasterEngineState closing_state;

// Whether the closing recalculation reads row word `k` (above: not the three damage words).
static int closing_reads(int k){
  return k!=ROW_Totaldamage&&k!=ROW_Irrecoverabledamage&&k!=ROW_Undeaddamage;
}
// The slot the entry of side `side`'s kept state and its row words `w` starts its probe at.
static uint32_t closing_slot(int side,const int64_t *w){
  uint32_t h=2166136261u;
  h=(h^(uint32_t)(uintptr_t)click_input[side])*16777619u;
  h=(h^click_input_tag[side])*16777619u;
  for(int k=0;k<SIDE_WORDS;k++)if(closing_reads(k)){
    const uint64_t value=(uint64_t)w[k];
    h=(h^(uint32_t)value)*16777619u;
    h=(h^(uint32_t)(value>>32))*16777619u;
  }
  return h&(CLOSING_SLOTS-1);
}

// Side `side`'s `TotalHpLeft` on its row words `w` after the closing recalculation, unclamped.
static int64_t closing_hp(int side,const int64_t *w){
  uint32_t slot=closing_slot(side,w);
  const ClosingEntry *found=0;
  for(;closing_used[slot]&&!found;slot=(slot+1)&(CLOSING_SLOTS-1)){
    const ClosingEntry *e=&closing_entry[slot];
    int same=e->state==click_input[side]&&e->tag==click_input_tag[side];
    for(int k=0;k<SIDE_WORDS&&same;k++)same=!closing_reads(k)||e->words[k]==w[k];
    if(same)found=e;
  }
  int64_t hp_per_figure,figures;
  if(found){
    hp_per_figure=found->hp_per_figure;
    figures=found->figures;
  }else{
    CasterEngineState *g=&closing_state;
    const int64_t u=side+1;
    *g=*click_input[side];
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
    if(closing_count+1>CLOSING_SLOTS/2){
      for(int32_t n=0;n<CLOSING_SLOTS;n++)closing_used[n]=0;
      closing_count=0;
      slot=closing_slot(side,w);
      while(closing_used[slot])slot=(slot+1)&(CLOSING_SLOTS-1);
    }
    ClosingEntry *e=&closing_entry[slot];
    e->state=click_input[side];
    e->tag=click_input_tag[side];
    for(int k=0;k<SIDE_WORDS;k++)e->words[k]=w[k];
    e->hp_per_figure=hp_per_figure;
    e->figures=figures;
    closing_used[slot]=1;
    closing_count++;
  }
  return checked_add(checked_mul(hp_per_figure,figures,"TotalHpLeft: the product overflows."),
    -w[ROW_Totaldamage],"TotalHpLeft: the difference overflows.");
}

// Side `side`'s HP at the start of the attack: `TotalHpLeft` ($00595354..$005953D8) of the click's
// seed record, floored at zero.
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
// melee outcome weighs B's net HP loss over the repeat's damage, and A's expected net HP loss over
// the counterattack's outcomes from each record the repeat's heals leave and the `Totaldamage` the
// counterattack reads (exchange_counter_loss), into the means. A mean is linear, so each side's is
// taken over the repeat's part it reads (click_call_part). No row is kept.
static struct {
  Cache counter;                 // A's expected net HP loss, by A's words and B's read Totaldamage
  Cache repeat[2];               // each side's over the repeat's part (exchange_repeat)
  Cache held_a;                  // A's over the held counterattack's damage (held_counter_damage)
  Cache held_repeat_a;           // A's over the held repeat's heals (held_a_loss)
  Cache held_b;                  // B's over the held repeat's damage (held_b_heal_loss)
  Outcomes kinds;                // a damage part's outcomes as the core's (damage_part_loss)
  Doubles loss;                  // the values the caches name: one per counter entry, two per
  int32_t loss_count;            // repeat entry (the expectation and the mass weighed)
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

// Side `side`'s expected net HP loss over a call's damage part (CALL_DAMAGE, click_call_part), its
// `count` outcomes `o` of strike cache entry `entry`, each dealt to the side's record `w0`
// (Dealdamage), into `*loss`, and the mass weighed into `*mass`. A deal that leaves the side alive
// adds its total to `Totaldamage` and stores no word the closing recalculation reads (Dealdamage
// sets `dead` and the death flags only where the side dies), so its HP is `w0`'s less the total:
// those deals are taken over their totals at once, from the bins of the part's totals
// (outcomes_totals), made once per entry. Each deal that kills is made as written, unless every
// record a death can leave has no HP (below). Every deal is made as written where `DebugGod^`
// rewrites the damage, a kind is negative, or a deal could take a word out of its SmallInt range.
// On a `dead` record no deal stores anything ($005B4341), so each leaves `w0`.
static SolveStatus damage_part_loss(int side,const int64_t *w0,const CallOutcome *o,int32_t count,
                                    int32_t entry,double *loss,double *mass){
  const RowSide *c=&row_side[side];
  CacheEntry *kept=&scratch.strike_cache.entries.at[entry];
  SolveStatus status;
  if(!kept->totals){
    if((status=buffer_fit(exchange.kinds,count)))return status;
    for(int32_t n=0;n<count;n++){
      for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)exchange.kinds.at[n].kind[k]=o[n].kind[k];
      exchange.kinds.at[n].probability=o[n].probability;
    }
    if((status=outcomes_totals(exchange.kinds.at,count,&kept->totals)))return status;
  }
  const StrikeTotals *t=&scratch.totals.at[kept->totals-1];
  const TotalBin *bins=scratch.total_bins.at+t->bins;
  const int64_t high=t->low+t->width-1;
  *mass=bins[t->width-1].below;
  if(w0[ROW_dead]){
    double each;
    if((status=click_loss(side,w0,&each)))return status;
    *loss=*mass*each;
    return SOLVE_OK;
  }
  const int rerouted=c->buried||(c->controlled&&c->cc_irrecoverable>1);
  int closed=!c->debug_god;
  for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)if(t->kind_min[k]<0)closed=0;
  if(w0[ROW_Irrecoverabledamage]+(rerouted?high:t->kind_max[DAMAGE_irrecoverable])>32767||
     w0[ROW_Undeaddamage]+t->kind_max[DAMAGE_undead]>32767)closed=0;
  // The totals below `dies` leave the side alive, and those below `lives` with HP left.
  int64_t dies=INT64_MIN,lives=INT64_MIN,start=click_means.start_hp[side];
  Sum sum={0};
  if(closed){
    const int64_t total=w0[ROW_Totaldamage];
    dies=checked_mul(c->hp_per_figure,c->figures,
      "Dealdamage: the death threshold overflows ($005B4493).")-total;
    const int64_t hp=closing_hp(side,w0);
    lives=hp<dies?hp:dies;
    // Below `lives`: start - (hp - x); from `lives` to `dies`: start, no HP left.
    #define BELOW(x,field) ((x)<=t->low?0:bins[((x)>high?high:(x)-1)-t->low].field)
    const double p_live=BELOW(lives,below),m_live=BELOW(lives,moment);
    const double p_alive=BELOW(dies,below);
    #undef BELOW
    sum_add(&sum,p_live*(double)(start-hp));
    sum_add(&sum,m_live);
    sum_add(&sum,(p_alive-p_live)*(double)start);
    // A deal that kills (`Dealdamage`, $005B44AC..$005B4548) sets `dead`, and may set `undeaded`
    // and `irrecoverable`, leaving
    // `Totaldamage` at least the threshold `dies` measures. Where the closing recalculation's HP
    // before damage on each such record is at most the threshold, every such deal leaves no HP.
    const int64_t full=dies+total;
    int no_hp=1;
    for(int flags=0;flags<4&&no_hp;flags++){
      int64_t w[SIDE_WORDS];
      for(int i=0;i<SIDE_WORDS;i++)w[i]=w0[i];
      w[ROW_Totaldamage]=0;
      w[ROW_dead]=1;
      if(flags&1)w[ROW_undeaded]=1;
      if(flags&2)w[ROW_irrecoverable]=1;
      no_hp=closing_hp(side,w)<=full;
    }
    if(no_hp){
      sum_add(&sum,(bins[t->width-1].below-p_alive)*(double)start);
      dies=INT64_MAX;
    }
  }
  if((status=exchange_work()))return status;
  for(int32_t n=0;dies!=INT64_MAX&&n<count;n++){
    if(o[n].probability==0||(closed&&outcome_total(o[n].kind)<dies))continue;
    int64_t w[SIDE_WORDS];
    double each;
    for(int i=0;i<SIDE_WORDS;i++)w[i]=w0[i];
    if((status=exchange_work())||(status=click_deal_words(side,w,o[n].kind))||
      (status=click_loss(side,w,&each)))return status;
    sum_add(&sum,o[n].probability*each);
  }
  *loss=sum_value(&sum);
  return SOLVE_OK;
}

// Side `side`'s expected net HP loss over the Haste repeat `haste` after a melee outcome that left
// A's record `a1` and B's `b1`, the repeat reading B's `Totaldamage` as `read_total`, into `*loss`,
// and the mass weighed into `*mass`. B's net HP loss reads only the repeat's damage, and A's only
// the record its heals leave, so each is taken over that part's outcomes alone (click_call_part):
// B's on the record the damage leaves, A's over the counterattack's outcomes from the healed
// record (exchange_counter_loss). Kept in exchange.repeat[side] by the words it reads: B's by
// `b1`, the repeat's figures and `read_total`; A's by `a1` and `read_total`.
static SolveStatus exchange_repeat(const CasterStep *haste,const CasterStep *counter,int side,
  const int64_t *a1,const int64_t *b1,int64_t read_total,double *loss,double *mass){
  const int on_b=side==haste->ts;
  int64_t view[SIDE_WORDS],figs3;
  for(int i=0;i<SIDE_WORDS;i++)view[i]=b1[i];
  view[ROW_Totaldamage]=read_total;
  if(LivingFigures(haste->as,a1,&figs3))return SOLVE_NATIVE_GAP;
  int64_t key[CACHE_KEY_WORDS]={0};
  for(int i=0;i<SIDE_WORDS;i++)key[i]=on_b?b1[i]:a1[i];
  key[SIDE_WORDS]=read_total;
  if(on_b)key[SIDE_WORDS+1]=figs3;
  const CacheEntry *kept=cache_find(&exchange.repeat[on_b],key);
  if(kept){
    *loss=exchange.loss.at[kept->start];*mass=exchange.loss.at[kept->start+1];
    return SOLVE_OK;
  }
  const CallOutcome *part;
  int32_t count,entry;
  SolveStatus status=click_call_part(haste,a1,view,figs3,on_b?CALL_DAMAGE:CALL_HEALS,&part,&count,
    &entry);
  if(status)return status;
  if(on_b){
    if((status=damage_part_loss(haste->ts,b1,part,count,entry,loss,mass)))return status;
  }else{
    const int32_t start=(int32_t)(part-kernel.pool.at);
    Sum sum={0},weighed={0};
    for(int32_t r=0;r<count;r++){
      // The counter's outcomes can grow the pool, so the outcome is read before them.
      const CallOutcome *o=&kernel.pool.at[start+r];
      const double p=o->probability;
      int64_t w[SIDE_WORDS];
      double each;
      call_outcome_attacker(&haste->call,o,a1,w);
      if((status=exchange_work())||
        (status=exchange_counter_loss(counter,w,b1,read_total,&each)))return status;
      sum_add(&sum,p*each);
      sum_add(&weighed,p);
    }
    *loss=sum_value(&sum);*mass=sum_value(&weighed);
  }
  if(!__builtin_isfinite(*mass))return SOLVE_INVALID_OUTCOME;
  const int32_t at=exchange.loss_count;
  if((status=buffer_fit(exchange.loss,(int64_t)at+2))||
    (status=cache_add(&exchange.repeat[on_b],key,at,2)))return status;
  exchange.loss.at[at]=*loss;exchange.loss.at[at+1]=*mass;
  exchange.loss_count=at+2;
  return SOLVE_OK;
}

// The melee's attacking figures on the row `row`, into `*figs`, and whether First Strike's gate
// passes, `HpPerFigure(du) - TopFigureDamage(du) <= FirstStrikeCap` ($005B3B00), into `*first`.
static SolveStatus exchange_melee_gate(const CasterStep *melee,const FrontierRow *row,
                                       int64_t *figs,int *first){
  *first=0;
  if(LivingFigures(melee->as,row->side[melee->as],figs))return SOLVE_NATIVE_GAP;
  if(melee->first_strike){
    int64_t top;
    if(TopFigureDamage(melee->ts,row->side[melee->ts],&top))return SOLVE_NATIVE_GAP;
    *first=row_side[melee->ts].hp_per_figure-top<=VAR_FIRSTSTRIKECAP;
  }
  return SOLVE_OK;
}

// The exchange's means (above) from the bank's row `row`.
static SolveStatus exchange_row(const CasterStep *melee,const CasterStep *haste,
                                const CasterStep *counter,const FrontierRow *row){
  const int as=melee->as,ts=melee->ts;
  const int64_t *a0=row->side[as],*b0=row->side[ts];
  SolveStatus status;
  int64_t figs;
  int first;
  if((status=exchange_melee_gate(melee,row,&figs,&first)))return status;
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
    double lb,mb,la,ma;
    if((status=exchange_repeat(haste,counter,ts,a1,b1,read_total,&lb,&mb))||
      (status=exchange_repeat(haste,counter,as,a1,b1,read_total,&la,&ma)))return status;
    if(__builtin_fabs(ma-mb)>1e-9)return SOLVE_INVALID_OUTCOME;
    sum_add(&click_means.mean[ts],row->mass*p1*lb);
    sum_add(&click_means.mean[as],row->mass*p1*la);
    sum_add(&click_means.mass,row->mass*p1*mb);
  }
  return SOLVE_OK;
}

// The held exchange's means (click_exchange_held), from the bank before its first step: A's melee
// `dam` (step `melee`), its Haste repeat `dam3` (`haste`, or none) and B's counterattack `dam2`
// (`counter`), each taken over the outcomes of the one before as click_row runs them over the
// rows. `dam` is held unless First Strike's gate deals it at once ($005B3B32), and `dam3` is
// held, so the repeat reads B's record as the melee left it and A's as the melee's heals left it,
// and the counterattack reads B's likewise and A's as the repeat's heals left it. After the
// counterattack's call `dam` is dealt to B, `dam2` to A, then `dam3` to B ($005B3BC0, $005B3BD4,
// $005B3BEE). So A's final record is the counterattack's deal on the record the repeat's heals
// leave, and B's the deals of `dam` and then `dam3` on the record the counterattack's heals leave.
// A mean is linear, so for each melee outcome each side's is taken over the parts it reads
// (click_call_part): A's over the repeat's heals and then the counterattack's damage (held_a_loss),
// B's over the counterattack's heals and the repeat's damage (held_b_loss). The counterattack's
// heals read A's record only for Blood Sucker (ApplyAttack_outcomes), and the repeat leaves
// another only where it heals: there B's is taken over the repeat's outcomes and, on each, the
// counterattack's heals. No row is kept.

// A's expected net HP loss over the held counterattack's damage (CALL_DAMAGE) on A's record `a`,
// B's record `b` striking with `figs` figures, into `*loss`, and the mass weighed into `*mass`:
// kept in exchange.held_a by A's words and `figs`, all the damage part reads.
static SolveStatus held_counter_damage(const CasterStep *counter,const int64_t *b,const int64_t *a,
                                       int64_t figs,double *loss,double *mass){
  int64_t key[CACHE_KEY_WORDS]={0};
  for(int i=0;i<SIDE_WORDS;i++)key[i]=a[i];
  key[SIDE_WORDS]=figs;
  const CacheEntry *kept=cache_find(&exchange.held_a,key);
  if(kept){
    *loss=exchange.loss.at[kept->start];*mass=exchange.loss.at[kept->start+1];
    return SOLVE_OK;
  }
  const CallOutcome *part;
  int32_t count,entry;
  SolveStatus status;
  if((status=click_call_part(counter,b,a,figs,CALL_DAMAGE,&part,&count,&entry))||
    (status=damage_part_loss(counter->ts,a,part,count,entry,loss,mass)))return status;
  if(!__builtin_isfinite(*mass))return SOLVE_INVALID_OUTCOME;
  const int32_t at=exchange.loss_count;
  if((status=buffer_fit(exchange.loss,(int64_t)at+2))||
    (status=cache_add(&exchange.held_a,key,at,2)))return status;
  exchange.loss.at[at]=*loss;exchange.loss.at[at+1]=*mass;
  exchange.loss_count=at+2;
  return SOLVE_OK;
}

// A's expected net HP loss after a melee outcome that left A's record `a1` and B's `b1`, B
// counterattacking with `figs` figures, into `*loss`, and the mass weighed into `*mass`: over the
// repeat's heals (CALL_HEALS), where there is a repeat, and then the counterattack's damage
// (held_counter_damage). Kept in exchange.held_repeat_a by `a1`, B's `Totaldamage`, the one word
// of B's record the repeat reads (ApplyAttack_outcomes), and `figs`.
static SolveStatus held_a_loss(const CasterStep *haste,const CasterStep *counter,const int64_t *a1,
                               const int64_t *b1,int64_t figs,double *loss,double *mass){
  if(!haste)return held_counter_damage(counter,b1,a1,figs,loss,mass);
  int64_t key[CACHE_KEY_WORDS]={0};
  for(int i=0;i<SIDE_WORDS;i++)key[i]=a1[i];
  key[SIDE_WORDS]=b1[ROW_Totaldamage];
  key[SIDE_WORDS+1]=figs;
  const CacheEntry *kept=cache_find(&exchange.held_repeat_a,key);
  if(kept){
    *loss=exchange.loss.at[kept->start];*mass=exchange.loss.at[kept->start+1];
    return SOLVE_OK;
  }
  int64_t figs3;
  if(LivingFigures(haste->as,a1,&figs3))return SOLVE_NATIVE_GAP;
  const CallOutcome *part;
  int32_t count,entry;
  SolveStatus status=click_call_part(haste,a1,b1,figs3,CALL_HEALS,&part,&count,&entry);
  if(status)return status;
  const int32_t start=(int32_t)(part-kernel.pool.at);
  Sum sum={0},weighed={0};
  for(int32_t r=0;r<count;r++){
    // The counterattack's outcomes can grow the pool, so the outcome is read before them.
    const CallOutcome *o=&kernel.pool.at[start+r];
    const double p=o->probability;
    int64_t a2[SIDE_WORDS];
    double each,m;
    call_outcome_attacker(&haste->call,o,a1,a2);
    if((status=exchange_work())||
      (status=held_counter_damage(counter,b1,a2,figs,&each,&m)))return status;
    sum_add(&sum,p*each);
    sum_add(&weighed,p*m);
  }
  *loss=sum_value(&sum);*mass=sum_value(&weighed);
  const int32_t at=exchange.loss_count;
  if((status=buffer_fit(exchange.loss,(int64_t)at+2))||
    (status=cache_add(&exchange.held_repeat_a,key,at,2)))return status;
  exchange.loss.at[at]=*loss;exchange.loss.at[at+1]=*mass;
  exchange.loss_count=at+2;
  return SOLVE_OK;
}

// Side `side`'s (B's) expected net HP loss where the counterattack's heals left its record `b`:
// the held `dam` (`held`) dealt, then the repeat's damage part (CALL_DAMAGE), its `count` outcomes
// from `start` of kernel.pool and strike cache entry `entry`, over damage_part_loss, or no repeat
// where `entry` is negative; into `*loss`, and the mass weighed into `*mass`. With a repeat, kept
// in exchange.held_b by the record `dam` leaves and `entry`.
static SolveStatus held_b_heal_loss(int side,const int64_t *b,const int64_t *held,int32_t start,
                                    int32_t count,int32_t entry,double *loss,double *mass){
  int64_t w[SIDE_WORDS];
  for(int i=0;i<SIDE_WORDS;i++)w[i]=b[i];
  SolveStatus status=click_deal_words(side,w,held);
  if(status)return status;
  if(entry<0){*mass=1;return click_loss(side,w,loss);}
  int64_t key[CACHE_KEY_WORDS]={0};
  for(int i=0;i<SIDE_WORDS;i++)key[i]=w[i];
  key[SIDE_WORDS]=entry;
  const CacheEntry *kept=cache_find(&exchange.held_b,key);
  if(kept){
    *loss=exchange.loss.at[kept->start];*mass=exchange.loss.at[kept->start+1];
    return SOLVE_OK;
  }
  if((status=damage_part_loss(side,w,kernel.pool.at+start,count,entry,loss,mass)))return status;
  if(!__builtin_isfinite(*mass))return SOLVE_INVALID_OUTCOME;
  const int32_t at=exchange.loss_count;
  if((status=buffer_fit(exchange.loss,(int64_t)at+2))||
    (status=cache_add(&exchange.held_b,key,at,2)))return status;
  exchange.loss.at[at]=*loss;exchange.loss.at[at+1]=*mass;
  exchange.loss_count=at+2;
  return SOLVE_OK;
}

// B's expected net HP loss after a melee outcome that left A's record `a1`, B's `b1` and the held
// `dam` `held`, B counterattacking with `figs` figures, into `*loss`, and the mass weighed into
// `*mass` (above).
static SolveStatus held_b_loss(const CasterStep *haste,const CasterStep *counter,const int64_t *a1,
  const int64_t *b1,const int64_t *held,int64_t figs,double *loss,double *mass){
  const int ts=counter->as;
  SolveStatus status;
  const CallOutcome *part;
  int32_t count,entry;
  Sum sum={0},weighed={0};
  int64_t figs3=0;
  if(haste&&LivingFigures(haste->as,a1,&figs3))return SOLVE_NATIVE_GAP;
  if(haste&&counter->call.bloodsucker&&call_heals(&haste->call)){
    if((status=click_call_outcomes(haste,a1,b1,figs3,&part,&count)))return status;
    const int32_t start=(int32_t)(part-kernel.pool.at);
    for(int32_t r=0;r<count;r++){
      // The heals' outcomes can grow the pool, so the outcome is read before them.
      const CallOutcome *o=&kernel.pool.at[start+r];
      const double p3=o->probability;
      int64_t a2[SIDE_WORDS],kind3[FRONTIER_OUTCOME_KINDS];
      call_outcome_attacker(&haste->call,o,a1,a2);
      for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)kind3[k]=o->kind[k];
      const CallOutcome *heals;
      int32_t heal_count,heal_entry;
      if((status=click_call_part(counter,b1,a2,figs,CALL_HEALS,&heals,&heal_count,&heal_entry)))
        return status;
      for(int32_t q=0;q<heal_count;q++){
        int64_t w[SIDE_WORDS];
        double each;
        call_outcome_attacker(&counter->call,&heals[q],b1,w);
        if((status=exchange_work())||(status=click_deal_words(ts,w,held))||
          (status=click_deal_words(ts,w,kind3))||(status=click_loss(ts,w,&each)))return status;
        sum_add(&sum,p3*heals[q].probability*each);
        sum_add(&weighed,p3*heals[q].probability);
      }
    }
  }else{
    int32_t damage_start=0,damage_count=0,damage_entry=-1;
    if(haste){
      if((status=click_call_part(haste,a1,b1,figs3,CALL_DAMAGE,&part,&damage_count,&damage_entry)))
        return status;
      damage_start=(int32_t)(part-kernel.pool.at);
    }
    if((status=click_call_part(counter,b1,a1,figs,CALL_HEALS,&part,&count,&entry)))return status;
    for(int32_t q=0;q<count;q++){
      int64_t w[SIDE_WORDS];
      double each,m;
      call_outcome_attacker(&counter->call,&part[q],b1,w);
      if((status=exchange_work())||(status=held_b_heal_loss(ts,w,held,damage_start,damage_count,
        damage_entry,&each,&m)))return status;
      sum_add(&sum,part[q].probability*each);
      sum_add(&weighed,part[q].probability*m);
    }
  }
  *loss=sum_value(&sum);*mass=sum_value(&weighed);
  return SOLVE_OK;
}

// The held exchange's means (above) from the bank's row `row`.
static SolveStatus held_row(const CasterStep *melee,const CasterStep *haste,
                            const CasterStep *counter,const FrontierRow *row){
  const int as=melee->as,ts=melee->ts;
  const int64_t *a0=row->side[as],*b0=row->side[ts];
  SolveStatus status;
  int64_t figs;
  int first;
  if((status=exchange_melee_gate(melee,row,&figs,&first)))return status;
  const CallOutcome *outcomes;
  int32_t count;
  if((status=click_call_outcomes(melee,a0,b0,figs,&outcomes,&count)))return status;
  const int32_t start=(int32_t)(outcomes-kernel.pool.at);
  for(int32_t n=0;n<count;n++){
    const CallOutcome *o=&kernel.pool.at[start+n];
    const double p1=o->probability;
    int64_t a1[SIDE_WORDS],b1[SIDE_WORDS],held[FRONTIER_OUTCOME_KINDS]={0},figs2;
    call_outcome_attacker(&melee->call,o,a0,a1);
    for(int i=0;i<SIDE_WORDS;i++)b1[i]=b0[i];
    // `dam` held, or dealt at once where First Strike's gate passes ($005B3B32).
    if(first){if((status=click_deal_words(ts,b1,o->kind)))return status;}
    else for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)held[k]=o->kind[k];
    if(LivingFigures(ts,b1,&figs2))return SOLVE_NATIVE_GAP;
    double la,ma,lb,mb;
    if((status=held_a_loss(haste,counter,a1,b1,figs2,&la,&ma))||
      (status=held_b_loss(haste,counter,a1,b1,held,figs2,&lb,&mb)))return status;
    if(!__builtin_isfinite(ma)||__builtin_fabs(ma-mb)>1e-9)return SOLVE_INVALID_OUTCOME;
    sum_add(&click_means.mean[ts],row->mass*p1*lb);
    sum_add(&click_means.mean[as],row->mass*p1*la);
    sum_add(&click_means.mass,row->mass*p1*mb);
  }
  return SOLVE_OK;
}

// The planned click's means, solved with a negative `deadline` none: the plan's steps run over the
// frontier as click_run runs them, until the last, whose record pairs are final and are folded
// into the means (click_step_fold); where the plan has a melee exchange, the bank before it is
// taken into the means through the exchange's outcomes instead (exchange_row, or held_row where
// the exchange holds `dam` and `dam3`, click_exchange_held).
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
  const int direct=melee>=0;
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
      if((status=(click_plan.step[melee].held?held_row:exchange_row)(&click_plan.step[melee],haste,
        &click_plan.step[last],&frontier.rows[src].at[n])))return status;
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
