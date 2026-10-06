'use strict';

// Runs the shipped matrix pipeline headlessly: `buildMatrixCache` (`Calculator/ui_matrix.js`) and
// the worker source it builds, with each matrix worker on a `worker_threads` thread, over the
// matrix workloads below. Used by `tools/matrix_native_digest.js` and
// `tools/matrix_native_parity.js`, and for its card states and pair sample by
// `tools/native_card_parity.js` and `tools/native_card_digest.js`; `tools/matrix_profile.js`
// reads the core workloads.
// Read by whoever runs or changes those tools.
//
// The process's own realm loads index.html's core sources and every page source but `ui.js` (the
// one with top-level DOM work), so the matrix rows, globals and options come from the page's own
// functions. The DOM they read is stubbed with a fresh page's values, and the custom rows' cards are
// a fresh page's (`buildDefaultCalculatorState`). A worker thread runs the page's worker
// source unchanged, with `importScripts` reading the repository's files, and instantiates the
// engine module this realm compiles (`dosEngineModule`, `Calculator/dos_native.js`).
//
// The thread hook records the native per-cell facts through the production boundary: the pair,
// solve and sample exports of the instance `dosEngineInstance` returns, whose calls it wraps, and
// the cell result reader (`dosNativeCellResultReader`).

const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { pathToFileURL, fileURLToPath } = require('url');
const { Worker: ThreadWorker } = require('worker_threads');
const { calculatorSources, repoRoot } = require('./calculator_sources');

// A workload is the matrix property rows it marks, `{ key, value }` per box (`a`, `b`, `global`),
// keyed as `matrixPropertyDef` (`Calculator/ui_matrix_properties.js`) keys them. The core
// workloads are the default run of both tools; `tools/matrix_profile.js` measures them in Chrome.
// RANGED_DISTANCE is the distance the ranged matrix shoots at where a workload states none.
const mark = (key, value = true) => Object.freeze({ key, value });
const workload = ({ a = [], b = [], global = [], modes = ['melee', 'ranged'] }) =>
  Object.freeze({ a: Object.freeze(a), b: Object.freeze(b), global: Object.freeze(global),
    modes: Object.freeze(modes) });
const MATRIX_WORKLOADS = Object.freeze({
  default: workload({}),
  bless: workload({ a: [mark('bless')], b: [mark('bless')] }),
  haste: workload({ a: [mark('haste')], b: [mark('haste')] }),
  mixed: workload({ a: [mark('haste'), mark('flameBlade')], b: [mark('bless'), mark('stoneSkin')] }),
  blur: workload({ a: [mark('blur')], b: [mark('blur')] }),
});
const RANGED_DISTANCE = 2;

// The value classes the sweep states for each number control, which no control definition
// carries, from the control's definition and the page's constants. A number control the version
// offers and this table lacks halts the sweep.
// - damageTaken: damage within a first figure, damage that removes figures of most units, and
//   damage that leaves only the larger units standing. A unit it leaves no figure is unsupported
//   at preparation, so no larger class reaches the native module.
// - the received bonuses: both bounds and the smallest step either side of 0.
// - rangedDist: adjacent (1); the first -1 to-hit of BU_ProcessAttack's distance / 3 penalty (3)
//   and the first -2, which Long Range caps at -1 (6; `native/attack_calls.c`); the last
//   open-square distance, which lies on the other axis (21), and the first no square pair
//   realizes (22; `dosOpenSquarePair`). RANGED_DISTANCE is the default.
const SWEEP_NUMBER_VALUES = Object.freeze({
  damageTaken: () => [1, 5, 20],
  enchantment_resistanceToAll: ({ def }) => [def.min, -1, 1, def.max],
  enchantment_holyBonus: ({ def }) => [def.min, -1, 1, def.max],
  rangedDist: () => [1, 3, 6, 21, 22],
});

const THREAD_BOOTSTRAP = `
const { parentPort, workerData } = require('worker_threads');
const vm = require('vm');
const fs = require('fs');
const { fileURLToPath } = require('url');
globalThis.self = globalThis;
globalThis.importScripts = (...urls) => {
  for (const url of urls) {
    const file = fileURLToPath(url);
    vm.runInThisContext(fs.readFileSync(file, 'utf8'), { filename: file });
  }
};
globalThis.postMessage = message => parentPort.postMessage(message);
vm.runInThisContext(workerData.source, { filename: workerData.filename });
vm.runInThisContext(workerData.hook, { filename: 'matrix_node_harness hook' });
parentPort.on('message', data => {
  try { self.onmessage({ data }); }
  catch (error) { parentPort.postMessage({ harnessWorkerError: error.stack || String(error) }); }
});
`;

// Runs after the worker source, in its realm, so the handler's script-scope bindings
// (`nativeTransport`, `opts`, `preparations`) are visible here.
const TRACE_HOOK = `
(() => {
  const trace = [];
  let current = null;
  const instance = dosEngineInstance;
  dosEngineInstance = module => {
    const raw = instance(module);
    const cell = dosNativeCellResultReader(raw);
    const exports = { ...raw };
    exports.native_plan_pair = (a, b, ...rest) => {
      const status = raw.native_plan_pair(a, b, ...rest);
      const attacker = nativeTransport.unitPointers.a.indexOf(a);
      const defender = nativeTransport.unitPointers.b.indexOf(b);
      if (attacker < 0 || defender < 0) throw new Error('Harness trace: unknown native row pointer');
      current = { cell: attacker * opts.totalDefenders + defender + opts.defenderOffset, pair: status,
        admission: cell.admissionWords() };
      if (status === 0) {
        current.ranged = cell.ranged();
        current.caps = cell.caps();
      }
      trace.push(current);
      return status;
    };
    exports.native_plan_solve = deadline => {
      const status = raw.native_plan_solve(deadline);
      current.solve = status;
      if (status === 0) current.means = cell.means();
      return status;
    };
    exports.native_plan_sample = samples => {
      raw.native_plan_sample(samples);
      current.sample = { samples, seed: cell.sampleSeed(), means: cell.means() };
    };
    return exports;
  };
  const post = self.postMessage;
  self.postMessage = message => {
    if (message && message.ratios) message.harnessTrace = trace.splice(0);
    post(message);
  };
  // The JS port's means for given cells, from the prepared rows this worker was initialized with.
  const production = self.onmessage;
  self.onmessage = e => {
    if (e.data.type !== 'harness-js') return production(e);
    const results = e.data.cells.map(cell => {
      const attacker = preparations.attackers[Math.floor(cell / opts.totalDefenders)];
      const defender = preparations.defenders[cell % opts.totalDefenders - opts.defenderOffset];
      if (!attacker.supported || !defender.supported) return { cell, rowUnsupported: true };
      const pair = portResolvePrepared({ a: attacker, b: defender }, { matrixMeans: true });
      if (!pair.supported) return { cell, unsupported: pair.unsupported };
      const { refusal, exchange } = pair.a.dos;
      const out = { cell, refusal: refusal ? refusal.message : null,
        exchange: exchange ? { ranged: exchange.ranged, message: exchange.message } : null };
      const options = { ...opts, outputMode: 'means' };
      delete options.exactTimeoutMs;
      if (e.data.deadlineMs !== null) options.exactTimeoutMs = e.data.deadlineMs;
      const start = performance.now();
      try {
        const result = resolveCombat(pair.a, pair.b, options);
        if (result.unsupported) out.resolutionUnsupported = result.unsupported;
        else Object.assign(out, { means: [result.meanDmgToA, result.meanDmgToB],
          caps: [result.aRemHP, result.bRemHP] });
      } catch (error) {
        if (!(error instanceof CombatDeadlineExceeded)) throw error;
        out.deadline = true;
      }
      out.ms = performance.now() - start;
      return out;
    });
    post({ harnessJs: results });
  };
})();
`;

let realm = null;

function defineGlobal(name, value) {
  Object.defineProperty(globalThis, name, { value, writable: true, configurable: true });
}

// Loads the page into this process's realm once. The process is the harness's own.
function loadMatrixRealm(version, { workers } = {}) {
  if (realm) {
    if (realm.version !== version) throw new Error('Matrix harness: one version per process');
    return realm;
  }
  const { core, page, worker } = calculatorSources();
  const scripts = files => files.map(file => ({ src: pathToFileURL(path.join(repoRoot, file)).href }));
  const scopes = new Map([['script[data-scope="core"]', scripts(core)],
    ['script[data-scope="worker"]', scripts(worker)]]);
  const elements = new Map([
    ['gameVersion', { value: version, selectedOptions: [{ textContent: version }] }],
    ['aUnit', { value: 'custom' }],
    ['bUnit', { value: 'custom' }],
  ]);
  const baseURI = pathToFileURL(repoRoot + path.sep).href;
  defineGlobal('document', {
    baseURI,
    getElementById: id => elements.get(id) || null,
    querySelectorAll: selector => {
      if (!scopes.has(selector)) throw new Error(`Matrix harness: unstubbed selector ${selector}`);
      return scopes.get(selector);
    },
  });
  defineGlobal('window', globalThis);
  defineGlobal('navigator', { hardwareConcurrency: (workers || os.availableParallelism() - 1) + 1 });
  const blobs = new Map();
  defineGlobal('Blob', class { constructor(parts) { this.text = parts.join(''); } });
  URL.createObjectURL = blob => {
    const url = `blob:matrix-harness/${blobs.size}`;
    blobs.set(url, blob.text);
    return url;
  };
  const trace = [];
  const threads = new Set();
  defineGlobal('Worker', class {
    constructor(url) {
      const href = new URL(url, baseURI).href;
      const source = blobs.has(href) ? blobs.get(href) : fs.readFileSync(fileURLToPath(href), 'utf8');
      this.onmessage = this.onerror = this.onmessageerror = null;
      this.harnessReplies = [];
      this.thread = new ThreadWorker(THREAD_BOOTSTRAP, { eval: true,
        workerData: { source, filename: href, hook: TRACE_HOOK } });
      threads.add(this.thread);
      this.thread.on('message', data => {
        if (data && data.harnessWorkerError) {
          if (this.onerror) this.onerror({ message: data.harnessWorkerError });
          else throw new Error(data.harnessWorkerError);
          return;
        }
        if (data && data.harnessJs) { this.harnessReplies.shift()(data.harnessJs); return; }
        if (data && data.harnessTrace) {
          trace.push(...data.harnessTrace);
          delete data.harnessTrace;
        }
        if (this.onmessage) this.onmessage({ data });
      });
      this.thread.on('error', error => {
        if (this.onerror) this.onerror({ message: error.stack || String(error) });
        else throw error;
      });
    }
    postMessage(message) { this.thread.postMessage(message); }
    terminate() { threads.delete(this.thread); this.thread.terminate(); }
  });
  for (const file of [...core, ...page.filter(file => file !== 'Calculator/ui.js')]) {
    const absolute = path.join(repoRoot, ...file.split('/'));
    vm.runInThisContext(fs.readFileSync(absolute, 'utf8'), { filename: file });
  }
  const setters = vm.runInThisContext(`({
    setPropertyState: state => { matrixPropertyState = state; },
    setMode: mode => { activeMatrixMode = mode; },
    workerPool: () => matrixWorkerPool,
    // Script-scope constants, which this module's scope cannot name.
    constants: () => ({ DOS_REQUEST_ORDER, CITY_STATING_GLOBALS, MATRIX_GLOBAL_DEFS }),
  })`);
  loadUnitDatabase(version);
  populateUnitDropdown('aUnit', unitDatabases[version]);
  populateUnitDropdown('bUnit', unitDatabases[version]);
  // A fresh page's cards, as `buildDefaultCalculatorState` (`ui_state.js`) decides them.
  const fresh = buildDefaultCalculatorState(version);
  for (const prefix of ['a', 'b']) {
    const unit = unitDatabases[version].find(record => String(record.id) === fresh.selections[prefix]);
    elements.set(prefix + 'UnitSearch', { value: unit ? unit.name : '' });
  }
  globalThis.collectCardState = prefix => structuredClone(fresh[prefix]);
  realm = { version, trace, setters, threads };
  return realm;
}

// The matrix candidates of `box` under `mode`, as the page's property search offers them.
function offeredKeys(setters, box, mode) {
  setters.setMode(mode);
  try { return matrixPropertyCandidates(box).map(candidate => candidate.key); }
  finally { setters.setMode('melee'); }
}

// The values the sweep states for a control: every value but the off one, or for a number
// control its SWEEP_NUMBER_VALUES classes.
function sweepValues(def, constants) {
  if (def.type === 'bool') return [true];
  if (def.type === 'select') return def.options.slice(1).map(([value]) => value);
  const classes = SWEEP_NUMBER_VALUES[def.key];
  if (!classes) throw new Error(`Matrix harness: number control ${def.key} has no sweep values`);
  return classes({ def, ...constants });
}

// The sweep: one workload per value of every control the version's matrix offers, derived from the
// page's own property lists (`matrixPropertyCandidates`, `MATRIX_GLOBAL_DEFS`).
// - A unit control is marked on both cards, except a debuff (`DOS_REQUEST_ORDER`), which the
//   enemy casts: it is marked on card A alone and, separately, on card B alone, so neither side's
//   curse hides the other's (an attacker in Black Sleep makes no attack, so a Black Sleep on both
//   cards would never reach the defender's).
// - A global is marked alone. A city position means something only in a stated city, so each
//   city statement (each value of a `CITY_STATING_GLOBALS` control) runs with every pair of
//   positions; a `shownWhen` global (the Strategic defender) runs at each value it can take,
//   with every city statement and pair.
// - A workload naming a ranged-only global runs in ranged mode only.
const matrixSweeps = new Map();
function matrixSweepWorkloads(version) {
  if (matrixSweeps.has(version)) return matrixSweeps.get(version);
  const { setters } = loadMatrixRealm(version);
  const constants = setters.constants();
  const { DOS_REQUEST_ORDER, CITY_STATING_GLOBALS, MATRIX_GLOBAL_DEFS } = constants;
  const order = DOS_REQUEST_ORDER[version];
  if (!order) throw new Error(`Matrix harness: no request order for ${version}`);
  const sweep = {};
  const add = (name, rows) => {
    if (sweep[name] || MATRIX_WORKLOADS[name]) throw new Error(`Matrix harness: workload ${name} twice`);
    const modes = rows.global && rows.global.some(row => matrixPropertyDef('global', row.key).rangedOnly)
      ? ['ranged'] : ['melee', 'ranged'];
    sweep[name] = workload({ ...rows, modes });
  };
  const label = (key, value) => value === true ? key : `${key}=${value}`;
  const sideKeys = offeredKeys(setters, 'a', 'melee');
  if (JSON.stringify(offeredKeys(setters, 'b', 'melee')) !== JSON.stringify(sideKeys)) {
    throw new Error('Matrix harness: the attacker and defender lists offer different controls');
  }
  const positions = matrixPropertyDef('a', 'cityPosition').options.map(([value]) => value);
  for (const key of sideKeys) {
    if (key === 'cityPosition') continue;
    const def = matrixPropertyDef('a', key);
    const debuff = !!def.abil && order.debuffs.includes(def.abil.calcKey);
    for (const value of sweepValues(def, constants)) {
      if (debuff) {
        add(`a.${label(key, value)}`, { a: [mark(key, value)] });
        add(`b.${label(key, value)}`, { b: [mark(key, value)] });
      } else add(`ab.${label(key, value)}`, { a: [mark(key, value)], b: [mark(key, value)] });
    }
  }
  const globalKeys = [...new Set([...offeredKeys(setters, 'global', 'melee'),
    ...offeredKeys(setters, 'global', 'ranged')])];
  const cityStatements = [];
  for (const key of globalKeys) {
    const def = matrixPropertyDef('global', key);
    for (const value of sweepValues(def, constants)) {
      if (key in CITY_STATING_GLOBALS) cityStatements.push(mark(key, value));
      else add(`global.${label(key, value)}`, { global: [mark(key, value)] });
    }
  }
  const dependents = MATRIX_GLOBAL_DEFS.filter(def => def.shownWhen
    && globalEnchantmentAllowedForVersion(def.key, version));
  const variants = [[], ...dependents.flatMap(def => sweepValues(def, constants).map(value => [mark(def.key, value)]))];
  for (const variant of variants) for (const statement of cityStatements) {
    for (const a of positions) for (const b of positions) {
      const name = ['city', ...variant.map(row => label(row.key, row.value)),
        label(statement.key, statement.value), `${a}-${b}`].join('.');
      add(name, { a: [mark('cityPosition', a)], b: [mark('cityPosition', b)],
        global: [statement, ...variant] });
    }
  }
  const frozen = Object.freeze(sweep);
  matrixSweeps.set(version, frozen);
  return frozen;
}

// The workload `name`: a core one, or one of the version's sweep.
function matrixWorkload(version, name) {
  const found = MATRIX_WORKLOADS[name] || matrixSweepWorkloads(version)[name];
  if (!found) throw new Error(`Matrix harness: unknown workload ${name}`);
  return found;
}

// The `mode:name` runs a tool's command line selects: `--workloads mode:name,...`, or the core
// workloads in each of their modes, followed with `--sweep` by the sweep's.
function matrixWorkloadRuns(version, argv) {
  const index = argv.indexOf('--workloads');
  const sweep = argv.includes('--sweep');
  const runs = workloads => Object.entries(workloads)
    .flatMap(([name, marked]) => marked.modes.map(mode => `${mode}:${name}`));
  if (index >= 0 && sweep) throw new Error('--sweep and --workloads exclude each other');
  if (index >= 0 && argv[index + 1] === undefined) throw new Error('--workloads needs a value');
  const selected = index >= 0 ? argv[index + 1].split(',')
    : runs(MATRIX_WORKLOADS).concat(sweep ? runs(matrixSweepWorkloads(version)) : []);
  for (const run of selected) {
    const [mode, name] = run.split(':');
    if (!matrixWorkload(version, name).modes.includes(mode)) throw new Error(`Unknown workload ${run}`);
  }
  return selected;
}

// One full matrix run. `deadlineMs` is the per-cell exact deadline: undefined keeps the page's
// own default, null runs every cell exactly. Each row the workload marks must be one the matrix
// offers the version in `mode`, at a value its control offers.
async function runMatrixWorkload(version, mode, settings, { deadlineMs, workers } = {}) {
  if (!['melee', 'ranged'].includes(mode)) throw new Error(`Matrix harness: unknown mode ${mode}`);
  const { trace, setters } = loadMatrixRealm(version, { workers });
  const marked = matrixWorkload(version, settings);
  if (!marked.modes.includes(mode)) throw new Error(`Matrix harness: workload ${settings} has no ${mode} run`);
  const state = { a: [], b: [], global: [], _seeded: true };
  for (const box of ['a', 'b', 'global']) {
    const offered = new Set(offeredKeys(setters, box, mode));
    for (const { key, value } of marked[box]) {
      const def = matrixPropertyDef(box, key);
      if (!def || !(offered.has(key) || def.shownWhen && globalEnchantmentAllowedForVersion(key, version))) {
        throw new Error(`Matrix harness: ${settings} marks ${box} ${key}, which the ${version} ${mode} matrix does not offer`);
      }
      state[box].push({ key, enabled: true, value });
    }
  }
  if (mode === 'ranged' && !state.global.some(row => row.key === 'rangedDist')) {
    state.global.push({ key: 'rangedDist', enabled: true, value: RANGED_DISTANCE });
  }
  assertMatrixValuesOffered(state, `Matrix harness workload ${settings}`);
  if (deadlineMs !== undefined && deadlineMs !== null) state.exactTimeoutMs = deadlineMs;
  setters.setPropertyState(state);
  for (const row of state.global) {
    const def = matrixPropertyDef('global', row.key);
    if (def.shownWhen && !def.shownWhen()) {
      throw new Error(`Matrix harness: ${settings} marks ${row.key} where the matrix does not show it`);
    }
  }
  const options = matrixCombatOptions;
  if (deadlineMs === null) {
    globalThis.matrixCombatOptions = matrixMode => {
      const result = options(matrixMode);
      delete result.exactTimeoutMs;
      return result;
    };
  }
  trace.length = 0;
  const start = performance.now();
  let cache;
  try {
    cache = await buildMatrixCache(matrixEnchantmentRows('a'), matrixEnchantmentRows('b'), mode);
  } finally { globalThis.matrixCombatOptions = options; }
  const elapsedMs = performance.now() - start;
  // The card states and globals each cell's pair is prepared from, as the card would take them.
  const cards = { attackers: cache.rows.map(row => row.info.state),
    defenders: cache.defenders.map(row => row.state),
    globals: matrixGlobalsForSide('a', mode, version) };
  const defenders = cache.defenders.length;
  const native = new Map();
  for (const entry of trace.splice(0)) {
    if (native.has(entry.cell)) throw new Error(`Matrix harness: cell ${entry.cell} traced twice`);
    native.set(entry.cell, entry);
  }
  const cells = [];
  cache.rows.forEach((row, r) => row.cells.forEach((cell, c) => {
    const index = r * defenders + c;
    const traced = native.get(index);
    if (traced) delete traced.cell;
    cells.push({ index, a: row.info.label, b: cache.defenders[c].label, ratio: cell.ratio,
      unsupported: cell.unsupported, note: cell.note, sampled: cell.sampled, refused: cell.refused,
      native: traced || null });
  }));
  return { mode, settings, deadlineMs, elapsedMs,
    dimensions: [cache.rows.length, defenders], cells, cards };
}

// The cell `cell` of `run` with the two card states and the globals of its pair.
function cardPair(run, cell) {
  const defenders = run.dimensions[1];
  return { cell, a: run.cards.attackers[Math.floor(cell.index / defenders)],
    b: run.cards.defenders[cell.index % defenders], globals: run.cards.globals };
}

// The cells of `run` whose index is `offset` modulo `every`, each as its card pair (`cardPair`):
// a deterministic sample of the matrix's pairs for a card-level tool. CARD_SAMPLE_EVERY is the
// card tools' default, a prime so that the sample walks the defender columns.
const CARD_SAMPLE_EVERY = 13;
function sampledCardPairs(run, every, offset = 0) {
  if (!Number.isInteger(every) || every < 1) throw new Error(`Matrix harness: sample every ${every}`);
  return run.cells.filter(cell => cell.index % every === offset % every)
    .map(cell => cardPair(run, cell));
}

// A function preparing a card pair's two cards as `portPrepareCards` (`Calculator/dos_run.js`)
// prepares them, traced, in whichever realm of this process holds the calculator sources: one
// context per pair of City positions and globals, and each distinct row once, since preparation
// reads no state of the other card (CLAUDE.md, *Architecture*). It holds one workload's rows at
// a time: a pair of another workload empties it.
function cardPairPreparer() {
  const { dosCreatePreparationContext, dosPrepareUnit } =
    vm.runInThisContext('({ dosCreatePreparationContext, dosPrepareUnit })');
  let workload = null, contexts = new Map(), rows = new Map();
  return pair => {
    if (workload !== pair.workload) {
      workload = pair.workload;
      contexts = new Map();
      rows = new Map();
    }
    const key = JSON.stringify([pair.a.cityPosition, pair.b.cityPosition, pair.globals]);
    let context = contexts.get(key);
    if (!context) {
      context = dosCreatePreparationContext(pair.a, pair.b, pair.globals);
      contexts.set(key, context);
    }
    const prepare = (state, side) => {
      const rowKey = `${key} ${side} ${JSON.stringify(state)}`;
      let prepared = rows.get(rowKey);
      if (!prepared) {
        prepared = dosPrepareUnit(state, side, context, { trace: true });
        rows.set(rowKey, prepared);
      }
      return prepared;
    };
    return { a: prepare(pair.a, 'a'), b: prepare(pair.b, 'b') };
  };
}

// The JS port's means for `cells`, computed on the workers that hold the last run's preparations.
async function jsMeans(cellIndexes, { deadlineMs = null, chunk = 4, onProgress } = {}) {
  const pool = realm.setters.workerPool();
  if (!pool.length) throw new Error('Matrix harness: no workers hold a run');
  const results = [];
  let next = 0;
  await Promise.all(pool.map(async worker => {
    while (next < cellIndexes.length) {
      const cells = cellIndexes.slice(next, next += chunk);
      const reply = await new Promise(resolve => {
        worker.harnessReplies.push(resolve);
        worker.postMessage({ type: 'harness-js', cells, deadlineMs });
      });
      results.push(...reply);
      if (onProgress) onProgress(results.length, cellIndexes.length);
    }
  }));
  return results.sort((x, y) => x.cell - y.cell);
}

function closeMatrixRealm() {
  if (realm) discardMatrixWorkers();
}

module.exports = { MATRIX_WORKLOADS, RANGED_DISTANCE, matrixWorkloadRuns, runMatrixWorkload, jsMeans,
  CARD_SAMPLE_EVERY, cardPair, sampledCardPairs, cardPairPreparer, loadMatrixRealm, closeMatrixRealm };
