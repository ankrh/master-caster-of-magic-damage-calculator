// INSTRUMENT: DOS fixture attack PMFs (MoM 1.31, MoM CP 1.60), the calculator's card (the native card, dosNativeCard) beside WIZARDS.EXE's own BU_AttackTarget (tools/attack_oracle.py). Read by whoever implements a new kind of DOS damage.
'use strict';

// For each named fixture of the build --version names, map both cards onto an engine state with
// tools/oracle_compare.js's mapping (`specFor`, whose conventions, skips and cast requests
// apply here unchanged), run the game's own attack over it, and set each side's net HP loss
// beside the calculator's `sides.a.damage` / `sides.b.damage` (the card's traced preparation
// resolved by the engine module, `resolvePreset`, `tools/preset_evaluation.js`). A fixture the
// port does not execute yet is skipped as pending. It reports; it asserts nothing.
//
// A side's net HP loss is the HP it had entering the attack, read off the engine's battle record
// (Cur_Figures * hits - front_figure_damage), less the HP its record has once the click's damage
// is applied (the oracle's "record remaining hits after the damage"), Extra_Hits included: the
// published total the project CLAUDE.md states.
//
// Beside the totals, the hit points each side's heals restore (the oracle's "attacker healed" and
// "defender healed": Life Steal's Battle_Unit_Heal, each heal measured on the record as the
// attack's damage to the unit so far would leave it) are set beside the calculator's
// `healedDamage` (each side's `categories`), which a fixture's
// `healToA` / `healToB` states, and compared as the totals are. Neither is capped.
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
// and every rare bin's p is at least the two-sided p of |z| = 4 (sample); --all runs every fixture
// of the build and prints the bins of the disagreeing ones only.
// Apart from the totals, each side's record as the attack leaves it (the oracle's `record_keys`)
// is set beside the calculator's post-combat means, and an enumerated mean more than 1e-9 off is
// reported as a records disagreement.
//
// Apart from the damage, the click's verdict (invalid matchup, refused, or admitted with its kind)
// and the test that decided it are set beside the card's (`cardVerdict`: its `invalid`, `refusal`
// or `exchange`, with their sites from Calculator/dos_sites.js). The game's is the one its code
// reaches (`gameVerdict`, from the oracle's `click`: the combat-entry test that ended the combat,
// the click handler's or Battle_Unit_Attack's failed test, or the exchange's statement, and
// BU_AttackTarget's ranged gate). Each fixture reports "same", "same verdict, other test" or
// "VERDICT DISAGREES"; a disagreeing verdict is reported even where the damage agrees.
//
// Each oracle result is cached, one file per key, in one directory outside the repository that
// every worktree and build shares: --cache DIR, else $DOS_ATTACK_ORACLE_CACHE, else
// ~/.cache/dos-attack-oracle; --no-cache neither reads nor writes it. The key is the sha256 of
// the spec JSON, the oracle's arguments as passed (--version, mode, --seconds, --max-runs,
// --samples, --seed, and for a sample the --jobs its parts are split by), and the oracle's
// --fingerprint for the build (the version, its Python sources, the record layouts, the build's
// WIZARDS.EXE, MAGIC.EXE and SPELLDAT.LBX md5s, unicorn's version), so one build never reads
// another's entry.
// Calculator sources are not in it: the calculator side is recomputed on every run. An
// enumeration and a sample of one spec are different keys and coexist, and a sample is reused
// only for the same samples, seed and jobs. An enumeration that exceeds --seconds is cached as
// that outcome, so auto goes straight to its sample; no other oracle error is cached. Each entry
// is written as soon as its oracle run returns, to a temporary file renamed into place, so an
// interrupted sweep loses at most the fixture in flight and a rerun resumes from the cache. Each
// entry records the run's wall time, which the per-fixture progress lines on stderr repeat for a
// cached result too.
//
// Usage: node tools/attack_compare.js --version mom_1.31|mom_cp_1.60.00|com_6.08 fixtureName ... | --all
//          [--mode auto|enumerate|sample] [--samples N] [--seconds S] [--seed S] [--max-runs N]
//          [--cache DIR | --no-cache] [--json]
// Requires python with unicorn on PATH (see tools/oracle.py).

const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { prepareRealm, resolvePreset } = require('./preset_evaluation');
const { versionOption, specFor, useRealm, cityOnSquare, shippedUnitTypes } = require('./oracle_compare');

// The squares an ally unit may stand on (see below), in order of preference.
const ALLY_CELLS = [[20, 21], [0, 21], [20, 0]];

// The attack-time state `specFor` does not state. Each line is a convention of this instrument:
//   - a is the attacker (unit 0), b the defender (unit 1); b stands `rangedDist` cells away on a
//     ranged attack (Range_To_Battle_Unit is the larger coordinate difference) and 1 otherwise;
//     with no city a stands at (0,0), b along x through distance 20 or y at distance 21. A
//     greater distance has no native 21-column, 22-row grid pair, so is not run;
//   - the attack is the click: the game's own click handler decides whether it is made and which
//     exchange it is (the oracle's `click`, with its conventions and its choice of the pair of
//     squares, the port's), and a click that makes no attack deals no damage to either side;
//   - a melee click (the Ranged attack control unticked) is the oracle's `spend_shots` click: where
//     the attacker's ranged attack is one the game spends, the click is made with the record the
//     last-shot stores leave, as the calculator's click is
//     (the project CLAUDE.md's melee-click Ruling); the fixture's line says "spent shots";
//   - 1.31's Haste repeat gate reads battle unit 3's ranged type; the oracle states that slot
//     not magic (its header, and the project CLAUDE.md's Ruling on that read);
//   - where `specFor` states a city on the square (`cityOnSquare`, with its city enchantments),
//     its battlefield is the wall words as the combat start leaves them (F413, *Writers of
//     `walled` and `walls[]`*): with walls, `walled` 1
//     with the twelve outer words of the 4x4 1 (2 for `damaged`, a segment Wall Crusher damaged)
//     and the inner four 0; without, `walled` 0 and every word 0. Wall of Fire and Wall of
//     Darkness are `wall_of_fire` and `wall_of_darkness` 1 (F426). The units' squares are, of
//     the pairs of squares of the kinds the cards' positions name (outside the 4x4 at cgx 5..8,
//     cgy 10..13; one of its twelve outer squares; one of its inner four) at the click's distance,
//     taken in row order over the 21x22 grid (the defender's square first), the first on which
//     the game's click handler reaches a BU_AttackTarget call, or the first when none does (the
//     oracle's `cell_candidates`), as the port's conventions state them (`dos_translate.js`).
//     Where both positions are outside, only the first pair is passed: no wall, gate, Wall of
//     Fire or Wall of Darkness lies between two squares outside the 4x4, and the distance is
//     the click's, so every pair gets the game's decision on the first (checked on 26 sweep
//     cases, 20 pairs spread over each candidate list, every decision equal to the first's);
//   - with no city, CoM 1's candidates are b along x, then along y, at the click's distance;
//   - where no pair of squares realizes the positions or the distance, the game has no click to
//     run: the project CLAUDE.md's City positions Ruling refuses the matchup, with zero damage to
//     both sides. This instrument's own geometry decides that, and the calculator's card is held
//     to it: an invalid matchup or a refusal with both totals certain at 0 (`compareFixture`,
//     method "ruling");
//   - where the game's click makes the other kind of exchange than the Ranged attack control
//     states (the oracle's `click_ranged`), the project CLAUDE.md's Ranged attack Ruling refuses
//     the click, and the card is held to that refusal in the same way;
//   - the oracle loads a combat-summoned card's unit directly (FUN_75BE4) and does not run the
//     combat spellbook (131:0x83F12, unreconstructed), whose click loop refuses a class-0 summon
//     in a water battle (`g_C520 == 6`, 131:0x8441D; 160:= com1:=) whose unit type neither flies
//     (`test [bx+0x1B4],8`, unit_types +0x18 Move_Flags, 0x84443) nor is Non-Corporeal
//     (`test [bx+0x1BA],0x800`, +0x1E Abilities, 0x84469), storing no selection (0x84471;
//     `Reference docs/DOS reconstructed/SEA.water-combat-summon.evidence.md`). Where the spec
//     states water (`specFor`'s structure 6, from either roster's Sailing) and a card's unit is
//     its combat summon (`specFor`'s `summoned`: CoM 1's Combat Summoned, or a MoM 1.31 / CP 1.60
//     roster card of a combat-only summon type), and that unit's row in the game's unit-type table
//     (the spec's custom row, which the oracle writes into it, else the build's shipped row) has
//     neither bit, the project CLAUDE.md's water-summon Ruling makes the matchup invalid, and the
//     card is held to it as above (`waterSummon`). A combat the game's entry ends first (its
//     water participation test of the other side's unit, 0x9E979) is compared as the game ends it.
//     DOS custom cards offer no Sailing control, so a roster's Sailing is every water battle;
//   - each ally unit `specFor` adds (its ally controls) stands on the first of `ALLY_CELLS` that
//     neither card's unit nor an earlier ally stands on, away from both cards' units and from the
//     city's 4x4.
// Returns a skip reason, { ruling } for a matchup the Ruling refuses, or nothing.
function attackState(state, spec) {
  const ranged = !!state.globals.rangedCheck;
  const dist = ranged ? Number(state.globals.rangedDist) : 1;
  if (!Number.isInteger(dist)) return `rangedDist ${state.globals.rangedDist}`;
  const gl = state.globals;
  const cells = [[0, 0], dist < 21 ? [dist, 0] : [0, dist]];
  let candidates = null;
  if (cityOnSquare(state)) {
    const word = { none: null, damaged: 2, intact: 1 }[gl.cityWalls || 'none'];
    if (word === undefined) return `cityWalls ${gl.cityWalls}`;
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
    if (!pairs.length) return { ruling: `no squares of the positions at distance ${dist}` };
    candidates = state.a.cityPosition === 'outside' && state.b.cityPosition === 'outside'
      ? pairs.slice(0, 1) : pairs;
    const w = word || 0;
    spec.battlefield = { walled: word === null ? 0 : 1,
      walls: [w, w, w, w, w, 0, 0, w, w, 0, 0, w, w, w, w, w],
      wall_of_fire: gl.wallOfFire ? 1 : 0, wall_of_darkness: gl.wallOfDarkness ? 1 : 0 };
  } else if (dist > 21) {
    return { ruling: `no native grid pair realizes distance ${dist}` };
  } else if (gl.version === 'com_6.08') {
    // CoM 1 makes the defender on (1,0) a move target for a Teleporting or Merging attacker
    // (F449.3, *The grid fill*), so the no-city pairs are the defender along x, then along y,
    // as the port's (open_square_pair, native/click_admission.c); the oracle's click stops before
    // the move, and its choice of pair is the port's.
    candidates = [...(dist < 21 ? [[[0, 0], [dist, 0]]] : []), [[0, 0], [0, dist]]];
  }
  spec.attack = { attacker: 0, defender: 1, click: 1, ranged: ranged ? 1 : 0 };
  if (!ranged) spec.attack.spend_shots = 1;
  // Each pair with the ally units' squares after it, each on its own square.
  const withAllies = pair => spec.units.slice(2).reduce((cells, _ally) => [...cells, ALLY_CELLS
    .find(([x, y]) => !cells.some(([px, py]) => px === x && py === y))], pair);
  if (candidates) spec.attack.cell_candidates = candidates.map(withAllies);
  else spec.attack.cells = withAllies(cells);
  return null;
}

// The combat structure 0x9E8C0 makes of an Ocean square, `g_C520 == 6` (specFor's `structure`).
const WATER_STRUCTURE = 6;
const MV_FLYING = 0x0008;                 // unit_types +0x18; the spellbook's test, 131:0x84443
const UA_NONCORPOREAL = 0x0800;           // unit_types +0x1E; the spellbook's test, 131:0x84469

// The water-summon Ruling's reason where a card's unit is a combat summon the combat spellbook
// refuses in this water battle (the header), else null. Units 0 and 1 are cards a and b.
function waterSummon(spec) {
  if (spec.combat.structure !== WATER_STRUCTURE) return null;
  const shipped = shippedUnitTypes();
  for (const [i, side] of [[0, 'a'], [1, 'b']]) {
    const unit = spec.units[i];
    if (!unit.summoned) continue;
    const row = unit.row || shipped[unit.type];
    if (!(row.Move_Flags & MV_FLYING) && !(row.Abilities & UA_NONCORPOREAL)) {
      return `card ${side}'s unit is summoned in the combat, and the combat spellbook refuses a `
        + 'summon that neither flies nor is Non-Corporeal in a water battle';
    }
  }
  return null;
}

function option(args, name, fallback) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}

// The net HP loss distribution of a side that entered the attack with `start` HP, from the
// distribution of the HP its record has after the click.
function netLoss(realm, pmf, start) {
  const dist = [0];
  for (const [value, weight] of Object.entries(pmf)) {
    realm.addDistProbability(dist, start - Number(value),
      Array.isArray(weight) ? weight[0] : weight);
  }
  return dist;
}

function asArray(realm, pmf) {
  const dist = [0];
  for (const [value, weight] of Object.entries(pmf)) {
    realm.addDistProbability(dist, Number(value), Array.isArray(weight) ? weight[0] : weight);
  }
  return dist;
}

const mean = (realm, dist) => realm.expectedDamage(dist);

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
function compareSide(realm, calc, engine, mode, samples) {
  const low = Math.min(realm.distributionOffset(calc), realm.distributionOffset(engine));
  const high = Math.max(realm.distributionOffset(calc) + calc.length,
    realm.distributionOffset(engine) + engine.length);
  const rows = [];
  let worst = 0;
  let fail = false;
  for (let v = low; v < high; v++) {
    const c = realm.distributionProbabilityAt(calc, v);
    const e = realm.distributionProbabilityAt(engine, v);
    const row = { dmg: v, calc: +c.toFixed(6), engine: +e.toFixed(6) };
    if (mode === 'sample') {
      if (Math.abs(e - c) < 1e-9) {
        // Within the enumeration's tolerance: a certain bin's spread is 0 and any rounding
        // difference would be an infinite z.
        row.z = 0;
      } else if (c * samples < RARE_COUNT) {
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
  const out = { rows, worst, calcMean: mean(realm, calc), engineMean: mean(realm, engine) };
  if (mode === 'sample') {
    const variance = realm.distributionStdDev(calc) ** 2;
    const se = Math.sqrt(variance / samples);
    // Means within the enumeration's tolerance agree: a deterministic total's calculated
    // spread is rounding noise, which would make any rounding difference a large z. A valid
    // PMF's mass is 1 within 1e-9 (INV-1), which moves its mean by up to 1e-9 times its largest
    // value.
    const same = Math.abs(out.engineMean - out.calcMean) < 1e-9 * Math.max(1, Math.abs(high));
    out.meanZ = same ? 0 : se > 0 ? (out.engineMean - out.calcMean) / se : Infinity;
    out.worst = Math.max(out.worst, Math.abs(out.meanZ));
    out.fail = fail || out.worst >= Z_LIMIT;
  } else {
    out.fail = worst >= 1e-9;
  }
  return out;
}

const ORACLE = path.join(__dirname, 'attack_oracle.py');
const CACHE_FORMAT = 1;
const TIMEOUT = 'enumeration exceeds --seconds';   // the oracle's run_enumerate
const fingerprints = {};                           // by version

// The cache directory, or null for --no-cache (see the header).
function cacheDir(args) {
  if (args.includes('--no-cache')) return null;
  return option(args, '--cache', process.env.DOS_ATTACK_ORACLE_CACHE
    || path.join(os.homedir(), '.cache', 'dos-attack-oracle'));
}

// The cached entry for `key` in `dir`, or null.
function cacheRead(dir, key) {
  const file = path.join(dir, `${key}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function cacheWrite(dir, key, entry) {
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${key}.json`);
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(entry));
  fs.renameSync(tmp, file);
}

// Run the oracle over `spec` by `method`, through the cache; { out, seconds, cached }, where
// `out` is its parsed output or { error } and `seconds` the oracle's wall time when it ran.
function runOracle(name, spec, method, args, samples, seconds) {
  const version = versionOption(args);
  const py = ['--version', version, '-', '--mode', method];
  if (method === 'sample') {
    py.push('--dice', 'game', '--samples', String(samples), '--jobs', String(os.cpus().length));
  }
  if (method === 'enumerate') {
    if (seconds !== undefined) py.push('--seconds', String(seconds));
    const maxRuns = option(args, '--max-runs', seconds !== undefined ? '0' : undefined);
    if (maxRuns !== undefined) py.push('--max-runs', maxRuns);
  }
  const seed = option(args, '--seed', undefined);
  if (seed !== undefined) py.push('--seed', seed);
  const dir = cacheDir(args);
  let key = null;
  if (dir) {
    if (!fingerprints[version]) {
      fingerprints[version] = JSON.parse(execFileSync('python',
        [ORACLE, '--version', version, '--fingerprint']).toString());
    }
    const fingerprint = fingerprints[version];
    key = crypto.createHash('sha256').update(JSON.stringify(
      { format: CACHE_FORMAT, spec, argv: py, fingerprint })).digest('hex');
    const hit = cacheRead(dir, key);
    if (hit) return { out: hit.result, seconds: hit.seconds, cached: true };
  }
  const started = process.hrtime.bigint();
  let out;
  try {
    out = JSON.parse(execFileSync('python', [ORACLE, ...py], { input: JSON.stringify(spec),
      maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] }).toString());
  } catch (err) {       // a halted run is reported, not hidden
    out = { error: String(err.stderr || err.message).trim() };
  }
  const took = Number(process.hrtime.bigint() - started) / 1e9;
  if (dir && (!out.error || out.error.includes(TIMEOUT))) {
    cacheWrite(dir, key, { format: CACHE_FORMAT, fixture: name, argv: py, seconds: took,
      recorded: new Date().toISOString(), result: out });
  }
  return { out, seconds: took, cached: false };
}

// Each side's record as the attack leaves it, beside the calculator's post-combat means: the
// damage kinds with the attack's damage applied, and Extra_Hits (the oracle's `record_keys`). A
// Life Steal heal is the one write the attack makes to a record, so these pin it.
const RECORD_METRICS = [['regular after the damage', 'regularDamage'],
  ['undeath after the damage', 'undeadDamage'], ['irreversible after the damage', 'irreversibleDamage'],
  ['Extra_Hits', 'extraHits']];
function compareRecords(realm, result, pmfs) {
  const rows = [];
  let worst = 0;
  for (const [side, categories] of [['attacker', result.sides.a.categories],
    ['defender', result.sides.b.categories]]) {
    for (const [key, metric] of RECORD_METRICS) {
      const engine = pmfs[`${side} record ${key}`].mean;
      const calc = mean(realm, categories[metric]);
      rows.push({ side, metric, calc, engine });
      worst = Math.max(worst, Math.abs(calc - engine));
    }
  }
  return { rows, worst };
}

function main() {
  const args = process.argv.slice(2);
  const mode = option(args, '--mode', 'auto');
  const samples = Number(option(args, '--samples', mode === 'auto' ? AUTO_SAMPLES : 20000));
  const valued = new Set(['--mode', '--samples', '--seconds', '--seed', '--max-runs', '--cache',
    '--version']);
  const all = args.includes('--all');
  const version = versionOption(args);
  const prepared = prepareRealm(version);
  const { realm } = prepared;
  useRealm(prepared, version);
  const names = all
    ? Object.keys(realm.PRESETS).filter(n => realm.PRESETS[n].version === version)
    : args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  if (!names.length) throw new Error(`name at least one ${version} fixture, or pass --all`);
  const report = [];
  for (const name of names) {
    const entry = compareFixture(realm, name, args);
    report.push(entry);
    if (all && !entry.skip) {
      const what = entry.error ? 'error' : `${entry.agree ? 'agree' : 'DISAGREE'}`
        + `${entry.recordsAgree ? '' : ', RECORDS DISAGREE'}, ${verdictText(entry.verdict)}`
        + `${entry.spent ? ', spent shots' : ''}`;
      process.stderr.write(`[${report.length - 1}/${names.length}] ${name}: ${what}, `
        + `${entry.method}, ${entry.timing.seconds.toFixed(1)} s oracle, `
        + `${entry.timing.emulated ? 'emulated' : 'cached'}\n`);
    }
  }
  print(report, args, names, samples, all, version);
}

// --- The click's verdict ---
//
// A side of the comparison states the click's verdict: 'invalid' (the matchup cannot be set up),
// 'refused' (no attack on either unit), or 'admitted' with the kind of attack; and the site of
// the test that decided it, '<routine>:0x<address>' as Calculator/dos_sites.js names the sites
// (the three builds' addresses are one), or the test's name for a site a ruling names. An admitted
// click's site is the Battle_Unit_Attack statement that set its exchange.

// '<routine>:0x<address>' of a card site label '<routine>@<build>:0x<address>'
// (dosEngineSiteLabel), or `test` where the card names no engine site.
const siteKey = (label, test) => (label ? label.replace(/@[^:]+:/, ':') : test);

// The card's verdict, from its result (dosNativeCardResult, dosClickOutcome, dosClickExchange).
function cardVerdict(result) {
  if (result.invalid.length) {
    const [s] = result.invalid;
    return { verdict: 'invalid', site: siteKey(s.site, s.test) };
  }
  if (result.refusal) return { verdict: 'refused', site: siteKey(result.refusal.site, result.refusal.test) };
  return { verdict: 'admitted', kind: result.exchange.ranged ? 'ranged' : 'melee',
    site: siteKey(result.exchange.site) };
}

// The game's verdict, from the oracle's `click` (attack_oracle.py) for a click meant as
// `intended` ranged or melee, and the probability `gated` that BU_AttackTarget's ranged gate
// (131:0x992EF; the oracle's "refused" key) refuses the attack. An attack of the other kind than
// intended is refused at its exchange's site (the project CLAUDE.md's Ranged attack Ruling).
function gameVerdict(click, intended, gated) {
  const site = `${click.routine}:${click.site}`;
  if (click.status === 'ended') return { verdict: 'invalid', site };
  if (click.status !== 'attack' || !!click.ranged !== intended) return { verdict: 'refused', site };
  if (gated > 1 - 1e-9) return { verdict: 'refused', site: 'BU_AttackTarget:0x992EF' };
  if (gated > 1e-9) return { verdict: `refused with probability ${gated}`, site: 'BU_AttackTarget:0x992EF' };
  return { verdict: 'admitted', kind: click.ranged ? 'ranged' : 'melee', site };
}

// 'same' (verdict, kind and site), 'other test' (the same verdict and kind, another site) or
// 'disagrees'.
function verdictAgreement(card, game) {
  if (card.verdict !== game.verdict || card.kind !== game.kind) return 'disagrees';
  return card.site === game.site ? 'same' : 'other test';
}

// The comparison of the fixture `name` of `realm.PRESETS` (the realm and build `useRealm` was
// given, which --version in `args` names), under the command-line options `args` (see the header): { name, skip } for one not
// compared, { name, error, method, timing } for an oracle error, and otherwise its sides and
// records and whether each agrees.
function compareFixture(realm, name, args) {
  const mode = option(args, '--mode', 'auto');
  if (!['auto', 'enumerate', 'sample'].includes(mode)) throw new Error(`--mode ${mode}`);
  const samples = Number(option(args, '--samples', mode === 'auto' ? AUTO_SAMPLES : 20000));
  const seconds = option(args, '--seconds', mode === 'auto' ? String(SECONDS) : undefined);
  const preset = realm.PRESETS[name];
  if (!preset) throw new Error(`no fixture ${name}`);
  const version = versionOption(args);
  if (preset.version !== version) throw new Error(`${name} is not ${version}`);
  const { state, prepared, result, pending } = resolvePreset(realm, name, preset);
  if (pending) return { name, skip: `pending: ${pending.join('; ')}` };
  // A unit whose Damage Taken leaves it no figure is not loaded, so there is no click to compare.
  if (!prepared.a.supported || !prepared.b.supported) {
    return { name, skip: realm.dosInvalidMatchupMessage(result.invalid) };
  }
  const r = specFor(state);
  if (r.skip) return { name, skip: r.skip };
  const why = attackState(state, r.spec);
  const certainZero = dist => realm.expectedDamage(dist) === 0 && realm.distributionStdDev(dist) === 0;
  const card = cardVerdict(result);
  const verdictOf = game => ({ card, game, agreement: verdictAgreement(card, game) });
  const ruled = (ruling, timing, game) => ({ name, method: 'ruling', ruling, verdict: verdictOf(game),
    calcRefusal: result.refusal ? result.refusal.message
      : result.invalid.length ? realm.dosInvalidMatchupMessage(result.invalid) : null, sides: {},
    agree: !!(result.refusal || result.invalid.length) && certainZero(result.sides.a.damage)
      && certainZero(result.sides.b.damage),
    recordsAgree: true, timing });
  // No pair of squares realizes the positions or the distance: the instrument's geometry
  // decides the City positions Ruling's invalid matchup, named as the card's site table names it.
  if (why && why.ruling) {
    return ruled(why.ruling, { seconds: 0, emulated: 0, cached: 0 }, { verdict: 'invalid',
      site: cityOnSquare(state) ? 'city positions' : 'combat grid distance' });
  }
  if (why) return { name, skip: why };
  let method = mode === 'sample' ? 'sample' : 'enumerate';
  const calls = [runOracle(name, r.spec, method, args, samples, seconds)];
  if (mode === 'auto' && calls[0].out.error && calls[0].out.error.includes(TIMEOUT)) {
    method = 'sample';
    calls.push(runOracle(name, r.spec, method, args, samples));
  }
  const out = calls[calls.length - 1].out;
  const timing = { seconds: calls.reduce((s, c) => s + c.seconds, 0),
    emulated: calls.filter(c => !c.cached).length, cached: calls.filter(c => c.cached).length };
  if (out.error) return { name, error: out.error, method, timing };
  const intended = !!state.globals.rangedCheck;
  const pmfs = method === 'sample' ? out.sampled : out.game;
  const gated = Object.entries(pmfs.refused.pmf).filter(([v]) => v === '1')
    .reduce((p, [, w]) => p + (Array.isArray(w) ? w[0] : w), 0);
  const game = gameVerdict(out.click, intended, gated);
  // A summon the combat spellbook refuses on water, in a combat the entry did not end: the
  // water-summon Ruling's invalid matchup, named as the card's site table names it (the header).
  const summon = out.click.status === 'ended' ? null : waterSummon(r.spec);
  if (summon) return ruled(summon, timing, { verdict: 'invalid', site: 'combat spellbook' });
  if (out.click_ranged !== null && out.click_ranged !== undefined && !!out.click_ranged !== intended) {
    return ruled(`the game makes this ${intended ? 'ranged' : 'melee'} click a `
      + `${intended ? 'melee' : 'ranged'} exchange`, timing, game);
  }
  const remaining = (u) => u.Cur_Figures * u.hits - u.front_figure_damage;
  const [ua, ub] = out.units;
  const sides = {
    toB: compareSide(realm, result.sides.b.damage, netLoss(realm,
      pmfs['defender record remaining hits after the damage'].pmf, remaining(ub)), method, samples),
    toA: compareSide(realm, result.sides.a.damage, netLoss(realm,
      pmfs['attacker record remaining hits after the damage'].pmf, remaining(ua)), method, samples),
    healToA: compareSide(realm, result.sides.a.categories.healedDamage,
      asArray(realm, pmfs['attacker healed'].pmf), method, samples),
    healToB: compareSide(realm, result.sides.b.categories.healedDamage,
      asArray(realm, pmfs['defender healed'].pmf), method, samples),
  };
  // The means are compared at the enumeration's tolerance; a sampled mean is not exact.
  const records = compareRecords(realm, result, pmfs);
  const scope = (out.protocol || []).find(step => step.startsWith('wall-dispatch-only:')) || null;
  const spent = (out.protocol || []).some(step => step.startsWith('spent shots:'));
  // Where the game's combat-entry end test ends the combat, a unit the entry excluded is not
  // active, so its Damage Taken is not applied (BU_ApplyDamage's status test, 131:0x873CE), while
  // the port prepares each card alone and applies it (oracle_compare.js's header): the
  // records are not compared, and the refused attack is.
  const ended = (out.protocol || []).find(step => /^FUN_7B750: /.test(step) && step !== 'FUN_7B750: -1');
  return { name, method, scope, spent, ended: ended || null, spec: r.spec, runs: out.runs,
    cells: out.cells, sides, records, verdict: verdictOf(game),
    agree: Object.values(sides).every(x => !x.fail),
    recordsAgree: !!ended || method === 'sample' || records.worst < 1e-9, engineDetail: pmfs, timing };
}

// The verdict comparison (compareFixture's `verdict`) in words.
function verdictText({ card, game, agreement }) {
  const say = v => `${v.verdict}${v.kind ? ` ${v.kind}` : ''} at ${v.site}`;
  if (agreement === 'same') return `verdict ${say(card)}`;
  return `${agreement === 'disagrees' ? 'VERDICT DISAGREES' : 'same verdict, other test'}: card `
    + `${say(card)}, game ${say(game)}`;
}

function print(report, args, names, samples, all, version) {
  if (args.includes('--json')) { console.log(JSON.stringify(report, null, 1)); return; }
  const count = (f) => report.filter(f).length;
  console.log(`${version} fixtures: ${names.length}; agree ${count(r => r.agree)}; `
    + `disagree ${count(r => r.sides && !r.agree)}; oracle errors ${count(r => r.error)}; `
    + `skipped ${count(r => r.skip)}; records disagree ${count(r => r.sides && !r.recordsAgree)}`);
  console.log(`verdicts: same ${count(r => r.verdict && r.verdict.agreement === 'same')}; same verdict, `
    + `other test ${count(r => r.verdict && r.verdict.agreement === 'other test')}; disagree `
    + `${count(r => r.verdict && r.verdict.agreement === 'disagrees')}`);
  const timed = report.filter(r => r.timing);
  const sum = (f) => timed.reduce((s, r) => s + f(r.timing), 0);
  console.log(`oracle: ${sum(t => t.emulated)} runs emulated, ${sum(t => t.cached)} from the cache `
    + `(${cacheDir(args) || 'no cache'}); ${sum(t => t.seconds).toFixed(0)} s of oracle wall time as recorded when each ran`);
  for (const r of report) {
    if (r.skip) { if (!all) console.log(`${r.name}: skipped (${r.skip})`); continue; }
    if (r.error) { console.log(`${r.name}: ORACLE ERROR ${r.error.split(String.fromCharCode(10)).pop()}`); continue; }
    if (r.scope) console.log(`${r.name}: ${r.scope}`);
    if (all && r.agree && r.recordsAgree && r.verdict.agreement === 'same') continue;
    if (r.method === 'ruling') {
      console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}, ruling: ${r.ruling}; the card `
        + (r.calcRefusal ? `refuses: ${r.calcRefusal}` : 'makes the click'));
      console.log(`  ${verdictText(r.verdict)}`);
      continue;
    }
    console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}`
      + `${r.recordsAgree ? '' : ', RECORDS DISAGREE'}, ${r.method}`
      + `${r.runs ? `, ${r.runs} runs` : `, ${samples} samples`}`
      + (r.spent ? ', spent shots' : '')
      + (r.cells.length ? `; squares a (${r.cells[0]}), b (${r.cells[1]})` : '; combat ended before click'));
    console.log(`  ${verdictText(r.verdict)}`);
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

// tools/combination_sweep.js compares its generated cases one at a time.
module.exports = { compareFixture };

if (require.main === module) main();
