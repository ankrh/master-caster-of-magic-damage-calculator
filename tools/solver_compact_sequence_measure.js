// INSTRUMENT: compact First Strike, Haste and Fear parity and timing; read by F625 study maintainers.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const {performance} = require('perf_hooks');
require('./calculator_sources').loadPresetSourcesIntoRealm();
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'solver_compact_melee_study.js'), 'utf8'));
const realm = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,compileCompactMeleePlan,solveCompactMeleeJs})');
vm.runInThisContext(`
  var f625OriginalNoHaste=applyFsBlockNoHaste;
  var f625OriginalHaste=applyFsBlockHaste;
  var f625CaptureStage=result=>{
    if(!globalThis.f625Capture)return;
    for(const path of result.postFsJoint.states.values()){
      const key=mom131CellStateKey(path.bState);
      globalThis.f625Capture.set(key,(globalThis.f625Capture.get(key)||0)+path.probability);
    }
  };
  applyFsBlockNoHaste=function(...args){const r=f625OriginalNoHaste(...args);f625CaptureStage(r);return r};
  applyFsBlockHaste=function(...args){const r=f625OriginalHaste(...args);f625CaptureStage(r);return r};
`);
const cases = require('./solver_profile_cases')(realm);
for (const [name, preset] of Object.entries(realm.PRESETS)) {
  if (preset.version && preset.version !== 'mom_1.31') continue;
  if (preset.a?.abilities?.firstStrike || preset.a?.abilities?.fear
    || preset.a?.abilities?.haste || preset.b?.abilities?.haste
    || preset.b?.abilities?.fear) cases[name] = preset;
}
for (let seed = 1; seed <= 24; seed++) {
  const a = {race:'Barbarian', figs:1+seed%4, atk:1+seed%6,
    def:seed%4, hp:2+seed%6, res:seed%11,
    abilities:{firstStrike:seed%3===0, haste:seed%2===0, fear:seed%4===0}};
  const b = {race:'Barbarian', figs:1+(seed*3)%5, atk:1+(seed*5)%6,
    def:seed%5, hp:2+(seed*2)%7, res:(seed*7)%11,
    abilities:{haste:seed%3===1, fear:seed%5===0}};
  cases['generated'+seed] = {a,b};
}
const rows = [];
const names = Object.keys(cases);
for (const name of names) {
  const card = realm.presetToCardState(name, structuredClone(cases[name]),
    {version:'mom_1.31', origin:'authored'});
  const click = realm.portResolvePrepared(realm.portPrepareCards(card.a, card.b, card.globals));
  if (!click.supported) continue;
  const plan = realm.compileCompactMeleePlan(click.a, click.b, 'mom_1.31');
  if (plan.tag !== 'sequence') continue;
  let start = performance.now();
  const result = realm.solveCompactMeleeJs(plan,{traceStages:plan.D.hasFirstStrike}); const prototypeMs = performance.now() - start;
  start = performance.now();
  const reference = realm.resolveCombat(click.a, click.b, {version:'mom_1.31',outputMode:'means'});
  const referenceMs = performance.now() - start;
  let stageDifference=null;
  if(plan.D.hasFirstStrike){
    globalThis.f625Capture=new Map();
    realm.resolveCombat(click.a,click.b,{version:'mom_1.31'});
    const observed=globalThis.f625Capture;
    globalThis.f625Capture=null;
    const expected=new Map(result.firstStrikeStates);
    stageDifference=Math.max(0,...[...new Set([...expected.keys(),...observed.keys()])]
      .map(key=>Math.abs((expected.get(key)||0)-(observed.get(key)||0))));
  }
  const delta = result.tag === 'exact' && !reference.unsupported
    ? Math.max(Math.abs(result.meanDmgToA-reference.meanDmgToA),
      Math.abs(result.meanDmgToB-reference.meanDmgToB)) : null;
  rows.push({name,tag:result.tag,delta,stageDifference,prototypeMs,referenceMs,
    reference:reference.unsupported ? reference.unsupported : [reference.meanDmgToA,reference.meanDmgToB],
    candidate:result.tag === 'exact' ? [result.meanDmgToA,result.meanDmgToB] : result.reason,
    transitions:result.transitions});
}
console.log(JSON.stringify({rows},null,2));
