// The engine records: field widths and wrap, the native recorder's refusals, and the write log
// the hover chain reads back.

'use strict';

const fs = require('fs');
const path = require('path');
const { assert, assertEqual, assertIs, portCard131, portGlobals131 } = require('./assertions');
const { evalInContext, loadCalculatorContext, repoRoot } = require('../calculator_sources');

// Whether `run` halts with a message matching `pattern`; returns the error it throws.
function assertHalts(run, pattern, message) {
  let halted = null;
  let thrown;
  try {
    run();
  } catch (error) {
    thrown = error;
    halted = String((error && error.message) || error);
  }
  assert(halted !== null && pattern.test(halted),
    `${message}; got ${halted === null ? 'no halt' : JSON.stringify(halted.slice(0, 200))}`);
  return thrown;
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

// One store through the native recorder's probe (`native_probe_store`, native/probes.c) into a
// zeroed record of `family`: the value the field holds after, or the probe's halt. `mode` 0 is a
// routine's store inside its frame, 1 a stated store, 2 a routine's store outside any frame;
// `cause` is the store's cause code (DOS_WRITE_CAUSES), by default the first.
function probeStore(ctx, family, field, value, { index = -1, mode = 0, traced = false,
  cause = 1 } = {}) {
  const fields = evalInContext(ctx, 'DOS_NATIVE_RECORD_FIELDS');
  const code = fields.findIndex(entry => entry.family === family && entry.name === field);
  if (code < 0) throw new Error(`probeStore: ${family} has no field descriptor ${field}.`);
  const wasm = evalInContext(ctx, "nativeEngineRoutines('mom_1.31')");
  return Number(evalInContext(ctx, 'nativeCall')(wasm, 'native_probe_store',
    [code, index, BigInt(value), mode, traced ? 1 : 0, cause]));
}

function runRecorderChecks(ctx) {
  const store = (family, field, value, options) => probeStore(ctx, family, field, value, options);
  // A store wraps to the field's width and signedness, but for the integer-HP deviation.
  assertIs(store('BATTLE_UNIT', 'hits', 300), 300, 'calculated HP retains its integer value');
  assertIs(store('BATTLE_UNIT', 'Extra_Hits', 260, { mode: 1 }), 260,
    'Extra Hits retains its integer value');
  assertIs(store('BATTLE_UNIT', 'front_figure_damage', 300, { mode: 1 }), 300,
    'front-figure damage retains its integer value');
  assertIs(store('BATTLE_UNIT', 'front_figure_damage', -300, { mode: 1 }), -300,
    'front-figure surplus healing retains its integer value');
  assertIs(store('BATTLE_UNIT', 'melee', 130), -126, 'a signed byte store of 130 holds -126');
  assertIs(store('BATTLE_UNIT', 'Grey_Defense', -5), -5,
    'Grey_Defense is a signed byte (F782), so Berserk\'s store of a negative defense holds it');
  assertIs(store('BATTLE_UNIT', 'damage', -1, { index: 2 }), 255,
    'an unsigned byte store of -1 holds 255');
  assertIs(store('BATTLE_UNIT', 'enchantments', -1), 0xFFFFFFFF,
    'a 32-bit flag store of -1 holds 0xFFFFFFFF');
  assertIs(store('s_HERO', 'abilities', 0xFFFFFFFF, { mode: 1 }), 0xFFFFFFFF,
    'the hero ability dword preserves its high flag bits');
  assertIs(store('s_HERO', 'CastingSkill', 0xFF, { mode: 1 }), -1,
    'the hero CastingSkill byte is signed');
  assertIs(store('hero_slots', 'Items', -1, { index: 2, mode: 1 }), -1,
    'the owned slot carries signed empty-item words');

  // Only the refusal of a field's unresolved signedness is an unestablished source
  // (`unestablishedSource`, dosNativeStoreHaltError, Calculator/dos_module.js).
  const halts = (label, family, field, value, options, pattern, unestablished = false) => {
    const error = assertHalts(() => store(family, field, value, options), pattern, label);
    assertIs(!!(error && error.unestablishedSource), unestablished,
      `${label}: the halt ${unestablished ? 'is' : 'is not'} an unestablished source`);
  };
  halts('a field whose signedness F398 leaves unresolved refuses a negative value',
    'BATTLE_UNIT', 'Grey_Hits', -1, {}, /signedness is unresolved/, true);
  halts('and a value above the half range', 'BATTLE_UNIT', 'Grey_Hits', 128, {},
    /signedness is unresolved/, true);
  halts('the integer-HP deviation\'s field refuses a value outside its int32', 'BATTLE_UNIT',
    'hits', 2 ** 31, {}, /holds an int32/);
  halts('an index outside an array field halts', 'BATTLE_UNIT', 'damage', 0, { index: 3 },
    /index is outside the field's array/);
  halts('an index on a scalar field halts', 'BATTLE_UNIT', 'melee', 0, { index: 0 },
    /indexes a scalar field/);
  // Sites are checked while tracing: a routine's store must stand in the innermost frame.
  halts('a traced store outside any routine frame halts', 'BATTLE_UNIT', 'melee', 1,
    { mode: 2, traced: true }, /not the innermost routine frame/);
  assertIs(store('BATTLE_UNIT', 'melee', 1, { mode: 2 }), 1,
    'an untraced store keeps no frames, so its site is left to the site audit');
  assertIs(store('BATTLE_UNIT', 'melee', 1, { traced: true }), 1,
    'a traced store inside its routine\'s frame is made');
  // Every store states a cause of DOS_WRITE_CAUSES; none is defaulted.
  const causes = evalInContext(ctx, 'DOS_WRITE_CAUSES').length;
  for (const mode of [0, 1]) {
    halts(`a store in mode ${mode} stating no cause halts`, 'BATTLE_UNIT', 'melee', 1,
      { mode, cause: 0 }, /states no cause/);
    halts(`a store in mode ${mode} stating a code past the list halts`, 'BATTLE_UNIT', 'melee', 1,
      { mode, cause: causes + 1 }, /states no cause/);
  }
  assertIs(store('BATTLE_UNIT', 'melee', 1, { cause: causes }), 1,
    'a store stating the list\'s last cause is made');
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
        top: entry.stack[entry.stack.length - 1], cause: entry.cause })),
      causes: traced.log.map(entry => entry.cause),
      causeKeys: DOS_WRITE_CAUSES.map(cause => cause.key),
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
  // Each logged write names its cause, one of DOS_WRITE_CAUSES, read off the site's branch.
  for (const cause of outcome.causes) {
    assert(outcome.causeKeys.includes(cause), `a logged write's cause ${cause} is a write cause`);
  }
  const causeAt = site => outcome.entries.filter(entry => entry.site === site)
    .map(entry => entry.cause);
  assert(causeAt('BU_Apply_Level_Bonus@mom131:0x8FAA8').every(cause => cause === 'levelBonus'),
    'the elite ladder\'s melee step is caused by the experience level bonus');
  assert(causeAt('BU_Construct@mom131:0x8EEF0').length > 0
    && causeAt('BU_Construct@mom131:0x8EEF0').every(cause => cause === 'unitType'),
  'the constructor\'s melee store resets it to the unit-type value');

  // The hover chain is that log read back per displayed stat (`dosStatChains`, `dos_prepare.js`).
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
        cause: entry.cause, causeKind: entry.causeKind, stack: entry.stack.slice(),
        calls: entry.calls.slice() })) });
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
  for (const entry of chains.melee.entries) {
    assert(typeof entry.cause === 'string' && typeof entry.causeKind === 'string',
      `the melee chain entry at ${entry.site} carries its write's cause and kind`);
  }
  assertEqual(chains.melee.entries
    .filter(entry => entry.site === 'BU_Apply_Level_Bonus@mom131:0x8FAA8')
    .map(entry => `${entry.cause}:${entry.causeKind}`)[0], 'levelBonus:change',
  'the chain names the level step\'s cause and its kind');
  assertIs(chains.toHit.unit, 'percent', 'the To-Hit chain is in percent');
  assertIs(chains.toHit.base, 30, 'the To-Hit chain starts from the engine\'s fixed 30%');
  assertIs(chains.toHit.result, chains.toHitMelee,
    'the melee To-Hit chain ends on the chance the record states');
  assertEqual(chains.keys.join(), ['defense', 'fantastic', 'figures', 'hits', 'melee', 'race',
    'resistance', 'toBlock', 'toHitGeneric', 'toHitMelee'].join(),
    'a unit with no ranged type has a chain for every displayed stat but the shared attack and the '
      + 'ranged chance');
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
  assertIs(visibility.plain.toHitMelee.modified, true,
    'innate To Hit entering at the nested loading constructor is a change from the fixed 30%');
  assertEqual(visibility.plain.toHitMelee.entries.filter(entry => entry.entering)
    .map(entry => entry.site).join(),
  'Load_Battle_Unit@mom131:0x8EAEA,BU_Construct@mom131:0x8EE1F',
  'the chain marks the writes where the unit\'s To hit enters it');
  assertIs(visibility.elite.hits.modified, true,
    'the Elite HP recomputation, rebuilt from its traced terms after loading, marks the result');
  assert(visibility.elite.hits.entries.some(entry => entry.term && entry.cause === 'levelBonus'
    && entry.from === 4 && entry.to === 5),
  'the HP chain names the Elite level term by its cause');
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

// The hero records and their readers on fixture cards, prepared as the page prepares them, in a
// context that loads the fixtures. No version offers heroes yet (`dosHeroesOffered`,
// `dos_translate.js`), so a hero card is unsupported; these checks are of MoM 1.31's hero port,
// which is kept, and state the switch on in their own context once that refusal is checked.
// Card b's extra talent picks are stated again after the applier, whose version gating clears
// them while MoM 1.31 does not offer their controls (`heroTalentControlsOffered`,
// `ability_gating.js`): the picks reach the port's hero records once offered.
function runHeroRecordChecks() {
  const ctx = loadCalculatorContext({ fixtures: true });
  const run = expression => evalInContext(ctx, expression);
  const refused = run(`(() => {
    const state = presetToCardState('charmedPoisonMoM', PRESETS.charmedPoisonMoM,
      { version: 'mom_1.31' });
    return portPrepareCards(state.a, state.b, state.globals).b.unsupported;
  })()`);
  assert(Array.isArray(refused) && refused.includes('Defender: Heroes are not supported for this version yet'),
    `a MoM 1.31 hero card is unsupported while heroes are not offered (${JSON.stringify(refused)})`);
  run("dosHeroesOffered = version => version === 'mom_1.31'");
  const prepared = name => run(`(() => {
    const preset = PRESETS[${JSON.stringify(name)}];
    const gated = presetToCardState(${JSON.stringify(name)}, preset, { version: 'mom_1.31' });
    const state = { ...gated, b: { ...gated.b, hero: { ...gated.b.hero,
      extraTalents: { ...preset.b.hero.extraTalents } } } };
    const pair = portPrepareCards(state.a, state.b, state.globals, { trace: true });
    const engine = dosNativePreparation(state.b, 'b',
      dosCreatePreparationContext(state.a, state.b, state.globals), { engineState: true }).state;
    return { pair, engine };
  })()`);
  // Card b's Orc Warrior hero with Charmed: its owner is player 1.
  const { pair, engine } = prepared('charmedPoisonMoM');
  const click = run('dosNativeCardClick')(run('dosNativeCardRun')(pair.a, pair.b));
  const hero = pair.b;
  const type = hero.unit.type;
  const record = engine.hero;
  assert(record && engine.hero_owner === 1 && engine.hero_type === type,
    'the hero template is stated at its owner, player 1, and its unit type');
  assert((record.abilities & run('HA_CHARMED')) !== 0, 'the stated template carries Charmed');
  assert(hero.log.some(entry => entry.record === hero.battleKey
    && entry.site.startsWith('BU_Apply_Hero_Abilities@')),
  'the hero helper reads the owner and unit type template');
  // Combat_Effective_Resistance's hero test adds Charmed's +30 to the roll, not to the record.
  const poison = click.a.calls.ranged.poison;
  assertEqual(poison.chain.chain.entries[0].site, 'Combat_Effective_Resistance@mom131:0x990A6',
    'Charmed is the resistance roll\'s first transform');
  assertIs(poison.chain.chain.base, hero.battle.resist,
    'the roll starts from the record\'s resistance');
  assertIs(poison.chain.chain.entries[0].to, hero.battle.resist + 30,
    'and Charmed adds 30 to the roll without changing the battle record');
  // Card b's Paladin hero with Prayermaster beside a weaker received Resistance to All.
  const paladin = prepared('receivedResistancePrayermasterMoM131').pair.b;
  const sideWrites = paladin.log.filter(entry => entry.family === 'resistance_to_all');
  const received = sideWrites.find(entry => entry.site.startsWith('stated:card b:'));
  assert(received && received.index === 1 && received.after === 1,
    'the received maximum carries its original card control in indexed write provenance');
  const prayermaster = sideWrites.find(entry =>
    entry.site === 'Calc_Battlefield_Bonuses@mom131:0x9AB2E');
  assert(prayermaster && prayermaster.index === 1
    && prayermaster.stack[prayermaster.stack.length - 1] === 'Calc_Battlefield_Bonuses'
    && sideWrites.indexOf(prayermaster) > sideWrites.indexOf(received),
  'the hero side bonus is an indexed native write of Calc_Battlefield_Bonuses after the '
    + 'received maximum');
}

// The CoM2 stat chains the hover reads back from the Caster write log (casterStatChains,
// `Calculator/caster_prepare.js`), on roster cards with requests: each chain's steps run without a
// gap from its first write to its result, which is the stat the card displays; each step names a Caster
// write cause and a site in the routine that made it; each `RecalculateUnits` call makes its own
// entries; and an untraced preparation has none.
function runCasterStatChainChecks(ctx) {
  const read = expression => evalInContext(ctx, expression);
  const version = 'com2_1.05.11';
  const causes = new Set(read('CASTER_WRITE_CAUSES').map(cause => cause.key));
  const prepare = (aUnitName, abilities, options = { trace: true }) => {
    const states = read('presetToCardState')(`CoM2 chains ${aUnitName}`,
      { version, aUnitName, bUnitName: 'Orc Spearmen', a: { abilities } });
    const prepared = read('casterPrepareUnit')(states.a, 'a',
      read('casterCreatePreparationContext')(states.a, states.b, states.globals), options);
    assert(prepared.supported, `the CoM2 ${aUnitName} card is prepared`);
    return prepared;
  };
  const shown = { melee: 'atk', defense: 'def', resistance: 'res', hits: 'hp', figures: 'figs' };
  const probes = [
    ['High Men Spearmen', { heroism: true, flameBlade: true, ironSkin: true }],
    ['Paladins', { weakness: true }],
    ['Slingers', {}],
    ['Berserkers', { haste: true }],
  ];
  const chainsOf = {};
  for (const [unitName, abilities] of probes) {
    const prepared = prepare(unitName, abilities);
    const view = read('casterPreparedStatView')(prepared);
    const traces = view.modifierTraces;
    const all = [...Object.entries(traces).filter(([key]) => key !== 'modernAttacks'),
      ...Object.entries(traces.modernAttacks).map(([key, chain]) => [`modernAttacks.${key}`, chain])];
    for (const [key, chain] of all) {
      let running = chain.entries.length ? chain.entries[0].from : chain.result;
      for (const entry of chain.entries) {
        assertEqual(entry.from, running, `${unitName} ${key}: each step starts where the last ended`);
        assert(causes.has(entry.cause), `${unitName} ${key}: ${entry.cause} is a Caster write cause`);
        const routine = /^(\w+)@com2:0x[0-9A-F]{8}$/.exec(entry.site);
        assert(routine && routine[1] === entry.stack[entry.stack.length - 1],
          `${unitName} ${key}: the step's site ${entry.site} stands in the routine that made it`);
        running = entry.to;
      }
      assertEqual(running, chain.result, `${unitName} ${key}: the chain ends on its result`);
      if (shown[key]) {
        assertEqual(chain.result, view[shown[key]], `${unitName} ${key}: the chain ends on the `
          + 'displayed stat');
      }
    }
    assertEqual(traces.modernAttacks.ranged.result, view.rtb,
      `${unitName}: the ranged chain ends on the displayed ranged strength`);
    chainsOf[unitName] = traces;
    assertEqual(JSON.stringify(prepare(unitName, abilities, {}).modifierTraces), '{}',
      `an untraced ${unitName} preparation has no chains`);
  }
  const spearmen = chainsOf['High Men Spearmen'];
  const melee = spearmen.melee.entries;
  const bonus = melee.find(entry => entry.cause === 'levelBonus' && entry.to !== entry.from);
  assert(spearmen.melee.modified && bonus && bonus.level.value === 3
    && JSON.stringify(bonus.level.contributors) === JSON.stringify([{ cause: 'heroism' }]),
  "Heroism's level bonus names the Elite level and Heroism as its contributor");
  const blades = melee.filter(entry => entry.cause === 'flameBlade');
  const recalculations = new Set(blades.map(entry =>
    entry.calls[entry.stack.lastIndexOf('RecalculateUnits')]));
  assert(blades.length > 1 && recalculations.size === blades.length,
    'each RecalculateUnits call writes its own Flame Blade entry');
  assert(spearmen.defense.entries.some(entry => entry.cause === 'ironSkin'),
    'the defense chain names Iron Skin');
  assertEqual(chainsOf.Paladins.melee.entries.filter(entry => entry.to !== entry.from)
    .map(entry => entry.cause).filter(cause => cause === 'weakness').length > 0, true,
  'the Paladins melee chain names Weakness');
  assertEqual(chainsOf.Slingers.modernAttacks.ranged.base, chainsOf.Slingers.modernAttacks.ranged
    .result, "a roster card's ranged chain starts from its template's strength");
}

function runEngineRecordChecks(ctx) {
  runLayoutChecks(ctx);
  runRecorderChecks(ctx);
  runWriteLogChecks(ctx);
  runHeroRecordChecks();
  runCasterStatChainChecks(ctx);
}

module.exports = { run: runEngineRecordChecks };
