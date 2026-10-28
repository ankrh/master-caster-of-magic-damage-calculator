// The Caster step driver of the solver core (native/solver_core/), included after it: the start of
// a run. The card sink (native/solver_core/card.c) is not part of the Caster module.
// Part of the engine module; included by native/caster/engine.c, not compiled alone.

// The Caster start of a run (frontier_start). A card run halts: the module has no card sink.
static void frontier_engine_start(int card_run){
  if(card_run)NOT_PORTED("the Caster module's card sink");
}
