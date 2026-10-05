// Numeric input to the MoM 1.31 native matrix module, and the reader of its cell result.
'use strict';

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
  return { unitSchema, contextSchema,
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

// BU_ProcessAttack fields read from the prepared records: the base attack-call fields, then
// the special-attack ones. The table is written after the click and plan tables, past a gap
// the length of the base fields.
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
// side's remaining HP at the click, then the two terminal means as doubles. The reader checks
// the module's size of it before reading.
const DOS_NATIVE_CELL_RESULT = Object.freeze({ admissionWords: 17, capOffset: 68, meanOffset: 80,
  bytes: 96 });

// Reads `native_plan_pair`'s admission and caps and `native_plan_solve`'s means. Views are made per
// read, since the module's memory can grow between reads.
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
