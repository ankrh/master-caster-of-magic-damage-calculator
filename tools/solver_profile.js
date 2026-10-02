// INSTRUMENT: exact combat resolution timings and means; read by calculator maintainers.
'use strict';
const { performance } = require('perf_hooks');
const { realm } = require('./preset_evaluation').prepareRealm('mom_1.31');
let construction;
const assemble = globalThis.assembleTouchOutcomes;
globalThis.assembleTouchOutcomes = (...args) => {
  const outcomes = assemble(...args);
  const distributions = new Set();
  construction.attacks++;
  construction.groups += outcomes.groups.length;
  for (const group of outcomes.groups) for (const branch of group.branches) {
    construction.branches++;
    construction.expandedDraws += branch.distribution.length;
    distributions.add(branch.distribution);
  }
  for (const distribution of distributions) construction.storedDraws += distribution.length;
  return outcomes;
};
const ordinary = { race: 'Barbarian', figs: 4, atk: 4, def: 4, hp: 3, res: 5,
  abilities: { haste: true } };
const cases = {
  ordinaryHaste: { a: ordinary, b: ordinary },
  hasteComplexThrownDefenderGaze: realm.PRESETS.hasteComplexThrownDefenderGaze,
  wraithGorgon: { aUnitName: 'Wraiths', bUnitName: 'Gorgons' },
  berserkerDeathKnight: { aUnitName: 'Berserkers', bUnitName: 'Death Knights' },
  spearmenHasteWraith: { aUnitName: 'Barbarian Spearmen', bUnitName: 'Wraiths',
    a: { abilities: { haste: true } }, b: { abilities: { haste: true } } },
};
// A named case can be isolated under node --cpu-prof without timing the whole instrument.
const selected = process.argv[2];
const repetitions = Number(process.argv[3] || 4);
if ((selected && !Object.hasOwn(cases, selected)) || !Number.isInteger(repetitions) || repetitions < 1) {
  throw new Error('Usage: node tools/solver_profile.js [case-name] [positive repetition count]');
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
    construction = { attacks: 0, groups: 0, branches: 0, expandedDraws: 0, storedDraws: 0 };
    const start = performance.now();
    // Each resolution creates fresh complete-attack caches; warm runs only reuse JIT
    // compilation, immutable probability kernels and native preparation transitions.
    result = realm.resolveCombat(click.a, click.b, { version: state.globals.version, outputMode: 'means' });
    ms.push(performance.now() - start);
  }
  construction.avoidedDrawCopies = construction.expandedDraws - construction.storedDraws;
  console.log(JSON.stringify({ name, coldMs: ms[0], warmMs: ms.slice(1), construction, result }));
}
