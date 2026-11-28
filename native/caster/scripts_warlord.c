// The Warlord 1.5.12.9 scripts the shared routines run (`Reference docs/Script source/Warlord
// 1.5.12.9/`), each ported by hand into C control flow (scripts.c), calling the interpreter's
// arms. A script on a bare card's preparation is ported only in part, or is an empty function
// until its labels are ported: its effects are missing, so no Warlord preparation is published
// (CASTER_SUPPORT_TABLES, Calculator/caster_translate.js). A script only a request reaches halts
// NOT_PORTED.
// Part of the Caster engine module; included by native/caster/engine.c for BUILD WARLORD.

// The interpreter's numbers a hand-ported expression is written with (scripts.c): a function's or
// a literal's value, an argument's GetIntVal, and an `IF`'s EvaluateBoolean.
#define N(v) script_num(v)
#define ARG(x) script_GetIntVal(x)
#define IF_TRUE(x) script_EvaluateBoolean(x)
// `GetStat(u, sel, layer)`'s value (script_GETSTAT).
#define GS(u,sel,layer) N(script_GETSTAT(g,(u),(sel),(layer)))
// `SETSTAT(u, sel, layer, v)` of the value x, with the block's cause.
#define SETSTAT(u,sel,layer,x,cause) Run_SETSTAT(g,(u),(sel),(layer),ARG(x),0,(cause))
// `SETSTAT(U, sel, 0, GetStat(U, sel, 0) + d)`, the calculated record's field raised by d.
#define RAISE(sel,d,cause) SETSTAT(U,(sel),0,script_add(GS(U,(sel),0),N(d)),(cause))

// `RAISE` by a script number x, and its `-` counterpart.
#define RAISE_BY(sel,x,cause) SETSTAT(U,(sel),0,script_add(GS(U,(sel),0),(x)),(cause))
#define LOWER_BY(sel,x,cause) SETSTAT(U,(sel),0,script_sub(GS(U,(sel),0),(x)),(cause))

// The kind of unit u's own square on the combat map, `CT=GETTERRAIN(CBX,CBY,0)` of the square its
// record places it on: the kind its card states, at every recalculation from combat entry to the
// click, wherever the record places it (CLAUDE.md, *Rulings*: the Warlord terrain Ruling;
// native/caster/translate.c).
static int64_t script_unit_square(CasterEngineState *g,int64_t u){
  if(u<1||u>2||!g->square_kind[u-1])
    NOT_PORTED_VALUE("the combat-map square of unit %d, whose kind no card states",u);
  return g->square_kind[u-1];
}

// The off-card units of the card's original side in the combat that its ally controls state, the
// translation's `ally_wind_walking` of the card's unit, `ally_lucky_star`, `ally_goblins`,
// `ally_warboss` and `ally_engineer` (CLAUDE.md, *Rulings*: a Warlord script's loop over the units
// on the combat tile or over every unit visits an off-card unit only where a card's ally control
// states one, as an alive, in-combat unit of the card's original side, player `card`, with the one
// property its control states): a unit with Wind Walking, a unit with Lucky Star, each Goblin, a
// Goblin Warboss (type 350, whose race is Goblin) and an engineer (one of the types
// `UnitCalc.CAS!NOTGOBLINCOUNT!`'s count names). A loop visits them after the records' units; each
// loop names what its visits read. A visit supplies no other state, and a store the loop makes on
// a visited unit falls on that unit, which no later read of the preparation reaches.
typedef struct { uint8_t wind_walking,lucky_star,goblin,warboss,engineer; } AllyUnit;
#define ALLY_UNITS_MAX (1+1+99+1+1)
static int ally_units(const CasterEngineState *g,AllyUnit out[ALLY_UNITS_MAX]){
  int n=0;
  if(g->card>1)HALT("ally_units: the preparation's card is neither 0 nor 1.");
  if(g->ally_wind_walking[g->card])out[n++]=(AllyUnit){1,0,0,0,0};
  if(g->ally_lucky_star)out[n++]=(AllyUnit){0,1,0,0,0};
  for(int k=0;k<g->ally_goblins;k++)out[n++]=(AllyUnit){0,0,1,0,0};
  if(g->ally_warboss)out[n++]=(AllyUnit){0,0,1,1,0};
  if(g->ally_engineer)out[n++]=(AllyUnit){0,0,0,0,1};
  return n;
}

// `@Combat@ctws(cx, cy)` (native/caster/combat_start.c): the square's wall segment, 0 for none.
static int64_t ctws(int64_t cx,int64_t cy);

// The combat-map rewrites of `UnitCalc.CAS` (CLAUDE.md, *Rulings*: the Warlord terrain Ruling)
// are taken to leave each card's square the stated kind, and no other square is read: their
// `SETTERRAIN` stores and `RND` draws are not made. What the Ruling refuses is kept instead: for
// each of the combat city's sixteen squares (`InsideWallCoordinates`, x 6..9 and y 10..13), the
// kinds it can hold after `GenerateCombatCity` and the rewrites run so far (CasterEngineState's
// `city_square_kinds`, a bit per kind; city_generation_kinds, native/caster/combat_start.c), each
// rewrite of a square mapping them as its store would.
#define KIND(k) (1u<<(k))
static int city_square(int64_t x,int64_t y){
  return x>=6&&x<=9&&y>=10&&y<=13?(int)((x-6)*4+(y-10)):-1;
}
// `IF (GETTERRAIN(x,y,0)=from) THEN { SETTERRAIN(x,y,0,to); }`: the kind `from` becomes `to`.
static void rewrite_kind(CasterEngineState *g,int64_t x,int64_t y,int from,int to){
  const int k=city_square(x,y);
  if(k<0||!(g->city_square_kinds[k]&KIND(from)))return;
  g->city_square_kinds[k]=(g->city_square_kinds[k]&~KIND(from))|KIND(to);
}
// A store of `to` an `RND` draw decides, on a square holding one of the kinds `from`: the square
// can hold `to`, or keep its kind.
static void rewrite_drawn(CasterEngineState *g,int64_t x,int64_t y,uint32_t from,int to){
  const int k=city_square(x,y);
  if(k>=0&&(g->city_square_kinds[k]&from))g->city_square_kinds[k]|=KIND(to);
}
// After a rewrite: where the combat city is stated and no square of the card's City position (a
// wall or an inner square; every rewrite leaves squares outside the city untouched) can hold the
// kind the card states for unit u's square, the card is refused, at the first such rewrite
// (`terrain_refusal`, read by casterPreparationInvalid, Calculator/caster_prepare.js). The
// preparation's end makes the same test of what generation and every rewrite left
// (TERRAIN_REFUSAL_GENERATION, native/caster/prepare.c).
static void rewrite_refusal(CasterEngineState *g,int64_t u,int64_t C,int refusal){
  if(C<1||g->terrain_refusal)return;
  if(u<1||u>2)HALT("rewrite_refusal: the unit is no card's.");
  if(g->CD.Turn==0)HALT("rewrite_refusal: the combat city's squares are read before "
    "GenerateCombatCity makes them.");
  const int position=g->city_position[u-1];
  if(position==0)return;
  uint32_t kinds=0;
  for(int64_t x=6;x<=9;x++)for(int64_t y=10;y<=13;y++)
    if((ctws(x,y)>0)==(position==1))kinds|=g->city_square_kinds[city_square(x,y)];
  if(!(kinds&KIND(script_unit_square(g,u))))g->terrain_refusal=(uint8_t)refusal;
}
// At the preparation's end: where the combat city is stated, the card is refused where neither
// `GenerateCombatCity` nor a later rewrite can leave its stated kind on any square of its City
// position (CLAUDE.md, *Rulings*: the Warlord terrain Ruling).
static void generation_refusal(CasterEngineState *g,int64_t u){
  const int64_t C=cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY);
  if(C<1||!base_unit(g,u)->incombat)return;
  rewrite_refusal(g,u,C,TERRAIN_REFUSAL_GENERATION);
}

// The squares a script's Hillfort, Moats and Baray blocks test (`GETSTAT(U,SCoX,1)>5` ..
// `GETSTAT(U,SCoY,1)<14`, `InsideWallCoordinates`) are those of the record's square, which once
// `Normalcombat` has placed the units (`CD.Turn` 1, $005BE6FF), or a summon or a return has placed
// the card's unit, is a square of the card's City position (CLAUDE.md, *Rulings*: City positions;
// city_position_stand, native/caster/combat_start.c, which sets `city_placed`); a unit in combat
// standing elsewhere then halts. The blocks store only on the calculated record, which every later
// recalculation rebuilds, so the recalculations before a placement stands the unit decide nothing
// at the click: those before `Normalcombat` places the units, and a summoned unit's in `NewUnit`,
// before its summon stores its square.
static void city_square_read(CasterEngineState *g,int64_t u){
  if(u<1||u>2)HALT("city_square_read: the unit is no card's.");
  const Rec_BaseUnits *b=base_unit(g,u);
  if(!g->city_placed[u-1]||!b->incombat)return;
  const int inside=b->cox>=6&&b->cox<=9&&b->coy>=10&&b->coy<=13;
  if(inside!=(g->city_position[u-1]!=0))
    HALT("city_square_read: the card's unit stands on no square of its City position.");
}

// `UnitCalcPre.CAS`'s stores that run only in the unit owner's turn
// (`UnitCalcPre.CAS~": Content below only occur in their owner's turn :"` onward, from the test
// of `OVERLANDACTIVEPLAYER`): Holy Mother's Wind Walking, the Squires' Caravan Logistics and the
// Gliders' Guardian Wind, each made once, on the base record. UnitCalcPre_CAS runs them in the
// owner's turn; the preparation also runs them before the overland stages, as made in an earlier
// turn of the owner (CLAUDE.md, *Rulings*; native/caster/prepare.c).
static void UnitCalcPre_CAS_owner_turn(CasterEngineState *g,int64_t U){
  ROUTINE();
  const int64_t u=U;
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(323))))goto NOTHOLYMOTHER;
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWINDWALKING,1)),N(0)))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWINDWALKING,1,1,CAUSE_HOLY_MOTHER_WIND_WALKING);
    SETSTAT(u,CAS_SOLMOVESLEFT,1,script_add(GS(u,CAS_SOLMOVESLEFT,1),N(6)),
      CAUSE_HOLY_MOTHER_WIND_WALKING);
  }
  return;
NOTHOLYMOTHER:
  // UnitCalcPre.CAS!NOTHOLYMOTHER!
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(212))))goto NOTSQUIRE;
  if(IF_TRUE(script_eq(GS(u,CAS_SCARAVANLOGISTIC,1),N(0)))){
    SETSTAT(u,CAS_SCARAVANLOGISTIC,1,N(1),CAUSE_CARAVAN_LOGISTIC);
    SETSTAT(u,CAS_SOLMAXMOVES,1,script_add(GS(u,CAS_SOLMAXMOVES,1),N(4)),CAUSE_CARAVAN_LOGISTIC);
    SETSTAT(u,CAS_SOLMOVESLEFT,1,script_add(GS(u,CAS_SOLMOVESLEFT,1),N(4)),
      CAUSE_CARAVAN_LOGISTIC);
  }
  return;
NOTSQUIRE:
  // UnitCalcPre.CAS!NOTSQUIRE!
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(360))))goto NOTGLIDER;
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCGUARDIANWIND,1)),N(0))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCGUARDIANWIND,1,1,CAUSE_GLIDER_GUARDIAN_WIND);
  return;
NOTGLIDER:
  // UnitCalcPre.CAS!NOTGLIDER!
  return;
}

// `UnitCalcPre.CAS`, which `RecalculateUnits` runs for each unit U under
// `UnitRecalculateScriptEnabled` ($0059A00A, $0059A027), which Warlord's `MODDING.INI` sets
// (VAR_UNITRECALCULATESCRIPTENABLED). Ported: its non-hero path. The hero part, which
// `UnitCalcPre.CAS!NOVAMPIRISM!` enters for a hero, and the span after `UnitCalcPre.CAS!NOTUNBINDING!`
// that a hero in the combat enters, halt NOT_PORTED. Each label is a C label of the same name, the
// target of the script's `GOTO`s; a `HALT` is a return. The stores made only in the owner's turn
// are UnitCalcPre_CAS_owner_turn.
static void UnitCalcPre_CAS(CasterEngineState *g,int64_t U){
  ROUTINE();
  // UnitCalcPre.CAS!NOSPIRITLINK!-33..-2 "W=(GetStat(U,SOwner,0));" "}"
  ScriptNum W=GS(U,CAS_SOWNER,0);
  ScriptNum C=N(script_CITYONTILE_unit(g,U));
  ScriptNum P=GS(U,CAS_SPLANE,1);
  ScriptNum OX=GS(U,CAS_SOLX,1);
  ScriptNum OY=GS(U,CAS_SOLY,1);
  ScriptNum OLT=N(script_GETTERRAIN(g,ARG(OX),ARG(OY),ARG(P)));
  // `NMAX=NOFUNITSONTILE(P,OX,OY);`, which reads memory only (it returns the tile's count,
  // `Reference docs/Caster binary/F928.evidence.md`, *Findings*) and which nothing before its reads
  // changes, is read where the script reads NMAX (UNIT_TILE_COUNT): a unit a city has just built
  // stands on the city's tile, whose unit list no input states, and the head's read of it decides
  // nothing unless a block that reads NMAX is reached.
#define NMAX N(script_NOFUNITSONTILE(g,ARG(P),ARG(OX),ARG(OY)))
  ScriptNum LT=N(script_GETTERRAIN(g,script_COMBATX(g),script_COMBATY(g),script_COMBATP(g)));
  // Outside combat `COMBATP()`, `COMBATX()` and `COMBATY()` are 0, and NOFUNITSONTILE reads
  // `PlayerOn[2, 0, 0]` (`Reference docs/Caster binary/F928.evidence.md`, T6 and *Findings*),
  // which the engine state does not hold. No read
  // outside combat follows: the count is read only in the combat part, behind
  // `IF (INCOMBAT(U)=0) THEN {GOTO "NOTCOMBAT";}`, so outside combat it is not evaluated.
  ScriptNum NMAXCOMBAT=N(0);
  if(Iscombat(g))
    NMAXCOMBAT=N(script_NOFUNITSONTILE(g,script_COMBATP(g),script_COMBATX(g),script_COMBATY(g)));
  (void)OLT;
  const ScriptNum OVERLANDACTIVEPLAYER=N(g->Master.OVERLANDACTIVEPLAYER);
  const ScriptNum ETERNALNIGHTCOUNT=N(g->Master.ETERNALNIGHTCOUNT);
  const int64_t u=U;

  // The Dummy Armor base flag places Holy Armor on the calculated overland layer.
  if(IF_TRUE(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCDUMMYARMOR,1))))
    Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCHOLYARMOR,0,1,CAUSE_DUMMY_ARMOR);
  // Spirit Link: the unit is Fantastic on the calculated record, and its base overland flag is
  // cleared in combat or outside its owner's turn, and set otherwise (up to
  // `UnitCalcPre.CAS!NOSPIRITLINK!`).
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSPIRITLINK,1)),N(0))))
    goto NOSPIRITLINK;
  SETSTAT(u,CAS_AFANTASTIC,0,N(1),CAUSE_SPIRIT_LINK);
  if(IF_TRUE(script_OR(N(script_INCOMBAT(g,u)),script_ne(OVERLANDACTIVEPLAYER,W))))
    Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCSPIRITLINK,1,0,CAUSE_SPIRIT_LINK);
  else Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCSPIRITLINK,1,1,CAUSE_SPIRIT_LINK);
NOSPIRITLINK:
  // UnitCalcPre.CAS!NOSPIRITLINK!
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCTRANSMUTEEQUIPMENT,1)),N(0))))
    goto NOTRANSMUTEEQUIP;
  if(IF_TRUE(script_OR(N(script_INCOMBAT(g,u)),script_ne(OVERLANDACTIVEPLAYER,W))))
    Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCTRANSMUTEEQUIPMENT,1,0,CAUSE_TRANSMUTE_EQUIPMENT);
  else Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCTRANSMUTEEQUIPMENT,1,1,CAUSE_TRANSMUTE_EQUIPMENT);
NOTRANSMUTEEQUIP:
  // UnitCalcPre.CAS!NOTRANSMUTEEQUIP!
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCREBUILD,1)),N(0))))goto NOREBUILD;
  if(IF_TRUE(script_OR(N(script_INCOMBAT(g,u)),script_ne(OVERLANDACTIVEPLAYER,W))))
    Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCREBUILD,1,0,CAUSE_REBUILD);
  else Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCREBUILD,1,1,CAUSE_REBUILD);
NOREBUILD:
  // UnitCalcPre.CAS!NOREBUILD!
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCVAMPIRISM,1)),N(0))))
    goto NOVAMPIRISM;
  if(IF_TRUE(script_OR(N(script_INCOMBAT(g,u)),script_ne(OVERLANDACTIVEPLAYER,W))))
    Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCVAMPIRISM,1,0,CAUSE_VAMPIRISM);
  else Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCVAMPIRISM,1,1,CAUSE_VAMPIRISM);
NOVAMPIRISM:
  // UnitCalcPre.CAS!NOVAMPIRISM!
  if(IF_TRUE(script_eq(N(script_ISHERO(g,u)),N(0))))goto NOTHERO;
  // The hero part, up to UnitCalcPre.CAS!NOTHERO!: not ported.
  NOT_PORTED("UnitCalcPre.CAS's hero part");
NOTHERO:
  // UnitCalcPre.CAS!NOTHERO!
  // Fiery Fury: a Fantastic unit becomes a Chaos unit with First Strike; any other gets Flame
  // Blade and, for a ranged type 10..19, +2 ranged.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFIERYFURY,0)),N(0))))
    goto NOFIERYFURY;
  if(IF_TRUE(N(script_BASEFANTASTIC(g,u)))){
    SETSTAT(u,CAS_AFIRSTSTRIKE,0,N(1),CAUSE_FIERY_FURY);
    SETSTAT(u,CAS_SRACE,0,N(CAS_RCCHAOS),CAUSE_FIERY_FURY);
  }else{
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCFLAMEBLADE,0,1,CAUSE_FIERY_FURY);
    if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SRANGEDTYPE,0),N(9)),
                          script_lt(GS(u,CAS_SRANGEDTYPE,0),N(20))))){
      RAISE(CAS_SRANGED,2,CAUSE_FIERY_FURY);
      RAISE(CAS_SRANGEDBUFF,2,CAUSE_FIERY_FURY);
    }
  }
NOFIERYFURY:
  // UnitCalcPre.CAS!NOFIERYFURY!
  // Insulation: Fire Immunity, Lightning Resistance and Cold Immunity.
  if(IF_TRUE(script_AND(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCINSULATION,0)),N(0)),
                        script_eq(N(script_GETITEMPOWER(g,u,37)),N(0))))){
    SETSTAT(u,CAS_AFIREIMMUNITY,0,N(1),CAUSE_INSULATION);
    SETSTAT(u,CAS_ALIGHTNINGRESISTANCE,0,N(1),CAUSE_INSULATION);
    SETSTAT(u,CAS_ACOLDIMMUNITY,0,N(1),CAUSE_INSULATION);
  }
  // Discipline [271]'s flag sets the calculated overland flag of the overland Discipline, which
  // the compiled recalculation reads after this script (`Units.RecalculateUnits.pas`:1563, 1571).
  if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCDISCIPLINE,0)),N(0))))
    Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCDISCIPLINEOLD,0,1,CAUSE_DISCIPLINE);
  // Khan the Conqueror: a neutral non-Fantastic unit gains a level.
  if(IF_TRUE(script_eq(N(script_SCORINGOPTION(g,CAS_SKHANTHECONQUEROR)),N(0))))goto NOKHAN;
  if(IF_TRUE(script_AND(script_eq(W,N(CAS_NEUTRALPLAYERID)),
                        script_eq(N(script_BASEFANTASTIC(g,u)),N(0)))))
    SETSTAT(u,CAS_ALEVEL,0,script_add(GS(u,CAS_ALEVEL,0),N(1)),CAUSE_KHAN_THE_CONQUEROR);
NOKHAN:
  // UnitCalcPre.CAS!NOKHAN!
  // Divine Protection: Death Immunity and Lucky. The condition `GETSTAT(U,ALucky,0)=0)` has a
  // surplus `)`, ignored (CLAUDE.md, *Rulings*: a `.CAS` `IF` whose brackets do not balance).
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCDIVINEPROTECTION,0)),N(0))))
    goto NODIVINEPROTECT;
  if(IF_TRUE(script_gt(N(script_GETITEMPOWER(g,u,52)),N(0)))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCDIVINEPROTECTION,0,1,CAUSE_DIVINE_PROTECTION);
    goto NODIVINEPROTECT;
  }else{
    SETSTAT(u,CAS_ADEATHIMMUNITY,0,N(1),CAUSE_DIVINE_PROTECTION);
    if(IF_TRUE(script_eq(GS(u,CAS_ALUCKY,0),N(0))))
      SETSTAT(u,CAS_ALUCKY,0,N(1),CAUSE_DIVINE_PROTECTION);
  }
NODIVINEPROTECT:
  // UnitCalcPre.CAS!NODIVINEPROTECT!
  // Land Link becomes Nature Link: +1 resistance.
  if(IF_TRUE(script_AND(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCLANDLINK,0)),N(0)),
                        script_eq(N(script_GETITEMPOWER(g,u,55)),N(0)))))
    goto NOTNATURELINK;
  RAISE(CAS_SRESIST,1,CAUSE_NATURE_LINK);
  RAISE(CAS_SRESISTBUFF,1,CAUSE_NATURE_LINK);
NOTNATURELINK:
  // UnitCalcPre.CAS!NOTNATURELINK!
  // Zombie Mastery, for an Undead unit or a unit of type 174: attack, ranged and resistance +1,
  // movement +2.
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEZOMBIEMASTERY)),N(0))))
    goto NOZOMBIEMASTERY;
  if(IF_TRUE(script_AND(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,0)),N(0)),
                        script_ne(GS(u,CAS_STYPEID,1),N(174)))))
    goto NOZOMBIEMASTERY;
  RAISE(CAS_SATTACK,1,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SATTACKBONUS,1,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SRANGED,1,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SRANGEDBUFF,1,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SRESIST,1,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SRESISTBUFF,1,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SOLMAXMOVES,2,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SOLMOVESLEFT,2,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SCOMBATMAXMOVES,2,CAUSE_ZOMBIE_MASTERY);
  RAISE(CAS_SCOMBATMOVESLEFT,2,CAUSE_ZOMBIE_MASTERY);
NOZOMBIEMASTERY:{
  // UnitCalcPre.CAS!NOZOMBIEMASTERY!
  // The Outlander's reforms, overland and in combat. Anti-Gravity Drive, overland: a unit of none
  // of the transport and flying types, without Sailing or Stealth, gains Stealth where its owner
  // has a transport on its tile with Illusion Immunity, Power Engine and Haste.
  if(IF_TRUE(script_lt(N(script_GETWIZARDDATA(g,ARG(W),CAS_WDMUGGLEWIZARD)),N(1))))
    goto NOOUTLANDER;
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKANTIGRAVITYDRIVE)),N(2))))
    goto NOTEMPORALDRIVE;
  if(IF_TRUE(script_lt(NMAX,N(2))))goto NOTEMPORALDRIVE;
  if(IF_TRUE(N(script_INCOMBAT(g,u))))goto NOTEMPORALDRIVE;
  // The `%OR` chain, grouped to the right: each type test, then Sailing and Stealth.
  static const int16_t excluded[]={35,36,38,39,190,256,257,302,189,260,261,331};
  ScriptNum excluded_unit=script_OR(script_gt(GS(u,CAS_ASAILING,1),N(0)),
                                    script_gt(GS(u,CAS_ASTEALTH,0),N(0)));
  for(unsigned k=sizeof excluded/sizeof excluded[0];k-->0;)
    excluded_unit=script_OR(script_eq(GS(u,CAS_STYPEID,1),N(excluded[k])),excluded_unit);
  if(IF_TRUE(excluded_unit))goto NOTEMPORALDRIVE;
  {
    ScriptNum TDTRANSPORT=N(0);
    static const int16_t transports[]={35,36,38,39,190,256,257,302};
    ScriptNum n=N(1);
    do{
      const int64_t t=script_UNITONTILE(g,ARG(P),ARG(OX),ARG(OY),ARG(n));
      // The `%AND` chain of the type tests, grouped to the right.
      const unsigned last=sizeof transports/sizeof transports[0]-1;
      ScriptNum other=script_ne(GS(t,CAS_STYPEID,1),N(transports[last]));
      for(unsigned k=last;k-->0;)
        other=script_AND(script_ne(GS(t,CAS_STYPEID,1),N(transports[k])),other);
      if(IF_TRUE(other))goto NOTTRANSPORT;
      if(IF_TRUE(script_AND(script_eq(GS(t,CAS_SOWNER,1),W),
           script_AND(script_gt(GS(t,CAS_AILLUSIONIMMUNITY,1),N(0)),
           script_AND(script_gt(N(script_GETENCHANTMENTFLAG(g,t,CAS_ENCPOWERENGINE,1)),N(0)),
                      script_gt(N(script_GETENCHANTMENTFLAG(g,t,CAS_ENCHASTE,1)),N(0)))))))
        TDTRANSPORT=script_add(TDTRANSPORT,N(1));
NOTTRANSPORT:
      // UnitCalcPre.CAS!NOTTRANSPORT!
      ;
    }while(script_NEXT(&n,NMAX,N(1)));
    if(IF_TRUE(script_gt(TDTRANSPORT,N(0))))SETSTAT(u,CAS_ASTEALTH,0,N(1),CAUSE_ANTI_GRAVITY_DRIVE);
  }
NOTEMPORALDRIVE:
  // UnitCalcPre.CAS!NOTEMPORALDRIVE!
  // Nursing and Surgery: a non-Fantastic unit becomes a Healer.
  if(IF_TRUE(script_gt(N(script_BASEFANTASTIC(g,u)),N(0))))goto NOOUTLANDER;
  if(IF_TRUE(script_AND(script_eq(N(script_SPELLSTATE(g,ARG(W),CAS_STNURSINGANDSURGERY)),N(2)),
                        script_eq(GS(u,CAS_AHEALER,0),N(0)))))
    SETSTAT(u,CAS_AHEALER,0,N(1),CAUSE_NURSING_AND_SURGERY);
  }
NOOUTLANDER:
  // UnitCalcPre.CAS!NOOUTLANDER!
  if(IF_TRUE(script_eq(N(script_INCOMBAT(g,u)),N(0))))goto NOTCOMBAT;
  {
  // The combat part.
  const ScriptNum A=N(script_ATTACKER(g));
  const ScriptNum D=N(script_DEFENDER(g));
  const ScriptNum OPPONENT=script_sub(script_add(N(script_ATTACKER(g)),N(script_DEFENDER(g))),W);
  const ScriptNum CBX=GS(u,CAS_SCOX,1);
  const ScriptNum CBY=GS(u,CAS_SCOY,1);
  const ScriptNum OVERX=N(script_COMBATX(g));
  const ScriptNum OVERY=N(script_COMBATY(g));
  const ScriptNum PLANE=N(script_COMBATP(g));
  // `CT=GETTERRAIN(CBX,CBY,0)`, the unit's own square (script_unit_square).
  const ScriptNum CT=N(script_unit_square(g,u));
  (void)CBX;(void)CBY;(void)OVERX;(void)OVERY;(void)PLANE;
  // The units of the owner on the combat tile: its heroes, their Elemental Master and
  // Irresistible Charge, and its units with Lucky Star (up to
  // `UnitCalcPre.CAS!COMRADENOTSURVIVE!`).
  ScriptNum HEROINCOMBAT=N(0);
  ScriptNum ELEMENTALMASTERBONUS=N(0);
  ScriptNum IRRESISTIBLECHARGE=N(0);
  ScriptNum LUCKYSTAR=N(0);
  {
    ScriptNum n=N(1);
    do{
      const int64_t UOT=script_UNITONTILE(g,script_COMBATP(g),script_COMBATX(g),
        script_COMBATY(g),ARG(n));
      if(IF_TRUE(script_eq(N(script_ALIVE(g,UOT)),N(0))))goto COMRADENOTSURVIVE;
      if(IF_TRUE(script_ne(GS(UOT,CAS_SOWNER,0),W)))goto NOTOURGUY;
      if(IF_TRUE(script_eq(N(script_ISHERO(g,UOT)),N(0))))goto NOTOURHERO;
      HEROINCOMBAT=script_add(HEROINCOMBAT,N(1));
      if(IF_TRUE(script_gt(N(script_GETHEAB(g,UOT,CAS_HAELEMENTALMASTER)),ELEMENTALMASTERBONUS)))
        ELEMENTALMASTERBONUS=N(script_GETHEAB(g,UOT,CAS_HAELEMENTALMASTER));
      if(IF_TRUE(script_gt(script_div(N(script_GETHEAB(g,UOT,CAS_HAIRRESISTIBLECHARGE)),
                                      GS(UOT,CAS_ALEVEL,1)),IRRESISTIBLECHARGE)))
        IRRESISTIBLECHARGE=script_div(N(script_GETHEAB(g,UOT,CAS_HAIRRESISTIBLECHARGE)),
                                      GS(UOT,CAS_ALEVEL,1));
NOTOURHERO:
      // UnitCalcPre.CAS!NOTOURHERO!
      if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,UOT,CAS_ENCLUCKYSTAR,0)),N(0))))
        LUCKYSTAR=script_add(LUCKYSTAR,N(1));
NOTOURGUY:
      // UnitCalcPre.CAS!NOTOURGUY!
COMRADENOTSURVIVE:
      // UnitCalcPre.CAS!COMRADENOTSURVIVE!
      ;
    }while(script_NEXT(&n,NMAXCOMBAT,N(1)));
    // The off-card units of the card's side (ally_units): alive, of its player, no hero, and the
    // Lucky Star ally's Lucky Star.
    AllyUnit ally[ALLY_UNITS_MAX];
    const int allies=ally_units(g,ally);
    for(int k=0;k<allies;k++){
      if(IF_TRUE(script_ne(N(g->card),W)))continue;
      if(IF_TRUE(script_gt(N(ally[k].lucky_star),N(0))))LUCKYSTAR=script_add(LUCKYSTAR,N(1));
    }
  }
  (void)ELEMENTALMASTERBONUS;(void)IRRESISTIBLECHARGE;
  // The unit's theoretical level: Heroism's floor of 4, then the Warlord retort and Crusade.
  ScriptNum THEORECTICALLEVEL=GS(u,CAS_ALEVEL,0);
  if(IF_TRUE(script_AND(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCHEROISM,0)),N(0)),
                        script_lt(THEORECTICALLEVEL,N(4)))))
    THEORECTICALLEVEL=N(4);
  if(IF_TRUE(script_gt(N(script_RETORT(g,ARG(W),CAS_WARLORD)),N(0))))
    THEORECTICALLEVEL=script_add(THEORECTICALLEVEL,N(1));
  if(IF_TRUE(script_gt(N(script_HASGLOBAL(g,ARG(W),CAS_GECRUSADE)),N(0))))
    THEORECTICALLEVEL=script_add(THEORECTICALLEVEL,N(1));
  // The Outlander's reforms in combat, before magic.
  if(IF_TRUE(script_lt(N(script_GETWIZARDDATA(g,ARG(W),CAS_WDMUGGLEWIZARD)),N(1))))
    goto NOTCOMBATOUTLANDER;
  // Xenoveterinary: a Fantastic unit gains a quarter of its HP, at least 1, and +10% To Hit.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKXENOVETERINARY)),N(2))))
    goto NOXENOVET;
  if(IF_TRUE(N(script_FANTASTIC(g,u)))){
    ScriptNum XENOVETHP=script_pct_I(script_div(GS(u,CAS_SHP,0),N(4)));
    if(IF_TRUE(script_lt(XENOVETHP,N(1))))XENOVETHP=N(1);
    SETSTAT(u,CAS_SHP,0,script_add(GS(u,CAS_SHP,0),XENOVETHP),CAUSE_XENOVETERINARY);
    SETSTAT(u,CAS_SHPBUFF,0,script_add(GS(u,CAS_SHPBUFF,0),XENOVETHP),CAUSE_XENOVETERINARY);
    RAISE(CAS_STOHIT,10,CAUSE_XENOVETERINARY);
  }
NOXENOVET:
  // UnitCalcPre.CAS!NOXENOVET!
  // Magitek Engineering, for a unit with Power Engine: movement +4, +20% To Defend and Large
  // Shield.
  if(IF_TRUE(script_OR(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCPOWERENGINE,0)),N(0)),
       script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKPOWERENGINE)),N(2)))))
    goto NOMAGITEKENGINE;
  RAISE(CAS_SOLMAXMOVES,4,CAUSE_MAGITEK_ENGINEERING);
  RAISE(CAS_SCOMBATMAXMOVES,4,CAUSE_MAGITEK_ENGINEERING);
  RAISE(CAS_STODEFEND,20,CAUSE_MAGITEK_ENGINEERING);
  SETSTAT(u,CAS_ALARGESHIELD,0,N(1),CAUSE_MAGITEK_ENGINEERING);
NOMAGITEKENGINE:
  // UnitCalcPre.CAS!NOMAGITEKENGINE!
  // A non-Fantastic unit, or a Fantastic one of multi-label 14: Explosive, Ballistics Training,
  // Xenopsychology and Radio.
  if(IF_TRUE(script_AND(script_gt(N(script_BASEFANTASTIC(g,u)),N(0)),
                        script_ne(GS(u,CAS_SMULTILABEL,1),N(14)))))
    goto NOTSAPIENS;
  // Explosive: a unit with a melee attack or Flying gains Thrown 8 less half its figures and Wall
  // Crusher; a blackpowder unit +2 ranged and twice its Fire Breath (up to
  // `UnitCalcPre.CAS!NOEXPLOSIVE!`).
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STEXPLOSIVE)),N(2))))goto NOEXPLOSIVE;
  if(IF_TRUE(script_OR(script_gt(GS(u,CAS_SATTACK,1),N(0)),script_gt(GS(u,CAS_AFLYING,1),N(0))))){
    SETSTAT(u,CAS_STHROWN,0,script_add(GS(u,CAS_STHROWN,0),
      script_pct_I(script_sub(N(8),script_div(GS(u,CAS_SFIGURES,1),N(2))))),CAUSE_EXPLOSIVE);
    SETSTAT(u,CAS_AWALLCRUSHER,0,N(1),CAUSE_EXPLOSIVE);
  }
  if(IF_TRUE(script_gt(GS(u,CAS_SBLACKPOWDERUPGRADE,1),N(0)))){
    RAISE(CAS_SRANGED,2,CAUSE_EXPLOSIVE);
    RAISE(CAS_SRANGEDBUFF,2,CAUSE_EXPLOSIVE);
    SETSTAT(u,CAS_SFIREBREATH,0,script_mul(N(2),GS(u,CAS_SFIREBREATH,0)),CAUSE_EXPLOSIVE);
  }
NOEXPLOSIVE:
  // UnitCalcPre.CAS!NOEXPLOSIVE!
  // Ballistics Training: +10% To Hit ranged, +20% breath and thrown.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STBALLISTICSTRAINING)),N(2))))
    goto NOBALLISTICS;
  RAISE(CAS_STORANGED,10,CAUSE_BALLISTICS_TRAINING);
  RAISE(CAS_STOBREATH,20,CAUSE_BALLISTICS_TRAINING);
  RAISE(CAS_STOTHROWN,20,CAUSE_BALLISTICS_TRAINING);
NOBALLISTICS:
  // UnitCalcPre.CAS!NOBALLISTICS!
  // Xenopsychology: +1 resistance. Radio: +10% To Hit and To Defend, +1 resistance.
  if(IF_TRUE(script_eq(N(script_SPELLSTATE(g,ARG(W),CAS_STXENOPSYCHOLOGY)),N(2)))){
    RAISE(CAS_SRESIST,1,CAUSE_XENOPSYCHOLOGY);
    RAISE(CAS_SRESISTBUFF,1,CAUSE_XENOPSYCHOLOGY);
  }
  if(IF_TRUE(script_eq(N(script_SPELLSTATE(g,ARG(W),CAS_STRADIO)),N(2)))){
    RAISE(CAS_STOHIT,10,CAUSE_RADIO);
    RAISE(CAS_STODEFEND,10,CAUSE_RADIO);
    RAISE(CAS_SRESIST,1,CAUSE_RADIO);
    RAISE(CAS_SRESISTBUFF,1,CAUSE_RADIO);
  }
NOTSAPIENS:
  // UnitCalcPre.CAS!NOTSAPIENS!
  // Armorclad, for a non-Fantastic unit that is neither Armorclad nor of custom attribute 1:
  // +3 defense.
  if(IF_TRUE(script_gt(N(script_BASEFANTASTIC(g,u)),N(0))))goto NOTCOMBATOUTLANDER;
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STARMORCLAD)),N(2))))goto NOARMORCLAD;
  if(IF_TRUE(script_AND(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCARMORCLAD,1)),N(0)),
       script_AND(script_ne(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(1)),
                  script_eq(N(script_BASEFANTASTIC(g,u)),N(0)))))){
    RAISE(CAS_SDEFENSE,3,CAUSE_ARMORCLAD);
    RAISE(CAS_SDEFENSEBUFF,3,CAUSE_ARMORCLAD);
  }
NOARMORCLAD:
  // UnitCalcPre.CAS!NOARMORCLAD!
NOTCOMBATOUTLANDER:
  // UnitCalcPre.CAS!NOTCOMBATOUTLANDER!
  // Berserk [280]: +15% To Hit, −1 defense, combat movement +2.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCBERSERK,0)),N(0))))goto NOBERSERK;
  RAISE(CAS_STOHIT,15,CAUSE_BERSERK);
  RAISE(CAS_SDEFENSE,-1,CAUSE_BERSERK);
  RAISE(CAS_SDEFENSEPENALTY,1,CAUSE_BERSERK);
  RAISE(CAS_SCOMBATMAXMOVES,2,CAUSE_BERSERK);
  RAISE(CAS_SCOMBATMOVESLEFT,2,CAUSE_BERSERK);
NOBERSERK:
  // UnitCalcPre.CAS!NOBERSERK!
  // Conjuring Pact's base combat flag: a Fantastic unit gets base combat Creature Binding, any
  // other −10% To Hit and To Defend.
  if(IF_TRUE(script_eq(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCCONJURINGPACT,1)),N(0))))
    goto NOCONJURERINGPACT;
  if(IF_TRUE(N(script_FANTASTIC(g,u))))
    Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCCREATUREBINDING,1,1,CAUSE_CONJURING_PACT);
  else{
    RAISE(CAS_STOHIT,-10,CAUSE_CONJURING_PACT);
    RAISE(CAS_STODEFEND,-10,CAUSE_CONJURING_PACT);
  }
NOCONJURERINGPACT:
  // UnitCalcPre.CAS!NOCONJURERINGPACT!
  // Uphill Battle: a unit of the computer's side against a human gains +10% To Hit and To Defend
  // and +1 resistance. The script's test of player 0 and of the unit's owner above 0,
  // `IF ( (A=0) %OR (D=0) ) %AND (GetStat(U,SOwner,0)>0)`, is replaced by a test that the unit's
  // owner is the player of the strategic side the globals' Uphill Battle names, `A` or `D`
  // (CLAUDE.md, *Rulings*: the Uphill Battle control; `uphill_battle`, native/caster/translate.c).
  if(IF_TRUE(script_eq(N(script_SCORINGOPTION(g,CAS_SUPHILLBATTLE)),N(0))))goto NOTUPHILL;
  if(g->uphill_battle!=1&&g->uphill_battle!=2)
    HALT("UnitCalcPre.CAS: Uphill Battle is on, and its control names no strategic side.");
  if(IF_TRUE(script_eq(GS(u,CAS_SOWNER,0),g->uphill_battle==1?A:D))){
    RAISE(CAS_STOHIT,10,CAUSE_UPHILL_BATTLE);
    RAISE(CAS_STODEFEND,10,CAUSE_UPHILL_BATTLE);
    RAISE(CAS_SRESIST,1,CAUSE_UPHILL_BATTLE);
    RAISE(CAS_SRESISTBUFF,1,CAUSE_UPHILL_BATTLE);
  }
NOTUPHILL:
  // UnitCalcPre.CAS!NOTUPHILL!
  // Lucky Star: Lucky.
  if(IF_TRUE(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCLUCKYSTAR,0))))
    SETSTAT(u,CAS_ALUCKY,0,N(1),CAUSE_LUCKY_STAR);
  // Fiery Fury on a unit whose base race is Death: +2 attack, ranged, defense and resistance
  // under Eternal Night, else +1 under Darkness (up to `UnitCalcPre.CAS!NOFIERYDARKNESS!`).
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFIERYFURY,0)),N(0))))
    goto NOFIERYDARKNESS;
  if(IF_TRUE(script_ne(GS(u,CAS_SRACE,1),N(CAS_RCDEATH))))goto NOFIERYDARKNESS;
  if(IF_TRUE(script_eq(ETERNALNIGHTCOUNT,N(0))))goto NOFIERYETERNALNIGHT;
  RAISE(CAS_SATTACK,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  RAISE(CAS_SATTACKBONUS,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  RAISE(CAS_SRANGED,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  RAISE(CAS_SRANGEDBUFF,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  RAISE(CAS_SDEFENSE,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  RAISE(CAS_SDEFENSEBUFF,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  RAISE(CAS_SRESIST,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  RAISE(CAS_SRESISTBUFF,2,CAUSE_FIERY_FURY_ETERNAL_NIGHT);
  goto NOFIERYDARKNESS;
NOFIERYETERNALNIGHT:
  // UnitCalcPre.CAS!NOFIERYETERNALNIGHT!
  if(IF_TRUE(script_AND(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGDARKNESS,1),N(0)),
                        script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGDARKNESS,2),N(0)))))
    goto NOFIERYDARKNESS;
  RAISE(CAS_SATTACK,1,CAUSE_FIERY_FURY_DARKNESS);
  RAISE(CAS_SATTACKBONUS,1,CAUSE_FIERY_FURY_DARKNESS);
  RAISE(CAS_SRANGED,1,CAUSE_FIERY_FURY_DARKNESS);
  RAISE(CAS_SRANGEDBUFF,1,CAUSE_FIERY_FURY_DARKNESS);
  RAISE(CAS_SDEFENSE,1,CAUSE_FIERY_FURY_DARKNESS);
  RAISE(CAS_SDEFENSEBUFF,1,CAUSE_FIERY_FURY_DARKNESS);
  RAISE(CAS_SRESIST,1,CAUSE_FIERY_FURY_DARKNESS);
  RAISE(CAS_SRESISTBUFF,1,CAUSE_FIERY_FURY_DARKNESS);
NOFIERYDARKNESS:
  // UnitCalcPre.CAS!NOFIERYDARKNESS!
  // The opponent's Doom Mastery: a unit with any Warp Creature flag gets all three as combat
  // flags. Its condition lacks three `)`, supplied before `THEN` (CLAUDE.md, *Rulings*: a `.CAS`
  // `IF` whose brackets do not balance).
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(OPPONENT),CAS_GEDOOMMASTERY)),N(0))))
    goto NOCHAOSEMBRACE;
  if(IF_TRUE(script_OR(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWARPATTACK,0)),
       script_OR(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWARPDEFENSE,0)),
                 N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWARPRESIST,0)))))){
    Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCWARPATTACK,0,1,CAUSE_DOOM_MASTERY_WARP);
    Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCWARPDEFENSE,0,1,CAUSE_DOOM_MASTERY_WARP);
    Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCWARPRESIST,0,1,CAUSE_DOOM_MASTERY_WARP);
  }
NOCHAOSEMBRACE:
  // UnitCalcPre.CAS!NOCHAOSEMBRACE!
  // The opponent's Domain of Enchanter: each curse's calculated combat flag is set on the base
  // record's flag; Stasis's on both of its flags.
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(OPPONENT),CAS_GEDOMAINOFENCHANTER)),N(0))))
    goto NODOMAINOFENCHANTER;
  if(IF_TRUE(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCWARPATTACK,0))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWARPATTACK,1,1,CAUSE_DOMAIN_OF_ENCHANTER);
  if(IF_TRUE(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCWARPDEFENSE,0))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWARPDEFENSE,1,1,CAUSE_DOMAIN_OF_ENCHANTER);
  if(IF_TRUE(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCWARPRESIST,0))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWARPRESIST,1,1,CAUSE_DOMAIN_OF_ENCHANTER);
  if(IF_TRUE(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCSTASISCOMBAT,0)))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCSTASISCOMBAT,1,1,CAUSE_DOMAIN_OF_ENCHANTER);
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCSTASISOVERLAND,1,1,CAUSE_DOMAIN_OF_ENCHANTER);
  }
  {
    static const int16_t curses[]={CAS_ENCSHATTER,CAS_ENCCONFUSION,CAS_ENCWEAKNESS,
      CAS_ENCMINDSTORM,CAS_ENCWEB,CAS_ENCVERTIGO,CAS_ENCBLACKSLEEP,CAS_ENCHIEROPHANY,
      CAS_ENCSOULFLAY,CAS_ENCRUST};
    for(unsigned k=0;k<sizeof curses/sizeof curses[0];k++)
      if(IF_TRUE(N(script_GETCOMBATENCHANTMENTFLAG(g,u,curses[k],0))))
        Run_SETENCHANTMENTFLAG(g,u,curses[k],1,1,CAUSE_DOMAIN_OF_ENCHANTER);
  }
NODOMAINOFENCHANTER:
  // UnitCalcPre.CAS!NODOMAINOFENCHANTER!
  // Sanctify: the unit's race becomes Life, and a clergy unit (custom attribute 2) that is no hero
  // becomes Fantastic.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSANCTIFY,0)),N(0))))goto NOTSANCTIFY;
  SETSTAT(u,CAS_SRACE,0,N(CAS_RCLIFE),CAUSE_SANCTIFY);
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(2)),
                        script_eq(N(script_ISHERO(g,u)),N(0)))))
    SETSTAT(u,CAS_AFANTASTIC,0,N(1),CAUSE_SANCTIFY);
NOTSANCTIFY:
  // UnitCalcPre.CAS!NOTSANCTIFY!
  // Mariner 1 on a sea combat map: Fire Immunity and combat movement +4. Echo of the Deep (Mariner
  // above 1) on a sea map or in a sorcery node: Invisibility, +10% To Defend, Fire Immunity and
  // combat movement +4.
  if(IF_TRUE(script_eq(GS(u,CAS_SMARINER,0),N(0))))goto NOTMARINER;
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_SMARINER,0),N(1)),
                        script_eq(N(script_GETTERRAIN(g,1,11,0)),N(CAS_CTSEA))))){
    SETSTAT(u,CAS_AFIREIMMUNITY,0,N(1),CAUSE_MARINER);
    RAISE(CAS_SCOMBATMAXMOVES,4,CAUSE_MARINER);
    RAISE(CAS_SCOMBATMOVESLEFT,4,CAUSE_MARINER);
    goto NOTMARINER;
  }
  if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SMARINER,0),N(1)),
       script_OR(script_eq(N(script_GETTERRAIN(g,1,12,0)),N(CAS_CTSEA)),
                 script_eq(N(script_GETTERRAIN(g,script_COMBATX(g),script_COMBATY(g),
                   script_COMBATP(g))),N(CAS_LTSORCERYNODE)))))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCINVISIBILITY,0,1,CAUSE_ECHO_OF_THE_DEEP);
    RAISE(CAS_STODEFEND,10,CAUSE_ECHO_OF_THE_DEEP);
    SETSTAT(u,CAS_AFIREIMMUNITY,0,N(1),CAUSE_ECHO_OF_THE_DEEP);
    RAISE(CAS_SCOMBATMAXMOVES,4,CAUSE_ECHO_OF_THE_DEEP);
    RAISE(CAS_SCOMBATMOVESLEFT,4,CAUSE_ECHO_OF_THE_DEEP);
  }
NOTMARINER:
  // UnitCalcPre.CAS!NOTMARINER!
  // Midget Submarine (type 361) on a sea map, Non-Corporeal, in Wraith Form or of a King of the
  // Underworld: Fire and Weapon Immunity, Lightning Resistance, Missile Immunity, Invisibility.
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(361))))goto NOTCOMBATSUBMARINE;
  if(IF_TRUE(script_OR(script_eq(N(script_GETTERRAIN(g,1,11,0)),N(CAS_CTSEA)),
       script_OR(script_gt(GS(u,CAS_ANONCORPOREAL,0),N(0)),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWRAITHFORM,0)),N(0)),
                 script_gt(N(script_HASGLOBAL(g,ARG(W),CAS_GEKINGOFUNDERWORLD)),N(0))))))){
    SETSTAT(u,CAS_AFIREIMMUNITY,0,N(1),CAUSE_MIDGET_SUBMARINE);
    SETSTAT(u,CAS_ALIGHTNINGRESISTANCE,0,N(1),CAUSE_MIDGET_SUBMARINE);
    SETSTAT(u,CAS_AWEAPONIMMUNITY,0,N(1),CAUSE_MIDGET_SUBMARINE);
    SETSTAT(u,CAS_AMISSILEIMMUNITY,0,N(1),CAUSE_MIDGET_SUBMARINE);
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCINVISIBILITY,0,1,CAUSE_MIDGET_SUBMARINE);
  }
NOTCOMBATSUBMARINE:
  // UnitCalcPre.CAS!NOTCOMBATSUBMARINE!
  // Soul Flay: the theoretical level off attack and ranged, twice it off defense and resistance.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSOULFLAY,0)),N(0))))goto NOSOULFLAY;
  {
    const ScriptNum FLAY=THEORECTICALLEVEL;
    LOWER_BY(CAS_SATTACK,FLAY,CAUSE_SOUL_FLAY);
    RAISE_BY(CAS_SATTACKPENALTY,FLAY,CAUSE_SOUL_FLAY);
    LOWER_BY(CAS_SRANGED,FLAY,CAUSE_SOUL_FLAY);
    RAISE_BY(CAS_SRANGEDPENALTY,FLAY,CAUSE_SOUL_FLAY);
    LOWER_BY(CAS_SDEFENSE,script_mul(N(2),FLAY),CAUSE_SOUL_FLAY);
    RAISE_BY(CAS_SDEFENSEPENALTY,script_mul(N(2),FLAY),CAUSE_SOUL_FLAY);
    LOWER_BY(CAS_SRESIST,script_mul(N(2),FLAY),CAUSE_SOUL_FLAY);
    RAISE_BY(CAS_SRESISTPENALTY,script_mul(N(2),FLAY),CAUSE_SOUL_FLAY);
  }
NOSOULFLAY:
  // UnitCalcPre.CAS!NOSOULFLAY!
  // Blood and Iron, on a unit that is not Fantastic: of the wizard's home race or with a Chaos
  // Channels outcome, +10% To Hit and To Defend and +1 resistance; else −1 attack, ranged, defense
  // and resistance. The last penalty store raises the ranged penalty a second time where the
  // resistance penalty is evidently meant; the script is followed.
  if(IF_TRUE(script_OR(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEBLOODANDIRON)),N(0)),
                       script_gt(N(script_BASEFANTASTIC(g,u)),N(0)))))
    goto NOBLOODANDIRON;
  if(IF_TRUE(script_OR(script_eq(GS(u,CAS_SRACE,0),N(script_HOMERACE(g,ARG(W)))),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCCCBREATH,0)),N(0)),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCCCFLIGHT,0)),N(0)),
                 script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCCCARMOR,0)),N(0))))))){
    RAISE(CAS_STOHIT,10,CAUSE_BLOOD_AND_IRON);
    RAISE(CAS_STODEFEND,10,CAUSE_BLOOD_AND_IRON);
    RAISE(CAS_SRESIST,1,CAUSE_BLOOD_AND_IRON);
    RAISE(CAS_SRESISTBUFF,1,CAUSE_BLOOD_AND_IRON);
  }else{
    LOWER_BY(CAS_SATTACK,N(1),CAUSE_BLOOD_AND_IRON);
    RAISE(CAS_SATTACKPENALTY,1,CAUSE_BLOOD_AND_IRON);
    LOWER_BY(CAS_SRANGED,N(1),CAUSE_BLOOD_AND_IRON);
    RAISE(CAS_SRANGEDPENALTY,1,CAUSE_BLOOD_AND_IRON);
    LOWER_BY(CAS_SDEFENSE,N(1),CAUSE_BLOOD_AND_IRON);
    RAISE(CAS_SDEFENSEPENALTY,1,CAUSE_BLOOD_AND_IRON);
    LOWER_BY(CAS_SRESIST,N(1),CAUSE_BLOOD_AND_IRON);
    RAISE(CAS_SRANGEDPENALTY,1,CAUSE_BLOOD_AND_IRON);
  }
NOBLOODANDIRON:
  // UnitCalcPre.CAS!NOBLOODANDIRON!
  // Eternal Night's Poor Vision, while any player holds it: −2 ranged on a unit whose own wizard
  // does not hold it, of a type other than 356, not of the Death race and not Undead.
  if(IF_TRUE(script_eq(ETERNALNIGHTCOUNT,N(0))))goto NOETERNALNIGHT;
  if(IF_TRUE(script_AND(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEETERNALNIGHT)),N(0)),
       script_AND(script_ne(GS(u,CAS_STYPEID,1),N(356)),
       script_AND(script_ne(GS(u,CAS_SRACE,0),N(CAS_RCDEATH)),
                  script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,0)),N(0))))))){
    LOWER_BY(CAS_SRANGED,N(2),CAUSE_POOR_VISION);
    RAISE(CAS_SRANGEDPENALTY,2,CAUSE_POOR_VISION);
  }
NOETERNALNIGHT:
  // UnitCalcPre.CAS!NOETERNALNIGHT!
  // The opponent's Great Unbinding, where the unit's own wizard does not hold it and it has no
  // Spirit Link: a Fantastic, Undead, Chaos-Channelled, Necromancy, Revenant or Vampirism unit
  // loses 20% To Hit and To Defend and 2 resistance.
  if(IF_TRUE(script_OR(N(script_HASGLOBAL(g,ARG(W),CAS_GEGREATUNBINDING)),
       script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSPIRITLINK,0)),N(0)))))
    goto NOTUNBINDING;
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(OPPONENT),CAS_GEGREATUNBINDING)),N(0))))
    goto NOTUNBINDING;
  {
    static const int16_t flags[]={CAS_ENCUNDEAD,CAS_ENCCCBREATH,CAS_ENCCCFLIGHT,CAS_ENCCCARMOR,
      CAS_ENCNECROMANCY,CAS_ENCREVENANT,CAS_ENCVAMPIRISM};
    // The `%OR` chain, grouped to the right: FANTASTIC(U), then each flag test.
    const unsigned last=sizeof flags/sizeof flags[0]-1;
    ScriptNum unbound=script_gt(N(script_GETENCHANTMENTFLAG(g,u,flags[last],0)),N(0));
    for(unsigned k=last;k-->0;)
      unbound=script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,flags[k],0)),N(0)),unbound);
    unbound=script_OR(N(script_FANTASTIC(g,u)),unbound);
    if(IF_TRUE(unbound)){
      LOWER_BY(CAS_STOHIT,N(20),CAUSE_GREAT_UNBINDING);
      LOWER_BY(CAS_STODEFEND,N(20),CAUSE_GREAT_UNBINDING);
      LOWER_BY(CAS_SRESIST,N(2),CAUSE_GREAT_UNBINDING);
      RAISE(CAS_SRESISTPENALTY,2,CAUSE_GREAT_UNBINDING);
    }
  }
NOTUNBINDING:
  // UnitCalcPre.CAS!NOTUNBINDING!
  // The span a hero of the owner on the combat tile enters, up to UnitCalcPre.CAS!NOHEROCOMBAT!:
  // not ported. No unit the cards state is a hero (CLAUDE.md, *Purpose and scope*).
  if(IF_TRUE(script_eq(HEROINCOMBAT,N(0))))goto NOHEROCOMBAT;
  NOT_PORTED("UnitCalcPre.CAS's span for a hero in the combat, to !NOHEROCOMBAT!");
NOHEROCOMBAT:
  // UnitCalcPre.CAS!NOHEROCOMBAT!
  // Rage: +1 attack, and ranged where it has any, per figure lost.
  if(IF_TRUE(script_eq(GS(u,CAS_SRAGE,1),N(0))))goto NORAGE;
  {
    const ScriptNum CASUALTY=script_pct_I(script_div(N(script_GETDAMAGE(g,u,0)),GS(u,CAS_SHP,0)));
    if(IF_TRUE(script_lt(CASUALTY,N(1))))goto NORAGE;
    RAISE_BY(CAS_SATTACK,CASUALTY,CAUSE_RAGE);
    RAISE_BY(CAS_SATTACKBONUS,CASUALTY,CAUSE_RAGE);
    if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,0),N(0)))){
      RAISE_BY(CAS_SRANGED,CASUALTY,CAUSE_RAGE);
      RAISE_BY(CAS_SRANGEDBUFF,CASUALTY,CAUSE_RAGE);
    }
  }
NORAGE:
  // UnitCalcPre.CAS!NORAGE!
  // Prayer with High Prayer on the unit's side: +1 attack, ranged, defense and resistance.
  if(IF_TRUE(script_OR(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGPRAYER,1),N(0)),
                       script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGHIGHPRAYER,1),N(0)))))
    goto NOPRAYER;
  RAISE(CAS_SATTACK,1,CAUSE_STACKED_PRAYER);
  RAISE(CAS_SATTACKBONUS,1,CAUSE_STACKED_PRAYER);
  RAISE(CAS_SRANGED,1,CAUSE_STACKED_PRAYER);
  RAISE(CAS_SRANGEDBUFF,1,CAUSE_STACKED_PRAYER);
  RAISE(CAS_SDEFENSE,1,CAUSE_STACKED_PRAYER);
  RAISE(CAS_SDEFENSEBUFF,1,CAUSE_STACKED_PRAYER);
  RAISE(CAS_SRESIST,1,CAUSE_STACKED_PRAYER);
  RAISE(CAS_SRESISTBUFF,1,CAUSE_STACKED_PRAYER);
NOPRAYER:
  // UnitCalcPre.CAS!NOPRAYER!
  // Rally (`CGRally`) on the unit's side: +2 resistance.
  if(IF_TRUE(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGRALLY,1),N(0))))goto NOUPLIFTSPEECH;
  RAISE(CAS_SRESIST,2,CAUSE_RALLY);
  RAISE(CAS_SRESISTBUFF,2,CAUSE_RALLY);
NOUPLIFTSPEECH:
  // UnitCalcPre.CAS!NOUPLIFTSPEECH!
  // True Light held by either side: a Death or Undead unit −1 attack, ranged, defense and
  // resistance, a Life unit +1; held by the other side, an Illusion attack −10% To Hit.
  if(IF_TRUE(script_AND(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGTRUELIGHT,1),N(0)),
                        script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGTRUELIGHT,2),N(0)))))
    goto NOTRUELIGHT;
  if(IF_TRUE(script_OR(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCDEATH)),
       script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,0)),N(0))))){
    LOWER_BY(CAS_SATTACK,N(1),CAUSE_TRUE_LIGHT);
    RAISE(CAS_SATTACKPENALTY,1,CAUSE_TRUE_LIGHT);
    LOWER_BY(CAS_SRANGED,N(1),CAUSE_TRUE_LIGHT);
    RAISE(CAS_SRANGEDPENALTY,1,CAUSE_TRUE_LIGHT);
    LOWER_BY(CAS_SDEFENSE,N(1),CAUSE_TRUE_LIGHT);
    RAISE(CAS_SDEFENSEPENALTY,1,CAUSE_TRUE_LIGHT);
    LOWER_BY(CAS_SRESIST,N(1),CAUSE_TRUE_LIGHT);
    RAISE(CAS_SRESISTPENALTY,1,CAUSE_TRUE_LIGHT);
  }
  if(IF_TRUE(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCLIFE)))){
    RAISE(CAS_SATTACK,1,CAUSE_TRUE_LIGHT);
    RAISE(CAS_SATTACKBONUS,1,CAUSE_TRUE_LIGHT);
    RAISE(CAS_SRANGED,1,CAUSE_TRUE_LIGHT);
    RAISE(CAS_SRANGEDBUFF,1,CAUSE_TRUE_LIGHT);
    RAISE(CAS_SDEFENSE,1,CAUSE_TRUE_LIGHT);
    RAISE(CAS_SDEFENSEBUFF,1,CAUSE_TRUE_LIGHT);
    RAISE(CAS_SRESIST,1,CAUSE_TRUE_LIGHT);
    RAISE(CAS_SRESISTBUFF,1,CAUSE_TRUE_LIGHT);
  }
  if(IF_TRUE(script_AND(script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGTRUELIGHT,2),N(0)),
       script_OR(script_gt(N(script_GETSTAT_AF(g,u,CAS_AFILLUSION,0,1)),N(0)),
       script_OR(script_gt(N(script_GETSTAT_AF(g,u,CAS_AFILLUSION,0,2)),N(0)),
                 script_gt(N(script_GETSTAT_AF(g,u,CAS_AFILLUSION,0,3)),N(0)))))))
    LOWER_BY(CAS_STOHIT,N(10),CAUSE_TRUE_LIGHT);
NOTRUELIGHT:
  // UnitCalcPre.CAS!NOTRUELIGHT!
  // Plague on the unit's side: −3 attack, ranged and defense, −6 resistance, −10% To Hit.
  if(IF_TRUE(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGPLAGUE,1),N(0))))goto NOPLAGUE;
  LOWER_BY(CAS_SATTACK,N(3),CAUSE_PLAGUE);
  RAISE(CAS_SATTACKPENALTY,3,CAUSE_PLAGUE);
  LOWER_BY(CAS_SRANGED,N(3),CAUSE_PLAGUE);
  RAISE(CAS_SRANGEDPENALTY,3,CAUSE_PLAGUE);
  LOWER_BY(CAS_SDEFENSE,N(3),CAUSE_PLAGUE);
  RAISE(CAS_SDEFENSEPENALTY,3,CAUSE_PLAGUE);
  LOWER_BY(CAS_SRESIST,N(6),CAUSE_PLAGUE);
  RAISE(CAS_SRESISTPENALTY,6,CAUSE_PLAGUE);
  LOWER_BY(CAS_STOHIT,N(10),CAUSE_PLAGUE);
NOPLAGUE:
  // UnitCalcPre.CAS!NOPLAGUE!
  // Goblin Pox held by either side: a unit of base race Goblin −1 attack, ranged and defense; any
  // other −3, and −1 resistance. The condition `(GETSTAT(U,SRace,1)=RCGoblin) )` has a surplus
  // `)`, ignored (CLAUDE.md, *Rulings*: a `.CAS` `IF` whose brackets do not balance).
  if(IF_TRUE(script_AND(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGGOBLINPOX,1),N(0)),
                        script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGGOBLINPOX,2),N(0)))))
    goto NOGOBLINPOX;
  if(IF_TRUE(script_eq(GS(u,CAS_SRACE,1),N(CAS_RCGOBLIN)))){
    LOWER_BY(CAS_SATTACK,N(1),CAUSE_GOBLIN_POX);
    RAISE(CAS_SATTACKPENALTY,1,CAUSE_GOBLIN_POX);
    LOWER_BY(CAS_SRANGED,N(1),CAUSE_GOBLIN_POX);
    RAISE(CAS_SRANGEDPENALTY,1,CAUSE_GOBLIN_POX);
    LOWER_BY(CAS_SDEFENSE,N(1),CAUSE_GOBLIN_POX);
    RAISE(CAS_SDEFENSEPENALTY,1,CAUSE_GOBLIN_POX);
  }else{
    LOWER_BY(CAS_SATTACK,N(3),CAUSE_GOBLIN_POX);
    RAISE(CAS_SATTACKPENALTY,3,CAUSE_GOBLIN_POX);
    LOWER_BY(CAS_SRANGED,N(3),CAUSE_GOBLIN_POX);
    RAISE(CAS_SRANGEDPENALTY,3,CAUSE_GOBLIN_POX);
    LOWER_BY(CAS_SDEFENSE,N(3),CAUSE_GOBLIN_POX);
    RAISE(CAS_SDEFENSEPENALTY,3,CAUSE_GOBLIN_POX);
    LOWER_BY(CAS_SRESIST,N(1),CAUSE_GOBLIN_POX);
    RAISE(CAS_SRESISTPENALTY,1,CAUSE_GOBLIN_POX);
  }
NOGOBLINPOX:{
  // UnitCalcPre.CAS!NOGOBLINPOX!
  // The Specialist retort with a realm's Mastery researched, on a unit of that realm: +10% To Hit
  // and To Defend, +2 resistance.
  if(IF_TRUE(script_eq(N(script_RETORT(g,ARG(W),CAS_SPECIALIST)),N(0))))goto NOTSPECIALIST;
  const ScriptNum race=GS(u,CAS_SRACE,0);
#define MASTERY(s) script_eq(N(script_SPELLSTATE(g,ARG(W),(s))),N(2))
#define FLAG(f) script_gt(N(script_GETENCHANTMENTFLAG(g,u,(f),0)),N(0))
  const ScriptNum nature=script_AND(MASTERY(CAS_SGAIAMASTERY),script_eq(race,N(CAS_RCNATURE)));
  const ScriptNum sorcery=script_AND(MASTERY(CAS_SAETHERMASTERY),
    script_eq(race,N(CAS_RCSORCERY)));
  const ScriptNum life=script_AND(MASTERY(CAS_SLIFEMASTERY),
    script_OR(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCLIFE)),
              script_AND(FLAG(CAS_ENCSANCTIFY),script_eq(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(2)))));
  const ScriptNum chaos=script_AND(MASTERY(CAS_SCHAOSMASTERY),
    script_OR(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCCHAOS)),
    script_OR(FLAG(CAS_ENCCCBREATH),
    script_OR(FLAG(CAS_ENCCCFLIGHT),
    script_OR(FLAG(CAS_ENCCCARMOR),
              script_AND(FLAG(CAS_ENCFIERYFURY),N(script_FANTASTIC(g,u))))))));
  const ScriptNum death=script_AND(MASTERY(CAS_SDEATHMASTERY),
    script_OR(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCDEATH)),
    script_OR(FLAG(CAS_ENCUNDEAD),
    script_OR(FLAG(CAS_ENCREVENANT),FLAG(CAS_ENCVAMPIRISM)))));
#undef FLAG
#undef MASTERY
  if(IF_TRUE(script_OR(nature,script_OR(sorcery,script_OR(life,script_OR(chaos,death)))))){
    RAISE(CAS_STOHIT,10,CAUSE_SPECIALIST_MASTERY);
    RAISE(CAS_STODEFEND,10,CAUSE_SPECIALIST_MASTERY);
    RAISE(CAS_SRESIST,2,CAUSE_SPECIALIST_MASTERY);
    RAISE(CAS_SRESISTBUFF,2,CAUSE_SPECIALIST_MASTERY);
  }
  }
NOTSPECIALIST:{
  // UnitCalcPre.CAS!NOTSPECIALIST!
  // The Guardian retort with Lord Protector researched, outside its owner's turn: +10% To Hit and
  // To Defend, +1 resistance. The condition lacks a `)`, supplied before `THEN` (CLAUDE.md,
  // *Rulings*: a `.CAS` `IF` whose brackets do not balance); grouped to the right, as the
  // interpreter groups (F854.3b.evidence.md), it reads (C=0) %OR (((C>0) %AND (CITYRACE(C) <>
  // HOMERACE(W))) %AND (GETSTAT(U,SRace,1) = HOMERACE(W))). Its operands are evaluated left to
  // right, with no short-circuit. With no city on the tile, C is 0 and CITYRACE(0) reads
  // `Cities[0].Race`, GD+$ADADC6F, byte +$13 of `Lairs[987]` (`Lairs` +$AD8C124, $8C bytes each;
  // F827.evidence.md), which the engine state does not hold. Its value does not decide the
  // condition: `<>` gives 0 or 1 whatever it is, (C>0) is then 0, so the `%AND` is 0, and (C=0)
  // makes the `%OR` 1. The read is not made, and the `%AND` is taken as the 0 every value gives.
  if(IF_TRUE(script_eq(N(script_RETORT(g,ARG(W),CAS_GUARDIAN)),N(0))))goto NOTGUARDIAN;
  if(IF_TRUE(script_OR(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_SLORDPROTECTOR)),N(2)),
                       script_eq(OVERLANDACTIVEPLAYER,W))))
    goto NOTGUARDIAN;
  const ScriptNum no_city=script_eq(C,N(0));
  const ScriptNum city=script_gt(C,N(0));
  const int64_t c=ARG(C);
  const ScriptNum home_race=N(script_HOMERACE(g,ARG(W)));
  const ScriptNum foreign_city=c==0?city
    :script_AND(city,script_ne(N(script_CITYRACE(g,c)),home_race));
  const ScriptNum unit_race=GS(u,CAS_SRACE,1);
  const ScriptNum home_unit=script_eq(unit_race,N(script_HOMERACE(g,ARG(W))));
  if(IF_TRUE(script_OR(no_city,script_AND(foreign_city,home_unit)))){
    RAISE(CAS_STOHIT,10,CAUSE_LORD_PROTECTOR);
    RAISE(CAS_STODEFEND,10,CAUSE_LORD_PROTECTOR);
    RAISE(CAS_SRESIST,1,CAUSE_LORD_PROTECTOR);
    RAISE(CAS_SRESISTBUFF,1,CAUSE_LORD_PROTECTOR);
  }
  }
NOTGUARDIAN:
  // UnitCalcPre.CAS!NOTGUARDIAN!
  // Lucky Star on any unit of the owner on the combat tile, this one among them: +1 attack,
  // ranged, defense and resistance.
  if(IF_TRUE(script_eq(LUCKYSTAR,N(0))))goto NOLUCKYSTAR;
  RAISE(CAS_SATTACK,1,CAUSE_LUCKY_STAR_ALLY);
  RAISE(CAS_SATTACKBONUS,1,CAUSE_LUCKY_STAR_ALLY);
  RAISE(CAS_SRANGED,1,CAUSE_LUCKY_STAR_ALLY);
  RAISE(CAS_SRANGEDBUFF,1,CAUSE_LUCKY_STAR_ALLY);
  RAISE(CAS_SDEFENSE,1,CAUSE_LUCKY_STAR_ALLY);
  RAISE(CAS_SDEFENSEBUFF,1,CAUSE_LUCKY_STAR_ALLY);
  RAISE(CAS_SRESIST,1,CAUSE_LUCKY_STAR_ALLY);
  RAISE(CAS_SRESISTBUFF,1,CAUSE_LUCKY_STAR_ALLY);
NOLUCKYSTAR:
  // UnitCalcPre.CAS!NOLUCKYSTAR!
  // The defenders of the city on the unit's tile: Dishearten Prophecy's −2 resistance; Wall of
  // Fire's magic weapons, +1 attack, ranged (types 1..29) and thrown for a unit that is not
  // Fantastic; the strategic attacker's Gospel of Evangelism, per unrest; the strategic attacker's
  // Lord Liberator, where the city is of its home race or of a race of a city it owns.
  if(IF_TRUE(script_lt(C,N(1))))goto NOTCITY;
  if(IF_TRUE(script_eq(W,A)))goto NOTDEFENDER;
  if(IF_TRUE(script_gt(N(script_CITYENCHANT(g,ARG(C),CAS_CEDISHEARTENPROPHESY)),N(0)))){
    LOWER_BY(CAS_SRESIST,N(2),CAUSE_DISHEARTEN_PROPHECY);
    RAISE(CAS_SRESISTPENALTY,2,CAUSE_DISHEARTEN_PROPHECY);
  }
  if(IF_TRUE(script_lt(N(script_CITYENCHANT(g,ARG(C),CAS_CEWALLOFFIRE)),N(0))))goto NOWALLOFFIRE;
  if(IF_TRUE(script_gt(N(script_BASEFANTASTIC(g,u)),N(0))))goto NOWALLOFFIRE;
  Run_SETENCHANTMENTFLAG(g,u,CAS_ENCMAGIC,0,1,CAUSE_WALL_OF_FIRE_DEFENDER);
  RAISE(CAS_SATTACK,1,CAUSE_WALL_OF_FIRE_DEFENDER);
  RAISE(CAS_SATTACKBONUS,1,CAUSE_WALL_OF_FIRE_DEFENDER);
  if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SRANGEDTYPE,0),N(0)),
                        script_lt(GS(u,CAS_SRANGEDTYPE,0),N(30))))){
    RAISE(CAS_SRANGED,1,CAUSE_WALL_OF_FIRE_DEFENDER);
    RAISE(CAS_SRANGEDBUFF,1,CAUSE_WALL_OF_FIRE_DEFENDER);
  }
  if(IF_TRUE(script_gt(GS(u,CAS_STHROWN,0),N(0))))
    RAISE(CAS_STHROWN,1,CAUSE_WALL_OF_FIRE_DEFENDER);
NOWALLOFFIRE:
  // UnitCalcPre.CAS!NOWALLOFFIRE!
  if(IF_TRUE(script_ne(N(script_CITYENCHANT(g,ARG(C),CAS_CEGOSPELOFEVANGELISM)),A)))
    goto NOTGOSPEL;
  {
    const ScriptNum GOSPELHIT=script_mul(N(2),N(script_GETCITYDATA(g,ARG(C),CAS_CDUNREST)));
    // The literal 0.4, which the interpreter reads as 2/5 (F854.3b.evidence.md).
    const ScriptNum GOSPELRESIST=script_pct_I(script_mul(numformat2(4,10),
      N(script_GETCITYDATA(g,ARG(C),CAS_CDUNREST))));
    LOWER_BY(CAS_STOHIT,GOSPELHIT,CAUSE_GOSPEL_OF_EVANGELISM);
    LOWER_BY(CAS_SRESIST,GOSPELRESIST,CAUSE_GOSPEL_OF_EVANGELISM);
    RAISE_BY(CAS_SRESISTPENALTY,GOSPELRESIST,CAUSE_GOSPEL_OF_EVANGELISM);
  }
NOTGOSPEL:
  // UnitCalcPre.CAS!NOTGOSPEL!
  // Lord Liberator is not offered (user, 2026-11-24): no input states the strategic attacker's
  // research 331, so this test always jumps, and the loop over `MAXCITY` below is never reached.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(A),CAS_SLORDLIBERATOR)),N(2))))goto NOLIBERATOR;
  {
    ScriptNum GUARDIANSUBJECT=N(0);
    ScriptNum CITY=N(1);
    const ScriptNum last=N(script_MAXCITY(g));
    do{
      if(IF_TRUE(script_AND(script_eq(N(script_CITYOWNER(g,ARG(CITY))),A),
           script_eq(N(script_CITYRACE(g,ARG(CITY))),N(script_CITYRACE(g,ARG(C)))))))
        GUARDIANSUBJECT=script_add(GUARDIANSUBJECT,N(1));
    }while(script_NEXT(&CITY,last,N(1)));
    if(IF_TRUE(script_AND(script_ne(N(script_CITYRACE(g,ARG(C))),N(script_HOMERACE(g,ARG(A)))),
                          script_eq(GUARDIANSUBJECT,N(0)))))
      goto NOLIBERATOR;
    LOWER_BY(CAS_SATTACK,N(1),CAUSE_LORD_LIBERATOR);
    RAISE(CAS_SATTACKPENALTY,1,CAUSE_LORD_LIBERATOR);
    LOWER_BY(CAS_SRANGED,N(1),CAUSE_LORD_LIBERATOR);
    RAISE(CAS_SRANGEDPENALTY,1,CAUSE_LORD_LIBERATOR);
    LOWER_BY(CAS_SDEFENSE,N(1),CAUSE_LORD_LIBERATOR);
    RAISE(CAS_SDEFENSEPENALTY,1,CAUSE_LORD_LIBERATOR);
    LOWER_BY(CAS_SRESIST,N(1),CAUSE_LORD_LIBERATOR);
    RAISE(CAS_SRESISTPENALTY,1,CAUSE_LORD_LIBERATOR);
  }
NOLIBERATOR:
  // UnitCalcPre.CAS!NOLIBERATOR!
NOTDEFENDER:
  // UnitCalcPre.CAS!NOTDEFENDER!
NOTCITY:
  // UnitCalcPre.CAS!NOTCITY!
  // The tactical combat's part, while `TACTICALCOMBAT` is raised: before `EnterCombat.CAS` raises
  // it, the strategic combat's (CLAUDE.md, *Rulings*: in Warlord the master variables a script
  // reads).
  if(IF_TRUE(script_eq(N(g->Master.TACTICALCOMBAT),N(0))))goto NOTTACTICALCOMBAT;
  // Gods Play Dices: each dice flag's resistance change.
  if(IF_TRUE(script_eq(N(script_SCORINGOPTION(g,CAS_SGODSPLAYDICES)),N(0))))goto GODNOTPLAYDICE;
  if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE1,0)),N(0)))){
    LOWER_BY(CAS_SRESIST,N(1),CAUSE_GODS_PLAY_DICES);
    RAISE(CAS_SRESISTPENALTY,1,CAUSE_GODS_PLAY_DICES);
  }
  if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE2,0)),N(0)))){
    LOWER_BY(CAS_SRESIST,N(2),CAUSE_GODS_PLAY_DICES);
    RAISE(CAS_SRESISTPENALTY,2,CAUSE_GODS_PLAY_DICES);
  }
  if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE3,0)),N(0)))){
    RAISE(CAS_SRESIST,1,CAUSE_GODS_PLAY_DICES);
    RAISE(CAS_SRESISTBUFF,1,CAUSE_GODS_PLAY_DICES);
  }
  if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE4,0)),N(0)))){
    RAISE(CAS_SRESIST,2,CAUSE_GODS_PLAY_DICES);
    RAISE(CAS_SRESISTBUFF,2,CAUSE_GODS_PLAY_DICES);
  }
GODNOTPLAYDICE:
  // UnitCalcPre.CAS!GODNOTPLAYDICE!
  // Water Elemental (type 158) and type 285 on the unit's own square: ice, swamp or floating
  // ground +1 attack and ranged; sea +2, and thrown half its ranged.
  if(IF_TRUE(script_AND(script_ne(GS(u,CAS_STYPEID,1),N(158)),
                        script_ne(GS(u,CAS_STYPEID,1),N(285)))))
    goto NOTWATERELEMENTALTACTIC;
  if(IF_TRUE(script_OR(script_eq(CT,N(CAS_CTICE)),
       script_OR(script_eq(CT,N(CAS_CTSWAMP)),script_eq(CT,N(CAS_CTFLOATING)))))){
    RAISE(CAS_SATTACK,1,CAUSE_WATER_ELEMENTAL);
    RAISE(CAS_SATTACKBONUS,1,CAUSE_WATER_ELEMENTAL);
    RAISE(CAS_SRANGED,1,CAUSE_WATER_ELEMENTAL);
    RAISE(CAS_SRANGEDBUFF,1,CAUSE_WATER_ELEMENTAL);
    goto NOTWATERELEMENTALTACTIC;
  }
  if(IF_TRUE(script_ne(CT,N(CAS_CTSEA))))goto NOTWATERELEMENTALTACTIC;
  RAISE(CAS_SATTACK,2,CAUSE_WATER_ELEMENTAL);
  RAISE(CAS_SATTACKBONUS,2,CAUSE_WATER_ELEMENTAL);
  RAISE(CAS_SRANGED,2,CAUSE_WATER_ELEMENTAL);
  RAISE(CAS_SRANGEDBUFF,2,CAUSE_WATER_ELEMENTAL);
  RAISE_BY(CAS_STHROWN,script_pct_I(script_div(GS(u,CAS_SRANGED,0),N(2))),CAUSE_WATER_ELEMENTAL);
NOTWATERELEMENTALTACTIC:
  // UnitCalcPre.CAS!NOTWATERELEMENTALTACTIC!
  // Inner Power: Mountaineer.
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEINNERPOWER)),N(0))))goto NOINNERPOWER;
  if(IF_TRUE(script_eq(GS(u,CAS_AMOUNTAINEER,0),N(0))))
    SETSTAT(u,CAS_AMOUNTAINEER,0,N(1),CAUSE_INNER_POWER);
NOINNERPOWER:
  // UnitCalcPre.CAS!NOINNERPOWER!
  // Eye of Storm's base flag: Lord of Storm and Cold Immunity.
  if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCEYEOFSTORM,1)),N(0)))){
    SETSTAT(u,CAS_SLORDOFSTORM,0,N(1),CAUSE_EYE_OF_STORM);
    SETSTAT(u,CAS_ACOLDIMMUNITY,0,N(1),CAUSE_EYE_OF_STORM);
  }
  // Revenant: Death Touch cleared from the attack and ranged flags and Death Touch 0 on melee;
  // regeneration +1, or 1 where it has none (up to `UnitCalcPre.CAS!NOTREVENANT!`).
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCREVENANT,0)),N(0))))goto NOTREVENANT;
  Run_SETSTAT(g,u,CAS_AFDEATHTOUCH,0,100,1,CAUSE_REVENANT);
  Run_SETSTAT(g,u,CAS_AFDEATHTOUCH,0,100,3,CAUSE_REVENANT);
  Run_SETSTAT(g,u,CAS_AFDEATHTOUCH,0,0,2,CAUSE_REVENANT);
  if(IF_TRUE(script_gt(GS(u,CAS_SREGENERATION,0),N(-1))))
    RAISE(CAS_SREGENERATION,1,CAUSE_REVENANT);
  if(IF_TRUE(script_le(GS(u,CAS_SREGENERATION,0),N(-1))))
    SETSTAT(u,CAS_SREGENERATION,0,N(1),CAUSE_REVENANT);
NOTREVENANT:
  // UnitCalcPre.CAS!NOTREVENANT!
  // Mariner Mastery: a water-walking unit on a sea map, combat movement +2.
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEMARINERMASTERY)),N(0))))
    goto NOMARINERMASTERY;
  if(IF_TRUE(script_AND(script_OR(script_gt(GS(u,CAS_AWATERWALKING,1),N(0)),
       script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWATERWALKING,0)),N(0))),
       script_eq(N(script_GETTERRAIN(g,1,11,0)),N(CAS_CTSEA))))){
    RAISE(CAS_SCOMBATMAXMOVES,2,CAUSE_MARINER_MASTERY);
    RAISE(CAS_SCOMBATMOVESLEFT,2,CAUSE_MARINER_MASTERY);
  }
NOMARINERMASTERY:
  // UnitCalcPre.CAS!NOMARINERMASTERY!
  goto ENDOFCOMBAT;
NOTTACTICALCOMBAT:
  // UnitCalcPre.CAS!NOTTACTICALCOMBAT!
  // Water Elemental (type 158) and type 285 on the combat tile: swamp, tundra, river or sorcery
  // node +1 attack and ranged; land types up to 3 +2, and thrown half its ranged.
  if(IF_TRUE(script_AND(script_ne(GS(u,CAS_STYPEID,1),N(158)),
                        script_ne(GS(u,CAS_STYPEID,1),N(285)))))
    goto NOTWATERELEMENTALAUTO;
  if(IF_TRUE(script_OR(script_eq(LT,N(CAS_LTSWAMP)),
       script_OR(script_eq(LT,N(CAS_LTTUNDRA)),
       script_OR(script_eq(LT,N(CAS_LTRIVER)),
       script_OR(script_eq(LT,N(CAS_LTSORCERYNODE)),script_eq(LT,N(CAS_LTRIVERSTART)))))))){
    RAISE(CAS_SATTACK,1,CAUSE_WATER_ELEMENTAL);
    RAISE(CAS_SATTACKBONUS,1,CAUSE_WATER_ELEMENTAL);
    RAISE(CAS_SRANGED,1,CAUSE_WATER_ELEMENTAL);
    RAISE(CAS_SRANGEDBUFF,1,CAUSE_WATER_ELEMENTAL);
    goto NOTWATERELEMENTALAUTO;
  }
  if(IF_TRUE(script_gt(LT,N(3))))goto NOTWATERELEMENTALAUTO;
  RAISE(CAS_SATTACK,2,CAUSE_WATER_ELEMENTAL);
  RAISE(CAS_SATTACKBONUS,2,CAUSE_WATER_ELEMENTAL);
  RAISE(CAS_SRANGED,2,CAUSE_WATER_ELEMENTAL);
  RAISE(CAS_SRANGEDBUFF,2,CAUSE_WATER_ELEMENTAL);
  RAISE_BY(CAS_STHROWN,script_pct_I(script_div(GS(u,CAS_SRANGED,0),N(2))),CAUSE_WATER_ELEMENTAL);
NOTWATERELEMENTALAUTO:
  // UnitCalcPre.CAS!NOTWATERELEMENTALAUTO!
  // The Tactician retort, or a neutral unit under Khan the Conqueror: First Strike, +1 attack and
  // defense. The condition lacks a `)`, supplied before `THEN` (CLAUDE.md, *Rulings*: a `.CAS`
  // `IF` whose brackets do not balance).
  if(IF_TRUE(script_OR(script_gt(N(script_RETORT(g,ARG(W),CAS_TACTICIAN)),N(0)),
       script_AND(script_eq(N(script_SCORINGOPTION(g,CAS_SKHANTHECONQUEROR)),N(1)),
                  script_eq(W,N(CAS_NEUTRALPLAYERID)))))){
    SETSTAT(u,CAS_AFIRSTSTRIKE,0,N(1),CAUSE_TACTICIAN_STRATEGIC);
    RAISE(CAS_SATTACK,1,CAUSE_TACTICIAN_STRATEGIC);
    RAISE(CAS_SATTACKBONUS,1,CAUSE_TACTICIAN_STRATEGIC);
    RAISE(CAS_SDEFENSE,1,CAUSE_TACTICIAN_STRATEGIC);
    RAISE(CAS_SDEFENSEBUFF,1,CAUSE_TACTICIAN_STRATEGIC);
  }
  // The strategic defender's units in a city with Moats: +4 defense and Large Shield, or Missile
  // Immunity where it has one; with Hillfort: +3 defense and Missile Immunity (up to
  // `UnitCalcPre.CAS!ENDOFCOMBAT!`).
  if(IF_TRUE(script_lt(C,N(1))))goto ENDOFCOMBAT;
  if(IF_TRUE(script_AND(N(script_ISBUILT(g,ARG(C),CAS_BMOATS)),script_eq(W,D)))){
    RAISE(CAS_SDEFENSE,4,CAUSE_MOATS);
    RAISE(CAS_SDEFENSEBUFF,4,CAUSE_MOATS);
    if(IF_TRUE(script_gt(GS(u,CAS_ALARGESHIELD,0),N(0))))
      SETSTAT(u,CAS_AMISSILEIMMUNITY,0,N(1),CAUSE_MOATS);
    else SETSTAT(u,CAS_ALARGESHIELD,0,N(1),CAUSE_MOATS);
  }
  if(IF_TRUE(script_AND(N(script_ISBUILT(g,ARG(C),CAS_BHILLFORT)),script_eq(W,D)))){
    RAISE(CAS_SDEFENSE,3,CAUSE_HILLFORT);
    RAISE(CAS_SDEFENSEBUFF,3,CAUSE_HILLFORT);
    SETSTAT(u,CAS_AMISSILEIMMUNITY,0,N(1),CAUSE_HILLFORT);
  }
ENDOFCOMBAT:
  // UnitCalcPre.CAS!ENDOFCOMBAT!
  // Eye of Heaven on the unit's side: True Sight.
  if(IF_TRUE(script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGEYEOFHEAVEN,1),N(0))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCTRUESIGHT,0,1,CAUSE_EYE_OF_HEAVEN);
  return;
  }
NOTCOMBAT:
  // UnitCalcPre.CAS!NOTCOMBAT!
  // Strategic Recall's base overland flag is cleared.
  if(IF_TRUE(script_gt(N(script_GETOLENCHANTMENTFLAG(g,u,CAS_ENCSTRATEGICRECALL,1)),N(0))))
    Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCSTRATEGICRECALL,1,0,CAUSE_STRATEGIC_RECALL);
  // Plane Carry: Plane Shifting, and outside the owner's turn its base flag and Plane Shifting
  // cleared (up to `UnitCalcPre.CAS!NOTPLANECARRY!`).
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCPLANECARRY,1)),N(0))))
    goto NOTPLANECARRY;
  SETSTAT(u,CAS_APLANESHIFTING,0,N(1),CAUSE_PLANE_CARRY);
  if(IF_TRUE(script_eq(OVERLANDACTIVEPLAYER,W)))goto NOTPLANECARRY;
  Run_SETENCHANTMENTFLAG(g,u,CAS_ENCPLANECARRY,1,0,CAUSE_PLANE_CARRY);
  SETSTAT(u,CAS_APLANESHIFTING,0,N(0),CAUSE_PLANE_CARRY);
NOTPLANECARRY:
  // UnitCalcPre.CAS!NOTPLANECARRY!
  if(IF_TRUE(script_ne(OVERLANDACTIVEPLAYER,W)))return;
  UnitCalcPre_CAS_owner_turn(g,U);
}
#undef NMAX

// `UnitCalc.CAS`, which `RecalculateUnits` runs for each unit U after its compiled recalculation
// under `UnitRecalculateScriptEnabled` ($005A65D7). Ported: the whole script but the hero part,
// which `UnitCalc.CAS!NOTSANCTIFY!` enters for a hero, the span a hero of the owner in the combat
// enters, and the Tactical Retreat and Strategic Recall effects, which no card reaches: each halts
// NOT_PORTED. Each label is a C label of the same name, the target of the script's `GOTO`s; a
// `HALT` is a return.
static void UnitCalc_CAS(CasterEngineState *g,int64_t U){
  ROUTINE();
  // The head: UnitCalc.CAS!NOTCCBREATH!-26..-15 "W=(GetStat(U,SOwner,0));"
  // "NMAXCOMBAT=NOFUNITSONTILE(combatP(),combatX(),combatY());"
  const ScriptNum W=GS(U,CAS_SOWNER,0);
  const ScriptNum C=N(script_CITYONTILE_unit(g,U));
  const ScriptNum P=GS(U,CAS_SPLANE,1);
  const ScriptNum OX=GS(U,CAS_SOLX,1);
  const ScriptNum OY=GS(U,CAS_SOLY,1);
  const ScriptNum OLT=N(script_GETTERRAIN(g,ARG(OX),ARG(OY),ARG(P)));
  // `NMAX=NOFUNITSONTILE(P,OX,OY);`, read where the script reads NMAX, as in UnitCalcPre_CAS.
#define NMAX N(script_NOFUNITSONTILE(g,ARG(P),ARG(OX),ARG(OY)))
  const ScriptNum LT=N(script_GETTERRAIN(g,script_COMBATX(g),script_COMBATY(g),
    script_COMBATP(g)));
  // As in UnitCalcPre_CAS: outside combat the count reads `PlayerOn[2, 0, 0]`
  // (`Reference docs/Caster binary/F928.evidence.md`, *Findings*), which the engine state does not
  // hold, and it is read only in the combat part, behind `INCOMBAT(U)`.
  ScriptNum NMAXCOMBAT=N(0);
  if(Iscombat(g))
    NMAXCOMBAT=N(script_NOFUNITSONTILE(g,script_COMBATP(g),script_COMBATX(g),script_COMBATY(g)));
  const ScriptNum ETERNALNIGHTCOUNT=N(g->Master.ETERNALNIGHTCOUNT);
  const ScriptNum ICEAGECOUNT=N(g->Master.ICEAGECOUNT);
  const ScriptNum TIMESTOPCOUNT=N(g->Master.TIMESTOPCOUNT);
  const ScriptNum OVERLANDACTIVEPLAYER=N(g->Master.OVERLANDACTIVEPLAYER);
  const int64_t u=U;
  // The combat part's variables, assigned where the script assigns them.
  ScriptNum A=N(0),D=N(0),CT=N(0),OPPONENT=N(0);
  ScriptNum HEROINCOMBAT=N(0),MECHANICALMASTERBONUS=N(0),CHOSENOFGAIABONUS=N(0),
    CHOSENOFAETHERBONUS=N(0),CHOSENOFCHAOSBONUS=N(0),CHOSENOFLIFEBONUS=N(0),
    CHOSENOFDEATHBONUS=N(0),GOBLIN=N(0),WARBOSS=N(0),ENGINEERS=N(0);
  ScriptNum TREE=N(0),ROCKY=N(0),WET=N(0);

  // Permanent Guardian Wind: Missile Immunity.
  if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCGUARDIANWIND,1)),N(0))))
    SETSTAT(u,CAS_AMISSILEIMMUNITY,0,N(1),CAUSE_GUARDIAN_WIND);
  // Chaos Channels' Fire Breath topped up by the unit's own.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCCCBREATH,0)),N(0))))
    goto NOTCCBREATH;
  if(IF_TRUE(script_eq(GS(u,CAS_SFIREBREATH,1),N(0))))goto NOTCCBREATH;
  SETSTAT(u,CAS_SFIREBREATH,0,script_add(GS(u,CAS_SFIREBREATH,0),GS(u,CAS_SFIREBREATH,1)),
    CAUSE_CHAOS_CHANNELS_BREATH);
NOTCCBREATH:
  // UnitCalc.CAS!NOTCCBREATH!
  // Invisibility: Stealth.
  if(IF_TRUE(script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCINVISIBILITY,0)),N(0)),
                       script_gt(N(script_GETITEMPOWER(g,u,65)),N(0)))))
    SETSTAT(u,CAS_ASTEALTH,0,N(1),CAUSE_INVISIBILITY);
  // Planewalking: Teleporting and Plane Shifting.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCPLANEWALKING,0)),N(0))))
    goto NOTPLANEWALK;
  SETSTAT(u,CAS_ATELEPORTING,0,N(1),CAUSE_PLANEWALKING);
  SETSTAT(u,CAS_APLANESHIFTING,0,N(1),CAUSE_PLANEWALKING);
NOTPLANEWALK:
  // UnitCalc.CAS!NOTPLANEWALK!
  // Venom: Poison Immunity, and Poison 1 or one more.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCVENOM,0)),N(0))))goto NOVENOM;
  SETSTAT(u,CAS_APOISONIMMUNITY,0,N(1),CAUSE_VENOM);
  if(IF_TRUE(script_eq(N(script_GETSTAT_AF(g,u,CAS_AFPOISON,0,1)),N(100))))
    Run_SETSTAT(g,u,CAS_AFPOISON,0,1,1,CAUSE_VENOM);
  else Run_SETSTAT(g,u,CAS_AFPOISON,0,
    ARG(script_add(N(script_GETSTAT_AF(g,u,CAS_AFPOISON,0,1)),N(1))),1,CAUSE_VENOM);
NOVENOM:
  // UnitCalc.CAS!NOVENOM!
  // Focus Magic: a spell charge more where it has one; a Sanctified clergy unit (custom
  // attribute 2) without mana gains 15.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFOCUSMAGIC,0)),N(0))))
    goto NOOLFOCUSMAGIC;
  if(IF_TRUE(script_gt(GS(u,CAS_SSPELLCHARGES,0),N(0))))
    RAISE(CAS_SSPELLCHARGES,1,CAUSE_FOCUS_MAGIC);
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSANCTIFY,0)),N(0))))
    goto NOOLFOCUSMAGIC;
  if(IF_TRUE(script_gt(GS(u,CAS_SMAXMP,0),N(0))))goto NOOLFOCUSMAGIC;
  if(IF_TRUE(script_eq(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(2))))RAISE(CAS_SMAXMP,15,CAUSE_FOCUS_MAGIC);
NOOLFOCUSMAGIC:
  // UnitCalc.CAS!NOOLFOCUSMAGIC!
  // Sanctify: the race Life; a clergy unit gains twice its base resistance as mana. The
  // statement leaves two `(` open, closed at its `;` (F932.evidence.md): the maximum mana plus 2
  // times the resistance less the difference of its buff and its penalty.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSANCTIFY,0)),N(0))))
    goto NOTSANCTIFY;
  if(IF_TRUE(script_ne(GS(u,CAS_SRACE,0),N(CAS_RCLIFE))))
    SETSTAT(u,CAS_SRACE,0,N(CAS_RCLIFE),CAUSE_SANCTIFY);
  if(IF_TRUE(script_ne(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(2))))goto NOTSANCTIFYCLERIC;
  SETSTAT(u,CAS_SMAXMP,0,script_add(GS(u,CAS_SMAXMP,0),script_mul(N(2),
    script_sub(GS(u,CAS_SRESIST,0),script_sub(GS(u,CAS_SRESISTBUFF,0),
      GS(u,CAS_SRESISTPENALTY,0))))),CAUSE_SANCTIFY);
NOTSANCTIFYCLERIC:
  // UnitCalc.CAS!NOTSANCTIFYCLERIC!
NOTSANCTIFY:
  // UnitCalc.CAS!NOTSANCTIFY!
  if(IF_TRUE(script_eq(N(script_ISHERO(g,u)),N(0))))goto NOTHEROMP;
  // The hero part, up to UnitCalc.CAS!NOTHEROMP!: not ported.
  NOT_PORTED("UnitCalc.CAS's hero part");
NOTHEROMP:
  // UnitCalc.CAS!NOTHEROMP!
  // A base Undead unit's spell ability 125 becomes 256 on the base record.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,1)),N(0))))goto NOTUNDEAD;
  if(IF_TRUE(script_eq(GS(u,CAS_SSPELLABILITY,1),N(125))))
    SETSTAT(u,CAS_SSPELLABILITY,1,N(256),CAUSE_UNDEAD);
NOTUNDEAD:
  // UnitCalc.CAS!NOTUNDEAD!
  // A base Lifted Ship: Flying.
  if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCLIFTEDSHIP,1)),N(0))))
    SETSTAT(u,CAS_AFLYING,0,N(1),CAUSE_LIFTED_SHIP);
  if(IF_TRUE(script_eq(N(script_INCOMBAT(g,u)),N(0))))goto NOCOMBAT;
  // The combat part.
  A=N(script_ATTACKER(g));
  D=N(script_DEFENDER(g));
  {
    OPPONENT=script_sub(script_add(N(script_ATTACKER(g)),N(script_DEFENDER(g))),W);
    const ScriptNum CBX=GS(u,CAS_SCOX,1);
    const ScriptNum CBY=GS(u,CAS_SCOY,1);
    const ScriptNum OVERX=N(script_COMBATX(g));
    const ScriptNum OVERY=N(script_COMBATY(g));
    const ScriptNum PLANE=N(script_COMBATP(g));
    // `CT=GETTERRAIN(CBX,CBY,0)`, the unit's own square (script_unit_square).
    CT=N(script_unit_square(g,u));
    (void)CBX;(void)CBY;(void)OVERX;(void)OVERY;(void)PLANE;
  }
  // The owner's heroes on the combat tile, and the best of each of their realm abilities.
  {
    ScriptNum n=N(1);
    do{
      const int64_t UOT=script_UNITONTILE(g,script_COMBATP(g),script_COMBATX(g),
        script_COMBATY(g),ARG(n));
      if(IF_TRUE(script_eq(N(script_ISHERO(g,UOT)),N(0))))goto NOTOURHERO;
      if(IF_TRUE(script_eq(N(script_ALIVE(g,UOT)),N(0))))goto NOTOURHERO;
      if(IF_TRUE(script_ne(GS(UOT,CAS_SOWNER,0),W)))goto NOTOURHERO;
      HEROINCOMBAT=script_add(HEROINCOMBAT,N(1));
#define BEST(var,k) \
      if(IF_TRUE(script_gt(N(script_GETHEAB(g,UOT,(k))),(var))))var=N(script_GETHEAB(g,UOT,(k)))
      BEST(MECHANICALMASTERBONUS,CAS_HAMECHANICALMASTER);
      BEST(CHOSENOFGAIABONUS,CAS_HACHOSENOFGAIA);
      BEST(CHOSENOFAETHERBONUS,CAS_HACHOSENOFAETHER);
      BEST(CHOSENOFCHAOSBONUS,CAS_HACHOSENOFCHAOS);
      BEST(CHOSENOFLIFEBONUS,CAS_HACHOSENOFLIFE);
      BEST(CHOSENOFDEATHBONUS,CAS_HACHOSENOFDEATH);
#undef BEST
NOTOURHERO:
      // UnitCalc.CAS!NOTOURHERO!
      ;
    }while(script_NEXT(&n,NMAXCOMBAT,N(1)));
    // The off-card units of the card's side (ally_units) are no heroes: their visits count none.
  }
  (void)MECHANICALMASTERBONUS;(void)CHOSENOFGAIABONUS;(void)CHOSENOFAETHERBONUS;
  (void)CHOSENOFCHAOSBONUS;(void)CHOSENOFLIFEBONUS;(void)CHOSENOFDEATHBONUS;
  // A unit of base race Goblin: the owner's Goblins on the combat tile, 3 each, and its Warbosses
  // (type 350); a Goblin that is Fantastic loses it on the base record; a Poxbearers unit (type
  // 358) sets Goblin Pox on its side; with a Warboss, To Hit and To Defend + the count, at most 20
  // (up to `UnitCalc.CAS!NOTGOBLINCOUNT!`).
  if(IF_TRUE(script_ne(GS(u,CAS_SRACE,1),N(CAS_RCGOBLIN))))goto NOTGOBLINCOUNT;
  {
    ScriptNum n=N(1);
    do{
      const int64_t UOT=script_UNITONTILE(g,script_COMBATP(g),script_COMBATX(g),
        script_COMBATY(g),ARG(n));
      if(IF_TRUE(script_ne(GS(UOT,CAS_SOWNER,0),W)))goto NOTCOUNTGOBLIN;
      if(IF_TRUE(script_ne(GS(UOT,CAS_SRACE,1),N(CAS_RCGOBLIN))))goto NOTCOUNTGOBLIN;
      GOBLIN=script_add(GOBLIN,N(3));
      if(IF_TRUE(script_eq(GS(UOT,CAS_STYPEID,1),N(350))))WARBOSS=script_add(WARBOSS,N(1));
NOTCOUNTGOBLIN:
      // UnitCalc.CAS!NOTCOUNTGOBLIN!
      ;
    }while(script_NEXT(&n,NMAXCOMBAT,N(1)));
    // The off-card units of the card's side (ally_units): its Goblins, 3 each, and its Warboss.
    AllyUnit ally[ALLY_UNITS_MAX];
    const int allies=ally_units(g,ally);
    for(int k=0;k<allies;k++){
      if(IF_TRUE(script_ne(N(g->card),W)))continue;
      if(IF_TRUE(script_eq(N(ally[k].goblin),N(0))))continue;
      GOBLIN=script_add(GOBLIN,N(3));
      if(IF_TRUE(script_gt(N(ally[k].warboss),N(0))))WARBOSS=script_add(WARBOSS,N(1));
    }
  }
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCGOBLIN)),
                        script_eq(GS(u,CAS_AFANTASTIC,1),N(1)))))
    SETSTAT(u,CAS_AFANTASTIC,1,N(0),CAUSE_GOBLIN_NOT_FANTASTIC);
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_STYPEID,1),N(358)),
       script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGGOBLINPOX,1),N(0)))))
    Run_SETCOMBATGLOBAL(g,ARG(W),CAS_CGGOBLINPOX,1,1,CAUSE_GOBLIN_POX);
  if(IF_TRUE(script_eq(WARBOSS,N(0))))goto NOWARBOSS;
  if(IF_TRUE(script_gt(GOBLIN,N(20))))GOBLIN=N(20);
  // Each statement leaves a `(` open, closed where the next statement begins (F932.evidence.md).
  RAISE_BY(CAS_STOHIT,GOBLIN,CAUSE_GOBLIN_WARBOSS);
  RAISE_BY(CAS_STODEFEND,GOBLIN,CAUSE_GOBLIN_WARBOSS);
NOWARBOSS:
  // UnitCalc.CAS!NOWARBOSS!
NOTGOBLINCOUNT:
  // UnitCalc.CAS!NOTGOBLINCOUNT!
  // A mechanical unit (custom attribute 1) with an engineer of the owner on the combat tile, this
  // one among them: +20% To Hit and +10% To Defend.
  if(IF_TRUE(script_ne(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(1))))goto NOTENGINEERCOUNT;
  {
    ScriptNum n=N(1);
    do{
      const int64_t UOT=script_UNITONTILE(g,script_COMBATP(g),script_COMBATX(g),
        script_COMBATY(g),ARG(n));
      if(IF_TRUE(script_ne(GS(UOT,CAS_SOWNER,0),W)))goto NOTCOUNTMECHANIC;
      {
        // The `%OR` chain, grouped to the right: Mechanical Master, then each type test.
        static const int16_t engineers[]={52,78,110,117,144,292,357,363};
        const unsigned last=sizeof engineers/sizeof engineers[0]-1;
        ScriptNum engineer=script_eq(GS(UOT,CAS_STYPEID,1),N(engineers[last]));
        for(unsigned k=last;k-->0;)
          engineer=script_OR(script_eq(GS(UOT,CAS_STYPEID,1),N(engineers[k])),engineer);
        engineer=script_OR(script_gt(N(script_GETHEAB(g,UOT,CAS_HAMECHANICALMASTER)),N(0)),
          engineer);
        if(IF_TRUE(engineer))ENGINEERS=script_add(ENGINEERS,N(1));
      }
NOTCOUNTMECHANIC:
      // UnitCalc.CAS!NOTCOUNTMECHANIC!
      ;
    }while(script_NEXT(&n,NMAXCOMBAT,N(1)));
    // The off-card units of the card's side (ally_units): its engineer.
    AllyUnit ally[ALLY_UNITS_MAX];
    const int allies=ally_units(g,ally);
    for(int k=0;k<allies;k++){
      if(IF_TRUE(script_ne(N(g->card),W)))continue;
      if(IF_TRUE(script_gt(N(ally[k].engineer),N(0))))ENGINEERS=script_add(ENGINEERS,N(1));
    }
  }
  // Each statement leaves a `(` open, closed where the next statement begins (F932.evidence.md).
  if(IF_TRUE(script_gt(ENGINEERS,N(0)))){
    RAISE(CAS_STOHIT,20,CAUSE_ENGINEERS);
    RAISE(CAS_STODEFEND,10,CAUSE_ENGINEERS);
  }
NOTENGINEERCOUNT:
  // UnitCalc.CAS!NOTENGINEERCOUNT!
  // Weakness: −3 Fire and Lightning Breath.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWEAKNESS,0)),N(0))))
    goto NOTWEAKNESS;
  LOWER_BY(CAS_SFIREBREATH,N(3),CAUSE_WEAKNESS);
  LOWER_BY(CAS_SLIGHTNINGBREATH,N(3),CAUSE_WEAKNESS);
NOTWEAKNESS:
  // UnitCalc.CAS!NOTWEAKNESS!
  // Zeal, but with item power 78: First Strike and Negate First Strike.
  if(IF_TRUE(script_OR(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCZEAL,0)),N(0)),
                       script_gt(N(script_GETITEMPOWER(g,u,78)),N(0)))))
    goto NOTZEAL;
  SETSTAT(u,CAS_AFIRSTSTRIKE,0,N(1),CAUSE_ZEAL);
  SETSTAT(u,CAS_ANEGATEFIRSTSTRIKE,0,N(1),CAUSE_ZEAL);
NOTZEAL:
  // UnitCalc.CAS!NOTZEAL!
  // True Sight: +5% To Hit ranged. Flame Blade's calculated combat flag: +1 Fire Breath.
  if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCTRUESIGHT,0)),N(0))))
    RAISE(CAS_STORANGED,5,CAUSE_TRUE_SIGHT);
  if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCFLAMEBLADE,0)),N(0))))
    RAISE(CAS_SFIREBREATH,1,CAUSE_FLAME_BLADE);
  // Angelic Guardians: a Life or non-Fantastic unit without Exorcise gains it, a Life unit's at
  // −1; one with Exorcise has it 2 better, a Life unit's 3 (up to
  // `UnitCalc.CAS!NOANGELICGUARDIAN!`).
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEANGELICGUARDIANS)),N(0))))
    goto NOANGELICGUARDIAN;
  if(IF_TRUE(script_eq(N(script_GETSTAT_AF(g,u,CAS_AFEXORCISE,0,1)),N(100)))){
    if(IF_TRUE(script_OR(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCLIFE)),
                         script_eq(N(script_BASEFANTASTIC(g,u)),N(0)))))
      Run_SETSTAT(g,u,CAS_AFEXORCISE,0,
        ARG(script_sub(N(0),script_eq(GS(u,CAS_SRACE,0),N(CAS_RCLIFE)))),1,
        CAUSE_ANGELIC_GUARDIANS);
  }else Run_SETSTAT(g,u,CAS_AFEXORCISE,0,
    ARG(script_sub(N(script_GETSTAT_AF(g,u,CAS_AFEXORCISE,0,1)),
      script_add(N(2),script_eq(GS(u,CAS_SRACE,0),N(CAS_RCLIFE))))),1,CAUSE_ANGELIC_GUARDIANS);
NOANGELICGUARDIAN:
  // UnitCalc.CAS!NOANGELICGUARDIAN!
  // A Night Goblin (type 356) under Eternal Night or Darkness: +10% To Hit and To Defend.
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(356))))goto NOTNIGHTGOBLIN;
  if(IF_TRUE(script_OR(script_gt(ETERNALNIGHTCOUNT,N(0)),
       script_OR(script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGDARKNESS,1),N(0)),
                 script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGDARKNESS,2),N(0)))))){
    RAISE(CAS_STOHIT,10,CAUSE_NIGHT_GOBLIN);
    RAISE(CAS_STODEFEND,10,CAUSE_NIGHT_GOBLIN);
  }
NOTNIGHTGOBLIN:
  // UnitCalc.CAS!NOTNIGHTGOBLIN!
  // The span a hero of the owner on the combat tile enters, up to UnitCalc.CAS!NOHERO!: not
  // ported. No unit the cards state is a hero (CLAUDE.md, *Purpose and scope*).
  if(IF_TRUE(script_eq(HEROINCOMBAT,N(0))))goto NOHERO;
  NOT_PORTED("UnitCalc.CAS's span for a hero in the combat, to !NOHERO!");
NOHERO:
  // UnitCalc.CAS!NOHERO!
  // The city on the unit's tile. Its strategic defender's units: Tree of Life's regeneration of
  // at least 0; in a tactical combat, Hive Network's Merging and Baray's Water Walking. The
  // strategic attacker's: Cloud of Shadow's −10% To Defend.
  if(IF_TRUE(script_lt(C,N(1))))goto NOTCITY;
  if(IF_TRUE(script_eq(W,A)))goto NOTDEFENDER;
  if(IF_TRUE(script_AND(N(script_ISBUILT(g,ARG(C),CAS_BTREEOFLIFE)),
                        script_lt(GS(u,CAS_AREGENERATION,0),N(0)))))
    SETSTAT(u,CAS_AREGENERATION,0,N(0),CAUSE_TREE_OF_LIFE);
  if(IF_TRUE(script_eq(N(g->Master.TACTICALCOMBAT),N(0))))goto NOTCITY;
  if(IF_TRUE(script_AND(N(script_ISBUILT(g,ARG(C),CAS_BHIVENETWORK)),
       script_AND(script_eq(W,D),script_eq(GS(u,CAS_AMERGING,0),N(0))))))
    SETSTAT(u,CAS_AMERGING,0,N(1),CAUSE_HIVE_NETWORK);
  if(IF_TRUE(script_AND(N(script_ISBUILT(g,ARG(C),CAS_BBARAY)),
       script_AND(script_eq(W,D),script_eq(GS(u,CAS_AWATERWALKING,0),N(0))))))
    SETSTAT(u,CAS_AWATERWALKING,0,N(1),CAUSE_BARAY);
  goto NOTCITY;
NOTDEFENDER:
  // UnitCalc.CAS!NOTDEFENDER!
  if(IF_TRUE(script_gt(N(script_CITYENCHANT(g,ARG(C),CAS_CECLOUDOFSHADOW)),N(-1))))
    LOWER_BY(CAS_STODEFEND,N(10),CAUSE_CLOUD_OF_SHADOW);
NOTCITY:
  // UnitCalc.CAS!NOTCITY!
  // The tactical combat's part, while `TACTICALCOMBAT` is raised (UnitCalcPre_CAS).
  if(IF_TRUE(script_eq(N(g->Master.TACTICALCOMBAT),N(0))))goto ENDOFTACTICALCOMBAT;
  // Rust: −3 attack, thrown 0, no Large Shield, and −3 ranged for a ranged type 1..29.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCRUST,0)),N(0))))goto NOTRUST;
  LOWER_BY(CAS_SATTACK,N(3),CAUSE_RUST);
  RAISE(CAS_SATTACKPENALTY,3,CAUSE_RUST);
  SETSTAT(u,CAS_STHROWN,0,N(0),CAUSE_RUST);
  SETSTAT(u,CAS_ALARGESHIELD,0,N(0),CAUSE_RUST);
  if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SRANGEDTYPE,0),N(0)),
                        script_lt(GS(u,CAS_SRANGEDTYPE,0),N(30))))){
    LOWER_BY(CAS_SRANGED,N(3),CAUSE_RUST);
    RAISE(CAS_SRANGEDPENALTY,3,CAUSE_RUST);
  }
NOTRUST:
  // UnitCalc.CAS!NOTRUST!
  // Focus Magic in combat: Stoning Touch and Death Touch move from the attack flags to the melee
  // flags.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFOCUSMAGIC,0)),N(0))))
    goto NOTFOCUSMAGIC;
  if(IF_TRUE(script_lt(N(script_GETSTAT_AF(g,u,CAS_AFSTONINGTOUCH,0,1)),N(100)))){
    const ScriptNum STONET=N(script_GETSTAT_AF(g,u,CAS_AFSTONINGTOUCH,0,1));
    Run_SETSTAT(g,u,CAS_AFSTONINGTOUCH,0,100,1,CAUSE_FOCUS_MAGIC);
    Run_SETSTAT(g,u,CAS_AFSTONINGTOUCH,0,100,3,CAUSE_FOCUS_MAGIC);
    Run_SETSTAT(g,u,CAS_AFSTONINGTOUCH,0,ARG(STONET),2,CAUSE_FOCUS_MAGIC);
  }
  if(IF_TRUE(script_lt(N(script_GETSTAT_AF(g,u,CAS_AFDEATHTOUCH,0,1)),N(100)))){
    const ScriptNum DEATHT=N(script_GETSTAT_AF(g,u,CAS_AFDEATHTOUCH,0,1));
    Run_SETSTAT(g,u,CAS_AFDEATHTOUCH,0,100,1,CAUSE_FOCUS_MAGIC);
    Run_SETSTAT(g,u,CAS_AFDEATHTOUCH,0,100,3,CAUSE_FOCUS_MAGIC);
    Run_SETSTAT(g,u,CAS_AFDEATHTOUCH,0,ARG(DEATHT),2,CAUSE_FOCUS_MAGIC);
  }
NOTFOCUSMAGIC:
  // UnitCalc.CAS!NOTFOCUSMAGIC!
  // Bloodlust [237] (`EncFrenzy`): the calculated Blood Lust flag, and cast in combat, the base
  // combat No Heal flag.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFRENZY,0)),N(0))))goto NOTFRENZY;
  Run_SETENCHANTMENTFLAG(g,u,CAS_ENCBLOODLUST,0,1,CAUSE_BLOOD_LUST);
  if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCFRENZY,0)),N(0))))
    Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCNOHEAL,1,1,CAUSE_BLOOD_LUST);
NOTFRENZY:
  // UnitCalc.CAS!NOTFRENZY!
  // Buried: −10% To Defend.
  if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCBURIED,0)),N(0))))
    LOWER_BY(CAS_STODEFEND,N(10),CAUSE_BURIED);
  // Aether Surge on the unit's side: +10 mana for a unit in combat, and a spell recharge of at
  // most 4 (up to `UnitCalc.CAS!NOAETHERSURGE!`).
  if(IF_TRUE(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGAETHERSURGE,1),N(0))))
    goto NOAETHERSURGE;
  if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCINCOMBAT,0)),N(0))))
    RAISE(CAS_SMAXMP,10,CAUSE_AETHER_SURGE);
  if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SSPELLABILITY,0),N(0)),
                        script_gt(GS(u,CAS_SSPELLRECHARGE,0),N(4)))))
    SETSTAT(u,CAS_SSPELLRECHARGE,0,N(4),CAUSE_AETHER_SURGE);
NOAETHERSURGE:
  // UnitCalc.CAS!NOAETHERSURGE!
  // Hurricane held by either side, on a unit without Lord of Storm: no Flying; To Hit with breath
  // −15% and thrown and ranged −10% per strength, 1 and 1 per holding side; a sailing unit loses a
  // quarter of its combat movement per strength.
  if(IF_TRUE(script_AND(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGHURRICANE,1),N(0)),
                        script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGHURRICANE,2),N(0)))))
    goto NOHURRICANE;
  if(IF_TRUE(script_gt(GS(u,CAS_SLORDOFSTORM,0),N(0))))goto NOHURRICANE;
  {
    ScriptNum HURRICANESTR=N(1);
    if(IF_TRUE(script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGHURRICANE,1),N(0))))
      HURRICANESTR=script_add(HURRICANESTR,N(1));
    if(IF_TRUE(script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGHURRICANE,2),N(0))))
      HURRICANESTR=script_add(HURRICANESTR,N(1));
    SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_HURRICANE);
    LOWER_BY(CAS_STOBREATH,script_mul(N(15),HURRICANESTR),CAUSE_HURRICANE);
    LOWER_BY(CAS_STOTHROWN,script_mul(N(10),HURRICANESTR),CAUSE_HURRICANE);
    LOWER_BY(CAS_STORANGED,script_mul(N(10),HURRICANESTR),CAUSE_HURRICANE);
    if(IF_TRUE(script_eq(GS(u,CAS_ASAILING,0),N(0))))goto NOHURRICANE;
    // `a*(s)/4`, grouped to the right: a times s/4.
    LOWER_BY(CAS_SCOMBATMAXMOVES,script_pct_I(script_mul(GS(u,CAS_SCOMBATMAXMOVES,0),
      script_div(HURRICANESTR,N(4)))),CAUSE_HURRICANE);
    LOWER_BY(CAS_SCOMBATMOVESLEFT,script_pct_I(script_mul(GS(u,CAS_SCOMBATMAXMOVES,0),
      script_div(HURRICANESTR,N(4)))),CAUSE_HURRICANE);
  }
NOHURRICANE:
  // UnitCalc.CAS!NOHURRICANE!
  // The opponent's Temporal Twist: no First Strike, Negate First Strike or Teleporting, and
  // combat movement cut. The `%AND`s and `%OR`s are grouped to the right.
  if(IF_TRUE(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGTEMPORALTWIST,2),N(0))))
    goto NOTEMPORALTWIST;
  SETSTAT(u,CAS_AFIRSTSTRIKE,0,N(0),CAUSE_TEMPORAL_TWIST);
  SETSTAT(u,CAS_ANEGATEFIRSTSTRIKE,0,N(0),CAUSE_TEMPORAL_TWIST);
  SETSTAT(u,CAS_ATELEPORTING,0,N(0),CAUSE_TEMPORAL_TWIST);
  {
#define ENTANGLED script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGENTANGLE,2),N(0))
#define FREE script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGENTANGLE,2),N(0))
#define BF script_BASEFANTASTIC(g,u)
#define MOVES GS(u,CAS_SCOMBATMAXMOVES,0)
    if(IF_TRUE(script_AND(script_OR(FREE,script_gt(GS(u,CAS_ANONCORPOREAL,0),N(0))),
         script_OR(script_AND(script_gt(N(BF),N(0)),script_lt(MOVES,N(5))),
                   script_AND(script_eq(N(BF),N(0)),script_lt(MOVES,N(3)))))))
      SETSTAT(u,CAS_SCOMBATMAXMOVES,0,N(1),CAUSE_TEMPORAL_TWIST);
    if(IF_TRUE(script_AND(script_gt(N(BF),N(0)),
         script_OR(script_AND(ENTANGLED,script_eq(GS(u,CAS_ANONCORPOREAL,0),N(0))),
                   script_gt(MOVES,N(4))))))
      LOWER_BY(CAS_SCOMBATMAXMOVES,N(4),CAUSE_TEMPORAL_TWIST);
    if(IF_TRUE(script_AND(script_eq(N(BF),N(0)),
         script_OR(script_AND(ENTANGLED,script_eq(GS(u,CAS_ANONCORPOREAL,0),N(0))),
                   script_gt(MOVES,N(2))))))
      LOWER_BY(CAS_SCOMBATMAXMOVES,N(2),CAUSE_TEMPORAL_TWIST);
#undef MOVES
#undef BF
#undef FREE
#undef ENTANGLED
  }
NOTEMPORALTWIST:
  // UnitCalc.CAS!NOTEMPORALTWIST!
  // Tangling Root (custom attribute 3) sets Sailing or clears Sailing and Water Walking on each
  // enemy unit in combat within one square of it, over every unit of the game (`MAXUNIT()`): it
  // writes the other side's units, which the card's preparation does not hold.
  if(IF_TRUE(script_ne(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(3))))goto NOTANGLINGROOT;
  SUPPORT_GAP("UnitCalc.CAS's Tangling Root block writes the units of the other side, which no "
    "card's preparation states.");
NOTANGLINGROOT:
  // UnitCalc.CAS!NOTANGLINGROOT!
  // The unit's square on the combat map: trees, rock or wet ground.
  TREE=script_OR(script_eq(CT,N(CAS_CTFOREST)),script_eq(CT,N(CAS_CTPINE)));
  ROCKY=script_OR(script_eq(CT,N(CAS_CTROCK2)),script_eq(CT,N(CAS_CTMOUNTAIN)));
  WET=script_OR(script_eq(CT,N(CAS_CTICE)),script_eq(CT,N(CAS_CTSWAMP)));
  {
    // Favored terrain: a Forester in trees, a Mountaineer on rock or a water walker on wet ground
    // (`UnitCalc.CAS!TACTICIANEFFECT!-10 "IF ( ( (GETSTAT(U,AForester,0)>0) %AND TREE )"`); the
    // `%OR`s are grouped to the right (`Reference docs/Caster binary/F854.3b.evidence.md`).
#define FAVORED script_OR(script_AND(script_gt(GS(u,CAS_AFORESTER,0),N(0)),TREE), \
      script_OR(script_AND(script_gt(GS(u,CAS_AMOUNTAINEER,0),N(0)),ROCKY), \
                script_AND(script_gt(GS(u,CAS_AWATERWALKING,0),N(0)),WET)))
    // The Tactician retort, or a neutral unit under Khan the Conqueror. The condition lacks two
    // `)`, supplied before `THEN` (CLAUDE.md, *Rulings*: a `.CAS` `IF` whose brackets do not
    // balance).
    if(IF_TRUE(script_OR(script_gt(N(script_RETORT(g,ARG(W),CAS_TACTICIAN)),N(0)),
         script_AND(script_eq(N(script_SCORINGOPTION(g,CAS_SKHANTHECONQUEROR)),N(1)),
                    script_eq(W,N(CAS_NEUTRALPLAYERID))))))
      goto TACTICIANEFFECT;
    // Without it: +5% To Hit and +1 defense on favored terrain.
    if(IF_TRUE(FAVORED)){
      RAISE(CAS_STOHIT,5,CAUSE_FAVORED_TERRAIN);
      RAISE(CAS_SDEFENSE,1,CAUSE_FAVORED_TERRAIN);
      RAISE(CAS_SDEFENSEBUFF,1,CAUSE_FAVORED_TERRAIN);
    }
    goto ENDOFTACTICIANEFFECT;
TACTICIANEFFECT:
    // UnitCalc.CAS!TACTICIANEFFECT!
    // With it: First Strike, Negate First Strike, +10% To Hit and +2 defense on favored terrain;
    // First Strike for a Teleporting unit and Negate First Strike for a Non-Corporeal one.
    if(IF_TRUE(FAVORED)){
      SETSTAT(u,CAS_AFIRSTSTRIKE,0,N(1),CAUSE_TACTICIAN_TACTICAL);
      SETSTAT(u,CAS_ANEGATEFIRSTSTRIKE,0,N(1),CAUSE_TACTICIAN_TACTICAL);
      RAISE(CAS_STOHIT,10,CAUSE_TACTICIAN_TACTICAL);
      RAISE(CAS_SDEFENSE,2,CAUSE_TACTICIAN_TACTICAL);
      RAISE(CAS_SDEFENSEBUFF,2,CAUSE_TACTICIAN_TACTICAL);
    }
    if(IF_TRUE(script_AND(script_gt(GS(u,CAS_ATELEPORTING,0),N(0)),
                          script_eq(GS(u,CAS_AFIRSTSTRIKE,0),N(0)))))
      SETSTAT(u,CAS_AFIRSTSTRIKE,0,N(1),CAUSE_TACTICIAN_TACTICAL);
    if(IF_TRUE(script_AND(script_gt(GS(u,CAS_ANONCORPOREAL,0),N(0)),
                          script_eq(GS(u,CAS_ANEGATEFIRSTSTRIKE,0),N(0)))))
      SETSTAT(u,CAS_ANEGATEFIRSTSTRIKE,0,N(1),CAUSE_TACTICIAN_TACTICAL);
#undef FAVORED
  }
ENDOFTACTICIANEFFECT:
  // UnitCalc.CAS!ENDOFTACTICIANEFFECT!
  // The Sacred Ancient (type 270), without its owner's Wind Mastery or Flight: Sailing and combat
  // movement 1.
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(270))))goto NOTSACREDANCIENT;
  if(IF_TRUE(script_AND(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEWINDMASTERY)),N(0)),
       script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFLIGHT,0)),N(0))))){
    SETSTAT(u,CAS_ASAILING,0,N(1),CAUSE_SACRED_ANCIENT);
    SETSTAT(u,CAS_SCOMBATMAXMOVES,0,N(1),CAUSE_SACRED_ANCIENT);
    SETSTAT(u,CAS_SCOMBATMOVESLEFT,0,N(1),CAUSE_SACRED_ANCIENT);
  }
NOTSACREDANCIENT:
  // UnitCalc.CAS!NOTSACREDANCIENT!
  // The first turn's effects, while `COMBATTURN` is 0 (CLAUDE.md, *Rulings*: in Warlord the master
  // variables a script reads).
  if(IF_TRUE(script_gt(N(g->Master.COMBATTURN),N(0))))goto NOTFIRSTTURN;
  // A base Lifted Ship is dropped: the base flag cleared, and no Flying.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCLIFTEDSHIP,1)),N(0))))goto DROPSHIP;
  Run_SETENCHANTMENTFLAG(g,u,CAS_ENCLIFTEDSHIP,1,0,CAUSE_LIFTED_SHIP_DROPPED);
  SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_LIFTED_SHIP_DROPPED);
DROPSHIP:
  // UnitCalc.CAS!DROPSHIP!
  // The strategic defender's unit in Stasis, or under the strategic attacker's sneak attack
  // (`SNEAKATTACK`, with Tactician against a defender without it), skips its first turn.
  if(IF_TRUE(script_AND(script_eq(W,D),
       script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSTASISCOMBAT,1)),N(0)))))
    goto SKIPFIRSTTURN;
  if(IF_TRUE(script_eq(W,A)))goto NOTSNEAKATTACK;
  // The test reads both cards' wizards' Tactician retorts, the other card's a fixed setting from
  // its control (CLAUDE.md, *Rulings*: in Warlord a script's read of the other card's wizard).
  // The `%OR`s are grouped to the right (`Reference docs/Caster binary/F854.3b.evidence.md`).
  if(IF_TRUE(script_OR(script_eq(N(g->Master.SNEAKATTACK),N(0)),
       script_OR(script_eq(N(script_RETORT(g,ARG(A),CAS_TACTICIAN)),N(0)),
                 script_gt(N(script_RETORT(g,ARG(D),CAS_TACTICIAN)),N(0))))))
    goto NOTSNEAKATTACK;
SKIPFIRSTTURN:
  // UnitCalc.CAS!SKIPFIRSTTURN!
  // No combat movement and no Flying; Sailing off the sea, none on it.
  SETSTAT(u,CAS_SCOMBATMAXMOVES,0,N(0),CAUSE_FIRST_TURN_SKIPPED);
  SETSTAT(u,CAS_SCOMBATMOVESLEFT,0,N(0),CAUSE_FIRST_TURN_SKIPPED);
  SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_FIRST_TURN_SKIPPED);
  if(IF_TRUE(script_ne(CT,N(CAS_CTSEA))))SETSTAT(u,CAS_ASAILING,0,N(1),CAUSE_FIRST_TURN_SKIPPED);
  else SETSTAT(u,CAS_ASAILING,0,N(0),CAUSE_FIRST_TURN_SKIPPED);
NOTSNEAKATTACK:{
  // UnitCalc.CAS!NOTSNEAKATTACK!
  // The first turn's combat-map rewrites, each behind the switch `EnterCombat.CAS` raises, cleared
  // after it runs once (Run_MASTERVARSET). Their stores are the Ruling's (rewrite_kind, rewrite_drawn): the city's
  // squares are kept, and on no city no square a read reaches. Each loop `FOR X=a TO b; FOR
  // Y=c TO d; ... NEXT Y; NEXT X;` is the C loop over the same squares.
  const int64_t c=ARG(C);
  // More rocks in the hill: a fifth of the squares Rock2, but the centre (no city) or the city's;
  // under Ice Age grass ice and forest pine (up to `UnitCalc.CAS!NOTHILL!`).
  if(IF_TRUE(script_eq(N(g->Master.ROCKYHILLCOMBAT),N(0))))goto NOTHILL;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if(c==0){
      if(X!=7||Y!=11)rewrite_drawn(g,X,Y,CITY_SQUARE_ANY_KIND,CAS_CTROCK2);
    }else if(X<6||X>9||Y<10||Y>13)rewrite_drawn(g,X,Y,CITY_SQUARE_ANY_KIND,CAS_CTROCK2);
    if(IF_TRUE(script_eq(ICEAGECOUNT,N(0))))goto NOTWINTERHILL;
    rewrite_kind(g,X,Y,CAS_CTGRASS,CAS_CTICE);
    rewrite_kind(g,X,Y,CAS_CTFOREST,CAS_CTPINE);
NOTWINTERHILL:
    // UnitCalc.CAS!NOTWINTERHILL!
    ;
  }
  rewrite_refusal(g,u,c,TERRAIN_REFUSAL_WINTERHILL);
  MASTERVARSET(ROCKYHILLCOMBAT,0,CAUSE_COMBAT_MAP);
NOTHILL:
  // UnitCalc.CAS!NOTHILL!
  // More swamp in the river: grass swamp by a draw, likelier in a wet climate (`SWAMP`, the faces
  // below which the draw stores swamp; grass can stay either way), but the centre (no city) or
  // the city's squares; under Ice Age swamp ice and forest pine.
  if(IF_TRUE(script_eq(N(g->Master.SWAMPYRIVERCOMBAT),N(0))))goto NOTRIVER;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if(c==0){
      if(X!=7||Y!=11)rewrite_drawn(g,X,Y,KIND(CAS_CTGRASS),CAS_CTSWAMP);
    }else if(X<6||X>9||Y<10||Y>13)rewrite_drawn(g,X,Y,KIND(CAS_CTGRASS),CAS_CTSWAMP);
    if(IF_TRUE(script_eq(ICEAGECOUNT,N(0))))goto NOTWINTERRIVER;
    rewrite_kind(g,X,Y,CAS_CTSWAMP,CAS_CTICE);
    rewrite_kind(g,X,Y,CAS_CTFOREST,CAS_CTPINE);
NOTWINTERRIVER:
    // UnitCalc.CAS!NOTWINTERRIVER!
    ;
  }
  rewrite_refusal(g,u,c,TERRAIN_REFUSAL_WINTERRIVER);
  MASTERVARSET(SWAMPYRIVERCOMBAT,0,CAUSE_COMBAT_MAP);
NOTRIVER:
  // UnitCalc.CAS!NOTRIVER!
  // Wet grassland: a third of the grass swamp, but the centre (no city) or the city's squares.
  if(IF_TRUE(script_eq(N(g->Master.WETGRASSLANDCOMBAT),N(0))))goto NOTWETGRASS;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if(c==0){
      if(X!=7||Y!=11)rewrite_drawn(g,X,Y,KIND(CAS_CTGRASS),CAS_CTSWAMP);
    }else if(X<6||X>9||Y<10||Y>13)rewrite_drawn(g,X,Y,KIND(CAS_CTGRASS),CAS_CTSWAMP);
  }
  MASTERVARSET(WETGRASSLANDCOMBAT,0,CAUSE_COMBAT_MAP);
NOTWETGRASS:
  // UnitCalc.CAS!NOTWETGRASS!
  // Jungle: grass swamp, and with a city Rock2 too, but the centre (no city) or the city's squares.
  if(IF_TRUE(script_eq(N(g->Master.WETFORESTCOMBAT),N(0))))goto NOTJUNGLE;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if(c==0){
      if(X!=7||Y!=11)rewrite_kind(g,X,Y,CAS_CTGRASS,CAS_CTSWAMP);
    }else if(X<6||X>9||Y<10||Y>13){
      rewrite_kind(g,X,Y,CAS_CTGRASS,CAS_CTSWAMP);
      rewrite_kind(g,X,Y,CAS_CTROCK2,CAS_CTSWAMP);
    }
  }
  MASTERVARSET(WETFORESTCOMBAT,0,CAUSE_COMBAT_MAP);
NOTJUNGLE:
  // UnitCalc.CAS!NOTJUNGLE!
  // Icy sea: outside the deployment zones (`SEADEPLOYMENTZONE`) and the floating squares, a draw of
  // ten faces stores a mountain (9) or ice (6..8).
  if(IF_TRUE(script_eq(N(g->Master.ICYSEACOMBAT),N(0))))goto NOTICYSEA;
  for(int64_t X=2;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if(((X>5&&X<8)||(X>14&&X<17))&&(Y>8&&Y<14))continue;
    if((X==5||X==17)&&(Y>9&&Y<13))continue;
    rewrite_drawn(g,X,Y,CITY_SQUARE_ANY_KIND&~KIND(CAS_CTFLOATING),CAS_CTMOUNTAIN);
    rewrite_drawn(g,X,Y,CITY_SQUARE_ANY_KIND&~KIND(CAS_CTFLOATING),CAS_CTICE);
  }
  rewrite_refusal(g,u,c,TERRAIN_REFUSAL_ICYSEA);
  MASTERVARSET(ICYSEACOMBAT,0,CAUSE_COMBAT_MAP);
NOTICYSEA:
  // UnitCalc.CAS!NOTICYSEA!
  // Icy mountain: rock ice.
  if(IF_TRUE(script_eq(N(g->Master.ICYMOUNTAINCOMBAT),N(0))))goto NOTICYMOUNTAIN;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++)rewrite_kind(g,X,Y,CAS_CTROCK,CAS_CTICE);
  rewrite_refusal(g,u,c,TERRAIN_REFUSAL_ICYMOUNTAIN);
  MASTERVARSET(ICYMOUNTAINCOMBAT,0,CAUSE_COMBAT_MAP);
NOTICYMOUNTAIN:
  // UnitCalc.CAS!NOTICYMOUNTAIN!
  // Green volcano: rock grass, on an uncorrupted tile (`CORRUPTTILECOMBAT`, before its clear
  // below).
  if(IF_TRUE(script_eq(N(g->Master.GREENVOLCANOCOMBAT),N(0))))goto NOTGREENVOLCANO;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++)
    if(IF_TRUE(script_eq(N(g->Master.CORRUPTTILECOMBAT),N(0))))
      rewrite_kind(g,X,Y,CAS_CTROCK,CAS_CTGRASS);
  rewrite_refusal(g,u,c,TERRAIN_REFUSAL_GREENVOLCANO);
  MASTERVARSET(GREENVOLCANOCOMBAT,0,CAUSE_COMBAT_MAP);
NOTGREENVOLCANO:
  // UnitCalc.CAS!NOTGREENVOLCANO!
  // Deadly volcano: rock floating off the map's edge, outside the deployment zones
  // (`VOLCANODEPLOYMENTZONE`), which on a chaos node and in a city cover the centre.
  if(IF_TRUE(script_eq(N(g->Master.DEADLYVOLCANOCOMBAT),N(0))))goto NOTDEADLYVOLCANO;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if((X>14&&X<17)&&(Y>8&&Y<14))continue;
    if(X==17&&(Y>9&&Y<13))continue;
    if(IF_TRUE(script_eq(LT,N(CAS_LTCHAOSNODE)))){
      if((X>7&&X<10)&&(Y>8&&Y<14))continue;
      if(X==7&&(Y>9&&Y<13))continue;
    }else if(c>0){
      if((X>5&&X<10)&&(Y>9&&Y<14))continue;
    }else{
      if((X>5&&X<8)&&(Y>8&&Y<14))continue;
      if(X==5&&(Y>9&&Y<13))continue;
    }
    if((X>1&&X<21)&&(Y>1&&Y<21))rewrite_kind(g,X,Y,CAS_CTROCK,CAS_CTFLOATING);
  }
  rewrite_refusal(g,u,c,TERRAIN_REFUSAL_DEADLYVOLCANO);
  MASTERVARSET(DEADLYVOLCANOCOMBAT,0,CAUSE_COMBAT_MAP);
NOTDEADLYVOLCANO:
  // UnitCalc.CAS!NOTDEADLYVOLCANO!
  // Winter forest: grass ice and forest pine.
  if(IF_TRUE(script_eq(N(g->Master.WINTERFOREST),N(0))))goto NOTWINTERFOREST;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    rewrite_kind(g,X,Y,CAS_CTGRASS,CAS_CTICE);
    rewrite_kind(g,X,Y,CAS_CTFOREST,CAS_CTPINE);
  }
  rewrite_refusal(g,u,c,TERRAIN_REFUSAL_WINTERFOREST);
  MASTERVARSET(WINTERFOREST,0,CAUSE_COMBAT_MAP);
NOTWINTERFOREST:
  // UnitCalc.CAS!NOTWINTERFOREST!
  // A corrupted tile: on grassland, a river, its start or a sorcery node a quarter of the grass
  // desert; on a hill, a forest or a nature node a third of it rock; but the city's squares
  // (`CORRUPTSANDDEPLOYMENTZONE`, `CORRUPTROCKDEPLOYMENTZONE`).
  if(IF_TRUE(script_eq(N(g->Master.CORRUPTTILECOMBAT),N(0))))goto NOTCORRUPTTILE;
  MASTERVARSET(CORRUPTTILECOMBAT,0,CAUSE_COMBAT_MAP);
  if(IF_TRUE(script_OR(script_eq(LT,N(CAS_LTGRASSLAND)),script_OR(script_eq(LT,N(CAS_LTRIVER)),
       script_OR(script_eq(LT,N(CAS_LTRIVERSTART)),script_eq(LT,N(CAS_LTSORCERYNODE)))))))
    goto CORRUPTTODESERT;
  if(IF_TRUE(script_AND(script_ne(LT,N(CAS_LTHILL)),script_AND(script_ne(LT,N(CAS_LTFOREST)),
       script_ne(LT,N(CAS_LTNATURENODE))))))
    goto NOTCORRUPTTILE;
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if(c>0&&(X>5&&X<10)&&(Y>9&&Y<14))continue;
    rewrite_drawn(g,X,Y,KIND(CAS_CTGRASS),CAS_CTROCK);
  }
  goto NOTCORRUPTTILE;
CORRUPTTODESERT:
  // UnitCalc.CAS!CORRUPTTODESERT!
  for(int64_t X=1;X<=21;X++)for(int64_t Y=1;Y<=21;Y++){
    if(c>0&&(X>5&&X<10)&&(Y>9&&Y<14))continue;
    rewrite_drawn(g,X,Y,KIND(CAS_CTGRASS),CAS_CTDESERT);
  }
  }
NOTCORRUPTTILE:
  // UnitCalc.CAS!NOTCORRUPTTILE!
NOTFIRSTTURN:
  // UnitCalc.CAS!NOTFIRSTTURN!
  // The tactical siege: the city on the unit's tile.
  if(IF_TRUE(script_lt(C,N(1))))goto ENDOFTACTICALCOMBAT;
  // Hillfort: the strategic defender's units inside the city are Missile Immune.
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BHILLFORT)),N(0))))goto NOHILLFORT;
  if(IF_TRUE(script_eq(W,D)))city_square_read(g,u);
  if(IF_TRUE(script_AND(script_eq(W,D),script_AND(script_gt(GS(u,CAS_SCOX,1),N(5)),
       script_AND(script_lt(GS(u,CAS_SCOX,1),N(10)),script_AND(script_gt(GS(u,CAS_SCOY,1),N(9)),
         script_lt(GS(u,CAS_SCOY,1),N(14))))))))
    SETSTAT(u,CAS_AMISSILEIMMUNITY,0,N(1),CAUSE_HILLFORT);
  // Its rock formation, once: a ring of Rock2 (rock at (10, 12)) round the city, mountains on high
  // ground (`HIGHFORT`), up to `UnitCalc.CAS!NOHILLFORT!`. None of its squares is the city's.
  if(IF_TRUE(script_eq(N(g->Master.HILLFORTCOMBAT),N(0))))goto NOHILLFORT;
  MASTERVARSET(HILLFORTCOMBAT,0,CAUSE_COMBAT_MAP);
  if(IF_TRUE(script_AND(script_gt(LT,N(CAS_LTGRASSLAND)),script_lt(LT,N(CAS_LTDESERT)))))
    goto HIGHFORT;
  goto NOHILLFORT;
HIGHFORT:
  // UnitCalc.CAS!HIGHFORT!
NOHILLFORT:
  // UnitCalc.CAS!NOHILLFORT!
  // Moats: the strategic defender's units inside the city gain Large Shield, or Missile Immunity
  // where they have it.
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BMOATS)),N(0))))goto NOFORTIFICATION;
  if(IF_TRUE(script_eq(W,D)))city_square_read(g,u);
  if(IF_TRUE(script_AND(script_eq(W,D),script_AND(script_gt(GS(u,CAS_SCOX,1),N(5)),
       script_AND(script_lt(GS(u,CAS_SCOX,1),N(10)),script_AND(script_gt(GS(u,CAS_SCOY,1),N(9)),
         script_lt(GS(u,CAS_SCOY,1),N(14)))))))){
    if(IF_TRUE(script_gt(GS(u,CAS_ALARGESHIELD,0),N(0))))
      SETSTAT(u,CAS_AMISSILEIMMUNITY,0,N(1),CAUSE_MOATS);
    else SETSTAT(u,CAS_ALARGESHIELD,0,N(1),CAUSE_MOATS);
  }
  // Its water, once: a ring of sea (ice under Ice Age the strategic defender does not hold) round
  // the city, wider with a Hillfort (`FORTIFICATIONWITHHILLFORT`), up to
  // `UnitCalc.CAS!NOFORTIFICATION!`. None of its squares is the city's.
  if(IF_TRUE(script_eq(N(g->Master.MOATCOMBAT),N(0))))goto NOFORTIFICATION;
  MASTERVARSET(MOATCOMBAT,0,CAUSE_COMBAT_MAP);
  if(IF_TRUE(script_gt(N(script_ISBUILT(g,ARG(C),CAS_BHILLFORT)),N(0))))
    goto FORTIFICATIONWITHHILLFORT;
  goto NOFORTIFICATION;
FORTIFICATIONWITHHILLFORT:
  // UnitCalc.CAS!FORTIFICATIONWITHHILLFORT!
NOFORTIFICATION:
  // UnitCalc.CAS!NOFORTIFICATION!
  // Baray: the strategic defender's units inside the city are Fire Immune.
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BBARAY)),N(0))))goto NOBARAY;
  if(IF_TRUE(script_eq(W,D)))city_square_read(g,u);
  if(IF_TRUE(script_AND(script_eq(W,D),script_AND(script_gt(GS(u,CAS_SCOX,1),N(5)),
       script_AND(script_lt(GS(u,CAS_SCOX,1),N(10)),script_AND(script_gt(GS(u,CAS_SCOY,1),N(9)),
         script_lt(GS(u,CAS_SCOY,1),N(14))))))))
    SETSTAT(u,CAS_AFIREIMMUNITY,0,N(1),CAUSE_BARAY);
  // Its flood, once: every square of the city but the central structure's sea, or ice under Ice
  // Age the strategic defender does not hold (up to `UnitCalc.CAS!NOBARAY!`).
  if(IF_TRUE(script_eq(N(g->Master.BARAYCOMBAT),N(0))))goto NOBARAY;
  // With Ice Age held, the test reads the strategic defender's
  // (`UnitCalc.CAS!NOBARAY!-12 "IF (ICEAGECOUNT=0) %OR ( HASGLOBAL(D,GEIceAge) > 0 ) THEN {"`), the
  // other card's wizard's in the attacker's preparation; with none held it holds whatever the
  // holders.
  if(IF_TRUE(script_ne(ICEAGECOUNT,N(0)))&&IF_TRUE(script_ne(W,D)))
    SUPPORT_GAP("UnitCalc.CAS's Baray flood reads the strategic defender's Ice Age, the other "
      "card's wizard's, which the attacker's preparation does not state.");
  for(int64_t X=6;X<=9;X++)for(int64_t Y=10;Y<=13;Y++){
    const int k=city_square(X,Y);
    const uint32_t centre=g->city_square_kinds[k]&KIND(CAS_CTCENTER);
    const int flood=IF_TRUE(script_OR(script_eq(ICEAGECOUNT,N(0)),
      script_gt(N(script_HASGLOBAL(g,ARG(D),CAS_GEICEAGE)),N(0))))?CAS_CTSEA:CAS_CTICE;
    if(g->city_square_kinds[k]&~KIND(CAS_CTCENTER))g->city_square_kinds[k]=centre|KIND(flood);
  }
  rewrite_refusal(g,u,ARG(C),TERRAIN_REFUSAL_BARAY);
  MASTERVARSET(BARAYCOMBAT,0,CAUSE_COMBAT_MAP);
NOBARAY:
  // UnitCalc.CAS!NOBARAY!
ENDOFTACTICALCOMBAT:
  // UnitCalc.CAS!ENDOFTACTICALCOMBAT!
NOCOMBAT:{
  // UnitCalc.CAS!NOCOMBAT!
  // Colossal Strength: 1 more than 40% of attack, ranged (types 1..29) and thrown.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCCOLOSSALSTRENGTH,0)),N(0))))
    goto NOCOLOSSALSTRENGTH;
  const ScriptNum CSM=script_add(N(1),script_pct_I(script_div(script_mul(GS(u,CAS_SATTACK,0),
    N(4)),N(10))));
  const ScriptNum CSR=script_add(N(1),script_pct_I(script_div(script_mul(GS(u,CAS_SRANGED,0),
    N(4)),N(10))));
  const ScriptNum CST=script_add(N(1),script_pct_I(script_div(script_mul(GS(u,CAS_STHROWN,0),
    N(4)),N(10))));
  RAISE_BY(CAS_SATTACK,CSM,CAUSE_COLOSSAL_STRENGTH);
  RAISE_BY(CAS_SATTACKBONUS,CSM,CAUSE_COLOSSAL_STRENGTH);
  if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SRANGEDTYPE,0),N(0)),
                        script_lt(GS(u,CAS_SRANGEDTYPE,0),N(30))))){
    RAISE_BY(CAS_SRANGED,CSR,CAUSE_COLOSSAL_STRENGTH);
    RAISE_BY(CAS_SRANGEDBUFF,CSR,CAUSE_COLOSSAL_STRENGTH);
  }
  if(IF_TRUE(script_gt(GS(u,CAS_STHROWN,0),N(0))))
    RAISE_BY(CAS_STHROWN,CST,CAUSE_COLOSSAL_STRENGTH);
  }
NOCOLOSSALSTRENGTH:{
  // UnitCalc.CAS!NOCOLOSSALSTRENGTH!
  // Vampirism: half its thrown and breath strengths join its attack; the base Undead flag,
  // Create Undead and Blood Sucker; thrown and breath strengths of 1 where it has any.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCVAMPIRISM,0)),N(0))))
    goto NOVAMPIRISM;
  const ScriptNum THROWNPOW=script_div(GS(u,CAS_STHROWN,0),N(2));
  const ScriptNum BREATHPOW=script_div(script_add(GS(u,CAS_SFIREBREATH,0),
    GS(u,CAS_SLIGHTNINGBREATH,0)),N(2));
  RAISE_BY(CAS_SATTACK,script_pct_I(script_add(THROWNPOW,BREATHPOW)),CAUSE_VAMPIRISM);
  RAISE_BY(CAS_SATTACKBONUS,script_pct_I(script_add(THROWNPOW,BREATHPOW)),CAUSE_VAMPIRISM);
  Run_SETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,1,1,CAUSE_VAMPIRISM);
  SETSTAT(u,CAS_ACREATEUNDEAD,0,N(1),CAUSE_VAMPIRISM);
  SETSTAT(u,CAS_ABLOODSUCKER,0,N(1),CAUSE_VAMPIRISM);
  if(IF_TRUE(script_gt(GS(u,CAS_STHROWN,0),N(0))))SETSTAT(u,CAS_STHROWN,0,N(1),CAUSE_VAMPIRISM);
  if(IF_TRUE(script_gt(GS(u,CAS_SFIREBREATH,0),N(0))))
    SETSTAT(u,CAS_SFIREBREATH,0,N(1),CAUSE_VAMPIRISM);
  if(IF_TRUE(script_gt(GS(u,CAS_SLIGHTNINGBREATH,0),N(0))))
    SETSTAT(u,CAS_SLIGHTNINGBREATH,0,N(1),CAUSE_VAMPIRISM);
  }
NOVAMPIRISM:
  // UnitCalc.CAS!NOVAMPIRISM!
  // Shadow Strike: thrown 1 more than a third of its attack.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSHADOWSTRIKE,0)),N(0))))
    goto NOSHADOWSTRIKE;
  RAISE_BY(CAS_STHROWN,script_add(N(1),script_pct_I(script_div(GS(u,CAS_SATTACK,0),N(3)))),
    CAUSE_SHADOW_STRIKE);
NOSHADOWSTRIKE:
  // UnitCalc.CAS!NOSHADOWSTRIKE!
  // Apotheosis (`EncDestiny`), or item power 82, on a base Undead unit: No Healing cleared.
  if(IF_TRUE(script_AND(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCDESTINY,0)),N(0)),
                        script_eq(N(script_GETITEMPOWER(g,u,82)),N(0)))))
    goto NOTDESTINY;
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,1)),N(0))))goto NOTDESTINY;
  SETSTAT(u,CAS_ANOHEALING,0,N(0),CAUSE_APOTHEOSIS);
NOTDESTINY:{
  // UnitCalc.CAS!NOTDESTINY!
  // Types 189, 260, 261 and 331 with Flying: no Flying, and thrown +1. The `%AND` chain is
  // grouped to the right.
  static const int16_t heavy[]={189,260,261,331};
  const unsigned last=sizeof heavy/sizeof heavy[0]-1;
  ScriptNum light=script_ne(GS(u,CAS_STYPEID,1),N(heavy[last]));
  for(unsigned k=last;k-->0;)light=script_AND(script_ne(GS(u,CAS_STYPEID,1),N(heavy[k])),light);
  if(IF_TRUE(light))goto NOTHEAVY;
  if(IF_TRUE(script_gt(GS(u,CAS_AFLYING,0),N(0)))){
    SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_HEAVY_UNIT);
    RAISE(CAS_STHROWN,1,CAUSE_HEAVY_UNIT);
  }
  }
NOTHEAVY:
  // UnitCalc.CAS!NOTHEAVY!
  // While any player holds Ice Age: its holder's Nature units are Cold Immune; another player's
  // sailing units lose half their movement.
  if(IF_TRUE(script_eq(ICEAGECOUNT,N(0))))goto NOTICEAGE;
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_SRACE,0),N(CAS_RCNATURE)),
                        script_gt(N(script_HASGLOBAL(g,ARG(W),CAS_GEICEAGE)),N(0)))))
    SETSTAT(u,CAS_ACOLDIMMUNITY,0,N(1),CAUSE_ICE_AGE);
  if(IF_TRUE(script_AND(script_gt(GS(u,CAS_ASAILING,0),N(0)),
                        script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEICEAGE)),N(0))))){
    SETSTAT(u,CAS_SOLMAXMOVES,0,script_pct_I(script_div(GS(u,CAS_SOLMAXMOVES,0),N(2))),
      CAUSE_ICE_AGE);
    SETSTAT(u,CAS_SCOMBATMAXMOVES,0,script_pct_I(script_div(GS(u,CAS_SCOMBATMAXMOVES,0),N(2))),
      CAUSE_ICE_AGE);
  }
NOTICEAGE:
  // UnitCalc.CAS!NOTICEAGE!
  // Spirit Link (Sentience): a unit with the base flag is not Fantastic.
  if(IF_TRUE(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCSPIRITLINK,1))))
    SETSTAT(u,CAS_AFANTASTIC,0,N(0),CAUSE_SPIRIT_LINK);
  if(IF_TRUE(script_gt(N(script_INCOMBAT(g,u)),N(0))))goto COMBATOVERRIDE;
  // The overland override, up to `UnitCalc.CAS!COMBATOVERRIDE!`.
  // Astral Gate on the city of the unit's tile: Plane Shifting. The `%AND` evaluates both of its
  // operands (`Reference docs/Caster binary/F854.3b.evidence.md`); with no city,
  // `CITYENCHANT(0, ...)` reads the bytes before `Cities[1]` (no range check,
  // `Reference docs/Caster binary/F854.3c.evidence.md` T5), which the engine state does not hold
  // and which cannot change the `%AND` of a false `C>0`: it is not read.
  if(IF_TRUE(script_AND(script_gt(C,N(0)),IF_TRUE(script_gt(C,N(0)))
       ?script_gt(N(script_CITYENCHANT(g,ARG(C),CAS_CEASTRALGATE)),N(-1)):N(0))))
    SETSTAT(u,CAS_APLANESHIFTING,0,N(1),CAUSE_ASTRAL_GATE);
  // A Midget Submarine (type 361) that is Non-Corporeal or in Wraith Form: no Sailing.
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(361))))goto NOTOVERLANDSUBMARINE;
  if(IF_TRUE(script_OR(script_gt(GS(u,CAS_ANONCORPOREAL,0),N(0)),
       script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWRAITHFORM,0)),N(0)))))
    SETSTAT(u,CAS_ASAILING,0,N(0),CAUSE_MIDGET_SUBMARINE);
NOTOVERLANDSUBMARINE:{
  // UnitCalc.CAS!NOTOVERLANDSUBMARINE!
  // A base sailing unit: the calculated Lifted Ship clears the base one. Outside its owner's turn,
  // one that does not fly is Flying on land past a river mouth (`OLT`, the combat tile's terrain,
  // CLAUDE.md, *Rulings*: the node-aura Ruling's combat tile) and not elsewhere. In its owner's
  // turn, one that does not fly is lifted (the base Lifted Ship and Flying) by a Wind Walking unit
  // of its owner on the tile, and else not Flying. The `%OR`s are grouped to the right.
  if(IF_TRUE(script_eq(GS(u,CAS_ASAILING,1),N(0))))goto NOTSAIL;
  if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCLIFTEDSHIP,0)),N(0))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCLIFTEDSHIP,1,0,CAUSE_LIFTED_SHIP);
  if(IF_TRUE(script_eq(OVERLANDACTIVEPLAYER,W)))goto THEIRTURN;
  if(IF_TRUE(script_OR(script_gt(GS(u,CAS_AFLYING,0),N(0)),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFLIGHT,0)),N(0)),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCCCFLIGHT,0)),N(0)),
                 script_gt(N(script_HASGLOBAL(g,ARG(W),CAS_GEWINDMASTERY)),N(0)))))))
    goto NOTSAIL;
  if(IF_TRUE(script_gt(OLT,N(CAS_LTRIVERMOUTH)))){
    SETSTAT(u,CAS_AFLYING,0,N(1),CAUSE_LIFTED_SHIP);
    goto NOTSAIL;
  }else{
    SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_LIFTED_SHIP);
    goto NOTSAIL;
  }
THEIRTURN:
  // UnitCalc.CAS!THEIRTURN!
  if(IF_TRUE(script_OR(script_gt(GS(u,CAS_AFLYING,1),N(0)),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCFLIGHT,0)),N(0)),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCCCFLIGHT,0)),N(0)),
                 script_gt(N(script_HASGLOBAL(g,ARG(W),CAS_GEWINDMASTERY)),N(0)))))))
    goto NOTSAIL;
  // The loop reads `UNITONTILE(combatP(),combatX(),combatY(),N)`, which outside combat is plane
  // 0's tile (0, 0) (`Reference docs/Caster binary/F928.evidence.md`, *Findings*): there it finds
  // no unit of the reading unit's owner (CLAUDE.md, *Rulings*: outside combat `COMBATP()`,
  // `COMBATX()` and `COMBATY()` are 0), so it counts none, and its bound `NMAX`, which reads memory
  // only, is not read.
  ScriptNum WWCOUNTER=N(0);
  if(Iscombat(g)){
    ScriptNum n=N(1);
    do{
      const int64_t UOT=script_UNITONTILE(g,script_COMBATP(g),script_COMBATX(g),
        script_COMBATY(g),ARG(n));
      if(IF_TRUE(script_ne(GS(UOT,CAS_SOWNER,0),W)))goto NOWWCOUNTING;
      if(IF_TRUE(script_OR(script_gt(GS(UOT,CAS_AWINDWALKING,1),N(0)),
           script_gt(N(script_GETENCHANTMENTFLAG(g,UOT,CAS_ENCWINDWALKING,0)),N(0)))))
        WWCOUNTER=script_add(WWCOUNTER,N(1));
NOWWCOUNTING:
      // UnitCalc.CAS!NOWWCOUNTING!
      ;
    }while(script_NEXT(&n,NMAX,N(1)));
    // The off-card units of the card's side (ally_units): of its player, and the Wind Walking
    // ally's base Wind Walking (`GetStat(UOT,AWindWalking,1)`).
    AllyUnit ally[ALLY_UNITS_MAX];
    const int allies=ally_units(g,ally);
    for(int k=0;k<allies;k++){
      if(IF_TRUE(script_ne(N(g->card),W)))continue;
      if(IF_TRUE(script_gt(N(ally[k].wind_walking),N(0))))WWCOUNTER=script_add(WWCOUNTER,N(1));
    }
  }
  if(IF_TRUE(script_gt(WWCOUNTER,N(0)))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCLIFTEDSHIP,1,1,CAUSE_LIFTED_SHIP);
    SETSTAT(u,CAS_AFLYING,0,N(1),CAUSE_LIFTED_SHIP);
    goto NOTSAIL;
  }else{
    SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_LIFTED_SHIP);
    goto NOTSAIL;
  }
  }
NOTSAIL:
  // UnitCalc.CAS!NOTSAIL!
  // Time Stop held by any player: no end-of-turn healing. The statement has no `;`; the label
  // and `HALT` follow (F932.evidence.md: a missing `;` before the next statement is harmless).
  if(IF_TRUE(script_eq(TIMESTOPCOUNT,N(0))))goto NOTIMESTOP;
  SETSTAT(u,CAS_SEOTHEALPERC,0,N(-100),CAUSE_TIME_STOP);
NOTIMESTOP:
  // UnitCalc.CAS!NOTIMESTOP!
  return;
COMBATOVERRIDE:
  // UnitCalc.CAS!COMBATOVERRIDE!
  // The Outlander reforms in combat. A soldier (with Armorclad, or else neither mechanical, custom
  // attribute 1, nor base Fantastic; the `%AND` and `%OR` grouped to the right): Energy Beam
  // Weapons' Doom on its melee flags; Psycho Converter's To Hit and To Defend of half its
  // resistance times its level; Pneuma Reactor's Life Steal of half its resistance, beyond a Life
  // Steal it has (strength 100 is none, F925.4).
  if(IF_TRUE(script_lt(N(script_GETWIZARDDATA(g,ARG(W),CAS_WDMUGGLEWIZARD)),N(1))))
    goto NOTCOMBATOUTLANDER;
  if(IF_TRUE(script_AND(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCARMORCLAD,0)),N(0)),
       script_OR(script_eq(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(1)),
                 script_gt(N(script_BASEFANTASTIC(g,u)),N(0))))))
    goto NOTOUTLANDERSOLDIER;
  if(IF_TRUE(script_eq(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKBEAMWEAPON)),N(2))))
    Run_SETSTAT(g,u,CAS_AFDOOM,0,1,2,CAUSE_ENERGY_BEAM_WEAPONS);
  if(IF_TRUE(script_eq(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKPSYCHEFORCECONVERTER)),N(2)))){
    // `%I( r * l / 2 )`, grouped to the right: r times l/2.
    const ScriptNum PSYCHE=script_pct_I(script_mul(GS(u,CAS_SRESIST,0),
      script_div(GS(u,CAS_ALEVEL,0),N(2))));
    RAISE_BY(CAS_STOHIT,PSYCHE,CAUSE_PSYCHO_CONVERTER);
    RAISE_BY(CAS_STODEFEND,PSYCHE,CAUSE_PSYCHO_CONVERTER);
  }
  if(IF_TRUE(script_eq(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKPNEUMAREACTOR)),N(2)))){
    ScriptNum PNEUMA;
    if(IF_TRUE(script_gt(N(script_GETSTAT_AF(g,u,CAS_AFLIFESTEAL,0,1)),N(0))))
      PNEUMA=script_sub(N(0),script_pct_I(script_div(GS(u,CAS_SRESIST,0),N(2))));
    else PNEUMA=script_sub(N(script_GETSTAT_AF(g,u,CAS_AFLIFESTEAL,0,1)),
      script_pct_I(script_div(GS(u,CAS_SRESIST,0),N(2))));
    Run_SETSTAT(g,u,CAS_AFLIFESTEAL,0,ARG(PNEUMA),1,CAUSE_PNEUMA_REACTOR);
  }
NOTOUTLANDERSOLDIER:
  // UnitCalc.CAS!NOTOUTLANDERSOLDIER!
  // A base Power Engine with Energy Beam Weapons, on a unit of base ranged type 40: Destruction on
  // its ranged flags of a fifteenth of its ranged To Hit (at most 100), beyond a Destruction it has.
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCPOWERENGINE,1)),N(0))))
    goto NOPOWERENGINE;
  if(IF_TRUE(script_AND(script_eq(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKBEAMWEAPON)),N(2)),
       script_eq(GS(u,CAS_SRANGEDTYPE,1),N(40))))){
    ScriptNum DESTRUCTION=N(script_GETSTAT_AF(g,u,CAS_AFDESTRUCTION,0,3));
    ScriptNum TRANGE=script_add(GS(u,CAS_STOHIT,0),GS(u,CAS_STORANGED,0));
    if(IF_TRUE(script_gt(TRANGE,N(100))))TRANGE=N(100);
    if(IF_TRUE(script_gt(DESTRUCTION,N(0))))
      DESTRUCTION=script_sub(N(0),script_pct_I(script_div(TRANGE,N(15))));
    else DESTRUCTION=script_sub(DESTRUCTION,script_pct_I(script_div(TRANGE,N(15))));
    Run_SETSTAT(g,u,CAS_AFDESTRUCTION,0,ARG(DESTRUCTION),3,CAUSE_ENERGY_BEAM_WEAPONS);
  }
NOPOWERENGINE:
  // UnitCalc.CAS!NOPOWERENGINE!
NOTCOMBATOUTLANDER:
  // UnitCalc.CAS!NOTCOMBATOUTLANDER!
  // Unstoppable Stampede: a neutral Fantastic unit without Regeneration regenerates 0. The `%AND`s
  // are grouped to the right.
  if(IF_TRUE(script_eq(N(script_SCORINGOPTION(g,CAS_SUNSTOPPABLESTAMPEDE)),N(0))))
    goto NOTUNSTOPPABLE;
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_SOWNER,0),N(CAS_NEUTRALPLAYERID)),
       script_AND(N(script_FANTASTIC(g,u)),script_lt(GS(u,CAS_AREGENERATION,0),N(0))))))
    SETSTAT(u,CAS_AREGENERATION,0,N(0),CAUSE_UNSTOPPABLE_STAMPEDE);
NOTUNSTOPPABLE:
  // UnitCalc.CAS!NOTUNSTOPPABLE!
  // The opponent's State of Rot, where the unit's own wizard does not hold it, on a unit not
  // Undead: no Supreme Light regeneration, either flag; no Regeneration; No Healing unless
  // Apotheosis (`EncDestiny`) or item power 82. `OPPONENT` reads the other card's control
  // (CLAUDE.md, *Rulings*: State of Rot is read as Great Unbinding is).
  if(IF_TRUE(script_OR(N(script_HASGLOBAL(g,ARG(W),CAS_GESTATEOFROT)),
       script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,0)),N(1)))))
    goto IMMUNETOROT;
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(OPPONENT),CAS_GESTATEOFROT)),N(0))))
    goto IMMUNETOROT;
  Run_SETENCHANTMENTFLAG(g,u,CAS_ENCSUPREMELIGHTREGEN,0,0,CAUSE_STATE_OF_ROT);
  Run_SETENCHANTMENTFLAG(g,u,CAS_ENCSUPREMELIGHTREGEN,1,0,CAUSE_STATE_OF_ROT);
  SETSTAT(u,CAS_AREGENERATION,0,N(-1),CAUSE_STATE_OF_ROT);
  if(IF_TRUE(script_AND(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCDESTINY,0)),N(0)),
                        script_eq(N(script_GETITEMPOWER(g,u,82)),N(0)))))
    SETSTAT(u,CAS_ANOHEALING,0,N(1),CAUSE_STATE_OF_ROT);
IMMUNETOROT:
  // UnitCalc.CAS!IMMUNETOROT!
  // The rest, only in a tactical combat (UnitCalcPre_CAS).
  if(IF_TRUE(script_eq(N(g->Master.TACTICALCOMBAT),N(0))))return;
  // The opponent's Eye of Heaven: no Stoning, Death or Doom Gaze.
  if(IF_TRUE(script_gt(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGEYEOFHEAVEN,2),N(0)))){
    SETSTAT(u,CAS_SSTONINGGAZE,0,N(100),CAUSE_EYE_OF_HEAVEN);
    SETSTAT(u,CAS_SDEATHGAZE,0,N(100),CAUSE_EYE_OF_HEAVEN);
    SETSTAT(u,CAS_SDOOMGAZE,0,N(0),CAUSE_EYE_OF_HEAVEN);
  }
  // Blaze of Glory: its defense joins its attack, its ranged strength becomes thrown (the ranged
  // penalty set to it, no ammunition), Wall Crusher and Armor Piercing, and no First Strike (up
  // to `UnitCalc.CAS!NOBLAZEOFGLORY!`).
  if(IF_TRUE(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCBLAZEOFGLORY,0)),N(0))))
    goto NOBLAZEOFGLORY;
  {
    const ScriptNum BLAZEMELEE=GS(u,CAS_SDEFENSE,0);
    const ScriptNum BLAZETHROWN=GS(u,CAS_SRANGED,0);
    RAISE_BY(CAS_SATTACK,BLAZEMELEE,CAUSE_BLAZE_OF_GLORY);
    RAISE_BY(CAS_SATTACKBONUS,BLAZEMELEE,CAUSE_BLAZE_OF_GLORY);
    LOWER_BY(CAS_SDEFENSE,BLAZEMELEE,CAUSE_BLAZE_OF_GLORY);
    RAISE_BY(CAS_SDEFENSEPENALTY,BLAZEMELEE,CAUSE_BLAZE_OF_GLORY);
    RAISE_BY(CAS_STHROWN,BLAZETHROWN,CAUSE_BLAZE_OF_GLORY);
    LOWER_BY(CAS_SRANGED,BLAZETHROWN,CAUSE_BLAZE_OF_GLORY);
    SETSTAT(u,CAS_SRANGEDPENALTY,0,BLAZETHROWN,CAUSE_BLAZE_OF_GLORY);
    SETSTAT(u,CAS_SAMMO,0,N(0),CAUSE_BLAZE_OF_GLORY);
    SETSTAT(u,CAS_AWALLCRUSHER,0,N(1),CAUSE_BLAZE_OF_GLORY);
    Run_SETSTAT(g,u,CAS_AFARMORPIERCING,0,1,1,CAUSE_BLAZE_OF_GLORY);
    SETSTAT(u,CAS_AFIRSTSTRIKE,0,N(0),CAUSE_BLAZE_OF_GLORY);
  }
NOBLAZEOFGLORY:
  // UnitCalc.CAS!NOBLAZEOFGLORY!
  // Beat of Swiftness on the unit's side: a tenth of its defense lost (`%R`, its denominator 10
  // kept; the statement's open `(` is closed at its `;`, F932.evidence.md), and combat movement +6
  // where its attack is above its ranged strength, else +4.
  if(IF_TRUE(script_eq(script_HASCOMBATGLOBAL(g,ARG(W),CAS_CGBEATOFSWIFTNESS,1),N(0))))
    goto NOBEATOFSWIFTNESS;
  {
    const ScriptNum RECKLESS=script_pct_R(script_div(GS(u,CAS_SDEFENSE,0),N(10)));
    LOWER_BY(CAS_SDEFENSE,RECKLESS,CAUSE_BEAT_OF_SWIFTNESS);
    RAISE_BY(CAS_SDEFENSEPENALTY,RECKLESS,CAUSE_BEAT_OF_SWIFTNESS);
    if(IF_TRUE(script_gt(GS(u,CAS_SATTACK,0),GS(u,CAS_SRANGED,0)))){
      RAISE(CAS_SCOMBATMAXMOVES,6,CAUSE_BEAT_OF_SWIFTNESS);
      RAISE(CAS_SCOMBATMOVESLEFT,6,CAUSE_BEAT_OF_SWIFTNESS);
    }else{
      RAISE(CAS_SCOMBATMAXMOVES,4,CAUSE_BEAT_OF_SWIFTNESS);
      RAISE(CAS_SCOMBATMOVESLEFT,4,CAUSE_BEAT_OF_SWIFTNESS);
    }
  }
NOBEATOFSWIFTNESS:
  // UnitCalc.CAS!NOBEATOFSWIFTNESS!
  // A Midget Submarine (type 361): on a sea map submerged, not Flying; else, Non-Corporeal, in
  // Wraith Form or of a Ruler of Underworld, neither Flying nor Sailing; else surfaced, its
  // torpedo (ranged type 14) thrown, with the ranged penalty set to it and no ammunition.
  if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(361))))goto NOTCOMBATSUBMARINE;
  if(IF_TRUE(script_eq(N(script_GETTERRAIN(g,1,11,0)),N(CAS_CTSEA)))){
    SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_MIDGET_SUBMARINE);
    goto NOTCOMBATSUBMARINE;
  }
  if(IF_TRUE(script_OR(script_gt(GS(u,CAS_ANONCORPOREAL,0),N(0)),
       script_OR(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWRAITHFORM,0)),N(0)),
                 script_gt(N(script_HASGLOBAL(g,ARG(W),CAS_GEKINGOFUNDERWORLD)),N(0)))))){
    SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_MIDGET_SUBMARINE);
    SETSTAT(u,CAS_ASAILING,0,N(0),CAUSE_MIDGET_SUBMARINE);
    goto NOTCOMBATSUBMARINE;
  }
  if(IF_TRUE(script_ne(GS(u,CAS_SRANGEDTYPE,0),N(14))))goto NOTCOMBATSUBMARINE;
  {
    const ScriptNum BOMBTHROWN=GS(u,CAS_SRANGED,0);
    RAISE_BY(CAS_STHROWN,BOMBTHROWN,CAUSE_MIDGET_SUBMARINE);
    LOWER_BY(CAS_SRANGED,BOMBTHROWN,CAUSE_MIDGET_SUBMARINE);
    SETSTAT(u,CAS_SRANGEDPENALTY,0,BOMBTHROWN,CAUSE_MIDGET_SUBMARINE);
    SETSTAT(u,CAS_SAMMO,0,N(0),CAUSE_MIDGET_SUBMARINE);
  }
NOTCOMBATSUBMARINE:
  // UnitCalc.CAS!NOTCOMBATSUBMARINE!
  // Hierophany, in either flag: half its defense lost, and every immunity, Lightning Resistance,
  // Negate First Strike, Merging, Flying, Non-Corporeal, Water Walking, Forester, Mountaineer and
  // Teleporting cleared. `RecalculateUnits` runs this script after its own grants ($005A65D7,
  // native/caster/recalculate.c), and no grant follows it. Its statements lack their `;`, which
  // changes nothing (F932.evidence.md).
  if(IF_TRUE(script_AND(script_eq(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCHIEROPHANY,0)),
                                  N(0)),
       script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCHIEROPHANY,0)),N(0)))))
    goto NOEPIPHANY;
  {
    const ScriptNum EPIPHANY=script_pct_I(script_div(GS(u,CAS_SDEFENSE,0),N(2)));
    LOWER_BY(CAS_SDEFENSE,EPIPHANY,CAUSE_HIEROPHANY);
    RAISE_BY(CAS_SDEFENSEPENALTY,EPIPHANY,CAUSE_HIEROPHANY);
    static const int16_t stripped[]={CAS_APOISONIMMUNITY,CAS_ASTONINGIMMUNITY,
      CAS_AILLUSIONIMMUNITY,CAS_ADEATHIMMUNITY,CAS_AFIREIMMUNITY,CAS_ACOLDIMMUNITY,
      CAS_AWEAPONIMMUNITY,CAS_AMISSILEIMMUNITY,CAS_AMAGICIMMUNITY,CAS_ALIGHTNINGRESISTANCE,
      CAS_ANEGATEFIRSTSTRIKE,CAS_AMERGING,CAS_AFLYING,CAS_ANONCORPOREAL,CAS_AWATERWALKING,
      CAS_AFORESTER,CAS_AMOUNTAINEER,CAS_ATELEPORTING};
    for(unsigned k=0;k<sizeof stripped/sizeof stripped[0];k++)
      SETSTAT(u,stripped[k],0,N(0),CAUSE_HIEROPHANY);
  }
NOEPIPHANY:
  // UnitCalc.CAS!NOEPIPHANY!
  // Trapped (base flag) or in a Fairy Maze (base combat flag): no combat movement, no Flying;
  // Sailing off the sea, none on it.
  if(IF_TRUE(script_AND(script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCTRAPPED,1)),N(0)),
       script_eq(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCFAIRYMAZE,1)),N(0)))))
    goto NOTRAP;
  SETSTAT(u,CAS_SCOMBATMAXMOVES,0,N(0),CAUSE_TRAPPED);
  SETSTAT(u,CAS_SCOMBATMOVESLEFT,0,N(0),CAUSE_TRAPPED);
  SETSTAT(u,CAS_AFLYING,0,N(0),CAUSE_TRAPPED);
  if(IF_TRUE(script_ne(CT,N(CAS_CTSEA))))SETSTAT(u,CAS_ASAILING,0,N(1),CAUSE_TRAPPED);
  else SETSTAT(u,CAS_ASAILING,0,N(0),CAUSE_TRAPPED);
NOTRAP:
  // UnitCalc.CAS!NOTRAP!
  // Red Button (base spell ability 294): its base charge only once its damage reaches half its
  // hit points (`%I( f * hp / 2 )`, grouped to the right: f times hp/2).
  if(IF_TRUE(script_ne(GS(u,CAS_SSPELLABILITY,1),N(294))))goto NOREDBOTTON;
  {
    const ScriptNum TRIGGERPOINT=script_pct_I(script_mul(GS(u,CAS_SFIGURES,1),
      script_div(GS(u,CAS_SHP,0),N(2))));
    if(IF_TRUE(script_lt(N(script_GETDAMAGE(g,u,0)),TRIGGERPOINT)))
      SETSTAT(u,CAS_SCHARGESLEFT,1,N(0),CAUSE_RED_BUTTON);
    else SETSTAT(u,CAS_SCHARGESLEFT,1,N(1),CAUSE_RED_BUTTON);
  }
NOREDBOTTON:{
  // UnitCalc.CAS!NOREDBOTTON!
  // Tactical Retreat (base spell ability 300): its base charge only with another unit of its
  // owner in the combat and not retreating, and, but for player 0's unit, once its damage reaches
  // three quarters of its hit points (`%I( 3 * f * hp / 4 )`, grouped to the right). The loop runs
  // over every unit (`MAXUNIT()`), which visits the card's unit and the other card's dead slot
  // (CLAUDE.md, *Rulings*: a Warlord script's loop over every unit).
  if(IF_TRUE(script_ne(GS(u,CAS_SSPELLABILITY,1),N(CAS_STACTICALRETREAT))))goto NOTACTICRETREAT;
  const ScriptNum TRIGGERPOINT=script_pct_I(script_mul(N(3),script_mul(GS(u,CAS_SFIGURES,1),
    script_div(GS(u,CAS_SHP,0),N(4)))));
  ScriptNum OURSIDE=N(0);
  {
    ScriptNum I=N(1);
    do{
      const int64_t i=ARG(I);
      if(IF_TRUE(script_eq(N(script_INCOMBAT(g,i)),N(0))))goto NOTOURSIDE;
      if(IF_TRUE(script_eq(N(script_ALIVE(g,i)),N(0))))goto NOTOURSIDE;
      if(IF_TRUE(script_gt(N(script_GETCOMBATENCHANTMENTFLAG(g,i,CAS_ENCTACTICALRETREAT,0)),N(0))))
        goto NOTOURSIDE;
      if(IF_TRUE(script_eq(GS(i,CAS_SOWNER,1),W)))OURSIDE=script_add(OURSIDE,N(1));
NOTOURSIDE:
      // UnitCalc.CAS!NOTOURSIDE!
      ;
    }while(script_NEXT(&I,N(script_MAXUNIT(g)),N(1)));
    // The off-card units of the card's side (ally_units): in combat while the combat is, alive,
    // not retreating, and of its player.
    AllyUnit ally[ALLY_UNITS_MAX];
    const int allies=ally_units(g,ally);
    for(int k=0;k<allies;k++){
      if(IF_TRUE(script_eq(N(Iscombat(g)?1:0),N(0))))continue;
      if(IF_TRUE(script_eq(N(g->card),W)))OURSIDE=script_add(OURSIDE,N(1));
    }
  }
  if(IF_TRUE(script_AND(script_gt(OURSIDE,N(1)),
       script_eq(GS(u,CAS_SSPELLABILITY,1),N(CAS_STACTICALRETREAT))))){
    if(IF_TRUE(script_ne(W,N(0)))){
      if(IF_TRUE(script_lt(N(script_GETDAMAGE(g,u,0)),TRIGGERPOINT)))
        SETSTAT(u,CAS_SCHARGESLEFT,1,N(0),CAUSE_TACTICAL_RETREAT);
      else SETSTAT(u,CAS_SCHARGESLEFT,1,N(1),CAUSE_TACTICAL_RETREAT);
    }else SETSTAT(u,CAS_SCHARGESLEFT,1,N(1),CAUSE_TACTICAL_RETREAT);
  }else SETSTAT(u,CAS_SCHARGESLEFT,1,N(0),CAUSE_TACTICAL_RETREAT);
  // Its effect: a retreating unit is made Undead and killed. Its combat flag is stored only by
  // Tactical Retreat [300] and Tactical Recall [328] (`COSpell.CAS!SELFPRESERVE!` onward), which
  // are not offered (CLAUDE.md, *Purpose and scope*), so no card reaches it. This
  // `DEALCOMBATDAMAGE` runs in `UnitCalc.CAS`, at every `RecalculateUnits`, not in
  // `CombatEndTurn.CAS`, so the Ruling on `CombatEndTurn.CAS`'s damage does not cover it.
  if(IF_TRUE(script_eq(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCTACTICALRETREAT,0)),N(0))))
    goto THEEND;
  NOT_PORTED("UnitCalc.CAS's Tactical Retreat effect, after !NOREDBOTTON!'s retreat flag test");
  }
NOTACTICRETREAT:
  // UnitCalc.CAS!NOTACTICRETREAT!
  // Strategic Recall's effect, behind the same flag, which no card reaches (above).
  if(IF_TRUE(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCTACTICALRETREAT,0))))
    NOT_PORTED("UnitCalc.CAS's Strategic Recall effect, after !NOTACTICRETREAT!");
THEEND:
  // UnitCalc.CAS!THEEND!
  return;
}
#undef NMAX
// `Reference docs/Script source/Warlord 1.5.12.9/CreateUnit.CAS`, whole, with C the city that
// built the unit and U the unit (`Newunitfromcity`'s SetScriptNumVar, $0059712F, $0059714A). Each
// label is a C label of the same name, the target of the script's `GOTO`s. A condition reads as
// F854.3b reads it: no precedence, grouping to the right, `%AND` and `%OR` evaluating both
// operands; a statement whose last argument leaves `(` open stores the value F932.evidence.md
// gives it. Its two `RND` draws return the face the card states (creation_draw).
#define CE(k) N(script_CITYENCHANT(g,C,(k)))
#define IB(k) N(script_ISBUILT(g,C,(k)))
#define ORE(k) N(script_OREINRANGE(g,C,(k)))
#define SPELLSTATE_IS(s) script_eq(N(script_SPELLSTATE(g,ARG(W),(s))),N(2))
// `GetStat(U, sel, 1, which)`, an ability-strength read (script_GETSTAT_AF), and the `SETSTAT` of
// one, with `which` its fifth argument.
#define GSAF(sel,which) N(script_GETSTAT_AF(g,u,(sel),1,(which)))
#define SETSTAT_AF(sel,layer,x,which,cause) \
  Run_SETSTAT(g,u,(sel),(layer),ARG(x),(which),(cause))
// `SETSTAT(U, sel, 1, GetStat(U, sel, 1) + d)`, the base record's field raised by d.
#define RAISE_BASE(sel,d,cause) SETSTAT(u,(sel),1,script_add(GS(u,(sel),1),N(d)),(cause))
// The face `RND(n)` (F929.evidence.md T1, T18: 0..n-1) returns for one of `CreateUnit.CAS`'s two
// draws, the outcome the card states for it (`Reference docs/Warlord control set.md`, D1; the
// translation's pillar_lucky and chaos_rift_warp, Calculator/caster_translate.js): Pillar of
// Faith's `LUCK=RND(5)+1` is 5, Lucky, on face 4 and 1 on face 0; Chaos Rift's `R=RND(30)+1` is 1,
// 2 or 3, the warp of attack, defense or resistance, on faces 0, 1 and 2, and 4, no warp, on face
// 3.
static int64_t creation_draw(const CasterEngineState *g,int64_t n,int pillar){
  if(pillar){
    if(n!=5)HALT("creation_draw: Pillar of Faith's draw is not RND(5).");
    return g->pillar_lucky?4:0;
  }
  if(n!=30)HALT("creation_draw: Chaos Rift's draw is not RND(30).");
  if(g->chaos_rift_warp>3)HALT("creation_draw: the stated Chaos Rift warp is outside 0..3.");
  return g->chaos_rift_warp?g->chaos_rift_warp-1:3;
}
static void CreateUnit_CAS(CasterEngineState *g,int64_t C,int64_t U){
  ROUTINE();
  const int64_t u=U;
  // CreateUnit.CAS~"W=CITYOWNER(C);" .. "OWNCRYSX=0;"
  ScriptNum W=N(script_CITYOWNER(g,C));
  ScriptNum RACE=N(script_CITYRACE(g,C));
  ScriptNum TATTOO=N(0);
  if(IF_TRUE(SPELLSTATE_IS(CAS_STTATTOOMAGIC)))TATTOO=N(1);
  ScriptNum LOGISTIC=N(0),OWNMITHRIL=N(0),OWNADAMANTIUM=N(0),OWNORIHALCON=N(0),OWNCRYSX=N(0);
  // Strategic Logistic: the ores of every city of the owner.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STSTRATEGICLOGISTIC)),N(2))))
    goto NOLOGISTIC;
  LOGISTIC=N(1);
  {
    ScriptNum I=N(1);
    const ScriptNum last=N(script_MAXCITY(g));
    do{
      if(IF_TRUE(script_ne(N(script_CITYOWNER(g,ARG(I))),W)))goto NOTLINK;
      OWNMITHRIL=script_add(OWNMITHRIL,N(script_OREINRANGE(g,ARG(I),CAS_OREMITHRIL)));
      OWNADAMANTIUM=script_add(OWNADAMANTIUM,N(script_OREINRANGE(g,ARG(I),CAS_OREADAMANTIUM)));
      OWNORIHALCON=script_add(OWNORIHALCON,N(script_OREINRANGE(g,ARG(I),CAS_OREORIHALCON)));
      OWNCRYSX=script_add(OWNCRYSX,N(script_OREINRANGE(g,ARG(I),CAS_ORECRYSX)));
NOTLINK:
      // CreateUnit.CAS!NOTLINK!
      ;
    }while(script_NEXT(&I,last,N(1)));
  }
NOLOGISTIC:
  // CreateUnit.CAS!NOLOGISTIC!
  // The Alchemist retort: magic weapons, but in a Barbarian city.
  if(IF_TRUE(script_AND(N(script_RETORT(g,ARG(W),CAS_ALCHEMIST)),
                        script_ne(RACE,N(CAS_RCBARBARIAN)))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCMAGIC,CAS_ABASE,1,CAUSE_ALCHEMIST_RETORT);
  // The Artificer retort, for a mechanical unit: magic weapons, +1 attack (over the calculated
  // record's), ranged and defense, +2 resistance and +2 of each movement
  // (`CreateUnit.CAS~"IF RETORT(W,Artificer) %AND"`).
  if(IF_TRUE(script_AND(N(script_RETORT(g,ARG(W),CAS_ARTIFICER)),
                        script_eq(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(1))))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCMAGIC,1,1,CAUSE_ARTIFICER_RETORT);
    SETSTAT(u,CAS_SATTACK,1,script_add(GS(u,CAS_SATTACK,0),N(1)),CAUSE_ARTIFICER_RETORT);
    RAISE_BASE(CAS_SRANGED,1,CAUSE_ARTIFICER_RETORT);
    RAISE_BASE(CAS_SDEFENSE,1,CAUSE_ARTIFICER_RETORT);
    RAISE_BASE(CAS_SRESIST,2,CAUSE_ARTIFICER_RETORT);
    RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_ARTIFICER_RETORT);
    RAISE_BASE(CAS_SOLMOVESLEFT,2,CAUSE_ARTIFICER_RETORT);
    RAISE_BASE(CAS_SCOMBATMAXMOVES,2,CAUSE_ARTIFICER_RETORT);
    RAISE_BASE(CAS_SCOMBATMOVESLEFT,2,CAUSE_ARTIFICER_RETORT);
  }
  // Magic Perimeter, with no Evil Presence: magic weapons.
  if(IF_TRUE(script_AND(script_eq(CE(CAS_CEEVILPRESENCE),N(-1)),
                        script_gt(CE(CAS_CEMAGICPERIMETER),N(-1)))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCMAGIC,1,1,CAUSE_MAGIC_PERIMETER);
  // Sorcerer's Stone or an Alchemist's Guild, with no Evil Presence: magic weapons, and the ore
  // level's Mithril, Adamantium or Orihalcon
  // (`CreateUnit.CAS~"CESorcererStone)>-1) %OR (ISBUILT(C,BAlchemistGuild))"`).
  if(IF_TRUE(script_AND(script_eq(CE(CAS_CEEVILPRESENCE),N(-1)),
       script_OR(script_gt(CE(CAS_CESORCERERSTONE),N(-1)),IB(CAS_BALCHEMISTGUILD))))){
    ScriptNum ORELEVEL=N(0);
    if(IF_TRUE(script_OR(script_gt(ORE(CAS_OREMITHRIL),N(0)),
         script_AND(script_gt(LOGISTIC,N(0)),script_gt(OWNMITHRIL,N(0))))))ORELEVEL=N(1);
    if(IF_TRUE(script_OR(script_gt(ORE(CAS_OREADAMANTIUM),N(0)),
         script_AND(script_gt(LOGISTIC,N(0)),script_gt(OWNADAMANTIUM,N(0))))))ORELEVEL=N(2);
    if(IF_TRUE(IB(CAS_BLAVASMELTER)))ORELEVEL=script_add(ORELEVEL,N(1));
    if(IF_TRUE(script_AND(IB(CAS_BALCHEMISTGUILD),script_gt(CE(CAS_CESORCERERSTONE),N(-1)))))
      ORELEVEL=script_add(ORELEVEL,N(1));
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCMAGIC,CAS_ABASE,1,CAUSE_CITY_WEAPONS);
    if(IF_TRUE(script_eq(ORELEVEL,N(1))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCMITHRIL,CAS_ABASE,1,CAUSE_CITY_WEAPONS);
    if(IF_TRUE(script_gt(ORELEVEL,N(1))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCADAMANT,CAS_ABASE,1,CAUSE_CITY_WEAPONS);
    if(IF_TRUE(script_OR(script_gt(ORELEVEL,N(2)),script_OR(script_gt(ORE(CAS_OREORIHALCON),N(0)),
         script_AND(script_gt(LOGISTIC,N(0)),script_gt(OWNORIHALCON,N(0)))))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCORIHALCON,CAS_ABASE,1,CAUSE_CITY_WEAPONS);
  }
  // Adamantium with Orihalcon: base Transmute Equipment.
  if(IF_TRUE(script_AND(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCADAMANT,CAS_ABASE)),
                        N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCORIHALCON,CAS_ABASE)))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCTRANSMUTEEQUIPMENT,CAS_ABASE,1,
      CAUSE_TRANSMUTE_EQUIPMENT_GRANT);
  // A generic unit but the Settlers (type 44) becomes a unit of the city's race.
  if(IF_TRUE(script_OR(script_ne(GS(u,CAS_SRACE,1),N(CAS_RCGENERIC)),
                       script_eq(GS(u,CAS_STYPEID,1),N(44)))))
    goto NOTGENERIC;
  if(IF_TRUE(script_eq(RACE,N(CAS_RCBARBARIAN)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCBARBARIAN),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_AFORESTER,1,N(1),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_AMOUNTAINEER,1,N(1),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_STOHIT,10,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCBEASTMEN)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCBEASTMEN),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SATTACK,1,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SHP,1,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCDARKELF)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCDARKELF),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,2,CAUSE_RACIAL_CONVERSION);
    if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,1),N(0))))SETSTAT(u,CAS_SRANGEDTYPE,1,N(30),CAUSE_RACIAL_CONVERSION);
    if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(37)))){
      SETSTAT(u,CAS_SRANGED,1,N(0),CAUSE_RACIAL_CONVERSION);
      SETSTAT(u,CAS_SMAXAMMO,1,N(0),CAUSE_RACIAL_CONVERSION);
      SETSTAT(u,CAS_SSPELLABILITY,1,N(CAS_SFIREBALL),CAUSE_RACIAL_CONVERSION);
      SETSTAT(u,CAS_SSPELLCHARGES,1,N(4),CAUSE_RACIAL_CONVERSION);
    }
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCDRACONIAN)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCDRACONIAN),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,1,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCDWARF)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCDWARF),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_AMOUNTAINEER,1,N(1),CAUSE_RACIAL_CONVERSION);
    // CreateUnit.CAS!NOLOGISTIC!+85 "SETSTAT(U,SDefense,1,(GETSTAT(U,SDefense,1)+3);": its open
    // `(` closed at the `;` (F932.evidence.md), as for each statement cited below.
    RAISE_BASE(CAS_SDEFENSE,3,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,2,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCGNOLL)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCGNOLL),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SATTACK,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SOLMOVESLEFT,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SCOMBATMAXMOVES,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SCOMBATMOVESLEFT,2,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCHALFLING)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCHALFLING),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SATTACK,-1,CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_ALUCKY,1,N(1),CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCHIGHELF)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCHIGHELF),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_AFORESTER,1,N(1),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_STOHIT,10,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,2,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCHIGHMEN)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCHIGHMEN),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,-1,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCKLACKON)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCKLACKON),CAUSE_RACIAL_CONVERSION);
    // CreateUnit.CAS!NOTGENERIC!-63 "SETSTAT(U,SDefense,1,(GETSTAT(U,SDefense,1)+2);"
    // (F932.evidence.md).
    RAISE_BASE(CAS_SDEFENSE,2,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCLIZARD)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCLIZARD),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,-1,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SHP,1,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCNOMAD)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCNOMAD),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SMAXAMMO,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,3,CAUSE_RACIAL_CONVERSION);
    if(IF_TRUE(script_eq(GS(u,CAS_ASAILING,1),N(0)))){
      RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_RACIAL_CONVERSION);
      RAISE_BASE(CAS_SOLMOVESLEFT,2,CAUSE_RACIAL_CONVERSION);
    }
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCORC)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCORC),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_SSPELLABILITY,1,N(CAS_STACTICALRETREAT),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_SSPELLCHARGES,1,N(1),CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCTROLL)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCTROLL),CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SATTACK,3,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SHP,3,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SRESIST,1,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCXUANYUAN)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCXUANYUAN),CAUSE_RACIAL_CONVERSION);
    // CreateUnit.CAS!NOTGENERIC!-29 "SETSTAT(U,SDefense,1,(GETSTAT(U,SDefense,1)-1);"
    // (F932.evidence.md).
    RAISE_BASE(CAS_SDEFENSE,-1,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SHP,5,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCRAKHSHASA)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCRAKHSHASA),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_AFORESTER,1,N(1),CAUSE_RACIAL_CONVERSION);
    // CreateUnit.CAS!NOTGENERIC!-22 "SETSTAT(U,SDefense,1,(GETSTAT(U,SDefense,1)+1);"
    // (F932.evidence.md).
    RAISE_BASE(CAS_SDEFENSE,1,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SOLMOVESLEFT,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SCOMBATMAXMOVES,2,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SCOMBATMOVESLEFT,2,CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCHAWKMEN)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCHAWKMEN),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_AMOUNTAINEER,1,N(1),CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
  if(IF_TRUE(script_eq(RACE,N(CAS_RCGOBLIN)))){
    SETSTAT(u,CAS_SRACE,1,N(CAS_RCGOBLIN),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_SATTACK,1,script_sub(GS(u,CAS_SATTACK,1),
      script_pct_I(script_div(GS(u,CAS_SATTACK,1),N(5)))),CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_SRANGED,1,script_sub(GS(u,CAS_SRANGED,1),
      script_pct_I(script_div(GS(u,CAS_SRANGED,1),N(5)))),CAUSE_RACIAL_CONVERSION);
    // CreateUnit.CAS!NOTGENERIC!-6 "SETSTAT(U,SToDefend,1,(GETSTAT(U,SToDefend,1)-10);"
    // (F932.evidence.md).
    RAISE_BASE(CAS_STODEFEND,-10,CAUSE_RACIAL_CONVERSION);
    RAISE_BASE(CAS_SFIGURES,2,CAUSE_RACIAL_CONVERSION);
    SETSTAT(u,CAS_SHP,1,script_sub(GS(u,CAS_SHP,1),
      script_pct_I(script_div(GS(u,CAS_SHP,1),N(2)))),CAUSE_RACIAL_CONVERSION);
    goto NOTGENERIC;
  }
NOTGENERIC:
  // CreateUnit.CAS!NOTGENERIC!
  // Holy Mother's Wind Walking, the Squires' Caravan Logistics and the Gliders' Guardian Wind,
  // each where the unit lacks it (as UnitCalcPre_CAS_owner_turn stores them in the owner's turn).
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_STYPEID,1),N(323)),
       script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCWINDWALKING,1)),N(0))))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWINDWALKING,CAS_ABASE,1,CAUSE_HOLY_MOTHER_WIND_WALKING);
    RAISE_BASE(CAS_SOLMOVESLEFT,6,CAUSE_HOLY_MOTHER_WIND_WALKING);
  }
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_STYPEID,1),N(212)),
       script_eq(GS(u,CAS_SCARAVANLOGISTIC,1),N(0))))){
    SETSTAT(u,CAS_SCARAVANLOGISTIC,1,N(1),CAUSE_CARAVAN_LOGISTIC);
    RAISE_BASE(CAS_SOLMAXMOVES,4,CAUSE_CARAVAN_LOGISTIC);
    RAISE_BASE(CAS_SOLMOVESLEFT,4,CAUSE_CARAVAN_LOGISTIC);
  }
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_STYPEID,1),N(360)),
       script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCGUARDIANWIND,1)),N(0)))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCGUARDIANWIND,1,1,CAUSE_GLIDER_GUARDIAN_WIND);
  // The Midget Submarine's Invisibility.
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_STYPEID,1),N(361)),
       script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCINVISIBILITY,1)),N(0)))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCINVISIBILITY,1,1,CAUSE_SUBMARINE_INVISIBILITY);
  // Evil Presence disables the bonuses below, to CreateUnit.CAS!HASEVILPRESENCE!.
  if(IF_TRUE(script_gt(CE(CAS_CEEVILPRESENCE),N(-1))))goto HASEVILPRESENCE;
  // Caravanserai, for a unit that does not sail: Caravan Logistics and +4 overland movement.
  if(IF_TRUE(script_AND(IB(CAS_BCARAVANSERAI),script_eq(GS(u,CAS_ASAILING,1),N(0))))){
    SETSTAT(u,CAS_SCARAVANLOGISTIC,1,N(1),CAUSE_CARAVANSERAI);
    RAISE_BASE(CAS_SOLMAXMOVES,4,CAUSE_CARAVANSERAI);
    RAISE_BASE(CAS_SOLMOVESLEFT,4,CAUSE_CARAVANSERAI);
  }
  // A Military Workshop or Rocketry: the blackpowder upgrade of a missile, boulder, thrown or
  // fire breath attack (up to `CreateUnit.CAS!NOMILITARYWORKSHOP!`).
  if(IF_TRUE(script_AND(script_eq(IB(CAS_BMILITARYWORKSHOP),N(0)),
       script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STROCKETRY)),N(2)))))
    goto NOMILITARYWORKSHOP;
  if(IF_TRUE(script_OR(script_AND(script_gt(GS(u,CAS_SRANGED,1),N(0)),
                                  script_lt(GS(u,CAS_SRANGEDTYPE,1),N(30))),
       script_OR(script_gt(GS(u,CAS_STHROWN,1),N(0)),script_gt(GS(u,CAS_SFIREBREATH,1),N(0)))))){
    SETSTAT(u,CAS_SBLACKPOWDERUPGRADE,1,N(1),CAUSE_MILITARY_WORKSHOP);
    if(IF_TRUE(script_ne(GSAF(CAS_AFPOISON,1),N(100))))
      SETSTAT_AF(CAS_AFPOISON,1,script_add(GSAF(CAS_AFPOISON,1),N(1)),1,CAUSE_MILITARY_WORKSHOP);
    else SETSTAT_AF(CAS_AFPOISON,1,N(1),1,CAUSE_MILITARY_WORKSHOP);
    if(IF_TRUE(script_OR(script_gt(GS(u,CAS_STHROWN,1),N(0)),
         script_AND(script_gt(GS(u,CAS_SRANGED,1),N(0)),
                    script_lt(GS(u,CAS_SRANGEDTYPE,1),N(30)))))){
      if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SRANGED,1),N(0)),
           script_AND(script_gt(GS(u,CAS_SRANGEDTYPE,1),N(19)),
                      script_lt(GS(u,CAS_SRANGEDTYPE,1),N(30))))))
        SETSTAT(u,CAS_SRANGEDTYPE,1,N(13),CAUSE_MILITARY_WORKSHOP);
      if(IF_TRUE(script_AND(script_eq(GSAF(CAS_AFARMORPIERCING,1),N(0)),
                            script_eq(GSAF(CAS_AFDOOM,1),N(0)))))
        SETSTAT_AF(CAS_AFARMORPIERCING,1,N(1),1,CAUSE_MILITARY_WORKSHOP);
      else{
        if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,1),N(0))))RAISE_BASE(CAS_SRANGED,2,CAUSE_MILITARY_WORKSHOP);
        if(IF_TRUE(script_gt(GS(u,CAS_STHROWN,1),N(0))))RAISE_BASE(CAS_STHROWN,4,CAUSE_MILITARY_WORKSHOP);
      }
    }
    if(IF_TRUE(script_gt(GS(u,CAS_SFIREBREATH,1),N(0))))RAISE_BASE(CAS_SFIREBREATH,4,CAUSE_MILITARY_WORKSHOP);
  }
NOMILITARYWORKSHOP:
  // CreateUnit.CAS!NOMILITARYWORKSHOP!
  // Baray: Water Walking for type 219, and Mariner.
  if(IF_TRUE(script_eq(IB(CAS_BBARAY),N(0))))goto NOBARAY;
  if(IF_TRUE(script_AND(script_eq(GS(u,CAS_STYPEID,1),N(219)),
                        script_eq(GS(u,CAS_AWATERWALKING,1),N(0)))))
    SETSTAT(u,CAS_AWATERWALKING,1,N(1),CAUSE_BARAY);
  if(IF_TRUE(script_eq(GS(u,CAS_SMARINER,1),N(0))))SETSTAT(u,CAS_SMARINER,1,N(1),CAUSE_BARAY);
NOBARAY:
  // CreateUnit.CAS!NOBARAY!
  // The unique racial buildings, which a Dark Elf, High Elf or Klackon city skips. The first the
  // city has decides; each stores its label in SMultiLabel.
  if(IF_TRUE(script_OR(script_eq(RACE,N(CAS_RCDARKELF)),
       script_OR(script_eq(RACE,N(CAS_RCHIGHELF)),script_eq(RACE,N(CAS_RCKLACKON))))))
    goto ENDOFUNIQUEBUILDING;
  // Altar of Storm: a lightning breath of the thrown attack + 1, and no thrown attack.
  if(IF_TRUE(IB(CAS_BALTAROFSTORM))){
    SETSTAT(u,CAS_SMULTILABEL,1,N(1),CAUSE_ALTAR_OF_STORM);
    SETSTAT(u,CAS_SLIGHTNINGBREATH,1,script_add(GS(u,CAS_STHROWN,1),N(1)),CAUSE_ALTAR_OF_STORM);
    SETSTAT(u,CAS_STHROWN,1,N(0),CAUSE_ALTAR_OF_STORM);
    goto ENDOFUNIQUEBUILDING;
  }
  // Idol of the Heavenly Bull: a quarter more hit points, at least 1
  // (`CreateUnit.CAS~"IF ISBUILT(C,BIdolOfHeavenlyBull) THEN {"`). The literal 0.25 is 1/4
  // (`Reference docs/Caster binary/F854.3b.evidence.md`, *Literals*).
  if(IF_TRUE(IB(CAS_BIDOLOFHEAVENLYBULL))){
    ScriptNum HPGAIN=script_pct_I(script_mul(GS(u,CAS_SHP,1),numformat2(25,100)));
    if(IF_TRUE(script_eq(HPGAIN,N(0))))HPGAIN=N(1);
    SETSTAT(u,CAS_SMULTILABEL,1,N(2),CAUSE_IDOL_OF_HEAVENLY_BULL);
    SETSTAT(u,CAS_SHP,1,script_add(GS(u,CAS_SHP,1),HPGAIN),CAUSE_IDOL_OF_HEAVENLY_BULL);
    goto ENDOFUNIQUEBUILDING;
  }
  // Pool of Repentance: +1 defense and resistance (F932.evidence.md:
  // CreateUnit.CAS!NODRAGONMOUND!-19 "SETSTAT(U,SDefense,1,(GETSTAT(U,SDefense,1)+1)"
  // CreateUnit.CAS!NODRAGONMOUND!-18 "SETSTAT(U,SResist,1,(GETSTAT(U,SResist,1)+1)").
  if(IF_TRUE(IB(CAS_BPOOLOFREPENTANCE))){
    SETSTAT(u,CAS_SMULTILABEL,1,N(3),CAUSE_POOL_OF_REPENTANCE);
    RAISE_BASE(CAS_SDEFENSE,1,CAUSE_POOL_OF_REPENTANCE);
    RAISE_BASE(CAS_SRESIST,1,CAUSE_POOL_OF_REPENTANCE);
    goto ENDOFUNIQUEBUILDING;
  }
  // Dragon Mound: +1 defense and +2 fire breath (F932.evidence.md:
  // CreateUnit.CAS!NODRAGONMOUND!-10 "SETSTAT(U,SDefense,1,(GETSTAT(U,SDefense,1)+1)"
  // CreateUnit.CAS!NODRAGONMOUND!-9 "SETSTAT(U,SFireBreath,1,(GETSTAT(U,SFireBreath,1)+2)"), and
  // for a flying unit +2 of each movement.
  if(IF_TRUE(script_eq(IB(CAS_BDRAGONMOUND),N(0))))goto NODRAGONMOUND;
  SETSTAT(u,CAS_SMULTILABEL,1,N(4),CAUSE_DRAGON_MOUND);
  RAISE_BASE(CAS_SDEFENSE,1,CAUSE_DRAGON_MOUND);
  RAISE_BASE(CAS_SFIREBREATH,2,CAUSE_DRAGON_MOUND);
  if(IF_TRUE(script_gt(GS(u,CAS_AFLYING,1),N(0)))){
    RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_DRAGON_MOUND);
    RAISE_BASE(CAS_SOLMOVESLEFT,2,CAUSE_DRAGON_MOUND);
    RAISE_BASE(CAS_SCOMBATMAXMOVES,2,CAUSE_DRAGON_MOUND);
    RAISE_BASE(CAS_SCOMBATMOVESLEFT,2,CAUSE_DRAGON_MOUND);
  }
  goto ENDOFUNIQUEBUILDING;
NODRAGONMOUND:
  // CreateUnit.CAS!NODRAGONMOUND!
  // Ludus Agoge: type 139 +2 of each movement; any other +1 attack, resistance and hit points,
  // and +1 ranged where it has one.
  if(IF_TRUE(script_eq(IB(CAS_BAGOGE),N(0))))goto NOAGOGE;
  SETSTAT(u,CAS_SMULTILABEL,1,N(6),CAUSE_AGOGE);
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(139)))){
    RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_AGOGE);
    RAISE_BASE(CAS_SOLMOVESLEFT,2,CAUSE_AGOGE);
    RAISE_BASE(CAS_SCOMBATMAXMOVES,2,CAUSE_AGOGE);
    RAISE_BASE(CAS_SCOMBATMOVESLEFT,2,CAUSE_AGOGE);
    goto ENDOFUNIQUEBUILDING;
  }else{
    RAISE_BASE(CAS_SATTACK,1,CAUSE_AGOGE);
    RAISE_BASE(CAS_SRESIST,1,CAUSE_AGOGE);
    RAISE_BASE(CAS_SHP,1,CAUSE_AGOGE);
    if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,1),N(0))))RAISE_BASE(CAS_SRANGED,1,CAUSE_AGOGE);
    goto ENDOFUNIQUEBUILDING;
  }
NOAGOGE:
  // CreateUnit.CAS!NOAGOGE!
  // Altar of the Sun: Holy Mother (type 323) +1 attack; any other but the Settlers (type 44) +1
  // figure.
  if(IF_TRUE(script_eq(IB(CAS_BALTAROFTHESUN),N(0))))goto NOALTAROFTHESUN;
  SETSTAT(u,CAS_SMULTILABEL,1,N(7),CAUSE_ALTAR_OF_THE_SUN);
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(323)))){
    RAISE_BASE(CAS_SATTACK,1,CAUSE_ALTAR_OF_THE_SUN);
    goto ENDOFUNIQUEBUILDING;
  }else{
    if(IF_TRUE(script_ne(GS(u,CAS_STYPEID,1),N(44))))
      RAISE_BASE(CAS_SFIGURES,1,CAUSE_ALTAR_OF_THE_SUN);
    goto ENDOFUNIQUEBUILDING;
  }
NOALTAROFTHESUN:
  // CreateUnit.CAS!NOALTAROFTHESUN!
  // Altar of the Moon: +1 rage and resistance, Poison Immunity, +2 ranged where it has one; type
  // 210 Poison 2, type 203 Poison 100, which clears the flag, and Life Steal -1.
  if(IF_TRUE(script_eq(IB(CAS_BALTAROFTHEMOON),N(0))))goto NOALTAROFTHEMOON;
  SETSTAT(u,CAS_SMULTILABEL,1,N(8),CAUSE_ALTAR_OF_THE_MOON);
  RAISE_BASE(CAS_SRAGE,1,CAUSE_ALTAR_OF_THE_MOON);
  RAISE_BASE(CAS_SRESIST,1,CAUSE_ALTAR_OF_THE_MOON);
  SETSTAT(u,CAS_APOISONIMMUNITY,1,N(1),CAUSE_ALTAR_OF_THE_MOON);
  if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,1),N(0))))
    RAISE_BASE(CAS_SRANGED,2,CAUSE_ALTAR_OF_THE_MOON);
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(210)))){
    SETSTAT_AF(CAS_AFPOISON,1,N(2),1,CAUSE_ALTAR_OF_THE_MOON);
    goto ENDOFUNIQUEBUILDING;
  }
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(203)))){
    SETSTAT_AF(CAS_AFPOISON,1,N(100),1,CAUSE_ALTAR_OF_THE_MOON);
    SETSTAT_AF(CAS_AFLIFESTEAL,1,N(-1),1,CAUSE_ALTAR_OF_THE_MOON);
    goto ENDOFUNIQUEBUILDING;
  }
  goto ENDOFUNIQUEBUILDING;
NOALTAROFTHEMOON:
  // CreateUnit.CAS!NOALTAROFTHEMOON!
  // Frost Club Hall: type 145 Regeneration and Armor Piercing; any other Cold Immunity and twice
  // its regeneration.
  if(IF_TRUE(script_eq(IB(CAS_BFROSTCLUB),N(0))))goto NOFROSTCLUB;
  SETSTAT(u,CAS_SMULTILABEL,1,N(9),CAUSE_FROST_CLUB);
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(145)))){
    SETSTAT(u,CAS_AREGENERATION,1,N(1),CAUSE_FROST_CLUB);
    SETSTAT_AF(CAS_AFARMORPIERCING,1,N(1),1,CAUSE_FROST_CLUB);
    goto ENDOFUNIQUEBUILDING;
  }else{
    SETSTAT(u,CAS_ACOLDIMMUNITY,1,N(1),CAUSE_FROST_CLUB);
    SETSTAT(u,CAS_AREGENERATION,1,script_mul(GS(u,CAS_AREGENERATION,1),N(2)),CAUSE_FROST_CLUB);
    goto ENDOFUNIQUEBUILDING;
  }
NOFROSTCLUB:
  // CreateUnit.CAS!NOFROSTCLUB!
  // Sancta Basilica: +3 resistance; types 108 and 231 Sanctify and Exorcise, type 111 Lucky and
  // type 113 Magic Immunity, each with label 10, and label 11 for any other.
  if(IF_TRUE(script_eq(IB(CAS_BBASILICA),N(0))))goto NOBASILICA;
  RAISE_BASE(CAS_SRESIST,3,CAUSE_BASILICA);
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(108)))){
    SETSTAT(u,CAS_SMULTILABEL,1,N(10),CAUSE_BASILICA);
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCSANCTIFY,CAS_ABASE,1,CAUSE_BASILICA);
    SETSTAT_AF(CAS_AFEXORCISE,1,N(-1),1,CAUSE_BASILICA);
    goto ENDOFUNIQUEBUILDING;
  }
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(231)))){
    SETSTAT(u,CAS_SMULTILABEL,1,N(10),CAUSE_BASILICA);
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCSANCTIFY,CAS_ABASE,1,CAUSE_BASILICA);
    SETSTAT_AF(CAS_AFEXORCISE,1,N(-3),1,CAUSE_BASILICA);
    goto ENDOFUNIQUEBUILDING;
  }
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(111)))){
    SETSTAT(u,CAS_SMULTILABEL,1,N(10),CAUSE_BASILICA);
    SETSTAT(u,CAS_ALUCKY,1,N(1),CAUSE_BASILICA);
    goto ENDOFUNIQUEBUILDING;
  }
  if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(113)))){
    SETSTAT(u,CAS_SMULTILABEL,1,N(10),CAUSE_BASILICA);
    SETSTAT(u,CAS_AMAGICIMMUNITY,1,N(1),CAUSE_BASILICA);
    goto ENDOFUNIQUEBUILDING;
  }
  SETSTAT(u,CAS_SMULTILABEL,1,N(11),CAUSE_BASILICA);
  goto ENDOFUNIQUEBUILDING;
NOBASILICA:
  // CreateUnit.CAS!NOBASILICA!
  // Mother Fungus: +10 To Defend and +2 attack (F932.evidence.md:
  // CreateUnit.CAS!NOBASILICA!+6 "SETSTAT(U,SToDefend,1,(GETSTAT(U,SToDefend,1)+10)"
  // CreateUnit.CAS!NOBASILICA!+7 "SETSTAT(U,SAttack,1,(GETSTAT(U,SAttack,1)+2)"), +2 ranged where
  // it has one, twice its spell charges, and Poison + 1, or 1 where the flag is clear.
  if(IF_TRUE(script_eq(IB(CAS_BMOTHERFUNGUS),N(0))))goto NOMOTHERFUNGUS;
  SETSTAT(u,CAS_SMULTILABEL,1,N(12),CAUSE_MOTHER_FUNGUS);
  RAISE_BASE(CAS_STODEFEND,10,CAUSE_MOTHER_FUNGUS);
  RAISE_BASE(CAS_SATTACK,2,CAUSE_MOTHER_FUNGUS);
  if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,1),N(0))))RAISE_BASE(CAS_SRANGED,2,CAUSE_MOTHER_FUNGUS);
  if(IF_TRUE(script_gt(GS(u,CAS_SSPELLCHARGES,1),N(0))))
    SETSTAT(u,CAS_SSPELLCHARGES,1,script_mul(GS(u,CAS_SSPELLCHARGES,1),N(2)),CAUSE_MOTHER_FUNGUS);
  if(IF_TRUE(script_ne(GSAF(CAS_AFPOISON,1),N(100))))
    SETSTAT_AF(CAS_AFPOISON,1,script_add(GSAF(CAS_AFPOISON,1),N(1)),1,CAUSE_MOTHER_FUNGUS);
  else SETSTAT_AF(CAS_AFPOISON,1,N(1),1,CAUSE_MOTHER_FUNGUS);
  goto ENDOFUNIQUEBUILDING;
NOMOTHERFUNGUS:
  // CreateUnit.CAS!NOMOTHERFUNGUS!
  // Academy: type 221, or a unit that is not mechanical with a magic ranged attack, +2 figures.
  if(IF_TRUE(script_eq(IB(CAS_BACADEMY),N(0))))goto NOACADEMY;
  if(IF_TRUE(script_OR(script_eq(GS(u,CAS_STYPEID,1),N(221)),
       script_AND(script_gt(GS(u,CAS_SRANGED,1),N(0)),
         script_AND(script_gt(GS(u,CAS_SRANGEDTYPE,1),N(29)),
                    script_ne(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(1))))))){
    SETSTAT(u,CAS_SMULTILABEL,1,N(13),CAUSE_ACADEMY);
    RAISE_BASE(CAS_SFIGURES,2,CAUSE_ACADEMY);
  }
NOACADEMY:
  // CreateUnit.CAS!NOACADEMY!
  // Lava Smelter: by the ores the city reaches, Weapon Immunity, Missile Immunity, Resist
  // Elements, Elemental Armor and Flame Blade.
  if(IF_TRUE(script_eq(IB(CAS_BLAVASMELTER),N(0))))goto NOLAVASMELTER;
  {
    ScriptNum ACCESSMITHRIL=N(0),ACCESSADAMANTIUM=N(0),ACCESSORIHALCON=N(0),ACCESSCRYSX=N(0);
    if(IF_TRUE(script_OR(script_gt(ORE(CAS_OREMITHRIL),N(0)),
         script_AND(script_gt(LOGISTIC,N(0)),script_gt(OWNMITHRIL,N(0))))))ACCESSMITHRIL=N(1);
    if(IF_TRUE(script_OR(script_gt(ORE(CAS_OREADAMANTIUM),N(0)),
         script_AND(script_gt(LOGISTIC,N(0)),script_gt(OWNADAMANTIUM,N(0))))))
      ACCESSADAMANTIUM=N(1);
    if(IF_TRUE(script_OR(script_gt(ORE(CAS_OREORIHALCON),N(0)),
         script_AND(script_gt(LOGISTIC,N(0)),script_gt(OWNORIHALCON,N(0))))))
      ACCESSORIHALCON=N(1);
    if(IF_TRUE(script_OR(script_gt(ORE(CAS_ORECRYSX),N(0)),
         script_AND(script_gt(LOGISTIC,N(0)),script_gt(OWNCRYSX,N(0))))))ACCESSCRYSX=N(1);
    if(IF_TRUE(script_AND(script_gt(ACCESSMITHRIL,N(0)),script_gt(ACCESSADAMANTIUM,N(0)))))
      SETSTAT(u,CAS_AWEAPONIMMUNITY,CAS_ABASE,N(1),CAUSE_LAVA_SMELTER);
    if(IF_TRUE(script_AND(script_gt(ACCESSMITHRIL,N(0)),script_gt(ACCESSCRYSX,N(0)))))
      SETSTAT(u,CAS_AMISSILEIMMUNITY,CAS_ABASE,N(1),CAUSE_LAVA_SMELTER);
    if(IF_TRUE(script_AND(script_gt(ACCESSMITHRIL,N(0)),script_gt(ACCESSORIHALCON,N(0)))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCRESISTELEMENTS,CAS_ABASE,1,CAUSE_LAVA_SMELTER);
    if(IF_TRUE(script_AND(script_gt(ACCESSADAMANTIUM,N(0)),script_gt(ACCESSORIHALCON,N(0)))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCELEMENTALARMOR,CAS_ABASE,1,CAUSE_LAVA_SMELTER);
    if(IF_TRUE(script_AND(script_gt(ACCESSADAMANTIUM,N(0)),script_gt(ACCESSCRYSX,N(0)))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCFLAMEBLADE,CAS_ABASE,1,CAUSE_LAVA_SMELTER);
  }
  goto ENDOFUNIQUEBUILDING;
NOLAVASMELTER:
  // CreateUnit.CAS!NOLAVASMELTER!
ENDOFUNIQUEBUILDING:
  // CreateUnit.CAS!ENDOFUNIQUEBUILDING!
  // Archmage's Tutition, in an Archmage's fortress: Tutition, +15 mana, +1 spell charge and, for
  // a magic ranged type, +2 ammunition.
  if(IF_TRUE(script_eq(N(script_RETORT(g,ARG(W),CAS_ARCHMAGE)),N(0))))goto NOTARCHMAGE;
  if(IF_TRUE(script_OR(script_eq(N(script_ISFORTRESS(g,C)),N(0)),
       script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_SARCHMAGESTUTITION)),N(2)))))
    goto NOTARCHMAGE;
  SETSTAT(u,CAS_SCUSTOMTUTITION,1,N(1),CAUSE_ARCHMAGE_TUITION);
  if(IF_TRUE(script_gt(GS(u,CAS_SMAXMP,1),N(0))))RAISE_BASE(CAS_SMAXMP,15,CAUSE_ARCHMAGE_TUITION);
  if(IF_TRUE(script_gt(GS(u,CAS_SSPELLCHARGES,1),N(0))))
    RAISE_BASE(CAS_SSPELLCHARGES,1,CAUSE_ARCHMAGE_TUITION);
  if(IF_TRUE(script_gt(GS(u,CAS_SRANGEDTYPE,1),N(29))))
    RAISE_BASE(CAS_SMAXAMMO,2,CAUSE_ARCHMAGE_TUITION);
NOTARCHMAGE:
  // CreateUnit.CAS!NOTARCHMAGE!
  // Survival Instinct: To Defend from the gems, gold and silver in range.
  {
    const ScriptNum OREGUILED=script_pct_I(script_add(
      script_div(script_mul(N(7),ORE(CAS_OREGEMS)),N(2)),script_add(
      script_div(script_mul(N(5),ORE(CAS_OREGOLD)),N(2)),
      script_div(script_mul(N(3),ORE(CAS_ORESILVER)),N(2)))));
    if(IF_TRUE(script_AND(N(script_HASGLOBAL(g,ARG(W),CAS_GESURVIVALINSTINCT)),
                          script_gt(OREGUILED,N(0))))){
      SETSTAT(u,CAS_STODEFEND,CAS_ABASE,script_add(GS(u,CAS_STODEFEND,CAS_ABASE),OREGUILED),
        CAUSE_SURVIVAL_INSTINCT);
      SETSTAT(u,CAS_SGUILED,CAS_ABASE,OREGUILED,CAUSE_SURVIVAL_INSTINCT);
    }
  }
  // Natural Selection: resistance from the ores in range, resistance from Nightshade, ranged and
  // Forester from Wild Game, attack from Coal and defense from Iron (up to
  // `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!`).
  if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GENATURALSELECTION)),N(0))))
    goto NOTSURVIVALTHEFITTEST;
  {
    // `%I(((1*(M))/2)+(2*(A))/2)+(3*(O))/2)+(5*(Q))/2)+(10*(X))/2))/10)`: each `k*(Y)/2` groups
    // to the right as `k*(Y/2)`, and the sum over 10 is truncated
    // (`Reference docs/Caster binary/F854.3b.evidence.md`).
    const ScriptNum OREPOWER=script_pct_I(script_div(script_add(
      script_mul(N(1),script_div(ORE(CAS_OREMITHRIL),N(2))),script_add(
      script_mul(N(2),script_div(ORE(CAS_OREADAMANTIUM),N(2))),script_add(
      script_mul(N(3),script_div(ORE(CAS_OREORIHALCON),N(2))),script_add(
      script_mul(N(5),script_div(ORE(CAS_OREQUORK),N(2))),
      script_mul(N(10),script_div(ORE(CAS_ORECRYSX),N(2))))))),N(10)));
    const ScriptNum RESIST=GS(u,CAS_SRESIST,CAS_ABASE);
    const ScriptNum RNG=GS(u,CAS_SRANGED,CAS_ABASE);
    const ScriptNum ATK=GS(u,CAS_SATTACK,CAS_ABASE);
    const ScriptNum DEF=GS(u,CAS_SDEFENSE,CAS_ABASE);
    if(IF_TRUE(script_gt(OREPOWER,N(0)))){
      SETSTAT(u,CAS_SRESIST,CAS_ABASE,script_add(RESIST,OREPOWER),CAUSE_NATURAL_SELECTION);
      SETSTAT(u,CAS_SIMMUNIZED,CAS_ABASE,OREPOWER,CAUSE_NATURAL_SELECTION);
    }
    if(IF_TRUE(script_gt(ORE(CAS_ORENIGHTSHADE),N(0)))){
      // RESIST, the resistance read before the block, plus the Nightshade (F932.evidence.md:
      // CreateUnit.CAS!NOTSURVIVALTHEFITTEST!-19 "SETSTAT U,SResist,ABase,RESIST+(1*(OREINRANGE(C,OreNightshade));"
      // CreateUnit.CAS!NOTSURVIVALTHEFITTEST!-18 "SETSTAT( U,SNaturalResist,ABase,(1*(OREINRANGE(C,OreNightshade)) );").
      SETSTAT(u,CAS_SRESIST,CAS_ABASE,script_add(RESIST,script_mul(N(1),ORE(CAS_ORENIGHTSHADE))),
        CAUSE_NATURAL_SELECTION);
      SETSTAT(u,CAS_SNATURALRESIST,CAS_ABASE,script_mul(N(1),ORE(CAS_ORENIGHTSHADE)),CAUSE_NATURAL_SELECTION);
    }
    // `OREINRANGE(C,OreWildgame)>0 %AND (RNG>0)` groups to the right: the count is compared with
    // `0 %AND (RNG>0)`, which is 0, so the ranged test does not decide
    // (`Reference docs/Caster binary/F854.3b.evidence.md`).
    if(IF_TRUE(script_gt(ORE(CAS_OREWILDGAME),script_AND(N(0),script_gt(RNG,N(0)))))){
      SETSTAT(u,CAS_SRANGED,CAS_ABASE,script_add(RNG,N(1)),CAUSE_NATURAL_SELECTION);
      SETSTAT(u,CAS_SHUNTER,CAS_ABASE,N(1),CAUSE_NATURAL_SELECTION);
    }
    if(IF_TRUE(script_gt(ORE(CAS_OREWILDGAME),N(0))))
      SETSTAT(u,CAS_AFORESTER,CAS_ABASE,N(1),CAUSE_NATURAL_SELECTION);
    if(IF_TRUE(script_gt(ORE(CAS_ORECOAL),N(0)))){
      SETSTAT(u,CAS_SATTACK,CAS_ABASE,script_add(ATK,N(1)),CAUSE_NATURAL_SELECTION);
      SETSTAT(u,CAS_SGIANTSTRENGTH,CAS_ABASE,N(1),CAUSE_NATURAL_SELECTION);
    }
    if(IF_TRUE(script_gt(ORE(CAS_OREIRON),N(0)))){
      SETSTAT(u,CAS_SDEFENSE,CAS_ABASE,script_add(DEF,N(1)),CAUSE_NATURAL_SELECTION);
      SETSTAT(u,CAS_STOUGHSKIN,CAS_ABASE,N(1),CAUSE_NATURAL_SELECTION);
    }
  }
NOTSURVIVALTHEFITTEST:
  // CreateUnit.CAS!NOTSURVIVALTHEFITTEST!
  // Mariner Mastery, for a sailing unit: +4 of each movement.
  if(IF_TRUE(script_AND(N(script_HASGLOBAL(g,ARG(W),CAS_GEMARINERMASTERY)),
                        script_gt(GS(u,CAS_ASAILING,1),N(0))))){
    RAISE_BASE(CAS_SOLMAXMOVES,4,CAUSE_MARINER_MASTERY);
    RAISE_BASE(CAS_SOLMOVESLEFT,4,CAUSE_MARINER_MASTERY);
    RAISE_BASE(CAS_SCOMBATMAXMOVES,4,CAUSE_MARINER_MASTERY);
    RAISE_BASE(CAS_SCOMBATMOVESLEFT,4,CAUSE_MARINER_MASTERY);
    SETSTAT(u,CAS_SMMASTERY,1,N(1),CAUSE_MARINER_MASTERY);
  }
  // Pillar of Faith: resistance from the city's faith, eleven terms, and Lucky on a draw of 5.
  if(IF_TRUE(script_eq(CE(CAS_CEPILLAROFFAITH),N(-1))))goto NOPILLAROFFAITH;
  {
    ScriptNum FAITH=N(0);
    const ScriptNum LUCK=script_add(N(creation_draw(g,5,1)),N(1));
    const ScriptNum RESIST=GS(u,CAS_SRESIST,CAS_ABASE);
    if(IF_TRUE(script_gt(CE(CAS_CEHEAVENLYLIGHT),N(-1))))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BSHRINE)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BPARTHENON)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BWITCHESCONVENT)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BCATHEDRAL)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BTEMPLE)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(script_AND(N(script_HASGLOBAL(g,ARG(W),CAS_GEKINGOFUNDERWORLD)),IB(CAS_BORACLE))))
      FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BALTAROFSTORM)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BALTAROFTHESUN)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BALTAROFTHEMOON)))FAITH=script_add(FAITH,N(1));
    if(IF_TRUE(IB(CAS_BBASILICA)))FAITH=script_add(FAITH,N(1));
    SETSTAT(u,CAS_SPOWEROFFAITH,CAS_ABASE,FAITH,CAUSE_PILLAR_OF_FAITH);
    SETSTAT(u,CAS_SRESIST,CAS_ABASE,script_add(RESIST,FAITH),CAUSE_PILLAR_OF_FAITH);
    if(IF_TRUE(script_AND(script_eq(GS(u,CAS_ALUCKY,CAS_ABASE),N(0)),script_eq(LUCK,N(5)))))
      SETSTAT(u,CAS_ALUCKY,CAS_ABASE,N(1),CAUSE_PILLAR_OF_FAITH);
  }
NOPILLAROFFAITH:
  // CreateUnit.CAS!NOPILLAROFFAITH!
  // Tree of Magic: mana from resistance and, for a magic ranged attack, from its strength, with
  // +2 ammunition.
  if(IF_TRUE(script_eq(IB(CAS_BTREEOFMAGIC),N(0))))goto NOTREEOFMAGIC;
  SETSTAT(u,CAS_SMULTILABEL,1,N(5),CAUSE_TREE_OF_MAGIC);
  SETSTAT(u,CAS_SMAXMP,1,script_add(GS(u,CAS_SMAXMP,1),GS(u,CAS_SRESIST,1)),CAUSE_TREE_OF_MAGIC);
  if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,1),N(0)))){
    if(IF_TRUE(script_gt(GS(u,CAS_SRANGEDTYPE,1),N(29)))){
      SETSTAT(u,CAS_SMAXMP,1,script_add(GS(u,CAS_SMAXMP,1),GS(u,CAS_SRANGED,1)),
        CAUSE_TREE_OF_MAGIC);
      RAISE_BASE(CAS_SMAXAMMO,2,CAUSE_TREE_OF_MAGIC);
    }
  }
NOTREEOFMAGIC:
  // CreateUnit.CAS!NOTREEOFMAGIC!
HASEVILPRESENCE:
  // CreateUnit.CAS!HASEVILPRESENCE!
  // Famine after the first turn: -1 attack and -2 defense.
  if(IF_TRUE(script_AND(script_gt(N(script_BASETURN(g)),N(0)),
       script_lt(N(script_GETCITYDATA(g,C,CAS_CDFOOD)),
                 script_mul(N(2),N(script_POPUNITS(g,C))))))){
    SETSTAT(u,CAS_SATTACK,CAS_ABASE,script_sub(GS(u,CAS_SATTACK,CAS_ABASE),N(1)),CAUSE_FAMINE);
    SETSTAT(u,CAS_SDEFENSE,CAS_ABASE,script_sub(GS(u,CAS_SDEFENSE,CAS_ABASE),N(2)),CAUSE_FAMINE);
    SETSTAT(u,CAS_SMALNOURISHED,CAS_ABASE,N(1),CAUSE_FAMINE);
  }
  // The city's enchantments of the unit, with no Evil Presence.
  if(IF_TRUE(script_eq(CE(CAS_CEEVILPRESENCE),N(-1)))){
    // Call the Wild with an Animist's Guild: Resist Elements, on the base record under Tattoo
    // Magic and otherwise on the base overland layer
    // (`CreateUnit.CAS~"IF HASGLOBAL(W,GECallTheWild) %AND ISBUILT(C,BAnimistGuild) THEN {"`).
    if(IF_TRUE(script_AND(N(script_HASGLOBAL(g,ARG(W),CAS_GECALLTHEWILD)),
                          IB(CAS_BANIMISTGUILD)))){
      if(IF_TRUE(script_eq(TATTOO,N(1))))
        Run_SETENCHANTMENTFLAG(g,u,CAS_ENCRESISTELEMENTS,CAS_ABASE,1,CAUSE_CALL_THE_WILD);
      else Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCRESISTELEMENTS,CAS_ABASE,1,CAUSE_CALL_THE_WILD);
    }
    // Consecration with a Cathedral or a Temple: Bless, likewise.
    if(IF_TRUE(script_AND(script_gt(CE(CAS_CECONSECRATION),N(-1)),
                          script_OR(IB(CAS_BCATHEDRAL),IB(CAS_BTEMPLE))))){
      if(IF_TRUE(script_eq(TATTOO,N(1))))
        Run_SETENCHANTMENTFLAG(g,u,CAS_ENCBLESS,CAS_ABASE,1,CAUSE_CONSECRATION);
      else Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCBLESS,CAS_ABASE,1,CAUSE_CONSECRATION);
    }
    // Crusade with an Armorer's Guild and a Cathedral or a Temple: the base Dummy Armor under
    // Tattoo Magic, else the base overland Holy Armor
    // (`CreateUnit.CAS~"IF HASGLOBAL(W,GECrusade) %AND ISBUILT(C,BArmorerGuild)"`).
    if(IF_TRUE(script_AND(N(script_HASGLOBAL(g,ARG(W),CAS_GECRUSADE)),
         script_AND(IB(CAS_BARMORERGUILD),script_OR(IB(CAS_BCATHEDRAL),IB(CAS_BTEMPLE)))))){
      if(IF_TRUE(script_eq(TATTOO,N(1))))
        Run_SETENCHANTMENTFLAG(g,u,CAS_ENCDUMMYARMOR,CAS_ABASE,1,CAUSE_CRUSADE_HOLY_ARMOR);
      else Run_SETOLENCHANTMENTFLAG(g,u,CAS_ENCHOLYARMOR,CAS_ABASE,1,CAUSE_CRUSADE_HOLY_ARMOR);
    }
    // Enlightenment or Military Drilling: Discipline.
    if(IF_TRUE(script_OR(N(script_HASGLOBAL(g,ARG(W),CAS_GEENLIGHTENMENT)),
                         SPELLSTATE_IS(CAS_STMILITARYDRILLING))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCDISCIPLINE,CAS_ABASE,1,CAUSE_MILITARY_DISCIPLINE);
    // Chaos' Blessing with Doom Mastery: the three Chaos Channels flags and a Chaos Channel; with
    // either alone, a Chaos Channel
    // (`CreateUnit.CAS~": Effect of Chaos' Blessing and/or Doom Mastery :"`). Neither is reached:
    // no creation city states Chaos' Blessing, which is not offered, and Doom Mastery is absent
    // (CLAUDE.md).
    if(IF_TRUE(script_AND(script_gt(CE(CAS_CECHAOSBLESS),N(-1)),
                          N(script_HASGLOBAL(g,ARG(W),CAS_GEDOOMMASTERY))))){
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCCCBREATH,CAS_ABASE,1,CAUSE_CHAOS_BLESSING);
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCCCARMOR,CAS_ABASE,1,CAUSE_CHAOS_BLESSING);
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCCCFLIGHT,CAS_ABASE,1,CAUSE_CHAOS_BLESSING);
      Run_APPLYCHAOSCHANNEL(g,u);
    }else if(IF_TRUE(script_OR(script_gt(CE(CAS_CECHAOSBLESS),N(-1)),
                               N(script_HASGLOBAL(g,ARG(W),CAS_GEDOOMMASTERY)))))
      Run_APPLYCHAOSCHANNEL(g,u);
    // The mechanical upgrades, for a mechanical unit.
    if(IF_TRUE(script_ne(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(1))))goto NOMECHUPGRADE;
    // Heat Power Engine: Power Engine and +2 of each movement; with Temporal Engineering, Haste
    // and, for a sailing unit, Flying and Illusion Immunity; with Energy Beam Weapons, for a unit
    // with ammunition, ranged type 40, half again its ranged strength, and ranged Doom
    // (`CreateUnit.CAS~": effect of Heat Power Engine, give power engine to mechanical unit :"`).
    if(IF_TRUE(SPELLSTATE_IS(CAS_STHEATPOWERENGINE))){
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCPOWERENGINE,CAS_ABASE,1,CAUSE_HEAT_POWER_ENGINE);
      RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_HEAT_POWER_ENGINE);
      RAISE_BASE(CAS_SOLMOVESLEFT,2,CAUSE_HEAT_POWER_ENGINE);
      RAISE_BASE(CAS_SCOMBATMAXMOVES,2,CAUSE_HEAT_POWER_ENGINE);
      RAISE_BASE(CAS_SCOMBATMOVESLEFT,2,CAUSE_HEAT_POWER_ENGINE);
      if(IF_TRUE(SPELLSTATE_IS(CAS_STMAGITEKANTIGRAVITYDRIVE))){
        Run_SETENCHANTMENTFLAG(g,u,CAS_ENCHASTE,CAS_ABASE,1,CAUSE_HEAT_POWER_ENGINE);
        if(IF_TRUE(script_gt(GS(u,CAS_ASAILING,1),N(0)))){
          SETSTAT(u,CAS_AFLYING,1,N(1),CAUSE_HEAT_POWER_ENGINE);
          SETSTAT(u,CAS_AILLUSIONIMMUNITY,1,N(1),CAUSE_HEAT_POWER_ENGINE);
        }
      }
      if(IF_TRUE(script_AND(SPELLSTATE_IS(CAS_STMAGITEKBEAMWEAPON),
                            script_gt(GS(u,CAS_SMAXAMMO,1),N(0))))){
        SETSTAT(u,CAS_SRANGEDTYPE,1,N(40),CAUSE_HEAT_POWER_ENGINE);
        SETSTAT(u,CAS_SRANGED,1,script_add(GS(u,CAS_SRANGED,1),
          script_pct_I(script_div(GS(u,CAS_SRANGED,1),N(2)))),CAUSE_HEAT_POWER_ENGINE);
        SETSTAT_AF(CAS_AFDOOM,1,N(1),3,CAUSE_HEAT_POWER_ENGINE);
      }
    }
    // Armorclad: the Armorclad enchantment and +6 defense; with Magitek Science, Resist Magic.
    if(IF_TRUE(SPELLSTATE_IS(CAS_STARMORCLAD))){
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCARMORCLAD,CAS_ABASE,1,CAUSE_ARMORCLAD);
      RAISE_BASE(CAS_SDEFENSE,6,CAUSE_ARMORCLAD);
      if(IF_TRUE(SPELLSTATE_IS(CAS_STMAGITEKMATERIALSCIENCE)))
        Run_SETENCHANTMENTFLAG(g,u,CAS_ENCRESISTMAGIC,CAS_ABASE,1,CAUSE_ARMORCLAD);
    }
NOMECHUPGRADE:
    // CreateUnit.CAS!NOMECHUPGRADE!
    ;
  }
  // Chaos Rift: the warp of attack, defense or resistance on a draw of 1, 2 or 3.
  if(IF_TRUE(script_gt(CE(CAS_CECHAOSRIFT),N(-1)))){
    const ScriptNum R=script_add(N(creation_draw(g,30,0)),N(1));
    if(IF_TRUE(script_eq(R,N(1))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWARPATTACK,CAS_ABASE,1,CAUSE_CHAOS_RIFT);
    if(IF_TRUE(script_eq(R,N(2))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWARPDEFENSE,CAS_ABASE,1,CAUSE_CHAOS_RIFT);
    if(IF_TRUE(script_eq(R,N(3))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWARPRESIST,CAS_ABASE,1,CAUSE_CHAOS_RIFT);
  }
  // The veterancy of an Altar of Battle, a War College or Barracks, with no Evil Presence; the
  // card's experience, stated after the unit is built, replaces it (native/caster/prepare.c).
  if(IF_TRUE(script_eq(CE(CAS_CEEVILPRESENCE),N(-1)))){
    if(IF_TRUE(script_gt(CE(CAS_CEALTAROFBATTLE),N(-1))))
      SETSTAT(u,CAS_ALEVEL,CAS_ABASE,N(4),CAUSE_CITY_VETERANCY);
    else if(IF_TRUE(IB(CAS_BWARCOLLEGE)))
      SETSTAT(u,CAS_ALEVEL,CAS_ABASE,N(3),CAUSE_CITY_VETERANCY);
    else if(IF_TRUE(IB(CAS_BBARRACKS)))
      SETSTAT(u,CAS_ALEVEL,CAS_ABASE,N(2),CAUSE_CITY_VETERANCY);
  }
  // Necropolis: Undead and Wraith Form; with Pneuma Reactor, Frenzy.
  if(IF_TRUE(script_gt(CE(CAS_CENECROPOLIS),N(-1)))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCUNDEAD,CAS_ABASE,1,CAUSE_NECROPOLIS);
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCWRAITHFORM,CAS_ABASE,1,CAUSE_NECROPOLIS);
    if(IF_TRUE(SPELLSTATE_IS(CAS_STMAGITEKPNEUMAREACTOR)))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCFRENZY,CAS_ABASE,1,CAUSE_NECROPOLIS);
  }
}
// `GETENCHANTMENTFLAG(U, f, 1)`, of the base record.
#define BASE_FLAG(f) N(script_GETENCHANTMENTFLAG(g,u,(f),1))
// `OverlandEndTurn.CAS`'s Obsolescence Rearmament pass on unit U, at the end of the turn of its
// owner W (CLAUDE.md, *Rulings*: the Obsolescence Rearmament control), with the head's
// `LOGISTIC` the pass reads (`OverlandEndTurn.CAS~"LOGISTIC=0;"`, and from
// `OverlandEndTurn.CAS~"IF (SPELLSTATE(W,STStrategicLogistic)<>2) THEN"` to
// `OverlandEndTurn.CAS!NOLOGISTIC!`); the pass is the span from
// `OverlandEndTurn.CAS!SKIPCHAOSEMBRACE!+8 "IF (SPELLSTATE(W,STObsolescenceRearmamen"` to
// `OverlandEndTurn.CAS!SKIPOBSOLESCENCEUPGRADE!`, inside the unit loop's test that U's owner is W,
// which the Ruling's owner passes. Each label is a C label of the same name. A condition reads as
// CreateUnit_CAS's do. The head's Strategic Logistic loop over the owner's cities halts at
// `MAXCITY` (no input states the game's cities), so the Strategic Logistic upgrades, reached only
// with `LOGISTIC` 1, are not ported.
static void OverlandEndTurn_CAS_obsolescence(CasterEngineState *g,int64_t player,int64_t U){
  ROUTINE();
  const int64_t u=U;
  const ScriptNum W=N(player);
  ScriptNum LOGISTIC=N(0);
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STSTRATEGICLOGISTIC)),N(2))))
    goto NOLOGISTIC;
  LOGISTIC=N(1);
  // `FOR I=1 TO MAXCITY();`: the ores of every city of W.
  script_MAXCITY(g);
NOLOGISTIC:
  // OverlandEndTurn.CAS!NOLOGISTIC!
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STOBSOLESCENCEREARMAMENT)),N(2))))
    goto SKIPOBSOLESCENCEUPGRADE;
  // Pneuma Reactor: Frenzy for an Undead unit.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKPNEUMAREACTOR)),N(2))))
    goto NOPNEUMA;
  if(IF_TRUE(script_eq(BASE_FLAG(CAS_ENCUNDEAD),N(0))))goto NOPNEUMA;
  if(IF_TRUE(script_eq(BASE_FLAG(CAS_ENCFRENZY),N(0))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCFRENZY,1,1,CAUSE_OBSOLESCENCE_REARMAMENT);
NOPNEUMA:
  // OverlandEndTurn.CAS!NOPNEUMA!
  // Xenoveterinary with Armorclad: the Armorclad enchantment and +6 defense for a Fantastic unit.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKXENOVETERINARY)),N(2))))
    goto NOXENOVET;
  if(IF_TRUE(script_eq(N(script_BASEFANTASTIC(g,u)),N(0))))goto NOXENOVET;
  if(IF_TRUE(script_gt(BASE_FLAG(CAS_ENCARMORCLAD),N(0))))goto NOXENOVET;
  if(IF_TRUE(SPELLSTATE_IS(CAS_STARMORCLAD))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCARMORCLAD,1,1,CAUSE_OBSOLESCENCE_REARMAMENT);
    RAISE_BASE(CAS_SDEFENSE,6,CAUSE_OBSOLESCENCE_REARMAMENT);
  }
NOXENOVET:
  // OverlandEndTurn.CAS!NOXENOVET!
  // A mechanical unit: Heat Power Engine's Power Engine and +2 overland and combat movement, and
  // Armorclad's enchantment and +6 defense.
  if(IF_TRUE(script_ne(GS(u,CAS_SCUSTOMATTRIBUTE,1),N(1))))goto NOMECHANICALUPGRADE;
  if(IF_TRUE(script_gt(BASE_FLAG(CAS_ENCPOWERENGINE),N(0))))goto NOTENGINEADDED;
  if(IF_TRUE(SPELLSTATE_IS(CAS_STHEATPOWERENGINE))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCPOWERENGINE,1,1,CAUSE_OBSOLESCENCE_REARMAMENT);
    RAISE_BASE(CAS_SOLMAXMOVES,2,CAUSE_OBSOLESCENCE_REARMAMENT);
    RAISE_BASE(CAS_SCOMBATMAXMOVES,2,CAUSE_OBSOLESCENCE_REARMAMENT);
  }
NOTENGINEADDED:
  // OverlandEndTurn.CAS!NOTENGINEADDED!
  if(IF_TRUE(script_gt(BASE_FLAG(CAS_ENCARMORCLAD),N(0))))goto NOTARMORCLAD;
  if(IF_TRUE(SPELLSTATE_IS(CAS_STARMORCLAD))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCARMORCLAD,1,1,CAUSE_OBSOLESCENCE_REARMAMENT);
    RAISE_BASE(CAS_SDEFENSE,6,CAUSE_OBSOLESCENCE_REARMAMENT);
  }
NOTARMORCLAD:
  // OverlandEndTurn.CAS!NOTARMORCLAD!
NOMECHANICALUPGRADE:
  // OverlandEndTurn.CAS!NOMECHANICALUPGRADE!
  // Magitek Science: Resist Magic for an Armorclad unit.
  if(IF_TRUE(script_eq(BASE_FLAG(CAS_ENCARMORCLAD),N(0))))goto NOMAGITEKSCI;
  if(IF_TRUE(script_AND(SPELLSTATE_IS(CAS_STMAGITEKMATERIALSCIENCE),
                        script_eq(BASE_FLAG(CAS_ENCRESISTMAGIC),N(0)))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCRESISTMAGIC,1,1,CAUSE_OBSOLESCENCE_REARMAMENT);
NOMAGITEKSCI:
  // OverlandEndTurn.CAS!NOMAGITEKSCI!
  if(IF_TRUE(script_gt(N(script_BASEFANTASTIC(g,u)),N(0))))goto NOOUTLANDERUPGRADE;
  // Military Drilling: Discipline.
  if(IF_TRUE(script_AND(SPELLSTATE_IS(CAS_STMILITARYDRILLING),
                        script_eq(BASE_FLAG(CAS_ENCDISCIPLINE),N(0)))))
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCDISCIPLINE,1,1,CAUSE_OBSOLESCENCE_REARMAMENT);
  // Rocketry: the blackpowder upgrade of a missile, boulder, thrown or fire breath attack.
  if(IF_TRUE(script_gt(GS(u,CAS_SBLACKPOWDERUPGRADE,1),N(0))))goto NOROCKETRY;
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STROCKETRY)),N(2))))goto NOROCKETRY;
  if(IF_TRUE(script_AND(script_OR(script_lt(GS(u,CAS_SRANGED,1),N(1)),
                                  script_gt(GS(u,CAS_SRANGEDTYPE,1),N(29))),
       script_AND(script_eq(GS(u,CAS_STHROWN,1),N(0)),script_eq(GS(u,CAS_SFIREBREATH,1),N(0))))))
    goto NOROCKETRY;
  SETSTAT(u,CAS_SBLACKPOWDERUPGRADE,1,N(1),CAUSE_OBSOLESCENCE_REARMAMENT);
  if(IF_TRUE(script_ne(GSAF(CAS_AFPOISON,1),N(100))))
    SETSTAT_AF(CAS_AFPOISON,1,script_add(GSAF(CAS_AFPOISON,1),N(1)),1,
      CAUSE_OBSOLESCENCE_REARMAMENT);
  else SETSTAT_AF(CAS_AFPOISON,1,N(1),1,CAUSE_OBSOLESCENCE_REARMAMENT);
  if(IF_TRUE(script_OR(script_gt(GS(u,CAS_STHROWN,1),N(0)),
       script_AND(script_gt(GS(u,CAS_SRANGED,1),N(0)),
                  script_lt(GS(u,CAS_SRANGEDTYPE,1),N(30)))))){
    if(IF_TRUE(script_AND(script_gt(GS(u,CAS_SRANGED,1),N(0)),
         script_AND(script_gt(GS(u,CAS_SRANGEDTYPE,1),N(13)),
                    script_lt(GS(u,CAS_SRANGEDTYPE,1),N(30))))))
      SETSTAT(u,CAS_SRANGEDTYPE,1,N(13),CAUSE_OBSOLESCENCE_REARMAMENT);
    if(IF_TRUE(script_AND(script_eq(GSAF(CAS_AFARMORPIERCING,1),N(0)),
                          script_eq(GSAF(CAS_AFDOOM,1),N(0)))))
      SETSTAT_AF(CAS_AFARMORPIERCING,1,N(1),1,CAUSE_OBSOLESCENCE_REARMAMENT);
    else{
      if(IF_TRUE(script_gt(GS(u,CAS_SRANGED,1),N(0))))
        RAISE_BASE(CAS_SRANGED,2,CAUSE_OBSOLESCENCE_REARMAMENT);
      if(IF_TRUE(script_gt(GS(u,CAS_STHROWN,1),N(0))))
        RAISE_BASE(CAS_STHROWN,4,CAUSE_OBSOLESCENCE_REARMAMENT);
    }
  }
  if(IF_TRUE(script_gt(GS(u,CAS_SFIREBREATH,1),N(0))))
    RAISE_BASE(CAS_SFIREBREATH,4,CAUSE_OBSOLESCENCE_REARMAMENT);
NOROCKETRY:
  // OverlandEndTurn.CAS!NOROCKETRY!
  if(IF_TRUE(script_eq(LOGISTIC,N(0))))goto NOOUTLANDERUPGRADE;
  NOT_PORTED("OverlandEndTurn.CAS's Strategic Logistic upgrades, after !NOROCKETRY!'s LOGISTIC "
    "test, to !NOOUTLANDERUPGRADE!");
NOOUTLANDERUPGRADE:
  // OverlandEndTurn.CAS!NOOUTLANDERUPGRADE!
  // Temporal Engineering: Haste for a unit with a Power Engine, and for a sailing one Flying and
  // Illusion Immunity.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKANTIGRAVITYDRIVE)),N(2))))
    goto NOANTIGRAVITY;
  if(IF_TRUE(script_gt(BASE_FLAG(CAS_ENCPOWERENGINE),N(0)))){
    Run_SETENCHANTMENTFLAG(g,u,CAS_ENCHASTE,CAS_ABASE,1,CAUSE_OBSOLESCENCE_REARMAMENT);
    if(IF_TRUE(script_gt(GS(u,CAS_ASAILING,1),N(0)))){
      SETSTAT(u,CAS_AFLYING,1,N(1),CAUSE_OBSOLESCENCE_REARMAMENT);
      SETSTAT(u,CAS_AILLUSIONIMMUNITY,1,N(1),CAUSE_OBSOLESCENCE_REARMAMENT);
    }
  }
NOANTIGRAVITY:
  // OverlandEndTurn.CAS!NOANTIGRAVITY!
  // Energy Beam Weapons: for a unit with a Power Engine and ammunition, ranged type 40, half again
  // its ranged strength, and ranged Doom.
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMAGITEKBEAMWEAPON)),N(2))))
    goto NOBEAMCANNON;
  if(IF_TRUE(script_eq(GS(u,CAS_SRANGEDTYPE,1),N(40))))goto NOBEAMCANNON;
  if(IF_TRUE(script_AND(script_gt(BASE_FLAG(CAS_ENCPOWERENGINE),N(0)),
                        script_gt(GS(u,CAS_SMAXAMMO,1),N(0))))){
    SETSTAT(u,CAS_SRANGEDTYPE,1,N(40),CAUSE_OBSOLESCENCE_REARMAMENT);
    SETSTAT(u,CAS_SRANGED,1,script_add(GS(u,CAS_SRANGED,1),
      script_pct_I(script_div(GS(u,CAS_SRANGED,1),N(2)))),CAUSE_OBSOLESCENCE_REARMAMENT);
    SETSTAT_AF(CAS_AFDOOM,1,N(1),3,CAUSE_OBSOLESCENCE_REARMAMENT);
  }
NOBEAMCANNON:
  // OverlandEndTurn.CAS!NOBEAMCANNON!
SKIPOBSOLESCENCEUPGRADE:
  // OverlandEndTurn.CAS!SKIPOBSOLESCENCEUPGRADE!
  return;
}
#undef BASE_FLAG
#undef RAISE_BASE
#undef SETSTAT_AF
#undef GSAF
#undef SPELLSTATE_IS
#undef ORE
#undef IB
#undef CE

// A master variable's value, and `MASTERVARSET name = name + 1`.
#define MV(name) N(g->Master.name)
#define MV_INC(name,cause) MASTERVARSET(name,ARG(script_add(MV(name),N(1))),(cause))
// `GETTERRAIN(COMBATX(),COMBATY(),COMBATP()+t)`: t 0 the combat tile's land type, 4 whether it is
// corrupted (`Reference docs/Caster binary/F459.7.evidence.md`, GETTERRAIN's `T` table).
#define COMBAT_TILE(t) N(script_GETTERRAIN(g,script_COMBATX(g),script_COMBATY(g),script_COMBATP(g)+(t)))

// The value of `EnterCombat.CAS`'s Gods Play Dices hash for unit u,
// `EnterCombat.CAS!GODSARENOTGAMBLERS!-18 "DICE=%I(100*%F(TILESUM*U/100));"` (0..99), stated
// (CLAUDE.md, *Rulings*: the hashed-outcomes Ruling): for the card's unit the least value whose
// tests store the dice flag its card states (the translation's `dice`,
// Calculator/caster_translate.js): 90 `EncDICE4`, 70 `EncDICE3`, 0 `EncDICE2`, 11 `EncDICE1` and
// 31 none; for the other card's dead slot 31, which stores nothing, since no read of the
// preparation reaches that record (conventions).
static int64_t enter_combat_dice(const CasterEngineState *g,int64_t u){
  static const int64_t least[5]={31,11,0,70,90};
  if(g->dice>4)HALT("enter_combat_dice: the stated dice flag is outside 0..4.");
  if(u!=(int64_t)g->card+1)return least[0];
  return least[g->dice];
}

// The `CGHurricane` slots the globals' Hurricane holders state, `hurricane_holders` of them
// (CLAUDE.md, *Rulings*: the storm's Hurricane is stated by the Hurricane holders), stored where
// the storm stores them, by the storm's own statements on the defender `d`: two holders are the
// storm's two, and one holder the first, the defender's own slot:
// `EnterCombat.CAS!NOWETMODIFY!-9..-8 "SETCOMBATGLOBAL(D,CGHurricane,1,1);" "SETCOMBATGLOBAL(D,CGHurricane,2,1);"`.
// The block after `UnitCalc.CAS!NOAETHERSURGE!` reads both slots alike, and no other read on the
// click's path stores by either (`CombatEndTurn.CAS`'s clear of the opposing slot is a draw that
// stores nothing, CLAUDE.md, *Rulings*), so which slot one holder takes changes no number.
static void hurricane_stated(CasterEngineState *g,int64_t d){
  if(g->hurricane_holders>2)HALT("hurricane_stated: more than two Hurricane holders are stated.");
  if(g->hurricane_holders>=1)Run_SETCOMBATGLOBAL(g,d,CAS_CGHURRICANE,1,1,CAUSE_HURRICANE);
  if(g->hurricane_holders==2)Run_SETCOMBATGLOBAL(g,d,CAS_CGHURRICANE,2,1,CAUSE_HURRICANE);
}

// `EnterCombat.CAS`, which `CombatInitialize` runs once at combat entry
// (`RunScript(EnterCombatScript, True)`, $00594FD8), after its recalculation. Each label is a C label
// of the same name, the target of the script's `GOTO`s. Its tactical-combat test is taken as true
// (CLAUDE.md, *Rulings*: the battle is tactical combat). The outcomes it hashes from the turn, the
// combat tile and the unit's index are the Rulings': the storm's tests, Great Unbinding's
// Confusion and Time Stop's Stasis are taken as false, and Gods Play Dices' `DICE` is the value its
// card states (enter_combat_dice), so the storm's, `TILESUM`'s and `NODESUM`'s assignments, whose
// values nothing else reads and which store nothing, are not evaluated; Nodeborne Souls' hash, an
// option no control turns on (CLAUDE.md, *Purpose and scope*), halts NOT_PORTED where it is
// reached, and the neutral defender's lair re-buff is not reached: no card's side is the neutral
// player (CLAUDE.md, *Rulings*); the Witches' Convent's and Altar of the Moon's curses, whose
// buildings no combat city states (user, 2026-11-24), are not reached. The combat tile's unit list holds both cards' units, the other card's a
// dead slot (tile_unit_count, native/caster/translate.c), which the loop visits as the script does:
// its stores fall on a record no read of the preparation reaches.
static void EnterCombat_CAS(CasterEngineState *g){
  ROUTINE();
  const ScriptNum A=N(script_ATTACKER(g));
  const ScriptNum D=N(script_DEFENDER(g));
  const ScriptNum C=N(script_CITYONTILE(g,script_COMBATP(g),script_COMBATX(g),script_COMBATY(g)));
  const ScriptNum T=COMBAT_TILE(0);
  const ScriptNum ICEAGECOUNT=MV(ICEAGECOUNT);
  // Node battle counter.
  ScriptNum NODE=N(0);
  if(IF_TRUE(script_OR(script_eq(T,N(CAS_LTCHAOSNODE)),
       script_OR(script_eq(T,N(CAS_LTNATURENODE)),script_eq(T,N(CAS_LTSORCERYNODE))))))
    NODE=N(1);
  MASTERVARSET(COMBATTURN,0,CAUSE_COMBAT_ENTRY);
  // EnterCombat.CAS~"MASTERVARSET TACTICALCOMBAT = TACTICALCOMBAT + 1;": its condition,
  // `(SCORINGOPTION(SStrategicCombat)=0) %AND ( (A=0) %OR (D=0) )`, is taken as true.
  (void)script_AND(script_eq(N(script_SCORINGOPTION(g,CAS_SSTRATEGICCOMBAT)),N(0)),
    script_OR(script_eq(A,N(0)),script_eq(D,N(0))));
  MV_INC(TACTICALCOMBAT,CAUSE_COMBAT_ENTRY);
  // The first half-turn's active side.
  if(IF_TRUE(script_gt(MV(TACTICALCOMBAT),N(0))))MASTERVARSET(COMBATACTIVESIDE,1,CAUSE_COMBAT_ENTRY);
  else MASTERVARSET(COMBATACTIVESIDE,2,CAUSE_COMBAT_ENTRY);
  // The sneak attack, SA: a Tactician strategic attacker's, unless the defender holds Tactician,
  // defends a fortress or is a neutral Khan or node defender, or one of its units has Create Power
  // above 10 or Destiny (the loop below). Both wizards' Tactician retorts are stated, the other
  // card's as a fixed setting from its control (CLAUDE.md, *Rulings*: in Warlord a script's read of
  // the other card's wizard). In the strategic attacker's preparation the loop reads the
  // defender's unit, the other card's dead slot: only the strategic defender's units read
  // `SNEAKATTACK` (UnitCalc.CAS!DROPSHIP!+6 "IF (W=A) THEN { GOTO"), and the attacker's
  // preparation holds none.
  ScriptNum SA=N(0);
  if(IF_TRUE(script_AND(script_eq(N(script_RETORT(g,ARG(A),CAS_TACTICIAN)),N(0)),
       script_OR(script_eq(N(script_SCORINGOPTION(g,CAS_SKHANTHECONQUEROR)),N(0)),
                 script_lt(A,N(CAS_NEUTRALPLAYERID))))))
    goto NOSNEAKATTACK;
  SA=N(1);
  if(IF_TRUE(script_OR(script_gt(N(script_RETORT(g,ARG(D),CAS_TACTICIAN)),N(0)),
       script_OR(script_AND(script_gt(C,N(0)),N(script_ISFORTRESS(g,ARG(C)))),
         script_AND(script_eq(D,N(CAS_NEUTRALPLAYERID)),
           script_OR(script_eq(N(script_SCORINGOPTION(g,CAS_SKHANTHECONQUEROR)),N(1)),
                     script_gt(NODE,N(0))))))))
    SA=N(0);
NOSNEAKATTACK:
  // EnterCombat.CAS!NOSNEAKATTACK!
  // The tactical combat's combat-map switches, from the combat tile, the climate and Ice Age.
  if(IF_TRUE(script_eq(MV(TACTICALCOMBAT),N(0))))goto NOTTACTICALCOMBAT;
  if(IF_TRUE(script_eq(T,N(CAS_LTHILL))))MV_INC(ROCKYHILLCOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_OR(script_eq(T,N(CAS_LTVOLCANO)),script_eq(T,N(CAS_LTCHAOSNODE))))){
    if(IF_TRUE(script_OR(script_eq(ICEAGECOUNT,N(1)),
                         script_eq(N(script_CLIMATE(g)),N(CAS_CLIFROZEN)))))
      MV_INC(GREENVOLCANOCOMBAT,CAUSE_COMBAT_ENTRY);
    else MV_INC(DEADLYVOLCANOCOMBAT,CAUSE_COMBAT_ENTRY);
  }
  if(IF_TRUE(script_AND(script_ne(N(script_CLIMATE(g)),N(CAS_CLIDRY)),
                        script_eq(T,N(CAS_LTRIVER)))))
    MV_INC(SWAMPYRIVERCOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_AND(script_eq(N(script_CLIMATE(g)),N(CAS_CLIWET)),
                        script_eq(T,N(CAS_LTGRASSLAND)))))
    MV_INC(WETGRASSLANDCOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_AND(script_eq(N(script_CLIMATE(g)),N(CAS_CLIWET)),
                        script_eq(T,N(CAS_LTFOREST)))))
    MV_INC(WETFORESTCOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_AND(script_eq(ICEAGECOUNT,N(0)),
                        script_ne(N(script_CLIMATE(g)),N(CAS_CLIFROZEN)))))
    goto NOFROSTMODIFY;
  if(IF_TRUE(script_lt(T,N(CAS_LTGRASSLAND))))MV_INC(ICYSEACOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_eq(T,N(CAS_LTMOUNTAIN))))MV_INC(ICYMOUNTAINCOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_OR(script_eq(T,N(CAS_LTFOREST)),script_eq(T,N(CAS_LTNATURENODE)))))
    MV_INC(WINTERFOREST,CAUSE_COMBAT_ENTRY);
NOFROSTMODIFY:
  // EnterCombat.CAS!NOFROSTMODIFY!
  if(IF_TRUE(script_gt(COMBAT_TILE(4),N(0))))MV_INC(CORRUPTTILECOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_eq(C,N(0))))goto NOTTACTICALSIEGE;
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BMOATS)),N(1))))
    MV_INC(MOATCOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BHILLFORT)),N(1))))
    MV_INC(HILLFORTCOMBAT,CAUSE_COMBAT_ENTRY);
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BBARAY)),N(1))))
    MV_INC(BARAYCOMBAT,CAUSE_COMBAT_ENTRY);
NOTTACTICALSIEGE:
  // EnterCombat.CAS!NOTTACTICALSIEGE!
NOTTACTICALCOMBAT:
  // EnterCombat.CAS!NOTTACTICALCOMBAT!
  // The storm of a wet climate with no city, from the turn and the combat tile: its tests are
  // taken as false (the storm's Hurricane is stated by the Hurricane holders, and its Call
  // Lightning by no control; CLAUDE.md, *Rulings*), so it stores nothing.
  if(IF_TRUE(script_ne(N(script_CLIMATE(g)),N(CAS_CLIWET))))goto NOWETMODIFY;
  if(IF_TRUE(script_AND(script_gt(T,N(CAS_LTFOREST)),script_lt(T,N(CAS_LTRIVERSTART)))))
    goto NOWETMODIFY;
  if(IF_TRUE(script_gt(C,N(0))))goto NOWETMODIFY;
NOWETMODIFY:
  // EnterCombat.CAS!NOWETMODIFY!
  hurricane_stated(g,ARG(D));
  // Ice Age: Freezing Rain on its holder's side.
  if(IF_TRUE(N(script_HASGLOBAL(g,ARG(A),CAS_GEICEAGE))))
    Run_SETCOMBATGLOBAL(g,ARG(A),CAS_CGFREEZINGRAIN,1,1,CAUSE_ICE_AGE);
  if(IF_TRUE(N(script_HASGLOBAL(g,ARG(D),CAS_GEICEAGE))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGFREEZINGRAIN,1,1,CAUSE_ICE_AGE);
  // The defender's city: its enchantments' and buildings' combat enchantments. Pestilence's test
  // also reads the Plague event, which is not active (CLAUDE.md, *Rulings*; script_EVENTTURN). Up
  // to `EnterCombat.CAS!NOTSIEGE!`.
  if(IF_TRUE(script_lt(C,N(1))))goto NOTSIEGE;
  if(IF_TRUE(script_ne(N(script_CITYOWNER(g,ARG(C))),D)))goto NOTSIEGE;
  if(IF_TRUE(script_gt(N(script_CITYENCHANT(g,ARG(C),CAS_CEMAGICPERIMETER)),N(-1))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGCOUNTERMAGIC,1,60,CAUSE_MAGIC_PERIMETER);
  if(IF_TRUE(script_gt(N(script_CITYENCHANT(g,ARG(C),CAS_CECHAOSBLESS)),N(-1))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGWARPREALITY,1,1,CAUSE_CHAOS_BLESSING);
  if(IF_TRUE(script_gt(N(script_CITYENCHANT(g,ARG(C),CAS_CENECROPOLIS)),N(-1))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGGATEOFHADES,1,1,CAUSE_NECROPOLIS);
  if(IF_TRUE(script_OR(script_gt(N(script_CITYENCHANT(g,ARG(C),CAS_CEPESTILENCE)),N(-1)),
       script_AND(script_gt(N(script_EVENTTURN(g,CAS_EVPLAGUE)),N(0)),
                  script_eq(N(script_EVENTVAL(g,CAS_EVPLAGUE)),C)))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGPLAGUE,1,1,CAUSE_PLAGUE);
  if(IF_TRUE(script_AND(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BLAVASMELTER)),N(1)),
       script_ne(N(script_CITYENCHANT(g,ARG(C),CAS_CEWALLOFFIRE)),
                 N(script_CITYOWNER(g,ARG(C)))))))
    Run_SETCITYENCHANTOWNER(g,ARG(C),CAS_CEWALLOFFIRE,script_CITYOWNER(g,ARG(C)),
      CAUSE_LAVA_SMELTER);
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BALTAROFSTORM)),N(1))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGCALLLIGHTNING,1,1,CAUSE_ALTAR_OF_STORM);
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BALTAROFTHESUN)),N(1))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGHIGHPRAYER,1,1,CAUSE_ALTAR_OF_THE_SUN);
  if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BBASILICA)),N(1))))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGTRUELIGHT,1,1,CAUSE_BASILICA);
NOTSIEGE:
  // EnterCombat.CAS!NOTSIEGE!
  // Nodeborne Souls at a node with a neutral defender: the node's combat enchantment by a hash.
  if(IF_TRUE(script_eq(N(script_SCORINGOPTION(g,CAS_SNODEBORNESOULS)),N(0))))goto NODEISSOULESS;
  if(IF_TRUE(script_OR(script_eq(NODE,N(0)),script_lt(D,N(CAS_NEUTRALPLAYERID)))))
    goto NODEISSOULESS;
  // The hash, EnterCombat.CAS!NODEISSOULESS!-53 "IF (T<>LTChaosNode) THEN { GOTO" onward.
  NOT_PORTED("EnterCombat.CAS's Nodeborne Souls combat enchantment, a hash no control states");
NODEISSOULESS:{
  // EnterCombat.CAS!NODEISSOULESS!
  // The units on the combat tile: the in-combat marker, Gods Play Dices, the spell recharge,
  // Great Unbinding, and the strategic defender's and the strategic attacker's own blocks.
  ScriptNum NEUTRALUNITINSTACK=N(0);
  const int64_t P=script_COMBATP(g),X=script_COMBATX(g),Y=script_COMBATY(g);
  ScriptNum Nv=N(1);
  const ScriptNum last=N(script_NOFUNITSONTILE(g,P,X,Y));
  do{
    const int64_t u=script_UNITONTILE(g,P,X,Y,ARG(Nv));
    const ScriptNum W=GS(u,CAS_SOWNER,0);
    const ScriptNum OPPONENT=script_sub(script_add(A,D),W);
    if(IF_TRUE(script_eq(W,N(CAS_NEUTRALPLAYERID))))
      NEUTRALUNITINSTACK=script_add(NEUTRALUNITINSTACK,N(1));
    Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCINCOMBAT,1,1,CAUSE_IN_COMBAT_MARKER);
    // Gods Play Dices: a dice flag by the hash `DICE` (enter_combat_dice).
    if(IF_TRUE(script_eq(N(script_SCORINGOPTION(g,CAS_SGODSPLAYDICES)),N(0))))
      goto GODSARENOTGAMBLERS;
    {
      const ScriptNum DICE=N(enter_combat_dice(g,u));
      if(IF_TRUE(script_gt(DICE,N(89)))){
        Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE4,1,1,CAUSE_GODS_PLAY_DICES);
        goto GODSARENOTGAMBLERS;
      }
      if(IF_TRUE(script_AND(script_gt(DICE,N(69)),script_lt(DICE,N(90))))){
        Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE3,1,1,CAUSE_GODS_PLAY_DICES);
        goto GODSARENOTGAMBLERS;
      }
      if(IF_TRUE(script_lt(DICE,N(11)))){
        Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE2,1,1,CAUSE_GODS_PLAY_DICES);
        goto GODSARENOTGAMBLERS;
      }
      if(IF_TRUE(script_AND(script_gt(DICE,N(10)),script_lt(DICE,N(31))))){
        Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCDICE1,1,1,CAUSE_GODS_PLAY_DICES);
        goto GODSARENOTGAMBLERS;
      }
    }
GODSARENOTGAMBLERS:
    // EnterCombat.CAS!GODSARENOTGAMBLERS!
    // The tactical first turn: an empty recharge counter starts at the spell's recharge.
    if(IF_TRUE(script_eq(MV(TACTICALCOMBAT),N(0))))goto NOTTACTICALFIRSTTURN;
    if(IF_TRUE(script_AND(script_eq(GS(u,CAS_SRECHARGECOUNTER,0),N(0)),
                          script_gt(GS(u,CAS_SSPELLRECHARGE,0),N(0)))))
      SETSTAT(u,CAS_SRECHARGECOUNTER,1,GS(u,CAS_SSPELLRECHARGE,0),CAUSE_SPELL_RECHARGE);
NOTTACTICALFIRSTTURN:
    // EnterCombat.CAS!NOTTACTICALFIRSTTURN!
    // The opponent's Great Unbinding: a Fantastic unit's Confusion, which is taken as not drawn
    // (CLAUDE.md, *Rulings*): `IF (RE<CONFUSE)` is false, and CONFUSE and RE store nothing.
    if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(OPPONENT),CAS_GEGREATUNBINDING)),N(0))))
      goto NOGREATUNBINDING;
    if(IF_TRUE(script_eq(N(script_FANTASTIC(g,u)),N(0))))goto NOGREATUNBINDING;
    if(IF_TRUE(script_gt(GS(u,CAS_AMAGICIMMUNITY,0),N(0))))goto NOGREATUNBINDING;
NOGREATUNBINDING:
    // EnterCombat.CAS!NOGREATUNBINDING!
    // The strategic combat's Death Reckoning, which the tactical combat skips.
    if(IF_TRUE(script_gt(MV(TACTICALCOMBAT),N(0))))goto NOTSTRATEGICCOMBAT;
    HALT("EnterCombat_CAS: the strategic combat's Death Reckoning is reached, which the "
      "tactical-combat Ruling excludes.");
NOTSTRATEGICCOMBAT:
    // EnterCombat.CAS!NOTSTRATEGICCOMBAT!
    if(IF_TRUE(script_ne(W,D)))goto NOTDEFENDERONLY;
    // The strategic defender's unit: Create Power above 10 or Destiny prevents the sneak attack.
    if(IF_TRUE(script_gt(GS(u,CAS_SCREATEPOWER,1),N(10))))SA=N(0);
    if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCDESTINY,0)),N(0))))SA=N(0);
    // The attacker's Time Stop: Stasis, which is taken as not drawn (CLAUDE.md, *Rulings*):
    // `IF (RE<STOP)` is false, and STOP and RE store nothing (up to `EnterCombat.CAS!NOTIMESTOP!`).
    if(IF_TRUE(script_eq(N(script_HASGLOBAL(g,ARG(A),CAS_GETIMESTOP)),N(0))))goto NOTIMESTOP;
NOTIMESTOP:
    // EnterCombat.CAS!NOTIMESTOP!
    // Defending a walled city, a unit with no spell charges gains Disrupt, one charge.
    if(IF_TRUE(script_eq(C,N(0))))goto NOTCITYDEFEND;
    if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BCITYWALLS)),N(0))))goto NOTMANTHEWALL;
    if(IF_TRUE(script_eq(GS(u,CAS_SSPELLCHARGES,0),N(0)))){
      SETSTAT(u,CAS_SSPELLABILITY,1,N(82),CAUSE_DISRUPT_WALLS);
      SETSTAT(u,CAS_SSPELLCHARGES,0,N(1),CAUSE_DISRUPT_WALLS);
    }
NOTMANTHEWALL:
    // EnterCombat.CAS!NOTMANTHEWALL!
NOTCITYDEFEND:
    // EnterCombat.CAS!NOTCITYDEFEND!
    goto ENDOFUNIT;
NOTDEFENDERONLY:
    // EnterCombat.CAS!NOTDEFENDERONLY!
    // Attacking a city: the Witches' Convent's and the Altar of the Moon's curses by a hash, which
    // no control states.
    if(IF_TRUE(script_eq(C,N(0))))goto NOTCITYATTACK;
    if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BWITCHESCONVENT)),N(0))))
      goto NOTCURSEDBYWITCH;
    if(IF_TRUE(script_gt(GS(u,CAS_AMAGICIMMUNITY,0),N(0))))goto NOTCURSEDBYWITCH;
    NOT_PORTED("EnterCombat.CAS's Witches' Convent curse, a hash no control states");
NOTCURSEDBYWITCH:
    // EnterCombat.CAS!NOTCURSEDBYWITCH!
    if(IF_TRUE(script_eq(N(script_ISBUILT(g,ARG(C),CAS_BALTAROFTHEMOON)),N(0))))
      goto NOTCURSEDBYMOON;
    NOT_PORTED("EnterCombat.CAS's Altar of the Moon curse, a hash no control states");
NOTCURSEDBYMOON:
    // EnterCombat.CAS!NOTCURSEDBYMOON!
NOTCITYATTACK:
    // EnterCombat.CAS!NOTCITYATTACK!
ENDOFUNIT:
    // EnterCombat.CAS!ENDOFUNIT!
    ;
  }while(script_NEXT(&Nv,last,N(1)));
  // The off-card units of the card's side (ally_units): each of the card's player, counted where
  // that is the neutral player. Their other reads find no Create Power nor Destiny, and the loop's
  // other stores fall on them.
  {
    AllyUnit ally[ALLY_UNITS_MAX];
    const int allies=ally_units(g,ally);
    for(int k=0;k<allies;k++)
      if(IF_TRUE(script_eq(N(g->card),N(CAS_NEUTRALPLAYERID))))
        NEUTRALUNITINSTACK=script_add(NEUTRALUNITINSTACK,N(1));
  }
  // A neutral defender with no neutral unit on the tile: its lair's units are buffed again.
  if(IF_TRUE(script_lt(D,N(CAS_NEUTRALPLAYERID))))goto NONEUTRALREAPPLY;
  if(IF_TRUE(script_gt(NEUTRALUNITINSTACK,N(0))))goto NONEUTRALREAPPLY;
  // EnterCombat.CAS!ENDOFUNIT!+8 "FOR U=1 TO MAXUNIT();" to EnterCombat.CAS!NOTNEUTRALLAIR!.
  NOT_PORTED("EnterCombat.CAS's neutral lair re-buff");
}
NONEUTRALREAPPLY:
  // EnterCombat.CAS!NONEUTRALREAPPLY!
  if(IF_TRUE(script_eq(SA,N(0))))MASTERVARSET(SNEAKATTACK,0,CAUSE_COMBAT_ENTRY);
  else MASTERVARSET(SNEAKATTACK,1,CAUSE_COMBAT_ENTRY);
}

// `HASCOMBATGLOBAL(w, e, i)` read as a script `IF` compares it: above 0, and equal to 0.
#define CG_HELD(w,e,i) script_gt(script_HASCOMBATGLOBAL(g,ARG(w),(e),(i)),N(0))
#define CG_NONE(w,e,i) script_eq(script_HASCOMBATGLOBAL(g,ARG(w),(e),(i)),N(0))

// The Goblin Pox slots of the sides with a Poxbearers unit in the combat that the preparation's
// records do not hold (the translation's `poxbearers`): the other card's unit, or the off-card unit
// the globals state on card A's side (CLAUDE.md, *Rulings*: in Warlord Goblin Pox is a fixed
// setting, set from combat entry to the click). Each is the side's own slot, the one such a unit's
// recalculation sets in combat (`UnitCalc.CAS!NOTCOUNTGOBLIN!+14 "SETCOMBATGLOBAL( W,CGGoblinPox,1,1 );"`),
// `CD.CombatEnchantments[k, CGGoblinPox]` with k 1 for the defender and 2 for the attacker
// (SETCOMBATGLOBAL's (w, 1), $0058C586..$0058C5CE). `CombatInitialize` states them after its
// clear of the combat enchantments and before its recalculation (native/caster/combat_start.c).
static void goblin_pox_stated(CasterEngineState *g){
  for(int64_t p=0;p<2;p++){
    if(!g->poxbearers[p])continue;
    int64_t k;
    if(g->Vars.Defender==p)k=1;
    else if(g->Vars.Attacker==p)k=2;
    else HALT("goblin_pox_stated: a card's side is neither the attacker nor the defender.");
    PUT_STATED_AT(&g->CD,CombatEnchantments,(k-1)*100+CAS_CGGOBLINPOX-1,1,CAUSE_RULING,
      "ruling:Goblin Pox, a Poxbearers unit of the side in the combat");
  }
}

// `CombatEndTurn.CAS`, which each `CombatEndTurn` runs before its reset of the side whose
// half-turn starts (`SetScriptNumVar('ACTIVEPLAYER', …)` $005BBAB1, `RunScript` $005BBABF), with
// Activeplayer the player whose half-turn starts. Each label is a C label of the same name, the
// target of the script's `GOTO`s. Its `DEALCOMBATDAMAGE` and `COMBATHEAL` are taken as not executed
// and each of its `RND` draws to store nothing (CLAUDE.md, *Rulings*): a block whose only stores are
// those is kept as its labels, and its arguments, which store nothing, are not evaluated. The
// face a draw is answered with, where its value is read again, is the one that stores nothing
// (`CET_DRAWS`, tools/caster_oracle.py). Its other stores run. The unit loop visits units 1 to
// `MAXUNIT()`, the other card's slot dead, and the Poxbearers units the records do not hold
// (`poxbearers`), alive and in combat on their side (CLAUDE.md, *Rulings*: in Warlord Goblin Pox
// is a fixed setting), whose visit is their side's count, and the off-card units of the card's
// side (ally_units), none of them a Poxbearers unit, whose visits count none: every other store
// the loop makes for such a unit falls on that unit, and its mechanic's repair heals nothing
// (above).
static void CombatEndTurn_CAS(CasterEngineState *g,int64_t ACTIVEPLAYER){
  ROUTINE();
  const ScriptNum Activeplayer=N(ACTIVEPLAYER);
  const ScriptNum A=N(script_ATTACKER(g));
  const ScriptNum D=N(script_DEFENDER(g));
  ScriptNum POXBEARERA=N(0),POXBEARERD=N(0);
  MV_INC(COMBATTURN,CAUSE_COMBAT_TURN);
  if(IF_TRUE(script_eq(Activeplayer,D)))MASTERVARSET(COMBATACTIVESIDE,1,CAUSE_COMBAT_TURN);
  else MASTERVARSET(COMBATACTIVESIDE,2,CAUSE_COMBAT_TURN);
  const ScriptNum LT=COMBAT_TILE(0);
  ScriptNum Uv=N(1);
  const ScriptNum last=N(script_MAXUNIT(g));
  do{
    const int64_t u=ARG(Uv);
    const ScriptNum W=GS(u,CAS_SOWNER,0);
    if(IF_TRUE(script_eq(N(script_INCOMBAT(g,u)),N(0))))goto JUMPOVERTHIS;
    // CombatEndTurn.CAS~"MAZELUCK=RND(4);": the Fairy Maze's draw, read by the maze's clear,
    // `IF (MAZELUCK=3)`, and its set, `IF (MAZELUCK>0) THEN { GOTO`; face 1 makes neither store.
    const ScriptNum MAZELUCK=N(1);
    if(IF_TRUE(script_eq(N(script_ALIVE(g,u)),N(0))))goto JUMPOVERTHIS;
    // The Poxbearers count of each side.
    if(IF_TRUE(script_eq(GS(u,CAS_STYPEID,1),N(358)))){
      if(IF_TRUE(script_eq(W,A)))POXBEARERA=script_add(POXBEARERA,N(1));
      else POXBEARERD=script_add(POXBEARERD,N(1));
    }
    // A mechanic's repair of its side's damaged mechanical units: `COMBATHEAL`, not executed.
    if(IF_TRUE(script_AND(script_ne(GS(u,CAS_STYPEID,1),N(357)),
         script_AND(script_ne(GS(u,CAS_STYPEID,1),N(363)),
                    script_lt(N(script_GETHEAB(g,u,CAS_HAMECHANICALMASTER)),N(1))))))
      goto CANNOTREPAIR;
CANNOTREPAIR:
    // CombatEndTurn.CAS!CANNOTREPAIR!
    if(IF_TRUE(script_ne(W,Activeplayer)))goto MYTURNEND;
    // At the start of the unit's half-turn. Military Drilling's damage control: `COMBATHEAL`,
    // not executed (CLAUDE.md, *Rulings*), up to `CombatEndTurn.CAS!NODAMAGECONTROL!`.
    if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STMILITARYDRILLING)),N(2))))
      goto NODAMAGECONTROL;
NODAMAGECONTROL:
    // CombatEndTurn.CAS!NODAMAGECONTROL!
    // Tabula Rasa: each combat enchantment of the side cleared on a draw of 0, which stores
    // nothing; a set enchantment ends once one of its parts is gone.
    if(IF_TRUE(CG_NONE(W,CAS_CGTABULARASA,1)))goto NOTABULARASA;
    if(IF_TRUE(CG_HELD(W,CAS_CGFORCEOFNATURE,2))){
      if(IF_TRUE(script_OR(CG_NONE(W,CAS_CGCALLLIGHTNING,2),script_OR(CG_NONE(W,CAS_CGENTANGLE,2),
           script_OR(CG_NONE(W,CAS_CGFREEZINGRAIN,2),CG_NONE(W,CAS_CGHURRICANE,2))))))
        Run_SETCOMBATGLOBAL(g,ARG(W),CAS_CGFORCEOFNATURE,2,0,CAUSE_TABULA_RASA);
    }
    if(IF_TRUE(CG_HELD(W,CAS_CGMYSTERYOFSORCERY,2))){
      if(IF_TRUE(script_OR(CG_NONE(W,CAS_CGBLUR,2),script_OR(CG_NONE(W,CAS_CGMASSINVISIBILITY,2),
           script_OR(CG_NONE(W,CAS_CGCOUNTERMAGIC,2),script_OR(CG_NONE(W,CAS_CGAETHERSURGE,2),
             CG_NONE(W,CAS_CGTEMPORALTWIST,2)))))))
        Run_SETCOMBATGLOBAL(g,ARG(W),CAS_CGMYSTERYOFSORCERY,2,0,CAUSE_TABULA_RASA);
    }
    if(IF_TRUE(CG_HELD(W,CAS_CGCONDUITOFCHAOS,2))){
      if(IF_TRUE(script_OR(CG_NONE(W,CAS_CGBLAZINGMARCH,2),script_OR(CG_NONE(W,CAS_CGWARPREALITY,2),
           script_OR(CG_NONE(W,CAS_CGBREAKTHROUGH,2),CG_NONE(W,CAS_CGBEATOFSWIFTNESS,2))))))
        Run_SETCOMBATGLOBAL(g,ARG(W),CAS_CGCONDUITOFCHAOS,2,0,CAUSE_TABULA_RASA);
    }
    if(IF_TRUE(CG_HELD(W,CAS_CGDAYOFLIFE,2))){
      if(IF_TRUE(script_OR(CG_NONE(W,CAS_CGPRAYER,2),script_OR(CG_NONE(W,CAS_CGSUPREMELIGHT,2),
           script_OR(CG_NONE(W,CAS_CGHIGHPRAYER,2),script_OR(CG_NONE(W,CAS_CGTRUELIGHT,2),
             CG_NONE(W,CAS_CGEYEOFHEAVEN,2)))))))
        Run_SETCOMBATGLOBAL(g,ARG(W),CAS_CGDAYOFLIFE,2,0,CAUSE_TABULA_RASA);
    }
    // The condition `HASCOMBATGLOBAL(W,CGNightOfDeath,2)>0)` has a surplus `)`, ignored
    // (CLAUDE.md, *Rulings*: a `.CAS` `IF` whose brackets do not balance).
    if(IF_TRUE(CG_HELD(W,CAS_CGNIGHTOFDEATH,2))){
      if(IF_TRUE(script_OR(CG_NONE(W,CAS_CGDARKNESS,2),script_OR(CG_NONE(W,CAS_CGMANALEAK,2),
           script_OR(CG_NONE(W,CAS_CGTERROR,2),script_OR(CG_NONE(W,CAS_CGGATEOFHADES,2),
             CG_NONE(W,CAS_CGBLACKPRAYER,2)))))))
        Run_SETCOMBATGLOBAL(g,ARG(W),CAS_CGNIGHTOFDEATH,2,0,CAUSE_TABULA_RASA);
    }
NOTABULARASA:
    // CombatEndTurn.CAS!NOTABULARASA!
    // The trap's countdown: the test skips a Trapped unit, so every other unit's counter falls
    // and its Trapped flag is cleared once it is below 1. The condition `((GETSTAT(U,SEnabler,1)<1)`
    // lacks a `)`, supplied before `THEN` (CLAUDE.md, *Rulings*).
    if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCTRAPPED,1)),N(0))))goto NOTINTRAP;
    SETSTAT(u,CAS_SENABLER,1,script_sub(GS(u,CAS_SENABLER,1),N(1)),CAUSE_TRAP_COUNTDOWN);
    if(IF_TRUE(script_lt(GS(u,CAS_SENABLER,1),N(1))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCTRAPPED,1,0,CAUSE_TRAP_COUNTDOWN);
NOTINTRAP:
    // CombatEndTurn.CAS!NOTINTRAP!
    // The Fairy Maze ends for a Forester or a flying unit, or on a draw of 3.
    if(IF_TRUE(script_eq(N(script_GETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCFAIRYMAZE,1)),N(0))))
      goto NOTINMAZE;
    if(IF_TRUE(script_OR(script_eq(MAZELUCK,N(3)),script_OR(script_gt(GS(u,CAS_AFORESTER,0),N(0)),
                                                      script_gt(GS(u,CAS_AFLYING,0),N(0))))))
      Run_SETCOMBATENCHANTMENTFLAG(g,u,CAS_ENCFAIRYMAZE,1,0,CAUSE_FAIRY_MAZE);
NOTINMAZE:{
    // CombatEndTurn.CAS!NOTINMAZE!
    // A Water Elemental (type 158) or type 285 on a wet square regains ammunition, by the square
    // and the combat tile; its `COMBATHEAL`s are not executed.
    if(IF_TRUE(script_AND(script_ne(GS(u,CAS_STYPEID,1),N(158)),
                          script_ne(GS(u,CAS_STYPEID,1),N(285)))))
      goto NOTWATERELEMENTAL;
    const ScriptNum CT=N(script_unit_square(g,u));
    if(IF_TRUE(script_AND(script_ne(CT,N(CAS_CTSEA)),script_AND(script_ne(CT,N(CAS_CTFLOATING)),
         script_AND(script_ne(CT,N(CAS_CTICE)),script_ne(CT,N(CAS_CTSWAMP)))))))
      goto NOTWATERELEMENTAL;
    if(IF_TRUE(script_eq(CT,N(CAS_CTSEA)))){
      if(IF_TRUE(script_lt(LT,N(CAS_LTGRASSLAND)))){
        if(IF_TRUE(script_lt(GS(u,CAS_SAMMO,1),N(3))))
          SETSTAT(u,CAS_SAMMO,1,script_add(GS(u,CAS_SAMMO,1),N(2)),CAUSE_WATER_ELEMENTAL);
        else SETSTAT(u,CAS_SAMMO,1,N(4),CAUSE_WATER_ELEMENTAL);
      }else if(IF_TRUE(script_lt(GS(u,CAS_SAMMO,1),N(4))))
        SETSTAT(u,CAS_SAMMO,1,script_add(GS(u,CAS_SAMMO,1),N(1)),CAUSE_WATER_ELEMENTAL);
      goto NOTWATERELEMENTAL;
    }
    if(IF_TRUE(script_eq(CT,N(CAS_CTFLOATING)))){
      if(IF_TRUE(script_lt(LT,N(CAS_LTGRASSLAND)))){
        if(IF_TRUE(script_lt(GS(u,CAS_SAMMO,1),N(4))))
          SETSTAT(u,CAS_SAMMO,1,script_add(GS(u,CAS_SAMMO,1),N(1)),CAUSE_WATER_ELEMENTAL);
      }
      goto NOTWATERELEMENTAL;
    }
    if(IF_TRUE(script_eq(CT,N(CAS_CTICE)))){
      if(IF_TRUE(script_OR(script_lt(LT,N(CAS_LTGRASSLAND)),script_OR(script_eq(LT,N(CAS_LTTUNDRA)),
           script_OR(script_eq(LT,N(CAS_LTRIVER)),script_eq(LT,N(CAS_LTRIVERSTART))))))){
        if(IF_TRUE(script_lt(GS(u,CAS_SAMMO,1),N(4))))
          SETSTAT(u,CAS_SAMMO,1,script_add(GS(u,CAS_SAMMO,1),N(1)),CAUSE_WATER_ELEMENTAL);
      }
      goto NOTWATERELEMENTAL;
    }
    if(IF_TRUE(script_eq(CT,N(CAS_CTSWAMP)))){
      if(IF_TRUE(script_OR(script_eq(LT,N(CAS_LTSWAMP)),script_OR(script_eq(LT,N(CAS_LTRIVER)),
           script_OR(script_eq(LT,N(CAS_LTSORCERYNODE)),script_eq(LT,N(CAS_LTRIVERSTART))))))){
        if(IF_TRUE(script_lt(GS(u,CAS_SAMMO,1),N(4))))
          SETSTAT(u,CAS_SAMMO,1,script_add(GS(u,CAS_SAMMO,1),N(1)),CAUSE_WATER_ELEMENTAL);
      }
      goto NOTWATERELEMENTAL;
    }
}
NOTWATERELEMENTAL:{
    // CombatEndTurn.CAS!NOTWATERELEMENTAL!
    // A spell ability's recharge: the counter counts down to a charge, up to the spell's charges.
    if(IF_TRUE(script_eq(GS(u,CAS_SSPELLABILITY,0),N(0))))goto NORECHARGE;
    const ScriptNum MAXCHARGE=GS(u,CAS_SSPELLCHARGES,0);
    const ScriptNum CHARGELEFT=GS(u,CAS_SCHARGESLEFT,1);
    const ScriptNum RECHARGEPOOL=GS(u,CAS_SSPELLRECHARGE,0);
    const ScriptNum COUNTER=GS(u,CAS_SRECHARGECOUNTER,1);
    if(IF_TRUE(script_lt(RECHARGEPOOL,N(1))))goto NORECHARGE;
    if(IF_TRUE(script_lt(MAXCHARGE,script_add(CHARGELEFT,N(1))))){
      if(IF_TRUE(script_ne(COUNTER,RECHARGEPOOL)))
        SETSTAT(u,CAS_SRECHARGECOUNTER,1,RECHARGEPOOL,CAUSE_SPELL_RECHARGE);
      if(IF_TRUE(script_lt(MAXCHARGE,CHARGELEFT)))
        SETSTAT(u,CAS_SCHARGESLEFT,1,MAXCHARGE,CAUSE_SPELL_RECHARGE);
    }else{
      if(IF_TRUE(script_gt(COUNTER,N(0))))
        SETSTAT(u,CAS_SRECHARGECOUNTER,1,script_sub(COUNTER,N(1)),CAUSE_SPELL_RECHARGE);
      if(IF_TRUE(script_lt(COUNTER,N(1)))){
        SETSTAT(u,CAS_SRECHARGECOUNTER,1,RECHARGEPOOL,CAUSE_SPELL_RECHARGE);
        SETSTAT(u,CAS_SCHARGESLEFT,1,script_add(CHARGELEFT,N(1)),CAUSE_SPELL_RECHARGE);
      }
    }
}
NORECHARGE:
    // CombatEndTurn.CAS!NORECHARGE!
    // Aether Surge: 5 mana, up to the unit's maximum.
    if(IF_TRUE(CG_NONE(W,CAS_CGAETHERSURGE,1)))goto NOAETHERSURGE;
    if(IF_TRUE(script_lt(GS(u,CAS_SMAXMP,0),N(1))))goto NOAETHERSURGE;
    if(IF_TRUE(script_lt(GS(u,CAS_SMP,0),script_sub(GS(u,CAS_SMAXMP,0),N(5)))))
      SETSTAT(u,CAS_SMP,1,script_add(GS(u,CAS_SMP,0),N(5)),CAUSE_AETHER_SURGE);
    else SETSTAT(u,CAS_SMP,1,GS(u,CAS_SMAXMP,0),CAUSE_AETHER_SURGE);
NOAETHERSURGE:
    // CombatEndTurn.CAS!NOAETHERSURGE!
    goto JUMPOVERTHIS;
MYTURNEND:
    // CombatEndTurn.CAS!MYTURNEND!
    // At the end of the unit's half-turn. The deadly smog and the lava, on a floating square of a
    // volcano or chaos node: `DEALCOMBATDAMAGE` and draws only, to CombatEndTurn.CAS!NOTDEATHSMOG!.
    // The Fairy Maze, on a forest or pine square of an uncorrupted nature node: its set is made only
    // under `MAZELUCK` 0, to CombatEndTurn.CAS!NOTFAIRYMAZE!. The trap, on a trap square (CTTrap and
    // above), which no card states.
    if(IF_TRUE(script_ge(N(script_unit_square(g,u)),N(CAS_CTTRAP))))
      HALT("CombatEndTurn_CAS: the unit stands on a trap square, which no card states.");
    // CombatEndTurn.CAS!NOTTRAPTILE!: the corruption, `DEALCOMBATDAMAGE` and a draw only, to
    // CombatEndTurn.CAS!NOCORRUPTIONCOMBAT!.
    // Freezing Rain: its damage is not dealt; its freeze is a draw, which leaves the unit's Frozen
    // as it stands (FREEZE, the flag's value), and a Non-Corporeal or Immolation unit is unfrozen.
    if(IF_TRUE(CG_NONE(Activeplayer,CAS_CGFREEZINGRAIN,1)))goto NOFREEZINGRAIN;
    if(IF_TRUE(script_gt(GS(u,CAS_ACOLDIMMUNITY,0),N(0))))goto NOFREEZINGRAIN;
    if(IF_TRUE(script_AND(script_eq(GS(u,CAS_ANONCORPOREAL,0),N(0)),
         script_eq(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCIMMOLATION,0)),N(0)))))
      Run_SETENCHANTMENTFLAG(g,u,CAS_ENCFROZEN,1,script_GETENCHANTMENTFLAG(g,u,CAS_ENCFROZEN,1),
        CAUSE_FREEZING_RAIN);
    else Run_SETENCHANTMENTFLAG(g,u,CAS_ENCFROZEN,1,0,CAUSE_FREEZING_RAIN);
NOFREEZINGRAIN:
    // CombatEndTurn.CAS!NOFREEZINGRAIN!
    // Death Reckoning: its damage is not dealt, and its Soul Flay or Weakness is a draw.
NODEATHRECKONING:
    // CombatEndTurn.CAS!NODEATHRECKONING!
JUMPOVERTHIS:
    // CombatEndTurn.CAS!JUMPOVERTHIS!
    ;
  }while(script_NEXT(&Uv,last,N(1)));
  // The Poxbearers count's visits of the units `poxbearers` states.
  for(int64_t p=0;p<2;p++){
    if(!g->poxbearers[p])continue;
    if(IF_TRUE(script_eq(N(p),A)))POXBEARERA=script_add(POXBEARERA,N(1));
    else POXBEARERD=script_add(POXBEARERD,N(1));
  }
  // Goblin Pox on each side exactly while it has a Poxbearers unit in the combat.
  if(IF_TRUE(script_eq(POXBEARERA,N(0)))){
    if(IF_TRUE(CG_HELD(A,CAS_CGGOBLINPOX,1)))
      Run_SETCOMBATGLOBAL(g,ARG(A),CAS_CGGOBLINPOX,1,0,CAUSE_GOBLIN_POX);
  }else if(IF_TRUE(CG_NONE(A,CAS_CGGOBLINPOX,1)))
    Run_SETCOMBATGLOBAL(g,ARG(A),CAS_CGGOBLINPOX,1,1,CAUSE_GOBLIN_POX);
  if(IF_TRUE(script_eq(POXBEARERD,N(0)))){
    if(IF_TRUE(CG_HELD(D,CAS_CGGOBLINPOX,1)))
      Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGGOBLINPOX,1,0,CAUSE_GOBLIN_POX);
  }else if(IF_TRUE(CG_NONE(D,CAS_CGGOBLINPOX,1)))
    Run_SETCOMBATGLOBAL(g,ARG(D),CAS_CGGOBLINPOX,1,1,CAUSE_GOBLIN_POX);
  // The terrain distortion of an uncorrupted sorcery node: (1, 12) becomes sea; the swamp, grass
  // and centre squares change on draws, which store nothing, so their reads are not made (up to
  // `CombatEndTurn.CAS!NOTSORCERYNODE!`).
  if(IF_TRUE(script_ne(LT,N(CAS_LTSORCERYNODE))))goto NOTSORCERYNODE;
  if(IF_TRUE(script_gt(COMBAT_TILE(4),N(0))))goto NOTSORCERYNODE;
  if(IF_TRUE(script_ne(N(script_GETTERRAIN(g,1,12,0)),N(CAS_CTSEA))))
    Run_SETTERRAIN(g,1,12,0,CAS_CTSEA,CAUSE_SORCERY_NODE);
NOTSORCERYNODE:
  // CombatEndTurn.CAS!NOTSORCERYNODE!
  return;
}
#undef CG_NONE
#undef CG_HELD
#undef COMBAT_TILE
#undef MV_INC
#undef MV

// `OLSpell.CAS`, which `SpellEffect`'s common tail runs once per overland cast
// (`RunScript(OverlandSpellEffectScript, True)`, $005C856C), after the arm's store and its
// recalculation, with SP the spell, W its caster and `SpellTargetUnit` the unit the cast targets.
// Each label is a C label of the same name, the target of the script's `GOTO`s. Its stores name
// `cause`, the cast's request's. Lines 9-14's assignments are not evaluated: `TC` and `TP`
// (`CITYOWNER(SpellTargetCity)`) are read only by the Spell of Return, Divine Judgement,
// Denouncement, Wall of Stone and Mark of Conqueror blocks, and `SU` only by the Marionette,
// Floating Island and Earth Elemental blocks, none of which a request casts; each such block halts
// NOT_PORTED where it is reached. Doom Mastery is absent (CLAUDE.md, *Rulings*), so Chaos
// Channels' `IF (HASGLOBAL(W,GEDoomMastery) THEN {`, read by the bracket Ruling with its `)`
// supplied before `THEN`, takes its `ELSE` copy. A global enchantment's cast reaches the recount at
// `!GLOBALCOUNT!`, whose counts the Rulings state (CLAUDE.md, *Rulings*: the Warlord holder counts;
// native/caster/translate.c); no request is such a cast, and it halts NOT_PORTED.
#define OL_UNPORTED(block) NOT_PORTED("OLSpell.CAS's " block " block, which no request casts")
// The Tattoo Magic arm of spell s: the base flag `base` set, the overland flag `ol` cleared.
#define PERMANENT(s,base,ol) \
  if(IF_TRUE(script_eq(SP,N(s)))){ \
    Run_SETENCHANTMENTFLAG(g,TU,(base),1,1,cause); \
    Run_SETOLENCHANTMENTFLAG(g,TU,(ol),1,0,cause); \
    goto ENDOFOLSPELL; \
  }
static void OLSpell_CAS(CasterEngineState *g,int64_t sp,int64_t w,int32_t cause){
  ROUTINE();
  const ScriptNum SP=N(sp),W=N(w);
  const int64_t TU=g->Vars.SpellTargetUnit;
  // The spell count during Time Stop (`OLSpell.CAS~": spell casting count during Time Stop :"`):
  // `TSSPELLCOUNTING` and `TSTURNCOUNTING`, which no ported script reads, are not stored.
  if(!IF_TRUE(N(script_HASGLOBAL(g,ARG(W),CAS_GETIMESTOP))))MASTERVARSET(TIMESTOPCOUNT,0,cause);
  if(IF_TRUE(script_ne(SP,N(CAS_SSPELLOFRETURN))))goto NOTSPELLOFRETURN;
  OL_UNPORTED("Spell of Return");
NOTSPELLOFRETURN:
  // OLSpell.CAS!NOTSPELLOFRETURN!
  // Stasis under Domain of Enchanter: base Stasis.
  if(IF_TRUE(script_AND(script_eq(SP,N(CAS_SSTASIS)),
                        N(script_HASGLOBAL(g,ARG(W),CAS_GEDOMAINOFENCHANTER))))){
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCSTASISOVERLAND,1,1,cause);
    goto ENDOFOLSPELL;
  }
  // Tattoo Magic makes the overland casts below permanent: the base flag, the overland one
  // cleared; Holy Armor's base flag is `EncDummyArmor`, and Tactical Drill's `EncDiscipline`, its
  // overland one `EncDisciplineOld` (up to `OLSpell.CAS!NOPERMENCHANT!`).
  if(IF_TRUE(script_ne(N(script_SPELLSTATE(g,ARG(W),CAS_STTATTOOMAGIC)),N(2))))goto NOPERMENCHANT;
  PERMANENT(CAS_SRESISTELEMENTS,CAS_ENCRESISTELEMENTS,CAS_ENCRESISTELEMENTS)
  PERMANENT(CAS_SWATERWALKING,CAS_ENCWATERWALKING,CAS_ENCWATERWALKING)
  PERMANENT(CAS_SRESISTMAGIC,CAS_ENCRESISTMAGIC,CAS_ENCRESISTMAGIC)
  PERMANENT(CAS_SGUARDIANWIND,CAS_ENCGUARDIANWIND,CAS_ENCGUARDIANWIND)
  PERMANENT(CAS_SFIERYFURY,CAS_ENCFIERYFURY,CAS_ENCFIERYFURY)
  PERMANENT(CAS_SBLESS,CAS_ENCBLESS,CAS_ENCBLESS)
  PERMANENT(CAS_SHOLYWEAPON,CAS_ENCHOLYWEAPON,CAS_ENCHOLYWEAPON)
  PERMANENT(CAS_SHOLYARMOR,CAS_ENCDUMMYARMOR,CAS_ENCHOLYARMOR)
  PERMANENT(CAS_SHEROISM,CAS_ENCHEROISM,CAS_ENCHEROISM)
  PERMANENT(CAS_SCLOAKOFFEAR,CAS_ENCCLOAKOFFEAR,CAS_ENCCLOAKOFFEAR)
  PERMANENT(CAS_SWRAITHFORM,CAS_ENCWRAITHFORM,CAS_ENCWRAITHFORM)
  PERMANENT(CAS_STACTICALDRILL,CAS_ENCDISCIPLINE,CAS_ENCDISCIPLINEOLD)
NOPERMENCHANT:
  // OLSpell.CAS!NOPERMENCHANT!
  if(IF_TRUE(script_ne(SP,N(CAS_SMARIONETTESUMMON))))goto NOTMARIONETTE;
  OL_UNPORTED("Marionette summon");
NOTMARIONETTE:
  // OLSpell.CAS!NOTMARIONETTE!
  if(IF_TRUE(script_ne(SP,N(CAS_SRESURRECTION))))goto NOTRESURRECTION;
  OL_UNPORTED("Resurrection");
NOTRESURRECTION:
  // OLSpell.CAS!NOTRESURRECTION!
  if(IF_TRUE(script_ne(SP,N(CAS_STAIRSUPPORTDOCTRINE))))goto NOTAIRSUPPORT;
  OL_UNPORTED("Air Support Doctrine");
NOTAIRSUPPORT:
  // OLSpell.CAS!NOTAIRSUPPORT!
  // Spirit Link: the base flag, +2 base resistance, and on a base-Fantastic unit the label Sapiens
  // (14), Fantastic cleared and level 1.
  if(IF_TRUE(script_ne(SP,N(CAS_SSPIRITLINK))))goto NOTSENTIENTGRANTING;
  Run_SETOLENCHANTMENTFLAG(g,TU,CAS_ENCSPIRITLINK,1,0,cause);
  Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCSPIRITLINK,1,1,cause);
  SETSTAT(TU,CAS_SRESIST,1,script_add(GS(TU,CAS_SRESIST,1),N(2)),cause);
  if(IF_TRUE(N(script_BASEFANTASTIC(g,TU)))){
    SETSTAT(TU,CAS_SMULTILABEL,1,N(14),cause);
    SETSTAT(TU,CAS_AFANTASTIC,1,N(0),cause);
    SETSTAT(TU,CAS_ALEVEL,1,N(1),cause);
  }
  goto ENDOFOLSPELL;
NOTSENTIENTGRANTING:
  // OLSpell.CAS!NOTSENTIENTGRANTING!
  if(IF_TRUE(script_ne(SP,N(CAS_SDIVINEJUDGEMENT))))goto NOTDIVINEJUDGEMENT;
  OL_UNPORTED("Divine Judgement");
NOTDIVINEJUDGEMENT:
  // OLSpell.CAS!NOTDIVINEJUDGEMENT!
  if(IF_TRUE(script_ne(SP,N(CAS_SDENOUCEMENT))))goto NOTDENOUCEMENT;
  OL_UNPORTED("Denouncement");
NOTDENOUCEMENT:
  // OLSpell.CAS!NOTDENOUCEMENT!
  if(IF_TRUE(script_ne(SP,N(CAS_SWALLOFSTONE))))goto NOTWALLOFSTONE;
  OL_UNPORTED("Wall of Stone");
NOTWALLOFSTONE:
  // OLSpell.CAS!NOTWALLOFSTONE!
  if(IF_TRUE(script_ne(SP,N(CAS_SMARKOFCONQUEROR))))goto NOTMARKOFCONQUEROR;
  OL_UNPORTED("Mark of Conqueror");
NOTMARKOFCONQUEROR:
  // OLSpell.CAS!NOTMARKOFCONQUEROR!
  // Rebuild: the base flag, and on a unit that is no hero Mechanical (`SCustomAttribute` 1), +2
  // base attack and defense, Armor Piercing, and Illusion and Death Immunity.
  if(IF_TRUE(script_ne(SP,N(CAS_SREBUILD))))goto NOTREBUILD;
  Run_SETOLENCHANTMENTFLAG(g,TU,CAS_ENCREBUILD,1,0,cause);
  Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCREBUILD,1,1,cause);
  if(IF_TRUE(script_eq(N(script_ISHERO(g,TU)),N(0)))){
    SETSTAT(TU,CAS_SCUSTOMATTRIBUTE,1,N(1),cause);
    SETSTAT(TU,CAS_SATTACK,1,script_add(GS(TU,CAS_SATTACK,1),N(2)),cause);
    SETSTAT(TU,CAS_SDEFENSE,1,script_add(GS(TU,CAS_SDEFENSE,1),N(2)),cause);
    Run_SETSTAT(g,TU,CAS_AFARMORPIERCING,1,1,1,cause);
    SETSTAT(TU,CAS_AILLUSIONIMMUNITY,1,N(1),cause);
    SETSTAT(TU,CAS_ADEATHIMMUNITY,1,N(1),cause);
  }
  goto ENDOFOLSPELL;
NOTREBUILD:
  // OLSpell.CAS!NOTREBUILD!
  if(IF_TRUE(script_ne(SP,N(CAS_SSTRATEGICRECALL))))goto NORECALL;
  OL_UNPORTED("Strategic Recall");
NORECALL:
  // OLSpell.CAS!NORECALL!
  if(IF_TRUE(script_ne(SP,N(CAS_SRAISEVOLCANO))))goto NOTRAISEVOLCANO;
  OL_UNPORTED("Raise Volcano");
NOTRAISEVOLCANO:
  // OLSpell.CAS!NOTRAISEVOLCANO!
  if(IF_TRUE(script_ne(SP,N(CAS_STIMESTOP))))goto NOTTIMESTOP;
  OL_UNPORTED("Time Stop");
NOTTIMESTOP:
  // OLSpell.CAS!NOTTIMESTOP!
  // Chaos Channels: Doom Mastery is absent, so the outcome the cast stored on the overland layer
  // is copied to the base layer.
  if(IF_TRUE(script_ne(SP,N(CAS_SCHAOSCHANNELS))))goto NOTCHAOSCHANNELS;
  if(IF_TRUE(N(script_HASGLOBAL(g,ARG(W),CAS_GEDOOMMASTERY))))
    HALT("OLSpell_CAS: the caster holds Doom Mastery, which the Rulings take as absent.");
  if(IF_TRUE(N(script_GETOLENCHANTMENTFLAG(g,TU,CAS_ENCCCARMOR,1))))
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCCCARMOR,1,1,cause);
  if(IF_TRUE(N(script_GETOLENCHANTMENTFLAG(g,TU,CAS_ENCCCFLIGHT,1))))
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCCCFLIGHT,1,1,cause);
  if(IF_TRUE(N(script_GETOLENCHANTMENTFLAG(g,TU,CAS_ENCCCBREATH,1))))
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCCCBREATH,1,1,cause);
  goto ENDOFOLSPELL;
NOTCHAOSCHANNELS:
  // OLSpell.CAS!NOTCHAOSCHANNELS!
  // Transmute Equipment: the base flag, and on a unit that is no hero base magic weapons,
  // Adamantium and Orihalcon.
  if(IF_TRUE(script_ne(SP,N(CAS_STRANSMUTEEQUIPMENT))))goto NOTTRANSMUTEEQUIPMENT;
  Run_SETOLENCHANTMENTFLAG(g,TU,CAS_ENCTRANSMUTEEQUIPMENT,1,0,cause);
  Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCTRANSMUTEEQUIPMENT,1,1,cause);
  if(IF_TRUE(script_eq(N(script_ISHERO(g,TU)),N(0)))){
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCMAGIC,1,1,cause);
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCADAMANT,1,1,cause);
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCORIHALCON,1,1,cause);
    goto ENDOFOLSPELL;
  }
  goto ENDOFOLSPELL;
NOTTRANSMUTEEQUIPMENT:
  // OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!
  // Vampirism: base Undead and the base flag.
  if(IF_TRUE(script_ne(SP,N(CAS_SVAMPIRISM))))goto NOTVAMPIRISM;
  Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCUNDEAD,1,1,cause);
  Run_SETOLENCHANTMENTFLAG(g,TU,CAS_ENCVAMPIRISM,1,0,cause);
  Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCVAMPIRISM,1,1,cause);
  goto ENDOFOLSPELL;
NOTVAMPIRISM:
  // OLSpell.CAS!NOTVAMPIRISM!
  if(IF_TRUE(script_ne(SP,N(CAS_SFLOATINGISLAND))))goto NOTFLOATINGISLAND;
  OL_UNPORTED("Floating Island");
NOTFLOATINGISLAND:
  // OLSpell.CAS!NOTFLOATINGISLAND!
  if(IF_TRUE(script_ne(SP,N(CAS_SEARTHELEMENTAL))))goto NOTEARTHELEMENTAL;
  OL_UNPORTED("Earth Elemental");
NOTEARTHELEMENTAL:
  // OLSpell.CAS!NOTEARTHELEMENTAL!
  if(IF_TRUE(script_ne(SP,N(CAS_SBLIZZARD))))goto NOTBLIZZARD;
  OL_UNPORTED("Blizzard");
NOTBLIZZARD:
  // OLSpell.CAS!NOTBLIZZARD!
  if(IF_TRUE(script_ne(SP,N(CAS_SFIRESTORM))))goto NOTFIRESTORM;
  OL_UNPORTED("Fire Storm");
NOTFIRESTORM:
  // OLSpell.CAS!NOTFIRESTORM!
  if(IF_TRUE(script_eq(SP,N(CAS_SARMAGEDDON))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SDOOMSDAY))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SBLAZINGEYES))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SETERNALNIGHT))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SEVILOMENS))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SDARKESTHOUR))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SDIVINEORDER))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SDISJUNCTION))))goto GLOBALCOUNT;
  if(IF_TRUE(script_eq(SP,N(CAS_SICEAGE))))goto GLOBALCOUNT;
  return;
GLOBALCOUNT:
  // OLSpell.CAS!GLOBALCOUNT!
  OL_UNPORTED("global enchantment recount");
ENDOFOLSPELL:
  // OLSpell.CAS!ENDOFOLSPELL!
  return;
}
#undef PERMANENT
#undef OL_UNPORTED

// The refusals `CoSpell_CAS` names, each a script test that no face of a curse's own resistance
// roll passes (CLAUDE.md, *Rulings*: a unit curse whose resistance roll no die can pass is refused);
// Calculator/caster_prepare.js explains each (CASTER_REQUEST_REFUSALS).
// Hierophany's roll, `COSpell.CAS!NOTHIEROPHANY!-8 "IF ( (HRESIST)>(FIRSTROLL) )"`.
#define SITE_COSPELL_HIEROPHANY_ROLL 0xCA500001u

// The face a curse's script roll `RND(n)` in `COSpell.CAS` returns (F929.evidence.md T1, T18:
// 0..n-1): its top face, n-1, the one that lets the curse land wherever any face does, as
// `ResistanceRoll`'s draw is answered (CLAUDE.md, *Rulings*: unit curses are assumed to have
// succeeded their resistance roll; native/caster/combat_spells.c, ResistanceRoll_cast).
static ScriptNum cospell_landed_draw(int64_t n){
  if(n<1)HALT("cospell_landed_draw: RND's range is empty.");
  return N(n-1);
}

// `GETTERRAIN(SpellTargetX,SpellTargetY,0)` in the Earth Elemental block: the kind of the tactical
// square the card states its Earth Elemental summon targeted (CLAUDE.md, *Rulings*: the Warlord
// mineral and summon-square Ruling; native/caster/translate.c), which may differ from its square
// at the click.
static int64_t cospell_summon_square(const CasterEngineState *g){
  if(!g->summon_square_kind)
    HALT("cospell_summon_square: the card states no square for its Earth Elemental summon.");
  return g->summon_square_kind;
}

// `SETTERRAIN(x,y,0,CTSea)` in the Sea Serpent block, on the square the summon targeted
// (`COSpell.CAS!NOTFOCUSMAGIC!+3 "SETTERRAIN(SpellTargetX,SpellTargetY,0,CTSea);"`): the combat
// map's store (Run_SETTERRAIN). The unit's own square stays the kind its card states at every
// recalculation (CLAUDE.md, *Rulings*: the Warlord terrain Ruling; script_unit_square); a square of
// the combat city holds sea after the store (city_square_kinds).
static void cospell_set_sea(CasterEngineState *g,int64_t x,int64_t y,int32_t cause){
  Run_SETTERRAIN(g,x,y,0,CAS_CTSEA,cause);
  const int k=city_square(x,y);
  if(k>=0&&g->CD.Turn>0&&cityontile(g,g->Vars.CombatPlane,g->Vars.CombatX,g->Vars.CombatY)>0)
    g->city_square_kinds[k]=KIND(CAS_CTSEA);
}

// `COSpell.CAS`, which `CombatSpellEffect`'s common tail runs once per combat cast
// (`CallCombatSpellEffectScript`, `RunScript(CombatSpellEffectScript, True)` $005C9A21), after the
// cast's store and before its recalculation, with SP the spell, MAINCASTER `MainCaster`, `mc`, and
// `SpellTargetUnit` the unit the cast targets; its stores name `cause`, the cast's request's. Each
// label is a C label of the same name, the target of the script's `GOTO`s. The head's `A`, `D`,
// `OPPONENT` and `NEWU` are not evaluated, nor is `CASTER` read: no ported block reads them; the
// Earth Elemental block's `NEWU`, `MAXUNIT()`, is the unit its summon just made
// (`CombatSummonUnit`). Ported for a Combat Summoned card (CLAUDE.md, *Rulings*): the Earth
// Elemental and Sea Serpent summons' blocks, and Focus Magic's, which only such a card casts in
// combat. A block no request reaches halts NOT_PORTED where it is reached: Budding and Air Support
// Doctrine, summons the translation does not execute (CASTER_SUPPORT_TABLES,
// Calculator/caster_translate.js); the super-global and Power spells, Persuasive Whisperer, the
// direct damage, Tactical Retreat and Tactical Recall, which are not offered (CLAUDE.md, *Purpose
// and scope*). Revenant's block, whose cast is a combat-stage conversion (CLAUDE.md, *Rulings*), is
// ported. The Raise Dead and Animate Dead recount (`COSpell.CAS!NORECALL!` to
// `!NOABILITYRECHECK!`) is not reached, and halts: their cast makes the return in
// `InitializeCombatSpellcasting` and starts animation $21 (`CastCombatSpell`, $0065A53F,
// $0065A55E, F459.10e.evidence.md T2), whose `ShowAnimation` arm 33 calls no `CombatSpellEffect`
// (F459.10c.evidence.md T25), so no common tail runs this script for them. Returns 0, or where a
// curse's roll lets it land on no
// face, the refusal's site (SITE_COSPELL_*): the script's own clear of the curse then runs, as for
// a resisted roll.
#define CO_UNPORTED(block) NOT_PORTED("COSpell.CAS's " block " block, which no request casts")
// `IF (SP<>s) THEN { GOTO "label"; }` before a block no request reaches.
#define CO_GATE(s,label,block) \
  if(IF_TRUE(script_ne(SP,N(s))))goto label; \
  CO_UNPORTED(block);
static uint32_t CoSpell_CAS(CasterEngineState *g,int64_t sp,int64_t mc,int32_t cause){
  ROUTINE();
  const ScriptNum SP=N(sp);
  const ScriptNum W=N(mc);
  const int64_t TU=g->Vars.SpellTargetUnit;
  uint32_t refused=0;
  // COSpell.CAS~": spell casting count during Time Stop :": `TSSPELLCOUNTING`, which no ported
  // script reads, is not stored.
  if(IF_TRUE(script_OR(script_lt(SP,N(CAS_SBUDDINGSPEARMEN)),
                       script_gt(SP,N(CAS_SBUDDINGHOBGOBLINS)))))goto NOTBUDDING;
  CO_UNPORTED("Budding");
NOTBUDDING:
  // COSpell.CAS!NOTBUDDING!
  // Earth Elemental: grants on the unit the summon made by the ore on the combat tile's overland
  // square, then by the kind of the tactical square the summon targeted.
  if(IF_TRUE(script_ne(SP,N(CAS_SEARTHELEMENTAL))))goto NOTEARTHELEMENTAL;
  {
    const int64_t NEWU=g->GD.Maxunits;
    const ScriptNum ORE=N(script_GETTERRAIN(g,script_COMBATX(g),script_COMBATY(g),
                                           script_COMBATP(g)+2));
    const ScriptNum CT=N(cospell_summon_square(g));
    if(IF_TRUE(script_eq(ORE,N(CAS_OREADAMANTIUM))))
      Run_SETENCHANTMENTFLAG(g,NEWU,CAS_ENCADAMANT,1,1,CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(ORE,N(CAS_OREMITHRIL))))
      Run_SETENCHANTMENTFLAG(g,NEWU,CAS_ENCMITHRIL,1,1,CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(ORE,N(CAS_OREORIHALCON))))
      Run_SETENCHANTMENTFLAG(g,NEWU,CAS_ENCORIHALCON,1,1,CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(ORE,N(CAS_OREIRON))))
      Run_SETENCHANTMENTFLAG(g,NEWU,CAS_ENCIRONSKIN,1,1,CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(ORE,N(CAS_ORECOAL))))
      Run_SETENCHANTMENTFLAG(g,NEWU,CAS_ENCIMMOLATION,1,1,CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(ORE,N(CAS_ORENIGHTSHADE))))
      SETSTAT(NEWU,CAS_SRESIST,1,script_add(GS(NEWU,CAS_SRESIST,1),N(3)),
        CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(ORE,N(CAS_ORECRYSX))))
      SETSTAT(NEWU,CAS_SRESIST,1,script_add(GS(NEWU,CAS_SRESIST,1),N(2)),
        CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(ORE,N(CAS_OREQUORK))))
      SETSTAT(NEWU,CAS_SRESIST,1,script_add(GS(NEWU,CAS_SRESIST,1),N(1)),
        CAUSE_EARTH_ELEMENTAL_MINERAL);
    if(IF_TRUE(script_eq(CT,N(CAS_CTGRASS))))
      SETSTAT(NEWU,CAS_SRESIST,1,script_add(GS(NEWU,CAS_SRESIST,1),N(4)),
        CAUSE_EARTH_ELEMENTAL_SQUARE);
    if(IF_TRUE(script_eq(CT,N(CAS_CTSEA))))
      SETSTAT(NEWU,CAS_AFIREIMMUNITY,1,N(1),CAUSE_EARTH_ELEMENTAL_SQUARE);
    if(IF_TRUE(script_eq(CT,N(CAS_CTFLOATING))))
      SETSTAT(NEWU,CAS_ALIGHTNINGRESISTANCE,1,N(1),CAUSE_EARTH_ELEMENTAL_SQUARE);
    if(IF_TRUE(script_eq(CT,N(CAS_CTICE))))
      SETSTAT(NEWU,CAS_ACOLDIMMUNITY,1,N(1),CAUSE_EARTH_ELEMENTAL_SQUARE);
    if(IF_TRUE(script_OR(script_eq(CT,N(CAS_CTFOREST)),script_eq(CT,N(CAS_CTPINE)))))
      SETSTAT(NEWU,CAS_SCUSTOMATTRIBUTE,1,N(3),CAUSE_EARTH_ELEMENTAL_SQUARE);
    if(IF_TRUE(script_OR(script_eq(CT,N(CAS_CTROCK)),
         script_OR(script_eq(CT,N(CAS_CTROCK2)),script_eq(CT,N(CAS_CTMOUNTAIN))))))
      SETSTAT(NEWU,CAS_SDEFENSE,1,script_add(GS(NEWU,CAS_SDEFENSE,1),N(3)),
        CAUSE_EARTH_ELEMENTAL_SQUARE);
    if(IF_TRUE(script_eq(CT,N(CAS_CTDESERT))))
      SETSTAT(NEWU,CAS_ANONCORPOREAL,1,N(1),CAUSE_EARTH_ELEMENTAL_SQUARE);
    if(IF_TRUE(script_eq(CT,N(CAS_CTSWAMP)))){
      SETSTAT(NEWU,CAS_SDEFENSE,1,script_sub(GS(NEWU,CAS_SDEFENSE,1),N(2)),
        CAUSE_EARTH_ELEMENTAL_SQUARE);
      SETSTAT(NEWU,CAS_AMERGING,1,N(1),CAUSE_EARTH_ELEMENTAL_SQUARE);
    }
    goto ENDOFCOSPELL;
  }
NOTEARTHELEMENTAL:
  // COSpell.CAS!NOTEARTHELEMENTAL!
  CO_GATE(CAS_STAIRSUPPORTDOCTRINE,NOTAIRSUPPORT,"Air Support Doctrine")
NOTAIRSUPPORT:
  // COSpell.CAS!NOTAIRSUPPORT!
  CO_GATE(CAS_SFORCEOFNATURE,NOTFORCEOFNATURE,"Force of Nature")
NOTFORCEOFNATURE:
  // COSpell.CAS!NOTFORCEOFNATURE!
  CO_GATE(CAS_SMYSTERYOFSORCERY,NOTMYSTERYOFSORCERY,"Mystery of Sorcery")
NOTMYSTERYOFSORCERY:
  // COSpell.CAS!NOTMYSTERYOFSORCERY!
  CO_GATE(CAS_SCONDUITOFCHAOS,NOTCONDUITOFCHAOS,"Conduit of Chaos")
NOTCONDUITOFCHAOS:
  // COSpell.CAS!NOTCONDUITOFCHAOS!
  CO_GATE(CAS_SDAYOFLIFE,NOTDAYOFLIFE,"Day of Life")
NOTDAYOFLIFE:
  // COSpell.CAS!NOTDAYOFLIFE!
  CO_GATE(CAS_SNIGHTOFDEATH,NOTNIGHTOFDEATH,"Night of Death")
NOTNIGHTOFDEATH:
  // COSpell.CAS!NOTNIGHTOFDEATH!
  CO_GATE(CAS_SPOWEROFNATURE,POWEROFNATURE,"Power of Nature")
POWEROFNATURE:
  // COSpell.CAS!POWEROFNATURE!
  CO_GATE(CAS_SPOWEROFSORCERY,POWEROFSORCERY,"Power of Sorcery")
POWEROFSORCERY:
  // COSpell.CAS!POWEROFSORCERY!
  CO_GATE(CAS_SPOWEROFCHAOS,POWEROFCHAOS,"Power of Chaos")
POWEROFCHAOS:
  // COSpell.CAS!POWEROFCHAOS!
  CO_GATE(CAS_SPOWEROFLIFE,POWEROFLIFE,"Power of Life")
POWEROFLIFE:
  // COSpell.CAS!POWEROFLIFE!
  CO_GATE(CAS_SPOWEROFDEATH,POWEROFDEATH,"Power of Death")
POWEROFDEATH:
  // COSpell.CAS!POWEROFDEATH!
  // Focus Magic cast in combat: 4 ammunition on a unit whose base record holds none, and 15 mana
  // on one with a maximum.
  if(IF_TRUE(script_ne(SP,N(CAS_SFOCUSMAGIC))))goto NOTFOCUSMAGIC;
  if(IF_TRUE(script_eq(GS(TU,CAS_SMAXAMMO,1),N(0))))SETSTAT(TU,CAS_SAMMO,1,N(4),cause);
  if(IF_TRUE(script_gt(GS(TU,CAS_SMAXMP,0),N(0))))
    SETSTAT(TU,CAS_SMP,1,script_add(GS(TU,CAS_SMP,0),N(15)),cause);
  goto ENDOFCOSPELL;
NOTFOCUSMAGIC:
  // COSpell.CAS!NOTFOCUSMAGIC!
  // Sea Serpent: the square the summon targeted becomes sea.
  if(IF_TRUE(script_eq(SP,N(CAS_SSEASERPENT)))){
    cospell_set_sea(g,g->Vars.SpellTargetX,g->Vars.SpellTargetY,cause);
    goto ENDOFCOSPELL;
  }
  // Revenant: base Undead.
  if(IF_TRUE(script_eq(SP,N(CAS_SREVENANT)))){
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCUNDEAD,1,1,cause);
    goto ENDOFCOSPELL;
  }
  CO_GATE(CAS_SPERSUASIVEWHISPERER,NOTPERSUASIVE,"Persuasive Whisperer")
NOTPERSUASIVE:
  // COSpell.CAS!NOTPERSUASIVE!
  // Hierophany: its roll against half the unit's resistance, a third for a base-Undead unit,
  // clears the curse where the resistance exceeds the face (with Fate Mastery, both faces).
  if(IF_TRUE(script_ne(SP,N(CAS_SHIEROPHANY))))goto NOTHIEROPHANY;
  {
    const ScriptNum FIRSTROLL=cospell_landed_draw(10);
    const ScriptNum SECONDROLL=cospell_landed_draw(10);
    ScriptNum HRESIST=GS(TU,CAS_SRESIST,0);
    if(IF_TRUE(script_gt(N(script_GETENCHANTMENTFLAG(g,TU,CAS_ENCUNDEAD,1)),N(0))))
      HRESIST=script_div(HRESIST,N(3));
    else HRESIST=script_div(HRESIST,N(2));
    if(IF_TRUE(script_AND(script_gt(HRESIST,FIRSTROLL),
         script_OR(script_eq(N(script_HASGLOBAL(g,ARG(W),CAS_GEFATEMASTERY)),N(0)),
                   script_gt(HRESIST,SECONDROLL))))){
      Run_SETCOMBATENCHANTMENTFLAG(g,TU,CAS_ENCHIEROPHANY,1,0,cause);
      refused=SITE_COSPELL_HIEROPHANY_ROLL;
      goto ENDOFCOSPELL;
    }
    goto ENDOFCOSPELL;
  }
NOTHIEROPHANY:
  // COSpell.CAS!NOTHIEROPHANY!
  // Rust: its block (`COSpell.CAS!NOTHIEROPHANY!+5 "FIRSTROLL=RND(10);"` to its closing `}`), whose
  // roll against the unit's resistance less 3 clears the base magic weapons, the three weapon
  // materials, Transmute Equipment, Resist Elements, Elemental Armor, Flame Blade and Guardian
  // Wind, is not executed: a stripped weapon or enchantment is stated by its own control left
  // unmarked (user, 2026-11-23). The cast goes on to the block's closing `GOTO "ENDOFCOSPELL"`.
  // Its compiled store, combat-layer `EncRust`, which the Rust block of `UnitCalc.CAS` reads
  // (`UnitCalc.CAS!NOTCITY!+11 "(GETENCHANTMENTFLAG(U,EncRust,0)=0)"`), stays: the curse landed on
  // its compiled roll.
  if(IF_TRUE(script_ne(SP,N(CAS_SRUST))))goto NOTRUST;
  goto ENDOFCOSPELL;
NOTRUST:
  // COSpell.CAS!NOTRUST!
  CO_GATE(CAS_SFAIRYDUST,NOTFAIRYDUST,"Fairy Dust")
NOTFAIRYDUST:
  // COSpell.CAS!NOTFAIRYDUST!
  CO_GATE(CAS_SREAPERSLASH,NOTREAPERSLASH,"Reaper Slash")
NOTREAPERSLASH:
  // COSpell.CAS!NOTREAPERSLASH!
  CO_GATE(CAS_SICEBOLT,NOTICEBOLT,"Ice Bolt")
NOTICEBOLT:
  // COSpell.CAS!NOTICEBOLT!
  CO_GATE(CAS_SICECOMET,NOTICECOMET,"Ice Comet")
NOTICECOMET:
  // COSpell.CAS!NOTICECOMET!
  CO_GATE(CAS_SINCINERATE,NOTINCINERATE,"Incinerate")
NOTINCINERATE:
  // COSpell.CAS!NOTINCINERATE!
  if(IF_TRUE(script_eq(SP,N(CAS_SINSTALLTRAP))))CO_UNPORTED("Install Trap");
  if(IF_TRUE(script_eq(SP,N(CAS_SDISRUPT))))CO_UNPORTED("Disrupt");
  CO_GATE(CAS_SDISRUPTION,NOTSABOTAGE,"Disruption")
NOTSABOTAGE:
  // COSpell.CAS!NOTSABOTAGE!
  CO_GATE(CAS_SFIREBOLT,NOTFIREBOLT,"Fire Bolt")
NOTFIREBOLT:
  // COSpell.CAS!NOTFIREBOLT!
  CO_GATE(CAS_SFIREBALL,NOTFIREBALL,"Fireball")
NOTFIREBALL:
  // COSpell.CAS!NOTFIREBALL!
  CO_GATE(CAS_SFLAMESTRIKE,NOTFLAMESTRIKE,"Flame Strike")
NOTFLAMESTRIKE:
  // COSpell.CAS!NOTFLAMESTRIKE!
  CO_GATE(CAS_SLIGHTNINGBOLT,NOTLIGHTNINGBOLT,"Lightning Bolt")
NOTLIGHTNINGBOLT:
  // COSpell.CAS!NOTLIGHTNINGBOLT!
  CO_GATE(CAS_SCHAINLIGHTNING,NOTCHAINLIGHTNING,"Chain Lightning")
NOTCHAINLIGHTNING:
  // COSpell.CAS!NOTCHAINLIGHTNING!
  CO_GATE(CAS_SWARPLIGHTNING,NOTWARPLIGHTNING,"Warp Lightning")
NOTWARPLIGHTNING:
  // COSpell.CAS!NOTWARPLIGHTNING!
  CO_GATE(CAS_SCORROSIVEBLAST,NOTCORROSIVEBLAST,"Corrosive Blast")
NOTCORROSIVEBLAST:
  // COSpell.CAS!NOTCORROSIVEBLAST!
  CO_GATE(CAS_SREDBOTTON,SELFPRESERVE,"self-destruction")
SELFPRESERVE:
  // COSpell.CAS!SELFPRESERVE!
  CO_GATE(CAS_STACTICALRETREAT,RETREATISCOWARD,"Tactical Retreat")
RETREATISCOWARD:
  // COSpell.CAS!RETREATISCOWARD!
  CO_GATE(CAS_STACTICALRECALL,NORECALL,"Tactical Recall")
NORECALL:
  // COSpell.CAS!NORECALL!
  if(IF_TRUE(script_AND(script_ne(SP,N(CAS_SRAISEDEAD)),script_ne(SP,N(CAS_SANIMATEDEAD)))))
    goto NOABILITYRECHECK;
  HALT("CoSpell_CAS: Raise Dead or Animate Dead reached COSpell.CAS, which their cast does not "
    "run.");
NOABILITYRECHECK:
  // COSpell.CAS!NOABILITYRECHECK!
ENDOFCOSPELL:
  // COSpell.CAS!ENDOFCOSPELL!
  return refused;
}
#undef CO_GATE
#undef CO_UNPORTED

// `SpellMysticSurge.CAS`, which `CombatSpellEffect` runs after Mystic Surge's store
// (`RunScript(MysticSurgeScript, True)`, $005CA001) with TU the unit the cast targets; its stores
// name Mystic Surge. Its draw loop (`SpellMysticSurge.CAS~"LOOP {"` to
// `SpellMysticSurge.CAS~"} ENDLP (RND(100)>=77);"`) is not modelled: every draw is taken to write
// nothing (CLAUDE.md, *Deliberate deviations*: modern Mystic Surge's random draws are not
// modelled). Its deterministic tail runs: base Transmute Equipment on a unit whose base layer holds
// Adamantium and Orihalcon; the block of the owner's Doom Mastery, the three Chaos Channels
// outcomes, does not, its test taken as false (CLAUDE.md, *Rulings*: Doom Mastery is absent).
static void SpellMysticSurge_CAS(CasterEngineState *g,int64_t TU){
  ROUTINE();
  // SpellMysticSurge.CAS~"IF GETENCHANTMENTFLAG(TU,EncAdamant,ABase)": the three operands group to
  // the right.
  if(IF_TRUE(script_AND(N(script_GETENCHANTMENTFLAG(g,TU,CAS_ENCADAMANT,CAS_ABASE)),
       script_AND(N(script_GETENCHANTMENTFLAG(g,TU,CAS_ENCORIHALCON,CAS_ABASE)),
         script_eq(N(script_GETENCHANTMENTFLAG(g,TU,CAS_ENCTRANSMUTEEQUIPMENT,CAS_ABASE)),N(0))))))
    Run_SETENCHANTMENTFLAG(g,TU,CAS_ENCTRANSMUTEEQUIPMENT,CAS_ABASE,1,CAUSE_MYSTIC_SURGE);
  // SpellMysticSurge.CAS~"IF (HASGLOBAL( (GETSTAT(TU,SOwner,0)) ,GEDoomMastery)>0)": taken as
  // false.
}

// The refusal of a Buried control where `SpellCracksCall.CAS`'s draw buries no unit of the unit's
// defense, below 1; Calculator/caster_prepare.js explains it (CASTER_REQUEST_REFUSALS).
#define SITE_BURY_NO_DEFENSE 0xCA50000Eu

// `SpellCracksCall.CAS`, whole, which `CombatSpellEffect`'s Cracks Call arm runs with U the unit on
// the target square ($005CB75D, $005CB76B), for a Buried control's cast (CLAUDE.md, *Rulings*: the
// Warlord Buried control). `cause` is the request's. Returns 0 where it buried the unit, else the
// refusal of the test that left the unit unburied.
// - `RANDOMA` is taken as drawn below `BURIED` (the Ruling): `RND(101)` is 0..100
//   (F929.evidence.md T1), so its face is 0, the face below `BURIED` wherever any is.
// - Every `DEALCOMBATDAMAGE` is taken as not executed: the cast's damage is part of the card's
//   Damage Taken (the Ruling). `RANDOMB`, `RANDOMC` and `RANDOMD`, the buried-damage test
//   `SpellCracksCall.CAS~"IF (GETENCHANTMENTFLAG(U,EncBuried,ACURR)=0) THEN"`, which reads the
//   calculated record before the burial (F950.evidence.md, *Findings*), and the `SPELLSTATE` tests
//   of Magitek Magical Physics only choose among those statements, and store nothing; so do the
//   head's `OWNER` and `CASTER`, which only those tests read.
static uint32_t SpellCracksCall_CAS(CasterEngineState *g,int64_t U,int32_t cause){
  ROUTINE();
  // SpellCracksCall.CAS~"RANDOMA=RND(101);"
  const ScriptNum RANDOMA=N(0);
  // SpellCracksCall.CAS~"IF (GETSTAT(U,AMERGING,ACURR))", with its two `%OR` lines; `ACURR` is 0,
  // the calculated record (F926.evidence.md).
  if(IF_TRUE(script_OR(GS(U,CAS_AMERGING,0),
       script_OR(GS(U,CAS_AFLYING,0),GS(U,CAS_ANONCORPOREAL,0)))))
    return SITE_BURY_SKIPPED;                                   // GOTO "END"
  // SpellCracksCall.CAS~"BURIED=(4*(GETSTAT(U,SDEFENSE,ACURR)));": the cap after it,
  // `:IF (BURIED>75) THEN { BURIED=75 }:`, is a comment.
  const ScriptNum BURIED=script_mul(N(4),GS(U,CAS_SDEFENSE,0));
  // SpellCracksCall.CAS~"IF (RANDOMA<BURIED) THEN"
  if(!IF_TRUE(script_lt(RANDOMA,BURIED)))return SITE_BURY_NO_DEFENSE;
  // SpellCracksCall.CAS~"SETCOMBATENCHANTMENTFLAG(U,EncBuried,ABase,1);"
  Run_SETCOMBATENCHANTMENTFLAG(g,U,CAS_ENCBURIED,CAS_ABASE,1,cause);
  return 0;
}

#undef LOWER_BY
#undef RAISE_BY
#undef RAISE
#undef SETSTAT
#undef GS
#undef IF_TRUE
#undef ARG
#undef N

