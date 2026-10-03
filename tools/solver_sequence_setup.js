// INSTRUMENT: shared worker-like cross-opponent setup; read by solver profiling instruments.
'use strict';
module.exports = realm => {
  const native = require('vm').runInThisContext(`({dosCreatePreparationContext,dosPrepareUnit,
    dosPreparedTransport,dosRestorePreparedTransport})`);
  const base = require('./solver_profile_cases')(realm).spearmenHasteWraith;
  const names = ['Barbarian Spearmen', 'Barbarian Swordsmen', 'Berserkers'];
  const states = names.map(aUnitName => realm.presetToCardState(aUnitName,
    {...base, aUnitName}, {version:'mom_1.31', origin:'authored'}));
  const context = native.dosCreatePreparationContext(states[0].a, states[0].b, states[0].globals);
  const preparations = native.dosRestorePreparedTransport(structuredClone(native.dosPreparedTransport({
    attackers: states.map(state => native.dosPrepareUnit(state.a, 'a', context)),
    defender: native.dosPrepareUnit(states[0].b, 'b', context),
  })));
  return {names, click(index) {
    const result = realm.portResolvePrepared({a: preparations.attackers[index], b: preparations.defender});
    const globals = states[index].globals;
    return {...result, options: {version: globals.version, isRanged: globals.rangedCheck,
      wallOfFire: globals.wallOfFire, chaosConjunction: globals.chaosConjunction}};
  }};
};
