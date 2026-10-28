// Preparation: one card's unit, from the engine state the translation states
// (native/caster/translate.c) through the routines that create it. A unit the stated city built
// is made by `Newunitfromcity(1, type, False)`, which runs the city's `CreateUnit` script; any
// other by `NewUnit(type, owner, plane, x, y)`. The card's experience is then the unit's, and its
// level `UnitEXPToLevel`'s of it (CLAUDE.md, *Rulings*: the stored level).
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
  if(in->city)Newunitfromcity(g,1,in->type,0);
  else NewUnit(g,in->type,in->card,UNCITIED_PLANE,UNCITIED_X,UNCITIED_Y);
  int64_t u=g->GD.Maxunits;
  Rec_BaseUnits *b=base_unit(g,u);
  PUT_STATED(b,experience,in->experience,CAUSE_CARD,CARD_SOURCE(in->card,"Level"));
  UnitEXPToLevel(g,u);
  trace_end();
}
