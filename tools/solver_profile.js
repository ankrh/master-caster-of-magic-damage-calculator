// INSTRUMENT: exact combat resolution timings and means; read by calculator maintainers.
'use strict';
const { performance } = require('perf_hooks');
const { realm } = require('./preset_evaluation').prepareRealm('mom_1.31');
const ordinary = { race: 'Barbarian', figs: 4, atk: 4, def: 4, hp: 3, res: 5,
  abilities: { haste: true } };
const cases = {
  ordinaryHaste: { a: ordinary, b: ordinary },
  hasteComplexThrownDefenderGaze: realm.PRESETS.hasteComplexThrownDefenderGaze,
  wraithGorgon: { aUnitName: 'Wraiths', bUnitName: 'Gorgons' },
  berserkerDeathKnight: { aUnitName: 'Berserkers', bUnitName: 'Death Knights' },
};
for (const [name, preset] of Object.entries(cases)) {
  const state = realm.presetToCardState(name, preset, { version: 'mom_1.31', origin: 'authored' });
  const click = realm.portResolvePrepared(realm.portPrepareCards(state.a, state.b, state.globals));
  if (!click.supported) {
    console.log(JSON.stringify({ name, unsupported: click.unsupported }));
    continue;
  }
  const ms = [];
  let result;
  for (let run = 0; run < 4; run++) {
    const start = performance.now();
    // Each resolution creates fresh complete-attack caches; warm runs only reuse JIT
    // compilation, immutable probability kernels and native preparation transitions.
    result = realm.resolveCombat(click.a, click.b, { version: state.globals.version, outputMode: 'means' });
    ms.push(performance.now() - start);
  }
  console.log(JSON.stringify({ name, coldMs: ms[0], warmMs: ms.slice(1), result }));
}
