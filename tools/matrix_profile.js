// INSTRUMENT: measures the shipped matrix in headless Chrome; read by developers investigating matrix latency.
// Run: node tools/matrix_profile.js [melee|ranged] [default|bless|haste] [cold|reopen] [worker-count] [prefilter-term] [batch-size]
// Run: node tools/matrix_profile.js public — compare the presently deployed build, with its own roster.
// Prefilter accepts comma-separated name terms; omit it for complete matrices. Batch-size overrides only the served instrument copy.
// Worker timings are summed across workers, not elapsed latency; translation is included in preparation.
// Timeout coverage is the last completed-batch snapshot (sent at most every 500 ms and at completion).
// No assertions or game expectations. Runtime wrappers collect timing without changing calculation inputs.
// MATRIX_PROFILE_CPU=1 additionally saves a Chrome main-thread CPU profile in the temp directory.
// MATRIX_PROFILE_CELLS=1 retains every cell's query/resolve timings, including unsupported queries.
// MATRIX_PROFILE_DEADLINE_MS overrides the matrix deadline; "exact" disables the fallback.
// Ranged runs state distance 2. Reopen rebuilds the matrix with fresh workers in the same page;
// it retains main-thread JIT/data caches, not worker kernels or calculated matrix cells.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const [mode = 'melee', settings = 'default', repeat = 'cold', workerCount, prefilter, batchSize] = process.argv.slice(2);
if (!['melee', 'ranged', 'public'].includes(mode) || !['default', 'bless', 'haste'].includes(settings)
    || !['cold', 'reopen'].includes(repeat)) throw new Error('Unknown profile arguments');
if (workerCount && (!Number.isInteger(Number(workerCount)) || Number(workerCount) < 1)) {
  throw new Error('Worker count must be a positive integer');
}
if (batchSize && (!Number.isInteger(Number(batchSize)) || Number(batchSize) < 1)) throw new Error('Invalid batch size');
const timeoutMs = Number(process.env.MATRIX_PROFILE_TIMEOUT_MS || 600000);
const retainCells = process.env.MATRIX_PROFILE_CELLS === '1';
const deadline = process.env.MATRIX_PROFILE_DEADLINE_MS;
if (deadline !== undefined && deadline !== 'exact' && (!Number.isFinite(Number(deadline)) || Number(deadline) < 0)) throw Error('Invalid deadline');
if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('Invalid MATRIX_PROFILE_TIMEOUT_MS');

async function main() {
  const server = http.createServer((req, res) => {
    const filename = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0]));
    if (!filename.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(filename, (error, data) => {
      if (error) { res.writeHead(404).end(); return; }
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', filename.endsWith('.js') ? 'application/javascript' : filename.endsWith('.css') ? 'text/css' : 'text/html');
      if (batchSize && filename.endsWith(path.sep + 'ui_matrix.js')) data = Buffer.from(data.toString().replace(/const MATRIX_CELL_BATCH_SIZE = \d+;/, 'const MATRIX_CELL_BATCH_SIZE = ' + Number(batchSize) + ';'));
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const output = { mode, settings, repeat, retainCells, deadline:deadline ?? 'default', batchSize:batchSize ? Number(batchSize) : null, timeoutMs, prefilter:prefilter || null, cpu: os.cpus()[0].model,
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
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await page.evaluate(({ mode, settings, prefilter, retainCells, deadline }) => {
      if (deadline !== undefined) {
        const originalOptions = matrixCombatOptions;
        matrixCombatOptions = function(...args) {
          const options = originalOptions(...args);
          if (deadline === 'exact') delete options.exactTimeoutMs;
          else options.exactTimeoutMs = Number(deadline);
          return options;
        };
      }
      document.getElementById('gameVersion').value = 'mom_1.31';
      document.getElementById('gameVersion').dispatchEvent(new Event('change'));
      ensureMatrixPropertyStateLoaded();
      if (mode === 'ranged') {
        matrixPropertyState.global = matrixPropertyState.global.filter(row => row.key !== 'rangedDist');
        matrixPropertyState.global.push({ key: 'rangedDist', enabled: true, value: 2 });
      }
      if (settings !== 'default') {
        const def = abilityUiDefs().find(d => d.source === 'enchantment' && d.key === settings);
        if (!def) throw new Error('No enchantment definition for ' + settings);
        for (const side of ['a', 'b']) matrixPropertyState[side].push({ key: def.uiKey, enabled: true, value: true });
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
      for (const name of ['dosTranslatePreparation', 'dosPrepareUnit', 'dosPreparedTransport', 'dosMatchPreparedUnits', 'dosCombatUnitViews', 'dosLifeStealTransition', 'dosRunLifeStealHeal']) {
        const original = window[name];
        window[name] = function(...args) {
          const start = performance.now();
          try { return original(...args); }
          finally { const p = window.profile; if (p) {
            const entry = p.functions[name] ||= { calls:0, ms:0 };
            entry.calls++; entry.ms += performance.now()-start;
          } }
        };
      }
      const keepTop = (list, entry) => { list.push(entry); list.sort((a, b) => b.ms - a.ms); list.length = Math.min(list.length, 12); };
      const originalSource = matrixWorkerSource;
      matrixWorkerSource = function() {
        return 'const profileImportStart = performance.now();\n' + originalSource() + `\n
          const profileImportMs = performance.now() - profileImportStart;
          let stats;
          const originalQuery = portResolvePrepared;
          portResolvePrepared = function(pair) {
            const t = performance.now();
            const result = originalQuery(pair);
            const ms = performance.now()-t;
            stats.queryMs += ms; stats.queries++;
            if (${retainCells}) stats.cellTimings.push({cell:stats.startCell+stats.queries-1, queryMs:ms,
              resolveMs:null, supported:result.supported});
            return result;
          };
          const originalResolve = resolveCombat;
          resolveCombat = function(a,b,opts) {
            const t = performance.now(); let result;
            try { result = originalResolve(a,b,opts); return result; }
            finally {
            const ms = performance.now()-t; stats.resolveMs += ms; stats.cells++;
            if (${retainCells}) Object.assign(stats.cellTimings[stats.cellTimings.length-1],
              {resolveMs:ms, cancelled:!result, supported:result ? !result.unsupported : true, refusal:result?.refusal || null});
            if(ms>1000) console.log('PROFILE slow cell '+JSON.stringify({cell:stats.startCell+stats.queries-1,ms}));
            stats.top.push({cell:stats.startCell+stats.queries-1,ms}); stats.top.sort((a,b)=>b.ms-a.ms); stats.top.length=Math.min(stats.top.length,5);
            }
          };
          const originalSample = sampleCombatMeans;
          sampleCombatMeans = function(...args) {
            const start = performance.now(); const result = originalSample(...args);
            const ms = performance.now()-start; stats.sampleMs += ms; stats.sampled++;
            if (${retainCells}) Object.assign(stats.cellTimings[stats.cellTimings.length-1], {sampleMs:ms, samples:result.samples});
            return result;
          };
          const originalHandler = self.onmessage;
          self.onmessage = function(e) { stats={start:performance.now(),startCell:e.data.start,queryMs:0,queries:0,resolveMs:0,cells:0,sampleMs:0,sampled:0,top:[],cellTimings:[]}; originalHandler(e); };
          const originalPost = self.postMessage.bind(self);
          self.postMessage = function(message) { const {start,...timings}=stats; originalPost({...message,profile:{...timings,importMs:profileImportMs,handlerMs:performance.now()-start}}); };
        `;
      };
      const OriginalWorker = Worker;
      window.Worker = class extends OriginalWorker {
        constructor(...args) {
          super(...args);
          this.createdAt = performance.now();
          window.profileWorkers.push(this);
          this.addEventListener('message', e => {
            const p = window.profile; if (!p || !e.data.profile) return;
            const s = e.data.profile;
            if (e.data.type === 'ready') {
              p.workerStartupMs.push(performance.now()-this.createdAt);
              p.workerImportMs += s.importMs; p.workerRestoreMs += s.handlerMs;
              return;
            }
            p.workerQueryMs += s.queryMs; p.workerQueries += s.queries;
            p.workerSampleMs += s.sampleMs; p.sampledCells += s.sampled;
            if (retainCells) p.cellTimings.push(...s.cellTimings);
            p.workerResolveMs += s.resolveMs; p.workerCells += s.cells; p.batchesDone++; p.completedCells += e.data.count;
            p.workerHandlerMs += s.handlerMs;
            p.workerRoundTripMs += performance.now() - this.sentAt;
            for (const entry of s.top) keepTop(p.slowResolution, entry);
            if (performance.now() - p.lastLog >= 500 || p.completedCells === p.totalCells) {
              p.lastLog = performance.now();
              console.log('PROFILE progress ' + JSON.stringify({ elapsedMs:performance.now()-p.start,
                dimensions:p.dimensions, batches:p.batchesDone, completedCells:p.completedCells,
                totalCells:p.totalCells, workerQueryMs:p.workerQueryMs, workerResolveMs:p.workerResolveMs,
                workerHandlerMs:p.workerHandlerMs, workerRoundTripMs:p.workerRoundTripMs,
                workerImportMs:p.workerImportMs, workerRestoreMs:p.workerRestoreMs,
                workerStartupMs:p.workerStartupMs, postMs:p.postMs, functions:p.functions }));
            }
          });
        }
        postMessage(message) {
          const start = this.sentAt = performance.now(); super.postMessage(message);
          if (window.profile) {
            window.profile.postMs += performance.now() - start;
            if (message.type === 'initialize') {
              const value = message.preparations.value;
              window.profile.dimensions = [value.attackers.length, value.defenders.length];
              window.profile.totalCells = value.attackers.length * value.defenders.length;
            }
          }
        }
      };
      const originalRender = renderMatrixTable;
      renderMatrixTable = function() {
        const start = performance.now(); originalRender();
        if (window.profile) window.profile.renderMs += performance.now() - start;
      };
      const observer = new PerformanceObserver(list => {
        if (window.profile) for (const entry of list.getEntries()) window.profile.longTasks.push(entry.duration);
      });
      observer.observe({ entryTypes: ['longtask'] });
      window.profileRun = async mode => {
        window.profileWorkers = [];
        const p = window.profile = { start:performance.now(), lastLog:performance.now(),
          postMs:0, renderMs:0, workerResolveMs:0, workerHandlerMs:0, workerRoundTripMs:0, workerCells:0, batchesDone:0, completedCells:0,
          workerQueryMs:0, workerQueries:0, workerImportMs:0, workerRestoreMs:0, workerStartupMs:[],
          slowResolution:[], cellTimings:[], workerSampleMs:0, sampledCells:0, longTasks:[], functions:{}, heartbeatMaxMs:0, feedbackMs:null };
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
        clearInterval(timer);
        p.totalMs = performance.now()-p.start;
        p.dialogVisible = document.getElementById('matrixModal').classList.contains('is-open');
        p.dimensions = [matrixCache.rows.length,matrixCache.defenders.length];
        p.slowResolution = p.slowResolution.map(e => ({...e, a:matrixCache.rows[Math.floor(e.cell / matrixCache.defenders.length)].info.label,b:matrixCache.defenders[e.cell % matrixCache.defenders.length].label}));
        p.hardwareConcurrency = navigator.hardwareConcurrency;
        p.workers = p.workerStartupMs.length;
        p.lifeStealRoster = matrixCache.defenders.filter(d => d.prepared.supported &&
          (d.prepared.battle.attack_attributes & ATT_LIFE_STEAL)).map(d => d.label);
        if (retainCells) {
          p.cellTimings.sort((a,b) => a.cell-b.cell);
          for (const entry of p.cellTimings) {
            entry.a = matrixCache.rows[Math.floor(entry.cell / p.dimensions[1])].info.label;
            entry.b = matrixCache.defenders[entry.cell % p.dimensions[1]].label;
          }
        }
        p.properties = structuredClone(matrixPropertyState);
        window.profile=null;
        const t = performance.now(); renderMatrixTable(); p.cachedRenderMs=performance.now()-t;
        document.getElementById('matrixAttackerNameFilter').value='spearmen';
        document.getElementById('matrixDefenderNameFilter').value='spearmen';
        const filterStart=performance.now(); renderMatrixTable(); p.cachedFilterMs=performance.now()-filterStart;
        const view=currentMatrixView(); p.filteredDimensions=[view.matrixRows.length,view.matrixCols.length];
        document.getElementById('matrixAttackerNameFilter').value='';
        document.getElementById('matrixDefenderNameFilter').value='';
        window.profile=null;
        return p;
      };
    }, { mode, settings, prefilter, retainCells, deadline });
    // Let the version selector's queued main-card recalculation finish before timing a matrix.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    for (let i = 0; i < (repeat === 'reopen' ? 2 : 1); i++) {
      if (i) await page.evaluate(() => closeMatrixModal());
      console.log(`PROFILE start ${mode} ${settings} run ${i + 1}`);
      output.partial = null;
      if (profiler) await profiler.send('Profiler.start');
      let watchdog;
      let result;
      try {
        result = await Promise.race([
          page.evaluate(mode => window.profileRun(mode), mode),
          new Promise((_, reject) => { watchdog = setTimeout(() => reject(new Error(`Profile exceeded ${timeoutMs} ms`)), timeoutMs); }),
        ]);
      } catch (error) {
        if (!error.message.startsWith('Profile exceeded ')) throw error;
        const pending = await page.evaluate(() => {
          const batches = window.profileWorkers.filter(w => w.pendingBatch).map(w => w.pendingBatch);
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
        const filename = path.join(os.tmpdir(), `matrix-cpu-${mode}-${settings}-${Date.now()}.cpuprofile`);
        fs.writeFileSync(filename, JSON.stringify(profile));
        console.log('PROFILE CPU file ' + filename);
      }
      const { longTasks, cellTimings, ...summary } = result;
      console.log('PROFILE result ' + JSON.stringify({ ...summary, longTasks: {
        count:longTasks.length, maxMs:Math.max(0,...longTasks), totalMs:longTasks.reduce((a,b)=>a+b,0) } }));
    }
  } catch (error) {
    output.error = error.stack || String(error);
    console.log('PROFILE incomplete ' + JSON.stringify({timeoutMs, partial:output.partial, error:output.error}));
    throw error;
  } finally {
    const filename = path.join(os.tmpdir(), `matrix-profile-${mode}-${settings}-${Date.now()}.json`);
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
  const output = { chrome:browser.version(), cpu:os.cpus()[0].model,
    url:'https://ankrh.github.io/master-caster-of-magic-damage-calculator/', runs:[] };
  try {
    for (const mode of ['melee','ranged']) {
      const page = await browser.newPage();
      await page.goto(output.url);
      const result = await page.evaluate(async mode => {
        const version = document.getElementById('gameVersion');
        version.value='mom_1.31'; version.dispatchEvent(new Event('change'));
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
      },mode);
      console.log('PROFILE result '+JSON.stringify(result)); output.runs.push(result);
      await page.close();
    }
  } finally {
    const filename=path.join(os.tmpdir(),`matrix-profile-public-${Date.now()}.json`);
    fs.writeFileSync(filename,JSON.stringify(output,null,2)); console.log('PROFILE file '+filename);
    await browser.close();
  }
}
(mode === 'public' ? measurePublic() : main()).catch(error => { console.error(error); process.exitCode=1; });
