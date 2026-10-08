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
// The preparation in the module (native_prepare_unit: the translation, the stated level, the
// overland requests of native/overland.c, the combat start of native/combat_start.c, the combat
// requests of native/combat_casts.c and the Damage Taken) runs beside the JavaScript sequence
// (dosPrepareNativeUnit, Calculator/dos_run.js) on every supported side: both halt alike, or both
// leave identical records, preparation snapshots, unsupported reasons, request outcomes
// (dosNativeOutcomes' rebuilt from the module's against dosRunOverlandRequests' and
// dosRunRequests') and traced write logs; a supported unit's kept records agree with those
// the JavaScript port keeps, its NativeUnit as the module fills it is the bytes dosNativeUnitPack
// packs from either, dosPrepareUnit (what the page and tools prepare with) keeps the module's
// records, outcomes, log and NativeUnit, its hover chains are those the JavaScript log reads back
// as (dosStatChains), and where both sides are supported the pair's published outcomes
// (dosPreparedRequestOutcomes) agree. Variants mark each request and combat-enchantment global of
// the 1.31 control table on both sides. Sweeps from a set of sides run the combat-start routines,
// the shared routines on full records, the combat casts (Calculator/dos_combat.js,
// Calculator/dos_attack.js, dosRunRequests) and the overland casts (Calculator/dos_overland.js,
// dosRunOverlandRequests) step by step with stores between them, and compare the NativeUnit after
// them; the summary reports the store sites of those routines reached, the refusing sites and the
// request outcomes seen.
// Run: node tools/unit_checks/f688_translation.js [--quick]; --quick compares the corpus alone.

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
const preparationInput = E('dosNativePreparationInput');
const preparationBytes = E('dosNativePreparationBytes');

// The module's translation alone (native_probe_translate) of the card `state` on `side`, as
// dosNativePreparation runs it, with the packed input's bytes (`bytes`).
function nativeTranslate(state, side, context, { trace = false } = {}) {
  const input = preparationInput(state, side, context);
  if (!input.supported) return input;
  const bytes = preparationBytes(input.source);
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
  call('native_probe_translate', [trace ? 1 : 0]);
  return { supported: true, side, requests: input.requests, bytes,
    state: E('dosNativeEngineState')(wasm), log: trace ? E('dosNativeLog')(wasm) : null };
}
// Writes the packed input `bytes` back to the module.
function restoreInput(bytes) {
  new Uint8Array(wasm.memory.buffer, wasm.native_prep_input(), bytes.length).set(bytes);
}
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
  const entry = g.preparationEntry;
  same([s.entry_battle, s.entry_unit], entry ? [fields(entry.battle), fields(entry.unit)]
    : [null, null], `${at}: the loader's snapshot`);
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
  // The combat start (native/combat_start.c) and the preparation's steps (native/prepare.c).
  // `level` is the stated level of card unit `u`; `damage` applies Damage Taken `damage` to the
  // card on `side` (the native side writes it into the packed input) and returns the unsupported
  // reason, or ''.
  level: [(g, u) => jsStatedLevel(g, u), () => call('native_probe_stated_level', [])],
  FUN_6B110: [(g, L, S, unit, count, x, y, layer) => E('FUN_6B110')(g, L, S,
    count ? [unit] : [], count, x, y, layer), 'native_probe_fun_6b110'],
  damage: [(g, side, damage) => jsApplyDamage(g, side, damage).join('; '), (side, damage) => {
    const { offset, member } = E('dosNativeMemberAt')(PREPARATION, 'damage');
    E('dosNativeWriteMember')(new DataView(wasm.memory.buffer), wasm.native_prep_input() + offset,
      member, 0, damage);
    call('native_probe_apply_damage', []);
    const at = E('dosNativeMemberAt')(E('DOS_NATIVE_ENGINE_STATE'), 'unsupported');
    const bytes = E('dosNativeReadMember')(new DataView(wasm.memory.buffer),
      wasm.native_prep_state() + at.offset, at.member);
    return String.fromCharCode(...bytes.slice(0, bytes.indexOf(0)));
  }],
  Calc_Battlefield_Bonuses: [(g, structure) => E('Calc_Battlefield_Bonuses')(g, structure),
    'native_probe_calc_battlefield_bonuses'],
  FUN_6C5C7: [g => E('FUN_6C5C7')(g), 'native_probe_fun_6c5c7'],
  FUN_7B750: [g => E('FUN_7B750')(g), 'native_probe_fun_7b750'],
  FUN_7464F: [(g, side) => E('FUN_7464F')(g, side), 'native_probe_fun_7464f'],
  FUN_9E8C0: [(g, a, b, c, d) => E('FUN_9E8C0')(g, a, b, c, d), 'native_probe_fun_9e8c0'],
  FUN_D89F0: [(g, x, y, layer) => E('FUN_D89F0')(g, x, y, layer), 'native_probe_fun_d89f0'],
  Battle_Unit_Heal: [(g, k, healing, temp) => E('Battle_Unit_Heal')(g, k, healing, temp),
    'native_probe_battle_unit_heal'],
  // The combat casts (native/combat_casts.c, native/prepare.c). `request` runs one request as the
  // input's request `r` (dosRunRequests on the card on `cardSide`) and returns its outcome as
  // `stored <bool>` or `refused <site>`, with its caster; `screen` returns the refusing site's
  // address or minus one less the target; `resolve` returns whether the resolver stored.
  request: [(g, r, spell, side, beneficial, caster, draw, destroyedWeb, cardSide) => {
    const [outcome] = E('dosRunRequests')(g, [probeRequest(spell, side, beneficial, caster, draw,
      destroyedWeb)], { units: { [cardSide]: 0 } });
    noteOutcome(outcome);
    return outcomeLabel(outcome);
  }, (r, spell, side, beneficial, caster, draw, destroyedWeb) => {
    call('native_probe_request', [r, spell, side === null ? -1 : CARD_UNIT[side],
      beneficial ? 1 : 0, caster, draw, destroyedWeb ? 1 : 0]);
    return outcomeLabel(nativeOutcome(r));
  }],
  // The overland casts (native/overland.c, native/prepare.c). `overland` runs one overland request
  // as the input's request `r` (dosRunOverlandRequests on the card on `side`) and returns its
  // outcome as `request` does; `overlandCast` returns OverlandCast_B29D4's refusing site's address,
  // or minus one less whether it stored; `picker` returns the picker's refusing site's address, or
  // minus one less the unit it picks.
  overland: [(g, r, spell, side, beneficial, draw) => {
    const [outcome] = E('dosRunOverlandRequests')(g, [probeRequest(spell, side, beneficial, -1,
      draw, false)], { [side]: CARD_UNIT[side] });
    noteOutcome(outcome);
    return outcomeLabel(outcome);
  }, (r, spell, side, beneficial, draw) => {
    call('native_probe_overland_request', [r, spell, CARD_UNIT[side], beneficial ? 1 : 0, draw]);
    return outcomeLabel(nativeOutcome(r));
  }],
  overlandCast: [(g, spell, selected, player, draw) => {
    const cast = E('OverlandCast_B29D4')(g, spell, selected, player,
      draw === -1 ? undefined : draw);
    if (cast.refused) noteOutcome({ spell, overland: true, refused: cast.refused });
    return cast.refused ? siteAddress(cast.refused) : -Number(cast.stored) - 1;
  }, 'native_probe_overland_cast'],
  picker: [(g, mode, selected, player) => {
    const pick = E('Overland_Target_Picker')(g, mode, selected, player);
    return pick.refused ? siteAddress(pick.refused) : -pick.unit - 1;
  }, 'native_probe_overland_picker'],
  // The NativeUnit of the state as it stands, as hexadecimal: dosNativeUnitPack of the prepared
  // unit the JavaScript port keeps (jsPreparedUnit), and native_unit_fill's.
  nativeUnit: [g => hexBytes(E('dosNativeUnitPack')(jsPreparedUnit(g, PROBE_CONTEXT))), () => {
    call('native_probe_unit_fill', []);
    return hexBytes(nativeUnitBytes());
  }],
  screen: [(g, spell, selected, player) => {
    const screen = E('Combat_Spell_Target_Screen')(g, spell, selected, player);
    if (screen.refused) noteOutcome({ spell, refused: screen.refused });
    return screen.refused ? Number(/^131:(0x[0-9A-F]+)$/.exec(screen.refused)[1])
      : -screen.target - 1;
  }, 'native_probe_target_screen'],
  resolve: [(g, spell, target, caster, draw) => Number(E('Spell_Resolve')(g, spell, target, caster,
    draw === -1 ? undefined : draw)), 'native_probe_spell_resolve'],
  BU_ApplyDamage: [(g, k, regular, undeath, irreversible) => {
    const types = [0, 0, 0];
    types[E('DMG_REGULAR')] = regular;
    types[E('DMG_UNDEATH')] = undeath;
    types[E('DMG_IRREVERSIBLE')] = irreversible;
    return E('BU_ApplyDamage')(g, k, types);
  }, 'native_probe_bu_apply_damage'],
};
const routineCoverage = { runs: 0, halts: new Map(), notPorted: new Set(), sites: new Set(),
  chaos: new Set(), levels: new Set(), returns: new Map(), outcomes: new Map() };

// A request as dosOrderedRequests states one, for the request steps: `side` 'a', 'b' or null,
// `caster` a global's player or -1, `draw` -1 for none.
function probeRequest(spell, side, beneficial, caster, draw, destroyedWeb) {
  return { key: 'probe', side, spell, beneficial, ...(caster >= 0 ? { caster } : {}),
    ...(draw >= 0 ? { draw } : {}), ...(destroyedWeb ? { destroyedWeb: true } : {}) };
}
// A request outcome (dosRunRequests, dosRunOverlandRequests) as the request steps compare it.
function outcomeLabel(outcome) {
  return `${'refused' in outcome ? `refused ${outcome.refused}` : `stored ${outcome.stored}`}, `
    + `caster ${outcome.caster}${outcome.overland ? ', overland' : ''}`;
}
// The outcome the module states for the input's request `r`, rebuilt as dosNativeOutcomes
// rebuilds it.
function nativeOutcome(r) {
  const engine = E('dosNativeEngineState')(wasm);
  const [outcome] = E('dosNativeOutcomes')([{}], { outcome: [engine.outcome[r]],
    outcome_caster: [engine.outcome_caster[r]], outcome_refused: [engine.outcome_refused[r]],
    outcome_overland: [engine.outcome_overland[r]] });
  return outcome;
}
// The outcomes seen, by spell, overland or not, outcome and refusing site.
function noteOutcome(outcome) {
  const result = 'refused' in outcome ? outcome.refused : `stored ${outcome.stored}`;
  const label = `${outcome.spell}${outcome.overland ? ' overland' : ''} ${result}`;
  routineCoverage.outcomes.set(label, (routineCoverage.outcomes.get(label) || 0) + 1);
}
// The address of a refusing site, `131:0x<ADDRESS>`.
const siteAddress = site => Number(/^131:(0x[0-9A-F]+)$/.exec(site)[1]);
const hexBytes = bytes => Buffer.from(bytes).toString('hex');
// The NativeUnit at native_prep_unit.
function nativeUnitBytes() {
  const at = wasm.native_prep_unit();
  return new Uint8Array(wasm.memory.buffer.slice(at, at + E('DOS_NATIVE_UNIT.size')));
}
// The prepared unit the JavaScript port keeps of its engine state `g`, as dosPrepareUnit keeps the
// module's (Calculator/dos_run.js), under `context`, with the request outcomes `requests`.
const PROBE_CONTEXT = Object.freeze({ globals: Object.freeze({ version: 'mom_1.31' }) });
function jsPreparedUnit(g, context, requests = []) {
  const battle = g.BATTLE_UNIT[0];
  const unit = g._UNITS[battle.unit_idx];
  const kept = {};
  for (const part of E('DOS_NATIVE_ENGINE_PARTS')) kept[part] = g[part];
  return { supported: true, context, g: kept, battle, unit, row: g.unit_types[unit.type],
    entry: g.preparationEntry, requests };
}

// --- The preparation's steps in JavaScript (dosPrepareNativeUnit, Calculator/dos_run.js) ---

// The stored level of card unit `u` (dos_run.js:28-31).
function jsStatedLevel(g, u) {
  E('putStated')(g._UNITS[u], 'Level', E('Calc_Unit_Level')(g, u),
    'ruling:the stored level is Calc_Unit_Level of the stated experience');
}
// The Damage Taken `damage` of the card on `side` applied to its battle unit 0 (dos_run.js:44-62),
// returning the unsupported reasons.
function jsApplyDamage(g, side, damage) {
  const unsupported = [];
  const idx = 0;
  const bu = g.BATTLE_UNIT[idx];
  if (damage >= bu.Cur_Figures * bu.hits - bu.front_figure_damage) {
    const reason = `${side === 'a' ? 'Attacker' : 'Defender'}: Damage Taken ${damage} `
      + 'leaves no figure standing';
    unsupported.push(reason);
    return unsupported;
  }
  const damage_types = [0, 0, 0];
  damage_types[E('DMG_REGULAR')] = damage;
  E('BU_ApplyDamage')(g, idx, damage_types);
  if (E('dosBattleDamage')(bu) !== damage) {
    throw new Error(`dosPrepareNativeUnit: BU_ApplyDamage left side ${side}'s record holding `
      + `${E('dosBattleDamage')(bu)} damage, and its card states ${damage}.`);
  }
  return unsupported;
}

// Both runs halted: alike, a branch not ported or a support gap with the same message, and any
// other halt as a halt of the module's.
function compareHalts(at, jsError, nativeError) {
  assert(jsError && nativeError, `${at} halts in both or neither (${jsError && jsError.message} / `
    + `${nativeError && nativeError.message})`);
  const branch = /^Engine port: (.*) is not ported\./.exec(jsError.message);
  if (branch) {
    assertEqual(nativeError.message, jsError.message, `${at} halts on the same branch`);
    routineCoverage.notPorted.add(branch[1]);
  } else if (jsError.combatSupportGap) {
    assert(nativeError.combatSupportGap, `${at} halts on a support gap in both`);
    assertEqual(nativeError.message, jsError.message, `${at} halts on the same support gap`);
  } else {
    assert(/^(Native halt: |put: )/.test(nativeError.message) && !nativeError.combatSupportGap,
      `${at} halts in the module: ${nativeError.message}`);
  }
}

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
        const [, key, field, index, stated] = step;
        // A value stated as a function is read from the JavaScript state before the store.
        const value = typeof stated === 'function' ? stated(g) : stated;
        const [, family, instance] = /^(\w+)\[(\d+)\]$/.exec(key);
        const code = FIELDS.findIndex(entry => entry.family === family && entry.name === field);
        const poked = attempt(() => Number(call('native_probe_poke',
          [FAMILIES.indexOf(family) + 1, Number(instance), code, index === undefined ? -1 : index,
            BigInt(value)])));
        if (poked.error) throw new Error(`${at}: step ${n} pokes ${key}.${field}: ${poked.error}`);
        const after = poked.value;
        assertEqual(after, value, `${at}: step ${n} pokes ${key}.${field} with a value it holds`);
        const record = records.get(key);
        if (!record) throw new Error(`${at}: step ${n}: the JavaScript state has no ${key}`);
        if (index === undefined) record[field] = value;
        else record[field][index] = value;
        continue;
      }
      const [, name, ...stated] = step;
      const [js, native] = ROUTINES[name];
      // An argument stated as a function is read from the JavaScript state before the step.
      const args = stated.map(arg => (typeof arg === 'function' ? arg(g) : arg));
      const jsRun = attempt(() => js(g, ...args));
      const nativeRun = attempt(() => (typeof native === 'function' ? native(...args)
        : call(native, args)));
      if (jsRun.error || nativeRun.error) {
        compareHalts(`${at}: step ${n} (${name})`, jsRun.error, nativeRun.error);
        const pair = `${name}: ${jsRun.error.message.replace(/\d+/g, 'N')} / `
          + `${nativeRun.error.message.replace(/\d+/g, 'N')}`;
        routineCoverage.halts.set(pair, (routineCoverage.halts.get(pair) || 0) + 1);
        halts = true;
        break;
      }
      assertEqual(nativeRun.value, jsRun.value, `${at}: step ${n} (${name}) returns alike`);
      if (name === 'Apply_Chaos_Channels') routineCoverage.chaos.add(jsRun.value);
      if (name === 'Calc_Unit_Level') routineCoverage.levels.add(jsRun.value);
      if (jsRun.value !== undefined && !['Apply_Chaos_Channels', 'Calc_Unit_Level'].includes(name)) {
        if (!routineCoverage.returns.has(name)) routineCoverage.returns.set(name, new Set());
        routineCoverage.returns.get(name).add(jsRun.value);
      }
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

// The runs `runs` (each `[label, steps]`, or a function of the JavaScript translation returning
// them) on the card `state`'s side `side`, each from the side's translated state in both,
// labelled `at`.
function sweepFrom(at, state, side, runs) {
  const context = createContext(state.a, state.b, state.globals);
  const js = translate(state[side], side, context);
  const { g } = js;
  const nat = nativeTranslate(state[side], side, context);
  const { keys } = jsIdentities(g);
  const snapshot = [...keys.keys()].map(record => [record,
    JSON.parse(JSON.stringify(fields(record)))]);
  for (const [label, steps] of typeof runs === 'function' ? runs(js) : runs) {
    for (const [record, saved] of snapshot) {
      for (const [name, value] of Object.entries(saved)) {
        if (Array.isArray(value)) value.forEach((item, i) => { record[name][i] = item; });
        else record[name] = value;
      }
    }
    delete g.preparationEntry;
    restoreInput(nat.bytes);
    call('native_probe_translate', [0]);
    compareRoutines(`${at} (${label})`, g, steps);
  }
}

// Each base's sweeps, each run from the base's translated state.
function runSweeps() {
  for (const [index, { state, side }] of bases.entries()) {
    const at = `sweep ${state.a.identity.templateId ?? 'custom'} vs `
      + `${state.b.identity.templateId ?? 'custom'} side ${side}`;
    const u = CARD_UNIT[side];
    sweepFrom(at, state, side, js => sweepRuns(u, js.g._UNITS[u].Hero_Slot >= 0,
      index < RANGED_BASES));
  }
}

// --- The combat start's sweeps ---
//
// Runs from a supported side's translated state: the preparation's steps (`level`, FUN_6B110 with
// the translation's arguments or others, `damage`) with stores before or between them, and the
// combat-start routines and the shared routines called on their own after the combat start.
function combatRuns(js) {
  const { g, args, side } = js;
  const u = CARD_UNIT[side];
  const D = 'DGROUP[0]';
  const bu = 'BATTLE_UNIT[0]';
  const unit = `_UNITS[${u}]`;
  const list = args.list.length ? args.list[0] : 0;
  const start = (L = args.L, S = args.S, count = args.list.length) => ['call', 'FUN_6B110', L, S,
    list, count, args.square.wx, args.square.wy, args.square.wp];
  const level = ['call', 'level', u];
  const damage = value => ['call', 'damage', side, value];
  const remaining = h => h.BATTLE_UNIT[0].Cur_Figures * h.BATTLE_UNIT[0].hits
    - h.BATTLE_UNIT[0].front_figure_damage;
  const ce = (slot, value = 1) => poke('combat_enchantments[0]', 'CE', value, slot);
  const city = g._CITIES.length > 0;
  const node = g.nodes.length > 0;
  const hero = g._UNITS[u].Hero_Slot >= 0;
  const runs = [];
  const run = (label, steps) => runs.push([label, steps]);
  const prepared = (label, pre = [], after = []) => run(label, [...pre, level, start(),
    ...after, ['call', 'nativeUnit']]);
  prepared('the combat start', [], [damage(js.clickDamage[side])]);
  // Damage Taken at its edges, and past the damage kind's ceiling on a unit of more hits.
  for (const [name, value] of [['0', () => 0], ['1', () => 1],
    ['remaining - 1', h => remaining(h) - 1], ['remaining', remaining],
    ['remaining + 7', h => remaining(h) + 7]]) {
    prepared(`Damage Taken ${name}`, [], [damage(value)]);
  }
  for (const value of [199, 200, 201, 250]) {
    prepared(`Damage Taken ${value}, 60 hits a figure`, [], [poke(bu, 'hits', 60),
      damage(value)]);
  }
  prepared('Damage Taken on no hits', [], [poke(bu, 'hits', 0), damage(1)]);
  // Eternal Night of each player, of a third player, and seven players.
  for (const player of [0, 1]) {
    prepared(`Eternal Night of player ${player}`, [poke(`players[${player}]`, 'Globals', 1,
      E('OE_ETERNAL_NIGHT'))]);
  }
  prepared('Eternal Night of a third player', [poke('players[2]', 'Globals', 1,
    E('OE_ETERNAL_NIGHT')), poke(D, 'num_players', 3)]);
  prepared('seven players', [poke(D, 'num_players', 7)]);
  // The square's grid word, through every classifier's residues.
  for (const word of [0, 1, 0xA1, 0xA2, 0xA3, 0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xAB,
    0xAC, 0xAE, 0xB1, 0xB3, 0xB4, 0xB5, 0xB7, 0xB9, 0xC5, 0xE9, 0x103, 0x113, 0x124, 0x1C4,
    0x1D4, 0x1D9, 0x25A, 0x25B, 0x2FA + 0xA8, 0xFFFF]) {
    prepared(`grid word ${word}`, [poke('grid[0]', 'square', word)]);
  }
  prepared('g_709C 1', [poke(D, 'g_709C', 1)]);
  if (node) {
    prepared('the node on the combat square', [poke('nodes[0]', 'unknown_00', args.square.wx),
      poke('nodes[0]', 'unknown_01', args.square.wy)]);
    prepared('the node on another layer', [poke('nodes[0]', 'wp', 1)]);
  }
  if (city) {
    prepared('city byte +0x14 0', [poke('_CITIES[0]', 'unknown_14', 0)]);
    prepared('the city elsewhere', [poke('_CITIES[0]', 'wx', 3)]);
    prepared('a city record past the stated', [poke(D, 'num_cities', 2)]);
    prepared('g_9286 1', [poke(D, 'g_9286', 1)]);
    run('strategic defender 5', [level, start(args.L, 5)]);
    run('FUN_9E8C0 with d 1', [level, start(), ['call', 'FUN_9E8C0', args.square.wx,
      args.square.wy, args.square.wp, 1]]);
  }
  // The loader's arguments: no attacker, no defender, and both sides one player's.
  run('attacker -1', [level, start(-1, args.S, 0)]);
  run('defender -1', [level, start(args.L, -1)]);
  run('both -1', [level, start(-1, -1, 0)]);
  run('both player 0, g_C43E -1', [poke(D, 'g_C43E', -1), level, start(0, 0, 0)]);
  run('both player 1', [level, start(1, 1, 0)]);
  // The provider scan and Calc_Battlefield_Bonuses' city structure.
  for (const structure of [0, 1]) {
    for (const [label, pokes] of [['', []],
      ['Holy Bonus 3', [poke(bu, 'Attribs_2', E('BU_ATTRIBS2_HOLY_BONUS')),
        poke(bu, 'Spec_Att_Attrib', 3)]],
      ['Resistance to All 2', [poke(bu, 'Attribs_2', E('BU_ATTRIBS2_RESIST_ALL')),
        poke(bu, 'Spec_Att_Attrib', 2)]],
      ['both, -1', [poke(bu, 'Attribs_2', E('BU_ATTRIBS2_HOLY_BONUS | BU_ATTRIBS2_RESIST_ALL')),
        poke(bu, 'Spec_Att_Attrib', -1)]],
      ['not active', [poke(bu, 'status', 1)]],
      ['controller 4', [poke(bu, 'controller_idx', 4)]]]) {
      run(`Calc_Battlefield_Bonuses ${structure} ${label}`, [level, start(), ...pokes,
        ['call', 'Calc_Battlefield_Bonuses', structure]]);
    }
  }
  if (hero) {
    for (const abilities of ['HA_PRAYERMASTER', 'HA_SUPER_PRAYERMASTER', 'HA_LEADERSHIP',
      'HA_SUPER_LEADERSHIP', 'HA_PRAYERMASTER | HA_SUPER_PRAYERMASTER',
      'HA_LEADERSHIP | HA_SUPER_LEADERSHIP', 'HA_PRAYERMASTER | HA_LEADERSHIP']) {
      for (const xp of [0, 120, 1000]) {
        prepared(`${abilities}, XP ${xp}`, [poke('s_HERO[0]', 'abilities', E(abilities)),
          poke(unit, 'XP', xp)]);
      }
    }
  }
  // The preparation pass's branches, reached by stores after the combat start.
  const pass = (label, pokes) => run(`FUN_6C5C7: ${label}`, [level, start(), ...pokes,
    ['call', 'FUN_6C5C7']]);
  for (const slot of [0x08, 0x09, 0x10, 0x11, 0x12, 0x13, 0x18, 0x19, 0x1A, 0x1B]) {
    pass(`CE ${slot}`, [ce(slot)]);
  }
  pass('Web_HP 1', [poke(bu, 'Web_HP', 1)]);
  pass('Web_HP -1', [poke(bu, 'Web_HP', -1)]);
  pass('Black Sleep', [poke(bu, 'Combat_Effects', E('BUE_BLACK_SLEEP'))]);
  pass('Confusion', [poke(bu, 'Combat_Effects', 0x02)]);
  pass('not active', [poke(bu, 'status', 2)]);
  pass('g_C582 past the battle units', [poke(D, 'g_C582', 36)]);
  const wound = ['call', 'BU_ApplyDamage', 0, h => Math.min(h.BATTLE_UNIT[0].hits + 1,
    remaining(h) - 1), 0, 0];
  for (const [label, pokes] of [['battle', [poke(bu, 'enchantments', E('UE_REGENERATION'))]],
    ['item', [poke(bu, 'item_enchantments', E('UE_REGENERATION'))]],
    ['unit', [poke(unit, 'enchantments', E('UE_REGENERATION'))]],
    ['ability', [poke(bu, 'Abilities', E('UA_REGENERATION'))]]]) {
    pass(`Regeneration (${label}), unwounded`, pokes);
    pass(`Regeneration (${label}), wounded`, [wound, ...pokes]);
  }
  pass('Regeneration, undeath damage', [['call', 'BU_ApplyDamage', 0, 0, 1, 0],
    poke(bu, 'Abilities', E('UA_REGENERATION'))]);
  // The end-of-combat test and the non-input turn.
  const other = h => (h.BATTLE_UNIT[0].controller_idx === h.DGROUP._combat_attacker_player
    ? h.DGROUP._combat_defender_player : h.DGROUP._combat_attacker_player);
  for (const [label, pokes] of [['', []], ['confused', [poke(bu, 'Confusion_State', 2)]],
    ['not active', [poke(bu, 'status', 1)]], ['controller 4', [poke(bu, 'controller_idx', 4)]],
    ['two units', [poke(D, '_combat_total_unit_count', 2), poke('BATTLE_UNIT[1]', 'status', 0),
      poke('BATTLE_UNIT[1]', 'controller_idx', other)]],
    ['two units, both confused', [poke(D, '_combat_total_unit_count', 2),
      poke('BATTLE_UNIT[1]', 'status', 0), poke('BATTLE_UNIT[1]', 'controller_idx', other),
      poke('BATTLE_UNIT[1]', 'Confusion_State', 2), poke(bu, 'Confusion_State', 2)]]]) {
    for (const [words, wordPokes] of [['', []], ['g_C51C 51', [poke(D, 'g_C51C', 51)]],
      ['g_C434 5', [poke(D, 'g_C434', 5)]], ['g_C408 1', [poke(D, 'g_C408', 1)]],
      ['g_C51C 0', [poke(D, 'g_C51C', 0), poke(D, 'g_C408', 0)]],
      ['g_C51C 2', [poke(D, 'g_C51C', 2), poke(D, 'g_C408', 0)]]]) {
      run(`FUN_7B750 ${label} ${words}`, [level, start(), ...pokes, ...wordPokes,
        ['call', 'FUN_7B750'], ['call', 'FUN_7464F', 0], ['call', 'FUN_7464F', 1]]);
    }
  }
  run('FUN_D89F0 off the combat square', [level, start(), ['call', 'FUN_D89F0', 3, 3, 0]]);
  // The shared routines on the battle record.
  const shared = (label, steps) => run(label, [level, start(), ...steps]);
  // Four figures of 5 hits, whatever the unit's own.
  const four = [poke(bu, 'Max_Figures', 4), poke(bu, 'Cur_Figures', 4), poke(bu, 'hits', 5)];
  for (const temp of [0, 1]) {
    for (const healing of [0, 1, 2, 5, 100]) {
      shared(`heal ${healing}, temp_hits ${temp}, unwounded`,
        [['call', 'Battle_Unit_Heal', 0, healing, temp]]);
      shared(`heal ${healing}, temp_hits ${temp}, wounded`,
        [wound, ['call', 'Battle_Unit_Heal', 0, healing, temp]]);
      shared(`heal ${healing}, temp_hits ${temp}, undeath`, [['call', 'BU_ApplyDamage', 0, 1, 2,
        0], ['call', 'Battle_Unit_Heal', 0, healing, temp]]);
      for (const lost of [6, 11, 14]) {
        shared(`heal ${healing}, temp_hits ${temp}, ${lost} of four figures' 20`, [...four,
          ['call', 'BU_ApplyDamage', 0, lost, 0, 0],
          ['call', 'Battle_Unit_Heal', 0, healing, temp]]);
      }
    }
  }
  shared('heal -1', [['call', 'Battle_Unit_Heal', 0, -1, 0]]);
  shared('heal, no figures', [poke(bu, 'Max_Figures', 0), ['call', 'Battle_Unit_Heal', 0, 1, 0]]);
  shared('heal a figure of no hits', [...four, ['call', 'BU_ApplyDamage', 0, 6, 0, 0],
    poke(bu, 'hits', 0), ['call', 'Battle_Unit_Heal', 0, 100, 0]]);
  shared('heal past the record words', [poke(bu, 'Extra_Hits', 0x7FFFFFF0),
    ['call', 'Battle_Unit_Heal', 0, 1, 1]]);
  for (const [label, kinds] of [['nothing', [0, 0, 0]], ['1 regular', [1, 0, 0]],
    ['1 of each', [1, 1, 1]], ['-5 regular', [-5, 0, 0]], ['250 regular', [250, 0, 0]],
    ['300 irreversible', [0, 0, 300]],
    ['a figure', [h => h.BATTLE_UNIT[0].hits, 0, 0]],
    ['all but 1', [h => remaining(h) - 1, 0, 0]], ['all', [remaining, 0, 0]]]) {
    shared(`BU_ApplyDamage ${label}`, [['call', 'BU_ApplyDamage', 0, ...kinds]]);
    shared(`BU_ApplyDamage ${label}, twice`, [['call', 'BU_ApplyDamage', 0, ...kinds],
      ['call', 'BU_ApplyDamage', 0, ...kinds]]);
  }
  shared('BU_ApplyDamage 250 regular, eight figures of 60', [poke(bu, 'Max_Figures', 8),
    poke(bu, 'Cur_Figures', 8), poke(bu, 'hits', 60), ['call', 'BU_ApplyDamage', 0, 250, 0, 0]]);
  prepared('Damage Taken 250, eight figures of 60', [], [poke(bu, 'Max_Figures', 8),
    poke(bu, 'Cur_Figures', 8), poke(bu, 'hits', 60), damage(250)]);
  shared('BU_ApplyDamage, not active', [poke(bu, 'status', 1),
    ['call', 'BU_ApplyDamage', 0, 3, 0, 0]]);
  shared('BU_ApplyDamage, no hits', [poke(bu, 'hits', 0), ['call', 'BU_ApplyDamage', 0, 3, 0, 0]]);
  shared('BU_ApplyDamage, battle unit 40', [['call', 'BU_ApplyDamage', 40, 3, 0, 0]]);
  return runs;
}

// The sides the combat sweeps start from: the first supported side of each kind of globals (a
// city or not, a node or not) and card (a hero or not, its side and the strategic defender).
const combatBases = [];
const combatKinds = new Set();
function considerCombatBase(state, side, g) {
  const kind = JSON.stringify([g._CITIES.length, g.nodes.length,
    g._UNITS[CARD_UNIT[side]].Hero_Slot >= 0, side, state.globals.strategicDefender]);
  if (combatKinds.has(kind)) return;
  combatKinds.add(kind);
  combatBases.push({ state: JSON.parse(JSON.stringify(state)), side });
}
function runCombatSweeps() {
  for (const { state, side } of combatBases) {
    const at = `combat sweep ${state.a.identity.templateId ?? 'custom'} vs `
      + `${state.b.identity.templateId ?? 'custom'} side ${side}`;
    sweepFrom(at, state, side, combatRuns);
  }
}

// --- The combat casts' sweeps ---
//
// Runs from a supported side's translated state, after its stated level and combat start: each
// combat request of the 1.31 control table and each combat-enchantment global, on the card's side
// and on the other, alone, twice, and after stores that reach the screen's refusals, the
// resistance check's refusal and the rebuilds' saved-movement arms; the target screen and the
// resolver called on their own for every stated SPELLDAT record, which reaches the class bodies
// and arms the support table keeps unreachable.
const TABLE = E("DOS_SUPPORT_TABLES['mom_1.31']");
const SPELL_DATA = E('DOS_SPELL_DATA_131');
const isOverland = spell => SPELL_DATA[spell].eligibility >= 0
  && SPELL_DATA[spell].eligibility !== E('DOS_ELIGIBILITY_NO_BOOK');
const COMBAT_REQUESTS = Object.entries(TABLE.requests).filter(([, r]) => !isOverland(r.spell));
const COMBAT_GLOBALS = Object.entries(TABLE.globalRequests)
  .filter(([, r]) => !isOverland(r.spell));
const OVERLAND_REQUESTS = Object.entries(TABLE.requests).filter(([, r]) => isOverland(r.spell));
function castRuns(js) {
  const { g, args, side } = js;
  const other = side === 'a' ? 'b' : 'a';
  const u = CARD_UNIT[side];
  const D = 'DGROUP[0]';
  const bu = 'BATTLE_UNIT[0]';
  const unit = `_UNITS[${u}]`;
  const hero = g._UNITS[u].Hero_Slot >= 0;
  const list = args.list.length ? args.list[0] : 0;
  const prefix = [['call', 'level', u], ['call', 'FUN_6B110', args.L, args.S, list,
    args.list.length, args.square.wx, args.square.wy, args.square.wp]];
  const runs = [];
  const run = (label, steps) => runs.push([label, [...prefix, ...steps, ['call', 'nativeUnit']]]);
  const request = (r, { spell, beneficial, draw = -1, destroyedWeb = false }, target,
    { caster = -1 } = {}) => ['call', 'request', r, spell, target, !!beneficial, caster, draw,
    destroyedWeb, side];
  for (const [key, entry] of COMBAT_REQUESTS) {
    const once = request(0, entry, side);
    run(`${key}`, [once]);
    run(`${key} on the other side`, [request(0, entry, other)]);
    run(`${key} twice`, [once, request(1, entry, side)]);
    if (entry.spell === E('SPELL_WEB')) {
      const intact = { ...entry, destroyedWeb: false };
      run(`${key} without its destroyed web`, [request(0, intact, side)]);
      run(`${key} without its destroyed web, twice`, [request(0, intact, side),
        request(1, intact, side)]);
    }
    for (const [label, pokes] of [
      ['Illusion immunity', [poke(bu, 'Attribs_1', E('USA_IMMUNITY_ILLUSION'))]],
      ['Death immunity', [poke(bu, 'Attribs_1', E('USA_IMMUNITY_DEATH'))]],
      ['Magic Immunity', [poke(bu, 'Attribs_1', E('USA_IMMUNITY_MAGIC'))]],
      ['Non-Corporeal', [poke(bu, 'Abilities', E('UA_NONCORPOREAL'))]],
      ['resistance 7', [poke(bu, 'resist', 7)]], ['resistance 8', [poke(bu, 'resist', 8)]],
      ['resistance 11', [poke(bu, 'resist', 11)]], ['resistance 30', [poke(bu, 'resist', 30)]],
      ['Righteousness', [poke(unit, 'enchantments', E('UE_RIGHTEOUSNESS'))]],
      ['battle Righteousness, Bless, Resist Magic, Elemental Armor', [poke(bu, 'enchantments',
        E('UE_RIGHTEOUSNESS | UE_BLESS | UE_RESIST_MAGIC | UE_ELEMENTAL_ARMOR'))]],
      ['item Resist Elements', [poke(bu, 'item_enchantments', E('UE_RESIST_ELEMENTS'))]],
      ['every effect', [poke(bu, 'Combat_Effects', 0xFFFF)]],
      ['the effect high bit', [poke(bu, 'Combat_Effects', 0x8000)]],
      ['Web_HP 3', [poke(bu, 'Web_HP', 3)]],
      ['every enchantment', [poke(bu, 'enchantments', 0xFFFFFFFF)]],
      ['a Fantastic race', [poke(bu, 'race', E('rt_Chaos'))]],
      ['movement 3', [poke(bu, 'movement_points', 3)]],
      ['controller 1 - owner', [poke(bu, 'controller_idx', 1 - u)]],
      ['not active', [poke(bu, 'status', 1)]],
      ['two units', [poke(D, '_combat_total_unit_count', 2), poke('BATTLE_UNIT[1]', 'status', 0),
        poke('BATTLE_UNIT[1]', 'unit_idx', 1 - u)]],
      ...(hero ? [['Charmed', [poke('s_HERO[0]', 'abilities', E('HA_CHARMED'))]]] : [])]) {
      run(`${key}, ${label}`, [...pokes, once]);
    }
  }
  for (const [key, entry] of COMBAT_GLOBALS) {
    for (const caster of [0, 1]) {
      run(`${key} by player ${caster}`, [request(0, entry, null, { caster })]);
      run(`${key} by player ${caster}, two units`, [poke(D, '_combat_total_unit_count', 2),
        poke('BATTLE_UNIT[1]', 'status', 0), poke('BATTLE_UNIT[1]', 'unit_idx', 1 - u),
        request(0, entry, null, { caster })]);
      run(`${key} by player ${caster}, movement 3`, [poke(bu, 'movement_points', 3),
        request(0, entry, null, { caster })]);
    }
    run(`${key} on a unit`, [request(0, { ...entry, beneficial: true }, side)]);
  }
  run('a curse as a global', [request(0, TABLE.requests.weakness, null, { caster: 0 })]);
  for (const spell of Object.keys(SPELL_DATA).map(Number)) {
    for (const player of [0, 1]) {
      run(`screen ${spell}, player ${player}`, [['call', 'screen', spell, 0, player]]);
      run(`resolve ${spell}, player ${player}`, [['call', 'resolve', spell, 0,
        E('DOS_CASTER_WIZARD_BASE') + player, 1]]);
    }
  }
  run('screen on no square', [['call', 'screen', E('SPELL_HASTE_131'), -1, 0]]);
  run('resolve by a battle unit', [['call', 'resolve', E('SPELL_HASTE_131'), 0, 0x13, -1]]);
  for (const draw of [-1, 0, 4]) {
    run(`Warp Creature draw ${draw}`, [['call', 'resolve', E('SPELL_WARP_CREATURE'), 0,
      E('DOS_CASTER_WIZARD_BASE'), draw]]);
  }
  return runs;
}
// The sides the cast sweeps start from: each combat sweep's side, and the first supported side of
// each kind of unit the screen and the resistance check branch on that the combat sweeps' sides
// lack.
const castBases = [];
const castKinds = new Set();
function considerCastBase(state, side, g) {
  const bu = g.BATTLE_UNIT[0];
  const kind = JSON.stringify([bu.Attribs_1 & E('USA_IMMUNITY_ILLUSION | USA_IMMUNITY_DEATH'
    + ' | USA_IMMUNITY_MAGIC'), !!(bu.Abilities & E('UA_NONCORPOREAL')),
    bu.race >= E('RACE_FIRST_FANTASTIC')]);
  if (castKinds.has(kind)) return;
  castKinds.add(kind);
  castBases.push({ state: JSON.parse(JSON.stringify(state)), side });
}
function runCastSweeps() {
  for (const { state, side } of [...combatBases, ...castBases]) {
    const at = `cast sweep ${state.a.identity.templateId ?? 'custom'} vs `
      + `${state.b.identity.templateId ?? 'custom'} side ${side}`;
    sweepFrom(at, state, side, castRuns);
  }
}

// --- The overland casts' sweeps ---
//
// Runs from a supported side's translated state, after its stated level: each overland request of
// the 1.31 control table alone (then the combat start and the NativeUnit), by the other side's
// caster, twice, on an Undead and a Fantastic unit, and with Nature's Wrath held by the other
// player or the caster; the screen's enchantment tests; its unit-type tests on a type that has
// each word's bit; Chaos Channels' draws on types its reroll refuses; Heroism at each level; the
// picker's modes; and, from the first OVERLAND_CAST_BASES sides, OverlandCast_B29D4 on its own for
// every stated SPELLDAT record.
const OVERLAND_CAST_BASES = 4;
function overlandRuns(js, castEvery) {
  const { g, args, side } = js;
  const u = CARD_UNIT[side];
  const unit = `_UNITS[${u}]`;
  const list = args.list.length ? args.list[0] : 0;
  const level = ['call', 'level', u];
  const tail = [['call', 'FUN_6B110', args.L, args.S, list, args.list.length, args.square.wx,
    args.square.wy, args.square.wp], ['call', 'nativeUnit']];
  const runs = [];
  const run = (label, steps) => runs.push([label, [level, ...steps]]);
  const overland = (r, { spell, beneficial, draw = -1 }) => ['call', 'overland', r, spell, side,
    !!beneficial, draw];
  const cast = (spell, { player = u, draw = -1 } = {}) => ['call', 'overlandCast', spell, u,
    player, draw];
  const R = TABLE.requests;
  const type = (label, test) => {
    const found = g.unit_types.findIndex(test);
    if (found < 0) throw new Error(`overland sweep: no unit type ${label}`);
    return found;
  };
  const fantastic = row => !!(row.Abilities & E('UA_FANTASTIC'));
  const fantasticType = type('Fantastic', fantastic);
  const wrath = player => poke(`players[${player}]`, 'Globals', 1, E('OE_NATURES_WRATH'));
  for (const [key, entry] of OVERLAND_REQUESTS) {
    run(key, [overland(0, entry), ...tail]);
    run(`${key} by the other side`, [overland(0, { ...entry, beneficial: false })]);
    run(`${key} twice`, [overland(0, entry), overland(1, entry), ...tail]);
    run(`${key} on an Undead unit`, [poke(unit, 'mutations', E('UM_UNDEAD')), overland(0, entry),
      ...tail]);
    run(`${key} on a Fantastic unit`, [poke(unit, 'type', fantasticType), overland(0, entry)]);
    run(`${key}, Nature's Wrath of the other player`, [wrath(1 - u), overland(0, entry)]);
    run(`${key}, Nature's Wrath of the caster`, [wrath(u), overland(0, entry)]);
  }
  run("Nature's Wrath, seven players", [wrath(1 - u), poke('DGROUP[0]', 'num_players', 7),
    overland(0, R.stoneSkin)]);
  for (const [label, enchantment, entry] of [['Stone Skin on Iron Skin', 'UE_IRON_SKIN', R.stoneSkin],
    ['Resist Elements on Elemental Armor', 'UE_ELEMENTAL_ARMOR', R.resistElements],
    ['Resist Magic on Wraith Form', 'UE_WRAITH_FORM', R.resistMagic],
    ['Iron Skin on Stone Skin', 'UE_STONE_SKIN', R.ironSkin]]) {
    run(label, [poke(unit, 'enchantments', E(enchantment)), overland(0, entry), ...tail]);
  }
  for (const [spell, field, bit] of E('F404_SCREEN_TYPE_TESTS')) {
    const t = type(`with ${field} bit ${bit}`, row => row[field] & bit);
    run(`record ${spell} on type ${t}`, [poke(unit, 'type', t), cast(spell)]);
  }
  for (const xp of [0, 20, 60, 120, 450, 1000]) {
    run(`Heroism, XP ${xp}`, [poke(unit, 'XP', xp), overland(0, R.heroism), ...tail]);
    run(`Heroism, XP ${xp}, Warlord, Crusade`, [poke(unit, 'XP', xp),
      poke(`players[${u}]`, 'warlord', 1), poke(`players[${u}]`, 'Globals', 1, E('OE_CRUSADE')),
      overland(0, R.heroism), ...tail]);
  }
  run('Black Channels on a Fantastic Undead unit', [poke(unit, 'type', fantasticType),
    poke(unit, 'mutations', E('UM_UNDEAD')), overland(0, R.blackChannels)]);
  const chaos = ['ccFlight', 'ccFireBreath', 'ccDefense'].map(key => R[key]);
  const MAX = E('MOM131_CHAOS_BREATH_RANGED_MAX');
  for (const [label, test] of [['flying', row => row.Move_Flags & E('MV_FLYING')],
    ['sailing', row => (row.Move_Flags & E('MV_SAILING')) && !(row.Move_Flags & E('MV_FLYING'))],
    ['strong ranged', row => row.Ranged > MAX],
    ['a missile', row => row.Ranged <= MAX && row.ranged_type !== E('RAT_NONE')
      && row.ranged_type !== E('RAT_THROWN')]]) {
    const t = type(label, row => !fantastic(row) && test(row));
    for (const entry of chaos) {
      run(`Chaos Channels ${entry.draw} on a ${label} type ${t}`, [poke(unit, 'type', t),
        overland(0, entry), ...tail]);
    }
  }
  for (const first of chaos) {
    for (const second of chaos) {
      run(`Chaos Channels ${first.draw}, then ${second.draw}`, [overland(0, first),
        overland(1, second)]);
    }
  }
  for (const draw of [-1, 0, 4]) {
    run(`Chaos Channels draw ${draw}`, [cast(E('SPELL_CHAOS_CHANNELS'), { draw })]);
  }
  for (const mode of [0, 1]) {
    for (const player of [u, 1 - u]) {
      run(`picker mode ${mode}, player ${player}`, [['call', 'picker', mode, u, player]]);
    }
  }
  if (castEvery) {
    for (const spell of Object.keys(SPELL_DATA).map(Number)) {
      run(`overland cast ${spell}`, [cast(spell, { draw: 1 })]);
    }
  }
  return runs;
}
function runOverlandSweeps() {
  for (const [index, { state, side }] of combatBases.entries()) {
    const at = `overland sweep ${state.a.identity.templateId ?? 'custom'} vs `
      + `${state.b.identity.templateId ?? 'custom'} side ${side}`;
    sweepFrom(at, state, side, js => overlandRuns(js, index < OVERLAND_CAST_BASES));
  }
}

// --- The whole preparation, both ways ---

// The preparation of the card `state`'s side `side` in both, traced: the JavaScript translation
// and dosPrepareNativeUnit (Calculator/dos_run.js) against dosNativePreparation. Both halt alike,
// or both leave identical records, unsupported reasons, request outcomes and logs; a supported
// unit's kept records agree, and its NativeUnit, as the module fills it, is the bytes
// dosNativeUnitPack packs from the JavaScript prepared unit and from the module's decoded one.
// Returns both prepared units where the unit is supported.
function comparePreparation(at, state, side, context) {
  portTraceBegin(true);
  let js;
  let jsRun;
  let jsLog;
  try {
    js = translate(state[side], side, context);
    if (js.supported) jsRun = attempt(() => E('dosPrepareNativeUnit')(js));
    jsLog = portTraceLog();
  } finally {
    portTraceBegin(false);
  }
  if (!js.supported) return null;
  const nativeRun = attempt(() => native(state[side], side, context,
    { trace: true, engineState: true }));
  coverage.preparations += 1;
  if (jsRun.error || nativeRun.error) {
    compareHalts(`${at}: the preparation`, jsRun.error, nativeRun.error);
    coverage.preparationHalts += 1;
    const message = jsRun.error.message.replace(/\d+/g, 'N').slice(0, 160);
    preparationHalts.set(message, (preparationHalts.get(message) || 0) + 1);
    return null;
  }
  const nat = nativeRun.value;
  const run = jsRun.value;
  same(nat.unsupported, run.unsupported, `${at}: the preparation's unsupported reasons`);
  assertEqual(nat.supported, !run.unsupported.length, `${at}: supported in both`);
  if (run.unsupported.length) coverage.preparationUnsupported += 1;
  same(nat.requests, run.requests, `${at}: the request outcomes`);
  for (const outcome of run.requests) noteOutcome(outcome);
  compareRecords(`${at} after the preparation`, js.g, nat.state);
  const { keys } = jsIdentities(js.g);
  const jsEntries = jsLog.map(entry => {
    const key = keys.get(entry.record);
    if (!key) throw new Error(`${at}: a logged store's record has no identity (${entry.site})`);
    return { ...entry, record: key };
  });
  same(nat.log, jsEntries, `${at}: the preparation's write log`);
  coverage.preparationEntries += jsEntries.length;
  for (const entry of jsEntries) routineCoverage.sites.add(entry.site);
  considerCombatBase(state, side, js.g);
  considerCastBase(state, side, js.g);
  if (run.unsupported.length) return null;
  // The kept records and the NativeUnit.
  const jsPrepared = jsPreparedUnit(js.g, context, run.requests);
  for (const name of ['battle', 'unit', 'row']) {
    same(fields(nat[name]), fields(jsPrepared[name]), `${at}: the prepared unit's ${name}`);
  }
  same([fields(nat.entry.battle), fields(nat.entry.unit)],
    [fields(jsPrepared.entry.battle), fields(jsPrepared.entry.unit)],
    `${at}: the prepared unit's snapshot`);
  same(Object.keys(nat.g), Object.keys(jsPrepared.g), `${at}: the kept engine-state parts`);
  for (const [part, value] of Object.entries(jsPrepared.g)) {
    const shape = v => (v && v.__layout ? fields(v) : Array.isArray(v) ? v.map(shape) : v);
    same(shape(nat.g[part]), shape(value), `${at}: the kept part ${part}`);
  }
  const bytes = hexBytes(nat.nativeUnit);
  assertEqual(bytes, hexBytes(E('dosNativeUnitPack')(jsPrepared)),
    `${at}: the NativeUnit is the JavaScript prepared unit's`);
  assertEqual(bytes, hexBytes(E('dosNativeUnitPack')(nat)),
    `${at}: the NativeUnit is the module's decoded prepared unit's`);
  coverage.nativeUnits += 1;
  // The prepared unit the page and tools read (dosPrepareUnit): the module's records, outcomes,
  // log and NativeUnit, and the hover chains the JavaScript log reads back as by identity.
  const page = E('dosPrepareUnit')(state[side], side, context, { trace: true });
  assertEqual(page.supported, true, `${at}: dosPrepareUnit prepares the unit`);
  for (const name of ['battle', 'unit', 'row']) {
    same(fields(page[name]), fields(nat[name]), `${at}: dosPrepareUnit's ${name}`);
  }
  same(page.requests, nat.requests, `${at}: dosPrepareUnit's request outcomes`);
  same(page.log, nat.log, `${at}: dosPrepareUnit's write log`);
  assertEqual(hexBytes(E('dosNativeUnitBytes')(page)), bytes, `${at}: dosPrepareUnit's NativeUnit`);
  same(page.modifierTraces, E('dosStatChains')({ log: jsEntries, traced: true },
    keys.get(js.g.BATTLE_UNIT[0]), jsPrepared.battle, jsPrepared.row),
  `${at}: dosPrepareUnit's hover chains are the JavaScript log's`);
  coverage.pagePreparations += 1;
  return { js: jsPrepared, nat };
}

// The store sites dos_unitcalc.js names, `<routine>@mom131:<address>`, and the addresses of the
// tests Apply_Chaos_Channels refuses a draw at; the store sites of dos_combat.js's routines the
// module ports (COMBAT_ROUTINES), and those of the shared routines on full records, which their
// ports replay (DOS_NATIVE_TRACE_SITES); the sites the target screen refuses a cast at,
// `131:<address>`; and the store sites of dos_overland.js's routines, with the sites its screens
// and the Chaos Channels writer refuse an overland cast at.
const COMBAT_ROUTINES = ['Calc_Battlefield_Bonuses', 'FUN_ED6A5', 'FUN_9E8C0', 'FUN_7A46B',
  'FUN_7AB77', 'FUN_75D93', 'FUN_6D18C', 'FUN_6C5C7', 'FUN_7B750', 'FUN_7464F', 'FUN_ECC94',
  'FUN_ED62B', 'FUN_ED8B7', 'FUN_ED904', 'FUN_ED95D', 'FUN_ED9BC', 'FUN_EDA0F', 'FUN_EDA5A',
  'FUN_D89F0', 'FUN_D8FC8', 'FUN_6B110', 'Battle_Unit_Moves2',
  'F272_3_supplied_class1_producer', 'F325_class14_target_type', 'F322_F323_class13_target_type',
  'A32_class16_target_type', 'F471_screen_class_bodies', 'Combat_Spell_Target_Screen',
  'Spell_Resolve_Prefix', 'F402_Prefix_Tail', 'F402_Resolve_Combat_Enchantment',
  'F250_MT_fragment_notation', 'Spell_Resistance_Modifier', 'A32_apply_class_16_effect',
  'F322_F323_after_successful_class13_common_tail', 'F323_after_successful_black_sleep_store',
  'F471_Resolve_Class5', 'Warp_Creature_Writer', 'Spell_Resolve'];
function declaredSites() {
  const read = file => require('fs').readFileSync(require('path').join(__dirname, '..', '..',
    'Calculator', file), 'utf8');
  const sites = new Set();
  const combat = new Set();
  const refusals = new Set();
  const screenRefusals = new Set();
  const overland = new Set();
  const overlandRefusals = new Set();
  for (const [file, into, routines] of [['dos_unitcalc.js', sites, null],
    ['dos_combat.js', combat, COMBAT_ROUTINES], ['dos_overland.js', overland, null]]) {
    for (const block of read(file).split(/(?=portRoutine\(\s*')/).slice(1)) {
      const routine = /^portRoutine\(\s*'(\w+)'/.exec(block)[1];
      if (routines && !routines.includes(routine)) continue;
      for (const [, address] of block.matchAll(/'(?:\w+@mom131:)?(0x[0-9A-F]+)'/g)) {
        into.add(`${routine}@mom131:${address}`);
      }
      if (into === sites) {
        for (const [, address] of block.matchAll(/'131:(0x[0-9A-F]+)'/g)) {
          refusals.add(Number(address));
        }
      }
      if (routine === 'Combat_Spell_Target_Screen') {
        for (const [, address] of block.matchAll(/'131:(0x[0-9A-F]+)'/g)) {
          screenRefusals.add(`131:${address}`);
        }
      }
    }
  }
  for (const site of E('DOS_NATIVE_TRACE_SITES')) {
    if (/^(Battle_Unit_Heal|BU_ApplyDamage)@/.test(site)) combat.add(site);
  }
  // The overland screens' refusing sites, their test tables' among them, and the Chaos Channels
  // writer's, which the overland cast reports.
  for (const [, address] of read('dos_overland.js').matchAll(/'131:(0x[0-9A-F]+)'/g)) {
    overlandRefusals.add(`131:${address}`);
  }
  for (const address of refusals) {
    overlandRefusals.add(`131:0x${address.toString(16).toUpperCase()}`);
  }
  return { sites, combat, refusals, screenRefusals, overland, overlandRefusals };
}

const coverage = { cases: 0, fixtures: 0, sides: 0, supported: 0, unsupported: 0, entries: 0,
  records: 0, hero: 0, custom: 0, fantastic: 0, city: { absent: 0, none: 0, damaged: 0, intact: 0 },
  enchantments: { wallOfFire: 0, wallOfDarkness: 0, cloudOfShadow: 0, heavenlyLight: 0 },
  node: { none: 0, sorcery: 0, nature: 0, chaos: 0 }, chaosSurge: 0, defender: { a: 0, b: 0 },
  warlord: 0, wizardGlobals: 0, received: 0, damage: 0, requests: {}, routineEntries: 0,
  preparations: 0, preparationHalts: 0, preparationUnsupported: 0, preparationEntries: 0,
  nativeUnits: 0, pagePreparations: 0, pairs: 0 };
const decodedRows = new Set();
const preparationHalts = new Map();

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
  const nat = nativeTranslate(state[side], side, context, { trace: true });
  const at = `${label} side ${side}`;
  coverage.sides += 1;
  assertEqual(nat.supported, js.supported, `${at}: both translations agree on support`);
  if (!js.supported) {
    coverage.unsupported += 1;
    same(nat.unsupported, js.unsupported, `${at}: the same unsupported reasons`);
    return null;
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
  return comparePreparation(at, state, side, context);
}

// Both sides of one card state, and, where both are supported, the request outcomes the pair
// publishes (dosPreparedRequestOutcomes, Calculator/dos_run.js), alike in both.
function compareState(label, state) {
  coverage.cases += 1;
  const [a, b] = ['a', 'b'].map(side => compareSide(label, state, side));
  if (!a || !b) return;
  same(E('dosPreparedRequestOutcomes')(a.nat, b.nat), E('dosPreparedRequestOutcomes')(a.js, b.js),
    `${label}: the pair's published request outcomes`);
  coverage.pairs += 1;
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
    for (const key of E("Object.keys(DOS_SUPPORT_TABLES['mom_1.31'].receivedBonuses)")) {
      for (const value of ['1', '4']) {
        vary(`${key} ${value} on both`, v => {
          v.a.abilities[key] = value;
          v.b.abilities[key] = value;
        });
      }
    }
    for (const held of [false, true]) {
      for (const defender of ['a', 'b']) {
        vary(`Chaos Surge ${held}, defender ${defender}`, v => {
          v.globals.chaosSurgeHeld = held;
          v.globals.strategicDefender = defender;
        });
      }
    }
    for (const key of Object.keys(TABLE.requests)) {
      vary(`${key} on both`, v => {
        v.a.abilities[key] = true;
        v.b.abilities[key] = true;
      });
    }
    for (const [label, list] of [['combat', COMBAT_REQUESTS], ['overland', OVERLAND_REQUESTS],
      ['', Object.entries(TABLE.requests)]]) {
      vary(`every ${label ? `${label} ` : ''}request on both`, v => {
        for (const [key] of list) {
          v.a.abilities[key] = true;
          v.b.abilities[key] = true;
        }
      });
    }
    for (const [key] of COMBAT_GLOBALS) vary(`global ${key}`, v => { v.globals[key] = true; });
    vary('every combat global, defender a', v => {
      for (const [key] of COMBAT_GLOBALS) v.globals[key] = true;
      v.globals.strategicDefender = 'a';
    });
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

// `--quick` compares the corpus alone.
const quick = process.argv.includes('--quick');
const states = runCorpus();
if (!quick) {
  runVariants(states);
  runSweeps();
  runCombatSweeps();
  runCastSweeps();
  runOverlandSweeps();
}
const spellReads = quick ? null : runSpellChecks();
const declared = declaredSites();
const order = E("DOS_REQUEST_ORDER['mom_1.31']");
const requestKeys = [...order.immunities, ...order.buffs, ...order.debuffs];
console.log(JSON.stringify({ ...coverage, requests: Object.keys(coverage.requests).length,
  requestsUncovered: requestKeys.filter(key => !coverage.requests[key]), spellReads,
  preparationHalts: Object.fromEntries(preparationHalts) }));
const hex = site => `0x${site.toString(16).toUpperCase()}`;
const unreached = [...declared.sites].filter(site => !routineCoverage.sites.has(site));
const combatUnreached = [...declared.combat].filter(site => !routineCoverage.sites.has(site));
console.log(JSON.stringify({ routineRuns: routineCoverage.runs,
  halts: Object.fromEntries(routineCoverage.halts),
  bases: bases.length, sites: declared.sites.size,
  sitesReached: declared.sites.size - unreached.length, unreached,
  combatBases: combatBases.length, combatSites: declared.combat.size,
  combatSitesReached: declared.combat.size - combatUnreached.length, combatUnreached,
  overlandSites: declared.overland.size,
  overlandUnreached: [...declared.overland].filter(site => !routineCoverage.sites.has(site)),
  undeclaredSites: [...routineCoverage.sites].filter(site => !declared.sites.has(site)
    && !declared.combat.has(site) && !declared.overland.has(site) && !site.startsWith('stated:')),
  returns: Object.fromEntries([...routineCoverage.returns].map(([name, values]) =>
    [name, [...values].sort()])),
  chaosChannels: [...routineCoverage.chaos].map(hex),
  chaosRefusalsUnreached: [...declared.refusals].filter(site => !routineCoverage.chaos.has(site))
    .map(hex),
  levels: [...routineCoverage.levels].sort((p, q) => p - q),
  notPorted: [...routineCoverage.notPorted],
  outcomes: Object.fromEntries([...routineCoverage.outcomes].sort()),
  screenRefusalsUnreached: [...declared.screenRefusals].filter(site =>
    ![...routineCoverage.outcomes.keys()].some(label => label.endsWith(` ${site}`))),
  overlandRefusalsUnreached: [...declared.overlandRefusals].filter(site =>
    ![...routineCoverage.outcomes.keys()].some(label => /^\d+ overland /.test(label)
      && label.endsWith(` ${site}`))) }));
console.log(`f688_translation: ${assertionTotal()} assertions passed`);
