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
function pack(prepared) {
  const values=[];
  // ABI order follows the C Side and Plan declarations; input_bytes checks the total size.
  for (const side of prepared.sides) {
    values.push(...side.initial,side.baseHP,side.maxFigures,side.cap);
  }
  const area=p=>p?[p.strength,p.hit*512,p.defense,p.block*512,+p.automatic,p.invulnerability,1]:new Array(7).fill(0);
  for (const p of [prepared.melee,prepared.counter,prepared.thrown,prepared.aGaze,prepared.bGaze,prepared.volley]) {
    if (!p) { values.push(...new Array(30).fill(0)); continue; }
    const t=p.touch;
    if(![0,1,2].includes(t.conventionalKind) || ![0,1,2].includes(t.poisonKind))
      throw Error('Invalid native damage category');
    const row=[p.strength,p.hit*512,p.defense,p.block*512,p.invulnerability,p.blur*512,
      +t.automatic,t.conventionalKind,t.poisonKind,t.poisonStr,t.poisonFail*512,
      t.stoningFail*512,t.dispelEvilFail*512,t.deathTouchFail*512,t.destructionFail*512,
      +(t.lifeStealMod!=null),t.lifeStealRes??0,t.lifeStealMod??0,+p.haste,+p.reread,+t.iterates,...area(p.area),(p.gazeStone||0)*512,(p.gazeDeath||0)*512];
    values.push(...row);
  }
  values.push(...area(prepared.wall),+!!prepared.thrown,+!!prepared.firstStrike,prepared.fear*512,+!!prepared.refused,+!!prepared.aGaze,+!!prepared.bGaze,+!!prepared.ranged);
  if (values.some(n=>!Number.isSafeInteger(n))) throw new Error('Wasm inputs must be safe whole numbers');
  return BigInt64Array.from(values,BigInt);
}
async function createStudy({wasmPath,fastMath,scalarStudy,...buildOptions}={}) {
  const compilation = wasmPath ? {output:wasmPath} : build({fastMath,...buildOptions});
  const bytes=fs.readFileSync(compilation.output);
  const kernelId=require('crypto').createHash('sha256').update(bytes).digest('hex');
  const {instance} = await WebAssembly.instantiate(bytes,{});
  const wasm=instance.exports;
  for(const name of ['run_chunk','rng_ptr','trace_configure','draws_low','draws_high',
    ...(wasm.prepare_binomial?['bin_epoch']:[])]) {
    if(typeof wasm[name]!=='function')throw Error('Obsolete sampler ABI; rebuild the Wasm binary (missing '+name+')');
  }
  let tableInput=null,tableEpoch=null;
  const scalar=scalarStudy || require('./solver_scalar_study').createStudy();
  function sample(prepared,{samples=100000,seed=1,histograms=false,retain=false,rngState,traces=0}={}) {
    const callStart=performance.now();
    if (!Number.isSafeInteger(samples) || samples<1 || samples>0x7FFFFFFF) throw new Error('Invalid Wasm sample count');
    if (!Number.isInteger(seed) || seed<0 || seed>0xFFFFFFFF) throw new Error('Invalid seed');
    if(!Number.isInteger(traces)||traces<0||traces>samples)throw Error('Invalid trace sample count');
    const input=pack(prepared);
    if (input.byteLength!==wasm.input_bytes()) throw new Error('C/JS input ABI mismatch');
    const heap=Number(wasm.__heap_base.value);
    const binCount=histograms?prepared.sides[0].cap+prepared.sides[1].cap+2:0;
    const histogramPtr=histograms?heap:0, rawStart=Math.ceil((heap+binCount*4)/8)*8, rawPtr=retain?rawStart:0;
    const tracePtr=rawStart+(retain?samples*26*8:0);
    const [aFigures,bFigures]=prepared.sides.map(s=>Math.max(0,s.maxFigures));
    const steals=p=>p?.touch.lifeStealMod!=null;
    const traceRows=32+(steals(prepared.thrown)?2*aFigures:0)+(steals(prepared.aGaze)?aFigures:0)
      +(steals(prepared.bGaze)?bFigures:0)+(steals(prepared.counter)?2*bFigures:0)
      +(steals(prepared.melee)?(prepared.firstStrike?65534+aFigures:2*aFigures):0)
      +(steals(prepared.volley)?2*aFigures:0);
    const traceCapacity=traces*traceRows;
    const end=tracePtr+traceCapacity*16*8;
    if (!Number.isSafeInteger(end) || end>0x100000000) throw new Error('Requested output exceeds the Wasm32 address space; use a bounded session');
    if (end>wasm.memory.buffer.byteLength) wasm.memory.grow(Math.ceil((end-wasm.memory.buffer.byteLength)/65536));
    new BigInt64Array(wasm.memory.buffer,wasm.input_ptr(),input.length).set(input);
    if (histograms) new Uint32Array(wasm.memory.buffer,histogramPtr,binCount).fill(0);
    const prepareStart=performance.now();
    if(wasm.prepare_binomial) {
      const epoch=wasm.bin_epoch();
      if(epoch!==tableEpoch || !tableInput || !input.every((n,i)=>n===tableInput[i])) {
        wasm.prepare_binomial();tableInput=input;tableEpoch=wasm.bin_epoch();
      }
    }
    const distributionPreparationMs=performance.now()-prepareStart;
    const start=performance.now();
    wasm.trace_configure(tracePtr,traceCapacity,traces);
    if(rngState) {
      if(rngState.length!==wasm.rng_bytes())throw new Error('RNG checkpoint ABI mismatch');
      new Uint8Array(wasm.memory.buffer,wasm.rng_ptr(),rngState.length).set(rngState);
      wasm.run_chunk(samples,histogramPtr,rawPtr);
    } else wasm.run(samples,seed,histogramPtr,rawPtr);
    const elapsedMs=performance.now()-start;
    const r=new Float64Array(wasm.memory.buffer,wasm.result_ptr(),12);
    const stats=[0,1].map(i=>({mean:r[i]/samples,
      variance:samples>1?Math.max(0,(r[2+i]-r[i]*r[i]/samples)/(samples-1)):null}));
    let totals,raw,diagnostics;
    if (histograms) {
      const bins=new Uint32Array(wasm.memory.buffer,histogramPtr,binCount), split=prepared.sides[0].cap+1;
      totals=[bins.subarray(0,split),bins.subarray(split)].map(hist=>Object.fromEntries(
        Array.from(hist,(n,i)=>[i,n/samples]).filter(([,p])=>p)));
    }
    if (retain) {
      const data=new Float64Array(wasm.memory.buffer,rawPtr,samples*26);
      raw=[new Float64Array(samples),new Float64Array(samples)];
      diagnostics=data.slice();
      if(!diagnostics.every(Number.isSafeInteger))throw Error('Wasm diagnostic integer is outside the safe Number range');
      for (let i=0;i<samples;i++) { raw[0][i]=data[26*i]; raw[1][i]=data[26*i+1]; }
    }
    const traceData=Array.from(new Float64Array(wasm.memory.buffer,tracePtr,wasm.trace_count()*16));
    if(!traceData.every(Number.isSafeInteger))throw Error('Wasm trace integer is outside the safe Number range');
    const output={refusal:prepared.refusal,samples,seed,elapsedMs,distributionPreparationMs,samplesPerSecond:samples*1000/elapsedMs,
      rngState:Array.from(new Uint8Array(wasm.memory.buffer,wasm.rng_ptr(),wasm.rng_bytes())),
      traces:traceData,
      diagnostics,moments:Array.from(r),randomWords:r[11],
      logicalDice:((BigInt(wasm.draws_high()>>>0)<<32n)+BigInt(wasm.draws_low()>>>0)).toString(),stats,totalHP:prepared.sides.map(s=>s.totalHP),
      covariance:samples>1?(r[4]-r[0]*r[1]/samples)/(samples-1):null,
      destructionProbability:[r[5]/samples,r[6]/samples],meanHealing:[r[7]/samples,r[8]/samples],
      meanRawDrain:[r[9]/samples,r[10]/samples],...(totals?{totals}:{}),...(raw?{raw}:{})};
    output.callMs=performance.now()-callStart;return output;
  }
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
