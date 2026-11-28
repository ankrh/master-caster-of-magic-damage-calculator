// The click: card A's unit attacks card B's, from the two cards' prepared engine states. The battle
// is card A's state with card B's unit, each unit as its own preparation left it (CLAUDE.md,
// *Architecture*: each unit is prepared from its own card and the fixed settings), on a pair of
// squares at the click's distance (*Rulings*, City positions). Its admission is the human click's
// (`F521.evidence.md`): `CheckCombatEnd`, the selection's `UnitCombatMovesLeft` test, then
// `HumanAttackType`'s choice of
// `PerformRangedAttack` or `PerformMeleeAttack`, held to the Ranged attack control. The admitted
// routine is the plan: each of its `ApplyAttack` calls and Wall of Fire's `ApplyDamageSpell` is one
// step over the frontier's rows (`Combat.PerformAttacks.pas`; `Reference docs/Modern solver
// design.md`, §1), and the plan's run leaves the frontier's current bank holding the joint
// distribution of both sides' records as the routine leaves them before its closing
// `RecalculateUnits` (:123, :330).
// Part of the engine module; included by native/caster/engine.c, not compiled alone.

// The two cards' prepared engine states (native_prepare_unit), and the battle the plan is made
// from. Each side's is a copy of the state its preparation left (native_click_keep, into
// click_kept) or a state in the input region (native_click_keep_input), which nothing writes
// while it is kept. `click_input_tag` names the state's contents for the closing recalculations
// made from it (closing_hp, native/caster/terminal.c): a copy's serial, or the input region's
// reservation (input_reservation, native/common/boundary.c).
static CasterEngineState click_kept[2];
static const CasterEngineState *click_input[2]={&click_kept[0],&click_kept[1]};
static uint32_t click_input_tag[2],click_kept_serial;
static CasterEngineState click_state;
// `CGBlur`, the combat global `ApplyAttack` reads for Blur (`Combat.ApplyAttack.pas`, const section).
#define CG_BLUR 3

// What the click is: no plan yet, a refused click, or an admitted one.
enum { CLICK_NONE = 0, CLICK_REFUSED = 1, CLICK_ADMITTED = 2 };
// The step kinds. Each is one call of the routine over the rows: Wall of Fire's `ApplyDamageSpell`
// dealt at once (CSTEP_SPELL); an `ApplyAttack` dealt at once (CSTEP_CALL), or as a ranged volley,
// gated on and spending the attacker's ammunition (CSTEP_VOLLEY); the melee `dam`, dealt at once
// where the First Strike gate passes and else held (CSTEP_MELEE); the Haste repeat `dam3`, held
// (CSTEP_HASTE); and the counterattack `dam2`, after which the exchange's three deals are made
// (CSTEP_COUNTER).
enum { CSTEP_SPELL, CSTEP_CALL, CSTEP_VOLLEY, CSTEP_MELEE, CSTEP_HASTE, CSTEP_COUNTER };
typedef struct {
  int kind;
  int as,ts;                  // the attacking and the target side: 0 card A's, 1 card B's
  int one_figure;             // `figs` is the literal 1 (Doom Gaze), not LivingFigures(au)
  ApplyAttackCall call;
  DamageSpellCall spell;      // CSTEP_SPELL's `DamageSpell`, or the call's Immolation
  int amplifier[2];           // CSTEP_SPELL: side s's unit amplifies unless `dead`
  int first_strike;           // CSTEP_MELEE: the gate's record terms pass
  int haste;                  // CSTEP_COUNTER: `j > 1`, so `dam3` is dealt
  int held;                   // CSTEP_MELEE, CSTEP_HASTE, CSTEP_COUNTER: the exchange holds `dam`
                              // and `dam3` (click_exchange_held)
  int repeat;                 // its place among the Haste repeats of its call: 0 or 1
} CasterStep;
// CLICK_MAX_STEPS, the plan's step cap, is CASTER_NATIVE_CARD_INDEX's (Calculator/caster_abi.js),
// which sizes the card's records by it.
typedef struct {
  int32_t status;             // CLICK_*
  int32_t ranged;             // the routine is PerformRangedAttack
  int64_t refusal_site;       // a refused click's engine test, as its address
  int32_t seed[2][SIDE_WORDS];
  int32_t step_count;
  CasterStep step[CLICK_MAX_STEPS];
} CasterClickPlan;
static CasterClickPlan click_plan;

// --- The click's engine tests ---

// `inferred_InsideWallCoordinates(x, y)` ($005B3ECC..$005B3EFC) and `@Combat@Insidewalls(u)`
// ($005B3F00..$005B3F5A, `Combat.AttackAndWallHelpers.pas`): the 4x4 of 6 <= x <= 9, 10 <= y <= 13.
static int InsideWallCoordinates(int64_t x,int64_t y){
  return x>=6&&x<=9&&y>=10&&y<=13;                              // $005B3ED8..$005B3EF0
}
static int Insidewalls(CasterEngineState *g,int64_t u){
  const Rec_BaseUnits *b=base_unit(g,u);
  return InsideWallCoordinates(b->cox,b->coy);                  // $005B3F3E..$005B3F4D
}
// `@Combat@CrushWall(u)` ($005B32BC..$005B3338): a Wall Crusher of a player other than the
// combat's defender.
static int CrushWall(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  return c->wallcrusher&&c->owner!=g->Vars.Defender;           // $005B32ED, $005B3329
}
// `@Combat@HasWallOfFire`, `HasWallOfDarkness` and `HasFlyingCity` are defined with the combat
// start (native/caster/combat_start.c).
// `@Units@HasTeleMerge(u)` ($005952DC..$00595352, `Combat.CallClosureHelpers.pas`): the calculated
// record's Teleporting or Merging.
static int HasTeleMerge(CasterEngineState *g,int64_t u){
  const Rec_Units *c=calc_unit(g,u);
  return c->teleporting||c->merging;
}

// `@Combat@CheckCombatEnd` ($005BB800..$005BB9DC, F459.8.evidence.md T1), as `@Ui@CombatUI` tests
// it before the click ($006D38C4): whether a side has no unit in combat and not `dead`, a unit of
// `confusioneffect` 2 counted on both. Its `Combatend` calls are not made: the click is refused.
static int CheckCombatEnd(CasterEngineState *g){
  int64_t au=0,deu=0;
  for(int64_t i=1;i<=g->GD.Maxunits;i++){
    const Rec_BaseUnits *b=base_unit(g,i);
    if(!b->incombat||b->dead)continue;                          // $005BB855, $005BB887
    if(b->confusioneffect==2){au++;deu++;}                      // $005BB8B9..$005BB8CE
    else if(calc_unit(g,i)->owner==g->Vars.Attacker)au++;       // $005BB90D, $005BB911
    else deu++;                                                 // $005BB91E
  }
  return au==0||deu==0;                                         // $005BB935, $005BB96F, $005BB9A3
}

// `@Castercore@UnitCombatMovesLeft(u)` ($0064833C..$0064837B, F857.1.evidence.md): the persistent
// record's `combatmovesleft`, sign-extended ($00648369).
static int64_t UnitCombatMovesLeft(CasterEngineState *g,int64_t u){
  return base_unit(g,u)->combatmovesleft;
}

// `@Combat@Meleeattackvalid(u, u2)` ($005BB300..$005BB5A9, F521.evidence.md): every test runs, and
// each failure clears the result; `*site` is the first failing test's address.
static int Meleeattackvalid(CasterEngineState *g,int64_t u,int64_t u2,int64_t *site){
  const Rec_Units *a=calc_unit(g,u),*d=calc_unit(g,u2);
  int result=1;
  *site=0;
  #define MELEE_FAILS(address) do{if(result)*site=(address);result=0;}while(0)
  if(a->owner==d->owner)MELEE_FAILS(0x005BB360);
  if(CombatDistanceUnit(g,u,u2)-1>0)MELEE_FAILS(0x005BB373);
  if(d->flying&&!canattackflier(g,u))MELEE_FAILS(0x005BB3B0);
  if(!a->flying&&!a->noncorporeal&&!a->merging&&!a->teleporting&&!CrushWall(g,u)&&
     Insidewalls(g,u2)&&!Insidewalls(g,u)&&HasWall(g)){         // $005BB3E1..$005BB4BC
    const Rec_BaseUnits *db=base_unit(g,u2);
    int64_t wp=ctws(db->cox,db->coy);                           // $005BB518
    if(wp!=2&&wp>0&&g->CD.Wallstate[wp-1]==1)MELEE_FAILS(0x005BB541);
  }
  if(Insidewalls(g,u2)&&!Insidewalls(g,u)&&HasFlyingCity(g)&&!a->flying)  // $005BB552..$005BB56E
    MELEE_FAILS(0x005BB594);
  #undef MELEE_FAILS
  return result;
}

// `@Combat@Rangedattackvalid(u, u2)` ($005BB5AC..$005BB737, F521.evidence.md): every test runs,
// and each failure clears the result; `*site` is the first failing test's address. It has no
// distance test.
static int Rangedattackvalid(CasterEngineState *g,int64_t u,int64_t u2,int64_t *site){
  const Rec_Units *a=calc_unit(g,u),*d=calc_unit(g,u2);
  int result=1;
  *site=0;
  #define RANGED_FAILS(address) do{if(result)*site=(address);result=0;}while(0)
  if(a->owner==d->owner)RANGED_FAILS(0x005BB60C);
  if(a->rangedtype<=0)RANGED_FAILS(0x005BB63D);
  if(a->ammo<=0)RANGED_FAILS(0x005BB66F);
  if(d->invisible&&!a->illusionimmunity)RANGED_FAILS(0x005BB6CF);
  if(Insidewalls(g,u2)&&!Insidewalls(g,u)&&HasWallOfDarkness(g)&&!a->illusionimmunity)
    RANGED_FAILS(0x005BB722);                                   // $005BB6E0..$005BB72A
  #undef RANGED_FAILS
  return result;
}

// --- The battle ---

// Whether the `n` bytes at `a` and `b` are the same.
static int bytes_same(const void *a,const void *b,uint32_t n){
  const uint8_t *x=a,*y=b;
  for(uint32_t i=0;i<n;i++)if(x[i]!=y[i])return 0;
  return 1;
}

// Keeps the engine state the last preparation left (prep_state) as card `side`'s, 0 for A and 1
// for B.
__attribute__((export_name("native_click_keep")))
void native_click_keep(int32_t side){
  if(side<0||side>1)HALT("native_click_keep: no card of that side.");
  if(!++click_kept_serial)HALT("native_click_keep: the kept copies' serials are spent.");
  click_kept[side]=prep_state;
  click_input[side]=&click_kept[side];
  click_input_tag[side]=click_kept_serial;
}
// Keeps the engine state at `pointer` in the input region (native_input_reserve), which an earlier
// preparation left and the matrix's loader placed there (casterNativeMatrixLoad,
// Calculator/caster_card.js), as card `side`'s, in place.
__attribute__((export_name("native_click_keep_input")))
void native_click_keep_input(int32_t side,int32_t pointer){
  if(side<0||side>1)HALT("native_click_keep_input: no card of that side.");
  const CasterEngineState *state=native_input_at(pointer,sizeof(CasterEngineState));
  if(!state||((uint32_t)pointer&(_Alignof(CasterEngineState)-1)))
    HALT("native_click_keep_input: no engine state at that pointer.");
  if(!input_reservation)HALT("native_click_keep_input: the input reservations' count wrapped.");
  click_input[side]=state;
  click_input_tag[side]=input_reservation;
}

// The combat enchantments of the battle (`CD.CombatEnchantments`): each entry as both
// preparations left it, or, where one left it 0, the other's. Each preparation runs its own card's
// requests and the marked globals (native/caster/requests.c), so a side's combat global that one
// card's request cast is absent from the other card's preparation; its reads do not depend on it:
// a unit reads its own side's entries for its army's enchantments and the other side's for the
// curses on it, both of which its own card states, and Darkness and Warp Reality, the entries it
// reads on both sides, are globals both preparations cast. Two different nonzero entries halt.
static void click_combat_enchantments(CasterEngineState *g,const CasterEngineState *b){
  for(int k=0;k<(int)(sizeof g->CD.CombatEnchantments/sizeof g->CD.CombatEnchantments[0]);k++){
    const int32_t x=g->CD.CombatEnchantments[k],y=b->CD.CombatEnchantments[k];
    if(x==y||y==0)continue;
    if(x!=0)HALT("click_battle: the two preparations store a combat enchantment differently.");
    g->CD.CombatEnchantments[k]=y;
  }
}

// The battle of the kept states: card A's, with card B's unit, unit 2, from card B's. The combat
// records the click reads beside the units' (the wall state, the moving side, the combat square
// and its players, and the combat city) are card A's, and a battle whose two preparations state
// them differently halts; its combat enchantments are both preparations'
// (click_combat_enchantments). What each preparation builds from its own unit alone, each side's
// sight and the aura table, no routine of the click reads. The units' squares are the click's
// (click_squares).
static void click_battle(void){
  const CasterEngineState *a=click_input[0],*b=click_input[1];
  if(a->GD.Maxunits!=1||b->GD.Maxunits!=2)
    HALT("click_battle: the kept states are not card a's and card b's preparations.");
  if(!bytes_same(a->CD.Wallstate,b->CD.Wallstate,sizeof a->CD.Wallstate)
     ||a->CD.attackerturn!=b->CD.attackerturn||a->Vars.Attacker!=b->Vars.Attacker
     ||a->Vars.Defender!=b->Vars.Defender||a->Vars.CombatX!=b->Vars.CombatX
     ||a->Vars.CombatY!=b->Vars.CombatY||a->Vars.CombatPlane!=b->Vars.CombatPlane
     ||!bytes_same(&a->Cities[1],&b->Cities[1],sizeof a->Cities[1]))
    HALT("click_battle: the two preparations state the combat differently.");
  click_state=*a;
  CasterEngineState *g=&click_state;
  click_combat_enchantments(g,b);
  g->BaseUnits[1]=b->BaseUnits[1];
  g->Units[1]=b->Units[1];
  g->GD.Maxunits=2;
}

// The refusals the Rulings and deviations make, at no engine test: their sites, below every
// address (CASTER_CLICK_REFUSALS, Calculator/caster_card.js).
enum { CLICK_SITE_SAILING_CITY = 1, CLICK_SITE_CITY_POSITIONS = 2 };

// The units' squares at the click's distance `distance` (CLAUDE.md, *Rulings*: City positions),
// stated on the battle `g`, where the click's admission `ranged` states the kind of attack the
// Ranged attack control states (click_make_plan): whether a pair is stated, else the refusal is
// in click_plan. A melee click's distance is 1, and a ranged click's is the Ranged attack
// distance, 3 to 9 (casterClickDistance, Calculator/caster_card.js): beyond 9 no square of the
// combat map is established, and a ranged distance below `RangedPenalty`'s start,
// VAR_RANGEDPENALTYSTARTS, states every distance from 1 up to it: at those distances a ranged
// click reads the squares only by their kinds (`Rangedattackvalid`, which has no distance test,
// and `click_combat`'s wall, whose every segment holds the City walls state) and its
// `RangedPenalty` is 0, and `Meleeattackvalid`'s adjacency changes only which refusal a
// ranged click without `Rangedattackvalid` meets, which is its ranged site either way. With
// no city, card B's unit keeps the square the combat start gave it (CombatUnitStartingPosition's
// first square of its side, (9, 12) for the defender and (15, 12) for the attacker) and card A's
// stands `distance` squares from it in x: no click test reads the squares but their distance. With
// a city, the pairs of squares of the two cards' City positions' kinds at each distance it states,
// nearest first, as Chebyshev distance (`CombatDistanceUnit`), are tried in turn, card B's
// square by rows and then columns and, for each, card A's likewise: the first pair on which
// `Rangedattackvalid` (a ranged click) or `Meleeattackvalid` (a melee one) admits the click; else
// the pair whose tests then name the refusal, the first on which the intact wall does not stand
// between the units (the one test of either routine that reads the squares beyond their kinds,
// `Meleeattackvalid`'s at $005BB541), else the first; where there is no pair, the click is
// refused. Each trial square is set on a copy of the battle, which no record keeps; the chosen
// pair is stated on the battle.
static int click_squares(CasterEngineState *g,int32_t ranged,int64_t distance){
  const int64_t below=VAR_RANGEDPENALTYSTARTS-1;
  if(ranged?distance<below||distance>9:distance!=1)
    HALT("click_squares: the click states a distance the Ranged attack distance does not offer.");
  int64_t ax=0,ay=0,bx=0,by=0;
  if(cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY)<=0){
    bx=base_unit(g,2)->cox;by=base_unit(g,2)->coy;
    ax=bx+distance;ay=by;
  }else{
    const int pa=click_input[0]->city_position[0],pb=click_input[1]->city_position[1];
    static CasterEngineState trial;
    trial=*g;
    Rec_BaseUnits *ta=&trial.BaseUnits[0],*tb=&trial.BaseUnits[1];
    int found=0,admitted=0,walled=0;
    for(int64_t d=distance==below?1:distance;d<=distance&&!admitted;d++)
    for(int64_t y=1;y<=29&&!admitted;y++)for(int64_t x=1;x<=29&&!admitted;x++){
      if(!city_position_square(pb,x,y))continue;
      for(int64_t y2=y-d;y2<=y+d&&!admitted;y2++)
        for(int64_t x2=x-d;x2<=x+d&&!admitted;x2++){
          if(x2<1||x2>29||y2<1||y2>29||!city_position_square(pa,x2,y2))continue;
          const int64_t dx=x2>x?x2-x:x-x2,dy=y2>y?y2-y:y-y2;
          if((dx>dy?dx:dy)!=d)continue;
          tb->cox=(int32_t)x;tb->coy=(int32_t)y;ta->cox=(int32_t)x2;ta->coy=(int32_t)y2;
          int64_t site;
          admitted=ranged?Rangedattackvalid(&trial,1,2,&site):Meleeattackvalid(&trial,1,2,&site);
          if(!found||admitted||(walled&&site!=0x005BB541)){
            ax=x2;ay=y2;bx=x;by=y;
            walled=site==0x005BB541;
          }
          found=1;
        }
    }
    if(!found){
      click_plan.status=CLICK_REFUSED;click_plan.refusal_site=CLICK_SITE_CITY_POSITIONS;
      return 0;
    }
  }
  PUT_STATED(base_unit(g,2),cox,bx,CAUSE_RULING,"ruling:the units stand at the click's distance");
  PUT_STATED(base_unit(g,2),coy,by,CAUSE_RULING,"ruling:the units stand at the click's distance");
  PUT_STATED(base_unit(g,1),cox,ax,CAUSE_RULING,"ruling:the units stand at the click's distance");
  PUT_STATED(base_unit(g,1),coy,ay,CAUSE_RULING,"ruling:the units stand at the click's distance");
  return 1;
}

// The combat state an `ApplyAttack(au, du, ...)` call reads beside the records ($005B1B23,
// $005B27A7..$005B2828, $005B2F26..$005B2F55).
static ApplyAttackCombat click_combat(CasterEngineState *g,int64_t au,int64_t du){
  ApplyAttackCombat combat={0};
  combat.ranged_penalty=RangedPenalty(g,au,du);
  combat.wall=HasWall(g)&&Insidewalls(g,du)&&!Insidewalls(g,au);
  if(combat.wall)combat.wall_state=GetWallState(g,base_unit(g,du)->cox,base_unit(g,du)->coy);
  combat.blur=CombatEnchantment(g,CGADEnemy(g),CG_BLUR);
  return combat;
}

// Appends a step of kind `kind` with `au` attacking `du` with attack type `at`. The trace tags the
// calls that fix it with its index (TRACE_SLOT).
static CasterStep *click_step(CasterEngineState *g,int kind,int64_t au,int64_t du,int64_t at,
                              int counter){
  if(click_plan.step_count>=CLICK_MAX_STEPS)HALT("click_step: the plan's steps overrun.");
  trace_tag(TRACE_SLOT,click_plan.step_count,0);
  CasterStep *s=&click_plan.step[click_plan.step_count++];
  *s=(CasterStep){.kind=kind,.as=(int)au-1,.ts=(int)du-1,.repeat=kind==CSTEP_HASTE};
  if(s>click_plan.step&&s[-1].kind==kind&&s[-1].as==s->as&&kind!=CSTEP_SPELL&&
     s[-1].call.at==at)s->repeat=s[-1].repeat+1;
  if(kind==CSTEP_SPELL)return s;
  ApplyAttackCombat combat=click_combat(g,au,du);
  ApplyAttack_call(g,au,du,at,counter,0,&combat,&s->call);
  // Immolation's `DamageSpell(du, SImmolation, SpellTable[SImmolation].Attack)` ($005B2527).
  if(s->call.immolation)DamageSpell(g,du,S_IMMOLATION,VAR_SPELLTABLE_ATTACK[S_IMMOLATION],&s->spell);
  return s;
}

// `@Combat@AmplifiedDamage(u, sp)` ($005BEB28..$005BEC6F, `Combat.AmplifiedDamage.R5.2m.evidence.md`)
// in combat: a unit not `dead`, in combat, an Amplifier, of an owner other than u's. Each side's
// unit's record terms, into `amplifier`; its `dead` is the row's.
static void AmplifiedDamage_terms(CasterEngineState *g,int64_t u,int amplifier[2]){
  for(int64_t i=1;i<=2;i++)
    amplifier[i-1]=base_unit(g,i)->incombat&&calc_unit(g,i)->amplifier&&
      calc_unit(g,i)->owner!=calc_unit(g,u)->owner;             // $005BEB67..$005BEC4A
}

// `@Combat@PerformRangedAttack(au, du)` ($005B3338..$005B35A2): `j` volleys, Haste's 2. Its
// `CrushWall`/`destroywall` changes a city's wall, which no click reads (CLAUDE.md, *Deliberate
// deviations*: Wall Crusher is not applied to the city-wall defense bonus).
static void PerformRangedAttack_plan(CasterEngineState *g,int64_t au,int64_t du){
  int64_t j=calc_unit(g,au)->EnchantmentFlags[ENC_HASTE-1]?2:1; // $005B33AF..$005B33E2
  for(int64_t i=0;i<j;i++)click_step(g,CSTEP_VOLLEY,au,du,AT_RANGED,0);  // $005B3435..$005B34BF
}

// Whether the exchange must hold `dam` and `dam3` until the counterattack's call has run: where that
// call can write B's record, by Life Steal's `Combatheal(au, i, True, False)` ($005B2D3D) or Blood
// Sucker's ($005B3290). Where it cannot, the deals of `dam` and `dam3` to B commute with every step
// between them and the counterattack's deal of `dam2` to A, which writes only A's record, so they
// are made at once; the exchange's reads of B, which see none of them, read the row extension's
// `read_total`, B's `Totaldamage` before them, the one word of B's record the exchange's calls read
// (TopFigureDamage and LivingFigures, native/caster/frontier_state.c).
static int click_exchange_held(const ApplyAttackCall *counter){
  return !counter->exits&&((counter->lifesteal&&!counter->simul)||counter->bloodsucker);
}

// The exchange's card record (native/caster/card_sink.c): one record for `dam`, `dam3` and `dam2`,
// which the routine computes before it deals any of them ($005B3B4B..$005B3BEE), except that the
// melee `dam` of a step whose First Strike record terms pass keeps its own record. Whether step `s`
// books its result on B into the exchange's record rather than its own (the melee `dam` outside
// First Strike, and the Haste repeat `dam3`), and whether it is the first step of that record.
static int click_exchange_books_b(const CasterStep *s){
  return (s->kind==CSTEP_MELEE&&!s->first_strike)||s->kind==CSTEP_HASTE;
}
static int click_exchange_opens(const CasterStep *s){
  if(s->kind==CSTEP_MELEE)return !s->first_strike;
  return (s->kind==CSTEP_HASTE||s->kind==CSTEP_COUNTER)&&s[-1].kind==CSTEP_MELEE&&
    s[-1].first_strike;
}

// `@Combat@PerformMeleeAttack(au, du)` ($005B35A4..$005B3ECB): Wall of Fire, the gazes, breaths and
// thrown attack dealt call by call, then the exchange. Its `CrushWall`/`destroywall` is as the
// ranged routine's.
static void PerformMeleeAttack_plan(CasterEngineState *g,int64_t au,int64_t du){
  const Rec_Units *a=calc_unit(g,au),*d=calc_unit(g,du);
  const Rec_BaseUnits *ab=base_unit(g,au),*db=base_unit(g,du);
  if(InsideWallCoordinates(db->cox,db->coy)&&!InsideWallCoordinates(ab->cox,ab->coy)&&
     HasWallOfFire(g)&&a->owner!=g->Vars.Defender){             // $005B3619..$005B36C2
    // `FirewallEffect(au)` ($005C1C48..$005C1CA5): `ApplyDamageSpell(au, SWallofFire,
    // SpellTable[SWallofFire].Attack)` unless the unit teleports, merges or flies.
    if(!HasTeleMerge(g,au)&&!a->flying){
      CasterStep *s=click_step(g,CSTEP_SPELL,du,au,0,0);
      DamageSpell(g,au,S_WALL_OF_FIRE,VAR_SPELLTABLE_ATTACK[S_WALL_OF_FIRE],&s->spell);
      AmplifiedDamage_terms(g,au,s->amplifier);
    }
  }
  int64_t j=a->EnchantmentFlags[ENC_HASTE-1]?2:1;              // $005B3757..$005B3772
  if(a->stoninggaze!=100)for(int64_t i=0;i<j;i++)click_step(g,CSTEP_CALL,au,du,AT_STONINGGAZE,0);
  if(a->deathgaze!=100)for(int64_t i=0;i<j;i++)click_step(g,CSTEP_CALL,au,du,AT_DEATHGAZE,0);
  if(a->doomgaze>0)for(int64_t i=0;i<j;i++)click_step(g,CSTEP_CALL,au,du,AT_DOOMGAZE,0)->one_figure=1;
  if(d->stoninggaze!=100)click_step(g,CSTEP_CALL,du,au,AT_STONINGGAZE,0);  // $005B38A5
  if(d->deathgaze!=100)click_step(g,CSTEP_CALL,du,au,AT_DEATHGAZE,0);      // $005B3908
  if(d->doomgaze>0)click_step(g,CSTEP_CALL,du,au,AT_DOOMGAZE,0)->one_figure=1;  // $005B396B
  if(a->lightningbreath>0)for(int64_t i=0;i<j;i++)click_step(g,CSTEP_CALL,au,du,AT_LIGHTNINGBREATH,0);
  if(a->firebreath>0)for(int64_t i=0;i<j;i++)click_step(g,CSTEP_CALL,au,du,AT_FIREBREATH,0);
  if(a->thrown>0)for(int64_t i=0;i<j;i++)click_step(g,CSTEP_CALL,au,du,AT_THROWN,0);
  // First Strike's record terms ($005B3AAA, $005B3ADC); its HP term is the row's ($005B3B00).
  click_step(g,CSTEP_MELEE,au,du,AT_MELEE,0)->first_strike=a->firststrike&&!d->negatefirststrike;
  if(j>1)click_step(g,CSTEP_HASTE,au,du,AT_MELEE,0);            // $005B3B72..$005B3B8B
  CasterStep *counter=click_step(g,CSTEP_COUNTER,du,au,AT_MELEE,1);  // $005B3B93..$005B3BEE
  counter->haste=j>1;
  int held=click_exchange_held(&counter->call);
  for(int k=click_plan.step_count-(j>1?3:2);k<click_plan.step_count;k++)click_plan.step[k].held=held;
}

// The click of the battle at `distance`, with the Ranged attack control `ranged`: its admission,
// and for an admitted click its plan, into click_plan.
static void click_make_plan(int32_t ranged,int64_t distance){
  click_plan=(CasterClickPlan){.status=CLICK_NONE};
  click_battle();
  CasterEngineState *g=&click_state;
  for(int side=0;side<2;side++){
    row_side_load(g,side,side+1,VAR_DEBUGGOD,VAR_CCIRRECOVERABLE);
    row_load(g,side+1,click_plan.seed[side]);
  }
  // A unit whose card states Sailing, its base record's, in a city battle refuses the matchup
  // (CLAUDE.md, *Deliberate deviations*: Sailing with a stated city); the Sailing a script grants
  // only in the calculated record does not.
  if(cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY)>0
     &&(base_unit(g,1)->Sailing||base_unit(g,2)->Sailing)){
    click_plan.status=CLICK_REFUSED;click_plan.refusal_site=CLICK_SITE_SAILING_CITY;
    return;
  }
  if(CheckCombatEnd(g)){                                        // $006D38C4..$006D38CB
    click_plan.status=CLICK_REFUSED;click_plan.refusal_site=0x006D38C4;
    return;
  }
  // `@Ui@CombatUI`'s selection of the clicking unit (F521.evidence.md): a click selects card A's
  // unit only while `UnitCombatMovesLeft` is above 0 ($006D3A22..$006D3A29), and a selected unit
  // with none is replaced by `Autoselectnextcombatunit` ($006D392F..$006D393D), so without moves
  // left no unit is selected and arm B makes no attack ($006D3AA2). `CombatEndTurn`'s reset leaves
  // none to a unit webbed, in Black Sleep, combat Stasis, Buried or Frozen, or of
  // `confusioneffect` 1 ($005BC0F0..$005BC398, F857.1.evidence.md).
  if(UnitCombatMovesLeft(g,1)<=0){                              // $006D3A22, $006D3A29
    click_plan.status=CLICK_REFUSED;click_plan.refusal_site=0x006D3A22;
    return;
  }
  if(!click_squares(g,ranged,distance))return;
  // `@Ui@HumanAttackType(ua, ud)` ($006D20AC..$006D2110): the control states Shift up where
  // ticked (CLAUDE.md, *Rulings*). Shift down skips the ranged test.
  int64_t ranged_site=0,melee_site;
  int rp=ranged?Rangedattackvalid(g,1,2,&ranged_site):0;       // $006D20BA..$006D20D0
  int mp=Meleeattackvalid(g,1,2,&melee_site);                   // $006D20DE
  if(!rp&&!mp){                                                 // `Rederror` ($006D27F4)
    click_plan.status=CLICK_REFUSED;click_plan.refusal_site=ranged?ranged_site:melee_site;
    return;
  }
  if(ranged&&!rp){                                              // the click would be melee
    click_plan.status=CLICK_REFUSED;click_plan.refusal_site=ranged_site;
    return;
  }
  click_plan.status=CLICK_ADMITTED;
  click_plan.ranged=rp;
  if(rp)PerformRangedAttack_plan(g,1,2);                        // $006D27C5..$006D27D0
  else PerformMeleeAttack_plan(g,1,2);                          // $006D27E2..$006D27ED
}

// --- The plan's run ---

// The card sink's part of the plan's run (native/caster/card_sink.c): a step's records opened and
// closed, a row readied, and a call's result booked on its target.
static SolveStatus card_step_open(const CasterStep *s);
static SolveStatus card_step_close(const CasterStep *s);
static SolveStatus card_row_begin(const FrontierRow *row,int as);
static SolveStatus card_book(int target,int64_t damage,int64_t entry,double p);

// The means' fold of a final record pair (native/caster/terminal.c): `next`, made from the current
// bank's row `row` with probability `p` by the plan's last step, weighed into each side's mean.
static SolveStatus click_fold(const FrontierRow *row,const FrontierRow *next,double p);

// Keeps `next`, made from the current bank's row `row` with probability `p`, in bank `dst`: on the
// means' run with the row's probability times `p`, and on the card's with the row's histories
// weighted by `p`, side `healer`'s (unless negative) shifted by the `raw` drain and the `healed` HP
// its heals made. A negative `dst` is the means' run of the plan's last step, whose records are
// final: `next` is folded into the means (click_fold) and not kept.
static SolveStatus click_keep_heal(int dst,const FrontierRow *row,FrontierRow *next,double p,
                                   int healer,int64_t raw,int64_t healed){
  if(dst<0)return click_fold(row,next,p);
  int32_t kept;
  SolveStatus status=frontier_keep(dst,next,row->mass*p,&kept);
  if(status||!frontier.card)return status;
  int64_t shift[FRONTIER_CARD_HISTORIES]={0};
  if(healer>=0){shift[healer]=raw;shift[2+healer]=healed;}
  return frontier_shift_histories(frontier.current,dst,row,kept,(1u<<FRONTIER_CARD_HISTORIES)-1,
    shift,p);
}
static SolveStatus click_keep(int dst,const FrontierRow *row,FrontierRow *next,double p){
  return click_keep_heal(dst,row,next,p,-1,0,0);
}

// `Dealdamage(u, normal, undead, irrec, False)` of the result `kind` on side `side`'s row words `w`.
static SolveStatus click_deal_words(int side,int64_t *w,const int64_t *kind){
  return Dealdamage(side,w,kind[DAMAGE_normal],kind[DAMAGE_undead],kind[DAMAGE_irrecoverable]);
}
// The same on side `side` of `row`.
static SolveStatus click_deal(FrontierRow *row,int side,const int64_t *kind){
  return click_deal_words(side,row->side[side],kind);
}

// Step `s`'s `ApplyAttack` outcomes on a row whose attacker words are `attacker` and whose target
// words are `target`, with `figs` attacking figures (ApplyAttack_outcomes, with the step's strike
// table), at `*outcomes`, `*count` of them; an outcome's attacker words are read through
// call_outcome_attacker. On the card's run they hold until the next call. On the means' run they
// are kept in kernel.pool for the run, and named by the core's strike cache (scratch.strike_cache)
// under the key of what the call reads of the row: the step, `figs`, the target's front figure
// damage (TopFigureDamage), its LivingFigures where a gaze's kill loop or Immolation's
// `DamageSpell` reads it, and where the call heals (call_heals) the attacker's words `Combatheal`
// reads; `*outcomes` then holds until the pool next grows, and `*outcomes - kernel.pool.at` for
// the run. The card's run tallies each row's call into the card sink, so it keeps none.
// click_call_part makes the part `part` (CALL_*, ApplyAttack_outcomes) of them on the means' run:
// the damage alone is keyed without the attacker's words, and the heals alone without the target's
// where they do not read it. `*entry` is its strike cache entry's index, -1 on the card's run.
static SolveStatus click_call_part(const CasterStep *s,const int64_t *attacker,
  const int64_t *target,int64_t figs,int part,const CallOutcome **outcomes,int32_t *count,
  int32_t *entry){
  const int32_t k=(int32_t)(s-click_plan.step);
  const ApplyAttackCall *c=&s->call;
  SolveStatus status;
  int64_t key[CACHE_KEY_WORDS]={0};
  const int cached=!frontier.card;
  if(cached){
    int64_t top,living=0;
    if(TopFigureDamage(s->ts,target,&top))return SOLVE_NATIVE_GAP;
    if((c->death_gaze||c->stoning_gaze||c->immolation)&&LivingFigures(s->ts,target,&living))
      return SOLVE_NATIVE_GAP;
    key[0]=k;key[1]=figs;key[8]=part;
    if(part!=CALL_HEALS||c->bloodsucker){key[2]=top;key[3]=living;}
    if(call_heals(c)&&part!=CALL_DAMAGE){
      key[4]=attacker[ROW_Totaldamage];key[5]=attacker[ROW_Irrecoverabledamage];
      key[6]=attacker[ROW_Undeaddamage];key[7]=attacker[ROW_bonushp];
    }
    const CacheEntry *kept=cache_find(&scratch.strike_cache,key);
    if(kept){
      *outcomes=kernel.pool.at+kept->start;*count=kept->count;
      *entry=(int32_t)(kept-scratch.strike_cache.entries.at);
      return SOLVE_OK;
    }
  }
  *entry=-1;
  const FrontierOutcome *immolation=0;
  int32_t immolation_count=0;
  if(c->immolation&&figs>0&&(status=DamageSpell_outcomes(&s->spell,s->ts,target,
    &immolation,&immolation_count)))return status;
  if((status=ApplyAttack_outcomes(c,&kernel.table[k],s->as,attacker,s->ts,target,figs,
    immolation,immolation_count,part,outcomes,count)))return status;
  if(!cached)return SOLVE_OK;
  const int32_t start=kernel.pool_count;
  if((status=buffer_fit(kernel.pool,(int64_t)start+*count)))return status;
  for(int32_t n=0;n<*count;n++)kernel.pool.at[start+n]=(*outcomes)[n];
  kernel.pool_count=start+*count;
  *entry=scratch.strike_cache.count;
  if((status=cache_add(&scratch.strike_cache,key,start,*count)))return status;
  *outcomes=kernel.pool.at+start;
  return SOLVE_OK;
}
static SolveStatus click_call_outcomes(const CasterStep *s,const int64_t *attacker,
  const int64_t *target,int64_t figs,const CallOutcome **outcomes,int32_t *count){
  int32_t entry;
  return click_call_part(s,attacker,target,figs,CALL_JOINT,outcomes,count,&entry);
}

// Step `s` on the row `row`, into bank `dst`, or folded into the means where `dst` is negative
// (click_keep_heal).
static SolveStatus click_row(const CasterStep *s,const FrontierRow *row,int dst){
  SolveStatus status;
  const FrontierOutcome *list;
  int32_t count;
  if(frontier.card&&(status=card_row_begin(row,s->as)))return status;
  // The target's remaining HP on entry, where the card's run books the result: as the target's row
  // words stand, with the exchange's held `dam` dealt before the Haste repeat's, which opens the
  // exchange's record after a First Strike step's.
  int64_t entry=0;
  if(frontier.card){
    int64_t entered[SIDE_WORDS];
    for(int i=0;i<SIDE_WORDS;i++)entered[i]=row->side[s->ts][i];
    if(s->kind==CSTEP_HASTE&&s->held&&
       (status=Dealdamage(s->ts,entered,row->ext.held[HELD_dam][DAMAGE_normal],
         row->ext.held[HELD_dam][DAMAGE_undead],row->ext.held[HELD_dam][DAMAGE_irrecoverable])))
      return status;
    if(row_remaining_hp(s->ts,entered,&entry))return SOLVE_NATIVE_GAP;
  }
  if(s->kind==CSTEP_SPELL){
    // `ApplyDamageSpell(u, sp, ov)` ($005C1974..$005C1C45): `DamageSpell`, Amplified Damage's
    // point on the first positive category, then `Dealdamage(u, ..., True)`, whose last
    // parameter it does not read. Wall of Fire takes neither spell-specific block, and in combat
    // no `UnitDies` call.
    if((status=DamageSpell_outcomes(&s->spell,s->ts,row->side[s->ts],&list,&count)))return status;
    int amplified=0;
    for(int side=0;side<2;side++)if(s->amplifier[side]&&!row->side[side][ROW_dead])amplified=1;
    for(int32_t n=0;n<count;n++){
      int64_t kind[FRONTIER_OUTCOME_KINDS];
      for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)kind[k]=list[n].kind[k];
      if(amplified){                                            // $005C19A4..$005C19DB
        if(kind[DAMAGE_normal]>0)kind[DAMAGE_normal]++;
        else if(kind[DAMAGE_irrecoverable]>0)kind[DAMAGE_irrecoverable]++;
        else if(kind[DAMAGE_undead]>0)kind[DAMAGE_undead]++;
      }
      FrontierRow next=*row;
      if((status=click_deal(&next,s->ts,kind))||
        (frontier.card&&(status=card_book(s->ts,outcome_total(kind),entry,list[n].probability)))||
        (status=click_keep(dst,row,&next,list[n].probability)))return status;
    }
    return SOLVE_OK;
  }
  // A volley is made only while the attacker's `BaseUnits.ammo` is positive ($005B342C).
  if(s->kind==CSTEP_VOLLEY&&row->side[s->as][ROW_ammo]<=0){
    FrontierRow next=*row;
    if(frontier.card&&(status=card_book(s->ts,0,entry,1)))return status;
    return click_keep(dst,row,&next,1);
  }
  int64_t figs=1;
  if(!s->one_figure&&LivingFigures(s->as,row->side[s->as],&figs))return SOLVE_NATIVE_GAP;
  // First Strike's gate: `HpPerFigure(du) - TopFigureDamage(du) <= FirstStrikeCap` ($005B3B00).
  int first=0;
  if(s->kind==CSTEP_MELEE&&s->first_strike){
    int64_t top;
    if(TopFigureDamage(s->ts,row->side[s->ts],&top))return SOLVE_NATIVE_GAP;
    first=row_side[s->ts].hp_per_figure-top<=VAR_FIRSTSTRIKECAP;
  }
  // B's record as the exchange reads it, where the exchange deals at once: its `Totaldamage`
  // before the exchange's deals (click_exchange_held).
  int64_t view[SIDE_WORDS];
  const int64_t *attacker=row->side[s->as],*target=row->side[s->ts];
  int viewed=!s->held&&(s->kind==CSTEP_HASTE||s->kind==CSTEP_COUNTER);
  if(viewed){
    int b=s->kind==CSTEP_HASTE?s->ts:s->as;
    for(int i=0;i<SIDE_WORDS;i++)view[i]=row->side[b][i];
    view[ROW_Totaldamage]=row->ext.read_total;
    if(b==s->ts)target=view;
    else attacker=view;
    if(s->kind==CSTEP_COUNTER&&LivingFigures(s->as,view,&figs))return SOLVE_NATIVE_GAP;
  }
  // The counterattack writes none of B's record here (click_exchange_held).
  if(viewed&&s->kind==CSTEP_COUNTER&&call_heals(&s->call))return SOLVE_INVALID_DESCRIPTOR;
  const CallOutcome *outcomes;
  if((status=click_call_outcomes(s,attacker,target,figs,&outcomes,&count)))return status;
  const int64_t healer_before=frontier.card?card_heal_hp(s->as,attacker):0;
  // The exchange's record books on B, at the counterattack's step, the summed results of its calls
  // on B, capped at B's remaining HP on entry to it (click_exchange_books_b), where it has any.
  const int books_b=click_exchange_books_b(s);
  if(frontier.card&&s->kind==CSTEP_COUNTER&&!click_exchange_opens(s)&&
     (status=card_book(s->as,row->ext.card_booked,row->ext.card_entry,1)))return status;
  for(int32_t n=0;n<count;n++){
    const CallOutcome *o=&outcomes[n];
    FrontierRow next=*row;
    int64_t healed=0,after[SIDE_WORDS];
    call_outcome_attacker(&s->call,o,attacker,after);
    if(frontier.card){
      healed=card_heal_hp(s->as,after)-healer_before;
      if(!books_b&&(status=card_book(s->ts,outcome_total(o->kind),entry,o->probability)))
        return status;
    }
    if(!(viewed&&s->kind==CSTEP_COUNTER))for(int i=0;i<SIDE_WORDS;i++)next.side[s->as][i]=after[i];
    switch(s->kind){
      case CSTEP_CALL:                                          // dealt at once
        status=click_deal(&next,s->ts,o->kind);
        break;
      case CSTEP_VOLLEY:                                        // $005B3462, $005B34BF
        status=click_deal(&next,s->ts,o->kind);
        if(!status)next.side[s->as][ROW_ammo]--;
        break;
      case CSTEP_MELEE:
        if(first){                                              // $005B3B32; `dam` := 0
          status=click_deal(&next,s->ts,o->kind);
          next.ext.read_total=next.side[s->ts][ROW_Totaldamage];
        }
        else if(s->held)for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)
          next.ext.held[HELD_dam][k]=o->kind[k];
        else{
          next.ext.read_total=next.side[s->ts][ROW_Totaldamage];
          status=click_deal(&next,s->ts,o->kind);
        }
        if(s->held)next.ext.read_total=0;
        break;
      case CSTEP_HASTE:
        if(s->held)for(int k=0;k<FRONTIER_OUTCOME_KINDS;k++)next.ext.held[HELD_dam3][k]=o->kind[k];
        else status=click_deal(&next,s->ts,o->kind);
        break;
      case CSTEP_COUNTER:
        if(!s->held){                                           // $005B3BD4
          status=click_deal(&next,s->ts,o->kind);
          row_extension_start(&next.ext);
          break;
        }
        // `dam` to B, `dam2` to A, then `dam3` to B ($005B3BC0, $005B3BD4, $005B3BEE), each
        // `Dealdamage` skipping a target already `dead`.
        status=click_deal(&next,s->as,next.ext.held[HELD_dam]);
        if(!status)status=click_deal(&next,s->ts,o->kind);
        if(!status&&s->haste)status=click_deal(&next,s->as,next.ext.held[HELD_dam3]);
        row_extension_start(&next.ext);
        break;
    }
    if(frontier.card&&books_b){
      if(click_exchange_opens(s)){next.ext.card_booked=0;next.ext.card_entry=entry;}
      next.ext.card_booked=card_shown(next.ext.card_booked+outcome_total(o->kind),
        next.ext.card_entry);
    }
    if(status||(status=click_keep_heal(dst,row,&next,o->probability,s->as,o->raw,healed)))
      return status;
  }
  return SOLVE_OK;
}

// Runs step `s` over the current bank's rows into the other, polling the deadline every 32 rows,
// and makes it current once its mass checks.
static SolveStatus click_step_run(const CasterStep *s){
  int src=frontier.current,dst=1-src;
  SolveStatus status=frontier_begin(dst);
  if(status||(frontier.card&&(status=card_step_open(s))))return status;
  for(int n=0;n<frontier.row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return SOLVE_DEADLINE;
    if((status=click_row(s,&frontier.rows[src].at[n],dst)))return status;
  }
  if((status=frontier_finish(dst)))return status;
  return frontier.card?card_step_close(s):SOLVE_OK;
}
// Runs step `s`, the plan's last, over the current bank's rows on the means' run, polling the
// deadline every 32 rows: each record pair it leaves is final, and is folded into the means
// (click_fold) rather than kept.
static SolveStatus click_step_fold(const CasterStep *s){
  int src=frontier.current;
  if(frontier.card)HALT("click_step_fold: the card's run keeps its last step's rows.");
  for(int n=0;n<frontier.row_count[src];n++){
    if((n&31)==0&&frontier_deadline_hit())return SOLVE_DEADLINE;
    SolveStatus status=click_row(s,&frontier.rows[src].at[n],-1);
    if(status)return status;
  }
  return SOLVE_OK;
}

// The plan's run, on the card's run (`card_run`) into the card sink: the frontier seeded with the
// click's records, then each step. A refused click's frontier is its seed.
static SolveStatus click_run(double deadline,int card_run){
  if(click_plan.status==CLICK_NONE)HALT("click_run: no click is planned.");
  SolveStatus status=frontier_start(click_plan.seed,deadline,card_run);
  if(status)return status;
  if(click_plan.status==CLICK_REFUSED)return SOLVE_OK;
  for(int32_t k=0;k<click_plan.step_count;k++)
    if((status=click_step_run(&click_plan.step[k])))return status;
  return SOLVE_OK;
}

// --- The entry points ---

// The click of the kept states (native_click_keep) at `distance` with the Ranged attack control
// `ranged`: CLICK_ADMITTED or CLICK_REFUSED, whose engine test native_click_refusal_site names.
// Traced where `traced`: the values the steps' calls take, from which the card reads the riders'
// chains (casterClickChains, Calculator/caster_card.js).
__attribute__((export_name("native_click_plan")))
int32_t native_click_plan(int32_t ranged,int32_t distance,int32_t traced){
  trace_begin(traced!=0);
  click_make_plan(ranged!=0,distance);
  trace_end();
  return click_plan.status;
}
// The planned click's steps (native_click_plan), and which of step `k`'s figures its rows read:
// CLICK_CONSULTS_STRIKE, its strike rolls against the call's effective defense (a call that
// reaches its figure loop, with no Doom arm, and with a strength); CLICK_CONSULTS_SPELL, the
// `DamageSpell` it makes (Wall of Fire's, or the call's Immolation) rolls against the spell's (a
// call the target's Magic Immunity does not end, with no Doom flag; `Combat.ApplyAttack.pas`).
enum { CLICK_CONSULTS_STRIKE = 1, CLICK_CONSULTS_SPELL = 2 };
__attribute__((export_name("native_click_step_count")))
int32_t native_click_step_count(void){return click_plan.step_count;}
__attribute__((export_name("native_click_step_consults")))
int32_t native_click_step_consults(int32_t k){
  if(k<0||k>=click_plan.step_count)HALT("native_click_step_consults: no such step.");
  const CasterStep *s=&click_plan.step[k];
  int32_t consults=0;
  if(s->kind!=CSTEP_SPELL&&!s->call.exits&&!s->call.doom&&s->call.atk>0)
    consults|=CLICK_CONSULTS_STRIKE;
  if((s->kind==CSTEP_SPELL||(!s->call.exits&&s->call.immolation))&&!s->spell.immune
     &&!s->spell.doom)consults|=CLICK_CONSULTS_SPELL;
  return consults;
}
__attribute__((export_name("native_click_refusal_site")))
int32_t native_click_refusal_site(void){return (int32_t)click_plan.refusal_site;}
__attribute__((export_name("native_click_ranged")))
int32_t native_click_ranged(void){return click_plan.ranged;}
// Runs the planned click once (click_run), a negative `deadline` none: its SolveStatus. On
// SOLVE_OK the frontier's current bank holds the records the routine leaves, one row per distinct
// pair with its probability (native_click_row_count, native_click_row_word, native_click_row_mass).
__attribute__((export_name("native_click_solve")))
int32_t native_click_solve(double deadline){
  trace_begin(0);
  return click_run(deadline,0);
}
__attribute__((export_name("native_click_row_count")))
int32_t native_click_row_count(void){return frontier.row_count[frontier.current];}
__attribute__((export_name("native_click_row_word")))
int32_t native_click_row_word(int32_t row,int32_t side,int32_t word){
  if(row<0||row>=frontier.row_count[frontier.current]||side<0||side>1||word<0||word>=SIDE_WORDS)
    HALT("native_click_row_word: no such row word.");
  return (int32_t)frontier.rows[frontier.current].at[row].side[side][word];
}
__attribute__((export_name("native_click_row_mass")))
double native_click_row_mass(int32_t row){
  if(row<0||row>=frontier.row_count[frontier.current])HALT("native_click_row_mass: no such row.");
  return frontier.rows[frontier.current].at[row].mass;
}
