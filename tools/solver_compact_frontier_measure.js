// INSTRUMENT: unified compact frontier parity; read by F627 study maintainers.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
require('./calculator_sources').loadPresetSourcesIntoRealm();
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'solver_compact_frontier_study.js'),'utf8'));
const realm=vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,compileCompactFrontierPlan,solveCompactFrontier})');
const cases=require('./solver_profile_cases')(realm);
for(const [name,preset] of Object.entries(realm.PRESETS)) {
  if(!preset.version||preset.version==='mom_1.31')
    cases[name]=preset;
}
for(let seed=1;seed<=24;seed++) {
  const wall=seed%3===0;
  cases['combinedGenerated'+seed]={
    a:{race:'Barbarian',figs:1+seed%3,atk:1+seed%4,
      rtbType:seed%4===0?'gaze_multiple':seed%4===1?'thrown':'fire',
      rtb:1+seed%3,def:seed%4,hp:2+seed%5,res:seed%11,
      damageTaken:seed%3,
      abilities:{firstStrike:seed%2===0,haste:seed%4===0,
        fear:seed%5===0,immolation:seed%7===0},
      dosSpecial:{magnitude:1+seed%3,flags:{stoningTouch:seed%4===0,
        deathTouch:seed%6===0,lifeSteal:false,poison:seed%3===0,
        holyBonus:false,resistanceToAll:false}}},
    b:{race:'Barbarian',cityPosition:wall?'wall':'outside',
      figs:1+seed%3,atk:seed%4,def:seed%5,hp:2+seed%5,
      rtbType:seed%2===0?'gaze_death':'none',rtb:seed%2===0?1:0,
      res:(seed*3)%11,damageTaken:seed%3,
      abilities:{haste:seed%4===1,blur:seed%5===1,
        invulnerability:seed%6===1,magicImmunity:seed%7===1}},
    wallOfFire:wall,
  };
}
for(let seed=1;seed<=8;seed++) {
  const drain=()=>({magnitude:1,flags:{stoningTouch:false,
    deathTouch:false,lifeSteal:true,poison:false,
    holyBonus:false,resistanceToAll:false}});
  cases['healingGenerated'+seed]={
    a:{race:'Barbarian',figs:seed%2?2:1,atk:1,hp:2,def:seed%2,
      res:seed%3,damageTaken:seed%2,rtbType:seed%3===0?'thrown':'none',
      rtb:seed%3===0?1:0,
      abilities:{firstStrike:seed%2===0,haste:seed%3===0},dosSpecial:drain()},
    b:{race:'Barbarian',figs:seed%2?1:2,atk:1,hp:2,def:seed%3,
      res:(seed+1)%3,damageTaken:(seed+1)%2,
      abilities:{haste:seed%4===0},dosSpecial:drain()},
  };
}
const rows=[],counts={};
let limitPlan=null;
for(const [name,input] of Object.entries(cases)) {
  const card=realm.presetToCardState(name,structuredClone(input),
    {version:'mom_1.31',origin:'authored'});
  const click=realm.portResolvePrepared(realm.portPrepareCards(card.a,card.b,card.globals));
  if(!click.supported) continue;
  const plan=realm.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
  counts[plan.tag]=(counts[plan.tag]||0)+1;
  if(plan.tag!=='frontier') continue;
  if(name==='healingGenerated3') limitPlan=plan;
  let candidate;
  try{candidate=realm.solveCompactFrontier(plan,{deadline:performance.now()+10000})}
  catch(error){rows.push({name,error:String(error.stack||error)});continue}
  const reference=realm.resolveCombat(click.a,click.b,
    {version:'mom_1.31',outputMode:'means'});
  const delta=candidate.tag==='exact'&&!reference.unsupported
    ?Math.max(Math.abs(candidate.meanDmgToA-reference.meanDmgToA),
      Math.abs(candidate.meanDmgToB-reference.meanDmgToB)):null;
  rows.push({name,tag:candidate.tag,delta,bytes:candidate.arenaBytes,
    candidate:candidate.tag==='exact'?[candidate.meanDmgToA,candidate.meanDmgToB]:candidate.reason,
    reference:reference.unsupported||[reference.meanDmgToA,reference.meanDmgToB]});
}
const limits=limitPlan?{
  arena:realm.solveCompactFrontier(limitPlan,{maxArenaBytes:0}).reason,
  cancellation:realm.solveCompactFrontier(limitPlan,{shouldCancel:()=>true}).reason,
  deadline:realm.solveCompactFrontier(limitPlan,{deadline:performance.now()-1}).reason,
}:null;
console.log(JSON.stringify({counts,rows,limits},null,2));
