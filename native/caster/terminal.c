// The click's terminal: each side's HP at the start of the attack and on a final record the
// planned click (click_plan, native/caster/click.c) leaves, which both sinks read, and the matrix's
// means over the bank a solve or a sample leaves. A side's net HP loss is its HP at the start of
// the attack less its HP on its final record, each `TotalHpLeft` floored at zero (CLAUDE.md,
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
// `TotalHpLeft` is kept per side and its other row words: `HpPerFigure` and `Units.figures`.
#define CLOSING_KEPT 64
static struct {
  int32_t count;
  struct { int side; int64_t words[SIDE_WORDS]; int64_t hp_per_figure,figures; } entry[CLOSING_KEPT];
} closing;
static CasterEngineState closing_state;

// Side `side`'s `TotalHpLeft` on its row words `w` after the closing recalculation, unclamped.
static int64_t closing_hp(int side,const int64_t *w){
  int32_t found=-1;
  for(int32_t n=0;n<closing.count&&found<0;n++){
    int same=closing.entry[n].side==side;
    for(int k=0;k<SIDE_WORDS&&same;k++)
      same=k==ROW_Totaldamage||k==ROW_Irrecoverabledamage||k==ROW_Undeaddamage||
        closing.entry[n].words[k]==w[k];
    if(same)found=n;
  }
  int64_t hp_per_figure,figures;
  if(found>=0){
    hp_per_figure=closing.entry[found].hp_per_figure;
    figures=closing.entry[found].figures;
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
    if(closing.count<CLOSING_KEPT){
      closing.entry[closing.count].side=side;
      for(int k=0;k<SIDE_WORDS;k++)closing.entry[closing.count].words[k]=w[k];
      closing.entry[closing.count].hp_per_figure=hp_per_figure;
      closing.entry[closing.count++].figures=figures;
    }
  }
  return checked_add(checked_mul(hp_per_figure,figures,"TotalHpLeft: the product overflows."),
    -w[ROW_Totaldamage],"TotalHpLeft: the difference overflows.");
}


// Empties the closing recalculations kept (closing), which were made from the kept states of an
// earlier click: each terminal entry starts with it.
static void closing_begin(void){closing.count=0;}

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

// Each side's HP at the start of the attack, and the mean of its net HP loss over the bank the last
// solve or sample left.
static struct { int64_t start_hp[2]; double mean[2]; } click_means;

// The means over the frontier's current bank, which native_click_solve's SOLVE_OK or
// native_click_sample leaves holding the final records of the planned click, each row with its
// probability: each side's mean net HP loss, weighed row by row. Its SolveStatus; on SOLVE_OK
// native_click_mean and native_click_start_hp read the result.
__attribute__((export_name("native_click_means")))
int32_t native_click_means(void){
  if(click_plan.status==CLICK_NONE)HALT("native_click_means: no click is planned.");
  if(frontier.card)HALT("native_click_means: the bank is the card's run, whose rows carry histories.");
  trace_begin(0);
  closing_begin();
  click_means=(typeof(click_means)){0};
  const int bank=frontier.current;
  for(int side=0;side<2;side++){
    SolveStatus status=click_start_hp(side,&click_means.start_hp[side]);
    if(status)return status;
    for(int n=0;n<frontier.row_count[bank];n++){
      const FrontierRow *row=&frontier.rows[bank].at[n];
      int64_t remaining;
      if((status=click_final_hp(side,row->side[side],&remaining)))return status;
      click_means.mean[side]+=row->mass*(double)(click_means.start_hp[side]-remaining);
    }
  }
  return SOLVE_OK;
}
__attribute__((export_name("native_click_mean")))
double native_click_mean(int32_t side){
  if(side<0||side>1)HALT("native_click_mean: no card of that side.");
  return click_means.mean[side];
}
__attribute__((export_name("native_click_start_hp")))
int32_t native_click_start_hp(int32_t side){
  if(side<0||side>1)HALT("native_click_start_hp: no card of that side.");
  return (int32_t)click_means.start_hp[side];
}
