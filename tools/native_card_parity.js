// scaffolding — delete when F658 closes
//
// The card click resolved by the native module (dosNativeCardResolve, Calculator/dos_native.js)
// against the JavaScript port's, over every supported MoM 1.31 fixture, on the same prepared
// units. The whole decoded native result must deep-equal resolveCombat's (Calculator/combat.js,
// with its rider chains) beside the click the port publishes for it, each side's `dos` half of
// portResolvePrepared (Calculator/dos_run.js) as the native result's `click`: the refusal, the
// totals, destroyed probabilities, Life Steal, categories, HP figures and elimination
// transitions, every phase row with its label, attack labels, marginals and riders with their
// hover chains, the ranged volley's riders, and each side's attack calls with their rolls,
// realms and chains, Cause Fear checks, exchange, Wall of Fire call, tests, record and healing
// source. Distributions compare bin by bin, with their mean and spread, within TOLERANCE; a
// non-integer number within TOLERANCE; anything else exactly. Each side's prepared stat view
// (dosPreparedStatView) must deep-equal the stat half of the port's click view. A fixture either
// port leaves unsupported counts as unsupported and must be unsupported in both.
// Documented divergences, where the native card is the faithful one, compared without them and
// listed:
// - The JavaScript port publishes a Cause Fear check of B on A (`dos.fear` on B) that MoM 1.31's
//   BU_AttackTarget never makes. It is dropped from B's `dos` half on every melee click; where B
//   causes fear (`defenderFearDivergence`) its rows are dropped too: the no-op Defender Cause Fear
//   row removed, its Cause Fear label read as Attacker Cause Fear, and its exchange row omitted
//   where only that row kept it.
// - resolveCombat tests a Black-Sleeping attacker before the click's refusal, so it publishes no
//   refusal where the engine refuses the click (Combat_Click_Grid_Square, 131:0x6D299, after the
//   preparation pass's Black Sleep store; CLAUDE.md, Rulings) and states each side's figure HP
//   where a refusal states its total HP (`sleepShadowsRefusal`): the refusal and HP are not
//   compared there.
// Run: node tools/native_card_parity.js
'use strict';
const vm = require('vm');
const { performance } = require('perf_hooks');
const { loadPresetSourcesIntoRealm } = require('./calculator_sources');

const TOLERANCE = 1e-9;
loadPresetSourcesIntoRealm();
const realm = vm.runInThisContext(`({ PRESETS, TEST_TREE, presetVersionsFromTestTree,
  presetToCardState, portPrepareCards, portResolvePrepared, resolveCombat, dosNativeCardResolve,
  dosPreparedStatView, distributionOffset, distributionStdDev, expectedDamage,
  dosResistanceFailChance })`);

// The bins of `dist` as value -> probability.
function bins(dist) {
  const map = new Map();
  const offset = realm.distributionOffset(dist);
  dist.forEach((p, i) => { if (p) map.set(i + offset, p); });
  return map;
}
function distDiffers(x, y) {
  if (!Array.isArray(x) || !Array.isArray(y)) return 'not both distributions';
  const a = bins(x), b = bins(y);
  for (const value of new Set([...a.keys(), ...b.keys()])) {
    const d = Math.abs((a.get(value) || 0) - (b.get(value) || 0));
    if (!(d <= TOLERANCE)) return `bin ${value}: ${a.get(value) || 0} vs ${b.get(value) || 0}`;
  }
  for (const [what, moment] of [['mean', realm.expectedDamage], ['sd', realm.distributionStdDev]]) {
    const d = Math.abs(moment(x) - moment(y));
    if (!(d <= TOLERANCE)) return `${what}: ${moment(x)} vs ${moment(y)}`;
  }
  return null;
}

// The keys whose values are distributions, and the objects whose every value is one.
const DIST_KEYS = new Set(['totalDmgToA', 'totalDmgToB', 'atkDist', 'defDist', 'dist']);
const DIST_MAPS = new Set(['aPostCombatCategoryDists', 'bPostCombatCategoryDists']);

// The first difference between `x` and `y` at `path`, or null.
function deepDiff(x, y, path = '', key = '', parentKey = '') {
  if (DIST_KEYS.has(key) || DIST_MAPS.has(parentKey)) {
    const why = distDiffers(x, y);
    return why && `${path}: ${why}`;
  }
  if (typeof x === 'number' && typeof y === 'number') {
    // -0 equals 0: the port's `-Math.abs(0)` modifiers are -0.
    if (x === y || (Number.isNaN(x) && Number.isNaN(y))
        || (!(Number.isInteger(x) && Number.isInteger(y))
        && Math.abs(x - y) <= TOLERANCE)) return null;
    return `${path}: ${x} vs ${y}`;
  }
  if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') {
    return Object.is(x, y) ? null : `${path}: ${JSON.stringify(x)} vs ${JSON.stringify(y)}`;
  }
  if (Array.isArray(x) !== Array.isArray(y)) return `${path}: array vs object`;
  if (Array.isArray(x)) {
    if (x.length !== y.length) return `${path}: length ${x.length} vs ${y.length}`;
    for (let i = 0; i < x.length; i++) {
      const why = deepDiff(x[i], y[i], `${path}[${i}]`, '', key);
      if (why) return why;
    }
    return null;
  }
  const keys = obj => Object.keys(obj).filter(k => obj[k] !== undefined).sort();
  const xk = keys(x), yk = keys(y);
  if (xk.join() !== yk.join()) return `${path}: keys ${xk.join()} vs ${yk.join()}`;
  for (const k of xk) {
    const why = deepDiff(x[k], y[k], `${path}.${k}`, k, key);
    if (why) return why;
  }
  return null;
}

// The rows resolveCombat publishes without its Cause Fear check of B on A (the documented
// divergence above), and whether that changes them.
function withoutDefenderFear(js, click) {
  const rows = js.phases || [];
  const ranged = !!(click.a.dos.exchange && click.a.dos.exchange.ranged);
  if (ranged || !(click.b.dos.fear && click.b.dos.fear.fears)) return { rows, changed: false };
  const aFear = click.a.dos.fear;
  const selfFear = !!(aFear && aFear.fears && aFear.roll
    && realm.dosResistanceFailChance(aFear.roll) > 0);
  if (selfFear) return { rows, changed: false };
  let adjusted = rows.filter(row => !(row.mode === 'feared' && row.label === 'Defender Cause Fear'))
    .map(row => row.mode === 'feared' && row.label === 'Cause Fear'
      ? { ...row, label: 'Attacker Cause Fear' } : row);
  const firstStrike = adjusted.some(row => row.attackLabels
    && row.attackLabels.def === 'First Strike');
  const exchange = adjusted[adjusted.length - 1];
  const counterHasted = click.b.dos.haste && !!click.b.dos.calls.melee;
  if (!firstStrike && exchange && adjusted.length === 1 && !click.a.dos.haste && !counterHasted
      && (exchange.riders || []).every(rider => rider.key === 'melee')) adjusted = [];
  return { rows: adjusted, changed: JSON.stringify(adjusted.map(row => row.label))
    !== JSON.stringify(rows.map(row => row.label)) };
}

// The JavaScript port's card result as the native one is published: resolveCombat's result and
// each side's `dos` half as `click`, with the documented divergences taken out of both.
function expectedOf(name, js, click, native, counts) {
  const expected = { ...js, click: { a: click.a.dos, b: { ...click.b.dos } } };
  const actual = { ...native };
  if (click.b.dos.fear) {
    counts.bFearChecks++;
    expected.click.b.fear = null;
  }
  const { rows, changed } = withoutDefenderFear(js, click);
  if (changed) counts.defenderFearDivergence.push(name);
  expected.phases = rows.length ? rows : null;
  if (click.a.dos.blackSleep && !js.refusal && native.refusal) {
    counts.sleepShadowsRefusal.push(name);
    for (const key of ['refusal', 'aHP', 'bHP']) { delete expected[key]; delete actual[key]; }
  }
  return { expected, actual };
}

const counts = { fixtures: 0, pending: 0, compared: 0, refused: 0, unsupported: 0, phaseRows: 0,
  riderRows: 0, chainedRiderRows: 0, calls: 0, bFearChecks: 0, sleepShadowsRefusal: [],
  defenderFearDivergence: [], mismatched: 0 };
const failures = [];
const timings = [];
const presetVersions = realm.presetVersionsFromTestTree(realm.TEST_TREE);
for (const [name, preset] of Object.entries(realm.PRESETS)) {
  const state = realm.presetToCardState(name, preset, { version: 'mom_1.31', presetVersions });
  if (state.globals.version !== 'mom_1.31') continue;
  counts.fixtures++;
  const prepared = realm.portPrepareCards(state.a, state.b, state.globals, { trace: true });
  const click = realm.portResolvePrepared(prepared);
  if (!click.supported) { counts.pending++; continue; }
  const found = [];
  for (const side of ['a', 'b']) {
    const { dos, ...stats } = click[side];
    const why = deepDiff(stats, realm.dosPreparedStatView(prepared[side]), `${side} stat view`);
    if (why) found.push(why);
  }
  let start = performance.now();
  const js = realm.resolveCombat(click.a, click.b, { isRanged: state.globals.rangedCheck,
    version: state.globals.version, wallOfFire: state.globals.wallOfFire,
    chaosConjunction: state.globals.chaosConjunction, riderChains: true });
  const jsMs = performance.now() - start;
  start = performance.now();
  const native = realm.dosNativeCardResolve(prepared.a, prepared.b);
  const nativeMs = performance.now() - start;
  timings.push({ name, jsMs, nativeMs });
  if (js.unsupported || native.unsupported) {
    counts.unsupported++;
    if (!js.unsupported || !native.unsupported) {
      found.push(`unsupported: JS ${JSON.stringify(js.unsupported)}, `
        + `native ${JSON.stringify(native.unsupported)}`);
    }
  } else {
    counts.compared++;
    if (native.refusal) counts.refused++;
    const { expected, actual } = expectedOf(name, js, click, native, counts);
    const rows = [...(expected.phases || []).flatMap(row => row.riders || []),
      ...(expected.riders || [])];
    counts.phaseRows += (expected.phases || []).length;
    counts.riderRows += rows.length;
    counts.chainedRiderRows += rows.filter(row => row.chains).length;
    counts.calls += ['a', 'b'].reduce((sum, side) =>
      sum + Object.keys(expected.click[side].calls).length, 0);
    const why = deepDiff(expected, actual, 'card');
    if (why) found.push(why);
  }
  if (found.length) { counts.mismatched++; failures.push({ name, failures: found }); }
}

console.log(JSON.stringify(counts));
const round = ms => Math.round(ms * 10) / 10;
const total = key => round(timings.reduce((sum, t) => sum + t[key], 0));
console.log(`time: JS ${total('jsMs')} ms, native ${total('nativeMs')} ms summed`);
for (const t of [...timings].sort((x, y) => y.nativeMs - x.nativeMs).slice(0, 5)) {
  console.log(`  slowest native: ${t.name}: JS ${round(t.jsMs)} ms, native ${round(t.nativeMs)} ms`);
}
for (const failure of failures.slice(0, 30)) {
  console.error(`FAIL ${failure.name}: ${failure.failures.slice(0, 6).join('; ')}`);
}
if (!counts.compared) {
  console.error('native_card_parity: no fixture was compared.');
  process.exit(1);
}
if (failures.length) {
  console.error(`native_card_parity: ${failures.length} fixture(s) differ.`);
  process.exit(1);
}
console.log('native_card_parity: the native card equals the JavaScript port on every compared fixture.');
