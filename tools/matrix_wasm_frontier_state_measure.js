// INSTRUMENT: JS/WASM native-cell primitive parity; read by F629 WASM port maintainers.
'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),vm=require('vm');
const {spawnSync}=require('child_process');
require('./calculator_sources').loadPresetSourcesIntoRealm();
const js=vm.runInThisContext('({PRESETS,mom131CellState,mom131CellApplied,mom131CellRemainingHp,mom131FirstStrikeFigures,applyOutcomeDamageToState,presetToCardState,portPrepareCards,portResolvePrepared,compileCompactFrontierPlan,dosLifeStealTransition})');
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
const wasm=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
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
  pendingPreserved,healedHpCompared}));
