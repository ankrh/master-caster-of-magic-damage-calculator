// INSTRUMENT: C/WebAssembly versus JavaScript sampling timings; read by solver-study maintainers.
'use strict';
// WASM_CC names clang or zig (zig cc is selected automatically). Build products go to OS temp.
// WASM_FAST_MATH=1 enables the optional fast-math comparison build.
// node tools/solver_wasm_study.js bench [samples=20000] [rounds=5]
// node tools/solver_wasm_study.js <case> [samples=100000] [seed=1]
// Default build: JSF32 high-nine-bit dice with an eight-die alias cutoff.
// Passing defines:{} selects the per-die Mulberry32 scalar comparison build.
// solver_rng_study.js selects experimental RNG/layout builds. No runtime edits.
// O3 + LTO inline the phase helpers; SIMD vectorizes individual dice, not sample distributions.
const fs = require('fs'), os = require('os'), path = require('path');
const {performance} = require('perf_hooks');
const {spawnSync} = require('child_process');
function pack(prepared) {
  return require('vm').runInThisContext('packCombatSample')(prepared);
}

function build({fastMath=process.env.WASM_FAST_MATH==='1',defines={RNG:3,BINOMIAL:2,BIN_MIN_N:8},simd=true}={}) {
  const compiler = process.env.WASM_CC || 'clang';
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),'solver-wasm-'));
  const output = path.join(directory,'sampler.wasm');
  const args = [...(/^zig(?:\.exe)?$/i.test(path.basename(compiler)) ? ['cc'] : []),
    '-target','wasm32-freestanding','-O3','-flto',...(simd?['-msimd128']:['-fno-vectorize','-fno-slp-vectorize']),...(fastMath?['-ffast-math']:[]),
    ...Object.entries(defines).map(([k,v])=>`-D${k}=${v}`),
    '-nostdlib','-fno-stack-protector',
    '-Wl,--no-entry','-Wl,--export=__heap_base','-Wl,--export-memory','-Wl,-z,stack-size=65536',
    path.join(__dirname,'solver_wasm_study.c'),'-o',output];
  const start = performance.now();
  const compilation = spawnSync(compiler,args,{encoding:'utf8',windowsHide:true});
  if (compilation.error || compilation.status !== 0)
    throw new Error('Set WASM_CC to a C compiler with wasm32 support. ' + (compilation.error?.message || compilation.stderr));
  return {output,compiler,args,fastMath,buildMs:performance.now()-start};
}
async function createStudy({wasmPath,fastMath,scalarStudy,...buildOptions}={}) {
  const compilation = wasmPath ? {output:wasmPath} : build({fastMath,...buildOptions});
  const bytes=fs.readFileSync(compilation.output);
  const kernelId=require('crypto').createHash('sha256').update(bytes).digest('hex');
  const scalar=scalarStudy || require('./solver_scalar_study').createStudy();
  const shared = require('vm').runInThisContext('({createCombatSampler,packCombatSample})');
  const {sample, wasm} = shared.createCombatSampler(bytes);
  for(const name of ['run_chunk','rng_ptr','trace_configure','draws_low','draws_high',
    ...(wasm.prepare_binomial?['bin_epoch']:[])]) {
    if(typeof wasm[name]!=='function')throw Error('Obsolete sampler ABI; rebuild the Wasm binary (missing '+name+')');
  }
  const pack = shared.packCombatSample;
  return {compilation,kernelId,scalar,wasm,prepare:scalar.prepare,prepareInput:scalar.prepareInput,sample,createSession(prepared,options) {
    return require('./solver_wasm_session').createSession({kernelId,sample,pack},prepared,options);
  }};
}
function compareSamples(a,b) {
  let rawMismatches=0,maximumSummaryDifference=0;
  for(let side=0;side<2;side++) {
    for(let i=0;i<a.samples;i++) if(a.raw[side][i]!==b.raw[side][i]) rawMismatches++;
    for(const field of ['destructionProbability','meanHealing','meanRawDrain'])
      maximumSummaryDifference=Math.max(maximumSummaryDifference,Math.abs(a[field][side]-b[field][side]));
    for(const field of ['mean','variance'])
      maximumSummaryDifference=Math.max(maximumSummaryDifference,Math.abs(a.stats[side][field]-b.stats[side][field]));
  }
  maximumSummaryDifference=Math.max(maximumSummaryDifference,Math.abs(a.covariance-b.covariance));
  let histogramMismatches=0;
  if(a.totals && b.totals) for(let side=0;side<2;side++)
    for(const key of new Set([...Object.keys(a.totals[side]),...Object.keys(b.totals[side])]))
      if(a.totals[side][key]!==b.totals[side][key]) histogramMismatches++;
  return {rawMismatches,histogramMismatches,maximumSummaryDifference,randomWordDifference:a.randomWords-b.randomWords};
}
async function main() {
  const [mode='bench',n=mode==='bench'?'20000':'100000',third=mode==='bench'?'5':'1']=process.argv.slice(2);
  const study=await createStudy(mode==='bench'?{defines:{}}:{});
  console.log(JSON.stringify({node:process.version,cpu:os.cpus()[0].model,...study.compilation}));
  if(mode!=='bench') {
    console.log(JSON.stringify({name:mode,...study.sample(study.prepare(mode),{samples:Number(n),seed:Number(third),histograms:true})}));
    return;
  }
  const samples=Number(n),rounds=Number(third);
  if(!Number.isInteger(rounds) || rounds<1 || rounds>100) throw new Error('Rounds must be 1..100');
  for(const name of ['singleFigure','ordinaryHaste','spearmenHasteWraith','customHeavyLifeSteal','lowResistance','boundary']) {
    const p=study.prepare(name);
    const diagnostic={samples:2000,seed:19,retain:true,histograms:true};
    const comparison=compareSamples(study.scalar.sample(p,diagnostic),study.sample(p,diagnostic));
    const warm={samples:100000,seed:0,histograms:true};
    study.scalar.sample(p,warm); study.sample(p,warm);
    const js=[],wasm=[],wasmCall=[];
    for(let i=0;i<rounds;i++) {
      const options={samples,seed:i+1,histograms:true};
      const runJS=()=>js.push(study.scalar.sample(p,options).elapsedMs);
      const runWasm=()=>{const r=study.sample(p,options);wasm.push(r.elapsedMs);wasmCall.push(r.callMs);};
      if(i%2) {runWasm();runJS();} else {runJS();runWasm();}
    }
    const median=values=>values.toSorted((a,b)=>a-b)[Math.floor(values.length/2)];
    console.log(JSON.stringify({name,samples,rounds,comparison,jsMs:js,wasmMs:wasm,
      medianJsMs:median(js),medianWasmMs:median(wasm),medianWasmCallMs:median(wasmCall),speedup:median(js)/median(wasm)}));
  }
}
module.exports={build,pack,createStudy,compareSamples};
if(require.main===module) main().catch(error=>{console.error(error);process.exitCode=1;});
