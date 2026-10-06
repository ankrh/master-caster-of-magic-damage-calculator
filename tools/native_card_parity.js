// scaffolding — delete when F658 closes
//
// The card click resolved by the native module (dosNativeCardResolve, Calculator/dos_native.js)
// against the JavaScript port's, over every supported MoM 1.31 fixture, on the same prepared
// units. The whole decoded native result must deep-equal resolveCombat's (Calculator/combat.js,
// with its rider chains) beside the click the port publishes for it, each side's `dos` half of
// portResolvePrepared (Calculator/dos_run.js) as the native result's `click`: the refusal, the
// totals, destroyed probabilities, Life Steal, categories, HP figures and elimination
// transitions, every phase row with its label, attack labels, marginals and riders with their
// hover chains, the ranged volley's riders, and each side's attack calls with their rolls,
// realms and chains, Cause Fear checks, exchange, Wall of Fire call, tests, record and healing
// source. Distributions compare bin by bin, with their mean and spread, within TOLERANCE; a
// non-integer number within TOLERANCE; anything else exactly. Each side's prepared stat view
// (dosPreparedStatView) must deep-equal the stat half of the port's click view. A fixture either
// port leaves unsupported counts as unsupported and must be unsupported in both.
// Documented divergences, where the native card is the faithful one, compared without them and
// listed:
// - The JavaScript port publishes a Cause Fear check of B on A (`dos.fear` on B) that MoM 1.31's
//   BU_AttackTarget never makes. It is dropped from B's `dos` half on every melee click; where B
//   causes fear (`defenderFearDivergence`) its rows are dropped too: the no-op Defender Cause Fear
//   row removed, its Cause Fear label read as Attacker Cause Fear, and its exchange row omitted
//   where only that row kept it.
// - resolveCombat tests a Black-Sleeping attacker before the click's refusal, so it publishes no
//   refusal where the engine refuses the click (Combat_Click_Grid_Square, 131:0x6D299, after the
//   preparation pass's Black Sleep store; CLAUDE.md, Rulings) and states each side's figure HP
//   where a refusal states its total HP (`sleepShadowsRefusal`): the refusal and HP are not
//   compared there.
// - The native card states each side's probability of having no figure standing after a phase
//   on every phase row, where resolveCombat states 0 for the attacker on the thrown and
//   attacker-gaze rows and for the defender on the Wall of Fire row. Wall of Fire does not strike
//   the defender, so the expected value there is the defender's on the previous row, or 0
//   (`wallOfFireDestroyed`); the attacker is struck by neither earlier row, so 0 stays expected.
// - The native card states the end-of-click destroyed probabilities on a refused, Black-Sleep or
//   ranged result too, which resolveCombat omits; the expected value is the probability that the
//   total damage reaches the side's remaining HP (`endDestroyed`).
// - A refused card states each side's hits per figure as its HP, where resolveCombat states its
//   total HP (`refusalHP`).
// - The native card labels every Cause Fear row "Attacker Cause Fear", since MoM 1.31's
//   BU_AttackTarget calls BU_CauseFear with A as the source alone; resolveCombat labels the row
//   that removes A's figures "Defender Cause Fear", and a row removing both sides' "Cause Fear"
//   (`fearLabels`).
// - The two ports define a Cause Fear row differently (user, 2026-10-06: the native definition
//   stands). The native card plots the figures removed from each side's strike, the failed rolls
//   capped by the figures standing after pending damage (the strike's `Cur_Figures -
//   Feared_Figures`, 131:0x99939); resolveCombat plots the attacker's failed self-fear rolls (the
//   roll at 131:0x998D6 is unconditional) from fixed figure counts. They differ only where pending
//   damage leaves fewer attacker figures than failed rolls: on the matrix sample, `melee:blur`
//   Chaos Spawn -> Basilisk, after the defender's Stoning Gaze. Listed in MATRIX_DIVERGENCES and
//   reported, not failed.
// With --matrix it compares the same card on a deterministic sample of the matrix's cell pairs
// instead: the core workloads (MATRIX_WORKLOADS, tools/matrix_node_harness.js) in each of their
// modes run headlessly with no exact deadline, and in the n-th workload every cell whose index is
// n modulo --every (default CARD_SAMPLE_EVERY, tools/matrix_node_harness.js) is prepared from its
// two card states and the matrix's globals as the card prepares them, traced
// (`cardPairPreparer`), and compared as a fixture is. Each sampled cell's native matrix facts
// must also agree with the native card: the matrix refuses exactly where the card does, with the
// card's refusal message as its note, and an exactly solved cell's two caps and two means are
// the card's remaining HP and total-damage means. --jobs (default the cores less one) splits the
// pairs over that many child processes.
// --latency times the card as the page runs it, after one warm-up, as the median of --repeat
// (default 5) runs: preparation of both cards, traced, with their stat views; then the JavaScript
// port's click and resolveCombat with its rider chains, against the native card resolve. It times
// the --top (default 5) slowest JavaScript cards of the comparison, or the fixtures named, or
// with --matrix the pairs named as `mode:workload|attacker|defender`.
// Run: node tools/native_card_parity.js [--matrix [--workloads mode:name,...] [--every N] [--jobs J]]
//        [--latency [names...] [--repeat R] [--top K]]
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { spawn } = require('child_process');
const { performance } = require('perf_hooks');
const { loadPresetSourcesIntoRealm } = require('./calculator_sources');

const TOLERANCE = 1e-9;
// The matrix sample's pairs where the two ports' Cause Fear rows differ by definition (the
// header's last documented divergence): reported, not failed.
const MATRIX_DIVERGENCES = new Set(['melee:blur Chaos Spawn -> Basilisk']);
const VERSION = 'mom_1.31';
let realm = null;
function bindRealm() {
  loadPresetSourcesIntoRealm();
  realm = vm.runInThisContext(`({ PRESETS, TEST_TREE, presetVersionsFromTestTree,
    presetToCardState, portPrepareCards, portResolvePrepared, resolveCombat, dosNativeCardResolve,
    dosPreparedStatView, distributionOffset, distributionStdDev, expectedDamage,
    dosResistanceFailChance })`);
}

function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index < 0) return fallback;
  if (process.argv[index + 1] === undefined) throw new Error(`${name} needs a value`);
  return process.argv[index + 1];
}

// The bins of `dist` as value -> probability.
function bins(dist) {
  const map = new Map();
  const offset = realm.distributionOffset(dist);
  dist.forEach((p, i) => { if (p) map.set(i + offset, p); });
  return map;
}
function distDiffers(x, y) {
  if (!Array.isArray(x) || !Array.isArray(y)) return 'not both distributions';
  const a = bins(x), b = bins(y);
  for (const value of new Set([...a.keys(), ...b.keys()])) {
    const d = Math.abs((a.get(value) || 0) - (b.get(value) || 0));
    if (!(d <= TOLERANCE)) return `bin ${value}: ${a.get(value) || 0} vs ${b.get(value) || 0}`;
  }
  for (const [what, moment] of [['mean', realm.expectedDamage], ['sd', realm.distributionStdDev]]) {
    const d = Math.abs(moment(x) - moment(y));
    if (!(d <= TOLERANCE)) return `${what}: ${moment(x)} vs ${moment(y)}`;
  }
  return null;
}

// The keys whose values are distributions, and the objects whose every value is one.
const DIST_KEYS = new Set(['totalDmgToA', 'totalDmgToB', 'atkDist', 'defDist', 'dist']);
const DIST_MAPS = new Set(['aPostCombatCategoryDists', 'bPostCombatCategoryDists']);

// The first difference between `x` and `y` at `path`, or null.
function deepDiff(x, y, path = '', key = '', parentKey = '') {
  if (DIST_KEYS.has(key) || DIST_MAPS.has(parentKey)) {
    const why = distDiffers(x, y);
    return why && `${path}: ${why}`;
  }
  if (typeof x === 'number' && typeof y === 'number') {
    // -0 equals 0: the port's `-Math.abs(0)` modifiers are -0.
    if (x === y || (Number.isNaN(x) && Number.isNaN(y))
        || (!(Number.isInteger(x) && Number.isInteger(y))
        && Math.abs(x - y) <= TOLERANCE)) return null;
    return `${path}: ${x} vs ${y}`;
  }
  if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') {
    return Object.is(x, y) ? null : `${path}: ${JSON.stringify(x)} vs ${JSON.stringify(y)}`;
  }
  if (Array.isArray(x) !== Array.isArray(y)) return `${path}: array vs object`;
  if (Array.isArray(x)) {
    if (x.length !== y.length) return `${path}: length ${x.length} vs ${y.length}`;
    for (let i = 0; i < x.length; i++) {
      const why = deepDiff(x[i], y[i], `${path}[${i}]`, '', key);
      if (why) return why;
    }
    return null;
  }
  const keys = obj => Object.keys(obj).filter(k => obj[k] !== undefined).sort();
  const xk = keys(x), yk = keys(y);
  if (xk.join() !== yk.join()) return `${path}: keys ${xk.join()} vs ${yk.join()}`;
  for (const k of xk) {
    const why = deepDiff(x[k], y[k], `${path}.${k}`, k, key);
    if (why) return why;
  }
  return null;
}

// The rows resolveCombat publishes without its Cause Fear check of B on A (the documented
// divergence above), and whether that changes them.
function withoutDefenderFear(js, click) {
  const rows = js.phases || [];
  const ranged = !!(click.a.dos.exchange && click.a.dos.exchange.ranged);
  if (ranged || !(click.b.dos.fear && click.b.dos.fear.fears)) return { rows, changed: false };
  const aFear = click.a.dos.fear;
  const selfFear = !!(aFear && aFear.fears && aFear.roll
    && realm.dosResistanceFailChance(aFear.roll) > 0);
  if (selfFear) return { rows, changed: false };
  let adjusted = rows.filter(row => !(row.mode === 'feared' && row.label === 'Defender Cause Fear'))
    .map(row => row.mode === 'feared' && row.label === 'Cause Fear'
      ? { ...row, label: 'Attacker Cause Fear' } : row);
  const firstStrike = adjusted.some(row => row.attackLabels
    && row.attackLabels.def === 'First Strike');
  const exchange = adjusted[adjusted.length - 1];
  const counterHasted = click.b.dos.haste && !!click.b.dos.calls.melee;
  if (!firstStrike && exchange && adjusted.length === 1 && !click.a.dos.haste && !counterHasted
      && (exchange.riders || []).every(rider => rider.key === 'melee')) adjusted = [];
  return { rows: adjusted, changed: JSON.stringify(adjusted.map(row => row.label))
    !== JSON.stringify(rows.map(row => row.label)) };
}

// The probability that the total damage `dist` reaches `remaining` HP.
function reaches(dist, remaining) {
  const offset = realm.distributionOffset(dist);
  return dist.reduce((sum, p, i) => sum + (i + offset >= remaining ? p || 0 : 0), 0);
}

// The JavaScript port's card result as the native one is published: resolveCombat's result and
// each side's `dos` half as `click`, with the documented divergences taken out of both and the
// native card's presentation fixes applied to it.
function expectedOf(name, js, click, native, counts) {
  const expected = { ...js, click: { a: click.a.dos, b: { ...click.b.dos } } };
  const actual = { ...native };
  if (click.b.dos.fear) {
    counts.bFearChecks++;
    expected.click.b.fear = null;
  }
  const { rows, changed } = withoutDefenderFear(js, click);
  if (changed) counts.defenderFearDivergence.push(name);
  let previous = null;
  expected.phases = rows.length ? rows.map(row => {
    if (row.mode === 'feared') {
      if (row.label !== 'Attacker Cause Fear') counts.quirks.fearLabels++;
      return { ...row, label: 'Attacker Cause Fear' };
    }
    let fixed = row;
    if (row.label === 'Wall of Fire') {
      const defDestroyPct = previous ? previous.defDestroyPct : 0;
      if (defDestroyPct !== row.defDestroyPct) counts.quirks.wallOfFireDestroyed++;
      fixed = { ...row, defDestroyPct };
    }
    previous = fixed;
    return fixed;
  }) : null;
  if (js.aDestroyPct === undefined && !js.unsupported) {
    counts.quirks.endDestroyed++;
    expected.aDestroyPct = reaches(js.totalDmgToA, js.aRemHP);
    expected.bDestroyPct = reaches(js.totalDmgToB, js.bRemHP);
  }
  if (js.refusal) {
    counts.quirks.refusalHP++;
    expected.aHP = click.a.hp;
    expected.bHP = click.b.hp;
  }
  if (click.a.dos.blackSleep && !js.refusal && native.refusal) {
    counts.sleepShadowsRefusal.push(name);
    for (const key of ['refusal', 'aHP', 'bHP']) { delete expected[key]; delete actual[key]; }
  }
  return { expected, actual };
}

function newCounts() {
  return { cards: 0, pending: 0, compared: 0, refused: 0, unsupported: 0, phaseRows: 0,
    riderRows: 0, chainedRiderRows: 0, calls: 0, bFearChecks: 0, sleepShadowsRefusal: [],
    defenderFearDivergence: [], documentedDivergence: [], matrixChecked: 0, mismatched: 0,
    quirks: { fearLabels: 0, wallOfFireDestroyed: 0, endDestroyed: 0, refusalHP: 0 } };
}

// The card's options for resolveCombat, as recalculate() (Calculator/ui.js) passes them.
function resolveOptions(globals) {
  return { isRanged: globals.rangedCheck, version: globals.version,
    wallOfFire: globals.wallOfFire, chaosConjunction: globals.chaosConjunction,
    riderChains: true };
}

// Both ports' card on the prepared cards `prepared`: the JavaScript port's click and
// resolveCombat, and the native card resolve, each timed.
function resolveBoth(prepared, globals) {
  let start = performance.now();
  const click = realm.portResolvePrepared(prepared);
  if (!click.supported) return { click };
  const js = realm.resolveCombat(click.a, click.b, resolveOptions(globals));
  const jsMs = performance.now() - start;
  start = performance.now();
  const native = realm.dosNativeCardResolve(prepared.a, prepared.b);
  const nativeMs = performance.now() - start;
  return { click, js, native, jsMs, nativeMs };
}

// One card compared: its differences, or [] where the ports agree; null where the port does not
// execute it.
function compareCard(name, prepared, globals, counts, timings) {
  counts.cards++;
  const out = resolveBoth(prepared, globals);
  if (!out.click.supported) { counts.pending++; return null; }
  const { click, js, native } = out;
  const found = [];
  for (const side of ['a', 'b']) {
    const { dos, ...stats } = click[side];
    const why = deepDiff(stats, realm.dosPreparedStatView(prepared[side]), `${side} stat view`);
    if (why) found.push(why);
  }
  timings.push({ name, jsMs: out.jsMs, nativeMs: out.nativeMs });
  if (js.unsupported || native.unsupported) {
    counts.unsupported++;
    if (!js.unsupported || !native.unsupported) {
      found.push(`unsupported: JS ${JSON.stringify(js.unsupported)}, `
        + `native ${JSON.stringify(native.unsupported)}`);
    }
  } else {
    counts.compared++;
    if (native.refusal) counts.refused++;
    const { expected, actual } = expectedOf(name, js, click, native, counts);
    const rows = [...(expected.phases || []).flatMap(row => row.riders || []),
      ...(expected.riders || [])];
    counts.phaseRows += (expected.phases || []).length;
    counts.riderRows += rows.length;
    counts.chainedRiderRows += rows.filter(row => row.chains).length;
    counts.calls += ['a', 'b'].reduce((sum, side) =>
      sum + Object.keys(expected.click[side].calls).length, 0);
    const why = deepDiff(expected, actual, 'card');
    if (why) found.push(why);
  }
  return { found, native };
}

// The sampled cell's native matrix facts against the native card `native` of its pair.
function matrixDiffers(cell, native) {
  const facts = cell.native;
  if (!facts) return ['the matrix ran no native pair where the card is supported'];
  if (native.unsupported) return [];
  const found = [];
  const refused = !!native.refusal;
  if ((facts.pair === 1) !== refused) {
    found.push(`matrix pair status ${facts.pair}, card refusal `
      + JSON.stringify(refused ? native.refusal.message : null));
  } else if (refused && cell.note !== native.refusal.message) {
    found.push(`matrix refusal note ${JSON.stringify(cell.note)}, card `
      + JSON.stringify(native.refusal.message));
  }
  if (facts.pair === 0 && facts.solve === 0) {
    if (facts.caps[0] !== native.aRemHP || facts.caps[1] !== native.bRemHP) {
      found.push(`matrix caps ${facts.caps}, card ${[native.aRemHP, native.bRemHP]}`);
    }
    [native.totalDmgToA, native.totalDmgToB].forEach((dist, side) => {
      const mean = realm.expectedDamage(dist);
      if (!(Math.abs(facts.means[side] - mean) <= TOLERANCE * Math.max(1, Math.abs(mean)))) {
        found.push(`matrix mean to ${side ? 'B' : 'A'} ${facts.means[side]}, card ${mean}`);
      }
    });
  }
  return found;
}

// The supported MoM 1.31 fixtures' card states.
function corpusCards() {
  const presetVersions = realm.presetVersionsFromTestTree(realm.TEST_TREE);
  const cards = [];
  for (const [name, preset] of Object.entries(realm.PRESETS)) {
    const state = realm.presetToCardState(name, preset, { version: VERSION, presetVersions });
    if (state.globals.version === VERSION) cards.push({ name, state });
  }
  return cards;
}

// The card as the page computes it, timed: both cards prepared, traced, with their stat views;
// then the JavaScript port's click and resolveCombat, against the native card resolve. The
// median of `repeat` runs after one warm-up.
function cardLatency(state, repeat) {
  const run = () => {
    let start = performance.now();
    const prepared = realm.portPrepareCards(state.a, state.b, state.globals, { trace: true });
    realm.dosPreparedStatView(prepared.a);
    realm.dosPreparedStatView(prepared.b);
    const prepMs = performance.now() - start;
    start = performance.now();
    const click = realm.portResolvePrepared(prepared);
    if (!click.supported) throw new Error('Latency: the card is not supported');
    realm.resolveCombat(click.a, click.b, resolveOptions(state.globals));
    const jsMs = performance.now() - start;
    start = performance.now();
    realm.dosNativeCardResolve(prepared.a, prepared.b);
    return { prepMs, jsMs, nativeMs: performance.now() - start };
  };
  run();
  const runs = Array.from({ length: repeat }, run);
  const median = key => {
    const sorted = runs.map(r => r[key]).sort((x, y) => x - y);
    return sorted[Math.floor(sorted.length / 2)];
  };
  return { prepMs: median('prepMs'), jsMs: median('jsMs'), nativeMs: median('nativeMs') };
}

const round = ms => Math.round(ms * 10) / 10;
function printLatency(rows) {
  console.log('latency, median ms (preparation, traced | JS click + resolveCombat | native card):');
  for (const { name, prepMs, jsMs, nativeMs } of rows) {
    console.log(`  ${name}: ${round(prepMs)} | ${round(jsMs)} | ${round(nativeMs)}`
      + ` (JS/native ${round(jsMs / Math.max(nativeMs, 1e-3))}x)`);
  }
}

function printSummary(counts, failures, timings) {
  console.log(JSON.stringify(counts));
  const total = key => round(timings.reduce((sum, t) => sum + t[key], 0));
  console.log(`time: JS ${total('jsMs')} ms, native ${total('nativeMs')} ms summed`);
  for (const t of [...timings].sort((x, y) => y.jsMs - x.jsMs).slice(0, 5)) {
    console.log(`  slowest JS: ${t.name}: JS ${round(t.jsMs)} ms, native ${round(t.nativeMs)} ms`);
  }
  for (const failure of failures.slice(0, 30)) {
    console.error(`FAIL ${failure.name}: ${failure.failures.slice(0, 6).join('; ')}`);
  }
  if (failures.length > 30) console.error(`... ${failures.length - 30} more`);
  if (!counts.compared) {
    console.error('native_card_parity: no card was compared.');
    process.exitCode = 1;
  } else if (failures.length) {
    console.error(`native_card_parity: ${failures.length} card(s) differ.`);
    process.exitCode = 1;
  } else {
    console.log('native_card_parity: the native card equals the JavaScript port on every compared card.');
  }
}

function runCorpus() {
  bindRealm();
  const counts = newCounts();
  const failures = [];
  const timings = [];
  const cards = corpusCards();
  for (const { name, state } of cards) {
    const prepared = realm.portPrepareCards(state.a, state.b, state.globals, { trace: true });
    const result = compareCard(name, prepared, state.globals, counts, timings);
    if (result && result.found.length) {
      counts.mismatched++;
      failures.push({ name, failures: result.found });
    }
  }
  printSummary(counts, failures, timings);
  if (process.argv.includes('--latency')) {
    const named = process.argv.slice(2).filter((arg, i, all) => !arg.startsWith('--')
      && !['--repeat', '--top'].includes(all[i - 1]));
    const top = Number(argument('--top', 5));
    const names = named.length ? named
      : [...timings].sort((x, y) => y.jsMs - x.jsMs).slice(0, top).map(t => t.name);
    const repeat = Number(argument('--repeat', 5));
    printLatency(names.map(name => {
      const card = cards.find(c => c.name === name);
      if (!card) throw new Error(`no MoM 1.31 fixture ${name}`);
      return { name, ...cardLatency(card.state, repeat) };
    }));
  }
}

// The sampled pairs of the file a --matrix run writes, in order, each named.
function* filePairs(file, harness) {
  for (const run of JSON.parse(fs.readFileSync(file, 'utf8'))) {
    for (const cell of run.cells) {
      yield { workload: run.workload, name: `${run.workload} ${cell.a} -> ${cell.b}`,
        ...harness.cardPair(run, cell) };
    }
  }
}

// A child of --matrix: the pairs of file `--pairs` whose position is `k` modulo `n` of
// `--shard k/n`, compared; the result is the last stdout line.
function runShard() {
  bindRealm();
  const harness = require('./matrix_node_harness');
  const [k, n] = argument('--shard').split('/').map(Number);
  const counts = newCounts();
  const failures = [];
  const timings = [];
  const preparePair = harness.cardPairPreparer();
  let position = 0;
  for (const pair of filePairs(argument('--pairs'), harness)) {
    if (position++ % n !== k) continue;
    const prepared = preparePair(pair);
    const result = compareCard(pair.name, prepared, pair.globals, counts, timings);
    const found = result ? [...result.found] : [];
    if (result) {
      counts.matrixChecked++;
      found.push(...matrixDiffers(pair.cell, result.native));
    } else if (pair.cell.native) found.push('the card is unsupported where the matrix ran a native pair');
    if (found.length && MATRIX_DIVERGENCES.has(pair.name)) {
      counts.documentedDivergence.push(`${pair.name}: ${found[0]}`);
    } else if (found.length) {
      counts.mismatched++;
      failures.push({ name: pair.name, failures: found });
    }
  }
  console.log('SHARD ' + JSON.stringify({ counts, failures, timings }));
}

function runChild(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [__filename, ...args], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.on('error', reject);
    child.on('close', code => {
      const line = out.split('\n').find(text => text.startsWith('SHARD '));
      if (code !== 0 || !line) reject(new Error(`native_card_parity shard ${args.join(' ')} exited ${code}`));
      else resolve(JSON.parse(line.slice('SHARD '.length)));
    });
  });
}

async function runMatrix() {
  const harness = require('./matrix_node_harness');
  const every = Number(argument('--every', harness.CARD_SAMPLE_EVERY));
  const jobs = Number(argument('--jobs', Math.max(1, os.availableParallelism() - 1)));
  if (!(jobs >= 1)) throw new Error('Invalid --jobs');
  const started = performance.now();
  const sampled = [];
  const runs = new Map();
  try {
    for (const [position, workload] of harness.matrixWorkloadRuns(VERSION, process.argv).entries()) {
      const [mode, settings] = workload.split(':');
      const run = await harness.runMatrixWorkload(VERSION, mode, settings, { deadlineMs: null });
      runs.set(workload, run);
      // Each workload's sample starts at its own offset, so the workloads sample different pairs.
      const cells = harness.sampledCardPairs(run, every, position).map(pair => pair.cell);
      sampled.push({ workload, dimensions: run.dimensions, cards: run.cards, cells });
      console.log(`${workload}: ${run.cells.length} cells, ${cells.length} sampled `
        + `(every ${every}th from ${position % every}); matrix ${Math.round(run.elapsedMs)} ms`);
    }
  } finally { harness.closeMatrixRealm(); }
  const pairCount = sampled.reduce((sum, run) => sum + run.cells.length, 0);
  const file = path.join(os.tmpdir(), `native-card-parity-pairs-${process.pid}.json`);
  fs.writeFileSync(file, JSON.stringify(sampled));
  let shards;
  try {
    shards = await Promise.all(Array.from({ length: jobs },
      (_, k) => runChild(['--pairs', file, '--shard', `${k}/${jobs}`])));
  } finally { fs.unlinkSync(file); }
  const counts = newCounts();
  const failures = [];
  const timings = [];
  for (const shard of shards) {
    for (const [key, value] of Object.entries(shard.counts)) {
      if (Array.isArray(value)) counts[key] = counts[key].concat(value);
      else if (typeof value === 'object') {
        for (const [part, n] of Object.entries(value)) counts[key][part] += n;
      } else counts[key] += value;
    }
    failures.push(...shard.failures);
    timings.push(...shard.timings);
  }
  console.log(`${pairCount} pairs over ${jobs} jobs; ${Math.round((performance.now() - started) / 1000)} s elapsed`);
  printSummary(counts, failures, timings);
  if (process.argv.includes('--latency')) {
    // The harness realm holds the sources this realm's bindings read.
    realm = vm.runInThisContext(`({ portPrepareCards, portResolvePrepared, resolveCombat,
      dosNativeCardResolve, dosPreparedStatView })`);
    const top = Number(argument('--top', 5));
    const repeat = Number(argument('--repeat', 5));
    // A named pair is `mode:workload|attacker|defender`, looked up among all the run's cells.
    const named = process.argv.slice(2).filter(arg => arg.includes('|'));
    const chosen = named.length ? named.map(text => {
      const [workload, a, b] = text.split('|');
      const run = runs.get(workload);
      if (!run) throw new Error(`Latency: workload ${workload} was not run`);
      const pair = harness.sampledCardPairs(run, 1).find(p => p.cell.a === a && p.cell.b === b);
      if (!pair) throw new Error(`Latency: no cell ${text}`);
      return { name: text, ...pair };
    }) : [...timings].sort((x, y) => y.jsMs - x.jsMs).slice(0, top).map(t => {
      const workload = t.name.split(' ')[0];
      const run = runs.get(workload);
      return { name: t.name, ...harness.sampledCardPairs(run, 1)
        .find(p => t.name === `${workload} ${p.cell.a} -> ${p.cell.b}`) };
    });
    printLatency(chosen.map(pair => ({ name: pair.name,
      ...cardLatency({ a: pair.a, b: pair.b, globals: pair.globals }, repeat) })));
  }
}

if (process.argv.includes('--shard')) runShard();
else if (process.argv.includes('--matrix')) {
  runMatrix().catch(error => { console.error(error); process.exitCode = 1; });
} else runCorpus();
