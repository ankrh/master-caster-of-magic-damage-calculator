// The Warlord 1.5.12.9 scripts the shared routines run (`Reference docs/Script source/Warlord
// 1.5.12.9/`), each ported by hand into C control flow (scripts.c), calling the interpreter's
// arms. A script on a bare card's preparation is ported only in part, or is an empty function
// until its labels are ported: its effects are missing, so no Warlord preparation is published
// (CASTER_SUPPORT_TABLES, Calculator/caster_translate.js). A script only a request or a city build
// reaches halts NOT_PORTED.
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
  ScriptNum NMAX=N(script_NOFUNITSONTILE(g,ARG(P),ARG(OX),ARG(OY)));
  ScriptNum LT=N(script_GETTERRAIN(g,script_COMBATX(g),script_COMBATY(g),script_COMBATP(g)));
  // Outside combat `COMBATP()`, `COMBATX()` and `COMBATY()` are 0 (F928 T6), and NOFUNITSONTILE
  // reads `PlayerOn[2, 0, 0]` (F928, *Findings*), which the engine state does not hold. No read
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
  // Spirit Link: the unit is not Fantastic, and its base overland flag is cleared in combat or
  // outside its owner's turn, and set otherwise.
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
  const ScriptNum CT=N(script_GETTERRAIN(g,ARG(CBX),ARG(CBY),0));
  (void)OVERX;(void)OVERY;(void)PLANE;
  // The units of the owner on the combat tile: its heroes, their Elemental Master and
  // Irresistible Charge, and its units with Lucky Star.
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
  // Crusher; a blackpowder unit +2 ranged and twice its Fire Breath.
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
  // Uphill Battle: in a combat of player 0's, a unit of another player gains +10% To Hit and To
  // Defend and +1 resistance.
  if(IF_TRUE(script_eq(N(script_SCORINGOPTION(g,CAS_SUPHILLBATTLE)),N(0))))goto NOTUPHILL;
  if(IF_TRUE(script_AND(script_OR(script_eq(A,N(0)),script_eq(D,N(0))),
                        script_gt(GS(u,CAS_SOWNER,0),N(0))))){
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
  // under Eternal Night, else +1 under Darkness.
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
  // regeneration +1, or 1 where it has none.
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
  // Immunity where it has one; with Hillfort: +3 defense and Missile Immunity.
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
  // cleared.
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
#undef LOWER_BY
#undef RAISE_BY
#undef RAISE
#undef SETSTAT
#undef GS
#undef IF_TRUE
#undef ARG
#undef N

// `UnitCalc.CAS`, which `RecalculateUnits` runs with U the unit after its compiled recalculation
// ($005A65D7): not ported.
static void UnitCalc_CAS(CasterEngineState *g,int64_t U){(void)g;(void)U;}

// `EnterCombat.CAS` (`CombatInitialize`, $00594FD8) and `CombatEndTurn.CAS` (`CombatEndTurn`,
// $005BBABF), with ACTIVEPLAYER the player whose turn starts: not ported.
static void EnterCombat_CAS(CasterEngineState *g){(void)g;}
static void CombatEndTurn_CAS(CasterEngineState *g,int64_t ACTIVEPLAYER){(void)g;(void)ACTIVEPLAYER;}

// `CoSpell.CAS`, `OLSpell.CAS`, `CreateUnit.CAS` and `SpellMysticSurge.CAS`, which only a request
// or a city build reaches.
static void CoSpell_CAS(CasterEngineState *g){
  (void)g;
  NOT_PORTED("Warlord's CoSpell.CAS");
}
static void OLSpell_CAS(CasterEngineState *g){
  (void)g;
  NOT_PORTED("Warlord's OLSpell.CAS");
}
static void CreateUnit_CAS(CasterEngineState *g,int64_t C,int64_t U){
  (void)g;(void)C;(void)U;
  NOT_PORTED("Warlord's CreateUnit.CAS");
}
static void SpellMysticSurge_CAS(CasterEngineState *g,int64_t TU){
  (void)g;(void)TU;
  NOT_PORTED("Warlord's SpellMysticSurge.CAS");
}
