// INSTRUMENT: per-die versus binomial combat sampling; read by solver-study maintainers.
'use strict';
// WASM_CC=<clang or zig> node tools/solver_binomial_study.js [bench|browser|quality] [samples=100000] [rounds=7]
// BIN_BUILD_LOG=<previous JSONL> reuses that run's measured binaries. Omit it to rebuild current sources.
// Bench/browser cover the five RNG-study cases. Quality also covers its tractable Life Steal case.
// No production sources change. The experiment replaces only independent same-threshold counts.
// Alias method: M. D. Vose (1991), https://doi.org/10.1109/32.92917.
const fs=require('fs'),os=require('os');
const {performance}=require('perf_hooks');
const {createStudy}=require('./solver_wasm_study');
const {cases,browser}=require('./solver_rng_study');
const median=xs=>xs.toSorted((a,b)=>a-b)[Math.floor(xs.length/2)];
function variants() {
  return [{name:'mulberry32',RNG:0,PACK:0,GROUP:0},{name:'jsf32',RNG:3,PACK:0,GROUP:0},
    {name:'xoshiro256pp',RNG:4,PACK:1,GROUP:1}].flatMap(({name,...base})=>
    [['dice',0,0],['cdf',1,0],['alias',2,0],['alias8',2,8]].map(([method,BINOMIAL,BIN_MIN_N])=>
      ({name:name+'-'+method,method,defines:{...base,BINOMIAL,BIN_MIN_N}})));
}
function referencePMF(n,t) {
  const out=[],den=1n<<BigInt(9*n),a=BigInt(t),b=BigInt(512-t);
  let choose=1n;
  for(let k=0;k<=n;k++) {
    const numerator=choose*a**BigInt(k)*b**BigInt(n-k);
    out.push(Number((numerator<<80n)/den)/2**80);
    if(k<n)choose=choose*BigInt(n-k)/BigInt(k+1);
  }
  return out;
}
function tableQuality(w,v) {
  const rows=[],scale=2**53;
  const lower=(start,end,predicate)=>{while(start<end){const mid=start+Math.floor((end-start)/2);if(predicate(mid))end=mid;else start=mid+1;}return start;};
  for(let i=0;i<w.bin_table_count();i++) {
    const ptr=w.bin_table_ptr(i),[n,t]=new Int32Array(w.memory.buffer,ptr,2);
    const values=Array.from(new Float64Array(w.memory.buffer,ptr+8,n+1));
    const aliases=Array.from(new Uint32Array(w.memory.buffer,ptr+8+129*8,n+1));
    const pmf=new Array(n+1).fill(0),grid=new Array(n+1).fill(0),reference=referencePMF(n,t);
    if(v.defines.BINOMIAL===1) {
      let prev=0,last=0;
      for(let k=0;k<=n;k++) {
        pmf[k]=values[k]-prev;prev=values[k];
        const end=lower(last,scale,x=>x/scale>=values[k]);grid[k]=(end-last)/scale;last=end;
      }
    }else for(let k=0;k<=n;k++) {
      pmf[k]+=values[k]/(n+1);pmf[aliases[k]]+=(1-values[k])/(n+1);
      const start=lower(0,scale,x=>Math.floor(x/scale*(n+1))>=k);
      const end=lower(start,scale,x=>Math.floor(x/scale*(n+1))>k);
      const split=lower(start,end,x=>x/scale*(n+1)-k>=values[k]);
      grid[k]+=(split-start)/scale;grid[aliases[k]]+=(end-split)/scale;
    }
    const tv=p=>p.reduce((s,x,k)=>s+Math.abs(x-reference[k])/2,0);
    rows.push({n,t,tableTV:tv(pmf),uniform53GridTV:tv(grid),sum:grid.reduce((a,b)=>a+b,0),
      minimumMass:Math.min(...grid),activeTableBytes:8+(n+1)*12});
  }
  return rows;
}
async function main() {
  const [mode='bench',argN='100000',argR='7']=process.argv.slice(2),n=Number(argN),rounds=Number(argR);
  if(!['bench','browser','quality'].includes(mode)||!Number.isInteger(n)||n<2||n>0x7fffffff||!Number.isInteger(rounds)||rounds<1||rounds>100)throw Error('Invalid arguments');
  const scalar=require('./solver_scalar_study').createStudy(),inputs=cases(scalar),studies=[];
  const cached=process.env.BIN_BUILD_LOG?fs.readFileSync(process.env.BIN_BUILD_LOG,'utf8').trim().split('\n').map(JSON.parse).filter(r=>r.type==='build'):[];
  console.log(JSON.stringify({type:'environment',mode,n,rounds,node:process.version,v8:process.versions.v8,cpu:os.cpus()[0].model,
    preparation:inputs.map(({name,preparationMs})=>({name,preparationMs}))}));
  for(const v of variants()) {
    const old=cached.find(r=>r.name===v.name),study=await createStudy({defines:v.defines,fastMath:false,scalarStudy:scalar,wasmPath:old?.output});
    studies.push({v,study});
    console.log(JSON.stringify({...old,type:'build',...v,...study.compilation,
      reservedTableBytes:study.wasm.bin_reserved_bytes?.()||0,
      sha256:require('crypto').createHash('sha256').update(fs.readFileSync(study.compilation.output)).digest('hex')}));
  }
  const measured=inputs.filter(c=>c.name!=='singleLifeSteal');
  if(mode==='browser') {await browser(studies,measured,n,rounds);return;}
  if(mode==='quality') {
    const exact=new Map(inputs.filter(c=>['singleFigure','ordinaryHaste','singleLifeSteal'].includes(c.name)).map(c=>[c.name,scalar.exact(c.p)]));
    for(const {v,study} of studies) {
      const w=study.wasm;
      if(w.bin_probe) {
        const ptr=Number(w.__heap_base.value);
        if(ptr+129*4>w.memory.buffer.byteLength)w.memory.grow(1);
        for(const trials of [0,1,4,8,12,50,128])for(const t of [0,1,153,256,511,512]) {
          w.bin_probe(trials,t,n,19,ptr);
          const bins=Array.from(new Uint32Array(w.memory.buffer,ptr,trials+1)),p=t/512;
          const mean=bins.reduce((s,x,k)=>s+x*k/n,0),expected=trials*p;
          console.log(JSON.stringify({type:'binomialQuality',variant:v.name,trials,t,n,mean,expected,
            meanZ:trials*p*(1-p)?(mean-expected)/Math.sqrt(trials*p*(1-p)/n):null,
            ...{tables:tableQuality(w,v)}}));
        }
      }
      for(const c of inputs.filter(c=>exact.has(c.name))) {
        const e=exact.get(c.name),means=[e.meanDmgToA,e.meanDmgToB];
        for(let seed=1;seed<=rounds;seed++) {
          const r=study.sample(c.p,{samples:n,seed});
          console.log(JSON.stringify({type:'combatQuality',variant:v.name,case:c.name,n,seed,
            rows:r.stats.map((s,i)=>({mean:s.mean,exact:means[i],errorFullHP:(s.mean-means[i])/r.totalHP[i],
              z:s.variance?(s.mean-means[i])/Math.sqrt(s.variance/n):null}))}));
        }
      }
    }
    return;
  }
  for(const c of measured) {
    const rows=new Map();
    for(const {v,study} of studies) {
      const first=study.sample(c.p,{samples:n,seed:1});study.sample(c.p,{samples:n*2,seed:0});
      rows.set(v.name,{firstCallMs:first.callMs,firstPreparationMs:first.distributionPreparationMs,kernelMs:[],callMs:[],preparationMs:[],statistics:[],
        tables:study.wasm.bin_table_count?tableQuality(study.wasm,v):[]});
    }
    for(let round=0;round<rounds;round++)for(let j=0;j<studies.length;j++) {
      const {v,study}=studies[(j+round)%studies.length],r=study.sample(c.p,{samples:n,seed:round+2});
      const row=rows.get(v.name);row.kernelMs.push(r.elapsedMs);row.callMs.push(r.callMs);row.preparationMs.push(r.distributionPreparationMs);
      row.statistics.push({seed:round+2,stats:r.stats,healing:r.meanHealing,drain:r.meanRawDrain});
    }
    for(const [variant,row]of rows)console.log(JSON.stringify({type:'timing',case:c.name,variant,n,rounds,...row,
      samplesPerSecond:n*1000/median(row.kernelMs),medianCallMs:median(row.callMs),medianPreparationMs:median(row.preparationMs)}));
  }
}
module.exports={variants,referencePMF,tableQuality};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
