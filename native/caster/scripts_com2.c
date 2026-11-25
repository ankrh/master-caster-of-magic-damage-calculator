// The CoM2 scripts the ported routines run, each ported by hand into one function per script
// label (a script with no label is one function), calling the interpreter's arms (scripts.c):
// `CreateUnit.CAS`, which `Newunitfromcity` runs (F854.1.evidence.md), and
// `SpellMysticSurge.CAS` and `SpellCracksCall.CAS`, which `CombatSpellEffect` runs. A condition
// reads as F854.3b and F854.3d read it: integer comparison, `%AND` and `%OR` evaluating both
// operands, and `IF` taking its block when the condition is true; every operand reads memory
// only, so the order of evaluation changes no truth value (F854.3c.evidence.md, *Findings*). The constants are CoM2's MASTER.CAS's
// (CASTER_NATIVE_SCRIPT_CONSTANTS, Calculator/caster_abi.js). The other scripts the shared routines
// call are CoM2's as each function below states.
// Part of the Caster engine module; included by native/caster/engine.c for BUILD COM2.

// `Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS`, whole, with C the city that
// built the unit and U the unit (`Newunitfromcity`'s SetScriptNumVar, $0059712F, $0059714A).
static void CreateUnit_CAS(CasterEngineState *g,int64_t C,int64_t U){
  ROUTINE();
  // Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"W=CITYOWNER(C);"
  // Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"RACE=CITYRACE(C);"
  int64_t W=script_CITYOWNER(g,C);
  int64_t RACE=script_CITYRACE(g,C);
  // Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"IF RETORT(W,ALCHEMY) THEN {"
  if(script_RETORT(g,W,CAS_ALCHEMY)){
    if(RACE!=CAS_RCBARBARIAN)
      Run_SETENCHANTMENTFLAG(g,U,CAS_ENCMAGIC,CAS_ABASE,1,CAUSE_CITY_PRODUCTION);
  }
  // Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"IF (CITYENCHANT(C,CEPhilStone)>-1)"
  // Both operands of `%OR` and of `%AND` are evaluated.
  int philosophers_stone=script_CITYENCHANT(g,C,CAS_CEPHILSTONE)>-1;
  int no_evil_presence=script_CITYENCHANT(g,C,CAS_CEEVILPRESENCE)==-1;
  int alchemists_guild=script_ISBUILT(g,C,CAS_BALCHEMISTGUILD)!=0;
  if(philosophers_stone||(no_evil_presence&&alchemists_guild)){
    Run_SETENCHANTMENTFLAG(g,U,CAS_ENCMAGIC,CAS_ABASE,1,CAUSE_CITY_PRODUCTION);
    if(script_OREINRANGE(g,C,CAS_OREMITHRIL)>0)
      Run_SETENCHANTMENTFLAG(g,U,CAS_ENCMITHRIL,CAS_ABASE,1,CAUSE_CITY_PRODUCTION);
    if(script_OREINRANGE(g,C,CAS_OREADAMANTIUM)>0)
      Run_SETENCHANTMENTFLAG(g,U,CAS_ENCADAMANT,CAS_ABASE,1,CAUSE_CITY_PRODUCTION);
    if(script_OREINRANGE(g,C,CAS_OREORIHALCON)>0)
      Run_SETENCHANTMENTFLAG(g,U,CAS_ENCORIHALCON,CAS_ABASE,1,CAUSE_CITY_PRODUCTION);
  }
  // Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"IF HASGLOBAL(W,GEDoomMastery) THEN { APPLYCHAOSCHANNEL U;}"
  if(script_HASGLOBAL(g,W,CAS_GEDOOMMASTERY))Run_APPLYCHAOSCHANNEL(g,U);
  // Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"IF CITYENCHANT(C,CEAltarofBattle)>-1 THEN {"
  // It stands inside the Evil Presence test before it.
  if(script_CITYENCHANT(g,C,CAS_CEEVILPRESENCE)==-1){
    if(script_CITYENCHANT(g,C,CAS_CEALTAROFBATTLE)>-1)
      Run_SETSTAT(g,U,CAS_ALEVEL,CAS_ABASE,4,0,CAUSE_CITY_PRODUCTION);
    else if(script_ISBUILT(g,C,CAS_BWARCOLLEGE))
      Run_SETSTAT(g,U,CAS_ALEVEL,CAS_ABASE,3,0,CAUSE_CITY_PRODUCTION);
    else if(script_ISBUILT(g,C,CAS_BBARRACKS))
      Run_SETSTAT(g,U,CAS_ALEVEL,CAS_ABASE,2,0,CAUSE_CITY_PRODUCTION);
  }
}

// `Reference docs/Script source/CoM2 1.05.11 base/SpellMysticSurge.CAS`, whole, with TU the target
// unit (`CombatSpellEffect`'s SetScriptNumVar, $005C9FF3).
static void SpellMysticSurge_CAS(CasterEngineState *g,int64_t TU){
  ROUTINE();
  // Reference docs/Script source/CoM2 1.05.11 base/SpellMysticSurge.CAS~"LOOP {"
  // The loop's random draws are not modelled: every draw is taken to write nothing (CLAUDE.md,
  // *Deliberate deviations*: modern Mystic Surge's random draws are not modelled).
  // Reference docs/Script source/CoM2 1.05.11 base/SpellMysticSurge.CAS~"SETCOMBATENCHANTMENTFLAG TU,EncNoHeal,ABase,1;"
  Run_SETCOMBATENCHANTMENTFLAG(g,TU,CAS_ENCNOHEAL,CAS_ABASE,1,CAUSE_MYSTIC_SURGE);
}

// The refusal of a Buried control where `SpellCracksCall.CAS` deals its unit damage in place of the
// burial, on a unit neither a hero nor base Fantastic; Calculator/caster_prepare.js explains it
// (CASTER_REQUEST_REFUSALS).
#define SITE_BURY_NOT_HERO_OR_FANTASTIC 0xCA50000Fu

// `Reference docs/Script source/CoM2 1.05.11 base/SpellCracksCall.CAS`, whole, with U the unit on
// the target square (`CombatSpellEffect`'s SetScriptNumVar, $005CB75D). Its `RND(100)<25` is taken
// as drawn below 25, and its `DEALCOMBATDAMAGE`s as not executed: the cast's damage is part of the
// card's Damage Taken (CLAUDE.md, *Rulings*: the CoM2 Buried control). `cause` is the request's.
// Returns 0 where it buried the unit, else the refusal of the test that left the unit unburied.
static uint32_t SpellCracksCall_CAS(CasterEngineState *g,int64_t U,int32_t cause){
  ROUTINE();
  // Reference docs/Script source/CoM2 1.05.11 base/SpellCracksCall.CAS~"IF (%N GETSTAT(U,AMERGING,ACURR))"
  // `%N` negates its operand. `ACURR` is 0, the calculated record:
  // Reference docs/Script source/CoM2 1.05.11 base/MASTER.CAS~"ACurr=0;"
  int not_merging=!script_GETSTAT(g,U,CAS_AMERGING,0);
  int not_flying=!script_GETSTAT(g,U,CAS_AFLYING,0);
  int not_noncorporeal=!script_GETSTAT(g,U,CAS_ANONCORPOREAL,0);
  if(!(not_merging&&not_flying&&not_noncorporeal))return SITE_BURY_SKIPPED;
  // Reference docs/Script source/CoM2 1.05.11 base/SpellCracksCall.CAS~"IF RND(100)<25 THEN {"
  // Reference docs/Script source/CoM2 1.05.11 base/SpellCracksCall.CAS~"IF ISHERO(U) %OR BASEFANTASTIC(U) THEN {"
  int hero=script_ISHERO(g,U)!=0;
  int base_fantastic=script_BASEFANTASTIC(g,U)!=0;
  if(!(hero||base_fantastic)){
    // Reference docs/Script source/CoM2 1.05.11 base/SpellCracksCall.CAS~"DEALCOMBATDAMAGE U,0,0,200;"
    return SITE_BURY_NOT_HERO_OR_FANTASTIC;
  }
  // Reference docs/Script source/CoM2 1.05.11 base/SpellCracksCall.CAS~"DEALCOMBATDAMAGE U,0,0,21;"
  // Reference docs/Script source/CoM2 1.05.11 base/SpellCracksCall.CAS~"SETCOMBATENCHANTMENTFLAG U, EncBuried, ABase, 1;"
  Run_SETCOMBATENCHANTMENTFLAG(g,U,CAS_ENCBURIED,CAS_ABASE,1,cause);
  return 0;
}

// `UnitCalcPre.CAS` and `UnitCalc.CAS`, which `RecalculateUnits` runs only under
// `UnitRecalculateScriptEnabled` ($0059A00A), which CoM2's `MODDING.INI` leaves 0 (VAR_
// UNITRECALCULATESCRIPTENABLED).
static void UnitCalcPre_CAS(CasterEngineState *g,int64_t U){
  (void)g;(void)U;
  NOT_PORTED("CoM2's UnitCalcPre.CAS");
}
static void UnitCalc_CAS(CasterEngineState *g,int64_t U){
  (void)g;(void)U;
  NOT_PORTED("CoM2's UnitCalc.CAS");
}

// `EnterCombat.CAS` (`CombatInitialize`, $00594FD8), `CombatEndTurn.CAS` (`CombatEndTurn`,
// $005BBABF), `CoSpell.CAS` (`CombatSpellEffect`'s script bridge, $005C9A21) and `OLSpell.CAS`
// (`SpellEffect`'s common tail, $005C856C): CoM2's hold no statement.
static void EnterCombat_CAS(CasterEngineState *g){(void)g;}
static void CombatEndTurn_CAS(CasterEngineState *g,int64_t ACTIVEPLAYER){(void)g;(void)ACTIVEPLAYER;}
static uint32_t CoSpell_CAS(CasterEngineState *g,int64_t SP,int64_t MAINCASTER,int32_t cause){
  (void)g;(void)SP;(void)MAINCASTER;(void)cause;
  return 0;
}
static void OLSpell_CAS(CasterEngineState *g,int64_t SP,int64_t W,int32_t cause){
  (void)g;(void)SP;(void)W;(void)cause;
}
