// --- Field registry ---
//
// The globals frame's fields and the card's own scalar fields, one row each: the state key, the
// control type, and the values the control offers — `options` as `[value, label]`, or the
// integer range `min` to `max`. Everything that states, reads, writes or checks one of these
// fields loops over its row rather than spelling it again: the page builds the globals frame and
// the card panels' controls from the rows (`buildGlobalsFrame`, `buildCardPanel`, `ui_card.js`),
// the matrix its property rows (`MATRIX_GLOBAL_DEFS`, `matrixPropertyDef`,
// `ui_matrix_properties.js`), and the readers, writers and checks of the card state and the
// globals are loops over them.
//
// What a row does not state: a global's label and description in a version, and whether the
// version offers it, are its control table's (`control_tables.js`; `globalControlLabel` and
// `globalEnchantmentAllowedForVersion`, `ability_gating.js`). A card field's label and
// description are the card panel's (`buildCardPanel`) and, for the conditions, the condition
// descriptions (`conditionControlTooltip`, `ui_abilities.js`).
//
// A value in a card state or a globals object is what its control holds: a tick a boolean, a
// select's value or a number field's text a string. A matrix row holds a number field's value as
// a number (`ui_matrix_properties.js`).
//
// A field's off value is the value a statement that names it not takes: the tick unticked, a
// select's first option, and a number field's integer nearest zero in its range. It is the value
// a fixture that does not state the field gets (`presetGlobals`, `presetDefaultCardState`,
// `card_state.js`), the value the version gating clears a withheld global to
// (`applyGlobalVersionGating`), and the value a matrix row the user has not enabled reads.
//
// Global row fields:
//   frame   the globals frame's row that shows it (`GLOBALS_FRAME_ROWS`, `ui_card.js`);
//   realm   the realm whose colour the frame gives the label;
//   city    marking the field off its off value states a city on the combat square (CLAUDE.md,
//           *Rulings*; `globalsStateCity`, `card_state.js`);
//   matrix  how the matrix states it: absent, a property row the user adds; `ranged`, a row the
//           ranged matrix requires and the melee matrix omits; `city`, a row the user does not
//           add, shown exactly while the matrix states a city; false, not a matrix row (the matrix
//           mode states it);
//   optionVersions  a select's option values that only some versions offer, each with the
//           versions offering it (`fieldOptions`); `options` holds every version's;
//   unofferedAs     each such value by the value a version that does not offer it states it as,
//           on a switch to that version (`globalsInVersionRange`, `page_state.js`).
// Global and card row fields:
//   maxIn   a number field's highest value by version, where a version's control offers fewer than
//           `max` (`fieldNumberRange`);
//   minIn   likewise its lowest value by version, above `min`;
// Card row fields:
//   control       the card control's id after the side prefix;
//   step          where present, the number field offers only the multiples of it in its range;
//   record        the card-state record holding the field, where it is not a top-level field;
//   hidden        option values the control offers without showing them;
//   levelOptions  the version's options, where they depend on the version;
//   matrix        `{ key, label, offered }`: the matrix property row stating the field for every
//                 unit of a side, its key and label there, and the versions it is offered in.

// Card and matrix number controls offer the same integer-range rule: the integers from `min` to
// `max`, or, where the range states a `step`, the multiples of it there. Empty text, fractions,
// values outside the stated range and values off the step are refused, never rounded or clamped.
function numberControlEntry(range, text) {
  if (!Number.isInteger(range.min) || !Number.isInteger(range.max)) {
    throw new Error('Number control states no integer min and max.');
  }
  if (range.step !== undefined && !(Number.isInteger(range.step) && range.step > 0)) {
    throw new Error(`Number control states step ${JSON.stringify(range.step)}.`);
  }
  if (typeof text !== 'string' && typeof text !== 'number') return null;
  const trimmed = String(text).trim();
  const value = trimmed === '' ? NaN : Number(trimmed);
  return Number.isInteger(value) && value >= range.min && value <= range.max
    && (range.step === undefined || value % range.step === 0) ? value : null;
}

// The values a number range offers, as a restore's offence and an entry's refusal name them.
function numberRangeText(range) {
  return range.step === undefined ? `integers ${range.min} to ${range.max}`
    : `multiples of ${range.step} from ${range.min} to ${range.max}`;
}
function numberEntryPrompt(range) {
  return range.step === undefined ? `Enter a whole number from ${range.min} to ${range.max}.`
    : `Enter a multiple of ${range.step} from ${range.min} to ${range.max}.`;
}


// The Level control's options, as `[value, label]`, in every version. A DOS version's control
// states the base experience the XP bands give a normal unit, Recruit to Elite: the stored level
// is `Calc_Unit_Level` of it, Heroism, Crusade and the owner's Warlord retort (CLAUDE.md,
// *Rulings*), and the last two are their own controls there. A modern version's control states the
// experience of a level `UnitEXPToLevel` gives a unit that is no hero, Recruit to Elite
// (`@Vars@MaxNormalLevel` 4, `casterSupportTable`, `caster_translate.js`; Warlord's `MODDING.INI`
// `MaxUnitLevel=4`), and the Warlord retort and Crusade are their own controls there too. The
// options past Elite name the levels Crusade's and the Warlord retort's increments reach
// (`NORMAL_LEVEL_NAMES`, `ui_card.js`), which no version's control offers. Each version names the
// first level Recruit: MoM 1.31's WIZARDS.EXE DS:3F46's first pointer at file 0x2D973
// (F41.1-labels.evidence.md), CoM 1's likewise, and CoM2's `[UI]` `UnitLevelName1`
// (`ini_com2.js`). The saved-state key remains `normal`.
const CARD_LEVEL_OPTIONS = Object.freeze([['normal', 'Recruit'], ['regular', 'Regular'],
  ['veteran', 'Veteran'], ['elite', 'Elite'], ['ultra_elite', 'Ultra Elite'],
  ['champion', 'Champion']]);
const BASE_EXPERIENCE_OPTIONS = 4;
function cardLevelOptions() {
  return CARD_LEVEL_OPTIONS.slice(0, BASE_EXPERIENCE_OPTIONS);
}

// The shared slot's labels, by the tokens it offers (`SHARED_SLOT_ATTACK_TYPES`, `data.js`), and
// the modern Ranged channel's (`MODERN_RANGED_TYPES`).
const ATTACK_TYPE_LABELS = Object.freeze({
  none: 'None', missile: 'Missile', boulder: 'Boulder', magic_c: 'Magic (C)',
  magic_n: 'Magic (N)', magic_s: 'Magic (S)', thrown: 'Thrown', fire: 'Fire',
  lightning: 'Lightning', gaze_stoning: 'Stoning Gaze', gaze_multiple: 'Multiple Gaze',
  gaze_death: 'Death Gaze', magic: 'Magic', magic_lightning: 'Magic lightning',
});
function attackTypeOptions(tokens) {
  return tokens.map(token => {
    if (!Object.hasOwn(ATTACK_TYPE_LABELS, token)) {
      throw new Error(`Field registry: attack type '${token}' has no label.`);
    }
    return [token, ATTACK_TYPE_LABELS[token]];
  });
}

// Freezes a row, and halts on one that states no control type the registry knows, or a select
// without options, or a number field without an integer range or with an off value outside it.
function fieldRow(row) {
  const where = `Field registry: '${row.key}'`;
  if (row.type === 'select') {
    if (!Array.isArray(row.options) || !row.options.length) throw new Error(`${where} states no options.`);
    row.options = Object.freeze(row.options.map(option => Object.freeze([...option])));
    const values = row.options.map(([value]) => value);
    if (row.optionVersions !== undefined) {
      if (!Object.entries(row.optionVersions).every(([value, versions]) => values.includes(value)
        && value !== values[0] && Array.isArray(versions) && versions.length)) {
        throw new Error(`${where} states a version's option outside its options.`);
      }
      row.optionVersions = Object.freeze(Object.fromEntries(Object.entries(row.optionVersions)
        .map(([value, versions]) => [value, Object.freeze([...versions])])));
    }
    if (row.unofferedAs !== undefined && !(row.optionVersions
      && Object.keys(row.optionVersions).every(value => Object.hasOwn(row.unofferedAs, value)
        && values.includes(row.unofferedAs[value])
        && !Object.hasOwn(row.optionVersions, row.unofferedAs[value])))) {
      throw new Error(`${where} states no option every version offers for each version's option.`);
    }
  } else if (row.type === 'num') {
    if (!Number.isInteger(row.min) || !Number.isInteger(row.max) || row.min > row.max) {
      throw new Error(`${where} states no integer range.`);
    }
    if (row.maxIn !== undefined) {
      if (row.step !== undefined || !Object.values(row.maxIn).every(max => Number.isInteger(max)
        && max >= Math.max(row.min, row.off ?? row.min) && max < row.max)) {
        throw new Error(`${where} states a version's highest value outside its range.`);
      }
      row.maxIn = Object.freeze({ ...row.maxIn });
    }
    if (row.minIn !== undefined) {
      if (row.step !== undefined || !Object.entries(row.minIn).every(([version, min]) =>
        Number.isInteger(min) && min > row.min
        && min <= (row.maxIn && Object.hasOwn(row.maxIn, version) ? row.maxIn[version] : row.max))) {
        throw new Error(`${where} states a version's lowest value outside its range.`);
      }
      row.minIn = Object.freeze({ ...row.minIn });
    }
    if (row.step !== undefined && !(Number.isInteger(row.step) && row.step > 0
      && row.min % row.step === 0 && row.max % row.step === 0)) {
      throw new Error(`${where} states a step its range does not end on.`);
    }
    if (row.off !== undefined && !(Number.isInteger(row.off) && row.off >= row.min && row.off <= row.max
      && (row.step === undefined || row.off % row.step === 0))) {
      throw new Error(`${where} states an off value its control does not offer.`);
    }
  } else if (row.type !== 'bool') {
    throw new Error(`${where} has control type ${JSON.stringify(row.type)}.`);
  }
  return Object.freeze(row);
}

// Warlord's City walls options that also state the combat city's Moats, `BMoats` (41), by the
// walls each states: Fortification requires City Walls and replaces it (`buildings.ini` [41]
// `Requirement1=37`, `Replaces=37`), so a city has Moats only with walls.
const CITY_WALLS_WITH_MOATS = Object.freeze({ damaged_moats: 'damaged', intact_moats: 'intact' });
// The walls a City walls value states, without its Moats.
function cityWallsCondition(value) {
  return Object.hasOwn(CITY_WALLS_WITH_MOATS, value) ? CITY_WALLS_WITH_MOATS[value] : value;
}
// Whether a City walls value states Moats.
function cityWallsMoats(value) {
  return Object.hasOwn(CITY_WALLS_WITH_MOATS, value);
}

// In the globals frame's order (`buildGlobalsFrame`, `ui_card.js`), which is also the order a
// globals object states them in and the matrix offers them in. Each frame row's fields are
// contiguous.
const GLOBAL_FIELDS = Object.freeze([
  { key: 'rangedCheck', type: 'bool', frame: 'attack', matrix: false },
  // CoM2 and Warlord offer 3 to 9: `click_squares` (native/caster/click.c) establishes no square
  // beyond 9, and 3 states any distance from 1 to 3, below `RangedPenalty`'s start at 4.
  { key: 'rangedDist', type: 'num', min: 1, max: 99, off: 2,
    minIn: { 'com2_1.05.11': 3, 'com2_warlord_1.5.12.9': 3 },
    maxIn: { 'com2_1.05.11': 9, 'com2_warlord_1.5.12.9': 9 }, frame: 'attack', matrix: 'ranged' },
  { key: 'trueLight', type: 'bool', frame: 'battlefield', realm: 'life' },
  { key: 'darkness', type: 'bool', frame: 'battlefield', realm: 'death' },
  // MoM 1.31 and CP 1.60: whether player 0 holds Eternal Night.
  { key: 'eternalNightHeld', type: 'bool', frame: 'battlefield', realm: 'death' },
  // CoM 1 and CoM2: the number of players who own neither card's side and hold Eternal Night;
  // CoM 1's control states 0 to 3, CoM2's 0 to 12 (CLAUDE.md, *Rulings*).
  { key: 'eternalNightOthers', type: 'num', min: 0, max: 12, maxIn: { 'com_6.08': 3 },
    frame: 'battlefield', realm: 'death' },
  // CoM2: whether a player who owns neither card's side holds Ruler of Underworld.
  { key: 'rulerOfUnderworldOther', type: 'bool', frame: 'battlefield', realm: 'death' },
  { key: 'warpReality', type: 'bool', frame: 'battlefield', realm: 'chaos' },
  { key: 'chaosConjunction', type: 'bool', frame: 'battlefield', realm: 'chaos' },
  // Warlord: the number of players holding Hurricane.
  { key: 'hurricaneHolders', type: 'num', min: 0, max: 2, frame: 'battlefield', realm: 'nature' },
  // The Bad Moon, Good Moon and Conjunction of Nature events.
  { key: 'badMoon', type: 'bool', frame: 'battlefield', realm: 'death' },
  { key: 'goodMoon', type: 'bool', frame: 'battlefield', realm: 'life' },
  { key: 'natureConjunction', type: 'bool', frame: 'battlefield', realm: 'nature' },
  // CoM2: Blur in the tactical defender's army.
  { key: 'defenderBlur', type: 'bool', frame: 'battlefield', realm: 'sorcery' },
  // The number of wizards holding Chaos Surge; CoM 1's control states 0 to 5, CoM2's 0 to 14
  // (CLAUDE.md, *Rulings*).
  { key: 'chaosSurge', type: 'num', min: 0, max: 99,
    maxIn: { 'com_6.08': 5, 'com2_1.05.11': 14, 'com2_warlord_1.5.12.9': 14 },
    frame: 'battlefield', realm: 'chaos' },
  // MoM 1.31: whether player 0 holds Chaos Surge; CP 1.60: whether any wizard does.
  { key: 'chaosSurgeHeld', type: 'bool', frame: 'battlefield', realm: 'chaos' },
  // The number of wizards holding the Blazing Eyes global (Chaos Embrace in Warlord).
  { key: 'blazingEyes', type: 'num', min: 0, max: 14, frame: 'battlefield', realm: 'chaos' },
  { key: 'nodeAura', type: 'select', frame: 'battlefield',
    options: [['none', 'None'], ['chaos', 'Chaos'], ['nature', 'Nature'], ['sorcery', 'Sorcery']] },
  { key: 'poxHost', type: 'bool', frame: 'battlefield' },
  // Warlord: the game option Uphill Battle, by the strategic side the computer plays against a
  // human, or none where the option is off (CLAUDE.md, *Rulings*).
  { key: 'uphillBattle', type: 'select', frame: 'battlefield',
    options: [['none', 'None'], ['attacker', 'AI attacker'], ['defender', 'AI defender']] },
  // Warlord: the combat tile and its mineral (CLAUDE.md, *Rulings*: the Warlord terrain and
  // mineral Rulings).
  { key: 'combatTile', type: 'select', frame: 'battlefield', options: WARLORD_COMBAT_TILES },
  { key: 'combatMineral', type: 'select', frame: 'battlefield', options: WARLORD_MINERALS },
  // Warlord's City walls also states the combat city's Moats (CITY_WALLS_WITH_MOATS).
  { key: 'cityWalls', type: 'select', frame: 'city',
    options: [['none', 'None'], ['damaged', 'Damaged'], ['intact', 'Intact'],
      ['damaged_moats', 'Damaged + Moats'], ['intact_moats', 'Intact + Moats']],
    optionVersions: Object.fromEntries(Object.keys(CITY_WALLS_WITH_MOATS)
      .map(value => [value, ['com2_warlord_1.5.12.9']])),
    unofferedAs: CITY_WALLS_WITH_MOATS, city: true },
  { key: 'wallOfFire', type: 'bool', frame: 'city', realm: 'chaos', city: true },
  { key: 'wallOfDarkness', type: 'bool', frame: 'city', realm: 'death', city: true },
  { key: 'heavenlyLight', type: 'bool', frame: 'city', realm: 'life', city: true },
  { key: 'cloudOfShadow', type: 'bool', frame: 'city', realm: 'death', city: true },
  { key: 'flyingFortress', type: 'bool', frame: 'city', realm: 'sorcery', city: true },
  // Warlord: the combat city's Dishearten Prophecy, and its Hillfort, Baray and Hive Network
  // buildings.
  { key: 'disheartenProphecy', type: 'bool', frame: 'city', city: true },
  { key: 'hillfort', type: 'bool', frame: 'city', city: true },
  { key: 'baray', type: 'bool', frame: 'city', city: true },
  { key: 'hiveNetwork', type: 'bool', frame: 'city', city: true },
  // Warlord: the strategic attacker's Gospel of Evangelism and Pestilence on the combat city, and
  // the city's race, which only a stated city has. Gospel of Evangelism states the city's unrest,
  // which only its block reads, 0 stating no Gospel (casterCombatCity, caster_translate.js). The
  // race is stated only as the strategic defender's home race or another, the one comparison its
  // read makes (casterCombatCityRace, caster_translate.js).
  { key: 'gospelOfEvangelism', type: 'num', min: -99, max: 99, frame: 'city', city: true },
  { key: 'pestilence', type: 'bool', frame: 'city', realm: 'death', city: true },
  { key: 'cityRace', type: 'select', frame: 'city',
    options: [['home', "Overland defender's home race"], ['other', 'Another race']] },
  // The defending city's wards, one per warded realm in the card's realm group order. Spell Ward
  // is a Sorcery spell (CoM 1 SPELLDAT record 72), so each is coloured Sorcery whatever realm it
  // wards.
  { key: 'spellWardLife', type: 'bool', frame: 'city', realm: 'sorcery', city: true },
  { key: 'spellWardDeath', type: 'bool', frame: 'city', realm: 'sorcery', city: true },
  { key: 'spellWardChaos', type: 'bool', frame: 'city', realm: 'sorcery', city: true },
  { key: 'spellWardNature', type: 'bool', frame: 'city', realm: 'sorcery', city: true },
  { key: 'spellWardSorcery', type: 'bool', frame: 'city', realm: 'sorcery', city: true },
  { key: 'strategicDefender', type: 'select', frame: 'city',
    options: [['b', "Defender's side"], ['a', "Attacker's side"]], matrix: 'city' },
].map(fieldRow));

// In the order a card state states them. A number field's range is its control's; a DOS card's
// strengths and To hit, and a modern card's channels and To-Hit record, are both present on every
// card state (`applyVersionGating`, `card_state.js`, states which family a version reads).
const CARD_FIELDS = Object.freeze([
  { key: 'level', control: 'Level', type: 'select', options: CARD_LEVEL_OPTIONS,
    levelOptions: cardLevelOptions, matrix: { key: 'level', label: 'Unit level' } },
  { key: 'weapon', control: 'Weapon', type: 'select',
    options: [['normal', 'Normal'], ['magic', 'Magic'], ['mithril', 'Mithril'],
      ['adamantium', 'Adamantium']],
    matrix: { key: 'weapon', label: 'Weapon type' } },
  { key: 'armor', control: 'Armor', type: 'select',
    options: [['normal', 'Normal'], ['orihalcon', 'Orihalcon']],
    matrix: { key: 'armor', label: 'Armor type', offered: version => versionHasArmorQuality(version) } },
  { key: 'cityPosition', control: 'CityPosition', type: 'select',
    options: [['outside', 'Outside the city'], ['wall', 'Inside, wall square'],
      ['inner', 'Inside, inner square']],
    matrix: { key: 'cityPosition', label: 'City position' } },
  // A DOS version's Damage Taken is at most the 200 `BU_ApplyDamage` saturates a damage kind at
  // (BU_DAMAGE_CEILING, `dos_records.js`, which loads after this file; the translation halts on
  // more, `dosPreparationInput`, `dos_translate.js`).
  { key: 'dmg', control: 'Dmg', type: 'num', min: 0, max: 999,
    maxIn: Object.fromEntries(SCOPE_DOS.map(version => [version, 200])),
    matrix: { key: 'damageTaken', label: 'Damage taken' } },
  { key: 'figs', control: 'Figs', type: 'num', min: 1, max: 9 },
  { key: 'atk', control: 'Atk', type: 'num', min: 0, max: 50 },
  { key: 'rtbType', control: 'RtbType', type: 'select',
    options: attackTypeOptions(SHARED_SLOT_ATTACK_TYPES), hidden: MODERN_SLOT_RANGED_TYPES },
  { key: 'rtb', control: 'Rtb', type: 'num', min: 0, max: 50 },
  { key: 'rangedType', record: 'modernAttacks', control: 'ModernRangedType', type: 'select',
    options: attackTypeOptions(['none', ...MODERN_RANGED_TYPES]) },
  { key: 'ranged', record: 'modernAttacks', control: 'ModernRanged', type: 'num', min: 0, max: 50 },
  { key: 'thrown', record: 'modernAttacks', control: 'ModernThrown', type: 'num', min: 0, max: 50 },
  { key: 'fireBreath', record: 'modernAttacks', control: 'ModernFireBreath', type: 'num',
    min: 0, max: 50 },
  { key: 'lightningBreath', record: 'modernAttacks', control: 'ModernLightningBreath',
    type: 'num', min: 0, max: 50 },
  // The DOS unit type's one To hit (its To_Hit byte, read by `BU_Construct` at 131:0x8EE1F),
  // which serves every attack. The byte counts 10% steps (`CMB_AttackRoll`, combat.c
  // 131:0x98F84).
  { key: 'toHitMod', control: 'ToHitMod', type: 'num', min: -20, max: 70, step: 10 },
  // The modern record's common To hit (`Hit`). Its four channel modifiers have no control: the
  // `UNITS.INI` loader writes them 0 whatever a section states (`@Init@LoadUnitsINI`,
  // $00629011..$00629029, native/caster/init.c).
  { key: 'hitChance', control: 'HitChance', type: 'num', min: -20, max: 70 },
  // The modern record's To Block. A DOS unit type has none, and the gating pass states it 0
  // there (`applyVersionGating`).
  { key: 'toBlkMod', control: 'ToBlkMod', type: 'num', min: -20, max: 70 },
  { key: 'def', control: 'Def', type: 'num', min: 0, max: 50 },
  { key: 'res', control: 'Res', type: 'num', min: 0, max: 50 },
  { key: 'hp', control: 'HP', type: 'num', min: 1, max: 99 },
].map(fieldRow));

function registryRow(rows, key, what) {
  const row = rows.find(field => field.key === key);
  if (!row) throw new Error(`${what}: '${key}' is no field of the registry.`);
  return row;
}
function globalField(key) { return registryRow(GLOBAL_FIELDS, key, 'globalField'); }
function cardField(key) { return registryRow(CARD_FIELDS, key, 'cardField'); }

// A number field's range, `{ min, max, step }`, under `version` where one is given: its control
// offers the integers from the version's lowest value (`minIn`), else `min`, to the version's
// highest value (`maxIn`), else `max`.
function fieldNumberRange(field, version) {
  const min = version && field.minIn && Object.hasOwn(field.minIn, version)
    ? field.minIn[version] : field.min;
  const max = version && field.maxIn && Object.hasOwn(field.maxIn, version)
    ? field.maxIn[version] : field.max;
  return { min, max, ...(field.step !== undefined ? { step: field.step } : {}) };
}

// A select's options, `[value, label]` in its order, under `version` where one is given: a
// level's are the version's (`levelOptions`), and an option only some versions offer is offered
// in those (`optionVersions`). Without a version, every version's.
function fieldOptions(field, version) {
  if (field.levelOptions && version) return field.levelOptions(version);
  if (!field.optionVersions || !version) return field.options;
  return field.options.filter(([value]) => !Object.hasOwn(field.optionVersions, value)
    || field.optionVersions[value].includes(version));
}

// The values a field's control offers, in its order, under `version` where one is given
// (`fieldOptions`).
function fieldValues(field, version) {
  if (field.type === 'bool') return [false, true];
  if (field.type === 'select') return fieldOptions(field, version).map(([value]) => value);
  throw new Error(`fieldValues: '${field.key}' is a number field.`);
}

// The field's off value, typed: a boolean, a select's value, or an integer. A number field's is the
// one its row states (`off`), else 0, each as the value of its range nearest it, under `version`
// where one is given (`fieldNumberRange`). A fresh page, Reset and a fixture that does not state the
// field all hold it.
function fieldOffValue(field, version) {
  if (field.type === 'bool') return false;
  if (field.type === 'select') return field.options[0][0];
  const { min, max } = fieldNumberRange(field, version);
  return Math.min(Math.max(field.off ?? 0, min), max);
}

// `value` as the field's control holds it: a tick a boolean, anything else its text.
function fieldControlValue(field, value) {
  return field.type === 'bool' ? !!value : String(value);
}

// Why `value` is not one the field's control offers, or null where it is: a boolean for a tick,
// one of a select's values, a value a number field's range offers (`numberControlEntry`). A select
// and a number are checked against `version`'s options and range (`fieldOptions`,
// `fieldNumberRange`) where one is given. The offence names the field as `name`.
function fieldValueOffence(field, value, version, name = field.key) {
  if (field.type === 'bool') {
    return typeof value === 'boolean' ? null
      : `${name}=${describeStatedValue(value)} (offered: true, false)`;
  }
  if (field.type === 'select') {
    const offered = fieldValues(field, version);
    return typeof value === 'string' && offered.includes(value) ? null
      : `${name}=${describeStatedValue(value)} (offered: ${offered.join(', ')})`;
  }
  const range = fieldNumberRange(field, version);
  return numberControlEntry(range, value) !== null ? null
    : `${name}=${describeStatedValue(value)} (offered: ${numberRangeText(range)})`;
}

// The offences of a globals object's fields, one per field whose value its control does not offer,
// under `version` where one is given, each naming its control `#<key>`. A field the object lacks
// is an offence too: every globals object states every field.
function globalsValueOffences(globals, version) {
  return GLOBAL_FIELDS.map(field => fieldValueOffence(field, globals[field.key], version,
    '#' + field.key)).filter(offence => offence !== null);
}

// A card state's value of `field`, which `record` nests where it states one.
function cardFieldValue(state, field) {
  return field.record ? (state[field.record] || {})[field.key] : state[field.key];
}

// A card state's fields from `valueOf(field)`, each record's nested in it.
function cardFieldsState(valueOf) {
  const state = {};
  for (const field of CARD_FIELDS) {
    const holder = field.record ? (state[field.record] = state[field.record] || {}) : state;
    holder[field.key] = valueOf(field);
  }
  return state;
}

// The card fields a matrix property row states, under `version` where one is given.
function matrixCardFields(version) {
  return CARD_FIELDS.filter(field => field.matrix
    && (!version || !field.matrix.offered || field.matrix.offered(version)));
}

// The custom default card's scalars and the fixture defaults a custom fixture side is stated over
// (`presetCustomCardState`, `card_state.js`): each top-level field's off value, typed.
const UNIT_DEFAULTS = Object.freeze({
  ...Object.fromEntries(CARD_FIELDS.filter(field => !field.record)
    .map(field => [field.key, fieldOffValue(field)])),
  abilities: Object.freeze({}),
});
