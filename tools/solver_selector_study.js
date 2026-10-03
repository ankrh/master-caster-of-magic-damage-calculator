// INSTRUMENT: fit-only cost trees and frozen held-out evaluation; read by F619/F620 study maintainers.
'use strict';
// fit <crossover.jsonl> <model.json> | evaluate <crossover.jsonl> <model.json>
// Fit never reads held-out costs. Evaluation never writes a model. Refit invalidates later evidence.
const fs=require('fs'),crypto=require('crypto'),path=require('path'),os=require('os');
const {performance}=require('perf_hooks');
const selector=require('./solver_selector'),{COUNTS}=selector;
const hash=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
function load(file) {
  const raw=fs.readFileSync(file,'utf8'),rows=raw.trim().split(/\r?\n/).map(JSON.parse),protocol=rows.find(r=>r.type==='protocol');
  if(!protocol||protocol.mode!=='browser')throw Error('Fit/evaluation requires browser crossover observations');
  return {raw,rows,protocol};
}
function validate(data,workload) {
  const source=require('./solver_validation_study').sourceIdentity();
  if(data.protocol.source!==source||data.protocol.workload!==workload.identity||data.protocol.heldOut!==workload.heldOutIdentity)
    throw Error('Stale calculation source or workload');
  for(const row of data.rows)for(const key of ['source','workload','heldOut','kernel','environmentId','instrumentSource'])
    if(row[key]!==data.protocol[key])throw Error('Mixed observation identity: '+key);
}
function costs(data,id,inputId,samples) {
  const rows=data.rows.filter(r=>r.type==='matrix-cell'&&r.id===id&&(r.method==='exact'||r.samples===samples));
  if(rows.some(r=>r.inputId!==inputId))throw Error('Stale prepared input '+id);
  const e=rows.filter(r=>r.method==='exact'),s=rows.filter(r=>r.method==='sample');
  for(const list of [e,s])if(list.length!==data.protocol.repeats||new Set(list.map(r=>r.repeat)).size!==list.length)throw Error('Incomplete/duplicate observations '+id);
  if(s.some(r=>r.status!=='complete'))throw Error('Incomplete sample observation');
  const mean=list=>list.reduce((sum,r)=>sum+(r.status==='censored'?r.solveLowerBoundMs:r.totalMs??r.solveMs),0)/list.length;
  return {exactMs:mean(e),sampleMs:mean(s),censored:e.some(r=>r.status==='censored')};
}
// Cost-sensitive CART: at most four decisions and four training cells per leaf.
// A censored exact cost is only a lower bound; a leaf containing one cannot elect exact.
// Fixed complexity, no held-out hyperparameter search. Cost estimates are leaf arithmetic means.
function fitTree(rows,depth=0) {
  function leaf(xs){const exactMs=xs.reduce((s,x)=>s+x.exactMs,0)/xs.length,
    sampleMs=xs.reduce((s,x)=>s+x.sampleMs,0)/xs.length,censored=xs.filter(x=>x.censored).length,
    method=!censored&&exactMs<sampleMs?'exact':'sample';
    return {n:xs.length,method,exactMs,sampleMs,censored,cost:xs.length*(method==='exact'?exactMs:sampleMs)};}
  const node=leaf(rows);if(depth===4||rows.length<8)return node;
  let best;
  for(const feature of Object.keys(rows[0].features)) {
    const values=[...new Set(rows.map(r=>r.features[feature]))].sort((a,b)=>a-b);
    for(let i=0;i<values.length-1;i++) {
      const threshold=(values[i]+values[i+1])/2,left=rows.filter(r=>r.features[feature]<=threshold),right=rows.filter(r=>r.features[feature]>threshold);
      if(left.length<4||right.length<4)continue;
      const cost=leaf(left).cost+leaf(right).cost;
      if(cost<node.cost-1e-9&&(!best||cost<best.cost-1e-9))best={feature,threshold,left,right,cost};
    }
  }
  return best?{feature:best.feature,threshold:best.threshold,left:fitTree(best.left,depth+1),right:fitTree(best.right,depth+1)}:node;
}
async function main() {
  const [mode,file,modelPath]=process.argv.slice(2);
  if(!['fit','evaluate'].includes(mode)||!file||!modelPath)throw Error('Expected fit|evaluate observations model');
  const data=load(file),study=require('./solver_scalar_study').createStudy(),workload=require('./solver_crossover_study').nativeWorkload();validate(data,workload);
  if(mode==='fit') {
    if(fs.existsSync(modelPath))throw Error('Refusing to overwrite a frozen model');
    // Remove held-out observations before any timing lookup or fitting.
    data.rows=data.rows.filter(r=>r.split!=='held-out');
    const rows=workload.rows.filter(r=>r.split==='fit').map(row=>{const input=workload.prepareCell(row),p=study.prepareInput(input);
      return {...row,inputId:input.inputId,features:selector.features(p),trivial:selector.trivial(p)};});
    const trees=Object.fromEntries(COUNTS.map(samples=>[samples,fitTree(rows.filter(r=>!r.trivial).map(r=>({...r,...costs(data,r.id,r.inputId,samples)})))]));
    const model={version:1,createdAt:new Date().toISOString(),source:data.protocol.source,workload:workload.identity,heldOut:workload.heldOutIdentity,
      kernel:data.protocol.kernel,trainingEnvironment:data.protocol.environment,trainingEnvironmentId:data.protocol.environmentId,
      observationHash:hash(data.raw),observationFile:path.basename(file),selectorSource:hash(fs.readFileSync(path.join(__dirname,'solver_selector.js'),'utf8')),
      fitCells:rows.length,trivialFitCells:rows.filter(r=>r.trivial).length,maximumDepth:4,minimumLeaf:4,
      fallback:null,trees};
    fs.writeFileSync(modelPath,JSON.stringify(model,null,2)+'\n');console.log(JSON.stringify({frozen:modelPath,modelHash:hash(model),trees}));
  } else {
    const model=JSON.parse(fs.readFileSync(modelPath,'utf8'));
    if(model.source!==data.protocol.source||model.workload!==workload.identity||model.kernel!==data.protocol.kernel||
      model.selectorSource!==hash(fs.readFileSync(path.join(__dirname,'solver_selector.js'),'utf8')))throw Error('Frozen selector source/model mismatch');
    const output=path.join(os.tmpdir(),'solver-selector-evaluation-'+Date.now()+'.json'),rows=[];
    for(const row of workload.rows){const input=workload.prepareCell(row),start=performance.now(),p=study.prepareInput(input),loweringMs=performance.now()-start;
      for(const samples of COUNTS){const t=performance.now(),choice=selector.select(model,p,samples),selectorMs=performance.now()-t,cost=costs(data,row.id,input.inputId,samples);
        const oracleBound=Math.min(cost.exactMs,cost.sampleMs),chosen=choice.method==='exact'?cost.exactMs:cost.sampleMs;
        rows.push({id:row.id,split:row.split,samples,method:choice.method,reason:choice.reason,
          predictedExactMs:choice.exactMs,predictionIsLowerBound:choice.exactIsLowerBound,predictedSampleMs:choice.sampleMs,
          ...cost,loweringMs,selectorMs,chosenMs:chosen,
          regretMs:Math.max(0,chosen-oracleBound),regretIsLowerBound:cost.censored&&choice.method==='exact',
          regretIsUpperBound:cost.censored&&choice.method==='sample'&&cost.exactMs<cost.sampleMs,
          oracleUnresolved:cost.censored&&cost.exactMs<cost.sampleMs});}}
    const summaries=[];
    for(const split of ['fit','held-out'])for(const samples of COUNTS){const rs=rows.filter(r=>r.split===split&&r.samples===samples),sum=k=>rs.reduce((s,r)=>s+r[k],0);
      summaries.push({split,samples,n:rs.length,exact:rs.filter(r=>r.method==='exact').length,
        censoredSelectedExact:rs.filter(r=>r.method==='exact'&&r.censored).length,unresolvedOracles:rs.filter(r=>r.oracleUnresolved).length,
        selectedWorkMs:sum('chosenMs'),allExactLowerBoundMs:sum('exactMs'),allSampleMs:sum('sampleMs'),
        loweringMs:sum('loweringMs'),selectorMs:sum('selectorMs'),regretMs:sum('regretMs'),
        costly:rs.filter(r=>r.regretMs>10).length,worst:rs.toSorted((a,b)=>b.regretMs-a.regretMs).slice(0,5)});}
    fs.writeFileSync(output,JSON.stringify({modelHash:hash(model),source:model.source,workload:model.workload,heldOut:model.heldOut,rows,summaries},null,2));
    console.log(JSON.stringify({output,summaries}));
  }
}
module.exports={load,validate,costs,fitTree,hash};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
