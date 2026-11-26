// The script interpreter's statement and function arms the ported scripts reach, each a compiled
// routine of its own, shared by both versions' scripts (one executable), and the interpreter's
// number arithmetic a hand-ported expression is written with. Each version's scripts are its own
// file, scripts_com2.c or scripts_warlord.c, ported by hand into C control flow: an `IF` is a C
// `if` on script_EvaluateBoolean of its condition, a `GOTO` to a label of the same script is a C
// jump, and a `FOR` loop is the do-while script_NEXT describes. A statement's or function's
// argument is the GetIntVal (script_GetIntVal) of its expression; an argument whose `(` is never
// closed reads as if closed at its terminator (F932.evidence.md), so the hand port writes it
// closed.
// Sources: the numbers, operators and prefixes (F854.3b.evidence.md), GetIntVal and the
// statement arms SETENCHANTMENTFLAG and SETSTAT 26 (F854.3a.evidence.md), EvaluateBoolean and
// GETTERRAIN (F459.7.evidence.md), FOR and NEXT (F924.evidence.md), the GETSTAT and SETSTAT
// selector arms (F925.1-F925.4.evidence.md), the enchantment-flag arms (F926.evidence.md,
// F464.2.evidence.md), HASCOMBATGLOBAL (F927.evidence.md), the unit and combat queries
// (F928.evidence.md), the wizard and game queries (F929.evidence.md) and the city queries
// (F854.3c.evidence.md).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// --- The interpreter's numbers (F854.3b) ---

// A number is the rational a/b of two Integers, kept unreduced where the interpreter keeps it. A
// function arm's value is its result over 1 (script_num); a literal's is the reduced fraction
// NumFormat makes, so an integer literal is script_num of it.
typedef struct { int32_t a, b; } ScriptNum;
static ScriptNum script_num(int64_t v){
  if(v<INT32_MIN||v>INT32_MAX)HALT("A script number's numerator is not an Integer.");
  return (ScriptNum){(int32_t)v,1};
}

// The refusal of a Buried control where `SpellCracksCall.CAS`'s first test skips its unit, a
// merging, flying or Non-Corporeal one, in both versions (SpellCracksCall_CAS,
// native/caster/scripts_com2.c and scripts_warlord.c); Calculator/
// caster_prepare.js explains it (CASTER_REQUEST_REFUSALS).
#define SITE_BURY_SKIPPED 0xCA50000Du

// `@Scripts@RaiseErrorMessage(code)` ($00582580): `ShowErrorText` ends the game (F459.7 G11, G12).
// The refusal of the matchup CLAUDE.md's Rulings make of a script error is not ported.
__attribute__((noreturn))
static void script_RaiseErrorMessage(int64_t code){
  NOT_PORTED_VALUE("a script error %d, which ends the game ($00582580); its refusal is not ported",
    code);
}

// `@Scripts@numformat2(a, b)` ($005836C8..$005839C3, T7): a = 0 gives b the sign of b's low dword;
// else a/b is reduced by the subtraction gcd; a negative b moves its sign to a. Each result keeps
// its low dword (the operator arms' `Lo`).
static ScriptNum numformat2(int64_t a,int64_t b){
  if(a==0){                                                     // $005836D8, $005836DD
    int32_t lo=(int32_t)(uint32_t)(uint64_t)b;
    b=lo>0?1:lo<0?-1:0;                                         // $005836E1
  }else{
    // The subtraction gcd ($0058372D..$00583797) never ends for a nonzero a over 0.
    if(b==0)HALT("numformat2: a nonzero number over 0 never returns ($0058372D..$00583797).");
    if(a==INT64_MIN||b==INT64_MIN)HALT("numformat2: Abs of the Int64 minimum overflows.");
    uint64_t x=(uint64_t)(a<0?-a:a),y=(uint64_t)(b<0?-b:b);     // $00583709, $00583727
    while(y){uint64_t t=x%y;x=y;y=t;}                           // $0058372D..$00583797
    a/=(int64_t)x;                                              // $005837A4
    b/=(int64_t)x;                                              // $005837B9
    if(a>INT32_MAX||a<-INT32_MAX)
      NOT_PORTED("numformat2's approximation of a numerator past $7FFFFFFF ($005837EE..$00583898)");
    if(b>INT32_MAX||b<-INT32_MAX)
      NOT_PORTED("numformat2's approximation of a denominator past $7FFFFFFF ($005838AD..$00583976)");
  }
  if(b<0){b=-b;a=-a;}                                           // $0058399F, $005839B8
  return (ScriptNum){(int32_t)a,(int32_t)b};
}

// The operator arms (T2, $0058898D..$00588F8C), on two numbers. The interpreter groups to the
// right with no precedence: `A op1 B op2 C` is `A op1 (B op2 C)`, each operand evaluated left to
// right, and `%AND`, `%OR` and `%XOR` evaluate both operands.
// `+` and `-` ($00588B19..$00588BA5): `-` negates b2 first.
static ScriptNum script_add(ScriptNum x,ScriptNum y){
  int64_t sb1=(int64_t)y.b*x.b;                                 // $00588B32
  int64_t sa1;
  if(__builtin_add_overflow((int64_t)y.a*x.b,(int64_t)x.a*y.b,&sa1))
    HALT("A script + overflows its Int64 sum ($00588B72).");
  return numformat2(sa1,sb1);                                   // $00588B8F
}
static ScriptNum script_sub(ScriptNum x,ScriptNum y){
  if(y.b==INT32_MIN)HALT("A script - overflows its negation of the denominator ($00588B1E).");
  y.b=-y.b;                                                     // $00588B1E
  return script_add(x,y);
}
// `*` ($00588BAA..$00588BE2) and `/` ($00588BE7..$00588C1F): exact, with no zero test.
static ScriptNum script_mul(ScriptNum x,ScriptNum y){
  return numformat2((int64_t)x.a*y.a,(int64_t)x.b*y.b);         // $00588BB4, $00588BD0, $00588C25
}
static ScriptNum script_div(ScriptNum x,ScriptNum y){
  return numformat2((int64_t)x.a*y.b,(int64_t)x.b*y.a);         // $00588BF1, $00588C0D, $00588C25
}
// The comparisons ($00588C3B..$00588E27): P1 = a1·b2 against P2 = a2·b1, each 1/1 or 0/1.
static ScriptNum script_cmp(int64_t truth){return (ScriptNum){truth?1:0,1};}
static int64_t cmp_p1(ScriptNum x,ScriptNum y){return (int64_t)x.a*y.b;}  // $00588C45
static int64_t cmp_p2(ScriptNum x,ScriptNum y){return (int64_t)y.a*x.b;}  // $00588C5D
static ScriptNum script_eq(ScriptNum x,ScriptNum y){
  return script_cmp(cmp_p2(x,y)==cmp_p1(x,y));                 // `=` $00588C6D
}
static ScriptNum script_ne(ScriptNum x,ScriptNum y){
  return script_cmp(cmp_p2(x,y)!=cmp_p1(x,y));                 // `<>` $00588CC8
}
static ScriptNum script_lt(ScriptNum x,ScriptNum y){
  return script_cmp(cmp_p2(x,y)>cmp_p1(x,y));                  // `<` $00588D59..$00588D66
}
static ScriptNum script_le(ScriptNum x,ScriptNum y){
  return script_cmp(cmp_p2(x,y)==cmp_p1(x,y)||cmp_p2(x,y)>cmp_p1(x,y));  // `<=` $00588D15, $00588D59
}
static ScriptNum script_gt(ScriptNum x,ScriptNum y){
  return script_cmp(cmp_p2(x,y)<cmp_p1(x,y));                  // `>` $00588DFE..$00588E0B
}
static ScriptNum script_ge(ScriptNum x,ScriptNum y){
  return script_cmp(cmp_p2(x,y)==cmp_p1(x,y)||cmp_p2(x,y)<cmp_p1(x,y));  // `>=` $00588DBA, $00588DFE
}
// `%AND`, `%OR` and `%XOR` ($00588E27..$00588EBE): each operand 0/b or b/b, else error 17.
static void logical_operands(ScriptNum x,ScriptNum y){
  if(!((x.a==x.b||x.a==0)&&(y.a==y.b||y.a==0)))script_RaiseErrorMessage(17);  // $00588EB9
}
static ScriptNum script_AND(ScriptNum x,ScriptNum y){
  logical_operands(x,y);
  return script_cmp(x.a!=0&&y.a!=0);                            // $00588E57, $00588E5D
}
static ScriptNum script_OR(ScriptNum x,ScriptNum y){
  logical_operands(x,y);
  return script_cmp(x.a!=0||y.a!=0);                            // $00588E73, $00588E79
}
static ScriptNum script_XOR(ScriptNum x,ScriptNum y){
  logical_operands(x,y);
  return script_cmp((x.a!=0)!=(y.a!=0));                        // $00588E9B
}
// The `%` prefixes (T1, $00583C35..$00583D76), each taking the whole rest of its level as its
// operand. `%R`, `%F` and `%I` keep the operand's denominator unreduced and divide by it.
static void prefix_operand(ScriptNum x){
  if(x.b==0)HALT("A script %R, %F or %I divides by a zero denominator ($00583CA8).");
  if(x.a==INT32_MIN&&x.b==-1)HALT("A script %R, %F or %I overflows its idiv ($00583CA8).");
}
// `%R` ($00583CA4..$00583CFD): half up for values of 0 or more, every negative value toward 0.
static ScriptNum script_pct_R(ScriptNum x){
  prefix_operand(x);
  int64_t q=x.a/x.b;                                            // $00583CA8
  int64_t qb=q*x.b;                                             // $00583CAF
  int64_t r=x.a-qb;                                             // $00583CBD
  int64_t a=(double)x.b/2.0>(double)r?qb:(q+1)*x.b;             // $00583CE1, $00583CFD, $00583CE3
  if(a<INT32_MIN||a>INT32_MAX)HALT("A script %R overflows its Integer product ($00583CED).");
  return (ScriptNum){(int32_t)a,x.b};
}
// `%F` ($00583D06..$00583D13) and `%I` ($00583D23..$00583D30): the fraction, and the truncation
// toward 0.
static ScriptNum script_pct_F(ScriptNum x){
  prefix_operand(x);
  return (ScriptNum){(int32_t)(x.a-(x.a/x.b)*x.b),x.b};         // $00583D13
}
static ScriptNum script_pct_I(ScriptNum x){
  prefix_operand(x);
  return (ScriptNum){(int32_t)((x.a/x.b)*x.b),x.b};             // $00583D30
}
// `%N` ($00583D3B..$00583D65): b/b gives 0/1 and 0/b gives 1/1; anything else is error 17.
static ScriptNum script_pct_N(ScriptNum x){
  if(x.a!=x.b&&x.a!=0)script_RaiseErrorMessage(17);             // $00583D48
  return (ScriptNum){x.a==x.b?0:1,1};                           // $00583D59, $00583D5E, $00583D65
}

// `@Scripts@EvaluateBoolean` ($0058347C..$005834CF, F459.7 G4), the truth of an `IF` condition:
// error $11 unless a is 0 or b, and true when a = b.
static int script_EvaluateBoolean(ScriptNum x){
  if(x.a!=0&&x.a!=x.b)script_RaiseErrorMessage(0x11);           // $005834BD
  return x.a==x.b;                                              // $005834C2
}
// `@Scripts@GetIntVal` ($00583B34, F854.3a E14), every statement's and function's integer
// argument: error $38 for a zero denominator and $14 for a fraction, else a div b.
static int64_t script_GetIntVal(ScriptNum x){
  if(x.b==0)script_RaiseErrorMessage(0x38);                     // $00583B6D
  if(x.a==INT32_MIN&&x.b==-1)HALT("GetIntVal: a div b overflows its idiv ($00583B72).");
  if(x.a%x.b!=0)script_RaiseErrorMessage(0x14);                 // $00583B82
  return x.a/x.b;                                               // $00583B87
}

// `FOR v=start TO limit [STEP step];` (T1, $0058A860..$0058A983) assigns the start value and
// evaluates the limit and the step (1/1 when absent) once, with no pre-test: the body always runs
// once. `NEXT v;` (T2, $0058A983..$0058AC22) then adds the step to the variable, reading the value
// the body left, and goes back unless the new value is past the limit, so a hand-ported loop is
// `v=start; do { body } while(script_NEXT(&v,limit,step));`. script_NEXT is that `NEXT`: it
// stores the new value and answers whether the loop goes back.
static int script_NEXT(ScriptNum *v,ScriptNum limit,ScriptNum step){
  int64_t sb1=(int64_t)v->b*step.b;                             // $0058AA42..$0058AA50
  int64_t sa1;
  if(__builtin_add_overflow((int64_t)v->a*step.b,(int64_t)v->b*step.a,&sa1))
    HALT("NEXT: the increment overflows its Int64 sum ($0058AAA2).");
  *v=numformat2(sa1,sb1);                                       // $0058AAB9..$0058AADB
  int64_t X=(int64_t)v->a*limit.b;                              // $0058AAEA..$0058AAFA
  int64_t Y=(int64_t)v->b*limit.a;                              // $0058AB08..$0058AB18
  if(Y<X){                                                      // $0058AB24..$0058AB35
    if(step.b==0)HALT("NEXT: the step's sign test divides by a zero denominator ($0058AB45).");
    if((double)step.a/(double)step.b>0.0)return 0;              // $0058AB51 -> $0058ABE8
  }
  if(Y<=X)return 1;                                             // $0058ABB0, $0058ABB6 -> $0058ABFF
  if(step.b==0)HALT("NEXT: the step's sign test divides by a zero denominator ($0058ABDA).");
  if((double)step.a/(double)step.b>=0.0)return 1;               // $0058ABE6 -> $0058ABFF
  return 0;                                                     // $0058ABE8
}

// --- The function arms (`@Scripts@EvaluateExpression`) ---

// A function arm's value is its result over 1 (script_num), but HASCOMBATGLOBAL's, which is over
// its third argument.

// `RETORT(w, k)` ($005843CF): 0 for player 15, else whether `Wizards[w].Retorts[k]` is nonzero.
static int64_t script_RETORT(CasterEngineState *g,int64_t w,int64_t k){
  if(w==15)return 0;                                            // $005843F5
  if(k<1||k>18)HALT("RETORT: the retort index reads past Retorts[1..18].");
  return wizard_record(g,w)->Retorts[k-1]!=0;                   // $0058441C
}
// `HASGLOBAL(w, k)` ($00584CBF): 0 for player 15, else whether `Wizards[w].GlobalEnchantments[k]`
// is nonzero.
static int64_t script_HASGLOBAL(CasterEngineState *g,int64_t w,int64_t k){
  if(w==15)return 0;                                            // $00584CE5
  if(k<1||k>100)HALT("HASGLOBAL: the index reads past GlobalEnchantments[1..100].");
  return wizard_record(g,w)->GlobalEnchantments[k-1]!=0;        // $00584D0C
}
// `ISBUILT(c, k)` ($005877A5): whether `Cities[c].Buildings[k]` is at least 1, signed.
static int64_t script_ISBUILT(CasterEngineState *g,int64_t c,int64_t k){
  if(k<1||k>100)HALT("ISBUILT: the index reads past Buildings[1..100].");
  return city_record(g,c)->Buildings[k-1]>=1;                   // $005877E5
}
// `CITYENCHANT(c, k)` ($00587809): `Cities[c].Enchantments[k]`, sign-extended.
static int64_t script_CITYENCHANT(CasterEngineState *g,int64_t c,int64_t k){
  if(k<1||k>100)HALT("CITYENCHANT: the index reads past Enchantments[1..100].");
  return city_record(g,c)->Enchantments[k-1];                   // $00587849
}
// `CITYOWNER(c)` ($005878CF) and `CITYRACE(c)` ($00587985).
static int64_t script_CITYOWNER(CasterEngineState *g,int64_t c){
  return city_record(g,c)->Owner;                               // $005878EB
}
// A c below 1 reads the bytes before `Cities[1]`, which the engine state does not hold. The
// combat city's race is an input in Warlord only (state_combat_city, native/caster/translate.c).
static int64_t script_CITYRACE(CasterEngineState *g,int64_t c){
  if(c<1)NOT_PORTED_VALUE("CITYRACE's read of Cities[%d], before Cities[1]",c);
#if BUILD != WARLORD
  if(c==2)SUPPORT_GAP("CITYRACE: no input states the combat city's race.");
#endif
  return city_record(g,c)->Race;                                // $005879A1
}

// `@Game@incityrange(x, y)` ($005F8184): within 2 on each axis, the four corners excluded.
static int incityrange(int64_t x,int64_t y){
  int result=1;                                                 // $005F8190
  if(x>2||x<-2)result=0;                                        // $005F81A0
  if(y>2||y<-2)result=0;                                        // $005F81B0
  if((x<0?-x:x)==2&&(y<0?-y:y)==2)result=0;                     // $005F81DC
  return result;
}
// `@Map@EffectiveXCoord(plane, x)` ($005D948C): x wrapped into 1..PlaneSizeX[plane] where the
// plane's size is positive.
static int64_t EffectiveXCoord(const CasterEngineState *g,int64_t plane,int64_t x){
  if(plane<1||plane>2)HALT("EffectiveXCoord: the plane reads past PlaneSizeX[1..2].");
  int64_t sx=g->GD.PlaneSizeX[plane-1];                         // $005D9492
  if(sx>0){                                                     // $005D949D
    while(x<1)x+=sx;                                            // $005D94A7
    while(x>sx)x-=sx;                                           // $005D94B7
  }
  return x;
}
// `@Map@GetOreAtCity(plane, x, y, oretype)` ($005DB7E4): over the 21 tiles in city range, 2 for
// each uncorrupted tile of the ore that fewer than 2 cities count, and 1 for each other.
static int64_t GetOreAtTile(const CasterEngineState *g,int64_t plane,int64_t x,int64_t y,
                            int64_t oretype){
  if(plane<1||plane>2)HALT("GetOreAtCity: the plane reads past PlaneSizeY[1..2].");
  int64_t result=0;                                             // $005DB7F7
  for(int64_t dx=-2;dx<=2;dx++)for(int64_t dy=-2;dy<=2;dy++){   // $005DB7FA..$005DB967
    if(!incityrange(dx,dy))continue;                            // $005DB808
    if(y+dy<=0||y+dy>g->GD.PlaneSizeY[plane-1])continue;        // $005DB823, $005DB839
    int64_t xx=EffectiveXCoord(g,plane,x+dx);                   // $005DB84D
    const Rec_Map *tile=map_tile(g,plane,xx,y+dy);
    if(tile->OreType!=oretype)continue;                         // $005DB898
    if(tile->Corruption)continue;                               // $005DB8F5
    if(tile_city_count(g,plane,xx,y+dy)->count<2)result++;      // $005DB941, $005DB943
    result++;                                                   // $005DB94E
  }
  return result;
}
// `OREINRANGE(c, ore)` ($00587902), through `@Map@GetOreAtCity(city, oretype)` ($005DBB48).
static int64_t script_OREINRANGE(CasterEngineState *g,int64_t c,int64_t ore){
  const Rec_Cities *city=city_record(g,c);
  return GetOreAtTile(g,city->plane,city->x,city->y,ore);       // $005DBB73
}

// `GD.Wizards[w]` for a script's wizard query, which checks no index
// (`Reference docs/Caster binary/F929.evidence.md`, *Findings*): past `Wizards[0..13]`, as for
// player 15, the read lies in `GD.Map`, which is not ported.
static Rec_Wizards *script_wizard(CasterEngineState *g,int64_t w){
  if(w<0||w>13)NOT_PORTED_VALUE("a script's read of GD.Wizards[%d], past Wizards[0..13]",w);
  return wizard_record(g,w);
}
// `SPELLSTATE(w, s)` ($0058451F, F929 T5): `Wizards[w].Spells[s]`.
static int64_t script_SPELLSTATE(CasterEngineState *g,int64_t w,int64_t s){
  if(s<1||s>400)HALT("SPELLSTATE: the index reads past Spells[1..400].");
  return script_wizard(g,w)->Spells[s-1];                       // $0058455F
}
// `GETWIZARDDATA(w, k)` ($00584FD7, F929 T11): `Wizards[w].Custom[k]`.
static int64_t script_GETWIZARDDATA(CasterEngineState *g,int64_t w,int64_t k){
  if(k<1||k>100)HALT("GETWIZARDDATA: the index reads past Custom[1..100].");
  return script_wizard(g,w)->Custom[k-1];                       // $00585017
}
// `HOMERACE(w)` ($005844F0, F929 T4): `Wizards[w].StartingRace`, a dword. The cards state their
// sides' wizards', players 0 and 1 (`home_races_stated`, native/caster/translate.c); another
// wizard's is no input of the card's preparation.
static int64_t script_HOMERACE(CasterEngineState *g,int64_t w){
  const Rec_Wizards *wizard=script_wizard(g,w);
  if(!g->home_races_stated||w>1)
    SUPPORT_GAP("HOMERACE: no input of this card's preparation states that wizard's home race.");
  return wizard->StartingRace;                                  // $0058450C
}
// `GETCITYDATA(c, k)` ($00584F81, F929 T10): `Cities[c].Custom[k]`. The elements an input states
// are, in Warlord, the combat city's unrest, `Custom[CDUNREST]` (state_combat_city), and the food
// of the city that built the unit, `Custom[CDFOOD]` (engine_state_new, native/caster/translate.c).
static int64_t script_GETCITYDATA(CasterEngineState *g,int64_t c,int64_t k){
  if(k<1||k>100)HALT("GETCITYDATA: the index reads past Custom[1..100].");
  const Rec_Cities *city=city_record(g,c);
#if BUILD == WARLORD
  if(!(c==2&&k==CAS_CDUNREST)&&!(c==1&&k==CAS_CDFOOD))
#endif
    SUPPORT_GAP("GETCITYDATA: no input states that element of the city's Custom data.");
  return city->Custom[k-1];                                     // $00584FC1
}
// `MAXCITY()` ($005882CD, F929 T15): `GD.MaxCities`. The engine state holds no list of the
// game's cities, which no input states yet.
static int64_t script_MAXCITY(CasterEngineState *g){
  (void)g;
  SUPPORT_GAP("MAXCITY: no input states the game's cities.");
}
// `BASETURN()` ($005845A3, F929 T7): `GD.CurrentTurn`.
static int64_t script_BASETURN(CasterEngineState *g){
  return g->GD.CurrentTurn;                                     // $005845A8
}
// `POPUNITS(c)` ($00587893, F929 T13): `Cities[c].Population div 1000`, the word zero-extended.
static int64_t script_POPUNITS(CasterEngineState *g,int64_t c){
  return (int64_t)(uint16_t)city_record(g,c)->Population/1000;  // $005878AF, $005878BE
}
// `@City@fortress(cityID)` ($005347D0, F929 T16): the city's owner is no player 15, its owner's
// `FortressCity` is the city, and the owner is neither banished nor defeated. A city above 1000
// or an owner outside 0..13 but 15 fails its range check (`BoundErr`).
static int City_fortress(CasterEngineState *g,int64_t c){
  if(c<=0)return 0;                                             // $005347DD
  if(c>1000)HALT("@City@fortress: the city fails its 1..1000 range check ($005347EB).");
  const Rec_Cities *city=city_record(g,c);
  if((uint8_t)city->Owner==15)return 0;                         // $0053480B
  if(city->Owner<0||city->Owner>13)
    HALT("@City@fortress: the owner fails its 0..13 range check ($00534845).");
  const Rec_Wizards *w=wizard_record(g,city->Owner);
  if(w->FortressCity!=c)return 0;                               // $00534866
  if(w->banished)return 0;                                      // $005348B8
  if(w->defeated)return 0;                                      // $00534908
  return 1;                                                     // $0053490F
}
// `ISFORTRESS(c)` ($005879E6, F929 T14): 1 when `@City@fortress(c)`, else 0.
static int64_t script_ISFORTRESS(CasterEngineState *g,int64_t c){
  return City_fortress(g,c);                                    // $005879F1
}
// `SCORINGOPTION(o)` ($005847CA, F929 T8): whether the byte `GD.options[o]` is nonzero.
static int64_t script_SCORINGOPTION(CasterEngineState *g,int64_t o){
  if(o<1||o>100)HALT("SCORINGOPTION: the index reads past options[1..100].");
  return g->GD.options[o-1]!=0;                                 // $005847DA
}

// `ISHERO(u)` ($005875D3), `BASEFANTASTIC(u)` ($00587613) and `FANTASTIC(u)` ($00587653) (F928
// T1): the base record's `ishero` and `Fantastic`, and the calculated record's `Fantastic`.
static int64_t script_ISHERO(CasterEngineState *g,int64_t u){
  return base_unit(g,u)->ishero!=0;                             // $005875EF
}
static int64_t script_BASEFANTASTIC(CasterEngineState *g,int64_t u){
  return base_unit(g,u)->Fantastic!=0;                          // $0058762F
}
static int64_t script_FANTASTIC(CasterEngineState *g,int64_t u){
  return calc_unit(g,u)->Fantastic!=0;                          // $0058766F
}
// `GETITEMPOWER(u, k)` ($00587CA6, F928 T2): for a hero, the number of its three item slots that
// are filled (`it` not -1) and carry power k; else 0.
static int64_t script_GETITEMPOWER(CasterEngineState *g,int64_t u,int64_t k){
  const Rec_BaseUnits *b=base_unit(g,u);
  int64_t i=0;                                                  // $00587CCE
  if(b->ishero){                                                // $00587CE5
    if(k<1||k>150)HALT("GETITEMPOWER: the index reads past powers[1..150].");
    const int32_t it[3]={b->equip_1_it,b->equip_2_it,b->equip_3_it};
    const uint8_t *powers[3]={b->equip_1_powers,b->equip_2_powers,b->equip_3_powers};
    for(int s=0;s<3;s++)                                        // $00587CEF..$00587D37
      if(it[s]!=-1&&powers[s][k-1])i++;                         // $00587D15, $00587D1E, $00587D25
  }
  return i;                                                     // $00587D40
}
// `CITYONTILE(u)` and `CITYONTILE(p, x, y)` ($0058816B, F928 T3): `cityontile` of the base
// record's square, or of (p, EffectiveXCoord(p, x), y). The hand port calls the form the script
// writes.
static int64_t script_CITYONTILE_unit(CasterEngineState *g,int64_t u){
  const Rec_BaseUnits *b=base_unit(g,u);
  return cityontile(g,b->plane,b->overlandx,b->overlandy);      // $005881B6
}
static int64_t script_CITYONTILE(CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  x=EffectiveXCoord(g,p,x);                                     // $005881CC
  return cityontile(g,p,x,y);                                   // $005881F7
}
// `ALIVE(u)` ($00588259, F928 T4): whether the base record is not dead.
static int64_t script_ALIVE(CasterEngineState *g,int64_t u){
  return base_unit(g,u)->dead?0:1;                              // $00588275
}
// `MAXUNIT()` ($00588299, F928 T4): `GD.Maxunits`.
static int64_t script_MAXUNIT(CasterEngineState *g){
  return g->GD.Maxunits;                                        // $00588299..$005882A4
}
// `ATTACKER()` ($00588301) and `DEFENDER()` ($00588343) (F928 T5): in combat the cell, else -1.
static int64_t script_ATTACKER(CasterEngineState *g){
  return Iscombat(g)?g->Vars.Attacker:-1;                       // $00588308..$00588316
}
static int64_t script_DEFENDER(CasterEngineState *g){
  return Iscombat(g)?g->Vars.Defender:-1;                       // $0058834A..$00588358
}
// `INCOMBAT(u)` ($005883C2): in combat and the base record's `incombat`; `COMBATP()`,
// `COMBATX()` and `COMBATY()` ($0058840B, $0058844B, $0058848B): in combat the cell, else 0
// (F928 T6).
static int64_t script_INCOMBAT(CasterEngineState *g,int64_t u){
  return Iscombat(g)&&base_unit(g,u)->incombat;                 // $005883CA, $005883E7
}
static int64_t script_COMBATP(CasterEngineState *g){
  return Iscombat(g)?g->Vars.CombatPlane:0;                     // $00588412..$00588420
}
static int64_t script_COMBATX(CasterEngineState *g){
  return Iscombat(g)?g->Vars.CombatX:0;                         // $00588452..$00588460
}
static int64_t script_COMBATY(CasterEngineState *g){
  return Iscombat(g)?g->Vars.CombatY:0;                         // $00588492..$005884A0
}
// `GETHEAB(u, k)` ($00588589, F928 T6): 0 but for a hero of a player other than 15, whose value
// reads `Wizards[owner].Hero`, which the records do not hold: that arm is not ported.
static int64_t script_GETHEAB(CasterEngineState *g,int64_t u,int64_t k){
  (void)k;
  const Rec_BaseUnits *b=base_unit(g,u);
  if(!b->ishero)return 0;                                       // $005885CE
  if(b->owner==15)return 0;                                     // $005885E9
  NOT_PORTED("GETHEAB's hero arm ($005885F7..$00588691)");
}
// `GETDAMAGE(u, k)` ($005884CB..$00588589, F928 T6): of the base record, k 0 `Totaldamage`, 1
// `Irrecoverabledamage`, 2 `Undeaddamage`, 3 the first less the other two; any other k 0.
static int64_t script_GETDAMAGE(CasterEngineState *g,int64_t u,int64_t k){
  const Rec_BaseUnits *b=base_unit(g,u);                        // $00588511
  switch(k){
    case 0:return b->Totaldamage;                               // $0058852D
    case 1:return b->Irrecoverabledamage;                       // $0058853C
    case 2:return b->Undeaddamage;                              // $0058854B
    case 3:return (int64_t)b->Totaldamage-b->Irrecoverabledamage-b->Undeaddamage;  // $0058855A
    default:return 0;                                           // $00588528
  }
}
// `@Map@nofunitsontile(p, x, y)` ($005D945C..$005D948A, F928 T9): `NofUnitsOn[p, x, y]`; and
// `@Map@getunitsontile(p, x, y)` ($005DAB8C..$005DAC60, T10): `Foundunits` the tile's count, and,
// for a count of 1..100, `Tileunits[1..count]` its `UnitsOnTile` (tile_unit_count, tile_unit,
// native/caster/translate.c).
static int64_t nofunitsontile(CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  return tile_unit_count(g,p,x,y);                              // $005D9480
}
// `NOFUNITSONTILE(p, x, y)` ($0058880E) and `UNITONTILE(p, x, y, n)` ($0058886F) (F928 T7): the
// tile's count, and `Tileunits[n]` after `getunitsontile`. An n outside the list, which reads a
// stale or neighbouring cell (F928, *Findings*), is not ported.
static int64_t script_NOFUNITSONTILE(CasterEngineState *g,int64_t p,int64_t x,int64_t y){
  return nofunitsontile(g,p,x,y);                               // $0058885B
}
static int64_t script_UNITONTILE(CasterEngineState *g,int64_t p,int64_t x,int64_t y,int64_t n){
  const int64_t count=tile_unit_count(g,p,x,y);                 // $005888DA: $005DABC2
  if(count<1||count>100)NOT_PORTED_VALUE("UNITONTILE of a tile holding %d units",count);
  if(n<1||n>count)NOT_PORTED_VALUE("UNITONTILE's read of Tileunits[%d], outside the tile's list",n);
  return tile_unit(g,p,x,y,n);                                  // $005888DF: $005DAC26
}

// `GETTERRAIN(x, y, t)` ($00587E91..$0058816B, F459.7 G2): t 0 the combat map's
// `CD.Terrain[x, y]`, the dword at CD + 116x + 4y + $2B0, which below the array is a cell of
// `CD.CombatEnchantments` (CD + 0..$31F, `caster_record_layout.py`, COMBATDATA_COMPILED); 1 and 2 `GD.Map[t, x, y].LandType`; 3 and 4 that tile's `OreType` on plane
// t − 2; 5 and 6 whether its `Corruption` on plane t − 4 is nonzero; any value outside 0..8,
// 100..104 and 110..114, t itself. The arm checks no coordinate. `Volcanoowner` (t 7, 8) and the
// tile's `Custom` bytes (t 100..114) are not in the records.
// In Warlord the combat map is stated (CLAUDE.md, *Rulings*: the Warlord terrain Ruling): a
// script reads the squares (1, 11) and (1, 12), sea exactly on a stated sea map, and its unit's own
// square (script_unit_square, native/caster/scripts_warlord.c); no other square is read.
static int64_t script_GETTERRAIN(CasterEngineState *g,int64_t x,int64_t y,int64_t t){
  switch(t){
    case 0:{
      const int64_t offset=116*x+4*y+0x2B0;                     // $00587F42..$00587F5C
      if(offset>=0x328&&offset<0x328+4*29*29){
#if BUILD == WARLORD
        if(x!=1||(y!=11&&y!=12))
          NOT_PORTED_VALUE("GETTERRAIN's read of the combat map's square (%d, ...), which the "
            "terrain Ruling does not state",x);
#endif
        return g->CD.Terrain[(offset-0x328)/4];
      }
      if(offset>=0&&offset<0x320)return g->CD.CombatEnchantments[offset/4];
      NOT_PORTED_VALUE("GETTERRAIN's read of CD + %d, outside CD.Terrain and "
        "CD.CombatEnchantments",offset);
    }
    case 1:case 2:return map_tile(g,t,x,y)->LandType;           // $00587F64..$00587FBA
    case 3:case 4:return map_tile(g,t-2,x,y)->OreType;          // $00587FC2..$00588018
    case 5:case 6:return map_tile(g,t-4,x,y)->Corruption!=0;    // $00588020..$00588098
    case 7:case 8:NOT_PORTED("GETTERRAIN's Volcanoowner read ($005880A0..$005880F6)");
    default:
      if((t>=100&&t<=104)||(t>=110&&t<=114))
        NOT_PORTED("GETTERRAIN's read of a tile's Custom bytes ($005880FB..$0058815C)");
      return t;                                                 // $0058815F
  }
}

// `CLIMATE()` ($0058446F, F929 T3): `GD.Climate`, a byte.
static int64_t script_CLIMATE(CasterEngineState *g){
  return g->GD.Climate;                                         // $00584474
}

// `MASTERVARSET name = v` (`@Scripts@Run`'s arm for id 134, F854.3d.evidence.md T6): a master
// variable MASTER.CAS defines is overwritten at level 0 (`SetNumVar`, $0058A7D4). The hand port
// names the variable's `Master` field; `v` is the integer the expression's GetIntVal gives.
static void Run_MASTERVARSET(CasterEngineState *g,int32_t field,int64_t v,int32_t cause){
  ROUTINE();
  if(v<INT32_MIN||v>INT32_MAX)HALT("MASTERVARSET: the value is not an Integer.");
  record_put(&g->Master.head,field,RECORD_NO_INDEX,v,__func__,0x0058A7D4,0,cause);
}
#define MASTERVARSET(name,v,cause)   Run_MASTERVARSET(g,RECORD_FIELD(&g->Master,name),(v),(cause))

// `GETENCHANTMENTFLAG(u, f, s)` ($00587A72), `GETOLENCHANTMENTFLAG(u, f, s)` ($00587B2E) and
// `GETCOMBATENCHANTMENTFLAG(u, f, s)` ($00587BEA) (F926 T1-T3): whether the byte
// `EnchantmentFlags[f]`, `OverlandEnchantmentFlags[f]` or `CombatEnchantmentFlags[f]` is nonzero,
// of the base record where s is 1, else of the calculated record. A flag past [1..100], which the
// arms read from the neighbouring member, is not ported.
static void flag_index(int64_t f){
  if(f<1||f>100)NOT_PORTED_VALUE("an enchantment-flag read of flag %d, past [1..100]",f);
}
static int64_t script_GETENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,int64_t s){
  flag_index(f);
  if(s==1)return base_unit(g,u)->EnchantmentFlags[f-1]!=0;      // $00587AD6
  return calc_unit(g,u)->EnchantmentFlags[f-1]!=0;              // $00587B0A
}
static int64_t script_GETOLENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,int64_t s){
  flag_index(f);
  if(s==1)return base_unit(g,u)->OverlandEnchantmentFlags[f-1]!=0;  // $00587B92
  return calc_unit(g,u)->OverlandEnchantmentFlags[f-1]!=0;      // $00587BC6
}
static int64_t script_GETCOMBATENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,
                                               int64_t s){
  flag_index(f);
  if(s==1)return base_unit(g,u)->CombatEnchantmentFlags[f-1]!=0;  // $00587C4E
  return calc_unit(g,u)->CombatEnchantmentFlags[f-1]!=0;        // $00587C82
}
// `HASCOMBATGLOBAL(w, e, i)` ($00587D52..$00587E6B, F927 T1): outside combat, or for a w that is
// neither the attacker nor the defender, 0; else `CD.CombatEnchantments[k, e]`, k the side the
// arm maps (w, i) to. Its value is over i, the third argument.
static ScriptNum script_HASCOMBATGLOBAL(CasterEngineState *g,int64_t w,int64_t e,int64_t i){
  if(i<INT32_MIN||i>INT32_MAX)HALT("HASCOMBATGLOBAL: the third argument is not an Integer.");
  int64_t a1=0;
  if(Iscombat(g)&&(g->Vars.Attacker==w||g->Vars.Defender==w)){  // $00587D96..$00587DBF
    int64_t k;
    if(g->Vars.Defender==w&&i==1)k=1;                           // $00587DCB..$00587DDD
    else if(g->Vars.Defender==w&&i==2)k=2;                      // $00587DE6..$00587DF8
    else if(g->Vars.Attacker==w&&i==1)k=2;                      // $00587E01..$00587E13
    else if(g->Vars.Attacker==w&&i==2)k=1;                      // $00587E1C..$00587E2E
    else k=1;                                                   // $00587E37
    a1=CombatEnchantment(g,k,e);                                // $00587E3E..$00587E5C
  }
  return (ScriptNum){(int32_t)a1,(int32_t)i};
}

// `GETSTAT(u, sel, layer)` (F925.1 G0, $00585211..$00585268, and its arms): layer 1 reads the base
// record and any other layer the calculated one; a Boolean reads 1 for any nonzero byte, a
// SmallInt or ShortInt sign-extended. Selectors 0 and 99, and any outside 0..119, return u
// (GZ, $005875C7). Each selector's arm and its two reads are the GETSTAT tables of
// F925.1-F925.4; a selector no ported script reads is not ported.
static int64_t script_GETSTAT(CasterEngineState *g,int64_t u,int64_t sel,int64_t layer){
  if(sel<0||sel>0x77||sel==0||sel==99)return u;                 // $00585255, $005875C7
  #define STAT(field) (layer==1?(int64_t)base_unit(g,u)->field:(int64_t)calc_unit(g,u)->field)
  switch(sel){
    case 1:return STAT(merging)!=0;                             // $00585448: $00585462, $00585496
    case 2:return STAT(flying)!=0;                              // $005854B6: $005854D0, $00585504
    case 3:return STAT(noncorporeal)!=0;                        // $00585524: $0058553E, $00585572
    case 4:return STAT(Waterwalking)!=0;                        // $00585592: $005855AC, $005855E0
    case 5:return STAT(forester)!=0;                            // $00585600: $0058561A, $0058564E
    case 6:return STAT(mountaineer)!=0;                         // $0058566E: $00585688, $005856BC
    case 7:return STAT(windwalking)!=0;                         // $005856DC: $005856F6, $0058572A
    case 8:return STAT(teleporting)!=0;                         // $0058574A: $00585764, $00585798
    case 9:return STAT(race);                                   // $005857B8: $005857D2, $005857F5
    case 10:return STAT(hp);                                    // $00585804: $0058581E, $00585841
    case 11:return STAT(regeneration);                          // $00585850: $0058586A, $0058588E
    case 12:return STAT(attack);                                // $0058589E: $005858B8, $005858DB
    case 13:return STAT(defense);                               // $005858EA: $00585904, $00585927
    case 14:return STAT(ranged);                                // $00585936: $00585950, $00585973
    case 15:return STAT(hitchance);                             // $00585982: $0058599C, $005859BF
    case 16:return STAT(defendchance);                          // $005859CE: $005859E8, $00585A0B
    case 17:return STAT(resistance);                            // $00585A1A: $00585A34, $00585A57
    case 18:return STAT(hitchanceranged);                       // $00585A66: $00585A80, $00585AA3
    case 19:return STAT(hitchancebreath);                       // $00585AB2: $00585ACC, $00585AEF
    case 20:return STAT(hitchancethrown);                       // $00585AFE: $00585B18, $00585B3B
    case 21:return STAT(overlandmaxmoves);                      // $00585B4A: $00585B64, $00585B87
    case 22:return STAT(overlandmovesleft);                     // $00585B96: $00585BB0, $00585BD3
    case 23:return STAT(combatmaxmoves);                        // $00585BE2: $00585BFC, $00585C20
    case 24:return STAT(combatmovesleft);                       // $00585C30: $00585C4A, $00585C6E
    case 25:return STAT(Lucky)!=0;                              // $00585C7E: $00585C98, $00585CCC
    case 26:return STAT(level);                                 // $00585CEC: $00585D06, $00585D2A
    case 27:return STAT(rangedtype);                            // $00585D3A: $00585D54, $00585D77
    case 28:return STAT(attackbonus);                           // $00585D86: $00585DA0, $00585DC4
    case 29:return STAT(attackpenal);                           // $00585DD4: $00585DEE, $00585E12
    case 30:return STAT(defensebonus);                          // $00585E22: $00585E3C, $00585E60
    case 31:return STAT(defensepenal);                          // $00585E70: $00585E8A, $00585EAE
    case 32:return STAT(resistancebonus);                       // $00585EBE: $00585ED8, $00585EFC
    case 33:return STAT(resistancepenal);                       // $00585F0C: $00585F26, $00585F4A
    case 34:return STAT(rangedbonus);                           // $00585F5A: $00585F74, $00585F98
    case 35:return STAT(rangedpenal);                           // $00585FA8: $00585FC2, $00585FE6
    case 36:return STAT(firebreath);                            // $00585FF6: $00586010, $00586033
    case 37:return STAT(lightningbreath);                       // $00586042: $0058605C, $0058607F
    case 40:return STAT(thrown);                                // $00586126: $00586140, $00586163
    case 41:return STAT(regeneration);                          // $00586172: $0058618C, $005861B0
    case 44:return STAT(firststrike)!=0;                        // $0058629C: $005862B6, $005862EA
    case 47:return STAT(illusionimmunity)!=0;                   // $005863E6: $00586400, $00586434
    case 50:return STAT(weaponimmunity)!=0;                     // $0058659E: $005865B8, $005865EC
    case 51:return STAT(missileImmunity)!=0;                    // $00586530: $0058654A, $0058657E
    case 52:return STAT(magicimmunity)!=0;                      // $0058660C: $00586626, $0058665A
    case 54:return STAT(negatefirststrike)!=0;                  // $00586756: $00586770, $005867A4
    case 55:return STAT(maxammo);                               // $005867C4: $005867DE, $00586801
    case 56:return STAT(ammo);                                  // $00586810: $0058682A, $0058684D
    // Entries 58..66 take a fourth argument (G7, script_GETSTAT_AF), which a three-argument call
    // lacks: the arm's `GetNextChar` test raises error $15 ($00587358).
    case 58:case 59:case 60:case 61:case 62:case 63:case 64:case 65:case 66:
      script_RaiseErrorMessage(0x15);
      return 0;
    case 67:return STAT(coldimmunity)!=0;                       // $0058667A: $00586694, $005866C8
    case 69:return STAT(mp);                                  // $005868F6: $00586910, $00586934
    case 70:return STAT(maxmp);                                 // $00586944: $0058695E, $00586982
    case 72:return STAT(plane);                                 // $00586A00: $00586A1A, $00586A3D
    case 73:return STAT(overlandx);                             // $00586A4C: $00586A66, $00586A89
    case 74:return STAT(overlandy);                             // $00586A98: $00586AB2, $00586AD5
    case 75:return STAT(cox);                                   // $00586AE4: $00586AFE, $00586B21
    case 76:return STAT(coy);                                   // $00586B30: $00586B4A, $00586B6D
    case 77:return STAT(Fantastic)!=0;                          // $00586B7C: $00586B96, $00586BCA
    case 78:return STAT(createpower);                           // $00586BEA: $00586C04, $00586C28
    case 79:return STAT(Sailing)!=0;                            // $00586C38: $00586C52, $00586C86
    case 80:return STAT(owner);                                 // $00586CA6: $00586CC0, $00586CE4
    case 82:return STAT(unittype);                              // $00586D40: $00586D5A, $00586D7E
    case 85:return STAT(stealth)!=0;                            // $00586E4A: $00586E64, $00586E98
    case 86:return STAT(healer)!=0;                             // $00586EB8: $00586ED2, $00586F06
    case 88:return STAT(figures);                               // $00586F94: $00586FAE, $00586FD1
    case 89:return STAT(LargeShield)!=0;                        // $00586FE0: $00586FFA, $0058702E
    case 91:return STAT(goldhp);                                // $0058709C: $005870B6, $005870DA
    case 94:return STAT(Spellability);                          // $00587186: $005871A0, $005871C4
    case 95:return STAT(maxcharges);                            // $005871D4: $005871EE, $00587212
    case 96:return STAT(chargesleft);                           // $00587222: $0058723C, $00587260
    case 98:return STAT(Planeshifting)!=0;                      // $005872DE: $005872F8, $0058732C
    default:
      // Entries 100..119 read `custom[sel − 99]` (G20, $00587577: $00587597, $005875BD).
      if(sel>=100)return STAT(custom[sel-100]);
      NOT_PORTED_VALUE("GETSTAT's arm for selector %d",sel);
  }
  #undef STAT
}
// `GETSTAT(u, sel, layer, which)` (F925.4 G7, $0058734C..$005875C7), entries 58..66: `which` 1, 2
// or 3 selects the record's `attackflags`, `meleeflags` or `rangedflags`, of the calculated record
// whatever the layer, since the arm's layer test reads a zeroed frame slot; `sel` the member. An
// entry outside 58..66 reads its three arguments and does not reach this arm. A `which` outside
// 1..3, which reads through a pointer the arm does not set, is not ported. Of the members, the
// ported scripts read 60, 62 and 64, the illusion, Armor Piercing and Doom flags, and 58, 59, 61,
// 63, 65 and 66, the Stoning Touch, Death Touch, Poison, Life Steal, Destruction and Exorcise
// strengths (F925.4's GETSTAT table).
static int64_t script_GETSTAT_AF(CasterEngineState *g,int64_t u,int64_t sel,int64_t layer,
                                 int64_t which){
  (void)layer;
  if(sel<58||sel>66)HALT("GETSTAT_AF: only entries 58..66 read a fourth argument.");
  if(which<1||which>3)
    NOT_PORTED_VALUE("GETSTAT's ability-strength read with `which` %d, outside 1..3",which);
  const Rec_Units *c=calc_unit(g,u);                            // $005873F8, $0058741E, $00587444
  // The flag of the member: of the attack, melee or ranged flags as `which` selects.
  #define AF_FLAG(m) (which==1?c->attackflags_##m:which==2?c->meleeflags_##m:c->rangedflags_##m)
  switch(sel){
    // A strength member: its strength where its flag is set, else 100.
    case 58:                                                    // $00587485, $0058748B
      return AF_FLAG(stoningtouch)?AF_FLAG(stoningtouchvalue):100;
    case 59:                                                    // $005874A2, $005874A8
      return AF_FLAG(deathtouch)?AF_FLAG(deathtouchvalue):100;
    case 60:                                                    // $005874BF
      return (which==1?c->attackflags_illusion:which==2?c->meleeflags_illusion
              :c->rangedflags_illusion)!=0;
    case 61:                                                    // $005874DB, $005874E1
      return AF_FLAG(poison)?AF_FLAG(poisonvalue):100;
    case 62:                                                    // $005874F8
      return AF_FLAG(armorpiercing)!=0;
    case 63:                                                    // $00587514, $0058751A
      return AF_FLAG(lifesteal)?AF_FLAG(lifestealvalue):100;
    case 64:                                                    // $00587531
      return AF_FLAG(doom)!=0;
    case 65:                                                    // $00587549, $0058754F
      return AF_FLAG(destruction)?AF_FLAG(destructionvalue):100;
    case 66:                                                    // $00587560, $00587566
      return AF_FLAG(exorcise)?AF_FLAG(exorcisevalue):100;
    default:
      NOT_PORTED_VALUE("GETSTAT's ability-strength arm for selector %d",sel);
  }
  #undef AF_FLAG
}

// --- The statement arms (`@Scripts@Run`) ---

// SETENCHANTMENTFLAG u, f, b, v (E20, $0058B804..$0058B983): `ord(v <> 0)` into
// `BaseUnits[u].EnchantmentFlags[f]` when b = 1, else into `Units[u].EnchantmentFlags[f]`.
// `cause` is the script's.
static void Run_SETENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,int64_t b,
                                   int64_t v,int32_t cause){
  ROUTINE();
  if(f<1||f>100)HALT("SETENCHANTMENTFLAG: the flag is outside EnchantmentFlags[1..100].");
  if(b==1){
    if(v==0)PUT_AT(base_unit(g,u),EnchantmentFlags,f-1,0,cause,0x0058B8A9);
    else PUT_AT(base_unit(g,u),EnchantmentFlags,f-1,1,cause,0x0058B8EC);
  }else{
    if(v==0)PUT_AT(calc_unit(g,u),EnchantmentFlags,f-1,0,cause,0x0058B933);
    else PUT_AT(calc_unit(g,u),EnchantmentFlags,f-1,1,cause,0x0058B976);
  }
}
// SETOLENCHANTMENTFLAG u, f, s, v ($0058B685..$0058B804, F926 T4): `ord(v <> 0)` into
// `BaseUnits[u].OverlandEnchantmentFlags[f]` when s = 1, else into the calculated record's.
// `cause` is the script's.
static void Run_SETOLENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,int64_t s,
                                     int64_t v,int32_t cause){
  ROUTINE();
  if(f<1||f>100)HALT("SETOLENCHANTMENTFLAG: the flag is outside OverlandEnchantmentFlags[1..100].");
  if(s==1){
    if(v==0)PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,f-1,0,cause,0x0058B72A);
    else PUT_AT(base_unit(g,u),OverlandEnchantmentFlags,f-1,1,cause,0x0058B76D);
  }else{
    if(v==0)PUT_AT(calc_unit(g,u),OverlandEnchantmentFlags,f-1,0,cause,0x0058B7B4);
    else PUT_AT(calc_unit(g,u),OverlandEnchantmentFlags,f-1,1,cause,0x0058B7F7);
  }
}
// SETCOMBATENCHANTMENTFLAG u, f, b, v ($0058B506..$0058B685, F464.2.evidence.md): `ord(v <> 0)`
// into `BaseUnits[u].CombatEnchantmentFlags[f]` when b = 1, else into
// `Units[u].CombatEnchantmentFlags[f]`. `cause` is the script's.
static void Run_SETCOMBATENCHANTMENTFLAG(CasterEngineState *g,int64_t u,int64_t f,int64_t b,
                                         int64_t v,int32_t cause){
  ROUTINE();
  if(f<1||f>100)HALT("SETCOMBATENCHANTMENTFLAG: the flag is outside CombatEnchantmentFlags[1..100].");
  if(b==1){
    if(v==0)PUT_AT(base_unit(g,u),CombatEnchantmentFlags,f-1,0,cause,0x0058B5AB);
    else PUT_AT(base_unit(g,u),CombatEnchantmentFlags,f-1,1,cause,0x0058B5EE);
  }else{
    if(v==0)PUT_AT(calc_unit(g,u),CombatEnchantmentFlags,f-1,0,cause,0x0058B635);
    else PUT_AT(calc_unit(g,u),CombatEnchantmentFlags,f-1,1,cause,0x0058B678);
  }
}

// SETCOMBATGLOBAL w, e, i, v ($0058C4F5..$0058C648, F927 T2): in combat, for a w that is the
// attacker or the defender, `CD.CombatEnchantments[k, e] := v`, k the side the arm maps (w, i) to
// as HASCOMBATGLOBAL does; outside combat, or for any other w, nothing is stored (outside combat
// the arm writes only a debug log line). `cause` is the script's.
static void Run_SETCOMBATGLOBAL(CasterEngineState *g,int64_t w,int64_t e,int64_t i,int64_t v,
                                int32_t cause){
  ROUTINE();
  if(v<INT32_MIN||v>INT32_MAX)
    HALT("SETCOMBATGLOBAL: the value is not the Integer GetIntVal returns.");
  if(!Iscombat(g))return;                                       // $0058C557..$0058C55E
  if(g->Vars.Attacker!=w&&g->Vars.Defender!=w)return;           // $0058C564..$0058C57E
  int64_t k;
  if(g->Vars.Defender==w&&i==1)k=1;                             // $0058C586..$0058C598
  else if(g->Vars.Defender==w&&i==2)k=2;                        // $0058C5A1..$0058C5B3
  else if(g->Vars.Attacker==w&&i==1)k=2;                        // $0058C5BC..$0058C5CE
  else if(g->Vars.Attacker==w&&i==2)k=1;                        // $0058C5D7..$0058C5E9
  else k=1;                                                     // $0058C5F2
  if(e<1||e>100)HALT("SETCOMBATGLOBAL: the enchantment is outside CombatEnchantments[k, 1..100].");
  PUT_AT(&g->CD,CombatEnchantments,(k-1)*100+e-1,v,cause,0x0058C62D);
}

// SETTERRAIN x, y, k, v (F930.evidence.md T1, $0058BD43..$0058C2CA): k 0 `CD.Terrain[x, y] := v`
// ($0058BE44), x and y range-checked 1..29. The map arms, k 1..8 and 100..114, which no ported
// script reaches, are not ported; any other k writes nothing. `cause` is the script's.
static void Run_SETTERRAIN(CasterEngineState *g,int64_t x,int64_t y,int64_t k,int64_t v,
                           int32_t cause){
  ROUTINE();
  if(v<INT32_MIN||v>INT32_MAX)HALT("SETTERRAIN: the value is not the Integer GetIntVal returns.");
  if(k==0){
    if(x<1||x>29||y<1||y>29)HALT("SETTERRAIN: a square is outside CD.Terrain[1..29, 1..29].");
    PUT_AT(&g->CD,Terrain,(x-1)*29+(y-1),v,cause,0x0058BE44);
    return;
  }
  if((k>=1&&k<=8)||(k>=100&&k<=104)||(k>=110&&k<=114))
    NOT_PORTED_VALUE("SETTERRAIN's map arm for k %d ($0058BE50..$0058C2CA)",k);
}

// SETCITYENCHANTOWNER c, e, o (F930.evidence.md T4, $0058C458..$0058C4F5):
// `Cities[c].Enchantments[e] := ShortInt(o)` ($0058C4E9), c 1..1000, e 1..100 and o -128..127
// range-checked. `cause` is the script's.
static void Run_SETCITYENCHANTOWNER(CasterEngineState *g,int64_t c,int64_t e,int64_t o,
                                    int32_t cause){
  ROUTINE();
  if(c<1||c>1000)HALT("SETCITYENCHANTOWNER: the city fails its 1..1000 range check ($0058C49F).");
  if(e<1||e>100)HALT("SETCITYENCHANTOWNER: the enchantment fails its 1..100 range check ($0058C4C6).");
  if(o<-128||o>127)HALT("SETCITYENCHANTOWNER: the owner fails its ShortInt range check ($0058C4D9).");
  PUT_AT(city_record(g,c),Enchantments,e-1,o,cause,0x0058C4E9);
}

// EVENTTURN(e) and EVENTVAL(e) (F934.evidence.md T1, T2, $00587A14..$00587A72): the event record's
// `GD.Events[e].startturn` and `.val1`, with no 1..100 check. The port holds the records of the
// events the globals state (`Events[2]`..`[5]`) and the Plague's, `Events[15]` (CLAUDE.md,
// *Rulings*: no Plague random event is active, so its `startturn` is 0; its `val1` is the 0 the
// zero-filled game data leaves, which the siege test reads only beside that 0). Any other event's
// record is held by no port record.
static int64_t script_EVENTTURN(CasterEngineState *g,int64_t e){
  switch(e){
    case 2:return g->GD.Events_2_startturn;
    case 3:return g->GD.Events_3_startturn;
    case 4:return g->GD.Events_4_startturn;
    case 5:return g->GD.Events_5_startturn;
    case 15:return g->GD.Events_15_startturn;
  }
  NOT_PORTED_VALUE("EVENTTURN of event %d, whose record no port record holds",e);
}
static int64_t script_EVENTVAL(CasterEngineState *g,int64_t e){
  if(e==15)return g->GD.Events_15_val1;
  NOT_PORTED_VALUE("EVENTVAL of event %d, whose record no port record holds",e);
}

// SETSTAT u, sel, layer, v (E21, $0058CCB0..$0058CD24, and its arms): layer 1 writes the base
// record and any other layer the calculated one, one field per selector. Selectors 0 and 99, and
// any outside 0..119, write nothing ($0058CD11). Each arm checks u in 1..40000 (the record
// accessors); a SmallInt or ShortInt arm checks v in its type's range, and a failed check ends the
// game (F925.3, *Findings*); a Boolean arm stores 1 only for v = 1. Each selector's arm and stores
// are the SETSTAT tables of F925.1-F925.5 and, for 26, E22; a selector no ported script writes is
// not ported. Entries 58..66 read a fifth argument, `which` (F925.4 S8), which no other entry
// reads. `cause` is the script's.
static void Run_SETSTAT(CasterEngineState *g,int64_t u,int64_t sel,int64_t layer,int64_t v,
                        int64_t which,int32_t cause){
  ROUTINE();
  if(v<INT32_MIN||v>INT32_MAX)HALT("SETSTAT: the value is not the Integer GetIntVal returns.");
  if(sel<0||sel>0x77||sel==0||sel==99)return;                   // $0058CD11..$0058CD17
  const int base=layer==1;                                      // `dec edi; jne`
  const int64_t flag=v==1;
  #define SMALLINT_CHECK() \
    if(v<-32768||v>32767)HALT("SETSTAT: the value fails its SmallInt range check.")
  #define SHORTINT_CHECK() \
    if(v<-128||v>127)HALT("SETSTAT: the value fails its ShortInt range check.")
  switch(sel){
    case 3:   // $0058D0AA, noncorporeal, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),noncorporeal,1,cause,0x0058D0D7);
        else PUT(base_unit(g,u),noncorporeal,0,cause,0x0058D108);
      }else{
        if(flag)PUT(calc_unit(g,u),noncorporeal,1,cause,0x0058D13F);
        else PUT(calc_unit(g,u),noncorporeal,0,cause,0x0058D170);
      }
      break;
    case 5:   // $0058D250, forester, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),forester,1,cause,0x0058D27D);
        else PUT(base_unit(g,u),forester,0,cause,0x0058D2AE);
      }else{
        if(flag)PUT(calc_unit(g,u),forester,1,cause,0x0058D2E5);
        else PUT(calc_unit(g,u),forester,0,cause,0x0058D316);
      }
      break;
    case 38:  // $0058E4AB, stoninggaze
      if(base)PUT(base_unit(g,u),stoninggaze,v,cause,0x0058E4D5);
      else PUT(calc_unit(g,u),stoninggaze,v,cause,0x0058E508);
      break;
    case 39:  // $0058E514, deathgaze
      if(base)PUT(base_unit(g,u),deathgaze,v,cause,0x0058E53E);
      else PUT(calc_unit(g,u),deathgaze,v,cause,0x0058E571);
      break;
    case 46:  // $0058E9C7, stoningimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),stoningimmunity,1,cause,0x0058E9F4);
        else PUT(base_unit(g,u),stoningimmunity,0,cause,0x0058EA25);
      }else{
        if(flag)PUT(calc_unit(g,u),stoningimmunity,1,cause,0x0058EA5C);
        else PUT(calc_unit(g,u),stoningimmunity,0,cause,0x0058EA8D);
      }
      break;
    case 47:  // $0058EA9A, illusionimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),illusionimmunity,1,cause,0x0058EAC7);
        else PUT(base_unit(g,u),illusionimmunity,0,cause,0x0058EAF8);
      }else{
        if(flag)PUT(calc_unit(g,u),illusionimmunity,1,cause,0x0058EB2F);
        else PUT(calc_unit(g,u),illusionimmunity,0,cause,0x0058EB60);
      }
      break;
    case 52:  // $0058EF8C, magicimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),magicimmunity,1,cause,0x0058EFB9);
        else PUT(base_unit(g,u),magicimmunity,0,cause,0x0058EFEA);
      }else{
        if(flag)PUT(calc_unit(g,u),magicimmunity,1,cause,0x0058F021);
        else PUT(calc_unit(g,u),magicimmunity,0,cause,0x0058F052);
      }
      break;
    case 27:  // $0058DE88, rangedtype
      if(base)PUT(base_unit(g,u),rangedtype,v,cause,0x0058DEB2);
      else PUT(calc_unit(g,u),rangedtype,v,cause,0x0058DEE5);
      break;
    case 55:  // $0058F205, maxammo
      if(base)PUT(base_unit(g,u),maxammo,v,cause,0x0058F22F);
      else PUT(calc_unit(g,u),maxammo,v,cause,0x0058F262);
      break;
    case 88:  // $005900D0, figures
      if(base)PUT(base_unit(g,u),figures,v,cause,0x005900FA);
      else PUT(calc_unit(g,u),figures,v,cause,0x0059012D);
      break;
    case 56:  // $0058F26E, ammo
      if(base)PUT(base_unit(g,u),ammo,v,cause,0x0058F298);
      else PUT(calc_unit(g,u),ammo,v,cause,0x0058F2CB);
      break;
    case 57:  // $0058F2D7, doomgaze
      if(base)PUT(base_unit(g,u),doomgaze,v,cause,0x0058F301);
      else PUT(calc_unit(g,u),doomgaze,v,cause,0x0058F334);
      break;
    case 93:  // $005903DB, eothealperc, ShortInt
      SHORTINT_CHECK();
      if(base)PUT(base_unit(g,u),eothealperc,v,cause,0x0059041B);
      else PUT(calc_unit(g,u),eothealperc,v,cause,0x00590464);
      break;
    case 96:  // $005905A2, chargesleft, ShortInt
      SHORTINT_CHECK();
      if(base)PUT(base_unit(g,u),chargesleft,v,cause,0x005905E2);
      else PUT(calc_unit(g,u),chargesleft,v,cause,0x0059062B);
      break;
    case 1:   // $0058CF04, merging, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),merging,1,cause,0x0058CF31);
        else PUT(base_unit(g,u),merging,0,cause,0x0058CF62);
      }else{
        if(flag)PUT(calc_unit(g,u),merging,1,cause,0x0058CF99);
        else PUT(calc_unit(g,u),merging,0,cause,0x0058CFCA);
      }
      break;
    case 2:   // $0058CFD7, flying, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),flying,1,cause,0x0058D004);
        else PUT(base_unit(g,u),flying,0,cause,0x0058D035);
      }else{
        if(flag)PUT(calc_unit(g,u),flying,1,cause,0x0058D06C);
        else PUT(calc_unit(g,u),flying,0,cause,0x0058D09D);
      }
      break;
    case 4:   // $0058D17D, Waterwalking, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),Waterwalking,1,cause,0x0058D1AA);
        else PUT(base_unit(g,u),Waterwalking,0,cause,0x0058D1DB);
      }else{
        if(flag)PUT(calc_unit(g,u),Waterwalking,1,cause,0x0058D212);
        else PUT(calc_unit(g,u),Waterwalking,0,cause,0x0058D243);
      }
      break;
    case 6:   // $0058D323, mountaineer, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),mountaineer,1,cause,0x0058D350);
        else PUT(base_unit(g,u),mountaineer,0,cause,0x0058D381);
      }else{
        if(flag)PUT(calc_unit(g,u),mountaineer,1,cause,0x0058D3B8);
        else PUT(calc_unit(g,u),mountaineer,0,cause,0x0058D3E9);
      }
      break;
    case 8:   // $0058D4C9, teleporting, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),teleporting,1,cause,0x0058D4F6);
        else PUT(base_unit(g,u),teleporting,0,cause,0x0058D527);
      }else{
        if(flag)PUT(calc_unit(g,u),teleporting,1,cause,0x0058D55E);
        else PUT(calc_unit(g,u),teleporting,0,cause,0x0058D58F);
      }
      break;
    case 9:   // $0058D59C, race
      if(base)PUT(base_unit(g,u),race,v,cause,0x0058D5C6);
      else PUT(calc_unit(g,u),race,v,cause,0x0058D5F9);
      break;
    case 10:  // $0058D605, hp
      if(base)PUT(base_unit(g,u),hp,v,cause,0x0058D62F);
      else PUT(calc_unit(g,u),hp,v,cause,0x0058D662);
      break;
    case 11:  // $0058D66E, regeneration, ShortInt
      if(v<-128||v>127)HALT("SETSTAT: the value fails its ShortInt range check.");
      if(base)PUT(base_unit(g,u),regeneration,v,cause,0x0058D6AE);
      else PUT(calc_unit(g,u),regeneration,v,cause,0x0058D6F7);
      break;
    case 12:  // $0058D703, attack
      if(base)PUT(base_unit(g,u),attack,v,cause,0x0058D72D);
      else PUT(calc_unit(g,u),attack,v,cause,0x0058D760);
      break;
    case 13:  // $0058D76C, defense
      if(base)PUT(base_unit(g,u),defense,v,cause,0x0058D796);
      else PUT(calc_unit(g,u),defense,v,cause,0x0058D7C9);
      break;
    case 14:  // $0058D7D5, ranged
      if(base)PUT(base_unit(g,u),ranged,v,cause,0x0058D7FF);
      else PUT(calc_unit(g,u),ranged,v,cause,0x0058D832);
      break;
    case 15:  // $0058D83E, hitchance
      if(base)PUT(base_unit(g,u),hitchance,v,cause,0x0058D868);
      else PUT(calc_unit(g,u),hitchance,v,cause,0x0058D89B);
      break;
    case 16:  // $0058D8A7, defendchance
      if(base)PUT(base_unit(g,u),defendchance,v,cause,0x0058D8D1);
      else PUT(calc_unit(g,u),defendchance,v,cause,0x0058D904);
      break;
    case 17:  // $0058D910, resistance
      if(base)PUT(base_unit(g,u),resistance,v,cause,0x0058D93A);
      else PUT(calc_unit(g,u),resistance,v,cause,0x0058D96D);
      break;
    case 18:  // $0058D979, hitchanceranged
      if(base)PUT(base_unit(g,u),hitchanceranged,v,cause,0x0058D9A3);
      else PUT(calc_unit(g,u),hitchanceranged,v,cause,0x0058D9D6);
      break;
    case 19:  // $0058D9E2, hitchancebreath
      if(base)PUT(base_unit(g,u),hitchancebreath,v,cause,0x0058DA0C);
      else PUT(calc_unit(g,u),hitchancebreath,v,cause,0x0058DA3F);
      break;
    case 20:  // $0058DA4B, hitchancethrown
      if(base)PUT(base_unit(g,u),hitchancethrown,v,cause,0x0058DA75);
      else PUT(calc_unit(g,u),hitchancethrown,v,cause,0x0058DAA8);
      break;
    case 21:  // $0058DAB4, overlandmaxmoves
      if(base)PUT(base_unit(g,u),overlandmaxmoves,v,cause,0x0058DADE);
      else PUT(calc_unit(g,u),overlandmaxmoves,v,cause,0x0058DB11);
      break;
    case 22:  // $0058DB1D, overlandmovesleft
      if(base)PUT(base_unit(g,u),overlandmovesleft,v,cause,0x0058DB47);
      else PUT(calc_unit(g,u),overlandmovesleft,v,cause,0x0058DB7A);
      break;
    case 23:  // $0058DB86, combatmaxmoves, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),combatmaxmoves,v,cause,0x0058DBC9);
      else PUT(calc_unit(g,u),combatmaxmoves,v,cause,0x0058DC16);
      break;
    case 24:  // $0058DC23, combatmovesleft, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),combatmovesleft,v,cause,0x0058DC66);
      else PUT(calc_unit(g,u),combatmovesleft,v,cause,0x0058DCB3);
      break;
    case 25:  // $0058DCC0, Lucky, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),Lucky,1,cause,0x0058DCED);
        else PUT(base_unit(g,u),Lucky,0,cause,0x0058DD1E);
      }else{
        if(flag)PUT(calc_unit(g,u),Lucky,1,cause,0x0058DD55);
        else PUT(calc_unit(g,u),Lucky,0,cause,0x0058DD86);
      }
      break;
    case 26:{ // E22 ($0058DD93..$0058DE88): level; on the base record, then experience
      if(v<-128||v>127)HALT("SETSTAT: the level fails its ShortInt range check.");
      if(base){
        Rec_BaseUnits *rec=base_unit(g,u);
        PUT(rec,level,v,cause,0x0058DDD7);
        if(v<1||v>20)HALT("SETSTAT: ExpToLevel[v] is outside its [1..20].");
        PUT(rec,experience,VAR_EXPTOLEVEL[v-1],cause,0x0058DE32);
      }else PUT(calc_unit(g,u),level,v,cause,0x0058DE7C);
      break;
    }
    case 28:  // $0058DEF1, attackbonus, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),attackbonus,v,cause,0x0058DF34);
      else PUT(calc_unit(g,u),attackbonus,v,cause,0x0058DF81);
      break;
    case 29:  // $0058DF8E, attackpenal, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),attackpenal,v,cause,0x0058DFD1);
      else PUT(calc_unit(g,u),attackpenal,v,cause,0x0058E01E);
      break;
    case 30:  // $0058E02B, defensebonus, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),defensebonus,v,cause,0x0058E06E);
      else PUT(calc_unit(g,u),defensebonus,v,cause,0x0058E0BB);
      break;
    case 31:  // $0058E0C8, defensepenal, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),defensepenal,v,cause,0x0058E10B);
      else PUT(calc_unit(g,u),defensepenal,v,cause,0x0058E158);
      break;
    case 32:  // $0058E165, resistancebonus, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),resistancebonus,v,cause,0x0058E1A8);
      else PUT(calc_unit(g,u),resistancebonus,v,cause,0x0058E1F5);
      break;
    case 33:  // $0058E202, resistancepenal, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),resistancepenal,v,cause,0x0058E245);
      else PUT(calc_unit(g,u),resistancepenal,v,cause,0x0058E292);
      break;
    case 34:  // $0058E29F, rangedbonus, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),rangedbonus,v,cause,0x0058E2E2);
      else PUT(calc_unit(g,u),rangedbonus,v,cause,0x0058E32F);
      break;
    case 35:  // $0058E33C, rangedpenal, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),rangedpenal,v,cause,0x0058E37F);
      else PUT(calc_unit(g,u),rangedpenal,v,cause,0x0058E3CC);
      break;
    case 36:  // $0058E3D9, firebreath
      if(base)PUT(base_unit(g,u),firebreath,v,cause,0x0058E403);
      else PUT(calc_unit(g,u),firebreath,v,cause,0x0058E436);
      break;
    case 37:  // $0058E442, lightningbreath
      if(base)PUT(base_unit(g,u),lightningbreath,v,cause,0x0058E46C);
      else PUT(calc_unit(g,u),lightningbreath,v,cause,0x0058E49F);
      break;
    case 40:  // $0058E57D, thrown
      if(base)PUT(base_unit(g,u),thrown,v,cause,0x0058E5A7);
      else PUT(calc_unit(g,u),thrown,v,cause,0x0058E5DA);
      break;
    case 41:  // $0058E5E6, regeneration, ShortInt
      if(v<-128||v>127)HALT("SETSTAT: the value fails its ShortInt range check.");
      if(base)PUT(base_unit(g,u),regeneration,v,cause,0x0058E626);
      else PUT(calc_unit(g,u),regeneration,v,cause,0x0058E66F);
      break;
    case 42:  // $0058E67B, createundead, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),createundead,1,cause,0x0058E6A8);
        else PUT(base_unit(g,u),createundead,0,cause,0x0058E6D9);
      }else{
        if(flag)PUT(calc_unit(g,u),createundead,1,cause,0x0058E710);
        else PUT(calc_unit(g,u),createundead,0,cause,0x0058E741);
      }
      break;
    case 43:  // $0058E74E, bloodsucker, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),bloodsucker,1,cause,0x0058E77B);
        else PUT(base_unit(g,u),bloodsucker,0,cause,0x0058E7AC);
      }else{
        if(flag)PUT(calc_unit(g,u),bloodsucker,1,cause,0x0058E7E3);
        else PUT(calc_unit(g,u),bloodsucker,0,cause,0x0058E814);
      }
      break;
    case 44:  // $0058E821, firststrike, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),firststrike,1,cause,0x0058E84E);
        else PUT(base_unit(g,u),firststrike,0,cause,0x0058E87F);
      }else{
        if(flag)PUT(calc_unit(g,u),firststrike,1,cause,0x0058E8B6);
        else PUT(calc_unit(g,u),firststrike,0,cause,0x0058E8E7);
      }
      break;
    case 45:  // $0058E8F4, poisonimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),poisonimmunity,1,cause,0x0058E921);
        else PUT(base_unit(g,u),poisonimmunity,0,cause,0x0058E952);
      }else{
        if(flag)PUT(calc_unit(g,u),poisonimmunity,1,cause,0x0058E989);
        else PUT(calc_unit(g,u),poisonimmunity,0,cause,0x0058E9BA);
      }
      break;
    case 48:  // $0058EB6D, deathimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),deathimmunity,1,cause,0x0058EB9A);
        else PUT(base_unit(g,u),deathimmunity,0,cause,0x0058EBCB);
      }else{
        if(flag)PUT(calc_unit(g,u),deathimmunity,1,cause,0x0058EC02);
        else PUT(calc_unit(g,u),deathimmunity,0,cause,0x0058EC33);
      }
      break;
    case 49:  // $0058EC40, Fireimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),Fireimmunity,1,cause,0x0058EC6D);
        else PUT(base_unit(g,u),Fireimmunity,0,cause,0x0058EC9E);
      }else{
        if(flag)PUT(calc_unit(g,u),Fireimmunity,1,cause,0x0058ECD5);
        else PUT(calc_unit(g,u),Fireimmunity,0,cause,0x0058ED06);
      }
      break;
    case 50:  // $0058ED13, weaponimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),weaponimmunity,1,cause,0x0058ED40);
        else PUT(base_unit(g,u),weaponimmunity,0,cause,0x0058ED71);
      }else{
        if(flag)PUT(calc_unit(g,u),weaponimmunity,1,cause,0x0058EDA8);
        else PUT(calc_unit(g,u),weaponimmunity,0,cause,0x0058EDD9);
      }
      break;
    case 51:  // $0058EDE6, missileImmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),missileImmunity,1,cause,0x0058EE13);
        else PUT(base_unit(g,u),missileImmunity,0,cause,0x0058EE44);
      }else{
        if(flag)PUT(calc_unit(g,u),missileImmunity,1,cause,0x0058EE7B);
        else PUT(calc_unit(g,u),missileImmunity,0,cause,0x0058EEAC);
      }
      break;
    case 53:  // $0058F05F, lightningresist, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),lightningresist,1,cause,0x0058F08C);
        else PUT(base_unit(g,u),lightningresist,0,cause,0x0058F0BD);
      }else{
        if(flag)PUT(calc_unit(g,u),lightningresist,1,cause,0x0058F0F4);
        else PUT(calc_unit(g,u),lightningresist,0,cause,0x0058F125);
      }
      break;
    case 54:  // $0058F132, negatefirststrike, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),negatefirststrike,1,cause,0x0058F15F);
        else PUT(base_unit(g,u),negatefirststrike,0,cause,0x0058F190);
      }else{
        if(flag)PUT(calc_unit(g,u),negatefirststrike,1,cause,0x0058F1C7);
        else PUT(calc_unit(g,u),negatefirststrike,0,cause,0x0058F1F8);
      }
      break;
    case 58:case 59:case 60:case 61:case 62:case 63:case 64:case 65:case 66:{
      // S8 ($005907DD..$00590B60): `which` 1, 2 or 3 selects the layer's `attackflags`,
      // `meleeflags` or `rangedflags`; a `which` outside 1..3 writes through the pointer the last
      // such statement of the `Run` call left, or nil, which is not ported. Of the members, the
      // ported scripts write 58 Stoning Touch, 59 Death Touch, 61 Poison, 63 Life Steal, 65
      // Destruction and 66 Exorcise, for which 100 clears the flag and any other value stores the
      // strength and sets it; and the Booleans 62 Armor Piercing and 64 Doom, set by 1 and cleared
      // by any other value (F925.4's SETSTAT table).
      if(which<1||which>3)
        NOT_PORTED_VALUE("SETSTAT's ability-strength store with `which` %d, outside 1..3",which);
      // Strength members (58, 59, 61, 63, 65, 66): 100 clears the flag, any other value stores
      // the strength and sets it. Boolean members (62, 64): 1 sets the flag, any other value
      // clears it.
      if(base){
        Rec_BaseUnits *r=base_unit(g,u);                   // $00590827, $00590860, $00590899
        switch(sel){
          case 58:  // $00590985
            if(v==100){
              if(which==1)PUT(r,attackflags_stoningtouch,0,cause,0x005909A3);
              else if(which==2)PUT(r,meleeflags_stoningtouch,0,cause,0x005909A3);
              else PUT(r,rangedflags_stoningtouch,0,cause,0x005909A3);
            }else{
              if(which==1)PUT(r,attackflags_stoningtouchvalue,v,cause,0x00590991);
              else if(which==2)PUT(r,meleeflags_stoningtouchvalue,v,cause,0x00590991);
              else PUT(r,rangedflags_stoningtouchvalue,v,cause,0x00590991);
              if(which==1)PUT(r,attackflags_stoningtouch,1,cause,0x00590997);
              else if(which==2)PUT(r,meleeflags_stoningtouch,1,cause,0x00590997);
              else PUT(r,rangedflags_stoningtouch,1,cause,0x00590997);
            }
            break;
          case 59:  // $005909AC
            if(v==100){
              if(which==1)PUT(r,attackflags_deathtouch,0,cause,0x005909CA);
              else if(which==2)PUT(r,meleeflags_deathtouch,0,cause,0x005909CA);
              else PUT(r,rangedflags_deathtouch,0,cause,0x005909CA);
            }else{
              if(which==1)PUT(r,attackflags_deathtouchvalue,v,cause,0x005909B8);
              else if(which==2)PUT(r,meleeflags_deathtouchvalue,v,cause,0x005909B8);
              else PUT(r,rangedflags_deathtouchvalue,v,cause,0x005909B8);
              if(which==1)PUT(r,attackflags_deathtouch,1,cause,0x005909BE);
              else if(which==2)PUT(r,meleeflags_deathtouch,1,cause,0x005909BE);
              else PUT(r,rangedflags_deathtouch,1,cause,0x005909BE);
            }
            break;
          case 61:  // $005909F1
            if(v==100){
              if(which==1)PUT(r,attackflags_poison,0,cause,0x00590A0F);
              else if(which==2)PUT(r,meleeflags_poison,0,cause,0x00590A0F);
              else PUT(r,rangedflags_poison,0,cause,0x00590A0F);
            }else{
              if(which==1)PUT(r,attackflags_poisonvalue,v,cause,0x005909FD);
              else if(which==2)PUT(r,meleeflags_poisonvalue,v,cause,0x005909FD);
              else PUT(r,rangedflags_poisonvalue,v,cause,0x005909FD);
              if(which==1)PUT(r,attackflags_poison,1,cause,0x00590A03);
              else if(which==2)PUT(r,meleeflags_poison,1,cause,0x00590A03);
              else PUT(r,rangedflags_poison,1,cause,0x00590A03);
            }
            break;
          case 62:  // $00590A18
            if(v==1){
              if(which==1)PUT(r,attackflags_armorpiercing,1,cause,0x00590A21);
              else if(which==2)PUT(r,meleeflags_armorpiercing,1,cause,0x00590A21);
              else PUT(r,rangedflags_armorpiercing,1,cause,0x00590A21);
            }else{
              if(which==1)PUT(r,attackflags_armorpiercing,0,cause,0x00590A2D);
              else if(which==2)PUT(r,meleeflags_armorpiercing,0,cause,0x00590A2D);
              else PUT(r,rangedflags_armorpiercing,0,cause,0x00590A2D);
            }
            break;
          case 63:  // $00590A36
            if(v==100){
              if(which==1)PUT(r,attackflags_lifesteal,0,cause,0x00590A54);
              else if(which==2)PUT(r,meleeflags_lifesteal,0,cause,0x00590A54);
              else PUT(r,rangedflags_lifesteal,0,cause,0x00590A54);
            }else{
              if(which==1)PUT(r,attackflags_lifestealvalue,v,cause,0x00590A42);
              else if(which==2)PUT(r,meleeflags_lifestealvalue,v,cause,0x00590A42);
              else PUT(r,rangedflags_lifestealvalue,v,cause,0x00590A42);
              if(which==1)PUT(r,attackflags_lifesteal,1,cause,0x00590A48);
              else if(which==2)PUT(r,meleeflags_lifesteal,1,cause,0x00590A48);
              else PUT(r,rangedflags_lifesteal,1,cause,0x00590A48);
            }
            break;
          case 64:  // $00590A5D
            if(v==1){
              if(which==1)PUT(r,attackflags_doom,1,cause,0x00590A66);
              else if(which==2)PUT(r,meleeflags_doom,1,cause,0x00590A66);
              else PUT(r,rangedflags_doom,1,cause,0x00590A66);
            }else{
              if(which==1)PUT(r,attackflags_doom,0,cause,0x00590A71);
              else if(which==2)PUT(r,meleeflags_doom,0,cause,0x00590A71);
              else PUT(r,rangedflags_doom,0,cause,0x00590A71);
            }
            break;
          case 65:  // $00590A79
            if(v==100){
              if(which==1)PUT(r,attackflags_destruction,0,cause,0x00590A97);
              else if(which==2)PUT(r,meleeflags_destruction,0,cause,0x00590A97);
              else PUT(r,rangedflags_destruction,0,cause,0x00590A97);
            }else{
              if(which==1)PUT(r,attackflags_destructionvalue,v,cause,0x00590A85);
              else if(which==2)PUT(r,meleeflags_destructionvalue,v,cause,0x00590A85);
              else PUT(r,rangedflags_destructionvalue,v,cause,0x00590A85);
              if(which==1)PUT(r,attackflags_destruction,1,cause,0x00590A8B);
              else if(which==2)PUT(r,meleeflags_destruction,1,cause,0x00590A8B);
              else PUT(r,rangedflags_destruction,1,cause,0x00590A8B);
            }
            break;
          case 66:  // $00590AA0
            if(v==100){
              if(which==1)PUT(r,attackflags_exorcise,0,cause,0x00590ABE);
              else if(which==2)PUT(r,meleeflags_exorcise,0,cause,0x00590ABE);
              else PUT(r,rangedflags_exorcise,0,cause,0x00590ABE);
            }else{
              if(which==1)PUT(r,attackflags_exorcisevalue,v,cause,0x00590AAC);
              else if(which==2)PUT(r,meleeflags_exorcisevalue,v,cause,0x00590AAC);
              else PUT(r,rangedflags_exorcisevalue,v,cause,0x00590AAC);
              if(which==1)PUT(r,attackflags_exorcise,1,cause,0x00590AB2);
              else if(which==2)PUT(r,meleeflags_exorcise,1,cause,0x00590AB2);
              else PUT(r,rangedflags_exorcise,1,cause,0x00590AB2);
            }
            break;
          default:
            NOT_PORTED_VALUE("SETSTAT's ability-strength arm for selector %d",sel);
        }
      }
      else{
        Rec_Units *r=calc_unit(g,u);                          // $005908D2, $0059090B, $00590941
        switch(sel){
          case 58:  // $00590985
            if(v==100){
              if(which==1)PUT(r,attackflags_stoningtouch,0,cause,0x005909A3);
              else if(which==2)PUT(r,meleeflags_stoningtouch,0,cause,0x005909A3);
              else PUT(r,rangedflags_stoningtouch,0,cause,0x005909A3);
            }else{
              if(which==1)PUT(r,attackflags_stoningtouchvalue,v,cause,0x00590991);
              else if(which==2)PUT(r,meleeflags_stoningtouchvalue,v,cause,0x00590991);
              else PUT(r,rangedflags_stoningtouchvalue,v,cause,0x00590991);
              if(which==1)PUT(r,attackflags_stoningtouch,1,cause,0x00590997);
              else if(which==2)PUT(r,meleeflags_stoningtouch,1,cause,0x00590997);
              else PUT(r,rangedflags_stoningtouch,1,cause,0x00590997);
            }
            break;
          case 59:  // $005909AC
            if(v==100){
              if(which==1)PUT(r,attackflags_deathtouch,0,cause,0x005909CA);
              else if(which==2)PUT(r,meleeflags_deathtouch,0,cause,0x005909CA);
              else PUT(r,rangedflags_deathtouch,0,cause,0x005909CA);
            }else{
              if(which==1)PUT(r,attackflags_deathtouchvalue,v,cause,0x005909B8);
              else if(which==2)PUT(r,meleeflags_deathtouchvalue,v,cause,0x005909B8);
              else PUT(r,rangedflags_deathtouchvalue,v,cause,0x005909B8);
              if(which==1)PUT(r,attackflags_deathtouch,1,cause,0x005909BE);
              else if(which==2)PUT(r,meleeflags_deathtouch,1,cause,0x005909BE);
              else PUT(r,rangedflags_deathtouch,1,cause,0x005909BE);
            }
            break;
          case 61:  // $005909F1
            if(v==100){
              if(which==1)PUT(r,attackflags_poison,0,cause,0x00590A0F);
              else if(which==2)PUT(r,meleeflags_poison,0,cause,0x00590A0F);
              else PUT(r,rangedflags_poison,0,cause,0x00590A0F);
            }else{
              if(which==1)PUT(r,attackflags_poisonvalue,v,cause,0x005909FD);
              else if(which==2)PUT(r,meleeflags_poisonvalue,v,cause,0x005909FD);
              else PUT(r,rangedflags_poisonvalue,v,cause,0x005909FD);
              if(which==1)PUT(r,attackflags_poison,1,cause,0x00590A03);
              else if(which==2)PUT(r,meleeflags_poison,1,cause,0x00590A03);
              else PUT(r,rangedflags_poison,1,cause,0x00590A03);
            }
            break;
          case 62:  // $00590A18
            if(v==1){
              if(which==1)PUT(r,attackflags_armorpiercing,1,cause,0x00590A21);
              else if(which==2)PUT(r,meleeflags_armorpiercing,1,cause,0x00590A21);
              else PUT(r,rangedflags_armorpiercing,1,cause,0x00590A21);
            }else{
              if(which==1)PUT(r,attackflags_armorpiercing,0,cause,0x00590A2D);
              else if(which==2)PUT(r,meleeflags_armorpiercing,0,cause,0x00590A2D);
              else PUT(r,rangedflags_armorpiercing,0,cause,0x00590A2D);
            }
            break;
          case 63:  // $00590A36
            if(v==100){
              if(which==1)PUT(r,attackflags_lifesteal,0,cause,0x00590A54);
              else if(which==2)PUT(r,meleeflags_lifesteal,0,cause,0x00590A54);
              else PUT(r,rangedflags_lifesteal,0,cause,0x00590A54);
            }else{
              if(which==1)PUT(r,attackflags_lifestealvalue,v,cause,0x00590A42);
              else if(which==2)PUT(r,meleeflags_lifestealvalue,v,cause,0x00590A42);
              else PUT(r,rangedflags_lifestealvalue,v,cause,0x00590A42);
              if(which==1)PUT(r,attackflags_lifesteal,1,cause,0x00590A48);
              else if(which==2)PUT(r,meleeflags_lifesteal,1,cause,0x00590A48);
              else PUT(r,rangedflags_lifesteal,1,cause,0x00590A48);
            }
            break;
          case 64:  // $00590A5D
            if(v==1){
              if(which==1)PUT(r,attackflags_doom,1,cause,0x00590A66);
              else if(which==2)PUT(r,meleeflags_doom,1,cause,0x00590A66);
              else PUT(r,rangedflags_doom,1,cause,0x00590A66);
            }else{
              if(which==1)PUT(r,attackflags_doom,0,cause,0x00590A71);
              else if(which==2)PUT(r,meleeflags_doom,0,cause,0x00590A71);
              else PUT(r,rangedflags_doom,0,cause,0x00590A71);
            }
            break;
          case 65:  // $00590A79
            if(v==100){
              if(which==1)PUT(r,attackflags_destruction,0,cause,0x00590A97);
              else if(which==2)PUT(r,meleeflags_destruction,0,cause,0x00590A97);
              else PUT(r,rangedflags_destruction,0,cause,0x00590A97);
            }else{
              if(which==1)PUT(r,attackflags_destructionvalue,v,cause,0x00590A85);
              else if(which==2)PUT(r,meleeflags_destructionvalue,v,cause,0x00590A85);
              else PUT(r,rangedflags_destructionvalue,v,cause,0x00590A85);
              if(which==1)PUT(r,attackflags_destruction,1,cause,0x00590A8B);
              else if(which==2)PUT(r,meleeflags_destruction,1,cause,0x00590A8B);
              else PUT(r,rangedflags_destruction,1,cause,0x00590A8B);
            }
            break;
          case 66:  // $00590AA0
            if(v==100){
              if(which==1)PUT(r,attackflags_exorcise,0,cause,0x00590ABE);
              else if(which==2)PUT(r,meleeflags_exorcise,0,cause,0x00590ABE);
              else PUT(r,rangedflags_exorcise,0,cause,0x00590ABE);
            }else{
              if(which==1)PUT(r,attackflags_exorcisevalue,v,cause,0x00590AAC);
              else if(which==2)PUT(r,meleeflags_exorcisevalue,v,cause,0x00590AAC);
              else PUT(r,rangedflags_exorcisevalue,v,cause,0x00590AAC);
              if(which==1)PUT(r,attackflags_exorcise,1,cause,0x00590AB2);
              else if(which==2)PUT(r,meleeflags_exorcise,1,cause,0x00590AB2);
              else PUT(r,rangedflags_exorcise,1,cause,0x00590AB2);
            }
            break;
          default:
            NOT_PORTED_VALUE("SETSTAT's ability-strength arm for selector %d",sel);
        }
      }
      break;
    }
    case 67:  // $0058EEB9, coldimmunity, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),coldimmunity,1,cause,0x0058EEE6);
        else PUT(base_unit(g,u),coldimmunity,0,cause,0x0058EF17);
      }else{
        if(flag)PUT(calc_unit(g,u),coldimmunity,1,cause,0x0058EF4E);
        else PUT(calc_unit(g,u),coldimmunity,0,cause,0x0058EF7F);
      }
      break;
    case 69:  // $0058F3DD, mp, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),mp,v,cause,0x0058F420);
      else PUT(calc_unit(g,u),mp,v,cause,0x0058F46D);
      break;
    case 70:  // $0058F47A, maxmp, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),maxmp,v,cause,0x0058F4BD);
      else PUT(calc_unit(g,u),maxmp,v,cause,0x0058F50A);
      break;
    case 77:  // $0058F923, Fantastic, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),Fantastic,1,cause,0x0058F950);
        else PUT(base_unit(g,u),Fantastic,0,cause,0x0058F981);
      }else{
        if(flag)PUT(calc_unit(g,u),Fantastic,1,cause,0x0058F9B8);
        else PUT(calc_unit(g,u),Fantastic,0,cause,0x0058F9E9);
      }
      break;
    case 79:  // $0058FA79, Sailing, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),Sailing,1,cause,0x0058FAA6);
        else PUT(base_unit(g,u),Sailing,0,cause,0x0058FAD7);
      }else{
        if(flag)PUT(calc_unit(g,u),Sailing,1,cause,0x0058FB0E);
        else PUT(calc_unit(g,u),Sailing,0,cause,0x0058FB3F);
      }
      break;
    case 85:  // $0058FE57, stealth, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),stealth,1,cause,0x0058FE84);
        else PUT(base_unit(g,u),stealth,0,cause,0x0058FEB5);
      }else{
        if(flag)PUT(calc_unit(g,u),stealth,1,cause,0x0058FEEC);
        else PUT(calc_unit(g,u),stealth,0,cause,0x0058FF1D);
      }
      break;
    case 86:  // $0058FF2A, healer, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),healer,1,cause,0x0058FF57);
        else PUT(base_unit(g,u),healer,0,cause,0x0058FF88);
      }else{
        if(flag)PUT(calc_unit(g,u),healer,1,cause,0x0058FFBF);
        else PUT(calc_unit(g,u),healer,0,cause,0x0058FFF0);
      }
      break;
    case 87:  // $0058FFFD, nohealing, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),nohealing,1,cause,0x0059002A);
        else PUT(base_unit(g,u),nohealing,0,cause,0x0059005B);
      }else{
        if(flag)PUT(calc_unit(g,u),nohealing,1,cause,0x00590092);
        else PUT(calc_unit(g,u),nohealing,0,cause,0x005900C3);
      }
      break;
    case 89:  // $00590139, LargeShield, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),LargeShield,1,cause,0x00590166);
        else PUT(base_unit(g,u),LargeShield,0,cause,0x00590197);
      }else{
        if(flag)PUT(calc_unit(g,u),LargeShield,1,cause,0x005901CE);
        else PUT(calc_unit(g,u),LargeShield,0,cause,0x005901FF);
      }
      break;
    case 91:  // $005902A9, goldhp, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),goldhp,v,cause,0x005902EC);
      else PUT(calc_unit(g,u),goldhp,v,cause,0x00590339);
      break;
    case 94:  // $00590470, Spellability, SmallInt
      SMALLINT_CHECK();
      if(base)PUT(base_unit(g,u),Spellability,v,cause,0x005904B3);
      else PUT(calc_unit(g,u),Spellability,v,cause,0x00590500);
      break;
    case 95:  // $0059050D, maxcharges, ShortInt
      if(v<-128||v>127)HALT("SETSTAT: the value fails its ShortInt range check.");
      if(base)PUT(base_unit(g,u),maxcharges,v,cause,0x0059054D);
      else PUT(calc_unit(g,u),maxcharges,v,cause,0x00590596);
      break;
    case 97:  // $00590637, wallcrusher, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),wallcrusher,1,cause,0x00590664);
        else PUT(base_unit(g,u),wallcrusher,0,cause,0x00590695);
      }else{
        if(flag)PUT(calc_unit(g,u),wallcrusher,1,cause,0x005906CC);
        else PUT(calc_unit(g,u),wallcrusher,0,cause,0x005906FD);
      }
      break;
    case 98:  // $0059070A, Planeshifting, Boolean
      if(base){
        if(flag)PUT(base_unit(g,u),Planeshifting,1,cause,0x00590737);
        else PUT(base_unit(g,u),Planeshifting,0,cause,0x00590768);
      }else{
        if(flag)PUT(calc_unit(g,u),Planeshifting,1,cause,0x0059079F);
        else PUT(calc_unit(g,u),Planeshifting,0,cause,0x005907D0);
      }
      break;
    default:
      // Entries 100..119 write `custom[sel − 99]`, all 32 bits of v (F925.1's SETSTAT table,
      // $00590AC7).
      if(sel>=100){
        if(base)PUT_AT(base_unit(g,u),custom,sel-100,v,cause,0x00590B0D);
        else PUT_AT(calc_unit(g,u),custom,sel-100,v,cause,0x00590B59);
        break;
      }
      NOT_PORTED_VALUE("SETSTAT's arm for selector %d",sel);
  }
  #undef SHORTINT_CHECK
  #undef SMALLINT_CHECK
}

// APPLYCHAOSCHANNEL u.
static void Run_APPLYCHAOSCHANNEL(CasterEngineState *g,int64_t u){
  (void)g;(void)u;
  NOT_PORTED("the script statement APPLYCHAOSCHANNEL");
}
