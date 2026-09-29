// INSTRUMENT: MoM 1.31 fixture attack PMFs, the calculator's resolveCombat beside WIZARDS.EXE's own BU_AttackTarget (tools/mom131_attack_oracle.py). Read by whoever implements a new kind of MoM 1.31 damage.
'use strict';

// For each named MoM 1.31 fixture, map both cards onto an engine state with
// tools/mom131_oracle_compare.js's mapping (`specFor`, whose conventions, skips and cast requests
// apply here unchanged), run the game's own attack over it, and set the total damage each side
// takes beside the calculator's `totalDmgToA` / `totalDmgToB` (the engine port's records through
// `resolveCombat`). A fixture the port does not execute yet is skipped as pending. It reports; it
// asserts nothing.
//
// The engine's totals are uncapped (the attacker's with its Wall of Fire damage, and a refused
// attack's none: the oracle's header); they are capped here at the HP the target had entering the
// attack, read off the engine's battle record (Cur_Figures * hits - front_figure_damage), which is
// the cap the project CLAUDE.md states for a published total.
//
// enumerate compares exactly, with each die weighted by its 9-bit residue count (the oracle's
// 'game' weighting), as the calculator weighs 1.31's dice. sample runs the game's own LFSR
// (`--dice game`) and compares with each bin's z = (sampled - calc) / sqrt(calc(1 - calc) / N), or,
// where the calculator expects fewer than RARE_COUNT samples in the bin, with the exact Poisson
// two-sided p of the sampled count; and the mean's z = (sampled - calc) / sqrt(calc variance / N).
// auto (default) enumerates, bounded by --seconds (600) instead of a run count, and samples
// (--samples, 1000000 in auto) a fixture whose enumeration does not finish in that time.
//
// A side agrees when every bin is within 1e-9 (enumerate), or every bin's and the mean's |z| < 4
// and every rare bin's p is at least the two-sided p of |z| = 4 (sample); --all runs every MoM 1.31
// fixture and prints the bins of the disagreeing ones only.
// Apart from the totals, each side's record as the attack leaves it (the oracle's `record_keys`)
// is set beside the calculator's post-combat means, and an enumerated mean more than 1e-9 off is
// reported as a records disagreement.
//
// Usage: node tools/mom131_attack_compare.js fixtureName ... | --all
//          [--mode auto|enumerate|sample] [--samples N] [--seconds S] [--seed S] [--max-runs N]
//          [--json]
// Requires python with unicorn on PATH (see tools/mom131_oracle.py).

const { execFileSync } = require('child_process');
const path = require('path');
const { prepareRealm, resolvePreset, ORIGIN } = require('./preset_evaluation');
const { VERSION, specFor, useRealm } = require('./mom131_oracle_compare');

// The attack-time state `specFor` does not state. Each line is a convention of this instrument:
//   - a is the attacker (unit 0), b the defender (unit 1); b stands `rangedDist` cells away on a
//     ranged attack (Range_To_Battle_Unit is the larger coordinate difference) and 1 otherwise;
//   - the attack is the click: the game's own click handler decides whether it is made and which
//     exchange it is (the oracle's `click`, with its conventions), and a click that makes no
//     attack deals no damage to either side;
//   - a custom row with a ranged attack (`Battle_Unit_Has_Ranged_Attack`'s test, a ranged_type
//     above 0 and below Thrown, `combat.c`:2805-2807) and no Caster flag (USA_CASTER_20 |
//     USA_CASTER_40, `combat.c`:137-138) carries 4 ammunition, and every other custom row none
//     (the project CLAUDE.md's Ruling on a custom card's ammunition); a roster row keeps its own;
//   - 1.31's Haste repeat gate reads battle unit 3's ranged type; the oracle states that slot
//     not magic (its header, and the project CLAUDE.md's Ruling on that read);
//   - a city is stated when a card's `cityPosition` is inside, the `cityWalls` global is not
//     `none`, or Wall of Fire, Wall of Darkness, Cloud of Shadow or Heavenly Light is on. Cloud of
//     Shadow and Heavenly Light are the battlefield's `city_enchantments[]` bytes 0x06 and 0x15,
//     1, which the builder copies from the city record (F425). Its battlefield is the wall words as the
//     combat start leaves them (F413, *Writers of `walled` and `walls[]`*): with walls, `walled` 1
//     with the twelve outer words of the 4x4 1 (2 for `damaged`, a segment Wall Crusher damaged)
//     and the inner four 0; without, `walled` 0 and every word 0. Wall of Fire and Wall of
//     Darkness are `wall_of_fire` and `wall_of_darkness` 1 (F426). The units' squares are, of
//     the pairs of squares of the kinds the cards' positions name (outside the 4x4 at cgx 5..8,
//     cgy 10..13; one of its twelve outer squares; one of its inner four) at the click's distance,
//     taken in row order over the 21x22 grid (the defender's square first), the first on which
//     the game's click handler reaches a BU_AttackTarget call, or the first when none does (the
//     oracle's `cell_candidates`), as the port's conventions state them (`dos_translate.js`). A
//     pair that does not exist is a click the port refuses, which this instrument does not run.
// Returns a skip reason, or nothing.
const RAT_THROWN = 100;                    // combat.c RAT_THROWN
const USA_CASTER_MASK = 0x2000 | 0x4000;  // combat.c USA_CASTER_20 | USA_CASTER_40
const CUSTOM_AMMO = 4;                    // project CLAUDE.md, *Rulings*
function attackState(state, spec) {
  const ranged = !!state.globals.rangedCheck;
  const dist = ranged ? Number(state.globals.rangedDist) : 1;
  if (!Number.isInteger(dist)) return `rangedDist ${state.globals.rangedDist}`;
  const gl = state.globals;
  const word = { none: null, damaged: 2, intact: 1 }[gl.cityWalls || 'none'];
  if (word === undefined) return `cityWalls ${gl.cityWalls}`;
  const cells = [[0, 0], [dist, 0]];
  let candidates = null;
  if (state.a.cityPosition !== 'outside' || state.b.cityPosition !== 'outside' || word !== null
      || gl.wallOfFire || gl.wallOfDarkness || gl.cloudOfShadow || gl.heavenlyLight) {
    const kind = (x, y) => {
      if (x < 5 || x > 8 || y < 10 || y > 13) return 'outside';
      return (x === 6 || x === 7) && (y === 11 || y === 12) ? 'inner' : 'wall';
    };
    const grid = [];
    for (let y = 0; y < 22; y++) for (let x = 0; x < 21; x++) grid.push([x, y]);
    const pairs = [];
    for (const b of grid.filter(([x, y]) => kind(x, y) === state.b.cityPosition)) {
      for (const a of grid.filter(([x, y]) => kind(x, y) === state.a.cityPosition
        && Math.max(Math.abs(x - b[0]), Math.abs(y - b[1])) === dist)) pairs.push([a, b]);
    }
    if (!pairs.length) return `no squares of the positions at distance ${dist}: a refused click`;
    candidates = pairs;
    const w = word || 0;
    spec.battlefield = { walled: word === null ? 0 : 1,
      walls: [w, w, w, w, w, 0, 0, w, w, 0, 0, w, w, w, w, w],
      wall_of_fire: gl.wallOfFire ? 1 : 0, wall_of_darkness: gl.wallOfDarkness ? 1 : 0 };
    const enchantments = {};
    if (gl.cloudOfShadow) enchantments['0x06'] = 1;
    if (gl.heavenlyLight) enchantments['0x15'] = 1;
    spec.combat.city_enchantments = enchantments;
  }
  spec.attack = { attacker: 0, defender: 1, click: 1 };
  if (candidates) spec.attack.cell_candidates = candidates;
  else spec.attack.cells = cells;
  for (const u of spec.units) {
    if (!u.row) continue;
    const ranged = u.row.ranged_type > 0 && u.row.ranged_type < RAT_THROWN;
    u.row.ammo = ranged && !(u.row.Attribs_1 & USA_CASTER_MASK) ? CUSTOM_AMMO : 0;
  }
  return null;
}

function option(args, name, fallback) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}

function capped(pmf, cap) {
  const out = new Array(cap + 1).fill(0);
  for (const [v, p] of Object.entries(pmf)) out[Math.min(Number(v), cap)] += Array.isArray(p) ? p[0] : p;
  return out;
}

const mean = (dist) => dist.reduce((s, p, v) => s + v * p, 0);

const Z_LIMIT = 4;
const P_LIMIT = 6.334e-5;                 // two-sided p of |z| = 4
const RARE_COUNT = 10;                    // expected samples below which a bin takes the exact test
const SECONDS = 600;                      // auto: the enumeration's wall-time bound
const AUTO_SAMPLES = 1000000;             // auto: the samples of a fixture that does not enumerate

// ln k! for an integer k >= 0.
function logFactorial(k) {
  let s = 0;
  for (let i = 2; i <= k; i++) s += Math.log(i);
  return s;
}

// The exact two-sided p of a count `k` where a Poisson count of mean `lambda` is expected.
function poissonTwoSided(k, lambda) {
  if (lambda === 0) return k === 0 ? 1 : 0;
  const pmf = (i) => Math.exp(i * Math.log(lambda) - lambda - logFactorial(i));
  let tail = 0;
  if (k >= lambda) {
    for (let i = k; ; i++) {
      const p = pmf(i);
      tail += p;
      if (i > lambda && p < tail * 1e-12) break;
    }
  } else {
    for (let i = 0; i <= k; i++) tail += pmf(i);
  }
  return Math.min(1, 2 * tail);
}

// `fail` is whether the side disagrees; `worst` is the largest |dp| (enumerate) or |z| (sample).
function compareSide(calc, engine, mode, samples) {
  const n = Math.max(calc.length, engine.length);
  const rows = [];
  let worst = 0;
  let fail = false;
  for (let v = 0; v < n; v++) {
    const c = calc[v] || 0;
    const e = engine[v] || 0;
    const row = { dmg: v, calc: +c.toFixed(6), engine: +e.toFixed(6) };
    if (mode === 'sample') {
      if (c * samples < RARE_COUNT) {
        row.p = poissonTwoSided(Math.round(e * samples), c * samples);
        fail = fail || row.p < P_LIMIT;
      } else {
        const se = Math.sqrt(c * (1 - c) / samples);
        row.z = +((e - c) / se).toFixed(2);
        worst = Math.max(worst, Math.abs(row.z));
      }
    } else {
      worst = Math.max(worst, Math.abs(e - c));
    }
    rows.push(row);
  }
  const out = { rows, worst, calcMean: mean(calc), engineMean: mean(engine) };
  if (mode === 'sample') {
    const variance = calc.reduce((s, p, v) => s + p * (v - out.calcMean) ** 2, 0);
    const se = Math.sqrt(variance / samples);
    out.meanZ = se > 0 ? (out.engineMean - out.calcMean) / se
      : (out.engineMean === out.calcMean ? 0 : Infinity);
    out.worst = Math.max(out.worst, Math.abs(out.meanZ));
    out.fail = fail || out.worst >= Z_LIMIT;
  } else {
    out.fail = worst >= 1e-9;
  }
  return out;
}

// Run the oracle over `spec` by `method`; its parsed output, or { error }.
function runOracle(spec, method, args, samples, seconds) {
  const py = [path.join(__dirname, 'mom131_attack_oracle.py'), '-', '--mode', method];
  if (method === 'sample') py.push('--dice', 'game', '--samples', String(samples));
  if (method === 'enumerate') {
    if (seconds !== undefined) py.push('--seconds', String(seconds));
    const maxRuns = option(args, '--max-runs', seconds !== undefined ? '0' : undefined);
    if (maxRuns !== undefined) py.push('--max-runs', maxRuns);
  }
  const seed = option(args, '--seed', undefined);
  if (seed !== undefined) py.push('--seed', seed);
  try {
    return JSON.parse(execFileSync('python', py, { input: JSON.stringify(spec),
      maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] }).toString());
  } catch (err) {       // a halted run is reported, not hidden
    return { error: String(err.stderr || err.message).trim() };
  }
}

// Each side's record as the attack leaves it, beside the calculator's post-combat means: the
// damage kinds with the attack's damage applied, and Extra_Hits (the oracle's `record_keys`). A
// Life Steal heal is the one write the attack makes to a record, so these pin it.
const RECORD_METRICS = [['regular after the damage', 'regularDamage'],
  ['undeath after the damage', 'undeadDamage'], ['irreversible after the damage', 'irreversibleDamage'],
  ['Extra_Hits', 'extraHits']];
function compareRecords(result, pmfs) {
  const rows = [];
  let worst = 0;
  for (const [side, calc] of [['attacker', result.aPostCombatStateMean],
    ['defender', result.bPostCombatStateMean]]) {
    for (const [key, metric] of RECORD_METRICS) {
      const engine = pmfs[`${side} record ${key}`].mean;
      rows.push({ side, metric, calc: calc[metric], engine });
      worst = Math.max(worst, Math.abs(calc[metric] - engine));
    }
  }
  return { rows, worst };
}

function main() {
  const args = process.argv.slice(2);
  const mode = option(args, '--mode', 'auto');
  if (!['auto', 'enumerate', 'sample'].includes(mode)) throw new Error(`--mode ${mode}`);
  const samples = Number(option(args, '--samples', mode === 'auto' ? AUTO_SAMPLES : 20000));
  const seconds = option(args, '--seconds', mode === 'auto' ? String(SECONDS) : undefined);
  const valued = new Set(['--mode', '--samples', '--seconds', '--seed', '--max-runs']);
  const all = args.includes('--all');
  const { realm, presetVersions } = prepareRealm(VERSION);
  useRealm(realm);
  const names = all
    ? Object.keys(realm.PRESETS).filter(n => (realm.PRESETS[n].version || presetVersions[n]) === VERSION)
    : args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  if (!names.length) throw new Error('name at least one MoM 1.31 fixture, or pass --all');
  const report = [];
  for (const name of names) {
    const preset = realm.PRESETS[name];
    if (!preset) throw new Error(`no fixture ${name}`);
    if ((preset.version || presetVersions[name]) !== VERSION) throw new Error(`${name} is not ${VERSION}`);
    const { state, result, pending } = resolvePreset(realm, name, preset,
      { origin: ORIGIN, version: VERSION });
    if (pending) { report.push({ name, skip: `pending: ${pending.join('; ')}` }); continue; }
    const r = specFor(state);
    if (r.skip) { report.push({ name, skip: r.skip }); continue; }
    const why = attackState(state, r.spec);
    if (why) { report.push({ name, skip: why }); continue; }
    let method = mode === 'sample' ? 'sample' : 'enumerate';
    let out = runOracle(r.spec, method, args, samples, seconds);
    if (mode === 'auto' && out.error && out.error.includes('enumeration exceeds --seconds')) {
      method = 'sample';
      out = runOracle(r.spec, method, args, samples);
    }
    if (out.error) { report.push({ name, error: out.error }); continue; }
    const pmfs = method === 'sample' ? out.sampled : out.game;
    const remaining = (u) => u.Cur_Figures * u.hits - u.front_figure_damage;
    const [ua, ub] = out.units;
    const sides = {
      toB: compareSide(result.totalDmgToB, capped(pmfs['defender total'].pmf, remaining(ub)),
        method, samples),
      toA: compareSide(result.totalDmgToA, capped(pmfs['attacker total'].pmf, remaining(ua)),
        method, samples),
    };
    // The means are compared at the enumeration's tolerance; a sampled mean is not exact.
    const records = compareRecords(result, pmfs);
    report.push({ name, method, spec: r.spec, runs: out.runs, cells: out.cells, sides, records,
      agree: Object.values(sides).every(x => !x.fail),
      recordsAgree: method === 'sample' || records.worst < 1e-9, engineDetail: pmfs });
  }
  if (args.includes('--json')) { console.log(JSON.stringify(report, null, 1)); return; }
  const count = (f) => report.filter(f).length;
  console.log(`MoM 1.31 fixtures: ${names.length}; agree ${count(r => r.agree)}; `
    + `disagree ${count(r => r.sides && !r.agree)}; oracle errors ${count(r => r.error)}; `
    + `skipped ${count(r => r.skip)}; records disagree ${count(r => r.sides && !r.recordsAgree)}`);
  for (const r of report) {
    if (r.skip) { if (!all) console.log(`${r.name}: skipped (${r.skip})`); continue; }
    if (r.error) { console.log(`${r.name}: ORACLE ERROR ${r.error.split(String.fromCharCode(10)).pop()}`); continue; }
    if (all && r.agree && r.recordsAgree) continue;
    console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}`
      + `${r.recordsAgree ? '' : ', RECORDS DISAGREE'}, ${r.method}`
      + `${r.runs ? `, ${r.runs} runs` : `, ${samples} samples`}`
      + `; squares a (${r.cells[0]}), b (${r.cells[1]})`);
    for (const [side, s] of Object.entries(r.sides)) {
      console.log(`  ${side}: mean calc ${s.calcMean.toFixed(4)} engine ${s.engineMean.toFixed(4)}`
        + (s.meanZ !== undefined ? ` (z ${s.meanZ.toFixed(2)})` : '')
        + `; ${r.method === 'sample' ? 'max |z|' : 'max |dp|'} ${s.worst.toExponential(2)}`);
      console.log('    ' + s.rows.filter(x => x.calc || x.engine).map(x => `${x.dmg}: ${x.calc} / ${x.engine}`
        + (x.z !== undefined ? ` (z ${x.z})` : '') + (x.p !== undefined ? ` (p ${x.p.toPrecision(2)})` : ''))
        .join('   '));
    }
    console.log('  records, calc / engine mean: ' + r.records.rows.map(x => `${x.side} ${x.metric} `
      + `${x.calc.toFixed(4)} / ${x.engine.toFixed(4)}`).join('; '));
  }
  if (all) {
    const skipped = {};
    for (const r of report.filter(x => x.skip)) (skipped[r.skip] = skipped[r.skip] || []).push(r.name);
    console.log('');
    console.log('skipped, by first unmapped feature:');
    for (const [why, list] of Object.entries(skipped).sort((x, y) => y[1].length - x[1].length)) {
      console.log(`  ${list.length}  ${why}`);
    }
  }
}

main();
