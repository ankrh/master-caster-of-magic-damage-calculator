// INSTRUMENT: native opening-boundary state parity; read by F627 study maintainers.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
require('./calculator_sources').loadPresetSourcesIntoRealm();
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'solver_compact_frontier_study.js'),'utf8'));
const realm=vm.runInThisContext('({presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,compileCompactFrontierPlan,solveCompactFrontier})');
vm.runInThisContext(`
  var f626OriginalApplyDamagePhase=applyDamagePhase;
  applyDamagePhase=function(...args) {
    const result=f626OriginalApplyDamagePhase(...args);
    if(globalThis.f626ReferenceStages) {
      const states=new Map(),aHist=new Map(),bHist=new Map();
      for(const row of result.joint.states.values()) {
        const identity=mom131CellStateKey(row.aState)+'/'+mom131CellStateKey(row.bState);
        states.set(identity,(states.get(identity)||0)+row.probability);
        eachFrontierMetric(row,'aDamageTaken',(value,weight)=>{
          const key=identity+'|'+value;
          aHist.set(key,(aHist.get(key)||0)+weight);
        });
        eachFrontierMetric(row,'bDamageTaken',(value,weight)=>{
          const key=identity+'|'+value;
          bHist.set(key,(bHist.get(key)||0)+weight);
        });
      }
      globalThis.f626ReferenceStages.push({states:[...states],aHist:[...aHist],bHist:[...bHist]});
    }
    return result;
  };
`);
const cases={};
for(let seed=1;seed<=12;seed++) {
  const wall=seed%2===0;
  cases['stage'+seed]={
    a:{race:'Barbarian',figs:1+seed%3,atk:1+seed%4,
      rtbType:seed%3===0?'gaze_multiple':seed%3===1?'thrown':'fire',
      rtb:1+seed%3,hp:2+seed%5,def:seed%4,res:seed%11,
      damageTaken:seed%2,
      abilities:{firstStrike:seed%2===0,haste:seed%4===0,
        fear:seed%5===0,immolation:seed%7===0},
      ...(seed<=2?{dosSpecial:{magnitude:1,flags:{stoningTouch:false,
        deathTouch:false,lifeSteal:true,poison:false,
        holyBonus:false,resistanceToAll:false}}}:{} )},
    b:{race:'Barbarian',cityPosition:wall?'wall':'outside',
      figs:1+seed%3,atk:seed%4,def:seed%5,hp:2+seed%5,
      rtbType:seed%2===0?'gaze_death':'none',rtb:seed%2===0?1:0,
      res:(seed*3)%11,damageTaken:seed%2},
    wallOfFire:wall,
  };
}
const results=[];
for(const [name,input] of Object.entries(cases)) {
  const card=realm.presetToCardState(name,input,{version:'mom_1.31',origin:'authored'});
  const click=realm.portResolvePrepared(realm.portPrepareCards(card.a,card.b,card.globals));
  if(!click.supported) continue;
  const plan=realm.compileCompactFrontierPlan(click.a,click.b,'mom_1.31');
  if(plan.tag!=='frontier') continue;
  const candidate=realm.solveCompactFrontier(plan,{traceStages:true});
  globalThis.f626ReferenceStages=[];
  realm.resolveCombat(click.a,click.b,{version:'mom_1.31',outputMode:'means'});
  const reference=globalThis.f626ReferenceStages;
  globalThis.f626ReferenceStages=null;
  const difference=(a,b)=>{
    const left=new Map(a),right=new Map(b);
    return Math.max(0,...[...new Set([...left.keys(),...right.keys()])]
      .map(key=>Math.abs((left.get(key)||0)-(right.get(key)||0))));
  };
  const stages=candidate.stages.map((stage,index)=>({
    index,states:difference(stage.states,reference[index]?.states||[]),
    aHist:difference(stage.aHist,reference[index]?.aHist||[]),
    bHist:difference(stage.bHist,reference[index]?.bHist||[]),
  }));
  results.push({name,candidate:stages.length,reference:reference.length,stages});
}
console.log(JSON.stringify(results,null,2));
