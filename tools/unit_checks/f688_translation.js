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

const coverage = { cases: 0, fixtures: 0, sides: 0, supported: 0, unsupported: 0, entries: 0,
  records: 0, hero: 0, custom: 0, fantastic: 0, city: { absent: 0, none: 0, damaged: 0, intact: 0 },
  enchantments: { wallOfFire: 0, wallOfDarkness: 0, cloudOfShadow: 0, heavenlyLight: 0 },
  node: { none: 0, sorcery: 0, nature: 0, chaos: 0 }, chaosSurge: 0, defender: { a: 0, b: 0 },
  warlord: 0, wizardGlobals: 0, received: 0, damage: 0, requests: {} };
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

  // Every record, every field.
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
const spellReads = runSpellChecks();
const order = E("DOS_REQUEST_ORDER['mom_1.31']");
const requestKeys = [...order.immunities, ...order.buffs, ...order.debuffs];
console.log(JSON.stringify({ ...coverage, requests: Object.keys(coverage.requests).length,
  requestsUncovered: requestKeys.filter(key => !coverage.requests[key]), spellReads }));
console.log(`f688_translation: ${assertionTotal()} assertions passed`);
