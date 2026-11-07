// INSTRUMENT: CoM2 fixture attack PMFs, the calculator's card (casterNativeCard) beside Caster.exe's own PerformMeleeAttack / PerformRangedAttack (tools/caster_attack_oracle.py). Read by whoever ports a modern attack and checks the card against the game.
'use strict';

// The modern counterpart of tools/attack_compare.js. For each named CoM2 fixture, the card is
// resolved as the page resolves it (`resolvePreset`, `tools/preset_evaluation.js`), and the engine
// state at the click, as the port's preparations leave it, is stated to the game: each card's unit
// with its whole persistent record (`BaseUnits`), its wizard's retorts and global enchantments, the
// combat square and the combat enchantments of both sides; the game's own attack routine is then
// run over it and each side's net HP loss and record are set beside the card's. It compares the
// click, not the preparation: a preparation the port gets wrong is stated to the game as the port
// left it. It reports; it asserts nothing.
//
// The state stated to the game (each line a convention of this instrument):
//   - the two units are new slots (no `UNITS.INI` template), owned by player 0 (card A's) and 1
//     (card B's), on the combat tile; each unit's record is its card's preparation's `BaseUnits`
//     record, every member but its strings and placeholders, written at the oracle's step 4
//     (`record`) and again at its step 12 (`click_record`), after the combat entry and the
//     half-turns, so the click reads the port's persistent record and the game's own
//     recalculation of it;
//   - the squares are those the port's click states (click_squares, native/caster/click.c), read
//     off the stated stores of a traced `native_click_plan` of the two cards' kept preparations;
//   - wizard 0's and wizard 1's retorts and global enchantments are their own card's preparation's,
//     every other wizard's card A's;
//   - `GD.Maxwizards` and each `GD.Events[k].startturn` are the preparations', which state them
//     alike (native/caster/translate.c);
//   - the combat's attacker and defender players are card A's preparation's (`nonlaircombat`,
//     native/caster/prepare.c);
//   - the combat square's `NodeAuraOn`, the preparations', which state it alike
//     (native/caster/translate.c), is the oracle's "node_auras";
//   - each card's received holy bonus and resistance to all are the oracle's "received" aura
//     entries for its unit, which hold through the click's recalculations (CLAUDE.md, Rulings);
//   - the combat enchantments of each side (`CD.CombatEnchantments`, side 1 the defender's and 2
//     the attacker's) are card A's preparation's, or, where it left one 0, card B's, as the click's
//     battle merges them (click_combat_enchantments, native/caster/click.c);
//   - the combat city (`Cities[2]`, native/caster/translate.c), where the port states one, is the
//     oracle's city with the port's record: its owner, race, tile, buildings, enchantments and
//     every other nonzero field. Damaged walls are the port's `CD.Wallstate`, which the oracle
//     writes after combat entry, as the port states them then (damage_city_walls,
//     native/caster/prepare.c). `GD.Difficulty`, which the port does not state, is 1:
//     `CETProcess`'s phase 4 reads it for a computer defender of a city ($5BD6EF), and only the
//     fortress lightning, which no stated fortress fires, reads what it scales;
//   - the routine is the one the card's admission chose (`exchange.ranged`): the oracle calls it
//     directly, without `HumanAttackType`'s choice (its step 1). A click the card refuses is
//     reported as the card refuses it, with no game run, except a matchup the card refuses at
//     `CheckCombatEnd` alone ($6D38C4: a side has no unit standing): the game is run over the
//     same state, its units on `CombatUnitStartingPosition`'s squares, as the click states none,
//     and agreement is the game's step 0 ending the combat at `CheckCombatEnd` too, with the
//     same units counted standing on each side as the port's records give. A click the
//     card makes and the game refuses at its step 0 is a disagreement;
//   - the combat square's land type is the port's (native/caster/translate.c: Ocean where a card's
//     Sailing states water, else Grassland), the oracle's "tiles" entry for an Ocean one; on
//     water the unit's `incombat` is not stated at the click, so participation is the game's own
//     `InitIncombatStatus` (CLAUDE.md, Rulings: on water "Whether the unit takes part in the
//     combat is `InitIncombatStatus`'s own test"; F459.1.evidence.md R13, R15), and each card's
//     Wind Walking ally is the oracle's "island" for its player (CLAUDE.md, Rulings; as
//     caster_records_compare.js states it). No request is cast, so `Checkfordrowning`, which
//     `SpellEffect` and `UnitDies` run, is not reached: the attack routines call neither
//     (Combat.PerformAttacks.pas, Combat.DamageHandling.pas). Another land type is skipped.
//
// Totals. The card's total is each side's net HP loss, its `TotalHpLeft` at the click less its
// `TotalHpLeft` on the record the closing `RecalculateUnits` leaves, each floored at zero. The
// oracle reports each side's change in `Totaldamage`, d, and its record before the closing call;
// with `bonushp` unchanged that recalculation leaves `HpPerFigure` as the click read it, so the net
// HP loss is min(start HP, d), which is compared. Where the game's `bonushp` varies (a Life Steal
// overheal), the totals cannot be read off the oracle's marginals, and only the records are
// compared. Each side's record means (`Totaldamage` less the other two, `Undeaddamage`,
// `Irrecoverabledamage`, `bonushp` and `dead`) are set beside the card's categories and its
// destroyed probability.
//
// Agreement is attack_compare.js's: every bin within 1e-9 (enumerate), or every bin's and the
// mean's |z| < 4 and every rare bin's exact Poisson p at least that of |z| = 4 (sample). The modes
// are the oracle's: auto (default) enumerates bounded by --seconds (600) and samples (--samples,
// 1000000) where that does not finish; enumerate; sample. The game's results are cached by the
// oracle itself, outside the repository (its --cache, else $CASTER_ATTACK_ORACLE_CACHE, else
// ~/.cache/caster-attack-oracle), each entry written as its run returns, so a sweep with --all is
// resumable.
//
// Usage: node tools/caster_attack_compare.js fixtureName ... | --all [--mode auto|enumerate|sample]
//          [--samples N] [--seconds S] [--seed S] [--cache DIR | --no-cache] [--json]
// Requires python with unicorn and numpy on PATH (see tools/caster_attack_oracle.py).

const { execFileSync } = require('child_process');
const path = require('path');
const { prepareRealm, resolvePreset } = require('./preset_evaluation');
const { bindings, defaultSelectedVersion } = require('./calculator_sources');

const VERSION = 'com2_1.05.11';
const ORACLE = path.join(__dirname, 'caster_attack_oracle.py');
const Z_LIMIT = 4;
const P_LIMIT = 6.334e-5;                 // two-sided p of |z| = 4
const RARE_COUNT = 10;

function option(args, name, fallback) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}

// A port record field's name as `caster_record_layout.UNITT` names it (`equip_1_it` is
// `equip[1].it`, `attackflags_doom` `attackflags.doom`), or null for a placeholder.
const GROUPS = ['attackflags', 'meleeflags', 'rangedflags'];
function layoutName(key) {
  if (/placeholder$/i.test(key)) return null;
  const equip = /^equip_(\d)_(.+)$/.exec(key);
  if (equip) return `equip[${equip[1]}].${equip[2]}`;
  const group = GROUPS.find(name => key.startsWith(`${name}_`));
  return group ? `${group}.${key.slice(group.length + 1)}` : key;
}

// A port record as the oracle's spec states it: each field by its layout name, an array as its
// 1-based nonzero elements.
function specRecord(record) {
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    if (key === 'head') continue;
    const name = layoutName(key);
    if (name === null) continue;
    if (Array.isArray(value)) {
      const elements = {};
      value.forEach((v, k) => { if (v) elements[k + 1] = v; });
      out[name] = elements;
    } else out[name] = value;
  }
  return out;
}

// The 1-based nonzero elements of an array.
const nonzero = array => Object.fromEntries(array.map((v, k) => [k + 1, v]).filter(([, v]) => v));

// The units' squares the port's click states for the cards' preparations `prepared` and the
// globals `globals` (click_squares, native/caster/click.c): each preparation run again and kept as
// its side's, as the card does (casterNativeCardResolve), and the click planned traced; card A's
// unit's [cox, coy] and card B's, from the plan's stated stores.
function clickSquares(context, prepared, globals) {
  const { nativeEngineRoutines, casterNativeRun, nativeCall, casterClickDistance, nativeTrace }
    = bindings(context, ['nativeEngineRoutines', 'casterNativeRun', 'nativeCall',
      'casterClickDistance', 'nativeTrace']);
  const wasm = nativeEngineRoutines(VERSION);
  [prepared.a, prepared.b].forEach((unit, k) => {
    casterNativeRun(unit.source, VERSION);
    nativeCall(wasm, 'native_click_keep', [k]);
  });
  nativeCall(wasm, 'native_click_plan', [globals.rangedCheck ? 1 : 0,
    casterClickDistance(globals), 1]);
  const squares = [[null, null], [null, null]];
  for (const entry of nativeTrace(wasm)) {
    const unit = ['BaseUnits[1]', 'BaseUnits[2]'].indexOf(entry.record);
    const axis = ['cox', 'coy'].indexOf(entry.field);
    if (entry.kind === 'STATED' && unit >= 0 && axis >= 0) squares[unit][axis] = entry.after;
  }
  if (squares.flat().includes(null)) throw new Error('the click states no squares');
  return squares;
}

// The members of record `record` that `omit` does not name, as the oracle's spec states a record's
// fields: each scalar that is not 0, and each array's nonzero elements.
function nonzeroFields(record, omit) {
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    if (key === 'head' || omit.includes(key) || /placeholder$/i.test(key)) continue;
    if (Array.isArray(value)) {
      if (value.some(v => v)) out[key] = nonzero(value);
    } else if (value) out[key] = value;
  }
  return out;
}

// The one value of `values`, which the two preparations state alike.
function same(what, values) {
  if (values.some(v => JSON.stringify(v) !== JSON.stringify(values[0]))) {
    throw new Error(`the two preparations state ${what} differently`);
  }
  return values[0];
}

// MASTER.CAS's `LTOCean` and `LTGrassland`, the combat square's two land types
// (native/caster/translate.c).
const LAND_TYPE_OCEAN = 0;
const LAND_TYPE_GRASSLAND = 4;

// The spec of the click of fixture state `state` whose cards' preparations are `prepared` and
// whose card admitted the click as `ranged`, or { skip }. `squared` false: the click states no
// squares (a click the card refuses at `CheckCombatEnd`, before click_squares runs), and the
// oracle's units keep `CombatUnitStartingPosition`'s.
function specOf(context, state, prepared, ranged, squared = true) {
  const sa = prepared.a.state;
  const sb = prepared.b.state;
  // The first stated tile is the combat square (native/caster/translate.c); the others are the
  // ore around the city that built a unit, which the click does not read.
  const land = same("the combat square's LandType", [sa, sb].map(s => s.Map[0].LandType));
  if (land !== LAND_TYPE_GRASSLAND && land !== LAND_TYPE_OCEAN) {
    return { skip: `a combat tile of land type ${land} (unmapped)` };
  }
  const water = land === LAND_TYPE_OCEAN;
  const game = { Maxwizards: same('GD.Maxwizards', [sa, sb].map(s => s.GD.Maxwizards)) };
  for (const [key, value] of Object.entries(sa.GD)) {
    const event = /^Events_(\d+)_startturn$/.exec(key);
    if (event && same(key, [value, sb.GD[key]])) game[`Events[${event[1]}].startturn`] = value;
  }
  const squares = squared ? clickSquares(context, prepared, state.globals) : null;
  const { CombatX: x, CombatY: y, CombatPlane: plane } = sa.Vars;
  const wizards = {};
  sa.Wizards.forEach((wizard, w) => {
    const from = w === 1 ? sb.Wizards[1] : wizard;
    const entry = { retorts: nonzero(from.Retorts), global_enchantments:
      nonzero(from.GlobalEnchantments) };
    if (Object.keys(entry.retorts).length || Object.keys(entry.global_enchantments).length) {
      wizards[String(w)] = entry;
    }
  });
  const units = [sa.BaseUnits[0], sb.BaseUnits[1]].map((record, k) => {
    const full = specRecord(record);
    const before = { ...full };
    for (const field of ['Totaldamage', 'Irrecoverabledamage', 'Undeaddamage', 'dead', 'cox',
      'coy', 'incombat']) delete before[field];
    const click = { ...full };
    // On water the game's own `InitIncombatStatus` decides who takes part (CLAUDE.md, Rulings).
    if (water) delete click.incombat;
    const unit = { owner: k, plane, x, y, record: before, click_record: click };
    if (squares) {
      unit.square = squares[k];
      [click.cox, click.coy] = squares[k];
    } else {
      delete click.cox;
      delete click.coy;
    }
    return unit;
  });
  const combat = sa.CD.CombatEnchantments.map((v, k) => v || sb.CD.CombatEnchantments[k]);
  const aura = same("the combat square's NodeAuraOn", [sa, sb].map(s => s.NodeAuraOn[0].value));
  const spec = { wizards, game, units,
    combat: { attacker: sa.Vars.Attacker, defender: sa.Vars.Defender, plane, x, y,
      enchantments: { defender: nonzero(combat.slice(0, 100)),
        attacker: nonzero(combat.slice(100, 200)) } },
    attack: { kind: ranged ? 'ranged' : 'melee', attacker: 0, defender: 1, report: 'damage' } };
  if (aura) spec.node_auras = [{ plane, x, y, aura }];
  if (water) {
    spec.tiles = [{ plane, x, y, land_type: LAND_TYPE_OCEAN }];
    // Each card's Wind Walking ally, as caster_records_compare.js states it: its player's island.
    const island = ['a', 'b'].map((side, k) => (state[side].abilities.allyWindWalking ? k : -1))
      .filter(k => k >= 0);
    if (island.length) spec.island = island;
  }
  // The cards' received holy bonus and resistance to all, as caster_records_compare.js states them.
  const received = ['a', 'b'].flatMap((side, k) => {
    const abilities = state[side].abilities;
    return [[1, Number(abilities.enchantment_holyBonus || 0)],
      [3, Number(abilities.enchantment_resistanceToAll || 0)]]
      .filter(([, v]) => v > 0).map(([kind, value]) => [k, kind, value]);
  });
  if (received.length) spec.received = received;
  const city = same('the combat city', [sa, sb].map(s => s.Cities[1]));
  if (city.plane !== 0) {
    spec.city = { owner: city.Owner, race: city.Race, plane: city.plane, x: city.x, y: city.y,
      buildings: nonzero(city.Buildings),
      enchantments: Object.fromEntries(city.Enchantments.map((owner, k) => [k + 1, owner])
        .filter(([, owner]) => owner >= 0)),
      fields: nonzeroFields(city, ['Race', 'plane', 'Owner', 'x', 'y', 'Buildings',
        'Enchantments']) };
    spec.difficulty = 1;
    const walls = same('CD.Wallstate', [sa, sb].map(s => s.CD.Wallstate));
    if (state.globals.cityWalls === 'damaged') spec.combat.wall_states = nonzero(walls);
  }
  return { spec };
}

function runOracle(spec, args) {
  const py = [ORACLE, '--version', VERSION, '-', '--mode', option(args, '--mode', 'auto')];
  for (const flag of ['--samples', '--seconds', '--seed', '--cache']) {
    const value = option(args, flag, undefined);
    if (value !== undefined) py.push(flag, value);
  }
  if (args.includes('--no-cache')) py.push('--no-cache');
  try {
    return JSON.parse(execFileSync('python', py, { input: JSON.stringify(spec),
      maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'] }).toString());
  } catch (err) {
    return { error: String(err.stderr || err.message).trim() };
  }
}

// A pmf of the oracle's (value: probability, or [probability, standard error]) as a distribution.
function asDist(realm, pmf, map = v => v) {
  const dist = [0];
  for (const [value, weight] of Object.entries(pmf)) {
    realm.addDistProbability(dist, map(Number(value)), Array.isArray(weight) ? weight[0] : weight);
  }
  return dist;
}

// The standing units `CheckCombatEnd` counts on the port's records (click.c): [the attacking
// player's, the other's], each card unit `incombat` and not `dead`, one of `confusioneffect` 2 on
// both sides.
function standingCounts(prepared) {
  const counts = [0, 0];
  const attacker = prepared.a.state.Vars.Attacker;
  [[prepared.a.state, 0], [prepared.b.state, 1]].forEach(([s, k]) => {
    const base = s.BaseUnits[k];
    if (!base.incombat || base.dead) return;
    if (base.confusioneffect === 2) { counts[0]++; counts[1]++; }
    else counts[s.Units[k].owner === attacker ? 0 : 1]++;
  });
  return counts;
}

// The two distributions compared bin by bin (attack_compare.js's compareSide).
function compareSide(realm, calc, engine, method, samples) {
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
    if (method === 'sample') {
      if (Math.abs(e - c) < 1e-9) row.z = 0;
      else if (c * samples < RARE_COUNT) {
        const lambda = c * samples;
        const k = Math.round(e * samples);
        let tail = 0;
        const lf = n => { let s = 0; for (let i = 2; i <= n; i++) s += Math.log(i); return s; };
        const pmf = i => (lambda === 0 ? (i === 0 ? 1 : 0)
          : Math.exp(i * Math.log(lambda) - lambda - lf(i)));
        if (k >= lambda) for (let i = k; i < k + 200; i++) tail += pmf(i);
        else for (let i = 0; i <= k; i++) tail += pmf(i);
        row.p = Math.min(1, 2 * tail);
        fail = fail || row.p < P_LIMIT;
      } else {
        row.z = +((e - c) / Math.sqrt(c * (1 - c) / samples)).toFixed(2);
        worst = Math.max(worst, Math.abs(row.z));
      }
    } else worst = Math.max(worst, Math.abs(e - c));
    rows.push(row);
  }
  const out = { rows, calcMean: realm.expectedDamage(calc), engineMean: realm.expectedDamage(engine) };
  if (method === 'sample') {
    const se = Math.sqrt(realm.distributionStdDev(calc) ** 2 / samples);
    const same = Math.abs(out.engineMean - out.calcMean) < 1e-9 * Math.max(1, Math.abs(high));
    out.meanZ = same ? 0 : se > 0 ? (out.engineMean - out.calcMean) / se : Infinity;
    out.worst = Math.max(worst, Math.abs(out.meanZ));
    out.fail = fail || out.worst >= Z_LIMIT;
  } else {
    out.worst = worst;
    out.fail = worst >= 1e-9;
  }
  return out;
}

// Each side's record means beside the card's.
const RECORD_METRICS = [['normal', 'regularDamage'], ['record Undeaddamage', 'undeadDamage'],
  ['record Irrecoverabledamage', 'irreversibleDamage'], ['record bonushp', 'extraHits']];

function compareFixture(realm, context, name, args) {
  const preset = realm.PRESETS[name];
  if (!preset) throw new Error(`no fixture ${name}`);
  if (preset.version !== VERSION) throw new Error(`${name} is not ${VERSION}`);
  const { state, prepared, result, pending } = resolvePreset(realm, name, preset);
  if (pending) return { name, skip: `pending: ${pending.join('; ')}` };
  // A matchup the card refuses at `CheckCombatEnd` alone is set beside the game's own: the oracle
  // runs combat entry over the same records and reports whether its `CheckCombatEnd` ends the
  // combat (caster_attack_oracle.py, step 0).
  const ended = prepared.a.supported && prepared.b.supported && result.invalid.length === 1
    && result.invalid[0].test === 'CheckCombatEnd';
  if (!prepared.a.supported || !prepared.b.supported || (result.invalid.length && !ended)) {
    return { name, skip: `invalid matchup: ${result.invalid.map(s => s.reason).join('; ')}` };
  }
  if (result.refusal) return { name, skip: `the card refuses the click: ${result.refusal.message}` };
  const made = ended ? specOf(context, state, prepared, !!state.globals.rangedCheck, false)
    : specOf(context, state, prepared, result.exchange.ranged);
  if (made.skip) return { name, skip: made.skip };
  const out = runOracle(made.spec, args);
  if (out.error) return { name, error: out.error };
  if (ended || out.refused) {
    // Agreement is the game ending the combat at the same test, `CheckCombatEnd`, with the same
    // count of standing units on each side.
    const counted = /counts (\d+) living units on the attacking player's side and (\d+) on the other/
      .exec(out.refused || '');
    const engineCounts = counted ? [Number(counted[1]), Number(counted[2])] : null;
    const calcCounts = ended ? standingCounts(prepared) : null;
    return { name, method: 'combat end', samples: 0, runs: 0, sides: {}, records: [],
      calcRefusal: ended ? `${result.invalid[0].reason} (${calcCounts.join(' and ')} standing)`
        : null, engineRefusal: out.refused || null,
      agree: ended && !!engineCounts && engineCounts.join() === calcCounts.join(),
      recordsAgree: true, totalsCompared: true };
  }
  const method = out.sampled ? 'sample' : 'enumerate';
  const pmfs = out.sampled || out.game;
  const samples = out.samples || 0;
  const sides = {};
  const records = [];
  for (const [key, side] of [['a', 'attacker'], ['b', 'defender']]) {
    const card = result.sides[key];
    const start = card.remainingHp;
    const bonus = pmfs[`${side} record bonushp`].pmf;
    const fixed = Object.keys(bonus).length === 1;
    if (fixed) {
      sides[`to${key.toUpperCase()}`] = compareSide(realm, card.damage,
        asDist(realm, pmfs[`${side} total`].pmf, d => Math.min(start, d)), method, samples);
    }
    for (const [oracleKey, metric] of RECORD_METRICS) {
      const engine = oracleKey === 'normal' ? pmfs[`${side} record Totaldamage`].mean
        - pmfs[`${side} record Irrecoverabledamage`].mean - pmfs[`${side} record Undeaddamage`].mean
        : pmfs[`${side} ${oracleKey}`].mean;
      records.push({ side, metric, calc: realm.expectedDamage(card.categories[metric]), engine });
    }
    records.push({ side, metric: 'dead', calc: card.destroyed,
      engine: pmfs[`${side} record dead`].mean });
  }
  const recordsWorst = Math.max(...records.map(r => Math.abs(r.calc - r.engine)));
  return { name, method, samples, runs: out.runs, sides, records,
    agree: Object.values(sides).every(s => !s.fail),
    recordsAgree: method === 'sample' || recordsWorst < 1e-9,
    totalsCompared: Object.keys(sides).length === 2 };
}

function print(report, args, all) {
  if (args.includes('--json')) { console.log(JSON.stringify(report, null, 1)); return; }
  const count = f => report.filter(f).length;
  console.log(`${VERSION} fixtures: ${report.length}; agree ${count(r => r.sides && r.agree)}; `
    + `disagree ${count(r => r.sides && !r.agree)}; records disagree `
    + `${count(r => r.sides && !r.recordsAgree)}; oracle errors ${count(r => r.error)}; `
    + `skipped ${count(r => r.skip)}`);
  for (const r of report) {
    if (r.skip) { if (!all) console.log(`${r.name}: skipped (${r.skip})`); continue; }
    if (r.error) { console.log(`${r.name}: ORACLE ERROR ${r.error.split('\n').pop()}`); continue; }
    if (all && r.agree && r.recordsAgree) continue;
    if (r.method === 'combat end') {
      console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}, combat end; card: `
        + `${r.calcRefusal || 'the click is made'}; game: ${r.engineRefusal || 'the click is made'}`);
      continue;
    }
    console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}${r.recordsAgree ? ''
      : ', RECORDS DISAGREE'}${r.totalsCompared ? '' : ', totals not compared (bonushp varies)'}, `
      + `${r.method}${r.runs ? `, ${r.runs} runs` : `, ${r.samples} samples`}`);
    for (const [side, s] of Object.entries(r.sides)) {
      console.log(`  ${side}: mean calc ${s.calcMean.toFixed(4)} engine ${s.engineMean.toFixed(4)}`
        + (s.meanZ !== undefined ? ` (z ${s.meanZ.toFixed(2)})` : '')
        + `; ${r.method === 'sample' ? 'max |z|' : 'max |dp|'} ${s.worst.toExponential(2)}`);
      console.log('    ' + s.rows.filter(x => x.calc || x.engine).map(x => `${x.dmg}: ${x.calc} / `
        + `${x.engine}` + (x.z !== undefined ? ` (z ${x.z})` : '')
        + (x.p !== undefined ? ` (p ${x.p.toPrecision(2)})` : '')).join('   '));
    }
    console.log('  records, calc / engine mean: ' + r.records.map(x => `${x.side} ${x.metric} `
      + `${x.calc.toFixed(4)} / ${x.engine.toFixed(4)}`).join('; '));
  }
  if (all) {
    const skipped = {};
    for (const r of report.filter(x => x.skip)) (skipped[r.skip] = skipped[r.skip] || []).push(r.name);
    console.log('\nskipped:');
    for (const [why, list] of Object.entries(skipped).sort((x, y) => y[1].length - x[1].length)) {
      console.log(`  ${list.length}  ${why.slice(0, 160)}`);
    }
  }
}

function main() {
  const args = process.argv.slice(2);
  const valued = new Set(['--mode', '--samples', '--seconds', '--seed', '--cache']);
  const { realm, context } = prepareRealm(defaultSelectedVersion());
  const all = args.includes('--all');
  const names = all ? Object.keys(realm.PRESETS).filter(n => realm.PRESETS[n].version === VERSION)
    : args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  if (!names.length) throw new Error(`name at least one ${VERSION} fixture, or pass --all`);
  const report = [];
  for (const name of names) {
    const entry = compareFixture(realm, context, name, args);
    report.push(entry);
    if (all && !entry.skip) {
      process.stderr.write(`[${report.length}/${names.length}] ${name}: ${entry.error ? 'error'
        : `${entry.agree ? 'agree' : 'DISAGREE'}${entry.recordsAgree ? '' : ', RECORDS DISAGREE'}`}\n`);
    }
  }
  print(report, args, all);
}

module.exports = { compareFixture, specOf, layoutName };

if (require.main === module) main();
