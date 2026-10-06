// scaffolding — delete when F658 closes
//
// The card click resolved by the native module (dosNativeCardResolve, Calculator/dos_native.js)
// against the JavaScript port's (resolveCombat, Calculator/combat.js), over every supported MoM 1.31
// fixture, on the same prepared units: the refusal; each side's total-damage distribution, every
// bin within TOLERANCE, and its mean and spread; the destroyed probabilities; Life Steal's drained
// and healed expectations; the post-combat category means and distributions; each side's HP,
// figures, remaining HP and elimination transition; and every phase row, in order: its label,
// and either its Cause Fear figures removed, or its two marginals, destroyed probabilities,
// attack labels and riders, each rider's key, side, quantity and histogram (its hover chains are
// F653's); and a ranged volley's riders and attack labels. A fixture either port leaves
// unsupported counts as unsupported and must be unsupported in both.
// Documented divergence: the JavaScript port publishes a Cause Fear check of B on A (`bFear`,
// resolveCombat) that MoM 1.31's BU_AttackTarget never makes, so the native card has no Cause Fear
// row or label of it. Where B causes fear, the JavaScript rows are compared without it: its no-op
// Defender Cause Fear row dropped, its Cause Fear label read as Attacker Cause Fear, and its
// exchange row omitted where only that row kept it; a fixture the adjustment changes is listed.
// resolveCombat tests a Black-Sleeping attacker before the click's refusal, so it publishes no
// refusal where the engine refuses the click (Combat_Click_Grid_Square, 131:0x6D299, after the
// preparation pass's Black Sleep store; CLAUDE.md, Rulings) and states each side's figure HP where
// a refusal states its total HP; those fixtures are listed and every number but those is compared.
// Run: node tools/native_card_parity.js
'use strict';
const vm = require('vm');
const { performance } = require('perf_hooks');
const { loadPresetSourcesIntoRealm } = require('./calculator_sources');

const TOLERANCE = 1e-9;
loadPresetSourcesIntoRealm();
const realm = vm.runInThisContext(`({ PRESETS, TEST_TREE, presetVersionsFromTestTree,
  presetToCardState, portPrepareCards, portResolvePrepared, resolveCombat, dosNativeCardResolve,
  distributionOffset, distributionStdDev, expectedDamage, COMBAT_CATEGORY_KEYS,
  dosResistanceFailChance })`);

// The bins of `dist` as value -> probability.
function bins(dist) {
  const map = new Map();
  const offset = realm.distributionOffset(dist);
  dist.forEach((p, i) => { if (p) map.set(i + offset, p); });
  return map;
}
function distDiffers(x, y) {
  if (!Array.isArray(x) || !Array.isArray(y)) return `not both distributions`;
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
function numberDiffers(x, y) {
  if (x === undefined || y === undefined) return x === y ? null : `${x} vs ${y}`;
  return Math.abs(x - y) <= TOLERANCE ? null : `${x} vs ${y}`;
}
function exactDiffers(x, y) {
  return Object.is(x, y) || (Number.isNaN(x) && Number.isNaN(y)) ? null : `${x} vs ${y}`;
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

// The differences between two rider row lists; a row's hover chains are not compared.
function ridersDiffer(at, mine, theirs, check) {
  mine = mine || [];
  theirs = theirs || [];
  check(`${at} rider keys`, exactDiffers(mine.map(r => `${r.key}/${r.side}/${r.quantity}`).join(),
    theirs.map(r => `${r.key}/${r.side}/${r.quantity}`).join()));
  mine.forEach((rider, k) => {
    if (theirs[k] && theirs[k].key === rider.key) {
      check(`${at} rider ${rider.key}/${rider.side}`, distDiffers(rider.dist, theirs[k].dist));
    }
  });
}

function compare(name, js, native, counts, sleeping, click) {
  const failures = [];
  const check = (what, why) => { if (why) failures.push(`${what}: ${why}`); };
  const shadowed = sleeping && !js.refusal && !!native.refusal;
  if (shadowed) counts.sleepShadowsRefusal.push(name);
  else check('refusal', exactDiffers(JSON.stringify(js.refusal || null),
    JSON.stringify(native.refusal || null)));
  for (const side of ['A', 'B']) {
    const p = side.toLowerCase();
    check(`total to ${side}`, distDiffers(js[`totalDmgTo${side}`], native[`totalDmgTo${side}`]));
    check(`${p}DestroyPct`, numberDiffers(js[`${p}DestroyPct`], native[`${p}DestroyPct`]));
    for (const key of ['LifeStealExpected', 'LifeStealRawExpected']) {
      check(p + key, numberDiffers(js[p + key], native[p + key]));
    }
    const jsMean = js[`${p}PostCombatStateMean`], nativeMean = native[`${p}PostCombatStateMean`];
    check(`${p}PostCombatStateMean keys`, exactDiffers(Object.keys(jsMean).join(),
      Object.keys(nativeMean).join()));
    for (const key of Object.keys(jsMean)) {
      check(`${p}PostCombatStateMean.${key}`, numberDiffers(jsMean[key], nativeMean[key]));
    }
    for (const key of realm.COMBAT_CATEGORY_KEYS) {
      check(`${p}PostCombatCategoryDists.${key}`, distDiffers(
        js[`${p}PostCombatCategoryDists`][key], native[`${p}PostCombatCategoryDists`][key]));
    }
    for (const key of shadowed ? ['RemHP', 'Alive'] : ['RemHP', 'HP', 'Alive']) {
      check(p + key, exactDiffers(js[p + key], native[p + key]));
    }
    check(`${p}PostElimination`, exactDiffers(JSON.stringify(js[`${p}PostElimination`]),
      JSON.stringify(native[`${p}PostElimination`])));
  }
  const { rows: jsRows, changed } = withoutDefenderFear(js, click);
  if (changed) counts.defenderFearDivergence.push(name);
  const nativeRows = native.phases || [];
  check('phases', exactDiffers(jsRows.length ? 'rows' : 'null', native.phases ? 'rows' : 'null'));
  check('phase rows', exactDiffers(jsRows.length, nativeRows.length));
  jsRows.forEach((row, j) => {
    const theirs = nativeRows[j];
    if (!theirs) return;
    counts.phaseRows++;
    const at = `phase ${j} (${row.label} / ${theirs.label})`;
    check(`${at} label`, exactDiffers(row.label, theirs.label));
    check(`${at} mode`, exactDiffers(row.mode, theirs.mode));
    check(`${at} atkDist`, distDiffers(row.atkDist, theirs.atkDist));
    check(`${at} defDist`, distDiffers(row.defDist, theirs.defDist));
    if (row.mode === 'feared') { counts.fearRows++; return; }
    for (const key of ['atkDestroyPct', 'defDestroyPct']) {
      check(`${at} ${key}`, numberDiffers(row[key], theirs[key]));
    }
    for (const key of ['atkHP', 'atkHPper', 'atkFigs', 'defHP', 'defHPper', 'defFigs']) {
      check(`${at} ${key}`, exactDiffers(row[key], theirs[key]));
    }
    check(`${at} attackLabels`, exactDiffers(JSON.stringify(row.attackLabels),
      JSON.stringify(theirs.attackLabels)));
    counts.riderRows += (row.riders || []).length;
    ridersDiffer(at, row.riders, theirs.riders, check);
  });
  check('ranged riders present', exactDiffers(!!js.riders, !!native.riders));
  if (js.riders) {
    counts.riderRows += js.riders.length;
    ridersDiffer('ranged', js.riders, native.riders, check);
    check('ranged attackLabels', exactDiffers(JSON.stringify(js.attackLabels),
      JSON.stringify(native.attackLabels)));
  }
  return failures;
}

const counts = { fixtures: 0, pending: 0, compared: 0, refused: 0, unsupported: 0, phaseRows: 0,
  fearRows: 0, riderRows: 0, sleepShadowsRefusal: [], defenderFearDivergence: [], mismatched: 0 };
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
      counts.mismatched++;
      failures.push({ name, failures: [`unsupported: JS ${JSON.stringify(js.unsupported)}, `
        + `native ${JSON.stringify(native.unsupported)}`] });
    }
    continue;
  }
  counts.compared++;
  if (js.refusal) counts.refused++;
  const found = compare(name, js, native, counts, !!click.a.dos.blackSleep, click);
  if (found.length) { counts.mismatched++; failures.push({ name, failures: found }); }
}

console.log(JSON.stringify(counts));
const round = ms => Math.round(ms * 10) / 10;
const total = key => round(timings.reduce((sum, t) => sum + t[key], 0));
console.log(`time: JS ${total('jsMs')} ms, native ${total('nativeMs')} ms summed`);
for (const t of [...timings].sort((x, y) => y.jsMs - x.jsMs).slice(0, 8)) {
  console.log(`  slowest JS: ${t.name}: JS ${round(t.jsMs)} ms, native ${round(t.nativeMs)} ms`);
}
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
