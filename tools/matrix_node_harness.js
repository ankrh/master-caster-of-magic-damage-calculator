'use strict';

// Runs the shipped matrix pipeline headlessly: `buildMatrixCache` (`Calculator/ui_matrix.js`) and
// the worker source it builds, with each matrix worker on a `worker_threads` thread, over the
// matrix workloads below. Used by `tools/matrix_native_digest.js`, and for its card states and
// pair sample by `tools/native_card_digest.js`; `tools/matrix_profile.js` reads the core workloads.
// Read by whoever runs or changes those tools.
//
// The process's own realm loads index.html's core sources and every page source but `ui.js` (the
// one with top-level DOM work), so the matrix rows, globals and options come from the page's own
// functions. The DOM they read is stubbed with a fresh page's values, and the page state the matrix
// reads is a fresh page's (`defaultPageState`, `Calculator/page_state.js`). A worker thread runs the page's worker
// source unchanged, with `importScripts` reading the repository's files, and instantiates the
// engine module this realm compiles (`nativeEngineModule`, `Calculator/native_module.js`).
//
// The thread hook records the native per-cell facts through the production boundary: the exports
// of the instance `nativeEngineInstance` returns, whose batch of cells it wraps
// (`native_plan_matrix_cells` for the DOS module, `native_click_matrix_cells` for the Caster
// module), and the batch area each call leaves.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL, fileURLToPath } = require('url');
const { Worker: ThreadWorker } = require('worker_threads');
const {
  bindings, calculatorSources, evalInContext, loadCalculatorContext, repoRoot,
} = require('./calculator_sources');

// A workload is the matrix property rows it marks, `{ key, value }` per box (`a`, `b`, `global`),
// keyed as `matrixPropertyDef` (`Calculator/ui_matrix_properties.js`) keys them. The core
// workloads are the default run of both tools; `tools/matrix_profile.js` measures them in Chrome.
// The ranged matrix shoots at RANGED_DISTANCE, or the nearest distance the version offers
// (rangedDistance), where a workload states none.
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
// The distance the ranged matrix of `version` shoots at where a workload states none:
// RANGED_DISTANCE where the version's control offers it, else the nearest distance it offers
// (CoM2 and Warlord offer 3 to 9). Reads the page sources this realm loads.
function rangedDistance(version) {
  const { min, max } = fieldNumberRange(globalField('rangedDist'), version);
  return Math.min(Math.max(RANGED_DISTANCE, min), max);
}

// The value classes the sweep states for each number control, which no control definition
// carries, from the control's definition and the page's constants. A number control the version
// offers and this table lacks halts the sweep.
// - damageTaken: damage within a first figure, damage that removes figures of most units, and
//   damage that leaves only the larger units standing. A unit it leaves no figure is an invalid
//   matchup at preparation, so no larger class reaches the native module.
// - the received bonuses: both bounds and the smallest step either side of 0.
// - rangedDist: adjacent (1); the first -1 to-hit of BU_ProcessAttack's distance / 3 penalty (3)
//   and the first -2, which Long Range caps at -1 (6; `native/attack_calls.c`); the last
//   open-square distance, which lies on the other axis (21), and the first no square pair
//   realizes (22; `open_square_pair`, `native/click_admission.c`). RANGED_DISTANCE is the
//   default. These are the DOS versions' distances; the sweep halts for the modern versions.
const SWEEP_NUMBER_VALUES = Object.freeze({
  damageTaken: () => [1, 5, 20],
  enchantment_resistanceToAll: ({ def }) => [def.min, -1, 1, def.max],
  enchantment_holyBonus: ({ def }) => [def.min, -1, 1, def.max],
  rangedDist: () => [1, 3, 6, 21, 22],
  gospelOfEvangelism: ({ def }) => [def.min, -1, 1, def.max],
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
// (`nativeTransport`, `opts`) are visible here.
const TRACE_HOOK = `
(() => {
  const trace = [];
  const instance = nativeEngineInstance;
  nativeEngineInstance = (module, version) => {
    const raw = instance(module, version);
    return raw.native_click_matrix_cells ? casterExports(raw) : dosExports(raw);
  };
  // The trace entry of a batch cell, named by its attacker and defender units: the indexes of its
  // pointers among the loaded units. A row has one unit per class of the other side, and rows of
  // equal state share their units (matrixPrepareRows, Calculator/ui_matrix.js), so the units do
  // not name the cell; the reply names it (cellIndexes).
  const cellEntry = cell => {
    const attacker = nativeTransport.unitPointers.a.indexOf(cell.attacker);
    const defender = nativeTransport.unitPointers.b.indexOf(cell.defender);
    if (attacker < 0 || defender < 0) throw new Error('Harness trace: unknown native row pointer');
    return { cell: null, units: [attacker, defender] };
  };
  // Names each entry of \`entries\`, traced for the cells reply of \`start\` and \`count\`, by its
  // cell. The handler runs each pair of units' cells in increasing cell order (\`self.onmessage\`,
  // Calculator/ui_matrix_worker.js), so an entry is the first cell of its pair not yet named.
  const cellIndexes = (entries, start, count) => {
    const queues = new Map();
    for (let cell = start; cell < start + count; cell++) {
      const attackerRow = matrixRows.a[Math.floor(cell / opts.totalDefenders)];
      const defenderRow = matrixRows.b[cell % opts.totalDefenders - opts.defenderOffset];
      const key = attackerRow.units[defenderRow.contextClass] + ':'
        + defenderRow.units[attackerRow.contextClass];
      if (!queues.has(key)) queues.set(key, []);
      queues.get(key).push(cell);
    }
    for (const entry of entries) {
      const queue = queues.get(entry.units.join(':'));
      if (!queue || !queue.length) throw new Error('Harness trace: a traced cell is not in the reply');
      entry.cell = queue.shift();
      delete entry.units;
    }
    return entries;
  };
  // The DOS module's cells (dosNativeMatrixCells, Calculator/dos_card.js), read from the batch
  // area each native_plan_matrix_cells call leaves (MatrixCell): for each cell whose pair call
  // returned, the halted one included, the pair status and the admission's words in its layout's
  // order, and for an admitted pair the ranged flag and the caps; the solve status where the solve
  // returned, and the means a SOLVE_OK leaves; and for a sampled cell the sample count, seed and
  // sampled means. The cell's solve and sample milliseconds are not traced.
  const leaves = value => typeof value === 'number' ? [value]
    : (Array.isArray(value) ? value : Object.values(value)).flatMap(leaves);
  const dosExports = raw => {
    const exports = { ...raw };
    const { MATRIX_NOT_RUN } = DOS_NATIVE_MATRIX_INDEX;
    const record = (cell, samples) => {
      const { result } = cell;
      const entry = { ...cellEntry(cell), pair: cell.pair, admission: leaves(result.admission) };
      if (cell.pair === 0) {
        entry.ranged = result.admission.click.ranged;
        entry.caps = result.cap;
      }
      if (cell.solve !== MATRIX_NOT_RUN) {
        entry.solve = cell.solve;
        if (cell.solve === 0) entry.means = result.mean;
      }
      if (cell.sampled === 1) entry.sample = { samples, seed: result.sample_seed, means: result.mean };
      return entry;
    };
    exports.native_plan_matrix_cells = (from, to, context, ranged, timeout, samples) => {
      let last = to;
      try { raw.native_plan_matrix_cells(from, to, context, ranged, timeout, samples); }
      catch (error) {
        last = raw.native_plan_matrix_at() + 1;
        throw error;
      } finally {
        const view = new DataView(raw.memory.buffer);
        const base = raw.native_plan_matrix_batch();
        for (let k = from; k < last; k++) {
          const cell = nativeReadStruct(view, base + k * DOS_NATIVE_MATRIX_CELL.size,
            DOS_NATIVE_MATRIX_CELL);
          if (cell.pair !== MATRIX_NOT_RUN) trace.push(record(cell, samples));
        }
      }
    };
    return exports;
  };
  // The Caster module's cells (casterNativeMatrixCells, Calculator/caster_card.js), read from the
  // batch area each native_click_matrix_cells call leaves (CasterMatrixCell): for each cell it
  // ran, the halted one included, the plan status, the refusal site of a refused plan and the
  // ranged flag of an admitted one, the solve status, and the means and start-HP caps a SOLVE_OK
  // of the solve or of the means over the sampled bank leaves; for a sampled cell, the sample
  // count, seed and status. A fact is recorded where its call returned (MATRIX_NOT_RUN). The cell's
  // solve and sample milliseconds are not traced.
  const casterExports = raw => {
    const exports = { ...raw };
    const { OK } = NATIVE_STATUS.solve;
    const { MATRIX_NOT_RUN } = CASTER_NATIVE_MATRIX_INDEX;
    const record = (cell, samples) => {
      const entry = cellEntry(cell);
      if (cell.plan) {
        entry.plan = cell.plan;
        if (cell.plan === CASTER_CLICK_STATUS.REFUSED) entry.refusalSite = cell.refusal_site;
        else if (cell.plan === CASTER_CLICK_STATUS.ADMITTED) entry.ranged = cell.ranged;
      }
      if (cell.solve !== MATRIX_NOT_RUN) {
        entry.solve = cell.solve;
        if (cell.solve === OK) Object.assign(entry, { means: cell.mean, caps: cell.start_hp });
      }
      if (cell.sample_status !== MATRIX_NOT_RUN) {
        entry.sample = { samples, seed: cell.seed, status: cell.sample_status };
        if (cell.means_status !== MATRIX_NOT_RUN) {
          entry.sample.meansStatus = cell.means_status;
          if (cell.means_status === OK) {
            entry.sample.means = cell.mean;
            entry.caps = cell.start_hp;
          }
        }
      }
      return entry;
    };
    exports.native_click_matrix_cells = (from, to, ranged, distance, timeout, samples) => {
      let last = to;
      try { raw.native_click_matrix_cells(from, to, ranged, distance, timeout, samples); }
      catch (error) {
        last = raw.native_click_matrix_at() + 1;
        throw error;
      } finally {
        const view = new DataView(raw.memory.buffer);
        const base = raw.native_click_matrix_batch();
        for (let k = from; k < last; k++) {
          trace.push(record(nativeReadStruct(view, base + k * CASTER_NATIVE_MATRIX_CELL.size,
            CASTER_NATIVE_MATRIX_CELL), samples));
        }
      }
    };
    return exports;
  };
  const post = self.postMessage;
  self.postMessage = message => {
    if (message && message.ratios) {
      message.harnessTrace = cellIndexes(trace.splice(0), message.start, message.count);
    }
    post(message);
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
  // A fresh page as the dev server serves it (`playwright.config.js`): over http, so the matrix
  // runs its cells on workers (`matrixInFrame`, `Calculator/ui_matrix.js`), and with no share link.
  defineGlobal('location', new URL('http://127.0.0.1/index.html'));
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
      this.thread = new ThreadWorker(THREAD_BOOTSTRAP, { eval: true,
        workerData: { source, filename: href, hook: TRACE_HOOK } });
      threads.add(this.thread);
      this.thread.on('message', data => {
        if (data && data.harnessWorkerError) {
          if (this.onerror) this.onerror({ message: data.harnessWorkerError });
          else throw new Error(data.harnessWorkerError);
          return;
        }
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
  loadCalculatorContext({ page: page.filter(file => file !== 'Calculator/ui.js'), into: globalThis });
  const setters = evalInContext(globalThis, `({
    setPropertyState: state => { pageState = { ...pageState, matrix: state }; },
    setMode: mode => { activeMatrixMode = mode; },
    // Script-scope constants, which this module's scope cannot name.
    constants: () => ({ DOS_REQUEST_ORDER, CITY_STATING_GLOBALS, MATRIX_GLOBAL_DEFS }),
  })`, 'matrix_node_harness setters');
  loadUnitDatabase(version);
  populateUnitDropdown('aUnit', unitDatabases[version]);
  populateUnitDropdown('bUnit', unitDatabases[version]);
  // A fresh page's state (`defaultPageState`, `Calculator/page_state.js`).
  const fresh = defaultPageState(version);
  evalInContext(globalThis, 'fresh => { pageState = fresh; }', 'matrix_node_harness page state')(fresh);
  for (const prefix of ['a', 'b']) {
    const unit = unitDatabases[version].find(record => String(record.id) === fresh.selections[prefix]);
    elements.set(prefix + 'UnitSearch', { value: unit ? unit.name : '' });
  }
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
// - A unit control is marked on both cards, except a curse (`DOS_REQUEST_ORDER`), which the
//   enemy casts: it is marked on card A alone and, separately, on card B alone, so neither side's
//   curse hides the other's (an attacker in Black Sleep makes no attack, so a Black Sleep on both
//   cards would never reach the defender's).
// - A global is marked alone. A city position means something only in a stated city, so each
//   city statement (each value of a `CITY_STATING_GLOBALS` control) runs with every pair of
//   positions; a `shownWhen` global (the Overland defender) runs at each value it can take,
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
    const debuff = !!def.abil && order.curses.includes(def.abil.calcKey);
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

// The first row `{ box, key }` of the workload `marked` that the version's matrix does not offer in
// `mode`, or null.
function unofferedRow(setters, version, mode, marked) {
  for (const box of ['a', 'b', 'global']) {
    const offered = new Set(offeredKeys(setters, box, mode));
    for (const { key } of marked[box]) {
      const def = matrixPropertyDef(box, key);
      if (!def || !(offered.has(key) || def.shownWhen
          && (box !== 'global' || globalEnchantmentAllowedForVersion(key, version)))) return { box, key };
    }
  }
  return null;
}

// The workload `name`: a core one, or one of the version's sweep.
function matrixWorkload(version, name) {
  const found = MATRIX_WORKLOADS[name] || matrixSweepWorkloads(version)[name];
  if (!found) throw new Error(`Matrix harness: unknown workload ${name}`);
  return found;
}

// The `mode:name` runs a tool's command line selects: `--workloads mode:name,...`, or the core
// workloads in each of their modes whose rows the version's matrix offers in that mode, followed
// with `--sweep` by the sweep's. A named run the matrix does not offer halts when it runs.
function matrixWorkloadRuns(version, argv) {
  const index = argv.indexOf('--workloads');
  const sweep = argv.includes('--sweep');
  const runs = workloads => Object.entries(workloads)
    .flatMap(([name, marked]) => marked.modes.map(mode => `${mode}:${name}`));
  if (index >= 0 && sweep) throw new Error('--sweep and --workloads exclude each other');
  if (index >= 0 && argv[index + 1] === undefined) throw new Error('--workloads needs a value');
  const offeredCore = () => {
    const { setters } = loadMatrixRealm(version);
    return runs(MATRIX_WORKLOADS).filter(run => {
      const [mode, name] = run.split(':');
      return !unofferedRow(setters, version, mode, MATRIX_WORKLOADS[name]);
    });
  };
  const selected = index >= 0 ? argv[index + 1].split(',')
    : offeredCore().concat(sweep ? runs(matrixSweepWorkloads(version)) : []);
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
  const unoffered = unofferedRow(setters, version, mode, marked);
  if (unoffered) {
    throw new Error(`Matrix harness: ${settings} marks ${unoffered.box} ${unoffered.key}, which the ${version} ${mode} matrix does not offer`);
  }
  const state = { a: [], b: [], global: [] };
  for (const box of ['a', 'b', 'global']) {
    for (const { key, value } of marked[box]) state[box].push({ key, enabled: true, value });
  }
  if (mode === 'ranged' && !state.global.some(row => row.key === 'rangedDist')) {
    state.global.push({ key: 'rangedDist', enabled: true, value: rangedDistance(version) });
  }
  assertMatrixValuesOffered(state, `Matrix harness workload ${settings}`);
  setters.setPropertyState(state);
  for (const box of ['a', 'b', 'global']) for (const row of state[box]) {
    const def = matrixPropertyDef(box, row.key);
    if (def.shownWhen && !def.shownWhen(state.global, version)) {
      throw new Error(`Matrix harness: ${settings} marks ${box} ${row.key} where the matrix does not show it`);
    }
  }
  const options = matrixCombatOptions;
  if (deadlineMs !== undefined) {
    globalThis.matrixCombatOptions = matrixMode => {
      const result = options(matrixMode);
      if (deadlineMs === null) delete result.exactTimeoutMs;
      else result.exactTimeoutMs = deadlineMs;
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
    globals: matrixGlobals(mode, version) };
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
      unsupported: cell.unsupported, invalid: cell.invalid, note: cell.note, sampled: cell.sampled,
      refused: cell.refused,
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

// A function preparing a card pair's two cards as `portPrepareCards` (`Calculator/dos_prepare.js`)
// prepares them, traced, in whichever realm of this process holds the calculator sources: one
// context per pair of City positions and globals, and each distinct row once, since preparation
// reads no state of the other card (CLAUDE.md, *Architecture*). It holds one workload's rows at
// a time: a pair of another workload empties it.
function cardPairPreparer() {
  const { dosCreatePreparationContext, dosPrepareUnit } =
    bindings(globalThis, ['dosCreatePreparationContext', 'dosPrepareUnit']);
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

function closeMatrixRealm() {
  if (realm) discardMatrixWorkers();
}

module.exports = { MATRIX_WORKLOADS, RANGED_DISTANCE, matrixWorkloadRuns, runMatrixWorkload,
  CARD_SAMPLE_EVERY, cardPair, sampledCardPairs, cardPairPreparer, loadMatrixRealm,
  closeMatrixRealm };
