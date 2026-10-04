// INSTRUMENT: JS/WASM native-cell primitive parity; read by F629 WASM port maintainers.
'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm');
const {spawnSync}=require('child_process');
require('./calculator_sources').loadPresetSourcesIntoRealm();
const js=vm.runInThisContext('({PRESETS,mom131CellState,mom131CellStateKey,mom131CellApplied,mom131CellRemainingHp,mom131FirstStrikeFigures,applyOutcomeDamageToState,applyOutcomeDamageToRecord,combatHealStateFromUnit,healingStateAlive,healingStateRemainingHp,buildThrownPhase,buildMeleePhase,buildCounterPhase,buildFirstStrikeComputes,projectPhaseOutcomes,outcomePaths,solveCompactFrontier,presetToCardState,portPrepareCards,portResolvePrepared,compileCompactFrontierPlan,dosLifeStealTransition,calcTotalDamageDist,calcUnfearedDist,dosSpellDamageDist,dosHitChance,dosBlockChance,gazeTouchParams})');
const compiler=process.env.WASM_CC;
if(!compiler)throw Error('Set WASM_CC to a Zig or Clang compiler with wasm32 support');
const output=path.join(os.tmpdir(),'matrix-wasm-frontier-state.wasm');
const zig=/^zig(?:\.exe)?$/i.test(path.basename(compiler));
const build=spawnSync(compiler,[...(zig?['cc']:[]),'-target','wasm32-freestanding',
  '-O3','-nostdlib','-Wl,--no-entry','-Wl,--export-memory',
  path.join(__dirname,'matrix_wasm_frontier_state.c'),'-o',output],
  {encoding:'utf8',windowsHide:true});
if(build.error||build.status!==0)throw Error(build.error?.message||build.stderr);
const bytes=fs.readFileSync(output);
const wasm=new WebAssembly.Instance(new WebAssembly.Module(bytes),
  {env:{frontier_clock_now:()=>performance.now()}}).exports;
const fromArray=v=>js.mom131CellState({damage:v.slice(0,3),front_figure_damage:v[3],
  Cur_Figures:v[4],Extra_Hits:v[5],hits:v[6]},v.slice(7,10),null);
const toArray=s=>[...s.record.damage,s.record.front_figure_damage,s.record.Cur_Figures,
  s.record.Extra_Hits,s.record.hits,...s.pending];
const load=v=>v.forEach((x,i)=>wasm.cell_set(i,BigInt(x)));
const read=()=>Array.from({length:7},(_,i)=>Number(wasm.applied_get(i)));
let cases=0,booked=0,applied=0,first=0;
const compare=(v,kinds)=>{
  const source=fromArray(v);
  load(v);
  if(kinds){
    const [normal,undead,irrecoverable]=kinds;
    const next=js.applyOutcomeDamageToState(source,{damage:normal+undead+irrecoverable,
      normalDamage:normal,undeadDamage:undead,irrecoverableDamage:irrecoverable});
    wasm.cell_book(...kinds.map(BigInt));
    const actual=Array.from({length:10},(_,i)=>Number(wasm.cell_get(i)));
    if(JSON.stringify(actual)!==JSON.stringify(toArray(next)))throw Error('Booking mismatch '+JSON.stringify({v,kinds,actual,expected:toArray(next)}));
    booked++;
    v=actual;
  }
  const state=fromArray(v);
  let expected,code;
  try{expected=js.mom131CellApplied(state);code=0;}
  catch(error){if(!error.combatSupportGap)throw error;code=1;}
  const result=wasm.cell_apply();
  if(result!==code)throw Error('Apply status mismatch '+JSON.stringify({v,result,code}));
  if(!code){const actual=read(),want=[...expected.damage,expected.front_figure_damage,
    expected.Cur_Figures,expected.Extra_Hits,expected.hits];
    if(JSON.stringify(actual)!==JSON.stringify(want))throw Error('Apply record mismatch '+JSON.stringify({v,actual,want}));
    applied++;
  }
  try{expected=js.mom131FirstStrikeFigures(state);code=0;}
  catch(error){if(!error.combatSupportGap)throw error;code=1;}
  const firstResult=wasm.cell_first_figures();
  if(firstResult!==code)throw Error('First Strike status mismatch '+JSON.stringify({v,firstResult,code}));
  if(!code&&Number(wasm.applied_get(4))!==expected)throw Error('First Strike figure mismatch '+JSON.stringify({v,actual:Number(wasm.applied_get(4)),expected}));
  first++; cases++;
};
// Deterministic spread includes signed-word crossings, record category saturation,
// and the deliberate unwrapped HP fields. Values are bounded to native input records.
let seed=0x134579;
const draw=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
for(let i=0;i<2000;i++){
  const v=[draw(201),draw(201),draw(201),draw(400)-100,draw(16),draw(400)-100,
    i%97===0?0:draw(30)+1,...Array.from({length:3},()=>draw(80000)-40000)];
  compare(v,i%3===0?[draw(500)-100,draw(500)-100,draw(500)-100]:null);
}
const flags={stoningTouch:false,deathTouch:false,lifeSteal:true,poison:false,
  holyBonus:false,resistanceToAll:false};
const input={a:{race:'Barbarian',figs:2,atk:2,hp:2,damageTaken:3,
  abilities:{haste:true},dosSpecial:{magnitude:1,flags}},
  b:{race:'Barbarian',figs:2,atk:1,hp:2,damageTaken:3,
    abilities:{haste:true},dosSpecial:{magnitude:1,flags}}};
const card=js.presetToCardState('wasmHealPrimitive',input,{version:'mom_1.31',origin:'authored'});
const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
const heal=[];
const rosterCard=js.presetToCardState('wallOfFireLifeStealHealMoM131',
  structuredClone(js.PRESETS.wallOfFireLifeStealHealMoM131),{version:'mom_1.31',origin:'authored'});
const rosterClick=js.portResolvePrepared(js.portPrepareCards(rosterCard.a,rosterCard.b,rosterCard.globals));
const rosterPlan=js.compileCompactFrontierPlan(rosterClick.a,rosterClick.b,'mom_1.31');
let restoredFigures=0,surplusHits=0,pendingPreserved=0,healedHpCompared=0;
const restoreRecord={...plan.D.a.dos.record,damage:[3,0,0],
  front_figure_damage:1,Cur_Figures:1};
for(const [name,unit,initialRecord] of [
  ['custom-a',plan.D.a,plan.D.a.dos.record],
  ['custom-b',plan.D.b,plan.D.b.dos.record],
  ['custom-restoration',plan.D.a,restoreRecord],
  ['wall-life-steal',rosterPlan.D.a,rosterPlan.D.a.dos.record],
]){
  const source=unit.dos.healingSource;
  let record=initialRecord;
  const maxFigures=source.battle.Max_Figures;
  const baseHits=source.battle.hits-source.battle.Extra_Hits;
  for(let amount=0;amount<=10;amount++){
    const pending=[1,0,0];
    const beforeHp=js.mom131CellRemainingHp(js.mom131CellState(record,pending,null));
    load([...record.damage,record.front_figure_damage,record.Cur_Figures,
      record.Extra_Hits,record.hits,...pending]);
    const code=wasm.cell_heal_direct(BigInt(amount),BigInt(maxFigures),BigInt(baseHits));
    const actual=Array.from({length:7},(_,i)=>Number(wasm.cell_get(i)));
    const full=js.dosLifeStealTransition(source,record,amount);
    const expected=[...full.damage,full.front_figure_damage,full.Cur_Figures,
      full.Extra_Hits,full.hits];
    const match=code===0&&JSON.stringify(actual)===JSON.stringify(expected);
    heal.push({name,amount,code,match,...(!match?{actual,expected}:{})});
    if(!match)throw Error('Native heal mismatch '+JSON.stringify(heal.at(-1)));
    if(full.Cur_Figures>record.Cur_Figures)restoredFigures++;
    if(full.Extra_Hits>record.Extra_Hits)surplusHits++;
    const actualPending=Array.from({length:3},(_,i)=>Number(wasm.cell_get(i+7)));
    if(JSON.stringify(actualPending)!==JSON.stringify(pending))throw Error('Heal moved pending damage');
    pendingPreserved++;
    const expectedHpGain=js.mom131CellRemainingHp(js.mom131CellState(full,pending,null))-beforeHp;
    if(wasm.cell_apply()!==0)throw Error('Healed state failed native apply');
    const wasmHp=Math.max(0,Number(wasm.applied_get(4))*Number(wasm.applied_get(6))-
      Number(wasm.applied_get(3)));
    if(wasmHp-beforeHp!==expectedHpGain)throw Error('Healed HP mismatch');
    healedHpCompared++;
    record=full;
  }
}
console.log(JSON.stringify({compiler,wasmBytes:bytes.length,cases,booked,applied,first,
  healMatches:heal.filter(x=>x.match).length,restoredFigures,surplusHits,
  pendingPreserved,healedHpCompared,frontierBoundaries:frontierChecks(),
  hardOpening:hardOpeningChecks(),nativeAttack:attackChecks(),wallOfFire:wallChecks(),
  firstStrike:firstChecks(),combined:combinedChecks(),lifeSteal:lifeChecks()}));
// Terminal Life Steal runs separately so the other parity probes remain small.
console.log(JSON.stringify({terminalHealing:terminalHealingChecks()}));
console.log(JSON.stringify({firstLife:firstLifeChecks()}));
console.log(JSON.stringify({riders:riderChecks()}));
console.log(JSON.stringify({riderTerminal:riderTerminalChecks()}));
console.log(JSON.stringify({gaze:gazeChecks()}));
console.log(JSON.stringify({signedArea:signedAreaChecks()}));
console.log(JSON.stringify({immolationArea:immolationAreaChecks()}));
console.log(JSON.stringify({firstTouch:firstTouchChecks()}));
console.log(JSON.stringify({integrated:integratedChecks()}));
wasm.frontier_reset();
wasm.frontier_set_deadline(0);
if(!wasm.frontier_deadline_hit_get())throw Error('WASM clock import did not reach deadline');
wasm.frontier_outcome_set(0,0n,0n,0n,1);
if(wasm.frontier_step(1,0,1)!==5)throw Error('WASM phase deadline status mismatch');
wasm.frontier_set_deadline(-1);
console.log(JSON.stringify({nativeDeadlineStatus:5}));
console.log(JSON.stringify({capacity:capacityChecks()}));
console.log(JSON.stringify({zeroHits:zeroHitsChecks()}));

function zeroHitsChecks(){
  const scenarios=[
    {name:'positive pending on living zero-hit record',
      cell:[0,0,0,0,1,0,0,1,0,0],apply:1},
    {name:'no pending on living zero-hit record',
      cell:[0,0,0,0,1,0,0,0,0,0],apply:0},
    {name:'positive pending on inactive zero-hit record',
      cell:[0,0,0,0,0,0,0,1,0,0],apply:0},
  ];
  for(const scenario of scenarios){
    load(scenario.cell);
    const native=wasm.cell_apply();
    let jsStatus=0;
    try{js.mom131CellApplied(fromArray(scenario.cell));}
    catch(error){if(!error.combatSupportGap)throw error;jsStatus=1;}
    if(native!==scenario.apply||jsStatus!==scenario.apply)
      throw Error('Zero-hits apply classification '+scenario.name);
    load(scenario.cell);
    const firstNative=wasm.cell_first_figures();
    let firstJs=0;
    try{js.mom131FirstStrikeFigures(fromArray(scenario.cell));}
    catch(error){if(!error.combatSupportGap)throw error;firstJs=1;}
    if(firstNative!==1||firstJs!==1)
      throw Error('Zero-hits First Strike classification '+scenario.name);
  }
  return scenarios.map(s=>({name:s.name,apply:s.apply,firstStrike:1}));
}

function capacityChecks(){
  for(let side=0;side<2;side++)for(let i=0;i<10;i++)
    wasm.frontier_seed_set(side,i,BigInt(i===4||i===6?1:0));
  wasm.frontier_reset();
  [2147483647,1,0,0,1,0,0,0,0,0].forEach((v,i)=>wasm.frontier_attack_set(i,v));
  const resource=wasm.frontier_step_attack(0,1,0);
  const resourceFlag=wasm.frontier_capacity_error_get();
  if(resource!==1||resourceFlag!==1)
    throw Error('Unallocatable dice storage was not a resource abort');
  wasm.frontier_attack_set(0,-1);
  const descriptor=wasm.frontier_step_attack(0,1,0);
  const descriptorFlag=wasm.frontier_capacity_error_get();
  if(descriptor!==4||descriptorFlag!==0)
    throw Error('Invalid attack descriptor was mislabeled as resource abort');
  wasm.frontier_attack_set(0,65);
  const largeDice=wasm.frontier_step_attack(0,1,0);
  const diceDamage=Number(wasm.frontier_state_get(0,1,7));
  if(largeDice||diceDamage!==65||wasm.frontier_capacity_error_get())
    throw Error('Growing dice storage failed '+JSON.stringify({largeDice,diceDamage}));
  wasm.frontier_reset();
  wasm.frontier_attack_set(8,.25);
  const largeBlur=wasm.frontier_step_attack(0,1,0);
  const blurRows=wasm.frontier_count();
  if(largeBlur||blurRows!==34||wasm.frontier_capacity_error_get())
    throw Error('Growing Blur dice storage failed '+JSON.stringify({largeBlur,blurRows}));
  const blurWanted=js.calcTotalDamageDist(1,65,1,0,0,1,0,.25);
  let blurDifference=0;
  for(let row=0;row<blurRows;row++){
    const damage=Number(wasm.frontier_state_get(row,1,7));
    const mass=wasm.frontier_hist_mass(wasm.frontier_hist_head(row,1));
    blurDifference=Math.max(blurDifference,Math.abs(mass-blurWanted[damage]));
  }
  if(blurDifference>1e-12)throw Error('Wide Blur distribution parity '+blurDifference);
  const scratch=[8193,4097,8193].map((needed,kind)=>{
    const status=wasm.frontier_scratch_reserve(kind,needed);
    const capacity=wasm.frontier_scratch_capacity_get(kind);
    if(status||capacity<needed||wasm.frontier_capacity_error_get())
      throw Error('Scratch growth failed '+JSON.stringify({kind,status,capacity}));
    return capacity;
  });
  if(wasm.frontier_step_attack(0,1,0))
    throw Error('Native phase failed after scratch relocation');
  wasm.frontier_attack_set(8,0);
  wasm.frontier_seed_set(0,4,9n);
  wasm.frontier_reset();
  [64,1,0,0,1,0,1,0,0,0].forEach((v,i)=>wasm.frontier_attack_set(i,v));
  const wide=wasm.frontier_step_attack(0,1,0);
  const wideDamage=Number(wasm.frontier_state_get(0,1,7));
  if(wide!==0||wasm.frontier_count()!==1||wideDamage!==1152)
    throw Error('Growing attack outcome storage failed '+JSON.stringify({wide,wideDamage}));
  wasm.frontier_seed_set(0,4,1n);
  wasm.frontier_reset();
  const growth=[];
  for(let bit=0;bit<16;bit++){
    wasm.frontier_outcome_set(0,0n,0n,0n,.5);
    wasm.frontier_outcome_set(1,BigInt(1<<bit),0n,0n,.5);
    const status=wasm.frontier_step(1,0,2);
    if(status)throw Error('Dynamic frontier growth status '+status+' bit '+bit);
    const rows=wasm.frontier_count();
    if(rows!==1<<(bit+1))throw Error('Dynamic frontier row count '+rows);
    if(bit>=12)growth.push(rows);
  }
  if(wasm.frontier_capacity_error_get()!==0)
    throw Error('Dynamic frontier growth retained a capacity failure');
  const histories=wasm.frontier_hist_count();
  if(histories!==131072)throw Error('Dynamic history count '+histories);
  const allocatedBytes=wasm.memory.buffer.byteLength;
  wasm.frontier_reset();
  wasm.frontier_outcome_set(0,0n,0n,0n,1);
  if(wasm.frontier_step(1,0,1)||wasm.frontier_count()!==1||
    wasm.frontier_hist_count()!==2||wasm.memory.buffer.byteLength!==allocatedBytes)
    throw Error('Frontier arena was not reusable after reset');
  return {resource,resourceFlag,descriptor,descriptorFlag,diceDamage,blurRows,
    blurDifference,scratch,
    wideDamage,growth,histories,
    allocatedBytes};
}

function frontierChecks(){
  let boundaries=0,entries=0,maxDifference=0;
  const key=row=>js.mom131CellStateKey(row.a)+'/'+js.mom131CellStateKey(row.b);
  const merge=(dest,row)=>{
    const k=key(row),old=dest.get(k);
    if(!old){dest.set(k,row);return;}
    for(const side of ['ha','hb'])for(const [d,p] of row[side])
      old[side].set(d,(old[side].get(d)||0)+p);
  };
  for(let scenario=0;scenario<24;scenario++){
    const a=js.mom131CellState({damage:[0,0,0],front_figure_damage:scenario%2,
      Cur_Figures:1+scenario%3,Extra_Hits:0,hits:2+scenario%4},[0,0,0],null);
    const b=js.mom131CellState({damage:[0,0,0],front_figure_damage:0,
      Cur_Figures:1+(scenario+1)%3,Extra_Hits:0,hits:2+(scenario+1)%4},[0,0,0],null);
    for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>wasm.frontier_seed_set(side,i,BigInt(v)));
    wasm.frontier_reset();
    let rows=new Map([[key({a,b}),{a,b,ha:new Map([[0,1]]),hb:new Map([[0,1]])}]]);
    for(let phase=0;phase<3;phase++){
      const target=(scenario+phase)%2,immediate=phase===1&&scenario%2===0;
      const outcomes=[{normalDamage:phase+1,undeadDamage:0,irrecoverableDamage:0,probability:.25},
        {normalDamage:0,undeadDamage:scenario%2,irrecoverableDamage:phase%2,probability:.65},
        {normalDamage:phase+1,undeadDamage:0,irrecoverableDamage:0,probability:.10}];
      outcomes.forEach((out,i)=>wasm.frontier_outcome_set(i,BigInt(out.normalDamage),
        BigInt(out.undeadDamage),BigInt(out.irrecoverableDamage),out.probability));
      const status=wasm.frontier_step(target,Number(immediate),outcomes.length);
      if(status)throw Error('WASM frontier step status '+status);
      const next=new Map();
      for(const row of rows.values())for(const out of outcomes){
        const side=target?'b':'a';
        const before=row[side];
        const damage=out.normalDamage+out.undeadDamage+out.irrecoverableDamage;
        const after=(immediate?js.applyOutcomeDamageToRecord:js.applyOutcomeDamageToState)(
          before,{...out,damage});
        js.mom131CellApplied(after);
        const shift=immediate?damage:after.pending.reduce((s,v)=>s+v,0)-
          before.pending.reduce((s,v)=>s+v,0);
        const branched={...row,[side]:after,ha:new Map(),hb:new Map()};
        for(const hside of ['ha','hb'])for(const [d,p] of row[hside]){
          const value=d+(hside===(target?'hb':'ha')?shift:0);
          branched[hside].set(value,(branched[hside].get(value)||0)+p*out.probability);
        }
        merge(next,branched);
      }
      rows=next;
      const actual=new Map();
      for(let r=0;r<wasm.frontier_count();r++){
        const states=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
          Number(wasm.frontier_state_get(r,side,i)))));
        const row={a:states[0],b:states[1],ha:new Map(),hb:new Map()};
        for(const [side,name] of [[0,'ha'],[1,'hb']])
          for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h))
            row[name].set(Number(wasm.frontier_hist_damage(h)),wasm.frontier_hist_mass(h));
        actual.set(key(row),row);
      }
      if(actual.size!==rows.size)throw Error('WASM frontier state count mismatch');
      for(const [k,expected] of rows){
        const got=actual.get(k);
        if(!got)throw Error('WASM frontier missing native state '+k);
        for(const side of ['ha','hb']){
          if(got[side].size!==expected[side].size)throw Error('WASM frontier history count mismatch');
          for(const [d,p] of expected[side]){
            const diff=Math.abs((got[side].get(d)||0)-p);
            maxDifference=Math.max(maxDifference,diff);
            if(diff>1e-12)throw Error('WASM frontier conditional history mismatch');
            entries++;
          }
        }
      }
      boundaries++;
    }
  }
  return {boundaries,entries,maxDifference};
}

function hardOpeningChecks(){
  const reports=[];
  for(const haste of [false,true]){
    const effect=haste?{abilities:{haste:true}}:{};
    const card=js.presetToCardState('wasmHardOpening',
      {aUnitName:'Chimera',bUnitName:'Gorgons',a:effect,b:effect},
      {version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D;
    const touch=D.aTouchShared;
    if(D.aSharedDoomsB||D.bBlurChance||D.aImm.thrown||
      ['poisonStr','stoningFail','deathTouchFail','dispelEvilFail',
        'destructionFail'].some(field=>touch[field]>0)||touch.lifeStealMod!=null)
      throw Error('Hard opening exceeds numeric conventional-attack ABI');
    const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
    const phase=js.buildThrownPhase(true,{a:D.a,b:D.b,aDoomsB:D.aSharedDoomsB,
      bDefForThrown:D.bDefVsAShared,bToBlockVsAShared:D.bToBlockVsAShared,
      bInvulnBonus:D.bInvulnBonus,bBlurChance:D.bBlurChance,
      aImmSpell:D.aImm.thrown,aTouch:D.aTouchShared,aHaste:D.aHaste});
    const out=phase.compute(js.healingStateAlive(a),js.healingStateAlive(b),
      js.healingStateRemainingHp(b),{sourceState:a,targetState:b});
    const outcomes=[...js.projectPhaseOutcomes(js.outcomePaths(out,a),false)];
    if(outcomes.some(o=>o.state&&o.state!==a))throw Error('Hard opening has a changing source state');
    if(outcomes.length>1024)throw Error('Hard opening exceeds current outcome capacity');
    if(outcomes.some(o=>(o.undeadDamage||0)!==0||(o.irrecoverableDamage||0)!==0))
      throw Error('Hard opening has a non-conventional damage category');
    for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
      wasm.frontier_seed_set(side,i,BigInt(v)));
    wasm.frontier_reset();
    [D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,D.bToBlockVsAShared,D.b.hp,
      D.bInvulnBonus,Number(D.aHaste),0].forEach((value,index)=>
      wasm.frontier_attack_set(index,value));
    const status=wasm.frontier_step_attack(0,1,0);
    if(status)throw Error('Hard opening frontier failed: '+status);
    const expected=js.solveCompactFrontier(plan,{traceStages:true});
    if(expected.tag!=='exact')throw Error('Hard opening JS reference did not complete');
    let stage=expected.stages[0];
    const check=(kind,actual)=>{
      const want=new Map(stage[kind]);
      if(actual.size!==want.size)throw Error('Hard opening '+kind+' size mismatch '+actual.size+'/'+want.size);
      let delta=0;
      for(const [k,p] of want){
        if(!actual.has(k))throw Error('Hard opening '+kind+' missing '+k);
        delta=Math.max(delta,Math.abs(actual.get(k)-p));
      }
      if(delta>1e-12)throw Error('Hard opening '+kind+' mass mismatch '+delta);
      return {entries:want.size,maxDifference:delta};
    };
    const states=new Map(),aHist=new Map(),bHist=new Map();
    for(let r=0;r<wasm.frontier_count();r++){
      const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
        Number(wasm.frontier_state_get(r,side,i)))));
      const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
      for(const [side,hist] of [[0,aHist],[1,bHist]])
        for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
          const mass=wasm.frontier_hist_mass(h);
          const k=identity+'|'+Number(wasm.frontier_hist_damage(h));
          hist.set(k,(hist.get(k)||0)+mass);
          if(side===0)states.set(identity,(states.get(identity)||0)+mass);
        }
    }
    reports.push({haste,outcomes:outcomes.length,states:check('states',states),
      aHist:check('aHist',aHist),bHist:check('bHist',bHist)});
    if(!D.bGazeKill.stoningActive||!D.bGazeKill.stoningReaches||
      D.bGazeKill.deathActive||D.b.effectiveDoomGaze||D.bImm.gaze||D.aBlackSleep)
      throw Error('Gorgons gaze exceeds native single kill-loop ABI '+
        JSON.stringify({kill:D.bGazeKill,ranged:D.b.effectiveGazeRanged,
          doom:D.b.effectiveDoomGaze,imm:D.bImm.gaze}));
    [D.bGazeKill.stoningFail,D.a.hp,2].forEach((value,index)=>
      wasm.frontier_kill_set(index,value));
    [D.b.effectiveGazeRanged,D.b.toHitRtb,D.aDefVsBShared,
      D.aToBlockVsBShared,D.a.hp,D.aInvulnBonus,0,0].forEach((value,index)=>
      wasm.frontier_attack_set(index,value));
    const gazeStatus=wasm.frontier_step_gaze(1,0);
    if(gazeStatus)throw Error('Native Gorgons gaze status '+gazeStatus);
    stage=expected.stages[1];
    const gazeStates=new Map(),gazeA=new Map(),gazeB=new Map();
    for(let r=0;r<wasm.frontier_count();r++){
      const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
        Number(wasm.frontier_state_get(r,side,i)))));
      const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
      for(const [side,hist] of [[0,gazeA],[1,gazeB]])
        for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
          const mass=wasm.frontier_hist_mass(h);
          const k=identity+'|'+Number(wasm.frontier_hist_damage(h));
          hist.set(k,(hist.get(k)||0)+mass);
          if(side===0)gazeStates.set(identity,(gazeStates.get(identity)||0)+mass);
        }
    }
    reports.at(-1).gaze={states:check('states',gazeStates),
      aHist:check('aHist',gazeA),bHist:check('bHist',gazeB)};
    const noTouch=touch=>['poisonStr','stoningFail','deathTouchFail',
      'dispelEvilFail','destructionFail'].every(field=>!(touch[field]>0))&&
      touch.lifeStealMod==null;
    if(D.wallOfFire||D.hasFirstStrike||D.aFear||D.aMeleeDoomsB||D.bMeleeDoomsA||
      D.aBlackSleep||D.bBlackSleep||D.aImm.melee||D.bImm.melee||
      D.aBlurChance||D.bBlurChance||!noTouch(D.aTouchMelee)||
      !noTouch(D.bTouchMelee))
      throw Error('Chimera/Gorgons terminal exceeds no-healing numeric ABI');
    const specs=[
      [D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,D.b.hp,
        D.bInvulnBonus,Number(D.aHaste),0],
      [D.b.atk,D.b.toHitMelee,D.aDefVsB,D.aToBlockVsBMelee,D.a.hp,
        D.aInvulnBonus,Number(D.bHaste),0],
    ];
    specs.forEach((spec,source)=>spec.forEach((value,index)=>
      wasm.frontier_terminal_attack_set(source,index,value)));
    const terminalStatus=wasm.frontier_terminal_means(...plan.caps);
    if(terminalStatus)throw Error('Native terminal status '+terminalStatus);
    const actualMeans=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
    const wantedMeans=[expected.meanDmgToA,expected.meanDmgToB];
    const meanDelta=Math.max(...actualMeans.map((x,i)=>Math.abs(x-wantedMeans[i])));
    if(meanDelta>1e-10)throw Error('Native terminal mean mismatch '+
      JSON.stringify({actualMeans,wantedMeans,meanDelta}));
    reports.at(-1).terminal={actualMeans,wantedMeans,meanDelta};
  }
  return reports;
}

function attackChecks(){
  let boundaries=0,entries=0,maxDifference=0,terminalCases=0,terminalDifference=0;
  const key=(a,b)=>js.mom131CellStateKey(a)+'/'+js.mom131CellStateKey(b);
  const inspect=()=>{
    const got=new Map();
    for(let r=0;r<wasm.frontier_count();r++){
      const [a,b]=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
        Number(wasm.frontier_state_get(r,side,i)))));
      const row={a,b,h:[new Map(),new Map()]};
      for(let side=0;side<2;side++)
        for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h))
          row.h[side].set(Number(wasm.frontier_hist_damage(h)),wasm.frontier_hist_mass(h));
      got.set(key(a,b),row);
    }
    return got;
  };
  for(let scenario=0;scenario<8;scenario++){
    const mk=(side)=>js.mom131CellState({damage:[0,0,0],front_figure_damage:0,
      Cur_Figures:1+(scenario+side)%2,Extra_Hits:0,hits:2+(scenario+side)%2},
      [side===0&&scenario%3===0?1:0,0,0],null);
    const a=mk(0),b=mk(1);
    for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
      wasm.frontier_seed_set(side,i,BigInt(v)));
    wasm.frontier_reset();
    let rows=new Map([[key(a,b),{a,b,h:[new Map([[0,1]]),new Map([[0,1]])]}]]);
    for(let phase=0;phase<2;phase++){
      const source=phase,target=1-source;
      const spec=[1+scenario%2,scenario%2?.75:.5,1+phase,.5,2+target,
        scenario%4===0?1:0,Number((scenario+phase)%3===0),scenario%3===1?1:0];
      spec.forEach((value,index)=>wasm.frontier_attack_set(index,value));
      const status=wasm.frontier_step_attack(source,target,0);
      if(status)throw Error('Generated native attack status '+status+' scenario '+scenario);
      const next=new Map();
      for(const row of rows.values()){
        const src=source?row.b:row.a,dst=target?row.b:row.a;
        const figures=js.mom131CellApplied(src).Cur_Figures;
        const dist=js.calcTotalDamageDist(figures*(spec[6]+1),
          spec[0],spec[1],spec[2],spec[3],spec[4],spec[5],0);
        for(let d=0;d<dist.length;d++){
          const p=dist[d];if(p<=0)continue;
          const outcome={damage:d,normalDamage:spec[7]===0?d:0,
            undeadDamage:spec[7]===1?d:0,irrecoverableDamage:0};
          const after=js.applyOutcomeDamageToState(dst,outcome);
          js.mom131CellApplied(after);
          const pair=target?{a:row.a,b:after}:{a:after,b:row.b};
          const identity=key(pair.a,pair.b);
          let merged=next.get(identity);
          if(!merged){merged={...pair,h:[new Map(),new Map()]};next.set(identity,merged);}
          const shift=after.pending.reduce((sum,x)=>sum+x,0)-
            dst.pending.reduce((sum,x)=>sum+x,0);
          for(let side=0;side<2;side++)for(const [damage,mass] of row.h[side]){
            const value=damage+(side===target?shift:0);
            merged.h[side].set(value,(merged.h[side].get(value)||0)+mass*p);
          }
        }
      }
      rows=next;
      const got=inspect();
      if(got.size!==rows.size)throw Error('Generated attack state count mismatch '+JSON.stringify({scenario,phase,got:got.size,want:rows.size}));
      for(const [identity,want] of rows){
        const actual=got.get(identity);
        if(!actual)throw Error('Generated attack state missing '+identity);
        for(let side=0;side<2;side++){
          if(actual.h[side].size!==want.h[side].size)
            throw Error('Generated attack history count mismatch');
          for(const [damage,mass] of want.h[side]){
            const delta=Math.abs((actual.h[side].get(damage)||0)-mass);
            maxDifference=Math.max(maxDifference,delta);
            if(delta>1e-12)throw Error('Generated attack history mass mismatch '+delta);
            entries++;
          }
        }
      }
      boundaries++;
    }
    const terminalSpecs=[
      [1+scenario%2,.5,1,.5,3,0,scenario%2,0],
      [2,.75,2,.5,2,scenario%3===0?1:0,(scenario+1)%2,1],
    ];
    terminalSpecs.forEach((spec,source)=>spec.forEach((value,index)=>
      wasm.frontier_terminal_attack_set(source,index,value)));
    const caps=[12,13];
    const status=wasm.frontier_terminal_means(...caps);
    if(status)throw Error('Generated terminal status '+status);
    const actual=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
    const expected=[0,0];
    for(const row of rows.values())for(let source=0;source<2;source++){
      const target=1-source,spec=terminalSpecs[source];
      const figures=js.mom131CellApplied(source?row.b:row.a).Cur_Figures;
      const dst=target?row.b:row.a;
      const dist=js.calcTotalDamageDist(figures*(spec[6]+1),spec[0],
        spec[1],spec[2],spec[3],spec[4],spec[5],0);
      for(let d=0;d<dist.length;d++)if(dist[d]>0){
        const outcome={damage:d,normalDamage:spec[7]===0?d:0,
          undeadDamage:spec[7]===1?d:0,irrecoverableDamage:0};
        const after=js.applyOutcomeDamageToState(dst,outcome);
        js.mom131CellApplied(after);
        const shift=after.pending.reduce((sum,x)=>sum+x,0)-
          dst.pending.reduce((sum,x)=>sum+x,0);
        for(const [damage,mass] of row.h[target])
          expected[target]+=mass*dist[d]*Math.min(caps[target],Math.max(0,damage+shift));
      }
    }
    const delta=Math.max(...actual.map((value,side)=>Math.abs(value-expected[side])));
    terminalDifference=Math.max(terminalDifference,delta);
    if(delta>1e-10)throw Error('Generated terminal mean mismatch '+
      JSON.stringify({scenario,actual,expected,delta}));
    terminalCases++;
  }
  return {boundaries,entries,maxDifference,terminalCases,terminalDifference};
}

function wallChecks(){
  const reports=[];
  for(const name of ['wallOfFireBasic','wallOfFireMultiFig',
    'wallOfFireLifeStealHealMoM131']){
    const card=js.presetToCardState(name,structuredClone(js.PRESETS[name]),
      {version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D,spell=D.wallOfFire;
    if(!spell||!spell.area)throw Error(name+' lacks an Area Wall of Fire call');
    const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
    for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
      wasm.frontier_seed_set(side,i,BigInt(v)));
    wasm.frontier_reset();
    [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
      js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
      Number(!!spell.automatic),Number(!!spell.exit)].forEach((value,index)=>
      wasm.frontier_area_set(index,value));
    const status=wasm.frontier_step_area();
    if(status)throw Error(name+' native Area status '+status);
    const expected=js.solveCompactFrontier(plan,{traceStages:true});
    if(expected.tag!=='exact')throw Error(name+' JS exact solver did not complete');
    const stage=expected.stages[0];
    const states=new Map(),hists=[new Map(),new Map()];
    for(let r=0;r<wasm.frontier_count();r++){
      const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
        Number(wasm.frontier_state_get(r,side,i)))));
      const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
      for(let side=0;side<2;side++)
        for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
          const mass=wasm.frontier_hist_mass(h);
          const key=identity+'|'+Number(wasm.frontier_hist_damage(h));
          hists[side].set(key,(hists[side].get(key)||0)+mass);
          if(side===0)states.set(identity,(states.get(identity)||0)+mass);
        }
    }
    const check=(label,actual)=>{
      const want=new Map(stage[label]);
      if(actual.size!==want.size)throw Error(name+' '+label+' size '+actual.size+'/'+want.size);
      let delta=0;
      for(const [key,mass] of want){
        if(!actual.has(key))throw Error(name+' '+label+' missing '+key);
        delta=Math.max(delta,Math.abs(actual.get(key)-mass));
      }
      if(delta>1e-12)throw Error(name+' '+label+' mass mismatch '+delta);
      return {entries:want.size,maxDifference:delta};
    };
    reports.push({name,states:check('states',states),
      aHist:check('aHist',hists[0]),bHist:check('bHist',hists[1])});
    if(name==='wallOfFireLifeStealHealMoM131')
      reports.at(-1).lifeContinuation=namedWallLife(D,plan,a,b,spell,expected);
  }
  return reports;
}

function namedWallLife(D,plan,a,b,spell,expected){
  if(D.b.atk!==0||D.aHaste||D.aTouchMelee.lifeStealMod==null)
    throw Error('Named Wall/Life fixture exceeds current terminal reduction');
  const heal=D.a.dos.healingSource.battle,touch=D.aTouchMelee;
  [heal.Max_Figures,heal.hits-heal.Extra_Hits,
    touch.lifeStealRes+touch.lifeStealMod].forEach((value,index)=>
    wasm.frontier_heal_set(0,index,value));
  [D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,D.b.hp,
    D.bInvulnBonus,0,0].forEach((value,index)=>wasm.frontier_attack_set(index,value));
  const status=wasm.frontier_step_life(0,1);
  if(status)throw Error('Named Wall/Life native continuation status '+status);
  const phase=js.buildMeleePhase({a:D.a,b:D.b,aImmSpell:D.aImm.melee,
    bInvulnBonus:D.bInvulnBonus,aFearForCell:()=>null,
    aDoomsB:D.aMeleeDoomsB,bDefVsA:D.bDefVsA,
    bToBlockVsAMelee:D.bToBlockVsAMelee,aTouch:D.aTouchMelee,
    bBlurChance:D.bBlurChance,aHaste:false});
  const reference={states:new Map(),aHist:new Map(),bHist:new Map()};
  const add=(map,key,mass)=>map.set(key,(map.get(key)||0)+mass);
  const wall=js.dosSpellDamageDist(spell,a);
  for(let burn=0;burn<wall.length;burn++)if(wall[burn]>0){
    const afterA=js.applyOutcomeDamageToRecord(a,{damage:burn,normalDamage:burn,
      undeadDamage:0,irrecoverableDamage:0});
    const out=phase.compute(js.healingStateAlive(afterA),js.healingStateAlive(b),
      js.healingStateRemainingHp(b),{sourceState:afterA,targetState:b});
    for(const outcome of js.projectPhaseOutcomes(js.outcomePaths(out,afterA),false)){
      if(outcome.probability<=0)continue;
      const healedA=outcome.state||afterA;
      const afterB=js.applyOutcomeDamageToState(b,outcome);
      js.mom131CellApplied(afterB);
      const identity=js.mom131CellStateKey(healedA)+'/'+js.mom131CellStateKey(afterB);
      const shift=afterB.pending.reduce((sum,x)=>sum+x,0)-
        b.pending.reduce((sum,x)=>sum+x,0);
      const mass=wall[burn]*outcome.probability;
      add(reference.states,identity,mass);
      add(reference.aHist,identity+'|'+burn,mass);
      add(reference.bHist,identity+'|'+shift,mass);
    }
  }
  const actual={states:new Map(),aHist:new Map(),bHist:new Map()};
  for(let r=0;r<wasm.frontier_count();r++){
    const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
      Number(wasm.frontier_state_get(r,side,i)))));
    const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
    for(const [side,name] of [[0,'aHist'],[1,'bHist']])
      for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
        const mass=wasm.frontier_hist_mass(h);
        add(actual[name],identity+'|'+Number(wasm.frontier_hist_damage(h)),mass);
        if(side===0)add(actual.states,identity,mass);
      }
  }
  let maxDifference=0;
  for(const name of ['states','aHist','bHist']){
    if(actual[name].size!==reference[name].size)
      throw Error('Named Wall/Life '+name+' size '+actual[name].size+'/'+reference[name].size);
    for(const [key,p] of reference[name]){
      if(!actual[name].has(key))throw Error('Named Wall/Life '+name+' missing '+key);
      maxDifference=Math.max(maxDifference,Math.abs(actual[name].get(key)-p));
    }
  }
  if(maxDifference>1e-12)throw Error('Named Wall/Life mass mismatch '+maxDifference);
  const meanStatus=wasm.frontier_direct_means(...plan.caps);
  if(meanStatus)throw Error('Named Wall/Life direct means status '+meanStatus);
  const means=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
  const wanted=[expected.meanDmgToA,expected.meanDmgToB];
  const meanDelta=Math.max(...means.map((value,side)=>Math.abs(value-wanted[side])));
  if(meanDelta>1e-10)throw Error('Named Wall/Life final mean mismatch '+
    JSON.stringify({means,wanted,meanDelta}));
  return {states:reference.states.size,aHist:reference.aHist.size,
    bHist:reference.bHist.size,maxDifference,means,wanted,meanDelta};
}

function firstChecks(){
  const cases=['firstStrikeKillsBeforeCounter','firstStrikeMultiFig',
    'firstStrikeNoKillUnchanged','wasmFirstFearHaste'];
  const reports=[];
  for(const name of cases){
    const input=name==='wasmFirstFearHaste'
      ?{a:{race:'Barbarian',figs:2,atk:2,hp:3,
          abilities:{firstStrike:true,fear:true,haste:true}},
        b:{race:'Barbarian',figs:2,atk:1,hp:3,res:5}}
      :structuredClone(js.PRESETS[name]);
    const card=js.presetToCardState(name,input,{version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D;
    const noTouch=touch=>['poisonStr','stoningFail','deathTouchFail',
      'dispelEvilFail','destructionFail'].every(field=>!(touch[field]>0))&&
      touch.lifeStealMod==null;
    if(!D.hasFirstStrike||D.wallOfFire||D.a.thrownType!=='none'||
      D.aGazeKill.stoningActive||D.bGazeKill.stoningActive||
      D.a.effectiveGazeRanged||D.b.effectiveGazeRanged||
      D.a.effectiveDoomGaze||D.b.effectiveDoomGaze||
      D.aMeleeDoomsB||D.bMeleeDoomsA||D.aBlurChance||D.bBlurChance||
      D.aImm.melee||D.bImm.melee||!noTouch(D.aTouchMelee)||
      !noTouch(D.bTouchMelee))
      throw Error(name+' has unsupported pre-First Strike channel');
    const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
    for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
      wasm.frontier_seed_set(side,i,BigInt(v)));
    wasm.frontier_reset();
    wasm.frontier_fear_set(Number(D.aFear&&D.bPFear>0),D.bPFear);
    const firstSpec=[D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,
      D.b.hp,D.bInvulnBonus,0,0];
    firstSpec.forEach((value,index)=>wasm.frontier_attack_set(index,value));
    const status=wasm.frontier_step_first();
    if(status)throw Error(name+' native First Strike status '+status);
    const expected=js.solveCompactFrontier(plan,{traceStages:true});
    if(expected.tag!=='exact')throw Error(name+' JS exact solver did not complete');
    const figures=Math.max(0,js.mom131FirstStrikeFigures(a));
    const draws=D.aFear&&D.bPFear>0
      ?js.calcUnfearedDist(figures,b.record.Cur_Figures,D.bPFear)
      :Array.from({length:figures+1},(_,k)=>Number(k===figures));
    const reference={states:new Map(),aHist:new Map(),bHist:new Map()};
    for(let k=0;k<draws.length;k++)if(draws[k]>0){
      const dist=js.calcTotalDamageDist(k,D.a.atk,D.a.toHitMelee,
        D.bDefVsA,D.bToBlockVsAMelee,D.b.hp,D.bInvulnBonus,D.bBlurChance);
      for(let d=0;d<dist.length;d++)if(dist[d]>0){
        const after=js.applyOutcomeDamageToState(b,{damage:d,normalDamage:d,
          undeadDamage:0,irrecoverableDamage:0});
        js.mom131CellApplied(after);
        const identity=js.mom131CellStateKey(a)+'/'+js.mom131CellStateKey(after);
        const shift=after.pending.reduce((sum,x)=>sum+x,0)-
          b.pending.reduce((sum,x)=>sum+x,0);
        const mass=draws[k]*dist[d];
        reference.states.set(identity,(reference.states.get(identity)||0)+mass);
        const ka=identity+'|0',kb=identity+'|'+shift;
        reference.aHist.set(ka,(reference.aHist.get(ka)||0)+mass);
        reference.bHist.set(kb,(reference.bHist.get(kb)||0)+mass);
      }
    }
    const states=new Map(),hists=[new Map(),new Map()];
    for(let r=0;r<wasm.frontier_count();r++){
      const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
        Number(wasm.frontier_state_get(r,side,i)))));
      const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
      for(let side=0;side<2;side++)
        for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
          const mass=wasm.frontier_hist_mass(h);
          const key=identity+'|'+Number(wasm.frontier_hist_damage(h));
          hists[side].set(key,(hists[side].get(key)||0)+mass);
          if(side===0)states.set(identity,(states.get(identity)||0)+mass);
        }
    }
    const check=(label,actual)=>{
      const want=reference[label];
      if(actual.size!==want.size)throw Error(name+' '+label+' size '+actual.size+'/'+want.size);
      let delta=0;
      for(const [key,mass] of want){
        if(!actual.has(key))throw Error(name+' '+label+' missing '+key);
        delta=Math.max(delta,Math.abs(actual.get(key)-mass));
      }
      if(delta>1e-12)throw Error(name+' '+label+' mismatch '+delta);
      return {entries:want.size,maxDifference:delta};
    };
    const specs=[firstSpec,
      [D.b.atk,D.b.toHitMelee,D.aDefVsB,D.aToBlockVsBMelee,D.a.hp,
        D.aInvulnBonus,Number(D.bHaste),0]];
    specs.forEach((spec,source)=>spec.forEach((value,index)=>
      wasm.frontier_terminal_attack_set(source,index,value)));
    const terminalStatus=wasm.frontier_terminal_means(...plan.caps,
      D.aHaste?2:1);
    if(terminalStatus)throw Error(name+' native First Strike terminal status '+terminalStatus);
    const means=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
    const wanted=[expected.meanDmgToA,expected.meanDmgToB];
    const meanDelta=Math.max(...means.map((value,side)=>Math.abs(value-wanted[side])));
    if(meanDelta>1e-10)throw Error(name+' native First Strike means mismatch '+
      JSON.stringify({means,wanted,meanDelta}));
    reports.push({name,states:check('states',states),aHist:check('aHist',hists[0]),
      bHist:check('bHist',hists[1]),means,wanted,meanDelta});
  }
  return reports;
}

function combinedChecks(){
  const input={a:{race:'Barbarian',figs:2,atk:2,hp:3,dmg:1,
      abilities:{firstStrike:true,fear:true,haste:true}},
    b:{race:'Barbarian',cityPosition:'wall',figs:2,atk:1,hp:3,res:5},
    wallOfFire:true};
  const card=js.presetToCardState('wasmWallFirstFearHaste',input,
    {version:'mom_1.31',origin:'authored'});
  const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
  const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
  const D=plan.D,spell=D.wallOfFire;
  const noTouch=touch=>['poisonStr','stoningFail','deathTouchFail',
    'dispelEvilFail','destructionFail'].every(field=>!(touch[field]>0))&&
    touch.lifeStealMod==null;
  if(!spell||!D.hasFirstStrike||!D.aFear||!D.aHaste)
    throw Error('Combined Wall/Fear/Haste fixture lost an active feature');
  if(D.a.thrownType!=='none'||D.a.effectiveGazeRanged||D.b.effectiveGazeRanged||
    D.a.effectiveDoomGaze||D.b.effectiveDoomGaze||D.aMeleeDoomsB||
    D.bMeleeDoomsA||D.aImm.melee||D.bImm.melee||!noTouch(D.aTouchMelee)||
    !noTouch(D.bTouchMelee))throw Error('Combined fixture exceeds numeric ABI');
  const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
  for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
    wasm.frontier_seed_set(side,i,BigInt(v)));
  wasm.frontier_reset();
  [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
    js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
    Number(!!spell.automatic),Number(!!spell.exit)].forEach((value,index)=>
    wasm.frontier_area_set(index,value));
  let status=wasm.frontier_step_area();
  if(status)throw Error('Combined native Wall status '+status);
  wasm.frontier_fear_set(1,D.bPFear);
  const firstSpec=[D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,
    D.b.hp,D.bInvulnBonus,0,0];
  firstSpec.forEach((value,index)=>wasm.frontier_attack_set(index,value));
  status=wasm.frontier_step_first();
  if(status)throw Error('Combined native First Strike status '+status);
  const expected=js.solveCompactFrontier(plan,{traceStages:true});
  if(expected.tag!=='exact')throw Error('Combined JS solver failed '+expected.tag);
  const reference={states:new Map(),aHist:new Map(),bHist:new Map()};
  const add=(map,key,value)=>map.set(key,(map.get(key)||0)+value);
  const wall=js.dosSpellDamageDist(spell,a);
  for(let burn=0;burn<wall.length;burn++)if(wall[burn]>0){
    const afterA=js.applyOutcomeDamageToRecord(a,{damage:burn,normalDamage:burn,
      undeadDamage:0,irrecoverableDamage:0});
    js.mom131CellApplied(afterA);
    const figures=Math.max(0,js.mom131FirstStrikeFigures(afterA));
    const draws=js.calcUnfearedDist(figures,b.record.Cur_Figures,D.bPFear);
    for(let k=0;k<draws.length;k++)if(draws[k]>0){
      const strike=js.calcTotalDamageDist(k,D.a.atk,D.a.toHitMelee,
        D.bDefVsA,D.bToBlockVsAMelee,D.b.hp,D.bInvulnBonus,0);
      for(let d=0;d<strike.length;d++)if(strike[d]>0){
        const afterB=js.applyOutcomeDamageToState(b,{damage:d,normalDamage:d,
          undeadDamage:0,irrecoverableDamage:0});
        js.mom131CellApplied(afterB);
        const identity=js.mom131CellStateKey(afterA)+'/'+js.mom131CellStateKey(afterB);
        const shift=afterB.pending.reduce((sum,x)=>sum+x,0)-
          b.pending.reduce((sum,x)=>sum+x,0);
        const mass=wall[burn]*draws[k]*strike[d];
        add(reference.states,identity,mass);
        add(reference.aHist,identity+'|'+burn,mass);
        add(reference.bHist,identity+'|'+shift,mass);
      }
    }
  }
  const actual={states:new Map(),aHist:new Map(),bHist:new Map()};
  for(let r=0;r<wasm.frontier_count();r++){
    const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
      Number(wasm.frontier_state_get(r,side,i)))));
    const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
    for(const [side,name] of [[0,'aHist'],[1,'bHist']])
      for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
        const mass=wasm.frontier_hist_mass(h);
        add(actual[name],identity+'|'+Number(wasm.frontier_hist_damage(h)),mass);
        if(side===0)add(actual.states,identity,mass);
      }
  }
  let maxDifference=0;
  for(const name of ['states','aHist','bHist']){
    if(actual[name].size!==reference[name].size)
      throw Error('Combined '+name+' size mismatch');
    for(const [key,value] of reference[name]){
      if(!actual[name].has(key))throw Error('Combined '+name+' missing '+key);
      maxDifference=Math.max(maxDifference,Math.abs(actual[name].get(key)-value));
    }
  }
  if(maxDifference>1e-12)throw Error('Combined boundary mass mismatch '+maxDifference);
  const specs=[firstSpec,
    [D.b.atk,D.b.toHitMelee,D.aDefVsB,D.aToBlockVsBMelee,D.a.hp,
      D.aInvulnBonus,Number(D.bHaste),0]];
  specs.forEach((spec,source)=>spec.forEach((value,index)=>
    wasm.frontier_terminal_attack_set(source,index,value)));
  status=wasm.frontier_terminal_means(...plan.caps,2);
  if(status)throw Error('Combined native terminal status '+status);
  const means=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
  const wanted=[expected.meanDmgToA,expected.meanDmgToB];
  const meanDelta=Math.max(...means.map((value,side)=>Math.abs(value-wanted[side])));
  if(meanDelta>1e-10)throw Error('Combined native means mismatch '+
    JSON.stringify({means,wanted,meanDelta}));
  return {states:reference.states.size,aHist:reference.aHist.size,
    bHist:reference.bHist.size,maxDifference,means,wanted,meanDelta};
}

function lifeChecks(){
  const reports=[[false,'base'],[true,'base'],[false,'poison'],
    [false,'immolation']].map(([haste,variant])=>lifeCheck(haste,variant));
  wasm.frontier_touch_clear();wasm.frontier_immolation_enable(0);
  return reports;
}
function lifeCheck(haste,variant){
  const flags={stoningTouch:false,deathTouch:false,lifeSteal:true,
    poison:variant==='poison',
    holyBonus:false,resistanceToAll:false};
  const input={a:{race:'Barbarian',figs:2,rtbType:'thrown',rtb:1,
      hp:3,dmg:2,abilities:{haste,immolation:variant==='immolation'},
      dosSpecial:{magnitude:1,flags}},
    b:{race:'Barbarian',figs:2,atk:0,hp:3,res:0}};
  const card=js.presetToCardState('wasmThrownLifeSteal',input,
    {version:'mom_1.31',origin:'authored'});
  const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
  const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
  const D=plan.D,touch=D.aTouchShared;
  if(touch.lifeStealMod==null||D.aSharedDoomsB)
    throw Error('Life Steal fixture exceeds single native phase ABI');
  const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
  for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
    wasm.frontier_seed_set(side,i,BigInt(v)));
  wasm.frontier_reset();
  const source=D.a.dos.healingSource.battle;
  [source.Max_Figures,source.hits-source.Extra_Hits,
    touch.lifeStealRes+touch.lifeStealMod].forEach((value,index)=>
    wasm.frontier_heal_set(0,index,value));
  [D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,D.bToBlockVsAShared,
    D.b.hp,D.bInvulnBonus,Number(D.aHaste),touch.conventionalKind,
    D.bBlurChance].forEach((value,index)=>
    wasm.frontier_attack_set(index,value));
  wasm.frontier_touch_clear();
  [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
    touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
    .forEach((value,index)=>wasm.frontier_touch_set(index,value));
  wasm.frontier_immolation_enable(Number(!!D.aImm.thrown));
  if(D.aImm.thrown){
    const spell=D.aImm.thrown;
    [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
      js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
      Number(!!spell.automatic),Number(!!spell.exit)]
      .forEach((value,index)=>wasm.frontier_area_set(index,value));
  }
  const status=wasm.frontier_step_life(0,1);
  if(status)throw Error('Native Life Steal status '+status);
  const expected=js.solveCompactFrontier(plan,{traceStages:true});
  if(expected.tag!=='exact')throw Error('JS Life Steal exact solver '+expected.tag);
  const stage=expected.stages[0];
  const actual={states:new Map(),aHist:new Map(),bHist:new Map()};
  const add=(map,key,p)=>map.set(key,(map.get(key)||0)+p);
  for(let r=0;r<wasm.frontier_count();r++){
    const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
      Number(wasm.frontier_state_get(r,side,i)))));
    const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
    for(const [side,name] of [[0,'aHist'],[1,'bHist']])
      for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
        const mass=wasm.frontier_hist_mass(h);
        add(actual[name],identity+'|'+Number(wasm.frontier_hist_damage(h)),mass);
        if(side===0)add(actual.states,identity,mass);
      }
  }
  let maxDifference=0;
  for(const name of ['states','aHist','bHist']){
    const want=new Map(stage[name]);
    if(actual[name].size!==want.size)
      throw Error('Life Steal '+name+' size '+actual[name].size+'/'+want.size);
    for(const [key,p] of want){
      if(!actual[name].has(key))throw Error('Life Steal '+name+' missing '+key);
      maxDifference=Math.max(maxDifference,Math.abs(actual[name].get(key)-p));
    }
  }
  if(maxDifference>1e-12)throw Error('Life Steal boundary mass '+maxDifference);
  return {haste,variant,poisonStr:touch.poisonStr,poisonFail:touch.poisonFail,
    immolation:!!D.aImm.thrown,states:actual.states.size,
    aHist:actual.aHist.size,bHist:actual.bHist.size,maxDifference};
}

function terminalHealingChecks(){
  const flags={stoningTouch:false,deathTouch:false,lifeSteal:true,poison:false,
    holyBonus:false,resistanceToAll:false};
  const dual={a:{race:'Barbarian',figs:2,atk:1,hp:2,dmg:2,res:8,
      abilities:{haste:true},dosSpecial:{magnitude:1,flags}},
    b:{race:'Barbarian',figs:2,atk:1,hp:2,dmg:2,res:8,
      abilities:{haste:true},dosSpecial:{magnitude:1,flags}}};
  const mixedFlags={...flags,poison:true};
  const mixed={a:{race:'Barbarian',figs:1,atk:1,hp:3,dmg:1,res:5,
      abilities:{immolation:true},dosSpecial:{magnitude:1,flags:mixedFlags}},
    b:{race:'Barbarian',figs:1,atk:1,hp:3,dmg:1,res:5,
      abilities:{immolation:true},dosSpecial:{magnitude:1,flags:mixedFlags}}};
  const reports=[];
  for(const [name,input] of [
    ['lifeStealHasteRestoresFigureMoM131',
      structuredClone(js.PRESETS.lifeStealHasteRestoresFigureMoM131)],
    ['wasmBilateralHealingHaste',dual],
    ['wasmBilateralHealingPoisonImmolation',mixed],
    ['wasmBilateralHealingPoisonImmolationHaste',{
      a:{...mixed.a,abilities:{...mixed.a.abilities,haste:true}},
      b:{...mixed.b,abilities:{...mixed.b.abilities,haste:true}}}],
  ]){
    const card=js.presetToCardState(name,input,{version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D;
    if(D.wallOfFire||D.hasFirstStrike||D.a.thrownType!=='none'||
      D.a.effectiveGazeRanged||D.b.effectiveGazeRanged||
      D.aMeleeDoomsB||D.bMeleeDoomsA)
      throw Error(name+' exceeds native terminal healing ABI');
    const states=[js.combatHealStateFromUnit(D.a),js.combatHealStateFromUnit(D.b)];
    states.forEach((state,side)=>toArray(state).forEach((value,index)=>
      wasm.frontier_seed_set(side,index,BigInt(value))));
    wasm.frontier_reset();
    wasm.frontier_fear_set(Number(D.aFear&&D.bPFear>0),D.bPFear);
    [D.aTouchMelee,D.bTouchMelee].forEach((touch,side)=>{
      const active=touch.lifeStealMod!=null;
      const source=active?(side?D.b:D.a).dos.healingSource.battle:null;
      [source?.Max_Figures||0,source?source.hits-source.Extra_Hits:0,
        active?touch.lifeStealRes+touch.lifeStealMod:0,Number(active)]
        .forEach((value,index)=>wasm.frontier_heal_set(side,index,value));
      wasm.frontier_terminal_touch_clear(side);
      [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
        touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
        .forEach((value,index)=>
          wasm.frontier_terminal_touch_set(side,index,value));
      const spell=side?D.bImm.melee:D.aImm.melee;
      wasm.frontier_terminal_area_enable(side,Number(!!spell));
      if(spell)
        [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
          js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
          Number(!!spell.automatic),Number(!!spell.exit)]
          .forEach((value,index)=>wasm.frontier_terminal_area_set(side,index,value));
    });
    const specs=[
      [D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,D.b.hp,
        D.bInvulnBonus,Number(D.aHaste),D.aTouchMelee.conventionalKind,
        D.bBlurChance],
      [D.b.atk,D.b.toHitMelee,D.aDefVsB,D.aToBlockVsBMelee,D.a.hp,
        D.aInvulnBonus,Number(D.bHaste),D.bTouchMelee.conventionalKind,
        D.aBlurChance],
    ];
    specs.forEach((spec,side)=>spec.forEach((value,index)=>
      wasm.frontier_terminal_attack_set(side,index,value)));
    const status=wasm.frontier_terminal_heal_means(...plan.caps,0);
    if(status)throw Error(name+' terminal native status '+status);
    const expected=js.solveCompactFrontier(plan);
    if(expected.tag!=='exact')throw Error(name+' JS exact '+expected.tag);
    const means=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
    const wanted=[expected.meanDmgToA,expected.meanDmgToB];
    const delta=Math.max(...means.map((value,side)=>Math.abs(value-wanted[side])));
    if(delta>1e-10)throw Error(name+' terminal means mismatch '+
      JSON.stringify({means,wanted,delta}));
    const report={name,means,wanted,delta};
    if(name==='wasmBilateralHealingHaste'){
      const a=states[0],b=states[1];
      states.forEach((state,side)=>toArray(state).forEach((value,index)=>
        wasm.frontier_seed_set(side,index,BigInt(value))));
      wasm.frontier_reset();
      specs[1].forEach((value,index)=>wasm.frontier_attack_set(index,value));
      const counterStatus=wasm.frontier_step_life(1,0);
      if(counterStatus)throw Error('Bilateral native counter status '+counterStatus);
      const counter=js.buildCounterPhase({a:D.a,b:D.b,bImmSpell:D.bImm.melee,
        aInvulnBonus:D.aInvulnBonus,bFearForCell:()=>null,
        bDoomsA:D.bMeleeDoomsA,bBlackSleep:D.bBlackSleep,
        aDefVsB:D.aDefVsB,aToBlockVsBMelee:D.aToBlockVsBMelee,
        bTouch:D.bTouchMelee,aBlurChance:D.aBlurChance,
        bCounterHaste:D.bHaste});
      const out=counter.compute(js.healingStateAlive(b),js.healingStateAlive(a),
        js.healingStateRemainingHp(a),{sourceState:b,targetState:a});
      const want={states:new Map(),aHist:new Map(),bHist:new Map()};
      const add=(map,key,p)=>map.set(key,(map.get(key)||0)+p);
      for(const outcome of js.projectPhaseOutcomes(js.outcomePaths(out,b),false)){
        if(outcome.probability<=0)continue;
        const healedB=outcome.state||b;
        const afterA=js.applyOutcomeDamageToState(a,outcome);
        js.mom131CellApplied(afterA);
        const identity=js.mom131CellStateKey(afterA)+'/'+js.mom131CellStateKey(healedB);
        const shift=afterA.pending.reduce((sum,x)=>sum+x,0)-
          a.pending.reduce((sum,x)=>sum+x,0);
        add(want.states,identity,outcome.probability);
        add(want.aHist,identity+'|'+shift,outcome.probability);
        add(want.bHist,identity+'|0',outcome.probability);
      }
      const got={states:new Map(),aHist:new Map(),bHist:new Map()};
      for(let r=0;r<wasm.frontier_count();r++){
        const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
          Number(wasm.frontier_state_get(r,side,i)))));
        const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
        for(const [side,label] of [[0,'aHist'],[1,'bHist']])
          for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
            const mass=wasm.frontier_hist_mass(h);
            add(got[label],identity+'|'+Number(wasm.frontier_hist_damage(h)),mass);
            if(side===0)add(got.states,identity,mass);
          }
      }
      let maxDifference=0;
      for(const label of ['states','aHist','bHist']){
        if(got[label].size!==want[label].size)
          throw Error('Bilateral counter '+label+' size '+got[label].size+'/'+want[label].size);
        for(const [key,p] of want[label]){
          if(!got[label].has(key))throw Error('Bilateral counter '+label+' missing '+key);
          maxDifference=Math.max(maxDifference,Math.abs(got[label].get(key)-p));
        }
      }
      if(maxDifference>1e-12)throw Error('Bilateral counter mass '+maxDifference);
      report.counterBoundary={states:want.states.size,aHist:want.aHist.size,
        bHist:want.bHist.size,maxDifference};
    }
    reports.push(report);
  }
  for(let side=0;side<2;side++){
    wasm.frontier_terminal_touch_clear(side);
    wasm.frontier_terminal_area_enable(side,0);
  }
  return reports;
}

function firstLifeChecks(){
  const flags={stoningTouch:false,deathTouch:false,lifeSteal:true,poison:false,
    holyBonus:false,resistanceToAll:false};
  const input={a:{race:'Barbarian',figs:2,atk:1,hp:3,dmg:1,res:5,
      abilities:{firstStrike:true,haste:true,fear:true},
      dosSpecial:{magnitude:1,flags}},
    b:{race:'Barbarian',figs:2,atk:1,hp:3,res:5}};
  const card=js.presetToCardState('wasmFirstLifeFearHaste',input,
    {version:'mom_1.31',origin:'authored'});
  const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
  const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
  const D=plan.D;
  if(!D.hasFirstStrike||!D.aHaste||!D.aFear||
    D.aTouchMelee.lifeStealMod==null||D.bTouchMelee.lifeStealMod!=null)
    throw Error('First/Life/Fear/Haste fixture lost an active feature');
  const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
  for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
    wasm.frontier_seed_set(side,i,BigInt(v)));
  wasm.frontier_reset();
  wasm.frontier_fear_set(1,D.bPFear);
  const heal=D.a.dos.healingSource.battle,touch=D.aTouchMelee;
  [heal.Max_Figures,heal.hits-heal.Extra_Hits,
    touch.lifeStealRes+touch.lifeStealMod,1].forEach((value,index)=>
    wasm.frontier_heal_set(0,index,value));
  wasm.frontier_heal_set(1,3,0);
  const firstSpec=[D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,
    D.b.hp,D.bInvulnBonus,0,0];
  firstSpec.forEach((value,index)=>wasm.frontier_attack_set(index,value));
  const status=wasm.frontier_step_first_life();
  if(status)throw Error('Native First Strike Life Steal status '+status);
  const strike=js.buildFirstStrikeComputes({a:D.a,b:D.b,
    aImmSpell:D.aImm.melee,bInvulnBonus:D.bInvulnBonus,
    aFearForCell:()=>null,aDoomsB:D.aMeleeDoomsB,
    bDefVsA:D.bDefVsA,bToBlockVsAMelee:D.bToBlockVsAMelee,
    aTouch:D.aTouchMelee,bBlurChance:D.bBlurChance}).aStrikeNoFear;
  const figures=Math.max(0,js.mom131FirstStrikeFigures(a));
  const draws=js.calcUnfearedDist(figures,b.record.Cur_Figures,D.bPFear);
  const reference={states:new Map(),aHist:new Map(),bHist:new Map()};
  const add=(map,key,p)=>map.set(key,(map.get(key)||0)+p);
  for(let k=0;k<draws.length;k++)if(draws[k]>0){
    const out=strike(k,js.healingStateAlive(b),js.healingStateRemainingHp(b),
      {sourceState:a,targetState:b});
    for(const outcome of js.projectPhaseOutcomes(js.outcomePaths(out,a),false)){
      if(outcome.probability<=0)continue;
      const healedA=outcome.state||a;
      const afterB=js.applyOutcomeDamageToState(b,outcome);
      js.mom131CellApplied(afterB);
      const identity=js.mom131CellStateKey(healedA)+'/'+js.mom131CellStateKey(afterB);
      const shift=afterB.pending.reduce((sum,x)=>sum+x,0)-
        b.pending.reduce((sum,x)=>sum+x,0);
      const mass=draws[k]*outcome.probability;
      add(reference.states,identity,mass);
      add(reference.aHist,identity+'|0',mass);
      add(reference.bHist,identity+'|'+shift,mass);
    }
  }
  const actual={states:new Map(),aHist:new Map(),bHist:new Map()};
  for(let r=0;r<wasm.frontier_count();r++){
    const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
      Number(wasm.frontier_state_get(r,side,i)))));
    const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
    for(const [side,name] of [[0,'aHist'],[1,'bHist']])
      for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
        const mass=wasm.frontier_hist_mass(h);
        add(actual[name],identity+'|'+Number(wasm.frontier_hist_damage(h)),mass);
        if(side===0)add(actual.states,identity,mass);
      }
  }
  let maxDifference=0;
  for(const name of ['states','aHist','bHist']){
    if(actual[name].size!==reference[name].size)
      throw Error('First/Life '+name+' count mismatch '+
        actual[name].size+'/'+reference[name].size);
    for(const [key,p] of reference[name]){
      if(!actual[name].has(key))throw Error('First/Life '+name+' missing '+key);
      maxDifference=Math.max(maxDifference,Math.abs(actual[name].get(key)-p));
    }
  }
  if(maxDifference>1e-12)throw Error('First/Life boundary delta '+maxDifference);
  const specs=[firstSpec,[D.b.atk,D.b.toHitMelee,D.aDefVsB,
    D.aToBlockVsBMelee,D.a.hp,D.aInvulnBonus,Number(D.bHaste),0]];
  specs.forEach((spec,side)=>spec.forEach((value,index)=>
    wasm.frontier_terminal_attack_set(side,index,value)));
  const terminalStatus=wasm.frontier_terminal_heal_means(...plan.caps,2);
  if(terminalStatus)throw Error('First/Life terminal native status '+terminalStatus);
  const expected=js.solveCompactFrontier(plan);
  if(expected.tag!=='exact')throw Error('First/Life JS exact '+expected.tag);
  const means=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
  const wanted=[expected.meanDmgToA,expected.meanDmgToB];
  const delta=Math.max(...means.map((value,side)=>Math.abs(value-wanted[side])));
  if(delta>1e-10)throw Error('First/Life means '+JSON.stringify({means,wanted,delta}));
  return {states:reference.states.size,aHist:reference.aHist.size,
    bHist:reference.bHist.size,maxDifference,means,wanted,delta};
}

function riderChecks(){
  const flags=key=>({stoningTouch:key==='stoning',deathTouch:key==='death',
    lifeSteal:false,poison:key==='poison',holyBonus:false,resistanceToAll:false});
  const cases=[
    ['poisonThrown',structuredClone(js.PRESETS.poisonThrown)],
    ['blurThrown131',structuredClone(js.PRESETS.blurThrown131)],
    ['blurFireBreath131',structuredClone(js.PRESETS.blurFireBreath131)],
    ['wasmBlurPoisonThrown',{
      ...structuredClone(js.PRESETS.poisonThrown),
      b:{...structuredClone(js.PRESETS.poisonThrown.b),abilities:{blur:true}}}],
    ['immolationWithThrown',structuredClone(js.PRESETS.immolationWithThrown)],
    ['wasmImmolationThrownHaste',{
      ...structuredClone(js.PRESETS.immolationWithThrown),
      a:{...structuredClone(js.PRESETS.immolationWithThrown.a),
        abilities:{...js.PRESETS.immolationWithThrown.a.abilities,haste:true}}}],
    ['wasmPoisonThrownHaste',{
      ...structuredClone(js.PRESETS.poisonThrown),
      a:{...structuredClone(js.PRESETS.poisonThrown.a),abilities:{haste:true}}}],
    ['dispelEvilThrown',structuredClone(js.PRESETS.dispelEvilThrown)],
    ['wasmStoningThrown',{a:{race:'Barbarian',rtbType:'thrown',rtb:1,
      atk:0,dosSpecial:{magnitude:2,flags:flags('stoning')}},
      b:{race:'Barbarian',res:5,hp:5}}],
    ['wasmDeathThrown',{a:{race:'Barbarian',rtbType:'thrown',rtb:1,
      atk:0,dosSpecial:{magnitude:2,flags:flags('death')}},
      b:{race:'Barbarian',res:5,hp:5}}],
    ['wasmDestructionThrown',{a:{race:'Barbarian',rtbType:'thrown',rtb:1,
      atk:0,abilities:{destruction:0}},
      b:{race:'Barbarian',res:5,hp:5}}],
    ['poisonRanged',structuredClone(js.PRESETS.poisonRanged)],
    ['dispelEvilRanged',structuredClone(js.PRESETS.dispelEvilRanged)],
    ['immolationRangedMoM',structuredClone(js.PRESETS.immolationRangedMoM)],
    ['blurRangedMissile131',structuredClone(js.PRESETS.blurRangedMissile131)],
    ['hasteRangedDoubles',structuredClone(js.PRESETS.hasteRangedDoubles)],
    ['hasteMagicRangedDoublesNoCaster',
      structuredClone(js.PRESETS.hasteMagicRangedDoublesNoCaster)],
    ['hasteMagicRangedHeroNoRepeatMoM131',
      structuredClone(js.PRESETS.hasteMagicRangedHeroNoRepeatMoM131)],
    ['doomDamageRanged',structuredClone(js.PRESETS.doomDamageRanged)],
    ['doomDamageThrownAffected',
      structuredClone(js.PRESETS.doomDamageThrownAffected)],
  ];
  const reports=[];
  for(const [name,input] of cases){
    const card=js.presetToCardState(name,input,{version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D,touch=D.aTouchShared;
    if((!plan.ranged&&D.a.thrownType==='none')||touch.lifeStealMod!=null)
      throw Error(name+' exceeds non-healing touch ABI');
    const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
    for(const [side,state] of [[0,a],[1,b]])toArray(state).forEach((v,i)=>
      wasm.frontier_seed_set(side,i,BigInt(v)));
    wasm.frontier_reset();
    [D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,D.bToBlockVsAShared,
      D.b.hp,D.bInvulnBonus,Number(plan.ranged?D.aHasteRangedRepeat:D.aHaste),
      touch.conventionalKind,
      D.bBlurChance,Number(D.aSharedDoomsB)].forEach((value,index)=>
      wasm.frontier_attack_set(index,value));
    wasm.frontier_touch_clear();
    [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
      touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
      .forEach((value,index)=>wasm.frontier_touch_set(index,value));
    const areaSpell=plan.ranged?D.aImm.ranged:D.aImm.thrown;
    wasm.frontier_immolation_enable(Number(!!areaSpell));
    if(areaSpell){
      const spell=areaSpell;
      [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
        js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
        Number(!!spell.automatic),Number(!!spell.exit)]
        .forEach((value,index)=>wasm.frontier_area_set(index,value));
    }
    const status=wasm.frontier_step_touch(0,1);
    if(status)throw Error(name+' native touch status '+status);
    const expected=js.solveCompactFrontier(plan,{traceStages:true});
    if(expected.tag!=='exact')throw Error(name+' JS exact '+expected.tag);
    const stage=expected.stages[0];
    const actual={states:new Map(),aHist:new Map(),bHist:new Map()};
    const add=(map,key,p)=>map.set(key,(map.get(key)||0)+p);
    for(let r=0;r<wasm.frontier_count();r++){
      const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
        Number(wasm.frontier_state_get(r,side,i)))));
      const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
      for(const [side,label] of [[0,'aHist'],[1,'bHist']])
        for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
          const mass=wasm.frontier_hist_mass(h);
          add(actual[label],identity+'|'+Number(wasm.frontier_hist_damage(h)),mass);
          if(side===0)add(actual.states,identity,mass);
        }
    }
    let maxDifference=0;
    for(const label of ['states','aHist','bHist']){
      const want=new Map(stage[label]);
      if(actual[label].size!==want.size)
        throw Error(name+' '+label+' count '+actual[label].size+'/'+want.size);
      for(const [key,p] of want){
        if(!actual[label].has(key))throw Error(name+' '+label+' missing '+key);
        maxDifference=Math.max(maxDifference,Math.abs(actual[label].get(key)-p));
      }
    }
    if(maxDifference>1e-12)throw Error(name+' touch mass mismatch '+maxDifference);
    if(plan.ranged){
      const direct=wasm.frontier_direct_means(...plan.caps);
      if(direct)throw Error(name+' ranged native direct status '+direct);
      const actualMeans=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
      const wantedMeans=[expected.meanDmgToA,expected.meanDmgToB];
      const meanDelta=Math.max(...actualMeans.map((value,side)=>
        Math.abs(value-wantedMeans[side])));
      if(meanDelta>1e-10)throw Error(name+' ranged means '+
        JSON.stringify({actualMeans,wantedMeans,meanDelta}));
    }
    reports.push({name,states:actual.states.size,
      aHist:actual.aHist.size,bHist:actual.bHist.size,maxDifference,
      active:[touch.poisonFail,touch.stoningFail,touch.deathTouchFail,
        touch.dispelEvilFail,touch.destructionFail]});
  }
  return reports;
}

function riderTerminalChecks(){
  const cases=['poisonTouchBasic','poisonPlusMelee','stoningTouchBasic',
    'blurBasicMoM131','immolationMelee','immolationAreaMultiFig',
    'immolationBothSides','blurVsDoom','blackSleepIncomingMelee',
    'deathTouchBasic','dispelEvilBasicDC','dispelEvilUndead'];
  const reports=[];
  for(const name of cases){
    const card=js.presetToCardState(name,structuredClone(js.PRESETS[name]),
      {version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D;
    if(plan.ranged||D.a.thrownType!=='none'||D.wallOfFire||D.hasFirstStrike||
      D.aFear||
      D.aTouchMelee.lifeStealMod!=null||
      D.bTouchMelee.lifeStealMod!=null)
      throw Error(name+' exceeds non-healing terminal touch ABI');
    for(const [side,unit] of [[0,D.a],[1,D.b]]){
      toArray(js.combatHealStateFromUnit(unit)).forEach((v,i)=>
        wasm.frontier_seed_set(side,i,BigInt(v)));
    }
    wasm.frontier_reset();
    wasm.frontier_fear_set(0,0);
    const specs=[
      [D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,D.b.hp,
        D.bInvulnBonus,Number(D.aHaste),D.aTouchMelee.conventionalKind,
        D.bBlurChance,Number(D.aMeleeDoomsB)],
      [D.bBlackSleep?0:D.b.atk,D.b.toHitMelee,D.aDefVsB,D.aToBlockVsBMelee,D.a.hp,
        D.aInvulnBonus,Number(D.bHaste),D.bTouchMelee.conventionalKind,
        D.aBlurChance,Number(D.bMeleeDoomsA)],
    ];
    for(let side=0;side<2;side++){
      specs[side].forEach((value,index)=>
        wasm.frontier_terminal_attack_set(side,index,value));
      wasm.frontier_terminal_touch_clear(side);
      const touch=side?D.bTouchMelee:D.aTouchMelee;
      [touch.poisonStr,touch.poisonFail,touch.poisonKind,
        touch.stoningFail,touch.deathTouchFail,touch.dispelEvilFail,
        touch.destructionFail].forEach((value,index)=>
        wasm.frontier_terminal_touch_set(side,index,value));
      const spell=side?D.bImm.melee:D.aImm.melee;
      wasm.frontier_terminal_area_enable(side,Number(!!spell));
      if(spell)
        [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
          js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
          Number(!!spell.automatic),Number(!!spell.exit)]
          .forEach((value,index)=>
            wasm.frontier_terminal_area_set(side,index,value));
    }
    const status=wasm.frontier_terminal_means(...plan.caps,0);
    if(status)throw Error(name+' native terminal status '+status);
    const expected=js.solveCompactFrontier(plan);
    if(expected.tag!=='exact')throw Error(name+' JS terminal '+expected.tag);
    const actual=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
    const wanted=[expected.meanDmgToA,expected.meanDmgToB];
    const delta=Math.max(...actual.map((value,side)=>Math.abs(value-wanted[side])));
    if(delta>1e-10)throw Error(name+' terminal rider means '+
      JSON.stringify({actual,wanted,delta}));
    reports.push({name,actual,wanted,delta});
  }
  return reports;
}

function gazeChecks(){
  const reports=[];
  const names=['deathGazeBasic','deathGazeMultiFig','doomGazeBasic',
    'doomGazeKill','doomGazeChaosSpawn','doomGazePerAttackerFigureMoM',
    'blackSleepIncomingGazeRanged'];
  const flags={stoningTouch:false,deathTouch:false,lifeSteal:false,poison:true,
    holyBonus:false,resistanceToAll:false};
  const cases=names.map(name=>[name,structuredClone(js.PRESETS[name])]);
  cases.push(['wasmGazePoisonImmolation',{
    a:{race:'Barbarian',rtbType:'gaze_death',rtb:1,hp:6,
      abilities:{immolation:true},dosSpecial:{magnitude:1,flags}},
    b:{race:'Barbarian',figs:2,res:5,hp:5}}]);
  cases.push(['wasmGazeLifePoisonImmolation',{
    a:{race:'Barbarian',rtbType:'gaze_death',rtb:1,hp:3,dmg:1,
      abilities:{immolation:true},
      dosSpecial:{magnitude:1,flags:{...flags,lifeSteal:true}}},
    b:{race:'Barbarian',figs:2,res:5,hp:5}}]);
  for(const [name,input] of cases){
    const card=js.presetToCardState(name,input,
      {version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D;
    const touch=js.gazeTouchParams(D.aGaze,true,D.aBlackSleep,false);
    if(plan.ranged||D.a.thrownType!=='none'||
      D.bGazeKill.stoningActive||
      D.bGazeKill.deathActive||D.b.effectiveGazeRanged||D.b.effectiveDoomGaze)
      throw Error(name+' exceeds native gaze ABI');
    for(const [side,unit] of [[0,D.a],[1,D.b]])
      toArray(js.combatHealStateFromUnit(unit)).forEach((v,i)=>
        wasm.frontier_seed_set(side,i,BigInt(v)));
    wasm.frontier_reset();
    const active=touch.lifeStealMod!=null;
    const healing=D.a.dos.healingSource?.battle;
    [healing?.Max_Figures||0,
      healing?healing.hits-healing.Extra_Hits:0,
      active?touch.lifeStealRes+touch.lifeStealMod:0,Number(active)]
      .forEach((value,index)=>wasm.frontier_heal_set(0,index,value));
    wasm.frontier_heal_set(1,3,0);
    wasm.frontier_touch_clear();
    [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
      touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
      .forEach((value,index)=>wasm.frontier_touch_set(index,value));
    wasm.frontier_immolation_enable(Number(!!D.aImm.gaze));
    if(D.aImm.gaze){
      const spell=D.aImm.gaze;
      [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
        js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
        Number(!!spell.automatic),Number(!!spell.exit)]
        .forEach((value,index)=>wasm.frontier_area_set(index,value));
    }
    [D.aGazeKill.stoningFail,D.b.hp,2,D.aGazeKill.deathFail,
      D.a.effectiveDoomGaze].forEach((value,index)=>
      wasm.frontier_kill_set(index,value));
    [D.a.effectiveGazeRanged,D.a.toHitRtb,D.bDefVsAShared,
      D.bToBlockVsAShared,D.b.hp,D.bInvulnBonus,0,0,D.bBlurChance,
      Number(D.bBlackSleep)]
      .forEach((value,index)=>wasm.frontier_attack_set(index,value));
    const status=wasm.frontier_step_gaze(0,1);
    if(status)throw Error(name+' native gaze status '+status);
    const expected=js.solveCompactFrontier(plan,{traceStages:true});
    if(expected.tag!=='exact')throw Error(name+' JS '+expected.tag);
    const stage=expected.stages[0],actual={states:new Map(),aHist:new Map(),bHist:new Map()};
    for(let r=0;r<wasm.frontier_count();r++){
      const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
        Number(wasm.frontier_state_get(r,side,i)))));
      const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
      for(const [side,label] of [[0,'aHist'],[1,'bHist']])
        for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
          const mass=wasm.frontier_hist_mass(h);
          const key=identity+'|'+Number(wasm.frontier_hist_damage(h));
          actual[label].set(key,(actual[label].get(key)||0)+mass);
          if(side===0)actual.states.set(identity,
            (actual.states.get(identity)||0)+mass);
        }
    }
    let maxDifference=0;
    for(const label of ['states','aHist','bHist']){
      const wanted=new Map(stage[label]);
      if(actual[label].size!==wanted.size)
        throw Error(name+' '+label+' size '+actual[label].size+'/'+wanted.size);
      for(const [key,mass] of wanted){
        if(!actual[label].has(key))throw Error(name+' '+label+' missing '+key);
        maxDifference=Math.max(maxDifference,Math.abs(actual[label].get(key)-mass));
      }
    }
    if(maxDifference>1e-12)throw Error(name+' gaze mass '+maxDifference);
    reports.push({name,states:actual.states.size,aHist:actual.aHist.size,
      bHist:actual.bHist.size,maxDifference});
  }
  return reports;
}

function signedAreaChecks(){
  const reports=[];
  for(const front of [-3,-1])for(const hits of [0,3])
    for(const automatic of [false,true]){
      const state=js.mom131CellState({damage:[0,0,0],
        front_figure_damage:front,Cur_Figures:2,Extra_Hits:0,hits},
        [0,0,0],null);
      const other=js.mom131CellState({damage:[0,0,0],
        front_figure_damage:0,Cur_Figures:1,Extra_Hits:0,hits:4},
        [0,0,0],null);
      toArray(other).forEach((v,i)=>wasm.frontier_seed_set(0,i,BigInt(v)));
      toArray(state).forEach((v,i)=>wasm.frontier_seed_set(1,i,BigInt(v)));
      wasm.frontier_reset();
      const spell={spell:'diagnostic Area',area:true,exit:false,
        attack_strength:2,automatic,defense:1,to_block:0,
        invulnerability:false};
      [spell.attack_strength,js.dosHitChance(0),spell.defense,
        js.dosBlockChance(spell.to_block),0,Number(automatic),0]
        .forEach((value,index)=>wasm.frontier_area_set(index,value));
      const wanted=js.dosSpellDamageDist(spell,state);
      const count=wasm.frontier_area_probe(1);
      if(count<0)throw Error('Signed Area probe status '+count);
      const actual=Array.from({length:count},(_,i)=>wasm.frontier_area_dist_get(i));
      let delta=0;
      for(let i=0;i<Math.max(actual.length,wanted.length);i++)
        delta=Math.max(delta,Math.abs((actual[i]||0)-(wanted[i]||0)));
      if(delta>1e-12)throw Error('Signed Area PMF '+
        JSON.stringify({front,hits,automatic,actual,wanted,delta}));
      if(front===-1&&hits===3&&!automatic){
        const status=wasm.frontier_step_area_target(1,0);
        if(status)throw Error('Signed Area target expansion '+status);
        const reference=new Map();
        for(let damage=0;damage<wanted.length;damage++)if(wanted[damage]>0){
          const after=js.applyOutcomeDamageToState(state,{damage,
            normalDamage:damage,undeadDamage:0,irrecoverableDamage:0});
          js.mom131CellApplied(after);
          const key=js.mom131CellStateKey(other)+'/'+js.mom131CellStateKey(after)+
            '|'+damage;
          reference.set(key,(reference.get(key)||0)+wanted[damage]);
        }
        const observed=new Map();
        for(let r=0;r<wasm.frontier_count();r++){
          const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
            Number(wasm.frontier_state_get(r,side,i)))));
          for(let h=wasm.frontier_hist_head(r,1);h;h=wasm.frontier_hist_next(h)){
            const key=js.mom131CellStateKey(pair[0])+'/'+
              js.mom131CellStateKey(pair[1])+'|'+
              Number(wasm.frontier_hist_damage(h));
            observed.set(key,(observed.get(key)||0)+wasm.frontier_hist_mass(h));
          }
        }
        if(observed.size!==reference.size)throw Error('Signed Area target states');
        for(const [key,mass] of reference)
          if(Math.abs((observed.get(key)||0)-mass)>1e-12)
            throw Error('Signed Area target history '+key);
      }
      reports.push({front,hits,automatic,outcomes:actual.filter(x=>x>0).length,
        delta});
    }
  return reports;
}

function immolationAreaChecks(){
  const reports=[];
  for(const name of ['immolationMelee','immolationAreaMultiFig',
    'immolationWithThrown']){
    const card=js.presetToCardState(name,structuredClone(js.PRESETS[name]),
      {version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    const D=plan.D,spell=D.aImm.melee;
    if(!spell||!spell.area)throw Error(name+' lacks melee Immolation Area call');
    const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
    toArray(a).forEach((v,i)=>wasm.frontier_seed_set(0,i,BigInt(v)));
    toArray(b).forEach((v,i)=>wasm.frontier_seed_set(1,i,BigInt(v)));
    wasm.frontier_reset();
    [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
      js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
      Number(!!spell.automatic),Number(!!spell.exit)]
      .forEach((value,index)=>wasm.frontier_area_set(index,value));
    const wanted=js.dosSpellDamageDist(spell,b);
    const count=wasm.frontier_area_probe(1);
    if(count<0)throw Error(name+' native Immolation Area status '+count);
    let delta=0;
    for(let i=0;i<Math.max(count,wanted.length);i++)
      delta=Math.max(delta,Math.abs(wasm.frontier_area_dist_get(i)-(wanted[i]||0)));
    if(delta>1e-12)throw Error(name+' Immolation Area PMF delta '+delta);
    reports.push({name,outcomes:wanted.filter(x=>x>0).length,delta});
  }
  return reports;
}

function firstTouchChecks(){
  const flags={stoningTouch:false,deathTouch:false,lifeSteal:false,poison:true,
    holyBonus:false,resistanceToAll:false};
  const input={a:{race:'Barbarian',figs:2,atk:1,hp:5,
      abilities:{firstStrike:true,fear:true,immolation:true},
      dosSpecial:{magnitude:1,flags}},
    b:{race:'Barbarian',figs:2,atk:0,res:5,hp:5}};
  const card=js.presetToCardState('wasmFirstPoisonImmolation',input,
    {version:'mom_1.31',origin:'authored'});
  const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
  const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
  const D=plan.D,touch=D.aTouchMelee,spell=D.aImm.melee;
  if(!D.hasFirstStrike||!D.aFear||touch.poisonFail<=0||!spell)
    throw Error('First/touch fixture lost its active channels');
  const a=js.combatHealStateFromUnit(D.a),b=js.combatHealStateFromUnit(D.b);
  for(const [side,state] of [[0,a],[1,b]])
    toArray(state).forEach((value,index)=>
      wasm.frontier_seed_set(side,index,BigInt(value)));
  wasm.frontier_reset();
  wasm.frontier_fear_set(1,D.bPFear);
  [D.a.atk,D.a.toHitMelee,D.bDefVsA,D.bToBlockVsAMelee,
    D.b.hp,D.bInvulnBonus,0,touch.conventionalKind,D.bBlurChance,
    Number(D.aMeleeDoomsB)]
    .forEach((value,index)=>wasm.frontier_attack_set(index,value));
  wasm.frontier_touch_clear();
  [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
    touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
    .forEach((value,index)=>wasm.frontier_touch_set(index,value));
  wasm.frontier_immolation_enable(1);
  [spell.attack_strength,js.dosHitChance(0),Math.max(0,spell.defense),
    js.dosBlockChance(spell.to_block),Number(!!spell.invulnerability),
    Number(!!spell.automatic),Number(!!spell.exit)]
    .forEach((value,index)=>wasm.frontier_area_set(index,value));
  const status=wasm.frontier_step_first();
  if(status)throw Error('First/touch native status '+status);
  const strike=js.buildFirstStrikeComputes({a:D.a,b:D.b,
    aImmSpell:D.aImm.melee,bInvulnBonus:D.bInvulnBonus,
    aFearForCell:()=>null,aDoomsB:D.aMeleeDoomsB,
    bDefVsA:D.bDefVsA,bToBlockVsAMelee:D.bToBlockVsAMelee,
    aTouch:D.aTouchMelee,bBlurChance:D.bBlurChance}).aStrikeNoFear;
  const figures=Math.max(0,js.mom131FirstStrikeFigures(a));
  const draws=js.calcUnfearedDist(figures,b.record.Cur_Figures,D.bPFear);
  const stage={states:new Map(),aHist:new Map(),bHist:new Map()};
  for(let k=0;k<draws.length;k++)if(draws[k]>0){
    const out=strike(k,js.healingStateAlive(b),js.healingStateRemainingHp(b),
      {sourceState:a,targetState:b});
    for(const outcome of js.projectPhaseOutcomes(js.outcomePaths(out,a),false)){
      if(outcome.probability<=0)continue;
      const after=js.applyOutcomeDamageToState(b,outcome);
      js.mom131CellApplied(after);
      const identity=js.mom131CellStateKey(a)+'/'+js.mom131CellStateKey(after);
      const shift=after.pending.reduce((sum,x)=>sum+x,0);
      const mass=draws[k]*outcome.probability;
      for(const [label,key] of [['states',identity],['aHist',identity+'|0'],
        ['bHist',identity+'|'+shift]])
        stage[label].set(key,(stage[label].get(key)||0)+mass);
    }
  }
  const actual={states:new Map(),aHist:new Map(),bHist:new Map()};
  for(let r=0;r<wasm.frontier_count();r++){
    const pair=[0,1].map(side=>fromArray(Array.from({length:10},(_,i)=>
      Number(wasm.frontier_state_get(r,side,i)))));
    const identity=js.mom131CellStateKey(pair[0])+'/'+js.mom131CellStateKey(pair[1]);
    for(const [side,label] of [[0,'aHist'],[1,'bHist']])
      for(let h=wasm.frontier_hist_head(r,side);h;h=wasm.frontier_hist_next(h)){
        const mass=wasm.frontier_hist_mass(h),key=identity+'|'+
          Number(wasm.frontier_hist_damage(h));
        actual[label].set(key,(actual[label].get(key)||0)+mass);
        if(side===0)actual.states.set(identity,
          (actual.states.get(identity)||0)+mass);
      }
  }
  let maxDifference=0;
  for(const label of ['states','aHist','bHist']){
    const wanted=stage[label];
    if(actual[label].size!==wanted.size)
      throw Error('First/touch '+label+' size '+actual[label].size+'/'+wanted.size);
    for(const [key,mass] of wanted){
      if(!actual[label].has(key))throw Error('First/touch '+label+' missing '+key);
      maxDifference=Math.max(maxDifference,Math.abs(actual[label].get(key)-mass));
    }
  }
  if(maxDifference>1e-12)throw Error('First/touch mass '+maxDifference);
  wasm.frontier_touch_clear();wasm.frontier_immolation_enable(0);
  return {states:actual.states.size,aHist:actual.aHist.size,
    bHist:actual.bHist.size,maxDifference};
}

function integratedChecks(){
  const names=['poisonTouchBasic','immolationBothSides','blurThrown131',
    'doomGazeChaosSpawn','blackSleepIncomingMelee','hasteRangedDoubles',
    'wallOfFireLifeStealHealMoM131','firstStrikeMultiFig',
    'lifeStealBasic','lifeStealIntegerHitsGazeImmolationMoM131',
    'rangedMissileBasic','rangedBoulderBasic','rangedMagicBasic',
    'thrownBasic','fireBreathBasic','lightningBreathBasic',
    'poisonRanged','poisonThrown','stoningGazeBilateral',
    'combinedStoningDeathGaze','lifeStealRestoresFigureMoM131',
    'lifeStealHasteRestoresFigureMoM131',
    'lifeStealFirstStrikeHasteFearFiguresMoM131',
    'lifeStealCounterHealsHasteRepeatTargetMoM131',
    'hasteComplexThrownDefenderGaze','hasteComplexBilateralGaze',
    'firstStrikeCountIgnoresFrontFigureMoM131','wallOfFireMultiFig',
    'immolationWithThrown','deathTouchBasic','stoningTouchBasic',
    'dispelEvilBasicDC','destructionFiguresMoM131','destructionGaze131',
    'doomGazeBasic','deathGazeBasic','blurVsDoom',
    'blurRangedMissile131','blurGazeRanged131','immolationAreaMultiFig',
    'firstStrikeNoKillUnchanged','hasteFirstStrikeSecondConcurrent',
    'lifeStealHasteGazeCounterFiguresMoM131',
    'lifeStealCounterHasteFiguresMoM131','blackSleepIncomingGazeRanged',
    'wallOfFireAfterThrownAndGaze','wallOfFireBilateralGaze',
    'immolationRighteousness','wallOfFireMagicImmunity',
    'wallOfFireRighteousness'];
  const cases=names.map(name=>[name,structuredClone(js.PRESETS[name])]);
  cases.push(['wasmChimeraGorgons',
    {aUnitName:'Chimera',bUnitName:'Gorgons'}]);
  cases.push(['wasmChimeraGorgonsHaste',
    {aUnitName:'Chimera',bUnitName:'Gorgons',
      a:{abilities:{haste:true}},b:{abilities:{haste:true}}}]);
  const bilateral=structuredClone(js.PRESETS.lifeStealBasic);
  bilateral.a.atk=1;bilateral.a.res=9;bilateral.a.hp=4;
  bilateral.a.abilities={firstStrike:true,haste:true,immolation:true,fear:true};
  bilateral.a.dosSpecial.flags.poison=true;
  bilateral.b.atk=1;bilateral.b.toHitMod=70;bilateral.b.hp=4;
  bilateral.b.res=9;bilateral.b.abilities={haste:true,immolation:true,blur:true};
  bilateral.b.dosSpecial={magnitude:1,flags:{
    stoningTouch:false,deathTouch:false,lifeSteal:true,poison:true,
    holyBonus:false,resistanceToAll:false}};
  cases.push(['wasmGeneratedBilateralRiders',bilateral]);
  const aGaze=structuredClone(bilateral);
  aGaze.a.rtbType='gaze_multiple';aGaze.a.rtb=1;
  cases.push(['wasmGeneratedAGaze',aGaze]);
  const bGaze=structuredClone(bilateral);
  bGaze.b.rtbType='gaze_stoning';bGaze.b.rtb=1;
  cases.push(['wasmGeneratedBGaze',bGaze]);
  const allPhases=structuredClone(bilateral);
  allPhases.a.rtbType='gaze_multiple';allPhases.a.rtb=1;
  allPhases.b.rtbType='gaze_stoning';allPhases.b.rtb=1;
  cases.push(['wasmGeneratedGazes',structuredClone(allPhases)]);
  allPhases.b.cityPosition='wall';allPhases.wallOfFire=true;
  cases.push(['wasmGeneratedGazesWall',structuredClone(allPhases)]);
  allPhases.a.dosSpecial.flags.stoningTouch=true;
  cases.push(['wasmGeneratedGazesWallStoning',structuredClone(allPhases)]);
  allPhases.a.dosSpecial.flags.deathTouch=true;
  cases.push(['wasmGeneratedGazesWallDeath',structuredClone(allPhases)]);
  allPhases.b.dosSpecial.flags.stoningTouch=true;
  cases.push(['wasmGeneratedAllPhaseRiders',allPhases]);
  const reports=[];
  const setTouch=touch=>{
    wasm.frontier_touch_clear();
    [touch.poisonStr,touch.poisonFail,touch.poisonKind,touch.stoningFail,
      touch.deathTouchFail,touch.dispelEvilFail,touch.destructionFail]
      .forEach((value,index)=>wasm.frontier_touch_set(index,value));
  };
  const setArea=spell=>{
    wasm.frontier_immolation_enable(Number(!!spell));
    if(spell)[spell.exit?0:spell.attack_strength,
      spell.exit?0:js.dosHitChance(0),
      spell.exit?0:Math.max(0,spell.defense),
      spell.exit?0:js.dosBlockChance(spell.to_block),
      Number(!!spell.invulnerability),Number(!!spell.automatic),
      Number(!!spell.exit)]
      .forEach((value,index)=>wasm.frontier_area_set(index,value));
  };
  const setAttack=(source,strength,hit,defense,block,target,
    inv,haste,kind,blur,automatic)=>{
    [strength,hit,defense,block,target.hp,inv,Number(haste),kind,blur,
      Number(automatic)].forEach((value,index)=>
      wasm.frontier_attack_set(index,value));
  };
  let stageSnapshots=[];
  const nativeSnapshot=()=>{
    const sides=[new Map(),new Map()];
    for(let row=0;row<wasm.frontier_count();row++){
      const states=[0,1].map(side=>fromArray(
        Array.from({length:10},(_,i)=>Number(wasm.frontier_state_get(row,side,i)))));
      const identity=states.map(js.mom131CellStateKey).join('/');
      for(let side=0;side<2;side++)
        for(let h=wasm.frontier_hist_head(row,side);h;h=wasm.frontier_hist_next(h)){
          const key=identity+'|'+Number(wasm.frontier_hist_damage(h));
          sides[side].set(key,(sides[side].get(key)||0)+wasm.frontier_hist_mass(h));
        }
    }
    return sides;
  };
  const step=(name,phase,status)=>{
    if(status)throw Error(name+' integrated '+phase+' native status '+status);
    if(name==='wasmGeneratedGazes'&&phase.startsWith('gaze'))
      stageSnapshots.push(nativeSnapshot());
  };
  for(const [name,input] of cases){
    stageSnapshots=[];
    const card=js.presetToCardState(name,input,
      {version:'mom_1.31',origin:'authored'});
    const click=js.portResolvePrepared(js.portPrepareCards(card.a,card.b,card.globals));
    const plan=js.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
    if(plan.tag!=='frontier')throw Error(name+' integrated '+plan.tag);
    const D=plan.D;
    for(const [side,unit] of [[0,D.a],[1,D.b]])
      toArray(js.combatHealStateFromUnit(unit)).forEach((value,index)=>
        wasm.frontier_seed_set(side,index,BigInt(value)));
    wasm.frontier_reset();
    for(const [side,touch,unit] of [[0,D.aTouchMelee,D.a],
      [1,D.bTouchMelee,D.b]]){
      const active=touch.lifeStealMod!=null,source=unit.dos.healingSource?.battle;
      [source?.Max_Figures||0,source?source.hits-source.Extra_Hits:0,
        active?touch.lifeStealRes+touch.lifeStealMod:0,Number(active)]
        .forEach((value,index)=>wasm.frontier_heal_set(side,index,value));
    }
    wasm.frontier_fear_set(Number(D.aFear&&D.bPFear>0),D.bPFear);
    if(D.aBlackSleep){reports.push({name,skipped:'A Black Sleep'});continue;}
    if(plan.ranged){
      const touch=D.aTouchShared;
      setAttack(0,D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,
        D.bToBlockVsAShared,D.b,D.bInvulnBonus,D.aHasteRangedRepeat,
        touch.conventionalKind,D.bBlurChance,D.aSharedDoomsB);
      setTouch(touch);setArea(D.aImm.ranged);
      step(name,'ranged',touch.lifeStealMod!=null
        ?wasm.frontier_step_life(0,1):wasm.frontier_step_touch(0,1));
      step(name,'direct',wasm.frontier_direct_means(...plan.caps));
    }else{
      if(D.a.thrownType!=='none'&&D.a.rtb>0&&!D.aBlackSleep){
        const touch=D.aTouchShared;
        setAttack(0,D.a.rtb,D.a.toHitRtb,D.bDefVsAShared,
          D.bToBlockVsAShared,D.b,D.bInvulnBonus,D.aHaste,
          touch.conventionalKind,D.bBlurChance,D.aSharedDoomsB);
        setTouch(touch);setArea(D.aImm.thrown);
        step(name,'thrown',touch.lifeStealMod!=null
          ?wasm.frontier_step_life(0,1):wasm.frontier_step_touch(0,1));
      }
      for(const side of [0,1]){
        const unit=side?D.b:D.a,target=side?D.a:D.b;
        const kill=side?D.bGazeKill:D.aGazeKill;
        const active=!(side?D.bBlackSleep:D.aBlackSleep)&&
          (kill.stoningActive||kill.deathActive||
            unit.effectiveGazeRanged>0||unit.effectiveDoomGaze>0);
        if(!active)continue;
        const touch=js.gazeTouchParams(side?D.bGaze:D.aGaze,true,
          side?D.bBlackSleep:D.aBlackSleep,false);
        const def=side?D.aDefVsBShared:D.bDefVsAShared;
        const block=side?D.aToBlockVsBShared:D.bToBlockVsAShared;
        const inv=side?D.aInvulnBonus:D.bInvulnBonus;
        const blur=side?D.aBlurChance:D.bBlurChance;
        const spell=side?D.bImm.gaze:D.aImm.gaze;
        setAttack(side,unit.effectiveGazeRanged,unit.toHitRtb,
          def,block,target,inv,0,touch.conventionalKind,blur,
          side?D.aBlackSleep:D.bBlackSleep);
        setTouch(touch);setArea(spell);
        const heal=unit.dos.healingSource?.battle,hasHeal=touch.lifeStealMod!=null;
        [heal?.Max_Figures||0,heal?heal.hits-heal.Extra_Hits:0,
          hasHeal?touch.lifeStealRes+touch.lifeStealMod:0,Number(hasHeal)]
          .forEach((value,index)=>wasm.frontier_heal_set(side,index,value));
        [kill.stoningFail,target.hp,2,kill.deathFail,
          unit.effectiveDoomGaze].forEach((value,index)=>
          wasm.frontier_kill_set(index,value));
        step(name,'gaze'+side,wasm.frontier_step_gaze(side,1-side));
      }
      if(D.wallOfFire){
        setArea(D.wallOfFire);
        step(name,'wall',wasm.frontier_step_area());
      }
      if(D.hasFirstStrike){
        const touch=D.aTouchMelee;
        setAttack(0,D.a.atk,D.a.toHitMelee,D.bDefVsA,
          D.bToBlockVsAMelee,D.b,D.bInvulnBonus,0,
          touch.conventionalKind,D.bBlurChance,D.aMeleeDoomsB);
        setTouch(touch);setArea(D.aImm.melee);
        step(name,'first',touch.lifeStealMod!=null
          ?wasm.frontier_step_first_life():wasm.frontier_step_first());
      }
      for(const side of [0,1]){
        const unit=side?D.b:D.a,target=side?D.a:D.b;
        const touch=side?D.bTouchMelee:D.aTouchMelee;
        const spec=[side?(D.bBlackSleep?0:D.b.atk):D.a.atk,
          unit.toHitMelee,side?D.aDefVsB:D.bDefVsA,
          side?D.aToBlockVsBMelee:D.bToBlockVsAMelee,target.hp,
          side?D.aInvulnBonus:D.bInvulnBonus,
          Number(side?D.bHaste:(!D.hasFirstStrike&&D.aHaste)),
          touch.conventionalKind,side?D.aBlurChance:D.bBlurChance,
          Number(side?D.bMeleeDoomsA:D.aMeleeDoomsB)];
        spec.forEach((value,index)=>
          wasm.frontier_terminal_attack_set(side,index,value));
        wasm.frontier_terminal_touch_clear(side);
        [touch.poisonStr,touch.poisonFail,touch.poisonKind,
          touch.stoningFail,touch.deathTouchFail,touch.dispelEvilFail,
          touch.destructionFail].forEach((value,index)=>
            wasm.frontier_terminal_touch_set(side,index,value));
        const spell=side?D.bImm.melee:D.aImm.melee;
        wasm.frontier_terminal_area_enable(side,Number(!!spell));
        if(spell)[spell.exit?0:spell.attack_strength,
          spell.exit?0:js.dosHitChance(0),
          spell.exit?0:Math.max(0,spell.defense),
          spell.exit?0:js.dosBlockChance(spell.to_block),
          Number(!!spell.invulnerability),Number(!!spell.automatic),
          Number(!!spell.exit)].forEach((value,index)=>
            wasm.frontier_terminal_area_set(side,index,value));
        const heal=unit.dos.healingSource?.battle,hasHeal=touch.lifeStealMod!=null;
        [heal?.Max_Figures||0,heal?heal.hits-heal.Extra_Hits:0,
          hasHeal?touch.lifeStealRes+touch.lifeStealMod:0,Number(hasHeal)]
          .forEach((value,index)=>wasm.frontier_heal_set(side,index,value));
      }
      const mode=D.hasFirstStrike?(D.aHaste?2:1):0;
      const heals=D.aTouchMelee.lifeStealMod!=null||
        D.bTouchMelee.lifeStealMod!=null;
      step(name,'terminal',heals
        ?wasm.frontier_terminal_heal_means(...plan.caps,mode)
        :wasm.frontier_terminal_means(...plan.caps,mode));
    }
    const expected=js.solveCompactFrontier(plan,
      {traceStages:name==='wasmGeneratedGazes'});
    if(expected.tag!=='exact')throw Error(name+' integrated JS '+expected.tag);
    if(name==='wasmGeneratedGazes'){
      if(stageSnapshots.length!==expected.stages.length)
        throw Error('Generated gaze stage count mismatch');
      for(let s=0;s<stageSnapshots.length;s++)for(let side=0;side<2;side++){
        const wanted=new Map(expected.stages[s][side?'bHist':'aHist']);
        const actual=stageSnapshots[s][side];
        if(wanted.size!==actual.size)
          throw Error('Generated gaze stage '+s+' side '+side+' keys '+
            actual.size+'/'+wanted.size);
        let delta=0;
        for(const [key,mass] of wanted)
          delta=Math.max(delta,Math.abs((actual.get(key)||0)-mass));
        if(delta>1e-12){
          const differences=[...wanted].map(([key,mass])=>({
            key,wanted:mass,actual:actual.get(key)||0,
            delta:Math.abs((actual.get(key)||0)-mass)}))
            .sort((a,b)=>b.delta-a.delta).slice(0,3);
          throw Error('Generated gaze stage '+s+' side '+side+
            ' mass '+delta+' '+JSON.stringify(differences));
        }
      }
    }
    const actual=[0,1].map(side=>wasm.frontier_terminal_mean_get(side));
    const wanted=[expected.meanDmgToA,expected.meanDmgToB];
    const delta=Math.max(...actual.map((value,side)=>Math.abs(value-wanted[side])));
    if(delta>1e-10)throw Error(name+' integrated final mean '+
      JSON.stringify({actual,wanted,delta}));
    reports.push({name,actual,wanted,delta});
  }
  return reports;
}
