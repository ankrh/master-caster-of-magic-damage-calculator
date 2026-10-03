// INSTRUMENT: sampled accuracy, calibration and allocation curves; read by solver-study maintainers.
'use strict';
// node tools/solver_convergence_study.js [case] [seeds=12] [counts=1000,5000,20000] [exact|no-exact] [fullSeeds=0]
// Study thresholds are proposals, not product requirements. Results go to the OS temp directory.
const fs = require('fs');
const os = require('os');
const path = require('path');
const {createStudy} = require('./solver_sampled_study');

function moments(xs) {
  const n = xs.length, mean = xs.reduce((a,b) => a+b, 0)/n;
  const variance = xs.reduce((a,b) => a+(b-mean)**2, 0)/(n-1);
  return {mean, variance};
}
// Maurer/Pontil Theorem 4, https://arxiv.org/abs/0907.3740.
// Apply the one-sided theorem to X and -X with delta/2 each.
function radius(variance, range, n, delta) {
  const log = Math.log(4/delta);
  return Math.sqrt(2*variance*log/n) + 7*range*log/(3*(n-1));
}
function projectedBoundedSamples(variance,range,epsilon,delta) {
  let lo=2,hi=2;
  while(radius(variance,range,hi,delta)>epsilon) hi*=2;
  while(hi-lo>1) {
    const mid=Math.floor((lo+hi)/2);
    if(radius(variance,range,mid,delta)>epsilon) lo=mid; else hi=mid;
  }
  return hi;
}
function histogram(xs) {
  const h = {};
  for (const x of xs) h[x] = (h[x] || 0)+1/xs.length;
  return h;
}
function errors(actual, expected) {
  let maxBin=0, maxCDF=0, tv=0, cdf=0;
  for (const bin of [...new Set([...Object.keys(actual),...Object.keys(expected)])].map(Number).sort((a,b)=>a-b)) {
    const d=(actual[bin]||0)-(expected[bin]||0);
    maxBin=Math.max(maxBin,Math.abs(d)); tv+=Math.abs(d)/2; cdf+=d;
    maxCDF=Math.max(maxCDF,Math.abs(cdf));
  }
  return {maxBin,maxCDF,tv};
}
function exactHistogram(pmf) {
  return Object.fromEntries(Array.from(pmf, (p,i)=>[i+(pmf.offset||0),p]));
}
function fullHistogramErrors(metrics, exact) {
  const output={};
  function visit(value,key) {
    if (Array.isArray(value)&&value.every(x=>typeof x==='number')) {
      const observed=metrics[key]?.histogram;
      if(observed) output[key]=errors(observed,exactHistogram(value));
    } else if(value&&typeof value==='object') {
      for(const [field,child] of Object.entries(value)) visit(child,key ? key+'.'+field : field);
    }
  }
  visit(exact,'');
  return output;
}
function analyze(sample, exact, counts) {
  return counts.map((n,k) => {
    // Finite, predeclared checkpoints: allocate alpha equally over looks, both damage
    // means and the paired difference. The union bound also permits selecting a stop.
    const delta=.05/(counts.length*3);
    const side=sample.raw.map((raw,s) => {
      const xs=raw.subarray(0,n), m=moments(xs), h=histogram(xs);
      const fullHP=sample.totalHP[s], remHP=sample.remainingHP[s];
      const normalRadius=1.959963984540054*Math.sqrt(m.variance/n);
      const safeRadius=radius(m.variance,remHP,n,delta);
      const expected=exact ? exactHistogram(s===0 ? exact.totalDmgToA : exact.totalDmgToB) : null;
      const meanExact=expected ? Object.entries(expected).reduce((a,[x,p])=>a+Number(x)*p,0) : null;
      // Capped damage reaching entry HP is not native destruction when healing occurs.
      const thresholdCount=xs.reduce((a,x)=>a+(x>=remHP),0);
      return {...m, fullHP, remHP, normalRadius, safeRadius,
        normalRadiusFullHP:normalRadius/fullHP, safeRadiusFullHP:safeRadius/fullHP,
        normalRadiusRemainingHP:remHP ? normalRadius/remHP : null,
        targetMet:safeRadius<=.001*fullHP,
        projectedFixedSamples:Math.ceil(1.959963984540054**2*m.variance/(.001*fullHP)**2),
        projectedBoundedSamples:projectedBoundedSamples(m.variance,remHP,.001*fullHP,delta),
        damageThresholdProbability:thresholdCount/n,
        ...(expected ? {exactMean:meanExact,error:m.mean-meanExact,
          errorFullHP:(m.mean-meanExact)/fullHP,
          normalCovered:Math.abs(m.mean-meanExact)<=normalRadius,
          safeCovered:Math.abs(m.mean-meanExact)<=safeRadius,
          damageThresholdError:thresholdCount/n-Object.entries(expected).reduce((a,[x,p])=>a+(Number(x)>=remHP?p:0),0),
          histogram:errors(h,expected)} : {})};
    });
    let difference=null;
    if (sample.remainingHP.every(x=>x>0)) {
      const d=Float64Array.from(sample.raw[0].subarray(0,n),(x,i)=>sample.raw[1][i]/sample.remainingHP[1]-x/sample.remainingHP[0]);
      const m=moments(d), r=radius(m.variance,2,n,delta);
      difference={...m,safeRadius:r,resolved:Math.abs(m.mean)>r,
        direction:Math.abs(m.mean)>r ? Math.sign(m.mean) : 0};
    }
    return {n,checkpoint:k,estimatedMs:sample.elapsedMs*n/sample.samples,side,difference};
  });
}

function main() {
  const [caseName='spearmenHasteWraith',seedText='12',countText='1000,5000,20000',mode='exact',fullSeedsText='0']=process.argv.slice(2);
  const seeds=Number(seedText), counts=countText.split(',').map(Number);
  if (!Number.isSafeInteger(seeds)||seeds<1||counts.some((x,i)=>!Number.isSafeInteger(x)||x<2||(i&&x<=counts[i-1]))) throw new Error('Invalid seeds/checkpoints');
  if (!['exact','no-exact'].includes(mode)) throw new Error('Invalid reference mode');
  const study=createStudy({ownRealm:true}), prepared=study.prepare(caseName);
  const exact=mode==='exact' ? study.exact(prepared,true) : null;
  const output={caseName,seeds,counts,node:process.version,cpu:os.cpus()[0].model,
    assumptions:{meanFullHPFraction:.001,marginalConfidence:.95,killAndHistogramAbsolute:.005,
      fixedIntervals:'Normal approximation; empirical coverage reported, not a guaranteed interval.',
      adaptiveIntervals:'Two-sided empirical Bernstein; alpha=.05/(3*checkpointCount), jointly over two means and paired difference for this cell.',
      timing:'Prefix times prorate measured maximum-count run; full/means overhead measured separately.',
      calibration:'Seeds are pseudorandom replicates. Small replicate counts give coarse empirical coverage, not a validation of 95% coverage.',
      budgetProjection:'Sample counts inferred from observed variance are planning estimates only; use an independent pilot to predeclare a fixed production count, or check valid bounds at predeclared checkpoints.',
      matrix:'Across-cell simultaneous guarantees require additional alpha allocation by cell count; these bounds are per-cell only.'},runs:[]};
  for (let seed=1;seed<=seeds;seed++) {
    const sample=study.sample(prepared,{samples:counts[counts.length-1],seed,retain:true});
    output.runs.push({seed,elapsedMs:sample.elapsedMs,curves:analyze(sample,exact,counts)});
    console.log(JSON.stringify({caseName,seed,elapsedMs:sample.elapsedMs}));
  }
  const overhead=[];
  for (const full of [false,true,true,false]) {
    const result=study.sample(prepared,{samples:counts[0],seed:123,full});
    overhead.push({full,elapsedMs:result.elapsedMs,
      ...(full&&exact ? {histogramErrors:fullHistogramErrors(result.metrics,exact)} : {})});
  }
  output.overhead=overhead;
  output.fullCurves=[];
  const fullSeeds=Number(fullSeedsText);
  if(!Number.isSafeInteger(fullSeeds)||fullSeeds<0) throw new Error('Invalid full seed count');
  for(let seed=1;seed<=fullSeeds;seed++) for(const n of counts) {
    const sample=study.sample(prepared,{samples:n,seed,full:true});
    const destruction=['aDestroyPct','bDestroyPct'].map(key=>{
      const probability=sample.metrics[key]?.mean;
      if(probability===undefined) return {available:false};
      return {probability,exact:exact?.[key],error:exact ? probability-exact[key] : null,
        zeroObservedUpper95:probability===0 ? -Math.expm1(Math.log(.05)/n) : null};
    });
    output.fullCurves.push({seed,n,elapsedMs:sample.elapsedMs,destruction,
      ...(exact ? {histogramErrors:fullHistogramErrors(sample.metrics,exact)} : {})});
    console.log(JSON.stringify({caseName,fullSeed:seed,n,elapsedMs:sample.elapsedMs}));
  }
  output.summary=counts.map((n,i)=>({n,sides:[0,1].map(s=>{
    const rows=output.runs.map(r=>r.curves[i].side[s]);
    return {fullHP:rows[0].fullHP,meanNormalRadius:rows.reduce((a,r)=>a+r.normalRadius,0)/seeds,
      meanSafeRadius:rows.reduce((a,r)=>a+r.safeRadius,0)/seeds,
      targetStops:rows.filter(r=>r.targetMet).length,
      projectedFixedSamples:Math.max(...rows.map(r=>r.projectedFixedSamples)),
      projectedBoundedSamples:Math.max(...rows.map(r=>r.projectedBoundedSamples)),
      ...(exact ? {normalCoverage:rows.filter(r=>r.normalCovered).length/seeds,safeCoverage:rows.filter(r=>r.safeCovered).length/seeds,
        maxAbsoluteError:Math.max(...rows.map(r=>Math.abs(r.error))),
        rmse:Math.sqrt(rows.reduce((a,r)=>a+r.error**2,0)/seeds),
        maxDamageThresholdError:Math.max(...rows.map(r=>Math.abs(r.damageThresholdError))),
        maxHistogramBinError:Math.max(...rows.map(r=>r.histogram.maxBin)),
        maxHistogramCDFError:Math.max(...rows.map(r=>r.histogram.maxCDF)),
        maxHistogramTV:Math.max(...rows.map(r=>r.histogram.tv))} : {})};
  }),resolvedDifferences:output.runs.filter(r=>r.curves[i].difference?.resolved).length,
  meanEstimatedMs:output.runs.reduce((a,r)=>a+r.curves[i].estimatedMs,0)/seeds}));
  const outputPath=path.join(os.tmpdir(),`solver-convergence-${caseName}-${Date.now()}.json`);
  fs.writeFileSync(outputPath,JSON.stringify(output,null,2));
  console.log(JSON.stringify({outputPath,summary:output.summary,overhead:overhead.map(({full,elapsedMs})=>({full,elapsedMs}))}));
}
module.exports={moments,radius,errors,analyze};
if(require.main===module) main();
