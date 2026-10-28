// One card's preparation in the Caster module, and the engine state it leaves.
'use strict';

// The bytes of the preparation input `source` (CasterPreparation's members by name).
function casterNativePreparationBytes(source) {
  const view = new DataView(new ArrayBuffer(CASTER_NATIVE_PREPARATION.size));
  nativePack(CASTER_NATIVE_PREPARATION, source, view, 0);
  return new Uint8Array(view.buffer);
}

// The engine state `wasm`'s last preparation left (CasterEngineState, at native_prep_state), each
// member as nativeReadStruct reads it, the stated tiles only (tile_count).
function casterNativeEngineState(wasm) {
  const state = nativeReadStruct(new DataView(wasm.memory.buffer), wasm.native_prep_state(),
    CASTER_NATIVE_ENGINE_STATE);
  return { ...state, Map: state.Map.slice(0, state.tile_count),
    TileCityCount: state.TileCityCount.slice(0, state.tile_count) };
}

// The module run of the preparation input `source` of `version`, traced or not: the engine state
// it leaves (casterNativeEngineState) and, traced, its log and terms (nativeLog). A halt throws
// its error (nativeCall); the engine state it leaves is then still `wasm`'s, which `onHalt`, where
// given, receives before the error is thrown; a halted run leaves no log.
function casterNativeRun(source, version, { trace = false, onHalt = null } = {}) {
  const wasm = nativeEngineRoutines(version);
  const bytes = casterNativePreparationBytes(source);
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
  try {
    nativeCall(wasm, 'native_prepare_unit', [trace ? 1 : 0]);
  } catch (error) {
    if (onHalt) onHalt(casterNativeEngineState(wasm));
    throw error;
  }
  return { state: casterNativeEngineState(wasm), ...(trace ? nativeLog(wasm) : {}) };
}

// One card's unit, prepared, or why not (`supported`, `unsupported`, `invalid`), for the card
// `state` on `side` under `context` (casterCreatePreparationContext).
function casterPrepareUnit(state, side, context, options = {}) {
  const input = casterPreparationInput(state, side, context);
  if (!input.supported) {
    return { supported: false, side, context, unsupported: input.unsupported, invalid: [] };
  }
  const run = casterNativeRun(input.source, context.globals.version, { trace: !!options.trace });
  return { supported: true, side, context, unsupported: [], invalid: [], ...run };
}

// Both cards' units, prepared (casterPrepareUnit), under the context the globals state.
function casterPrepareCards(stateA, stateB, globals, options = {}) {
  const context = casterCreatePreparationContext(stateA, stateB, globals);
  return { a: casterPrepareUnit(stateA, 'a', context, options),
    b: casterPrepareUnit(stateB, 'b', context, options) };
}
