'use strict';

// Runs the shipped matrix pipeline headlessly: `buildMatrixCache` (`Calculator/ui_matrix.js`) and
// the worker source it builds, with each matrix worker on a `worker_threads` thread. Used by
// `tools/matrix_native_digest.js` and `tools/matrix_native_parity.js`.
// Read by whoever runs or changes those two tools.
//
// The process's own realm loads index.html's core sources and every page source but `ui.js` (the
// one with top-level DOM work), so the matrix rows, globals and options come from the page's own
// functions. The DOM they read is stubbed with a fresh page's values, and the custom rows' cards are
// a fresh page's (`buildDefaultCalculatorState`). A worker thread runs the page's worker
// source unchanged, with `importScripts` and `fetch` reading the repository's files.
//
// The thread hook records the native per-cell facts through the matrix module's exports. It names
// those exports, so a change to the native boundary changes `TRACE_HOOK` with it.

const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { pathToFileURL, fileURLToPath } = require('url');
const { Worker: ThreadWorker } = require('worker_threads');
const { calculatorSources, repoRoot } = require('./calculator_sources');

// The matrix workloads, as enchantment keys per side, and the distance the ranged matrix shoots
// at. `tools/matrix_profile.js` measures the same workloads in Chrome.
const MATRIX_WORKLOADS = Object.freeze({
  default: { a: [], b: [] },
  bless: { a: ['bless'], b: ['bless'] },
  haste: { a: ['haste'], b: ['haste'] },
  mixed: { a: ['haste', 'flameBlade'], b: ['bless', 'stoneSkin'] },
});
const RANGED_DISTANCE = 2;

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
globalThis.fetch = async url => {
  const bytes = fs.readFileSync(fileURLToPath(url));
  return { ok: true, status: 200,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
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
  const instantiate = WebAssembly.instantiate;
  WebAssembly.instantiate = async (...args) => {
    const result = await instantiate.apply(WebAssembly, args);
    const raw = result.instance.exports;
    const exports = { ...raw };
    exports.native_plan_pair = (a, b, ...rest) => {
      const status = raw.native_plan_pair(a, b, ...rest);
      const attacker = nativeTransport.unitPointers.a.indexOf(a);
      const defender = nativeTransport.unitPointers.b.indexOf(b);
      if (attacker < 0 || defender < 0) throw new Error('Harness trace: unknown native row pointer');
      current = { cell: attacker * opts.totalDefenders + defender + opts.defenderOffset, pair: status,
        admission: Array.from(new Int32Array(raw.memory.buffer, raw.click_context_result_ptr(), 17)) };
      if (status === 0) {
        current.ranged = raw.native_plan_flag_get(0);
        current.caps = [raw.native_plan_cap_get(0), raw.native_plan_cap_get(1)];
      }
      trace.push(current);
      return status;
    };
    exports.native_plan_solve = deadline => {
      const status = raw.native_plan_solve(deadline);
      current.solve = status;
      if (status === 0) current.means = [raw.frontier_terminal_mean_get(0), raw.frontier_terminal_mean_get(1)];
      return status;
    };
    return { module: result.module, instance: { exports } };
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
      this.initializing = 0;
      this.idle = [];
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
        if (data && data.type === 'ready' && --this.initializing === 0) this.idle.splice(0).forEach(resolve => resolve());
        if (this.onmessage) this.onmessage({ data });
      });
      this.thread.on('error', error => {
        if (this.onerror) this.onerror({ message: error.stack || String(error) });
        else throw error;
      });
    }
    postMessage(message) {
      if (message.type === 'initialize') this.initializing++;
      this.thread.postMessage(message);
    }
    // Resolves once every initialization this worker was sent has answered.
    initialized() {
      return this.initializing ? new Promise(resolve => this.idle.push(resolve)) : Promise.resolve();
    }
    terminate() { threads.delete(this.thread); this.thread.terminate(); }
  });
  for (const file of [...core, ...page.filter(file => file !== 'Calculator/ui.js')]) {
    const absolute = path.join(repoRoot, ...file.split('/'));
    vm.runInThisContext(fs.readFileSync(absolute, 'utf8'), { filename: file });
  }
  const setters = vm.runInThisContext(`({
    setPropertyState: state => { matrixPropertyState = state; },
    workerPool: () => matrixWorkerPool,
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

// One full matrix run. `deadlineMs` is the per-cell exact deadline: undefined keeps the page's
// own default, null runs every cell exactly.
async function runMatrixWorkload(version, mode, settings, { deadlineMs, workers } = {}) {
  if (!['melee', 'ranged'].includes(mode)) throw new Error(`Matrix harness: unknown mode ${mode}`);
  const effects = MATRIX_WORKLOADS[settings];
  if (!effects) throw new Error(`Matrix harness: unknown workload ${settings}`);
  const { trace, setters } = loadMatrixRealm(version, { workers });
  const state = { a: [], b: [], global: [], _seeded: true };
  if (mode === 'ranged') state.global.push({ key: 'rangedDist', enabled: true, value: RANGED_DISTANCE });
  for (const side of ['a', 'b']) for (const key of effects[side]) {
    const def = abilityUiDefs().find(d => d.source === 'enchantment' && d.key === key);
    if (!def) throw new Error(`Matrix harness: no enchantment definition for ${key}`);
    state[side].push({ key: def.uiKey, enabled: true, value: true });
  }
  if (deadlineMs !== undefined && deadlineMs !== null) state.exactTimeoutMs = deadlineMs;
  setters.setPropertyState(state);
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
  // A worker whose initialization outlasts the whole run answers `ready` after it; wait for
  // that answer, so the next run's preparation request does not receive it.
  await Promise.all(setters.workerPool().map(worker => worker.initialized()));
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
    dimensions: [cache.rows.length, defenders], cells };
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

module.exports = { MATRIX_WORKLOADS, RANGED_DISTANCE, runMatrixWorkload, jsMeans, closeMatrixRealm };
