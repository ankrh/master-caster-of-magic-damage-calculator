// INSTRUMENT: compact ranged parity and applicability; read by F626 study maintainers.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
require('./calculator_sources').loadPresetSourcesIntoRealm();
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'solver_compact_melee_study.js'), 'utf8'));
const realm = vm.runInThisContext('({PRESETS,presetToCardState,portPrepareCards,portResolvePrepared,resolveCombat,compileCompactMeleePlan,solveCompactMeleeJs})');
const cases = require('./solver_profile_cases')(realm);
for (const [name, preset] of Object.entries(realm.PRESETS)) {
  if (!preset.version || preset.version === 'mom_1.31') cases[name] = preset;
}
for (let seed = 1; seed <= 20; seed++) {
  cases['rangedGenerated' + seed] = {
    a: {race:'Barbarian', figs:1+seed%4, atk:seed%3, rtb:1+seed%8,
      rtbType:seed%2 ? 'missile' : 'magic_c', def:seed%4, hp:1+seed%7,
      res:seed%11, damageTaken:seed%3,
      abilities:{haste:seed%3===0, immolation:seed%5===0},
      dosSpecial:{magnitude:1+seed%4, flags:{stoningTouch:seed%7===0,
        deathTouch:seed%8===0, lifeSteal:false, poison:seed%4===0,
        holyBonus:false, resistanceToAll:false}}},
    b: {race:'Barbarian', figs:1+seed%4, atk:seed%5, def:seed%7,
      hp:2+seed%7, res:(seed*3)%11, damageTaken:seed%4,
      abilities:{blur:seed%4===1, invulnerability:seed%5===1,
        magicImmunity:seed%6===1}},
    rangedCheck:true, rangedDist:2,
  };
}
const rows = [], counts = {};
for (const [name, input] of Object.entries(cases)) {
  const card = realm.presetToCardState(name, structuredClone(input),
    {version:'mom_1.31', origin:'authored'});
  const click = realm.portResolvePrepared(realm.portPrepareCards(card.a, card.b, card.globals));
  if (!click.supported) continue;
  const plan = realm.compileCompactMeleePlan(click.a, click.b, 'mom_1.31');
  counts[plan.tag] = (counts[plan.tag] || 0) + 1;
  if (plan.tag !== 'ranged') continue;
  const candidate = realm.solveCompactMeleeJs(plan);
  const reference = realm.resolveCombat(click.a, click.b,
    {version:'mom_1.31', outputMode:'means'});
  const delta = candidate.tag === 'exact' && !reference.unsupported
    ? Math.max(Math.abs(candidate.meanDmgToA-reference.meanDmgToA),
      Math.abs(candidate.meanDmgToB-reference.meanDmgToB)) : null;
  rows.push({name, tag:candidate.tag, delta,
    candidate:candidate.tag === 'exact' ? [candidate.meanDmgToA,candidate.meanDmgToB] : candidate.reason,
    reference:reference.unsupported || [reference.meanDmgToA,reference.meanDmgToB]});
}
console.log(JSON.stringify({counts,rows},null,2));
