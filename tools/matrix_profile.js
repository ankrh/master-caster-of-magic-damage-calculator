// INSTRUMENT: measures the shipped matrix in headless Chrome; read by developers investigating matrix latency.
// Run: node tools/matrix_profile.js [melee|ranged] [default|bless|haste|mixed] [cold|reopen] [worker-count] [prefilter-term] [batch-size]
// Run: node tools/matrix_profile.js acceptance — fixed full melee/ranged workloads, fresh page and same-page repeat.
// Run: node tools/matrix_profile.js public — compare the presently deployed build, with its own roster.
// Prefilter accepts comma-separated name terms; omit it for complete matrices. Batch-size overrides only the served instrument copy.
// Worker timings are summed across workers, not elapsed latency; translation is included in preparation.
// Timeout coverage is the last completed-batch snapshot (sent at most every 500 ms and at completion).
// No assertions or game expectations. Runtime wrappers collect timing without changing calculation inputs.
// MATRIX_PROFILE_CPU=1 additionally saves a Chrome main-thread CPU profile in the temp directory.
// MATRIX_PROFILE_CELLS=1 retains every cell's query/resolve timings, including unsupported queries.
// MATRIX_PROFILE_VALUES=1 retains every cell's ratio, reason, note and sampled flag for parity checks.
// MATRIX_PROFILE_QUERY=full serves the full native redraw for a matrix-query counterfactual.
// MATRIX_PROFILE_STATIC_DISPLAY=1 renders once after calculation, without live cell or progress updates.
// MATRIX_PROFILE_DEADLINE_MS overrides the matrix deadline; "exact" disables the fallback.
// MATRIX_PROFILE_LEGACY=1 forces the JS pair/plan fallback for paired parity checks.
// Ranged runs state distance 2. Reopen rebuilds the matrix with fresh workers in the same page;
// it retains main-thread JIT/data caches, not worker kernels or calculated matrix cells.
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const [mode = 'melee', settings = 'default', repeat = 'cold', workerCount, prefilter, batchSize] = process.argv.slice(2);
if (!['melee', 'ranged', 'public', 'acceptance'].includes(mode) || !['default', 'bless', 'haste', 'mixed'].includes(settings)
    || !['cold', 'reopen'].includes(repeat)) throw new Error('Unknown profile arguments');
if (workerCount && (!Number.isInteger(Number(workerCount)) || Number(workerCount) < 1)) {
  throw new Error('Worker count must be a positive integer');
}
if (batchSize && (!Number.isInteger(Number(batchSize)) || Number(batchSize) < 1)) throw new Error('Invalid batch size');
const timeoutMs = Number(process.env.MATRIX_PROFILE_TIMEOUT_MS || 600000);
const retainCells = process.env.MATRIX_PROFILE_CELLS === '1';
const retainValues = process.env.MATRIX_PROFILE_VALUES === '1';
const fullQuery = process.env.MATRIX_PROFILE_QUERY === 'full';
const staticDisplay = process.env.MATRIX_PROFILE_STATIC_DISPLAY === '1';
const legacyWorker = process.env.MATRIX_PROFILE_LEGACY === '1';
const profileSubcalls = process.env.MATRIX_PROFILE_SUBCALLS === '1';
const profileTransportShape = process.env.MATRIX_PROFILE_TRANSPORT_SHAPE === '1';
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
      if (process.env.MATRIX_PROFILE_DEDUP === '0' && filename.endsWith(path.sep + 'ui_matrix.js')) data = Buffer.from(data.toString()
        .replace('attackers.map(row => sharePreparedFields(row.prepared))', 'attackers.map(row => row.prepared)')
        .replace('defenders.map(row => sharePreparedFields(row.prepared))', 'defenders.map(row => row.prepared)'));
      if (fullQuery && filename.endsWith(path.sep + 'ui_matrix.js')) data = Buffer.from(data.toString()
        .replace('}, { matrixMeans: true });', '}, { matrixMeans: true, clickOracle: true });'));
      if (legacyWorker && filename.endsWith(path.sep + 'ui_matrix.js')) data = Buffer.from(data.toString()
        .replace("if (matrixWasm && nativeTransport && opts.version === 'mom_1.31'", "if (false && matrixWasm && nativeTransport && opts.version === 'mom_1.31'"));
      res.end(data);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const output = { mode, settings, repeat, retainCells, staticDisplay, deadline:deadline ?? 'default', batchSize:batchSize ? Number(batchSize) : null, timeoutMs, prefilter:prefilter || null, cpu: os.cpus()[0].model,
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
    await page.evaluate(({ mode, settings, prefilter, retainCells, retainValues, profileSubcalls, profileTransportShape, deadline, staticDisplay }) => {
      if (staticDisplay) {
        const liveRender = renderMatrixTable;
        renderMatrixTable = function(...args) {
          if (window.profileStaticFinished) return liveRender(...args);
        };
        updateMatrixProgress = () => {};
      }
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
      const effects = settings === 'mixed'
        ? { a: ['haste', 'flameBlade'], b: ['bless', 'stoneSkin'] }
        : { a: settings === 'default' ? [] : [settings], b: settings === 'default' ? [] : [settings] };
      for (const side of ['a', 'b']) for (const key of effects[side]) {
        const def = abilityUiDefs().find(d => d.source === 'enchantment' && d.key === key);
        if (!def) throw new Error('No enchantment definition for ' + key);
        matrixPropertyState[side].push({ key: def.uiKey, enabled: true, value: true });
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
          if (name === 'dosPreparedTransport' && profileTransportShape && window.profile) {
            const rows=[...(args[0].attackers||[]),...(args[0].defenders||[])].filter(row=>row.supported);
            if(rows.length){
              const keys=Object.keys(rows[0].g).map(key=>({key,bytes:JSON.stringify(rows[0].g[key])?.length||0}))
                .filter(entry=>entry.bytes>1000).sort((a,b)=>b.bytes-a.bytes).slice(0,12);
              for(const entry of keys){
                const counts=new Map();
                for(const row of rows){const value=JSON.stringify(row.g[entry.key]);
                  counts.set(value,(counts.get(value)||0)+1);}
                entry.unique=counts.size;entry.maxShared=Math.max(...counts.values());
              }
              window.profile.transportShape={rows:rows.length,keys};
            }
          }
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
        const source = originalSource().replace('if (instance) matrixWasm = instance.instance.exports;',
          `if (instance) { matrixWasm = {...instance.instance.exports};
          for(const [key,name] of [['native_plan_pair','nativePair'],['native_plan_solve','nativeSolve']]){
            const value=matrixWasm[key];matrixWasm[key]=(...args)=>{
              const t=performance.now(),result=value(...args),ms=performance.now()-t;
              stats[name+'Ms']+=ms;stats[name+'Calls']++;
              if(name==='nativePair' && ${retainCells}) stats.cellTimings.push({
                cell:stats.currentCell,queryMs:ms,resolveMs:null,supported:result===0});
              if(name==='nativeSolve'){
                const kind=result?'Aborted':'Success';
                stats['exact'+kind+'Ms']+=ms;stats['exact'+kind+'Cells']++;
                stats.wasmCells++;
              }
              return result;};
          } }`).replace('const cell = start + index;',
          'const cell = start + index; stats.currentCell = cell;');
        return 'const profileImportStart = performance.now();\n' + source + `\n
          const profileImportMs = performance.now() - profileImportStart;
          let stats;
          const blank = () => ({start:performance.now(),startCell:0,queryMs:0,queries:0,
            exactSuccessMs:0,exactSuccessCells:0,exactAbortedMs:0,exactAbortedCells:0,
            exactUnsupportedMs:0,exactUnsupportedCells:0,sampleMs:0,sampled:0,
            wasmStartupMs:0,nativeStartupMs:0,
            wasmCells:0,wasmMemoryBytes:0,wasmAllocatedBytes:0,
            wasmAllocations:0,wasmMemoryGrows:0,
            nativePairMs:0,nativePairCalls:0,nativeSolveMs:0,nativeSolveCalls:0,
            unsupportedCells:0,refusedCells:0,subcalls:{},top:[],cellTimings:[]});
          if (${profileSubcalls}) for(const name of ['dosCopyPreparedValue','dosFinishClick','dosCombatUnitViews',
            'dosOpenSquarePair','dosPreparedRequestOutcomes','dosMatchPreparedUnits']){
            const original=self[name];
            let depth=0;
            self[name]=function(...args){
              const t=performance.now();
              depth++;
              try{return original(...args);}
              finally{
                depth--;
                if(depth===0){
                  const entry=stats.subcalls[name] ||= {calls:0,ms:0};
                  entry.calls++;entry.ms+=performance.now()-t;
                }
              }
            };
          }
          const originalQuery = portResolvePrepared;
          portResolvePrepared = function(pair,options) {
            const t = performance.now();
            const result = originalQuery(pair,options);
            const ms = performance.now()-t;
            stats.queryMs += ms; stats.queries++;
            if (!result.supported) stats.unsupportedCells++;
            else if (result.a?.dos?.refusal) stats.refusedCells++;
            if (${retainCells}) {
              const last=stats.cellTimings[stats.cellTimings.length-1];
              if(last?.cell===stats.currentCell) Object.assign(last,{jsQueryMs:ms,
                supported:result.supported});
              else stats.cellTimings.push({cell:stats.currentCell,queryMs:ms,
                resolveMs:null,supported:result.supported});
            }
            return result;
          };
          const originalResolve = resolveCombat;
          resolveCombat = function(a,b,opts) {
            const t = performance.now(); let result, aborted=false;
            try { result = originalResolve(a,b,opts); return result; }
            catch (error) { aborted = error instanceof CombatDeadlineExceeded; throw error; }
            finally {
            const ms = performance.now()-t;
            const kind = aborted ? 'Aborted' : result?.unsupported ? 'Unsupported' : 'Success';
            stats['exact'+kind+'Ms'] += ms; stats['exact'+kind+'Cells']++;
            if (${retainCells}) Object.assign(stats.cellTimings[stats.cellTimings.length-1],
              {resolveMs:ms, cancelled:aborted, supported:result ? !result.unsupported : true, refusal:result?.refusal || null});
            if(ms>1000) console.log('PROFILE slow cell '+JSON.stringify({cell:stats.startCell+stats.queries-1,ms}));
            stats.top.push({cell:stats.startCell+stats.queries-1,ms}); stats.top.sort((a,b)=>b.ms-a.ms); stats.top.length=Math.min(stats.top.length,5);
            }
          };
          const originalCompact = solveCompactFrontier;
          solveCompactFrontier = function(plan,options) {
            const t = performance.now();
            const result = originalCompact(plan,options);
            const ms = performance.now()-t;
            const kind = result.tag === 'aborted' ? 'Aborted'
              : result.tag === 'unsupported' ? 'Unsupported' : 'Success';
            stats['exact'+kind+'Ms'] += ms; stats['exact'+kind+'Cells']++;
            if (${retainCells}) Object.assign(stats.cellTimings[stats.cellTimings.length-1],
              {resolveMs:ms, cancelled:result.tag==='aborted', supported:result.tag!=='unsupported'});
            if(ms>1000) console.log('PROFILE slow cell '+JSON.stringify({cell:stats.startCell+stats.queries-1,ms}));
            stats.top.push({cell:stats.startCell+stats.queries-1,ms});
            stats.top.sort((a,b)=>b.ms-a.ms); stats.top.length=Math.min(stats.top.length,5);
            return result;
          };
          const originalInstantiate=WebAssembly.instantiate;
          WebAssembly.instantiate=async function(...args){
            const t=performance.now();
            try{return await originalInstantiate.apply(WebAssembly,args);}
            finally{stats.nativeStartupMs+=performance.now()-t;}
          };
          const originalSample = sampleCombatMeans;
          const originalCreateSampler = createCombatSampler;
          createCombatSampler = function(...args) {
            const start = performance.now();
            try { return originalCreateSampler(...args); }
            finally { stats.wasmStartupMs += performance.now()-start; }
          };
          sampleCombatMeans = function(...args) {
            const start = performance.now(); const result = originalSample(...args);
            const ms = performance.now()-start; stats.sampleMs += ms; stats.sampled++;
            if (${retainCells}) Object.assign(stats.cellTimings[stats.cellTimings.length-1],
              {sampleMs:ms,samples:result.samples,
                sampledMeans:[result.meanDmgToA,result.meanDmgToB]});
            return result;
          };
          const originalHandler = self.onmessage;
          self.onmessage = function(e) { stats=blank(); stats.startCell=e.data.start || 0; originalHandler(e); };
          const originalPost = self.postMessage.bind(self);
          self.postMessage = function(message) { const {start,...timings}=stats;
            originalPost({...message,profile:{...timings,
              nativeMemoryBytes:matrixWasm?.memory?.buffer.byteLength||0,
              importMs:profileImportMs,handlerMs:performance.now()-start}}); };
        `;
      };
      const OriginalWorker = Worker;
      window.Worker = class extends OriginalWorker {
        constructor(...args) {
          super(...args);
          this.createdAt = performance.now();
          if (window.profile && window.profile.firstWorkerAt === null) window.profile.firstWorkerAt=this.createdAt;
          this.profileIndex = window.profileWorkers.length;
          window.profileWorkers.push(this);
          this.profileSession = window.profile;
          this.runFirstMessageAt = this.createdAt;
          this.addEventListener('message', e => {
            const p = window.profile; if (!p || !e.data.profile) return;
            const s = e.data.profile;
            const w = p.workerBreakdown[this.profileIndex] ||= {index:this.profileIndex,
              queryMs:0,exactSuccessMs:0,exactAbortedMs:0,sampleMs:0,
              exactCells:0,abortedCells:0,sampledCells:0,completedCells:0,
              firstDispatchMs:null,lastResultMs:null};
            if (e.data.type === 'ready') {
              p.workerDeadlineOptions.push(e.data.deadlineMs);
              p.workerStartupMs.push(performance.now()-this.runFirstMessageAt);
              p.lastWorkerReadyAt=performance.now();
              p.workerImportMs += s.importMs; p.workerRestoreMs += s.handlerMs;
              p.nativeStartupMs += s.nativeStartupMs;
              w.startupMs=performance.now()-this.runFirstMessageAt;
              w.readyAtMs=performance.now()-p.start;
              return;
            }
            if (e.data.type === 'prepared') {
              w.preparationMs = (w.preparationMs || 0) + s.handlerMs;
              p.workerPreparationMs += s.handlerMs;
              p.lastPreparationAt = performance.now();
              return;
            }
            if (p.firstBatchMs === null) p.firstBatchMs = performance.now()-p.start;
            w.queryMs+=s.queryMs;
            w.exactSuccessMs+=s.exactSuccessMs;
            w.exactAbortedMs+=s.exactAbortedMs;
            w.sampleMs+=s.sampleMs;
            w.exactCells+=s.exactSuccessCells;
            w.abortedCells+=s.exactAbortedCells;
            w.sampledCells+=s.sampled;
            w.completedCells+=e.data.count;
            w.lastResultMs=performance.now()-p.start;
            p.workerQueryMs += s.queryMs; p.workerQueries += s.queries;
            for (const key of ['exactSuccessMs','exactSuccessCells','exactAbortedMs','exactAbortedCells',
              'exactUnsupportedMs','exactUnsupportedCells']) p[key] += s[key];
            p.unsupportedCells += e.data.reasons.filter(reason => reason !== null).length;
            p.refusedCells += e.data.refused.filter(Boolean).length;
            p.workerSampleMs += s.sampleMs; p.sampledCells += s.sampled;
            p.wasmStartupMs += s.wasmStartupMs;
            p.nativeStartupMs += s.nativeStartupMs;
            p.nativeMemoryBytes=Math.max(p.nativeMemoryBytes,s.nativeMemoryBytes);
            p.wasmCells += s.wasmCells;
            p.wasmMemoryBytes=Math.max(p.wasmMemoryBytes,s.wasmMemoryBytes);
            p.wasmAllocatedBytes=Math.max(p.wasmAllocatedBytes,s.wasmAllocatedBytes);
            p.wasmAllocations+=s.wasmAllocations;
            p.wasmMemoryGrows+=s.wasmMemoryGrows;
            for(const key of ['nativePairMs','nativePairCalls','nativeSolveMs','nativeSolveCalls'])p[key]+=s[key];
            for(const [name,entry] of Object.entries(s.subcalls)){
              const target=p.workerSubcalls[name] ||= {calls:0,ms:0};
              target.calls+=entry.calls;target.ms+=entry.ms;
            }
            if (retainCells) p.cellTimings.push(...s.cellTimings);
            p.workerResolveMs += s.exactSuccessMs+s.exactAbortedMs+s.exactUnsupportedMs;
            p.workerCells += s.exactSuccessCells+s.exactAbortedCells+s.exactUnsupportedCells;
            p.batchesDone++; p.completedCells += e.data.count;
            p.workerHandlerMs += s.handlerMs;
            p.workerRoundTripMs += performance.now() - this.sentAt;
            p.workerMessageMs += performance.now() - this.sentAt - s.handlerMs;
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
          if (this.profileSession !== window.profile) {
            this.profileSession = window.profile;
            this.profileIndex = window.profileWorkers.length;
            window.profileWorkers.push(this);
            this.runFirstMessageAt = performance.now();
          }
          if (window.profile?.firstWorkerAt === null) window.profile.firstWorkerAt=performance.now();
          const start = this.sentAt = performance.now(); super.postMessage(message);
          if (window.profile) {
            if (message.start !== undefined) {
              const w=window.profile.workerBreakdown[this.profileIndex];
              if (w && w.firstDispatchMs === null) w.firstDispatchMs=start-window.profile.start;
            }
            window.profile.postMs += performance.now() - start;
            if (message.type === 'initialize') {
              const value = message.preparations.value;
              window.profile.dimensions = [value.attackers.length, message.opts.totalDefenders];
              window.profile.totalCells = value.attackers.length * message.opts.totalDefenders;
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
      window.profileRun = async mode => {
        if (staticDisplay) window.profileStaticFinished = false;
        window.profileWorkers = [];
        const p = window.profile = { start:performance.now(), lastLog:performance.now(),
          postMs:0, renderMs:0, workerResolveMs:0, workerHandlerMs:0, workerRoundTripMs:0, workerMessageMs:0,
          exactSuccessMs:0,exactSuccessCells:0,exactAbortedMs:0,exactAbortedCells:0,
          exactUnsupportedMs:0,exactUnsupportedCells:0,unsupportedCells:0,refusedCells:0,
          workerCells:0, batchesDone:0, completedCells:0,
          workerQueryMs:0, workerQueries:0, workerImportMs:0, workerRestoreMs:0,
          workerPreparationMs:0, firstBatchMs:null,
          workerStartupMs:[],workerDeadlineOptions:[],
          slowResolution:[], cellTimings:[], workerSampleMs:0, wasmStartupMs:0,nativeStartupMs:0,
          wasmCells:0,wasmMemoryBytes:0,wasmAllocatedBytes:0,
          nativeMemoryBytes:0,nativePairMs:0,nativePairCalls:0,nativeSolveMs:0,nativeSolveCalls:0,
          wasmAllocations:0,wasmMemoryGrows:0,workerSubcalls:{},sampledCells:0, longTasks:[], functions:{}, heartbeatMaxMs:0, feedbackMs:null,
          buildStart:null,buildEnd:null,firstWorkerAt:null,lastWorkerReadyAt:null,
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
        try {
          await done;
          if (staticDisplay) {
            window.profileStaticFinished = true;
            renderMatrixTable();
            matrixDisplayTiming.completeMs = performance.now() - p.buildStart;
            matrixDisplayTiming.firstResultMs = matrixDisplayTiming.completeMs;
          }
        } finally { clearInterval(timer); }
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        clearInterval(timer);
        p.totalMs = performance.now()-p.start;
        p.displayTiming = { ...matrixDisplayTiming };
        p.firstUsefulMs = p.displayTiming.firstResultMs === null ? null
          : p.displayTiming.firstResultMs + p.buildStart - p.start;
        p.completeUsableMs = p.displayTiming.completeMs === null ? null
          : p.displayTiming.completeMs + p.buildStart - p.start;
        p.preparationMs = (p.lastPreparationAt || p.firstWorkerAt)-p.buildStart;
        p.workerStartupElapsedMs = p.lastWorkerReadyAt-p.firstWorkerAt;
        p.buildMs = p.buildEnd-p.buildStart;
        p.mainOtherMs = p.totalMs-p.buildMs-p.renderMs;
        p.sampleComputeMs = p.workerSampleMs-p.wasmStartupMs;
        p.dialogVisible = document.getElementById('matrixModal').classList.contains('is-open');
        if (staticDisplay) {
          p.renderedPendingCells = document.querySelectorAll('#matrixTableWrap .matrix-cell-pending').length;
          p.renderedCells = document.querySelectorAll('#matrixTableWrap tbody td.matrix-cell').length;
        }
        p.dimensions = [matrixCache.rows.length,matrixCache.defenders.length];
        if (retainValues) p.cellResults=matrixCache.rows.flatMap(row=>row.cells.map(cell=>
          [cell.ratio,cell.unsupported,cell.note,cell.sampled]));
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
        p.cellCoverage = {total:p.totalCells,unsupported:p.unsupportedCells,refused:p.refusedCells,
          exact:p.exactSuccessCells,sampled:p.sampledCells,exactUnsupported:p.exactUnsupportedCells};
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
    }, { mode, settings, prefilter, retainCells, retainValues, profileSubcalls, profileTransportShape, deadline, staticDisplay });
    output.timeoutSetting=await page.evaluate(()=>matrixCombatOptions('melee').exactTimeoutMs);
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
      const { longTasks, cellTimings, cellResults, ...summary } = result;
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
function measureAcceptance() {
  const cases = ['default', 'haste', 'mixed'].flatMap(setting => ['melee', 'ranged'].map(matrixMode => ({setting,matrixMode})));
  const output = { workload:'mom_1.31-full-matrix', cases, runs:[],
    source:spawnSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).stdout.trim(),
    generatedAt:new Date().toISOString() };
  const filename = path.join(os.tmpdir(), `matrix-acceptance-${Date.now()}.json`);
  try {
    for (const {setting,matrixMode} of cases) {
      const run = spawnSync(process.execPath,[__filename,matrixMode,setting,'reopen'],{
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
        startup:i===0?'fresh-page':'same-page',profile:profile.runs[i],
        freshPageLoadMs:i===0?profile.freshPageLoadMs:null});
      fs.writeFileSync(filename,JSON.stringify(output,null,2));
      console.log('ACCEPTANCE completed '+matrixMode+' '+setting);
    }
  } finally { fs.writeFileSync(filename,JSON.stringify(output,null,2)); console.log('ACCEPTANCE file '+filename); }
}
(mode === 'public' ? measurePublic() : mode === 'acceptance' ? Promise.resolve().then(measureAcceptance) : main())
  .catch(error => { console.error(error); process.exitCode=1; });
