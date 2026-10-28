// --- The causes of the Caster engine port's record writes ---
//
// Every write the Caster module's recorder makes (native/common/record_store.c) states its cause,
// read off the branch the write stands in; this is the one list of them. tools/build_native.js
// declares each to C as CAUSE_<KEY> (the key in upper snake case), numbered from 1 in the list's
// order (CASTER_NATIVE_WRITE_CAUSES, `caster_abi.js`). The kinds are the DOS list's
// (`dos_write_causes.js`): `reset`, `recompute`, `change` and `stated`.
'use strict';

const CASTER_WRITE_CAUSES = Object.freeze([
  // `@Init@LoadUnitsINI`'s stores of a template row from its `UNITS.INI` section.
  { key: 'unitsIni', kind: 'reset', label: 'UNITS.INI' },
  // `NewUnit`'s copy of the unit's template (`$005968CC`) and its stores of the new unit's owner,
  // plane, square and type.
  { key: 'unitTemplate', kind: 'reset', label: 'Unit template' },
  { key: 'unitCreation', kind: 'reset', label: 'Unit creation' },
  // `UnitEXPToLevel`'s level from experience.
  { key: 'unitLevel', kind: 'recompute', label: 'Experience level' },
  // `WereWolfEffect`'s conversion of the unit into the Werewolves template's, and
  // `RemoveNormalUniteffects`'s clears inside it.
  { key: 'lycanthropy', kind: 'change', label: 'Lycanthropy' },
  // `Newunitfromcity`'s rally-point stores, and the writes of the city's `CreateUnit` script.
  { key: 'rallyPoint', kind: 'reset', label: 'City rally point' },
  { key: 'cityProduction', kind: 'change', label: 'Built in a city' },
  // `RecalculateUnits`' region a: its clear of the combat sight flags, its copy of the persistent
  // record into the calculated one, the enchantment merge, and the stores of its own rules.
  { key: 'sightReset', kind: 'reset', label: 'Combat sight of Invisible units' },
  { key: 'persistentUnit', kind: 'reset', label: 'Persistent unit record' },
  { key: 'enchantmentSources', kind: 'recompute', label: 'Enchantments from every source' },
  { key: 'confusionEnded', kind: 'reset', label: 'No Confusion' },
  { key: 'golemResistElements', kind: 'change', label: 'Golem: Resist Elements' },
  { key: 'pandoraBoxRefill', kind: 'reset', label: "Pandora's Box budget refill" },
  { key: 'chaosChannelsBreath', kind: 'change', label: 'Chaos Channels: Fire Breath' },
  { key: 'combatSummoned', kind: 'change', label: 'Combat summoned' },
  // `ApplyLevelBonus`' and `SetMaxMp`'s level-table additions, and `ApplyMagicWeapons`' magic
  // weapon and its material.
  { key: 'levelBonus', kind: 'change', label: 'Experience level bonus' },
  { key: 'magicWeapon', kind: 'change', label: 'Magic weapon' },
  { key: 'weaponMaterial', kind: 'change', label: 'Weapon material' },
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
