// The engine port's records: field widths and wrap, the recorder's refusals, and the write log
// the hover chain reads back.

'use strict';

const fs = require('fs');
const path = require('path');
const { assert, assertEqual, assertIs, evalInContext, portCard131, portGlobals131 } = require('./assertions');
const { repoRoot } = require('../calculator_sources');

// Whether `run` halts with a message matching `pattern`.
function assertHalts(run, pattern, message) {
  let halted = null;
  try {
    run();
  } catch (error) {
    halted = String((error && error.message) || error);
  }
  assert(halted !== null && pattern.test(halted),
    `${message}; got ${halted === null ? 'no halt' : JSON.stringify(halted.slice(0, 200))}`);
}

// A card state the MoM 1.31 support table executes: a custom unit with no abilities.
function slicedCard(ctx, prefix, overrides = {}) {
  return { ...portCard131(ctx, prefix), ...overrides };
}

function runLayoutChecks(ctx) {
  // The layouts are one JSON block, the one the Python binary tools read (dos_record_layouts.py).
  const source = fs.readFileSync(path.join(repoRoot, 'Calculator', 'dos_records.js'), 'utf8');
  const block = /\/\* DOS-RECORD-LAYOUTS:BEGIN \*\/([\s\S]*?)\/\* DOS-RECORD-LAYOUTS:END \*\//
    .exec(source);
  assert(!!block, 'dos_records.js carries the DOS-RECORD-LAYOUTS block');
  const layouts = JSON.parse(block[1]);
  assertEqual(layouts.binary, 'mom131', 'the layouts state the binary they collate');
  // No two fields of a record share a byte, and a strided record's fields fit its stride.
  for (const [family, layout] of Object.entries(layouts)) {
    if (family === 'binary') continue;
    const covered = new Map();
    const stride = layout.stride ? parseInt(layout.stride, 16) : null;
    for (const field of layout.fields) {
      const offset = parseInt(field.offset, 16);
      const bytes = field.width * (field.count || 1);
      if (stride !== null) {
        assert(offset + bytes <= stride, `${family}.${field.name} fits the record's stride`);
      }
      for (let byte = offset; byte < offset + bytes; byte++) {
        assert(!covered.has(byte), `${family}.${field.name} shares byte 0x${byte.toString(16)} `
          + `with ${covered.get(byte)}`);
        covered.set(byte, field.name);
      }
    }
  }
  // Binary signedness stays intact for decoding instrument evidence.
  const bu = evalInContext(ctx, 'DOS_LAYOUTS.BATTLE_UNIT.fields');
  assertEqual(bu.hits.sign, 's', 'BATTLE_UNIT.hits is signed (F398)');
  assertEqual(bu.mana_max.sign, 'u', 'BATTLE_UNIT.mana_max is unsigned (F398)');
}

function runRecorderChecks(ctx) {
  const run = expression => evalInContext(ctx, expression);
  // A store wraps to the field's width and signedness.
  const wrapped = run(`(() => {
    const bu = dosNewRecord('BATTLE_UNIT');
    const out = {};
    const probe = portRoutine('BU_Construct', () => {
      out.hits = put(bu, 'hits', 300, 'BU_Construct@mom131:0x8F306');
      out.extraHits = putStated(bu, 'Extra_Hits', 260, 'integer HP deviation');
      out.frontDamage = putStated(bu, 'front_figure_damage', 300, 'integer HP deviation');
      out.frontSurplus = putStated(bu, 'front_figure_damage', -300, 'integer HP deviation');
      out.melee = put(bu, 'melee', 130, 'BU_Construct@mom131:0x8EEF0');
      out.damage = put(bu, 'damage', -1, 'BU_Construct@mom131:0x8EEF0', 2);
      out.ench = put(bu, 'enchantments', -1, 'BU_Construct@mom131:0x8EEF0');
    });
    probe();
    return out;
  })()`);
  assertIs(wrapped.hits, 300, 'calculated HP retains its integer value');
  assertIs(wrapped.extraHits, 260, 'Extra Hits retains its integer value');
  assertIs(wrapped.frontDamage, 300, 'front-figure damage retains its integer value');
  assertIs(wrapped.frontSurplus, -300, 'front-figure surplus healing retains its integer value');
  assertIs(wrapped.melee, -126, 'a signed byte store of 130 holds -126');
  assertIs(wrapped.damage, 255, 'an unsigned byte store of -1 holds 255');
  assertIs(wrapped.ench, 0xFFFFFFFF, 'a 32-bit flag store of -1 holds 0xFFFFFFFF');

  const halts = (label, body, pattern, traced = false) => assertHalts(() => run(`(() => {
    const bu = dosNewRecord('BATTLE_UNIT');
    portTraceBegin(${traced});
    try {
      portRoutine('BU_Construct', () => { ${body} })();
    } finally {
      portTraceBegin(false);
    }
  })()`), pattern, label);
  halts('a field whose signedness F398 leaves unresolved refuses a negative value',
    "put(bu, 'Gold_Melee', -1, 'BU_Construct@mom131:0x8EE63');", /signedness is unresolved/);
  halts('and a value above the half range',
    "put(bu, 'Gold_Melee', 128, 'BU_Construct@mom131:0x8EE63');", /signedness is unresolved/);
  halts('a field the layout does not state halts',
    "put(bu, 'unknown_0C', 0, 'BU_Construct@mom131:0x8EE63');", /has no field 'unknown_0C'/);
  // Sites are checked while tracing (`put`, port_trace.js).
  halts('a site naming another routine halts',
    "put(bu, 'melee', 1, 'Load_Battle_Unit@mom131:0x8EAEA');", /names Load_Battle_Unit/, true);
  halts('a site without a build and address halts',
    "put(bu, 'melee', 1, 'BU_Construct');", /a site is <routine>@<build>:<address>/, true);
  halts('an index outside an array field halts',
    "put(bu, 'damage', 0, 'BU_Construct@mom131:0x8EE63', 3);", /indexes an array of 3/);
  assertHalts(() => run(`(() => {
    portTraceBegin(true);
    try {
      put(dosNewRecord('BATTLE_UNIT'), 'melee', 1, 'BU_Construct@mom131:0x8EEF0');
    } finally {
      portTraceBegin(false);
    }
  })()`), /executed inside no ported routine/, 'a traced write outside any ported routine halts');
}

function runWriteLogChecks(ctx) {
  const run = expression => evalInContext(ctx, expression);
  ctx.__probeCards = {
    a: slicedCard(ctx, 'a', { atk: '5', level: 'elite' }),
    b: slicedCard(ctx, 'b', { atk: '3' }),
    globals: portGlobals131(),
  };
  const outcome = run(`(() => {
    const traced = portPrepareCards(__probeCards.a, __probeCards.b, __probeCards.globals, { trace: true }).a;
    const bu = traced.battle;
    const melee = traced.log.filter(entry => entry.record === traced.battleKey
      && entry.field === 'melee');
    return {
      supported: traced.supported,
      final: bu.melee,
      entries: melee.map(entry => ({ site: entry.site, before: entry.before, after: entry.after,
        top: entry.stack[entry.stack.length - 1] })),
      logged: traced.log.length,
      untraced: portPrepareCards(__probeCards.a, __probeCards.b,
        __probeCards.globals).a.log.length,
    };
  })()`);
  assertIs(outcome.supported, true, 'the probe click is one the MoM 1.31 support table executes');
  assert(outcome.entries.length > 0, 'the write log records the attacker\'s melee writes');
  // The log reads back: each entry starts where the previous one ended, and the last one ends on
  // the value the record holds at the click.
  for (let k = 1; k < outcome.entries.length; k++) {
    assertIs(outcome.entries[k].before, outcome.entries[k - 1].after,
      `melee write ${k} starts from the value write ${k - 1} left`);
  }
  assertIs(outcome.entries[outcome.entries.length - 1].after, outcome.final,
    'the last logged melee write is the value the record holds at the click');
  assert(outcome.entries.some(entry => entry.site === 'BU_Apply_Level_Bonus@mom131:0x8FAA8'),
    'the elite ladder\'s melee step is logged at its reconstruction site');
  for (const entry of outcome.entries) {
    assert(entry.site.startsWith('stated:') || entry.site.startsWith(`${entry.top}@`),
      `a logged write's site names the routine that made it (${entry.site} in ${entry.top})`);
  }
  assertEqual(outcome.untraced, 0, 'with tracing off the write log stays empty');

  // The hover chain is that log read back per displayed stat (`dosStatChains`, `dos_run.js`).
  const chains = run(`(() => {
    const prepared = portPrepareCards(__probeCards.a, __probeCards.b, __probeCards.globals,
      { trace: true });
    const click = portPreparedStats(prepared);
    const plain = portPreparedStats(portPrepareCards(__probeCards.a, __probeCards.b, __probeCards.globals));
    const bu = prepared.a.battle;
    const log = prepared.a.log;
    const melee = click.a.modifierTraces.melee;
    const toHit = click.a.modifierTraces.toHitMelee;
    const strip = chain => ({ base: chain.base, result: chain.result, unit: chain.unit,
      entries: chain.entries.map(entry => ({ site: entry.site, from: entry.from, to: entry.to,
        stack: entry.stack.slice(), calls: entry.calls.slice() })) });
    return {
      atk: click.a.atk, toHitMelee: 30 + 10 * (bu.tohit + bu.melee_tohit),
      melee: strip(melee), toHit: strip(toHit),
      keys: Object.keys(click.a.modifierTraces).sort(),
      // The log's melee writes that move the value, in order: the chain has to be exactly these.
      moved: log.filter(entry => entry.record === prepared.a.battleKey && entry.field === 'melee'
        && entry.before !== entry.after).map(entry => entry.site),
      untraced: Object.keys(plain.a.modifierTraces).length,
    };
  })()`);
  assertIs(chains.melee.base, 5, 'the melee chain starts from the unit_types Melee the card states');
  assertIs(chains.melee.result, chains.atk, 'the melee chain ends on the published melee');
  assertEqual(chains.melee.entries.map(entry => entry.site).join(), chains.moved.join(),
    'the melee chain is the log\'s melee writes that move the value, in execution order');
  for (let k = 1; k < chains.melee.entries.length; k++) {
    assertIs(chains.melee.entries[k].from, chains.melee.entries[k - 1].to,
      `melee chain entry ${k} starts from the value entry ${k - 1} left`);
  }
  assertIs(chains.melee.entries[chains.melee.entries.length - 1].to, chains.melee.result,
    'the melee chain\'s last write ends on its displayed result');
  const levelCalls = new Set(chains.melee.entries
    .filter(entry => entry.site === 'BU_Apply_Level_Bonus@mom131:0x8FAA8')
    .map(entry => entry.calls[entry.calls.length - 1]));
  assert(levelCalls.size > 1, 'each call of the level ladder is its own set of chain entries');
  assertIs(chains.toHit.unit, 'percent', 'the To-Hit chain is in percent');
  assertIs(chains.toHit.result, chains.toHitMelee,
    'the melee To-Hit chain ends on the chance the record states');
  assertEqual(chains.keys.join(), ['defense', 'fantastic', 'figures', 'hits', 'melee', 'race',
    'resistance', 'toBlock', 'toHitMelee', 'toHitShared'].join(),
    'a unit with no ranged type has a chain for every displayed stat but the shared attack');
  assertEqual(chains.untraced, 0, 'an untraced preparation publishes no chains');
  // Visibility is a property of post-load execution, not final/base inequality.
  ctx.__probeCards.a = slicedCard(ctx, 'a', { atk: '4', hp: '4', level: 'normal',
    toHitMod: '20' });
  const visibility = run(`(() => {
    const resolve = (a, globals = __probeCards.globals) => portPreparedStats(portPrepareCards(a,
      __probeCards.b, globals, { trace: true }));
    const plain = resolve(__probeCards.a);
    const elite = resolve({ ...__probeCards.a, level: 'elite' });
    const cancel = resolve({ ...__probeCards.a,
      identity: { ...__probeCards.a.identity, baseRace: 'Life', baseFantastic: true } },
      { ...__probeCards.globals, trueLight: true, darkness: true });
    const flags = resolve({ ...__probeCards.a,
      abilities: { ...__probeCards.a.abilities, wraithForm: true } });
    return { plain: plain.a.modifierTraces, elite: elite.a.modifierTraces,
      cancel: cancel.a.modifierTraces.melee, flags: flags.a.modifierTraces.fantastic };
  })()`);
  assertIs(visibility.plain.melee.modified, false, 'loading a plain melee 4 does not mark it');
  assertIs(visibility.plain.melee.entries.length, 1, 'the plain loading write remains in the chain');
  assertIs(visibility.plain.toHitMelee.modified, false,
    'innate To Hit initialized by the nested loading constructor is baseline');
  assertIs(visibility.elite.hits.modified, false,
    'Elite HP established entirely during loading does not mark the result');
  assertIs(visibility.elite.melee.modified, true,
    'preparation resetting and reapplying the loaded Elite melee marks the result');
  assertIs(visibility.cancel.result, 4, 'opposing battlefield light effects restore melee 4');
  assertIs(visibility.cancel.modified, true, 'post-load changes that cancel still mark melee');
  assert(visibility.cancel.entries.some(entry => entry.from === 4 && entry.to === 5)
    && visibility.cancel.entries.some(entry => entry.from === 5 && entry.to === 4),
  'the complete cancelling transform chain remains available');
  assertIs(visibility.flags.modified, false,
    'changing other Abilities bits does not mark the unchanged Fantastic projection');
  delete ctx.__probeCards;
}

function runHeroRecordChecks(ctx) {
  const run = expression => evalInContext(ctx, expression);
  const state = run(`(() => {
    const hero = dosNewRecord('s_HERO');
    const slot = dosNewRecord('hero_slots');
    putStated(hero, 'abilities', 0xFFFFFFFF, 'probe:hero abilities');
    putStated(hero, 'CastingSkill', 0xFF, 'probe:hero casting skill');
    for (let i = 0; i < HERO_ITEM_SLOTS; i++) {
      putStated(slot, 'Items', ITEM_SLOT_EMPTY, 'probe:empty equipment', i);
    }
    const unit = dosNewRecord('_UNITS');
    putStated(unit, 'owner_idx', 1, 'probe:owner');
    putStated(unit, 'type', 2, 'probe:hero type');
    putStated(unit, 'Hero_Slot', 0, 'probe:owned slot');
    const g = { _HEROES2: [[], []], players: [{ Heroes: [] }, { Heroes: [slot] }] };
    g._HEROES2[1][2] = hero;
    return { bits: hero.abilities, skill: hero.CastingSkill, items: slot.Items.slice(),
      selectedTemplate: dosHeroRecord(g, unit.owner_idx, unit.type) === hero,
      selectedSlot: dosHeroSlot(g, unit) === slot };
  })()`);
  assertEqual(state.bits, 0xFFFFFFFF, 'the hero ability dword preserves its high flag bits');
  assertEqual(state.skill, -1, 'the hero CastingSkill byte is signed');
  assert(state.items.every(item => item === -1) && state.items.length === 3,
    'the owned slot carries three signed empty-item words');
  assert(state.selectedTemplate && state.selectedSlot,
    'the template uses owner and type while the owned slot uses owner and Hero_Slot');
  assertHalts(() => run(`dosHeroRecord({ _HEROES2: [[]] }, 0, 0)`), /no stated hero record/,
    'an absent retained hero record cannot become zero abilities and casting skill');
  assertHalts(() => run(`dosHeroSlot({ players: [{ Heroes: [] }] }, { owner_idx: 0, Hero_Slot: 0 })`),
    /no stated slot/, 'an absent owned slot cannot become empty equipment');
}

function runHeroConsumerChecks(ctx) {
  const run = expression => evalInContext(ctx, expression);
  const result = run(`(() => {
    const unit = dosNewRecord('_UNITS');
    const target = dosNewRecord('BATTLE_UNIT');
    putStated(unit, 'owner_idx', 0, 'probe:permanent owner');
    putStated(unit, 'type', 2, 'probe:hero type');
    putStated(unit, 'Hero_Slot', 0, 'probe:owned slot');
    putStated(unit, 'Level', 5, 'probe:stored level');
    putStated(target, 'controller_idx', 1, 'probe:battle controller');
    putStated(target, 'resist', 2, 'probe:resistance');
    const ownerHero = dosNewRecord('s_HERO');
    const controllerHero = dosNewRecord('s_HERO');
    const otherType = dosNewRecord('s_HERO');
    putStated(ownerHero, 'abilities', HA_MIGHT | HA_CHARMED, 'probe:owner abilities');
    putStated(controllerHero, 'abilities', HA_SUPER_PRAYERMASTER | HA_SUPER_LEADERSHIP,
      'probe:controller abilities');
    putStated(otherType, 'abilities', HA_AGILITY, 'probe:other type');
    const g = { build: 'mom131', _UNITS: [unit], BATTLE_UNIT: [target],
      unit_types: dosUnitTypeTable('mom_1.31').rows,
      _HEROES2: [[], []], players: [dosNewRecord('players'), dosNewRecord('players')],
      DGROUP: dosNewRecord('DGROUP'), battlefield: dosNewRecord('battlefield'),
      combat_enchantments: dosNewRecord('combat_enchantments'),
      holy_bonus: dosNewRecord('holy_bonus'), resistance_to_all: dosNewRecord('resistance_to_all'),
      leadership_bonus: dosNewRecord('leadership_bonus'), receivedBattlefieldBonuses: [] };
    g._HEROES2[0][2] = ownerHero;
    g._HEROES2[1][2] = controllerHero;
    g._HEROES2[0][3] = otherType;
    putStated(g.DGROUP, 'num_players', 2, 'probe:players');
    putStated(g.DGROUP, '_combat_total_unit_count', 1, 'probe:unit count');
    portTraceBegin(true);
    BU_Apply_Hero_Abilities(g, 0, target);
    const helperSites = portTraceLog().map(entry => entry.site);
    portTraceBegin(true);
    Calc_Battlefield_Bonuses(g, 0);
    const sideWrites = portTraceLog().filter(entry => entry.site.endsWith('0x9ABC2')
      || entry.site.endsWith('0x9ACBF')).map(entry => ({ field: entry.field, index: entry.index,
        site: entry.site, top: entry.stack[entry.stack.length - 1] }));
    const base = target.resist;
    const charmed = Combat_Effective_Resistance(g, target, sbr_NONE);
    const unmodified = target.resist === base;
    putStated(ownerHero, 'abilities', HA_MIGHT, 'probe:remove owner Charmed');
    const plain = Combat_Effective_Resistance(g, target, sbr_NONE);
    let missingHelper = false;
    let missingSide = false;
    delete g._HEROES2[0][2];
    try { BU_Apply_Hero_Abilities(g, 0, target); }
    catch (error) { missingHelper = /no stated hero record/.test(error.message); }
    delete g._HEROES2[1][2];
    try { Calc_Battlefield_Bonuses(g, 0); }
    catch (error) { missingSide = /no stated hero record/.test(error.message); }
    // A transferred controller is stated independently of its original owner; no supported
    // card request currently expresses that state. The original sides retain their off-card inputs.
    putStated(unit, 'Hero_Slot', HERO_SLOT_NONE, 'probe:ordinary unit for side reader');
    g.receivedBattlefieldBonuses = [
      { side: 'a', owner: 0, values: { holy_bonus: 5, resistance_to_all: 7 } },
      { side: 'b', owner: 1, values: { holy_bonus: 2, resistance_to_all: 3 } },
    ];
    Calc_Battlefield_Bonuses(g, 0);
    const receivedSites = portTraceLog().filter(entry => entry.site.startsWith('stated:card '))
      .map(entry => ({ site: entry.site, index: entry.index }));
    putStated(target, 'resist', 0, 'probe:base resistance');
    putStated(target, 'defense', 0, 'probe:base defense');
    BU_Apply_Battlefield_Effects(g, target);
    const followsController = target.resist === g.resistance_to_all.value[target.controller_idx]
      && target.resist !== g.resistance_to_all.value[unit.owner_idx]
      && target.defense === g.holy_bonus.value[target.controller_idx];
    portTraceBegin(false);
    return { helperSites, sideWrites, charmed, plain, base, unmodified, missingHelper, missingSide,
      receivedSites, followsController };
  })()`);
  assert(result.helperSites.includes('BU_Apply_Hero_Abilities@mom131:0x8FD28'),
    'the hero helper reads the permanent owner and unit type template');
  assert(!result.helperSites.includes('BU_Apply_Hero_Abilities@mom131:0x8FBEF'),
    'the hero helper does not read another unit type template');
  assertEqual(result.sideWrites.length, 2, 'the hero side-bonus consumers read the battle controller');
  assert(result.sideWrites.every(entry => entry.index === 1
    && entry.top === 'Calc_Battlefield_Bonuses'),
  'the controller maxima carry indexed native writes and their routine provenance');
  assert(result.charmed > result.plain && result.plain === result.base && result.unmodified,
    'native owner Charmed changes the resistance roll value without changing the battle record');
  assert(result.missingHelper && result.missingSide,
    'neither hero consumer can replace an absent retained template with defaults');
  assert(result.followsController,
    'received contributions remain on original sides while native bonus readers follow battle controller');
  assert(result.receivedSites.some(entry => entry.index === 0 && entry.site.startsWith('stated:card a:'))
    && result.receivedSites.some(entry => entry.index === 1 && entry.site.startsWith('stated:card b:')),
    'received maxima carry their original card controls in indexed write provenance');
}

function runEngineRecordChecks(ctx) {
  runLayoutChecks(ctx);
  runRecorderChecks(ctx);
  runWriteLogChecks(ctx);
  runHeroRecordChecks(ctx);
  runHeroConsumerChecks(ctx);
}

module.exports = { runEngineRecordChecks };
