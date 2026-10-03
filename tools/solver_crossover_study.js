// INSTRUMENT: production means versus complete fixed-count sessions; read by F618 selector study maintainers.
'use strict';
// node tools/solver_crossover_study.js [repeats=2] [exactMilliseconds=1500] [node|browser|all]
// Timing rows are cached as observations, never as exact results; every invocation measures anew.
const fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const {performance}=require('perf_hooks');
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const {COUNTS}=require('./solver_selector');
const hash=v=>crypto.createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const runtimeExpression='({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,dosClickContext,dosClickIsRanged,mom131CellState,resolveCombat})';
function nativeWorkload() {
  return require('./solver_mechanism_workload').createWorkload({runtime:require('vm').runInThisContext(runtimeExpression)});
}
async function measureSample(study,input,samples,seed,prepared) {
  const t=performance.now(),p=prepared||study.prepareInput(input),loweringMs=performance.now()-t;
  const start=performance.now(),session=study.createSession(p,{samples,seed});
  const created=performance.now();session.advance(samples);
  const solved=performance.now(),result=session.result(),ended=performance.now();
  return {status:'complete',samples,loweringMs,sessionSetupMs:created-start,solveMs:solved-created,
    resultMs:ended-solved,totalMs:ended-t,metrics:session.metrics(),means:result.stats.map(s=>s.mean),completed:result.samples};
}
if(!isMainThread && workerData?.crossover) {
  (async()=>{
    const start=performance.now();
    require('./calculator_sources').loadPresetSourcesIntoRealm();
    const workload=nativeWorkload();
    parentPort.postMessage({type:'ready',loadMs:performance.now()-start});
    parentPort.on('message',({row,repeat})=>{
      try {
        const p=performance.now(),input=workload.prepareCell(row),sharedPreparationMs=performance.now()-p;
        parentPort.postMessage({type:'prepared',inputId:input.inputId,sharedPreparationMs});
        for(const cache of ['cold','warm']) {
          parentPort.postMessage({type:'start',cache});
          const t=performance.now(),result=workload.exact(input,'means');
          parentPort.postMessage({type:'measurement',method:'exact',cache,repeat,id:row.id,
            status:'complete',solveMs:performance.now()-t,means:[result.meanDmgToA,result.meanDmgToB]});
        }
        parentPort.postMessage({type:'done'});
      } catch(e) {parentPort.postMessage({type:'error',error:e.stack});}
    });
  })().catch(e=>{throw e;});
}
function exactPair(row,repeat,timeoutMs) {
  return new Promise((resolve,reject)=>{
    const begin=performance.now(),w=new Worker(__filename,{workerData:{crossover:true}}),rows=[];
    let timer,started,phase,shared,load,finished=false;
    const finish=async(error)=>{if(finished)return;finished=true;clearTimeout(timer);await w.terminate();
      if(error)reject(error);else resolve({rows,sharedPreparationMs:shared,workerLoadMs:load,wallMs:performance.now()-begin});};
    // Startup has its own watchdog. Only a solve-phase timeout is an exact bound.
    timer=setTimeout(()=>finish(Error('Exact worker startup timeout')),30000);
    w.on('error',finish);
    w.on('message',r=>{
      if(finished)return;
      if(r.type==='ready'){load=r.loadMs;w.postMessage({row,repeat});}
      if(r.type==='prepared'){shared=r.sharedPreparationMs;}
      if(r.type==='start'){
        clearTimeout(timer);phase=r.cache;started=performance.now();
        timer=setTimeout(()=>{rows.push({method:'exact',cache:phase,repeat,id:row.id,status:'censored',
          solveLowerBoundMs:timeoutMs,observedWaitMs:performance.now()-started});finish();},timeoutMs);
      }
      if(r.type==='measurement'){clearTimeout(timer);rows.push(r);}
      if(r.type==='done')finish();
      if(r.type==='error')finish(Error(r.error));
    });
  });
}
function distribution(values) {
  const v=values.toSorted((a,b)=>a-b);
  return v.length?{n:v.length,min:v[0],p50:v[Math.floor((v.length-1)*.5)],p90:v[Math.floor((v.length-1)*.9)],p99:v[Math.floor((v.length-1)*.99)],max:v.at(-1),sum:v.reduce((a,b)=>a+b,0)}:null;
}
function summarize(rows) {
  const out=[];
  for(const environment of [...new Set(rows.map(r=>r.environment))])for(const split of ['fit','held-out'])
    for(const method of ['exact','sample'])for(const cache of [...new Set(rows.filter(r=>r.environment===environment).map(r=>r.cache))])for(const samples of method==='exact'?[null]:COUNTS) {
      const selected=rows.filter(r=>r.environment===environment&&r.split===split&&r.method===method&&r.cache===cache&&(method==='exact'||r.samples===samples));
      if(!selected.length)continue;
      out.push({environment,split,method,cache,samples,complete:selected.filter(r=>r.status==='complete').length,
        censored:selected.filter(r=>r.status==='censored').length,solveMs:distribution(selected.filter(r=>r.status==='complete').map(r=>r.solveMs)),
        totalMs:distribution(selected.filter(r=>r.status==='complete').map(r=>r.totalMs??r.solveMs)),
        workloadLowerBoundMs:selected.reduce((s,r)=>s+(r.status==='censored'?r.solveLowerBoundMs:(r.totalMs??r.solveMs)),0)});
    }
  return out;
}
async function main() {
  const repeats=Number(process.argv[2]||2),timeoutMs=Number(process.argv[3]||1500),mode=process.argv[4]||'all';
  if(!Number.isInteger(repeats)||repeats<2||repeats>10||!Number.isInteger(timeoutMs)||timeoutMs<1||!['node','browser','all'].includes(mode))throw Error('Invalid protocol');
  const {build,createStudy}=require('./solver_wasm_study'),compilation=build(),study=await createStudy({wasmPath:compilation.output});
  const workload=nativeWorkload(),source=require('./solver_validation_study').sourceIdentity();
  const instruments=['solver_crossover_study.js','solver_crossover_browser.js','solver_wasm_study.js','solver_wasm_session.js','solver_scalar_study.js'];
  const instrumentSource=hash(instruments.map(f=>[f,hash(fs.readFileSync(path.join(__dirname,f),'utf8'))]));
  const environment={node:process.version,v8:process.versions.v8,platform:process.platform,release:os.release(),cpu:os.cpus()[0].model,
    logicalCPUs:os.cpus().length,compiler:compilation.compiler,compilerArgs:compilation.args,buildMs:compilation.buildMs};
  const environmentId=hash(environment),output=path.join(os.tmpdir(),'solver-crossover-'+Date.now()+'.jsonl'),rows=[];
  const emit=r=>fs.appendFileSync(output,JSON.stringify({source,instrumentSource,kernel:study.kernelId,environmentId,
    workload:workload.identity,heldOut:workload.heldOutIdentity,...r})+'\n');
  emit({type:'protocol',counts:COUNTS,repeats,timeoutMs,environment,mode,
    note:'Held-out observations are frozen evaluation data, excluded from fitting. Cold means a fresh exact realm / fresh Wasm instance, warm means immediately repeated same prepared input. Exact has no separate input lowering API: solveMs includes its internal setup and real kernel caches. No timing truth cache.'});
  console.log(JSON.stringify({output,cells:workload.rows.length,counts:COUNTS,repeats,timeoutMs}));
  if(mode!=='browser')for(let repeat=0;repeat<repeats;repeat++) {
    const order=repeat%2?[...workload.rows].reverse():workload.rows;
    for(const [index,row]of order.entries()) {
      const t=performance.now(),input=workload.prepareCell(row),sharedPreparationMs=performance.now()-t;
      const emitRow=r=>{const out={type:'cell',environment:'node',id:row.id,split:row.split,family:row.family,inputId:input.inputId,repeat,sharedPreparationMs,...r};rows.push(out);emit(out);};
      const exact=async()=>{const result=await exactPair(row,repeat,timeoutMs);for(const r of result.rows)emitRow({...r,type:'cell',workerLoadMs:result.workerLoadMs,exactSharedPreparationMs:result.sharedPreparationMs,workerPairWallMs:result.wallMs});};
      const sample=async()=>{
        const counts=COUNTS.slice(repeat).concat(COUNTS.slice(0,repeat));
        for(const samples of counts) {
          const start=performance.now(),s=await createStudy({wasmPath:compilation.output,scalarStudy:study.scalar}),instantiateMs=performance.now()-start;
          for(const cache of ['cold','warm'])emitRow({method:'sample',cache,instantiateMs,...await measureSample(s,input,samples,61701+repeat)});
        }
      };
      if((index+repeat)%2){await sample();await exact();}else{await exact();await sample();}
      console.log(JSON.stringify({repeat,id:row.id,done:index+1,total:order.length}));
    }
  }
  if(mode!=='node')await require('./solver_crossover_browser').run({compilation,workload,repeats,timeoutMs,emit:r=>{if(r.type==='matrix-cell')rows.push(r);emit(r);}});
  const summary=summarize(rows);emit({type:'summary',summary});console.log(JSON.stringify({output,summary}));
}
module.exports={COUNTS,measureSample,distribution,summarize,nativeWorkload};
if(isMainThread&&require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
