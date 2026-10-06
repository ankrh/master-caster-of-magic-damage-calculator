// INSTRUMENT: prepared-input and resumable sampling interface; read by solver-study maintainers.
'use strict';
const vm = require('vm');
const crypto = require('crypto');
const ABI = 'mom131-sampler-2';
const clone = value => structuredClone(value);
function integer(value, minimum, maximum, name) {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) throw new Error('Invalid ' + name);
  return value;
}

// JSF32 matches native/sampler_rng.h RNG=3, LANES=1, PACK=0, RNG_BUFFER=0.
function createRandom(seed, saved, cutoff = 8) {
  integer(seed, 0, 0xffffffff, 'seed');
  integer(cutoff, 0, Number.MAX_SAFE_INTEGER, 'cutoff');
  let s = saved ? clone(saved) : {words:[0xf1ea5eed,seed,seed,seed], outputs:0, dice:0};
  if (!Array.isArray(s.words) || s.words.length !== 4) throw new Error('Invalid JSF32 state');
  s.words.forEach(n => integer(n, 0, 0xffffffff, 'JSF32 word'));
  integer(s.outputs, 0, Number.MAX_SAFE_INTEGER, 'output count');
  integer(s.dice, 0, Number.MAX_SAFE_INTEGER, 'dice count');
  const rot = (n,k) => (n << k) | (n >>> (32-k));
  function next() {
    let [a,b,c,d] = s.words;
    const e = (a - rot(b,27)) >>> 0;
    a = (b ^ rot(c,17)) >>> 0; b = (c+d) >>> 0;
    c = (d+e) >>> 0; d = (e+a) >>> 0;
    integer(s.outputs+1,0,Number.MAX_SAFE_INTEGER,'output count');
    s.words = [a,b,c,d]; s.outputs++;
    return d;
  }
  if (!saved) { for (let i=0;i<20;i++) next(); s.outputs=0; }
  function die() { integer(s.dice+1,0,Number.MAX_SAFE_INTEGER,'dice count');s.dice++; return next() >>> 23; }
  const tables = new Map();
  function count(n,t) {
    integer(n,0,Number.MAX_SAFE_INTEGER,'dice'); integer(t,0,512,'threshold');
    // Bounded alias cache is an optimization, never a support limit. Large batches
    // retain the faithful per-die fallback; no count replaces a sequential transition.
    if (n < cutoff || n > 128 || (!tables.has(n+':'+t) && tables.size >= 64)) {
      let result=0; for (let i=0;i<n;i++) result += die()<t; return result;
    }
    integer(s.dice+n,0,Number.MAX_SAFE_INTEGER,'dice count');s.dice += n;
    if (!n || !t) return 0;
    if (t===512) return n;
    const key=n+':'+t;
    let table=tables.get(key);
    if (!table) {
      const p=t/512,q=1-p,prob=new Float64Array(n+1),alias=new Uint32Array(n+1);
      prob[0]=1;
      for(let i=1;i<=n;i++) {
        prob[i]=prob[i-1]*p;
        for(let k=i-1;k>0;k--) prob[k]=prob[k]*q+prob[k-1]*p;
        prob[0]*=q;
      }
      const total=prob.reduce((a,b)=>a+b,0),small=[],large=[];
      for(let i=0;i<=n;i++) { prob[i]*=(n+1)/total; (prob[i]<1?small:large).push(i); }
      while(small.length && large.length) {
        const a=small.pop(),b=large.pop(); alias[a]=b; prob[b]-=1-prob[a];
        (prob[b]<1?small:large).push(b);
      }
      for(const i of [...small,...large]) {prob[i]=1;alias[i]=i;}
      table={prob,alias}; tables.set(key,table);
    }
    const u=((next()>>>5)*67108864+(next()>>>6))/9007199254740992;
    const x=u*(n+1),column=Math.floor(x);
    return x-column<table.prob[column]?column:table.alias[column];
  }
  // Table order affects fallback selection, hence belongs to the checkpoint too.
  if (saved?.tables) for (const [key,value] of saved.tables) tables.set(key,value);
  return {die,count,snapshot:()=>({...clone(s),tables:clone([...tables])})};
}

function createPreparation() {
  const realm=require('./calculator_sources').loadPresetContext();
  const runtime=vm.runInContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,dosClickContext,dosClickIsRanged,mom131CellState,resolveCombat})',realm);
  function prepareCards(card) {
    if (card.globals.version !== 'mom_1.31') throw new Error('Sampler requires MoM 1.31');
    const prepared=runtime.portPrepareCards(card.a,card.b,card.globals);
    const click=runtime.portResolvePrepared(prepared);
    const id=crypto.createHash('sha256').update(JSON.stringify(card)).digest('hex');
    if (!click.supported) return {abi:ABI,id,card,prepared,click,supported:false,unsupported:click.unsupported};
    const ranged=runtime.dosClickIsRanged(click.a);
    return {abi:ABI,id,card,prepared,click,supported:true,ranged,
      context:runtime.dosClickContext(click.a,click.b,ranged,false),
      initial:[click.a,click.b].map(u=>runtime.mom131CellState(u.dos.record,[0,0,0],u.dos.healingSource))};
  }
  return {runtime,prepareCards,preparePreset(preset) {
    return prepareCards(runtime.presetToCardState('sampler-study',preset,{version:'mom_1.31',origin:'authored'}));
  }};
}

// kernel.sampleOne(input, random) executes one COMPLETE click, returning {damage:[A,B]}.
// No phase state crosses a chunk boundary. Kernels own native state, pending categories,
// sequential draws and optional diagnostic traces; this layer owns only the sample budget.
function createSession(input,kernel,{samples,seed=1,cutoff=8,checkpoint}={}) {
  if (input.abi!==ABI || !input.supported) throw new Error('Unsupported sampler input');
  if (!kernel || typeof kernel.id!=='string' || typeof kernel.sampleOne!=='function') throw new Error('Missing sampler kernel');
  integer(samples,1,Number.MAX_SAFE_INTEGER,'fixed sample count');
  const identity={abi:ABI,input:input.id,kernel:kernel.id,samples,seed,cutoff};
  if (checkpoint && JSON.stringify(checkpoint.identity)!==JSON.stringify(identity)) throw new Error('Checkpoint identity mismatch');
  let state=checkpoint?clone(checkpoint.state):{completed:0,sum:['0','0'],squares:['0','0'],product:'0',histograms:[{},{}]};
  const random=createRandom(seed,checkpoint?.random,cutoff);
  return {advance(budget) {
    integer(budget,1,Number.MAX_SAFE_INTEGER,'chunk size');
    const end=Math.min(samples,state.completed+budget);
    for (;state.completed<end;state.completed++) {
      const out=kernel.sampleOne(input,random),d=out.damage;
      if (!Array.isArray(d) || d.length!==2) throw new Error('Kernel must return paired damage');
      for(let i=0;i<2;i++) {
        integer(d[i],0,Number.MAX_SAFE_INTEGER,'sample damage');
        state.sum[i]=(BigInt(state.sum[i])+BigInt(d[i])).toString();
        state.squares[i]=(BigInt(state.squares[i])+BigInt(d[i])*BigInt(d[i])).toString();
        state.histograms[i][d[i]]=(state.histograms[i][d[i]]||0)+1;
      }
      state.product=(BigInt(state.product)+BigInt(d[0])*BigInt(d[1])).toString();
    }
    return this.snapshot();
  },snapshot:()=>({identity:clone(identity),state:clone(state),random:random.snapshot()})};
}
module.exports={ABI,createRandom,createPreparation,createSession};
