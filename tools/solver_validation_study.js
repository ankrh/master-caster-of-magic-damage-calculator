// INSTRUMENT: bounded exact-versus-sampled mechanism diagnostics; read by sampler and crossover study maintainers.
'use strict';
// node tools/solver_validation_study.js [samples=20000] [exactMilliseconds=3000]
// node tools/solver_validation_study.js tables: exact boundary-table/grid diagnostics only.
// Measurements and reusable exact cache go to OS temp, never task-report files.
// Seeds and multiplicity allocation are fixed before observing discrepancies.
const fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const {Worker,isMainThread,parentPort}=require('worker_threads');
const hash=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const SEEDS=[61601,61603,61607];
function sourceIdentity() {
  const root=path.resolve(__dirname,'..');
  return hash([...require('./calculator_sources').calculatorSources().core,
    'tools/solver_mechanism_workload.js','tools/solver_sampler_foundation.js'].map(f=>[f,hash(fs.readFileSync(path.join(root,f),'utf8'))]));
}
function pmf(d) {return Object.fromEntries(Array.from(d,(p,k)=>[k+(d.offset||0),p]).filter(([,p])=>p));}
function summarize(h) {
  const entries=Object.entries(h).map(([x,p])=>[Number(x),p]);
  const mass=entries.reduce((s,[,p])=>s+p,0);
  // Retain the measured mass but normalize moments, so floating PMF summation
  // residue cannot manufacture a variance in an exact point mass.
  const mean=entries.length===1?entries[0][0]:entries.reduce((s,[x,p])=>s+x*p,0)/mass;
  const variance=entries.reduce((s,[x,p])=>s+(x-mean)**2*p,0)/mass;
  return {mass,mean,variance,fourth:entries.reduce((s,[x,p])=>s+(x-mean)**4*p,0)/mass};
}
if(!isMainThread) {
  const workload=require('./solver_mechanism_workload').createWorkload();
  parentPort.on('message',({row,mode})=>{
    try {
      const input=workload.prepareCell(row),result=workload.exact(input,mode);
      parentPort.postMessage({status:'complete',inputId:input.inputId,mode,
        ...(mode==='full'?{totals:[pmf(result.totalDmgToA),pmf(result.totalDmgToB)]}:
          {means:[result.meanDmgToA,result.meanDmgToB]})});
    } catch(e) {parentPort.postMessage({status:'error',error:e.message});}
  });
} else if(require.main===module) main().catch(e=>{console.error(e);process.exitCode=1;});
function exactRunner(timeoutMs,cacheDirectory) {
  let worker=null;
  const source=sourceIdentity();fs.mkdirSync(cacheDirectory,{recursive:true});
  return {source,async run(row,inputId,mode='full') {
    const key=hash({source,inputId,mode}),file=path.join(cacheDirectory,key+'.json');
    if(fs.existsSync(file)) {
      const cached=JSON.parse(fs.readFileSync(file,'utf8'));
      if(cached.source===source&&cached.inputId===inputId&&cached.mode===mode&&cached.status==='complete')return {...cached,cached:true};
    }
    return await new Promise(resolve=>{
      worker ||= new Worker(__filename);
      let timer;
      const finish=async result=>{
        clearTimeout(timer);worker?.removeAllListeners('message');worker?.removeAllListeners('error');
        if(result.status!=='complete') {await worker?.terminate();worker=null;}
        const out={...result,source,inputId,mode};
        if(result.status==='complete')fs.writeFileSync(file,JSON.stringify(out));
        resolve(out);
      };
      worker.once('message',finish);worker.once('error',e=>finish({status:'error',error:e.message}));
      timer=setTimeout(()=>finish({status:'censored',timeoutMs}),timeoutMs);
      worker.postMessage({row,mode});
    });
  },close:async()=>{await worker?.terminate();worker=null;}};
}
// Reduced cells are custom counterparts with the prepared card's innate flags,
// requests and geometry. Roster identity/counts/strength/HP are deliberately
// different; these PMFs are never evidence for the unreduced cell's PMF.
function reduced(row,input) {
  const r=structuredClone(row);r.id+='-reduced';
  input ||= require('./solver_mechanism_workload').createWorkload().prepareCell(row);
  for(const side of ['a','b']) {
    const card=input.card[side];
    const slotKeys=[...Object.keys(card.dosSpecial.flags),'stoningGaze','deathGaze','doomGaze'];
    delete r.preset[side+'UnitName'];
    r.preset[side]={figs:1,atk:1,def:1,hp:2,rtb:card.rtbType==='none'?0:1,res:Number(card.res),dmg:0,
      rtbType:card.rtbType,cityPosition:card.cityPosition,abilities:Object.fromEntries(
        Object.entries(card.abilities).filter(([key])=>!slotKeys.includes(key))),
      identity:{...card.identity,templateId:null},dosSpecial:{...structuredClone(card.dosSpecial),magnitude:1}};
  }
  if(r.wound?.kind==='missing')r.wound.kind='front';
  return r;
}
function diagnostics(actual,expected,n,delta) {
  const exact=summarize(expected),sample=summarize(actual),hist=require('./solver_convergence_study').errors(actual,expected);
  const sampleVariance=sample.variance*n/(n-1),varianceSE=Math.sqrt(Math.max(0,(exact.fourth-(n-3)/(n-1)*exact.variance**2)/n));
  return {exact,sample:{mean:sample.mean,variance:sampleVariance},meanError:sample.mean-exact.mean,
    meanZ:exact.variance?(sample.mean-exact.mean)/Math.sqrt(exact.variance/n):null,
    varianceZ:varianceSE?(sampleVariance-exact.variance)/varianceSE:null,
    deterministicMismatch:exact.variance<1e-24?hist.tv:0,...hist,
    dkwRadius:Math.sqrt(Math.log(2/delta)/(2*n)),dkwPUpper:Math.min(1,2*Math.exp(-2*n*hist.maxCDF**2))};
}
function nativeTraceAudit(result,p) {
  const {mom131CellLifeStealHeal,mom131CellState}=require('vm').runInThisContext('({mom131CellLifeStealHeal,mom131CellState})');
  const transition=(source,record,amount)=>mom131CellLifeStealHeal(mom131CellState(record,[0,0,0],source),amount).state.record;
  const states=new Map();let heals=0,mismatches=0;
  for(const event of result.traces) {
    const key=event.sample+':'+event.side,prior=states.get(key);
    if(event.event==='heal') {
      const s=prior.state,b=prior.baseHP;
      const expected=transition(p.sides[event.side].healingSource,{damage:s.slice(0,3),Cur_Figures:s[3],front_figure_damage:s[4],Extra_Hits:s[5],hits:b+s[5]},event.amount);
      const wanted=[...expected.damage,expected.Cur_Figures,expected.front_figure_damage,expected.Extra_Hits,...s.slice(6)];
      heals++;if(wanted.some((v,i)=>v!==event.state[i])||expected.hits!==event.baseHP+event.state[5])mismatches++;
    }
    states.set(key,event);
  }
  return {heals,mismatches};
}
function tableProbes(w) {
  const rows=[],ptr=Number(w.__heap_base.value),end=ptr+1144*4;
  if(end>w.memory.buffer.byteLength)w.memory.grow(Math.ceil((end-w.memory.buffer.byteLength)/65536));
  for(const n of [0,1,7,8,9,127,128,129,1143])for(const t of [0,1,153,256,511,512]) {
    // One draw only constructs/exercises the lookup or fallback. Accuracy here
    // is the table's full represented law against BigInt binomial coefficients,
    // including the 53-bit uniform grid, not inference from that one draw.
    w.bin_probe(n,t,1,SEEDS[0],ptr);
    rows.push({n,t,tables:require('./solver_binomial_study').tableQuality(w,{defines:{BINOMIAL:2}})});
  }
  return rows;
}
async function main() {
  if(process.argv[2]==='tables') {
    const study=await require('./solver_wasm_study').createStudy();
    console.log(JSON.stringify({kernel:study.kernelId,probes:tableProbes(study.wasm)}));return;
  }
  const samples=Number(process.argv[2]||20000),timeoutMs=Number(process.argv[3]||3000);
  if(!Number.isSafeInteger(samples)||samples<2||!Number.isSafeInteger(timeoutMs)||timeoutMs<1)throw Error('Invalid measurement budget');
  const workload=require('./solver_mechanism_workload').createWorkload();
  const {createStudy,compareSamples}=require('./solver_wasm_study');
  const study=await createStudy(),perDie=await createStudy({defines:{},scalarStudy:study.scalar});
  const cacheDirectory=path.join(os.tmpdir(),'solver-validation-exact');
  const runner=exactRunner(timeoutMs,cacheDirectory);
  const output=path.join(os.tmpdir(),'solver-validation-'+Date.now()+'.jsonl');
  const emit=r=>{fs.appendFileSync(output,JSON.stringify(r)+'\n');};
  // Original and reduced cells, both sides, all fixed seeds. DKW tests the entire
  // marginal CDF per comparison; the union bound controls this whole family.
  // Mean/variance Z scores and TV distances are descriptive, not additional tests.
  const comparisons=workload.rows.length*2*2*SEEDS.length,delta=.05/comparisons;
  emit({type:'protocol',samples,timeoutMs,seeds:SEEDS,workload:workload.identity,heldOut:workload.heldOutIdentity,
    source:runner.source,kernel:study.kernelId,cacheDirectory,comparisons,delta,
    inference:'Family-wise 0.05 DKW union bound; assumes independent ideal random samples. Pseudorandom seeds are finite replicates, not proof of RNG independence. Z scores/TV descriptive. No selector tuning or timing.'});
  console.log(JSON.stringify({output,rows:workload.rows.length,cacheDirectory}));
  const summary={originalExact:0,reducedExact:0,censored:[],errors:[],cdfFlags:[],deterministicMismatches:[],maxMeanZ:0,maxVarianceZ:0,maxCDF:0,
    scalarMismatches:0,scalarHealCalls:0,scalarHealMismatches:0,nativeHeals:0,nativeHealMismatches:0,sessionMismatches:0,tables:0,maxTableTV:0,maxGridTV:0};
  try {
    for(const row of workload.rows) {
      const input=workload.prepareCell(row),p=study.prepareInput(input);
      const auditOptions={samples:64,seed:SEEDS[0],histograms:true,retain:true,auditHeals:true};
      const scalar=study.scalar.sample(p,auditOptions),die=perDie.sample(p,auditOptions),comparison=compareSamples(scalar,die);
      summary.scalarMismatches+=comparison.rawMismatches+comparison.histogramMismatches+(comparison.maximumSummaryDifference!==0)+(comparison.randomWordDifference!==0);
      summary.scalarHealCalls+=scalar.healAudit.healCalls;summary.scalarHealMismatches+=scalar.healAudit.healMismatches;
      const options={samples:257,seed:SEEDS[1],histograms:true,traceSamples:16};
      const uninterrupted=study.createSession(p,options);uninterrupted.advance(257);
      const chunked=study.createSession(p,options);chunked.advance(73);
      const restored=study.createSession(p,{...options,checkpoint:JSON.parse(JSON.stringify(chunked.snapshot()))});restored.advance(184);
      const reproducible=study.createSession(p,options);reproducible.advance(257);
      const sessionMatches=hash(uninterrupted.result())===hash(restored.result())&&hash(uninterrupted.result())===hash(reproducible.result());
      summary.sessionMismatches+=!sessionMatches;
      const native=nativeTraceAudit(uninterrupted.result(),p);summary.nativeHeals+=native.heals;summary.nativeHealMismatches+=native.mismatches;
      const tables=require('./solver_binomial_study').tableQuality(study.wasm,{defines:{BINOMIAL:2}});
      summary.tables+=tables.length;
      for(const t of tables){summary.maxTableTV=Math.max(summary.maxTableTV,t.tableTV);summary.maxGridTV=Math.max(summary.maxGridTV,t.uniform53GridTV);}
      emit({type:'transitions',id:row.id,comparison,scalarHeals:scalar.healAudit,native,sessionMatches,tables});
      const exact=await runner.run(row,input.inputId);
      const variants=[{row,input,p,exact,reduction:false}];
      if(exact.status!=='complete') {
        summary.censored.push({id:row.id,status:exact.status,error:exact.error});
        const rr=reduced(row,input),ri=workload.prepareCell(rr),rp=study.prepareInput(ri),re=await runner.run(rr,ri.inputId);
        variants.push({row:rr,input:ri,p:rp,exact:re,reduction:true});
      }
      for(const v of variants) {
        emit({type:'exact',id:v.row.id,split:row.split,family:row.family,reduction:v.reduction,...v.exact});
        if(v.exact.status==='complete')summary[v.reduction?'reducedExact':'originalExact']++;
        else if(v.reduction)summary.errors.push({id:v.row.id,...v.exact});
        for(const seed of SEEDS) {
          const session=study.createSession(v.p,{samples,seed,histograms:true});session.advance(samples);
          const sampled=session.result();
          const errors=v.exact.totals?.map((e,i)=>diagnostics(sampled.totals[i],e,samples,delta));
          errors?.forEach((e,side)=>{
            summary.maxMeanZ=Math.max(summary.maxMeanZ,Math.abs(e.meanZ||0));summary.maxVarianceZ=Math.max(summary.maxVarianceZ,Math.abs(e.varianceZ||0));summary.maxCDF=Math.max(summary.maxCDF,e.maxCDF);
            if(e.maxCDF>e.dkwRadius)summary.cdfFlags.push({id:v.row.id,seed,side,...e});
            if(e.deterministicMismatch>1e-12)summary.deterministicMismatches.push({id:v.row.id,seed,side,...e});
          });
          emit({type:'sample',id:v.row.id,split:row.split,family:row.family,inputId:v.input.inputId,seed,samples,errors,
            stats:sampled.stats,healing:sampled.meanHealing,totals:sampled.totals});
        }
      }
      console.log(JSON.stringify({id:row.id,exact:exact.status,reduced:variants[1]?.exact.status}));
    }
  } finally {await runner.close();}
  emit({type:'summary',...summary});console.log(JSON.stringify({output,...summary}));
}
module.exports={SEEDS,sourceIdentity,exactRunner,reduced,diagnostics,nativeTraceAudit,tableProbes};
