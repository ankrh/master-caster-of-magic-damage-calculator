// scaffolding — delete when F688.8 closes
// The translation's engine state in the module (native/translate.c, dosNativePreparation)
// against the JavaScript translation (dosTranslatePreparation, Calculator/dos_translate.js): for
// every MoM 1.31 fixture and each side, and for hand-built variants covering what the corpus
// lacks (each city wall state and enchantment, each node aura, Chaos Surge, both strategic
// defenders, custom cards of both Fantastic controls on both sides), both translations agree on
// support and reasons, and a supported card's records, every field of every record, its other
// state and its traced write log are identical. The packed input reads back as its source, and
// carries the click damage, strategic sides and requests the JavaScript translation hands on.
// The shipped unit_types rows decode as dosDecodeUnitTypeRow decodes them, every SPELLDAT field
// reads or halts as dosSpellField does, and the hero record and slot lookups halt as theirs do.
// The unit calculation routines (native/unitcalc.c) run on each supported side's translated state
// as their JavaScript ports (Calculator/dos_unitcalc.js) do, with the same returns, records and
// traced write logs; sweeps from a set of corpus sides store the same starting values into both
// states first, so that every store site the ports name is reached, which the summary reports.
// Run: node tools/unit_checks/f688_translation.js

'use strict';

const vm = require('vm');
const { loadPresetSourcesIntoRealm, defaultSelectedVersion } = require('../calculator_sources');
const { assert, assertEqual, assertionTotal } = require('./assertions');

// The sources run in this realm's own global, as tools/preset_evaluation.js runs them: a `vm`
// context's global is several times slower to derive the fixtures' card states in.
loadPresetSourcesIntoRealm();
const E = expression => vm.runInThisContext(expression);
const wasm = E('dosEngineRoutines()');
const call = (name, args) => E('dosNativePrepCall')(wasm, name, args);
const FAMILIES = E('DOS_NATIVE_RECORD_FAMILIES');
const RECEIVED = E('DOS_NATIVE_RECEIVED_FIELDS');
const PREPARATION = E('DOS_NATIVE_PREPARATION');
const portTraceBegin = E('portTraceBegin');
const portTraceLog = E('portTraceLog');
const translate = E('dosTranslatePreparation');
const native = E('dosNativePreparation');
const createContext = E('dosCreatePreparationContext');
const decodeRow = E('dosDecodeUnitTypeRow');

function halted(run) {
  try {
    run();
  } catch (error) {
    return error;
  }
  return null;
}

function same(actual, expected, message) {
  assertEqual(JSON.stringify(actual), JSON.stringify(expected), message);
}

// A JavaScript record's layout fields, in their order: what the native record reads back as.
function fields(record) {
  return Object.fromEntries(Object.keys(record.__layout.fields).map(name => [name, record[name]]));
}

// The JavaScript engine state's records by identity, `<family>[<instance>]`, as the module keys
// them (dosNativeRecordKey): each family's records by their index in the engine state; the one
// `_HEROES2` record and the one hero slot as instance 0, with their player and type.
function jsIdentities(g) {
  const keys = new Map();
  const name = (record, family, instance) => {
    if (keys.has(record)) throw new Error(`${family}[${instance}] is a record listed twice`);
    keys.set(record, `${family}[${instance}]`);
  };
  name(g.DGROUP, 'DGROUP', 0);
  g._UNITS.forEach((record, i) => name(record, '_UNITS', i));
  g.BATTLE_UNIT.forEach((record, i) => name(record, 'BATTLE_UNIT', i));
  g.players.forEach((record, i) => name(record, 'players', i));
  for (const family of ['battlefield', 'combat_enchantments', 'holy_bonus', 'resistance_to_all',
    'leadership_bonus', 'grid']) name(g[family], family, 0);
  g.nodes.forEach((record, i) => name(record, 'nodes', i));
  g._CITIES.forEach((record, i) => name(record, '_CITIES', i));
  const heroes = [];
  g._HEROES2.forEach((types, owner) => types.forEach((record, type) => {
    if (record) heroes.push({ record, owner, type });
  }));
  assert(heroes.length <= 1, 'the JavaScript state holds at most one hero record');
  if (heroes.length) name(heroes[0].record, 's_HERO', 0);
  const slots = [];
  g.players.forEach((player, i) => player.Heroes.forEach((record, slot) => {
    if (record) slots.push({ record, player: i, slot });
  }));
  assert(slots.length <= 1 && (!slots.length || slots[0].slot === 0),
    'the JavaScript state holds at most one hero slot, a player\'s first');
  if (slots.length) name(slots[0].record, 'hero_slots', 0);
  return { keys, hero: heroes[0] || null, slot: slots[0] || null };
}

// Every record of the JavaScript state `g` and the native state `s`, every field: each family's
// records, and the hero record and slot with their player and type.
function compareRecords(at, g, s) {
  const { hero, slot } = jsIdentities(g);
  const records = [['DGROUP', [g.DGROUP]], ['_UNITS', g._UNITS], ['BATTLE_UNIT', g.BATTLE_UNIT],
    ['players', g.players], ['nodes', g.nodes], ['_CITIES', g._CITIES],
    ...['battlefield', 'combat_enchantments', 'holy_bonus', 'resistance_to_all',
      'leadership_bonus', 'grid'].map(family => [family, [g[family]]])];
  for (const [member, list] of records) {
    const nativeList = Array.isArray(s[member]) ? s[member] : [s[member]];
    assertEqual(nativeList.length, list.length, `${at}: ${member} records`);
    list.forEach((record, i) => {
      same(nativeList[i], fields(record), `${at}: ${member}[${i}]`);
      coverage.records += 1;
    });
  }
  same([s.hero_owner, s.hero_type], hero ? [hero.owner, hero.type] : [-1, -1],
    `${at}: the hero record's player and type`);
  same(s.hero, hero ? fields(hero.record) : null, `${at}: the hero record`);
  same([s.hero_slot_player, s.hero_slot], slot ? [slot.player, fields(slot.record)] : [-1, null],
    `${at}: the hero slot`);
}

// --- The unit calculation routines (native/unitcalc.c) against dos_unitcalc.js ---
//
// A run is a list of steps, each a routine call, `['call', <routine>, ...args]`, or a store the
// check makes into both states before the next call, `['poke', <record key>, <field>, <index or
// undefined>, <value>]`: a direct assignment in JavaScript and native_probe_poke in the module,
// neither of which is logged. Both run step by step, traced; they agree on each call's return,
// or both halt at the same call (a branch not ported with the same message); a run that does not
// halt leaves identical records and identical logs, frames included.
const CARD_UNIT = E('DOS_CARD_UNIT');
const FIELDS = E('DOS_NATIVE_RECORD_FIELDS');
const chaosSite = refused => (refused === null ? 0
  : Number(/^131:(0x[0-9A-F]+)$/.exec(refused)[1]));
const ROUTINES = {
  Calc_Unit_Level: [(g, u) => E('Calc_Unit_Level')(g, u), 'native_probe_calc_unit_level'],
  Load_Battle_Unit: [(g, u, k) => E('Load_Battle_Unit')(g, u, g.BATTLE_UNIT[k]),
    'native_probe_load_battle_unit'],
  BU_Construct: [(g, k) => E('BU_Construct')(g, g.BATTLE_UNIT[k]), 'native_probe_bu_construct'],
  BU_Apply_Battlefield_Effects: [(g, k) => E('BU_Apply_Battlefield_Effects')(g, g.BATTLE_UNIT[k]),
    'native_probe_battlefield_effects'],
  BU_Recompute_Hit_Points: [(g, k) => E('BU_Recompute_Hit_Points')(g, g.BATTLE_UNIT[k]),
    'native_probe_recompute_hit_points'],
  BU_HitPoints: [(g, u) => E('BU_HitPoints')(g, u), 'native_probe_hit_points'],
  Apply_Chaos_Channels: [(g, u, draw) => chaosSite(E('Apply_Chaos_Channels')(g, u, draw)),
    'native_probe_chaos_channels'],
};
const routineCoverage = { runs: 0, halts: new Map(), notPorted: new Set(), sites: new Set(),
  chaos: new Set(), levels: new Set() };

// The steps of one run on card unit `u`, in battle slot 2 + u: `pre` before Calc_Unit_Level,
// Apply_Chaos_Channels for each of `draws`, the load, `post` after it, then the battlefield
// effects, the hit points, and a reconstruction with its battlefield effects and recomputed hits.
function routineSteps(u, { pre = [], draws = [], post = [] } = {}) {
  const k = 2 + u;
  return [...pre, ['call', 'Calc_Unit_Level', u],
    ...draws.map(draw => ['call', 'Apply_Chaos_Channels', u, draw]),
    ['call', 'Load_Battle_Unit', u, k], ...post,
    ['call', 'BU_Apply_Battlefield_Effects', k], ['call', 'BU_HitPoints', u],
    ['call', 'BU_Construct', k], ['call', 'BU_Apply_Battlefield_Effects', k],
    ['call', 'BU_Recompute_Hit_Points', k]];
}
const poke = (key, field, value, index) => ['poke', key, field, index, value];

function attempt(run) {
  try {
    return { value: run(), error: null };
  } catch (error) {
    return { value: undefined, error };
  }
}

// One run of `steps` on the JavaScript state `g` and on the native state, which hold the same
// records.
function compareRoutines(at, g, steps) {
  const { keys } = jsIdentities(g);
  const records = new Map([...keys].map(([record, key]) => [key, record]));
  routineCoverage.runs += 1;
  portTraceBegin(true);
  call('native_probe_trace', [1]);
  let jsLog;
  let halts = false;
  try {
    for (const [n, step] of steps.entries()) {
      if (step[0] === 'poke') {
        const [, key, field, index, value] = step;
        const [, family, instance] = /^(\w+)\[(\d+)\]$/.exec(key);
        const code = FIELDS.findIndex(entry => entry.family === family && entry.name === field);
        const after = Number(call('native_probe_poke', [FAMILIES.indexOf(family) + 1,
          Number(instance), code, index === undefined ? -1 : index, BigInt(value)]));
        assertEqual(after, value, `${at}: step ${n} pokes ${key}.${field} with a value it holds`);
        const record = records.get(key);
        if (!record) throw new Error(`${at}: step ${n}: the JavaScript state has no ${key}`);
        if (index === undefined) record[field] = value;
        else record[field][index] = value;
        continue;
      }
      const [, name, ...args] = step;
      const [js, native] = ROUTINES[name];
      const jsRun = attempt(() => js(g, ...args));
      const nativeRun = attempt(() => call(native, args));
      if (jsRun.error || nativeRun.error) {
        assert(jsRun.error && nativeRun.error, `${at}: step ${n} (${name}) halts in both or `
          + `neither (${jsRun.error && jsRun.error.message} / `
          + `${nativeRun.error && nativeRun.error.message})`);
        const branch = /^Engine port: (.*) is not ported\./.exec(jsRun.error.message);
        if (branch) {
          assertEqual(nativeRun.error.message, jsRun.error.message,
            `${at}: step ${n} (${name}) halts on the same branch`);
          routineCoverage.notPorted.add(branch[1]);
        } else {
          assert(/^(Native halt: |put: )/.test(nativeRun.error.message),
            `${at}: step ${n} (${name}) halts in the module: ${nativeRun.error.message}`);
        }
        const pair = `${name}: ${jsRun.error.message.replace(/\d+/g, 'N')} / `
          + `${nativeRun.error.message.replace(/\d+/g, 'N')}`;
        routineCoverage.halts.set(pair, (routineCoverage.halts.get(pair) || 0) + 1);
        halts = true;
        break;
      }
      assertEqual(nativeRun.value, jsRun.value, `${at}: step ${n} (${name}) returns alike`);
      if (name === 'Apply_Chaos_Channels') routineCoverage.chaos.add(jsRun.value);
      if (name === 'Calc_Unit_Level') routineCoverage.levels.add(jsRun.value);
    }
  } finally {
    jsLog = portTraceLog();
    portTraceBegin(false);
  }
  if (halts) return;
  compareRecords(`${at} after the routines`, g, E('dosNativeEngineState')(wasm));
  const jsEntries = jsLog.map(entry => ({ ...entry, record: keys.get(entry.record) }));
  same(E('dosNativeLog')(wasm), jsEntries, `${at}: the routines' write log`);
  coverage.routineEntries += jsEntries.length;
  for (const entry of jsEntries) routineCoverage.sites.add(entry.site);
}

// The sides the sweeps start from: the first supported side of each kind of unit the routines
// branch on, BASE_LIMIT at most, and the first sailing unit's, whose Chaos Channels Wings
// Apply_Chaos_Channels refuses.
const BASE_LIMIT = 24;
const bases = [];
const baseKinds = new Set();
function considerBase(state, side, g) {
  const unit = g._UNITS[CARD_UNIT[side]];
  const row = g.unit_types[unit.type];
  const ranged = row.ranged_type;
  const kind = JSON.stringify([unit.Hero_Slot >= 0,
    ranged < 0 ? 'none' : ranged >= 100 ? ranged : Math.trunc(ranged / 10),
    row.race < 15 ? row.race === 14 ? 'generic' : 'normal' : row.race,
    !!(row.attack_attributes & E('ATT_POISON')), row.Attribs_1 & E('USA_CASTER_MASK'),
    !!(row.Attribs_1 & E('USA_LUCKY')), !!(row.Abilities & E('UA_FANTASTIC')),
    !!(row.Abilities & E('UA_NONCORPOREAL')), row.Melee > 1]);
  const sailing = !!(row.Move_Flags & E('MV_SAILING'));
  if (sailing && !baseKinds.has('sailing')) baseKinds.add('sailing');
  else if (baseKinds.has(kind) || bases.length >= BASE_LIMIT) return;
  baseKinds.add(kind);
  bases.push({ state: JSON.parse(JSON.stringify(state)), side });
}

// The sweeps' runs for a base on card unit `u`, owned by player `u`, a hero or not; the ranged
// type sweep for the first RANGED_BASES bases only.
const RANGED_BASES = 4;
function sweepRuns(u, hero, ranged) {
  const bu = `BATTLE_UNIT[${2 + u}]`;
  const unit = `_UNITS[${u}]`;
  const player = `players[${u}]`;
  const ce = (slot, value = 1) => poke('combat_enchantments[0]', 'CE', value, slot);
  const dgroup = (field, value) => poke('DGROUP[0]', field, value);
  const runs = [];
  const run = (label, options) => runs.push([label, routineSteps(u, options)]);
  const bit = n => (2 ** n) >>> 0;
  for (let n = 0; n < 32; n++) {
    run(`enchantment bit ${n}`, { pre: [poke(unit, 'enchantments', bit(n))] });
    run(`battle enchantment bit ${n}`, { post: [poke(bu, 'enchantments', bit(n))] });
  }
  for (const [label, value] of [['every enchantment', 0xFFFFFFFF],
    ['Iron and Stone Skin', E('UE_IRON_SKIN | UE_STONE_SKIN')],
    ['Heroism, Black Channels, Lion Heart', E('UE_HEROISM | UE_BLACK_CHANNELS | UE_LION_HEART')]]) {
    run(label, { pre: [poke(unit, 'enchantments', value >>> 0)] });
    run(`battle ${label}`, { post: [poke(bu, 'enchantments', value >>> 0)] });
  }
  for (let level = -1; level <= 9; level++) {
    run(`Level ${level}`, { pre: [poke(unit, 'Level', level)] });
    run(`Level ${level}, Heroism`, { pre: [poke(unit, 'Level', level),
      poke(unit, 'enchantments', E('UE_HEROISM'))] });
    run(`Level ${level}, battle Heroism`, { pre: [poke(unit, 'Level', level)],
      post: [poke(bu, 'enchantments', E('UE_HEROISM'))] });
  }
  for (const xp of [0, 19, 20, 59, 60, 119, 120, 121, 199, 200, 300, 450, 600, 999, 1000,
    1001]) {
    run(`XP ${xp}`, { pre: [poke(unit, 'XP', xp)] });
    run(`XP ${xp}, Heroism, Warlord, Crusade`, { pre: [poke(unit, 'XP', xp),
      poke(unit, 'enchantments', E('UE_HEROISM')), poke(player, 'warlord', 1),
      poke(player, 'Globals', 1, E('OE_CRUSADE'))] });
  }
  for (let mutations = 0; mutations < 0x40; mutations++) {
    run(`mutations ${mutations}`, { pre: [poke(unit, 'mutations', mutations)] });
  }
  for (let n = 0; n < 16; n++) {
    run(`Combat_Effects bit ${n}`, { post: [poke(bu, 'Combat_Effects', bit(n))] });
  }
  run('every Combat_Effects bit', { post: [poke(bu, 'Combat_Effects', 0xFFFF)] });
  run('Web on a flyer', { post: [poke(bu, 'Combat_Effects', E('BUE_WEB')),
    poke(bu, 'Move_Flags', E('MV_FLYING'))] });
  for (let slot = 0; slot < 30; slot++) {
    for (const [label, attacker, defender] of [['attacker', u, 1 - u], ['defender', 1 - u, u],
      ['neither', 4, 5]]) {
      run(`CE ${slot}, ${label}`, { pre: [ce(slot), dgroup('_combat_attacker_player', attacker),
        dgroup('_combat_defender_player', defender)] });
    }
    run(`CE ${slot} 2`, { pre: [ce(slot, 2)] });
  }
  run('High Prayer and Prayer', { pre: [ce(E('CE_HIGH_PRAYER_ATTACKER')),
    ce(E('CE_PRAYER_ATTACKER'))] });
  for (const race of ['rt_Life', 'rt_Death', 'rt_Chaos', 'rt_Sorcery', 'rt_Nature']) {
    for (const slot of ['CE_TRUE_LIGHT_ATTACKER', 'CE_DARKNESS_DEFENDER',
      'CE_WARP_REALITY_ATTACKER']) {
      run(`${race}, ${slot}`, { pre: [ce(E(slot))], post: [poke(bu, 'race', E(race))] });
      run(`${race}, ${slot}, no melee or ranged`, { pre: [ce(E(slot))],
        post: [poke(bu, 'race', E(race)), poke(bu, 'melee', 0), poke(bu, 'ranged', 0)] });
    }
    for (let node = 0; node < 3; node++) {
      run(`${race}, node ${node}`, { pre: [dgroup('_combat_node_type', node)],
        post: [poke(bu, 'race', E(race))] });
      run(`${race}, node ${node}, no ranged`, { pre: [dgroup('_combat_node_type', node)],
        post: [poke(bu, 'race', E(race)), poke(bu, 'ranged', 0)] });
    }
  }
  for (const array of ['holy_bonus', 'resistance_to_all', 'leadership_bonus']) {
    for (const value of [3, 0x7F, 0x80, 0xFF, 0x17F, 0x180, 0x7FFF]) {
      run(`${array} ${value}`, { pre: [poke(`${array}[0]`, 'value', value, u)] });
    }
  }
  for (const global of ['OE_HOLY_ARMS', 'OE_CHARM_OF_LIFE', 'OE_CRUSADE', 'OE_CHAOS_SURGE']) {
    for (const owner of [u, 1 - u]) {
      run(`${global} of player ${owner}`, { pre: [poke(`players[${owner}]`, 'Globals', 1,
        E(global))] });
    }
    run(`${global}, undead`, { pre: [poke(player, 'Globals', 1, E(global)),
      poke(unit, 'mutations', E('UM_UNDEAD'))] });
  }
  for (const count of [0, 1]) {
    run(`Chaos Surge, ${count} players, a Chaos unit`, { pre: [poke('players[0]', 'Globals', 1,
      E('OE_CHAOS_SURGE')), dgroup('num_players', count)],
    post: [poke(bu, 'race', E('rt_Chaos'))] });
  }
  run('Charm of Life, no hits', { pre: [poke(player, 'Globals', 1, E('OE_CHARM_OF_LIFE'))],
    post: [poke(bu, 'Extra_Hits', -50)] });
  run('Warlord', { pre: [poke(player, 'warlord', 1)] });
  run('famous', { pre: [poke(player, 'famous', 1)] });
  for (const extra of [5, -3]) {
    run(`Extra_Hits ${extra}`, { post: [poke(bu, 'Extra_Hits', extra)] });
  }
  run('negative stats', { post: [poke(bu, 'melee', -3), poke(bu, 'ranged', -3),
    poke(bu, 'defense', -3)] });
  for (const draw of [1, 2, 3]) run(`Chaos Channels ${draw}`, { draws: [draw] });
  run('Chaos Channels 1, 2, 3', { draws: [1, 2, 3] });
  for (const draw of [0, 4]) run(`Chaos Channels ${draw}, not a face`, { draws: [draw] });
  for (const type of ranged ? [-1, 0, 10, 20, 30, 100, 101, 104] : []) {
    const shooting = [poke(bu, 'ranged_type', type), poke(bu, 'ranged', 3), poke(bu, 'melee', 2)];
    for (const name of ['UE_FLAME_BLADE', 'UE_ELDRITCH_WEAPON', 'UE_LION_HEART',
      'UE_GIANT_STRENGTH', 'UE_BLACK_CHANNELS', 'UE_HOLY_WEAPON', 'UE_BERSERK']) {
      run(`ranged type ${type}, ${name}`, { pre: [poke(unit, 'enchantments', E(name))],
        post: shooting });
      run(`ranged type ${type}, battle ${name}`, { post: [...shooting,
        poke(bu, 'enchantments', E(name))] });
    }
    for (let quality = 1; quality <= 3; quality++) {
      run(`ranged type ${type}, weapon quality ${quality}`, {
        pre: [poke(unit, 'mutations', quality)], post: shooting });
    }
    run(`ranged type ${type}, Holy Arms`, { pre: [poke(player, 'Globals', 1, E('OE_HOLY_ARMS'))],
      post: shooting });
    for (const effect of ['BUE_WEAKNESS', 'BUE_SHATTER', 'BUE_WARPED_ATTACK']) {
      run(`ranged type ${type}, ${effect}`, { post: [...shooting,
        poke(bu, 'Combat_Effects', E(effect))] });
    }
    for (const [label, attacker] of [['attacker', u], ['defender', 1 - u]]) {
      run(`ranged type ${type}, Metal Fires on the ${label}`, { pre: [
        ce(E('CE_METAL_FIRES_ATTACKER')), ce(E('CE_METAL_FIRES_DEFENDER')),
        dgroup('_combat_attacker_player', attacker)], post: shooting });
    }
    run(`ranged type ${type}, Metal Fires, Flame Blade`, { pre: [ce(E('CE_METAL_FIRES_ATTACKER')),
      dgroup('_combat_attacker_player', u), poke(unit, 'enchantments', E('UE_FLAME_BLADE'))],
    post: shooting });
    run(`ranged type ${type}, leadership`, { pre: [poke('leadership_bonus[0]', 'value', 3, u)],
      post: shooting });
    run(`ranged type ${type}, Fantastic leadership`, { pre: [poke('leadership_bonus[0]', 'value',
      3, u)], post: [...shooting, poke(bu, 'race', E('rt_Chaos'))] });
  }
  for (const [label, field, value] of [['Caster 40', 'Attribs_1', E('USA_CASTER_40')],
    ['Caster 20', 'Attribs_1', E('USA_CASTER_20')], ['Lucky', 'Attribs_1', E('USA_LUCKY')],
    ['Fantastic', 'Abilities', E('UA_FANTASTIC')],
    ['Non-corporeal', 'Abilities', E('UA_NONCORPOREAL')], ['generic race', 'race', E('rt_Generic')],
    ['no Weapon_Plus1', 'Weapon_Plus1', 0], ['no melee', 'melee', 0]]) {
    run(label, { post: [poke(bu, field, value)] });
    run(`${label}, Holy Weapon, Flame Blade, Eldritch Weapon`, {
      pre: [poke(unit, 'enchantments', E('UE_HOLY_WEAPON | UE_FLAME_BLADE | UE_ELDRITCH_WEAPON'))],
      post: [poke(bu, field, value)] });
  }
  if (hero) {
    for (let n = 0; n < 32; n++) {
      for (const level of [0, 3, 8]) {
        run(`hero ability bit ${n}, Level ${level}`, { pre: [poke('s_HERO[0]', 'abilities', bit(n)),
          poke(unit, 'Level', level)] });
      }
      run(`hero ability bit ${n}, magic ranged`, { pre: [poke('s_HERO[0]', 'abilities', bit(n))],
        post: [poke(bu, 'ranged_type', E('RAT_SORCERY'))] });
    }
    run('every hero ability', { pre: [poke('s_HERO[0]', 'abilities', 0xFFFFFFFF)],
      post: [poke(bu, 'ranged_type', E('RAT_SORCERY'))] });
    for (const skill of [-1, 0, 1, 5, 127]) {
      for (const level of [-1, 0, 3, 8, 100, 127]) {
        run(`CastingSkill ${skill}, Level ${level}`, { pre: [poke('s_HERO[0]', 'CastingSkill',
          skill), poke(unit, 'Level', level)] });
      }
    }
    for (let item = 0; item < 3; item++) {
      run(`item in slot ${item}`, { pre: [poke('hero_slots[0]', 'Items', 0, item)] });
      run(`item in slot ${item} after the load`, {
        post: [poke('hero_slots[0]', 'Items', 0, item)] });
    }
    run('item index -2', { pre: [poke('hero_slots[0]', 'Items', -2, 0)] });
  }
  return runs;
}

// Each base's sweeps, each run from the base's translated state.
function runSweeps() {
  for (const [index, { state, side }] of bases.entries()) {
    const context = createContext(state.a, state.b, state.globals);
    const at = `sweep ${state.a.identity.templateId ?? 'custom'} vs `
      + `${state.b.identity.templateId ?? 'custom'} side ${side}`;
    const { g } = translate(state[side], side, context);
    native(state[side], side, context);
    const { keys } = jsIdentities(g);
    const snapshot = [...keys.keys()].map(record => [record,
      JSON.parse(JSON.stringify(fields(record)))]);
    const u = CARD_UNIT[side];
    const hero = g._UNITS[u].Hero_Slot >= 0;
    for (const [label, steps] of sweepRuns(u, hero, index < RANGED_BASES)) {
      for (const [record, saved] of snapshot) {
        for (const [name, value] of Object.entries(saved)) {
          if (Array.isArray(value)) value.forEach((item, i) => { record[name][i] = item; });
          else record[name] = value;
        }
      }
      call('native_prepare_unit', [0]);
      compareRoutines(`${at} (${label})`, g, steps);
    }
  }
}

// The store sites dos_unitcalc.js names, `<routine>@mom131:<address>`, and the addresses of the
// tests Apply_Chaos_Channels refuses a draw at.
function declaredSites() {
  const text = require('fs').readFileSync(require('path').join(__dirname, '..', '..',
    'Calculator', 'dos_unitcalc.js'), 'utf8');
  const sites = new Set();
  const refusals = new Set();
  for (const block of text.split(/(?=portRoutine\(')/).slice(1)) {
    const routine = /^portRoutine\('(\w+)'/.exec(block)[1];
    for (const [, address] of block.matchAll(/'(?:\w+@mom131:)?(0x[0-9A-F]+)'/g)) {
      sites.add(`${routine}@mom131:${address}`);
    }
    for (const [, address] of block.matchAll(/'131:(0x[0-9A-F]+)'/g)) refusals.add(Number(address));
  }
  return { sites, refusals };
}

const coverage = { cases: 0, fixtures: 0, sides: 0, supported: 0, unsupported: 0, entries: 0,
  records: 0, hero: 0, custom: 0, fantastic: 0, city: { absent: 0, none: 0, damaged: 0, intact: 0 },
  enchantments: { wallOfFire: 0, wallOfDarkness: 0, cloudOfShadow: 0, heavenlyLight: 0 },
  node: { none: 0, sorcery: 0, nature: 0, chaos: 0 }, chaosSurge: 0, defender: { a: 0, b: 0 },
  warlord: 0, wizardGlobals: 0, received: 0, damage: 0, requests: {}, routineEntries: 0 };
const decodedRows = new Set();

// One side of one card state, both ways.
function compareSide(label, state, side) {
  const context = createContext(state.a, state.b, state.globals);
  portTraceBegin(true);
  let js;
  let jsLog;
  try {
    js = translate(state[side], side, context);
    jsLog = portTraceLog();
  } finally {
    portTraceBegin(false);
  }
  const nat = native(state[side], side, context, { trace: true });
  const at = `${label} side ${side}`;
  coverage.sides += 1;
  assertEqual(nat.supported, js.supported, `${at}: both translations agree on support`);
  if (!js.supported) {
    coverage.unsupported += 1;
    same(nat.unsupported, js.unsupported, `${at}: the same unsupported reasons`);
    return;
  }
  coverage.supported += 1;
  const g = js.g;
  const s = nat.state;
  const { keys, hero, slot } = jsIdentities(g);
  compareRecords(at, g, s);
  if (hero) {
    coverage.hero += 1;
    const record = call('native_probe_hero_record', [hero.owner, hero.type]);
    same(E('dosNativeRecordRead')(wasm, record, 's_HERO').record, fields(hero.record),
      `${at}: the hero lookup finds the record`);
    for (const [owner, type] of [[1 - hero.owner, hero.type], [hero.owner, hero.type + 1]]) {
      const jsError = halted(() => E('dosHeroRecord')(g, owner, type));
      const error = halted(() => call('native_probe_hero_record', [owner, type]));
      assert(jsError && error && /^Native halt: _HEROES2: no stated hero record/.test(error.message),
        `${at}: a lookup of player ${owner}'s type ${type} halts in both: ${error}`);
    }
    const unit = g._UNITS[slot.player];
    assert(E('dosHeroSlot')(g, unit) === slot.record, `${at}: dosHeroSlot finds the slot`);
    assert(call('native_probe_hero_slot', [slot.player, unit.Hero_Slot]) > 0,
      `${at}: the native slot lookup finds the slot`);
    const error = halted(() => call('native_probe_hero_slot', [1 - slot.player, 0]));
    assert(error && /Heroes: no stated slot/.test(error.message),
      `${at}: another player's slot halts: ${error}`);
  }
  same([g.table_9CC0, g.table_9CC4, g.table_9CC8], [[], [], []],
    `${at}: the builder's location tables hold no record`);
  same(s.combat_square, g.combat_square, `${at}: the combat square`);
  assertEqual(s.special_type_word, g.special_type_word, `${at}: the special type word`);
  same([s.received_count, s.received_owner, s.received],
    [g.receivedBattlefieldBonuses.length, g.receivedBattlefieldBonuses[0].owner,
      RECEIVED.map(field => g.receivedBattlefieldBonuses[0].values[field])],
    `${at}: the received battlefield bonuses`);
  assertEqual(g.receivedBattlefieldBonuses.length, 1, `${at}: one received entry`);
  same(Array.from(s.unit_types_bytes), Array.from(g.unit_types_bytes),
    `${at}: the unit_types table's bytes`);

  // The decoded rows: the card's own, and every row of the first roster and the first custom
  // card's state.
  const unit = g._UNITS[{ a: 0, b: 1 }[side]];
  const kind = g.unit_types[unit.type] === E('dosUnitTypeTable')('mom_1.31').rows[unit.type]
    ? 'roster' : 'custom';
  const rows = decodedRows.has(kind) ? [unit.type] : g.unit_types.map((_, type) => type);
  decodedRows.add(kind);
  for (const type of rows) {
    const read = E('dosNativeRecordRead')(wasm, call('native_probe_unit_type', [type]),
      'unit_types');
    assertEqual(read.instance, type, `${at}: unit_types[${type}]'s instance`);
    same(read.record, fields(g.unit_types[type]), `${at}: unit_types[${type}] decodes alike`);
    same(read.record, fields(decodeRow(g.unit_types_bytes.subarray(type * 36, type * 36 + 36))),
      `${at}: unit_types[${type}] is the table's row`);
  }
  for (const type of [-1, g.unit_types.length]) {
    const error = halted(() => call('native_probe_unit_type', [type]));
    assert(error && /unit_types: no row/.test(error.message) && halted(() =>
      E('dosUnitType')(g, type)), `${at}: row ${type} halts in both: ${error}`);
  }

  // The write log, entry for entry.
  const jsEntries = jsLog.map(entry => {
    const key = keys.get(entry.record);
    if (!key) throw new Error(`${at}: a logged store's record has no identity (${entry.site})`);
    return { ...entry, record: key };
  });
  same(nat.log, jsEntries, `${at}: the write log`);
  coverage.entries += jsEntries.length;

  // The packed input reads back as its source, and carries what the JavaScript translation
  // hands on to the later steps.
  const input = E('dosNativeReadStruct')(new DataView(wasm.memory.buffer), wasm.native_prep_input(),
    PREPARATION);
  const source = E('dosNativePreparationInput')(state[side], side, context).source;
  const encoded = JSON.parse(JSON.stringify(source, (key, value) =>
    value === true ? 1 : value === false ? 0 : value));
  const order = object => Object.fromEntries(Object.keys(object).sort()
    .map(key => [key, object[key] && typeof object[key] === 'object' && !Array.isArray(object[key])
      ? order(object[key]) : Array.isArray(object[key])
        ? object[key].map(item => item && typeof item === 'object' ? order(item) : item)
        : object[key]]));
  same(order(input), order(encoded), `${at}: the packed input reads back as its source`);
  assertEqual(input.damage, js.clickDamage[side], `${at}: the click damage`);
  same([1 - input.strategic_defender, input.strategic_defender], [js.args.L, js.args.S],
    `${at}: the strategic sides`);
  same(nat.requests, js.requests, `${at}: the requests in their order`);
  same(input.requests.slice(0, input.request_count).map(request => [request.spell, request.side,
    request.beneficial, request.caster, request.draw, request.destroyed_web]),
  js.requests.map(request => [request.spell, request.side === null ? -1 : { a: 0, b: 1 }[request.side],
    request.beneficial ? 1 : 0, request.caster ?? -1, request.draw ?? -1,
    request.destroyedWeb ? 1 : 0]), `${at}: the packed requests`);

  // Coverage.
  coverage.city[E('globalsStateCity')(state.globals) ? state.globals.cityWalls : 'absent'] += 1;
  for (const key of Object.keys(coverage.enchantments)) {
    if (state.globals[key]) coverage.enchantments[key] += 1;
  }
  coverage.node[state.globals.nodeAura] += 1;
  if (state.globals.chaosSurgeHeld) coverage.chaosSurge += 1;
  coverage.defender[state.globals.strategicDefender] += 1;
  if (input.custom) {
    coverage.custom += 1;
    if (state[side].identity.baseFantastic) coverage.fantastic += 1;
  }
  if (input.warlord) coverage.warlord += 1;
  if (input.wizard_global_count) coverage.wizardGlobals += 1;
  if (input.received.some(value => value)) coverage.received += 1;
  if (input.damage) coverage.damage += 1;
  for (const request of js.requests) {
    coverage.requests[request.key] = (coverage.requests[request.key] || 0) + 1;
  }

  // The unit calculation routines on the translated state.
  compareRoutines(at, g, routineSteps(CARD_UNIT[side]));
  considerBase(state, side, g);
}

function compareState(label, state) {
  coverage.cases += 1;
  for (const side of ['a', 'b']) compareSide(label, state, side);
}

// The fixture corpus, as preset_checks reaches it.
function runCorpus() {
  const names = E('Object.keys(PRESETS)');
  const presetVersions = E('presetVersionsFromTestTree(TEST_TREE)');
  const options = { origin: 'authored', version: defaultSelectedVersion(), presetVersions };
  const states = [];
  for (const name of names) {
    const state = E('presetToCardState')(name, E('PRESETS')[name], options);
    if (state.globals.version !== 'mom_1.31') continue;
    coverage.fixtures += 1;
    compareState(name, state);
    states.push([name, state]);
  }
  return states;
}

// Hand-built variants of corpus states, for the fixed settings and cards the corpus lacks.
function runVariants(states) {
  const copy = value => JSON.parse(JSON.stringify(value));
  const supportedBoth = state => {
    const context = createContext(state.a, state.b, state.globals);
    return ['a', 'b'].every(side => translate(state[side], side, context).supported);
  };
  const [baseName, base] = states.find(([, state]) => supportedBoth(state)
    && !state.a.identity.isHero && state.a.identity.templateId !== null);
  const heroEntry = states.find(([, state]) => state.a.identity.isHero && supportedBoth(state));
  const customEntry = states.find(([, state]) => state.a.identity.templateId === null
    && supportedBoth(state));
  const bases = [[baseName, base], heroEntry, customEntry].filter(Boolean);
  const enchantments = ['wallOfFire', 'wallOfDarkness', 'cloudOfShadow', 'heavenlyLight'];
  for (const [name, state] of bases) {
    const vary = (label, change) => {
      const variant = copy(state);
      change(variant);
      compareState(`${name} (${label})`, variant);
    };
    for (const walls of ['none', 'damaged', 'intact']) {
      vary(`walls ${walls}`, v => { v.globals.cityWalls = walls; });
      for (const enchantment of enchantments) {
        vary(`walls ${walls}, ${enchantment}`, v => {
          v.globals.cityWalls = walls;
          v.globals[enchantment] = true;
        });
      }
      vary(`walls ${walls}, every enchantment`, v => {
        v.globals.cityWalls = walls;
        for (const enchantment of enchantments) v.globals[enchantment] = true;
      });
    }
    for (const aura of ['none', 'sorcery', 'nature', 'chaos']) {
      vary(`node ${aura}`, v => { v.globals.nodeAura = aura; });
    }
    for (const held of [false, true]) {
      for (const defender of ['a', 'b']) {
        vary(`Chaos Surge ${held}, defender ${defender}`, v => {
          v.globals.chaosSurgeHeld = held;
          v.globals.strategicDefender = defender;
        });
      }
    }
    vary('Chaos Surge, node, city and defender a', v => {
      v.globals.chaosSurgeHeld = true;
      v.globals.nodeAura = 'chaos';
      v.globals.cityWalls = 'intact';
      v.globals.wallOfFire = true;
      v.globals.strategicDefender = 'a';
    });
  }
  // Inputs the port does not execute: a global with no 1.31 engine field, and a custom card's
  // Hit Points that leave no unit.
  const unsupported = copy(base);
  unsupported.globals.perSide.a.eyeOfHeaven = true;
  compareState(`${baseName} (Eye of Heaven)`, unsupported);
  const noHits = copy(customEntry[1]);
  noHits.b = copy(customEntry[1].a);
  noHits.b.hp = 0;
  compareState(`${customEntry[0]} (custom, no Hit Points)`, noHits);
  // Custom cards of both Fantastic controls on both sides, from a custom state.
  for (const fantastic of [false, true]) {
    const variant = copy(customEntry[1]);
    for (const side of ['a', 'b']) {
      variant[side] = copy(customEntry[1].a);
      variant[side].identity.baseFantastic = fantastic;
    }
    compareState(`${customEntry[0]} (custom, Fantastic ${fantastic}, both sides)`, variant);
  }
}

// Every SPELLDAT field of every index, and past the table, as dosSpellField reads it.
function runSpellChecks() {
  const fields = E('DOS_NATIVE_SPELL_DATA.fields');
  const count = Math.max(...E('DOS_NATIVE_SPELL_DATA.records').map(({ spell }) => spell)) + 1;
  const g = { build: 'mom131' };
  let read = 0;
  for (let spell = -1; spell <= count; spell++) {
    fields.forEach((field, f) => {
      let expected;
      const jsError = halted(() => { expected = E('dosSpellField')(g, spell, field); });
      let actual;
      const error = halted(() => { actual = call('native_probe_spell_field', [spell, f]); });
      assertEqual(!!error, !!jsError, `spell ${spell} ${field} halts in both or neither `
        + `(${jsError && jsError.message} / ${error && error.message})`);
      if (error && /is not stated: no ported read/.test(jsError.message)) {
        assertEqual(error.message, `Native halt: ${jsError.message}`,
          `spell ${spell} ${field}: the unstated field's message`);
      } else if (error) {
        assert(/SPELLDAT record is not stated/.test(error.message), `spell ${spell}: ${error}`);
      } else {
        assertEqual(actual, expected, `spell ${spell} ${field}`);
        read += 1;
      }
    });
  }
  const error = halted(() => call('native_probe_spell_field', [2, fields.length]));
  assert(error && /no SPELLDAT field/.test(error.message), `a field past the table halts: ${error}`);
  return read;
}

const states = runCorpus();
runVariants(states);
runSweeps();
const spellReads = runSpellChecks();
const declared = declaredSites();
const order = E("DOS_REQUEST_ORDER['mom_1.31']");
const requestKeys = [...order.immunities, ...order.buffs, ...order.debuffs];
console.log(JSON.stringify({ ...coverage, requests: Object.keys(coverage.requests).length,
  requestsUncovered: requestKeys.filter(key => !coverage.requests[key]), spellReads }));
const hex = site => `0x${site.toString(16).toUpperCase()}`;
const unreached = [...declared.sites].filter(site => !routineCoverage.sites.has(site));
console.log(JSON.stringify({ routineRuns: routineCoverage.runs,
  halts: Object.fromEntries(routineCoverage.halts),
  bases: bases.length, sites: declared.sites.size,
  sitesReached: declared.sites.size - unreached.length, unreached,
  undeclaredSites: [...routineCoverage.sites].filter(site => !declared.sites.has(site)
    && !site.startsWith('stated:')),
  chaosChannels: [...routineCoverage.chaos].map(hex),
  chaosRefusalsUnreached: [...declared.refusals].filter(site => !routineCoverage.chaos.has(site))
    .map(hex),
  levels: [...routineCoverage.levels].sort((p, q) => p - q),
  notPorted: [...routineCoverage.notPorted] }));
console.log(`f688_translation: ${assertionTotal()} assertions passed`);
