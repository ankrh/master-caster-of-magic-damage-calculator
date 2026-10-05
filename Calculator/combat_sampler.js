// Matrix sampling of complete native clicks. The C kernel is native/sampler.c, built by tools/build_native.js.
function prepareCombatSample(click, card, runtime = {dosClickIsRanged, dosClickContext, dosHitChance, dosBlockChance, dosTouchParams}) {
  if (!click.supported) throw new Error(JSON.stringify(click.unsupported));
  const ranged = runtime.dosClickIsRanged(click.a);
  const d = runtime.dosClickContext(click.a, click.b, ranged, false);
  const sides = [click.a, click.b].map(unit => {
    const r = unit.dos.record, baseHP = r.hits - r.Extra_Hits;
    if (!Number.isSafeInteger(baseHP) || !Number.isInteger(unit.figs) || unit.figs<-128 || unit.figs>127)
      throw new Error('Sampler requires integer HP and native signed-byte maximum figures');
    const initial = Float64Array.from([...r.damage,r.Cur_Figures,r.front_figure_damage,r.Extra_Hits,0,0,0]);
    return {initial,baseHP,maxFigures:unit.figs,cap:Math.max(0,unit.figs * unit.hp - unit.dmg),
      totalHP:unit.figs * unit.hp,healingSource:unit.dos.healingSource};
  });
  const plan = (strength,hit,defense,block,invulnerability,blur,touch,haste,reread) =>
    ({strength,hit,defense,block,invulnerability,blur,touch,haste,reread});
  const melee = plan(d.a.atk,d.a.toHitMelee,d.bDefVsA,d.bToBlockVsAMelee,d.bInvulnBonus,d.bBlurChance,d.aTouchMelee,d.aHaste,true);
  const counter = plan(d.bBlackSleep ? 0 : d.b.atk,d.b.toHitMelee,d.aDefVsB,d.aToBlockVsBMelee,d.aInvulnBonus,d.aBlurChance,d.bTouchMelee,d.bHaste,false);
  const thrown = d.a.thrownType !== 'none' && d.a.rtb > 0
    ? plan(d.a.rtb,d.a.toHitRtb,d.bDefVsAShared,d.bToBlockVsAShared,d.bInvulnBonus,d.bBlurChance,d.aTouchShared,d.aHaste,false) : null;
  const area = spell => {
    if (!spell || spell.exit) return null;
    if (!spell.area) throw new Error('Sampler requires the native Area spell arm');
    return {strength:spell.attack_strength,hit:runtime.dosHitChance(0),
      defense:Math.max(0,spell.defense),block:runtime.dosBlockChance(spell.to_block),
      automatic:!!spell.automatic,invulnerability:spell.invulnerability?2:0};
  };
  // BU_AttackTarget ranged arm returns before gaze/wall/melee (131:0x99329..0x9946E).
  // The published repeat already includes its native mana/ammunition and Caster gate.
  const volley = ranged ? plan(d.a.rtb,d.a.toHitRtb,d.bDefVsAShared,d.bToBlockVsAShared,
    d.bInvulnBonus,d.bBlurChance,d.aTouchShared,
    d.aHasteRangedRepeat && d.a.rtb>0,false) : null;
  if(volley) volley.area=area(d.aImm.ranged);
  melee.area=area(d.aImm.melee); counter.area=area(d.bBlackSleep?null:d.bImm.melee);
  if(thrown) thrown.area=area(d.aImm.thrown);
  const gaze = (call,unit,kill,defense,block,inv,blur,spell,sleep) => {
    if(sleep || !call || !(kill.stoningActive || kill.deathActive
        || unit.effectiveGazeRanged>0 || unit.effectiveDoomGaze>0)) return null;
    const p=plan(unit.effectiveDoomGaze || unit.effectiveGazeRanged || 0,
      unit.toHitRtb,defense,block,inv,blur,runtime.dosTouchParams(call,false),false,false);
    p.area=area(spell); p.gazeStone=kill.stoningFail; p.gazeDeath=kill.deathFail;
    return p;
  };
  const aGaze=gaze(d.aGaze,d.a,d.aGazeKill,d.bDefVsAShared,d.bToBlockVsAShared,
    d.bInvulnBonus,d.bBlurChance,d.aImm.gaze,d.aBlackSleep);
  const bGaze=gaze(d.bGaze,d.b,d.bGazeKill,d.aDefVsBShared,d.aToBlockVsBShared,
    d.aInvulnBonus,d.aBlurChance,d.bImm.gaze,d.bBlackSleep);
  const wall=area(d.wallOfFire);
  for (const p of [melee,counter,thrown,aGaze,bGaze,volley].filter(Boolean)) {
    for (const probability of [p.hit,p.block,p.blur,p.touch.poisonFail,p.touch.stoningFail,
      p.touch.deathTouchFail,p.touch.dispelEvilFail,p.touch.destructionFail]) {
      if (!(probability >= 0 && probability <= 1 && Number.isInteger(probability * 512)))
        throw new Error('Non-native probability: ' + probability);
    }
  }
  return {click,card,sides,ranged,volley,refusal:d.refusal || null,melee,counter,thrown,aGaze,bGaze,wall,firstStrike:d.hasFirstStrike,
    fear:d.aFear ? d.bPFear : 0,refused:!!d.refusal || d.aBlackSleep};
}

function packCombatSample(prepared) {
  const values=[];
  // ABI order follows the C Side and Plan declarations; input_bytes checks the total size.
  for (const side of prepared.sides) {
    values.push(...side.initial,side.baseHP,side.maxFigures,side.cap);
  }
  const area=p=>p?[p.strength,p.hit*512,p.defense,p.block*512,+p.automatic,p.invulnerability,1]:new Array(7).fill(0);
  for (const p of [prepared.melee,prepared.counter,prepared.thrown,prepared.aGaze,prepared.bGaze,prepared.volley]) {
    if (!p) { values.push(...new Array(30).fill(0)); continue; }
    const t=p.touch;
    if(![0,1,2].includes(t.conventionalKind) || ![0,1,2].includes(t.poisonKind))
      throw Error('Invalid native damage category');
    const row=[p.strength,p.hit*512,p.defense,p.block*512,p.invulnerability,p.blur*512,
      +t.automatic,t.conventionalKind,t.poisonKind,t.poisonStr,t.poisonFail*512,
      t.stoningFail*512,t.dispelEvilFail*512,t.deathTouchFail*512,t.destructionFail*512,
      +(t.lifeStealMod!=null),t.lifeStealRes??0,t.lifeStealMod??0,+p.haste,+p.reread,+t.iterates,...area(p.area),(p.gazeStone||0)*512,(p.gazeDeath||0)*512];
    values.push(...row);
  }
  values.push(...area(prepared.wall),+!!prepared.thrown,+!!prepared.firstStrike,prepared.fear*512,+!!prepared.refused,+!!prepared.aGaze,+!!prepared.bGaze,+!!prepared.ranged);
  if (values.some(n=>!Number.isSafeInteger(n))) throw new Error('Wasm inputs must be safe whole numbers');
  return BigInt64Array.from(values,BigInt);
}

function createCombatSampler(bytes) {
  const wasm = new WebAssembly.Instance(new WebAssembly.Module(bytes), {}).exports;
  let tableInput = null, tableEpoch = null;
  function sample(prepared,{samples=100000,seed=1,histograms=false,retain=false,rngState,traces=0}={}) {
    const callStart=performance.now();
    if (!Number.isSafeInteger(samples) || samples<1 || samples>0x7FFFFFFF) throw new Error('Invalid Wasm sample count');
    if (!Number.isInteger(seed) || seed<0 || seed>0xFFFFFFFF) throw new Error('Invalid seed');
    if(!Number.isInteger(traces)||traces<0||traces>samples)throw Error('Invalid trace sample count');
    const input=packCombatSample(prepared);
    if (input.byteLength!==wasm.input_bytes()) throw new Error('C/JS input ABI mismatch');
    const heap=Number(wasm.__heap_base.value);
    const binCount=histograms?prepared.sides[0].cap+prepared.sides[1].cap+2:0;
    const histogramPtr=histograms?heap:0, rawStart=Math.ceil((heap+binCount*4)/8)*8, rawPtr=retain?rawStart:0;
    const tracePtr=rawStart+(retain?samples*26*8:0);
    const [aFigures,bFigures]=prepared.sides.map(s=>Math.max(0,s.maxFigures));
    const steals=p=>p?.touch.lifeStealMod!=null;
    const traceRows=32+(steals(prepared.thrown)?2*aFigures:0)+(steals(prepared.aGaze)?aFigures:0)
      +(steals(prepared.bGaze)?bFigures:0)+(steals(prepared.counter)?2*bFigures:0)
      +(steals(prepared.melee)?(prepared.firstStrike?65534+aFigures:2*aFigures):0)
      +(steals(prepared.volley)?2*aFigures:0);
    const traceCapacity=traces*traceRows;
    const end=tracePtr+traceCapacity*16*8;
    if (!Number.isSafeInteger(end) || end>0x100000000) throw new Error('Requested output exceeds the Wasm32 address space; use a bounded session');
    if (end>wasm.memory.buffer.byteLength) wasm.memory.grow(Math.ceil((end-wasm.memory.buffer.byteLength)/65536));
    new BigInt64Array(wasm.memory.buffer,wasm.input_ptr(),input.length).set(input);
    if (histograms) new Uint32Array(wasm.memory.buffer,histogramPtr,binCount).fill(0);
    const prepareStart=performance.now();
    if(wasm.prepare_binomial) {
      const epoch=wasm.bin_epoch();
      if(epoch!==tableEpoch || !tableInput || !input.every((n,i)=>n===tableInput[i])) {
        wasm.prepare_binomial();tableInput=input;tableEpoch=wasm.bin_epoch();
      }
    }
    const distributionPreparationMs=performance.now()-prepareStart;
    const start=performance.now();
    wasm.trace_configure(tracePtr,traceCapacity,traces);
    if(rngState) {
      if(rngState.length!==wasm.rng_bytes())throw new Error('RNG checkpoint ABI mismatch');
      new Uint8Array(wasm.memory.buffer,wasm.rng_ptr(),rngState.length).set(rngState);
      wasm.run_chunk(samples,histogramPtr,rawPtr);
    } else wasm.run(samples,seed,histogramPtr,rawPtr);
    const elapsedMs=performance.now()-start;
    const r=new Float64Array(wasm.memory.buffer,wasm.result_ptr(),12);
    const stats=[0,1].map(i=>({mean:r[i]/samples,
      variance:samples>1?Math.max(0,(r[2+i]-r[i]*r[i]/samples)/(samples-1)):null}));
    let totals,raw,diagnostics;
    if (histograms) {
      const bins=new Uint32Array(wasm.memory.buffer,histogramPtr,binCount), split=prepared.sides[0].cap+1;
      totals=[bins.subarray(0,split),bins.subarray(split)].map(hist=>Object.fromEntries(
        Array.from(hist,(n,i)=>[i,n/samples]).filter(([,p])=>p)));
    }
    if (retain) {
      const data=new Float64Array(wasm.memory.buffer,rawPtr,samples*26);
      raw=[new Float64Array(samples),new Float64Array(samples)];
      diagnostics=data.slice();
      if(!diagnostics.every(Number.isSafeInteger))throw Error('Wasm diagnostic integer is outside the safe Number range');
      for (let i=0;i<samples;i++) { raw[0][i]=data[26*i]; raw[1][i]=data[26*i+1]; }
    }
    const traceData=Array.from(new Float64Array(wasm.memory.buffer,tracePtr,wasm.trace_count()*16));
    if(!traceData.every(Number.isSafeInteger))throw Error('Wasm trace integer is outside the safe Number range');
    const output={refusal:prepared.refusal,samples,seed,elapsedMs,distributionPreparationMs,samplesPerSecond:samples*1000/elapsedMs,
      rngState:Array.from(new Uint8Array(wasm.memory.buffer,wasm.rng_ptr(),wasm.rng_bytes())),
      traces:traceData,
      diagnostics,moments:Array.from(r),randomWords:r[11],
      logicalDice:((BigInt(wasm.draws_high()>>>0)<<32n)+BigInt(wasm.draws_low()>>>0)).toString(),stats,totalHP:prepared.sides.map(s=>s.totalHP),
      covariance:samples>1?(r[4]-r[0]*r[1]/samples)/(samples-1):null,
      destructionProbability:[r[5]/samples,r[6]/samples],meanHealing:[r[7]/samples,r[8]/samples],
      meanRawDrain:[r[9]/samples,r[10]/samples],...(totals?{totals}:{}),...(raw?{raw}:{})};
    output.callMs=performance.now()-callStart;return output;
  }
  return {sample, wasm};
}

let matrixCombatSampler = null;
// Optional speed/accuracy tradeoff measured 2026-10-04: 10,000 samples with a 5 ms
// exact deadline averaged 10.57 s for the full MoM 1.31 melee matrix, 16.00 s with
// Haste on both sides (six workers); 100,000 / 60 ms averaged 12.51 / 21.12 s.
// The 5-7 ms optimum was shallow. The smaller budget has sqrt(10) times the
// sampling standard error; the shorter deadline samples more cells. Keep 100,000 as the
// chosen default; reconsider the deadline alongside any future budget change.
function sampleCombatMeans(a, b, seed, samples = 100000, prepared) {
  if (!Number.isInteger(samples) || samples < 1 || samples > 0x7fffffff) throw new Error('Invalid sample budget');
  if (!matrixCombatSampler) {
    const bytes = Uint8Array.from(atob(COMBAT_SAMPLER_BASE64), c => c.charCodeAt(0));
    matrixCombatSampler = createCombatSampler(bytes);
  }
  const input = prepared || prepareCombatSample({supported:true, a, b});
  if (seed === undefined) {
    seed = 2166136261;
    for (const byte of new Uint8Array(packCombatSample(input).buffer)) seed = Math.imul(seed ^ byte, 16777619) >>> 0;
  }
  let rngState, sumA = 0n, sumB = 0n;
  for (let done = 0; done < samples;) {
    const count = Math.min(4096, samples - done);
    const retain = input.sides.some(s => !Number.isSafeInteger(s.cap * s.cap * count));
    const r = matrixCombatSampler.sample(input, {samples:count, seed, rngState, retain});
    if (retain) {
      for (let i = 0; i < count; i++) {
        sumA += BigInt(r.diagnostics[i*26]); sumB += BigInt(r.diagnostics[i*26+1]);
      }
    } else { sumA += BigInt(r.moments[0]); sumB += BigInt(r.moments[1]); }
    rngState = r.rngState; done += count;
  }
  return {meanDmgToA:Number(sumA)/samples, meanDmgToB:Number(sumB)/samples,
    aRemHP:input.sides[0].cap, bRemHP:input.sides[1].cap, sampled:true, samples, seed};
}
