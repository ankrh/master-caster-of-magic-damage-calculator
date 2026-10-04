// INSTRUMENT: compact two-direction gaze parity; read by F626 study maintainers.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
require('./calculator_sources').loadPresetSourcesIntoRealm();
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'solver_compact_melee_study.js'),'utf8'));
const realm=vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,compileCompactMeleePlan,solveCompactMeleeJs})');
const cases={};
for(const [name,preset] of Object.entries(realm.PRESETS)) {
  if((!preset.version||preset.version==='mom_1.31')&&!preset.rangedCheck
    && (String(preset.a?.rtbType).startsWith('gaze_')
      ||String(preset.b?.rtbType).startsWith('gaze_'))) cases[name]=preset;
}
for(let seed=1;seed<=18;seed++) {
  cases['gazeGenerated'+seed]={
    a:{race:'Barbarian',figs:1+seed%4,atk:1+seed%5,
      rtbType:['gaze_stoning','gaze_death','gaze_multiple'][seed%3],rtb:1+seed%3,
      def:seed%4,hp:2+seed%6,damageTaken:seed%3,res:seed%11,
      dosSpecial:{magnitude:1+seed%3,flags:{stoningTouch:false,
        deathTouch:false,lifeSteal:false,poison:false,
        holyBonus:false,resistanceToAll:false}}},
    b:{race:'Barbarian',figs:1+seed%4,atk:seed%4,def:seed%6,
      rtbType:seed%2?'gaze_death':'none',rtb:seed%2?1+seed%3:0,
      hp:2+seed%6,res:(seed*3)%11,damageTaken:seed%4,
      abilities:{blur:seed%5===0,invulnerability:seed%6===0,
        magicImmunity:seed%7===0}},
  };
}
const rows=[],counts={};
for(const [name,input] of Object.entries(cases)) {
  const card=realm.presetToCardState(name,structuredClone(input),
    {version:'mom_1.31',origin:'authored'});
  const click=realm.portResolvePrepared(realm.portPrepareCards(card.a,card.b,card.globals));
  if(!click.supported) continue;
  const plan=realm.compileCompactMeleePlan(click.a,click.b,'mom_1.31');
  counts[plan.tag]=(counts[plan.tag]||0)+1;
  if(plan.tag!=='gaze') continue;
  const candidate=realm.solveCompactMeleeJs(plan);
  const reference=realm.resolveCombat(click.a,click.b,
    {version:'mom_1.31',outputMode:'means'});
  const delta=candidate.tag==='exact'&&!reference.unsupported
    ?Math.max(Math.abs(candidate.meanDmgToA-reference.meanDmgToA),
      Math.abs(candidate.meanDmgToB-reference.meanDmgToB)):null;
  rows.push({name,tag:candidate.tag,delta,
    candidate:candidate.tag==='exact'?[candidate.meanDmgToA,candidate.meanDmgToB]:candidate.reason,
    reference:reference.unsupported||[reference.meanDmgToA,reference.meanDmgToB]});
}
console.log(JSON.stringify({counts,rows},null,2));
