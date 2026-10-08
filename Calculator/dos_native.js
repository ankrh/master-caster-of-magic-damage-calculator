// The MoM 1.31 native engine module's interface and its loader. tools/build_native.js generates the
// module's C header, native/dos_native.h, from the declarations here: the module's input structs,
// its statuses, the engine constants, flag words and constant tables its C reads, the admission's
// codes, the shared routines' record words and area, the pending damage words the solver carries
// after the record words, the trace's vocabulary, the cell result, the card result, the click's call
// structs, the engine records with their field descriptors, the preparation log and the halt, the
// shipped unit_types and SPELLDAT tables, and the preparation input and engine state, all
// collected in DOS_NATIVE_DECLARATIONS under one fingerprint.
// The rest of the file packs the input, reads the cell result, decodes the card result and its
// click, loads the module, calls the shared routines and decodes the trace, and packs the
// preparation input, calls the preparation exports and decodes their log, halts, records and
// engine state.
'use strict';

// --- The native statuses ---
//
// What `native_plan_pair`, `native_card_resolve` and `native_plan_solve` return, and the card
// result's status. tools/build_native.js declares them to C as the PairStatus and SolveStatus
// enums, each name prefixed with its group's; the worker and dosNativeCardResolve read them here.
// - pair: the plan was admitted, refused by the engine, or named no packed input.
// - solve: the means or the card's distributions were published; or memory ran out (CAPACITY) or
//   the deadline passed (DEADLINE), both resource failures on which the worker samples the plan
//   (`native_plan_sample`) instead and the card, which has no deadline, reports the click
//   unsupported; or the native record
//   arithmetic reached a signed division by zero or a Life Steal restore through zero hits
//   (NATIVE_GAP), a frontier's mass was not 1 or an outcome's booking would take a pending damage
//   category out of its 16-bit word (INVALID_OUTCOME), or the plan held a value its step cannot
//   take (INVALID_DESCRIPTOR).
const DOS_NATIVE_STATUS = Object.freeze({
  pair: Object.freeze({ INVALID_INPUT: -1, ADMITTED: 0, REFUSED: 1 }),
  solve: Object.freeze({ OK: 0, CAPACITY: 1, NATIVE_GAP: 2, INVALID_OUTCOME: 3,
    INVALID_DESCRIPTOR: 4, DEADLINE: 5 }),
});

// --- The engine constants ---
//
// The constants and flag words the module's C reads, each from its home in the engine port
// (dos_records.js, dos_unitcalc.js, dos_combat.js, dos_overland.js, dos_run.js, engine.js).
// tools/build_native.js
// declares each to C as a macro of the same name: DOS_NATIVE_FLAGS as unsigned hexadecimal,
// DOS_NATIVE_VALUES as signed decimal. A name the port does not have is a field of a record it
// states (SPELL_FIREBALL_*) or a code of the module's own (REQUEST_OUTCOME_*).
const DOS_NATIVE_FLAGS = Object.freeze({
  UE_CLOAK_OF_FEAR, UE_RESIST_ELEMENTS, UE_ELEMENTAL_ARMOR, UE_INVISIBILITY, UE_WIND_WALKING,
  UE_FLIGHT, UE_RESIST_MAGIC, UE_TRUE_SIGHT, UE_BLESS, UE_RIGHTEOUSNESS, UE_INVULNERABILITY,
  UE_IMMOLATION, UE_GUARDIAN_WIND, UE_BERSERK, UE_BLACK_CHANNELS, UE_WRAITH_FORM,
  UE_WATER_WALKING, UE_STONE_SKIN, UE_IRON_SKIN, UE_MAGIC_IMMUNITY, UE_FLAME_BLADE,
  UE_ELDRITCH_WEAPON, UE_HOLY_WEAPON, UE_HEROISM, UE_LION_HEART, UE_GIANT_STRENGTH, UE_HOLY_ARMOR,
  USA_IMMUNITY_FIRE, USA_IMMUNITY_STONING, USA_IMMUNITY_MISSILES, USA_IMMUNITY_ILLUSION,
  USA_IMMUNITY_MAGIC, USA_IMMUNITY_DEATH, USA_IMMUNITY_POISON, USA_IMMUNITY_WEAPON, USA_CASTER_MASK,
  USA_CREATE_UNDEAD_BLOCK_131, USA_IMMUNITY_COLD, USA_LUCKY, USA_CASTER_20, USA_CASTER_40,
  USA2_IMMOLATION, USA2_CAUSE_FEAR,
  UA_LARGE_SHIELD, UA_WALL_CRUSHER, UA_INVISIBILITY, UA_CREATE_UNDEAD, UA_LONG_RANGE,
  UA_NONCORPOREAL, UA_WIND_WALKING, UA_NEGATE_FIRST_STRIKE, UA_FANTASTIC, UA_PLANE_SHIFT,
  MV_SAILING, MV_SWIMMING, MV_FLYING, MV_TELEPORT, MV_MERGING,
  BUE_BLACK_SLEEP, BUE_WARPED_ATTACK, BUE_WARPED_DEFENSE, BUE_WARPED_RESIST, BUE_HASTE,
  BUE_WEB, BUE_VERTIGO, BUE_MIND_STORM, BUE_SHATTER, BUE_WEAKNESS, BUE_UNKNOWN_0400,
  UM_UNDEAD, UM_WEAPON_QUALITY_MASK, UM_CHAOS_CHANNELS_ARMOR, UM_CHAOS_CHANNELS_WINGS,
  UM_CHAOS_CHANNELS_BREATH, DOS_CHAOS_CHANNELS_REFUSED_MUTATIONS,
  HA_CONSTITUTION, HA_SUPER_CONSTITUTION, HA_BLADEMASTER, HA_SUPER_BLADEMASTER, HA_MIGHT,
  HA_SUPER_MIGHT, HA_ARCANE_POWER, HA_SUPER_ARCANE_POWER, HA_SUPER_AGILITY, HA_LUCKY, HA_NOBLE,
  HA_AGILITY, HA_LEADERSHIP, HA_SUPER_LEADERSHIP, HA_PRAYERMASTER, HA_SUPER_PRAYERMASTER,
  HA_CHARMED,
  UE_REGENERATION, UA_REGENERATION, BU_ATTRIBS2_HOLY_BONUS, BU_ATTRIBS2_RESIST_ALL,
  ATT_ARMOR_PIERCING, ATT_FIRST_STRIKE, ATT_POISON, ATT_LIFE_STEAL, ATT_DOOM_DAMAGE,
  ATT_AUTOMATIC_DAMAGE, ATT_DESTRUCTION, ATT_ILLUSIONARY, ATT_STONING_TOUCH, ATT_DEATH_TOUCH,
  ATT_DISPEL_EVIL, ATT_AREA, ATT_DAMAGE_LIMIT, ATT_ELDRITCH_WEAPON,
  SPELL_FIREBALL_IMMUNITIES: DOS_SPELL_DATA_131[SPELL_FIREBALL].immunities,
  SPELL_FIREBALL_ATTRIBUTES: DOS_SPELL_DATA_131[SPELL_FIREBALL].attributes,
});
// What the module reports for each request (EngineState's `outcome`,
// DOS_NATIVE_PREPARATION_STRUCTS), REQUEST_OUTCOME_<name>: a request it did not run, one whose
// resolver or writer stored its effect, one whose resolver stored nothing, and one a target screen
// refused.
const DOS_NATIVE_REQUEST_OUTCOMES = Object.freeze(['NOT_RUN', 'STORED', 'NOT_STORED', 'REFUSED']);
const DOS_NATIVE_VALUES = Object.freeze({
  bus_Active, RACE_FIRST_FANTASTIC, RACE_REALM_BIAS, rt_Chaos, rt_Death,
  RAT_MELEE_CHANNEL, RAT_RANGED_FLOOR, RAT_CLASS_DIVISOR, RAT_CLASS_BOULDER, RAT_CLASS_MISSILE,
  RAT_CLASS_MAGIC, RAT_ROCK, RAT_CANNON, RAT_BOW, RAT_SLING, RAT_UNKNOWN, RAT_LIGHTNING,
  RAT_FIREBALL, RAT_SORCERY, RAT_DEATH_BOLT, RAT_ICE_BOLT, RAT_PRIEST_SHAMAN, RAT_DROW, RAT_SPRITE,
  RAT_NATURE_BOLT, RAT_THROWN, RAT_FIRE_BREATH, RAT_LIGHTNING_BREATH, RAT_STONING_GAZE,
  RAT_MULTIPLE_GAZE, RAT_DEATH_GAZE,
  am_Melee, am_ThrownOrBreath, am_Ranged,
  sbr_NONE, sbr_Nature, sbr_Sorcery, sbr_Chaos, sbr_Life, sbr_Death, sbr_Arcane,
  D10_SIDES, ROLL_TARGET_BASE, MOM131_RANDOM_WORDS,
  DEF_SPECIAL_NONE, DEF_SPECIAL_WEAPON_IMMUNITY, DEF_SPECIAL_FULL, MOM_DEFENSE_SPECIAL_VALUE,
  MOM_WEAPON_IMMUNITY_FLOOR, MOM_LARGE_SHIELD_DEFENSE, MOM_BLESS_DEFENSE,
  MOM_ELEMENTAL_ARMOR_DEFENSE, MOM_RESIST_ELEMENTS_DEFENSE,
  MOM_RANGED_DISTANCE_DIVISOR, LONG_RANGE_DISTANCE_PENALTY, MOM_HASTE_MANA_FLOOR,
  SPELL_DAMAGE_RANGED_TYPE_MOM, INVULNERABILITY_DAMAGE_REDUCTION, MOM_IMMOLATION_STRENGTH,
  MOM_WALL_OF_FIRE_STRENGTH,
  SPELL_FIREBALL_STRENGTH: DOS_SPELL_DATA_131[SPELL_FIREBALL].strength,
  SPELL_FIREBALL_MAGIC_REALM: DOS_SPELL_DATA_131[SPELL_FIREBALL].magic_realm,
  DMG_REGULAR, DMG_UNDEATH, DMG_IRREVERSIBLE, BU_DAMAGE_CEILING, TEMP_HITS_DISABLED, ST_TRUE,
  CHECK_RANGED_VISIBLE, CHECK_RANGED_INVISIBLE, CHECK_RANGED_DARKNESS,
  CMB_GRID_WALL_CELL, CMB_GRID_BACKGROUND,
  COMBAT_GRID_WIDTH, COMBAT_GRID_ROWS, CITY_WALL_BOX_CGX_FIRST, CITY_WALL_BOX_CGX_LAST,
  CITY_WALL_BOX_CGY_FIRST, CITY_WALL_BOX_CGY_LAST, WALL_PATCH_X_FIRST, WALL_PATCH_X_LAST,
  WALL_PATCH_Y_FIRST, WALL_PATCH_Y_LAST, WALLS_CELL_UNKNOWN_1, CITY_GATE_CGX, CITY_GATE_CGY,
  WALLS_CELL_DAMAGED: DOS_SUPPORT_TABLES['mom_1.31'].cityWalls.damaged,
  F509_SEEN_RANGE, F509_IE_NONE, F509_IE_BLACK_SLEEP, F509_IE_WARPED, F509_IE_INVISIBLE_SEEN,
  F509_IE_INVISIBLE_HIDDEN,
  DOS_BATTLE_UNIT_SLOTS, HUMAN_PLAYER_IDX, PLAYER0_CHAOS_SURGE_PLAYER, OE_CHAOS_SURGE,
  HERO_SLOT_NONE, HERO_ITEM_SLOTS, ITEM_SLOT_EMPTY, CITY_ENCHANT_WALL_OF_FIRE,
  CITY_ENCHANT_WALL_OF_DARKNESS, CITY_ENCHANT_CLOUD_OF_SHADOW, CITY_ENCHANT_HEAVENLY_LIGHT,
  RAT_NONE, rt_Generic, rt_Nature, rt_Sorcery, rt_Life, OE_CRUSADE, OE_HOLY_ARMS, OE_CHARM_OF_LIFE,
  UNIT_LEVEL_NORMAL_XP_END, UNIT_LEVEL_HERO_XP_END, UNIT_LEVEL_HEROISM, UNIT_LEVEL_MAX,
  UT_MAGIC_SPIRIT, SPELL_MAGIC_SPIRIT, BU_TARGET_NONE, BU_PICTURE_UNASSIGNED,
  BATTLE_UNIT_TYPE_COPY_BYTES, BATTLE_DAMAGE_KIND_COUNT,
  CMB_NODE_SORCERY, CMB_NODE_NATURE, CMB_NODE_CHAOS,
  CE_TRUE_LIGHT_ATTACKER, CE_TRUE_LIGHT_DEFENDER, CE_DARKNESS_ATTACKER, CE_DARKNESS_DEFENDER,
  CE_WARP_REALITY_ATTACKER, CE_WARP_REALITY_DEFENDER, CE_BLACK_PRAYER_ATTACKER,
  CE_BLACK_PRAYER_DEFENDER, CE_METAL_FIRES_ATTACKER, CE_METAL_FIRES_DEFENDER, CE_PRAYER_ATTACKER,
  CE_PRAYER_DEFENDER, CE_HIGH_PRAYER_ATTACKER, CE_HIGH_PRAYER_DEFENDER,
  CE_MASS_INVISIBILITY_ATTACKER, CE_MASS_INVISIBILITY_DEFENDER, CE_PRAYER_ON,
  CHAOS_CHANNELS_OPTION_WINGS, CHAOS_CHANNELS_OPTION_BREATH, CHAOS_CHANNELS_OPTION_ARMOR,
  MOM131_CHAOS_BREATH_RANGED_MAX,
  COMBAT_ENCHANTMENT_FROM_CITY, COMBAT_ENCHANTMENT_FROM_GLOBAL, CE_CLEARED_BYTES,
  COMBAT_STRUCTURE_CITY, BATTLEFIELD_BONUS_SLOTS, OE_ETERNAL_NIGHT, DOS_MOVEMENT_LEFT,
  ST_FALSE, SPELL_WEB, SPELL_VERTIGO, SPELL_HASTE_131, SPELL_SHATTER, SPELL_WARP_CREATURE,
  SPELL_WEAKNESS, SPELL_BLACK_SLEEP, SPELL_CLASS_UNIT_ENCHANTMENT, SPELL_CLASS_UNKNOWN_05,
  SPELL_CLASS_UNKNOWN_0F, SPELL_CLASS_UNKNOWN_0A, SPELL_CLASS_UNKNOWN_15,
  SPELL_CLASS_SPECIAL_CURSE, SPELL_CLASS_MENTAL_CURSE, SPELL_CLASS_MUNDANE_CURSE,
  DOS_CASTER_WIZARD_BASE, TARGET_TYPE_ENEMY_UNIT, TARGET_TYPE_ENEMY_NORMAL, TARGET_TYPE_OWN_UNIT,
  TARGET_TYPE_OWN_NORMAL, TARGET_TYPE_OWN_HERO, DOS_RESOLVER_ARG_12, DOS_WEB_HP, DOS_WEB_ACTION,
  DOS_NO_TARGET, DOS_ELIGIBILITY_NO_BOOK,
  OE_NATURES_WRATH, SPELL_STONE_SKIN, SPELL_RESIST_ELEMENTS, SPELL_RESIST_MAGIC, SPELL_IMMOLATION,
  SPELL_CLOAK_OF_FEAR, SPELL_TRUE_SIGHT, SPELL_MAGIC_IMMUNITY, SPELL_PLANAR_TRAVEL,
  SPELL_INVISIBILITY, SPELL_WRAITH_FORM, SPELL_WIND_WALKING, SPELL_REGENERATION,
  SPELL_CHAOS_CHANNELS, SPELL_BLACK_CHANNELS, SPELL_HEROISM, DOS_PICK_OWN_UNIT_STACK,
  DOS_PICK_RESULT_CANCEL, F404_STATUS_CHOSEN,
  ...Object.fromEntries(DOS_NATIVE_REQUEST_OUTCOMES.map((name, code) =>
    [`REQUEST_OUTCOME_${name}`, code])),
});
// The engine's constant tables the module's C reads, each from its home in the engine port;
// tools/build_native.js declares each to C as a static const int32_t array of the same name. A
// table of pairs is declared flat, each pair's two words in turn.
const DOS_NATIVE_ARRAYS = Object.freeze({ TBL_EXPERIENCE,
  DOS_SPELL_ADJUSTMENTS_131: DOS_SPELL_ADJUSTMENTS_131.flat() });

// --- The admission's codes ---
//
// The words `native_plan_pair` leaves in the cell result (CombatClick, DOS_NATIVE_CELL_STRUCTS)
// that name a status, a site or a test; tools/build_native.js declares each table to C as an enum
// in its order, and dosNativeAdmissionResult decodes the words by it.
// - DOS_NATIVE_CLICK_STATUS: the click's status, CLICK_<name>, and the refusal kind it reports.
// - DOS_NATIVE_SITES: the site code, SITE_<name>, and the engine site it names, or null for a
//   code named by a ruling or deviation. The ranged gate's code is the reader's only: the module
//   reports the gate in the query flags.
// - DOS_NATIVE_QUERY: the query flags, QUERY_<name>, which BU_AttackTarget's tests on the admitted
//   click set.
const DOS_NATIVE_CLICK_STATUS = Object.freeze({ ATTACK: 'attack', STOPPED: 'click', WALL: 'wall',
  REFUSED: 'ranged', POSITION: 'position', ENTRY: 'entry' });
const DOS_NATIVE_SITES = Object.freeze([
  ['NONE', null],
  ['6D3C1', 'Combat_Click_Grid_Square@mom131:0x6D3C1'],
  ['6D1F3', 'Combat_Click_Grid_Square@mom131:0x6D1F3'],
  ['6D209', 'Combat_Click_Grid_Square@mom131:0x6D209'],
  ['6D299', 'Combat_Click_Grid_Square@mom131:0x6D299'],
  ['6D2ED', 'Combat_Click_Grid_Square@mom131:0x6D2ED'],
  ['6D30F', 'Combat_Click_Grid_Square@mom131:0x6D30F'],
  ['6D36A', 'Combat_Click_Grid_Square@mom131:0x6D36A'],
  ['6D3A9', 'Combat_Click_Grid_Square@mom131:0x6D3A9'],
  ['9ADD0', 'Battle_Unit_Attack@mom131:0x9ADD0'],
  ['9AE23', 'Battle_Unit_Attack@mom131:0x9AE23'],
  ['9AE55', 'Battle_Unit_Attack@mom131:0x9AE55'],
  ['9AE5C', 'Battle_Unit_Attack@mom131:0x9AE5C'],
  ['9AE8E', 'Battle_Unit_Attack@mom131:0x9AE8E'],
  ['9AEC0', 'Battle_Unit_Attack@mom131:0x9AEC0'],
  ['9AEE1', 'Battle_Unit_Attack@mom131:0x9AEE1'],
  ['9AECF', 'Battle_Unit_Attack@mom131:0x9AECF'],
  ['9B20E', 'Battle_Unit_Attack@mom131:0x9B20E'],
  ['9B229', 'Battle_Unit_Attack@mom131:0x9B229'],
  ['9B23B', 'Battle_Unit_Attack@mom131:0x9B23B'],
  ['9B28F', 'Battle_Unit_Attack@mom131:0x9B28F'],
  ['SAILING_CITY', null],                       // CLAUDE.md, deliberate deviations
  ['75E39', 'FUN_75D93@mom131:0x75E39'],
  ['9EA99', 'FUN_9E979@mom131:0x9EA99'],
  ['7B750', 'FUN_7B750@mom131:0x7B750'],
  ['75FF5', 'FUN_75D93@mom131:0x75FF5'],
  ['RANGED_GATE', 'BU_AttackTarget@mom131:0x992EF'],
  ['CITY_POSITIONS', null],                     // CLAUDE.md, Rulings: positions
  ['GRID_DISTANCE', null],
].map(entry => Object.freeze(entry)));
const DOS_NATIVE_SITE = Object.freeze(Object.fromEntries(
  DOS_NATIVE_SITES.map(([name], code) => [name, code])));
const DOS_NATIVE_QUERY = Object.freeze({ RANGED_GATE: 1, WALL_OF_FIRE: 2 });

// --- The shared routines' exchange ---
//
// The engine routines unit preparation shares with the click execute in the module
// (native/shared_routines.c), and their ports call it (dosRoutineCall). A record routine reads
// and writes the battle record words DOS_NATIVE_RECORD_WORDS lists, in the order the module's
// records carry them: word i is field i here, at its index into an array field. The routine area
// (DOS_NATIVE_ROUTINE_AREA, below) holds those words, an operand and the module's trace (below).
// tools/build_native.js declares the words to C as REC_<FIELD>.
const DOS_NATIVE_RECORD_WORDS = Object.freeze([['damage', 0], ['damage', 1], ['damage', 2],
  ['front_figure_damage'], ['Cur_Figures'], ['Extra_Hits'], ['hits']].map(Object.freeze));
// The solver's frontier rows and the sampler carry each side's battle record words followed by
// the click's pending damage, DOS_NATIVE_PENDING_WORDS: one word per damage kind, at its DMG_*
// index, which the attack's calls book and BU_ApplyDamage applies to the record.
// tools/build_native.js declares the first to C as REC_PENDING, and the record words with the
// pending words as SIDE_WORDS.
const DOS_NATIVE_PENDING_WORDS = Object.freeze([['pending', 0], ['pending', 1], ['pending', 2]]
  .map(Object.freeze));

// --- The trace ---
//
// A traced run of the module's routines lists, in its order, entries of four words: the kind,
// a code, a value and a site code (TraceEntry, DOS_NATIVE_ROUTINE_STRUCTS below).
// tools/build_native.js declares each table here to C as an enum in its order.
// - DOS_NATIVE_TRACE_KINDS, TRACE_<kind>: a record store (code: its record word), a value of a
//   routine's local (code: its quantity), a traced routine's call and return (code: the
//   routine), the slot of BU_AttackTarget's next attack call (code: the slot), and the tag of
//   BU_ProcessAttack's next resistance query (code: its roll, DOS_NATIVE_ATTACK_ROLLS; value: the
//   riders its outcome is booked in, a bit per DOS_NATIVE_CARD_RIDERS index).
// - DOS_NATIVE_QUANTITIES, QUANTITY_<name>: what a routine's local builds, the name portValue
//   logs it under.
// - DOS_NATIVE_TRACE_ROUTINES, PORT_ROUTINE_<routine>: the routines whose calls the module
//   traces, each with the MoM 1.31 addresses of its traced statements. Each statement's site,
//   `<routine>@mom131:<address>`, is PORT_SITE_<routine>_<address>, numbered in this order
//   (DOS_NATIVE_TRACE_SITES).
// - DOS_NATIVE_ATTACK_SLOTS, SLOT_<side>_<call>: BU_AttackTarget's distinct BU_ProcessAttack calls,
//   in its order, by the calling side and the call the card publishes it as (dosNativeCardClick).
const DOS_NATIVE_TRACE_KINDS = Object.freeze(['STORE', 'VALUE', 'ENTER', 'LEAVE', 'SLOT',
  'ROLL']);
const DOS_NATIVE_TRACE_KIND = Object.freeze(Object.fromEntries(
  DOS_NATIVE_TRACE_KINDS.map((name, code) => [name, code])));
const DOS_NATIVE_QUANTITIES = Object.freeze(['resistance', 'defense']);
const DOS_NATIVE_TRACE_ROUTINES = Object.freeze([
  ['Check_Attack_Ranged', []],
  ['Range_To_Battle_Unit', []],
  ['Battle_Unit_In_City_Wall_Box', []],
  ['Combat_Grid_Cell_Has_City_Wall', []],
  ['Combat_Effective_Resistance', ['0x9903C', '0x990A6', '0x990B6', '0x990D5', '0x990F5',
    '0x9910B', '0x9912A', '0x99143']],
  ['Battle_Unit_Heal', ['0x7FD73', '0x7FD99', '0x7FDEC', '0x7FE00', '0x7FE58', '0x7FEC8',
    '0x7FF10']],
  ['BU_ApplyDamage', ['0x87409', '0x8743F', '0x874D3', '0x87500']],
  ['Battle_Unit_Has_Ranged_Attack', []],
  ['Battle_Unit_Attack_Immunities', []],
  ['Battle_Unit_Attack_Magic_Realm', []],
  ['Battle_Unit_Defense_Special', ['0x9A5F2', '0x9A62F', '0x9A64F', '0x9A6D3', '0x9A750',
    '0x9A766', '0x9A770', '0x9A784', '0x9A78D']],
  ['Apply_Battle_Unit_Damage_From_Spell', []],
  ['BU_ProcessAttack', ['0x99EEC', '0x99F49', '0x99F4F']],
  ['BU_CauseFear', []],
  ['Check_Wall_Of_Fire_Attack', []],
].map(([routine, addresses]) => Object.freeze([routine, Object.freeze(addresses)])));
const DOS_NATIVE_TRACE_SITES = Object.freeze(DOS_NATIVE_TRACE_ROUTINES.flatMap(([routine,
  addresses]) => addresses.map(address => `${routine}@mom131:${address}`)));
const DOS_NATIVE_ATTACK_SLOTS = Object.freeze([['a', 'ranged'], ['a', 'shared'],
  ['b', 'shared'], ['a', 'melee'], ['b', 'melee']].map(Object.freeze));

// --- The native input ---
//
// The module reads one NativeUnit per prepared unit and one NativeContext per matrix.
// DOS_NATIVE_UNIT and DOS_NATIVE_CONTEXT declare every field it reads, once: tools/build_native.js
// generates their C structs from them, native_unit_fill fills a NativeUnit (native/prepare.c), and
// dosNativeInputImage packs a NativeContext.
// A record field takes its C type from the width and signedness DOS_RECORD_LAYOUTS states and
// holds the values a store into the record can leave (portFieldStore); any other field
// states its type and how its source value is encoded. Each struct lays its members out as C does,
// sorted by alignment, and the header asserts every offset.

const DOS_NATIVE_TYPES = Object.freeze({
  int8: Object.freeze({ bytes: 1, min: -0x80, max: 0x7f, set: 'setInt8', c: 'int8_t' }),
  uint8: Object.freeze({ bytes: 1, min: 0, max: 0xff, set: 'setUint8', c: 'uint8_t' }),
  int16: Object.freeze({ bytes: 2, min: -0x8000, max: 0x7fff, set: 'setInt16', c: 'int16_t' }),
  uint16: Object.freeze({ bytes: 2, min: 0, max: 0xffff, set: 'setUint16', c: 'uint16_t' }),
  int32: Object.freeze({ bytes: 4, min: -0x80000000, max: 0x7fffffff, set: 'setInt32',
    c: 'int32_t' }),
  uint32: Object.freeze({ bytes: 4, min: 0, max: 0xffffffff, set: 'setUint32', c: 'uint32_t' }),
  // Output only: the cell result's means and the card result's probabilities
  // (DOS_NATIVE_CELL_RESULT, DOS_NATIVE_CARD_RESULT).
  float64: Object.freeze({ bytes: 8, min: -Infinity, max: Infinity, set: 'setFloat64',
    c: 'double' }),
  // Output only, read as a BigInt: a halted store's index and value (PrepHalt,
  // DOS_NATIVE_PREP_STRUCTS).
  int64: Object.freeze({ bytes: 8, min: -Infinity, max: Infinity, set: 'setBigInt64',
    c: 'int64_t' }),
});

// How a non-record field's source value becomes its integer; undefined where it has none.
const DOS_NATIVE_ENCODINGS = Object.freeze({
  flag: value => value === true ? 1 : value === false ? 0 : undefined,
  decimal: value => typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value)
    ? Number(value) : undefined,
});

// One field: its C member name and type, the path of its source value (in the prepared unit or
// the preparation context), and optionally an element count, a reader for a value no path names,
// an encoding, the token list a token field indexes, and a range narrower than its type's.
function dosNativeField(name, type, { path, count = null, read = null, encode = null,
  tokens = null, min, max }) {
  if (!DOS_NATIVE_TYPES[type]) throw new Error(`Native matrix input: ${name} has type ${type}`);
  return Object.freeze({ name, type, path, count, read,
    encode: tokens ? value => tokens.indexOf(value) : encode && DOS_NATIVE_ENCODINGS[encode],
    tokens: tokens && Object.freeze([...tokens]),
    min: min ?? DOS_NATIVE_TYPES[type].min, max: max ?? DOS_NATIVE_TYPES[type].max });
}

// The fields `fields` of the engine record `family` found at `path`, as a member named `name`.
function dosNativeRecord(name, path, family, fields) {
  const layout = DOS_LAYOUTS[family];
  return Object.freeze({ name, members: fields.map(field => {
    const stated = layout.fields[field];
    if (!stated) throw new Error(`Native matrix input: ${family} has no field ${field}`);
    const options = { path: `${path}.${field}`, count: stated.count || null };
    if (portIntegerHPField(family, field)) return dosNativeField(field, 'int32', options);
    // An unresolved signedness holds only the values both readings agree on.
    if (stated.sign === null) options.min = 0;
    return dosNativeField(field,
      `${stated.sign === 's' || stated.sign === null ? 'int' : 'uint'}${8 * stated.width}`, options);
  }) });
}

// A member named `name` holding one, or `count`, of the laid-out struct `struct`, a C typedef
// (DOS_NATIVE_CLICK_STRUCTS); `path` names what it holds.
function dosNativeStructMember(name, struct, path, count = null) {
  return Object.freeze({ name, struct, path, count });
}

// A struct or member group laid out as C lays it out: members sorted by alignment, each at the
// next offset its alignment allows, and the size padded to the largest alignment.
function dosNativeLayout(member) {
  if (member.struct) {
    return Object.freeze({ ...member, align: member.struct.align,
      size: member.struct.size * (member.count || 1) });
  }
  if (!member.members) {
    const bytes = DOS_NATIVE_TYPES[member.type].bytes;
    return Object.freeze({ ...member, align: bytes, size: bytes * (member.count || 1) });
  }
  let offset = 0;
  const members = member.members.map(dosNativeLayout).sort((p, q) => q.align - p.align)
    .map(laid => {
      offset = Math.ceil(offset / laid.align) * laid.align;
      const placed = Object.freeze({ ...laid, offset });
      offset += laid.size;
      return placed;
    });
  const align = Math.max(1, ...members.map(laid => laid.align));
  return Object.freeze({ ...member, members: Object.freeze(members), align,
    size: Math.ceil(offset / align) * align });
}

const DOS_NATIVE_UNIT = dosNativeLayout({ name: 'NativeUnit', members: [
  dosNativeRecord('battle', 'battle', 'BATTLE_UNIT', ['status', 'controller_idx',
    'movement_points', 'Confusion_State', 'melee', 'ranged', 'ranged_type', 'ammo', 'mana',
    'tohit', 'melee_tohit', 'ranged_tohit', 'toblock', 'defense', 'resist', 'race',
    'Suppression', 'Weapon_Plus1', 'Cur_Figures', 'Max_Figures', 'hits', 'Extra_Hits', 'damage',
    'front_figure_damage', 'Move_Flags', 'Attribs_1', 'Attribs_2', 'Abilities',
    'attack_attributes', 'melee_attack_attributes', 'ranged_attack_attributes',
    'Combat_Effects', 'Spec_Att_Attrib', 'Poison_Strength', 'enchantments',
    'item_enchantments']),
  dosNativeRecord('unit', 'unit', '_UNITS', ['type', 'mutations', 'enchantments']),
  dosNativeRecord('row', 'row', 'unit_types', ['Move_Flags']),
  dosNativeRecord('entry_battle', 'entry.battle', 'BATTLE_UNIT',
    ['UNKNOWN_12', 'Move_Flags', 'Abilities']),
  dosNativeRecord('entry_unit', 'entry.unit', '_UNITS', ['type', 'enchantments']),
  dosNativeRecord('battlefield', 'g.battlefield', 'battlefield',
    ['walled', 'walls', 'wall_of_fire', 'wall_of_darkness']),
  dosNativeRecord('dgroup', 'g.DGROUP', 'DGROUP', ['_combat_attacker_player',
    '_combat_defender_player', 'g_C436', 'g_C51C']),
  dosNativeRecord('combat_enchantments', 'g.combat_enchantments', 'combat_enchantments', ['CE']),
  dosNativeField('special_type_word', 'uint16', { path: 'g.special_type_word' }),
  // Combat_Effective_Resistance's hero test (dosHeroCharmed, Calculator/dos_attack.js).
  dosNativeField('hero_charmed', 'uint8', { path: 'the hero record of g._UNITS[battle.unit_idx]',
    encode: 'flag',
    read: prepared => dosHeroCharmed(prepared.g, prepared.g._UNITS[prepared.battle.unit_idx]) }),
] });

// The parts of a prepared unit's engine state `g` that DOS_NATIVE_UNIT reads: those its paths
// name, and the `_UNITS` and `_HEROES2` records its hero test reads (dosHeroCharmed,
// dosHeroRecord). A prepared unit keeps these parts of `g` alone (dosPrepareUnit, dos_run.js).
const DOS_NATIVE_ENGINE_PARTS = Object.freeze([...new Set([
  ...(function paths(struct) {
    return struct.members.flatMap(member => member.members ? paths(member) : [member.path]);
  })(DOS_NATIVE_UNIT).flatMap(path => path.startsWith('g.') ? [path.split('.')[1]] : []),
  '_UNITS', '_HEROES2'])]);

const DOS_NATIVE_CONTEXT = dosNativeLayout({ name: 'NativeContext', members: [
  dosNativeField('ranged_check', 'uint8', { path: 'globals.rangedCheck', encode: 'flag' }),
  dosNativeField('ranged_dist', 'int32', { path: 'globals.rangedDist', encode: 'decimal' }),
  // Whether the globals state a city (CLAUDE.md, *Rulings*).
  dosNativeField('city', 'uint8', { path: 'globalsStateCity(globals)', encode: 'flag',
    read: context => globalsStateCity(context.globals) }),
  dosNativeField('city_walls', 'uint8', { path: 'globals.cityWalls',
    tokens: Object.keys(DOS_SUPPORT_TABLES['mom_1.31'].cityWalls) }),
  dosNativeField('city_position', 'uint8', { path: 'sides.<side>.cityPosition', count: 2,
    tokens: DOS_SUPPORT_TABLES['mom_1.31'].cityPosition,
    read: context => ['a', 'b'].map(side => dosNativePath(context, `sides.${side}.cityPosition`)) }),
] });

// The value at a dotted path of `source`.
function dosNativePath(source, path) {
  return path.split('.').reduce((value, key) =>
    value === undefined || value === null ? value : value[key], source);
}

// Writes `source`'s fields at `base` of `view`; a member of a struct type is the list of its
// `count` elements' sources at its path. An absent or null value, or one its field cannot hold,
// halts: a supported prepared unit carries every field the port reads.
function dosNativePack(struct, source, view, base) {
  for (const member of struct.members) {
    const at = base + member.offset;
    if (member.members) { dosNativePack(member, source, view, at); continue; }
    if (member.struct) {
      const elements = dosNativePath(source, member.path);
      if (!Array.isArray(elements) || elements.length !== (member.count || 1)) {
        throw new Error(`Native input: ${member.path} is not ${member.count || 1} elements.`);
      }
      elements.forEach((element, i) =>
        dosNativePack(member.struct, element, view, at + i * member.struct.size));
      continue;
    }
    const raw = member.read ? member.read(source) : dosNativePath(source, member.path);
    if (member.count && !((Array.isArray(raw) || ArrayBuffer.isView(raw))
        && raw.length === member.count)) {
      throw new Error(`Native matrix input: ${member.path} is not ${member.count} values.`);
    }
    const type = DOS_NATIVE_TYPES[member.type];
    for (let i = 0; i < (member.count || 1); i++) {
      const value = member.count ? raw[i] : raw;
      const where = member.count ? `${member.path}[${i}]` : member.path;
      if (value === undefined || value === null) {
        throw new Error(`Native matrix input: ${where} is ${value === null ? 'null' : 'absent'}.`);
      }
      const encoded = member.encode ? member.encode(value) : value;
      if (!Number.isInteger(encoded) || encoded < member.min || encoded > member.max) {
        throw new Error(`Native matrix input: ${where} is ${JSON.stringify(value)}, which `
          + `${member.name} (${member.type}, ${member.min}..${member.max}) cannot hold.`);
      }
      view[type.set](at + i * type.bytes, encoded, true);
    }
  }
}

// Whether `value` is a byte array or buffer of this or another realm: a structured clone or a
// `vm` context makes its own.
function dosNativeIsBytes(value, kind = 'Uint8Array') {
  return Object.prototype.toString.call(value) === `[object ${kind}]`;
}

// The NativeUnit packed from the records of the supported MoM 1.31 prepared unit `prepared` by
// DOS_NATIVE_UNIT's paths. A prepared unit carries the NativeUnit the module fills
// (dosNativeUnitBytes); the scaffolding differential packs its records to compare.
function dosNativeUnitPack(prepared) {
  if (!prepared.supported || prepared.context.globals.version !== 'mom_1.31') {
    throw new Error('Native matrix input: a NativeUnit packs a supported MoM 1.31 unit only');
  }
  const view = new DataView(new ArrayBuffer(DOS_NATIVE_UNIT.size));
  dosNativePack(DOS_NATIVE_UNIT, prepared, view, 0);
  return new Uint8Array(view.buffer);
}

// The NativeUnit of the supported MoM 1.31 prepared unit `prepared` (dosPrepareUnit), as the
// module filled it, in a byte array of its own.
function dosNativeUnitBytes(prepared) {
  if (!prepared.supported || prepared.context.globals.version !== 'mom_1.31') {
    throw new Error('Native matrix input: the NativeUnit of a supported MoM 1.31 unit only');
  }
  const bytes = Uint8Array.from(prepared.nativeUnit);
  if (bytes.length !== DOS_NATIVE_UNIT.size) {
    throw new Error(`Native matrix input: the prepared unit's NativeUnit is ${bytes.length} bytes, `
      + `not ${DOS_NATIVE_UNIT.size}.`);
  }
  return bytes;
}

// A prepared unit as a matrix worker returns it to the page: its packed NativeUnit, or the
// reasons the port does not prepare it.
function dosNativePreparedUnit(prepared) {
  return prepared.supported ? { supported: true, unit: dosNativeUnitBytes(prepared) }
    : { supported: false, unsupported: prepared.unsupported };
}

// The value of the scalar field whose source path is `path` (`battle.ranged`) in the packed
// NativeUnit `unit`.
function dosNativeUnitValue(unit, path) {
  if (!dosNativeIsBytes(unit) || unit.length !== DOS_NATIVE_UNIT.size) {
    throw new Error('Native matrix input: the unit is not one packed NativeUnit.');
  }
  const find = (struct, base) => {
    for (const member of struct.members) {
      const at = base + member.offset;
      const found = member.members ? find(member, at)
        : member.path === path && !member.count && !member.struct && !member.read
          ? { member, at } : null;
      if (found) return found;
    }
    return null;
  };
  const found = find(DOS_NATIVE_UNIT, 0);
  if (!found) throw new Error(`Native matrix input: NativeUnit has no scalar field ${path}.`);
  const get = DOS_NATIVE_TYPES[found.member.type].set.replace(/^set/, 'get');
  return new DataView(unit.buffer, unit.byteOffset, unit.length)[get](found.at, true);
}

// The offset of the first unit in the input region: the context's NativeContext, padded to a
// NativeUnit's alignment.
const DOS_NATIVE_INPUT_UNITS_START = Math.ceil(DOS_NATIVE_CONTEXT.size / DOS_NATIVE_UNIT.align)
  * DOS_NATIVE_UNIT.align;

// The input region's bytes: the NativeContext of `context`, then the NativeUnits of `aUnits` and
// `bUnits` (dosNativeUnitBytes) in order. A row the port does not prepare is null
// there, and has no struct and a null offset.
function dosNativeInputImage(context, aUnits, bUnits) {
  if (!context.supported || context.globals.version !== 'mom_1.31') {
    throw new Error('Native matrix input requires a supported MoM 1.31 context');
  }
  const units = [...aUnits, ...bUnits].filter(unit => unit !== null);
  const bytes = new Uint8Array(DOS_NATIVE_INPUT_UNITS_START + units.length * DOS_NATIVE_UNIT.size);
  dosNativePack(DOS_NATIVE_CONTEXT, context, new DataView(bytes.buffer), 0);
  let next = DOS_NATIVE_INPUT_UNITS_START;
  const place = rows => rows.map(unit => {
    if (unit === null) return null;
    if (!dosNativeIsBytes(unit) || unit.length !== DOS_NATIVE_UNIT.size) {
      throw new Error('Native matrix input: a unit is not one packed NativeUnit.');
    }
    bytes.set(unit, next);
    next += DOS_NATIVE_UNIT.size;
    return next - DOS_NATIVE_UNIT.size;
  });
  return { bytes: bytes.buffer, offsets: { a: place(aUnits), b: place(bUnits) } };
}

// Copies the input region's bytes `image` (dosNativeInputImage) into the region the module
// reserves, and returns the context's pointer and each row's unit pointer, null where the row has
// no struct. An image whose offsets do not place its units one after another from
// DOS_NATIVE_INPUT_UNITS_START, a's then b's, filling its bytes, halts.
function dosNativeInputLoad(wasm, image) {
  const { bytes, offsets } = image;
  if (!dosNativeIsBytes(bytes, 'ArrayBuffer') || !offsets || !Array.isArray(offsets.a)
      || !Array.isArray(offsets.b)) {
    throw new Error('Native matrix input: the image is not bytes and offsets.');
  }
  const placed = [...offsets.a, ...offsets.b].filter(offset => offset !== null);
  if (bytes.byteLength !== DOS_NATIVE_INPUT_UNITS_START + placed.length * DOS_NATIVE_UNIT.size
      || placed.some((offset, k) =>
        offset !== DOS_NATIVE_INPUT_UNITS_START + k * DOS_NATIVE_UNIT.size)) {
    throw new Error('Native matrix input: the image\'s offsets do not place its units.');
  }
  const size = bytes.byteLength;
  const base = wasm.native_input_reserve(size);
  if (!base) throw new Error(`Native matrix input: the module cannot reserve ${size} bytes`);
  if (base % Math.max(DOS_NATIVE_CONTEXT.align, DOS_NATIVE_UNIT.align)) {
    throw new Error('Native matrix input: the input region is misaligned');
  }
  new Uint8Array(wasm.memory.buffer, base, size).set(new Uint8Array(bytes));
  const pointer = offset => offset === null ? null : base + offset;
  return { contextPointer: base, unitPointers: { a: offsets.a.map(pointer),
    b: offsets.b.map(pointer) } };
}

// Packs the context and each supported prepared unit of `aRows` and `bRows` into the input
// region the module reserves (dosNativeInputImage, dosNativeInputLoad).
function dosNativeTransport(aRows, bRows, context, wasm) {
  const unit = row => row.supported ? dosNativeUnitBytes(row) : null;
  return dosNativeInputLoad(wasm, dosNativeInputImage(context, aRows.map(unit), bRows.map(unit)));
}

// The refusal the admission `admission` reports, explained, for a pair prepared under `context`
// (dosCreatePreparationContext); null where it reports none.
function dosNativeRefusalView(admission, context) {
  const refusal=admission.refusal;
  if(!refusal)return null;
  const site=refusal.site;
  if(refusal.kind==='click')return dosClickRefusal({attack:null,stopped:site});
  if(refusal.kind==='wall')return dosClickRefusal({attack:{wall:true,
    admitted:refusal.code===DOS_NATIVE_SITE['9B28F'],decided:site}});
  if(refusal.kind==='ranged')return dosClickRefusal({attack:{
    refused:site,ranged_block:admission.click.rangedCheck}});
  if(refusal.kind==='ranged gate')return dosAttackTargetRangedGate(
    {ranged:0},admission.click.rangedCheck);
  if(refusal.kind==='entry'){
    const loaderExcludes='Attack refused: the combat loader excludes the special transport unit (131:0x75E39 or 0x75FF5), leaving a side without a combat participant.';
    const message={
      [DOS_NATIVE_SITE.SAILING_CITY]:'Attack refused: Sailing cannot participate with the stated city walls or city enchantments (CLAUDE.md, deliberate deviations).',
      [DOS_NATIVE_SITE['75E39']]:loaderExcludes,
      [DOS_NATIVE_SITE['9EA99']]:'Attack refused: the loaded unit fails the native water-participation test (131:0x9E979), leaving a side without a combat participant.',
      [DOS_NATIVE_SITE['7B750']]:'Attack refused: the native end-of-combat test leaves no opposing participants before the click (131:0x7B750).',
      [DOS_NATIVE_SITE['75FF5']]:loaderExcludes,
    }[refusal.code];
    if(!message)throw new Error(`Native refusal lacks entry code ${refusal.code}`);
    return {test:refusal.test,site,message};
  }
  if(refusal.kind==='position'){
    const city=globalsStateCity(context.globals);
    const distance=context.globals.rangedCheck
      ?dosInteger(context.globals.rangedDist,'Ranged attack distance'):1;
    const positionRefusal=city
      ?`no square ${DOS_CITY_POSITION_NAMES[context.sides.a.cityPosition]} lies ${distance} squares from one ${DOS_CITY_POSITION_NAMES[context.sides.b.cityPosition]}`
      :`no pair of combat grid squares realizes distance ${distance}: columns 0..${COMBAT_GRID_WIDTH-1} `
        +`and rows 0..${COMBAT_GRID_ROWS-1} allow at most distance `
        +`${Math.max(COMBAT_GRID_WIDTH-1,COMBAT_GRID_ROWS-1)} `
        +'(Range_To_Battle_Unit, 131:0x9B53F..0x9B585; grid bounds, 131:0xDB876..0xDB890)';
    return {test:refusal.test,site:null,
      message:`Attack refused: ${positionRefusal} (CLAUDE.md, *Rulings*: positions).`};
  }
  throw new Error(`Native refusal lacks formatter for ${refusal.kind}`);
}

// --- The routine area and the cell result ---
//
// tools/build_native.js declares each struct of DOS_NATIVE_ROUTINE_STRUCTS and
// DOS_NATIVE_CELL_STRUCTS to C as a typedef, in this order, and the routine area's operand and
// trace sizes as ROUTINE_OPERAND_WORDS and TRACE_CAP; JavaScript reads and writes them through
// their declared members (dosNativeMemberAt, dosNativeReadMember, dosNativeWriteMember).
// - DOS_NATIVE_ROUTINE_STRUCTS: TraceEntry (one trace entry, above); Trace (the entry count and up
//   to TRACE_CAP entries; past the cap only the count grows); RoutineArea (the shared routines'
//   area, native/shared_routines.c: the record words DOS_NATIVE_RECORD_WORDS, the operand and the
//   trace).
// - DOS_NATIVE_CELL_STRUCTS: Square (a combat grid square); CombatClick (one click on the
//   defender's square, its status, site and query flags coded by the admission's tables above);
//   ClickAdmission (the matchup's admission: the click on the squares the units stand on, and the
//   number of candidate square pairs); NativeCellResult (what `native_plan_pair`,
//   `native_plan_solve` and `native_plan_sample` publish, native/plan.c: the admission, each side's
//   remaining HP at the click, a sampled cell's RNG seed and the two means, terminal or sampled).
const DOS_NATIVE_ROUTINE_STRUCTS = (() => {
  const word = (name, path, count = null) => dosNativeField(name, 'int32', { path, count });
  const entry = dosNativeLayout({ name: 'TraceEntry', members: [
    word('kind', 'the entry kind, TRACE_*'),
    word('code', 'its record word, quantity, routine or slot'),
    word('value', 'the value stored or taken'),
    word('site', 'its statement\'s site, PORT_SITE_*'),
  ] });
  const trace = dosNativeLayout({ name: 'Trace', members: [
    word('count', 'the entries listed'),
    dosNativeStructMember('entry', entry, 'the entries', 1024),
  ] });
  const area = dosNativeLayout({ name: 'RoutineArea', members: [
    word('record', 'the record words DOS_NATIVE_RECORD_WORDS', DOS_NATIVE_RECORD_WORDS.length),
    word('operand', 'the routine\'s operand', 3),
    dosNativeStructMember('trace', trace, 'the trace of the last traced call'),
  ] });
  return Object.freeze([entry, trace, area]);
})();
const DOS_NATIVE_ROUTINE_AREA = DOS_NATIVE_ROUTINE_STRUCTS[2];
const DOS_NATIVE_CELL_STRUCTS = (() => {
  const word = (name, path, count = null) => dosNativeField(name, 'int32', { path, count });
  const square = dosNativeLayout({ name: 'Square', members: [
    word('cgx', 'the column'), word('cgy', 'the row'),
  ] });
  const click = dosNativeLayout({ name: 'CombatClick', members: [
    word('status', 'the click\'s status, CLICK_*'),
    word('site', 'the site that decided it, SITE_*'),
    word('ranged', 'Battle_Unit_Attack\'s ranged flag to BU_AttackTarget'),
    word('ranged_check', 'Check_Attack_Ranged for the pair'),
    word('clicked_cell', 'the clicked grid cell'),
    word('image_effect', 'each unit\'s Image_Effect', 2),
    word('distance', 'Range_To_Battle_Unit'),
    dosNativeStructMember('target', square, 'Battle_Unit_Attack\'s cgx, cgy'),
    word('intact_wall', 'Combat_Grid_Cell_Has_City_Wall on the defender\'s square'),
    word('query_flags', 'BU_AttackTarget\'s tests, QUERY_*'),
  ] });
  const admission = dosNativeLayout({ name: 'ClickAdmission', members: [
    dosNativeStructMember('click', click, 'the click on the units\' squares'),
    dosNativeStructMember('square', square, 'each unit\'s square', 2),
    word('candidate_count', 'the candidate square pairs'),
  ] });
  const cell = dosNativeLayout({ name: 'NativeCellResult', members: [
    dosNativeStructMember('admission', admission, 'the pair\'s admission'),
    word('cap', 'each side\'s remaining HP at the click', 2),
    dosNativeField('sample_seed', 'uint32', { path: 'a sampled cell\'s RNG seed' }),
    dosNativeField('mean', 'float64', { path: 'the two means', count: 2 }),
  ] });
  return Object.freeze([square, click, admission, cell]);
})();
const DOS_NATIVE_CELL_RESULT = DOS_NATIVE_CELL_STRUCTS[3];

// Reads `native_plan_pair`'s admission and caps, and the means of `native_plan_solve` or
// `native_plan_sample` with the latter's seed, each member as it is read. Views are made per
// read, since the module's memory can grow between reads.
function dosNativeCellResultReader(wasm) {
  const pointer = wasm.native_cell_result_ptr();
  const reader = path => {
    const { offset, member } = dosNativeMemberAt(DOS_NATIVE_CELL_RESULT, path);
    return () => dosNativeReadMember(new DataView(wasm.memory.buffer), pointer + offset, member);
  };
  const admission = reader('admission');
  const leaves = value => typeof value === 'number' ? [value]
    : (Array.isArray(value) ? value : Object.values(value)).flatMap(leaves);
  return {
    // The admission's words in its layout's order.
    admissionWords: () => leaves(admission()),
    admission: () => dosNativeAdmissionResult(admission()),
    ranged: reader('admission.click.ranged'),
    caps: reader('cap'),
    sampleSeed: reader('sample_seed'),
    means: reader('mean'),
  };
}

// The native plan leaves its admission (ClickAdmission) in the cell result. Read it for matrix
// explanations without rerunning either the native or JS query.
function dosNativeAdmissionResult(admission) {
  const { click: { status, site: code, ranged, ranged_check: rangedCheck,
    clicked_cell: clickedCell, image_effect: imageEffects, distance, target,
    intact_wall: intactWall, query_flags: queryFlags }, square,
  candidate_count: candidateCount } = admission;
  const rangedGate = !!(queryFlags & DOS_NATIVE_QUERY.RANGED_GATE);
  const SITE = DOS_NATIVE_SITE;
  if (!(code >= 0 && code < DOS_NATIVE_SITES.length) || code === SITE.RANGED_GATE) {
    throw new Error(`Native admission: unknown site code ${code}`);
  }
  const site = DOS_NATIVE_SITES[code][1];
  const kind = Object.values(DOS_NATIVE_CLICK_STATUS)[status];
  const refusal = kind === DOS_NATIVE_CLICK_STATUS.ATTACK && !rangedGate ? null : rangedGate
    ? { kind: 'ranged gate', code: SITE.RANGED_GATE, test: 'BU_AttackTarget',
      site: DOS_NATIVE_SITES[SITE.RANGED_GATE][1] } : {
    kind, code, site,
    test: kind === 'click' ? 'Combat_Click_Grid_Square'
      : kind === 'wall' || kind === 'ranged' ? 'Battle_Unit_Attack'
        : kind === 'position' ? code === SITE.CITY_POSITIONS ? 'city positions' : 'combat grid distance'
          : code === SITE.SAILING_CITY ? 'Sailing with a stated city'
            : code === SITE['75E39'] || code === SITE['75FF5'] ? 'FUN_75D93'
              : code === SITE['9EA99'] ? 'FUN_9E979' : 'Combat_Ended',
  };
  return { supported: true, refusal,
    squares: candidateCount ? { a: [square[0].cgx, square[0].cgy],
      b: [square[1].cgx, square[1].cgy] } : null,
    click: { site, ranged: !!ranged, rangedCheck, clickedCell,
      imageEffects, distance, target: [target.cgx, target.cgy],
      intactWall: !!intactWall, wallOfFire: !!(queryFlags & DOS_NATIVE_QUERY.WALL_OF_FIRE),
      candidateCount } };
}

// --- The card result ---
//
// What `native_card_resolve` publishes for one card click: the plan's phase sequence run once into
// the card sink (native/card_sink.c), with no deadline and no sampling. tools/build_native.js
// declares the two tables to C as enums in their order (CARD_METRIC_<name>, CARD_PHASE_<name>),
// DOS_NATIVE_CARD_INDEX as macros, and the result as the NativeCardResult struct.
// - DOS_NATIVE_CARD_METRICS: each side's distributions at the end of the click. `damage` is the
//   published cumulative total, floored at zero and capped at the side's remaining HP at the start
//   of the attack; `regular`, `undead`, `irreversible` and `extra_hits` are the damage categories
//   and Extra_Hits of the record BU_ApplyDamage leaves once the click's damage is applied;
//   `raw_drain` and `healed` are the summed raw drains of the side's Life Steal and the HP its
//   heals restored, each heal measured with the side's pending damage applied.
// - DOS_NATIVE_CARD_PHASES: the phases the sequence runs, each at most once, in its order. A
//   phase's marginal on a side is its damage to that side, capped at the side's remaining HP on
//   entry to the phase; a side the phase does not strike has none (no bins). The two Cause Fear
//   records are the figures A's Fear removes, on each side, from the strikes of the record after
//   them: the First Strike block's draw, which removes A's own figures, and the exchange's draws,
//   which remove B's counterattacking figures and, without First Strike, A's.
// - DOS_NATIVE_CARD_RIDERS: the riders of a phase's strikes, the card's one rider vocabulary, in
//   the page's display order, which is also the order a phase row's title names them in. Each
//   record has a distribution per rider for each striking side: its strikes' uncapped damage
//   booked by that rider (`melee` the base roll, with a gaze's Death kills and Doom; `lifeSteal`
//   the raw drain), or `lifeStealHeal`, the HP its heals restored to the striking side, each heal
//   measured with that side's pending damage applied. A row that does not make the strike folds
//   in at 0. `rider_present` marks, per record j and striking side s at 2 * j + s, the riders its
//   strikes place (bit CARD_RIDER_<name>). Each rider's `panel` is its histogram's name, and
//   `title` the name a phase row's title gives it. `melee` has neither: the row's own attack
//   names it. The title leaves a rider another of its names covers: `stoningGaze`, which the
//   gaze's attack name covers (gazeLabel, Calculator/card_labels.js), and `lifeStealHeal`, which
//   `lifeSteal`'s covers.
// - DOS_NATIVE_CARD_SLOT_FLAGS: per attack slot (DOS_NATIVE_ATTACK_SLOTS), bit i of `slot_flags`
//   is flag i: the call's strength is positive.
// - DOS_NATIVE_CARD_CLICK_FLAGS: bit i of `click_flags` is flag i, BU_AttackTarget's tests on the
//   click: First Strike, each side's Haste, the counterattack call, and the ranged Haste repeat's
//   gate.
// Distribution i is `dist_count[i]` probabilities of the values from `dist_low[i]` up, at the
// address `dist_bins[i]`: side s's metric m at s * CARD_METRIC_COUNT + m, phase record j's
// marginal on side s at CARD_DIST_PHASE + 2 * j + s, and its rider r of striking side s at
// CARD_DIST_RIDER + (2 * j + s) * CARD_RIDER_COUNT + r. `destroyed` holds each side's probability
// of having no figure standing at the end of the click (index s) and after phase record j
// (CARD_DESTROYED_PHASE + 2 * j + s). `figures`, `hits` and `damage` are each side's Max_Figures,
// hits and summed damage kinds at the click. `status` is the solve's (DOS_NATIVE_STATUS.solve).
const DOS_NATIVE_CARD_METRICS = Object.freeze(['damage', 'regular', 'undead', 'irreversible',
  'extra_hits', 'raw_drain', 'healed']);
const DOS_NATIVE_CARD_PHASES = Object.freeze(['ranged', 'thrown', 'gaze_a', 'gaze_b',
  'wall_of_fire', 'fear_first_strike', 'first_strike', 'fear_exchange', 'exchange']);
const DOS_NATIVE_CARD_RIDERS = Object.freeze([
  ['immolation', 'Immolation', 'Immolation'],
  ['stoningGaze', 'Stoning Gaze', null],
  ['dispelEvil', 'Dispel Evil', 'Dispel Evil'],
  ['stoningTouch', 'Stoning Touch', 'Stoning Touch'],
  ['deathTouch', 'Death Touch', 'Death Touch'],
  ['lifeSteal', 'Life Steal drain', 'Life Steal'],
  ['destruction', 'Destruction', 'Destruction'],
  ['poison', 'Poison Touch', 'Poison Touch'],
  ['melee', null, null],
  ['lifeStealHeal', 'Life Steal healing', null],
].map(([key, panel, title]) => Object.freeze({ key, panel, title })));
const DOS_NATIVE_CARD_SLOT_FLAGS = Object.freeze(['strength']);
const DOS_NATIVE_CARD_CLICK_FLAGS = Object.freeze(['first_strike', 'haste_a', 'haste_b',
  'counterattacks', 'haste_ranged_repeat']);
const DOS_NATIVE_CARD_INDEX = (() => {
  const phases = DOS_NATIVE_CARD_PHASES.length;
  const riders = DOS_NATIVE_CARD_RIDERS.length;
  const distPhase = 2 * DOS_NATIVE_CARD_METRICS.length;
  const distRider = distPhase + 2 * phases;
  return Object.freeze({ CARD_PHASE_CAP: phases, CARD_DIST_PHASE: distPhase,
    CARD_DIST_RIDER: distRider, CARD_DIST_COUNT: distRider + 2 * phases * riders,
    CARD_DESTROYED_PHASE: 2, CARD_DESTROYED_COUNT: 2 + 2 * phases,
    // The riders before lifeStealHeal are the target's; it is the striking side's.
    CARD_RIDER_TARGETS: DOS_NATIVE_CARD_RIDERS.findIndex(({ key }) => key === 'lifeStealHeal') });
})();
const DOS_NATIVE_CARD_RESULT = (() => {
  const { CARD_PHASE_CAP, CARD_DIST_COUNT, CARD_DESTROYED_COUNT } = DOS_NATIVE_CARD_INDEX;
  const field = (name, type, path, count = null) => dosNativeField(name, type, { path, count });
  return dosNativeLayout({ name: 'NativeCardResult', members: [
    field('status', 'int32', 'the solve status'),
    field('phase_count', 'int32', 'the phase records'),
    field('phase_kind', 'int32', 'each phase record\'s CARD_PHASE_*', CARD_PHASE_CAP),
    field('figures', 'int32', 'each side\'s Max_Figures', 2),
    field('hits', 'int32', 'each side\'s hits', 2),
    field('damage', 'int32', 'each side\'s summed damage kinds', 2),
    field('click_flags', 'int32', 'the click\'s CARD_CLICK_* bits'),
    field('slot_flags', 'int32', 'each attack slot\'s CARD_SLOT_* bits',
      DOS_NATIVE_ATTACK_SLOTS.length),
    field('rider_present', 'int32', 'each record\'s placed riders per striking side',
      2 * CARD_PHASE_CAP),
    field('dist_low', 'int32', 'each distribution\'s lowest value', CARD_DIST_COUNT),
    field('dist_count', 'int32', 'each distribution\'s bins', CARD_DIST_COUNT),
    field('dist_bins', 'int32', 'each distribution\'s bins\' address', CARD_DIST_COUNT),
    field('destroyed', 'float64', 'the destroyed probabilities', CARD_DESTROYED_COUNT),
  ] });
})();

// --- The click's attack calls ---
//
// What BU_AttackTarget's calls state for the card click: the AttackTarget `native_card_resolve`
// leaves at `native_card_target_ptr` (native/plan.c), which native/attack_calls.c fills.
// tools/build_native.js declares the exit and roll tables to C as enums (ATTACK_EXIT_<name>,
// SPELL_EXIT_<name>, ATTACK_ROLL_<NAME>) and each struct of DOS_NATIVE_CLICK_STRUCTS as a typedef,
// in this order.
// - DOS_NATIVE_ATTACK_EXITS, DOS_NATIVE_SPELL_EXITS: BU_ProcessAttack's and
//   Apply_Battle_Unit_Damage_From_Spell's early returns (native/attack_calls.c), each with the
//   exit the card names it by, null for none.
// - DOS_NATIVE_ATTACK_ROLLS: the resistance rolls a BU_ProcessAttack call can reach, each with the
//   list the call publishes it in, in the lists' order; its member is its name in snake case, and
//   its index the code its query's trace tag names it by (TRACE_ROLL).
// - DOS_NATIVE_CLICK_STRUCTS: ResistanceRoll (whether the roll is made, its save modifier, the
//   realm it asks, the effective resistance and the damage kind a failure books); SpellCall (a
//   Fireball call: whether it is made, its exit, its damage kind and, past its exits, its
//   strength, flags, defense, To Block, automatic damage and Invulnerability); AttackCall (one
//   BU_ProcessAttack call up to its rolls; `automatic_damage` is -1 where the damage is not
//   automatic); CauseFear (whether the source causes Fear, and its per-figure roll); AttackSide
//   (the record words DOS_NATIVE_RECORD_WORDS, Max_Figures, and BU_AttackTarget's tests on the
//   side: First Strike, Negate First Strike, Haste, Black Sleep and the ranged Haste repeat's
//   gate); AttackTarget (each side; each slot's call and whether it is made; the Wall of Fire
//   call; A's Cause Fear check on B).
const DOS_NATIVE_ATTACK_EXITS = Object.freeze([['NONE', null],
  ['FIGURES', 'Figs <= 0 (131:0x99A89)'],
  ['FLYING_DEFENDER', 'a flying defender out of reach (131:0x99D2F)'],
  ['STRENGTH', 'attack strength 0 (131:0x99ED4)']].map(Object.freeze));
const DOS_NATIVE_SPELL_EXITS = Object.freeze([['NONE', null],
  ['RIGHTEOUSNESS', 'Righteousness against a Chaos or Death spell (131:0x870FE)'],
  ['MAGIC_IMMUNITY', 'Magic Immunity (131:0x87113)']].map(Object.freeze));
const DOS_NATIVE_ATTACK_EXIT = Object.freeze(Object.fromEntries(
  DOS_NATIVE_ATTACK_EXITS.map(([name], code) => [name, code])));
const DOS_NATIVE_ATTACK_ROLLS = Object.freeze([['stoningGaze', 'gazeKills'],
  ['deathGaze', 'gazeKills'], ['dispelEvil', 'riders'], ['stoningTouch', 'riders'],
  ['deathTouch', 'riders'], ['lifeSteal', 'riders'], ['destruction', 'riders'],
  ['poison', 'poison']].map(Object.freeze));
const dosNativeSnakeCase = name => name.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
const DOS_NATIVE_CLICK_STRUCTS = (() => {
  const word = (name, path, count = null) => dosNativeField(name, 'int32', { path, count });
  const roll = dosNativeLayout({ name: 'ResistanceRoll', members: [
    word('reached', 'whether the call makes the roll'),
    word('save_modifier', 'the roll\'s save modifier'),
    word('magic_realm', 'the realm the roll asks'),
    word('resistance', 'the target\'s effective resistance'),
    word('damage_kind', 'the damage kind a failure books'),
  ] });
  const spell = dosNativeLayout({ name: 'SpellCall', members: [
    word('called', 'whether the call is made'),
    word('exit', 'its early return, SPELL_EXIT_*'),
    word('damage_kind', 'the damage kind it books'),
    word('attack_strength', 'its strength'),
    word('attack_flags', 'the flags its loop reads'),
    word('defense', 'the defense of the target\'s rolls'),
    word('to_block', 'the To Block of the target\'s rolls'),
    word('automatic', 'whether its damage is automatic'),
    word('invulnerability', 'whether Invulnerability takes 2 off each roll'),
  ] });
  const call = dosNativeLayout({ name: 'AttackCall', members: [
    word('attack_mode', 'the attack mode, am_*'),
    word('counterattack_flag', 'BU_PA_OWN_ATTACK or BU_PA_COUNTERATTACK'),
    word('exit', 'its early return, ATTACK_EXIT_*'),
    word('attack_strength', 'its strength'),
    word('to_hit', 'its To Hit'),
    word('attack_flags', 'its attack flags'),
    word('channel_attack_flags', 'its channel\'s attack flags'),
    word('attack_ranged_type', 'its ranged type'),
    word('attack_magic_realm', 'its realm'),
    word('attack_immunities', 'the immunities it is scored against'),
    word('defender_to_block', 'the defender\'s To Block'),
    word('defense_special', 'the defense its rolls are made against'),
    dosNativeStructMember('immolation', spell, 'its Immolation call'),
    ...DOS_NATIVE_ATTACK_ROLLS.map(([key]) =>
      dosNativeStructMember(dosNativeSnakeCase(key), roll, `its ${key} roll`)),
    word('poison_strength', 'the Poison rolls'),
    word('automatic_damage', 'its automatic damage, or -1'),
    word('conventional_kind', 'the kind its conventional damage books'),
    word('invulnerability', 'whether Invulnerability takes 2 off each roll'),
    word('blur', 'whether Blur negates hits'),
  ] });
  const fear = dosNativeLayout({ name: 'CauseFear', members: [
    word('fears', 'whether the source causes Fear'),
    dosNativeStructMember('roll', roll, 'the per-figure roll'),
  ] });
  const side = dosNativeLayout({ name: 'AttackSide', members: [
    word('record', 'the record words DOS_NATIVE_RECORD_WORDS', DOS_NATIVE_RECORD_WORDS.length),
    word('max_figures', 'Max_Figures'),
    word('first_strike', 'First Strike'),
    word('negate_first_strike', 'Negate First Strike'),
    word('haste', 'Haste'),
    word('black_sleep', 'Black Sleep'),
    word('haste_ranged_repeat', 'the ranged Haste repeat\'s gate'),
  ] });
  const target = dosNativeLayout({ name: 'AttackTarget', members: [
    dosNativeStructMember('side', side, 'each side', 2),
    word('made', 'whether each slot\'s call is made', DOS_NATIVE_ATTACK_SLOTS.length),
    dosNativeStructMember('call', call, 'each slot\'s call', DOS_NATIVE_ATTACK_SLOTS.length),
    dosNativeStructMember('wall_of_fire', spell, 'the Wall of Fire call'),
    dosNativeStructMember('fear', fear, 'A\'s Cause Fear check on B'),
  ] });
  return Object.freeze([roll, spell, call, fear, side, target]);
})();
const DOS_NATIVE_ATTACK_TARGET = DOS_NATIVE_CLICK_STRUCTS[DOS_NATIVE_CLICK_STRUCTS.length - 1];

// --- The engine records and their recorder ---
//
// The module's engine records and the recorder every store into one goes through
// (native/recorder.c). tools/build_native.js declares them to C:
// - DOS_NATIVE_RECORD_FAMILIES: the record families the engine state holds (dosNewEngineState,
//   Calculator/dos_translate.js, with the decoded `unit_types` rows and the records it states
//   later: `_HEROES2`'s s_HERO, `hero_slots`, `nodes` and `_CITIES`), as RECORD_<family>, from 1,
//   so a zeroed record names none.
// - DOS_NATIVE_FIELD_STORES: how a field's store narrows a value, FIELD_STORE_<name>, as
//   portCompileFieldStore does (Calculator/port_trace.js): wrapped to its width and read back
//   signed or unsigned (`bits` is unsigned), held only on [0, half) for an unresolved
//   signedness, and held as an integer for the integer-HP deviation.
// - DOS_NATIVE_RECORD_STRUCTS: RecordHead (the record's family and its instance within the
//   family, the identity its log entries carry), then one struct per family, Rec_<family>: its
//   head at offset 0, then every field of its layout (DOS_RECORD_LAYOUTS) typed as
//   dosNativeRecord types it.
// - DOS_NATIVE_RECORD_FIELD: RecordField, one field's descriptor, which also names the field's
//   offset in the engine's own record (`layout_offset`, DOS_RECORD_LAYOUTS), where a routine
//   copying raw bytes reads it; DOS_NATIVE_RECORD_FIELDS, the descriptors of every family's
//   fields, families in their order and each family's fields in its layout's, which the header
//   states as the table RECORD_FIELDS and a store names by index.
const DOS_NATIVE_RECORD_FAMILIES = Object.freeze(['DGROUP', '_UNITS', 'BATTLE_UNIT', 'players',
  's_HERO', 'hero_slots', 'battlefield', 'combat_enchantments', 'holy_bonus', 'resistance_to_all',
  'leadership_bonus', 'grid', 'nodes', '_CITIES', 'unit_types']);
const DOS_NATIVE_FIELD_STORES = Object.freeze(['SIGNED', 'UNSIGNED', 'UNRESOLVED', 'INTEGER']);
const DOS_NATIVE_RECORD_STRUCTS = (() => {
  const word = (name, path) => dosNativeField(name, 'int32', { path });
  const head = dosNativeLayout({ name: 'RecordHead', members: [
    word('family', 'the record\'s family, RECORD_*'),
    word('instance', 'the record\'s index among its family\'s'),
  ] });
  const records = DOS_NATIVE_RECORD_FAMILIES.map(family => {
    const fields = Object.keys(DOS_LAYOUTS[family].fields);
    if (fields.includes('head')) throw new Error(`Native records: ${family} has a field head.`);
    const struct = dosNativeLayout({ name: `Rec_${family}`, members: [
      dosNativeStructMember('head', head, 'the record\'s family and instance'),
      ...dosNativeRecord(family, family, family, fields).members] });
    if (struct.members[0].name !== 'head' || struct.members[0].offset !== 0) {
      throw new Error(`Native records: Rec_${family}'s head is not at its start.`);
    }
    return struct;
  });
  return Object.freeze([head, ...records]);
})();
const DOS_NATIVE_RECORD_FIELD = dosNativeLayout({ name: 'RecordField', members: [
  ['family', 'its family, RECORD_*'], ['offset', 'its member\'s offset in Rec_<family>'],
  ['width', 'its width in bytes, which a store wraps to'],
  ['bytes', 'its member\'s element size in bytes'], ['store', 'its store, FIELD_STORE_*'],
  ['count', 'its element count, 0 for a scalar'],
  ['layout_offset', 'its offset in the engine\'s record'],
].map(([name, path]) => dosNativeField(name, 'int32', { path })) });
const DOS_NATIVE_RECORD_FIELDS = Object.freeze(DOS_NATIVE_RECORD_FAMILIES.flatMap((family, f) =>
  Object.values(DOS_LAYOUTS[family].fields).map(field => {
    const member = DOS_NATIVE_RECORD_STRUCTS[f + 1].members.find(({ name }) => name === field.name);
    const store = portIntegerHPField(family, field.name) ? 'INTEGER' : field.sign === null
      ? 'UNRESOLVED' : field.sign === 's' ? 'SIGNED' : 'UNSIGNED';
    return Object.freeze({ family, name: field.name, offset: member.offset, width: field.width,
      bytes: DOS_NATIVE_TYPES[member.type].bytes, store, count: field.count || 0,
      layout_offset: field.offset });
  })));

// The preparation log and the halt (native/recorder.c). tools/build_native.js declares the two
// tables to C as enums in their order and each struct of DOS_NATIVE_PREP_STRUCTS as a typedef, in
// this order.
// - DOS_NATIVE_HALT_KINDS, HALT_<name>: what stopped the module. NONE, until a halt; ERROR, a
//   fault (Error); SUPPORT_GAP, an input the port does not execute (combatSupportGap,
//   Calculator/engine.js); NOT_PORTED, a reconstructed branch the port does not execute
//   (portNotPorted, Calculator/port_trace.js).
// - DOS_NATIVE_PREP_LOG_KINDS, PREP_LOG_<name>: a routine frame's entry (its name at `site`) and
//   its leave; a routine's store (the routine's name at `site`, its address at `address`) and a
//   stated store (its source at `site`).
// - DOS_NATIVE_PREP_STRUCTS: PrepHalt (the halt: its kind and message, and for a store's halt the
//   field descriptor, or -1, the store's site, the innermost routine frame, the index and the
//   value; for another halt, the value its message names at `%d`); PrepLogEntry (one log entry: a store's field descriptor, record instance, index, or -1
//   for a scalar, and the words before and after, each its field's bits as a signed word);
//   PrepLog (the entry count and up to PREP_LOG_CAP entries); PrepArea (the halt and the log, at
//   `native_prep_area`). Strings are pointers to NUL-terminated text in the module's memory.
const DOS_NATIVE_HALT_KINDS = Object.freeze(['NONE', 'ERROR', 'SUPPORT_GAP', 'NOT_PORTED']);
const DOS_NATIVE_HALT_KIND = Object.freeze(Object.fromEntries(
  DOS_NATIVE_HALT_KINDS.map((name, code) => [name, code])));
const DOS_NATIVE_PREP_LOG_KINDS = Object.freeze(['ENTER', 'LEAVE', 'STORE', 'STATED']);
const DOS_NATIVE_PREP_LOG_KIND = Object.freeze(Object.fromEntries(
  DOS_NATIVE_PREP_LOG_KINDS.map((name, code) => [name, code])));
const DOS_NATIVE_PREP_STRUCTS = (() => {
  const member = (name, type, path) => dosNativeField(name, type, { path });
  const halt = dosNativeLayout({ name: 'PrepHalt', members: [
    member('kind', 'int32', 'the halt\'s kind, HALT_*'),
    member('message', 'uint32', 'its message'),
    member('field', 'int32', 'a halted store\'s field descriptor, or -1'),
    member('stated', 'int32', 'whether the store is stated'),
    member('site', 'uint32', 'the store\'s routine name or stated source'),
    member('address', 'uint32', 'the store\'s address'),
    member('frame', 'uint32', 'the innermost routine frame\'s name, or 0'),
    member('index', 'int64', 'the store\'s index'),
    member('value', 'int64', 'the store\'s value, or the value the message names'),
  ] });
  const entry = dosNativeLayout({ name: 'PrepLogEntry', members: [
    member('kind', 'int32', 'the entry kind, PREP_LOG_*'),
    member('field', 'int32', 'the field descriptor'),
    member('instance', 'int32', 'the record\'s instance'),
    member('index', 'int32', 'the element, or -1'),
    member('before', 'int32', 'the field\'s word before'),
    member('after', 'int32', 'the field\'s word after'),
    member('site', 'uint32', 'the routine name or stated source'),
    member('address', 'uint32', 'the store\'s address'),
  ] });
  const log = dosNativeLayout({ name: 'PrepLog', members: [
    member('count', 'int32', 'the entries listed'),
    dosNativeStructMember('entry', entry, 'the entries', 16384),
  ] });
  const area = dosNativeLayout({ name: 'PrepArea', members: [
    dosNativeStructMember('halt', halt, 'the halt'),
    dosNativeStructMember('log', log, 'the log of the last traced run'),
  ] });
  return Object.freeze([halt, entry, log, area]);
})();
const DOS_NATIVE_PREP_AREA = DOS_NATIVE_PREP_STRUCTS[3];

// --- The preparation input, the engine state and the tables they read ---
//
// One card's preparation (native/translate.c) reads one NativePreparation, which JavaScript packs
// from the translated card (dosNativePreparationInput), and states its engine state, EngineState,
// from it. tools/build_native.js declares them to C:
// - DOS_NATIVE_UNIT_TYPE_TABLE: the shipped MoM 1.31 `unit_types` rows (dosShippedUnitTypeRows,
//   Calculator/dos_translate.js), each row its type's, as UNIT_TYPE_BYTES with row t at
//   t * UNIT_TYPE_STRIDE and one zero row after them for the load's two-byte over-copy
//   (dosUnitTypeTable).
// - DOS_NATIVE_SPELL_DATA: the SPELLDAT records the port states (DOS_SPELL_DATA_131,
//   Calculator/dos_records.js), as SPELL_DATA by spell index, each field by SPELL_FIELD_<name>,
//   with for each field a record does not state the message dosSpellField halts a read of it with.
// - DOS_NATIVE_RECEIVED_FIELDS: the records of the received battlefield bonuses
//   (dosApplyReceivedBattlefieldBonuses), in the support table's order, RECEIVED_<field>, by which
//   a preparation input's and the engine state's `received` hold their values.
// - DOS_NATIVE_PREPARATION_STRUCTS: NativeRequest (one request as dosOrderedRequests lists it: its
//   spell; the side it targets, 0 for card a's and 1 for card b's, or -1 for a marked global;
//   whether it is beneficial; a global's caster player, or -1; the stated draw, or -1; whether a
//   stored web is destroyed); NativePreparation (one card's preparation input, below); EngineState
//   (the engine state dosNewEngineState and dosTranslateUnitState state, below).
const DOS_NATIVE_UNIT_TYPE_TABLE = (() => {
  const stride = DOS_LAYOUTS.unit_types.stride;
  const rows = dosShippedUnitTypeRows('mom_1.31').map((row, type) => {
    if (row.type !== type || row.bytes.length !== stride
        || row.bytes.some(byte => !Number.isInteger(byte) || byte < 0 || byte > 0xFF)) {
      throw new Error(`Native unit types: row ${type} is not type ${type}'s ${stride} bytes.`);
    }
    return Object.freeze([row.name, Object.freeze([...row.bytes])]);
  });
  return Object.freeze({ stride, rows: Object.freeze(rows) });
})();
const DOS_NATIVE_SPELL_DATA = (() => {
  const records = Object.entries(DOS_SPELL_DATA_131)
    .map(([spell, record]) => [Number(spell), record]).sort(([p], [q]) => p - q);
  const fields = Object.freeze([...new Set(records.flatMap(([, record]) => Object.keys(record)))]
    .filter(field => field !== 'name'));
  return Object.freeze({ fields, records: Object.freeze(records.map(([spell, record]) =>
    Object.freeze({ spell, name: record.name, values: Object.freeze(fields.map(field => {
      const value = record[field] ?? null;
      if (value !== null && (!Number.isInteger(value) || value < -0x80000000
          || value > 0x7FFFFFFF)) {
        throw new Error(`Native SPELLDAT: ${record.name}'s ${field} is not a 32-bit integer.`);
      }
      return value;
    })) }))) });
})();
const DOS_NATIVE_RECEIVED_FIELDS = Object.freeze(
  Object.values(DOS_SUPPORT_TABLES['mom_1.31'].receivedBonuses));
// NativePreparation's members, each read from the input's source object at the path of its own
// name (dosNativePreparationInput):
// - card: the card's index, 0 for a and 1 for b: its `_UNITS` record and its owner
//   (DOS_CARD_UNIT); strategic_defender: the strategic defender's player.
// - custom: whether the card's row replaces the shipped row of its type (DOS_CUSTOM_UNIT_TYPES);
//   row: that row's bytes, zero for a roster card.
// - unit: the `_UNITS` fields the card states (its type, level, XP and mutations); hero: whether
//   the card is a hero, and hero_record its `_HEROES2` record's fields, zero for another card.
// - damage: the card's Damage Taken, applied at the click (`clickDamage`); warlord: the owning
//   wizard's Warlord retort; wizard_globals: the owner's `Globals[]` indices the card marks, in
//   its order, wizard_global_count of them; received: the card's received battlefield bonuses,
//   by RECEIVED_<field>.
// - city, city_walled, wall_of_fire, wall_of_darkness, cloud_of_shadow, heavenly_light: whether
//   the globals state a city, City walls other than None, and each city enchantment;
//   chaos_surge: whether player 0 holds Chaos Surge; node and node_type: whether the globals
//   state a node aura, and its `node_type`.
// - requests: the card's requests and the marked globals' (dosOrderedRequests), request_count of
//   them, in the request list's order, the rest zero; a request's key stays in JavaScript, which
//   names an outcome by its request's index.
// EngineState holds the records dosNewEngineState makes, each the instance of its family its
// index names (RecordHead): DGROUP, the two `_UNITS`, the battle records, the players, the
// battlefield records and the grid; `_HEROES2`'s one record, `hero`, player hero_owner's of type
// hero_type, and the hero slot `hero_slot`, player hero_slot_player's first, each player -1 where
// none is stated; the node rows and city rows stated, node_count and city_count of them; the
// combat square; the word the loader compares unit types with (`special_type_word`); the
// received battlefield bonuses, received_count of them: player received_owner's values, by
// RECEIVED_<field>; the `unit_types` table's bytes, a custom card's row in place; the loader's
// snapshot of the last unit it loaded, its battle record `entry_battle` and persistent record
// `entry_unit` as copies, each keeping its own instance, where `entry_stated` is 1; the reason
// the card's Damage Taken is unsupported, NUL-terminated text, empty where it is supported; and by
// request index, each request's outcome (DOS_NATIVE_REQUEST_OUTCOMES), the caster player of one the
// module ran, whether it ran as an overland cast, and the address of the site that refused one
// a target screen refused. The
// builder's location tables at far [0x9CC0], [0x9CC4] and [0x9CC8] hold no record
// (dos_translate.js, conventions), and have no member.
const DOS_NATIVE_UNSUPPORTED_BYTES = 64;
const DOS_NATIVE_PREPARATION_REQUESTS = Object.keys(DOS_SUPPORT_TABLES['mom_1.31'].requests).length
  + Object.keys(DOS_SUPPORT_TABLES['mom_1.31'].globalRequests).length;
const DOS_NATIVE_PREPARATION_STRUCTS = (() => {
  const at = (name, type, options = {}) => dosNativeField(name, type, { path: name, ...options });
  const flag = name => at(name, 'uint8', { encode: 'flag' });
  const request = dosNativeLayout({ name: 'NativeRequest', members: [
    at('spell', 'uint8'), at('side', 'int8', { min: -1, max: 1 }), flag('beneficial'),
    at('caster', 'int8', { min: -1, max: DOS_PLAYERS - 1 }), at('draw', 'int8', { min: -1 }),
    flag('destroyed_web'),
  ] });
  const wizardGlobals = Object.keys(DOS_SUPPORT_TABLES['mom_1.31'].wizardGlobals).length;
  const input = dosNativeLayout({ name: 'NativePreparation', members: [
    at('card', 'uint8', { max: 1 }), at('strategic_defender', 'uint8', { max: 1 }),
    flag('custom'), at('row', 'uint8', { count: DOS_LAYOUTS.unit_types.stride }),
    dosNativeRecord('unit', 'unit', '_UNITS', ['type', 'Level', 'XP', 'mutations']),
    flag('hero'),
    dosNativeRecord('hero_record', 'hero_record', 's_HERO', ['abilities', 'CastingSkill']),
    at('damage', 'int32', { min: 0 }), flag('warlord'),
    at('wizard_global_count', 'uint8', { max: wizardGlobals }),
    at('wizard_globals', 'uint8', { count: wizardGlobals,
      max: DOS_LAYOUTS.players.fields.Globals.count - 1 }),
    at('received', 'int32', { count: DOS_NATIVE_RECEIVED_FIELDS.length }),
    ...['city', 'city_walled', 'wall_of_fire', 'wall_of_darkness', 'cloud_of_shadow',
      'heavenly_light', 'chaos_surge', 'node'].map(flag),
    at('node_type', 'int8'),
    at('request_count', 'uint8', { max: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeStructMember('requests', request, 'requests', DOS_NATIVE_PREPARATION_REQUESTS),
  ] });
  const record = (name, family, path, count = null) => dosNativeStructMember(name,
    DOS_NATIVE_RECORD_STRUCTS[DOS_NATIVE_RECORD_FAMILIES.indexOf(family) + 1], path, count);
  const word = (name, path, count = null) => dosNativeField(name, 'int32', { path, count });
  const state = dosNativeLayout({ name: 'EngineState', members: [
    record('DGROUP', 'DGROUP', 'g.DGROUP'), record('_UNITS', '_UNITS', 'g._UNITS', 2),
    record('BATTLE_UNIT', 'BATTLE_UNIT', 'g.BATTLE_UNIT', DOS_BATTLE_UNIT_SLOTS),
    record('players', 'players', 'g.players', DOS_PLAYERS),
    record('hero', 's_HERO', 'g._HEROES2[hero_owner][hero_type]'),
    record('hero_slot', 'hero_slots', 'g.players[hero_slot_player].Heroes[0]'),
    ...['battlefield', 'combat_enchantments', 'holy_bonus', 'resistance_to_all',
      'leadership_bonus', 'grid'].map(family => record(family, family, `g.${family}`)),
    record('nodes', 'nodes', 'g.nodes', 1), record('_CITIES', '_CITIES', 'g._CITIES', 1),
    word('node_count', 'g.nodes.length'), word('city_count', 'g._CITIES.length'),
    word('hero_owner', "the player of g._HEROES2's record, or -1"),
    word('hero_type', "the type of g._HEROES2's record, or -1"),
    word('hero_slot_player', 'the player whose Heroes[0] is the slot, or -1'),
    { name: 'combat_square', members: ['wx', 'wy', 'wp'].map(name =>
      word(name, `g.combat_square.${name}`)) },
    dosNativeField('special_type_word', 'uint16', { path: 'g.special_type_word' }),
    word('received_count', 'g.receivedBattlefieldBonuses.length'),
    word('received_owner', 'g.receivedBattlefieldBonuses[0].owner'),
    word('received', 'g.receivedBattlefieldBonuses[0].values', DOS_NATIVE_RECEIVED_FIELDS.length),
    dosNativeField('unit_types_bytes', 'uint8', { path: 'g.unit_types_bytes',
      count: (DOS_NATIVE_UNIT_TYPE_TABLE.rows.length + 1) * DOS_NATIVE_UNIT_TYPE_TABLE.stride }),
    record('entry_battle', 'BATTLE_UNIT', 'g.preparationEntry.battle'),
    record('entry_unit', '_UNITS', 'g.preparationEntry.unit'),
    word('entry_stated', 'whether g.preparationEntry is stated'),
    dosNativeField('unsupported', 'uint8', { path: "dosPrepareNativeUnit's unsupported reason",
      count: DOS_NATIVE_UNSUPPORTED_BYTES }),
    dosNativeField('outcome', 'uint8', { path: "each request's outcome, REQUEST_OUTCOME_*",
      count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_caster', 'int8', { path: "each run request's caster player",
      count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_overland', 'uint8', { path: 'whether each run request is overland',
      encode: 'flag', count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_refused', 'uint32', {
      path: "each refused request's refusing site's address",
      count: DOS_NATIVE_PREPARATION_REQUESTS }),
  ] });
  return Object.freeze([request, input, state]);
})();
const DOS_NATIVE_PREPARATION = DOS_NATIVE_PREPARATION_STRUCTS[1];
const DOS_NATIVE_ENGINE_STATE = DOS_NATIVE_PREPARATION_STRUCTS[2];

// --- The declarations and their fingerprint ---
//
// Every table tools/build_native.js declares to C, under the name it reads it by; the generator
// reads no other, and halts on one here it does not emit. DOS_NATIVE_FINGERPRINT is the FNV-1a
// hash of their text, each struct member of a struct type naming its typedef. The generated header
// states it, the module exports it (native_fingerprint), and the loader halts on a module whose
// fingerprint differs (dosEngineChecked), so a module built from any other declaration does not
// load.
const DOS_NATIVE_DECLARATIONS = Object.freeze({
  types: DOS_NATIVE_TYPES, input: Object.freeze([DOS_NATIVE_UNIT, DOS_NATIVE_CONTEXT]),
  statuses: DOS_NATIVE_STATUS, flags: DOS_NATIVE_FLAGS, values: DOS_NATIVE_VALUES,
  arrays: DOS_NATIVE_ARRAYS,
  clicks: DOS_NATIVE_CLICK_STATUS, sites: DOS_NATIVE_SITES, queries: DOS_NATIVE_QUERY,
  recordWords: DOS_NATIVE_RECORD_WORDS, pendingWords: DOS_NATIVE_PENDING_WORDS,
  kinds: DOS_NATIVE_TRACE_KINDS,
  quantities: DOS_NATIVE_QUANTITIES, routines: DOS_NATIVE_TRACE_ROUTINES,
  slots: DOS_NATIVE_ATTACK_SLOTS, routineStructs: DOS_NATIVE_ROUTINE_STRUCTS,
  attackExits: DOS_NATIVE_ATTACK_EXITS, spellExits: DOS_NATIVE_SPELL_EXITS,
  attackRolls: DOS_NATIVE_ATTACK_ROLLS, clickStructs: DOS_NATIVE_CLICK_STRUCTS,
  cellStructs: DOS_NATIVE_CELL_STRUCTS,
  cardMetrics: DOS_NATIVE_CARD_METRICS, cardPhases: DOS_NATIVE_CARD_PHASES,
  cardRiders: DOS_NATIVE_CARD_RIDERS.map(({ key }) => key),
  cardSlotFlags: DOS_NATIVE_CARD_SLOT_FLAGS, cardClickFlags: DOS_NATIVE_CARD_CLICK_FLAGS,
  cardIndex: DOS_NATIVE_CARD_INDEX, card: DOS_NATIVE_CARD_RESULT,
  recordFamilies: DOS_NATIVE_RECORD_FAMILIES, fieldStores: DOS_NATIVE_FIELD_STORES,
  recordStructs: DOS_NATIVE_RECORD_STRUCTS, recordField: DOS_NATIVE_RECORD_FIELD,
  recordFields: DOS_NATIVE_RECORD_FIELDS, haltKinds: DOS_NATIVE_HALT_KINDS,
  prepLogKinds: DOS_NATIVE_PREP_LOG_KINDS, prepStructs: DOS_NATIVE_PREP_STRUCTS,
  unitTypes: DOS_NATIVE_UNIT_TYPE_TABLE, spellData: DOS_NATIVE_SPELL_DATA,
  receivedFields: DOS_NATIVE_RECEIVED_FIELDS, preparationStructs: DOS_NATIVE_PREPARATION_STRUCTS,
});
const DOS_NATIVE_FINGERPRINT = (() => {
  const text = JSON.stringify(DOS_NATIVE_DECLARATIONS,
    (key, value) => key === 'struct' ? value.name : value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash;
})();

// The member at the dotted path `path` of `struct`, and its offset from the struct's start. A path
// through a member with a count, or to none, halts.
function dosNativeMemberAt(struct, path) {
  let holder = struct;
  let offset = 0;
  let member = null;
  for (const name of path.split('.')) {
    if (member && member.count) throw new Error(`Native layout: ${path} passes through an array.`);
    member = holder && holder.members && holder.members.find(candidate => candidate.name === name);
    if (!member) throw new Error(`Native layout: ${struct.name} has no member ${path}.`);
    offset += member.offset;
    holder = member.struct || member;
  }
  return { offset, member };
}

// The member `member` at `at` of `view`: a value, an array where it has a count, and a struct
// member as an object (dosNativeReadStruct).
function dosNativeReadMember(view, at, member) {
  const read = i => {
    if (member.struct) return dosNativeReadStruct(view, at + i * member.struct.size, member.struct);
    const type = DOS_NATIVE_TYPES[member.type];
    return view['get' + type.set.slice(3)](at + i * type.bytes, true);
  };
  return member.count ? Array.from({ length: member.count }, (_, i) => read(i)) : read(0);
}

// The struct `struct` at `base` of `view`, each member read by dosNativeReadMember and a member
// group as an object of its members.
function dosNativeReadStruct(view, base, struct) {
  const result = {};
  for (const member of struct.members) {
    result[member.name] = member.members ? dosNativeReadStruct(view, base + member.offset, member)
      : dosNativeReadMember(view, base + member.offset, member);
  }
  return result;
}

// The card result the last `native_card_resolve` of `wasm` left: each member as an array, or a
// number where it has no count, and each distribution as the array `addDistProbability` builds,
// or null where it has no bins; and its click's AttackTarget, `target`.
function dosNativeCardRead(wasm) {
  const view = new DataView(wasm.memory.buffer);
  const result = dosNativeReadStruct(view, wasm.native_card_result_ptr(), DOS_NATIVE_CARD_RESULT);
  result.target = dosNativeReadStruct(view, wasm.native_card_target_ptr(),
    DOS_NATIVE_ATTACK_TARGET);
  result.dists = result.dist_count.map((count, i) => {
    if (!count) return null;
    const bins = new Float64Array(wasm.memory.buffer, result.dist_bins[i], count);
    const dist = [0];
    for (let k = 0; k < count; k++) addDistProbability(dist, result.dist_low[i] + k, bins[k]);
    return dist;
  });
  return result;
}

// The click flags of a card result (DOS_NATIVE_CARD_CLICK_FLAGS) and each attack slot's flags
// (DOS_NATIVE_CARD_SLOT_FLAGS) with its call's ranged type, by slot name
// (DOS_NATIVE_ATTACK_SLOTS).
function dosNativeCardFlags(card) {
  const bits = (word, names) => Object.fromEntries(names.map((name, bit) =>
    [name, !!(word & (1 << bit))]));
  const slots = {};
  DOS_NATIVE_ATTACK_SLOTS.forEach(([side, call], slot) => {
    slots[side + call[0].toUpperCase() + call.slice(1)] = {
      ...bits(card.slot_flags[slot], DOS_NATIVE_CARD_SLOT_FLAGS),
      type: card.target.call[slot].attack_ranged_type };
  });
  return { click: bits(card.click_flags, DOS_NATIVE_CARD_CLICK_FLAGS), slots };
}

// The rider rows of card result record `j`'s strikes by side `source` (0 for A), in the page's
// order (DOS_NATIVE_CARD_RIDERS): each placed rider's histogram, under the target for damage and
// under the striking side for Life Steal's healing.
function dosNativeCardRiderRows(card, j, source) {
  const { CARD_DIST_RIDER, CARD_RIDER_TARGETS } = DOS_NATIVE_CARD_INDEX;
  const present = card.rider_present[2 * j + source];
  const [own, other] = source === 0 ? ['atk', 'def'] : ['def', 'atk'];
  const rows = [];
  DOS_NATIVE_CARD_RIDERS.forEach(({ key }, r) => {
    if (!(present & (1 << r))) return;
    const dist = card.dists[CARD_DIST_RIDER
      + (2 * j + source) * DOS_NATIVE_CARD_RIDERS.length + r];
    if (!dist) throw new Error(`Native card: placed rider ${key} has no distribution.`);
    rows.push(r < CARD_RIDER_TARGETS ? { key, side: other, quantity: 'targetHp', dist }
      : { key, side: own, quantity: 'sourceHp', dist });
  });
  return rows;
}

// The riders card result record `j`'s strikes place, by either side (`rider_present`), as entries
// of DOS_NATIVE_CARD_RIDERS in its order.
function dosNativeCardRecordRiders(card, j) {
  const present = card.rider_present[2 * j] | card.rider_present[2 * j + 1];
  return DOS_NATIVE_CARD_RIDERS.filter((rider, r) => present & (1 << r));
}

// The label and attack labels of a card result phase row of kind `kind`, from the click's flags
// (dosNativeCardFlags) and the riders its record places (dosNativeCardRecordRiders), by the card's
// label builders (Calculator/card_labels.js). The title names each placed rider, so it names
// every rider panel beneath it; a Stoning gaze kill outside a gaze whose attack name covers it
// halts.
function dosNativeCardRowLabels(kind, { click, slots }, riders) {
  const gazeKinds = slot => ({
    stoning: slot.type === RAT_STONING_GAZE || slot.type === RAT_MULTIPLE_GAZE,
    death: slot.type === RAT_MULTIPLE_GAZE || slot.type === RAT_DEATH_GAZE,
    doom: slot.type === RAT_MULTIPLE_GAZE && slot.strength });
  const stoningGaze = riders.some(({ key }) => key === 'stoningGaze');
  const gazeName = slot => {
    const g = gazeKinds(slot);
    if (stoningGaze && !g.stoning) {
      throw new Error(`Native card: a ${kind} row places Stoning Gaze from a gaze of ranged type `
        + `${slot.type}.`);
    }
    return gazeLabel(g.stoning, g.death, g.doom);
  };
  if (stoningGaze && kind !== 'gaze_a' && kind !== 'gaze_b') {
    throw new Error(`Native card: a ${kind} row places Stoning Gaze.`);
  }
  const counterHasted = click.haste_b && click.counterattacks;
  const { aShared, bShared } = slots;
  switch (kind) {
    // native/plan.c makes the thrown row only for a positive-strength call (plan_build).
    case 'thrown': {
      const attack = thrownAttackName(aShared.type, click.haste_a);
      return { label: phaseTitle(attack, riders), attackLabels: { def: attack } };
    }
    case 'gaze_a': {
      const attack = gazeName(aShared);
      return { label: phaseTitle('Attacker ' + attack, riders), attackLabels: { def: attack } };
    }
    case 'gaze_b': {
      const attack = gazeName(bShared);
      return { label: phaseTitle('Defender ' + attack, riders), attackLabels: { atk: attack } };
    }
    case 'wall_of_fire':
      return { label: 'Wall of Fire', attackLabels: { atk: 'Wall of Fire' } };
    // MoM 1.31's BU_AttackTarget calls BU_CauseFear with A as the source alone, so both records
    // are A's Cause Fear, whichever side's figures it removes.
    case 'fear_first_strike':
    case 'fear_exchange':
      return { label: 'Attacker Cause Fear' };
    case 'first_strike':
      return { label: phaseTitle(FIRST_STRIKE_ATTACK_NAME, riders),
        attackLabels: { def: FIRST_STRIKE_ATTACK_NAME } };
    case 'exchange': {
      const counter = counterAttackName(counterHasted);
      if (click.first_strike && click.haste_a) {
        const attack = secondStrikeAttackName(true);
        return { label: phaseTitle(attack, riders, counter),
          attackLabels: { def: attack, atk: counter } };
      }
      if (click.first_strike) {
        return { label: phaseTitle(counter, riders), attackLabels: { atk: counter } };
      }
      const attack = meleeAttackName(click.haste_a);
      return { label: phaseTitle(attack, riders, counter),
        attackLabels: { def: attack, atk: counter } };
    }
  }
  throw new Error(`Native card: phase kind ${kind} has no label.`);
}

// --- The card click's calls, explanations and chains ---

// The exit `code` of `table` names, or null for none; a code the table lacks halts.
function dosNativeExit(table, code, what) {
  const entry = table[code];
  if (!entry) throw new Error(`Native card click: ${what} exit code ${code} is not declared.`);
  return entry[1];
}

// A chain record as the card shows it: the quantity it explains, the realm a resistance roll
// asks, and the chain.
function dosNativeChainRecord(quantity, realm, chain) {
  return { quantity, realm, chain };
}

// A Fireball call (SpellCall) on battle unit `target`, as the card publishes
// Apply_Battle_Unit_Damage_From_Spell's, with the defense chain
// `chain` of the call's Battle_Unit_Defense_Special, which an early return makes none of. Null
// for a call not made.
function dosNativeSpellCall(spell, target, chain) {
  if (!spell.called) {
    if (chain) throw new Error('Native card click: a spell call not made has a defense chain.');
    return null;
  }
  const call = { spell: DOS_SPELL_DATA_131[SPELL_FIREBALL].name, target,
    damage_kind: spell.damage_kind,
    exit: dosNativeExit(DOS_NATIVE_SPELL_EXITS, spell.exit, 'spell') };
  if (call.exit) {
    if (chain) throw new Error(`Native card click: the Fireball call returned early (${call.exit}) `
      + 'and has a defense chain.');
    return call;
  }
  if (!chain || chain.result !== spell.defense) {
    throw new Error(`Native card click: the Fireball defense chain ends on `
      + `${chain && chain.result}, and the call used ${spell.defense}.`);
  }
  return { ...call, attack_strength: spell.attack_strength, attack_flags: spell.attack_flags,
    area: !!(spell.attack_flags & ATT_AREA), automatic: !!spell.automatic,
    defense: spell.defense, to_block: spell.to_block, invulnerability: !!spell.invulnerability,
    defenseChain: dosNativeChainRecord('defense', null, chain) };
}

// A resistance roll (ResistanceRoll) with its chain, `chain`, as the card publishes it.
function dosNativeRoll(roll, chain) {
  const realm = DOS_REALM_NAMES[roll.magic_realm];
  if (realm === undefined) throw new Error(`Native card click: realm ${roll.magic_realm}.`);
  if (!chain || chain.result !== roll.resistance) {
    throw new Error(`Native card click: a resistance chain ends on ${chain && chain.result}, and `
      + `the roll used ${roll.resistance}.`);
  }
  return { save_modifier: roll.save_modifier, magic_realm: roll.magic_realm,
    resistance: roll.resistance, realm,
    chain: dosNativeChainRecord('resistance', realm, chain) };
}

// One BU_ProcessAttack call (AttackCall) on battle unit `target`, as the card publishes it, with
// its chains `chains` (dosNativeClickChains): the defense chain on the call, each reached roll's
// resistance chain, the one its query's tag names the roll by, on the roll, and the Immolation
// call's own. An early return states what the routine made before it. Returns the call and, as
// `riderChains`, each reached roll's chain with the riders its query's tag names.
function dosNativeAttackCall(c, target, chains) {
  const EXIT = DOS_NATIVE_ATTACK_EXIT;
  const call = { attack_mode: c.attack_mode, counterattack_flag: c.counterattack_flag,
    exit: dosNativeExit(DOS_NATIVE_ATTACK_EXITS, c.exit, 'attack') };
  const queries = new Map();
  for (const query of chains ? chains.resistance : []) {
    const declared = DOS_NATIVE_ATTACK_ROLLS[query.roll];
    if (!declared) throw new Error(`Native card click: a query is tagged with roll ${query.roll}.`);
    if (queries.has(query.roll)) {
      throw new Error(`Native card click: the call queried twice for its ${declared[0]} roll.`);
    }
    queries.set(query.roll, query);
  }
  if (c.exit === EXIT.FIGURES || c.exit === EXIT.FLYING_DEFENDER) {
    if (queries.size || (chains && (chains.defense || chains.immolation))) {
      throw new Error(`Native card click: a call that returned early (${call.exit}) has chains.`);
    }
    return { call, riderChains: [] };
  }
  const lists = { gazeKills: [], riders: [], poison: null };
  const riderChains = [];
  DOS_NATIVE_ATTACK_ROLLS.forEach(([key, list], code) => {
    const roll = c[dosNativeSnakeCase(key)];
    if (!roll.reached) return;
    const query = queries.get(code);
    if (!query) throw new Error(`Native card click: the call reached its ${key} roll unqueried.`);
    queries.delete(code);
    const { chain, ...rest } = dosNativeRoll(roll, query.chain);
    riderChains.push({ riders: query.riders, chain });
    if (list === 'poison') {
      lists.poison = { rolls: c.poison_strength, ...rest, damage_kind: roll.damage_kind, chain };
      return;
    }
    // Life Steal heals its attacker where SpFx is set (131:0x9A188..0x9A196; DOS_CLICK_SPFX).
    lists[list].push({ key, ...rest, damage_kind: roll.damage_kind,
      ...(key === 'lifeSteal' ? { heals: DOS_CLICK_SPFX !== 0 } : {}), chain });
  });
  if (queries.size) {
    throw new Error(`Native card click: the call queried for ${[...queries.keys()]
      .map(code => DOS_NATIVE_ATTACK_ROLLS[code][0]).join(', ')} and reached no such roll.`);
  }
  const immolation = dosNativeSpellCall(c.immolation, target, chains && chains.immolation);
  if (c.exit === EXIT.STRENGTH) {
    if (lists.riders.length || lists.poison || (chains && chains.defense)) {
      throw new Error('Native card click: a call that returned on its strength reached a roll '
        + 'past it.');
    }
    return { call: { ...call, attack_ranged_type: c.attack_ranged_type, immolation,
      gazeKills: lists.gazeKills }, riderChains };
  }
  if (c.exit !== EXIT.NONE) throw new Error(`Native card click: exit ${c.exit} has no shape.`);
  if (!chains || !chains.defense || chains.defense.result !== c.defense_special) {
    throw new Error(`Native card click: the defense chain ends on `
      + `${chains && chains.defense && chains.defense.result}, and the call used `
      + `${c.defense_special}.`);
  }
  return { call: { ...call, to_hit: c.to_hit, attack_strength: c.attack_strength,
    attack_flags: c.attack_flags, channel_attack_flags: c.channel_attack_flags,
    attack_ranged_type: c.attack_ranged_type, attack_magic_realm: c.attack_magic_realm,
    attack_immunities: c.attack_immunities, defender_to_block: c.defender_to_block,
    defense_special: c.defense_special, invulnerability: !!c.invulnerability, immolation,
    gazeKills: lists.gazeKills, riders: lists.riders,
    automatic_damage: c.automatic_damage < 0 ? null : c.automatic_damage,
    conventional_kind: c.conventional_kind, blur: !!c.blur, poison: lists.poison,
    defenseChain: dosNativeChainRecord('defense', null, chains.defense) }, riderChains };
}

// The card click of the prepared units `a` and `b`, decoded from the card result `card` (its
// AttackTarget), the cell result's admission `admission`, whether the pair was refused, and the
// trace's chains (dosNativeClickChains), into each side's half of the click the card publishes
// (`click`, published as `result.click`): the calls the side makes by slot name, its Cause Fear
// check, BU_AttackTarget's tests on it, its record at the click and its healing source, and on A
// the refusal, the exchange and the Wall of Fire call; and, as `riderChains`, each call's
// `riderChains` (dosNativeAttackCall) by side and slot name. MoM 1.31's BU_AttackTarget calls
// BU_CauseFear with A as the source alone, so B has no Cause Fear check.
function dosNativeCardClick(card, admission, refused, chains, a, b) {
  const target = card.target;
  const refusal = refused ? dosNativeRefusalView(admission, a.context) : null;
  const exchange = refusal ? null : dosClickExchange({ attack: {
    ranged_attack: admission.click.ranged ? ST_TRUE : 0, decided: admission.click.site } });
  const calls = { a: {}, b: {} };
  const riderChains = { a: {}, b: {} };
  DOS_NATIVE_ATTACK_SLOTS.forEach(([side, call], slot) => {
    const traced = chains.calls[side][call];
    if (!target.made[slot]) {
      if (traced) throw new Error(`Native card click: slot ${side} ${call} is traced, not made.`);
      return;
    }
    ({ call: calls[side][call], riderChains: riderChains[side][call] } =
      dosNativeAttackCall(target.call[slot], side === 'a' ? 1 : 0, traced));
  });
  const melee = !!exchange && !exchange.ranged;
  const fear = { a: null, b: null };
  if (melee) {
    const roll = target.fear.roll;
    fear.a = { fears: !!target.fear.fears,
      roll: roll.reached ? dosNativeRoll(roll, chains.fear) : null };
  } else if (chains.fear) throw new Error('Native card click: a Cause Fear chain without a check.');
  const wallOfFire = dosNativeSpellCall(target.wall_of_fire, 0, chains.wallOfFire);
  const view = (name, k) => {
    const s = target.side[k];
    const record = {};
    DOS_NATIVE_RECORD_WORDS.forEach(([field, index], word) => {
      if (index === undefined) record[field] = s.record[word];
      else (record[field] = record[field] || [])[index] = s.record[word];
    });
    const heals = Object.values(calls[name]).some(call => call.riders
      && call.riders.some(rider => rider.key === 'lifeSteal' && rider.heals));
    return {
      calls: calls[name], fear: fear[name],
      firstStrike: !!s.first_strike, negateFirstStrike: !!s.negate_first_strike,
      haste: !!s.haste, hasteRangedRepeat: !!s.haste_ranged_repeat, blackSleep: !!s.black_sleep,
      refusal: name === 'a' ? refusal : null, exchange: name === 'a' ? exchange : null,
      wallOfFire: name === 'a' ? wallOfFire : null,
      record, healingSource: heals ? { Max_Figures: s.max_figures } : null,
    };
  };
  return { click: { a: view('a', 0), b: view('b', 1) }, riderChains };
}

// The hover chains of the riders side `source`'s strikes place in a card row of kind `kind`, by
// rider key: each resistance chain of the row's call on every rider its query's tag names
// (`riderChains`, dosNativeCardClick); on the base-roll slot, after them, the call's defense chain, which an automatic-damage call, or a gaze
// that makes no conventional roll, does not consult; and on Immolation the defense chain of the
// first of the striking side's calls to make a defense-rolled Immolation call. `click` is the
// published click (dosNativeCardClick).
function dosNativeRowChains(kind, source, click, riderChains) {
  const own = click[source];
  const other = click[source === 'a' ? 'b' : 'a'];
  const delivers = call => !!call && call.exit === null;
  const firstImmolation = [own.calls.shared, own.calls.melee, own.calls.ranged]
    .find(call => delivers(call) && call.immolation && !call.immolation.exit);
  const immolation = firstImmolation && !firstImmolation.immolation.automatic
    ? firstImmolation.immolation.defenseChain : null;
  const name = kind === 'ranged' ? 'ranged'
    : kind === 'thrown' || kind === 'gaze_a' || kind === 'gaze_b' ? 'shared' : 'melee';
  const call = own.calls[name];
  const chains = {};
  const add = (key, chain) => (chains[key] = chains[key] || []).push(chain);
  for (const { riders, chain } of riderChains[source][name] || []) {
    DOS_NATIVE_CARD_RIDERS.forEach(({ key }, r) => {
      if (riders & (1 << r)) add(key, chain);
    });
  }
  let consults = delivers(call) && call.automatic_damage === null;
  if (kind === 'gaze_a' || kind === 'gaze_b') {
    // A gaze consults Defense where it has a conventional strength and its target is not
    // asleep: Black Sleep makes its damage automatic (131:0x99EBD), and Multiple Gaze's is
    // automatic already.
    consults = delivers(call) && call.attack_ranged_type !== RAT_MULTIPLE_GAZE
      && call.attack_strength > 0 && !other.blackSleep;
  }
  if (consults) add('melee', call.defenseChain);
  if (immolation) chains.immolation = [immolation];
  return chains;
}

// The rider rows `rows` of side `source`'s strikes in a card row of kind `kind`, each with its
// hover chains where it has any (dosNativeRowChains), and the unit they are about, the strikes'
// target.
function dosNativeRidersWithChains(rows, kind, source, click, riderChains) {
  if (!rows.length) return rows;
  const chains = dosNativeRowChains(kind, source, click, riderChains);
  const subject = source === 'a' ? 'def' : 'atk';
  return rows.map(row => chains[row.key] && chains[row.key].length
    ? { ...row, chains: chains[row.key], chainSubject: subject } : row);
}

// The post-combat category distributions each side's result publishes (`aPostCombatCategoryDists`,
// `bPostCombatCategoryDists`), by key, with the card metric each is read from
// (DOS_NATIVE_CARD_METRICS).
const COMBAT_CATEGORY_METRICS = Object.freeze({ regularDamage: 'regular', undeadDamage: 'undead',
  irreversibleDamage: 'irreversible', extraHits: 'extra_hits', healedDamage: 'healed' });
const COMBAT_CATEGORY_KEYS = Object.freeze(Object.keys(COMBAT_CATEGORY_METRICS));

// The card click of the prepared units `a` and `b` resolved by the engine module, decoded into
// what the page renders: the refusal, the totals, each side's probability of having no figure
// standing at the end of the click, Life Steal's expectations, the post-combat category means and
// distributions, each side's HP figures (remaining HP at the click, hits per figure, living
// figures), and a phase row per phase record, labelled, with its two
// marginals, riders and each side's probability of having no figure standing after it, or for a
// Cause Fear record its figures removed; a ranged exchange carries its volley's riders. Each rider
// row carries its hover chains (dosNativeRowChains). The exchange row without First Strike is
// published only where a row precedes it, either side's strike is hasted, or it carries a rider
// beyond the base rolls. `click` is each side's half of the click (dosNativeCardClick). A solve
// that runs out of memory or reaches a native support gap is unsupported; any other status halts.
function dosNativeCardResolve(a, b, wasm = dosEngineRoutines()) {
  const transport = dosNativeTransport([a], [b], a.context, wasm);
  const pair = wasm.native_card_resolve(transport.unitPointers.a[0], transport.unitPointers.b[0],
    transport.contextPointer);
  const PAIR = DOS_NATIVE_STATUS.pair;
  const SOLVE = DOS_NATIVE_STATUS.solve;
  if (pair !== PAIR.ADMITTED && pair !== PAIR.REFUSED) {
    throw new Error(`Native card: pair status ${pair}.`);
  }
  const card = dosNativeCardRead(wasm);
  if (card.status === SOLVE.CAPACITY) {
    return { unsupported: ['The click\'s exact distributions need more memory than the engine '
      + 'module can hold.'] };
  }
  if (card.status === SOLVE.NATIVE_GAP) {
    return { unsupported: ['The click\'s native record arithmetic reaches a signed division by '
      + 'zero hits or a Life Steal restore of a figure of no hits.'] };
  }
  if (card.status !== SOLVE.OK) {
    const name = Object.keys(SOLVE).find(key => SOLVE[key] === card.status);
    throw new Error(`Native card: solve status ${name || card.status}.`);
  }
  const metrics = DOS_NATIVE_CARD_METRICS.length;
  const { CARD_DIST_PHASE, CARD_DESTROYED_PHASE } = DOS_NATIVE_CARD_INDEX;
  const metric = (side, name) => {
    const dist = card.dists[side * metrics + DOS_NATIVE_CARD_METRICS.indexOf(name)];
    if (!dist) throw new Error(`Native card: side ${side} has no ${name} distribution.`);
    return dist;
  };
  const cell = dosNativeCellResultReader(wasm);
  const [aRemHP, bRemHP] = cell.caps();
  const { click, riderChains } = dosNativeCardClick(card, cell.admission(),
    pair === PAIR.REFUSED, dosNativeClickChains(dosNativeTrace(wasm)), a, b);
  // Each side's living figures at the click: Max_Figures less the figures its damage removes.
  const alive = side => Math.max(0,
    card.figures[side] - Math.floor(card.damage[side] / card.hits[side]));
  const stateMean = side => ({ irreversibleDamage: expectedDamage(metric(side, 'irreversible')),
    undeadDamage: expectedDamage(metric(side, 'undead')),
    regularDamage: expectedDamage(metric(side, 'regular')),
    extraHits: expectedDamage(metric(side, 'extra_hits')) });
  const categoryDists = side => Object.fromEntries(Object.entries(COMBAT_CATEGORY_METRICS)
    .map(([key, name]) => [key, metric(side, name)]));
  const common = {
    aLifeStealExpected: expectedDamage(metric(0, 'healed')),
    aLifeStealRawExpected: expectedDamage(metric(0, 'raw_drain')),
    bLifeStealExpected: expectedDamage(metric(1, 'healed')),
    bLifeStealRawExpected: expectedDamage(metric(1, 'raw_drain')),
    aPostCombatStateMean: stateMean(0), bPostCombatStateMean: stateMean(1),
    aPostCombatCategoryDists: categoryDists(0), bPostCombatCategoryDists: categoryDists(1),
  };
  // Every result states each side's HP figures, its total and its probability of having no
  // figure standing at the end of the click; a refused click and a Black-Sleeping attacker's
  // run no phase, and their records stand as the click found them.
  Object.assign(common, { totalDmgToA: metric(0, 'damage'), totalDmgToB: metric(1, 'damage'),
    aDestroyPct: card.destroyed[0], bDestroyPct: card.destroyed[1],
    aRemHP, aHP: card.hits[0], aAlive: alive(0), bRemHP, bHP: card.hits[1], bAlive: alive(1) });
  common.click = click;
  if (pair === PAIR.REFUSED) return { refusal: click.a.refusal, phases: null, ...common };
  const kinds = card.phase_kind.slice(0, card.phase_count)
    .map(kind => DOS_NATIVE_CARD_PHASES[kind]);
  // A Black-Sleeping attacker runs no phase.
  if (!kinds.length) return { phases: null, ...common };
  const flags = dosNativeCardFlags(card);
  // The ranged exchange publishes no phase rows: its volley's riders are the result's. It is
  // Hasted where BU_AttackTarget makes the second call (131:0x9944B), on its Haste repeat gate.
  if (kinds[0] === 'ranged') {
    return { phases: null,
      riders: dosNativeRidersWithChains(dosNativeCardRiderRows(card, 0, 0), 'ranged', 'a', click,
        riderChains),
      attackLabels: { def: flags.click.haste_ranged_repeat ? 'Hasted Ranged' : 'Ranged' },
      ...common };
  }
  const destroyed = (j, side) => card.destroyed[CARD_DESTROYED_PHASE + 2 * j + side];
  const dist = (j, side) => card.dists[CARD_DIST_PHASE + 2 * j + side] || [1];
  const phases = [];
  kinds.forEach((kind, j) => {
    const labels = dosNativeCardRowLabels(kind, flags, dosNativeCardRecordRiders(card, j));
    if (kind === 'fear_first_strike' || kind === 'fear_exchange') {
      phases.push({ label: labels.label, mode: 'feared', atkDist: dist(j, 0),
        defDist: dist(j, 1) });
      return;
    }
    const sideRows = (source, k) =>
      dosNativeRidersWithChains(dosNativeCardRiderRows(card, j, k), kind, source, click,
        riderChains);
    const riders = [...sideRows('a', 0), ...sideRows('b', 1)];
    if (kind === 'exchange' && !flags.click.first_strike && !phases.length && !flags.click.haste_a
        && !(flags.click.haste_b && flags.click.counterattacks)
        && riders.every(rider => rider.key === 'melee')) return;
    phases.push({ label: labels.label,
      atkDist: dist(j, 0), atkHP: aRemHP, atkHPper: card.hits[0], atkFigs: alive(0),
      defDist: dist(j, 1), defHP: bRemHP, defHPper: card.hits[1], defFigs: alive(1),
      attackLabels: labels.attackLabels, riders,
      atkDestroyPct: destroyed(j, 0), defDestroyPct: destroyed(j, 1) });
  });
  return { phases: phases.length ? phases : null, ...common };
}

// The card as the page computes it from the prepared cards `prepared` (portPrepareCards,
// Calculator/dos_run.js): each side's prepared stat view (portPreparedStats) and the click
// resolved by the engine module (dosNativeCardResolve). Either card unprepared, or a click the
// module cannot resolve, is `{ supported: false, unsupported, stats }`, `stats` being the stat
// views where both cards are prepared and null otherwise; else `{ supported: true, prepared, a,
// b, result }`.
function dosNativeCard(prepared) {
  const stats = portPreparedStats(prepared);
  if (!stats.supported) return { supported: false, unsupported: stats.unsupported, stats: null };
  const result = dosNativeCardResolve(prepared.a, prepared.b);
  if (result.unsupported) return { supported: false, unsupported: result.unsupported, stats };
  return { supported: true, prepared, a: stats.a, b: stats.b, result };
}

// --- The module loader ---
//
// The module ships as a script, DOS_ENGINE_WASM (Calculator/dos_engine.wasm.js, generated by
// tools/build_native.js), the base64 text of its bytes: a page opened from file:// cannot fetch
// it. Every realm loads it through these functions. The page compiles it once at startup, without
// blocking, and hands the compiled module to each matrix worker, which instantiates it; a Node
// tool compiles it in its own realm.

// The module's bytes, decoded from DOS_ENGINE_WASM. Whitespace is skipped; any other character
// outside the base64 alphabet halts.
function dosEngineBytes() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const text = DOS_ENGINE_WASM.replace(/\s+/g, '');
  const padding = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0;
  if (text.length % 4) throw new Error('DOS_ENGINE_WASM is not base64: its length is not a multiple of 4');
  const bytes = new Uint8Array(text.length / 4 * 3 - padding);
  const sextet = i => {
    const value = alphabet.indexOf(text[i]);
    if (value < 0) throw new Error(`DOS_ENGINE_WASM is not base64 at character ${i}`);
    return value;
  };
  for (let i = 0, at = 0; i < text.length; i += 4) {
    const last = i + 4 === text.length;
    const word = sextet(i) << 18 | sextet(i + 1) << 12
      | (last && padding === 2 ? 0 : sextet(i + 2) << 6) | (last && padding ? 0 : sextet(i + 3));
    bytes[at++] = word >> 16;
    if (at < bytes.length) bytes[at++] = word >> 8 & 0xff;
    if (at < bytes.length) bytes[at++] = word & 0xff;
  }
  return bytes;
}

// The compiled module, compiled once per realm, asynchronously.
let dosEngineCompiled = null;
function dosEngineModule() {
  if (!dosEngineCompiled) dosEngineCompiled = WebAssembly.compile(dosEngineBytes());
  return dosEngineCompiled;
}

// The compiled module, compiled synchronously, for a Node check that cannot wait on a promise.
function dosEngineModuleNow() {
  return new WebAssembly.Module(dosEngineBytes());
}

// The exports of a new instance of the compiled module `module`. The deadline clock is the
// realm's: the solver polls it only when `native_plan_solve` is given a deadline.
function dosEngineImports() {
  return { env: { frontier_clock_now: () => performance.now() } };
}
// The exports `exports` of an instance, which halt where the module was built from declarations
// other than this realm's (DOS_NATIVE_FINGERPRINT).
function dosEngineChecked(exports) {
  const built = exports.native_fingerprint() >>> 0;
  if (built !== DOS_NATIVE_FINGERPRINT) {
    throw new Error(`The engine module was built from other declarations (fingerprint `
      + `${built.toString(16)}, the declarations' ${DOS_NATIVE_FINGERPRINT.toString(16)}): `
      + 'rebuild it with tools/build_native.js.');
  }
  return exports;
}
function dosEngineInstance(module) {
  return dosEngineChecked(new WebAssembly.Instance(module, dosEngineImports()).exports);
}

// This realm's instance, whose exports preparation and the click call (dosEngineRoutines). The
// page loads it at startup, before it prepares a unit (dosEngineLoad); a matrix worker adopts an
// instance of the compiled module the page hands it (dosEngineAdopt); any other realm compiles and
// instantiates the module synchronously the first time a routine is called.
let dosEngineRealm = null;
let dosEngineLoading = null;
function dosEngineLoad() {
  if (!dosEngineLoading) {
    dosEngineLoading = dosEngineModule()
      .then(module => WebAssembly.instantiate(module, dosEngineImports()))
      .then(instance => {
        const exports = dosEngineChecked(instance.exports);
        if (!dosEngineRealm) dosEngineRealm = exports;
      });
  }
  return dosEngineLoading;
}
function dosEngineAdopt(module) {
  if (!dosEngineRealm) dosEngineRealm = dosEngineInstance(module);
  return dosEngineRealm;
}
function dosEngineRoutines() {
  if (dosEngineRealm) return dosEngineRealm;
  if (dosEngineLoading) {
    throw new Error('The engine module is still loading (dosEngineLoad): no unit is prepared '
      + 'before it is ready.');
  }
  return dosEngineAdopt(dosEngineModuleNow());
}

// --- The shared routines' calls ---

// The routine area's members the calls write and read (DOS_NATIVE_ROUTINE_AREA).
const DOS_ROUTINE_AREA_MEMBERS = Object.freeze(Object.fromEntries([['record', 'record'],
  ['operand', 'operand'], ['count', 'trace.count'], ['entry', 'trace.entry']]
  .map(([key, path]) => [key, dosNativeMemberAt(DOS_NATIVE_ROUTINE_AREA, path)])));

// The routine area of `wasm`: a view of the module's memory and the area's address in it. The
// view is remade when the module's memory grows.
let dosRoutineAreaView = null;
function dosRoutineArea(wasm) {
  if (dosRoutineAreaView && dosRoutineAreaView.wasm === wasm
      && dosRoutineAreaView.view.buffer === wasm.memory.buffer) return dosRoutineAreaView;
  dosRoutineAreaView = { wasm, view: new DataView(wasm.memory.buffer),
    base: wasm.native_routine_area() };
  return dosRoutineAreaView;
}

// Writes `value` as element `i` of the scalar member `member` at `at` of `view`.
function dosNativeWriteMember(view, at, member, i, value) {
  const type = DOS_NATIVE_TYPES[member.type];
  view[type.set](at + i * type.bytes, value, true);
}

// A word the module takes: a signed 32-bit integer, or with `bits` any 32-bit pattern (an
// enchantment set); anything else halts.
function dosRoutineWord(value, what, bits = false) {
  if (!Number.isInteger(value) || value < -0x80000000 || value > (bits ? 0xffffffff : 0x7fffffff)) {
    throw new Error(`Native routine: ${what} is ${JSON.stringify(value)}, not a 32-bit integer.`);
  }
  return value;
}

// The trace the last traced call of `wasm` left in its routine area. A trace that outgrew the
// area halts.
function dosNativeTrace(wasm) {
  const { view, base } = dosRoutineArea(wasm);
  const { count: countAt, entry } = DOS_ROUTINE_AREA_MEMBERS;
  const count = dosNativeReadMember(view, base + countAt.offset, countAt.member);
  if (count > entry.member.count) {
    throw new Error(`Native trace: ${count} entries outgrew the area's ${entry.member.count}.`);
  }
  const entries = [];
  for (let k = 0; k < count; k++) {
    entries.push(dosNativeReadStruct(view, base + entry.offset + k * entry.member.struct.size,
      entry.member.struct));
  }
  return entries;
}

// Calls this realm's export `name` with `args`, on the battle record `record`'s words and the
// `operand` words where given, and returns its result, the record it leaves (with
// DOS_NATIVE_RECORD_WORDS' fields, or null) and its trace.
function dosRoutineCall(name, args, record = null, operand = null) {
  const wasm = dosEngineRoutines();
  const { record: recordAt, operand: operandAt } = DOS_ROUTINE_AREA_MEMBERS;
  let area = dosRoutineArea(wasm);
  if (record) {
    DOS_NATIVE_RECORD_WORDS.forEach(([field, index], word) => {
      dosNativeWriteMember(area.view, area.base + recordAt.offset, recordAt.member, word,
        dosRoutineWord(index === undefined ? record[field] : record[field][index],
          `the record's ${field}`));
    });
  }
  if (operand) {
    if (operand.length > operandAt.member.count) {
      throw new Error(`Native routine: ${name}'s operand is ${operand.length} words.`);
    }
    operand.forEach((value, i) => dosNativeWriteMember(area.view, area.base + operandAt.offset,
      operandAt.member, i, dosRoutineWord(value, `${name}'s operand word ${i}`)));
  }
  const result = wasm[name](...args.map((arg, i) =>
    dosRoutineWord(arg, `${name}'s argument ${i}`, true)));
  area = dosRoutineArea(wasm);
  let left = null;
  if (record) {
    const words = dosNativeReadMember(area.view, area.base + recordAt.offset, recordAt.member);
    left = {};
    DOS_NATIVE_RECORD_WORDS.forEach(([field, index], word) => {
      if (index === undefined) left[field] = words[word];
      else (left[field] = left[field] || [])[index] = words[word];
    });
  }
  return { result, record: left, entries: dosNativeTrace(wasm) };
}

// A record routine's status: SOLVE_NATIVE_GAP is the support gap `gap` names, and any other
// status but OK halts.
function dosRoutineStatus(status, gap) {
  const SOLVE = DOS_NATIVE_STATUS.solve;
  if (status === SOLVE.OK) return;
  if (status === SOLVE.NATIVE_GAP) combatSupportGap(gap);
  const name = Object.keys(SOLVE).find(key => SOLVE[key] === status);
  throw new Error(`Native routine: status ${name || status}.`);
}

// Replays trace entries on this realm's routine stack (port_trace.js): a call and its return
// through portEnter and portLeave, each value of a routine's local through portValue under its
// quantity, and each store into the engine record `bu` through `put`, at the site the module
// names. Returns the last value replayed. Slot and roll tags are the click decoder's
// (dosNativeClickChains), and halt here.
function dosNativeReplay(entries, bu = null) {
  const KIND = DOS_NATIVE_TRACE_KIND;
  const routine = code => {
    const declared = DOS_NATIVE_TRACE_ROUTINES[code];
    if (!declared) throw new Error(`Native trace: routine code ${code} is not declared.`);
    return declared[0];
  };
  const site = code => {
    const declared = DOS_NATIVE_TRACE_SITES[code];
    if (!declared) throw new Error(`Native trace: site code ${code} is not declared.`);
    return declared;
  };
  let value;
  for (const entry of entries) {
    if (entry.kind === KIND.ENTER) portEnter(routine(entry.code));
    else if (entry.kind === KIND.LEAVE) {
      const name = routine(entry.code);
      if (PORT_TRACE.stack[PORT_TRACE.stack.length - 1] !== name) {
        throw new Error(`Native trace: ${name} returns inside `
          + `${PORT_TRACE.stack[PORT_TRACE.stack.length - 1] || 'no call'}.`);
      }
      portLeave();
    }
    else if (entry.kind === KIND.VALUE) {
      const quantity = DOS_NATIVE_QUANTITIES[entry.code];
      if (!quantity) throw new Error(`Native trace: quantity code ${entry.code} is not declared.`);
      value = portValue(quantity, entry.value, site(entry.site));
    } else if (entry.kind === KIND.STORE) {
      const [field, index] = DOS_NATIVE_RECORD_WORDS[entry.code] || [];
      if (!field || !bu) throw new Error(`Native trace: record word ${entry.code} has no field.`);
      put(bu, field, entry.value, site(entry.site), index);
    } else throw new Error(`Native trace: entry kind ${entry.kind} is not expected here.`);
  }
  return value;
}

// Replays a shared routine's trace in its port, on the engine record `bu` where the routine has
// one. Returns the call's result, which is the local's last value where it has one; the record
// ends as the module left it.
function dosRoutineReplay(call, bu) {
  const value = dosNativeReplay(call.entries, bu);
  if (value !== undefined && value !== call.result) {
    throw new Error(`Native routine: its local ends on ${value}, and it returns ${call.result}.`);
  }
  if (bu) {
    for (const [field, index] of DOS_NATIVE_RECORD_WORDS) {
      const held = index === undefined ? bu[field] : bu[field][index];
      const left = index === undefined ? call.record[field] : call.record[field][index];
      if (held !== left) {
        throw new Error(`Native routine: the record's ${field} holds ${held}, and the module `
          + `left ${left}.`);
      }
    }
  }
  return call.result;
}

// --- The click's value chains ---
//
// The chains of the figures BU_AttackTarget's calls compute, from the trace `entries` of the card
// click (native_card_resolve): for each attack call made, by its side and call
// (DOS_NATIVE_ATTACK_SLOTS), the defense chain of its Battle_Unit_Defense_Special call, the
// resistance chain of each of its Combat_Effective_Resistance queries with the roll and riders
// the query's tag names (`{ roll, riders, chain }`, TRACE_ROLL), and the defense chain of its
// Immolation spell call; the defense chain of the Wall of Fire call; and the resistance chain of
// the attacker's Cause Fear check. A call that returns before a figure has no chain for it. The
// chains have the stat chains' shape (dosValueChain, Calculator/dos_run.js). The trace replays on
// a routine stack of its own from call serial 0.
function dosNativeClickChains(entries) {
  const KIND = DOS_NATIVE_TRACE_KIND;
  const RESISTANCE = DOS_NATIVE_TRACE_ROUTINES.findIndex(([routine]) =>
    routine === 'Combat_Effective_Resistance');
  const groups = [];
  let depth = 0;
  let slot = null;
  // A roll tag, until the query it tags: the entry after it.
  let tag = null;
  for (const entry of entries) {
    if (entry.kind === KIND.SLOT) { slot = entry.code; continue; }
    if (entry.kind === KIND.ROLL) {
      if (depth === 0 || tag) throw new Error('Native click trace: a roll tag tags no query.');
      tag = { roll: entry.code, riders: entry.value };
      continue;
    }
    if (tag) {
      if (entry.kind !== KIND.ENTER || entry.code !== RESISTANCE) {
        throw new Error('Native click trace: a roll tag is not followed by a resistance query.');
      }
      groups[groups.length - 1].tags.push(tag);
      tag = null;
    }
    if (depth === 0) {
      if (entry.kind !== KIND.ENTER) {
        throw new Error(`Native click trace: entry kind ${entry.kind} outside a routine call.`);
      }
      groups.push({ routine: DOS_NATIVE_TRACE_ROUTINES[entry.code][0], slot, entries: [],
        tags: [] });
      slot = null;
    }
    groups[groups.length - 1].entries.push(entry);
    if (entry.kind === KIND.ENTER) depth++;
    else if (entry.kind === KIND.LEAVE) depth--;
  }
  if (tag) throw new Error('Native click trace: a roll tag tags no query.');
  if (depth !== 0) throw new Error('Native click trace: a routine call does not return.');
  const chains = { calls: { a: {}, b: {} }, wallOfFire: null, fear: null };
  const chainOf = values => (values.length ? dosValueChain(values) : null);
  const defense = values => values.filter(entry => entry.quantity === 'defense');
  portTraceIsolated(() => {
    for (const group of groups) {
      const { values } = portCollectValues(true, () => dosNativeReplay(group.entries));
      const { spell, rest } = dosSplitSpellValues(values);
      if (group.routine === 'BU_ProcessAttack') {
        const [side, call] = DOS_NATIVE_ATTACK_SLOTS[group.slot] || [];
        if (!side) throw new Error(`Native click trace: attack call slot ${group.slot}.`);
        // Each tag stands before its query, so with as many tags as queries the k-th tags the
        // k-th, the call's chains being in query order.
        const resistance = dosResistanceChains(rest);
        if (resistance.length !== group.tags.length) {
          throw new Error(`Native click trace: ${group.tags.length} roll tags for `
            + `${resistance.length} resistance queries.`);
        }
        chains.calls[side][call] = { defense: chainOf(defense(rest)),
          resistance: group.tags.map((tag, k) => ({ ...tag, chain: resistance[k] })),
          immolation: chainOf(defense(spell)) };
      } else if (group.tags.length) {
        throw new Error(`Native click trace: ${group.routine} has a roll tag.`);
      } else if (group.routine === 'Check_Wall_Of_Fire_Attack') {
        chains.wallOfFire = chainOf(defense(spell));
      } else if (group.routine === 'BU_CauseFear') {
        chains.fear = dosResistanceChains(values)[0] || null;
      } else if (group.routine !== 'Check_Attack_Ranged' || values.length) {
        throw new Error(`Native click trace: ${group.routine} is not one of BU_AttackTarget's `
          + 'traced calls.');
      }
    }
  });
  return chains;
}

// --- The preparation calls, the log and the records ---
//
// The module's preparation runs on its engine records through one recorder (native/recorder.c),
// which logs a traced run's routine frames and stores in the area at `native_prep_area`
// (DOS_NATIVE_PREP_AREA), and records a halt there before it traps.

// The members of the area the calls read and write.
const DOS_PREP_AREA_MEMBERS = Object.freeze(Object.fromEntries([['halt', 'halt'],
  ['haltKind', 'halt.kind'], ['count', 'log.count'], ['entry', 'log.entry']]
  .map(([key, path]) => [key, dosNativeMemberAt(DOS_NATIVE_PREP_AREA, path)])));

// The NUL-terminated UTF-8 string at `pointer` of `wasm`'s memory. The module's strings are its
// literals, which neither move nor change, so each is read once per instance.
const DOS_NATIVE_STRINGS = new WeakMap();
function dosNativeString(wasm, pointer) {
  let strings = DOS_NATIVE_STRINGS.get(wasm);
  if (!strings) DOS_NATIVE_STRINGS.set(wasm, strings = new Map());
  let text = strings.get(pointer);
  if (text !== undefined) return text;
  const bytes = new Uint8Array(wasm.memory.buffer);
  if (!pointer || pointer >= bytes.length) {
    throw new Error(`Native string: ${pointer} is not an address in the module's memory.`);
  }
  let end = pointer;
  while (end < bytes.length && bytes[end]) end++;
  if (end === bytes.length) throw new Error(`Native string: the text at ${pointer} has no end.`);
  const codes = [];
  for (let at = pointer; at < end;) {
    const lead = bytes[at];
    const extra = lead < 0x80 ? 0 : lead >= 0xF8 ? -1 : lead >= 0xF0 ? 3 : lead >= 0xE0 ? 2
      : lead >= 0xC0 ? 1 : -1;
    if (extra < 0 || at + extra >= end) {
      throw new Error(`Native string: the text at ${pointer} is not UTF-8.`);
    }
    let code = extra ? lead & (0x3F >> extra) : lead;
    for (let k = 1; k <= extra; k++) {
      if ((bytes[at + k] & 0xC0) !== 0x80) {
        throw new Error(`Native string: the text at ${pointer} is not UTF-8.`);
      }
      code = code * 64 + (bytes[at + k] & 0x3F);
    }
    codes.push(code);
    at += extra + 1;
  }
  text = String.fromCodePoint(...codes);
  strings.set(pointer, text);
  return text;
}

// A halted store's index for a scalar field (RECORD_NO_INDEX, native/recorder.c).
const DOS_NATIVE_NO_INDEX = -(2n ** 63n);

// The site of a store: `<routine>@<build>:0x<ADDRESS>`, the address in upper-case hexadecimal as
// portCheckSite reads it, or `stated:<source>`. The module ports the build the record layouts
// collate (DOS_RECORD_LAYOUTS.binary).
function dosNativeSite(wasm, stated, site, address) {
  const name = dosNativeString(wasm, site);
  return stated ? `stated:${name}`
    : `${name}@${DOS_RECORD_LAYOUTS.binary}:0x${address.toString(16).toUpperCase()}`;
}

// The error of the halt `halt` (PrepHalt): a support gap (combatSupportGap) and a branch not
// ported (portNotPorted) as the port raises them, and a fault as an Error, which for a refused
// store names the field, the site, the value and the innermost routine frame.
function dosNativeHaltError(wasm, halt) {
  const KIND = DOS_NATIVE_HALT_KIND;
  // A message that names a value holds `%d` where the halt's value is written, and one that names
  // two holds a second `%d` where its index is written (halt_value, halt_values,
  // native/recorder.c).
  let message = dosNativeString(wasm, halt.message).replace('%d', String(halt.value));
  if (halt.field < 0) message = message.replace('%d', String(halt.index));
  if (halt.kind === KIND.SUPPORT_GAP) combatSupportGap(message);
  if (halt.kind === KIND.NOT_PORTED) portNotPorted(message);
  if (halt.kind !== KIND.ERROR) throw new Error(`Native halt: kind ${halt.kind} is not declared.`);
  if (halt.field < 0) return new Error(`Native halt: ${message}`);
  const field = DOS_NATIVE_RECORD_FIELDS[halt.field];
  const index = halt.index === DOS_NATIVE_NO_INDEX ? '' : `[${halt.index}]`;
  const site = halt.site ? dosNativeSite(wasm, halt.stated, halt.site, halt.address) : 'no site';
  const frame = halt.frame ? dosNativeString(wasm, halt.frame) : 'no routine frame';
  return new Error(`put: ${field ? `${field.family}.${field.name}` : `field ${halt.field}`}`
    + `${index} (${site}) would store ${halt.value}: ${message} (inside ${frame}).`);
}

// Calls the export `name` of `wasm` with `args` and returns its result: the one call every
// preparation export goes through. A halt's trap (native/recorder.c) leaves the exported
// __stack_pointer where it trapped; it is restored, and the halt's error thrown
// (dosNativeHaltError). A trap with no halt recorded rethrows the trap.
function dosNativePrepCall(wasm, name, args = []) {
  const { haltKind, halt } = DOS_PREP_AREA_MEMBERS;
  const base = wasm.native_prep_area();
  dosNativeWriteMember(new DataView(wasm.memory.buffer), base + haltKind.offset, haltKind.member,
    0, DOS_NATIVE_HALT_KIND.NONE);
  const stack = wasm.__stack_pointer.value;
  try {
    return wasm[name](...args);
  } catch (error) {
    if (!(error instanceof WebAssembly.RuntimeError)) throw error;
    wasm.__stack_pointer.value = stack;
    const record = dosNativeReadStruct(new DataView(wasm.memory.buffer), base + halt.offset,
      halt.member.struct);
    if (record.kind === DOS_NATIVE_HALT_KIND.NONE) throw error;
    throw dosNativeHaltError(wasm, record);
  }
}

// A field's word in the log (PrepLogEntry) as the value the field holds: an unsigned field's word
// read back unsigned.
function dosNativeFieldValue(field, word) {
  return field.store === 'UNSIGNED' ? word >>> 0 : word;
}

// The key a log entry names its record by: `<family>[<instance>]`, the family's name in
// DOS_RECORD_LAYOUTS and the record's index among the engine state's records of that family
// (RecordHead).
function dosNativeRecordKey(family, instance) {
  return `${family}[${instance}]`;
}

// The log of `wasm`'s last traced preparation run, in the shape portStore logs its entries: each
// store's routine stack and call serials (numbered from 1 per run, as portEnter numbers them;
// the entries one call logs itself share one frame, as portFrame's do), its record's key
// (dosNativeRecordKey) and family, its field and index (undefined for a scalar), the values
// before and after, and its site (dosNativeSite).
function dosNativeLog(wasm) {
  const KIND = DOS_NATIVE_PREP_LOG_KIND;
  const { count: countAt, entry } = DOS_PREP_AREA_MEMBERS;
  const view = new DataView(wasm.memory.buffer);
  const base = wasm.native_prep_area();
  const count = dosNativeReadMember(view, base + countAt.offset, countAt.member);
  if (count > entry.member.count) {
    throw new Error(`Native log: ${count} entries outgrew the area's ${entry.member.count}.`);
  }
  const stack = [];
  const calls = [];
  const frames = [];
  let serial = 0;
  const empty = Object.freeze({ stack: Object.freeze([]), calls: Object.freeze([]) });
  const log = [];
  for (let k = 0; k < count; k++) {
    const e = dosNativeReadStruct(view, base + entry.offset + k * entry.member.struct.size,
      entry.member.struct);
    if (e.kind === KIND.ENTER) {
      stack.push(dosNativeString(wasm, e.site));
      calls.push(++serial);
      frames.push(null);
    } else if (e.kind === KIND.LEAVE) {
      if (!stack.length || stack[stack.length - 1] !== dosNativeString(wasm, e.site)) {
        throw new Error(`Native log: ${dosNativeString(wasm, e.site)} leaves inside `
          + `${stack[stack.length - 1] || 'no frame'}.`);
      }
      stack.pop();
      calls.pop();
      frames.pop();
    } else if (e.kind === KIND.STORE || e.kind === KIND.STATED) {
      const field = DOS_NATIVE_RECORD_FIELDS[e.field];
      if (!field) throw new Error(`Native log: field descriptor ${e.field} is not declared.`);
      const level = frames.length - 1;
      const frame = level < 0 ? empty : frames[level] || (frames[level] = Object.freeze({
        stack: Object.freeze(stack.slice()), calls: Object.freeze(calls.slice()) }));
      log.push({ stack: frame.stack, calls: frame.calls,
        record: dosNativeRecordKey(field.family, e.instance), family: field.family,
        field: field.name, index: e.index < 0 ? undefined : e.index,
        before: dosNativeFieldValue(field, e.before), after: dosNativeFieldValue(field, e.after),
        site: dosNativeSite(wasm, e.kind === KIND.STATED, e.site, e.address) });
    } else throw new Error(`Native log: entry kind ${e.kind} is not declared.`);
  }
  if (stack.length) throw new Error(`Native log: ${stack[stack.length - 1]} does not leave.`);
  return log;
}

// The record of family `family` at `pointer` of `wasm`'s memory: `record`, a plain object of its
// layout's fields in their order (DOS_RECORD_LAYOUTS), an array field as an array; and its
// `instance`. A record whose head names another family halts.
function dosNativeRecordRead(wasm, pointer, family) {
  const f = DOS_NATIVE_RECORD_FAMILIES.indexOf(family);
  if (f < 0) throw new Error(`Native record: no record family '${family}'.`);
  const struct = DOS_NATIVE_RECORD_STRUCTS[f + 1];
  const read = dosNativeReadStruct(new DataView(wasm.memory.buffer), pointer, struct);
  if (read.head.family !== f + 1) {
    throw new Error(`Native record: the record at ${pointer} is not a ${family} record.`);
  }
  const record = {};
  for (const name of Object.keys(DOS_LAYOUTS[family].fields)) record[name] = read[name];
  return { record, instance: read.head.instance };
}

// --- One card's preparation in the module ---
//
// JavaScript translates the card and decides what is supported; the module states the engine
// state from the packed input (native_prepare_unit, native/translate.c).

// `list` padded with `filler` to `count` elements; a longer list halts.
function dosNativePadded(list, count, filler, what) {
  if (list.length > count) {
    throw new Error(`Native preparation input: ${list.length} ${what}, more than its ${count}.`);
  }
  return [...list, ...Array.from({ length: count - list.length }, () => filler)];
}

// The preparation input of the card `state` on `side` under `context`
// (dosCreatePreparationContext): the card translated and checked as dosTranslatePreparation
// translates and checks it (dosPreparationCard, dosTranslateUnitChecks), and `source`, the values
// NativePreparation packs (DOS_NATIVE_PREPARATION), with `requests`, the requests in the request
// list's order (dosOrderedRequests), whose index names each in the module; or the reasons it is
// unsupported.
function dosNativePreparationInput(state, side, context) {
  const prepared = dosPreparationCard(state, side, context);
  if (!prepared.supported) return prepared;
  const { card } = prepared;
  const { globals } = context;
  const checked = dosTranslateUnitChecks(card, side, globals);
  if (!checked.supported) return checked;
  const { table, version, globalKeys, wallsWord, inCity } = checked;
  if (version !== 'mom_1.31') {
    throw new Error(`Native preparation input: the module ports MoM 1.31, not ${version}.`);
  }
  const requests = dosOrderedRequests(version, table, card, side, globalKeys);
  const node = table.nodeAura[globals.nodeAura];
  const member = name => DOS_NATIVE_PREPARATION.members.find(entry => entry.name === name);
  const stride = DOS_LAYOUTS.unit_types.stride;
  const source = {
    card: DOS_CARD_UNIT[side],
    strategic_defender: globals.strategicDefender === 'a' ? 0 : 1,
    custom: !card.roster,
    row: card.roster ? new Array(stride).fill(0) : Array.from(card.row),
    unit: { type: card.type, Level: card.unit.level, XP: card.unit.xp,
      mutations: card.unit.mutations },
    hero: !!card.hero,
    hero_record: card.hero ? { abilities: card.hero.abilities, CastingSkill: card.hero.CastingSkill }
      : { abilities: 0, CastingSkill: 0 },
    damage: card.unit.damage,
    warlord: card.wizardRetorts.includes('warlord'),
    wizard_global_count: card.wizardGlobals.length,
    wizard_globals: dosNativePadded(card.wizardGlobals, member('wizard_globals').count, 0,
      'wizard globals'),
    received: DOS_NATIVE_RECEIVED_FIELDS.map(field => card.receivedBonuses[field]),
    city: inCity,
    city_walled: wallsWord !== null,
    wall_of_fire: !!globals.wallOfFire,
    wall_of_darkness: !!globals.wallOfDarkness,
    cloud_of_shadow: !!globals.cloudOfShadow,
    heavenly_light: !!globals.heavenlyLight,
    chaos_surge: globals.chaosSurgeHeld,
    node: node !== null,
    node_type: node === null ? 0 : node,
    request_count: requests.length,
    requests: dosNativePadded(requests.map(request => ({
      spell: request.spell,
      side: request.side === null ? -1 : DOS_CARD_UNIT[request.side],
      beneficial: request.beneficial ?? false,
      caster: request.caster ?? -1,
      draw: request.draw ?? -1,
      destroyed_web: request.destroyedWeb ?? false,
    })), member('requests').count, { spell: 0, side: 0, beneficial: false, caster: 0, draw: 0,
      destroyed_web: false }, 'requests'),
  };
  return { supported: true, side, requests, source };
}

// The packed NativePreparation of a preparation input's `source` (dosNativePreparationInput).
function dosNativePreparationBytes(source) {
  const view = new DataView(new ArrayBuffer(DOS_NATIVE_PREPARATION.size));
  dosNativePack(DOS_NATIVE_PREPARATION, source, view, 0);
  return new Uint8Array(view.buffer);
}

// The engine state `wasm`'s last preparation left (EngineState, at native_prep_state): each
// record member's records as dosNativeRecordRead reads them, a record array's records in their
// instances' order and only those stated (node_count, city_count), `hero` and `hero_slot` null
// where none is stated; the other members' values; and `unit_types_bytes` as bytes. With `parts`,
// only the members it names, and of a record array only its first `parts[name]` records where
// that is a number.
function dosNativeEngineState(wasm, parts = null) {
  const view = new DataView(wasm.memory.buffer);
  const base = wasm.native_prep_state();
  const scalar = name => {
    const { offset, member } = dosNativeMemberAt(DOS_NATIVE_ENGINE_STATE, name);
    return dosNativeReadMember(view, base + offset, member);
  };
  const entry = scalar('entry_stated');
  const stated = { nodes: scalar('node_count'), _CITIES: scalar('city_count'),
    hero: scalar('hero_owner') < 0 ? 0 : 1, hero_slot: scalar('hero_slot_player') < 0 ? 0 : 1,
    entry_battle: entry, entry_unit: entry };
  // The snapshot's copies keep the instance of the record each copies.
  const copies = ['entry_battle', 'entry_unit'];
  const state = {};
  for (const member of DOS_NATIVE_ENGINE_STATE.members) {
    if (parts && !(member.name in parts)) continue;
    const at = base + member.offset;
    if (member.name === 'unit_types_bytes') {
      state[member.name] = new Uint8Array(wasm.memory.buffer.slice(at, at + member.size));
    } else if (member.name === 'unsupported') {
      const bytes = dosNativeReadMember(view, at, member);
      const end = bytes.indexOf(0);
      if (end < 0) throw new Error('Native engine state: the unsupported reason has no end.');
      state[member.name] = String.fromCharCode(...bytes.slice(0, end));
    } else if (member.struct) {
      const family = DOS_NATIVE_RECORD_FAMILIES[DOS_NATIVE_RECORD_STRUCTS.indexOf(member.struct) - 1];
      const count = member.name in stated ? stated[member.name] : member.count || 1;
      if (count > (member.count || 1)) {
        throw new Error(`Native engine state: ${count} ${member.name} records, more than its `
          + `${member.count || 1}.`);
      }
      const limited = parts && typeof parts[member.name] === 'number';
      const read = limited ? parts[member.name] : count;
      if (limited && (!member.count || !Number.isInteger(read) || read < 0 || read > count)) {
        throw new Error(`Native engine state: ${read} ${member.name} records requested of `
          + `${member.count ? count : 'a single record'}.`);
      }
      const records = Array.from({ length: read }, (_, i) => {
        const { record, instance } = dosNativeRecordRead(wasm, at + i * member.struct.size, family);
        if (instance !== i && !copies.includes(member.name)) {
          throw new Error(`Native engine state: ${member.name}[${i}] is instance ${instance}.`);
        }
        return record;
      });
      state[member.name] = member.count ? records : records[0] || null;
    } else if (member.members) state[member.name] = dosNativeReadStruct(view, at, member);
    else state[member.name] = dosNativeReadMember(view, at, member);
  }
  return state;
}

// The outcomes of the requests `requests` (dosNativePreparationInput) the module ran, from the
// engine state `engine` (dosNativeEngineState), as dosPrepareNativeUnit (Calculator/dos_run.js)
// lists them: the overland casts' in their order (dosRunOverlandRequests), then the combat
// requests' in theirs (dosRunRequests). Each is the request with its caster, `overland: true` for
// an overland cast, and whether its resolver or writer stored, or the site that refused it,
// `131:0x<ADDRESS>`.
function dosNativeOutcomes(requests, engine) {
  const OUTCOME = Object.fromEntries(DOS_NATIVE_REQUEST_OUTCOMES.map((name, code) => [name, code]));
  const overland = [];
  const combat = [];
  requests.forEach((request, i) => {
    const code = engine.outcome[i];
    const caster = engine.outcome_caster[i];
    if (code === OUTCOME.NOT_RUN) return;
    const head = engine.outcome_overland[i] ? { ...request, caster, overland: true }
      : { ...request, caster };
    let outcome;
    if (code === OUTCOME.REFUSED) {
      outcome = { ...head, refused: `131:0x${engine.outcome_refused[i].toString(16).toUpperCase()}` };
    } else if (code === OUTCOME.STORED || code === OUTCOME.NOT_STORED) {
      outcome = { ...head, stored: code === OUTCOME.STORED };
    } else throw new Error(`Native preparation: request ${i}'s outcome ${code} is not declared.`);
    (engine.outcome_overland[i] ? overland : combat).push(outcome);
  });
  for (let i = requests.length; i < engine.outcome.length; i++) {
    if (engine.outcome[i] !== OUTCOME.NOT_RUN) {
      throw new Error(`Native preparation: the module reports an outcome for request ${i}, past `
        + `the ${requests.length} requested.`);
    }
  }
  return [...overland, ...combat];
}

// The records a prepared unit keeps (dosPrepareUnit, Calculator/dos_run.js), from the engine state
// `engine` (dosNativeEngineState) a supported preparation left: the battle record and the key its
// log entries name it by (`battleKey`, dosNativeRecordKey), its persistent record and
// `unit_types` row, the loader's snapshot (`entry`), and the engine-state parts DOS_NATIVE_UNIT's
// paths read (DOS_NATIVE_ENGINE_PARTS), `_HEROES2` with the stated hero record at its player and
// type. Each record carries its layout as the port's records do, which dosHeroRecord tests.
function dosNativePreparedRecords(engine) {
  const laid = (family, record) => Object.defineProperty(record, '__layout',
    { value: DOS_LAYOUTS[family], enumerable: false });
  const units = engine._UNITS.map(record => laid('_UNITS', record));
  const battle = laid('BATTLE_UNIT', engine.BATTLE_UNIT[0]);
  const unit = units[battle.unit_idx];
  if (!unit) throw new Error(`Native preparation: the battle unit's unit_idx ${battle.unit_idx} `
    + 'names no unit record.');
  const stride = DOS_LAYOUTS.unit_types.stride;
  const row = dosDecodeUnitTypeRow(engine.unit_types_bytes.subarray(unit.type * stride,
    (unit.type + 1) * stride));
  const heroes = Array.from({ length: DOS_PLAYERS }, () => []);
  if (engine.hero) heroes[engine.hero_owner][engine.hero_type] = laid('s_HERO', engine.hero);
  const parts = { DGROUP: laid('DGROUP', engine.DGROUP),
    battlefield: laid('battlefield', engine.battlefield),
    combat_enchantments: laid('combat_enchantments', engine.combat_enchantments),
    special_type_word: engine.special_type_word, _UNITS: units, _HEROES2: heroes };
  const g = {};
  for (const part of DOS_NATIVE_ENGINE_PARTS) {
    if (!(part in parts)) throw new Error(`Native preparation: the engine state has no ${part}.`);
    g[part] = parts[part];
  }
  const entry = engine.entry_stated ? { battle: laid('BATTLE_UNIT', engine.entry_battle),
    unit: laid('_UNITS', engine.entry_unit) } : undefined;
  return { g, battle, battleKey: dosNativeRecordKey('BATTLE_UNIT', 0), unit, row, entry };
}

// The engine-state members a prepared unit is read from (dosNativeOutcomes,
// dosNativePreparedRecords), for dosNativeEngineState: of the battle records, the first.
const DOS_NATIVE_PREPARED_PARTS = Object.freeze(Object.fromEntries([['BATTLE_UNIT', 1],
  ...['DGROUP', '_UNITS', 'hero', 'battlefield', 'combat_enchantments', 'hero_owner', 'hero_type',
    'entry_battle', 'entry_unit', 'entry_stated', 'special_type_word', 'unit_types_bytes',
    'unsupported', 'outcome', 'outcome_caster', 'outcome_overland', 'outcome_refused']
    .map(name => [name, true])]));

// One card's preparation in the module (native_prepare_unit), traced or not, for the card `state`
// on `side` under `context`: the reasons the card is unsupported, as dosNativePreparationInput
// states them; or `supported`, false where the stated damage is unsupported (`unsupported`, empty
// where none), with the request outcomes (`requests`, dosNativeOutcomes), its log (dosNativeLog,
// empty untraced), and with `engineState` the whole engine state it leaves (`state`,
// dosNativeEngineState); and for a supported unit the records it keeps (dosNativePreparedRecords)
// and its NativeUnit as the module fills it (`nativeUnit`).
function dosNativePreparation(state, side, context, { trace = false, engineState = false } = {}) {
  const input = dosNativePreparationInput(state, side, context);
  if (!input.supported) return input;
  const wasm = dosEngineRoutines();
  const bytes = dosNativePreparationBytes(input.source);
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
  dosNativePrepCall(wasm, 'native_prepare_unit', [trace ? 1 : 0]);
  const engine = dosNativeEngineState(wasm, engineState ? null : DOS_NATIVE_PREPARED_PARTS);
  const unsupported = engine.unsupported ? [engine.unsupported] : [];
  const prepared = { supported: !unsupported.length, side, context, unsupported,
    requests: dosNativeOutcomes(input.requests, engine), log: trace ? dosNativeLog(wasm) : [],
    traced: trace, ...(engineState ? { state: engine } : {}) };
  if (unsupported.length) return prepared;
  const at = wasm.native_prep_unit();
  return { ...prepared, ...dosNativePreparedRecords(engine),
    nativeUnit: new Uint8Array(wasm.memory.buffer.slice(at, at + DOS_NATIVE_UNIT.size)) };
}
