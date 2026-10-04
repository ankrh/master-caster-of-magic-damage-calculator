// INSTRUMENT: compact ordinary-melee parity, allocation and timing; read by F624 study maintainers.
'use strict';
// node --expose-gc tools/solver_compact_melee_measure.js [repeats]
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const {spawnSync} = require('child_process');
const {performance} = require('perf_hooks');
const {loadPresetSourcesIntoRealm} = require('./calculator_sources');

function buildWasm() {
  const output = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'compact-melee-')), 'kernel.wasm');
  const compiler = process.env.WASM_CC || 'clang';
  const args = [...(/zig(?:\.exe)?$/i.test(path.basename(compiler)) ? ['cc'] : []),
    '-target', 'wasm32-freestanding', '-O3', '-nostdlib', '-fno-stack-protector',
    '-Wl,--no-entry', '-Wl,--export=__heap_base', '-Wl,--export-memory',
    path.join(__dirname, 'solver_compact_melee_study.c'), '-o', output];
  const start = performance.now();
  const result = spawnSync(compiler, args, {encoding:'utf8',windowsHide:true});
  if (result.status !== 0) throw Error(result.stderr || result.error?.message);
  return {bytes:fs.readFileSync(output), buildMs:performance.now()-start};
}

async function wasmSolver(bytes) {
  const start = performance.now();
  const {instance} = await WebAssembly.instantiate(bytes);
  const instantiateMs = performance.now()-start;
  const heap = instance.exports.__heap_base.value;
  return {instantiateMs, solve(plan) {
    if (plan.tag !== 'plan') return plan;
    const count = plan.toA.length + plan.toB.length + 2;
    const needed = heap + count * 8;
    if (needed > 64 * 1024 * 1024) return {tag:'aborted', reason:'arenaLimit'};
    const memory = instance.exports.memory;
    if (needed > memory.buffer.byteLength) memory.grow(Math.ceil((needed-memory.buffer.byteLength)/65536));
    const data = new Float64Array(memory.buffer);
    const aPtr = Math.ceil(heap / 8) * 8, bPtr = aPtr + plan.toA.length * 8;
    const outPtr = bPtr + plan.toB.length * 8;
    data.set(plan.toA, aPtr / 8); data.set(plan.toB, bPtr / 8);
    instance.exports.solve_compact_melee(aPtr, plan.toA.length, bPtr, plan.toB.length,
      plan.caps[0], plan.caps[1], plan.pending[0], plan.pending[1], outPtr);
    return {tag:'exact', meanDmgToA:data[outPtr/8], meanDmgToB:data[outPtr/8+1],
      aRemHP:plan.caps[0], bRemHP:plan.caps[1], arenaBytes:memory.buffer.byteLength};
  }};
}

async function main() {
  const repeats = Number(process.argv[2] || 5);
  if (!Number.isInteger(repeats) || repeats < 1) throw Error('Invalid repeats');
  loadPresetSourcesIntoRealm();
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'solver_compact_melee_study.js'), 'utf8'));
  const realm = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,compileCompactMeleePlan,solveCompactMeleeJs})');
  const cases = require('./solver_profile_cases')(realm);
  const compilation = buildWasm(), wasm = await wasmSolver(compilation.bytes);
  const rows = [];
  for (const [name, preset] of Object.entries(cases)) {
    const card = realm.presetToCardState('compact-melee', structuredClone(preset), {version:'mom_1.31',origin:'authored'});
    const click = realm.portResolvePrepared(realm.portPrepareCards(card.a, card.b, card.globals));
    if (!click.supported) { rows.push({name, tag:'unsupported'}); continue; }
    const options = {...card.globals, version:'mom_1.31', outputMode:'means'};
    const reference = realm.resolveCombat(click.a, click.b, options);
    const plan = realm.compileCompactMeleePlan(click.a, click.b, 'mom_1.31');
    if (plan.tag !== 'plan') { rows.push({name, tag:plan.tag}); continue; }
    const js = realm.solveCompactMeleeJs(plan), wasmResult = wasm.solve(plan);
    const difference = Math.max(...['meanDmgToA','meanDmgToB'].map(k => Math.abs(js[k]-reference[k])));
    const wasmDifference = Math.max(...['meanDmgToA','meanDmgToB'].map(k => Math.abs(wasmResult[k]-reference[k])));
    const timings = {reference:[],js:[],wasm:[],compile:[]};
    global.gc?.(); const before = process.memoryUsage().heapUsed;
    for (let i=0; i<repeats; i++) {
      let t=performance.now(); realm.resolveCombat(click.a, click.b, options); timings.reference.push(performance.now()-t);
      t=performance.now(); const fresh=realm.compileCompactMeleePlan(click.a, click.b, 'mom_1.31'); timings.compile.push(performance.now()-t);
      t=performance.now(); realm.solveCompactMeleeJs(fresh); timings.js.push(performance.now()-t);
      t=performance.now(); wasm.solve(fresh); timings.wasm.push(performance.now()-t);
    }
    const after = process.memoryUsage().heapUsed;
    rows.push({name, tag:'exact', difference, wasmDifference, caps:plan.caps,
      pmfLengths:[plan.toA.length,plan.toB.length], timings, heapDelta:after-before,
      jsArenaBytes:js.arenaBytes, wasmArenaBytes:wasmResult.arenaBytes});
  }
  const workload = require('./solver_mechanism_workload').createWorkload({runtime:realm});
  const coverage = {rows:workload.rows.length, supported:0, exact:0, refused:0,
    notHandled:0, unsupported:0, maxJsDifference:0, maxWasmDifference:0, examples:[]};
  for (const row of workload.rows) {
    const input = workload.prepareCell(row), click = input.click || input.prepared || input;
    if (!click.supported) {coverage.unsupported++;continue;}
    coverage.supported++;
    const plan = realm.compileCompactMeleePlan(click.a,click.b,'mom_1.31');
    coverage[plan.tag === 'plan' ? 'exact' : plan.tag === 'sequence' ? 'notHandled' : plan.tag]++;
    if (plan.tag !== 'plan') continue;
    const reference = realm.resolveCombat(click.a,click.b,{version:'mom_1.31',outputMode:'means'});
    const js = realm.solveCompactMeleeJs(plan), wr=wasm.solve(plan);
    const d = Math.max(Math.abs(reference.meanDmgToA-js.meanDmgToA),Math.abs(reference.meanDmgToB-js.meanDmgToB));
    const w = Math.max(Math.abs(reference.meanDmgToA-wr.meanDmgToA),Math.abs(reference.meanDmgToB-wr.meanDmgToB));
    coverage.maxJsDifference=Math.max(coverage.maxJsDifference,d);
    coverage.maxWasmDifference=Math.max(coverage.maxWasmDifference,w);
    if (coverage.examples.length<20) coverage.examples.push({id:row.id,d,w,
      means:[reference.meanDmgToA,reference.meanDmgToB],js:[js.meanDmgToA,js.meanDmgToB],wasm:[wr.meanDmgToA,wr.meanDmgToB]});
  }
  let allocation;
  if (process.env.COMPACT_HEAP === '1') {
    const {Session}=require('inspector'); const session=new Session();session.connect();
    const post=(method,params={})=>new Promise((resolve,reject)=>session.post(method,params,(e,v)=>e?reject(e):resolve(v)));
    const card=realm.presetToCardState('heap',structuredClone(cases.singleFigure),{version:'mom_1.31',origin:'authored'});
    const click=realm.portResolvePrepared(realm.portPrepareCards(card.a,card.b,card.globals));
    const options={version:'mom_1.31',outputMode:'means'};
    const plan=realm.compileCompactMeleePlan(click.a,click.b,'mom_1.31');
    allocation={};
    await post('HeapProfiler.enable');
    for(const [name,run] of Object.entries({reference:()=>realm.resolveCombat(click.a,click.b,options),
      js:()=>realm.solveCompactMeleeJs(realm.compileCompactMeleePlan(click.a,click.b,'mom_1.31')),
      wasm:()=>wasm.solve(realm.compileCompactMeleePlan(click.a,click.b,'mom_1.31'))})) {
      for(let i=0;i<20;i++)run();global.gc?.();
      await post('HeapProfiler.startSampling',{samplingInterval:4096,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
      const start=performance.now();for(let i=0;i<1000;i++)run();
      const ms=performance.now()-start;
      const {profile}=await post('HeapProfiler.stopSampling');
      allocation[name]={calls:1000,ms,sampledAllocatedBytes:profile.samples.reduce((sum,sample)=>sum+sample.size,0)};
    }
    session.disconnect();
  }
  console.log(JSON.stringify({cpu:os.cpus()[0].model, node:process.version,
    buildMs:compilation.buildMs, wasmInstantiateMs:wasm.instantiateMs,
    wasmBytes:compilation.bytes.byteLength, rows,coverage,allocation},null,2));
}
module.exports={buildWasm,wasmSolver};
if (require.main === module) main().catch(error => {console.error(error);process.exitCode=1});
