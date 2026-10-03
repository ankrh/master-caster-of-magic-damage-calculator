// INSTRUMENT: exact combat resolution timings and means; read by calculator maintainers.
'use strict';
const { performance } = require('perf_hooks');
const { realm } = require('./preset_evaluation').prepareRealm('mom_1.31');
let construction;
let storedDistributions;
const assemble = globalThis.assembleTouchOutcomes;
globalThis.assembleTouchOutcomes = (...args) => {
  const outcomes = assemble(...args);
  construction.attacks++;
  construction.groups += outcomes.groups.length;
  for (const group of outcomes.groups) for (const branch of group.branches) {
    construction.branches++;
    construction.expandedDraws += branch.distribution.length;
    if (!storedDistributions.has(branch.distribution)) {
      storedDistributions.add(branch.distribution);
      construction.storedDraws += branch.distribution.length;
    }
  }
  return outcomes;
};
const convolve = globalThis.convolveAttackDistributions;
globalThis.convolveAttackDistributions = (first, second, ...rest) => {
  construction.convolutions++;
  construction.independentPairs += first.length * second.length;
  return convolve(first, second, ...rest);
};
const repeat = globalThis.convolveConditionalAttacks;
globalThis.convolveConditionalAttacks = (first, continuation, ...rest) => {
  const result = repeat(first, prior => {
    construction.continuations++;
    const next = continuation(prior);
    for (const after of next.groups) for (const a of prior.branches) for (const b of after.branches) {
      construction.shiftPairs++;
      construction.unfactoredPairs += a.distribution.length * b.distribution.length;
    }
    return next;
  }, ...rest);
  construction.repeatGroups += result.groups.length;
  for (const group of result.groups) for (const branch of group.branches) {
    construction.repeatBranches++;
    construction.remainingDraws += branch.distribution.length;
  }
  return result;
};
const ordinary = { race: 'Barbarian', figs: 4, atk: 4, def: 4, hp: 3, res: 5,
  abilities: { haste: true } };
const cases = {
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
// A named case can be isolated under node --cpu-prof without timing the whole instrument.
const selected = process.argv[2];
const repetitions = Number(process.argv[3] || 4);
const outputMode = process.argv[4] || 'means';
if ((selected && !Object.hasOwn(cases, selected)) || !Number.isInteger(repetitions) || repetitions < 1
    || !['means', 'full'].includes(outputMode)) {
  throw new Error('Usage: node tools/solver_profile.js [case-name] [positive repetition count] [means|full]');
}
for (const [name, preset] of Object.entries(cases)) {
  if (selected && selected !== name) continue;
  const state = realm.presetToCardState(name, preset, { version: 'mom_1.31', origin: 'authored' });
  const click = realm.portResolvePrepared(realm.portPrepareCards(state.a, state.b, state.globals));
  if (!click.supported) {
    console.log(JSON.stringify({ name, unsupported: click.unsupported }));
    continue;
  }
  const ms = [];
  let result;
  for (let run = 0; run < repetitions; run++) {
    storedDistributions = new Set();
    construction = { attacks: 0, groups: 0, branches: 0, expandedDraws: 0, storedDraws: 0,
      convolutions: 0, independentPairs: 0, continuations: 0, shiftPairs: 0,
      unfactoredPairs: 0, repeatGroups: 0, repeatBranches: 0, remainingDraws: 0 };
    const start = performance.now();
    // Each resolution creates fresh complete-attack caches; warm runs only reuse JIT
    // compilation, immutable probability kernels and native preparation transitions.
    result = realm.resolveCombat(click.a, click.b, { version: state.globals.version,
      isRanged: state.globals.rangedCheck, wallOfFire: state.globals.wallOfFire,
      ...(outputMode === 'means' ? {outputMode} : {}) });
    ms.push(performance.now() - start);
  }
  construction.avoidedDrawCopies = construction.expandedDraws - construction.storedDraws;
  if (outputMode === 'full') result = {meanDmgToA: realm.expectedDamage(result.totalDmgToA),
    meanDmgToB: realm.expectedDamage(result.totalDmgToB), aRemHP: result.aRemHP, bRemHP: result.bRemHP};
  console.log(JSON.stringify({ name, outputMode, coldMs: ms[0], warmMs: ms.slice(1), construction, result }));
}
