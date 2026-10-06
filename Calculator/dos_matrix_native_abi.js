// The MoM 1.31 native matrix module's input, its statuses, and the reader of its cell result.
'use strict';

// --- The native statuses ---
//
// What `native_plan_pair` and `native_plan_solve` return. tools/build_native.js declares them to C
// as the PairStatus and SolveStatus enums (native/matrix_input.h), each name prefixed with its
// group's; the worker reads them here.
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

// --- The native input ---
//
// The module reads one NativeUnit per prepared unit and one NativeContext per matrix.
// DOS_NATIVE_UNIT and DOS_NATIVE_CONTEXT declare every field it reads, once: tools/build_native.js
// generates their C structs (native/matrix_input.h) from them, and dosNativeTransport packs them.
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
  // Combat_Effective_Resistance's hero test (131:0x9905C..0x990A4).
  dosNativeField('hero_charmed', 'uint8', { path: 'the hero record of g._UNITS[battle.unit_idx]',
    encode: 'flag', read: prepared => {
      const unit = prepared.g._UNITS[prepared.battle.unit_idx];
      return unit.Hero_Slot > HERO_SLOT_NONE
        && !!(dosHeroRecord(prepared.g, unit.owner_idx, unit.type).abilities & HA_CHARMED);
    } }),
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
    admitted:refusal.code===20,decided:site}});
  if(refusal.kind==='ranged')return dosClickRefusal({attack:{
    refused:site,ranged_block:admission.click.rangedCheck}});
  if(refusal.kind==='ranged gate')return dosAttackTargetRangedGate(
    {ranged:0},admission.click.rangedCheck);
  if(refusal.kind==='entry'){
    const message={
      21:'Attack refused: Sailing cannot participate with the stated city walls or city enchantments (CLAUDE.md, deliberate deviations).',
      22:'Attack refused: the combat loader excludes the special transport unit (131:0x75E39 or 0x75FF5), leaving a side without a combat participant.',
      23:'Attack refused: the loaded unit fails the native water-participation test (131:0x9E979), leaving a side without a combat participant.',
      24:'Attack refused: the native end-of-combat test leaves no opposing participants before the click (131:0x7B750).',
      25:'Attack refused: the combat loader excludes the special transport unit (131:0x75E39 or 0x75FF5), leaving a side without a combat participant.',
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

const DOS_NATIVE_CLICK_SITES = Object.freeze([
  null, 'Combat_Click_Grid_Square@mom131:0x6D3C1',
  'Combat_Click_Grid_Square@mom131:0x6D1F3',
  'Combat_Click_Grid_Square@mom131:0x6D209',
  'Combat_Click_Grid_Square@mom131:0x6D299',
  'Combat_Click_Grid_Square@mom131:0x6D2ED',
  'Combat_Click_Grid_Square@mom131:0x6D30F',
  'Combat_Click_Grid_Square@mom131:0x6D36A',
  'Combat_Click_Grid_Square@mom131:0x6D3A9',
  'Battle_Unit_Attack@mom131:0x9ADD0',
  'Battle_Unit_Attack@mom131:0x9AE23',
  'Battle_Unit_Attack@mom131:0x9AE55',
  'Battle_Unit_Attack@mom131:0x9AE5C',
  'Battle_Unit_Attack@mom131:0x9AE8E',
  'Battle_Unit_Attack@mom131:0x9AEC0',
  'Battle_Unit_Attack@mom131:0x9AEE1',
  'Battle_Unit_Attack@mom131:0x9AECF',
  'Battle_Unit_Attack@mom131:0x9B20E',
  'Battle_Unit_Attack@mom131:0x9B229',
  'Battle_Unit_Attack@mom131:0x9B23B',
  'Battle_Unit_Attack@mom131:0x9B28F',
  null, 'FUN_75D93@mom131:0x75E39', 'FUN_9E979@mom131:0x9EA99',
  'FUN_7B750@mom131:0x7B750',
  'FUN_75D93@mom131:0x75FF5',
  null, null, null,
]);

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
  const rangedGate = !!(queryFlags & 1);
  const site = DOS_NATIVE_CLICK_SITES[code];
  if (code && ![21, 27, 28].includes(code) && !site) {
    throw new Error(`Native admission: unknown site code ${code}`);
  }
  const refusal = status === 0 && !rangedGate ? null : rangedGate
    ? { kind: 'ranged gate', code: 26, test: 'BU_AttackTarget',
      site: 'BU_AttackTarget@mom131:0x992EF' } : {
    kind: ['attack', 'click', 'wall', 'ranged', 'position', 'entry'][status],
    code, site: site || null,
    test: status === 1 ? 'Combat_Click_Grid_Square'
      : status === 2 || status === 3 ? 'Battle_Unit_Attack'
        : status === 4 ? code === 27 ? 'city positions' : 'combat grid distance'
          : code === 21 ? 'Sailing with a stated city'
            : code === 22 || code === 25 ? 'FUN_75D93'
              : code === 23 ? 'FUN_9E979' : 'Combat_Ended',
  };
  return { supported: true, refusal,
    squares: candidateCount ? { a: [ax, ay], b: [bx, by] } : null,
    click: { site: site || null, ranged: !!ranged, rangedCheck, clickedCell,
      imageEffects: [imageA, imageB], distance, target: [targetX, targetY],
      intactWall: !!intactWall, wallOfFire: !!(queryFlags & 2), candidateCount } };
}
