// INSTRUMENT: shared matchup inputs for solver measurements; read by profiling instruments.
'use strict';
module.exports = realm => {
  const single = { race: 'Barbarian', figs: 1, atk: 4, def: 4, hp: 20, res: 5 };
  const ordinary = { race: 'Barbarian', figs: 4, atk: 4, def: 4, hp: 3, res: 5,
    abilities: { haste: true } };
  return {
    singleFigure: { a: single, b: single },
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
    // Deliberately severe custom inputs, not a claim of a global slowest matchup.
    customHeavyLifeSteal: {
      a: { race: 'Barbarian', figs: 8, atk: 12, def: 12, hp: 8, res: 5,
        abilities: { haste: true }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
      b: { race: 'Barbarian', figs: 8, atk: 12, def: 12, hp: 8, res: 5,
        abilities: { haste: true }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    },
  };
};
