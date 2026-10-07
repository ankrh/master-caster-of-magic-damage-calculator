// Card and matrix number controls offer the same integer-range rule. Empty text, fractions
// and values outside the stated range are refused, never rounded or clamped.
function numberControlEntry(range, text) {
  if (!Number.isInteger(range.min) || !Number.isInteger(range.max)) {
    throw new Error('Number control states no integer min and max.');
  }
  if (typeof text !== 'string' && typeof text !== 'number') return null;
  const trimmed = String(text).trim();
  const value = trimmed === '' ? NaN : Number(trimmed);
  return Number.isInteger(value) && value >= range.min && value <= range.max ? value : null;
}

// --- Card state ---
//
// The card state is a plain object holding **what the controls hold**: one entry per control,
// keyed by the def's `uiKey`, with both engine families' fields present and nothing merged.
// `collectCardState` (`ui_card.js`) is the only place the DOM is read; everything in this file is
// pure and `data-scope="core"`, so a card state built without the page is the same object the
// page builds. The translation of a card state into engine state is the engine port's
// (`dos_translate.js`).
//
// Version is not part of the state. It arrives with `globals`, so the same state is read under
// whichever version is asked for and the gating pass can take it as a parameter.
//
// The file holds the unit identity a card states, the version-gating pass, and the roster
// record's statement of a card (`applyRosterUnit`) — one per section, all of them state
// transforms the page routes its own writes through rather than restating beside them.

// The enchantments whose control sits on one side's panel but whose effect the opposing side
// reads. They travel in `globals.perSide`, keyed by the side that owns them.
const CROSS_SIDE_ENCHANTMENT_KEYS = ['eternalNight', 'eyeOfHeaven'];

// The battlefield-wide fields every globals object states.
const REQUIRED_GLOBAL_FIELDS = [
  'version', 'nodeAura', 'wallOfFire', 'trueLight', 'darkness', 'chaosSurge', 'chaosSurgeHeld',
  'rangedCheck', 'rangedDist', 'warpReality', 'chaosConjunction', 'hurricane', 'poxHost',
  'blazingEyes', 'cityWalls', 'wallOfDarkness', 'strategicDefender', 'realmWard', 'spellWard',
  'heavenlyLight', 'cloudOfShadow',
];

// The card's own scalar controls. `toBlkMod` is the modern record's To Block: a DOS unit type has
// none, and the gating pass states it 0 on a DOS version (`applyVersionGating`).
const REQUIRED_CARD_STATE_FIELDS = [
  'level', 'weapon', 'armor', 'figs', 'atk', 'rtb', 'def', 'res', 'hp', 'dmg',
  'toBlkMod', 'cityPosition',
];

// The two To-Hit records, one per engine family. The card states its version's and only that one.
// A DOS unit type has one To_Hit, which serves every attack (UC:2308).
const MODERN_TO_HIT_FIELDS = ['hitChance', 'hitMelee', 'hitRanged', 'hitThrown', 'hitBreath'];
const DOS_TO_HIT_FIELDS = ['toHitMod'];

// The `uiKey` under which a def's control state is stored. One entry per control: an ability and
// its enchantment twin are distinct controls with distinct saved state.
function cardStateAbilityUiKey(def) {
  return def.uiKey || def.key;
}

// The defs the cross-side enchantments name. Resolved through `abilityUiDefs` rather than by
// spelling the control ids, so the enchantment list stays the single home for what each control
// is called.
function crossSideEnchantmentDefs() {
  const wanted = new Set(CROSS_SIDE_ENCHANTMENT_KEYS);
  const found = abilityUiDefs().filter(def => def.source === 'enchantment' && wanted.has(def.key));
  if (found.length !== CROSS_SIDE_ENCHANTMENT_KEYS.length) {
    throw new Error('crossSideEnchantmentDefs: the enchantment defs name '
      + found.map(def => def.key).join(', ') + ' but the cross-side list names '
      + CROSS_SIDE_ENCHANTMENT_KEYS.join(', ') + '.');
  }
  return found;
}

// --- Unit identity ---
//
// What a card states about which unit it is: the roster template and hero-type ids where a
// roster record states the card, the base race and Fantastic flag, the hero flag, and the
// special-unit key. `createUnitIdentity` is the one constructor; the roster and custom wrappers
// below state the two ways a card comes to have one.

// The special-unit vocabulary: the `Special unit` selector's rows and their version scope.
const SPECIAL_UNIT_DEFS = [
  { key: 'golem', label: 'Golem', versions: ['com_', 'com2_'] },
  { key: 'chosen', label: 'Chosen / Avatar', versions: ['com2_'] },
  { key: 'zombies', label: 'Zombies', versions: ['com_6.08'] },
  { key: 'catapult', label: 'Catapult', versions: ['com_6.08'] },
  { key: 'nightGoblins', label: 'Night Goblins', versions: ['com2_warlord'] },
];

// The unit-type id each special-unit key names in a version. Each row is a version prefix; a
// version takes every matching row, more specific rows last. Ids and the engine sites that
// compare them: Golem 81 (`Units.RecalculateUnits.pas:768`; CoM 1 `COM1_UT_GOLEM`,
// `unitcalc.c`:183), Chosen 34 (`MODDING.INI` `ChosenUnitID=34`), Zombies 174 (`COM1_UT_ZOMBIES`
// 0xAE, `unitcalc.c`:184), Catapult 37 (`COM1_UT_CATAPULT` 0x25, `unitcalc.c`:181; base CoM2
// `spells.ini` `[12]` `SummonedUnit=37`), Night Goblins 356 (Warlord `UnitCalcPre.CAS`, the
// `GetStat(U,STypeID,1)<>356` term).
const UNITTYPE_IDS = [
  { prefix: 'com_6.08', ids: { golem: 81, zombies: 174, catapult: 37 } },
  { prefix: 'com2_', ids: { golem: 81, chosen: 34, catapult: 37 } },
  { prefix: 'com2_warlord', ids: { nightGoblins: 356 } },
];

function unittypeIdsForVersion(version) {
  const out = {};
  for (const row of UNITTYPE_IDS) {
    if (!String(version || '').startsWith(row.prefix)) continue;
    Object.assign(out, row.ids);
  }
  return out;
}

// Which of the defined keys the selected version offers.
function specialUnitScopedToVersion(version, def) {
  return !!def && def.versions.some(prefix => String(version || '').startsWith(prefix));
}

// Absent and `none` both state "no special unit"; anything else must name a defined key, and a
// key this build does not define halts.
function specialUnitDef(key, context) {
  if (!key || key === 'none') return null;
  const def = SPECIAL_UNIT_DEFS.find(item => item.key === key);
  if (!def) {
    throw new TypeError(
      `${context || 'Special unit'} names '${key}', which this build does not define `
      + `(offered: none, ${SPECIAL_UNIT_DEFS.map(item => item.key).join(', ')}). `
      + `Retiring a key obliges the build to state a migration for states that still carry it.`);
  }
  return def;
}

// A value rendered for an error message. `JSON.stringify` renders `NaN` and both infinities as
// `null` and throws on a BigInt, so it is not used alone.
function describeStatedValue(value) {
  if (typeof value === 'number') return String(value);
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'symbol' || typeof value === 'function') return String(value);
  try {
    const text = JSON.stringify(value);
    return text === undefined ? String(value) : text;
  } catch (err) {
    return Object.prototype.toString.call(value);
  }
}

// An id a caller states, or the honest absence. A present value that is not an integer halts.
function statedUnitId(value, field, context) {
  if (value === undefined || value === null || value === '') return null;
  if (!Number.isInteger(value)) {
    throw new TypeError(
      `${context || 'Unit identity'} states ${field} ${describeStatedValue(value)}, which is not `
      + 'an integer. A unit that names no such id states null or nothing at all.');
  }
  return value;
}

// Absent takes `DEFAULT_BASE_RACE` (`data.js`); an explicit `''`, the retired
// 'None / unaligned' value, halts, because racelessness is not a state either engine family has.
function statedBaseRace(value, source) {
  if (value === undefined || value === null) return DEFAULT_BASE_RACE;
  if (typeof value !== 'string') {
    throw new TypeError(
      `${source || 'Base identity'} states base race ${JSON.stringify(value)}, which is not a `
      + `string. A unit states the name of a race or realm, or nothing at all.`);
  }
  if (value === '') {
    throw new TypeError(
      `${source || 'Base identity'} states base race '', the retired 'None / unaligned' value. `
      + `Racelessness is not an engine state; a unit with no race of its own states `
      + `'${DEFAULT_BASE_RACE}' or nothing at all.`);
  }
  return value;
}

// A stated base race that `version` offers. Anything else halts.
function offeredBaseRace(value, version, source) {
  const race = statedBaseRace(value, source);
  const offered = versionBaseRaces(version);
  if (!offered.includes(race)) {
    throw new TypeError(
      `${source || 'Base identity'} states base race ${JSON.stringify(race)}, which ${version} `
      + `does not offer (offered: ${offered.join(', ')}).`);
  }
  return race;
}

// The input shape: what a caller states about a unit. `version` is the error context only.
function createUnitIdentity(values = {}) {
  const version = typeof values.version === 'string' && values.version ? values.version : null;
  const context = `Unit identity for ${version || 'an unstated version'}`;
  const integerOrNull = (value, field) => statedUnitId(value, field, context);
  return {
    templateId: integerOrNull(values.templateId, 'templateId'),
    heroTypeId: integerOrNull(values.heroTypeId, 'heroTypeId'),
    isHero: !!values.isHero,
    baseRace: statedBaseRace(values.baseRace, context),
    baseFantastic: !!values.baseFantastic,
    specialUnit: specialUnitDef(values.specialUnit, context) ? values.specialUnit : 'none',
  };
}

// The special-unit key a roster template states: the key whose id the version's table names for
// that template, where the version's selector offers the key.
function specialUnitForRoster(version, unit) {
  const templateId = unit && unit.templateId;
  if (!Number.isInteger(templateId)) return 'none';
  const ids = unittypeIdsForVersion(version);
  for (const def of SPECIAL_UNIT_DEFS) {
    if (!specialUnitScopedToVersion(version, def)) continue;
    if (ids[def.key] === templateId) return def.key;
  }
  return 'none';
}

function createRosterUnitIdentity(version, unit) {
  return createUnitIdentity({
    version,
    templateId: unit && unit.templateId,
    heroTypeId: unit && unit.heroTypeId,
    isHero: !!(unit && unit.isHero),
    baseRace: unit && unit.baseRace,
    baseFantastic: !!(unit && unit.baseFantastic),
    specialUnit: specialUnitForRoster(version, unit),
  });
}

// A custom unit never has a source roster template or hero-type id.
function createCustomUnitIdentity(version, values = {}) {
  return createUnitIdentity({
    version,
    templateId: null,
    heroTypeId: null,
    isHero: values.isHero,
    baseRace: values.baseRace,
    baseFantastic: values.baseFantastic,
    specialUnit: values.specialUnit,
  });
}

// The compact unit-type token the page's realm styling and legacy controls use.
function legacyUnitTypeFromIdentity(identity) {
  if (!identity) return 'normal';
  if (!identity.baseFantastic) return identity.isHero ? 'hero' : 'normal';
  const realm = {
    Life: 'life', Death: 'death', Chaos: 'chaos', Nature: 'nature',
    Sorcery: 'sorcery', Arcane: 'arcane', 'No Heal': 'unaligned',
  }[identity.baseRace] || 'arcane';
  return 'fantastic_' + realm;
}

// Identity, from the state's own `identity` field. The state carries one identity, not two raw
// inputs to a choice: F260.1 had to carry both the stored roster record and the four editable
// controls because the page recovered identity from both, and F260.5 made choosing between them
// part of *stating* the identity rather than part of reading it. A roster statement writes
// `rosterCardIdentity`; a unit stated by its controls writes `customCardIdentity`, whose template
// ids are null; a preset writes `presetIdentity`. `createUnitIdentity`'s own branch on
// `templateId` is unchanged, so a roster identity and a custom one still differ exactly where
// they differed before. The version stays the projection's parameter, so nothing bakes one into
// the state.
//
// Identity carries what createUnitIdentity reads, plus the unit name.
function cardStateIdentity(state, version) {
  const identity = state.identity;
  // `[object Object]` rather than a prototype comparison, because the Node suites build a card
  // state in one realm and project it inside a `vm` context in another, where `Object.prototype`
  // is a different object. What must be rejected is a `Date`, a `RegExp`, an array or a scalar:
  // spreading one of those yields an identity whose every field is the default, which is a
  // *different unit* stated silently.
  if (Object.prototype.toString.call(identity) !== '[object Object]') {
    throw new TypeError(
      `Card state for side '${state.prefix}' states no identity `
      + `(got ${Object.prototype.toString.call(identity)}). Every card state states one, as a plain `
      + `object: a roster statement writes rosterCardIdentity, a unit stated by its controls `
      + `customCardIdentity, a preset presetIdentity.`);
  }
  return createUnitIdentity({ ...identity, version });
}

// The identity a caller states with the four editable identity fields and nothing else: no source
// roster, so no template or hero-type id, a base race the version offers (`versionBaseRaces`,
// `data.js`), and the special-unit key clamped to the selected version the way the `Special unit`
// selector clamps it. A race the version does not offer halts, as `setIdentityControls`
// (`ui_units.js`) halts on writing it to the `Base race / realm` select.
//
// The clamp belongs here because the card state is what the controls hold, and the controls hold
// the clamped key: `populateSpecialUnitOptions` and `setIdentityControls` (`ui_units.js`) both run
// `specialUnitAllowed` before writing, so a fixture naming `golem` under a MoM version leaves the
// card holding `none`. The two questions keep their order and their answers — `specialUnitAllowed`
// asks `specialUnitDef` first, so a key this build does not define halts, and only a defined key
// this version disallows clamps.
function customCardIdentity(values, version, source) {
  const stated = values || {};
  return {
    templateId: null,
    heroTypeId: null,
    isHero: !!stated.isHero,
    baseFantastic: !!stated.baseFantastic,
    baseRace: offeredBaseRace(stated.baseRace, version, source),
    specialUnit: specialUnitAllowed(version, stated.specialUnit, source)
      ? (stated.specialUnit || 'none') : 'none',
    ...(typeof stated.name === 'string' && stated.name ? { name: stated.name } : {}),
  };
}

// A preset fixture's identity. R8 fixtures state `identity` directly; historical fixtures state
// the compact `unitType` token beside `race` and `specialUnit`, and this is the one-way
// translation of that token — the same translation `setIdentityControlsFromLegacy`
// (`ui_units.js`) applies to a v1 saved state. The compact token never overwrites an explicit R8
// identity.
//
// It lives in this file because what it produces is a *card state* identity: the clamp
// `customCardIdentity` applies is this file's rule, and applying it here is what makes a fixture
// resolve without controls exactly as the control path resolves it.
//
// The fixture's display name travels with the identity, so this function is the whole preset
// identity rather than one half merged with the name beside it. Inert on the DOM path:
// `setIdentityControls` and `populateSpecialUnitOptions` read no `name`.
function presetIdentity(fixture, version, source) {
  const stated = fixture || {};
  const named = block => (typeof block.name === 'string' && block.name)
    ? block.name : stated.name;
  if (stated.identity && typeof stated.identity === 'object') {
    return customCardIdentity({ ...stated.identity, name: named(stated.identity) },
      version, source);
  }
  const legacyType = stated.unitType || UNIT_DEFAULTS.unitType;
  const match = /^fantastic_(life|death|chaos|nature|sorcery|arcane)$/.exec(legacyType);
  return customCardIdentity({
    isHero: legacyType === 'hero',
    baseFantastic: !!match,
    // The legacy `race` spelling reaches `statedBaseRace` as the fixture wrote it, so an explicit
    // `''` halts there as the retired value rather than being read as "unfilled" by a `||` and
    // silently taking the default (F308; the review of this subtask, D3). Absent is the unfilled
    // case and becomes `undefined`, which takes `DEFAULT_BASE_RACE`; a realm token still supplies
    // its own realm where the fixture names no race.
    baseRace: stated.race == null
      ? (match ? match[1][0].toUpperCase() + match[1].slice(1) : undefined)
      : stated.race,
    specialUnit: stated.specialUnit || 'none',
    name: stated.name,
  }, version, source);
}

// --- Version gating: the state half of `updateTypeVisibility` ---
//
// `updateTypeVisibility` (`ui_abilities.js`) does four things: it toggles DOM classes, it sets the
// disabled attribute, it **clears** the controls a version cannot have, and it withdraws the
// ranged-mode control. Only the clearing is state, and this is its one implementation: the page
// routes its own clearing through it, so a card state built without controls (F260.6) is gated by
// the same code rather than by a second rule written beside it.
//
// The gating test is `abilityVersionGated` (`ability_gating.js`), and there is no parameter to
// choose another: F261 deleted the matrix's weaker second test, so the card, the preset path and
// the matrix reader all ask the one question.

// What the page's clearing writes. Every control type has an off value here, and the page follows:
// `updateTypeVisibility` writes back whatever this pass changed (`ui_abilities.js`), so the two
// paths cannot disagree — which is the property F260.3 established and this keeps.
//
// **The numeric pair is cleared too.** Clearing it is what INV-2 says — a control hidden for the
// active version cannot move a number, and a value left in the state is a number waiting to move.
// An unticked numcheck is `null` and an empty num is `0` (`presetAbilityValues` below, and
// `setAbilityControlValue` in `ui_abilities.js`).
function versionGatedClearedValue(abil) {
  if (abil.type === 'bool') return false;
  if (abil.type === 'select') {
    const options = abil.options || [];
    if (!options.length || !options[0].length) {
      throw new Error(`versionGatedClearedValue: the select def '${abil.key}' states no options, `
        + 'so there is no first option to clear it to.');
    }
    return options[0][0];
  }
  if (abil.type === 'numcheck') return null;
  if (abil.type === 'num') return 0;
  throw new Error(`versionGatedClearedValue: the def '${abil.key}' has control type `
    + `${JSON.stringify(abil.type)}, which is not one of bool/select/numcheck/num.`);
}

// Clear the controls the given version cannot have, on a copy. Also performs the MoM armor reset
// `updateLoadoutLocks` performs on the card, so the two paths agree on the armor field as well.
function applyVersionGating(state, version) {
  if (!state || typeof state !== 'object' || !state.abilities) {
    throw new Error('applyVersionGating: expected a card state carrying `abilities`, got '
      + JSON.stringify(state) + '.');
  }
  if (typeof version !== 'string' || !version) {
    throw new Error('applyVersionGating: version must be a version string, got '
      + JSON.stringify(version) + '.');
  }
  const abilities = { ...state.abilities };
  for (const abil of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(abil);
    if (!(uiKey in abilities)) continue;
    if (!abilityVersionGated(abil, version)) continue;
    abilities[uiKey] = versionGatedClearedValue(abil);
  }
  const gated = { ...state, abilities };
  if (!versionHasArmorQuality(version)) gated.armor = 'normal';
  // A DOS unit type has no To block (UC:2015, UC:2316 zero the record's `toblock`), so the
  // modern record's control is hidden there and states 0.
  if (isDOSVersion(version) && 'toBlkMod' in state) gated.toBlkMod = '0';
  return gated;
}

// The same for the battlefield-wide controls, whose rule is `globalEnchantmentAllowedForVersion`.
// The page clears a disallowed global enchantment in one place (`updateGlobalEnchantmentVisibility`
// and `updateTypeVisibility`); this is the state twin the preset path needs. Every field the rule
// disallows must be a boolean or a count named in `GLOBAL_VALUE_CONTROL_OFF_VALUES`
// (`ability_gating.js`), because there is no other stated "off" for a global — anything else
// halts rather than being guessed at.
function applyGlobalVersionGating(globals) {
  if (!globals || typeof globals !== 'object' || typeof globals.version !== 'string') {
    throw new Error('applyGlobalVersionGating: expected a globals object carrying `version`, got '
      + JSON.stringify(globals) + '.');
  }
  const gated = { ...globals };
  for (const field of REQUIRED_GLOBAL_FIELDS) {
    if (field === 'version') continue;
    if (globalEnchantmentAllowedForVersion(field, globals.version)) continue;
    if (Object.prototype.hasOwnProperty.call(GLOBAL_VALUE_CONTROL_OFF_VALUES, field)) {
      gated[field] = GLOBAL_VALUE_CONTROL_OFF_VALUES[field];
      continue;
    }
    if (typeof gated[field] !== 'boolean') {
      throw new Error(`applyGlobalVersionGating: '${field}' is not available in `
        + `${globals.version} but holds ${JSON.stringify(gated[field])}, which is not a boolean, `
        + 'so there is no stated off value to clear it to.');
    }
    gated[field] = false;
  }
  return gated;
}

// The globals that state a city on the combat square (CLAUDE.md, *Rulings*: city walls other than
// None, or a city enchantment), each with the value that states none. `globalsStateCity` and the
// matrix's Strategic defender row (`matrixStrategicDefenderShown`) both read this list.
const CITY_STATING_GLOBALS = Object.freeze({
  cityWalls: 'none', wallOfFire: false, wallOfDarkness: false, heavenlyLight: false,
  cloudOfShadow: false, realmWard: 'none', spellWard: 'none',
});

// Only fixed city settings establish city combat; unit positions describe that city.
function globalsStateCity(globals) {
  return Object.entries(CITY_STATING_GLOBALS).some(([key, none]) =>
    (none === false ? !!globals[key] : globals[key] !== none));
}

// --- The roster record's statement of a card ---
//
// A roster selection is a card state: one record in, one whole card out. `applyUnit`
// (`ui_units.js`) computes it here and writes the result to the controls, so the page and a
// control-free caller (F260.6) cannot state the same unit differently. Everything from here down
// is pure, and the readers the matrix and the card share moved in with it — `predefinedUnitRtb`,
// `predefinedUnitRtbType` and `predefinedModernAttacks` were page-scope in `ui_matrix.js`,
// `parseAbilitiesFromUnit` in `ui_abilities.js` and `specialUnitAllowed` in `ui_units.js`, none of
// which touched the DOM.
//
// F136's rule is what the shape preserves: the record is stated exactly once, at selection. The
// card holds pre-level stats and the level ladder is the engine's own write
// (`BU_Apply_Level_Bonus`, `dos_unitcalc.js`), so nothing here applies a level bonus and a level
// change re-states nothing.

function rosterRecordLabel(unit) {
  return `Roster record ${JSON.stringify((unit && (unit.name || unit.id)) || null)}`;
}

function predefinedUnitRtb(unit) {
  return (unit.ranged && parseInt(unit.ranged, 10) > 0) ? parseInt(unit.ranged, 10)
    : (unit.breath && parseInt(unit.breath, 10) > 0) ? parseInt(unit.breath, 10)
    : (unit.thrown_breath && parseInt(unit.thrown_breath, 10) > 0) ? parseInt(unit.thrown_breath, 10) : 0;
}

// The roster writes `ranged_type` in the display spelling `RANGED_TYPE_NORMALIZE` keys, and
// `thrown_breath_type` already in the calculator's own lowercase token. A third spelling is a
// projectile class the card has no field for, and passing it through unrecognized is how it
// would reach the resolver looking derived (CLAUDE.md, *Architecture*: fail loud on out-of-range values).
function predefinedUnitRtbType(unit) {
  const rawRtb = (unit.ranged_type && unit.ranged_type !== 'none') ? unit.ranged_type
    : (unit.thrown_breath_type && unit.thrown_breath_type !== 'none') ? unit.thrown_breath_type
    : 'none';
  if (rawRtb === 'none' || THROWN_TYPES.includes(rawRtb)) return rawRtb;
  const normalized = RANGED_TYPE_NORMALIZE[rawRtb];
  if (!normalized) {
    throw new Error(
      `predefinedUnitRtbType: roster record ${JSON.stringify(unit.name || unit.id)} carries `
      + `attack type '${rawRtb}', which names no calculator channel type. Expected a display `
      + `spelling from RANGED_TYPE_NORMALIZE (${Object.keys(RANGED_TYPE_NORMALIZE).join(', ')}) `
      + `or one of ${THROWN_TYPES.join('/')}.`);
  }
  return normalized;
}

// Caster.exe keeps these attacks in separate fields, so a roster record states all four. The
// card and the matrix both read a roster unit through here, and `modernAttackRecord` is where the
// shape they share is decided — including the empty case, which is a record with four empty
// fields rather than no record. Off the modern versions there is no such record at all, which
// is the answer `modernCardAttacks` gives for the same version.
function predefinedModernAttacks(unit, version) {
  if (typeof version !== 'string') {
    throw new Error(
      `predefinedModernAttacks: no game version for roster record `
      + `${JSON.stringify(unit && (unit.name || unit.id))}; the modern record exists only in the `
      + `CoM2/Warlord versions, so the caller must say which version it is reading.`);
  }
  if (!isModernVersion(version)) return null;
  return modernAttackRecord({
    ranged: unit.ranged,
    // `thrown_breath_type` is the shared slot's projection and never names this record, so the
    // type is read from `ranged_type` alone.
    rangedType: predefinedUnitRtbType(
      { id: unit.id, name: unit.name, ranged_type: unit.ranged_type }),
    thrown: unit.thrown,
    fireBreath: unit.fire_breath,
    lightningBreath: unit.lightning_breath,
  });
}

function parseAbilitiesFromUnit(unit) {
  const result = {};
  const abilities = unit.abilities || [];
  // Normalize: strip spaces from ability strings for matching against camelCase match keys
  const normalized = abilities.map(a => a.replace(/ /g, ''));
  for (const abil of ABILITY_DEFS) {
    if (abil.type === 'bool') {
      result[abil.key] = normalized.some(a => a === abil.match || a.startsWith(abil.match + '='))
        || (abil.rosterTokens || []).some(token => abilities.includes(token));
    } else if (abil.type === 'numcheck') {
      const found = normalized.find(a => a.startsWith(abil.match + '='));
      if (found) {
        result[abil.key] = parseInt(found.split('=')[1]) || 0;
      } else if (normalized.includes(abil.match)) {
        result[abil.key] = 0;
      } else {
        result[abil.key] = null;
      }
    } else {
      const found = normalized.find(a => a.startsWith(abil.match + '='));
      if (found) {
        result[abil.key] = parseInt(found.split('=')[1]) || 0;
      } else if (normalized.includes(abil.match)) {
        result[abil.key] = 1;
      } else {
        result[abil.key] = 0;
      }
    }
  }
  return result;
}

// Two different questions used to share one `false`. A key this build does not define is out of
// range and halts (CLAUDE.md, *Architecture*: fail loud on out-of-range values): it can only come from a state
// blob, share link or fixture written against a vocabulary this build has since changed, and
// answering `none` restores a unit whose special template the caller did state. That check and
// the vocabulary it reads are `specialUnitDef` and `SPECIAL_UNIT_DEFS` (above), so
// the page and the core identity boundary share one list. A key that is defined but not allowed
// in the selected version is version scope, not retirement — the version select really can move a
// `chosen` card to MoM — so that one still clamps, and that question is the page's own.
function specialUnitAllowed(version, key, context) {
  const def = specialUnitDef(key, context);
  // The scope test itself is `specialUnitScopedToVersion` (above), beside the table
  // it reads, because `specialUnitForRoster` asks the same question of the same rows (F267.3).
  return def ? specialUnitScopedToVersion(version, def) : true;
}

// The shared slot's token for a projectile a record states. This is the rule the DOM writer
// applied by reading the select's own `<option>` list, stated instead against the vocabulary that
// list is built from: the slot carries the DOS spellings, and where the modern selector names a
// projectile the slot cannot, the slot says `none` and the modern Ranged record carries the
// statement. A token neither family has
// is a caller error rather than something to write blank.
function sharedSlotTypeForToken(token, version, source) {
  if (DOS_SLOT_ATTACK_TYPES.includes(token)) return token;
  const modern = isModernVersion(version);
  if (modern && MODERN_RANGED_TYPES.includes(token)) return 'none';
  throw new Error(
    `${source}: attack type '${token}' names no type the shared slot offers `
    + `(${DOS_SLOT_ATTACK_TYPES.join(', ')})`
    + (modern ? ` and none the modern selector offers (${MODERN_RANGED_TYPES.join(', ')}).` : '.'));
}

// What a control holds after a value is written to it and read back. The card state is what the
// controls hold, so the pure twin has to state what the DOM round trip states — a `numcheck`
// distinguishes absent (`null`) from present-and-zero, a `bool` holds a boolean, and the number
// inputs hold what `parseInt` recovers. Anything else would make the pure path compute a
// different unit from the page's, which is the failure F260 exists to prevent.
function abilityControlValueRoundTrip(abil, value, source) {
  if (abil.type === 'bool') return !!value;
  if (abil.type === 'select') {
    const options = (abil.options || []).map(option => option[0]);
    if (!options.length) {
      throw new Error(`${source}: the select def '${abil.key}' states no options.`);
    }
    if (!value) return options[0];
    if (!options.includes(value)) {
      throw new Error(`${source}: '${abil.key}' states ${JSON.stringify(value)}, which names none `
        + `of the options the control offers (${options.join(', ')}).`);
    }
    return value;
  }
  if (abil.type === 'numcheck') {
    return value == null ? null : (parseInt(value, 10) || 0);
  }
  if (abil.type === 'num') {
    return parseInt(value === true ? 1 : (value || 0), 10) || 0;
  }
  throw new Error(`${source}: the def '${abil.key}' has control type `
    + `${JSON.stringify(abil.type)}, which is not one of bool/select/numcheck/num.`);
}

function emptyDosSpecialBlock() {
  return {
    magnitude: 0,
    flags: Object.fromEntries(DOS_SPECIAL_CONSUMERS.map(([key]) => [key, false])),
  };
}

// A roster's byte and flags have different record sources. An omitted byte is zero only where
// the roster states no special-value reader; the corpus census confirms that for every DOS unit.
function rosterDosSpecialBlock(abilities, byte, source) {
  const block = emptyDosSpecialBlock();
  if (byte != null && (!Number.isInteger(byte) || byte < 0 || byte > 255)) {
    throw new Error(`${source} states spec_att_attrib ${JSON.stringify(byte)}; `
      + 'expected an unsigned byte in 0..255.');
  }
  block.magnitude = byte == null ? 0 : byte;
  for (const [key] of DOS_SPECIAL_CONSUMERS) {
    const def = abilityDefByKey(key);
    if (!def) continue;
    const val = abilities[cardStateAbilityUiKey(def)];
    block.flags[key] = abilityValueIsActive(def, val);
  }
  if (byte == null && (Object.values(block.flags).some(Boolean)
      || DOS_GAZE_KEYS.some(key => {
        const def = abilityDefByKey(key);
        return def && abilityValueIsActive(def, abilities[cardStateAbilityUiKey(def)]);
      }))) {
    throw new Error(`${source} omits spec_att_attrib but states a reader of that byte.`);
  }
  return block;
}

// A preset may state the DOS card's byte and every consumer flag directly. An absent block keeps
// the custom card's empty block or the roster's own byte; it never reads ability-key magnitudes.
function presetDosSpecialBlock(block, fallback, version, source) {
  if (block === undefined) return fallback;
  if (!dosSpecialIsActive(version)) {
    throw new Error(`${source}: dosSpecial is stated for ${version}, which has no DOS special block.`);
  }
  if (!block || typeof block !== 'object' || Array.isArray(block)
      || !Number.isInteger(block.magnitude) || block.magnitude < 0 || block.magnitude > 255) {
    throw new Error(`${source}: dosSpecial must state an unsigned byte magnitude (0..255) and flags; `
      + `got ${JSON.stringify(block)}.`);
  }
  const keys = DOS_SPECIAL_CONSUMERS.map(([key]) => key);
  const flags = block.flags;
  if (!flags || typeof flags !== 'object' || Array.isArray(flags)
      || Object.keys(flags).length !== keys.length
      || keys.some(key => !Object.prototype.hasOwnProperty.call(flags, key)
        || typeof flags[key] !== 'boolean')) {
    throw new Error(`${source}: dosSpecial.flags must state booleans for exactly `
      + `${keys.join(', ')}; got ${JSON.stringify(flags)}.`);
  }
  if (Object.keys(block).length !== 2) {
    throw new Error(`${source}: dosSpecial offers only magnitude and flags; got `
      + `${Object.keys(block).join(', ')}.`);
  }
  return { magnitude: block.magnitude, flags: { ...flags } };
}

// A DOS preset states the byte and flags as card fields. Even a numeric zero under an ability
// key is a second spelling: for a numcheck it can mean an active effect at modifier zero.
function assertPresetDosSpecialSpelling(abilities, version, source) {
  if (!dosSpecialIsActive(version)) return;
  const stated = abilities || {};
  const retired = DOS_SPECIAL_ABILITY_KEYS.filter(key =>
    Object.prototype.hasOwnProperty.call(stated, key));
  if (retired.length) {
    throw new Error(`${source}: DOS special ability key${retired.length === 1 ? '' : 's'} `
      + `${retired.join(', ')} must be stated through dosSpecial.magnitude and flags or the `
      + `shared rtbType/rtb slot; the DOS record has no per-ability magnitude.`);
  }
}

const DOS_SPECIAL_ABILITY_KEYS = [
  ...DOS_SPECIAL_CONSUMERS.map(([key]) => key), ...DOS_GAZE_KEYS,
];

function retiredDosAbilityControlIds(prefix) {
  return DOS_SPECIAL_ABILITY_KEYS.flatMap(key => [
    prefix + 'Abil_' + key, prefix + 'Abil_' + key + '_on',
  ]);
}

function isRetiredDosAbilityControlId(id) {
  return ['a', 'b'].some(prefix => retiredDosAbilityControlIds(prefix).includes(id));
}

// An active obsolete 1.31 control cannot be restored by inventing a shared attack or hero
// record. Both saved cards and matrix rows use this boundary before dropping inactive values.
function assertObsoleteMoM131AbilityInactive(key, value, source, enabled = true) {
  let active;
  let replacement;
  if (key === 'doomGaze') {
    const number = numberControlEntry(abilityNumberRange(abilityDefByKey(key)), value);
    if (number === null) throw new TypeError(`${source}: obsolete Doom Gaze has an invalid number.`);
    active = number !== 0;
    replacement = 'Use Multiple Gaze and its strength in the shared attack slot.';
  } else if (key === 'charmed') {
    if (typeof value !== 'boolean') {
      throw new TypeError(`${source}: obsolete Charmed must be a checkbox boolean.`);
    }
    active = value;
    replacement = 'Choose Charmed through a native hero\'s fixed or extra talents.';
  } else {
    throw new Error(`Unknown obsolete MoM 1.31 ability '${key}'.`);
  }
  if (enabled && active) {
    throw new TypeError(`${source}: MoM 1.31 no longer accepts the separate ${abilityDefByKey(key).label}`
      + ` control. ${replacement} This saved state cannot be restored without changing its meaning.`);
  }
}

// Saved DOS cards predating the dedicated block put the byte in one or more ability controls.
// Translate only when no dedicated byte/flag was saved; once present, that block owns the value.
// Conflicting old magnitudes cannot describe one DOS record and halt rather than taking key order.
function migrateRetiredDosSpecialIds(ids, version) {
  const migrated = { ...(ids || {}) };
  if (!dosSpecialIsActive(version)) return migrated;
  for (const prefix of ['a', 'b']) {
    if (isMoM131Version(version)) {
      for (const key of ['doomGaze', 'charmed']) {
        const id = prefix + 'Abil_' + key;
        if (Object.prototype.hasOwnProperty.call(migrated, id)) {
          assertObsoleteMoM131AbilityInactive(key, migrated[id], `Saved card ${prefix}`);
          delete migrated[id];
        }
      }
    }
    const explicit = Object.prototype.hasOwnProperty.call(migrated, prefix + 'DosSpecial')
      || DOS_SPECIAL_CONSUMERS.some(([key]) =>
        Object.prototype.hasOwnProperty.call(migrated, prefix + 'DosFlag_' + key));
    if (!explicit) {
      const magnitudes = new Set();
      const flags = [];
      const read = key => {
        const id = prefix + 'Abil_' + key;
        const raw = migrated[id] === undefined ? 0 : migrated[id];
        const value = Number(raw);
        if (!Number.isInteger(value) || Math.abs(value) > 255) {
          throw new TypeError(`Saved DOS card ${prefix}: ${id}=${JSON.stringify(raw)}; `
            + 'expected an integer magnitude in -255..255.');
        }
        return value;
      };
      const active = key => {
        const id = prefix + 'Abil_' + key;
        const onId = id + '_on';
        if (Object.prototype.hasOwnProperty.call(migrated, onId)) {
          const on = migrated[onId];
          if (typeof on !== 'boolean') {
            throw new TypeError(`Saved DOS card ${prefix}: ${onId}=${JSON.stringify(on)}; `
              + 'expected a checkbox boolean.');
          }
          return on;
        }
        return abilityDefByKey(key).type !== 'numcheck'
          && Object.prototype.hasOwnProperty.call(migrated, id) && read(key) !== 0;
      };
      for (const [key] of DOS_SPECIAL_CONSUMERS) {
        if (!active(key)) continue;
        flags.push(key);
        magnitudes.add(Math.abs(read(key)));
      }
      for (const key of ['stoningGaze', 'deathGaze']) {
        if (active(key)) magnitudes.add(Math.abs(read(key)));
      }
      if (magnitudes.size > 1) {
        throw new TypeError(`Saved DOS card ${prefix} states conflicting special magnitudes `
          + `${Array.from(magnitudes).join(', ')}; one Spec_Att_Attrib byte is expected.`);
      }
      if (magnitudes.size) {
        migrated[prefix + 'DosSpecial'] = String(magnitudes.values().next().value);
        for (const key of flags) migrated[prefix + 'DosFlag_' + key] = true;
      }
    }
    for (const id of retiredDosAbilityControlIds(prefix)) delete migrated[id];
  }
  return migrated;
}

// The identity a roster record implies, in the two shapes the code needs it. Neither restates the
// special-unit answer — `createRosterUnitIdentity` already carries `specialUnitForRoster`'s, and a
// second call was a second map that could, and did, disagree with it (F162).
//
// `rosterStoredIdentity` is the record the page keeps in its `unitIdentity` map, which the
// persistence path still reads. `rosterCardIdentity` is the same identity in the shape the card
// state carries: no `version`, because the projection supplies one, and the special-unit key
// clamped through `customCardIdentity` so that a roster-stated card and a control-stated card are
// clamped by one rule rather than two.
//
// The clamp is inert on the roster — every answer `specialUnitForRoster` gives is guarded by a
// version test at least as narrow as that key's own `versions` entry.
function rosterStoredIdentity(unit, version) {
  return { ...createRosterUnitIdentity(version, unit), name: unit.name };
}

function rosterCardIdentity(unit, version) {
  const stored = rosterStoredIdentity(unit, version);
  return {
    ...customCardIdentity(stored, version, `Base identity from ${rosterRecordLabel(unit)}`),
    templateId: stored.templateId,
    heroTypeId: stored.heroTypeId,
  };
}


// A stat the record may omit. `to_hit`, `to_block` and `figures` have defaults the card applies
// when the record is silent, and `spec_att_attrib` is absent from every modern record — but a
// field that is *present* and not a number is a broken record, and writing it to a number input
// would leave the control blank rather than say so.
function rosterOptionalNumber(unit, field, value, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${rosterRecordLabel(unit)} states ${field} ${JSON.stringify(value)}, which is `
      + 'not a number.');
  }
  return value;
}

// A stat the record must state. The card's number inputs hold strings, so the state holds strings
// too: writing this state to the controls and reading it back is then a fixpoint. A record missing
// one of these is out of range and halts naming the record, rather than being carried on as
// the `"undefined"` an `<input>` assignment would have made of it.
function rosterCardNumber(unit, field, value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${rosterRecordLabel(unit)} states ${field} ${JSON.stringify(value)}, which is `
      + 'not a number, so the card cannot be stated from it.');
  }
  return String(value);
}

// The vocabulary checks a roster record must pass before anything states a card from it: the
// shared slot's projectile spelling and, in a modern version, the Ranged channel's. `applyUnit`
// reaches them through `applyRosterUnit`, but the **restore** path does not — `updateUnitLock`
// (`ui_units.js`) with `applyValues` false rebuilds the JS-side records and the lock styling
// without restating the card, and until F260.6 it reached them by accident, because
// `setRosterUnitRecords` happened to call `predefinedModernAttacks` for a stat copy that is now
// deleted. Losing a halt as a side effect of deleting dead state is the kind of silent narrowing
// this rule exists to prevent, so the check is named and called on purpose (F260.6 review,
// finding 6).
function assertRosterRecordStatable(unit, version) {
  predefinedUnitRtbType(unit);
  predefinedModernAttacks(unit, version);
}

// The whole roster statement: one card state in, the state a selection of `unit` produces out —
// the pure twin of `applyUnit`'s card writes. What stays on the page is the DOM half alone: the
// innate-lock classes, the special-unit option list and the visibility refresh, none of which is
// state. Version gating is deliberately *not* applied here, because on the page it runs after the
// selection (`refreshAbilityFieldVisibility` -> `updateTypeVisibility`); a pure caller composes it
// the same way, `applyVersionGating(applyRosterUnit(state, unit, version), version)`.
function applyRosterUnit(state, unit, version) {
  if (!state || typeof state !== 'object' || !state.abilities) {
    throw new Error('applyRosterUnit: expected a card state carrying `abilities`, got '
      + JSON.stringify(state) + '.');
  }
  if (!unit || typeof unit !== 'object') {
    throw new Error('applyRosterUnit: expected a roster record, got ' + JSON.stringify(unit) + '.');
  }
  if (typeof version !== 'string' || !version) {
    throw new Error('applyRosterUnit: version must be a version string, got '
      + JSON.stringify(version) + '.');
  }
  const source = rosterRecordLabel(unit);

  // The ability rows the record states. Enchantment controls are not part of a roster statement
  // and carry through untouched, which is the `source === 'ability'` filter the page's
  // apply/clear pair narrows by.
  const parsed = parseAbilitiesFromUnit(unit);
  const abilities = { ...state.abilities };
  for (const abil of abilityUiDefs()) {
    if (abil.source !== 'ability') continue;
    abilities[cardStateAbilityUiKey(abil)] =
      abilityControlValueRoundTrip(abil, parsed[abil.key], source);
  }

  // The modern nine-value block mirrors the ability rows, in every version — the card holds it
  // whether or not the version shows it. The mirror itself is `cardStateModernSpecialMirror`,
  // shared with the preset applier.
  const modernSpecial = {
    ...(state.modernSpecial || {}), ...cardStateModernSpecialMirror(abilities),
  };

  const identity = rosterCardIdentity(unit, version);

  const dosSpecial = dosSpecialIsActive(version)
    ? rosterDosSpecialBlock(abilities,
      rosterOptionalNumber(unit, 'spec_att_attrib', unit.spec_att_attrib, null), source)
    : emptyDosSpecialBlock();

  const modernAttacks = predefinedModernAttacks(unit, version);
  const channel = name => {
    const value = modernAttacks && modernAttacks[name];
    return String((value && value.strength) || 0);
  };
  const rangedToken = (modernAttacks && modernAttacks.ranged) ? modernAttacks.ranged.type : 'none';
  // The modern selector's own vocabulary, checked here for the reason the writer checks the
  // control's option list (F181): a record or fixture typo in the projectile must halt naming its
  // source rather than leave the channel typeless.
  if (rangedToken !== 'none' && !MODERN_RANGED_TYPES.includes(rangedToken)) {
    throw new Error(`${source}: the modern Ranged channel states projectile type `
      + `${JSON.stringify(rangedToken)}, which names no type the control offers `
      + `(none, ${MODERN_RANGED_TYPES.join(', ')}). A channel with no projectile states 'none'.`);
  }

  // `UNITS.INI` defines one `Hit=` per record and no per-channel key. That one value seeds the
  // DOS unit type's To hit and, in the modern engines, the record's one common `hitchance`; the
  // four modern channel modifiers have no roster source and reset to 0.
  const toHit = String(rosterOptionalNumber(unit, 'to_hit', unit.to_hit, 0) || 0);
  const hero = state.hero === undefined ? defaultCardHeroState()
    : copyCardHeroState(state.hero, source);

  return {
    ...state,
    abilities,
    modernSpecial,
    dosSpecial,
    identity,
    hero: {
      rank: hero.rank,
      extraTalents: identity.isHero && state.identity && state.identity.isHero
        && identity.heroTypeId === state.identity.heroTypeId
        ? { ...hero.extraTalents } : {},
    },
    generic: unit.category === 'Generic',
    atk: rosterCardNumber(unit, 'melee', unit.melee),
    def: rosterCardNumber(unit, 'defense', unit.defense),
    res: rosterCardNumber(unit, 'resist', unit.resist),
    hp: rosterCardNumber(unit, 'hp', unit.hp),
    figs: String(rosterOptionalNumber(unit, 'figures', unit.figures, 1) || 1),
    rtb: String(predefinedUnitRtb(unit)),
    rtbType: sharedSlotTypeForToken(predefinedUnitRtbType(unit), version, source),
    modernAttacks: {
      ranged: channel('ranged'),
      rangedType: rangedToken,
      thrown: channel('thrown'),
      fireBreath: channel('fireBreath'),
      lightningBreath: channel('lightningBreath'),
    },
    toHitMod: toHit,
    hitChance: toHit,
    hitMelee: '0',
    hitRanged: '0',
    hitThrown: '0',
    hitBreath: '0',
    // Modern roster To Block uses the card's percentage-point delta above 30%.
    toBlkMod: String(rosterOptionalNumber(unit, 'to_block', unit.to_block, 0) || 0),
    dmg: '0',
  };
}

// --- The preset applier ---
//
// `presetToCardState(name, preset, options)` is the whole state a preset produces — both sides'
// card states and the globals object — computed without a single DOM reference. It runs the same
// ordered sequence `applyPreset` (`ui_state.js`) runs, because order is what makes the two paths
// agree: version, clear, unit (roster or custom), the roster-side enchantment overlay, identity,
// the loadout fixups, the globals tail, version gating, and last the two
// asserts.
//
// What it deliberately does **not** reproduce is `onVersionChange`'s page work. That function
// (`ui_state.js`) does five things, and only the first is state a preset can still be seen to
// carry:
//
// | `onVersionChange` step | Reproduced here |
// |---|---|
// | the version itself | **yes** — every rule below reads the resolved version |
// | roster dropdown repopulation | no — DOM only |
// | roster re-selection of the previously selected unit | **no, and it cannot matter**: each side is restated below, by `applyRosterUnit` or from the fixture |
// | the enchantment save/restore around `updateUnitLock` | **no, and it cannot matter**: `applyPreset` clears both sides immediately afterwards |
// | `updateUnitLock`'s loadout reset **under the new version** | **yes** — it lands on `level`/`weapon`, which a preset does not always restate |
// | matrix state migration (`renderAllMatrixPropLists`) | no — matrix page state, outside the card |
//
// The fifth row was missing when this was first written, and the F260.6 review supplied the
// counter-example: a fantastic side holding `elite` under Warlord with Spirit Link ticked, and a
// CoM2 preset naming an ordinary roster unit. The page resets the level while switching version,
// because CoM2's Spirit Link lifts no lock; the preset then restates neither. Skipping a page step
// is only safe when something downstream restates the field, and `level` is one of the few a
// preset need not.
//
// The remaining residue is the base state: the page applies a preset over whatever the card
// already holds, and the few fields a preset never writes keep their previous values.
// `options.base` is where a caller states that starting point; without one the applier starts from
// a custom default card, which is **not** the card a fresh page holds — see
// `presetDefaultCardState`. The fields this can differ on are named there too.
//
// The fixture's own vocabulary check for the modern Ranged projectile, stated the way
// `writeCardStateToControls` (`ui_card.js`) states it against the control's option list. The
// option list is built from `MODERN_RANGED_TYPES` plus the empty `none`, so the rule reads those
// rather than a second spelling of them.
function presetModernRangedToken(token, source) {
  const offered = ['none', ...MODERN_RANGED_TYPES];
  if (!offered.includes(token)) {
    throw new TypeError(
      `${source}: the modern Ranged channel states projectile type ${JSON.stringify(token)}, `
      + `which names no type the control offers (${offered.join(', ')}). A channel with no `
      + `projectile states 'none'.`);
  }
  return token;
}

// The modern nine-value block as a mirror of the ability rows — `syncModernSpecialCard`
// (`ui_card.js`) as a state transform, and the block `applyRosterUnit` takes before its DOS
// write-back. `on` is `null` for the entries whose def carries no tick box, which is what the
// card's own reader reports for them.
function cardStateModernSpecialMirror(abilities) {
  const block = {};
  for (const [key] of MODERN_SPECIAL_FIELDS) {
    const def = abilityDefByKey(key);
    if (!def) continue;
    const val = abilities[cardStateAbilityUiKey(def)];
    block[key] = {
      on: def.type === 'numcheck' ? val != null : null,
      value: val == null ? 0 : val,
    };
  }
  return block;
}

// Which of the three loadout selects the engine disregards for a unit — the rule half of
// `loadoutLockState` (`ui_abilities.js`), which keeps the DOM half: reading the identity from the
// roster selection or from the controls, and reading the Spirit Link tick. Stated over an identity
// and that one tick, so the page and a control-free caller lock the same fields.
function cardStateLoadoutLocks(identity, spiritLinkOn, version) {
  const isMoM = !versionHasArmorQuality(version);
  const isHero = !!(identity && identity.isHero);
  const isFantastic = !!(identity && identity.baseFantastic);
  const isZombies = !!identity && identity.specialUnit === 'zombies';
  const spiritLink = isWarlordVersion(version) && !!spiritLinkOn;
  return {
    level: isHero || (isFantastic && !spiritLink),
    weapon: (isHero || isFantastic) && !isZombies,
    armor: isHero || isFantastic || isMoM,
  };
}

// The Level control's options, as `[value, label]`, under a version. MoM 1.31's control states
// the base experience the XP bands give a normal unit, Recruit to Elite: the stored level is
// `Calc_Unit_Level` of it, Heroism, Crusade and the owner's Warlord retort (CLAUDE.md, *Rulings*),
// and the last two are their own controls there. The other versions' control states the level.
const CARD_LEVEL_OPTIONS = Object.freeze([['normal', 'Normal'], ['regular', 'Regular'],
  ['veteran', 'Veteran'], ['elite', 'Elite'], ['ultra_elite', 'Ultra Elite'],
  ['champion', 'Champion']]);
const MOM131_BASE_EXPERIENCE_OPTIONS = 4;
function cardLevelOptions(version) {
  return isMoM131Version(version) ? CARD_LEVEL_OPTIONS.slice(0, MOM131_BASE_EXPERIENCE_OPTIONS)
    // WIZARDS.EXE DS:3F46's first pointer names Recruit at file 0x2D973
    // (F41.1-labels.evidence.md); the saved-state key remains `normal`.
    .map(([value, label], index) => [value, index === 0 ? 'Recruit' : label])
    : CARD_LEVEL_OPTIONS.slice();
}

// The migration of the retired MoM 1.31 Level values Ultra Elite and Champion, which state a level
// no base experience gives (CLAUDE.md, *Input/output contract*: a retired value is migrated or
// older states stop). Ultra Elite is Elite with the owner's Warlord retort, and Champion Elite with
// the Warlord retort and Crusade, the mapping the user approved on 2026-09-30. Returns `{ level, warlordRetort, crusade }`
// for a retired value and null for any other. Every carrier of a 1.31 card's level runs through
// this one mapping: a saved state or share link (`migrateRetiredMoM131LevelIds`, `ui_state.js`),
// the matrix state (`migrateRetiredMoM131MatrixLevel`, `ui_matrix_properties.js`), and a switch
// into MoM 1.31 (`onVersionChange`, `presetToCardState`).
function migrateRetiredMoM131Level(level) {
  if (level === 'ultra_elite') return { level: 'elite', warlordRetort: true, crusade: false };
  if (level === 'champion') return { level: 'elite', warlordRetort: true, crusade: true };
  return null;
}

// Does this derived record carry a conventional ranged attack? One question with four askers —
// the ranged-mode control, the ranged matrix's attacker filter, the guard at resolution
// and `assertPresetRangedMode` below — so it is derived once, here. It
// moved out of `ui_card.js` for the fourth asker: the preset applier is `data-scope="core"` and
// may not reach a page symbol.
//
// The two engine families keep the answer in different fields, and which family a record belongs
// to is readable off the record itself: only a modern record carries `modernAttacks`. Modern
// reads the Ranged channel; DOS reads the shared slot, which is a conventional ranged attack only
// while its type says so, because the same byte also carries the gazes.
function hasConventionalRangedAttack(stats) {
  return stats.modernAttacks
    ? !!(stats.modernAttacks.ranged && stats.modernAttacks.ranged.strength > 0)
    : stats.rangedType !== 'none' && stats.rtb > 0;
}

// **A fixture states its version's own unit record and only that one.** The two engine families
// keep different attack and To Hit records — the DOS shared `rtb`/`rtbType` slot and its
// melee/shared To Hit pair against the modern record's four named channels and its common
// `hitchance` with four channel modifiers — and naming the other family's field wrote a hidden
// control nothing reads. That silent no-op is what let the modern To-Hit projection gap survive
// unnoticed, so it halts the run instead (CLAUDE.md, *Architecture*: fail loud on out-of-range values).
//
// The attack channels joined this reject in F127. A modern fixture used to be allowed to state
// one channel through the DOS pair, which `applyPreset` projected onto the card; what that also
// did was fill the modern record's shared slot, and the modern reads that still consulted
// it answered from a field `Caster.exe` does not have. With every fixture stating `modernAttacks`
// the slot stays empty in a modern run, so such a read has nothing to find.
//
// `toHitRtbMod` and a DOS `toBlkMod` are fixture inputs no DOS card states any longer
// (`presetUnstatableDosInputs` below), so they stay in the DOS list: a modern fixture naming them
// still halts here.
const DOS_ONLY_FIXTURE_FIELDS = ['toHitMod', 'toHitRtbMod', 'rtb', 'rtbType'];
const MODERN_ONLY_FIXTURE_FIELDS = ['hitChance', 'hitMelee', 'hitRanged', 'hitThrown',
  'hitBreath', 'modernAttacks'];

// The DOS card states one To hit, the unit type's To_Hit, and no To block. A fixture side that
// states a `toHitRtbMod` or a `toBlkMod` states an input no DOS card has; its claim rests on that
// input, so the fixture is kept with the input as written and made pending: the inputs are carried
// on the card state as `unstatableInputs`, which the translation reports as unsupported
// (`dosTranslateCard`, `dos_translate.js`). The page's card never carries them. The fixtures that
// use this are the CP 1.60 and CoM 1 claims their ports restate (TASKS F454, F457).
function presetUnstatableDosInputs(fixture) {
  const has = field => Object.prototype.hasOwnProperty.call(fixture, field);
  const inputs = [];
  if (has('toHitRtbMod')) {
    inputs.push(`To hit rng/thr/breath ${fixture.toHitRtbMod} beside To hit `
      + `${has('toHitMod') ? fixture.toHitMod : UNIT_DEFAULTS.toHitMod}`);
  }
  if (has('toBlkMod')) inputs.push(`To block modifier ${fixture.toBlkMod}`);
  return inputs;
}

function assertFixtureMatchesVersionRecord(name, prefix, side, version) {
  const modern = isModernVersion(version);
  const foreign = (modern ? DOS_ONLY_FIXTURE_FIELDS : MODERN_ONLY_FIXTURE_FIELDS)
    .filter(field => Object.prototype.hasOwnProperty.call(side, field));
  if (foreign.length === 0) return;
  throw new Error(
    `Preset '${name}' side ${prefix}: ${version} carries the ${modern ? 'modern' : 'DOS'} unit `
    + `record, so ${foreign.join(', ')} name${foreign.length === 1 ? 's' : ''} no card field it `
    + `has and nothing would read the value. `
    + `Expected ${(modern ? MODERN_ONLY_FIXTURE_FIELDS : DOS_ONLY_FIXTURE_FIELDS).join(', ')}.`);
}

// Ranged mode is a control the page withdraws on its own: `updateTypeVisibility` clears and
// disables `#rangedCheck` whenever the attacker's *derived* record carries no conventional ranged
// attack, and `recalculate` halts if a tick ever survives that withdrawal (`ui.js`, the F132
// guard). For a live user the withdrawal is the page working — ticking Blaze of Glory empties the
// Ranged field and takes ranged mode with it — so nothing here belongs in the shared path.
//
// A fixture is the other case. It states the controls it wants and then asserts a number, so a
// `rangedCheck: true` the page withdraws means the fixture measured a melee exchange under a
// ranged label and nothing said so: the preset's own statement was normalised away between
// `applyPreset` and `recalculate` (`CLAUDE.md`, *Architecture*, the fail-loud rule). F131 found four
// such fixtures, one of them vacuous on the axis its name claimed.
//
// The withdrawal is nonetheless a real assertion for a fixture whose subject is an attack an
// effect empties or refuses to make live: with the tick in place a regression that leaves the
// Ranged field live keeps ranged mode, fires the volley and moves the number, and without it the
// same regression is invisible (measured: `holyBonusNeedsRangedStrengthCoM` 0 -> 2 with the tick,
// 0 -> 0 without). So the fixture declares it — `rangedModeWithdrawn: true` — rather than dropping
// the tick and the discriminator with it. Undeclared withdrawal halts, and so does a declaration
// the page did not act on, so the claim cannot go stale in either direction.
//
// A harness that mutates a fixture and re-measures it is the one caller this cannot speak for: an
// ablation may itself be what leaves the attacker without a ranged attack, and that delta is the
// measurement. That exemption is the **caller's**, passed as `applyPreset(name, { origin })`, and
// deliberately not a field of the fixture: a preset that could name its own exemption would be a
// fixture authorising itself past the boundary this exists to hold
// (`tools/preset_vacuity_sweep.js` is the one caller that passes it). The authored preset an
// ablation was derived from still takes the assertion on its own baseline pass.
//
// The withdrawal reads side a's *derived* record, which is why this assert is the last step of
// both appliers rather than part of the gating pass: the card states are finished, the globals are
// gated, side a is projected and derived, and only then is the tick's survival decided. `held` is
// that decision — on the page the checkbox as `updateTypeVisibility` left it, in the pure applier
// `declared && hasConventionalRangedAttack(sideA)`, which is the same thing because the tail wrote
// the fixture's own value immediately before the withdrawal ran. `describeSideA` is a thunk,
// called only on the failing branch, so naming the record that lost the control costs nothing on
// a passing one.
const PRESET_ORIGINS = ['authored', 'ablation-probe'];

function assertPresetRangedMode(name, preset, origin, { held, describeSideA }) {
  if (!PRESET_ORIGINS.includes(origin)) {
    throw new Error(
      `applyPreset('${name}'): origin ${JSON.stringify(origin)} names no caller context this `
      + `build defines (offered: ${PRESET_ORIGINS.join(', ')}).`);
  }
  if (origin === 'ablation-probe') return;
  // `true` or absent, and nothing else. A truthy-coerced declaration would let `'false'` clear the
  // finding it is supposed to state, which is the same silence the halt below exists to break.
  if (Object.prototype.hasOwnProperty.call(preset, 'rangedModeWithdrawn')
      && preset.rangedModeWithdrawn !== true) {
    throw new Error(
      `Preset '${name}': rangedModeWithdrawn is `
      + `${JSON.stringify(preset.rangedModeWithdrawn)}, and the only value it takes is true. `
      + `A fixture that does not assert the withdrawal omits the field.`);
  }
  const declared = !!preset.rangedCheck;
  const withdrawalClaimed = preset.rangedModeWithdrawn === true;
  if (declared && !held && !withdrawalClaimed) {
    // Name the record that lost the control, the way the F132 guard in `ui.js` does: the
    // fixture's stated Ranged field is often not the one standing here, because an effect the
    // fixture configures is what emptied it.
    const a = describeSideA();
    const carried = a.modernAttacks
      ? `modernAttacks.ranged = ${JSON.stringify(a.modernAttacks.ranged || null)}`
      : `shared slot type ${JSON.stringify(a.rangedType)} strength ${a.rtb}`;
    throw new Error(
      `Preset '${name}': rangedCheck: true, but side a's derived record carries no conventional `
      + `ranged attack (${carried}), so updateTypeVisibility withdrew the control and the fixture `
      + `resolved a melee exchange under a ranged label. A valid configuration leaves side a a `
      + `finished Ranged strength above 0, or drops rangedCheck, or states `
      + `rangedModeWithdrawn: true where the withdrawal is what the fixture asserts.`);
  }
  if (withdrawalClaimed && (held || !declared)) {
    throw new Error(
      `Preset '${name}': rangedModeWithdrawn: true, but ${declared
        ? 'the attacker\'s derived record still carries a conventional ranged attack and the '
          + 'control was kept'
        : 'the fixture states no rangedCheck: true for it to be withdrawn'}. `
      + `The declaration asserts that a stated rangedCheck: true is withdrawn; drop it, or state `
      + `the rangedCheck: true it is about.`);
  }
}

// Every ability control at the value the def's own "off" is — `clearAbilities` and
// `applyAbilities` (`ui_abilities.js`) as one transform, because on the page they are one pass:
// `applyAbilities` writes every def whether or not the fixture names it, and a def the fixture
// does not name is written the same `undefined` `clearAbilities` writes. Values are stated the way
// a control round-trips them, so the state is what the controls would hold.
//
// A fixture can address an enchantment through its distinct uiKey when its key also names an
// innate ability. This keeps DOS holyBonus in the marked half without restating the retired
// innate ability key. The key spelling remains supported where it is unambiguous or modern.
function presetAbilityStatedValue(abil, stated) {
  const uiKey = cardStateAbilityUiKey(abil);
  return abil.source === 'enchantment' && uiKey !== abil.key
    && Object.prototype.hasOwnProperty.call(stated, uiKey)
    ? stated[uiKey] : stated[abil.key];
}

function presetAbilityValues(abilities, values, source) {
  const stated = values || {};
  const next = { ...abilities };
  for (const abil of abilityUiDefs()) {
    next[cardStateAbilityUiKey(abil)] =
      abilityControlValueRoundTrip(abil, presetAbilityStatedValue(abil, stated), source);
  }
  return next;
}

// The roster side's overlay, and the one place the narrowing matters: only `source === 'enchantment'`
// defs, and only the keys the fixture actually names. A roster selection has just restated every
// innate ability row from the record, and those stay roster-owned — the panel locks them — so an
// overlay wide enough to reach them would let a fixture edit the record it named. `hasOwnProperty`
// rather than a truthiness test, because an enchantment a fixture explicitly states as off is a
// statement too.
function applyPresetEnchantmentOverlay(abilities, values, source) {
  const stated = values || {};
  if (!values) return { ...abilities };
  const next = { ...abilities };
  for (const abil of abilityUiDefs()) {
    if (abil.source !== 'enchantment'
        || (!Object.prototype.hasOwnProperty.call(stated, abil.key)
          && !Object.prototype.hasOwnProperty.call(stated, cardStateAbilityUiKey(abil)))) continue;
    next[cardStateAbilityUiKey(abil)] = abilityControlValueRoundTrip(abil,
      presetAbilityStatedValue(abil, stated), source);
  }
  return next;
}

// The custom default card: `UNIT_DEFAULTS` for the scalars, an empty modern attack record,
// no abilities and a custom identity. A preset caller stating no base starts here; the page's
// default-state builder starts here before applying its default roster selections.
//
// It is **not** the state a fresh page has.
// `buildDefaultCalculatorState` applies `DEFAULT_UNITS`, so a fresh load
// and the Reset button both finish with Hell Hounds and War Bears
// (`ui_state.js`). Every page preset caller passes its own `base`; control-free preset callers
// such as `tools/preset_checks.js` can omit one. That the corpus is insensitive to which of the
// two cards it starts from is measured rather
// than assumed, and by a comparison that contrasts exactly those two cards:
// `node tools/preset_checks.js --compare-base` walks the corpus from this card and then from the
// page's own (Hell Hounds and War Bears), and reports any fixture whose two damage averages
// differ. 0 of 1,161 do. (`tests/preset-equivalence-gate.spec.js`'s chaining test does *not*
// settle this: it hands the page's card to both of its walks and varies the chaining instead.)
//
// A preset restates every field of both cards except four, so this is the whole surface on which
// `options.base` can change the answer:
//
//  - `modernAttacks`, on a **custom** side under a **DOS** version. `applyPreset` writes the modern
//    channels solely in a modern run, so there a DOS preset inherits whatever the previous unit
//    left. Nothing reads it — the DOS engine translation (`dos_translate.js`) reads no modern
//    record — so it moves no number, but it is a real state difference. A roster side is not
//    affected: `applyRosterUnit` states all four channels in every version.
//  - `level`, `weapon` and `armor`, on a **roster** side whose fixture names none of them and
//    whose loadout the identity does not lock. `applyRosterUnit` does not state the three, and the
//    only writes over them are the lock reset and the fixture's own. A custom side is not
//    affected: `presetCustomCardState` restates all three from `UNIT_DEFAULTS`.
//
// Everything else — every stat, every ability row, both special blocks, the identity, `cityPosition`,
// `dmg`, `generic` and all of `globals` — is written unconditionally by the sequence below.
//
// Measured, those four differ on **no** shipped fixture: `tests/preset-equivalence-gate.spec.js`
// compares the page's finished card against this applier's for the whole corpus, base included,
// with no exemption for them. They are named here as the surface a caller's `base` can reach, not
// as a known disagreement.
function defaultCardHeroState() {
  return { rank: DOS_HERO_RANKS[0].id, extraTalents: {} };
}

function copyCardHeroState(hero, source) {
  if (!hero || typeof hero !== 'object' || Array.isArray(hero)
      || !DOS_HERO_RANKS.some(rank => rank.id === hero.rank)
      || !hero.extraTalents || typeof hero.extraTalents !== 'object'
      || Array.isArray(hero.extraTalents)) {
    throw new TypeError(`${source}: a hero state must name an offered rank and an extra-talents map.`);
  }
  for (const [id, value] of Object.entries(hero.extraTalents)) {
    if ((id !== 'casting' && !DOS_HERO_TALENTS.some(talent => talent.id === id))
        || !Number.isInteger(value) || value < 0) {
      throw new TypeError(`${source}: hero extra '${id}'=${JSON.stringify(value)} is not a stated talent increment.`);
    }
  }
  return { rank: hero.rank, extraTalents: { ...hero.extraTalents } };
}

function presetDefaultCardState(prefix, version) {
  const s = UNIT_DEFAULTS;
  const source = `Default card state for side ${prefix}`;
  const abilities = presetAbilityValues({}, {}, source);
  return {
    prefix,
    abilities,
    modernSpecial: cardStateModernSpecialMirror(abilities),
    dosSpecial: emptyDosSpecialBlock(),
    level: String(s.level),
    hero: defaultCardHeroState(),
    weapon: String(s.weapon),
    armor: String(s.armor),
    figs: String(s.figs),
    atk: String(s.atk),
    rtb: String(s.rtb),
    def: String(s.def),
    res: String(s.res),
    hp: String(s.hp),
    dmg: String(s.dmg),
    toBlkMod: String(s.toBlkMod),
    cityPosition: String(s.cityPosition),
    rtbType: String(s.rtbType),
    modernAttacks: {
      ranged: '0', rangedType: 'none', thrown: '0', fireBreath: '0', lightningBreath: '0',
    },
    toHitMod: String(s.toHitMod),
    hitChance: String(s.hitChance),
    hitMelee: String(s.hitMelee),
    hitRanged: String(s.hitRanged),
    hitThrown: String(s.hitThrown),
    hitBreath: String(s.hitBreath),
    identity: customCardIdentity({}, version, source),
    generic: false,
  };
}

// One side's card state as the fixture's own stat block states it. The card's number inputs hold
// strings, so every scalar is stringified: writing this state to the controls and reading it back
// is then a fixpoint.
function presetCustomCardState(state, name, prefix, fixture, version) {
  const source = `Preset '${name}' side ${prefix}`;
  assertFixtureMatchesVersionRecord(name, prefix, fixture, version);
  const s = { ...UNIT_DEFAULTS, ...fixture };
  const identity = presetIdentity(s, version, source);
  // A CoM2/Warlord fixture states the card's four named channels through `modernAttacks`, and that
  // statement is complete: an unnamed channel is empty. Off the modern versions the page writes
  // nothing here at all, so the base state's channels stand — see `presetDefaultCardState`.
  const channels = s.modernAttacks || {};
  const strength = key => String((channels[key] && channels[key].strength) || 0);
  const modernAttacks = isModernVersion(version) ? {
    ranged: strength('ranged'),
    rangedType: presetModernRangedToken(
      channels.ranged ? channels.ranged.type : 'none', source),
    thrown: strength('thrown'),
    fireBreath: strength('fireBreath'),
    lightningBreath: strength('lightningBreath'),
  } : { ...state.modernAttacks };
  // `clearAbilities` then `applyAbilities`, which is one pass over every def.
  const abilities = presetAbilityValues(state.abilities, s.abilities, source);
  const unstatable = isDOSVersion(version) ? presetUnstatableDosInputs(fixture) : [];
  return {
    ...state,
    hero: defaultCardHeroState(),
    ...(unstatable.length ? { unstatableInputs: unstatable } : {}),
    abilities,
    // The DOS block is stated separately below; ability values cannot seed its byte.
    modernSpecial: { ...(state.modernSpecial || {}), ...cardStateModernSpecialMirror(abilities) },
    dosSpecial: emptyDosSpecialBlock(),
    identity,
    // A custom side has no roster record behind it, so `updateUnitLock` drops the record the
    // `generic` flag comes from.
    generic: false,
    figs: String(s.figs),
    atk: String(s.atk),
    rtbType: sharedSlotTypeForToken(s.rtbType, version, source),
    rtb: String(s.rtb),
    modernAttacks,
    def: String(s.def),
    res: String(s.res),
    toHitMod: String(s.toHitMod),
    hitChance: String(s.hitChance),
    hitMelee: String(s.hitMelee),
    hitRanged: String(s.hitRanged),
    hitThrown: String(s.hitThrown),
    hitBreath: String(s.hitBreath),
    toBlkMod: String(s.toBlkMod),
    hp: String(s.hp),
    cityPosition: String(s.cityPosition),
    dmg: String(s.dmg),
    weapon: String(s.weapon),
    armor: String(s.armor || 'normal'),
    level: String(s.level),
  };
}

// The battlefield-wide statement, `applyPreset`'s globals tail as one object. The card's controls
// hold strings, so the four that are selects or number inputs are stringified and the rest are
// the booleans their checkboxes hold.
//
// `perSide` is not read from the preset: Eternal Night and Eye of Heaven are ability controls on
// an owner's panel (`CROSS_SIDE_ENCHANTMENT_KEYS`), so the finished card states are what state
// them, and `preset.eternalNight` has already been written into the owning side's abilities by the
// caller below.
function presetGlobals(preset, version, states) {
  const perSide = { a: {}, b: {} };
  for (const def of crossSideEnchantmentDefs()) {
    for (const side of ['a', 'b']) {
      perSide[side][def.key] = !!states[side].abilities[cardStateAbilityUiKey(def)];
    }
  }
  // The historical single-select spelling of the two battlefield light enchantments. It never
  // clears an explicit `trueLight`/`darkness`, only adds to it, which is the `||` the page writes.
  const legacyLightDark = preset.enchLightDark || 'none';
  return {
    version,
    nodeAura: String(preset.nodeAura || 'none'),
    wallOfFire: !!preset.wallOfFire,
    wallOfDarkness: !!preset.wallOfDarkness,
    cityWalls: String(preset.cityWalls || 'none'),
    strategicDefender: String(preset.strategicDefender || 'b'),
    realmWard: String(preset.realmWard || 'none'),
    spellWard: String(preset.spellWard || 'none'),
    heavenlyLight: !!preset.heavenlyLight,
    cloudOfShadow: !!preset.cloudOfShadow,
    trueLight: !!preset.trueLight || legacyLightDark === 'trueLight',
    darkness: !!preset.darkness || legacyLightDark === 'darkness',
    chaosSurge: String(preset.chaosSurge || 0),
    chaosSurgeHeld: !!preset.chaosSurgeHeld,
    rangedCheck: !!preset.rangedCheck,
    rangedDist: String(preset.rangedDist || 1),
    warpReality: !!preset.warpReality,
    chaosConjunction: !!preset.chaosConjunction,
    hurricane: !!preset.hurricane,
    poxHost: !!preset.poxHost,
    blazingEyes: String(preset.blazingEyes || 0),
    perSide,
  };
}

// The side an `eternalNight` fixture names. The page reads the token as a two-valued one — the
// string `defender` and everything else — and a fixture naming a third thing silently got side a,
// which is a different battlefield stated without a word.
const PRESET_ETERNAL_NIGHT_SIDES = { attacker: 'a', defender: 'b' };

function presetEternalNightSide(name, token) {
  const side = PRESET_ETERNAL_NIGHT_SIDES[token];
  if (!side) {
    throw new Error(
      `Preset '${name}': eternalNight names side ${JSON.stringify(token)}, which is neither `
      + `${Object.keys(PRESET_ETERNAL_NIGHT_SIDES).join(' nor ')}.`);
  }
  return side;
}

// The roster records a version ships, which is the one question the preset applier had to ask the
// page. Passing `loadUnitDatabase` in as a callback was the first shape, and the F260.6 review
// showed why it was the wrong one: a callback receives the version but nothing checks that it
// *read* it, so a provider ignoring its argument applies the MoM Hell Hounds record under CoM2
// rules — a different unit, stated silently, which is the failure F260 exists to prevent. The
// records are core data (`VERSION_DATA`, `data.js`), so the applier reads them itself and
// `loadUnitDatabase` (`ui_units.js`) is the page's caching caller rather than the source.
function rosterRecordsForVersion(version) {
  const data = VERSION_DATA[version];
  if (!data) {
    throw new Error(
      `rosterRecordsForVersion: no roster for game version '${version}' `
      + `(expected one of ${Object.keys(VERSION_DATA).join(', ')}).`);
  }
  return Object.values(data);
}

// A fixture that names no `version` of its own takes its TEST_TREE group's. The tree is page data
// and its render loop is where the map used to be built, which made the rule unreadable to anything
// but the page — including the checks that must resolve a fixture the way the buttons do. It is a
// pure fold over the tree, so it is stated here and the renderer folds it in.
function presetVersionsFromTestTree(tree) {
  const versions = {};
  for (const group of tree || []) {
    if (!group.version) continue;
    for (const sub of group.subs || []) {
      for (const key of sub.keys || []) versions[key] = group.version;
    }
  }
  return versions;
}

// The whole applier. Options:
//
//  - `origin`     — the caller's own context, `assertPresetRangedMode`'s exemption (`PRESET_ORIGINS`).
//  - `version`    — the version *selected when the preset is applied*. It is the fallback for a
//                   fixture naming none, and it is also how the applier knows whether the version
//                   changed, which decides the loadout reset above. `applyPreset` reads the version
//                   select for both; a control-free caller states it.
//  - `presetVersions` — the TEST_TREE group-version map (`PRESET_VERSIONS`, `ui_state.js`), whose
//                   entry stands for a fixture that names no `version` of its own. Optional,
//                   because a caller reading the corpus directly has no tree to read it from.
//  - `base`       — `{ a, b }` card states the preset is applied over. Defaults to
//                   the custom default card, which is not the one a fresh page holds; see
//                   `presetDefaultCardState` for that and for the four fields `base` can change.
function presetToCardState(name, preset, options = {}) {
  if (typeof name !== 'string' || !name) {
    throw new Error('presetToCardState: the preset name is '
      + JSON.stringify(name) + ', which is not a name.');
  }
  if (!preset || typeof preset !== 'object' || Array.isArray(preset)) {
    throw new Error(`presetToCardState('${name}'): the fixture is `
      + JSON.stringify(preset) + ', which is not a preset object.');
  }
  const { origin = 'authored', presetVersions, base } = options;
  const version = preset.version || (presetVersions || {})[name] || options.version;
  if (typeof version !== 'string' || !VERSION_DATA[version]) {
    throw new Error(`presetToCardState('${name}'): the fixture resolves to game version `
      + `${JSON.stringify(version)}, which names none of `
      + `${Object.keys(VERSION_DATA).join(', ')}. A fixture states its own \`version\`, or the `
      + 'caller states the selected one.');
  }

  // `clearAbilities('a')` and `clearAbilities('b')`, before either side is stated. It is what
  // makes the roster path's narrow overlay meaningful: the enchantment rows are empty when
  // `applyRosterUnit` restates the innate ones, so only the fixture's own enchantments survive.
  const states = {};
  for (const prefix of ['a', 'b']) {
    const start = (base && base[prefix]) || presetDefaultCardState(prefix, version);
    // A previous fixture's unstatable inputs (`presetUnstatableDosInputs`) are that fixture's.
    const { unstatableInputs: _previousFixtures, ...startFields } = start;
    states[prefix] = {
      ...startFields,
      prefix,
      abilities: presetAbilityValues(start.abilities, {}, `Preset '${name}' side ${prefix}`),
    };
    // The one state-bearing effect of the version switch. `applyPreset` runs `onVersionChange`
    // before it states either side, and that runs `updateUnitLock` -> `updateCustomLevelState`,
    // which resets a locked Level or Weapon **under the new version** — over the card as it
    // stands, before the preset has touched it. It shows on a field the preset then does not
    // restate, which is exactly the `level`/`weapon` residue named at `presetDefaultCardState`:
    // a fantastic side carrying `elite` under Warlord with Spirit Link ticked loses the level
    // when the preset switches to CoM2, where Spirit Link lifts no lock (F260.6 review,
    // finding 2). The abilities are read from `start`, not from the cleared copy above, because
    // on the page the clear has not happened yet at this point.
    if (options.version && options.version !== version) {
      const locks = cardStateLoadoutLocks(start.identity, start.abilities.spiritLink, version);
      if (locks.level) states[prefix].level = 'normal';
      if (locks.weapon) states[prefix].weapon = 'normal';
      // A level MoM 1.31 does not offer, carried in from another version, as `onVersionChange`
      // migrates it (`migrateRetiredMoM131Level`). The Warlord and Crusade marks it would add
      // are cleared with the rest of the card's abilities above.
      const retired = isMoM131Version(version) && migrateRetiredMoM131Level(states[prefix].level);
      if (retired) states[prefix].level = retired.level;
    }
  }

  // Each side's unit, roster or custom, in `applyPreset`'s order. A fixture naming a roster unit is
  // asserting a number about *that record*, so a name the version's roster does not carry halts
  // rather than falling back to the fixture's stat block.
  for (const prefix of ['a', 'b']) {
    const fixture = preset[prefix] || {};
    assertPresetDosSpecialSpelling(fixture.abilities, version, `Preset '${name}' side ${prefix}`);
    const unitName = preset[prefix + 'UnitName'];
    if (unitName) {
      const match = rosterRecordsForVersion(version).find(u => u.name === unitName);
      if (!match) {
        throw new Error(
          `Preset '${name}': roster unit '${unitName}' is not in the ${version} roster.`);
      }
      states[prefix] = applyRosterUnit(states[prefix], match, version);
    } else {
      states[prefix] = presetCustomCardState(states[prefix], name, prefix, fixture, version);
    }
    states[prefix].dosSpecial = presetDosSpecialBlock(fixture.dosSpecial,
      states[prefix].dosSpecial, version, `Preset '${name}' side ${prefix}`);
    // `updateUnitLock`'s selection-time loadout reset, which runs for both paths: a unit whose
    // identity locks Level or Weapon is put back to `normal` before the fixture's own level and
    // weapon are re-applied below. `updateLoadoutLocks` resets Armor too, and so does the gating
    // pass at the end.
    const locks = cardStateLoadoutLocks(states[prefix].identity,
      states[prefix].abilities.spiritLink, version);
    if (locks.level) states[prefix].level = 'normal';
    if (locks.weapon) states[prefix].weapon = 'normal';
  }

  // The roster side's enchantment overlay, after both sides are stated.
  for (const prefix of ['a', 'b']) {
    if (!preset[prefix + 'UnitName']) continue;
    states[prefix].abilities = applyPresetEnchantmentOverlay(states[prefix].abilities,
      preset[prefix] && preset[prefix].abilities, `Preset '${name}' side ${prefix}`);
  }

  // The identity block. A custom side already carries `presetIdentity`'s answer — the whole one,
  // the fixture's display name included (F260.5) — which is what the page rebuilds here from the
  // controls it wrote. A roster side keeps the record's identity, which is why the page's loop
  // skips it.

  // The fixture's own level, weapon and Damage Taken, after the loadout reset above and therefore
  // able to survive it. `applyPreset` writes them for both paths, so a roster fixture can state a
  // level, or a wounded roster unit.
  for (const prefix of ['a', 'b']) {
    const fixture = preset[prefix];
    states[prefix].hero = fixture && Object.prototype.hasOwnProperty.call(fixture, 'hero')
      ? copyCardHeroState(fixture.hero, `Preset '${name}' side ${prefix}`)
      : defaultCardHeroState();
    if (fixture && fixture.level) states[prefix].level = String(fixture.level);
    if (fixture && fixture.weapon) states[prefix].weapon = String(fixture.weapon);
    if (fixture && fixture.dmg !== undefined) states[prefix].dmg = String(fixture.dmg);
  }

  // A unit's city position is a card field; the city's walls are a global (`presetGlobals`).
  states.a.cityPosition = String((preset.a && preset.a.cityPosition) || 'outside');
  states.b.cityPosition = String((preset.b && preset.b.cityPosition) || 'outside');

  // Eternal Night is a battlefield enchantment whose control sits on one side's panel, so the
  // fixture's side token writes that side's ability row. The page only ever sets it, never clears
  // it, which is the same thing here because both sides were cleared above.
  if (preset.eternalNight) {
    const side = presetEternalNightSide(name, preset.eternalNight);
    states[side].abilities.eternalNight = true;
  }


  // Version gating, last, exactly as `refreshAbilityFieldVisibility` runs it last, through
  // `abilityVersionGated` (`ability_gating.js`) — the one gating test there is (F261).
  const gated = {
    a: applyVersionGating(states.a, version),
    b: applyVersionGating(states.b, version),
  };
  const globals = applyGlobalVersionGating(presetGlobals(preset, version, gated));

  // The ranged-mode withdrawal and the two asserts. The cards are prepared under the globals as
  // the fixture stated them — which is the record `updateTypeVisibility` asks — and the tick
  // survives only if side a's prepared record carries a conventional ranged attack. A card the
  // port does not prepare publishes no record, so its tick stays as stated and it is not asserted.
  const stats = portPreparedStats(portPrepareCards(gated.a, gated.b, globals));
  if (stats.supported) {
    const held = globals.rangedCheck && hasConventionalRangedAttack(stats.a);
    globals.rangedCheck = held;
    assertPresetRangedMode(name, preset, origin, { held, describeSideA: () => stats.a });
  }

  return { version, a: gated.a, b: gated.b, globals };
}
