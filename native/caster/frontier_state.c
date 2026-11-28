// The Caster hooks of the solver core (native/solver_core/), included before it: the core's engine
// parameters (the row extension, the outcome kinds and the word type), the die model, a side's
// record on a frontier row, and the damage routines the click runs on it.
// Part of the engine module; included by native/caster/engine.c, not compiled alone.

// --- The die model ---
//
// Every die of the click is `@System@Random(n)` ($0040495F..$00404972, F347.evidence.md, *Warp
// Creature's outcome domain*): the seed steps `RandSeed * $08088405 + 1` and the result is
// `(n * RandSeed) shr 32`, unsigned. The generator has full period 2^32, so the seed is taken
// uniform over its 2^32 words, and a roll's chance is held as its words: how many of the 2^32
// seeds make it. A face v of Random(n) is made by ceil((v + 1) * 2^32 / n) - ceil(v * 2^32 / n)
// seeds, so a die whose face count does not divide 2^32 favours some faces by one seed.
// The sampler's die is one 32-bit word (native/solver_core/sampler_rng.h), which falls below a
// roll's words exactly when the seed it stands for makes the roll.
#define RANDOM_BITS                      32
#define RANDOM_WORDS                     (INT64_C(1)<<RANDOM_BITS)
// The word type: a count of the RANDOM_WORDS seeds, 0 to RANDOM_WORDS, which a 32-bit word does
// not hold.
typedef int64_t RandomWords;
// The seeds of Random(n) whose result is below `k`: the seeds s with n * s < k * 2^32, which are
// ceil(k * 2^32 / n) of them for 0 <= k <= n. The click's dice have n >= 1.
static RandomWords Random_words_below(int64_t n,int64_t k){
  if(n<1||n>INT32_MAX)HALT("Random_words_below: a die of no faces or past Integer's range.");
  if(k<=0)return 0;
  if(k>=n)return RANDOM_WORDS;
  return (RandomWords)((((uint64_t)k<<RANDOM_BITS)+(uint64_t)n-1)/(uint64_t)n);
}
// The seeds of Random(n) whose result is the face `v`.
static RandomWords Random_face_words(int64_t n,int64_t v){
  return Random_words_below(n,v+1)-Random_words_below(n,v);
}
static int words_valid(RandomWords words){return words>=0&&words<=RANDOM_WORDS;}
static double words_probability(RandomWords words){return (double)words/RANDOM_WORDS;}

// --- The core's parameters ---

// The outcome kinds: an outcome's damage by kind (FrontierOutcome, native/solver_core/frontier.c),
// the categories of `ApplyAttack`'s result, in `DamageT`'s order (`Combat.DamageHandling.pas`):
// irrecoverable (+$00), undead (+$04) and normal (+$08).
enum { DAMAGE_irrecoverable = 0, DAMAGE_undead = 1, DAMAGE_normal = 2, FRONTIER_OUTCOME_KINDS = 3 };

// The row extension: what a frontier row carries beside its two records (FrontierRow,
// native/solver_core/frontier.c), part of its key, through `PerformMeleeAttack`'s exchange
// (`Combat.PerformAttacks.pas`:287-304; native/caster/click.c, click_exchange_held). Where the
// counterattack can heal B, the results the exchange holds before dealing them, `dam` and `dam3`,
// each by kind: the counterattack's call reads B's record without them, and its deals add them to
// the record its heals leave, each skipped once B is `dead`. Where it cannot, they are dealt at
// once and `read_total` is B's `Totaldamage` as the exchange's calls read it, before them. On the
// card's run, `card_booked` is the result the exchange's record books on B at the counterattack's
// step, the summed totals of its calls on B so far capped at `card_entry`, B's remaining HP on
// entry to that record (native/caster/card_sink.c); capped at each call, it is the same sum capped
// once, and rows whose calls overkill B by different amounts stay one row. Outside the exchange all
// are zero.
enum { HELD_dam = 0, HELD_dam3 = 1, HELD_RESULTS = 2 };
typedef struct {
  int64_t held[HELD_RESULTS][FRONTIER_OUTCOME_KINDS];
  int64_t read_total;
  int64_t card_booked,card_entry;
} FrontierRowExtension;
static void row_extension_start(FrontierRowExtension *ext){*ext=(FrontierRowExtension){0};}
static uint32_t row_extension_word(uint32_t h,int64_t word){
  uint64_t value=(uint64_t)word;
  h=(h^(uint32_t)value)*16777619u;
  return (h^(uint32_t)(value>>32))*16777619u;
}
static uint32_t row_extension_hash(uint32_t h,const FrontierRowExtension *ext){
  for(int r=0;r<HELD_RESULTS;r++)for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)
    h=row_extension_word(h,ext->held[r][k]);
  h=row_extension_word(h,ext->read_total);
  h=row_extension_word(h,ext->card_booked);
  return row_extension_word(h,ext->card_entry);
}
static int row_extension_same(const FrontierRowExtension *a,const FrontierRowExtension *b){
  for(int r=0;r<HELD_RESULTS;r++)for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)
    if(a->held[r][k]!=b->held[r][k])return 0;
  return a->read_total==b->read_total&&a->card_booked==b->card_booked&&
    a->card_entry==b->card_entry;
}

// --- A side's record on a frontier row ---
//
// SIDE_WORDS words: the members of the unit's `BaseUnits` record that the click's calls write,
// each in the field's name (`Combat.DamageHandling.pas`, `Combat.PerformAttacks.pas`). The members
// the routines read that no call writes are the side's row constants (RowSide).
enum {
  ROW_Totaldamage,          // BaseUnits.Totaldamage, SmallInt
  ROW_Irrecoverabledamage,  // BaseUnits.Irrecoverabledamage, SmallInt
  ROW_Undeaddamage,         // BaseUnits.Undeaddamage, SmallInt
  ROW_bonushp,              // BaseUnits.bonushp, SmallInt
  ROW_dead,                 // BaseUnits.dead
  ROW_undeaded,             // BaseUnits.undeaded
  ROW_irrecoverable,        // BaseUnits.irrecoverable
  ROW_ammo,                 // BaseUnits.ammo
  SIDE_WORDS
};
// A side's row constants: what the routines below read of its unit that no call of the click
// writes. `HpPerFigure` reads the calculated record, which nothing recalculates within the click
// (`Combat.PerformAttacks.pas`: the closing `RecalculateUnits`, :123, :330). `debug_god` and
// `cc_irrecoverable` are the globals `DebugGod^` ($00708A54) and `CCIrrecoverable^` ($00708BF4).
typedef struct {
  int64_t figures;          // BaseUnits.figures
  int64_t calc_figures;     // Units.figures
  int64_t hp_per_figure;    // HpPerFigure: Units.hp + Units.bonushp
  int64_t owner;            // Units.owner
  int32_t heals_naturally;  // CanHealNaturally
  int32_t combatsummoned;   // BaseUnits.combatsummoned
  int32_t buried;           // Units.EnchantmentFlags[EncBuried]
  int32_t controlled;       // Units.EnchantmentFlags[EncConfusion], [EncPossession] or
                            // [EncCreatureBinding]
  int32_t debug_god;
  int64_t cc_irrecoverable;
} RowSide;
static RowSide row_side[2];
// The persistent record a side's row words stand for where a routine below runs on a unit's records
// outside the click (combatheal_on_unit, dealdamage_on_unit): each store into the row words is then
// also its store into that record, through the recorder at its site, with the cause its caller
// states. In the click a side has none.
static Rec_BaseUnits *row_record[2];
static int32_t row_record_cause[2];

// `@Game@CanHealNaturally(u)` ($005ECB4C..$005ECBC4, `Combat.CallClosureHelpers.pas`): true unless
// the unit has `nohealing` ($005ECB59..$005ECB87) or its race is RCNoHeal ($005ECB8B..$005ECBB9).
static int CanHealNaturally(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  int result=1;
  if(c->nohealing)result=0;
  if(c->race==RC_NO_HEAL)result=0;
  return result;
}
// Side `side`'s row constants from unit `u`'s records, with the globals DebugGod and
// CCIrrecoverable stated by the caller.
static void row_side_load(CasterEngineState *g,int side,int64_t u,int debug_god,
                          int64_t cc_irrecoverable){
  const Rec_BaseUnits *b=base_unit(g,u);
  const Rec_Units *c=calc_unit(g,u);
  row_side[side]=(RowSide){
    .figures=b->figures,.calc_figures=c->figures,.hp_per_figure=HpPerFigure(g,u),
    .owner=c->owner,.heals_naturally=CanHealNaturally(g,u),.combatsummoned=b->combatsummoned,
    .buried=c->EnchantmentFlags[ENC_BURIED-1]!=0,
    .controlled=c->EnchantmentFlags[ENC_CONFUSION-1]||c->EnchantmentFlags[ENC_POSSESSION-1]
      ||c->EnchantmentFlags[ENC_CREATURE_BINDING-1],
    .debug_god=debug_god!=0,.cc_irrecoverable=cc_irrecoverable};
}
// The row words of unit `u`'s record, as frontier_start seeds a side.
static void row_load(CasterEngineState *g,int64_t u,int32_t words[SIDE_WORDS]){
  const Rec_BaseUnits *b=base_unit(g,u);
  words[ROW_Totaldamage]=b->Totaldamage;
  words[ROW_Irrecoverabledamage]=b->Irrecoverabledamage;
  words[ROW_Undeaddamage]=b->Undeaddamage;
  words[ROW_bonushp]=b->bonushp;
  words[ROW_dead]=b->dead;
  words[ROW_undeaded]=b->undeaded;
  words[ROW_irrecoverable]=b->irrecoverable;
  words[ROW_ammo]=b->ammo;
}

// Stores `value` into the SmallInt row word `word`. A click's damage in any one category never
// reaches the 16-bit word bound (CLAUDE.md, *Architecture*): a store outside it fails with
// SOLVE_INVALID_OUTCOME.
static SolveStatus row_smallint(int64_t *w,int word,int64_t value){
  if(value<-32768||value>32767)return SOLVE_INVALID_OUTCOME;
  w[word]=value;
  return SOLVE_OK;
}

// `@Units@LivingFigures(u)` ($0059648C..$005964F8): `BaseUnits.figures - Totaldamage div
// HpPerFigure`, unclamped. SOLVE_NATIVE_GAP where the signed division ($005964D7..$005964DA)
// divides by zero.
static SolveStatus LivingFigures(int side,const int64_t *w,int64_t *living){
  const RowSide *c=&row_side[side];
  if(c->hp_per_figure==0)return SOLVE_NATIVE_GAP;
  *living=c->figures-w[ROW_Totaldamage]/c->hp_per_figure;
  return SOLVE_OK;
}
// `@Units@DeadFigures(u)` ($005964F8..$00596553): `BaseUnits.figures - LivingFigures(u)`.
static SolveStatus DeadFigures(int side,const int64_t *w,int64_t *dead){
  int64_t living;
  if(LivingFigures(side,w,&living))return SOLVE_NATIVE_GAP;
  *dead=row_side[side].figures-living;
  return SOLVE_OK;
}
// `@Units@TopFigureDamage(u)` ($00596554..$005965C6): `Totaldamage - DeadFigures(u) *
// HpPerFigure(u)`, the damage on the front figure.
static SolveStatus TopFigureDamage(int side,const int64_t *w,int64_t *top){
  int64_t dead;
  if(DeadFigures(side,w,&dead))return SOLVE_NATIVE_GAP;
  *top=w[ROW_Totaldamage]-dead*row_side[side].hp_per_figure;
  return SOLVE_OK;
}

// `@Combat@Dealdamage(u, normal, undead, irrec, overland)` ($005B41C0..$005B4555) on side `side`'s
// row words `w`. The combat damage accumulators CAattdamage and CAdefdamage it adds to
// ($005B4422..$005B4486) are not carried: no routine of the click's reconstruction
// (`Combat.PerformAttacks.pas`, `Combat.ApplyAttack.pas`) reads them.
static SolveStatus Dealdamage(int side,int64_t *w,int64_t normal,int64_t undead,int64_t irrec){
  ROUTINE_IF(row_record[side]!=0);
  const RowSide *c=&row_side[side];
  SolveStatus status;
  // The row word `word`'s store, also made on the side's record where it has one.
  const int32_t record_cause=row_record_cause[side];
  #define DEAL_RECORD(field,word,address) do{if(row_record[side])     PUT(row_record[side],field,w[word],record_cause,address);}while(0)
  if(c->debug_god){                                             // $005B4205
    if(c->owner==0){normal=0;undead=0;irrec=0;}                 // $005B4233; $005B4235..$005B4241
    else normal=100;                                            // $005B4246
  }
  if(c->buried||(c->controlled&&c->cc_irrecoverable>1)){        // $005B4279; $005B42AB..$005B4311
    irrec+=normal+undead;                                       // $005B4313..$005B432A
    normal=0;undead=0;                                          // $005B432D..$005B4334
  }
  if(w[ROW_dead]||normal+undead+irrec<=0)return SOLVE_OK;       // $005B4341, $005B4360
  if((status=row_smallint(w,ROW_Irrecoverabledamage,w[ROW_Irrecoverabledamage]+irrec)))
    return status;
  DEAL_RECORD(Irrecoverabledamage,ROW_Irrecoverabledamage,0x005B4393);
  if((status=row_smallint(w,ROW_Undeaddamage,w[ROW_Undeaddamage]+undead)))return status;
  DEAL_RECORD(Undeaddamage,ROW_Undeaddamage,0x005B43C7);
  if((status=row_smallint(w,ROW_Totaldamage,
      w[ROW_Totaldamage]+irrec+undead+normal)))return status;   // $005B43D1
  DEAL_RECORD(Totaldamage,ROW_Totaldamage,0x005B440F);
  int64_t full=checked_mul(c->hp_per_figure,c->figures,
    "Dealdamage: the death threshold overflows ($005B4493).");
  if(full>w[ROW_Totaldamage])return SOLVE_OK;                   // $005B44AC
  w[ROW_dead]=1;
  DEAL_RECORD(dead,ROW_dead,0x005B44B5);
  int64_t normaldamage=w[ROW_Totaldamage]-w[ROW_Irrecoverabledamage]
    -w[ROW_Undeaddamage];                                       // $005B44BC..$005B44EC
  if(w[ROW_Irrecoverabledamage]>=w[ROW_Undeaddamage]&&
     w[ROW_Irrecoverabledamage]>=normaldamage){                 // $005B4503, $005B4512
    w[ROW_irrecoverable]=1;
    DEAL_RECORD(irrecoverable,ROW_irrecoverable,0x005B4517);
  }else if(w[ROW_Undeaddamage]>=normaldamage){                  // $005B452D
    w[ROW_undeaded]=1;
    DEAL_RECORD(undeaded,ROW_undeaded,0x005B4532);
  }
  if(c->combatsummoned){                                        // $005B4543
    w[ROW_irrecoverable]=1;
    DEAL_RECORD(irrecoverable,ROW_irrecoverable,0x005B4548);
  }
  #undef DEAL_RECORD
  return SOLVE_OK;
}

// `Combatheal`'s cap on the bonus HP a heal banks ($005B1474..$005B14AE).
#define COMBATHEAL_BONUS_HP_CAP 90
// `@Combat@Combatheal(u, amount, overheal, isregen)` ($005B1260..$005B15BE) on side `side`'s row
// words `w`. SOLVE_NATIVE_GAP where its signed division by LivingFigures ($005B1431..$005B1434)
// divides by zero.
static SolveStatus Combatheal(int side,int64_t *w,int64_t amount,int overheal,int isregen){
  ROUTINE_IF(row_record[side]!=0);
  const RowSide *c=&row_side[side];
  SolveStatus status;
  // The row word `word`'s store, also made on the side's record where it has one.
  const int32_t record_cause=row_record_cause[side];
  #define HEAL_RECORD(field,word,address) do{if(row_record[side]) \
    PUT(row_record[side],field,w[word],record_cause,address);}while(0)
  int64_t healable=w[ROW_Totaldamage]-w[ROW_Irrecoverabledamage];  // $005B12A0..$005B12BA
  if(!overheal&&healable<amount)amount=healable;                // $005B12BD..$005B12CE
  if(c->heals_naturally||isregen||overheal){                    // $005B12D4
    int64_t normal=healable-w[ROW_Undeaddamage];                // $005B12E8..$005B12FE
    int64_t i=Min(normal,amount);                               // $005B1307
    if((status=row_smallint(w,ROW_Totaldamage,w[ROW_Totaldamage]-i)))return status;  // $005B133C
    HEAL_RECORD(Totaldamage,ROW_Totaldamage,0x005B133C);
    amount-=i;                                                  // $005B1343..$005B1350
    i=Min(w[ROW_Undeaddamage],amount);                          // $005B135D
    if((status=row_smallint(w,ROW_Totaldamage,w[ROW_Totaldamage]-i)))return status;  // $005B1392
    HEAL_RECORD(Totaldamage,ROW_Totaldamage,0x005B1392);
    amount-=i;                                                  // $005B1399..$005B13A6
    if((status=row_smallint(w,ROW_Undeaddamage,w[ROW_Undeaddamage]-i)))return status; // $005B13D3
    HEAL_RECORD(Undeaddamage,ROW_Undeaddamage,0x005B13D3);
  }
  if(!overheal)return SOLVE_OK;                                 // $005B13DE
  int64_t living;
  if(LivingFigures(side,w,&living))return SOLVE_NATIVE_GAP;     // $005B13E7
  int64_t irrecfigures=c->calc_figures-living;
  if(LivingFigures(side,w,&living))return SOLVE_NATIVE_GAP;     // $005B1427
  if(living==0)return SOLVE_NATIVE_GAP;
  int64_t i=amount/living;                                      // $005B1431..$005B1434
  if(w[ROW_bonushp]+i>COMBATHEAL_BONUS_HP_CAP)                  // $005B1472
    i=COMBATHEAL_BONUS_HP_CAP-w[ROW_bonushp];                   // $005B1474..$005B14AE
  if((status=row_smallint(w,ROW_bonushp,w[ROW_bonushp]+i)))return status;  // $005B1522
  HEAL_RECORD(bonushp,ROW_bonushp,0x005B1522);
  if(!c->heals_naturally){                                      // $005B152D
    if((status=row_smallint(w,ROW_Irrecoverabledamage,
      w[ROW_Irrecoverabledamage]+i*irrecfigures)))return status;  // $005B1570
    HEAL_RECORD(Irrecoverabledamage,ROW_Irrecoverabledamage,0x005B1570);
  }
  if((status=row_smallint(w,ROW_Totaldamage,w[ROW_Totaldamage]+i*irrecfigures)))return status;
  HEAL_RECORD(Totaldamage,ROW_Totaldamage,0x005B15B1);
  #undef HEAL_RECORD
  return SOLVE_OK;
}

// `Combatheal` on unit `u`'s records outside the click: the routine above on a side bound to the
// unit, its row constants and words loaded from the records and its stores recorded on them with
// `cause`. The side's row constants and record are restored after, so a click's are untouched. A
// native gap halts.
static void combatheal_on_unit(CasterEngineState *g,int64_t u,int64_t amount,int overheal,
                               int isregen,int32_t cause){
  const RowSide saved=row_side[0];
  Rec_BaseUnits *const saved_record=row_record[0];
  const int32_t saved_cause=row_record_cause[0];
  int32_t words[SIDE_WORDS];
  int64_t w[SIDE_WORDS];
  row_side_load(g,0,u,0,0);
  row_load(g,u,words);
  for(int k=0;k<SIDE_WORDS;k++)w[k]=words[k];
  row_record[0]=base_unit(g,u);
  row_record_cause[0]=cause;
  SolveStatus status=Combatheal(0,w,amount,overheal,isregen);
  row_side[0]=saved;
  row_record[0]=saved_record;
  row_record_cause[0]=saved_cause;
  if(status)HALT("Combatheal: a store fails its SmallInt range on a unit's records.");
}

// `Dealdamage(u, normal, undead, irrec, False)` on unit `u`'s records outside the click, its stores
// recorded with `cause`: the routine above on a side bound to the unit, as combatheal_on_unit
// binds one, with the globals `DebugGod^` and `CCIrrecoverable^` as startup loads them
// (VAR_DEBUGGOD, VAR_CCIRRECOVERABLE).
static void dealdamage_on_unit(CasterEngineState *g,int64_t u,int64_t normal,int64_t undead,
                               int64_t irrec,int32_t cause){
  const RowSide saved=row_side[0];
  Rec_BaseUnits *const saved_record=row_record[0];
  const int32_t saved_cause=row_record_cause[0];
  int32_t words[SIDE_WORDS];
  int64_t w[SIDE_WORDS];
  row_side_load(g,0,u,VAR_DEBUGGOD,VAR_CCIRRECOVERABLE);
  row_load(g,u,words);
  for(int k=0;k<SIDE_WORDS;k++)w[k]=words[k];
  row_record[0]=base_unit(g,u);
  row_record_cause[0]=cause;
  SolveStatus status=Dealdamage(0,w,normal,undead,irrec);
  row_side[0]=saved;
  row_record[0]=saved_record;
  row_record_cause[0]=saved_cause;
  if(status)HALT("Dealdamage: a store fails its SmallInt range on a unit's records.");
}

// --- The card sink's record reads (native/solver_core/card.c) ---

// Side `side`'s remaining HP on its row words `record`: `@Units@TotalHpLeft(u)`
// ($00595354..$005953D8), `HpPerFigure(u) * Units.figures - BaseUnits.Totaldamage`, floored at
// zero.
static SolveStatus row_remaining_hp(int side,const int64_t *record,int64_t *hp){
  const RowSide *c=&row_side[side];
  int64_t value=c->hp_per_figure*c->calc_figures-record[ROW_Totaldamage];
  *hp=value>0?value:0;
  return SOLVE_OK;
}
// Whether side `side` has no figure standing on its row words `record`: `BaseUnits.dead`, which
// Dealdamage sets ($005B44B5) and which skips its later deals ($005B4341).
static SolveStatus row_destroyed(int side,const int64_t *record,int *destroyed){
  (void)side;
  *destroyed=record[ROW_dead]!=0;
  return SOLVE_OK;
}
