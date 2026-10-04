// INSTRUMENT: cold/warm browser compact-melee and full-matrix applicability; read by F624 study maintainers.
'use strict';
// node tools/solver_compact_melee_browser.js
const fs=require('fs'),http=require('http'),path=require('path'),os=require('os');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const {buildWasm}=require('./solver_compact_melee_measure');
async function main(){
  const compilation=buildWasm();
  const server=http.createServer((req,res)=>{
    const filename=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]==='/'?'/index.html':req.url.split('?')[0]));
    if(!filename.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    fs.readFile(filename,(error,data)=>{
      if(error){res.writeHead(404).end();return;}
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Content-Type',filename.endsWith('.js')?'application/javascript':filename.endsWith('.css')?'text/css':'text/html');
      res.end(data);
    });
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage();
    const navigationStart=performance.now();
    await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    const navigationMs=performance.now()-navigationStart;
    await page.addScriptTag({path:path.join(__dirname,'solver_compact_melee_study.js')});
    const report=await page.evaluate(async bytes=>{
      document.getElementById('gameVersion').value='mom_1.31';
      document.getElementById('gameVersion').dispatchEvent(new Event('change'));
      ensureMatrixPropertyStateLoaded();
      const globals=matrixGlobalsForSide('a','melee','mom_1.31');
      const attackers=[...predefinedMatrixUnitRows('a',matrixEnchantmentRows('a')),selectedMatrixUnitRow('a')];
      const defenders=[...predefinedMatrixUnitRows('b',matrixEnchantmentRows('b')),selectedMatrixUnitRow('b')];
      const context=dosCreatePreparationContext(attackers.at(-1).state,defenders.at(-1).state,globals);
      const preparationStart=performance.now();
      for(const row of attackers)row.prepared=dosPrepareUnit(row.state,'a',context);
      for(const row of defenders)row.prepared=dosPrepareUnit(row.state,'b',context);
      const preparationMs=performance.now()-preparationStart;
      const counts={cells:0,unsupported:0,refused:0,eligible:0,notHandled:0,aborted:0,parity:0,maxJsDifference:0,maxWasmDifference:0,maxPlanBytes:0};
      const times={query:0,compile:0,js:0,wasm:0,reference:0};
      const coldStart=performance.now();
      const {instance}=await WebAssembly.instantiate(new Uint8Array(bytes));
      const wasmInstantiateMs=performance.now()-coldStart;
      const heap=instance.exports.__heap_base.value;
      const wasmSolve=plan=>{
        const aPtr=Math.ceil(heap/8)*8,bPtr=aPtr+plan.toA.length*8,outPtr=bPtr+plan.toB.length*8;
        const needed=outPtr+16;
        if(needed>64*1024*1024)return {tag:'aborted'};
        const memory=instance.exports.memory;
        if(needed>memory.buffer.byteLength)memory.grow(Math.ceil((needed-memory.buffer.byteLength)/65536));
        const data=new Float64Array(memory.buffer);
        data.set(plan.toA,aPtr/8);data.set(plan.toB,bPtr/8);
        instance.exports.solve_compact_melee(aPtr,plan.toA.length,bPtr,plan.toB.length,
          plan.caps[0],plan.caps[1],plan.pending[0],plan.pending[1],outPtr);
        return {tag:'exact',meanDmgToA:data[outPtr/8],meanDmgToB:data[outPtr/8+1]};
      };
      let firstCandidate;
      for(const a of attackers){
        for(const b of defenders){
          const click=portResolvePrepared({a:a.prepared,b:b.prepared});
          if(!click.supported)continue;
          const plan=compileCompactMeleePlan(click.a,click.b,'mom_1.31');
          if(plan.tag==='plan'){firstCandidate={a,b,click,plan};break;}
        }
        if(firstCandidate)break;
      }
      const candidateTimes={first:{},warm:{}};
      for(const stage of ['first','warm']){
        let start=performance.now();
        const plan=compileCompactMeleePlan(firstCandidate.click.a,firstCandidate.click.b,'mom_1.31');
        candidateTimes[stage].compileMs=performance.now()-start;
        start=performance.now();solveCompactMeleeJs(plan);candidateTimes[stage].jsMs=performance.now()-start;
        start=performance.now();wasmSolve(plan);candidateTimes[stage].wasmMs=performance.now()-start;
      }
      const representative=[];
      for(const a of attackers)for(const b of defenders){
        counts.cells++;
        let start=performance.now();const click=portResolvePrepared({a:a.prepared,b:b.prepared});times.query+=performance.now()-start;
        if(!click.supported){counts.unsupported++;continue;}
        start=performance.now();const plan=compileCompactMeleePlan(click.a,click.b,'mom_1.31');times.compile+=performance.now()-start;
        if(plan.tag==='refused'){counts.refused++;continue;}
        if(plan.tag==='notHandled'||plan.tag==='sequence'){counts.notHandled++;continue;}
        if(plan.tag!=='plan')throw Error('Unexpected plan tag '+plan.tag);
        counts.eligible++;
        counts.maxPlanBytes=Math.max(counts.maxPlanBytes,plan.toA.byteLength+plan.toB.byteLength);
        start=performance.now();const js=solveCompactMeleeJs(plan);times.js+=performance.now()-start;
        start=performance.now();const wasm=wasmSolve(plan);times.wasm+=performance.now()-start;
        if(js.tag!=='exact'||wasm.tag!=='exact'){counts.aborted++;continue;}
        start=performance.now();const reference=resolveCombat(click.a,click.b,{version:'mom_1.31',outputMode:'means'});times.reference+=performance.now()-start;
        if(reference.unsupported)throw Error('Reference unsupported for eligible cell');
        const delta=(candidate)=>Math.max(Math.abs(candidate.meanDmgToA-reference.meanDmgToA),Math.abs(candidate.meanDmgToB-reference.meanDmgToB));
        counts.maxJsDifference=Math.max(counts.maxJsDifference,delta(js));
        counts.maxWasmDifference=Math.max(counts.maxWasmDifference,delta(wasm));
        counts.parity++;
        if(representative.length<8)representative.push({a:a.label,b:b.label,reference:[reference.meanDmgToA,reference.meanDmgToB],js:[js.meanDmgToA,js.meanDmgToB],wasm:[wasm.meanDmgToA,wasm.meanDmgToB]});
      }
      return {counts,times,candidateTimes,wasmInstantiateMs,wasmMemoryBytes:instance.exports.memory.buffer.byteLength,
        rows:[attackers.length,defenders.length],preparationMs,representative};
    },[...compilation.bytes]);
    console.log(JSON.stringify({cpu:os.cpus()[0].model,chrome:browser.version(),navigationMs,
      wasmBuildMs:compilation.buildMs,wasmBytes:compilation.bytes.byteLength,...report},null,2));
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(error=>{console.error(error);process.exitCode=1});
