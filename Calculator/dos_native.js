// The MoM 1.31 native engine module's interface and its loader. tools/build_native.js generates the
// module's C header, native/dos_native.h, from the declarations here: the module's input structs,
// its statuses, the engine constants and flag words its C reads, the admission's codes, and the
// shared routines' record words and area. The rest of the file packs the input, reads the cell
// result, loads the module and calls the shared routines.
'use strict';

// --- The native statuses ---
//
// What `native_plan_pair` and `native_plan_solve` return. tools/build_native.js declares them to C
// as the PairStatus and SolveStatus enums, each name prefixed with its group's; the worker reads
// them here.
// - pair: the plan was admitted, refused by the engine, or named no packed input.
// - solve: the means were published; or memory ran out (CAPACITY) or the deadline passed
//   (DEADLINE), both resource failures on which the worker samples the plan
//   (`native_plan_sample`) instead; or the native record
//   arithmetic reached a signed division by zero or a Life Steal restore through zero hits
//   (NATIVE_GAP), a frontier's mass was not 1 (INVALID_OUTCOME), or the plan held a value its
//   step cannot take (INVALID_DESCRIPTOR).
const DOS_NATIVE_STATUS = Object.freeze({
  pair: Object.freeze({ INVALID_INPUT: -1, ADMITTED: 0, REFUSED: 1 }),
  solve: Object.freeze({ OK: 0, CAPACITY: 1, NATIVE_GAP: 2, INVALID_OUTCOME: 3,
    INVALID_DESCRIPTOR: 4, DEADLINE: 5 }),
});

// --- The engine constants ---
//
// The constants and flag words the module's C reads, each from its home in the engine port
// (dos_records.js, dos_combat.js, engine.js). tools/build_native.js declares each to C as a macro
// of the same name: DOS_NATIVE_FLAGS as unsigned hexadecimal, DOS_NATIVE_VALUES as signed
// decimal. A name the port does not have (SPELL_FIREBALL_*) is a field of a record it states.
const DOS_NATIVE_FLAGS = Object.freeze({
  UE_CLOAK_OF_FEAR, UE_RESIST_ELEMENTS, UE_ELEMENTAL_ARMOR, UE_INVISIBILITY, UE_WIND_WALKING,
  UE_FLIGHT, UE_RESIST_MAGIC, UE_TRUE_SIGHT, UE_BLESS, UE_RIGHTEOUSNESS, UE_INVULNERABILITY,
  USA_IMMUNITY_FIRE, USA_IMMUNITY_STONING, USA_IMMUNITY_MISSILES, USA_IMMUNITY_ILLUSION,
  USA_IMMUNITY_MAGIC, USA_IMMUNITY_DEATH, USA_IMMUNITY_POISON, USA_IMMUNITY_WEAPON, USA_CASTER_MASK,
  USA_CREATE_UNDEAD_BLOCK_131,
  USA2_IMMOLATION, USA2_CAUSE_FEAR,
  UA_LARGE_SHIELD, UA_WALL_CRUSHER, UA_INVISIBILITY, UA_CREATE_UNDEAD, UA_LONG_RANGE,
  UA_NONCORPOREAL, UA_WIND_WALKING, UA_NEGATE_FIRST_STRIKE,
  MV_SAILING, MV_SWIMMING, MV_FLYING, MV_TELEPORT, MV_MERGING,
  BUE_BLACK_SLEEP, BUE_WARPED_ATTACK, BUE_WARPED_DEFENSE, BUE_WARPED_RESIST, BUE_HASTE,
  BUE_WEB,
  UM_UNDEAD,
  ATT_ARMOR_PIERCING, ATT_FIRST_STRIKE, ATT_POISON, ATT_LIFE_STEAL, ATT_DOOM_DAMAGE,
  ATT_AUTOMATIC_DAMAGE, ATT_DESTRUCTION, ATT_ILLUSIONARY, ATT_STONING_TOUCH, ATT_DEATH_TOUCH,
  ATT_DISPEL_EVIL, ATT_AREA, ATT_DAMAGE_LIMIT, ATT_ELDRITCH_WEAPON,
  SPELL_FIREBALL_IMMUNITIES: DOS_SPELL_DATA_131[SPELL_FIREBALL].immunities,
  SPELL_FIREBALL_ATTRIBUTES: DOS_SPELL_DATA_131[SPELL_FIREBALL].attributes,
});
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
  F509_SEEN_RANGE, F509_IE_NONE, F509_IE_BLACK_SLEEP, F509_IE_WARPED, F509_IE_INVISIBLE_SEEN,
  F509_IE_INVISIBLE_HIDDEN,
});

// --- The admission's codes ---
//
// The words `native_plan_pair` leaves in the cell result (`CombatClick`, native/click_admission.c)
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
// holds those words, an operand of DOS_NATIVE_ROUTINE_AREA.operandWords words, and the routine's
// trace of up to traceCap entries, each its record word or DOS_NATIVE_ROUTINE_VALUE for its
// local, the value and the site code (PORT_NATIVE_SITES, Calculator/port_trace.js).
// tools/build_native.js declares the words to C as REC_<FIELD>, and the area's sizes as macros.
const DOS_NATIVE_RECORD_WORDS = Object.freeze([['damage', 0], ['damage', 1], ['damage', 2],
  ['front_figure_damage'], ['Cur_Figures'], ['Extra_Hits'], ['hits']].map(Object.freeze));
const DOS_NATIVE_ROUTINE_AREA = Object.freeze({ operandWords: 16, traceCap: 256 });
const DOS_NATIVE_ROUTINE_VALUE = -1;

// --- The native input ---
//
// The module reads one NativeUnit per prepared unit and one NativeContext per matrix.
// DOS_NATIVE_UNIT and DOS_NATIVE_CONTEXT declare every field it reads, once: tools/build_native.js
// generates their C structs from them, and dosNativeTransport packs them.
// A record field takes its C type from the width and signedness DOS_RECORD_LAYOUTS states and
// holds the values a store into the record can leave (portRecordFieldValue); any other field
// states its type and how its source value is encoded. Each struct lays its members out as C does,
// sorted by alignment, and the header asserts every offset.

const DOS_NATIVE_TYPES = Object.freeze({
  int8: Object.freeze({ bytes: 1, min: -0x80, max: 0x7f, set: 'setInt8' }),
  uint8: Object.freeze({ bytes: 1, min: 0, max: 0xff, set: 'setUint8' }),
  int16: Object.freeze({ bytes: 2, min: -0x8000, max: 0x7fff, set: 'setInt16' }),
  uint16: Object.freeze({ bytes: 2, min: 0, max: 0xffff, set: 'setUint16' }),
  int32: Object.freeze({ bytes: 4, min: -0x80000000, max: 0x7fffffff, set: 'setInt32' }),
  uint32: Object.freeze({ bytes: 4, min: 0, max: 0xffffffff, set: 'setUint32' }),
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

// A struct or member group laid out as C lays it out: members sorted by alignment, each at the
// next offset its alignment allows, and the size padded to the largest alignment.
function dosNativeLayout(member) {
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

// The text the two layouts and their token lists are fingerprinted from.
function dosNativeLayoutText(member) {
  const at = `@${member.offset || 0}`;
  if (member.members) {
    return `${member.name}{${member.members.map(dosNativeLayoutText).join(',')}}${at}/${member.size}`;
  }
  return `${member.name}:${member.type}${member.count ? `[${member.count}]` : ''}${at}`
    + (member.tokens ? `=${member.tokens.join('|')}` : '');
}

// The FNV-1a hash of both layouts. The generated header states it and the module exports it
// (native_input_layout), so a module built from another declaration halts at transport.
const DOS_NATIVE_INPUT_LAYOUT = (() => {
  const text = [DOS_NATIVE_UNIT, DOS_NATIVE_CONTEXT].map(dosNativeLayoutText).join(';');
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash;
})();

// The value at a dotted path of `source`.
function dosNativePath(source, path) {
  return path.split('.').reduce((value, key) =>
    value === undefined || value === null ? value : value[key], source);
}

// Writes `source`'s fields at `base` of `view`. An absent or null value, or one its field cannot
// hold, halts: a supported prepared unit carries every field the port reads.
function dosNativePack(struct, source, view, base) {
  for (const member of struct.members) {
    const at = base + member.offset;
    if (member.members) { dosNativePack(member, source, view, at); continue; }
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

// Packs the context and each supported prepared unit into the input region the module reserves for
// them: the context, then the units. An unsupported row has no struct and a null pointer.
function dosNativeTransport(aRows, bRows, context, wasm) {
  if ((wasm.native_input_layout() >>> 0) !== DOS_NATIVE_INPUT_LAYOUT) {
    throw new Error('Native matrix input: the module was built from another declaration of its '
      + 'input (tools/build_native.js).');
  }
  if (!context.supported || context.globals.version !== 'mom_1.31') {
    throw new Error('Native matrix input requires a supported MoM 1.31 context');
  }
  let size = Math.ceil(DOS_NATIVE_CONTEXT.size / DOS_NATIVE_UNIT.align) * DOS_NATIVE_UNIT.align;
  const place = rows => rows.map(row => {
    if (!row.supported) return null;
    if (row.context.globals.version !== 'mom_1.31') {
      throw new Error('Native matrix input supports MoM 1.31 only');
    }
    size += DOS_NATIVE_UNIT.size;
    return size - DOS_NATIVE_UNIT.size;
  });
  const offsets = { a: place(aRows), b: place(bRows) };
  const view = new DataView(new ArrayBuffer(size));
  dosNativePack(DOS_NATIVE_CONTEXT, context, view, 0);
  for (const [side, rows] of [['a', aRows], ['b', bRows]]) {
    rows.forEach((row, i) => {
      if (offsets[side][i] !== null) dosNativePack(DOS_NATIVE_UNIT, row, view, offsets[side][i]);
    });
  }
  const base = wasm.native_input_reserve(size);
  if (!base) throw new Error(`Native matrix input: the module cannot reserve ${size} bytes`);
  if (base % Math.max(DOS_NATIVE_CONTEXT.align, DOS_NATIVE_UNIT.align)) {
    throw new Error('Native matrix input: the input region is misaligned');
  }
  new Uint8Array(wasm.memory.buffer, base, size).set(new Uint8Array(view.buffer));
  const pointer = offset => offset === null ? null : base + offset;
  return { contextPointer: base, unitPointers: { a: offsets.a.map(pointer),
    b: offsets.b.map(pointer) } };
}

function dosNativeRefusalView(admission, aPrepared, bPrepared) {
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
    const context=aPrepared.context;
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

// The native cell result (`NativeCellResult`, native/plan.c): the 17 admission words, each
// side's remaining HP at the click, a sampled cell's RNG seed, then the two means as doubles,
// terminal or sampled. The reader checks the module's size of it before reading.
const DOS_NATIVE_CELL_RESULT = Object.freeze({ admissionWords: 17, capOffset: 68, seedOffset: 76,
  meanOffset: 80, bytes: 96 });

// Reads `native_plan_pair`'s admission and caps, and the means of `native_plan_solve` or
// `native_plan_sample` with the latter's seed. Views are made per read, since the module's memory
// can grow between reads.
function dosNativeCellResultReader(wasm) {
  const layout = DOS_NATIVE_CELL_RESULT;
  if (wasm.native_cell_result_size() !== layout.bytes) {
    throw new Error('Native cell result size differs from JavaScript layout');
  }
  const pointer = wasm.native_cell_result_ptr();
  const words = () => new Int32Array(wasm.memory.buffer, pointer, layout.admissionWords);
  return {
    // The admission words, as `dosNativeAdmissionResult` decodes them.
    admissionWords: () => Array.from(words()),
    admission: () => dosNativeAdmissionResult(words()),
    // Battle_Unit_Attack's ranged flag: admission word 2.
    ranged: () => words()[2],
    caps: () => Array.from(new Int32Array(wasm.memory.buffer, pointer + layout.capOffset, 2)),
    sampleSeed: () => new Uint32Array(wasm.memory.buffer, pointer + layout.seedOffset, 1)[0],
    means: () => Array.from(new Float64Array(wasm.memory.buffer, pointer + layout.meanOffset, 2)),
  };
}

// The native plan leaves its admission words in the cell result. Read them for matrix
// explanations without rerunning either the native or JS query.
function dosNativeAdmissionResult(result) {
  const [status, code, ranged, rangedCheck, clickedCell, imageA, imageB, distance,
    targetX, targetY, intactWall, queryFlags, ax, ay, bx, by, candidateCount] = result;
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
    squares: candidateCount ? { a: [ax, ay], b: [bx, by] } : null,
    click: { site, ranged: !!ranged, rangedCheck, clickedCell,
      imageEffects: [imageA, imageB], distance, target: [targetX, targetY],
      intactWall: !!intactWall, wallOfFire: !!(queryFlags & DOS_NATIVE_QUERY.WALL_OF_FIRE),
      candidateCount } };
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
function dosEngineInstance(module) {
  return new WebAssembly.Instance(module, dosEngineImports()).exports;
}

// This realm's instance, whose exports the shared routines' ports call (dosEngineRoutines). The
// page loads it at startup, before it prepares a unit (dosEngineLoad); a matrix worker adopts an
// instance of the compiled module the page hands it (dosEngineAdopt); any other realm compiles and
// instantiates the module synchronously the first time a routine is called.
let dosEngineRealm = null;
let dosEngineLoading = null;
function dosEngineLoad() {
  if (!dosEngineLoading) {
    dosEngineLoading = dosEngineModule()
      .then(module => WebAssembly.instantiate(module, dosEngineImports()))
      .then(instance => { if (!dosEngineRealm) dosEngineRealm = instance.exports; });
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

// The routine area of `wasm`, as int32 words; the view is remade when the module's memory grows.
let dosRoutineAreaView = null;
function dosRoutineArea(wasm) {
  if (dosRoutineAreaView && dosRoutineAreaView.wasm === wasm
      && dosRoutineAreaView.words.buffer === wasm.memory.buffer) return dosRoutineAreaView.words;
  const { operandWords, traceCap } = DOS_NATIVE_ROUTINE_AREA;
  const size = 4 * (DOS_NATIVE_RECORD_WORDS.length + operandWords + 1 + 3 * traceCap);
  if (wasm.native_routine_area_size() !== size) {
    throw new Error('The native routine area differs from its JavaScript layout');
  }
  dosRoutineAreaView = { wasm, words: new Int32Array(wasm.memory.buffer,
    wasm.native_routine_area(), size / 4) };
  return dosRoutineAreaView.words;
}

// A word the module takes: a signed 32-bit integer, or with `bits` any 32-bit pattern (an
// enchantment set); anything else halts.
function dosRoutineWord(value, what, bits = false) {
  if (!Number.isInteger(value) || value < -0x80000000 || value > (bits ? 0xffffffff : 0x7fffffff)) {
    throw new Error(`Native routine: ${what} is ${JSON.stringify(value)}, not a 32-bit integer.`);
  }
  return value;
}

// Calls this realm's export `name` with `args`, on the battle record `record`'s words and the
// `operand` words where given, and returns its result, the record it leaves (with
// DOS_NATIVE_RECORD_WORDS' fields, or null) and its trace.
function dosRoutineCall(name, args, record = null, operand = null) {
  const wasm = dosEngineRoutines();
  let area = dosRoutineArea(wasm);
  const recordWords = DOS_NATIVE_RECORD_WORDS.length;
  if (record) {
    DOS_NATIVE_RECORD_WORDS.forEach(([field, index], word) => {
      area[word] = dosRoutineWord(index === undefined ? record[field] : record[field][index],
        `the record's ${field}`);
    });
  }
  if (operand) {
    if (operand.length > DOS_NATIVE_ROUTINE_AREA.operandWords) {
      throw new Error(`Native routine: ${name}'s operand is ${operand.length} words.`);
    }
    for (let i = 0; i < operand.length; i++) {
      area[recordWords + i] = dosRoutineWord(operand[i], `${name}'s operand word ${i}`);
    }
  }
  const result = wasm[name](...args.map((arg, i) =>
    dosRoutineWord(arg, `${name}'s argument ${i}`, true)));
  area = dosRoutineArea(wasm);
  const at = recordWords + DOS_NATIVE_ROUTINE_AREA.operandWords;
  const entries = [];
  for (let k = 0; k < Math.min(area[at], DOS_NATIVE_ROUTINE_AREA.traceCap); k++) {
    const entry = at + 1 + 3 * k;
    entries.push({ word: area[entry], value: area[entry + 1], site: area[entry + 2] });
  }
  let left = null;
  if (record) {
    left = {};
    DOS_NATIVE_RECORD_WORDS.forEach(([field, index], word) => {
      if (index === undefined) left[field] = area[word];
      else (left[field] = left[field] || [])[index] = area[word];
    });
  }
  return { result, record: left, entries };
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

// Replays a routine's trace in its port: each store into the engine record `bu` through `put`,
// and each value of its local through `portValue` as `quantity`, at the site the module names.
// Returns the call's result, which is the local's last value where it has one; the record ends
// as the module left it.
function dosRoutineReplay(call, bu, quantity) {
  let value;
  for (const entry of call.entries) {
    const site = PORT_NATIVE_SITES[entry.site];
    if (!site) throw new Error(`Native routine: site code ${entry.site} is not declared.`);
    if (entry.word === DOS_NATIVE_ROUTINE_VALUE) {
      value = portValue(quantity, entry.value, site);
      continue;
    }
    const [field, index] = DOS_NATIVE_RECORD_WORDS[entry.word] || [];
    if (!field || !bu) throw new Error(`Native routine: record word ${entry.word} has no field.`);
    put(bu, field, entry.value, site, index);
  }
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
