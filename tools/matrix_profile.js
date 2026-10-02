// INSTRUMENT: measures the shipped matrix in headless Chrome; read by developers investigating matrix latency.
// Run: node tools/matrix_profile.js [melee|ranged] [default|bless|haste] [cold|reopen] [worker-count] [prefilter-term]
// Run: node tools/matrix_profile.js public — compare the presently deployed build, with its own roster.
// No assertions or game expectations. Runtime wrappers collect timing without changing calculation inputs.
// MATRIX_PROFILE_CPU=1 additionally saves a Chrome main-thread CPU profile in the temp directory.
// Ranged runs state distance 2. Reopen rebuilds the matrix with fresh workers in the same page;
// it retains main-thread JIT/data caches, not worker kernels or calculated matrix cells.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const [mode = 'melee', settings = 'default', repeat = 'cold', workerCount, prefilter] = process.argv.slice(2);
if (!['melee', 'ranged', 'public'].includes(mode) || !['default', 'bless', 'haste'].includes(settings)
    || !['cold', 'reopen'].includes(repeat)) throw new Error('Unknown profile arguments');
if (workerCount && (!Number.isInteger(Number(workerCount)) || Number(workerCount) < 1)) {
  throw new Error('Worker count must be a positive integer');
}
const timeoutMs = Number(process.env.MATRIX_PROFILE_TIMEOUT_MS || 600000);
if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('Invalid MATRIX_PROFILE_TIMEOUT_MS');

async function main() {
  const server = http.createServer((req, res) => {
    const filename = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0] === '/' ? '/index.html' : req.url.split('?')[0]));
    if (!filename.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
    fs.readFile(filename, (error, data) => {
      if (error) { res.writeHead(404).end(); return; }
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', filename.endsWith('.js') ? 'application/javascript' : filename.endsWith('.css') ? 'text/css' : 'text/html');
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const output = { mode, settings, repeat, prefilter:prefilter || null, cpu: os.cpus()[0].model,
    logicalCPUs: os.availableParallelism(), chrome: browser.version(), runs: [], progress: [] };
  try {
    const page = await browser.newPage();
    const profiler = process.env.MATRIX_PROFILE_CPU === '1' ? await page.context().newCDPSession(page) : null;
    if (profiler) await profiler.send('Profiler.enable');
    page.on('console', msg => { if (msg.text().startsWith('PROFILE ')) {
      console.log(msg.text()); output.progress.push(msg.text());
    } });
    page.on('pageerror', error => console.error(error));
    if (workerCount) await page.addInitScript(n => Object.defineProperty(navigator, 'hardwareConcurrency', { value: n }), Number(workerCount));
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await page.evaluate(({ mode, settings, prefilter }) => {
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
          return filterMeleeMatrixIndexes(rows.map((_,i)=>i), rows, [prefilter.toLowerCase()]).map(i=>rows[i]);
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
            try { return originalQuery(pair); }
            finally { stats.queryMs += performance.now()-t; stats.queries++; }
          };
          const originalResolve = resolveCombat;
          resolveCombat = function(a,b,opts) {
            const t = performance.now(); const result = originalResolve(a,b,opts);
            const ms = performance.now()-t; stats.resolveMs += ms; stats.cells++;
            if(ms>1000) console.log('PROFILE slow cell '+JSON.stringify({row:stats.row,index:stats.queries-1,ms}));
            stats.top.push({index:stats.queries-1,ms}); stats.top.sort((a,b)=>b.ms-a.ms); stats.top.length=Math.min(stats.top.length,5);
            return result;
          };
          const originalHandler = self.onmessage;
          self.onmessage = function(e) { stats={start:performance.now(),row:e.data.rowIndex,queryMs:0,queries:0,resolveMs:0,cells:0,top:[]}; originalHandler(e); };
          const originalPost = self.postMessage.bind(self);
          self.postMessage = function(message) { const {start,...timings}=stats; originalPost({...message,profile:{...timings,importMs:profileImportMs,handlerMs:performance.now()-start}}); };
        `;
      };
      const OriginalWorker = Worker;
      window.Worker = class extends OriginalWorker {
        constructor(...args) {
          super(...args);
          this.createdAt = performance.now();
          this.addEventListener('message', e => {
            const p = window.profile; if (!p || !e.data.profile) return;
            const s = e.data.profile;
            if (e.data.type === 'ready') {
              p.workerStartupMs.push(performance.now()-this.createdAt);
              p.workerImportMs += s.importMs; p.workerRestoreMs += s.handlerMs;
              return;
            }
            p.workerQueryMs += s.queryMs; p.workerQueries += s.queries;
            p.workerResolveMs += s.resolveMs; p.workerCells += s.cells; p.rowsDone++;
            p.workerHandlerMs += s.handlerMs;
            p.workerRoundTripMs += performance.now() - this.sentAt;
            for (const entry of s.top) keepTop(p.slowResolution, { row: e.data.rowIndex, ...entry });
            if (performance.now() - p.lastLog > 15000) {
              console.log('PROFILE ' + JSON.stringify({ seconds:(performance.now()-p.start)/1000, rows:p.rowsDone, queries:p.workerQueries, querySeconds:p.workerQueryMs/1000 }));
              p.lastLog = performance.now();
            }
          });
        }
        postMessage(message) {
          const start = this.sentAt = performance.now(); super.postMessage(message);
          if (window.profile) window.profile.postMs += performance.now() - start;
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
        const p = window.profile = { start:performance.now(), lastLog:performance.now(),
          postMs:0, renderMs:0, workerResolveMs:0, workerHandlerMs:0, workerRoundTripMs:0, workerCells:0, rowsDone:0,
          workerQueryMs:0, workerQueries:0, workerImportMs:0, workerRestoreMs:0, workerStartupMs:[],
          slowResolution:[], longTasks:[], functions:{}, heartbeatMaxMs:0, feedbackMs:null };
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
        await done;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        clearInterval(timer);
        p.totalMs = performance.now()-p.start;
        p.dialogVisible = document.getElementById('matrixModal').classList.contains('is-open');
        p.dimensions = [matrixCache.rows.length,matrixCache.defenders.length];
        p.slowResolution = p.slowResolution.map(e => ({...e, a:matrixCache.rows[e.row].info.label,b:matrixCache.defenders[e.index].label}));
        p.hardwareConcurrency = navigator.hardwareConcurrency;
        p.workers = Math.min(navigator.hardwareConcurrency || 4,matrixCache.rows.length);
        p.properties = structuredClone(matrixPropertyState);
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
    }, { mode, settings, prefilter });
    // Let the version selector's queued main-card recalculation finish before timing a matrix.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    for (let i = 0; i < (repeat === 'reopen' ? 2 : 1); i++) {
      if (i) await page.evaluate(() => closeMatrixModal());
      console.log(`PROFILE start ${mode} ${settings} run ${i + 1}`);
      if (profiler) await profiler.send('Profiler.start');
      let watchdog;
      let result;
      try {
        result = await Promise.race([
          page.evaluate(mode => window.profileRun(mode), mode),
          new Promise((_, reject) => { watchdog = setTimeout(() => reject(new Error(`Profile exceeded ${timeoutMs} ms`)), timeoutMs); }),
        ]);
      } finally { clearTimeout(watchdog); }
      output.runs.push(result);
      if (profiler) {
        const { profile } = await profiler.send('Profiler.stop');
        const filename = path.join(os.tmpdir(), `matrix-cpu-${mode}-${settings}-${Date.now()}.cpuprofile`);
        fs.writeFileSync(filename, JSON.stringify(profile));
        console.log('PROFILE CPU file ' + filename);
      }
      const { longTasks, ...summary } = result;
      console.log('PROFILE result ' + JSON.stringify({ ...summary, longTasks: {
        count:longTasks.length, maxMs:Math.max(0,...longTasks), totalMs:longTasks.reduce((a,b)=>a+b,0) } }));
    }
  } catch (error) {
    output.error = error.stack || String(error);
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
