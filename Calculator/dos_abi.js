// The MoM 1.31 native engine module's interface: the declarations tools/build_native.js generates
// the module's C header, native/dos_native.h, from — the module's input structs, its statuses, the
// engine constants, flag words and constant tables its C reads, the admission's codes, the shared
// routines' record words and area, the pending damage words the solver carries after the record
// words, the attack slots, the cell result, the card result, the click's call structs, the engine
// records with their field descriptors, the trace and the halt, the shipped unit_types and
// SPELLDAT tables, and the preparation input and engine state, all collected in
// DOS_NATIVE_DECLARATIONS under one fingerprint — and the layout tool that lays them out as C
// does, with the packing and reading of their members.
'use strict';

// --- The native statuses ---
//
// What `native_plan_pair`, `native_card_resolve` and `native_plan_solve` return, and the card
// result's status. tools/build_native.js declares them to C as the PairStatus and SolveStatus
// enums, each name prefixed with its group's; the worker and dosNativeCardRun read them here.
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
// The constants and flag words both the JavaScript and the module's C read, each from its home
// (dos_records.js); those only the C reads are in native/engine_constants.h. tools/build_native.js
// declares each to C as a macro of the same name: DOS_NATIVE_FLAGS as unsigned hexadecimal,
// DOS_NATIVE_VALUES as signed decimal. REQUEST_OUTCOME_<name> has no home of its own: it is a code
// of the module's own.
const DOS_NATIVE_FLAGS = Object.freeze({
  UE_BLACK_CHANNELS, UE_IRON_SKIN, USA_IMMUNITY_FIRE, USA_IMMUNITY_STONING, USA_IMMUNITY_MISSILES,
  USA_IMMUNITY_ILLUSION, USA_IMMUNITY_MAGIC, USA_IMMUNITY_DEATH, USA_IMMUNITY_POISON,
  USA_IMMUNITY_WEAPON, USA_CASTER_MASK, USA_IMMUNITY_COLD, USA_LUCKY, USA_CASTER_20, USA_CASTER_40,
  USA2_IMMOLATION, USA2_CAUSE_FEAR, UA_LARGE_SHIELD, UA_INVISIBILITY, UA_CREATE_UNDEAD,
  UA_LONG_RANGE, UA_NONCORPOREAL, UA_NEGATE_FIRST_STRIKE, UA_FANTASTIC, MV_SAILING, MV_FLYING,
  MV_TELEPORT, MV_MERGING, BUE_BLACK_SLEEP, BUE_WARPED_ATTACK, BUE_WARPED_DEFENSE,
  BUE_WARPED_RESIST, BUE_HASTE, BUE_WEB, BUE_VERTIGO, BUE_SHATTER, BUE_WEAKNESS, UM_UNDEAD,
  UM_WEAPON_QUALITY_MASK, UM_CHAOS_CHANNELS_BREATH,
  HA_CONSTITUTION, HA_SUPER_CONSTITUTION, HA_BLADEMASTER, HA_SUPER_BLADEMASTER, HA_MIGHT,
  HA_SUPER_MIGHT, HA_ARCANE_POWER, HA_SUPER_ARCANE_POWER, HA_SUPER_AGILITY, HA_LUCKY, HA_NOBLE,
  HA_AGILITY, HA_LEADERSHIP, HA_SUPER_LEADERSHIP, HA_PRAYERMASTER, HA_SUPER_PRAYERMASTER,
  HA_CHARMED, BU_ATTRIBS2_HOLY_BONUS, BU_ATTRIBS2_RESIST_ALL, ATT_ARMOR_PIERCING, ATT_FIRST_STRIKE,
  ATT_POISON, ATT_LIFE_STEAL, ATT_DOOM_DAMAGE, ATT_DESTRUCTION, ATT_ILLUSIONARY, ATT_STONING_TOUCH,
  ATT_DEATH_TOUCH, ATT_DISPEL_EVIL, ATT_AREA,
});
// What the module reports for each request (EngineState's `outcome`,
// DOS_NATIVE_PREPARATION_STRUCTS), REQUEST_OUTCOME_<name>: a request it did not run, one whose
// resolver or writer stored its effect, one whose combat resolver stored nothing, one a target
// screen refused, and one a Ruling refused, whose site is its RULING_REFUSAL_<name> code.
const DOS_NATIVE_REQUEST_OUTCOMES = Object.freeze(['NOT_RUN', 'STORED', 'NOT_STORED', 'REFUSED',
  'RULED_OUT']);
// The refusals a Ruling makes of a request (REQUEST_OUTCOME_RULED_OUT), RULING_REFUSAL_<name>,
// numbered from 1: the Undead marker's, of a Fantastic unit that is a hero, is Death-race, or is
// of a combat-summon type (CLAUDE.md, *Rulings*: a card that states an already-converted unit;
// `undead_marker`, native/prepare.c); and CoM 1's of a return and what it clears (CLAUDE.md,
// *Rulings*, as F818 proposes them; `run_combat_stage`, native/prepare.c): an overland unit
// enchantment that cannot be cast in combat, which a return cleared; and a request for a spell
// that cannot be cast in combat on a unit summoned during the combat, which has no overland
// existence (CLAUDE.md, *Rulings*: a card that states an already-converted unit). The outcome's
// site names it as `ruling:<name>` (dosNativeOutcomes, `dos_prepare.js`).
const DOS_NATIVE_RULING_REFUSALS = Object.freeze(['UNDEAD_HERO', 'UNDEAD_DEATH_RACE',
  'UNDEAD_COMBAT_SUMMON', 'RETURN_CLEARED', 'SUMMONED_OVERLAND_ONLY']);
const DOS_NATIVE_VALUES = Object.freeze({
  RACE_FIRST_FANTASTIC, rt_Chaos, rt_Death, RAT_RANGED_FLOOR, RAT_CLASS_DIVISOR, RAT_CLASS_BOULDER,
  RAT_CLASS_MISSILE, RAT_CLASS_MAGIC, RAT_ROCK, RAT_BOW, RAT_FIREBALL, RAT_SORCERY, RAT_SPRITE,
  RAT_THROWN, RAT_FIRE_BREATH, RAT_LIGHTNING_BREATH, RAT_STONING_GAZE, RAT_MULTIPLE_GAZE,
  RAT_DEATH_GAZE, sbr_NONE, sbr_Nature, sbr_Sorcery, sbr_Chaos, sbr_Life, sbr_Death, sbr_Arcane,
  MOM_LARGE_SHIELD_DEFENSE, BU_DAMAGE_CEILING, ST_TRUE, CHECK_RANGED_VISIBLE,
  CHECK_RANGED_INVISIBLE, CHECK_RANGED_DARKNESS, COMBAT_GRID_WIDTH, COMBAT_GRID_ROWS,
  CMB_GRID_MOVE_TARGET,
  WALLS_CELL_UNKNOWN_1, WALLS_CELL_DAMAGED, DOS_BATTLE_UNIT_SLOTS, RAT_NONE, OE_CRUSADE,
  OE_HOLY_ARMS, OE_CHARM_OF_LIFE, OE_SURVIVAL_INSTINCT, SPELL_MAGIC_SPIRIT, SPELL_LYCANTHROPY, CMB_NODE_SORCERY,
  CMB_NODE_NATURE, CMB_NODE_CHAOS, DOS_MOVEMENT_LEFT, SPELL_WEB, SPELL_VERTIGO, SPELL_HASTE_131, SPELL_SHATTER,
  SPELL_WARP_CREATURE, SPELL_WEAKNESS, SPELL_BLACK_SLEEP, SPELL_CLASS_UNIT_ENCHANTMENT,
  SPELL_CLASS_UNKNOWN_05, SPELL_CLASS_UNKNOWN_0F, SPELL_CLASS_UNKNOWN_0A, SPELL_CLASS_SPECIAL_CURSE,
  SPELL_CLASS_MENTAL_CURSE, SPELL_CLASS_MUNDANE_CURSE, SPELL_STONE_SKIN, SPELL_RESIST_ELEMENTS,
  SPELL_RESIST_MAGIC, SPELL_IMMOLATION, SPELL_CLOAK_OF_FEAR, SPELL_TRUE_SIGHT, SPELL_MAGIC_IMMUNITY,
  SPELL_INVISIBILITY, SPELL_WIND_WALKING, SPELL_WRAITH_FORM, SPELL_CHAOS_CHANNELS, SPELL_BLACK_CHANNELS, SPELL_HEROISM,
  SPELL_FIREBALL, SPELL_HASTE_COM1, SPELL_STASIS_COM1, SPELL_WRAITH_FORM_COM1,
  SPELL_FOCUS_MAGIC_COM1, SPELL_TERROR_COM1, SPELL_BLOOD_LUST_COM1, SPELL_MYSTIC_SURGE_COM1,
  SPELL_RAISE_DEAD, SPELL_EXALTATION_COM1, SPELL_ANIMATE_DEAD, BLUR_ATTKR, BLUR_DFNDR,
  ...Object.fromEntries(DOS_NATIVE_REQUEST_OUTCOMES.map((name, code) =>
    [`REQUEST_OUTCOME_${name}`, code])),
  ...Object.fromEntries(DOS_NATIVE_RULING_REFUSALS.map((name, code) =>
    [`RULING_REFUSAL_${name}`, code + 1])),
});
// The engine's constant tables both the JavaScript and the module's C read, each from its home
// (dos_records.js); tools/build_native.js declares each to C as a static const int32_t array of
// the same name.
const DOS_NATIVE_ARRAYS = Object.freeze({ UT_IN_PLACE_FANTASTIC_ROWS, UT_COMBAT_SUMMON_ROWS });
// The constant tables whose values differ by version, each by version, from its home
// (dos_records.js); tools/build_native.js declares each to C under each build's `#if BUILD`, as
// the table of the versions that build serves.
const DOS_NATIVE_BUILD_ARRAYS = Object.freeze({ TBL_EXPERIENCE: DOS_TBL_EXPERIENCE });

// --- The admission's codes ---
//
// The words `native_plan_pair` leaves in the cell result (CombatClick, DOS_NATIVE_CELL_STRUCTS)
// that name a status, a site or a test; tools/build_native.js declares each table to C as an enum
// in its order, and dosNativeAdmissionResult (`dos_card.js`) decodes the words by it.
// - DOS_NATIVE_CLICK_STATUS: the click's status, CLICK_<name>. CONVERTED is a click
//   Battle_Unit_Attack makes the other kind of attack than the Ranged attack control states,
//   which the ruling on that control refuses (CLAUDE.md, *Rulings*).
// - DOS_NATIVE_SITES: the site code, SITE_<name>, and the engine site it names in each site build
//   (dosEngineSiteLabel), or null for a code named by a ruling or deviation: the site table's
//   (DOS_CLICK_SITES, `dos_sites.js`).
// - DOS_NATIVE_QUERY: the query flags, QUERY_<name>, which BU_AttackTarget's tests on the admitted
//   click set.
const DOS_NATIVE_CLICK_STATUS = Object.freeze(['ATTACK', 'STOPPED', 'WALL', 'REFUSED', 'POSITION',
  'ENTRY', 'CONVERTED']);
const DOS_NATIVE_SITES = Object.freeze(DOS_CLICK_SITES.map(({ name, site }) =>
  Object.freeze([name, site && Object.freeze(Object.keys(site.addresses)
    .map(build => dosEngineSiteLabel(site, build)))])));
const DOS_NATIVE_QUERY = Object.freeze({ RANGED_GATE: 1, WALL_OF_FIRE: 2 });

// --- The battle record words ---
//
// The engine routines unit preparation shares with the click (native/shared_routines.c) read
// and write the battle record words DOS_NATIVE_RECORD_WORDS lists, in the order the module's
// records carry them: word i is field i here, at its index into an array field.
// tools/build_native.js declares the words to C as REC_<FIELD>, and each word's BATTLE_UNIT field
// descriptor and element as RECORD_WORDS, after the field descriptors.
const DOS_NATIVE_RECORD_WORDS = Object.freeze([['damage', 0], ['damage', 1], ['damage', 2],
  ['front_figure_damage'], ['Cur_Figures'], ['Extra_Hits'], ['hits']].map(Object.freeze));
// The solver's frontier rows and the sampler carry each side's battle record words followed by
// the click's pending damage, DOS_NATIVE_PENDING_WORDS: one word per damage kind, at its DMG_*
// index, which the attack's calls book and BU_ApplyDamage applies to the record.
// tools/build_native.js declares the first to C as REC_PENDING, and the record words with the
// pending words as SIDE_WORDS.
const DOS_NATIVE_PENDING_WORDS = Object.freeze([['pending', 0], ['pending', 1], ['pending', 2]]
  .map(Object.freeze));

// --- The attack call slots ---
//
// DOS_NATIVE_ATTACK_SLOTS, SLOT_<side>_<call>: BU_AttackTarget's distinct BU_ProcessAttack calls,
// in its order, by the calling side and the call the click decode names it by (dosNativeCardCalls).
// tools/build_native.js declares them to C as an enum in this order.
const DOS_NATIVE_ATTACK_SLOTS = Object.freeze([['a', 'ranged'], ['a', 'shared'],
  ['b', 'shared'], ['a', 'melee'], ['b', 'melee']].map(Object.freeze));

// --- The layout tool ---
//
// Each struct is declared once, here: tools/build_native.js generates its C struct from the
// declaration, and JavaScript packs and reads it through the same declaration. A struct lays its
// members out as C does, sorted by alignment, and the header asserts every offset. A record field
// takes its C type from the width and signedness DOS_RECORD_LAYOUTS states and holds the values a
// store into the record can leave (record_put, native/recorder.c); any other field states its
// type, and a field JavaScript packs how its source value is encoded. Each member's `about` names
// what it holds, which the header states beside it.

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
  // Output only, read as a BigInt: a halted store's index and value (Halt,
  // DOS_NATIVE_RUN_STRUCTS).
  int64: Object.freeze({ bytes: 8, min: -Infinity, max: Infinity, set: 'setBigInt64',
    c: 'int64_t' }),
});

// How a packed field's source value becomes its integer; undefined where it has none. A field
// with a token list encodes a token as its index in the list.
const DOS_NATIVE_ENCODINGS = Object.freeze({
  flag: value => value === true ? 1 : value === false ? 0 : undefined,
  decimal: value => typeof value === 'string' && /^(0|[1-9][0-9]*)$/.test(value)
    ? Number(value) : undefined,
});

// One field: its C member name and type, what it holds (`about`), and optionally an element
// count, an encoding, the token list a token field indexes, and a range narrower than its type's.
function dosNativeField(name, type, { about, count = null, encode = null, tokens = null, min,
  max }) {
  if (!DOS_NATIVE_TYPES[type]) throw new Error(`Native layout: ${name} has type ${type}`);
  return Object.freeze({ name, type, about, count,
    encode: tokens ? value => tokens.indexOf(value) : encode && DOS_NATIVE_ENCODINGS[encode],
    tokens: tokens && Object.freeze([...tokens]),
    min: min ?? DOS_NATIVE_TYPES[type].min, max: max ?? DOS_NATIVE_TYPES[type].max });
}

// The binaries whose record layouts the native records hold (DOS_BINARY_LAYOUTS, dos_records.js).
const DOS_NATIVE_RECORD_BINARIES = Object.freeze(Object.keys(DOS_BINARY_LAYOUTS));

// The fields `fields` of the engine record `family`, as a member group named `name`, each field
// holding `<about>.<field>`. A field is typed to hold what a store into it can leave in every
// binary that lays it out: its widest width, signed where any binary's signedness is signed or
// unresolved, and an int32 where any binary holds it as an integer (dosIntegerHPField). Its
// signedness may not be signed in one binary and unsigned in another.
function dosNativeRecord(name, about, family, fields) {
  return Object.freeze({ name, members: fields.map(field => {
    const stated = DOS_NATIVE_RECORD_BINARIES.map(binary => [binary,
      DOS_BINARY_LAYOUTS[binary][family].fields[field]]).filter(([, entry]) => entry);
    if (!stated.length) throw new Error(`Native layout: ${family} has no field ${field}`);
    const counts = new Set(stated.map(([, entry]) => entry.count || null));
    if (counts.size > 1) throw new Error(`Native layout: ${family}.${field}'s count differs by binary.`);
    const options = { about: `${about}.${field}`, count: stated[0][1].count || null };
    if (stated.some(([binary]) => dosIntegerHPField(binary, family, field))) {
      return dosNativeField(field, 'int32', options);
    }
    const signs = stated.map(([, entry]) => entry.sign);
    const signed = signs.some(sign => sign === 's' || sign === null);
    if (signed && signs.some(sign => sign === 'u' || sign === 'bits')) {
      throw new Error(`Native layout: ${family}.${field} is signed in one binary and unsigned in another.`);
    }
    // An unresolved signedness holds only the values both readings agree on.
    if (signs.every(sign => sign === null)) options.min = 0;
    const width = Math.max(...stated.map(([, entry]) => entry.width));
    return dosNativeField(field, `${signed ? 'int' : 'uint'}${8 * width}`, options);
  }) });
}


// A member named `name` holding one, or `count`, of the laid-out struct `struct`, a C typedef
// (DOS_NATIVE_CLICK_STRUCTS); `about` names what it holds.
function dosNativeStructMember(name, struct, about, count = null) {
  return Object.freeze({ name, struct, about, count });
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

// Writes the struct or member group `struct` at `base` of `view` from `source`, an object holding
// each member's value under the member's name: a member group's an object of its members, a
// member of a struct type the list of its `count` elements' objects (or the one object), and a
// counted field the list of its values. An absent or null value, or one its field cannot hold,
// halts.
function dosNativePack(struct, source, view, base, where = struct.name) {
  if (!source || typeof source !== 'object') {
    throw new Error(`Native input: ${where} is ${JSON.stringify(source)}, not an object.`);
  }
  for (const member of struct.members) {
    const at = base + member.offset;
    const path = `${where}.${member.name}`;
    const raw = source[member.name];
    if (member.members) { dosNativePack(member, raw, view, at, path); continue; }
    if (member.struct) {
      const elements = member.count ? raw : [raw];
      if (!Array.isArray(elements) || elements.length !== (member.count || 1)) {
        throw new Error(`Native input: ${path} is not ${member.count || 1} elements.`);
      }
      elements.forEach((element, i) => dosNativePack(member.struct, element, view,
        at + i * member.struct.size, member.count ? `${path}[${i}]` : path));
      continue;
    }
    if (member.count && !((Array.isArray(raw) || ArrayBuffer.isView(raw))
        && raw.length === member.count)) {
      throw new Error(`Native input: ${path} is not ${member.count} values.`);
    }
    const type = DOS_NATIVE_TYPES[member.type];
    for (let i = 0; i < (member.count || 1); i++) {
      const value = member.count ? raw[i] : raw;
      const place = member.count ? `${path}[${i}]` : path;
      if (value === undefined || value === null) {
        throw new Error(`Native input: ${place} is ${value === null ? 'null' : 'absent'}.`);
      }
      const encoded = member.encode ? member.encode(value) : value;
      if (!Number.isInteger(encoded) || encoded < member.min || encoded > member.max) {
        throw new Error(`Native input: ${place} is ${JSON.stringify(value)}, which `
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

// --- The native input ---
//
// The module reads one NativeUnit per prepared unit (DOS_NATIVE_UNIT, the engine records a
// preparation leaves, declared with the preparation's structs below) and one NativeContext per
// matrix or card click: every field the click reads of the fixed settings beside the records,
// packed (dosNativeInputImage, `dos_card.js`) from the context's `click`
// (dosCreatePreparationContext, `dos_translate.js`).
const DOS_NATIVE_CONTEXT = dosNativeLayout({ name: 'NativeContext', members: [
  dosNativeField('ranged_check', 'uint8', { about: 'globals.rangedCheck', encode: 'flag' }),
  dosNativeField('ranged_dist', 'int32', { about: 'globals.rangedDist', encode: 'decimal' }),
  dosNativeField('city_position', 'uint8', { about: 'sides.<side>.cityPosition', count: 2,
    tokens: DOS_SUPPORT_VALUES.cityPosition }),
] });

// --- The routine area and the cell result ---
//
// tools/build_native.js declares each struct of DOS_NATIVE_ROUTINE_STRUCTS and
// DOS_NATIVE_CELL_STRUCTS to C as a typedef, in this order; JavaScript reads them through their
// declared members (dosNativeMemberAt, dosNativeReadMember).
// - DOS_NATIVE_ROUTINE_STRUCTS: RoutineArea (the record words DOS_NATIVE_RECORD_WORDS and the
//   operand of the record routine probes, native/probes.c).
// - DOS_NATIVE_CELL_STRUCTS: Square (a combat grid square); CombatClick (one click on the
//   defender's square, its status, site and query flags coded by the admission's tables above);
//   ClickAdmission (the matchup's admission: the click on the squares the units stand on, and the
//   number of candidate square pairs); NativeCellResult (what `native_plan_pair`,
//   `native_plan_solve` and `native_plan_sample` publish, native/plan.c: the admission, each side's
//   remaining HP at the click, a sampled cell's RNG seed and the two means, terminal or sampled).
const DOS_NATIVE_ROUTINE_STRUCTS = (() => {
  const word = (name, about, count = null) => dosNativeField(name, 'int32', { about, count });
  const area = dosNativeLayout({ name: 'RoutineArea', members: [
    word('record', 'the record words DOS_NATIVE_RECORD_WORDS', DOS_NATIVE_RECORD_WORDS.length),
    word('operand', 'the operand of a record routine probe', 3),
  ] });
  return Object.freeze([area]);
})();
const DOS_NATIVE_ROUTINE_AREA = DOS_NATIVE_ROUTINE_STRUCTS[0];
const DOS_NATIVE_CELL_STRUCTS = (() => {
  const word = (name, about, count = null) => dosNativeField(name, 'int32', { about, count });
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
    dosNativeField('sample_seed', 'uint32', { about: 'a sampled cell\'s RNG seed' }),
    dosNativeField('mean', 'float64', { about: 'the two means', count: 2 }),
  ] });
  return Object.freeze([square, click, admission, cell]);
})();
const DOS_NATIVE_CELL_RESULT = DOS_NATIVE_CELL_STRUCTS[3];

// --- The card result ---
//
// What `native_card_resolve` publishes for one card click: the plan's phase sequence run once into
// the card sink (native/solver_core/card.c and native/card_sink.c), with no deadline and no sampling. tools/build_native.js
// declares the two tables to C as enums in their order (CARD_METRIC_<name>, CARD_PHASE_<name>),
// DOS_NATIVE_CARD_INDEX as macros, and the result as the NativeCardResult struct.
// - DOS_NATIVE_CARD_METRICS: each side's distributions at the end of the click. `damage` is the
//   published cumulative total, the side's net HP loss: its remaining HP at the start of the
//   attack less its remaining HP on its final record, Extra_Hits included, negative where its
//   heals added more than the click's damage removed (CLAUDE.md, *Architecture*); `regular`,
//   `undead`, `irreversible` and `extra_hits` are the damage categories and Extra_Hits of the
//   record BU_ApplyDamage leaves once the click's damage is applied;
//   `raw_drain` and `healed` are the summed raw drains of the side's Life Steal and the HP its
//   heals restored, each heal measured with the side's pending damage applied.
// - DOS_NATIVE_CARD_PHASES: the phases the sequence runs, each at most once, in its order. A
//   phase's marginal on a side is its damage to that side, capped at the side's remaining HP on
//   entry to the phase; a side the phase does not strike has none (no bins). The two Cause Fear
//   records are the figures Cause Fear removes, on each side, from the strikes of the record after
//   them: the First Strike block's draw, which removes A's own figures, and the exchange's draws,
//   which remove B's counterattacking figures and, without First Strike, A's.
// - DOS_NATIVE_CARD_RIDERS: the riders of a phase's strikes, the card's one rider vocabulary, in
//   the page's display order, which is also the order a phase row's title names them in. Each
//   record has a distribution per rider for each striking side: its strikes' uncapped damage
//   booked by that rider (`melee` the base roll, automatic damage included; `lifeSteal` the raw
//   drain), or `lifeStealHeal`, the HP its heals restored to the striking side, each heal
//   measured with that side's pending damage applied. A row that does not make the strike folds
//   in at 0. `rider_present` marks, per record j and striking side s at 2 * j + s, the riders its
//   strikes place (bit CARD_RIDER_<name>). Each rider's `panel` is its histogram's name, and
//   `title` the name a phase row's title gives it. `melee` has neither: the row's own attack
//   names it (gazeBaseLabel, Calculator/card_labels.js, on a gaze row). The title leaves a rider
//   another of its names covers: `lifeStealHeal`, which `lifeSteal`'s covers.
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
  ['stoningGaze', 'Stoning Gaze', 'Stoning Gaze'],
  ['deathGaze', 'Death Gaze', 'Death Gaze'],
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
  const field = (name, type, about, count = null) => dosNativeField(name, type, { about, count });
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
//   automatic); CauseFear (whether BU_AttackTarget makes the check, whether the source causes
//   Fear, and its per-figure roll); AttackSide (the record words DOS_NATIVE_RECORD_WORDS,
//   Max_Figures, and BU_AttackTarget's tests on the side: First Strike, Negate First Strike,
//   Haste, Black Sleep and the ranged Haste repeat's gate); AttackTarget (each side; each slot's
//   call and whether it is made; the Wall of Fire call; each Cause Fear check by its source, A's
//   on B then B's on A).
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
  const word = (name, about, count = null) => dosNativeField(name, 'int32', { about, count });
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
    word('made', 'whether BU_AttackTarget makes the check'),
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
    dosNativeStructMember('fear', fear, 'each Cause Fear check by its source, A\'s then B\'s', 2),
  ] });
  return Object.freeze([roll, spell, call, fear, side, target]);
})();
const DOS_NATIVE_ATTACK_TARGET = DOS_NATIVE_CLICK_STRUCTS[DOS_NATIVE_CLICK_STRUCTS.length - 1];

// --- The engine records and their recorder ---
//
// The module's engine records and the recorder every store into one goes through
// (native/recorder.c). tools/build_native.js declares them to C:
// - DOS_NATIVE_RECORD_FAMILIES: the record families the engine state holds (EngineState, below:
//   the records the translation states, `_HEROES2`'s s_HERO, `hero_slots`, `nodes` and `_CITIES`
//   among them, and the decoded `unit_types` rows), as RECORD_<family>, from 1, so a zeroed record
//   names none.
// - DOS_NATIVE_FIELD_STORES: how a field's store narrows a value, FIELD_STORE_<name>: wrapped to
//   its width and read back signed or unsigned (`bits` is unsigned), held only on [0, half) for an
//   unresolved signedness, and held as an integer for the integer-HP deviation
//   (dosIntegerHPField, dos_records.js); ABSENT, a field the module's binary does not lay out,
//   which a store halts on.
// - DOS_NATIVE_RECORD_STRUCTS: RecordHead (the record's family and its instance within the
//   family, the identity its log entries carry), then one struct per family, Rec_<family>: its
//   head at offset 0, then every field any binary's layout states (DOS_BINARY_LAYOUTS): MoM
//   1.31's in its order, then each other binary's own, typed as dosNativeRecord types it. Every
//   build's module shares the structs.
// - DOS_NATIVE_RECORD_FIELD: RecordField, one field's descriptor, which also names the field's
//   offset in the engine's own record (`layout_offset`), where a routine copying raw bytes reads
//   it; DOS_NATIVE_RECORD_FIELDS, the fields, families in their order and each family's fields in
//   its struct's, which a store names by index: each with its member's offset, element size and
//   count, and by binary its width, store and layout offset (`binaries`; width 0 and the store
//   ABSENT where the binary does not lay it out, dosNativeRecordFieldIn). The header states each
//   build's descriptors as the table RECORD_FIELDS, under its `#if BUILD`, and the index of each
//   field its binary lays out.
const DOS_NATIVE_RECORD_FAMILIES = Object.freeze(['DGROUP', '_UNITS', 'BATTLE_UNIT', 'players',
  's_HERO', 'hero_slots', 'battlefield', 'combat_enchantments', 'holy_bonus', 'resistance_to_all',
  'leadership_bonus', 'grid', 'nodes', '_CITIES', 'unit_types', 'events']);
const DOS_NATIVE_FIELD_STORES = Object.freeze(['SIGNED', 'UNSIGNED', 'UNRESOLVED', 'INTEGER',
  'ABSENT']);
// Every field of `family` any binary lays out, in DOS_NATIVE_RECORD_STRUCTS's order.
function dosNativeRecordFieldNames(family) {
  const names = [];
  for (const binary of DOS_NATIVE_RECORD_BINARIES) {
    for (const name of Object.keys(DOS_BINARY_LAYOUTS[binary][family].fields)) {
      if (!names.includes(name)) names.push(name);
    }
  }
  return names;
}
const DOS_NATIVE_RECORD_STRUCTS = (() => {
  const word = (name, about) => dosNativeField(name, 'int32', { about });
  const head = dosNativeLayout({ name: 'RecordHead', members: [
    word('family', 'the record\'s family, RECORD_*'),
    word('instance', 'the record\'s index among its family\'s'),
  ] });
  const records = DOS_NATIVE_RECORD_FAMILIES.map(family => {
    const fields = dosNativeRecordFieldNames(family);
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
  ['width', 'its width in bytes, which a store wraps to; 0 where the build does not lay it out'],
  ['bytes', 'its member\'s element size in bytes'], ['store', 'its store, FIELD_STORE_*'],
  ['count', 'its element count, 0 for a scalar'],
  ['layout_offset', 'its offset in the engine\'s record'],
].map(([name, about]) => dosNativeField(name, 'int32', { about })) });
const DOS_NATIVE_RECORD_FIELDS = Object.freeze(DOS_NATIVE_RECORD_FAMILIES.flatMap((family, f) =>
  dosNativeRecordFieldNames(family).map(name => {
    const member = DOS_NATIVE_RECORD_STRUCTS[f + 1].members.find(entry => entry.name === name);
    const binaries = Object.freeze(Object.fromEntries(DOS_NATIVE_RECORD_BINARIES.map(binary => {
      const field = DOS_BINARY_LAYOUTS[binary][family].fields[name];
      if (!field) return [binary, Object.freeze({ width: 0, store: 'ABSENT', layout_offset: 0 })];
      const store = dosIntegerHPField(binary, family, name) ? 'INTEGER' : field.sign === null
        ? 'UNRESOLVED' : field.sign === 's' ? 'SIGNED' : 'UNSIGNED';
      return [binary, Object.freeze({ width: field.width, store, layout_offset: field.offset })];
    })));
    return Object.freeze({ family, name, offset: member.offset,
      bytes: DOS_NATIVE_TYPES[member.type].bytes, count: member.count || 0, binaries });
  })));
// The field `field` of DOS_NATIVE_RECORD_FIELDS as binary `binary` lays it out: its family, name,
// member offset, element size and count, and that binary's width, store and layout offset.
function dosNativeRecordFieldIn(field, binary) {
  const stated = field.binaries[binary];
  if (!stated) throw new Error(`Native records: no binary '${binary}' lays out the records.`);
  return { family: field.family, name: field.name, offset: field.offset, bytes: field.bytes,
    count: field.count, ...stated };
}
// Each DOS version's field descriptors, its binary's (DOS_VERSION_RECORD_BINARY), as
// [version, descriptors]: the header's RECORD_FIELDS of the build serving that version.
const DOS_NATIVE_RECORD_FIELD_TABLES = Object.freeze(Object.entries(DOS_VERSION_RECORD_BINARY)
  .map(([version, binary]) => Object.freeze([version, Object.freeze(DOS_NATIVE_RECORD_FIELDS
    .map(field => Object.freeze(dosNativeRecordFieldIn(field, binary))))])));

// The trace and the halt (native/recorder.c), which every export that can halt leaves, the
// preparation's and the click's alike. tools/build_native.js declares the two tables to C as enums
// in their order and each struct of DOS_NATIVE_RUN_STRUCTS as a typedef, in this order.
// - DOS_NATIVE_HALT_KINDS, HALT_<name>: what stopped the module. NONE, until a halt; ERROR, a
//   fault (Error); SUPPORT_GAP, an input the port does not execute (combatSupportGap,
//   Calculator/dos_module.js); NOT_PORTED, a reconstructed branch the port does not execute
//   (dosNativeHaltError).
// - DOS_NATIVE_TRACE_KINDS, TRACE_<name>: a routine frame's entry (its name at `site`) and its
//   leave; a routine's store (the routine's name at `site`, its address at `address`) and a stated
//   store (its source at `site`), each with its cause at `cause`; a value a routine's local takes
//   (the routine's name at `site`, its address at `address`, the local's name at `quantity`, the
//   value at `after`, and at `cause` the cause of a term, a value the routine states one for
//   (TRACE_TERM), otherwise 0); and the click's tags: the slot of BU_AttackTarget's next attack call
//   (SLOT_*, at `index`), and the roll of BU_ProcessAttack's next resistance query
//   (DOS_NATIVE_ATTACK_ROLLS, at `index`) with the riders its outcome is booked in (a bit per
//   DOS_NATIVE_CARD_RIDERS index, at `after`).
// - DOS_NATIVE_RUN_STRUCTS: Halt (the halt: its kind and message, and for a store's halt the
//   field descriptor, or -1, the store's site, the innermost routine frame, the index and the
//   value; for another halt, the value its message names at `%d`); TraceEntry (one trace entry: a
//   store's field descriptor, or -1, record instance, index, or -1 for a scalar, the words before
//   and after, each its field's bits as a signed word, and its cause); Trace (the entry count and
//   the block holding them: its first, TRACE_CAP entries in the area, or past them a larger block
//   the trace grows into in the solver's arena, native/recorder.c); RunArea (the halt and the
//   trace of the last traced run, at `native_run_area`). Strings are pointers to NUL-terminated
//   text in the module's memory.
const DOS_NATIVE_HALT_KINDS = Object.freeze(['NONE', 'ERROR', 'SUPPORT_GAP', 'NOT_PORTED']);
const DOS_NATIVE_HALT_KIND = Object.freeze(Object.fromEntries(
  DOS_NATIVE_HALT_KINDS.map((name, code) => [name, code])));
const DOS_NATIVE_TRACE_KINDS = Object.freeze(['ENTER', 'LEAVE', 'STORE', 'STATED', 'VALUE', 'SLOT',
  'ROLL']);
const DOS_NATIVE_TRACE_KIND = Object.freeze(Object.fromEntries(
  DOS_NATIVE_TRACE_KINDS.map((name, code) => [name, code])));
const DOS_NATIVE_RUN_STRUCTS = (() => {
  const member = (name, type, about) => dosNativeField(name, type, { about });
  const halt = dosNativeLayout({ name: 'Halt', members: [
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
  const entry = dosNativeLayout({ name: 'TraceEntry', members: [
    member('kind', 'int32', 'the entry kind, TRACE_*'),
    member('field', 'int32', 'the field descriptor'),
    member('instance', 'int32', 'the record\'s instance'),
    member('index', 'int32', 'the element, or -1; a tag\'s slot or roll'),
    member('before', 'int32', 'the field\'s word before'),
    member('after', 'int32', 'the field\'s word after; a value; a roll\'s riders'),
    member('site', 'uint32', 'the routine name or stated source'),
    member('address', 'uint32', 'the store\'s or value\'s address'),
    member('quantity', 'uint32', 'a value\'s local'),
    member('cause', 'int32', 'a store\'s or a term\'s cause, CAUSE_*, or 0'),
  ] });
  const trace = dosNativeLayout({ name: 'Trace', members: [
    member('count', 'int32', 'the entries listed'),
    member('capacity', 'int32', 'the entries the block at `at` holds'),
    member('at', 'uint32', 'the block holding the entries: `entry`, or a grown block in the arena'),
    dosNativeStructMember('entry', entry, 'the first block of entries', 16384),
  ] });
  const area = dosNativeLayout({ name: 'RunArea', members: [
    dosNativeStructMember('halt', halt, 'the halt'),
    dosNativeStructMember('trace', trace, 'the trace of the last traced run'),
  ] });
  return Object.freeze([halt, entry, trace, area]);
})();
const DOS_NATIVE_RUN_AREA = DOS_NATIVE_RUN_STRUCTS[3];
// The write causes (DOS_WRITE_CAUSES, `dos_write_causes.js`), CAUSE_<name> in C, numbered from 1:
// a store's cause is one of them (record_put, native/recorder.c). Each carries its halt message
// where it is inactive, and null otherwise.
const DOS_NATIVE_WRITE_CAUSES = Object.freeze(DOS_WRITE_CAUSES.map(cause => Object.freeze({
  name: dosWriteCauseName(cause.key), halt: cause.kind === 'inactive' ? cause.halt : null })));

// --- The preparation input, the engine state and the tables they read ---
//
// One card's preparation (native/translate.c) reads one NativePreparation, which JavaScript packs
// from the translated card (dosPreparationInput, `dos_translate.js`), and states its engine state, EngineState,
// from it. tools/build_native.js declares them to C:
// - DOS_NATIVE_UNIT_TYPE_TABLE: each version's shipped `unit_types` rows (DOS_SHIPPED_UNIT_TYPES,
//   Calculator/dos_translate.js), each row its type's, as UNIT_TYPE_BYTES with row t at
//   t * UNIT_TYPE_STRIDE and one zero row after them for the load's two-byte over-copy
//   (dosUnitTypeTable). Every version's table has the same row count, UNIT_TYPE_ROWS, so the
//   engine state's copy of it has one layout; the header states each build's table under its
//   `#if BUILD`.
// - DOS_NATIVE_SPELL_DATA: each version's SPELLDAT records the port states (DOS_SPELL_DATA,
//   Calculator/dos_records.js), as SPELL_DATA by spell index, each field by SPELL_FIELD_<name>,
//   the fields every version's records state, with for each field a record does not state the
//   message spell_field (native/translate.c) halts a read of it with; the header states each
//   build's records under its `#if BUILD`.
// - DOS_NATIVE_RECEIVED_FIELDS: the records of the received battlefield bonuses
//   (apply_received_battlefield_bonuses, native/combat_start.c), in the support table's order,
//   RECEIVED_<field>, by which a preparation input's and the engine state's `received` hold their
//   values.
// - DOS_NATIVE_PREPARATION_STRUCTS: NativeRequest (one request as dosOrderedRequests lists it: its
//   spell, 0 for the Undead marker and for CoM 1's Animated earlier; the side it targets, 0 for
//   card a's and 1 for card b's, or -1 for a marked global; whether it is beneficial; a global's
//   caster player, or -1; the stated draw, or -1; whether a stored web is destroyed; the cause its
//   control is, CAUSE_*, which its cast's writes state; whether it is a conversion, whether it is
//   the Undead marker, and whether it is CoM 1's Animated earlier);
//   NativePreparation (one card's preparation input, below); EngineState
//   (the engine state the translation states and preparation leaves, native/translate.c, below);
//   NativeUnit (the prepared unit the click reads, below).
const DOS_NATIVE_UNIT_TYPE_TABLE = (() => {
  const stride = DOS_LAYOUTS.unit_types.stride;
  const versions = Object.keys(DOS_SHIPPED_UNIT_TYPES).map(version => {
    const rows = dosShippedUnitTypeRows(version).map((row, type) => {
      if (row.type !== type || row.bytes.length !== stride
          || row.bytes.some(byte => !Number.isInteger(byte) || byte < 0 || byte > 0xFF)) {
        throw new Error(`Native unit types: ${version} row ${type} is not type ${type}'s ${stride} bytes.`);
      }
      return Object.freeze([row.name, Object.freeze([...row.bytes])]);
    });
    return Object.freeze([version, Object.freeze(rows)]);
  });
  const rowCount = versions[0][1].length;
  const uneven = versions.filter(([, rows]) => rows.length !== rowCount).map(([version]) => version);
  if (uneven.length) {
    throw new Error(`Native unit types: ${uneven.join(', ')} do not have ${versions[0][0]}'s ${rowCount} rows.`);
  }
  return Object.freeze({ stride, rowCount, versions: Object.freeze(versions) });
})();
const DOS_NATIVE_SPELL_DATA = (() => {
  const tables = Object.entries(DOS_SPELL_DATA).map(([version, table]) => [version,
    Object.entries(table).map(([spell, record]) => [Number(spell), record]).sort(([p], [q]) => p - q)]);
  const fields = Object.freeze([...new Set(tables.flatMap(([, records]) =>
    records.flatMap(([, record]) => Object.keys(record))))].filter(field => field !== 'name'));
  const versions = tables.map(([version, records]) => Object.freeze([version,
    Object.freeze(records.map(([spell, record]) => Object.freeze({ spell, name: record.name,
      values: Object.freeze(fields.map(field => {
        const value = record[field] ?? null;
        if (value !== null && (!Number.isInteger(value) || value < -0x80000000
            || value > 0x7FFFFFFF)) {
          throw new Error(`Native SPELLDAT: ${version} ${record.name}'s ${field} is not a 32-bit integer.`);
        }
        return value;
      })) })))]));
  const count = Math.max(...versions.flatMap(([, records]) => records.map(({ spell }) => spell))) + 1;
  return Object.freeze({ fields, count, versions: Object.freeze(versions) });
})();
// The received battlefield bonuses' fields, every support table's, in the order the tables
// state them; a version whose table states none packs zeros (dosTranslateCard).
const DOS_NATIVE_RECEIVED_FIELDS = Object.freeze([...new Set(Object.values(DOS_SUPPORT_TABLES)
  .flatMap(table => Object.values(table.receivedBonuses)))]);
// The flags the ally rows of every support table are packed as, in the order the tables state
// them; a version whose table states none packs them false (dosTranslateCard).
const DOS_NATIVE_ALLY_MEMBERS = Object.freeze([...new Set(Object.values(DOS_SUPPORT_TABLES)
  .flatMap(table => Object.values(table.allies)))]);
// The flags the summon rows of every support table are packed as, likewise; preparation and the
// click read `combat_summoned` by name, so every build's packing has it.
const DOS_NATIVE_SUMMON_MEMBERS = Object.freeze([...new Set(['combat_summoned',
  ...Object.values(DOS_SUPPORT_TABLES).flatMap(table => Object.values(table.summons))])]);
// NativePreparation's members, each packed from the input's source object under its own name
// (dosPreparationInput):
// - card: the card's index, 0 for a and 1 for b: its `_UNITS` record and its owner
//   (DOS_CARD_UNIT).
// - custom: whether the card's row replaces the shipped row of its type (DOS_CUSTOM_UNIT_TYPES);
//   row: that row's bytes, zero for a roster card.
// - unit: the `_UNITS` fields the card states (its type, level, XP and, in `mutations`, its weapon
//   quality); orihalcon: whether the card's Armor states that `City_Best_Weapon` granted the
//   unit Orihalcon (CoM 1's support table alone offers it); hero: whether
//   the card is a hero, and hero_record its `_HEROES2` record's fields, zero for another card.
// - damage: the card's Damage Taken, applied at the click (`clickDamage`); warlord: the owning
//   wizard's Warlord, Tactician and Guardian retorts (the support table's retort rows name these members); wizard_globals: the owner's `Globals[]` indices the card marks, in
//   its order, wizard_global_count of them; received: the card's received battlefield bonuses,
//   by RECEIVED_<field>; each of DOS_NATIVE_ALLY_MEMBERS: whether the card states that another
//   unit of its original side holds that effect (ally_wind_walking: Wind Walking); each of
//   DOS_NATIVE_SUMMON_MEMBERS, the support table's `summons`: combat_summoned, whether the card's
//   unit was summoned during the combat, which preparation runs as the combat-summon case
//   (native/prepare.c), and demon_lost_draw, whether the combat-summon loader's Demon draw is
//   stated as a face that withholds the grant (BU_UnitLoadToBattle, native/combat_start.c).
// - the fixed settings', the same for every card the context prepares (its `preparation`,
//   dosCreatePreparationContext): city, wall_of_fire, wall_of_darkness, cloud_of_shadow,
//   heavenly_light, flying_fortress: whether the globals state a city and each city
//   enchantment; walls_word: the word City walls puts on each intact `walls[]` square at the click (the support table's `cityWalls`), 0 for None;
//   chaos_surge_players, eternal_night_players: the players holding Chaos Surge and Eternal
//   Night, a bit per player (dosHolderPlayers, `dos_translate.js`); spell_wards: the city's
//   Spell Wards, a bit per realm of DOS_SPELL_WARD_REALMS; bad_moon, nature_conjunction: whether
//   those events are active; strategic_defender_a: whether card a's side is the strategic
//   defender; node and node_type: whether the globals state a node aura, and its `node_type`.
// - in_place: for a roster card of a row the game makes from a normal unit in place, the index of
//   that row in UT_IN_PLACE_FANTASTIC_ROWS, whose conversion the card's unit, stated as High Men
//   Spearmen, undergoes in preparation; -1 for any other card, and for a combat-summoned one.
// - requests: the card's requests and the marked globals' (dosOrderedRequests), request_count of
//   them, in the request list's order, the rest zero requests; a request's key stays in JavaScript, which
//   names an outcome by its request's index.
// EngineState holds the records the translation makes, each the instance of its family its
// index names (RecordHead): DGROUP, the two `_UNITS`, the battle records, the players, the
// battlefield records, the grid and the events table; `_HEROES2`'s one record, `hero`, player hero_owner's of type
// hero_type, and the hero slot `hero_slot`, player hero_slot_player's first, each player -1 where
// none is stated; the node rows and city rows stated, node_count and city_count of them; the
// combat square; the word the loader compares unit types with (`special_type_word`); the
// received battlefield bonuses, received_count of them: player received_owner's values, by
// RECEIVED_<field>; each ally flag the translation states, by its NativePreparation name; the
// `unit_types` table's bytes, a custom card's row in place; the loader's
// snapshot of the last unit it loaded, its battle record `entry_battle` and persistent record
// `entry_unit` as copies, each keeping its own instance, where `entry_stated` is 1; the reason
// the card's Damage Taken is unsupported, NUL-terminated text, empty where it is supported;
// whether its Damage Taken leaves no figure standing, an invalid matchup; and by
// request index, each request's outcome (DOS_NATIVE_REQUEST_OUTCOMES), the caster player of one the
// module ran, whether it ran as an overland cast, the address of the site that refused one
// a target screen refused or of the test that left unstored one the resolver did not store, or
// the RULING_REFUSAL_<name> of one a Ruling refused, and the stage its outcome is from: the
// number of conversions admitted before that stage, the card's in-place conversion among them. The
// builder's location tables at far [0x9CC0], [0x9CC4] and [0x9CC8] hold no record
// (dos_translate.js, conventions), and have no member.
const DOS_NATIVE_UNSUPPORTED_BYTES = 64;
// The most requests a card's preparation can carry: the most any support table offers.
const DOS_NATIVE_PREPARATION_REQUESTS = Math.max(...Object.values(DOS_SUPPORT_TABLES).map(table =>
  Object.keys(table.requests).length + Object.keys(table.globalRequests).length
  + Object.keys(table.mutations).length));
// The most owner's `Globals[]` entries a card can mark: the most any support table offers.
const DOS_NATIVE_PREPARATION_WIZARD_GLOBALS = Math.max(...Object.values(DOS_SUPPORT_TABLES).map(
  table => Object.keys(table.wizardGlobals).length));
const DOS_NATIVE_PREPARATION_STRUCTS = (() => {
  const at = (name, type, options = {}) => dosNativeField(name, type, { about: name, ...options });
  const flag = name => at(name, 'uint8', { encode: 'flag' });
  const request = dosNativeLayout({ name: 'NativeRequest', members: [
    at('spell', 'uint8'), at('side', 'int8', { min: -1, max: 1 }), flag('beneficial'),
    at('caster', 'int8', { min: -1, max: DOS_PLAYERS - 1 }), at('draw', 'int8', { min: -1 }),
    flag('destroyed_web'), at('cause', 'uint8', { min: 1, max: DOS_NATIVE_WRITE_CAUSES.length }),
    flag('conversion'), flag('undead_marker'), flag('animated_earlier'),
  ] });
  const wizardGlobals = DOS_NATIVE_PREPARATION_WIZARD_GLOBALS;
  const input = dosNativeLayout({ name: 'NativePreparation', members: [
    at('card', 'uint8', { max: 1 }),
    flag('custom'), at('row', 'uint8', { count: DOS_LAYOUTS.unit_types.stride }),
    dosNativeRecord('unit', 'unit', '_UNITS', ['type', 'Level', 'XP', 'mutations']),
    flag('orihalcon'), flag('hero'),
    dosNativeRecord('hero_record', 'hero_record', 's_HERO', ['abilities', 'CastingSkill']),
    at('damage', 'int32', { min: 0 }), flag('warlord'), flag('tactician'), flag('guardian'),
    ...DOS_NATIVE_SUMMON_MEMBERS.map(flag),
    at('wizard_global_count', 'uint8', { max: wizardGlobals }),
    at('wizard_globals', 'uint8', { count: wizardGlobals,
      max: DOS_LAYOUTS.players.fields.Globals.count - 1 }),
    at('received', 'int32', { count: DOS_NATIVE_RECEIVED_FIELDS.length }),
    ...DOS_NATIVE_ALLY_MEMBERS.map(flag),
    ...['city', 'wall_of_fire', 'wall_of_darkness', 'cloud_of_shadow', 'heavenly_light',
      'flying_fortress', 'node', 'bad_moon', 'nature_conjunction',
      'strategic_defender_a'].map(flag),
    at('chaos_surge_players', 'uint8', { max: (1 << DOS_PLAYERS) - 1 }),
    at('eternal_night_players', 'uint8', { max: (1 << DOS_PLAYERS) - 1 }),
    at('spell_wards', 'uint8', { max: (1 << DOS_SPELL_WARD_REALMS.length) - 1 }),
    at('walls_word', 'uint8', { max: WALLS_CELL_DAMAGED }),
    at('node_type', 'int8'),
    at('in_place', 'int8', { min: -1, max: UT_IN_PLACE_FANTASTIC_ROWS.length - 1 }),
    at('request_count', 'uint8', { max: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeStructMember('requests', request, 'requests', DOS_NATIVE_PREPARATION_REQUESTS),
  ] });
  const record = (name, family, about, count = null) => dosNativeStructMember(name,
    DOS_NATIVE_RECORD_STRUCTS[DOS_NATIVE_RECORD_FAMILIES.indexOf(family) + 1], about, count);
  const word = (name, about, count = null) => dosNativeField(name, 'int32', { about, count });
  const state = dosNativeLayout({ name: 'EngineState', members: [
    record('DGROUP', 'DGROUP', 'g.DGROUP'), record('_UNITS', '_UNITS', 'g._UNITS', 2),
    record('BATTLE_UNIT', 'BATTLE_UNIT', 'g.BATTLE_UNIT', DOS_BATTLE_UNIT_SLOTS),
    record('players', 'players', 'g.players', DOS_PLAYERS),
    record('hero', 's_HERO', 'g._HEROES2[hero_owner][hero_type]'),
    record('hero_slot', 'hero_slots', 'g.players[hero_slot_player].Heroes[0]'),
    ...['battlefield', 'combat_enchantments', 'holy_bonus', 'resistance_to_all',
      'leadership_bonus', 'grid', 'events'].map(family => record(family, family, `g.${family}`)),
    record('nodes', 'nodes', 'g.nodes', 1), record('_CITIES', '_CITIES', 'g._CITIES', 1),
    word('node_count', 'g.nodes.length'), word('city_count', 'g._CITIES.length'),
    word('hero_owner', "the player of g._HEROES2's record, or -1"),
    word('hero_type', "the type of g._HEROES2's record, or -1"),
    word('hero_slot_player', 'the player whose Heroes[0] is the slot, or -1'),
    { name: 'combat_square', members: ['wx', 'wy', 'wp'].map(name =>
      word(name, `g.combat_square.${name}`)) },
    dosNativeField('special_type_word', 'uint16', { about: 'g.special_type_word' }),
    word('received_count', 'g.receivedBattlefieldBonuses.length'),
    word('received_owner', 'g.receivedBattlefieldBonuses[0].owner'),
    word('received', 'g.receivedBattlefieldBonuses[0].values', DOS_NATIVE_RECEIVED_FIELDS.length),
    ...DOS_NATIVE_ALLY_MEMBERS.map(name => word(name, `the card's ${name}`)),
    dosNativeField('unit_types_bytes', 'uint8', { about: 'g.unit_types_bytes',
      count: (DOS_NATIVE_UNIT_TYPE_TABLE.rowCount + 1) * DOS_NATIVE_UNIT_TYPE_TABLE.stride }),
    record('entry_battle', 'BATTLE_UNIT', 'g.preparationEntry.battle'),
    record('entry_unit', '_UNITS', 'g.preparationEntry.unit'),
    word('entry_stated', 'whether g.preparationEntry is stated'),
    dosNativeField('unsupported', 'uint8', { about: "the preparation's unsupported reason",
      count: DOS_NATIVE_UNSUPPORTED_BYTES }),
    dosNativeField('no_figure_standing', 'uint8', { encode: 'flag',
      about: "whether the card's Damage Taken leaves no figure standing" }),
    dosNativeField('outcome', 'uint8', { about: "each request's outcome, REQUEST_OUTCOME_*",
      count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_caster', 'int8', { about: "each run request's caster player",
      count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_overland', 'uint8', { about: 'whether each run request is overland',
      encode: 'flag', count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_site', 'uint32', {
      about: "the address of the site that refused each request or left it unstored",
      count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_stage', 'uint8', {
      about: "the number of conversions admitted before each run request's outcome stage",
      count: DOS_NATIVE_PREPARATION_REQUESTS }),
    dosNativeField('outcome_admitted', 'uint8', {
      about: 'whether each conversion request was admitted at its stage',
      encode: 'flag', count: DOS_NATIVE_PREPARATION_REQUESTS }),
  ] });
  // A supported unit's records as its preparation leaves them (native_unit_fill,
  // native/prepare.c), whole: its battle record, its persistent record, its owner's `_HEROES2`
  // record of its type where it is a hero (zero for any other unit), its `unit_types` row, the
  // loader's snapshot, the battle-wide records, the word the loader compares unit types
  // with, and the ally flags the translation states. The click makes one battle of two units'
  // battle-wide records (native_input_battle, click_battle, native/click_admission.c).
  const unit = dosNativeLayout({ name: 'NativeUnit', members: [
    record('battle', 'BATTLE_UNIT', 'g.BATTLE_UNIT[0]'),
    record('unit', '_UNITS', 'g._UNITS[battle.unit_idx]'),
    record('hero', 's_HERO', 'g._HEROES2[unit.owner_idx][unit.type], zero for a unit that is no '
      + 'hero'),
    record('row', 'unit_types', 'unit_types[unit.type]'),
    record('entry_battle', 'BATTLE_UNIT', 'g.preparationEntry.battle'),
    record('entry_unit', '_UNITS', 'g.preparationEntry.unit'),
    ...['battlefield', 'DGROUP', 'combat_enchantments'].map(family =>
      record(family, family, `g.${family}`)),
    dosNativeField('special_type_word', 'uint16', { about: 'g.special_type_word' }),
    ...DOS_NATIVE_ALLY_MEMBERS.map(name => dosNativeField(name, 'uint8',
      { about: `the card's ${name}`, encode: 'flag' })),
    dosNativeField('combat_summoned', 'uint8', { about: 'card_summoned_in_combat',
      encode: 'flag' }),
  ] });
  return Object.freeze([request, input, state, unit]);
})();
const DOS_NATIVE_PREPARATION = DOS_NATIVE_PREPARATION_STRUCTS[1];
const DOS_NATIVE_ENGINE_STATE = DOS_NATIVE_PREPARATION_STRUCTS[2];
const DOS_NATIVE_UNIT = DOS_NATIVE_PREPARATION_STRUCTS[3];
// The offset of the first unit in the matrix's input region (dosNativeInputImage): the context's
// NativeContext, padded to a NativeUnit's alignment.
const DOS_NATIVE_INPUT_UNITS_START = Math.ceil(DOS_NATIVE_CONTEXT.size / DOS_NATIVE_UNIT.align)
  * DOS_NATIVE_UNIT.align;

// --- The declarations and their fingerprint ---
//
// Every table tools/build_native.js declares to C, under the name it reads it by; the generator
// reads no other, and halts on one here it does not emit. DOS_NATIVE_FINGERPRINT is the FNV-1a
// hash of their text, each struct member of a struct type naming its typedef. The generated header
// states it, the module exports it (native_fingerprint), and the loader halts on a module whose
// fingerprint differs (dosEngineChecked), so a module built from any other declaration does not
// load.
const DOS_NATIVE_DECLARATIONS = Object.freeze({
  types: DOS_NATIVE_TYPES, input: Object.freeze([DOS_NATIVE_CONTEXT]),
  statuses: DOS_NATIVE_STATUS, flags: DOS_NATIVE_FLAGS, values: DOS_NATIVE_VALUES,
  arrays: DOS_NATIVE_ARRAYS, buildArrays: DOS_NATIVE_BUILD_ARRAYS,
  clicks: DOS_NATIVE_CLICK_STATUS, sites: DOS_NATIVE_SITES, queries: DOS_NATIVE_QUERY,
  recordWords: DOS_NATIVE_RECORD_WORDS, pendingWords: DOS_NATIVE_PENDING_WORDS,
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
  recordFields: DOS_NATIVE_RECORD_FIELD_TABLES, haltKinds: DOS_NATIVE_HALT_KINDS,
  traceKinds: DOS_NATIVE_TRACE_KINDS, runStructs: DOS_NATIVE_RUN_STRUCTS,
  writeCauses: DOS_NATIVE_WRITE_CAUSES,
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

// Writes `value` as element `i` of the scalar member `member` at `at` of `view`.
function dosNativeWriteMember(view, at, member, i, value) {
  const type = DOS_NATIVE_TYPES[member.type];
  view[type.set](at + i * type.bytes, value, true);
}
