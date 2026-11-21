// The Warlord 1.5.12.9 scripts the shared routines run (`Reference docs/Script source/Warlord
// 1.5.12.9/`), each to be ported by hand into one function per script label, calling the
// interpreter's arms (scripts.c). A script on a bare card's preparation is an empty function until
// its labels are ported: its effects are missing, so no Warlord preparation is published
// (CASTER_SUPPORT_TABLES, Calculator/caster_translate.js). A script only a request or a city build
// reaches halts NOT_PORTED.
// Part of the Caster engine module; included by native/caster/engine.c for BUILD WARLORD.

// `UnitCalcPre.CAS` and `UnitCalc.CAS`, which `RecalculateUnits` runs with U the unit under
// `UnitRecalculateScriptEnabled`, which Warlord's `MODDING.INI` sets (VAR_
// UNITRECALCULATESCRIPTENABLED): not ported.
static void UnitCalcPre_CAS(CasterEngineState *g,int64_t U){(void)g;(void)U;}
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
