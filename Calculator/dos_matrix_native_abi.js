// Numeric input for the MoM 1.31 native matrix matchup and compact plan.
'use strict';

const DOS_NATIVE_ABI_VERSION = 1;
const DOS_NATIVE_ABI_POSITIONS = Object.freeze({ outside: 0, wall: 1, inner: 2 });
const DOS_NATIVE_ABI_ENUMS = Object.freeze({
  nodeAura: Object.freeze(['none', 'sorcery', 'nature', 'chaos']),
  cityWalls: Object.freeze(['none', 'damaged', 'intact']),
  strategicDefender: Object.freeze(['a', 'b']),
  realmWard: Object.freeze(['none', 'nature', 'sorcery', 'chaos', 'life', 'death']),
  spellWard: Object.freeze(['none', 'nature', 'sorcery', 'chaos', 'life', 'death']),
});

function dosNativeAbiWalk(value, prefix, output) {
  if (value === null) { output.set(prefix, null); return; }
  if (value === undefined) return;
  if (typeof value === 'number' || typeof value === 'boolean') {
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number < -0x80000000 || number > 0xffffffff) {
      throw new Error(`Native matchup ABI: ${prefix} is outside exact 32-bit transport: ${value}`);
    }
    output.set(prefix, number);
    return;
  }
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    for (let i = 0; i < value.length; i++) dosNativeAbiWalk(value[i], `${prefix}[${i}]`, output);
    return;
  }
  if (typeof value === 'object') {
    for (const key of Object.keys(value).sort()) dosNativeAbiWalk(value[key], `${prefix}.${key}`, output);
    return;
  }
  throw new Error(`Native matchup ABI: unencoded categorical field ${prefix}: ${value}`);
}

function dosNativeAbiUnitValues(prepared) {
  if (!prepared.supported) return null;
  if (prepared.context.globals.version !== 'mom_1.31') {
    throw new Error('Native matchup ABI supports MoM 1.31 only');
  }
  const values = new Map();
  for (const key of ['battle', 'unit', 'row']) dosNativeAbiWalk(prepared[key], key, values);
  dosNativeAbiWalk(prepared.entry.battle, 'entry.battle', values);
  dosNativeAbiWalk(prepared.entry.unit, 'entry.unit', values);
  const g = prepared.g;
  // Pair admission reads these records and battlefield words. The excluded 462-cell
  // path/redraw arrays and combat_grid are preparation or full-grid oracle scratch:
  // dosDirectClick writes the clicked cell from the two battle records instead.
  const frameKeys = ['DGROUP', 'combat_enchantments', 'combat_square', 'grid',
    'holy_bonus', 'resistance_to_all', 'leadership_bonus', 'players', '_HEROES2',
    'special_type_word', 'vortices', 'nodes', '_CITIES', 'table_9CC0',
    'table_9CC4', 'table_9CC8'];
  const represented = new Set([...frameKeys, 'battlefield', 'receivedBattlefieldBonuses',
    'BATTLE_UNIT', '_UNITS', 'preparationEntry', 'unit_types', 'unit_types_bytes',
    'unitPreparation', 'combat_grid', 'move_cost_map', 'path_cost', 'g_D144',
    'build', 'version']);
  const unrepresented = Object.keys(g).filter(key => !represented.has(key));
  if (unrepresented.length) {
    throw new Error(`Native matchup ABI: unaudited frame fields ${unrepresented.join(', ')}`);
  }
  for (const key of frameKeys) dosNativeAbiWalk(g[key], `frame.${key}`, values);
  const { grid_0738, grid_0906, grid_0AD4, grid_0CA2, unknown_039C,
    unknown_056A, ...battlefield } = g.battlefield;
  dosNativeAbiWalk(battlefield, 'frame.battlefield', values);
  for (let i = 0; i < g.receivedBattlefieldBonuses.length; i++) {
    const input = g.receivedBattlefieldBonuses[i];
    const side = input.side === 'a' ? 0 : input.side === 'b' ? 1 : -1;
    if (side < 0) throw new Error('Native matchup ABI: invalid received-bonus side');
    values.set(`frame.receivedBattlefieldBonuses[${i}].side`, side);
    dosNativeAbiWalk(input.owner, `frame.receivedBattlefieldBonuses[${i}].owner`, values);
    dosNativeAbiWalk(input.values, `frame.receivedBattlefieldBonuses[${i}].values`, values);
  }
  const healing = dosCreateHealingSource(g, prepared.battle, prepared.row);
  const { build, ...healingValues } = healing;
  dosNativeAbiWalk(healingValues, 'healing', values);
  const source = g._UNITS[prepared.battle.unit_idx];
  values.set('unit.heroCharmed', source.Hero_Slot > HERO_SLOT_NONE
    && !!(dosHeroRecord(g, source.owner_idx, source.type).abilities & HA_CHARMED) ? 1 : 0);
  values.set('side', prepared.side === 'a' ? 0 : prepared.side === 'b' ? 1
    : (() => { throw new Error('Native matchup ABI: invalid side'); })());
  return values;
}

function dosNativeAbiContextValues(context) {
  if (!context.supported || context.globals.version !== 'mom_1.31') {
    throw new Error('Native matchup ABI requires supported MoM 1.31 context');
  }
  const values = new Map();
  const { version, ...globals } = context.globals;
  for (const [key, value] of Object.entries(globals)) {
    if (DOS_NATIVE_ABI_ENUMS[key]) {
      const index = DOS_NATIVE_ABI_ENUMS[key].indexOf(value);
      if (index < 0) throw new Error(`Native matchup ABI: invalid ${key}: ${value}`);
      values.set(`globals.${key}`, index);
    } else if (['chaosSurge', 'rangedDist', 'blazingEyes'].includes(key)) {
      if (!/^(0|[1-9][0-9]*)$/.test(value)) {
        throw new Error(`Native matchup ABI: invalid numeric ${key}: ${value}`);
      }
      values.set(`globals.${key}`, Number(value));
    } else dosNativeAbiWalk(value, `globals.${key}`, values);
  }
  for (const side of ['a', 'b']) {
    const position = DOS_NATIVE_ABI_POSITIONS[context.sides[side].cityPosition];
    if (position === undefined) throw new Error('Native matchup ABI: invalid city position');
    values.set(`sides.${side}.cityPosition`, position);
  }
  return values;
}

function dosNativeAbiSchema(maps) {
  return [...new Set(maps.flatMap(map => [...map.keys()]))].sort();
}

function dosNativeAbiSharedValues(unitValues, context) {
  const shared = dosNativeAbiContextValues(context);
  const rows = [...unitValues.a, ...unitValues.b].filter(Boolean);
  if (!rows.length) return shared;
  for (const [name, value] of rows[0]) {
    if (!name.startsWith('frame.battlefield.')) continue;
    if (!rows.every(row => row.has(name) && Object.is(row.get(name), value))) continue;
    shared.set(name, value);
    for (const row of rows) row.delete(name);
  }
  return shared;
}

// The bitmap preserves absent optional hero/player fields. A zero word is a present zero.
// Layout: [field count, bitmap words, presence..., negative..., null..., value bits...].
function dosNativeAbiPack(schema, values) {
  const bitmapWords = Math.ceil(schema.length / 32);
  const packed = new Int32Array(2 + 3 * bitmapWords + schema.length);
  packed[0] = schema.length;
  packed[1] = bitmapWords;
  for (let i = 0; i < schema.length; i++) {
    if (!values.has(schema[i])) continue;
    packed[2 + (i >>> 5)] |= 1 << (i & 31);
    const value = values.get(schema[i]);
    if (value === null) {
      packed[2 + 2 * bitmapWords + (i >>> 5)] |= 1 << (i & 31);
      continue;
    }
    if (value < 0) packed[2 + bitmapWords + (i >>> 5)] |= 1 << (i & 31);
    packed[2 + 3 * bitmapWords + i] = value;
  }
  return packed;
}

function dosNativeAbiRead(packed, index) {
  if (!Number.isInteger(index) || index < 0 || index >= packed[0]) {
    throw new Error('Native matchup ABI: field index out of range');
  }
  const present = !!(packed[2 + (index >>> 5)] & (1 << (index & 31)));
  if (!present) return undefined;
  if (packed[2 + 2 * packed[1] + (index >>> 5)] & (1 << (index & 31))) return null;
  const negative = !!(packed[2 + packed[1] + (index >>> 5)] & (1 << (index & 31)));
  const bits = packed[2 + 3 * packed[1] + index];
  return negative ? bits : bits >>> 0;
}

function dosNativeAbiWriteWasm(wasm, packed, nextPointer) {
  if (!Number.isSafeInteger(nextPointer) || nextPointer < wasm.abi_heap_base()
      || (nextPointer & 3)) throw new Error('Native matchup ABI: invalid WASM pointer');
  const end = nextPointer + packed.byteLength;
  if (!Number.isSafeInteger(end)) throw new Error('Native matchup ABI: size overflow');
  const additional = Math.ceil((end - wasm.memory.buffer.byteLength) / 65536);
  if (additional > 0) wasm.memory.grow(additional);
  new Int32Array(wasm.memory.buffer, nextPointer, packed.length).set(packed);
  return end;
}

function dosNativeAbiTransport(aRows, bRows, context, wasm) {
  const units = { a: aRows.map(dosNativeAbiUnitValues),
    b: bRows.map(dosNativeAbiUnitValues) };
  const contextValues = dosNativeAbiSharedValues(units, context);
  const unitSchema = dosNativeAbiSchema([...units.a, ...units.b].filter(Boolean));
  const contextSchema = dosNativeAbiSchema([contextValues]);
  let nextPointer = wasm.abi_heap_base();
  const write = (schema, values) => {
    if (!values) return null;
    const pointer = nextPointer;
    nextPointer = dosNativeAbiWriteWasm(wasm, dosNativeAbiPack(schema, values), pointer);
    return pointer;
  };
  const contextPointer = write(contextSchema, contextValues);
  const unitPointers = { a: units.a.map(values => write(unitSchema, values)),
    b: units.b.map(values => write(unitSchema, values)) };
  return { version: DOS_NATIVE_ABI_VERSION, unitSchema, contextSchema,
    contextPointer, unitPointers, bytes: nextPointer - wasm.abi_heap_base() };
}

// Field order consumed by native click admission. The packed rows remain the
// source: the index table only resolves their schema names.
const DOS_NATIVE_CLICK_FIELDS = Object.freeze([
  'battle.status', 'battle.controller_idx', 'battle.movement_points',
  'battle.ranged_type', 'battle.ranged', 'battle.melee', 'battle.Move_Flags',
  'battle.Abilities', 'battle.Attribs_1', 'battle.Combat_Effects',
  'battle.enchantments', 'battle.item_enchantments', 'unit.enchantments',
  'row.Move_Flags', 'frame.battlefield.walled',
  'frame.battlefield.wall_of_darkness',
  'frame.DGROUP._combat_attacker_player',
  'frame.DGROUP._combat_defender_player', 'frame.DGROUP.g_C436',
  ...Array.from({ length: 16 }, (_, i) => `frame.battlefield.walls[${i}]`),
  'globals.rangedCheck', 'globals.rangedDist', 'globals.cityWalls',
  'globals.wallOfFire', 'globals.wallOfDarkness', 'globals.heavenlyLight',
  'globals.cloudOfShadow', 'globals.realmWard', 'globals.spellWard',
  'sides.a.cityPosition', 'sides.b.cityPosition',
  'unit.type', 'frame.special_type_word', 'entry.battle.UNKNOWN_12',
  'entry.battle.Move_Flags', 'entry.battle.Abilities',
  'entry.unit.enchantments', 'entry.unit.type',
  'battle.Confusion_State', 'frame.DGROUP.g_C51C',
  'frame.battlefield.wall_of_fire',
]);

function dosNativeClickIndexTable(transport, wasm) {
  if (wasm.admit_click_field_count() !== DOS_NATIVE_CLICK_FIELDS.length) {
    throw new Error('Native click field count differs from JavaScript schema');
  }
  const unit = new Map(transport.unitSchema.map((field, i) => [field, i]));
  const shared = new Map(transport.contextSchema.map((field, i) => [field, i]));
  const indices = new Int32Array(DOS_NATIVE_CLICK_FIELDS.length * 2);
  DOS_NATIVE_CLICK_FIELDS.forEach((field, i) => {
    indices[2 * i] = unit.get(field) ?? -1;
    indices[2 * i + 1] = shared.get(field) ?? -1;
    if (indices[2 * i] < 0 && indices[2 * i + 1] < 0)
      throw new Error(`Native click lacks ${field}`);
  });
  const pointer = wasm.abi_heap_base() + transport.bytes;
  dosNativeAbiWriteWasm(wasm, indices, pointer);
  return pointer;
}

function dosNativeClickAt(wasm, transport, indexPointer, attackerRow, defenderRow,
  ax, ay, bx, by) {
  const a = transport.unitPointers.a[attackerRow];
  const b = transport.unitPointers.b[defenderRow];
  if (a === null || b === null) throw new Error('Native click requires supported prepared rows');
  wasm.admit_click_pair(a, b, transport.contextPointer, indexPointer, ax, ay, bx, by);
  return Array.from(new Int32Array(wasm.memory.buffer, wasm.admit_click_result_ptr(), 12));
}

function dosNativeMatchPair(wasm, transport, indexPointer, attackerRow, defenderRow) {
  const a = transport.unitPointers.a[attackerRow];
  const b = transport.unitPointers.b[defenderRow];
  if (a === null || b === null) throw new Error('Native matchup requires supported prepared rows');
  wasm.admit_match_pair(a, b, transport.contextPointer, indexPointer);
  return Array.from(new Int32Array(wasm.memory.buffer, wasm.admit_match_result_ptr(), 17));
}

// The frontier's initial record and click-local flags come from prepared native rows.
const DOS_NATIVE_PLAN_FIELDS = Object.freeze([
  ...Array.from({ length: 3 }, (_, i) => `battle.damage[${i}]`),
  'battle.front_figure_damage', 'battle.Cur_Figures', 'battle.Extra_Hits',
  'battle.hits', 'battle.Max_Figures', 'battle.attack_attributes',
  'battle.Abilities', 'battle.Combat_Effects', 'battle.mana', 'battle.ammo',
  'battle.Attribs_1',
]);

function dosNativePlanIndexTable(transport, wasm) {
  if (wasm.plan_seed_field_count() !== DOS_NATIVE_PLAN_FIELDS.length)
    throw new Error('Native plan seed field count differs from JavaScript schema');
  const unit = new Map(transport.unitSchema.map((field, i) => [field, i]));
  const shared = new Map(transport.contextSchema.map((field, i) => [field, i]));
  const indices = new Int32Array(DOS_NATIVE_PLAN_FIELDS.length * 2);
  DOS_NATIVE_PLAN_FIELDS.forEach((field, i) => {
    indices[2 * i] = unit.get(field) ?? -1;
    indices[2 * i + 1] = shared.get(field) ?? -1;
    if (indices[2 * i] < 0 && indices[2 * i + 1] < 0)
      throw new Error(`Native plan seed lacks ${field}`);
  });
  const pointer = wasm.abi_heap_base() + transport.bytes
    + DOS_NATIVE_CLICK_FIELDS.length * 2 * Int32Array.BYTES_PER_ELEMENT;
  dosNativeAbiWriteWasm(wasm, indices, pointer);
  return pointer;
}

function dosNativePlanSeed(wasm, transport, indexPointer, attackerRow, defenderRow,
  ranged) {
  const a = transport.unitPointers.a[attackerRow];
  const b = transport.unitPointers.b[defenderRow];
  if (a === null || b === null) throw new Error('Native plan seed requires supported rows');
  wasm.plan_seed_pair(a, b, transport.contextPointer, indexPointer, Number(!!ranged));
  return Array.from(new Int32Array(wasm.memory.buffer, wasm.plan_seed_result_ptr(), 26));
}

const DOS_NATIVE_BASE_CALL_FIELDS = Object.freeze([
  'battle.Cur_Figures', 'battle.tohit', 'battle.ranged_tohit', 'battle.melee_tohit',
  'battle.ranged', 'battle.melee', 'battle.toblock', 'battle.Suppression',
  'battle.attack_attributes', 'battle.ranged_attack_attributes',
  'battle.melee_attack_attributes', 'battle.ranged_type', 'battle.Weapon_Plus1',
  'battle.Abilities', 'battle.Attribs_1', 'battle.Combat_Effects',
  'battle.Move_Flags', 'battle.defense', 'battle.race',
  'unit.enchantments', 'battle.enchantments', 'battle.item_enchantments',
  'frame.battlefield.walled', 'globals.cityWalls',
  ...Array.from({ length: 16 }, (_, i) => `frame.battlefield.walls[${i}]`),
]);

// Supplemental BU_ProcessAttack fields read from the prepared records. The
// base descriptor and this table share the same packed unit/context transport.
const DOS_NATIVE_SPECIAL_CALL_FIELDS = Object.freeze([
  ...DOS_NATIVE_BASE_CALL_FIELDS,
  'battle.Attribs_2', 'battle.Spec_Att_Attrib', 'battle.Poison_Strength',
  'battle.resist', 'unit.mutations', 'unit.heroCharmed',
  'frame.DGROUP._combat_attacker_player',
  'frame.DGROUP._combat_defender_player',
  'frame.combat_enchantments.CE[28]', 'frame.combat_enchantments.CE[29]',
  ...Array.from({ length: 3 }, (_, i) => `healing.battle.damage[${i}]`),
  'healing.battle.front_figure_damage', 'healing.battle.Cur_Figures',
  'healing.battle.Extra_Hits', 'healing.battle.hits',
  'healing.battle.Max_Figures',
]);

function dosNativeSpecialCallIndexTable(transport, wasm) {
  if (wasm.special_call_field_count() !== DOS_NATIVE_SPECIAL_CALL_FIELDS.length)
    throw new Error('Native special call field count differs from JavaScript schema');
  const unit = new Map(transport.unitSchema.map((field, i) => [field, i]));
  const shared = new Map(transport.contextSchema.map((field, i) => [field, i]));
  const indices = new Int32Array(DOS_NATIVE_SPECIAL_CALL_FIELDS.length * 2);
  DOS_NATIVE_SPECIAL_CALL_FIELDS.forEach((field, i) => {
    indices[2 * i] = unit.get(field) ?? -1;
    indices[2 * i + 1] = shared.get(field) ?? -1;
    if (indices[2 * i] < 0 && indices[2 * i + 1] < 0)
      throw new Error(`Native special call lacks ${field}`);
  });
  const pointer = wasm.abi_heap_base() + transport.bytes
    + (DOS_NATIVE_CLICK_FIELDS.length + DOS_NATIVE_PLAN_FIELDS.length
      + DOS_NATIVE_BASE_CALL_FIELDS.length) * 2 * Int32Array.BYTES_PER_ELEMENT;
  dosNativeAbiWriteWasm(wasm, indices, pointer);
  return pointer;
}

function dosNativeBaseCallIndexTable(transport, wasm) {
  if (wasm.base_call_field_count() !== DOS_NATIVE_BASE_CALL_FIELDS.length)
    throw new Error('Native base call field count differs from JavaScript schema');
  const unit = new Map(transport.unitSchema.map((field, i) => [field, i]));
  const shared = new Map(transport.contextSchema.map((field, i) => [field, i]));
  const indices = new Int32Array(DOS_NATIVE_BASE_CALL_FIELDS.length * 2);
  DOS_NATIVE_BASE_CALL_FIELDS.forEach((field, i) => {
    indices[2 * i] = unit.get(field) ?? -1;
    indices[2 * i + 1] = shared.get(field) ?? -1;
    if (indices[2 * i] < 0 && indices[2 * i + 1] < 0)
      throw new Error(`Native base call lacks ${field}`);
  });
  const pointer = wasm.abi_heap_base() + transport.bytes
    + (DOS_NATIVE_CLICK_FIELDS.length + DOS_NATIVE_PLAN_FIELDS.length) * 2
      * Int32Array.BYTES_PER_ELEMENT;
  dosNativeAbiWriteWasm(wasm, indices, pointer);
  return pointer;
}

function dosNativeBaseMatchCalls(wasm, transport, clickIndexPointer, baseIndexPointer,
  attackerRow, defenderRow) {
  const a = transport.unitPointers.a[attackerRow];
  const b = transport.unitPointers.b[defenderRow];
  if (a === null || b === null) throw new Error('Native base match requires supported rows');
  if (wasm.base_match_calls(a, b, transport.contextPointer, clickIndexPointer,
      baseIndexPointer) !== 0) throw new Error('Native base match query failed');
  const words = new Int32Array(wasm.memory.buffer, wasm.base_match_result_ptr(), 66);
  return { mask: words[0], calls: Array.from({ length: 5 }, (_, i) =>
    Array.from(words.slice(1 + i * 13, 1 + (i + 1) * 13))) };
}

function dosNativeSpecialMatchCalls(wasm, transport, clickIndexPointer, specialIndexPointer,
  attackerRow, defenderRow) {
  const base = dosNativeBaseMatchCalls(wasm, transport, clickIndexPointer,
    specialIndexPointer, attackerRow, defenderRow);
  const click = dosNativeMatchPair(wasm, transport, clickIndexPointer, attackerRow, defenderRow);
  const a = transport.unitPointers.a[attackerRow];
  const b = transport.unitPointers.b[defenderRow];
  const [ax, ay, bx, by] = click.slice(12, 16);
  wasm.special_fear_pair(a, b, transport.contextPointer, specialIndexPointer,
    Number(!!click[2]));
  const fear = Array.from(new Int32Array(wasm.memory.buffer, wasm.special_fear_result_ptr(), 6));
  wasm.special_wall_pair(a, transport.contextPointer, clickIndexPointer, specialIndexPointer);
  const wall = Array.from(new Int32Array(wasm.memory.buffer, wasm.special_wall_result_ptr(), 8));
  const slots = [
    [a, b, 2, 0, ax, ay, bx, by],
    [a, b, 1, 0, ax, ay, bx, by],
    [b, a, 1, 1, bx, by, ax, ay],
    [a, b, 0, 0, ax, ay, bx, by],
    [b, a, 0, 1, bx, by, ax, ay],
  ];
  return { mask: base.mask, fear, wall, calls: slots.map((slot, index) => {
    if (!(base.mask & (1 << index))) return null;
    wasm.special_call_pair(...slot.slice(0, 2), transport.contextPointer,
      specialIndexPointer, ...slot.slice(2));
    return Array.from(new Int32Array(wasm.memory.buffer, wasm.special_call_result_ptr(), 39));
  }) };
}

// The untraced native click context is one snapshot, so admission, cross-side
// effects, phase order and healing inputs cannot be mixed across pair queries.
function dosNativeClickContextSnapshot(wasm, transport, clickIndexPointer,
  specialIndexPointer, seedIndexPointer, attackerRow, defenderRow) {
  const a = transport.unitPointers.a[attackerRow];
  const b = transport.unitPointers.b[defenderRow];
  if (a === null || b === null) throw new Error('Native context requires supported rows');
  const count = wasm.click_context_word_count();
  if (count !== 467 || wasm.phase_call_word_count() !== 35)
    throw new Error('Native click context descriptor version mismatch');
  const mask = wasm.click_context_pair(a, b, transport.contextPointer,
    clickIndexPointer, specialIndexPointer, seedIndexPointer);
  if (mask < 0) throw new Error('Native click context query failed');
  const words = new Int32Array(wasm.memory.buffer,
    wasm.click_context_result_ptr(), count);
  return { admission: Array.from(words.slice(0, 17)),
    fear: Array.from(words.slice(17, 21)),
    wall: Array.from(words.slice(21, 33)),
    state: Array.from(words.slice(33, 65)), mask,
    phases: Array.from({length:5}, (_, slot) => mask & (1 << slot)
      ? Array.from(words.slice(65 + slot * 35, 65 + (slot + 1) * 35)) : null),
    calls: Array.from({length:5}, (_, slot) => mask & (1 << slot)
      ? Array.from(words.slice(240 + slot * 39, 240 + (slot + 1) * 39)) : null),
    seed: Array.from(words.slice(435, 461)),
    fearCalls: Array.from(words.slice(461, 467)) };
}

// Decode the published unit fields from the packed prepared row. The opposing
// click changes phase descriptors, while these record fields remain per-unit.
function dosNativePreparedUnitView(wasm, transport, side, row) {
  const pointer = transport.unitPointers[side][row];
  if (pointer === null) throw new Error('Native unit view requires a supported row');
  const schema = transport.unitSchema;
  const index = transport.unitFieldIndex || (transport.unitFieldIndex = new Map(
    schema.map((field, offset) => [field, offset])));
  const words = 2 + 3 * Math.ceil(schema.length / 32) + schema.length;
  const packed = new Int32Array(wasm.memory.buffer, pointer, words);
  const read = name => {
    const offset = index.get(name);
    if (offset === undefined) throw new Error(`Native unit view lacks ${name}`);
    return dosNativeAbiRead(packed, offset);
  };
  const field = name => read(`battle.${name}`);
  const damage = Array.from({length:3}, (_, i) => field(`damage[${i}]`));
  const battle = {race:field('race'),Abilities:field('Abilities')};
  const rangedType = field('ranged_type');
  const totalDamage = damage.reduce((sum, kind) => sum + (kind & 0xff), 0);
  const maxFigures = field('Max_Figures');
  const hits = field('hits');
  const figures = field('Cur_Figures');
  const frontDamage = field('front_figure_damage');
  const extraHits = field('Extra_Hits');
  if ((maxFigures - figures) * hits + frontDamage !== totalDamage || extraHits !== 0)
    throw new Error('Native unit view damage fields disagree');
  return {
    figs:maxFigures,atk:field('melee'),
    rtb:rangedType === RAT_NONE ? 0 : field('ranged'),
    def:field('defense'),res:field('resist'),hp:hits,
    rangedType:dosConventionalRangedType(rangedType)
      ? dosRangedTypeToken(rangedType) : 'none',
    thrownType:rangedType >= RAT_THROWN && rangedType <= RAT_LIGHTNING_BREATH
      ? dosRangedTypeToken(rangedType) : 'none',
    unitType:dosUnitTypeToken(battle),unittype:read('unit.type'),
    dmg:totalDamage,totalDamage,
    irrecoverableDamage:damage[DMG_IRREVERSIBLE] & 0xff,
    undeadDamage:damage[DMG_UNDEATH] & 0xff,
    baseBonusHp:0,
    record:{damage,front_figure_damage:frontDamage,Cur_Figures:figures,
      Extra_Hits:extraHits,hits},
  };
}

// Reconstruct the untraced BU_ProcessAttack result from the native call slot.
// This is a compatibility view for parity with dosClickContext; the compact
// native plan consumes the numeric snapshot without creating these objects.
function dosNativeCallView(snapshot, slot) {
  const s = snapshot.calls[slot];
  if (!s) return null;
  const call = {attack_mode:s[1],counterattack_flag:s[2],exit:null};
  if (s[0] === 1) return {...call,exit:'Figs <= 0 (131:0x99A89)'};
  if (s[0] === 2) return {...call,exit:BU_PA_EXIT_FLYING_DEFENDER};
  const target = slot === 2 || slot === 4 ? 0 : 1;
  const spell = s[13] ? {
    spell:'Fireball',target,damage_kind:DMG_REGULAR,
    exit:s[14] === 1
      ? 'Righteousness against a Chaos or Death spell (131:0x870FE)'
      : s[14] === 2 ? 'Magic Immunity (131:0x87113)' : null,
  } : null;
  if (spell && !spell.exit) Object.assign(spell,{
    attack_strength:s[38],attack_flags:s[37],area:true,
    automatic:!!s[17],defense:s[15],to_block:s[16],
    invulnerability:!!s[18],
  });
  const gazeKills=[];
  if(s[19]&1)gazeKills.push({key:'stoningGaze',save_modifier:s[20]||-0,
    magic_realm:sbr_Nature,resistance:s[29],damage_kind:DMG_IRREVERSIBLE});
  if(s[19]&2)gazeKills.push({key:'deathGaze',save_modifier:s[20]||-0,
    magic_realm:sbr_Death,resistance:s[30],damage_kind:DMG_REGULAR});
  for(const roll of gazeKills)roll.realm=DOS_REALM_NAMES[roll.magic_realm];
  if(s[0] === 3) return {...call,attack_ranged_type:s[10],immolation:spell,
    gazeKills,exit:'attack strength 0 (131:0x99ED4)'};
  const riders=[];
  const rider=(bit,key,modifier,realm,resistance,kind,heals)=>{
    if(!(s[21]&bit))return;
    const entry={key,save_modifier:modifier===null?0:s[modifier],magic_realm:realm,
      resistance:s[resistance],damage_kind:kind};
    if(heals!==undefined)entry.heals=!!heals;
    entry.realm=DOS_REALM_NAMES[entry.magic_realm];
    riders.push(entry);
  };
  rider(1,'dispelEvil',22,sbr_Life,31,DMG_IRREVERSIBLE);
  rider(2,'stoningTouch',23,sbr_Nature,29,DMG_IRREVERSIBLE);
  rider(4,'deathTouch',24,sbr_Death,30,DMG_REGULAR);
  rider(8,'lifeSteal',25,sbr_Death,30,DMG_UNDEATH,s[36]);
  rider(16,'destruction',null,sbr_Chaos,32,DMG_IRREVERSIBLE);
  const poison=s[21]&32?{rolls:s[28],save_modifier:0,magic_realm:sbr_NONE,
    resistance:s[33],damage_kind:s[27],realm:null}:null;
  return {...call,to_hit:s[5],attack_strength:s[4],attack_flags:s[8],
    channel_attack_flags:s[9],attack_ranged_type:s[10],attack_magic_realm:s[11],
    attack_immunities:s[12],defender_to_block:s[6],defense_special:s[7],
    invulnerability:!!s[34],immolation:spell,gazeKills,riders,
    automatic_damage:s[26]>=0?s[26]:null,conventional_kind:s[27],
    blur:!!s[35],poison};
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

function dosNativePairView(wasm, transport, snapshot, admission,
  aPrepared, bPrepared, attackerRow, defenderRow) {
  const prepared = [aPrepared, bPrepared];
  const ranged = !!snapshot.admission[2];
  const refusal=dosNativeRefusalView(admission,aPrepared,bPrepared);
  const calls = snapshot.calls.map((call, slot) => call
    ? dosNativeCallView(snapshot, slot) : null);
  const fearOf = side => {
    if(ranged || !snapshot.mask) return null;
    const i=side*3,source=snapshot.fearCalls;
    const roll=source[i+1] ? {save_modifier:0,magic_realm:sbr_Death,
      resistance:source[i+2],realm:'death'} : null;
    return {fears:!!source[i],roll};
  };
  const wall=snapshot.wall;
  const wallOfFire=!wall[0]?null:(()=>{
    const spell={spell:'Fireball',target:0,damage_kind:DMG_REGULAR,
      exit:wall[1]===1
        ? 'Righteousness against a Chaos or Death spell (131:0x870FE)'
        : wall[1]===2 ? 'Magic Immunity (131:0x87113)' : null};
    if(!spell.exit)Object.assign(spell,{attack_strength:wall[2],attack_flags:wall[3],
      area:true,automatic:!!wall[7],defense:wall[4],to_block:wall[5],
      invulnerability:!!wall[6]});
    return spell;
  })();
  const exchange=refusal?null:(()=>{
    const site=admission.click.site,why=DOS_EXCHANGE_DECIDED[site];
    if(!why)throw new Error(`Native pair view: no exchange reason for ${site}`);
    return {ranged,site,
      message:`The engine makes this a ${ranged?'ranged':'melee'} attack, not the player: `
        +`Battle_Unit_Attack (${dosSiteAddress(site)}) chooses it because ${why}.`};
  })();
  const view=(side,row)=>{
    const p=prepared[side],unit=dosNativePreparedUnitView(wasm,transport,
      side===0?'a':'b',row);
    const {record, ...unitFields}=unit;
    const ownCalls=side===0
      ?{...(calls[0]?{ranged:calls[0]}:{}),
        ...(calls[1]?{shared:calls[1]}:{}),
        ...(calls[3]?{melee:calls[3]}:{})}
      :{...(calls[2]?{shared:calls[2]}:{}),
        ...(calls[4]?{melee:calls[4]}:{})};
    const healingSource=Object.values(ownCalls).some(call=>call?.riders?.some(
      rider=>rider.key==='lifeSteal'&&rider.heals))
      ?dosHealingSource({preparedUnits:{a:aPrepared,b:bPrepared}},side===0?'a':'b')
      :null;
    const offset=side*13;
    return {...unitFields,isHero:false,dos:{calls:ownCalls,fear:fearOf(side),
      firstStrike:!!snapshot.seed[offset+8],
      negateFirstStrike:!!snapshot.seed[offset+9],
      haste:!!snapshot.seed[offset+10],
      hasteRangedRepeat:side===0&&!!snapshot.seed[offset+12],
      blackSleep:!!snapshot.seed[offset+11],
      refusal:side===0?refusal:null,
      exchange:side===0?exchange:null,
      wallOfFire:side===0?wallOfFire:null,
      record,healingSource},
      modifierTraces:p.modifierTraces};
  };
  return {a:view(0,attackerRow),b:view(1,defenderRow)};
}

// Materialize the untraced dosClickContext shape from the native projection.
// The later native plan can consume the numeric snapshot directly; this view makes
// every field comparable to the JavaScript click without running its query.
function dosNativeClickContextView(snapshot, pair) {
  const ranged=!!snapshot.admission[2];
  const [volley,aJoint,bJoint,aMelee,bMelee]=snapshot.phases;
  const aShared=ranged?volley:aJoint;
  const aGaze=!ranged&&aJoint?.[19]?pair.a.dos.calls.shared:null;
  const bGaze=bJoint?.[19]?pair.b.dos.calls.shared:null;
  const aMeleeCall=pair.a.dos.calls.melee||null;
  const bMeleeCall=pair.b.dos.calls.melee||null;
  const delivered=phase=>phase?.[0]?phase:null;
  const onA=delivered(bMelee)||delivered(bJoint);
  const onB=delivered(aMelee)||delivered(aShared);
  const value=(phase,index)=>phase?phase[index]:0;
  const probability=(phase,index)=>value(phase,index)/512;
  const gazeComponents=(call,phase)=>!phase?.[0]
    ?{effectiveGazeRanged:0,effectiveDoomGaze:0}
    :call.attack_ranged_type===104
      ?{effectiveGazeRanged:0,effectiveDoomGaze:phase[1]}
      :{effectiveGazeRanged:phase[1],effectiveDoomGaze:0};
  const unit=(self,melee,shared,gazeCall,gazePhase)=>({...self,
    atk:value(melee,1),rtb:value(shared,1),
    toHitMelee:probability(melee,2),toHitRtb:probability(shared,2),
    ...gazeComponents(gazeCall,gazePhase)});
  const touch=(phase,call)=>{
    const mask=value(phase,16),raw=call?.riders||[];
    const life=raw.find(rider=>rider.key==='lifeSteal');
    return {iterates:!!value(phase,0),automatic:!!value(phase,5),
      conventionalKind:value(phase,6),poisonKind:value(phase,7),
      poisonStr:value(phase,8),poisonFail:probability(phase,9),
      stoningFail:probability(phase,10),deathTouchFail:probability(phase,11),
      dispelEvilFail:probability(phase,12),
      destructionFail:probability(phase,13),
      lifeStealMod:life&&life.resistance+life.save_modifier<10
        ?life.save_modifier:null,
      lifeStealRes:life?life.resistance:null,
      chains:{},placed:{poison:!!value(phase,8),
        stoningTouch:!!(mask&2),deathTouch:!!(mask&4),
        dispelEvil:!!(mask&1),lifeSteal:!!(mask&8),
        destruction:!!(mask&16)}};
  };
  const gazeKill=phase=>({stoningActive:!!(value(phase,19)&1),
    deathActive:!!(value(phase,19)&2),
    stoningReaches:!!(value(phase,20)&1),
    stoningFail:probability(phase,21),deathFail:probability(phase,22),
    chains:{stoningGaze:null,deathGaze:null}});
  const immolation=call=>{
    if(!call?.immolation)return null;
    return call.exit?{...call.immolation,exit:call.exit}:call.immolation;
  };
  const aThrown=!ranged&&aShared&&!aGaze?pair.a.dos.calls.shared:null;
  const aImm={thrown:immolation(aThrown),gaze:immolation(aGaze),
    melee:immolation(aMeleeCall),
    ranged:ranged?immolation(pair.a.dos.calls.ranged):null};
  const bImm={gaze:immolation(bGaze),melee:immolation(bMeleeCall)};
  return {aImm,bImm,bImmChain:null,aImmChain:null,
    wallOfFire:pair.a.dos.wallOfFire,
    a:unit(pair.a,aMelee,aShared,aGaze,aGaze?aJoint:null),
    b:unit(pair.b,bMelee,bJoint,bGaze,bGaze?bJoint:null),
    aShared:pair.a.dos.calls[ranged?'ranged':'shared']||null,aGaze,bGaze,
    hasFirstStrike:!!snapshot.state[23],
    aHaste:!!snapshot.state[24],bHaste:!!snapshot.state[25],
    aHasteRangedRepeat:!!snapshot.state[26],
    aBlackSleep:!!snapshot.state[27],bBlackSleep:!!snapshot.state[28],
    aMeleeDoomsB:!!value(aMelee,5),bMeleeDoomsA:!!value(bMelee,5),
    aSharedDoomsB:!!value(aShared,5),
    aInvulnBonus:onA?.[17]?2:0,bInvulnBonus:onB?.[17]?2:0,
    aBlurChance:probability(onA,18),bBlurChance:probability(onB,18),
    bToBlockVsAMelee:probability(aMelee,3),
    bToBlockVsAShared:probability(aShared,3),
    aToBlockVsBMelee:probability(bMelee,3),
    aToBlockVsBShared:probability(bJoint,3),
    bDefVsA:value(aMelee,4),bDefVsAShared:value(aShared,4),
    aDefVsB:value(bMelee,4),aDefVsBShared:value(bJoint,4),
    defChains:{},
    aTouchMelee:touch(aMelee,aMeleeCall),
    bTouchMelee:touch(bMelee,bMeleeCall),
    aTouchShared:touch(aShared,pair.a.dos.calls[ranged?'ranged':'shared']),
    aGazeKill:gazeKill(aGaze?aJoint:null),
    bGazeKill:gazeKill(bGaze?bJoint:null),
    aFear:!ranged&&!!snapshot.fear[0],
    bFear:!ranged&&!!snapshot.fear[1],
    bPFear:snapshot.fear[2]/512,aPFear:snapshot.fear[3]/512,
    refusal:pair.a.dos.refusal};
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

function dosNativeAdmission(wasm, transport, indexPointer, attackerRow, defenderRow,
  aRows, bRows) {
  const a = aRows[attackerRow], b = bRows[defenderRow];
  const unsupported = [...new Set([a, b].flatMap(p => p.supported ? [] : p.unsupported))];
  if (unsupported.length) return { supported: false, unsupported };
  const result = dosNativeMatchPair(wasm, transport, indexPointer, attackerRow, defenderRow);
  return dosNativeAdmissionResult(result);
}

// The native plan leaves its admission words in the click-context buffer. Read
// them for matrix explanations without rerunning either the native or JS query.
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
