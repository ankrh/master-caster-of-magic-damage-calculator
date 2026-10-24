'use strict';

// Every shipped preset, evaluated headlessly: `TESTS.md` entry 1. Run: `node tools/preset_checks.js`
// [--workers=N] [--slowest[=N]].
//
// The Node twin of the browser's `runTests()` (`Calculator/ui_state.js`), which
// `tests/preset-equivalence-gate.spec.js` drives: the same claim over the same corpus at the same
// tolerance. Each fixture runs through `presetToCardState`, the engine port's preparation and the
// native card (`tools/preset_evaluation.js`); its `expected` block is read by the page's own
// `presetExpectation` (`Calculator/presets.js`), which halts on a misspelled field and on a mean
// stated without its spread. A fixture the card does not compute is pending: listed and counted
// per version with the inputs that kept it out, neither passed nor failed. A fixture whose card
// states an invalid matchup with no result, which a unit's preparation reports
// (`dosNativeCard`), publishes no number and is listed and counted apart in the same way; an
// invalid matchup the click reports publishes its zero damage, which is compared as a refused
// attack's is.
//
// Each fixture's traced run is read as well (`tracedRunFailures`): the sites its preparations'
// write logs and its click trace name, the two gating passes of `presetToCardState`, and the
// ranged mode it leaves.
//
// Each fixture is applied over the applier's own starting card under the page's start version, not
// over the previous fixture's finished card, so the corpus is split across worker threads, one
// fixture at a time to whichever worker is free.

const os = require('os');
const {
  Worker, isMainThread, parentPort, workerData,
} = require('worker_threads');
const { bindings, defaultSelectedVersion } = require('./calculator_sources');
const {
  prepareRealm, resolvePreset, publishedMoments,
} = require('./preset_evaluation');
const { nativeSites } = require('./port_site_audit');

// `runTests(tolerance)`'s default: the two runners check the same claim only if they agree on it.
const TOLERANCE = 0.002;

// --- The comparison ---------------------------------------------------------------------------

// `runTests`' comparison: each side's rounded mean and standard deviation within TOLERANCE of the
// stated pair, and each category and healing pair, whose absence `presetExpectation` reads as its
// default. `comparisons` counts the side moments compared, so a fixture whose block states no mean
// compares nothing and is not counted as checked.
function judge(name, preset, evaluated, error, runFailures, readExpectation) {
  const hasExpectedBlock = Boolean(preset && preset.expected);
  if (error) {
    return { name, pass: false, checked: true, comparisons: 0, error, categoryFailures: [],
      runFailures: [] };
  }
  const expected = readExpectation(name, preset);
  if (evaluated.pending) {
    return { name, pass: runFailures.length === 0, checked: false, pending: evaluated.pending,
      version: evaluated.state.version, comparisons: 0, categoryFailures: [], runFailures };
  }
  if (evaluated.invalid) {
    return { name, pass: runFailures.length === 0, checked: false,
      invalid: evaluated.invalid.map(statement => statement.reason),
      version: evaluated.state.version, comparisons: 0, categoryFailures: [], runFailures };
  }
  const { comparedA, comparedB } = expected;
  const errA = comparedA ? Math.abs(evaluated.dmgToA - expected.dmgToA) : 0;
  const errB = comparedB ? Math.abs(evaluated.dmgToB - expected.dmgToB) : 0;
  const errSdA = comparedA ? Math.abs(evaluated.sdToA - expected.sdDmgToA) : 0;
  const errSdB = comparedB ? Math.abs(evaluated.sdToB - expected.sdDmgToB) : 0;
  // A fixture with no `expected` property asserts nothing, categories included.
  const categoryFailures = [];
  for (const claim of hasExpectedBlock ? Object.values(expected.categories) : []) {
    const observed = evaluated.categories[claim.side][claim.metric];
    if (!(Math.abs(observed.mean - claim.mean) < TOLERANCE)
      || !(Math.abs(observed.sd - claim.sd) < TOLERANCE)) {
      categoryFailures.push(`${claim.meanField}=${observed.mean} (expected ${claim.mean}), `
        + `${claim.sdField}=${observed.sd} (expected ${claim.sd})`);
    }
  }
  return {
    name,
    pass: errA < TOLERANCE && errB < TOLERANCE && errSdA < TOLERANCE && errSdB < TOLERANCE
      && categoryFailures.length === 0 && runFailures.length === 0,
    checked: comparedA || comparedB,
    hasExpectedBlock,
    comparisons: expected.comparisons,
    categoryComparisons: hasExpectedBlock ? expected.categoryComparisons : 0,
    error: null,
    dmgToA: evaluated.dmgToA, expectedA: expected.dmgToA, errA: +errA.toFixed(4),
    dmgToB: evaluated.dmgToB, expectedB: expected.dmgToB, errB: +errB.toFixed(4),
    sdToA: evaluated.sdToA, expectedSdA: expected.sdDmgToA, errSdA: +errSdA.toFixed(4),
    sdToB: evaluated.sdToB, expectedSdB: expected.sdDmgToB, errSdB: +errSdB.toFixed(4),
    categoryFailures,
    runFailures,
  };
}

// --- The traced run ---------------------------------------------------------------------------

// The bindings the traced-run claims read, beside the evaluation's own (`REALM_BINDINGS`).
const RUN_BINDINGS = [
  'globalEnchantmentAllowedForVersion', 'globalField', 'fieldOffValue', 'fieldControlValue',
  'abilityUiDefs', 'abilityVersionGated', 'versionGatedClearedValue', 'heroTalentControlsOffered',
];

// What a fixture's resolution leaves that no published number shows:
//   - both of `presetToCardState`'s gating passes ran: no global the version disallows and no
//     version-gated ability on either side holds anything but its off value, and neither side
//     keeps an extra hero talent pick its version does not offer;
//   - on a computed fixture (neither pending nor an invalid matchup with no result), ranged mode
//     stands exactly where the fixture ticks it;
//   - on a computed fixture, every site its preparations' write logs and its click trace name
//     (`dosNativeTrace`, read before the engine module's next call) is one `port_site_audit.js`
//     collects from `native/` (`sites`), and the run names at least one.
// A value the card's translation states (a `stated:` site) is the translation's, not a routine's.
function tracedRunFailures(realm, run, preset, resolved, sites) {
  const { state, prepared } = resolved;
  const failures = [];
  for (const field of Object.keys(state.globals)) {
    if (field === 'version' || field === 'perSide') continue;
    if (run.globalEnchantmentAllowedForVersion(field, state.version)) continue;
    const def = run.globalField(field);
    if (state.globals[field] !== run.fieldControlValue(def, run.fieldOffValue(def))) {
      failures.push(`global ${field} survived the globals gating pass`);
    }
  }
  for (const side of ['a', 'b']) {
    for (const abil of run.abilityDefs) {
      if (!run.abilityVersionGated(abil, state.version)) continue;
      const held = state[side].abilities[abil.uiKey || abil.key];
      if (held !== run.versionGatedClearedValue(abil, state.version)) {
        failures.push(`side ${side}: gated ${abil.key} holds ${JSON.stringify(held)}`);
      }
    }
    const extras = state[side].hero && state[side].hero.extraTalents;
    if (extras && Object.keys(extras).length && !run.heroTalentControlsOffered(state.version)) {
      failures.push(`side ${side}: extra hero talents ${JSON.stringify(extras)} survived the gating pass`);
    }
  }
  if (resolved.pending || resolved.invalid) return failures;
  if (state.globals.rangedCheck !== !!preset.rangedCheck) {
    failures.push('ranged mode disagrees with the fixture');
  }
  const traced = new Set();
  for (const entry of [...prepared.a.log, ...prepared.b.log]) {
    if (!entry.site.startsWith('stated:')) traced.add(entry.site);
  }
  for (const entry of realm.dosNativeTrace(realm.dosEngineRoutines(state.globals.version))) {
    if (entry.kind === 'STORE' || entry.kind === 'VALUE') traced.add(entry.site);
  }
  if (traced.size === 0) failures.push('the traced run names no site');
  for (const site of traced) {
    if (!sites.has(site)) {
      failures.push(`the traced run names ${site}, which no site in native/ states`);
    }
  }
  return failures;
}

// --- Worker side -----------------------------------------------------------------------------

function runWorker() {
  const { startVersion, sites: siteList } = workerData;
  const { realm, context } = prepareRealm(startVersion);
  const run = bindings(context, RUN_BINDINGS);
  run.abilityDefs = run.abilityUiDefs();
  const sites = new Set(siteList);
  parentPort.on('message', message => {
    if (message.done) { parentPort.close(); return; }
    const { name } = message;
    const preset = realm.PRESETS[name];
    let evaluated = null;
    let runFailures = [];
    let error = null;
    const started = Date.now();
    try {
      const resolved = resolvePreset(realm, name, preset);
      // First, while the engine module still holds this click's trace.
      runFailures = tracedRunFailures(realm, run, preset, resolved, sites);
      evaluated = resolved.pending ? { state: resolved.state, pending: resolved.pending }
        : resolved.invalid ? { state: resolved.state, invalid: resolved.invalid }
          : { state: resolved.state, ...publishedMoments(realm, name, resolved.result) };
    } catch (err) {
      error = String((err && err.message) || err);
    }
    parentPort.postMessage({
      result: judge(name, preset, evaluated, error, runFailures, realm.presetExpectation),
      ms: Date.now() - started,
    });
  });
  parentPort.postMessage({ ready: true, corpus: Object.keys(realm.PRESETS) });
}

// --- Main thread -----------------------------------------------------------------------------

function parseArgs(argv) {
  const options = { workers: null, slowest: 0 };
  for (const arg of argv) {
    const [flag, value] = arg.split('=');
    if (flag === '--workers') options.workers = Number(value);
    else if (flag === '--slowest') options.slowest = Number(value || 10);
    else throw new Error(`preset_checks: '${arg}' is not one of --workers=N, --slowest[=N].`);
  }
  if (options.workers !== null && (!Number.isInteger(options.workers) || options.workers < 1)) {
    throw new Error(`preset_checks: --workers=${options.workers} is not a positive integer.`);
  }
  return options;
}

// One fixture at a time to whichever worker is idle: the corpus is dominated by a few heavy
// fixtures, and static shards would let one shard holding two of them decide the wall clock.
function runParallel(names, startVersion, sites, workerCount) {
  return new Promise((resolve, reject) => {
    const results = [];
    const timings = [];
    let next = 0;
    let live = workerCount;
    let settled = false;
    const fail = err => {
      if (settled) return;
      settled = true;
      reject(err instanceof Error ? err : new Error(String(err)));
    };
    const hand = worker => {
      if (next >= names.length) { worker.postMessage({ done: true }); return; }
      worker.postMessage({ name: names[next++] });
    };
    for (let i = 0; i < workerCount; i++) {
      const worker = new Worker(__filename, { workerData: { startVersion, sites } });
      worker.on('message', message => {
        if (message.ready) {
          // Each worker loads the manifest itself; a run covers the main thread's list, so the
          // two are compared rather than trusted.
          if (message.corpus.join('\n') !== names.join('\n')) {
            fail(new Error('preset_checks: a worker loaded a different corpus from the main '
              + `thread (${message.corpus.length} fixtures against ${names.length}).`));
            return;
          }
          hand(worker);
          return;
        }
        results.push(message.result);
        timings.push({ name: message.result.name, ms: message.ms });
        hand(worker);
      });
      worker.on('error', err => fail(err));
      worker.on('exit', code => {
        if (code !== 0) { fail(new Error(`preset_checks: a worker exited with code ${code}.`)); return; }
        live -= 1;
        if (live === 0 && !settled) {
          settled = true;
          if (results.length !== names.length) {
            reject(new Error(`preset_checks: the workers returned ${results.length} results for `
              + `${names.length} fixtures, so the corpus was not fully evaluated.`));
            return;
          }
          resolve({ results, timings });
        }
      });
    }
  });
}

function report(names, results, timings, options, elapsedMs, workerCount) {
  const byName = new Map(results.map(result => [result.name, result]));
  const ordered = names.map(name => {
    if (!byName.has(name)) throw new Error(`preset_checks: no result came back for '${name}'.`);
    return byName.get(name);
  });
  const checked = ordered.filter(result => result.checked);
  const pending = ordered.filter(result => result.pending);
  const invalid = ordered.filter(result => result.invalid);
  const unchecked = ordered.filter(result => !result.checked && !result.pending && !result.invalid);
  // Every result, not only the checked ones: a fixture can compare no side total and still fail
  // a category pair.
  const failures = ordered.filter(result => !result.pass);
  const comparisons = ordered.reduce((total, result) => total + result.comparisons, 0);
  if (checked.length === 0 || comparisons === 0) {
    throw new Error(`preset_checks: ${ordered.length} fixtures were evaluated and `
      + `${comparisons} numeric comparisons were made, so this run checked nothing while `
      + 'reporting a pass. An `expected` block stating no mean is not a check.');
  }
  const categoryComparisons = ordered.reduce(
    (total, result) => total + (result.categoryComparisons || 0), 0);

  if (options.slowest > 0) {
    const slowest = [...timings].sort((x, y) => y.ms - x.ms).slice(0, options.slowest);
    console.error(`slowest ${slowest.length}: `
      + slowest.map(entry => `${entry.name} ${entry.ms}ms`).join(', '));
  }
  if (unchecked.length) {
    console.error(`${unchecked.length} fixture(s) state no \`expected\` block and were evaluated `
      + `but not checked: ${unchecked.map(result => result.name).join(', ')}`);
  }

  // The pending count and inputs per version: which fixtures the port does not execute yet, and
  // how many of them each unsupported input keeps out.
  const pendingByVersion = {};
  for (const result of pending) {
    const entry = pendingByVersion[result.version]
      || (pendingByVersion[result.version] = { fixtures: 0, inputs: {} });
    entry.fixtures += 1;
    for (const input of result.pending) entry.inputs[input] = (entry.inputs[input] || 0) + 1;
  }
  for (const [version, entry] of Object.entries(pendingByVersion)) {
    const inputs = Object.entries(entry.inputs).sort((x, y) => y[1] - x[1])
      .map(([input, count]) => `${count} ${input}`);
    console.error(`${version}: ${entry.fixtures} pending; inputs: ${inputs.join('; ')}`);
  }
  // The invalid matchups with no result, per version, by name.
  const invalidByVersion = {};
  for (const result of invalid) {
    (invalidByVersion[result.version] || (invalidByVersion[result.version] = [])).push(result);
  }
  for (const [version, results] of Object.entries(invalidByVersion)) {
    console.error(`${version}: ${results.length} invalid matchup(s): `
      + results.map(result => `${result.name} (${result.invalid.join('; ')})`).join(', '));
  }

  const allPassed = failures.length === 0;
  console.log(JSON.stringify({
    allPassed,
    total: checked.length,
    pending: Object.fromEntries(Object.entries(pendingByVersion)
      .map(([version, entry]) => [version, entry.fixtures])),
    invalid: Object.fromEntries(Object.entries(invalidByVersion)
      .map(([version, results]) => [version, results.length])),
    comparisons,
    categoryComparisons,
    evaluated: ordered.length,
    elapsedMs,
    workers: workerCount,
    failures: failures.map(f => ({
      name: f.name, dmgToA: f.dmgToA, expectedA: f.expectedA, errA: f.errA,
      dmgToB: f.dmgToB, expectedB: f.expectedB, errB: f.errB,
      sdToA: f.sdToA, expectedSdA: f.expectedSdA, errSdA: f.errSdA,
      sdToB: f.sdToB, expectedSdB: f.expectedSdB, errSdB: f.errSdB, error: f.error,
      runFailures: f.runFailures,
    })),
  }));
  if (!allPassed) {
    const detail = failures.map(f => (f.error
      ? `  ${f.name}: threw — ${f.error}`
      : `  ${f.name}: A=${f.dmgToA} (expected ${f.expectedA}, err ${f.errA}), `
        + `B=${f.dmgToB} (expected ${f.expectedB}, err ${f.errB}), `
        + `sdA=${f.sdToA} (expected ${f.expectedSdA}, err ${f.errSdA}), `
        + `sdB=${f.sdToB} (expected ${f.expectedSdB}, err ${f.errSdB})`
        + (f.categoryFailures.length ? `; ${f.categoryFailures.join('; ')}` : '')
        + (f.runFailures.length ? `; ${f.runFailures.join('; ')}` : ''))).join('\n');
    console.error(`${failures.length}/${checked.length} presets FAILED:\n${detail}`);
    process.exitCode = 1;
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const startVersion = defaultSelectedVersion();
  const names = Object.keys(prepareRealm(startVersion).realm.PRESETS);
  if (names.length === 0) throw new Error('preset_checks: PRESETS is empty.');
  const workerCount = Math.min(options.workers || os.availableParallelism(), names.length);
  const started = Date.now();
  const sites = [...nativeSites().keys()];
  const { results, timings } = await runParallel(names, startVersion, sites, workerCount);
  report(names, results, timings, options, Date.now() - started, workerCount);
}

if (isMainThread) {
  main().catch(err => {
    console.error(err.stack || String(err));
    process.exit(1);
  });
} else {
  runWorker();
}
