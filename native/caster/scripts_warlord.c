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
#define SETSTAT(u,sel,layer,x,cause) Run_SETSTAT(g,(u),(sel),(layer),ARG(x),(cause))
// `SETSTAT(U, sel, 0, GetStat(U, sel, 0) + d)`, the calculated record's field raised by d.
#define RAISE(sel,d,cause) SETSTAT(U,(sel),0,script_add(GS(U,(sel),0),N(d)),(cause))

// `UnitCalcPre.CAS`, which `RecalculateUnits` runs for each unit U under
// `UnitRecalculateScriptEnabled` ($0059A00A, $0059A027), which Warlord's `MODDING.INI` sets
// (VAR_UNITRECALCULATESCRIPTENABLED). Ported: its non-hero path, from the head to
// `UnitCalcPre.CAS!NOCHAOSEMBRACE!` in combat and to `UnitCalcPre.CAS!NOTCOMBAT!` outside it. The
// hero part, which `UnitCalcPre.CAS!NOVAMPIRISM!` enters for a hero, halts NOT_PORTED; the combat
// part from `UnitCalcPre.CAS!NOCHAOSEMBRACE!` and the overland part from
// `UnitCalcPre.CAS!NOTCOMBAT!` are not ported. Each label is a C label of the same name, the
// target of the script's `GOTO`s.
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
  (void)C;(void)OLT;(void)LT;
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
  (void)OVERX;(void)OVERY;(void)PLANE;(void)CT;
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
  (void)HEROINCOMBAT;(void)ELEMENTALMASTERBONUS;(void)IRRESISTIBLECHARGE;(void)LUCKYSTAR;
  // The unit's theoretical level: Heroism's floor of 4, then the Warlord retort and Crusade.
  ScriptNum THEORECTICALLEVEL=GS(u,CAS_ALEVEL,0);
  if(IF_TRUE(script_AND(script_gt(N(script_GETENCHANTMENTFLAG(g,u,CAS_ENCHEROISM,0)),N(0)),
                        script_lt(THEORECTICALLEVEL,N(4)))))
    THEORECTICALLEVEL=N(4);
  if(IF_TRUE(script_gt(N(script_RETORT(g,ARG(W),CAS_WARLORD)),N(0))))
    THEORECTICALLEVEL=script_add(THEORECTICALLEVEL,N(1));
  if(IF_TRUE(script_gt(N(script_HASGLOBAL(g,ARG(W),CAS_GECRUSADE)),N(0))))
    THEORECTICALLEVEL=script_add(THEORECTICALLEVEL,N(1));
  (void)THEORECTICALLEVEL;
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
  }
NOCHAOSEMBRACE:
  // UnitCalcPre.CAS!NOCHAOSEMBRACE! onward: not ported (F465.a.2).
  return;
NOTCOMBAT:
  // UnitCalcPre.CAS!NOTCOMBAT! onward: not ported (F465.a.2).
  return;
}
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
