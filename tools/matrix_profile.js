// INSTRUMENT: measures the shipped matrix in headless Chrome; read by developers investigating matrix latency.
// Run: node tools/matrix_profile.js <version> [melee|ranged] [workload] [cold|warm|reopen] [worker-count] [prefilter-term] [batch-size]
// Run: node tools/matrix_profile.js acceptance [version] — fixed full melee/ranged workloads, each cold and warm.
// Run: node tools/matrix_profile.js public [version] — compare the presently deployed build, with its own roster.
// <version> is a gameVersion option of index.html, such as mom_1.31 or com2_1.05.11 (default of
// acceptance and public: mom_1.31). The page is served from the working tree.
// cold: one matrix on a fresh page. warm: two matrices on one page; the second reuses the pooled
// workers (`matrixWorkerPool`, Calculator/ui_matrix.js) with their module instances, JIT and
// adopted state, as the page's second matrix does. reopen: two matrices on one page; the pool is
// discarded before the second, which starts fresh workers but keeps the main thread's caches.
// `pooledWorkers` is the pool's size when a run starts.
// Each run reports, per request type (prepare, initialize, cells; `requests`): requests, handlerMs
// (summed over workers: the handler's run in the worker, from receipt to its reply's post),
// roundTripMs (summed: post to reply on the page), and wallMs (first post to last reply of that
// type). Each type also carries the native calls its handlers made (`native`), the engine
// routines they called (`routines`, `engineRoutines`) and, with MATRIX_PROFILE_SUBCALLS=1, the
// engine's preparation subroutines (`subcalls`), each as calls and summed ms. Native calls timed
// (PROFILE_NATIVE): each engine's batch of cells (DOS native_plan_matrix_cells, Caster
// native_click_matrix_cells), one per MATRIX_BATCH_CAP cells of a cells request, whose cells'
// calls run inside the module and are not timed apart; each cell of the batch carries the
// milliseconds of its own exact solve and sampling on the module's clock (MatrixCell and
// CasterMatrixCell `solve_ms`, `sample_ms`; native/plan_matrix.c, native/caster/matrix.c), read
// with the cell's outcome. workerResolveMs sums every exact solve's milliseconds, those that
// stopped at the deadline or at memory included, and workerSampleMs every sampling's (CoM2's
// with the means over the sampled bank); exactOk*/exactStopped* split the solves by status, and
// `slowResolution` names the slowest. The instance's construction is nativeStartupMs. `functions`
// is the page thread's engine routines, such as the input image. Translation is inside
// preparation. Prefilter accepts comma-separated name terms; omit it for complete matrices.
// Batch-size overrides only the served copy of ui_matrix.js.
// Timeout coverage is the last completed-batch snapshot (sent at most every 500 ms and at completion).
// No assertions or game expectations. Runtime wrappers collect timing without changing calculation inputs.
// MATRIX_PROFILE_CPU=1 additionally saves a Chrome CPU profile per run in the temp directory. It
// covers the page's main thread only, not the workers: their cells and preparation are absent.
// MATRIX_PROFILE_CELLS=1 retains, for each cell whose units were both prepared, its exact solve's
// status (`solveStatus`, absent where the click was refused or failed before a solve), resolveMs
// and sampleMs.
// MATRIX_PROFILE_SUBCALLS=1 also times the worker's preparation subroutines.
// MATRIX_PROFILE_VALUES=1 retains every cell's ratio, reason, note and sampled flag for parity checks.
// MATRIX_PROFILE_DEADLINE_MS overrides the matrix deadline; "exact" disables the fallback.
// Workloads and the ranged distance are MATRIX_WORKLOADS and RANGED_DISTANCE in
// tools/matrix_node_harness.js, the distance held to the version's range as rangedDistance holds it.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');
const { MATRIX_WORKLOADS, RANGED_DISTANCE } = require('./matrix_node_harness');
const root = path.resolve(__dirname, '..');
const argv = process.argv.slice(2);
const mode = ['acceptance', 'public'].includes(argv[0]) ? argv[0] : argv[1] || 'melee';
const version = ['acceptance', 'public'].includes(argv[0]) ? argv[1] || 'mom_1.31' : argv[0];
const [settings = 'default', repeat = 'cold', workerCount, prefilter, batchSize] =
  ['acceptance', 'public'].includes(argv[0]) ? [] : argv.slice(2);
if (!version || !['melee', 'ranged', 'public', 'acceptance'].includes(mode) || !MATRIX_WORKLOADS[settings]
    || !['cold', 'warm', 'reopen'].includes(repeat)) throw new Error('Unknown profile arguments');
if (workerCount && (!Number.isInteger(Number(workerCount)) || Number(workerCount) < 1)) {
  throw new Error('Worker count must be a positive integer');
}
if (batchSize && (!Number.isInteger(Number(batchSize)) || Number(batchSize) < 1)) throw new Error('Invalid batch size');
const timeoutMs = Number(process.env.MATRIX_PROFILE_TIMEOUT_MS || 600000);
const retainCells = process.env.MATRIX_PROFILE_CELLS === '1';
const retainValues = process.env.MATRIX_PROFILE_VALUES === '1';
const profileSubcalls = process.env.MATRIX_PROFILE_SUBCALLS === '1';
const deadline = process.env.MATRIX_PROFILE_DEADLINE_MS;
if (deadline !== undefined && deadline !== 'exact' && (!Number.isFinite(Number(deadline)) || Number(deadline) < 0)) throw Error('Invalid deadline');
if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('Invalid MATRIX_PROFILE_TIMEOUT_MS');

// Appended to the served worker handler (Calculator/ui_matrix_worker.js), so that every page
// worker carries it whenever its blob was made: the page makes the blob once, for its first card
// worker at load (`pageWorker`, Calculator/ui_matrix.js). Each message resets `profileStats`, and
// each reply carries them (`profile`). The instance a worker adopts (`nativeEngineInstance`,
// Calculator/native_module.js) is a copy of its exports with PROFILE_NATIVE's calls timed; the
// engine routines (`engineRoutines`, Calculator/engines.js) are timed by name. The loaded
// matrix's `cells` (`nativeTransport`) is wrapped to read each cell's solve status and times.
const WORKER_PROFILE = `
const profileImportMs = performance.now();
let profileStats = null;
const PROFILE_NATIVE = {
  dos: { native_plan_matrix_cells:'batch' },
  caster: { native_click_matrix_cells:'batch' },
};
const PROFILE_SUBCALLS = {
  dos: ['dosPreparationInput','dosNativeEngineState','dosNativePreparedRecords','dosStatChains',
    'dosNativePreparedUnit','dosNativeInputLoad'],
  caster: ['casterPreparationInput','casterNativeRun','casterPackedUnit','casterRequestOutcomes'],
};
const profileBlank = () => ({ start:performance.now(), native:{}, routines:{}, subcalls:{},
  nativeStartupMs:0, exactOkMs:0, exactOkCells:0, exactStoppedMs:0, exactStoppedCells:0,
  sampleMs:0, top:[], cellTimings:[] });
const profileTally = (table, name, ms) => {
  const entry = table[name] ||= { calls:0, ms:0 };
  entry.calls++; entry.ms += ms;
};
// A timed function: a call nested in another call of the same name is not counted again.
const profileTimed = (fn, table, name) => {
  let depth = 0;
  return function(...args) {
    const t = performance.now();
    depth++;
    try { return fn.apply(this, args); }
    finally { depth--; if (depth === 0 && profileStats) profileTally(table(), name, performance.now() - t); }
  };
};
const profileInstance = nativeEngineInstance;
nativeEngineInstance = function(module, version) {
  const t = performance.now();
  const raw = profileInstance(module, version);
  if (profileStats) profileStats.nativeStartupMs += performance.now() - t;
  const engine = nativeEngineOf(version);
  const exports = { ...raw };
  for (const [key, name] of Object.entries(PROFILE_NATIVE[engine])) {
    const call = raw[key];
    exports[key] = (...args) => {
      const s = performance.now(), result = call(...args), ms = performance.now() - s;
      profileTally(profileStats.native, name, ms);
      return result;
    };
  }
  return exports;
};
const profileRoutines = engineRoutines;
const profileRoutineCopies = new Map();
engineRoutines = function(version) {
  const routines = profileRoutines(version);
  if (!profileRoutineCopies.has(routines)) profileRoutineCopies.set(routines, Object.fromEntries(
    Object.entries(routines).map(([name, value]) => [name, typeof value === 'function'
      ? profileTimed(value, () => profileStats.routines, name) : value])));
  return profileRoutineCopies.get(routines);
};
if (${profileSubcalls}) for (const name of Object.values(PROFILE_SUBCALLS).flat()) {
  if (typeof self[name] !== 'function') throw new Error('Profile subcall not found: ' + name);
  self[name] = profileTimed(self[name], () => profileStats.subcalls, name);
}
// Each cell's outcome (dosMatrixCellOutcome, casterMatrixCellOutcome): an admitted click carries
// its exact solve's status and the milliseconds of its solve and sampling.
const profileOutcome = ([attackerIndex, defenderIndex], outcome) => {
  const cell = attackerIndex * opts.totalDefenders + defenderIndex + opts.defenderOffset;
  const { solveStatus, solveMs = 0, sampleMs = 0 } = outcome;
  if (solveStatus !== undefined) {
    const kind = solveStatus === 'OK' ? 'Ok' : 'Stopped';
    if (kind === 'Stopped' && solveStatus !== 'DEADLINE' && solveStatus !== 'CAPACITY') {
      throw new Error('Profile: a computed cell has solve status ' + solveStatus);
    }
    profileStats['exact' + kind + 'Ms'] += solveMs; profileStats['exact' + kind + 'Cells']++;
    profileStats.sampleMs += sampleMs;
    profileStats.top.push({ cell, ms:solveMs });
    profileStats.top.sort((a, b) => b.ms - a.ms); profileStats.top.length = Math.min(profileStats.top.length, 5);
  }
  if (${retainCells}) profileStats.cellTimings.push(solveStatus === undefined ? { cell }
    : { cell, solveStatus, resolveMs:solveMs, sampleMs });
};
const profileInitialize = matrixInitialize;
matrixInitialize = function(message) {
  const reply = profileInitialize(message);
  if (nativeTransport) {
    const cells = nativeTransport.cells;
    nativeTransport.cells = (pairs, ...rest) => {
      const outcomes = cells(pairs, ...rest);
      outcomes.forEach((outcome, k) => profileOutcome(pairs[k], outcome));
      return outcomes;
    };
  }
  return reply;
};
const profileHandler = self.onmessage;
self.onmessage = function(e) { profileStats = profileBlank(); profileHandler.call(self, e); };
const profilePost = self.postMessage.bind(self);
self.postMessage = function(message) {
  const { start, ...timings } = profileStats;
  profilePost({ ...message, profile:{ ...timings, importMs:profileImportMs,
    nativeMemoryBytes:matrixWasm?.memory?.buffer.byteLength || 0,
    handlerMs:performance.now() - start } });
};
`;

function profiledWorkerHandler(text) {
  return text + WORKER_PROFILE;
}

async function main() {
  const server = http.createServer((req, res) => {
    const filename = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0]));
    if (!filename.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(filename, (error, data) => {
      if (error) { res.writeHead(404).end(); return; }
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', filename.endsWith('.js') ? 'application/javascript' : filename.endsWith('.css') ? 'text/css' : 'text/html');
      if (batchSize && filename.endsWith(path.sep + 'ui_matrix.js')) data = Buffer.from(data.toString().replace(/const MATRIX_CELL_BATCH_SIZE = \d+;/, 'const MATRIX_CELL_BATCH_SIZE = ' + Number(batchSize) + ';'));
      if (filename.endsWith(path.sep + 'ui_matrix_worker.js')) data = Buffer.from(profiledWorkerHandler(data.toString()));
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const output = { version, mode, settings, repeat, retainCells, deadline:deadline ?? 'default', batchSize:batchSize ? Number(batchSize) : null, timeoutMs, prefilter:prefilter || null, cpu: os.cpus()[0].model,
    logicalCPUs: os.availableParallelism(), chrome: browser.version(), runs: [], progress: [] };
  try {
    const page = await browser.newPage();
    const profiler = process.env.MATRIX_PROFILE_CPU === '1' ? await page.context().newCDPSession(page) : null;
    if (profiler) await profiler.send('Profiler.enable');
    page.on('console', msg => { if (msg.text().startsWith('PROFILE ')) {
      if (msg.text().startsWith('PROFILE progress ')) output.partial = JSON.parse(msg.text().slice(17));
      else { console.log(msg.text()); output.progress.push(msg.text()); }
    } });
    page.on('pageerror', error => console.error(error));
    if (workerCount) await page.addInitScript(n => Object.defineProperty(navigator, 'hardwareConcurrency', { value: n }), Number(workerCount));
    const pageLoadStart = Date.now();
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    output.freshPageLoadMs = Date.now() - pageLoadStart;
    await page.evaluate(({ version, mode, effects, rangedDistance, prefilter, retainCells, retainValues, deadline }) => {
      if (deadline !== undefined) {
        const originalOptions = matrixCombatOptions;
        matrixCombatOptions = function(...args) {
          const options = originalOptions(...args);
          if (deadline === 'exact') delete options.exactTimeoutMs;
          else options.exactTimeoutMs = Number(deadline);
          return options;
        };
      }
      const select = document.getElementById('gameVersion');
      if (![...select.options].some(option => option.value === version)) throw new Error(`No game version ${version}`);
      select.value = version;
      select.dispatchEvent(new Event('change'));
      if (pageState.version !== version) throw new Error(`The page did not select ${version}`);
      // RANGED_DISTANCE, or the nearest distance the version offers (rangedDistance,
      // tools/matrix_node_harness.js).
      const range = fieldNumberRange(globalField('rangedDist'), version);
      const distance = Math.min(Math.max(rangedDistance, range.min), range.max);
      const marked = mode === 'ranged' && !effects.global.some(row => row.key === 'rangedDist')
        ? { ...effects, global: [...effects.global, { key: 'rangedDist', value: distance }] } : effects;
      for (const box of ['a', 'b', 'global']) for (const { key, value } of marked[box]) {
        if (!matrixPropertyDef(box, key)) throw new Error(`No matrix property ${box} ${key}`);
        pageState.matrix[box] = pageState.matrix[box].filter(row => row.key !== key);
        pageState.matrix[box].push({ key, enabled: true, value });
      }
      window.profile = null;
      // Optional counterfactual: apply the shipped name predicate before pairing. This is
      // confined to this instrument's page and explicitly labelled in its output.
      if (prefilter) {
        const originalRows = predefinedMatrixUnitRows;
        predefinedMatrixUnitRows = function(...args) {
          const rows=originalRows(...args);
          return filterMeleeMatrixIndexes(rows.map((_,i)=>i), rows, prefilter.toLowerCase().split(',')).map(i=>rows[i]);
        };
      }
      // The page thread's engine routines, timed by name while a run is measured.
      const originalRoutines = engineRoutines;
      const routineCopies = new Map();
      engineRoutines = function(version) {
        const routines = originalRoutines(version);
        if (!routineCopies.has(routines)) routineCopies.set(routines, Object.fromEntries(
          Object.entries(routines).map(([name, value]) => [name, typeof value !== 'function' ? value
            : function(...args) {
              const start = performance.now();
              try { return value.apply(this, args); }
              finally { const p = window.profile; if (p) {
                const entry = p.functions[name] ||= { calls:0, ms:0 };
                entry.calls++; entry.ms += performance.now()-start;
              } }
            }])));
        return routineCopies.get(routines);
      };
      const keepTop = (list, entry) => { list.push(entry); list.sort((a, b) => b.ms - a.ms); list.length = Math.min(list.length, 12); };
      const addTable = (target, source) => {
        for (const [name, entry] of Object.entries(source)) {
          const sum = target[name] ||= { calls:0, ms:0 };
          sum.calls += entry.calls; sum.ms += entry.ms;
        }
      };
      const MATRIX_REQUESTS = ['prepare', 'initialize', 'cells'];
      const OriginalWorker = Worker;
      window.Worker = class extends OriginalWorker {
        constructor(...args) {
          super(...args);
          this.createdAt = performance.now();
          this.profileSent = new Map();
          this.profileSession = null;
          this.addEventListener('message', e => {
            const p = window.profile, s = e.data.profile;
            const sent = this.profileSent.get(e.data.id);
            if (!p || !s || !sent) return;
            this.profileSent.delete(e.data.id);
            const now = performance.now();
            const r = p.requests[sent.type] ||= { requests:0, handlerMs:0, roundTripMs:0,
              firstSentMs:null, lastReplyMs:null, wallMs:null, native:{}, routines:{}, subcalls:{} };
            r.requests++; r.handlerMs += s.handlerMs; r.roundTripMs += now - sent.at;
            if (r.firstSentMs === null || sent.at - p.start < r.firstSentMs) r.firstSentMs = sent.at - p.start;
            r.lastReplyMs = Math.max(r.lastReplyMs ?? 0, now - p.start);
            r.wallMs = r.lastReplyMs - r.firstSentMs;
            addTable(r.native, s.native); addTable(r.routines, s.routines); addTable(r.subcalls, s.subcalls);
            p.nativeStartupMs += s.nativeStartupMs;
            p.nativeMemoryBytes = Math.max(p.nativeMemoryBytes, s.nativeMemoryBytes);
            const w = p.workerBreakdown[this.profileIndex] ||= { index:this.profileIndex, startupMs:null,
              readyAtMs:null, preparationMs:0, cellsMs:0, nativeMs:0, completedCells:0,
              firstDispatchMs:null, lastResultMs:null };
            w.nativeMs += Object.values(s.native).reduce((sum, entry) => sum + entry.ms, 0);
            if (sent.type === 'initialize') {
              p.workerDeadlineOptions.push(e.data.deadlineMs);
              p.workerStartupMs.push(now-this.runFirstMessageAt);
              p.lastWorkerReadyAt=now;
              p.workerImportMs.push(s.importMs);
              w.startupMs=now-this.runFirstMessageAt;
              w.readyAtMs=now-p.start;
              return;
            }
            if (sent.type === 'prepare') {
              w.preparationMs += s.handlerMs;
              p.lastPreparationAt = now;
              return;
            }
            if (p.firstBatchMs === null) p.firstBatchMs = now-p.start;
            w.cellsMs += s.handlerMs;
            w.completedCells += e.data.count;
            w.lastResultMs = now-p.start;
            for (const key of ['exactOkMs','exactOkCells','exactStoppedMs','exactStoppedCells']) p[key] += s[key];
            p.unsupportedCells += e.data.reasons.filter(reason => reason !== null).length;
            p.invalidCells += e.data.invalid.filter(statements => statements !== null).length;
            p.refusedCells += e.data.refused.filter(Boolean).length;
            p.sampledCells += e.data.sampled.filter(Boolean).length;
            p.workerSampleMs += s.sampleMs;
            if (retainCells) p.cellTimings.push(...s.cellTimings);
            p.workerResolveMs += s.exactOkMs+s.exactStoppedMs;
            p.batchesDone++; p.completedCells += e.data.count;
            for (const entry of s.top) keepTop(p.slowResolution, entry);
            if (now - p.lastLog >= 500 || p.completedCells === p.totalCells) {
              p.lastLog = now;
              console.log('PROFILE progress ' + JSON.stringify({ elapsedMs:now-p.start,
                dimensions:p.dimensions, batches:p.batchesDone, completedCells:p.completedCells,
                totalCells:p.totalCells, workerResolveMs:p.workerResolveMs, requests:p.requests,
                postMs:p.postMs, functions:p.functions }));
            }
          });
        }
        postMessage(message) {
          const p = window.profile;
          if (p && this.profileSession !== p) {
            this.profileSession = p;
            this.profileSent.clear();
            this.profileIndex = window.profileWorkers.length;
            window.profileWorkers.push(this);
            this.runFirstMessageAt = performance.now();
            if (p.firstWorkerAt === null) p.firstWorkerAt = this.runFirstMessageAt;
          }
          const start = performance.now();
          if (p && MATRIX_REQUESTS.includes(message.type)) this.profileSent.set(message.id, { type:message.type, at:start });
          super.postMessage(message);
          if (p) {
            if (message.type === 'cells') {
              const w=p.workerBreakdown[this.profileIndex];
              if (w && w.firstDispatchMs === null) w.firstDispatchMs=start-p.start;
            }
            p.postMs += performance.now() - start;
            if (message.type === 'initialize') {
              p.dimensions = [message.rows.a.length, message.opts.totalDefenders];
              p.totalCells = message.rows.a.length * message.opts.totalDefenders;
            }
          }
        }
      };
      const originalRender = renderMatrixTable;
      renderMatrixTable = function() {
        const start = performance.now(); originalRender();
        if (window.profile) window.profile.renderMs += performance.now() - start;
      };
      const originalBuild = buildMatrixCache;
      buildMatrixCache = async function(...args) {
        if (window.profile) window.profile.buildStart=performance.now();
        try { return await originalBuild(...args); }
        finally { if (window.profile) window.profile.buildEnd=performance.now(); }
      };
      const observer = new PerformanceObserver(list => {
        if (window.profile) for (const entry of list.getEntries()) window.profile.longTasks.push(entry.duration);
      });
      observer.observe({ entryTypes: ['longtask'] });
      window.profileRun = async (mode, discardWorkers) => {
        if (discardWorkers) discardMatrixWorkers();
        const pooledWorkers = matrixWorkerPool.length;
        window.profileWorkers = [];
        const p = window.profile = { start:performance.now(), lastLog:performance.now(), pooledWorkers,
          postMs:0, renderMs:0, workerResolveMs:0, requests:{},
          exactOkMs:0,exactOkCells:0,exactStoppedMs:0,exactStoppedCells:0,
          unsupportedCells:0,invalidCells:0,refusedCells:0,
          batchesDone:0, completedCells:0, workerImportMs:[], firstBatchMs:null,
          workerStartupMs:[],workerDeadlineOptions:[],
          slowResolution:[], cellTimings:[], workerSampleMs:0, nativeStartupMs:0,
          nativeMemoryBytes:0, sampledCells:0, longTasks:[], functions:{}, heartbeatMaxMs:0, feedbackMs:null,
          buildStart:null,buildEnd:null,firstWorkerAt:null,lastWorkerReadyAt:null,lastPreparationAt:null,
          workerBreakdown:[] };
        let lastBeat = performance.now();
        const timer = setInterval(() => { const t = performance.now(); p.heartbeatMaxMs = Math.max(p.heartbeatMaxMs,t-lastBeat); lastBeat=t; }, 50);
        const snapshot = renderMatrixSnapshot;
        const done = new Promise((resolve, reject) => {
          renderMatrixSnapshot = async function() {
            try { await snapshot(); resolve(); } catch (error) { reject(error); }
            finally { renderMatrixSnapshot = snapshot; }
          };
        });
        document.getElementById(mode === 'melee' ? 'meleeMatrixBtn' : 'rangedMatrixBtn').click();
        requestAnimationFrame(() => { p.feedbackMs=performance.now()-p.start; });
        try { await done; } finally { clearInterval(timer); }
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        p.totalMs = performance.now()-p.start;
        p.displayTiming = { ...matrixDisplayTiming };
        p.completeUsableMs = p.displayTiming.completeMs === null ? null
          : p.displayTiming.completeMs + p.buildStart - p.start;
        p.preparationMs = (p.lastPreparationAt || p.firstWorkerAt)-p.buildStart;
        p.workerStartupElapsedMs = p.lastWorkerReadyAt-p.firstWorkerAt;
        p.buildMs = p.buildEnd-p.buildStart;
        p.mainOtherMs = p.totalMs-p.buildMs-p.renderMs;
        p.dialogVisible = document.getElementById('matrixModal').classList.contains('is-open');
        p.dimensions = [matrixCache.rows.length,matrixCache.defenders.length];
        // The cells whose attacker or defender the port did not prepare, which reach no native call.
        p.unpreparedCells = matrixCache.rows.reduce((sum, row) => sum + matrixCache.defenders
          .filter(d => !row.info.preparations[d.contextClass].supported
            || !d.preparations[row.info.contextClass].supported).length, 0);
        if (retainValues) p.cellResults=matrixCache.rows.flatMap(row=>row.cells.map(cell=>
          [cell.ratio,cell.unsupported,cell.note,cell.sampled]));
        p.slowResolution = p.slowResolution.map(e => ({...e, a:matrixCache.rows[Math.floor(e.cell / matrixCache.defenders.length)].info.label,b:matrixCache.defenders[e.cell % matrixCache.defenders.length].label}));
        p.hardwareConcurrency = navigator.hardwareConcurrency;
        p.workers = window.profileWorkers.length;
        if (nativeEngineOf(pageState.version) === 'dos') {
          p.lifeStealRoster = matrixCache.defenders.filter(d => d.preparations.some(prepared =>
            prepared.supported
            && (dosNativeUnitValue(prepared.unit, 'battle.attack_attributes') & ATT_LIFE_STEAL)))
            .map(d => d.label);
        }
        if (retainCells) {
          p.cellTimings.sort((a,b) => a.cell-b.cell);
          for (const entry of p.cellTimings) {
            entry.a = matrixCache.rows[Math.floor(entry.cell / p.dimensions[1])].info.label;
            entry.b = matrixCache.defenders[entry.cell % p.dimensions[1]].label;
          }
        }
        p.properties = structuredClone(pageState.matrix);
        p.cellCoverage = {total:p.totalCells,unsupported:p.unsupportedCells,invalid:p.invalidCells,
          unprepared:p.unpreparedCells,refused:p.refusedCells,
          exact:p.exactOkCells,sampled:p.sampledCells};
        window.profile=null;
        const t = performance.now(); renderMatrixTable(); p.cachedRenderMs=performance.now()-t;
        document.getElementById('matrixAttackerNameFilter').value='spearmen';
        document.getElementById('matrixDefenderNameFilter').value='spearmen';
        const filterStart=performance.now(); renderMatrixTable(); p.cachedFilterMs=performance.now()-filterStart;
        const view=currentMatrixView(); p.filteredDimensions=[view.matrixRows.length,view.matrixCols.length];
        document.getElementById('matrixAttackerNameFilter').value='';
        document.getElementById('matrixDefenderNameFilter').value='';
        return p;
      };
    }, { version, mode, effects: MATRIX_WORKLOADS[settings], rangedDistance: RANGED_DISTANCE, prefilter, retainCells, retainValues, deadline });
    output.timeoutSetting=await page.evaluate(()=>matrixCombatOptions('melee').exactTimeoutMs);
    // Let the version selector's queued main-card recalculation finish before timing a matrix.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    for (let i = 0; i < (repeat === 'cold' ? 1 : 2); i++) {
      if (i) await page.evaluate(() => closeMatrixModal());
      console.log(`PROFILE start ${version} ${mode} ${settings} run ${i + 1}`);
      output.partial = null;
      if (profiler) await profiler.send('Profiler.start');
      let watchdog;
      let result;
      try {
        result = await Promise.race([
          page.evaluate(([mode, discard]) => window.profileRun(mode, discard), [mode, i > 0 && repeat === 'reopen']),
          new Promise((_, reject) => { watchdog = setTimeout(() => reject(new Error(`Profile exceeded ${timeoutMs} ms`)), timeoutMs); }),
        ]);
      } catch (error) {
        if (!error.message.startsWith('Profile exceeded ')) throw error;
        const pending = await page.evaluate(() => {
          const batches = window.profileWorkers.flatMap(w => [...w.requests.values()])
            .filter(r => r.message.type === 'cells').map(({ message: { start, count } }) => ({ start, count }));
          const cellTimings = window.profile.cellTimings;
          window.profileWorkers[0].onmessageerror();
          window.profile = null;
          return { batches, cellTimings };
        });
        result = { incomplete:true, limitMs:timeoutMs, partial:output.partial,
          pending:pending.batches, cellTimings:pending.cellTimings };
        output.runs.push(result);
        const { cellTimings, ...summary } = result;
        console.log('PROFILE incomplete ' + JSON.stringify(summary));
        if (profiler) await profiler.send('Profiler.stop');
        continue;
      } finally { clearTimeout(watchdog); }
      output.runs.push(result);
      if (profiler) {
        const { profile } = await profiler.send('Profiler.stop');
        const filename = path.join(os.tmpdir(), `matrix-cpu-${version}-${mode}-${settings}-run${i + 1}-${Date.now()}.cpuprofile`);
        fs.writeFileSync(filename, JSON.stringify(profile));
        console.log('PROFILE CPU file ' + filename);
      }
      const { longTasks, cellTimings, cellResults, ...summary } = result;
      console.log('PROFILE result ' + JSON.stringify({ ...summary, longTasks: {
        count:longTasks.length, maxMs:Math.max(0,...longTasks), totalMs:longTasks.reduce((a,b)=>a+b,0) } }));
    }
  } catch (error) {
    output.error = error.stack || String(error);
    console.log('PROFILE incomplete ' + JSON.stringify({timeoutMs, partial:output.partial, error:output.error}));
    throw error;
  } finally {
    const filename = path.join(os.tmpdir(), `matrix-profile-${version}-${mode}-${settings}-${Date.now()}.json`);
    fs.writeFileSync(filename, JSON.stringify(output, null, 2));
    console.log('PROFILE file ' + filename);
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
// The deployed build derives rows independently.
// Measure its own functions rather than imposing the current port's call structure on it.
async function measurePublic() {
  const browser = await chromium.launch({ channel:'chrome', headless:true });
  const output = { version, chrome:browser.version(), cpu:os.cpus()[0].model,
    url:'https://ankrh.github.io/master-caster-of-magic-damage-calculator/', runs:[] };
  try {
    for (const mode of ['melee','ranged']) {
      const page = await browser.newPage();
      await page.goto(output.url);
      const result = await page.evaluate(async ([mode, wanted]) => {
        const version = document.getElementById('gameVersion');
        version.value=wanted; version.dispatchEvent(new Event('change'));
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        let statsMs=0, statsCalls=0, renderMs=0, buildMs=0, heartbeatMaxMs=0;
        const stats=buildMatrixUnitStats;
        buildMatrixUnitStats=function(...args) {
          const start=performance.now(); const result=stats(...args);
          statsMs+=performance.now()-start; statsCalls++; return result;
        };
        const render=renderMatrixTable;
        renderMatrixTable=function() { const start=performance.now(); render(); renderMs+=performance.now()-start; };
        const build=buildMatrixCache;
        buildMatrixCache=async function(...args) {
          const start=performance.now(); const result=await build(...args);
          buildMs+=performance.now()-start; return result;
        };
        const snapshot=renderMatrixSnapshot;
        const done=new Promise((resolve,reject) => {
          renderMatrixSnapshot=async function() { try { await snapshot(); resolve(); } catch(error) { reject(error); } };
        });
        let last=performance.now();
        const timer=setInterval(() => {
          const now=performance.now(); heartbeatMaxMs=Math.max(heartbeatMaxMs,now-last); last=now;
        },50);
        const start=performance.now();
        document.getElementById(mode==='melee' ? 'meleeMatrixBtn' : 'rangedMatrixBtn').click();
        await done;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        clearInterval(timer);
        return { mode, totalMs:performance.now()-start, buildMs, statsMs, statsCalls, renderMs,
          heartbeatMaxMs, dimensions:[matrixCache.rows.length,matrixCache.defenders.length],
          version:version.value, workers:navigator.hardwareConcurrency };
      },[mode, version]);
      console.log('PROFILE result '+JSON.stringify(result)); output.runs.push(result);
      await page.close();
    }
  } finally {
    const filename=path.join(os.tmpdir(),`matrix-profile-public-${Date.now()}.json`);
    fs.writeFileSync(filename,JSON.stringify(output,null,2)); console.log('PROFILE file '+filename);
    await browser.close();
  }
}
function measureAcceptance() {
  const cases = ['default', 'haste', 'mixed'].flatMap(setting => ['melee', 'ranged'].map(matrixMode => ({setting,matrixMode})));
  const output = { workload:`${version}-full-matrix`, cases, runs:[],
    source:spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout.trim(),
    generatedAt:new Date().toISOString() };
  const filename = path.join(os.tmpdir(), `matrix-acceptance-${Date.now()}.json`);
  try {
    for (const {setting,matrixMode} of cases) {
      const run = spawnSync(process.execPath,[__filename,version,matrixMode,setting,'warm'],{
        cwd:root,encoding:'utf8',maxBuffer:20*1024*1024,windowsHide:true,
        env:{...process.env,MATRIX_PROFILE_CELLS:'0'} });
      process.stdout.write(run.stdout);
      if (run.error || run.status !== 0) throw new Error(run.error?.message || run.stderr || run.stdout);
      const profilePath = [...run.stdout.matchAll(/^PROFILE file (.+)$/gm)].at(-1)?.[1].trim();
      if (!profilePath) throw new Error('Missing profile file for '+matrixMode+' '+setting);
      const profile = JSON.parse(fs.readFileSync(profilePath));
      if (!output.machine) output.machine={cpu:profile.cpu,logicalCPUs:profile.logicalCPUs,
        chrome:profile.chrome,workers:profile.runs[0].workers};
      for (let i=0;i<profile.runs.length;i++) output.runs.push({matrixMode,setting,
        startup:i===0?'fresh-page':'same-page-warm',profile:profile.runs[i],
        freshPageLoadMs:i===0?profile.freshPageLoadMs:null});
      fs.writeFileSync(filename,JSON.stringify(output,null,2));
      console.log('ACCEPTANCE completed '+matrixMode+' '+setting);
    }
  } finally { fs.writeFileSync(filename,JSON.stringify(output,null,2)); console.log('ACCEPTANCE file '+filename); }
}
(mode === 'public' ? measurePublic() : mode === 'acceptance' ? Promise.resolve().then(measureAcceptance) : main())
  .catch(error => { console.error(error); process.exitCode=1; });
