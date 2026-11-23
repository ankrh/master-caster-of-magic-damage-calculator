// --- Card state ---
//
// The card state is a plain object holding **what the controls hold**: one entry per control,
// keyed by the def's `uiKey`, with both engine families' fields present and nothing merged.
// The page holds its two card states in its page state (`page_state.js`) and reads an edit of the
// controls back through `collectCardState` (`ui_card.js`); everything in this file is pure and
// `data-scope="core"`, so a card state built without the page is the same object the page
// builds. The translation of a card state into engine state is the engine port's
// (`dos_translate.js`).
//
// Version is not part of the state. It arrives with `globals`, so the same state is read under
// whichever version is asked for and the gating pass can take it as a parameter.
//
// The file holds the unit identity a card states, the version-gating pass, and the roster
// record's statement of a card (`applyRosterUnit`) — one per section, all of them state
// transforms the page's transitions (`page_state.js`) are built from.

// The enchantments whose control sits on one side's panel but whose effect the opposing side
// reads. They travel in `globals.perSide`, keyed by the side that owns them.
const CROSS_SIDE_ENCHANTMENT_KEYS = ['eternalNight', 'eyeOfHeaven', 'rulerOfUnderworld',
  'stateOfRot', 'ownTrueLight'];

// The battlefield-wide fields every globals object states: the version, then the registry's
// globals (`GLOBAL_FIELDS`, `fields.js`).
const REQUIRED_GLOBAL_FIELDS = Object.freeze(['version', ...GLOBAL_FIELDS.map(field => field.key)]);

// The globals some version's control table has no row for: the ones the gating pass clears
// (`applyGlobalVersionGating`) and the page hides (`updateGlobalEnchantmentVisibility`,
// `ui_abilities.js`).
const GLOBAL_ENCHANTMENT_CONTROL_IDS = Object.freeze(REQUIRED_GLOBAL_FIELDS.filter(field =>
  field !== 'version'
  && ENGINE_VERSIONS.some(version => !globalEnchantmentAllowedForVersion(field, version))));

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

// The globals' `perSide`: for each side, each cross-side enchantment's key, held where
// `held(side, def)` is truthy.
function crossSidePerSide(held) {
  const perSide = { a: {}, b: {} };
  for (const def of crossSideEnchantmentDefs()) {
    for (const side of ['a', 'b']) perSide[side][def.key] = !!held(side, def);
  }
  return perSide;
}

// The `perSide` the card states `states` hold on their panels.
function cardStatesPerSide(states) {
  return crossSidePerSide((side, def) => states[side].abilities[cardStateAbilityUiKey(def)]);
}

// --- Unit identity ---
//
// What a card states about which unit it is: the roster template and hero-type ids where a
// roster record states the card, the base race and Fantastic flag, the hero flag, and the
// special-unit key. `createUnitIdentity` is the one constructor; the roster and custom wrappers
// below state the two ways a card comes to have one.

// The special-unit vocabulary: the `Special unit` selector's rows and their version scope.
// `rosterOnly` lists the version prefixes under which only a roster card states the key: a custom
// card there does not offer it (`specialUnitCustomAllowed`). CoM 1 offers
// no custom special unit (user, 2026-10-23); its roster Golem, Zombies and Catapult cards keep
// their keys. Chosen / Avatar names a hero, so no version offers it until heroes are supported
// (CLAUDE.md, *Purpose and scope*); a state that carries it clamps to none.
const SPECIAL_UNIT_DEFS = [
  { key: 'golem', label: 'Golem', versions: ['com_', 'com2_'], rosterOnly: ['com_6.08'] },
  { key: 'chosen', label: 'Chosen / Avatar', versions: [] },
  { key: 'zombies', label: 'Zombies', versions: ['com_6.08'], rosterOnly: ['com_6.08'] },
  { key: 'catapult', label: 'Catapult', versions: ['com_6.08'], rosterOnly: ['com_6.08'] },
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

// Whether `def` is a key only a roster card states under `version` (`rosterOnly`, above).
function specialUnitRosterOnly(version, def) {
  return !!def && !!def.rosterOnly
    && def.rosterOnly.some(prefix => String(version || '').startsWith(prefix));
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

// The identity a caller states with the four editable identity fields and nothing else: no source
// roster, so no template or hero-type id, a base race the version offers (`versionBaseRaces`,
// `data.js`), and the special-unit key clamped to the selected version and to the keys a custom
// card offers the way the `Special unit` selector clamps it (`specialUnitCustomAllowed`). A race
// the version does not offer halts, as `setIdentityControls` (`ui_units.js`) halts on writing it
// to the `Base race / realm` select.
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
    specialUnit: specialUnitCustomAllowed(version, stated.specialUnit, source)
      ? (stated.specialUnit || 'none') : 'none',
    ...(typeof stated.name === 'string' && stated.name ? { name: stated.name } : {}),
  };
}

// The flat identity spellings a fixture may not use.
const PRESET_IDENTITY_FLAT_FIELDS = Object.freeze(['unitType', 'race', 'specialUnit']);

// The fixture keys that state a side's identity: the block, the display name beside it, and the
// flat spellings `presetIdentity` refuses.
const PRESET_IDENTITY_KEYS = Object.freeze(['identity', 'name', ...PRESET_IDENTITY_FLAT_FIELDS]);

// A preset fixture's identity: its `identity` block, resolved by `customCardIdentity` exactly as
// the controls resolve it, so a fixture applied without controls has the identity the control path
// gives it. A side with no block states the default custom identity. A flat `unitType`, `race` or
// `specialUnit` beside the block would be read by nothing, so it halts.
//
// The fixture's display name travels with the identity, so this function is the whole preset
// identity rather than one half merged with the name beside it. Inert on the DOM path:
// `setIdentityControls` and `populateSpecialUnitOptions` read no `name`.
function presetIdentity(fixture, version, source) {
  const stated = fixture || {};
  const flat = PRESET_IDENTITY_FLAT_FIELDS
    .filter(field => Object.prototype.hasOwnProperty.call(stated, field));
  if (flat.length) {
    throw new Error(`${source} states ${flat.join(', ')} beside its identity; a fixture states `
      + "its unit's identity only in the `identity` block.");
  }
  const block = stated.identity === undefined ? {} : stated.identity;
  if (!block || typeof block !== 'object' || Array.isArray(block)) {
    throw new TypeError(`${source} states identity ${JSON.stringify(block)}, which is not an `
      + 'identity block.');
  }
  const name = typeof block.name === 'string' && block.name ? block.name : stated.name;
  return customCardIdentity({ ...block, name }, version, source);
}

// --- Version gating ---
//
// The clearing of the controls a version cannot have. This is its one implementation: every
// transition of the page state ends in it (`pageStateGated`, `page_state.js`), and the page's
// visibility pass only hides and disables what it cleared (`updateTypeVisibility`,
// `ui_abilities.js`).
//
// The gating test is `abilityVersionGated` (`ability_gating.js`), and there is no parameter to
// choose another, so the card, the preset path and the matrix reader all ask the one question.

// The value the clearing writes: the control's off value at its type in `version`
// (`controlType`, `ability_gating.js`). Every control type has an off value here.
//
// **The numeric pair is cleared too.** Clearing it is what INV-2 says — a control hidden for the
// active version cannot move a number, and a value left in the state is a number waiting to move.
// An unticked numcheck is `null` and an empty num is `0` (`presetAbilityValues` below, and
// `abilityControlValues` in `ui_abilities.js`).
function versionGatedClearedValue(abil, version) {
  return controlOffValue(abil, controlType(abil, version));
}

function controlOffValue(abil, type) {
  if (type === 'bool') return false;
  if (type === 'select') {
    const options = abil.options || [];
    if (!options.length || !options[0].length) {
      throw new Error(`controlOffValue: the select def '${abil.key}' states no options, `
        + 'so there is no first option to clear it to.');
    }
    return options[0][0];
  }
  if (type === 'numcheck') return null;
  if (type === 'num') return 0;
  throw new Error(`controlOffValue: the def '${abil.key}' has control type `
    + `${JSON.stringify(type)}, which is not one of bool/select/numcheck/num.`);
}

// The value a control at `type` holds when it is marked without a number: a `bool` ticked, a
// `numcheck` present at modifier 0, a `num` at 1.
function controlMarkedValue(abil, type) {
  if (type === 'bool') return true;
  if (type === 'numcheck') return 0;
  if (type === 'num') return 1;
  throw new Error(`controlMarkedValue: the def '${abil.key}' has control type `
    + `${JSON.stringify(type)}, which states no marked value.`);
}

// A control whose type differs between versions (`controlType`) keeps across a version switch
// whether it is marked (`controlValueIsActive`), at the new type's marked or off value. A type a
// version's row fixes is a checkbox or a number (`CONTROL_KIND_TYPES`, `control_tables.js`), so a
// boolean is held at `bool` and any other value at the def's own type; a value already of the
// version's type is kept as it is.
function abilityValueInVersion(abil, value, version) {
  const type = controlType(abil, version);
  const held = typeof value === 'boolean' ? 'bool' : abil.type;
  if (held === type) return value;
  return controlValueIsActive(abil, held, value) ? controlMarkedValue(abil, type)
    : controlOffValue(abil, type);
}

// Clear the controls the given version cannot have, and state the others at their type in that
// version (`abilityValueInVersion`), on a copy, the Armor of a version without armor quality, and
// the extra hero talent picks of a version without their controls (`heroTalentControlsOffered`,
// `ability_gating.js`).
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
    abilities[uiKey] = abilityVersionGated(abil, version) ? versionGatedClearedValue(abil, version)
      : abilityValueInVersion(abil, abilities[uiKey], version);
  }
  const gated = { ...state, abilities };
  if (!versionHasArmorQuality(version)) gated.armor = 'normal';
  if (state.hero !== undefined && !heroTalentControlsOffered(version)) {
    gated.hero = { ...state.hero, extraTalents: {} };
  }
  // A DOS unit type has no To block (UC:2015, UC:2316 zero the record's `toblock`), so the
  // modern record's control is hidden there and states 0.
  if (isDOSVersion(version) && 'toBlkMod' in state) gated.toBlkMod = '0';
  // A modern field the version does not offer (`cardFieldOffered`, `fields.js`), CoM2's four
  // channel To hit modifiers, states its off value. A DOS card reads none of the modern fields.
  if (isModernVersion(version)) {
    for (const field of CARD_FIELDS) {
      if (!cardFieldOffered(field, version) && field.key in state) {
        gated[field.key] = fieldControlValue(field, fieldOffValue(field));
      }
    }
  }
  return gated;
}

// The same for the battlefield-wide controls, whose rule is `globalEnchantmentAllowedForVersion`.
// A withheld field is cleared to its off value (`fieldOffValue`, `fields.js`); one holding a value
// its control does not offer halts rather than being cleared as if it had been stated.
function applyGlobalVersionGating(globals) {
  if (!globals || typeof globals !== 'object' || typeof globals.version !== 'string') {
    throw new Error('applyGlobalVersionGating: expected a globals object carrying `version`, got '
      + JSON.stringify(globals) + '.');
  }
  const gated = { ...globals };
  for (const field of GLOBAL_FIELDS) {
    if (globalEnchantmentAllowedForVersion(field.key, globals.version)) continue;
    const offence = fieldValueOffence(field, globals[field.key]);
    if (offence) {
      throw new TypeError(`applyGlobalVersionGating: ${globals.version} withholds ${offence}.`);
    }
    gated[field.key] = fieldControlValue(field, fieldOffValue(field));
  }
  return gated;
}

// The globals that state a city on the combat square (CLAUDE.md, *Rulings*: city walls other than
// None, or a city enchantment), each with its off value, which states none (`GLOBAL_FIELDS`,
// `fields.js`). `globalsStateCity` and the matrix's Overland defender and City position rows
// (`matrixGlobalsStateCity`, `ui_matrix_properties.js`) both read this list.
const CITY_STATING_GLOBALS = Object.freeze(Object.fromEntries(GLOBAL_FIELDS
  .filter(field => field.city).map(field => [field.key, fieldOffValue(field)])));

// Only fixed city settings establish city combat; unit positions describe that city.
function globalsStateCity(globals) {
  return Object.entries(CITY_STATING_GLOBALS).some(([key, none]) =>
    (none === false ? !!globals[key] : globals[key] !== none));
}

// --- The roster record's statement of a card ---
//
// A roster selection is a card state: one record in, one whole card out. The page's selection
// (`pageStateSelectUnit`, `page_state.js`) states it here, so the page and a control-free caller
// cannot state the same unit differently. Everything from here down is pure,
// and the readers the matrix and the card share live here with it: `predefinedUnitRtb`,
// `predefinedUnitRtbType`, `parseAbilitiesFromUnit` and `specialUnitAllowed`, none of which
// touches the DOM.
//
// The record is stated exactly once, at selection. The card holds pre-level stats and the level ladder is the engine's own write
// (`BU_Apply_Level_Bonus`, `native/unitcalc.c`), so nothing here applies a level bonus and a level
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

// The ability tokens of a roster text record, each at its control's type in `version`.
function parseAbilitiesFromUnit(unit, version) {
  const result = {};
  const abilities = unit.abilities || [];
  // Normalize: strip spaces from ability strings for matching against camelCase match keys
  const normalized = abilities.map(a => a.replace(/ /g, ''));
  for (const abil of abilityUiDefs()) {
    if (abil.source !== 'ability') continue;
    const type = controlType(abil, version);
    if (type === 'bool') {
      result[abil.key] = normalized.some(a => a === abil.match || a.startsWith(abil.match + '='))
        || (abil.rosterTokens || []).some(token => abilities.includes(token));
    } else if (type === 'select') {
      // A select's roster tokens each name one of its options (`rosterOptions`); a unit with none
      // takes its first.
      const token = Object.keys(abil.rosterOptions || {}).find(t => abilities.includes(t));
      result[abil.key] = token === undefined ? abil.options[0][0] : abil.rosterOptions[token];
    } else if (type === 'numcheck') {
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

// Two different questions, answered differently. A key this build does not define is out of
// range and halts (CLAUDE.md, *Architecture*: fail loud on out-of-range values): it can only come from a state
// blob, share link or fixture written against a vocabulary this build has since changed, and
// answering `none` restores a unit whose special template the caller did state. That check and
// the vocabulary it reads are `specialUnitDef` and `SPECIAL_UNIT_DEFS` (above), so
// the page and the core identity boundary share one list. A key that is defined but not allowed
// in the selected version is version scope, not retirement — the version select really can move a
// `golem` card to MoM — so that one still clamps, and that question is the page's own.
function specialUnitAllowed(version, key, context) {
  const def = specialUnitDef(key, context);
  // The scope test itself is `specialUnitScopedToVersion` (above), beside the table
  // it reads, because `specialUnitForRoster` asks the same question of the same rows.
  return def ? specialUnitScopedToVersion(version, def) : true;
}

// Whether a custom card under `version` offers special-unit key `key`: one `specialUnitAllowed`
// allows that is not roster-only there (`specialUnitRosterOnly`). A custom card holding a
// roster-only key, as a roster card's identity carried to custom does, states none.
//
// This clamp is also the migration for CoM 1's retired custom special unit (CLAUDE.md,
// *Input/output contract*): a CoM 1 custom card saved or shared with special unit Golem or
// Catapult, which CoM 1 custom cards offered until 2026-10-23, restores as no special unit
// (`customCardIdentity`, `restoredCardIdentity` and `cardForSelection`, `page_state.js`).
function specialUnitCustomAllowed(version, key, context) {
  const def = specialUnitDef(key, context);
  return specialUnitAllowed(version, key, context) && !specialUnitRosterOnly(version, def);
}

// The shared slot's token for a projectile a record states, checked against the vocabulary the
// select's `<option>` list is built from (`SHARED_SLOT_ATTACK_TYPES`, `data.js`). A token the slot
// does not offer is a caller error rather than something to write blank.
function sharedSlotTypeForToken(token, source) {
  if (SHARED_SLOT_ATTACK_TYPES.includes(token)) return token;
  throw new Error(
    `${source}: attack type '${token}' names no type the shared slot offers `
    + `(${SHARED_SLOT_ATTACK_TYPES.join(', ')}).`);
}

// What a control holds after a value is written to it and read back, at its type in `version`
// (`controlType`, `ability_gating.js`). The card state is what the controls hold, so the pure twin
// has to state what the DOM round trip states — a `numcheck` distinguishes absent (`null`) from
// present-and-zero, a `bool` holds a boolean, and the number inputs hold what `parseInt` recovers.
// Anything else would make the pure path compute a different unit from the page's. A checkbox
// stated with anything but a boolean, or nothing, halts: a number there is a value of another
// control type, whose zero may mean marked.
function abilityControlValueRoundTrip(abil, value, version, source) {
  const type = controlType(abil, version);
  if (type === 'bool') {
    if (value === undefined) return false;
    if (typeof value !== 'boolean') {
      throw new Error(`${source}: '${abil.uiKey}' is a checkbox in ${version}, stated `
        + `${JSON.stringify(value)}; it takes true or false.`);
    }
    return value;
  }
  if (type === 'select') {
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
  if (type === 'numcheck') {
    return value == null ? null : (parseInt(value, 10) || 0);
  }
  if (type === 'num') {
    return parseInt(value === true ? 1 : (value || 0), 10) || 0;
  }
  throw new Error(`${source}: the def '${abil.key}' has control type `
    + `${JSON.stringify(type)}, which is not one of bool/select/numcheck/num.`);
}

function emptyDosSpecialBlock() {
  return {
    magnitude: 0,
    flags: Object.fromEntries(DOS_SPECIAL_CONSUMERS.map(key => [key, false])),
  };
}

// A roster's byte and flags have different record sources. An omitted byte is zero only where
// the roster states no special-value reader; the corpus census confirms that for every DOS unit.
function rosterDosSpecialBlock(abilities, byte, version, source) {
  const block = emptyDosSpecialBlock();
  if (byte != null && (!Number.isInteger(byte) || byte < 0 || byte > 255)) {
    throw new Error(`${source} states spec_att_attrib ${JSON.stringify(byte)}; `
      + 'expected an unsigned byte in 0..255.');
  }
  block.magnitude = byte == null ? 0 : byte;
  for (const key of DOS_SPECIAL_CONSUMERS) {
    const def = abilityDefByKey(key);
    if (!def) continue;
    const val = abilities[cardStateAbilityUiKey(def)];
    block.flags[key] = abilityValueIsActive(def, val, version);
  }
  if (byte == null && (Object.values(block.flags).some(Boolean)
      || DOS_GAZE_KEYS.some(key => {
        const def = abilityDefByKey(key);
        return def && abilityValueIsActive(def, abilities[cardStateAbilityUiKey(def)], version);
      }))) {
    throw new Error(`${source} omits spec_att_attrib but states a reader of that byte.`);
  }
  return block;
}

// A custom preset side may state the DOS card's byte and every consumer flag directly. An absent
// block keeps the custom card's empty block; it never reads ability-key magnitudes. A roster
// side's block is its record's (`assertPresetRosterSideStatesNoRecordPart`).
function presetDosSpecialBlock(block, fallback, version, source) {
  if (block === undefined) return fallback;
  if (!isDOSVersion(version)) {
    throw new Error(`${source}: dosSpecial is stated for ${version}, which has no DOS special block.`);
  }
  if (!block || typeof block !== 'object' || Array.isArray(block)
      || !Number.isInteger(block.magnitude) || block.magnitude < 0 || block.magnitude > 255) {
    throw new Error(`${source}: dosSpecial must state an unsigned byte magnitude (0..255) and flags; `
      + `got ${JSON.stringify(block)}.`);
  }
  const keys = [...DOS_SPECIAL_CONSUMERS];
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
  if (!isDOSVersion(version)) return;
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
  ...DOS_SPECIAL_CONSUMERS, ...DOS_GAZE_KEYS,
];

// The identity a roster record states, in the shape the card state carries: the ids, flags, base
// race and special-unit key `createRosterUnitIdentity` states (it carries `specialUnitForRoster`'s
// answer, which is not asked again here) and the record's name, with no `version`, because the
// projection supplies one, and the special-unit key clamped through `customCardIdentity` so that a
// roster-stated card and a control-stated card are clamped by one rule rather than two.
//
// The version clamp is inert on the roster — every answer `specialUnitForRoster` gives is guarded
// by a version test at least as narrow as that key's own `versions` entry — and a roster card
// keeps a key only its roster record states (`specialUnitRosterOnly`), which the custom clamp
// would drop.
function rosterCardIdentity(unit, version) {
  const stated = { ...createRosterUnitIdentity(version, unit), name: unit.name };
  return {
    ...customCardIdentity(stated, version, `Base identity from ${rosterRecordLabel(unit)}`),
    templateId: stated.templateId,
    heroTypeId: stated.heroTypeId,
    specialUnit: stated.specialUnit,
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

// A roster card of a version the DOS port supports (a support table, `dos_translate.js`) is its
// binary `unit_types` row, the one the translation loads for the card's template
// (`dosTranslateCard`): the numbers, the shared slot's type,
// and the innate controls and DOS special block the version's support table maps, each
// read off the row. An ability control the table does not map holds its off value.
//
// The row's special byte is signed; the card's magnitude states its absolute value. Every reader
// of a negative byte in the 1.31 roster reads `-abs` of it (the touch riders and the gazes,
// `DOS_SPECIAL_CONSUMERS`), so the magnitude states the same unit. The translation states a
// consumer in the support table's `specialFlagsPositiveOnly` only for a positive byte, so beside
// such a consumer the absolute value of a negative byte would state a different unit, and halts.
function dosRosterRowStatement(unit, version) {
  const source = rosterRecordLabel(unit);
  const table = dosSupportTable(version);
  const shipped = dosShippedUnitTypeRows(version).find(row => row.type === unit.templateId);
  if (!shipped) {
    throw new Error(`${source} names template ${JSON.stringify(unit.templateId)}, which the `
      + `${version} unit_types table does not have.`);
  }
  const row = dosDecodeUnitTypeRow(Uint8Array.from(shipped.bytes), version);
  const abilities = {};
  const dosSpecial = emptyDosSpecialBlock();
  for (const def of abilityUiDefs()) {
    if (!rosterRecordStatesAbility(def, version)) continue;
    const uiKey = cardStateAbilityUiKey(def);
    // An innate control is marked where the row carries any of its bits (`dosControlSections`).
    const bit = table.innate[uiKey];
    const marked = !!bit && !!(row[bit[0]] & bit[2]);
    // On a DOS card the special block, not the control, carries the shared byte.
    abilities[uiKey] = marked ? controlMarkedValue(def, controlType(def, version))
      : versionGatedClearedValue(def, version);
  }
  for (const [key, [field, bit]] of Object.entries(table.specialFlags)) {
    dosSpecial.flags[key] = !!(row[field] & bit);
  }
  const byte = row.Spec_Att_Attrib;
  const positiveOnly = table.specialFlagsPositiveOnly.filter(key => dosSpecial.flags[key]);
  if (byte < 0 && positiveOnly.length) {
    throw new Error(`${source}: the ${shipped.name} row's special byte ${byte} is negative beside `
      + `${positiveOnly.join(', ')}, whose unit its absolute value does not state.`);
  }
  dosSpecial.magnitude = Math.abs(byte);
  return {
    abilities,
    dosSpecial,
    atk: String(row.Melee),
    def: String(row.Defense),
    res: String(row.Resist),
    hp: String(row.Hits),
    figs: String(row.Figures),
    rtb: String(row.Ranged),
    rtbType: dosRangedTypeToken(row.ranged_type, version),
    // The row's one To_Hit, in the card's percentage points (`dosTranslateCard`).
    toHitMod: String(10 * row.To_Hit),
    // A DOS unit type has no To block (`applyVersionGating`).
    toBlkMod: '0',
    // Nor the modern record's named attack channels.
    modernAttacks: {
      ranged: '0', rangedType: 'none', thrown: '0', fireBreath: '0', lightningBreath: '0',
    },
  };
}

// The modern Ranged channel's projectile of roster record `unit`: its `ranged_type`, in the token
// the control offers (`cardField('rangedType')`, `fields.js`), or 'none' where it states none. A
// type the control does not offer halts.
function rosterModernRangedType(unit) {
  if (unit.ranged_type === undefined) return 'none';
  const token = RANGED_TYPE_NORMALIZE[unit.ranged_type];
  if (!fieldValues(cardField('rangedType')).includes(token)) {
    throw new Error(`${rosterRecordLabel(unit)} states ranged_type `
      + `${JSON.stringify(unit.ranged_type)}, which names no type the modern Ranged control offers.`);
  }
  return token;
}

// The other versions' roster cards, from the roster text: the ability tokens
// (`parseAbilitiesFromUnit`) and the record's stat fields.
function rosterTextStatement(unit, version) {
  const source = rosterRecordLabel(unit);
  const parsed = parseAbilitiesFromUnit(unit, version);
  const abilities = {};
  for (const abil of abilityUiDefs()) {
    if (!rosterRecordStatesAbility(abil, version)) continue;
    abilities[cardStateAbilityUiKey(abil)] =
      abilityControlValueRoundTrip(abil, parsed[abil.key], version, source);
  }
  return {
    abilities,
    dosSpecial: isDOSVersion(version)
      ? rosterDosSpecialBlock(abilities,
        rosterOptionalNumber(unit, 'spec_att_attrib', unit.spec_att_attrib, null), version, source)
      : emptyDosSpecialBlock(),
    atk: rosterCardNumber(unit, 'melee', unit.melee),
    def: rosterCardNumber(unit, 'defense', unit.defense),
    res: rosterCardNumber(unit, 'resist', unit.resist),
    hp: rosterCardNumber(unit, 'hp', unit.hp),
    figs: String(rosterOptionalNumber(unit, 'figures', unit.figures, 1) || 1),
    rtb: String(predefinedUnitRtb(unit)),
    rtbType: sharedSlotTypeForToken(predefinedUnitRtbType(unit), source),
    // `UNITS.INI` defines one `Hit=` per record and no per-channel key. That one value seeds the
    // DOS unit type's To hit and, in the modern engines, the record's one common `hitchance`.
    toHitMod: String(rosterOptionalNumber(unit, 'to_hit', unit.to_hit, 0) || 0),
    // Modern roster To Block uses the card's percentage-point delta above 30%.
    toBlkMod: String(rosterOptionalNumber(unit, 'to_block', unit.to_block, 0) || 0),
    // The modern record's named attack channels, from the `UNITS.INI` section's `Ranged`,
    // `RangedType`, `Thrown`, `FireBreath` and `LightningBreath` keys. The CoM2 translation holds
    // a roster card to its template's (`casterTranslateCard`, `caster_translate.js`).
    modernAttacks: {
      ranged: String(rosterOptionalNumber(unit, 'ranged', unit.ranged, 0)),
      rangedType: rosterModernRangedType(unit),
      thrown: String(rosterOptionalNumber(unit, 'thrown', unit.thrown, 0)),
      fireBreath: String(rosterOptionalNumber(unit, 'fire_breath', unit.fire_breath, 0)),
      lightningBreath: String(rosterOptionalNumber(unit, 'lightning_breath', unit.lightning_breath,
        0)),
    },
  };
}

// The parts of a card state a roster record states, which are the ones its selection locks: the
// ability rows `rosterRecordStatesAbility` names, by `uiKey`; the DOS special block; the identity;
// and the card fields (`CARD_FIELDS`, `fields.js`) each other part names, a record's part naming
// every field of the record (`rosterRecordCardFields`). Every other part of the card — the
// enchantment rows, the rows stating the unit's own record, the loadout, Damage Taken and the
// hero's rank and additions — is the card's own. A statement states exactly these
// (`rosterRecordStatement`), and the page's roster lock disables exactly their controls
// (`refreshUnitLockDom`, `ui_units.js`; `updateTypeVisibility`, `ui_abilities.js`).
const ROSTER_RECORD_PARTS = Object.freeze([
  'abilities', 'dosSpecial', 'identity', 'atk', 'def', 'res', 'hp', 'figs', 'rtb', 'rtbType',
  'modernAttacks', 'toHitMod', 'hitChance', 'hitMelee', 'hitRanged', 'hitThrown', 'hitBreath',
  'toBlkMod',
]);

// Whether ability row `def` states the unit's own record in `version`: an innate ability's row
// the version's control table offers under such a kind (`UNIT_RECORD_KINDS`, `control_tables.js`).
// The card states it as it does its level, and shows it beside the level (`placeAbilityItems`,
// `ui_abilities.js`).
function abilityStatesUnitRecord(def, version) {
  if (def.source !== 'ability') return false;
  const row = controlTable(version).panel.get(cardStateAbilityUiKey(def));
  return !!row && UNIT_RECORD_KINDS.includes(row.kind);
}

// Whether a roster record of `version` states ability row `def`: an innate ability's row, never an
// enchantment's, and not one stating the unit's own record (`abilityStatesUnitRecord`). An innate
// row the version does not offer is the record's, at its cleared value.
function rosterRecordStatesAbility(def, version) {
  return def.source === 'ability' && !abilityStatesUnitRecord(def, version);
}

// The card fields a roster record states, in `CARD_FIELDS` order.
function rosterRecordCardFields() {
  const parts = new Set(ROSTER_RECORD_PARTS);
  return CARD_FIELDS.filter(field => parts.has(field.record || field.key));
}

// `values` as a record statement of `version`, its parts in `ROSTER_RECORD_PARTS` order. Halts
// unless `values` states every part and nothing else, each card field of the parts and every
// ability row `rosterRecordStatesAbility` names and no other.
function rosterRecordStatementOf(values, version, source) {
  const parts = new Set(ROSTER_RECORD_PARTS);
  const missing = ROSTER_RECORD_PARTS.filter(part => values[part] === undefined);
  const extra = Object.keys(values).filter(part => !parts.has(part));
  const fields = rosterRecordCardFields().filter(field => cardFieldValue(values, field) === undefined)
    .map(field => field.record ? `${field.record}.${field.key}` : field.key);
  const stated = new Set(abilityUiDefs().filter(def => rosterRecordStatesAbility(def, version))
    .map(cardStateAbilityUiKey));
  const abilities = values.abilities || {};
  const rows = [...stated].filter(key => abilities[key] === undefined)
    .concat(Object.keys(abilities).filter(key => !stated.has(key)));
  if (missing.length || extra.length || fields.length || rows.length) {
    throw new Error(`${source}: a record statement states exactly the parts `
      + `${ROSTER_RECORD_PARTS.join(', ')} (missing: ${[...missing, ...fields].join(', ') || 'none'}; `
      + `not a part: ${extra.join(', ') || 'none'}; ability rows wrong: ${rows.join(', ') || 'none'}).`);
  }
  return Object.fromEntries(ROSTER_RECORD_PARTS.map(part => [part, values[part]]));
}

// The card a roster record states (`ROSTER_RECORD_PARTS`).
function rosterRecordStatement(unit, version) {
  const record = dosSupportTable(version) ? dosRosterRowStatement(unit, version)
    : rosterTextStatement(unit, version);
  return rosterRecordStatementOf({
    abilities: record.abilities,
    dosSpecial: record.dosSpecial,
    identity: rosterCardIdentity(unit, version),
    atk: record.atk,
    def: record.def,
    res: record.res,
    hp: record.hp,
    figs: record.figs,
    rtb: record.rtb,
    rtbType: record.rtbType,
    modernAttacks: record.modernAttacks,
    // The four modern channel modifiers have no roster source and are 0.
    toHitMod: record.toHitMod,
    hitChance: record.toHitMod,
    hitMelee: '0',
    hitRanged: '0',
    hitThrown: '0',
    hitBreath: '0',
    toBlkMod: record.toBlkMod,
  }, version, rosterRecordLabel(unit));
}

// `card` with `unit`'s record statement over it (`rosterRecordStatement`): each field the record
// states is the record's, whatever `card` held, and every other field is `card`'s. A selection
// makes its card through this (`applyRosterUnit`), and so does a restore of a saved roster card,
// which carries none of the record's fields (`savedCardState`, `restoredPageState`).
function withRosterRecordStatement(card, unit, version) {
  const statement = rosterRecordStatement(unit, version);
  return { ...card, ...statement, abilities: { ...card.abilities, ...statement.abilities } };
}

// The whole roster statement: one card state in, the state a selection of `unit` produces out.
// Version gating is not applied here: a selection's transition applies it after
// (`pageStateSelectUnit`, `page_state.js`), as a pure caller composes it,
// `applyVersionGating(applyRosterUnit(state, unit, version), version)`.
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

  // Enchantment controls and the rows stating the unit's own record are not part of a roster
  // statement and carry through untouched (`rosterRecordStatesAbility`).
  const stated = withRosterRecordStatement(state, unit, version);
  const { identity } = stated;
  const hero = state.hero === undefined ? defaultCardHeroState()
    : copyCardHeroState(state.hero, source);

  return {
    ...stated,
    hero: {
      rank: hero.rank,
      extraTalents: identity.isHero && state.identity && state.identity.isHero
        && identity.heroTypeId === state.identity.heroTypeId
        ? { ...hero.extraTalents } : {},
    },
    dmg: '0',
  };
}

// --- The preset applier ---
//
// `presetToCardState(name, preset, options)` is the whole state a preset produces — both sides'
// card states and the globals object — computed without a single DOM reference. The page applies
// a preset through it, with its own cards as the base (`pageStateApplyPreset`, `page_state.js`).
// It runs in order: the clear, each side's unit (roster or custom), the roster-side enchantment
// overlay, the fixture's own loadout, the globals tail, and version gating.
//
// A preset is applied over whatever the card already holds, and the one field a preset never
// writes keeps its previous value. `options.base` is where a caller states that starting point;
// without one the applier starts from a custom default
// card, which is **not** the card a fresh page holds — see `presetDefaultCardState`. The fields
// this can differ on are named there too.
//
// The fixture's own vocabulary check for the modern Ranged projectile: the values the control
// offers (`cardField('rangedType')`, `fields.js`).
function presetModernRangedToken(token, source) {
  const offered = fieldValues(cardField('rangedType'));
  if (!offered.includes(token)) {
    throw new TypeError(
      `${source}: the modern Ranged channel states projectile type ${JSON.stringify(token)}, `
      + `which names no type the control offers (${offered.join(', ')}). A channel with no `
      + `projectile states 'none'.`);
  }
  return token;
}

// The conversion of the Level values Ultra Elite and Champion, which the DOS versions do not
// offer because they state a level no base experience gives (`cardLevelOptions`, `fields.js`).
// Ultra Elite is Elite with the owner's Warlord retort, and Champion Elite with the Warlord retort
// and Crusade, the mapping the user approved on 2026-09-30: `Calc_Unit_Level` adds one level for
// each (`Reference docs/DOS reconstructed/unitcalc.c`, 131:0x977C1, 0x97809, the same in CP 1.60
// and CoM 1). Returns `{ level, warlordRetort, crusade }` for a retired value under such a
// version and null otherwise. Every conversion runs through this one mapping: a switch into the
// version, of the card (`pageStateSetVersion`) and of the matrix rows (`migratedMatrixLevel`,
// `page_state.js`), and a saved state or share link restored under it (`migratedSavedLevels`, `page_state.js`).
// The modern versions offer neither value either, and convert none: a saved state holding one
// halts the restore and is discarded (user, 2026-11-04).
function migrateRetiredLevel(level, version) {
  if (!isDOSVersion(version)) return null;
  if (level === 'ultra_elite') return { level: 'elite', warlordRetort: true, crusade: false };
  if (level === 'champion') return { level: 'elite', warlordRetort: true, crusade: true };
  return null;
}

// **A fixture states its version's own unit record and only that one.** The two engine families
// keep different attack and To Hit records — the DOS shared `rtb`/`rtbType` slot and its
// melee/shared To Hit pair against the modern record's four named channels and its common
// `hitchance` with four channel modifiers — and naming the other family's field wrote a hidden
// control nothing reads. That would be a silent no-op, so it halts the run instead (CLAUDE.md,
// *Architecture*: fail loud on out-of-range values).
//
// A modern fixture states its attack channels through `modernAttacks`, never through the DOS
// pair, so the modern record's shared slot stays empty in a modern run.
//
// `toHitRtbMod` is a fixture input no DOS card states; it stays in the DOS list, so a modern
// fixture naming it halts here.
const DOS_ONLY_FIXTURE_FIELDS = ['toHitMod', 'toHitRtbMod', 'rtb', 'rtbType'];
const MODERN_ONLY_FIXTURE_FIELDS = ['hitChance', 'hitMelee', 'hitRanged', 'hitThrown',
  'hitBreath', 'modernAttacks'];

function assertFixtureMatchesVersionRecord(name, prefix, side, version) {
  const modern = isModernVersion(version);
  const foreign = (modern ? DOS_ONLY_FIXTURE_FIELDS : MODERN_ONLY_FIXTURE_FIELDS)
    .filter(field => Object.prototype.hasOwnProperty.call(side, field));
  // A modern field the version does not offer (`cardFieldOffered`, `fields.js`) has no control.
  const withheld = modern ? CARD_FIELDS.filter(field => !cardFieldOffered(field, version)
    && Object.prototype.hasOwnProperty.call(side, field.key)).map(field => field.key) : [];
  if (withheld.length) {
    throw new Error(`Preset '${name}' side ${prefix}: ${version} offers no control for `
      + `${withheld.join(', ')}, so nothing would read the value.`);
  }
  if (foreign.length === 0) return;
  throw new Error(
    `Preset '${name}' side ${prefix}: ${version} carries the ${modern ? 'modern' : 'DOS'} unit `
    + `record, so ${foreign.join(', ')} name${foreign.length === 1 ? 's' : ''} no card field it `
    + `has and nothing would read the value. `
    + `Expected ${(modern ? MODERN_ONLY_FIXTURE_FIELDS : DOS_ONLY_FIXTURE_FIELDS).join(', ')}.`);
}

// Every ability control at the value the fixture states for it, a control the fixture does not
// name at the def's own off value. Values are stated the way a control round-trips them, so the
// state is what the controls would hold.
//
// A fixture can address an enchantment through its distinct uiKey when its key also names an
// innate ability. This keeps DOS holyBonus in the marked half without restating the retired
// innate ability key. The key spelling reaches the enchantment only where it is unambiguous:
// `assertPresetAbilityKeysUnambiguous` halts on it where the version offers both controls.
function presetAbilityStatedKey(abil, stated) {
  const uiKey = cardStateAbilityUiKey(abil);
  return abil.source === 'enchantment' && uiKey !== abil.key
    && Object.prototype.hasOwnProperty.call(stated, uiKey)
    ? uiKey : abil.key;
}

function presetAbilityStatedValue(abil, stated) {
  return stated[presetAbilityStatedKey(abil, stated)];
}

// A fixture key that names both an innate control and a request control the version offers (on
// MoM 1.31, `fear` names Cause Fear and Cloak of Fear) says nothing about which one it means, so
// a fixture stating it without the request control's own key halts.
function assertPresetAbilityKeysUnambiguous(abilities, version, source) {
  const stated = abilities || {};
  const ambiguous = abilityUiDefs().filter(abil => {
    const uiKey = cardStateAbilityUiKey(abil);
    return abil.source === 'enchantment' && uiKey !== abil.key
      && Object.prototype.hasOwnProperty.call(stated, abil.key)
      && !Object.prototype.hasOwnProperty.call(stated, uiKey)
      && !abilityVersionGated(abil, version)
      && abilityUiDefs().some(innate => innate.source === 'ability'
        && cardStateAbilityUiKey(innate) === abil.key && !abilityVersionGated(innate, version));
  });
  if (ambiguous.length) {
    throw new Error(`${source}: ${version} offers both an innate control and a request control `
      + `under ${ambiguous.map(abil => abil.key).join(', ')}. State the request control as `
      + `${ambiguous.map(abil => cardStateAbilityUiKey(abil)).join(', ')} beside it.`);
  }
}

function presetAbilityValues(abilities, values, version, source) {
  const stated = values || {};
  const next = { ...abilities };
  for (const abil of abilityUiDefs()) {
    next[cardStateAbilityUiKey(abil)] =
      abilityControlValueRoundTrip(abil, presetAbilityStatedValue(abil, stated), version, source);
  }
  return next;
}

// A fixture naming a roster unit states none of the parts its record states
// (`ROSTER_RECORD_PARTS`): a card stating its own would differ from the record it names, and a
// save and restore would replace it with the record's. A top-level key names a part, or the
// identity through one of its fixture spellings (`PRESET_IDENTITY_KEYS`). An ability key names
// each def that reads it (`presetAbilityStatedKey`); it states an innate row the record states
// (`rosterRecordStatesAbility`) unless a control the version offers and the record does not state
// reads it, which is the overlay's. Where the version offers both under one key and the key alone
// is stated, `assertPresetAbilityKeysUnambiguous` has halted first.
function assertPresetRosterSideStatesNoRecordPart(fixture, unitName, version, source) {
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const topLevel = [
    ...ROSTER_RECORD_PARTS.filter(part => part !== 'abilities' && part !== 'identity'),
    ...PRESET_IDENTITY_KEYS,
  ].filter(key => has(fixture, key));
  const stated = fixture.abilities || {};
  const cardOwned = new Set(abilityUiDefs()
    .filter(abil => !rosterRecordStatesAbility(abil, version) && !abilityVersionGated(abil, version))
    .map(abil => presetAbilityStatedKey(abil, stated)));
  const rows = [...new Set(abilityUiDefs().filter(abil => rosterRecordStatesAbility(abil, version))
    .map(abil => presetAbilityStatedKey(abil, stated))
    .filter(key => has(stated, key) && !cardOwned.has(key)))];
  if (!topLevel.length && !rows.length) return;
  throw new Error(`${source} names roster unit '${unitName}', whose record states `
    + [...topLevel, ...rows.map(key => `abilities.${key}`)].join(', ')
    + '; a fixture beside a roster unit states only what the record does not.');
}

// The roster side's overlay: the ability controls the record does not state — the request
// controls and the rows stating the unit's own record — and only the keys the fixture actually
// names. A roster selection has just restated every ability row the record states, and those
// stay roster-owned (`assertPresetRosterSideStatesNoRecordPart`). `hasOwnProperty` rather than a
// truthiness test, because a control a fixture explicitly states as off is a statement too.
function applyPresetRosterSideOverlay(abilities, values, version, source) {
  const stated = values || {};
  if (!values) return { ...abilities };
  const next = { ...abilities };
  for (const abil of abilityUiDefs()) {
    if (rosterRecordStatesAbility(abil, version)
        || !Object.prototype.hasOwnProperty.call(stated, presetAbilityStatedKey(abil, stated))) {
      continue;
    }
    next[cardStateAbilityUiKey(abil)] = abilityControlValueRoundTrip(abil,
      presetAbilityStatedValue(abil, stated), version, source);
  }
  return next;
}

// The custom default card: every card field at its off value (`CARD_FIELDS`, `fields.js`), no
// abilities and a custom identity. A preset caller stating no base starts here; the page's
// default-state builder starts here before applying its default roster selections.
//
// It is **not** the state a fresh page has.
// `defaultPageState` (`page_state.js`) applies `DEFAULT_UNITS`, so a fresh load
// and the Reset button both finish with Hell Hounds and War Bears. The page passes its own cards
// as the `base`; control-free preset callers such as `tools/preset_checks.js` can omit one.
//
// A preset restates every field of both cards except one, so this is the whole surface on which
// `options.base` can change the answer: `modernAttacks`, on a **custom** side under a **DOS**
// version. The applier states the modern channels solely in a modern run, so there a DOS preset
// inherits whatever the previous unit left. Nothing reads it — the DOS engine translation
// (`dos_translate.js`) reads no modern record — so it moves no number, but it is a real state
// difference. A roster side is not affected: `applyRosterUnit` states all four channels in every
// version.
//
// Everything else — every stat, every ability row, both special blocks, the identity, the
// loadout, `cityPosition`, `dmg` and all of `globals` — is written unconditionally by the sequence
// below.
//
// It is named here as the surface a caller's `base` can reach: a chained run of the corpus and
// an independent one may finish on different card states there, and
// `tests/preset-equivalence-gate.spec.js` asserts that no such difference reaches what the card
// publishes.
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
  const source = `Default card state for side ${prefix}`;
  return {
    prefix,
    abilities: presetAbilityValues({}, {}, version, source),
    dosSpecial: emptyDosSpecialBlock(),
    ...cardFieldsState(field => fieldControlValue(field, fieldOffValue(field))),
    hero: defaultCardHeroState(),
    identity: customCardIdentity({}, version, source),
  };
}

// A field's value as a fixture states it, as its control holds it. A tick must be a boolean and a
// select's value one it offers; a number must be an integer, and a card field's may lie outside
// its control's range: the paused versions' fixtures state Hit Points and Defense of 100, To hit
// of -30 and a ranged To hit of 80, which the card carries to the engine as stated. Anything else
// halts.
function presetFieldValue(field, value, source, { anyInteger = false } = {}) {
  const offence = anyInteger && field.type === 'num'
    ? (Number.isInteger(Number(value)) && String(value).trim() !== '' ? null
      : `${field.key}=${describeStatedValue(value)} (an integer)`)
    : fieldValueOffence(field, value);
  if (offence) throw new TypeError(`${source} states ${offence}.`);
  return fieldControlValue(field, value);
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
  // statement is complete: an unnamed channel is empty. Off the modern versions nothing is
  // stated here at all, so the base state's channels stand — see `presetDefaultCardState`.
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
  const abilities = presetAbilityValues(state.abilities, s.abilities, version, source);
  const scalars = Object.fromEntries(CARD_FIELDS.filter(field => !field.record)
    .map(field => [field.key, presetFieldValue(field, s[field.key], source, { anyInteger: true })]));
  return {
    ...state,
    hero: defaultCardHeroState(),
    abilities,
    // The DOS block is stated separately below; ability values cannot seed its byte.
    dosSpecial: emptyDosSpecialBlock(),
    identity,
    ...scalars,
    modernAttacks,
  };
}

// The battlefield-wide statement, `applyPreset`'s globals tail as one object: each field the
// preset states, as its control holds it, and each it does not at its off value (`GLOBAL_FIELDS`,
// `fields.js`). A value the control does not offer halts.
//
// `perSide` is not read from the preset: the cross-side enchantments are ability controls on
// an owner's panel (`CROSS_SIDE_ENCHANTMENT_KEYS`), so the finished card states are what state
// them, and `preset.eternalNight` has already been written into the owning side's abilities by the
// caller below.
function presetGlobals(preset, version, states) {
  const globals = { version };
  for (const field of GLOBAL_FIELDS) {
    const stated = preset[field.key];
    globals[field.key] = presetFieldValue(field,
      stated === undefined ? fieldOffValue(field) : stated, `Preset globals for ${version}`);
  }
  return { ...globals, perSide: cardStatesPerSide(states) };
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

// The roster records a version ships. They are core data (`VERSION_DATA`, `data.js`), so the
// applier reads them itself rather than through a provider that could ignore the version it is
// given; `loadUnitDatabase` (`ui_units.js`) is the page's caching caller rather than the source.
function rosterRecordsForVersion(version) {
  const data = VERSION_DATA[version];
  if (!data) {
    throw new Error(
      `rosterRecordsForVersion: no roster for game version '${version}' `
      + `(expected one of ${Object.keys(VERSION_DATA).join(', ')}).`);
  }
  return Object.values(data);
}

// The versions whose fixtures each state a `summary`: the one line the preset browser shows a
// fan, with `desc`, the engine rationale, in its hover.
const PRESET_SUMMARY_VERSIONS = new Set(['mom_1.31']);

// Halts unless every fixture of `presets` states a game version `VERSION_DATA` has, every fixture
// of a `PRESET_SUMMARY_VERSIONS` version states a one-line summary, every key of the preset
// browser's tree `tree` (TEST_TREE) names a fixture, and every fixture is in the tree.
// The tree is page data, but the runners that walk the corpus check it as the drawer does, so the
// rule is stated here.
function assertPresetCorpus(presets, tree) {
  for (const [name, preset] of Object.entries(presets)) {
    if (typeof preset.version !== 'string' || !VERSION_DATA[preset.version]) {
      throw new Error(`Preset '${name}' states game version ${JSON.stringify(preset.version)}, `
        + `which names none of ${Object.keys(VERSION_DATA).join(', ')}.`);
    }
    const summary = preset.summary;
    if (summary === undefined) {
      if (PRESET_SUMMARY_VERSIONS.has(preset.version)) {
        throw new Error(`Preset '${name}' (${preset.version}) states no summary.`);
      }
    } else if (typeof summary !== 'string' || !summary.trim() || /[\r\n]/.test(summary)) {
      throw new Error(`Preset '${name}' states summary ${JSON.stringify(summary)}, which is not `
        + 'one non-empty line.');
    }
  }
  const grouped = new Set();
  for (const group of tree) {
    for (const sub of group.subs) {
      for (const key of sub.keys) {
        if (!Object.prototype.hasOwnProperty.call(presets, key)) {
          throw new Error(`TEST_TREE '${group.name}' / '${sub.name}' names ${key}, which no `
            + 'preset defines.');
        }
        grouped.add(key);
      }
    }
  }
  const ungrouped = Object.keys(presets).filter(name => !grouped.has(name));
  if (ungrouped.length) {
    throw new Error(`${ungrouped.length} preset(s) in no TEST_TREE group: `
      + `${ungrouped.slice(0, 8).join(', ')}.`);
  }
}

// The whole applier. Options:
//
//  - `base`       — `{ a, b }` card states the preset is applied over. Defaults to
//                   the custom default card, which is not the one a fresh page holds; see
//                   `presetDefaultCardState` for that and for the one field `base` can change.
function presetToCardState(name, preset, options = {}) {
  if (typeof name !== 'string' || !name) {
    throw new Error('presetToCardState: the preset name is '
      + JSON.stringify(name) + ', which is not a name.');
  }
  if (!preset || typeof preset !== 'object' || Array.isArray(preset)) {
    throw new Error(`presetToCardState('${name}'): the fixture is `
      + JSON.stringify(preset) + ', which is not a preset object.');
  }
  const { base } = options;
  const version = preset.version;
  if (typeof version !== 'string' || !VERSION_DATA[version]) {
    throw new Error(`presetToCardState('${name}'): the fixture states game version `
      + `${JSON.stringify(version)}, which names none of `
      + `${Object.keys(VERSION_DATA).join(', ')}.`);
  }

  // Every ability row of both sides cleared, before either side is stated. It is what makes the
  // roster path's narrow overlay meaningful: the rows the record does not state are empty when
  // `applyRosterUnit` restates the ones it does, so only the fixture's own survive.
  const states = {};
  for (const prefix of ['a', 'b']) {
    const start = (base && base[prefix]) || presetDefaultCardState(prefix, version);
    states[prefix] = {
      ...start,
      prefix,
      abilities: presetAbilityValues(start.abilities, {}, version,
        `Preset '${name}' side ${prefix}`),
    };
  }

  // Each side's unit, roster or custom. A fixture naming a roster unit is
  // asserting a number about *that record*, so a name the version's roster does not carry halts
  // rather than falling back to the fixture's stat block, and so does a part of the record the
  // fixture states itself.
  for (const prefix of ['a', 'b']) {
    const fixture = preset[prefix] || {};
    const source = `Preset '${name}' side ${prefix}`;
    assertPresetDosSpecialSpelling(fixture.abilities, version, source);
    assertPresetAbilityKeysUnambiguous(fixture.abilities, version, source);
    const unitName = preset[prefix + 'UnitName'];
    if (unitName) {
      const match = rosterRecordsForVersion(version).find(u => u.name === unitName);
      if (!match) {
        throw new Error(
          `Preset '${name}': roster unit '${unitName}' is not in the ${version} roster.`);
      }
      assertPresetRosterSideStatesNoRecordPart(fixture, unitName, version, source);
      states[prefix] = applyRosterUnit(states[prefix], match, version);
    } else {
      states[prefix] = presetCustomCardState(states[prefix], name, prefix, fixture, version);
      states[prefix].dosSpecial = presetDosSpecialBlock(fixture.dosSpecial,
        states[prefix].dosSpecial, version, source);
    }
  }

  // The roster side's overlay, after both sides are stated.
  for (const prefix of ['a', 'b']) {
    if (!preset[prefix + 'UnitName']) continue;
    states[prefix].abilities = applyPresetRosterSideOverlay(states[prefix].abilities,
      preset[prefix] && preset[prefix].abilities, version, `Preset '${name}' side ${prefix}`);
  }

  // The identity block. A custom side already carries `presetIdentity`'s answer — the whole one,
  // the fixture's display name included — which is what the page rebuilds here from the
  // controls it wrote. A roster side keeps the record's identity, which is why the page's loop
  // skips it.

  // The fixture's own level, weapon, armor and Damage Taken. `applyRosterUnit` states no loadout,
  // so a roster side's Level, Weapon and Armor start from the custom default's (`UNIT_DEFAULTS`),
  // as a custom side's do in `presetCustomCardState`. `applyPreset` writes the fixture's own for
  // both paths, so a roster fixture can state a level, an armor, or a wounded roster unit.
  for (const prefix of ['a', 'b']) {
    const fixture = preset[prefix];
    if (preset[prefix + 'UnitName']) {
      for (const key of ['level', 'weapon', 'armor']) states[prefix][key] = UNIT_DEFAULTS[key];
    }
    states[prefix].hero = fixture && Object.prototype.hasOwnProperty.call(fixture, 'hero')
      ? copyCardHeroState(fixture.hero, `Preset '${name}' side ${prefix}`)
      : defaultCardHeroState();
    if (fixture && fixture.level) states[prefix].level = String(fixture.level);
    if (fixture && fixture.weapon) states[prefix].weapon = String(fixture.weapon);
    if (fixture && fixture.armor) states[prefix].armor = String(fixture.armor);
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


  // Version gating, last, through `abilityVersionGated` (`ability_gating.js`) — the one gating
  // test there is.
  const gated = {
    a: applyVersionGating(states.a, version),
    b: applyVersionGating(states.b, version),
  };
  const globals = applyGlobalVersionGating(presetGlobals(preset, version, gated));

  return { version, a: gated.a, b: gated.b, globals };
}
