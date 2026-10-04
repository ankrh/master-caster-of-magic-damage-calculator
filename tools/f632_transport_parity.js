// INSTRUMENT: compares full-table and selected-row matchup facts; read by F632 implementers.
'use strict';
const vm = require('vm');
const { performance } = require('perf_hooks');
const { loadPresetSourcesIntoRealm } = require('./calculator_sources');
const { portGlobals131 } = require('./unit_checks/assertions');

loadPresetSourcesIntoRealm();
const { dosCreatePreparationContext, dosPrepareUnit, dosMatchPreparedUnits } =
  vm.runInThisContext('({dosCreatePreparationContext, dosPrepareUnit, dosMatchPreparedUnits})');
const roster = vm.runInThisContext('rosterRecordsForVersion("mom_1.31")');
const makeRoster = vm.runInThisContext(`(row, side) => applyVersionGating(
  applyRosterUnit(presetDefaultCardState(side, 'mom_1.31'), row, 'mom_1.31'), 'mom_1.31')`);
const defaultCard = vm.runInThisContext('presetDefaultCardState');
function strip(prepared) {
  if (!prepared.supported) return prepared;
  const { unit_types, unit_types_bytes, ...g } = prepared.g;
  return Object.freeze({ ...prepared, g: Object.freeze(g) });
}
function facts(result) {
  if (!result.supported) return result.unsupported;
  const { squares, attack, parameters, entryRefusal } = result;
  return { squares, attack, parameters, entryRefusal };
}
function compare(a, b, label) {
  const full = dosMatchPreparedUnits(a, b);
  const selected = dosMatchPreparedUnits(strip(a), strip(b));
  const x = JSON.stringify(facts(full)), y = JSON.stringify(facts(selected));
  if (x !== y) throw new Error(`${label}\nfull ${x}\nselected ${y}`);
  return full.supported;
}
let supported = 0, unsupported = 0;
for (const [name, globals] of [
  ['melee', portGlobals131()],
  ['ranged', portGlobals131({ rangedCheck: true, rangedDist: '2' })],
]) {
  const context = dosCreatePreparationContext(makeRoster(roster[0], 'a'),
    makeRoster(roster[0], 'b'), globals);
  const a = roster.map(row => dosPrepareUnit(makeRoster(row, 'a'), 'a', context));
  const b = roster.map(row => dosPrepareUnit(makeRoster(row, 'b'), 'b', context));
  const start = performance.now();
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    if (compare(a[i], b[j], `${name} ${roster[i].name}/${roster[j].name}`)) supported++;
    else unsupported++;
  }
  console.log(name, `${a.length}x${b.length}`, 'ms', Math.round(performance.now() - start));
}
function custom(side, fields) {
  const base = defaultCard(side, 'mom_1.31');
  return { ...base, ...fields, abilities: { ...base.abilities, ...fields.abilities },
    dosSpecial: { ...base.dosSpecial, ...fields.dosSpecial,
      flags: { ...base.dosSpecial.flags, ...fields.dosSpecial?.flags } } };
}
for (const [name, af, bf, gf] of [
  ['distinct custom rows', { atk: '8', hp: '3' }, { atk: '1', hp: '7' }, {}],
  ['custom Life Steal', { dmg: '2', hp: '4' },
    { hp: '3', dosSpecial: { magnitude: 1, flags: { lifeSteal: true } } }, {}],
  ['custom city refusal', { cityPosition: 'outside' },
    { cityPosition: 'wall' }, { cityWalls: 'intact', rangedCheck: true, rangedDist: '99' }],
]) {
  const a = custom('a', af), b = custom('b', bf);
  const context = dosCreatePreparationContext(a, b, portGlobals131(gf));
  if (compare(dosPrepareUnit(a, 'a', context), dosPrepareUnit(b, 'b', context), name)) supported++;
  else unsupported++;
}
console.log(JSON.stringify({ supported, unsupported, differences: 0 }));
