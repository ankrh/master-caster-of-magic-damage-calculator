// INSTRUMENT: browser worker/matrix crossover timings; read by F618 selector study maintainers.
'use strict';
const fs=require('fs'),path=require('path');
// Synchronous SHA-256 adapter for the unchanged CommonJS session's checkpoint API.
// Integer operations implement FIPS 180-4; Node verifies its output before timing.
function sha256(text) {
  const bytes=typeof text==='string'?new TextEncoder().encode(text):text,length=Math.ceil((bytes.length+9)/64)*64,data=new Uint8Array(length);
  data.set(bytes);data[bytes.length]=128;const view=new DataView(data.buffer);
  view.setUint32(length-8,Math.floor(bytes.length/536870912));view.setUint32(length-4,bytes.length*8>>>0);
  const primes=[],k=[],h=[];for(let n=2;primes.length<64;n++)if(!primes.some(p=>n%p===0)){
    primes.push(n);k.push((Math.cbrt(n)%1)*4294967296>>>0);if(h.length<8)h.push((Math.sqrt(n)%1)*4294967296>>>0);
  }
  const ro=(x,n)=>(x>>>n)|(x<<(32-n)),w=new Uint32Array(64);
  for(let offset=0;offset<length;offset+=64){
    for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);
    for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=w[i-16]+(ro(x,7)^ro(x,18)^(x>>>3))+w[i-7]+(ro(y,17)^ro(y,19)^(y>>>10));}
    let [a,b,c,d,e,f,g,j]=h;
    for(let i=0;i<64;i++){const t1=(j+(ro(e,6)^ro(e,11)^ro(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0,
      t2=((ro(a,2)^ro(a,13)^ro(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
      j=g;g=f;f=e;e=d+t1>>>0;d=c;c=b;b=a;a=t1+t2>>>0;}
    [a,b,c,d,e,f,g,j].forEach((v,i)=>h[i]=h[i]+v>>>0);
  }
  return h.map(v=>v.toString(16).padStart(8,'0')).join('');
}
function workerSource() {
  const modules=Object.fromEntries(['solver_mechanism_workload','solver_scalar_study','solver_wasm_study','solver_wasm_session','solver_selector','sampler_projection'].map(name=>
    ['./'+name,fs.readFileSync(path.join(__dirname,name+'.js'),'utf8')]));
  const sources=require('./calculator_sources').presetSourceFiles().map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n');
  return `const sha256=${sha256.toString()};
    const modules=${JSON.stringify(modules)},cache={},bytesHolder={};
    const require=name=>{
      if(name==='crypto')return {createHash:()=>{const chunks=[];return {update(v){chunks.push(typeof v==='string'?new TextEncoder().encode(v):v);return this;},digest:()=>{const bytes=new Uint8Array(chunks.reduce((s,c)=>s+c.length,0));let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}return sha256(bytes);}}}};
      if(name==='perf_hooks')return {performance};
      if(name==='vm')return {runInThisContext:s=>(0,eval)(s)};
      if(name==='fs')return {readFileSync:()=>bytesHolder.bytes};
      if(name==='os'||name==='path'||name==='child_process')return {};
      if(name==='./calculator_sources')return {loadPresetSourcesIntoRealm:()=>{}};
      if(name==='./solver_comparison_study')return {severeCases:()=>({})};
      if(cache[name])return cache[name].exports;
      if(!modules[name])throw Error('Unmapped module '+name);
      const module={exports:{}};cache[name]=module;new Function('require','module','exports',modules[name])(require,module,module.exports);return module.exports;
    };
    ${sources}
    const workload=require('./solver_mechanism_workload').createWorkload({runtime:(0,eval)('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat})')});
    let study,model;
    onmessage=async({data:p})=>{try{
      if(p.bytes){bytesHolder.bytes=new Uint8Array(p.bytes);model=p.model;const t=performance.now();study=await require('./solver_wasm_study').createStudy({wasmPath:'memory'});
        postMessage({type:'ready',setupMs:performance.now()-t,workload:workload.identity,kernel:study.kernelId,hashProbe:sha256('abc')});return;}
      const t=performance.now(),input=workload.prepareCell(p.row),sharedPreparationMs=performance.now()-t;
      postMessage({type:'prepared',inputId:input.inputId,sharedPreparationMs});
      let method=p.method,lowered,selectorLoweringMs=0,selectorMs=0,choice;
      if(method==='selected'){
        const lowerStart=performance.now();lowered=study.prepareInput(input);selectorLoweringMs=performance.now()-lowerStart;
        const selectStart=performance.now();choice=require('./solver_selector').select(model,lowered,p.samples);selectorMs=performance.now()-selectStart;method=choice.method;
      }
      const selection={selectedMethod:method,selectorLoweringMs,selectorMs,choice};
      if(method==='exact'){
        postMessage({type:'start'});const start=performance.now(),result=workload.exact(input,'means');
        const solveMs=performance.now()-start;
        postMessage({type:'result',status:'complete',...selection,solveMs,totalMs:solveMs+selectorLoweringMs+selectorMs,sharedPreparationMs,inputId:input.inputId,means:[result.meanDmgToA,result.meanDmgToB]});
      }else{
        const measured=${require('./solver_crossover_study').measureSample.toString()};
        const result=await measured(study,input,p.samples,p.seed,lowered);
        postMessage({type:'result',...result,...selection,totalMs:result.totalMs+selectorLoweringMs+selectorMs,sharedPreparationMs,inputId:input.inputId});
      }
    }catch(e){postMessage({type:'error',error:e.stack})}};`;
}
async function run({compilation,workload,repeats,timeoutMs,emit,model=null}) {
  const {chromium}=require('playwright'),browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage();
    emit({type:'browser-environment',browser:browser.version(),workers:2,headless:true,
      note:'Two persistent workers per matrix pass, dynamic one-cell queue, canonical prepared inputs; includes preparation/serialization/dispatch. Not UI rendering or a rectangular Cartesian roster matrix. Real production cache reuse across cells; sampler tables rebuild on changed plans.'});
    await page.exposeFunction('emitMeasurement',emit);
    const source=workerSource(),bytes=Array.from(fs.readFileSync(compilation.output));
    const expectedHash=require('crypto').createHash('sha256').update('abc').digest('hex');
    await page.evaluate(async({source,bytes,rows,counts,repeats,timeoutMs,identity,expectedHash,expectedKernel,model})=>{
      const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      async function launch(){const worker=new Worker(url),t=performance.now();
        const ready=await new Promise((resolve,reject)=>{worker.onerror=e=>reject(Error(e.message));worker.onmessage=e=>e.data.type==='error'?reject(Error(e.data.error)):resolve(e.data);worker.postMessage({bytes,model});});
        if(ready.workload!==identity||ready.hashProbe!==expectedHash||ready.kernel!==expectedKernel)throw Error('Browser source/hash identity mismatch');
        return {worker,startupMs:performance.now()-t,setupMs:ready.setupMs};}
      async function request(slot,data){return new Promise((resolve,reject)=>{
        const start=performance.now();let timer,shared,inputId;
        slot.worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message));};
        slot.worker.onmessage=async({data:r})=>{
          if(r.type==='prepared'){shared=r.sharedPreparationMs;inputId=r.inputId;}
          if(r.type==='start')timer=setTimeout(()=>{slot.worker.terminate();resolve({status:'censored',solveLowerBoundMs:timeoutMs,sharedPreparationMs:shared,inputId,dispatchMs:performance.now()-start});},timeoutMs);
          if(r.type==='error'){clearTimeout(timer);reject(Error(r.error));}
          if(r.type==='result'){clearTimeout(timer);resolve({...r,dispatchMs:performance.now()-start});}
        };slot.worker.postMessage(data);
      });}
      try{
        const methods=[{method:'exact',samples:null},...counts.map(samples=>({method:'sample',samples})),...(model?counts.map(samples=>({method:'selected',samples})):[])];
        for(let repeat=0;repeat<repeats;repeat++)for(let j=0;j<methods.length;j++){
          const {method,samples}=methods[(j+repeat)%methods.length];
          const start=performance.now(),slots=await Promise.all([launch(),launch()]),ready=performance.now();
          let next=0,completed=0,censored=0,workMs=0,sharedMs=0,lowerBoundMs=0;const measuredRows=[];
          const ordered=repeat%2?[...rows].reverse():rows;
          await Promise.all(slots.map(async(initial,i)=>{let slot=initial;
            while(next<ordered.length){const row=ordered[next++],r=await request(slot,{row,method,samples,seed:61701+repeat});
              const out={...r,type:'matrix-cell',environment:'browser',id:row.id,split:row.split,family:row.family,repeat,method,samples,cache:'matrix-reuse'};
              measuredRows.push(out);
              sharedMs+=r.sharedPreparationMs||0;
              if(r.status==='censored'){censored++;lowerBoundMs+=r.solveLowerBoundMs;slot=await launch();slots[i]=slot;}
              else{completed++;workMs+=r.totalMs??r.solveMs;lowerBoundMs+=r.totalMs??r.solveMs;}
            }}));
          const end=performance.now();for(const slot of slots)slot.worker.terminate();
          for(const row of measuredRows)await window.emitMeasurement(row);
          await window.emitMeasurement({type:'matrix',environment:'browser',repeat,method,samples,workers:2,completed,censored,
            startupMs:ready-start,elapsedMs:end-start,dispatchWorkMs:end-ready,completedCellsPerSecond:1000*completed/(end-start),
            summedCompletedWorkMs:workMs,summedSharedPreparationMs:sharedMs,summedWorkLowerBoundMs:lowerBoundMs,
            bound:censored?'Censored exact workload; elapsed is bounded-attempt latency, not completion latency':'complete'});
        }
      }finally{URL.revokeObjectURL(url);}
    },{source,bytes,rows:workload.rows,counts:require('./solver_crossover_study').COUNTS,repeats,timeoutMs,identity:workload.identity,expectedHash,expectedKernel:require('crypto').createHash('sha256').update(fs.readFileSync(compilation.output)).digest('hex'),model});
  }finally{await browser.close();}
}
module.exports={run,sha256,workerSource};
