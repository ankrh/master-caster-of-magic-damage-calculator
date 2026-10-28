// Preparation: one card's unit, from the engine state the translation states
// (native/caster/translate.c) through the routines that create it. A card's own `UNITS.INI`
// section is first loaded into its row by `@Init@LoadUnitsINI` (native/caster/init.c). A unit the
// stated city built is made by `Newunitfromcity(1, type, False)`, which runs the city's
// `CreateUnit` script; any other by `NewUnit(type, owner, plane, x, y)`. A Werewolves card's unit
// is then converted by `SpellEffect`'s Lycanthropy arm. The card's experience is then the unit's,
// and its level `UnitEXPToLevel`'s of it (CLAUDE.md, *Rulings*: the stored level).
// Part of the Caster engine module; included by native/caster/engine.c, not compiled alone.

// The square a unit no city built is created on (Calculator/caster_translate.js, conventions).
#define UNCITIED_PLANE 1
#define UNCITIED_X 10
#define UNCITIED_Y 10

__attribute__((export_name("native_prepare_unit")))
void native_prepare_unit(int32_t traced){
  trace_begin(traced);
  CasterEngineState *g=&prep_state;
  const CasterPreparation *in=&prep_input;
  engine_state_new(g,in);
  if(in->section)LoadUnitsINI(g,in->type,&in->units_ini);
  if(in->city)Newunitfromcity(g,1,in->type,0);
  else NewUnit(g,in->type,in->card,UNCITIED_PLANE,UNCITIED_X,UNCITIED_Y);
  int64_t u=g->GD.Maxunits;
  if(in->werewolf){
    // `@Spells@SpellEffect`'s Lycanthropy arm, `sp = $AD` ($005C505F..$005C5085), on the unit as
    // its target: `WereWolfEffect` ($005C506F), `RecalculateUnit` ($005C507B), then the common
    // tail ($005C84B5), whose script hook runs CoM2's `OLSpell.CAS`, which holds no statement.
    // The tail after the hook ($005C8571..$005C8A0B, F250.2.truesight-continuation and
    // F273.1f: the cost-threshold arms, then `Checkfordrowning`'s recalculation and drowning
    // test, `RefreshUnitsOnMapStatus`, `Recalculatevisibility` and `ResetAllCityData`) is not
    // ported.
    WereWolfEffect(g,u);
    RecalculateUnit(g,u);
    NOT_PORTED("@Spells@SpellEffect's common tail after the script hook ($005C8571..$005C8A0B)");
  }
  Rec_BaseUnits *b=base_unit(g,u);
  PUT_STATED(b,experience,in->experience,CAUSE_CARD,CARD_SOURCE(in->card,"Level"));
  UnitEXPToLevel(g,u);
  trace_end();
}
