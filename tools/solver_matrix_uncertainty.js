// INSTRUMENT: fixed-seed canonical matrix uncertainty; read by F620 policy study maintainers.
'use strict';
// node tools/solver_matrix_uncertainty.js; raw observations and summaries go to OS temp.
// node tools/solver_matrix_uncertainty.js analyze <observations.jsonl> recomputes summaries only.
// Eight seeds, all four frozen counts, and reference budget are fixed before observations.
const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm');
const {COUNTS,select}=require('./solver_selector');
const {hash}=require('./solver_selector_study');
const {sourceIdentity,exactRunner}=require('./solver_validation_study');
const {radius}=require('./solver_convergence_study');
const SEEDS=[61901,61903,61907,61909,61913,61919,61921,61927];
const REFERENCE_SEED=619999,REFERENCE_SAMPLES=8000000,EXACT_MS=3000;
const seedFor=(seed,id)=>parseInt(hash([seed,id]).slice(0,8),16);
const encode=(_,v)=>typeof v==='number'&&!Number.isFinite(v)?String(v):v;
function uiFunctions() {
  const source=fs.readFileSync(path.join(__dirname,'../Calculator/ui_matrix.js'),'utf8');
  const names=['formatMatrixRatioValue','clamp','cappedLog10Ratio','meleeMatrixSortKey','compareMeleeMatrixSortKeys','meanMatrixCellValue'];
  const bodies=names.map(name=>source.slice(source.indexOf('function '+name+'(')).split(/\r?\n}\r?\n/)[0]+'\n}');
  const formula=source.slice(source.indexOf('    if (isRanged) {',source.indexOf('const ratios = Array.from')),
    source.indexOf('\n  });',source.indexOf('const ratios = Array.from')));
  return vm.runInNewContext(bodies.join('\n')+'\n({'+names.join(',')+',value:(result,isRanged)=>{'+formula+'}})');
}
function value(ui,means,caps,ranged) {
  return ui.value({meanDmgToA:means[0],meanDmgToB:means[1],aRemHP:caps[0],bRemHP:caps[1]},ranged);
}
function diagnostic(ui,result,caps,ranged) {
  const means=result.stats.map(s=>s.mean),v=value(ui,means,caps,ranged),n=result.samples;
  let se=null;
  if(ranged)se=caps[1]>0?Math.sqrt(result.stats[1].variance/n)/caps[1]:0;
  else if(means[0]>0&&caps.every(x=>x>0)) {
    const g=[-means[1]*caps[0]/(caps[1]*means[0]**2),caps[0]/(caps[1]*means[0])];
    se=Math.sqrt(Math.max(0,(g[0]**2*result.stats[0].variance+g[1]**2*result.stats[1].variance+2*g[0]*g[1]*result.covariance)/n));
  }
  return {value:v,se,means,denominatorFraction:caps[0]>0?means[0]/caps[0]:0,
    denominatorUnresolved:means[0]<=3.29*Math.sqrt(result.stats[0].variance/n),
    nearZero:!ranged&&caps[0]>0&&means[0]>0&&means[0]/caps[0]<.001};
}
function quantiles(xs) {
  const a=xs.filter(Number.isFinite).sort((a,b)=>a-b);
  return {n:a.length,p50:a[Math.floor((a.length-1)*.5)]??null,p90:a[Math.floor((a.length-1)*.9)]??null,
    p99:a[Math.floor((a.length-1)*.99)]??null,max:a.at(-1)??null};
}
// Genuine same-setting roster slices present in the canonical workload. These are
// not a Cartesian production matrix; the singleton-axis panels have limited ranks.
function panels(rows) {
  const out=[{name:'unenchanted-attacker-column',axis:'attackers',ids:rows.filter(r=>r.id.startsWith('base-')).map(r=>r.id)},
    {name:'unenchanted-defender-row',axis:'defenders',ids:['base-high-men-swordsmen',...rows.filter(r=>r.id.startsWith('reverse-')&&!r.id.startsWith('reverse-reachable-')).map(r=>r.id)]},
    {name:'flight-attacker-defender-row',axis:'defenders',ids:rows.filter(r=>r.id.startsWith('reverse-reachable-')).map(r=>r.id)}];
  for(const effect of ['none','blackSleep','invulnerability','magicImmunity','righteousness'])
    out.push({name:'ranged-'+effect,axis:'attackers',ids:rows.filter(r=>r.id.startsWith('ranged-')&&r.id.endsWith('-'+effect)).map(r=>r.id)});
  return out;
}
function panelScores(ui,panel,records,reference=false) {
  const rs=panel.ids.map(id=>records.find(r=>r.id===id)),ranged=rs[0].ranged;
  const raw=rs.map(r=>reference?r.referenceValue:r.value);
  const values=panel.axis==='defenders'&&!ranged?raw.map(v=>v>0?1/v:Infinity):raw;
  const keys=values.map(v=>ranged?v:ui.meleeMatrixSortKey([v]));
  const order=keys.map((_,i)=>i).sort((a,b)=>(ranged&&panel.axis==='defenders'?1:-1)*ui.compareMeleeMatrixSortKeys(keys[a],keys[b])||a-b);
  return {order:order.map(i=>panel.ids[i]),keys,
    // Only the common-attacker panels have multi-cell production row scores.
    rowScores:panel.axis==='defenders'?[ranged?ui.meanMatrixCellValue(raw):ui.meleeMatrixSortKey(raw)]:keys};
}
function summarize(ui,rows,observations) {
  const summaries=[];
  for(const samples of COUNTS)for(const split of ['all','fit','held-out']) {
    const rs=observations.filter(r=>r.samples===samples&&(split==='all'||r.split===split));
    const metrics={samples,split,cells:rs.length/SEEDS.length,observations:rs.length,
      selectedSample:rs.filter(r=>r.method==='sample').length/SEEDS.length,
      referenceEstimated:rs.filter(r=>r.referenceKind==='estimated').length/SEEDS.length,
      falseZero:rs.filter(r=>r.value===0&&r.referenceValue>0).length,
      falseInfinity:rs.filter(r=>r.value===Infinity&&Number.isFinite(r.referenceValue)).length,
      finiteAgainstReferenceInfinity:rs.filter(r=>Number.isFinite(r.value)&&r.referenceValue===Infinity).length,
      estimatedReferenceUnbounded:rs.filter(r=>r.referenceKind==='estimated'&&r.referenceInterval[1]===Infinity).length,
      falseMeanZero:rs.filter(r=>r.method==='sample'&&r.means.some((m,s)=>m===0&&r.referenceMeans[s]>0)).length,
      nearZero:rs.filter(r=>r.nearZero).length,unresolvedDenominator:rs.filter(r=>!r.ranged&&r.denominatorUnresolved).length,
      labelChanges:rs.filter(r=>r.label!==r.referenceLabel).length};
    for(const ranged of [false,true]) {
      const cells=rs.filter(r=>r.ranged===ranged),key=ranged?'rangedPercentagePoints':'meleeRatio';
      const errors=cells.map(r=>r.absoluteError);
      metrics[key]={pooled:quantiles(errors),matrixMax:quantiles(SEEDS.map(seed=>Math.max(0,...cells.filter(r=>r.seed===seed).map(r=>r.absoluteError)))),
        matrixNonfiniteRepeats:SEEDS.filter(seed=>cells.some(r=>r.seed===seed&&!Number.isFinite(r.absoluteError))).length,
        numericDisplayedError:quantiles(cells.filter(r=>!/[<>]/.test(r.label+r.referenceLabel)).map(r=>Math.abs(parseFloat(r.label)-parseFloat(r.referenceLabel)))),
        censoredDisplayLabels:cells.filter(r=>/[<>]/.test(r.label+r.referenceLabel)).length,
        worstNumericDisplay:cells.filter(r=>!/[<>]/.test(r.label+r.referenceLabel)).toSorted((a,b)=>
          Math.abs(parseFloat(b.label)-parseFloat(b.referenceLabel))-Math.abs(parseFloat(a.label)-parseFloat(a.referenceLabel))).slice(0,3)
          .map(r=>({id:r.id,seed:r.seed,label:r.label,referenceLabel:r.referenceLabel})),
        nonfiniteErrors:errors.filter(x=>!Number.isFinite(x)).length,
        worst:cells.toSorted((a,b)=>b.absoluteError-a.absoluteError).slice(0,5).map(r=>({id:r.id,seed:r.seed,value:r.value,reference:r.referenceValue,error:r.absoluteError,referenceKind:r.referenceKind,referenceSE:r.referenceSE,label:r.label,referenceLabel:r.referenceLabel}))};
    }
    summaries.push(metrics);
  }
  const panelResults=[];
  for(const panel of panels(rows))for(const samples of COUNTS) {
    const reps=SEEDS.map(seed=>{
      const rs=observations.filter(r=>r.samples===samples&&r.seed===seed),actual=panelScores(ui,panel,rs),reference=panelScores(ui,panel,rs,true);
      let inversions=0;
      for(let i=0;i<reference.order.length;i++)for(let j=i+1;j<reference.order.length;j++)
        if(actual.order.indexOf(reference.order[i])>actual.order.indexOf(reference.order[j]))inversions++;
      return {seed,inversions,changed:JSON.stringify(actual.order)!==JSON.stringify(reference.order),actual,reference};
    });
    const rowErrors=reps.flatMap(r=>r.actual.rowScores.map((score,i)=>typeof score==='number'?
      {mean:Math.abs(score-r.reference.rowScores[i])}:{wins:Math.abs(score.wins-r.reference.rowScores[i].wins),meanLog:Math.abs(score.meanLog-r.reference.rowScores[i].meanLog)}));
    panelResults.push({...panel,samples,changedRepeats:reps.filter(r=>r.changed).length,inversions:reps.reduce((s,r)=>s+r.inversions,0),
      rowError:Object.fromEntries(['mean','wins','meanLog'].map(k=>[k,quantiles(rowErrors.map(r=>r[k]))])),repeats:reps});
  }
  return {summaries,panels:panelResults};
}
async function main() {
  const study=await require('./solver_wasm_study').createStudy(),workload=require('./solver_crossover_study').nativeWorkload();
  const model=JSON.parse(fs.readFileSync(path.join(__dirname,'solver_selector_model.json'),'utf8'));
  if(model.source!==sourceIdentity()||model.workload!==workload.identity||model.heldOut!==workload.heldOutIdentity||model.kernel!==study.kernelId||
    model.selectorSource!==hash(fs.readFileSync(path.join(__dirname,'solver_selector.js'),'utf8')))throw Error('Frozen study identity mismatch');
  const ui=uiFunctions(),output=path.join(os.tmpdir(),'solver-matrix-uncertainty-'+Date.now()+'.jsonl');
  const emit=r=>fs.appendFileSync(output,JSON.stringify(r,encode)+'\n');
  emit({type:'protocol',source:model.source,modelHash:hash(model),kernel:study.kernelId,workload:workload.identity,heldOut:workload.heldOutIdentity,
    uiHash:hash(fs.readFileSync(path.join(__dirname,'../Calculator/ui_matrix.js'),'utf8')),instrumentHash:hash(fs.readFileSync(__filename,'utf8')),
    seeds:SEEDS,counts:COUNTS,referenceSeed:REFERENCE_SEED,referenceSamples:REFERENCE_SAMPLES,exactMs:EXACT_MS,
    inference:'Separately seeded reference draws per cell, same validated sampler (not an independent implementation). Ideal independent-draw assumptions underlie intervals; distinct JSF32 seeds do not prove disjoint or independent streams. Paired covariance retained. Normal delta SE is descriptive and unreliable near zero denominators. Reference empirical Bernstein mean rectangles use family alpha .05 over both means and all canonical cells, then conservative ratio mapping. Finite repeat pooled errors are per-cell; per-repeat maxima describe the whole canonical workload, not a confidence guarantee. Eight repeats cannot estimate tail coverage. Prefixes shared across counts; hashed cell seeds. No adaptive sampling, retuning or stopping.',
    scope:'Canonical cells only, not full Cartesian production matrix. Homogeneous panels explicitly list membership. Rank/score deviations on estimated references inherit reference uncertainty; no guaranteed ranking claim.'});
  console.log(JSON.stringify({output,cells:workload.rows.length}));
  const runner=exactRunner(EXACT_MS,path.join(os.tmpdir(),'solver-validation-exact')),observations=[];
  try {for(const row of workload.rows) {
    const input=workload.prepareCell(row),p=study.prepareInput(input),caps=p.sides.map(s=>s.cap),ranged=!!input.card.globals.rangedCheck;
    if(!input.supported)throw Error('Unsupported canonical cell '+row.id);
    const choices=Object.fromEntries(COUNTS.map(n=>[n,select(model,p,n)]));
    const exact=await runner.run(row,input.inputId,'means');
    if(exact.status==='error')throw Error(exact.error);
    if(exact.status!=='complete'&&COUNTS.some(n=>choices[n].method==='exact'))throw Error('Selected exact cell exceeded reference budget: '+row.id);
    let reference,referenceKind,interval;
    if(exact.status==='complete') {
      referenceKind='exact';reference={samples:0,stats:exact.means.map(mean=>({mean,variance:0})),covariance:0};
      const v=value(ui,exact.means,caps,ranged);interval=[v,v];
    } else {
      referenceKind='estimated';const session=study.createSession(p,{samples:REFERENCE_SAMPLES,seed:seedFor(REFERENCE_SEED,row.id)});
      session.advance(REFERENCE_SAMPLES);reference=session.result();
      const bounds=reference.stats.map((s,i)=>{const r=radius(s.variance,caps[i],reference.samples,.05/(2*workload.rows.length));return [Math.max(0,s.mean-r),Math.min(caps[i],s.mean+r)];});
      interval=ranged?[value(ui,[0,bounds[1][0]],caps,true),value(ui,[0,bounds[1][1]],caps,true)]:
        [bounds[1][0]===0?0:value(ui,[bounds[0][1],bounds[1][0]],caps,false),bounds[0][0]===0?Infinity:value(ui,[bounds[0][0],bounds[1][1]],caps,false)];
    }
    const rd=referenceKind==='exact'?{value:interval[0],se:0,means:exact.means}:diagnostic(ui,reference,caps,ranged);
    emit({type:'reference',id:row.id,split:row.split,inputId:input.inputId,caps,ranged,kind:referenceKind,exactStatus:exact.status,
      reference,diagnostic:rd,familyInterval:interval,choices});
    for(const seed of SEEDS) {
      const selected=COUNTS.filter(n=>choices[n].method==='sample'),maximum=selected.at(-1);
      const session=maximum?study.createSession(p,{samples:maximum,seed:seedFor(seed,row.id)}):null;
      let completed=0;
      for(const samples of COUNTS) {
        const method=choices[samples].method;let result,d;
        if(method==='sample'){session.advance(samples-completed);completed=samples;result=session.result();d=diagnostic(ui,result,caps,ranged);}
        else d={value:rd.value,se:0,means:rd.means,nearZero:!ranged&&caps[0]>0&&rd.means[0]>0&&rd.means[0]/caps[0]<.001,denominatorUnresolved:rd.means[0]===0};
        const absoluteError=d.value===rd.value?0:Math.abs(d.value-rd.value)*(ranged?100:1);
        const record={type:'observation',id:row.id,split:row.split,samples,seed,method,ranged,...d,
          referenceKind,referenceValue:rd.value,referenceMeans:rd.means,referenceSE:rd.se,referenceInterval:interval,absoluteError,
          label:ui.formatMatrixRatioValue(d.value,ranged?'ranged':'melee'),referenceLabel:ui.formatMatrixRatioValue(rd.value,ranged?'ranged':'melee'),
          stats:result?.stats,covariance:result?.covariance};
        observations.push(record);emit(record);
      }
    }
    console.log(JSON.stringify({id:row.id,referenceKind}));
  }} finally {await runner.close();}
  const summary=summarize(ui,workload.rows,observations);emit({type:'summary',...summary});
  console.log(JSON.stringify({output,summaries:summary.summaries},encode));
}
module.exports={uiFunctions,value,diagnostic,quantiles,panels,panelScores,summarize};
if(require.main===module) {
  if(process.argv[2]==='analyze') {
    const file=process.argv[3],records=fs.readFileSync(file,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line,(_,v)=>v==='Infinity'?Infinity:v==='-Infinity'?-Infinity:v));
    const protocol=records.find(r=>r.type==='protocol'),rows=require('./solver_mechanism_workload').descriptors(),observations=records.filter(r=>r.type==='observation');
    if(!protocol||protocol.source!==sourceIdentity()||protocol.workload!==hash(rows)||
      protocol.uiHash!==hash(fs.readFileSync(path.join(__dirname,'../Calculator/ui_matrix.js'),'utf8'))||
      observations.length!==rows.length*COUNTS.length*SEEDS.length||
      new Set(observations.map(r=>[r.id,r.samples,r.seed].join(':'))).size!==observations.length||
      observations.some(r=>!rows.some(row=>row.id===r.id)||!COUNTS.includes(r.samples)||!SEEDS.includes(r.seed)))
      throw Error('Incomplete, duplicated or stale observations');
    const output=file+'.summary.json',summary=summarize(uiFunctions(),rows,observations);
    fs.writeFileSync(output,JSON.stringify({observations:hash(fs.readFileSync(file,'utf8')),analysisSource:hash(fs.readFileSync(__filename,'utf8')),...summary},encode,2));
    console.log(JSON.stringify({output,summaries:summary.summaries},encode));
  } else main().catch(e=>{console.error(e);process.exitCode=1;});
}
