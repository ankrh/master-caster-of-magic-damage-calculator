// INSTRUMENT: shared matchup inputs for solver measurements; read by profiling instruments.
'use strict';
module.exports = realm => {
  const ordinary = { race: 'Barbarian', figs: 4, atk: 4, def: 4, hp: 3, res: 5,
    abilities: { haste: true } };
  return {
    ordinaryHaste: { a: ordinary, b: ordinary },
    ordinaryRangedHaste: { a: {...ordinary, rtbType: 'missile', rtb: 4}, b: ordinary,
      rangedCheck: true, rangedDist: 2 },
    lifeStealHasteRestoresFigure: realm.PRESETS.lifeStealHasteRestoresFigureMoM131,
    lifeStealCounterHasteFigures: realm.PRESETS.lifeStealCounterHasteFiguresMoM131,
    hasteComplexThrownDefenderGaze: realm.PRESETS.hasteComplexThrownDefenderGaze,
    wraithGorgon: { aUnitName: 'Wraiths', bUnitName: 'Gorgons' },
    berserkerDeathKnight: { aUnitName: 'Berserkers', bUnitName: 'Death Knights' },
    spearmenHasteWraith: { aUnitName: 'Barbarian Spearmen', bUnitName: 'Wraiths',
      a: { abilities: { haste: true } }, b: { abilities: { haste: true } } },
  };
};
