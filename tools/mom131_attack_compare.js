// INSTRUMENT: MoM 1.31 fixture attack PMFs, the calculator's resolveCombat beside WIZARDS.EXE's own BU_AttackTarget (tools/mom131_attack_oracle.py). Read by whoever implements a new kind of MoM 1.31 damage.
'use strict';

// For each named MoM 1.31 fixture, map both cards onto an engine state with
// tools/mom131_oracle_compare.js's mapping (`specFor`, whose conventions and skips apply here
// unchanged), run the game's own attack over it, and set the total damage each side takes beside
// the calculator's `totalDmgToA` / `totalDmgToB` (the engine port's records through
// `resolveCombat`). A fixture the port does not execute yet is skipped as pending. It reports; it
// asserts nothing.
//
// The engine's totals are uncapped; they are capped here at the HP the target had entering the
// attack, read off the engine's battle record (Cur_Figures * hits - front_figure_damage), which is
// the cap the project CLAUDE.md states for a published total.
//
// enumerate (default) compares exactly, with the dice weighted 1/faces as the calculator weighs
// them; the game's own 9-bit-residue weighting is shown beside it as a mean. sample runs the
// oracle's uniform dice (`--dice uniform`, the same weighting) and compares with each bin's
// z = (sampled - calc) / sqrt(calc(1 - calc) / N), and the mean's z = (sampled - calc) /
// sqrt(calc variance / N).
//
// A side agrees when every bin is within 1e-9 (enumerate) or every bin's and the mean's |z| < 4
// (sample); --all runs every MoM 1.31 fixture and prints the bins of the disagreeing ones only.
// Apart from the totals, each side's record as the attack leaves it (the oracle's `record_keys`)
// is set beside the calculator's post-combat means, and an enumerated mean more than 1e-9 off is
// reported as a records disagreement.
//
// Usage: node tools/mom131_attack_compare.js fixtureName ... | --all  [--mode enumerate|sample]
//          [--samples N] [--seed S] [--max-runs N] [--json]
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
//   - a card's `toHitRtbMod` is its whole ranged to-hit, whose To_Hit part `toHitMod` already
//     states (`specFor`), and `toBlkMod` has no engine input; the excess of `toHitRtbMod` over
//     `toHitMod` on a card with a ranged type, and `toBlkMod`, are added, in tenths, to the
//     battle record's ranged_tohit and toblock after the stat protocol (spec `adjust`).
//     MoM 1.31 also subtracts the defender's toblock from the attacker's melee to-hit
//     (combat.c BU_ProcessAttack, 131:0x99C21..0x99C41); the card's toBlkMod is a block-chance
//     modifier only, so the opposing unit's melee_tohit is raised by the same amount to cancel it;
//   - a custom missile or boulder row carries ammunition (8), the calculator's reading of an
//     ammunition-based ranged type (project CLAUDE.md, *Deliberate deviations*);
//   - a city is stated when a card's `cityPosition` is inside, the `cityWalls` global is not
//     `none`, or Wall of Fire or Wall of Darkness is on. Its battlefield is the wall words as the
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
      || gl.wallOfFire || gl.wallOfDarkness) {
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
  }
  spec.attack = { attacker: 0, defender: 1, click: 1 };
  if (candidates) spec.attack.cell_candidates = candidates;
  else spec.attack.cells = cells;
  for (const [k, side] of [[0, 'a'], [1, 'b']]) {
    const adjust = {};
    const rtbDelta = state[side].rtbType === 'none' ? 0
      : Number(state[side].toHitRtbMod || 0) - Number(state[side].toHitMod || 0);
    for (const [card, field, v] of [['toHitRtbMod', 'ranged_tohit', rtbDelta],
      ['toBlkMod', 'toblock', Number(state[side].toBlkMod || 0)]]) {
      if (v % 10) return `${side}: ${card} ${v}`;
      if (v) adjust[field] = v / 10;
    }
    spec.units[k].adjust = adjust;
  }
  for (const [k, other] of [[0, 1], [1, 0]]) {
    const blk = spec.units[other].adjust.toblock;
    if (blk) spec.units[k].adjust.melee_tohit = blk;
  }
  for (const u of spec.units) {
    if (u.row && Math.floor(u.row.ranged_type / 10) >= 1 && Math.floor(u.row.ranged_type / 10) <= 2) u.row.ammo = 8;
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

function compareSide(calc, engine, mode, samples) {
  const n = Math.max(calc.length, engine.length);
  const rows = [];
  let worst = 0;
  for (let v = 0; v < n; v++) {
    const c = calc[v] || 0;
    const e = engine[v] || 0;
    const row = { dmg: v, calc: +c.toFixed(6), engine: +e.toFixed(6) };
    if (mode === 'sample') {
      const se = Math.sqrt(c * (1 - c) / samples);
      row.z = se > 0 ? +((e - c) / se).toFixed(2) : (e === c ? 0 : Infinity);
      worst = Math.max(worst, Math.abs(row.z));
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
  }
  return out;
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
  const mode = option(args, '--mode', 'enumerate');
  const samples = Number(option(args, '--samples', 20000));
  const valued = new Set(['--mode', '--samples', '--seed', '--max-runs']);
  const all = args.includes('--all');
  const { realm, presetVersions } = prepareRealm(VERSION);
  useRealm(realm);
  const names = all
    ? Object.keys(realm.PRESETS).filter(n => (realm.PRESETS[n].version || presetVersions[n]) === VERSION)
    : args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  if (!names.length) throw new Error('name at least one MoM 1.31 fixture, or pass --all');
  const limit = mode === 'sample' ? 4 : 1e-9;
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
    const py = [path.join(__dirname, 'mom131_attack_oracle.py'), '-', '--mode', mode];
    if (mode === 'sample') py.push('--dice', 'uniform');
    for (const k of ['--samples', '--seed', '--max-runs']) {
      const v = option(args, k, k === '--samples' ? String(samples) : undefined);
      if (v !== undefined) py.push(k, v);
    }
    let out;
    try {
      out = JSON.parse(execFileSync('python', py, { input: JSON.stringify(r.spec),
        maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] }).toString());
    } catch (err) {       // a halted run is reported, not hidden
      report.push({ name, error: String(err.stderr || err.message).trim() });
      continue;
    }
    const pmfs = mode === 'sample' ? out.sampled : out.uniform;
    const remaining = (u) => u.Cur_Figures * u.hits - u.front_figure_damage;
    const [ua, ub] = out.units;
    const sides = {
      toB: compareSide(result.totalDmgToB, capped(pmfs['defender total'].pmf, remaining(ub)),
        mode, samples),
      toA: compareSide(result.totalDmgToA, capped(pmfs['attacker total'].pmf, remaining(ua)),
        mode, samples),
    };
    if (mode !== 'sample') {
      sides.toB.gameMean = mean(capped(out.game['defender total'].pmf, remaining(ub)));
      sides.toA.gameMean = mean(capped(out.game['attacker total'].pmf, remaining(ua)));
    }
    // The means are compared at the enumeration's tolerance; a sampled mean is not exact.
    const records = compareRecords(result, pmfs);
    report.push({ name, spec: r.spec, runs: out.runs, cells: out.cells, sides, records,
      agree: Object.values(sides).every(x => x.worst < limit),
      recordsAgree: mode === 'sample' || records.worst < 1e-9, engineDetail: pmfs });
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
      + `${r.recordsAgree ? '' : ', RECORDS DISAGREE'}, ${mode}`
      + `${r.runs ? `, ${r.runs} runs` : `, ${samples} samples`}`
      + `; squares a (${r.cells[0]}), b (${r.cells[1]})`);
    for (const [side, s] of Object.entries(r.sides)) {
      console.log(`  ${side}: mean calc ${s.calcMean.toFixed(4)} engine ${s.engineMean.toFixed(4)}`
        + (s.gameMean !== undefined ? ` (game-weighted dice ${s.gameMean.toFixed(4)})` : '')
        + (s.meanZ !== undefined ? ` (z ${s.meanZ.toFixed(2)})` : '')
        + `; ${mode === 'sample' ? 'max |z|' : 'max |dp|'} ${s.worst.toExponential(2)}`);
      console.log('    ' + s.rows.filter(x => x.calc || x.engine).map(x => `${x.dmg}: ${x.calc} / ${x.engine}`
        + (x.z !== undefined ? ` (z ${x.z})` : '')).join('   '));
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
