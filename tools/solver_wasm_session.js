// INSTRUMENT: fixed-budget Wasm sampling sessions and exact diagnostics; read by solver-study maintainers.
'use strict';
const crypto=require('crypto');
const {performance}=require('perf_hooks');
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const integer=(n,lo,hi,name)=>{if(!Number.isSafeInteger(n)||n<lo||n>hi)throw Error('Invalid '+name);return n;};
const copy=value=>structuredClone(value);
const digest=value=>hash(JSON.stringify(value));
const FIELDS=['sumA','sumB','squareA','squareB','product','healingA','healingB','drainA','drainB','deadA','deadB'];
const EVENTS=['initial','heal','phase-entry','final'];
function createSession(study,prepared,{samples,seed=1,checkpoint,traceSamples=0,histograms=false}={}) {
  const created=performance.now();
  const {click,card,...kernelInput}=prepared;
  kernelInput.sides=prepared.sides.map(({healingSource,...side})=>side);
  prepared=copy(kernelInput);
  integer(samples,1,Number.MAX_SAFE_INTEGER,'fixed sample budget');
  integer(seed,0,0xffffffff,'seed');integer(traceSamples,0,samples,'trace sample count');
  const identity={abi:'mom131-wasm-session-2',kernel:study.kernelId,
    input:digest(Array.from(study.pack(prepared),String)),samples,seed,traceSamples,histograms:!!histograms};
  let state={logicalDice:'0',completed:0,rng:null,moments:Object.fromEntries(FIELDS.map(k=>[k,'0'])),histograms:[{},{}],traces:[]};
  if(checkpoint) {
    if(digest(checkpoint.identity)!==digest(identity))throw Error('Checkpoint identity mismatch');
    if(checkpoint.digest!==digest(checkpoint.state))throw Error('Checkpoint checksum mismatch');
    state=copy(checkpoint.state);
    integer(state.completed,0,samples,'completed sample count');
    for(const key of FIELDS)if(!/^-?\d+$/.test(state.moments[key]))throw Error('Invalid exact moment');
    if(state.completed && (!Array.isArray(state.rng)||!state.rng.length))throw Error('Missing RNG checkpoint');
    for(const byte of state.rng||[])integer(byte,0,255,'RNG byte');
    for(const histogram of state.histograms) {
      let count=0;
      for(const [key,n] of Object.entries(histogram)) {integer(Number(key),0,Number.MAX_SAFE_INTEGER,'damage bin');count+=integer(n,1,samples,'bin count');}
      if(histograms && count!==state.completed)throw Error('Histogram count mismatch');
    }
  }
  const timing={setupMs:performance.now()-created,elapsedMs:0,kernelMs:0,preparationMs:0,rawSamples:0};
  const snapshot=()=>({identity:copy(identity),state:copy(state),digest:digest(state)});
  return {
    advance(chunkSize) {
      integer(chunkSize,1,Number.MAX_SAFE_INTEGER,'chunk size');
      const start=performance.now();
      const end=state.completed+Math.min(samples-state.completed,chunkSize);
      const moments=Object.fromEntries(FIELDS.map(k=>[k,BigInt(state.moments[k])]));
      while(state.completed<end) {
        // A bounded working buffer makes memory independent of the total sample budget.
        const n=Math.min(state.completed<traceSamples?4:4096,end-state.completed);
        // Exact aggregation is safe here: total damage is bounded by the original
        // cap; the native single-click healing bound in Sampler coverage.md bounds
        // the linear diagnostics. Larger diagnostic states use checked raw integers.
        const aggregateSafe=prepared.sides.every(s=>s.cap<=1000000 && s.baseHP>0 && s.baseHP<=10000
          && s.maxFigures>=1 && s.maxFigures<=127 && s.initial[3]>=0 && s.initial[3]<=s.maxFigures
          && s.initial[4]>=0 && s.initial[5]>=0
          && Array.from(s.initial).every(v=>Math.abs(v)<=10000));
        const retain=histograms || !aggregateSafe;
        const r=study.sample(prepared,{samples:n,seed,rngState:state.rng,retain,
          traces:Math.min(n,Math.max(0,traceSamples-state.completed))});
        timing.kernelMs+=r.elapsedMs;timing.preparationMs+=r.distributionPreparationMs;
        if(!retain) {
          const indices=[0,1,2,3,4,7,8,9,10,5,6];
          indices.forEach((j,k)=>moments[FIELDS[k]]+=BigInt(integer(r.moments[j],-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER,'chunk moment')));
        } else for(let i=0;i<n;i++) {
          const row=r.diagnostics.subarray(26*i,26*(i+1));
          for(const value of row)integer(value,-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER,'Wasm diagnostic integer');
          const [a,b,ha,hb,ra,rb,da,db]=Array.from(row.subarray(0,8),BigInt);
          const values=[a,b,a*a,b*b,a*b,ha,hb,ra,rb,da,db];
          FIELDS.forEach((k,j)=>moments[k]+=values[j]);
          timing.rawSamples++;
          if(histograms) for(let side=0;side<2;side++) {
            const damage=row[side];integer(damage,0,prepared.sides[side].cap,'sample damage');
            state.histograms[side][damage]=(state.histograms[side][damage]||0)+1;
          }
        }
        for(let i=0;i<r.traces.length;i+=16) {
          const row=r.traces.slice(i,i+16);
          state.traces.push({sample:state.completed+row[0],event:EVENTS[row[1]],side:row[2],amount:row[3],
            beforeHP:row[4],afterHP:row[5],state:row.slice(6,15),baseHP:row[15]});
        }
        state.completed+=n;state.rng=r.rngState;
        state.logicalDice=(BigInt(state.logicalDice)+BigInt(r.logicalDice)).toString();
        state.moments=Object.fromEntries(FIELDS.map(k=>[k,moments[k].toString()]));
      }
      const checkpoint=snapshot();
      timing.elapsedMs+=performance.now()-start;
      return checkpoint;
    },snapshot,metrics:()=>copy(timing),
    result() {
      const n=state.completed,m=Object.fromEntries(FIELDS.map(k=>[k,BigInt(state.moments[k])]));
      const mean=k=>n?Number(m[k])/n:null;
      const variance=(s,q)=>n>1?Number(BigInt(n)*m[q]-m[s]*m[s])/(n*(n-1)):null;
      return {samples:n,budget:samples,complete:n===samples,seed,logicalDice:state.logicalDice,
        stats:[{mean:mean('sumA'),variance:variance('sumA','squareA')},{mean:mean('sumB'),variance:variance('sumB','squareB')}],
        covariance:n>1?Number(BigInt(n)*m.product-m.sumA*m.sumB)/(n*(n-1)):null,
        meanHealing:[mean('healingA'),mean('healingB')],meanRawDrain:[mean('drainA'),mean('drainB')],
        destructionProbability:[mean('deadA'),mean('deadB')],
        exactMoments:copy(state.moments),histogramCounts:histograms?copy(state.histograms):null,
        totals:histograms?state.histograms.map(h=>Object.fromEntries(Object.entries(h).map(([k,v])=>[k,v/n]))):null,
        traces:copy(state.traces),refusal:prepared.refusal};
    },
  };
}
module.exports={createSession};
