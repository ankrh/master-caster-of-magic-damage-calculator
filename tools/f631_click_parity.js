// INSTRUMENT: compare direct and full-port click queries; read by F631 implementers.
'use strict';
const { performance } = require('perf_hooks');
const vm = require('vm');
const { loadPresetSourcesIntoRealm } = require('./calculator_sources');
const { portGlobals131 } = require('./unit_checks/assertions');
loadPresetSourcesIntoRealm();
const ctx = vm.runInThisContext('({dosCreatePreparationContext, dosPrepareUnit, dosMatchPreparedUnits})');
const roster = vm.runInThisContext('rosterRecordsForVersion("mom_1.31")');
const makeRoster = vm.runInThisContext(`(row, side) => applyVersionGating(
  applyRosterUnit(presetDefaultCardState(side, 'mom_1.31'), row, 'mom_1.31'), 'mom_1.31')`);
const defaultCard = vm.runInThisContext('presetDefaultCardState');
function portCard131(side, fields) {
  const base = defaultCard(side, 'mom_1.31');
  const { abilities, identity, ...rest } = fields;
  return { ...base, ...Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, String(v)])),
    abilities: { ...base.abilities, ...abilities }, identity: { ...base.identity, ...identity } };
}
const state = (row, side) => makeRoster(row, side);
const cases = [
  ['open melee', portGlobals131()],
  ['open ranged', portGlobals131({ rangedCheck: true, rangedDist: '2' })],
  ['city intact', portGlobals131({ cityWalls: 'intact' })],
  ['city damaged', portGlobals131({ cityWalls: 'damaged' })],
  ['dark city ranged', portGlobals131({ cityWalls: 'intact', wallOfDarkness: true,
    rangedCheck: true, rangedDist: '2' })],
];
const targeted = [
  ['hidden', { rtb: 4, rtbType: 'missile' }, { abilities: { invisibility: true } },
    { rangedCheck: true, rangedDist: '2' }],
  ['hidden near', {}, { abilities: { invisibility: true } }, {}],
  ['illusion reveal', { abilities: { illusionImmunity: true } },
    { abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' }],
  ['overlap', {}, {}, {}],
  ['gate', { cityPosition: 'outside' }, { cityPosition: 'wall' }, { cityWalls: 'intact' }],
  ['wall crusher', { cityPosition: 'outside', abilities: { wallCrusher: true } },
    { cityPosition: 'wall' }, { cityWalls: 'intact', rangedCheck: true, rangedDist: '2' }],
  ['hidden wall', { cityPosition: 'outside', rtb: 4, rtbType: 'missile' },
    { cityPosition: 'wall', abilities: { invisibility: true } },
    { cityWalls: 'intact', rangedCheck: true, rangedDist: '2' }],
];
let checked = 0, skipped = 0;
function compare(a, b, label) {
  if (!a.supported || !b.supported) { skipped++; return; }
  const direct = ctx.dosMatchPreparedUnits(a, b);
  const oracle = ctx.dosMatchPreparedUnits(a, b, { clickOracle: true });
  if (!direct.supported || !oracle.supported) {
    if (JSON.stringify(direct) !== JSON.stringify(oracle)) throw Error(label + ' support differs');
    skipped++; return;
  }
  const facts = run => ({ squares: run.squares, attack: run.attack,
    parameters: run.parameters, entryRefusal: run.entryRefusal });
  const x = JSON.stringify(facts(direct));
  const y = JSON.stringify(facts(oracle));
  if (x !== y) throw Error(label + '\ndirect ' + x + '\noracle ' + y);
  checked++;
  return direct;
}
for (const [name, globals] of process.env.F631_TARGETED_ONLY === '1' ? [] : cases) {
  const aa = state(roster[0], 'a'), bb = state(roster[0], 'b');
  const fixed = ctx.dosCreatePreparationContext(aa, bb, globals);
  const a = roster.map(row => ctx.dosPrepareUnit(state(row, 'a'), 'a', fixed));
  const b = roster.map(row => ctx.dosPrepareUnit(state(row, 'b'), 'b', fixed));
  const start = performance.now();
  for (let i = 0; i < roster.length; i++) {
    for (let j = 0; j < roster.length; j++) compare(a[i], b[j], name + ' ' + roster[i].name + '/' + roster[j].name);
  }
  console.log(name, roster.length + 'x' + roster.length, 'checked', checked, 'skipped', skipped,
    'ms', Math.round(performance.now() - start));
}
for (const [name, af, bf, gf] of targeted) {
  const a = portCard131('a', af), b = portCard131('b', bf);
  const fixed = ctx.dosCreatePreparationContext(a, b, portGlobals131(gf));
  const run = compare(ctx.dosPrepareUnit(a, 'a', fixed), ctx.dosPrepareUnit(b, 'b', fixed), name);
  if (name === 'hidden' && run.attack?.stopped !== 'Combat_Click_Grid_Square@mom131:0x6D3C1') {
    throw Error('hidden target must refuse before attack');
  }
  if (name === 'gate' && (!run.attack?.attack || run.attack.attack.refused)) {
    throw Error('gate target must reach attack');
  }
}
console.log('TOTAL', {checked, skipped, targeted: targeted.length});
