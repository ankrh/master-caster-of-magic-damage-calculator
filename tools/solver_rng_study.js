// INSTRUMENT: RNG/layout throughput and agreement measurements; read by solver-study maintainers.
'use strict';
// WASM_CC=<clang or zig> node tools/solver_rng_study.js [node|browser|quality] [samples=30000] [rounds=5] [filter]
// JSONL measurements go to stdout. Build products stay in OS temp. No production solver is changed.
// RNG_BUILD_LOG=<previous JSONL> reuses that run's binaries, even if sources changed: for
// reproducing diagnostics on a measured artifact only. Omit it to measure the current source.
// To inspect actual V8 SIMD code: node --no-liftoff --print-wasm-code tools/solver_rng_study.js node 1 1 <filter>
// Seeding: direct 32-bit seed for Mulberry/JSF; SFC's reference 64-bit seed with high half zero;
// SplitMix64 expands xoshiro state (low 32 bits of four outputs for xoshiro128++).
// PCG uses fixed stream 54; counter generators start at counter zero with key (seed,0).
// Four-lane seeds are seed + lane*0x9e3779b9 modulo 2^32. No independence/disjointness proof
// is claimed for these streams; Mulberry lanes are shifts of the same short cycle.
// Published RNG evidence plus these finite diagnostics support suitability, not a PRNG/IID proof.
// One instance/worker owns one complete matchup; SIMD lanes generate dice, never combat samples.
// Reference algorithms: https://prng.di.unimi.it/{xoshiro128plusplus,xoshiro256plusplus,splitmix64}.c
// https://burtleburtle.net/bob/rand/smallprng.html (jsf32: 27/17, 20 warmups)
// https://raw.githubusercontent.com/tylov-fork/PractRand/development/src/RNGs/sfc.cpp (sfc32: 21/9/3, 12 warmups)
// https://www.pcg-random.org/using-pcg-c-basic.html (XSH-RR, initseq=54)
// https://github.com/DEShawResearch/random123 (Philox2x32-10, Threefry2x32-20)
// https://gist.github.com/tommyettinger/46a874533244883189143505d203312c (Mulberry32)
// The independent JS arithmetic below intentionally duplicates RNG formulas as a measurement reference.
const fs=require('fs'),os=require('os'),path=require('path');
const {performance}=require('perf_hooks');
const {build,createStudy,pack,compareSamples}=require('./solver_wasm_study');
const names=['mulberry32','xoshiro128pp','sfc32','jsf32','xoshiro256pp','pcg32','splitmix64','philox2x32','threefry2x32'];
// Periods describe generator transitions, not an assertion of IID dice or disjoint seeded streams.
const periods=['2^32','2^128-1','>=2^32; approximately 2^127 average','approximately 2^126 expected; no general minimum',
  '2^256-1','2^64 per odd increment','2^64','2^64 counter blocks per key','2^64 counter blocks per key'];
function variants() {
  const rows=[];
  function add(rng,label,pack=0,group=0,lanes=1,buffer=0,simd=true) {
    rows.push({name:names[rng]+'-'+label,rng,bits:[4,6].includes(rng)?64:32,
      defines:{RNG:rng,PACK:pack,GROUP:group,LANES:lanes,BUFFER:buffer},simd});
  }
  for(let r=0;r<names.length;r++) {
    add(r,'single');add(r,'packed',1);add(r,'grouped',1,1);
  }
  for(let r=0;r<4;r++) {
    add(r,'reservoir',2);add(r,'buffer16',1,1,1,16);add(r,'buffer64',1,1,1,64);
    add(r,'lanes4',1,1,4);add(r,'lanes4buffer16',1,1,4,16);add(r,'lanes4buffer64',1,1,4,64);
  }
  add(0,'scalar-no-simd',0,0,1,0,false);
  return rows;
}
const U=x=>x>>>0,mask=(1n<<64n)-1n,rot=(x,n)=>U((x<<n)|(x>>>(32-n)));
const rot64=(x,n)=>((x<<BigInt(n))|(x>>BigInt(64-n)))&mask;
function reference(rng,seed) {
  let a,b,c,d,state=BigInt(seed),counter=0n,pair=[];
  const sm=()=>{state=(state+0x9e3779b97f4a7c15n)&mask;let x=state;
    x=((x^(x>>30n))*0xbf58476d1ce4e5b9n)&mask;x=((x^(x>>27n))*0x94d049bb133111ebn)&mask;return x^(x>>31n);};
  const next=()=>{
    if(rng===0) {a=U(a+0x6d2b79f5);let x=Math.imul(a^(a>>>15),a|1);x^=x+Math.imul(x^(x>>>7),x|61);return U(x^(x>>>14));}
    if(rng===1) {const out=U(rot(U(a+d),7)+a),t=U(b<<9);c=U(c^a);d=U(d^b);b=U(b^c);a=U(a^d);c=U(c^t);d=rot(d,11);return out;}
    if(rng===2) {const out=U(a+b+d);d=U(d+1);a=U(b^(b>>>9));b=U(c+(c<<3));c=U(rot(c,21)+out);return out;}
    if(rng===3) {const e=U(a-rot(b,27));a=U(b^rot(c,17));b=U(c+d);c=U(d+e);d=U(e+a);return d;}
    if(rng===4) {const out=(rot64((a+d)&mask,23)+a)&mask,t=(b<<17n)&mask;c^=a;d^=b;b^=c;a^=d;c^=t;d=rot64(d,45);return out;}
    if(rng===5) {const old=state;state=(old*6364136223846793005n+109n)&mask;const x=Number((((old>>18n)^old)>>27n)&0xffffffffn),n=Number(old>>59n);return U((x>>>n)|(x<<((-n)&31)));}
    if(rng===6) return sm();
    if(!pair.length) {
      let x=Number(counter&0xffffffffn),y=Number(counter>>32n);counter++;
      if(rng===7) {let k=seed;for(let r=0;r<10;r++) {const m=BigInt(x)*0xd256d193n;x=U(Number(m>>32n)^y^k);y=Number(m&0xffffffffn);k=U(k+0x9e3779b9);}}
      else {const k=[seed,0,U(0x1bd11bda^seed)],rotations=[13,15,26,6,17,29,16,24];x=U(x+k[0]);y=U(y+k[1]);
        for(let r=0;r<20;r++) {x=U(x+y);y=U(rot(y,rotations[r%8])^x);if(r%4===3) {const s=(r+1)/4;x=U(x+k[s%3]);y=U(y+k[(s+1)%3]+s);}}}
      pair=[x,y];
    }
    return pair.shift();
  };
  if(rng===0) a=seed;
  if(rng===1) [a,b,c,d]=Array.from({length:4},()=>Number(sm()&0xffffffffn));
  if(rng===2) {a=0;b=seed;c=0;d=1;for(let i=0;i<12;i++)next();}
  if(rng===3) {a=0xf1ea5eed;b=c=d=seed;for(let i=0;i<20;i++)next();}
  if(rng===4) [a,b,c,d]=Array.from({length:4},sm);
  if(rng===5) {state=0n;next();state=(state+BigInt(seed))&mask;next();}
  return next;
}
function wasmArray(wasm,n,bytes=4) {
  const ptr=Number(wasm.__heap_base.value),end=ptr+n*bytes;
  if(end>wasm.memory.buffer.byteLength) wasm.memory.grow(Math.ceil((end-wasm.memory.buffer.byteLength)/65536));
  return {ptr,view:bytes===8?new BigUint64Array(wasm.memory.buffer,ptr,n):new Uint32Array(wasm.memory.buffer,ptr,n)};
}
function agreement(wasm,v,seed,n=4096) {
  const lanes=v.defines.LANES,refs=Array.from({length:lanes},(_,i)=>reference(v.rng,U(seed+i*0x9e3779b9)));
  const {ptr,view}=wasmArray(wasm,n,v.bits/8);wasm.rng_words(seed,n,ptr);
  let wordMismatches=0;for(let i=0;i<n;i++) if(view[i]!==refs[i%lanes]())wordMismatches++;
  const dice=wasmArray(wasm,n);wasm.rng_dice(seed,n,dice.ptr);
  const again=Array.from({length:lanes},(_,i)=>reference(v.rng,U(seed+i*0x9e3779b9)));
  let pool=0n,left=0,index=0,diceMismatches=0;
  for(let i=0;i<n;i++) {
    let expected;
    if(!v.defines.PACK) expected=Number(BigInt(again[index++%lanes]())>>BigInt(v.bits-9));
    else {
      if(left<9) {pool|=BigInt(again[index++%lanes]())<<BigInt(left);left+=v.defines.PACK===1?Math.floor(v.bits/9)*9:v.bits;}
      expected=Number(pool&511n);pool>>=9n;left-=9;
      if(!left)pool=0n;
    }
    if(dice.view[i]!==expected)diceMismatches++;
  }
  return {seed,n,wordMismatches,diceMismatches};
}
function quality(wasm,seed,n=1000000,stride=3) {
  const {ptr,view}=wasmArray(wasm,n);wasm.rng_dice(seed,n,ptr);
  const hist=new Uint32Array(512),pairs=new Uint32Array(64*64),bits=new Uint32Array(9),d10=new Uint32Array(10);
  let sum=0,squares=0,cross=0;
  for(let i=0;i<n;i++) {const x=view[i];hist[x]++;d10[x%10]++;sum+=x;squares+=x*x;
    for(let b=0;b<9;b++)bits[b]+=(x>>>b)&1;
    if(i) {cross+=x*view[i-1];pairs[(view[i-1]>>>3)*64+(x>>>3)]++;}}
  const chi=(h,expected)=>Array.from(h,(x,i)=>(x-expected(i))**2/expected(i)).reduce((a,b)=>a+b,0);
  const mean=sum/n,lag=(cross/(n-1)-((sum-view[n-1])/(n-1))*((sum-view[0])/(n-1)))/(squares/n-mean*mean);
  const strata=Array.from({length:stride},()=>new Uint32Array(512));
  for(let i=0;i<n;i++)strata[i%stride][view[i]]++;
  const lagZs=[1,3,7,12,21,64].map(lag=>{
    let xy=0,x=0,y=0;for(let i=lag;i<n;i++){xy+=view[i]*view[i-lag];x+=view[i];y+=view[i-lag];}
    const m=n-lag;return {lag,z:(xy/m-x*y/(m*m))/(squares/n-mean*mean)*Math.sqrt(m)};
  });
  return {seed,n,chi512:chi(hist,()=>n/512),chiLag64:chi(pairs,()=>(n-1)/4096),
    strataChi:strata.map((h,i)=>chi(h,()=>Math.ceil((n-i)/stride)/512)),lagZs,
    bitZ:Array.from(bits,x=>(x-n/2)/Math.sqrt(n/4)),lagCorrelation:lag,lagZ:lag*Math.sqrt(n),
    d10Chi:chi(d10,i=>n*(i<2?52:51)/512)};
}
function cases(scalar) {
  const life={race:'Barbarian',figs:1,atk:2,def:4,hp:12,res:8,abilities:{haste:true},dosSpecial:{magnitude:1,flags:{stoningTouch:false,deathTouch:false,lifeSteal:true,poison:false,holyBonus:false,resistanceToAll:false}}};
  return ['singleFigure','ordinaryHaste','spearmenHasteWraith','customHeavyLifeSteal','boundary','singleLifeSteal'].map(name=>{
    const t=performance.now(),p=scalar.prepare(name==='singleLifeSteal'?{a:life,b:life}:name);
    return {name,p,preparationMs:performance.now()-t};
  });
}
const median=xs=>xs.toSorted((a,b)=>a-b)[Math.floor(xs.length/2)];
async function main() {
  const [mode='node',argN='30000',argR='5',filter='']=process.argv.slice(2),n=Number(argN),rounds=Number(argR);
  if(!['node','browser','quality'].includes(mode)||!Number.isInteger(n)||n<1||!Number.isInteger(rounds)||rounds<1)throw new Error('Invalid study arguments');
  const scalar=require('./solver_scalar_study').createStudy(),inputs=cases(scalar),vs=variants().filter(v=>!filter||new RegExp(filter).test(v.name));
  if(!vs.length)throw new Error('No matching variants');
  console.log(JSON.stringify({type:'environment',mode,n,rounds,node:process.version,v8:process.versions.v8,cpu:os.cpus()[0].model,
    preparation:inputs.map(({name,preparationMs})=>({name,preparationMs}))}));
  const studies=[];
  const cached=process.env.RNG_BUILD_LOG?fs.readFileSync(process.env.RNG_BUILD_LOG,'utf8').trim().split('\n').map(JSON.parse).filter(r=>r.type==='build'):[];
  for(const v of vs) {
    const previous=cached.find(r=>r.name===v.name);
    // Reuse is explicitly requested for diagnostics on the same measured binaries.
    const study=await createStudy({...v,wasmPath:previous?.output,scalarStudy:scalar,fastMath:false});studies.push({v,study});
    console.log(JSON.stringify({type:'build',...v,period:periods[v.rng],...study.compilation,
      sha256:require('crypto').createHash('sha256').update(fs.readFileSync(study.compilation.output)).digest('hex'),
      rngBytes:study.wasm.rng_bytes(),generatorBytes:study.wasm.generator_bytes(),wasmBytes:fs.statSync(study.compilation.output).size}));
  }
  if(mode==='quality') {
    for(const {v,study} of studies) {
      console.log(JSON.stringify({type:'generatorAgreement',variant:v.name,rows:[0,1,19,0xffffffff].map(seed=>agreement(study.wasm,v,seed))}));
      // Official PCG demo (initstate 42, initseq 54) and Random123 zero-input KATs.
      if(v.defines.LANES===1 && [5,7,8].includes(v.rng)) {
        const expected=v.rng===5?[0xa15c02b7,0x7b47f409,0xba1d3330,0x83d2f293,0xbfa4784b,0xcbed606e]:
          v.rng===7?[0xff1dae59,0x6cd10df2]:[0x6b200159,0x99ba4efe];
        const {ptr,view}=wasmArray(study.wasm,expected.length);study.wasm.rng_words(v.rng===5?42:0,expected.length,ptr);
        console.log(JSON.stringify({type:'knownAnswer',variant:v.name,mismatches:expected.filter((x,i)=>x!==view[i]).length}));
      }
      for(let seed=1;seed<=rounds;seed++)console.log(JSON.stringify({type:'diceQuality',variant:v.name,...quality(study.wasm,seed,n,v.bits===64?7:3)}));
      for(const c of inputs.filter(c=>['singleFigure','ordinaryHaste','singleLifeSteal'].includes(c.name))) {
        const exact=scalar.exact(c.p),means=[exact.meanDmgToA,exact.meanDmgToB];
        for(let seed=1;seed<=rounds;seed++) {
          const r=study.sample(c.p,{samples:n,seed}),rows=r.stats.map((s,i)=>({exact:means[i],mean:s.mean,
            errorFullHP:(s.mean-means[i])/r.totalHP[i],z:(s.mean-means[i])/Math.sqrt(s.variance/n),
            normal95RadiusFullHP:1.96*Math.sqrt(s.variance/n)/r.totalHP[i],
            hoeffding95RadiusFullHP:Math.sqrt(Math.log(40)/(2*n))}));
          console.log(JSON.stringify({type:'combatQuality',variant:v.name,case:c.name,seed,n,rows}));
        }
      }
    }
    return;
  }
  if(mode==='browser') {await browser(studies,inputs,n,rounds);return;}
  for(const c of inputs) {
    const rows=new Map();
    for(const {v,study} of studies) {
      const cold=study.sample(c.p,{samples:n,seed:1});study.sample(c.p,{samples:n*2,seed:0});
      rows.set(v.name,{coldMs:cold.elapsedMs,kernelMs:[],callMs:[],rngMs:[],drawsPerSample:cold.randomWords/n});
    }
    for(let round=0;round<rounds;round++)for(let j=0;j<studies.length;j++) {
      const {v,study}=studies[(j+round*11)%studies.length],r=study.sample(c.p,{samples:n,seed:round+2});
      const row=rows.get(v.name);row.kernelMs.push(r.elapsedMs);row.callMs.push(r.callMs);
      const t=performance.now(),checksum=study.wasm.rng_bench(round+2,n*100);row.rngMs.push(performance.now()-t);row.checksum=checksum;
    }
    for(const [variant,r]of rows)console.log(JSON.stringify({type:'timing',case:c.name,variant,n,...r,
      samplesPerSecond:n*1000/median(r.kernelMs),dicePerSecond:n*100000/median(r.rngMs)}));
  }
  // Bit-identical baseline validates the shared combat path against the original scalar code.
  const base=studies.find(({v})=>v.name==='mulberry32-single');
  if(base)for(const c of inputs)console.log(JSON.stringify({type:'scalarAgreement',case:c.name,
    ...compareSamples(scalar.sample(c.p,{samples:2000,seed:19,retain:true,histograms:true}),base.study.sample(c.p,{samples:2000,seed:19,retain:true,histograms:true}))}));
}
async function browser(studies,inputs,n,rounds) {
  const {chromium}=require('playwright'),b=await chromium.launch({channel:'chrome',headless:true});
  try {
    console.log(JSON.stringify({type:'browser',version:b.version()}));
    const page=await b.newPage();
    const payload={variants:studies.map(({v,study})=>({name:v.name,bytes:Array.from(fs.readFileSync(study.compilation.output))})),
      inputs:inputs.map(c=>({name:c.name,packed:Array.from(pack(c.p),Number)})),n,rounds};
    const result=await page.evaluate(async p=>{
      const source=`let w;onmessage=async({data:p})=>{try{
        if(p.bytes){const t=performance.now(),module=await WebAssembly.compile(new Uint8Array(p.bytes)),c=performance.now();
          w=(await WebAssembly.instantiate(module,{})).exports;
          postMessage({compileMs:c-t,instantiateMs:performance.now()-c});return;}
        const start=performance.now();
        new BigInt64Array(w.memory.buffer,w.input_ptr(),p.packed.length).set(p.packed.map(BigInt));
        const prepStart=performance.now();if(w.prepare_binomial)w.prepare_binomial();
        const distributionPreparationMs=performance.now()-prepStart;
        const k=performance.now();w.run(p.n,p.seed,0,0);const end=performance.now();
        const values=Array.from(new Float64Array(w.memory.buffer,w.result_ptr(),12));
        postMessage({kernelMs:end-k,packMs:prepStart-start,distributionPreparationMs,outputMs:performance.now()-end,checksum:values[0]+values[1]});
      }catch(e){postMessage({error:String(e)})}}`;
      const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'})),workers=[];
      function request(worker,data){return new Promise((resolve,reject)=>{worker.onerror=reject;worker.onmessage=({data:r})=>r.error?reject(new Error(r.error)):resolve(r);worker.postMessage(data);});}
      const builds=[],rows=[];
      try {
        for(const v of p.variants){const worker=new Worker(url),t=performance.now();workers.push(worker);
          builds.push({variant:v.name,...await request(worker,{bytes:v.bytes}),workerStartMs:performance.now()-t});}
        for(const [ci,c]of p.inputs.entries()){
          const current=[];
          for(let i=0;i<workers.length;i++){
            const first=await request(workers[i],{packed:c.packed,n:p.n,seed:1});
            await request(workers[i],{packed:c.packed,n:p.n*2,seed:0});
            current.push({variant:p.variants[i].name,case:c.name,coldWorkerKernel:ci===0,firstCall:first,kernelMs:[],packMs:[],distributionPreparationMs:[],outputMs:[]});}
          for(let r=0;r<p.rounds;r++)for(let j=0;j<workers.length;j++){
            const i=(j+r)%workers.length,q=await request(workers[i],{packed:c.packed,n:p.n,seed:r+2});
            for(const field of ['kernelMs','packMs','distributionPreparationMs','outputMs'])current[i][field].push(q[field]);}
          rows.push(...current);
        }
        return {builds,rows};
      }finally{for(const w of workers)w.terminate();URL.revokeObjectURL(url);}
    },payload);
    for(const row of result.builds)console.log(JSON.stringify({type:'browserBuild',...row}));
    for(const row of result.rows)console.log(JSON.stringify({type:'browserTiming',n,...row,samplesPerSecond:n*1000/median(row.kernelMs)}));
  }finally{await b.close();}
}
module.exports={variants,reference,agreement,quality,cases,browser};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
