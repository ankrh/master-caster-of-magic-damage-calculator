// --- The causes of the Caster engine port's record writes ---
//
// Every write the Caster module's recorder makes (native/common/record_store.c) states its cause,
// read off the branch the write stands in; this is the one list of them. tools/build_native.js
// declares each to C as CAUSE_<KEY> (the key in upper snake case), numbered from 1 in the list's
// order (CASTER_NATIVE_WRITE_CAUSES, `caster_abi.js`). The kinds are the DOS list's
// (`dos_write_causes.js`): `reset`, `recompute`, `change` and `stated`.
'use strict';

const CASTER_WRITE_CAUSES = Object.freeze([
  // `NewUnit`'s copy of the unit's template (`$005968CC`) and its stores of the new unit's owner,
  // plane, square and type.
  { key: 'unitTemplate', kind: 'reset', label: 'Unit template' },
  { key: 'unitCreation', kind: 'reset', label: 'Unit creation' },
  // `UnitEXPToLevel`'s level from experience.
  { key: 'unitLevel', kind: 'recompute', label: 'Experience level' },
  // `Newunitfromcity`'s rally-point stores, and the writes of the city's `CreateUnit` script.
  { key: 'rallyPoint', kind: 'reset', label: 'City rally point' },
  { key: 'cityProduction', kind: 'change', label: 'Built in a city' },
  // Translation-stated values.
  { key: 'card', kind: 'stated', label: 'Card' },
  { key: 'globals', kind: 'stated', label: 'Globals' },
  { key: 'convention', kind: 'stated', label: 'Convention' },
  { key: 'ruling', kind: 'stated', label: 'Ruling' },
].map(cause => Object.freeze(cause)));

// The C name of the cause `key`: its key in upper snake case.
function casterWriteCauseName(key) {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
}
