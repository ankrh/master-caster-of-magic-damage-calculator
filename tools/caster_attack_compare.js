// INSTRUMENT: CoM2 and Warlord fixture attack PMFs, the calculator's card (casterNativeCard) beside Caster.exe's own PerformMeleeAttack / PerformRangedAttack (tools/caster_attack_oracle.py). Read by whoever ports a modern attack and checks the card against the game.
'use strict';

// The modern counterpart of tools/attack_compare.js. For each named fixture of the version, the
// card is resolved as the page resolves it (`resolvePreset`, `tools/preset_evaluation.js`), or for
// Warlord by the Caster engine's own routines called directly (`ENGINE_ROUTINES.caster`,
// Calculator/engines.js), the routines the page serves it (`engineRoutines`), and the engine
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
//   - `GD.Maxwizards`, each `GD.Events[k].startturn` and each game option `GD.options[k]` are the
//     preparations', which state them alike (native/caster/translate.c);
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
//   - the click's verdict is the game's own admission (the oracle's steps 0 and 1:
//     `CheckCombatEnd`, `HumanCombatTurn`, the selection's `Iscombatunitof` and
//     `UnitCombatMovesLeft`, the target's `CombatUnitOnTile` and `HumanAttackType`'s choice, Shift
//     held iff the Ranged attack control is unticked), set beside the card's: the card's invalid
//     matchup at `CheckCombatEnd` beside the game's combat end, with the same units counted
//     standing on each side; its refused click beside the game's refusal, by the refusing test's
//     site (CASTER_CLICK_REFUSALS, Calculator/caster_card.js); and its admitted click beside the
//     game's admission, after which the attack is compared. Where the card states no squares (a
//     refusal before click_squares), the oracle's units keep `CombatUnitStartingPosition`'s. The
//     game's `incombat`, and for a unit it has in the combat its `dead` and, for the attacker,
//     its `combatmovesleft`, before the click record overwrote them, are set beside the port's,
//     since the admission reads the port's (`preClick`);
//   - a matchup a Ruling or a deviation refuses at no engine test is held to that rule, by this
//     instrument's own reading of it, not compared with the game (method "ruling"): Sailing with a
//     stated city (CLAUDE.md, Deliberate deviations), and in Warlord Moats with City walls None
//     (CLAUDE.md, Rulings) and a node's Combat tile terrain beside a Node aura of another realm
//     or none (user, 2026-11-28), at once; and, with a stated city, no pair
//     of squares of the two City positions' kinds at the click's distance (CLAUDE.md, Rulings:
//     City positions), unless the game refuses first, at a test that reads no square;
//   - the combat square's land type is the port's (native/caster/translate.c: Ocean where a card's
//     Sailing states water, else Grassland), the oracle's "tiles" entry for an Ocean one; on
//     water the unit's `incombat` is not stated at the click, so participation is the game's own
//     `InitIncombatStatus` (CLAUDE.md, Rulings: on water "Whether the unit takes part in the
//     combat is `InitIncombatStatus`'s own test"; F459.1.evidence.md R13, R15), and each card's
//     Wind Walking ally is the oracle's "island" for its player (CLAUDE.md, Rulings; as
//     caster_records_compare.js states it). No request is cast, so `Checkfordrowning`, which
//     `SpellEffect` and `UnitDies` run, is not reached: the attack routines call neither
//     (Combat.PerformAttacks.pas, Combat.DamageHandling.pas). Another land type is skipped in CoM2;
//   - in Warlord, whose terrain is stated (CLAUDE.md, Rulings: the Warlord terrain Ruling): the
//     combat tile's land type and ore are the port's (`Map[0]`), water where the land type is one
//     of the four below Grassland; `GD.Climate` and `GD.CurrentTurn` are the preparations';
//     each card unit's starting square (`CombatUnitStartingPosition`'s first square of its side)
//     and its click square hold the kind its card states (`square_kind`), and the fixed squares
//     (1, 11) and (1, 12) sea on a stated sea map, else grass, as caster_records_compare.js
//     states them (a case whose two cards state different kinds for one square is skipped);
//     wizard 0's and 1's research (`Spells`), `Custom` data and `StartingRace` are their card's
//     preparation's; the master variable `ETERNALNIGHTCOUNT` is the preparations'; the script
//     set is the one the port executes (caster_records_compare.js's WARLORD_PORTED_SCRIPTS); the
//     globals' off-card Poxbearers is a live unit of type 358 of player 0 on the combat tile, as
//     caster_records_compare.js states it; and a case stating Gods Play Dices, a corrupted
//     tile, an off-card ally unit or an Uphill Battle naming card A's side, player 0, which
//     Caster.exe's block never favours (uphillBattleSkip, caster_records_compare.js), is skipped;
//   - a card whose unit the port's preparation states made by a combat summon (its `summon`,
//     casterCardSummon) states it as caster_records_compare.js does (CLAUDE.md, Rulings: in CoM2
//     and Warlord a Combat Summoned card's unit is created by the summon during the combat): in
//     its place a unit of its player stated `dead`; the summon, caster_preparation_oracle.py's
//     "summon", cast by its side's player in its side's half-turn, by a Demon Lord for a Lesser
//     Demon, and in Warlord in a stated city stood on a square of its City position; its unit's
//     record the click record alone, at step 12 ("summoned_click_record"); and in Warlord every
//     square of the map but the other card's and the fixed ones its card's kind. Two summoned
//     cards, a received aura on a summoned card and an Earth Elemental summon square other than
//     its Combat square are skipped, as caster_records_compare.js skips them;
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
// A refusal agrees where both refuse with the same verdict (invalid or refused) at the same test,
// and the card's totals are certain at 0; "same verdict, other test" and "verdict disagrees" are
// its two disagreements.
//
// Usage: node tools/caster_attack_compare.js [--version com2_1.05.11|com2_warlord_1.5.12.9]
//          fixtureName ... | --all [--mode auto|enumerate|sample]
//          [--samples N] [--seconds S] [--seed S] [--jobs N] [--cache DIR | --no-cache]
//          [--parallel N] [--json]
// Requires python with unicorn and numpy on PATH (see tools/caster_attack_oracle.py).

const { execFile } = require('child_process');
const os = require('os');
const path = require('path');
const { prepareRealm, resolvePreset } = require('./preset_evaluation');
const { bindings, defaultSelectedVersion } = require('./calculator_sources');

const COM2 = 'com2_1.05.11';
const WARLORD = 'com2_warlord_1.5.12.9';
// The version compared: --version, else CoM2's.
let VERSION = COM2;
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
// unit's [cox, coy] and card B's, from the plan's stated stores, or null where the plan states
// none (a click refused before click_squares).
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
  if (squares.flat().every(v => v === null)) return null;
  if (squares.flat().includes(null)) throw new Error('the click states some squares, not all');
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

// MASTER.CAS `CTGrass` and `CTSea`, the Poxbearers unit type, and `CombatUnitStartingPosition`'s
// first square of the defender's and of the attacker's side, as caster_records_compare.js states
// them.
const CT_GRASS = 1;
const CT_SEA = 2;
const POXBEARERS = 358;
const STARTING_SQUARES = [[9, 12], [15, 12]];
// The Warlord card controls whose off-card units this instrument does not state.
const ALLY_CONTROLS = ['luckyStarAlly', 'allyGoblins', 'allyWarboss', 'mechanicalExpert'];

// Warlord's Earth Elemental summon (`MASTER.CAS~"SEarthElemental = 30;"`).
const EARTH_ELEMENTAL_SUMMON = 30;

// The combat summon that made each card's unit, as the port's preparation states it (`summon` and
// `summon_caster`, casterCardSummon, Calculator/caster_translate.js): [card A's, card B's], each
// null where no summon made it, else { spell, lesserDemon }, a Lesser Demon one whose caster is
// the Demon Lord (`CASTER_DEMON_LORD_TYPE`).
function summonsOf(context, prepared) {
  const { CASTER_DEMON_LORD_TYPE } = bindings(context, ['CASTER_DEMON_LORD_TYPE']);
  return [prepared.a, prepared.b].map(({ source }) => (source.summon ? { spell: source.summon,
    lesserDemon: source.summon_caster === CASTER_DEMON_LORD_TYPE } : null));
}

// Why the click of fixture state `state`, whose cards' preparations are `prepared` and whose
// summons are `summons` (summonsOf), is skipped for its summons, or null: the oracle makes one
// summon, and a received aura entry names a unit made before the summon (caster_oracle.py,
// "received"), as caster_records_compare.js skips it; in Warlord an Earth Elemental summon square
// other than the card's Combat square, which the unit would not stand on at every recalculation
// after its summon, as caster_records_compare.js skips it.
function summonSkip(state, prepared, summons) {
  if (summons.every(Boolean)) return 'two summoned cards (the oracle makes one summon)';
  const k = summons.findIndex(Boolean);
  if (k < 0) return null;
  const side = ['a', 'b'][k];
  const abilities = state[side].abilities;
  if (Number(abilities.enchantment_holyBonus || 0) > 0
    || Number(abilities.enchantment_resistanceToAll || 0) > 0) {
    return 'a received aura on a summoned unit';
  }
  const { source } = prepared[side];
  if (VERSION === WARLORD && summons[k].spell === EARTH_ELEMENTAL_SUMMON
    && source.summon_square_kind !== source.square_kind) {
    return 'an Earth Elemental summon square other than its Combat square';
  }
  return null;
}

// Why the Warlord click of fixture state `state`, prepared as `sa` and `sb`, is skipped, or null.
function warlordSkip(state, sa, sb) {
  const g = state.globals;
  if (['a', 'b'].some(side => (state[side].abilities.godsPlayDicesFlag || 'none') !== 'none')) {
    return "Gods Play Dices' hash (not stated)";
  }
  if (g.combatCorrupted) return 'a corrupted combat tile';
  const uphill = require('./caster_records_compare').uphillBattleSkip(g);
  if (uphill) return uphill;
  if (['a', 'b'].some(side => ALLY_CONTROLS.some(key => {
    const v = state[side].abilities[key];
    return v === true || Number(v) > 0;
  }))) return 'an off-card ally unit (not stated)';
  if (!sa.square_kind[0] || !sb.square_kind[1]) return 'a card unit whose square kind is not stated';
  return null;
}

// The Warlord combat map's stated squares (`combat.terrain`): each card unit's starting square and
// click square `squares` (or its starting square alone where `squares` is null) of its card's
// kind, and the fixed squares (1, 11) and (1, 12); a summoned card's unit (`summons`, summonsOf)
// has no starting square, and every other square of the map holds its card's kind, as
// caster_records_compare.js states a summoned card's map: the unit stands from its summon on the
// square the summon's placement picks, which the other card's unit does not hold; or { skip }
// where two of them collide.
function warlordTerrain(state, sa, sb, squares, summons) {
  const defender = sa.Vars.Defender;
  const terrain = {};
  const fixed = state.globals.seaMap ? CT_SEA : CT_GRASS;
  const put = (square, kind) => {
    const key = square.join(',');
    if (key in terrain && terrain[key] !== kind) return false;
    terrain[key] = kind;
    return true;
  };
  for (const square of [[1, 11], [1, 12]]) put(square, fixed);
  for (const [k, s] of [[0, sa], [1, sb]]) {
    const kind = s.square_kind[k];
    const start = STARTING_SQUARES[k === defender ? 0 : 1];
    if ((!summons[k] && !put(start, kind)) || (squares && !put(squares[k], kind))) {
      return { skip: 'two stated squares of different kinds coincide' };
    }
  }
  const k = summons.findIndex(Boolean);
  if (k >= 0) {
    const kind = [sa, sb][k].square_kind[k];
    for (const key of require('./caster_records_compare').battlefieldSquares()) {
      if (!(key in terrain)) terrain[key] = kind;
    }
  }
  return terrain;
}

// The spec of the click of fixture state `state` whose cards' preparations are `prepared`, its
// kind `ranged` the Ranged attack control's, or { skip }. Where `squared` is false, or the click
// states no squares, the oracle's units keep `CombatUnitStartingPosition`'s.
function specOf(context, state, prepared, ranged, squared = true) {
  const sa = prepared.a.state;
  const sb = prepared.b.state;
  // The first stated tile is the combat square (native/caster/translate.c); the others are the
  // ore around the city that built a unit, which the click does not read.
  const land = same("the combat square's LandType", [sa, sb].map(s => s.Map[0].LandType));
  const warlord = VERSION === WARLORD;
  if (!warlord && land !== LAND_TYPE_GRASSLAND && land !== LAND_TYPE_OCEAN) {
    return { skip: `a combat tile of land type ${land} (unmapped)` };
  }
  const summons = summonsOf(context, prepared);
  const summonWhy = summonSkip(state, prepared, summons);
  if (summonWhy) return { skip: summonWhy };
  if (warlord) {
    const why = warlordSkip(state, sa, sb);
    if (why) return { skip: why };
  }
  const water = warlord ? land < LAND_TYPE_GRASSLAND : land === LAND_TYPE_OCEAN;
  const game = { Maxwizards: same('GD.Maxwizards', [sa, sb].map(s => s.GD.Maxwizards)) };
  if (warlord) {
    game.Climate = same('GD.Climate', [sa, sb].map(s => s.GD.Climate));
    game.CurrentTurn = same('GD.CurrentTurn', [sa, sb].map(s => s.GD.CurrentTurn));
  }
  for (const [key, value] of Object.entries(sa.GD)) {
    const event = /^Events_(\d+)_startturn$/.exec(key);
    if (event && same(key, [value, sb.GD[key]])) game[`Events[${event[1]}].startturn`] = value;
  }
  // `GD.options[1..100]`, which `SCORINGOPTION(k)` reads: the port's array is 0-based.
  sa.GD.options.forEach((value, i) => {
    if (same(`GD.options[${i + 1}]`, [value, sb.GD.options[i]])) game[`options[${i + 1}]`] = 1;
  });
  const squares = squared ? clickSquares(context, prepared, state.globals) : null;
  // The port's fields the click record states that the game's selection reads (preClick).
  const preClick = [sa.BaseUnits[0], sb.BaseUnits[1]].map(record => Object.fromEntries(
    ['combatmovesleft', 'dead', 'incombat'].map(f => [f, record[f]])));
  const { CombatX: x, CombatY: y, CombatPlane: plane } = sa.Vars;
  const wizards = {};
  sa.Wizards.forEach((wizard, w) => {
    const from = w === 1 ? sb.Wizards[1] : wizard;
    const entry = { retorts: nonzero(from.Retorts), global_enchantments:
      nonzero(from.GlobalEnchantments) };
    if (warlord) {
      const fields = { ...(from.Spells.some(v => v) ? { Spells: nonzero(from.Spells) } : {}),
        ...(from.Custom.some(v => v) ? { Custom: nonzero(from.Custom) } : {}),
        ...(from.StartingRace ? { StartingRace: from.StartingRace } : {}) };
      if (Object.keys(fields).length) entry.fields = fields;
    }
    if (Object.keys(entry.retorts).length || Object.keys(entry.global_enchantments).length
      || entry.fields) {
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
    // A summoned card's unit is made by its summon after combat entry (CLAUDE.md, Rulings: in CoM2
    // and Warlord a Combat Summoned card's unit is created by the summon during the combat), as
    // caster_records_compare.js states it: in its place a unit of its player stated `dead`, the
    // summon's target for the oracle's half-turn assignment, which no unit loop reads.
    if (summons[k]) return { owner: k, plane, x, y, record: { dead: 1 }, click_record: click };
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
  if (warlord) {
    const terrain = warlordTerrain(state, sa, sb, squares, summons);
    if (terrain.skip) return terrain;
    spec.combat.terrain = terrain;
    spec.tiles = [{ plane, x, y, land_type: land,
      ...(sa.Map[0].OreType ? { ore_type: sa.Map[0].OreType } : {}) }];
    spec.master = { ETERNALNIGHTCOUNT: same('ETERNALNIGHTCOUNT',
      [sa, sb].map(s => s.Master.ETERNALNIGHTCOUNT)) };
    // Required here, not at load: caster_records_compare.js requires this module.
    spec.scripts = require('./caster_records_compare').WARLORD_PORTED_SCRIPTS;
    if (state.globals.poxHost) spec.units.push({ type: POXBEARERS, owner: 0, plane, x, y });
  }
  if (water) {
    if (!warlord) spec.tiles = [{ plane, x, y, land_type: LAND_TYPE_OCEAN }];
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
  // A summoned card's summon (caster_preparation_oracle.py's "summon"): cast by its side's player,
  // first in its side's half-turn, as caster_records_compare.js casts it, a Lesser Demon's by a
  // Demon Lord, and in Warlord in a stated city stood on a square of its City position (CLAUDE.md,
  // Rulings: City positions); its unit, the one after the spec's units, takes its click record at
  // the oracle's step 12 ("summoned_click_record") and makes or takes the click.
  const k = summons.findIndex(Boolean);
  if (k >= 0) {
    const side = ['a', 'b'][k];
    const { click_record: click, ...placeholder } = units[k];
    units[k] = placeholder;
    spec.summoned_click_record = click;
    spec.requests = [{ kind: 'summon', spell: summons[k].spell, stage: 'combat', caster: k,
      target: k, lesser_demon: summons[k].lesserDemon,
      ...(warlord && spec.city ? { city_position: state[side].cityPosition,
        walls: state.globals.cityWalls !== 'none' } : {}) }];
    spec.attack[k === 0 ? 'attacker' : 'defender'] = spec.units.length;
  }
  return { spec, preClick, water };
}

// The rules this instrument holds a matchup to at no engine test, by its own reading of them:
// 'Sailing with a stated city' (CLAUDE.md, Deliberate deviations: a unit whose base record has
// Sailing where the fixed settings state a city; Sailing a script grants in the combat is exempt), 'Moats with City walls None' (CLAUDE.md, Rulings; the card refuses
// it at its City settings, casterContextFromFacts, Calculator/caster_translate.js), 'node terrain
// without its aura' (user, 2026-11-28; the card refuses it at its Node aura, as above), or 'city positions' (CLAUDE.md, Rulings: City positions; no
// square of card A's position's kind lies at the click's distance from one of card B's), or
// null. The city is the port's combat city (`Cities[1]`, as specOf states it); the kinds are the
// Ruling's: Outside a square of the 29 by 29 map not in the city's 4x4, 6 <= x <= 9 and
// 10 <= y <= 13 (`inferred_InsideWallCoordinates` $005B3ECC..$005B3EFC, F459.6.evidence.md), Wall
// one of its twelve boundary squares, Inner one of its four inner squares; the distance is
// Chebyshev (`CombatDistance`), the Ranged attack control's distance on a ranged click, else 1.
// The card's refusing test of a rule whose test is not named by the rule itself.
const RULE_TESTS = Object.freeze({ 'Moats with City walls None': 'City settings',
  'node terrain without its aura': 'Node aura' });

// The node aura of each node land type the Combat tile terrain states (F971.evidence.md E1).
const NODE_LAND_TYPE_AURAS = Object.freeze({ 13: 'chaos', 14: 'nature', 15: 'sorcery' });

function ruleOf(state, prepared) {
  if (VERSION === WARLORD && state.globals.combatTerrain in NODE_LAND_TYPE_AURAS
    && state.globals.nodeAura !== NODE_LAND_TYPE_AURAS[state.globals.combatTerrain]) {
    return 'node terrain without its aura';
  }
  const city = same('the combat city', [prepared.a.state, prepared.b.state].map(s => s.Cities[1]));
  if (city.plane === 0) return null;
  if (prepared.a.state.BaseUnits[0].Sailing || prepared.b.state.BaseUnits[1].Sailing) {
    return 'Sailing with a stated city';
  }
  if (VERSION === WARLORD && state.globals.fortification === true
    && state.globals.cityWalls === 'none') return 'Moats with City walls None';
  const inside = (x, y) => x >= 6 && x <= 9 && y >= 10 && y <= 13;
  const kind = (x, y) => (!inside(x, y) ? 'outside'
    : x === 6 || x === 9 || y === 10 || y === 13 ? 'wall' : 'inner');
  const distance = state.globals.rangedCheck ? Number(state.globals.rangedDist) : 1;
  for (let y = 1; y <= 29; y++) for (let x = 1; x <= 29; x++) {
    if (kind(x, y) !== state.b.cityPosition) continue;
    for (let y2 = 1; y2 <= 29; y2++) for (let x2 = 1; x2 <= 29; x2++) {
      if (kind(x2, y2) === state.a.cityPosition
        && Math.max(Math.abs(x2 - x), Math.abs(y2 - y)) === distance) return null;
    }
  }
  return 'city positions';
}

// The card's verdict: { verdict: 'admitted', ranged }, { verdict: 'refused', site, test },
// { verdict: 'invalid', site, test } (CheckCombatEnd), { verdict: 'ruling', test } (a refusal at
// no engine test, CASTER_CLICK_REFUSALS' rules), or null for an invalid matchup of another
// kind.
function cardVerdict(result) {
  if (result.refusal) {
    return { verdict: 'refused', site: result.refusal.site, test: result.refusal.test };
  }
  if (result.invalid.length === 1) {
    const [x] = result.invalid;
    if (x.site === null) return { verdict: 'ruling', test: x.test };
    if (x.test === 'CheckCombatEnd') return { verdict: 'invalid', site: x.site, test: x.test };
  }
  if (result.invalid.length) return null;
  return { verdict: 'admitted', ranged: result.exchange.ranged };
}

// The game's verdict, from the oracle's "admission".
function gameVerdict(admission) {
  if (admission.verdict === 'ended') return { verdict: 'invalid', site: admission.site };
  if (admission.verdict === 'refused') return { verdict: 'refused', site: admission.site };
  return { verdict: 'admitted', ranged: admission.kind === 'ranged' };
}
// The admission's sites that read no square (the oracle's step 1): its combat end, half-turn
// and selection tests.
const SQUARELESS_SITES = ['$006D38C4', '$006D391A', '$005BB013', '$006D3A22'];

const verdictText = v => (v.verdict === 'admitted' ? `admitted ${v.ranged ? 'ranged' : 'melee'}`
  : v.verdict === 'ruling' ? `refused by the rule: ${v.test}`
    : `${v.verdict} at ${v.site}${v.test ? ` (${v.test})` : ''}`);

function runOracle(spec, args) {
  const py = [ORACLE, '--version', VERSION, '-', '--mode', option(args, '--mode', 'auto')];
  for (const flag of ['--samples', '--seconds', '--seed', '--cache', '--jobs']) {
    const value = option(args, flag, undefined);
    if (value !== undefined) py.push(flag, value);
  }
  if (args.includes('--no-cache')) py.push('--no-cache');
  return new Promise(resolve => {
    const child = execFile('python', py, { maxBuffer: 1 << 28 }, (err, stdout, stderr) => {
      if (err) { resolve({ error: String(stderr || err.message).trim() }); return; }
      try {
        resolve(JSON.parse(stdout));
      } catch (parseErr) {
        resolve({ error: String(stderr || parseErr.message).trim() });
      }
    });
    child.stdin.end(JSON.stringify(spec));
  });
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

// The fixture `name`'s card, as resolvePreset returns it: the page's, or for Warlord the Caster
// engine's own routines called directly, the ones the page serves it (`engineRoutines`).
function resolveCard(realm, context, name, preset) {
  if (VERSION !== WARLORD) return resolvePreset(realm, name, preset);
  const { ENGINE_ROUTINES } = bindings(context, ['ENGINE_ROUTINES']);
  const engine = ENGINE_ROUTINES.caster;
  const state = realm.presetToCardState(name, preset);
  const prepared = engine.prepareCards(state.a, state.b, state.globals, { trace: true });
  const card = engine.card(prepared);
  if (!card.supported) return { state, prepared, pending: card.unsupported };
  return { state, prepared, card, result: card.result };
}

async function compareFixture(realm, context, name, args) {
  const preset = realm.PRESETS[name];
  if (!preset) throw new Error(`no fixture ${name}`);
  if (preset.version !== VERSION) throw new Error(`${name} is not ${VERSION}`);
  const { state, prepared, result, pending } = resolveCard(realm, context, name, preset);
  if (pending) return { name, skip: `pending: ${pending.join('; ')}` };
  const card = prepared.a.supported && prepared.b.supported ? cardVerdict(result) : null;
  if (!card) {
    return { name, skip: `invalid matchup: ${result.invalid.map(s => s.reason).join('; ')}` };
  }
  const ranged = !!state.globals.rangedCheck;
  if (card.verdict === 'admitted' && card.ranged !== ranged) {
    throw new Error(`${name}: the card admits a ${card.ranged ? 'ranged' : 'melee'} click the `
      + 'Ranged attack control does not state');
  }
  const certainZero = dist => realm.expectedDamage(dist) === 0
    && realm.distributionStdDev(dist) === 0;
  const zero = card.verdict !== 'admitted' && certainZero(result.sides.a.damage)
    && certainZero(result.sides.b.damage);
  const ruled = rule => ({ name, method: 'ruling', ruling: rule, samples: 0, runs: 0, sides: {},
    records: [], calcRefusal: card.verdict === 'admitted' ? null : verdictText(card),
    agree: card.verdict === 'ruling' && card.test === (RULE_TESTS[rule] || rule) && zero,
    recordsAgree: true, totalsCompared: true });
  const rule = ruleOf(state, prepared);
  if (rule === 'Sailing with a stated city' || rule === 'Moats with City walls None'
    || rule === 'node terrain without its aura') {
    return ruled(rule);
  }
  const made = specOf(context, state, prepared, ranged, !rule);
  if (made.skip) return { name, skip: made.skip };
  const out = await runOracle(made.spec, args);
  if (out.error) return { name, error: out.error };
  const game = gameVerdict(out.admission);
  const preClick = [];
  ['attacker', 'defender'].forEach((side, k) => {
    const gameRecord = out.admission.pre_click[side];
    for (const [field, port] of Object.entries(made.preClick[k])) {
      const engine = gameRecord[field];
      // On water the click record does not state `incombat` (specOf).
      if (field === 'incombat' && made.water) continue;
      // A unit the game has out of the combat is read by no test of the click for its moves or
      // `dead`: `CheckCombatEnd` ($005BB855), `Iscombatunitof` ($005B0DF8) and `CombatUnitOnTile`
      // (F459.8.evidence.md S2) each test `incombat` first.
      if (field !== 'incombat' && !gameRecord.incombat) continue;
      // The defender's moves are read by no test of the click; the half-turns the oracle runs
      // over the stated records reset them with the curses card A's side casts in the click's
      // half-turn already on the record (Black Sleep: `CombatEndTurn` $005BC178), which the port casts
      // after that reset (CLAUDE.md, Rulings: the half-turns).
      if (field === 'combatmovesleft' && side === 'defender') continue;
      if (engine !== port) preClick.push({ side, field, port, engine });
    }
  });
  if (rule && !(game.verdict !== 'admitted' && SQUARELESS_SITES.includes(game.site))) {
    return { ...ruled(rule), preClick };
  }
  if (card.verdict !== 'admitted' || game.verdict !== 'admitted') {
    const verdictAgrees = card.verdict === game.verdict;
    const testAgrees = verdictAgrees && card.site === game.site;
    // A combat end agrees where the game counts the same units standing on each side as the
    // port's records give.
    let counts = null;
    if (testAgrees && card.verdict === 'invalid') {
      const counted = /counts (\d+) living units on the attacking player's side and (\d+) on the other/
        .exec(out.refused || '');
      counts = { calc: standingCounts(prepared),
        engine: counted ? [Number(counted[1]), Number(counted[2])] : null };
    }
    const countsAgree = !counts || (!!counts.engine && counts.engine.join() === counts.calc.join());
    return { name, method: 'refusal', samples: 0, runs: 0, sides: {}, records: [],
      calcRefusal: verdictText(card), engineRefusal: verdictText(game), engineReason: out.refused,
      refusal: !verdictAgrees ? 'verdict disagrees' : !testAgrees ? 'same verdict, other test'
        : 'same verdict and test', counts, preClick,
      agree: testAgrees && countsAgree && (card.verdict === 'admitted' || zero),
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
  return { name, method, samples, runs: out.runs, sides, records, preClick,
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
    + `skipped ${count(r => r.skip)}; refusals ${count(r => r.method === 'refusal')} (same test `
    + `${count(r => r.refusal === 'same verdict and test')}, other test `
    + `${count(r => r.refusal === 'same verdict, other test')}, verdict disagrees `
    + `${count(r => r.refusal === 'verdict disagrees')}); held to a ruling `
    + `${count(r => r.method === 'ruling')}; port and game differ before the click record `
    + `${count(r => r.preClick && r.preClick.length)}`);
  for (const r of report) {
    if (r.skip) { if (!all) console.log(`${r.name}: skipped (${r.skip})`); continue; }
    if (r.error) { console.log(`${r.name}: ORACLE ERROR ${r.error.split('\n').pop()}`); continue; }
    if (all && r.agree && r.recordsAgree && !(r.preClick && r.preClick.length)) continue;
    const preClick = r.preClick && r.preClick.length ? '; before the click record, port / game: '
      + r.preClick.map(x => `${x.side} ${x.field} ${x.port} / ${x.engine}`).join(', ') : '';
    if (r.method === 'ruling') {
      console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}, ruling: ${r.ruling}; the card `
        + `${r.calcRefusal ? `refuses: ${r.calcRefusal}` : 'makes the click'}${preClick}`);
      continue;
    }
    if (r.method === 'refusal') {
      console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}, ${r.refusal}; card: `
        + `${r.calcRefusal}; game: ${r.engineRefusal}`
        + (r.counts ? `; standing, card ${r.counts.calc.join(' and ')}, game `
          + `${r.counts.engine ? r.counts.engine.join(' and ') : 'not counted'}` : '') + preClick);
      if (r.engineReason) console.log(`  game: ${r.engineReason}`);
      continue;
    }
    console.log(`${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}${r.recordsAgree ? ''
      : ', RECORDS DISAGREE'}${r.totalsCompared ? '' : ', totals not compared (bonushp varies)'}, `
      + `${r.method}${r.runs ? `, ${r.runs} runs` : `, ${r.samples} samples`}${preClick}`);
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

// --parallel N fixtures are in flight at once (default 1), each its own oracle process, and the
// report keeps the fixtures' order. With N above 1 and no --jobs, each oracle gets --jobs of the
// cores over N, at least 1, so that their enumeration pools do not contend. An enumeration over
// fewer workers sums its paths in another order (a difference near 1e-16), and its bound
// (--seconds) is wall time, so a long one can pass it into its sample, which the report names as
// the method.
async function main() {
  const args = process.argv.slice(2);
  const valued = new Set(['--mode', '--samples', '--seconds', '--seed', '--cache', '--version',
    '--parallel', '--jobs']);
  useVersion(option(args, '--version', COM2));
  const parallel = Number(option(args, '--parallel', 1));
  if (!Number.isInteger(parallel) || parallel < 1) throw new Error('--parallel takes a count >= 1');
  if (parallel > 1 && !args.includes('--jobs')) {
    args.push('--jobs', String(Math.max(1, Math.floor(os.cpus().length / parallel))));
  }
  const { realm, context } = prepareRealm(defaultSelectedVersion());
  const all = args.includes('--all');
  const names = all ? Object.keys(realm.PRESETS).filter(n => realm.PRESETS[n].version === VERSION)
    : args.filter((a, i) => !a.startsWith('--') && !valued.has(args[i - 1]));
  if (!names.length) throw new Error(`name at least one ${VERSION} fixture, or pass --all`);
  const report = new Array(names.length);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < names.length) {
      const k = next++;
      const entry = await compareFixture(realm, context, names[k], args);
      report[k] = entry;
      done++;
      if (all && !entry.skip) {
        process.stderr.write(`[${done}/${names.length}] ${names[k]}: ${entry.error ? 'error'
          : `${entry.agree ? 'agree' : 'DISAGREE'}${entry.recordsAgree ? '' : ', RECORDS DISAGREE'}`}\n`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, names.length) }, worker));
  print(report, args, all);
}

// Sets the version compared.
function useVersion(version) {
  if (version !== COM2 && version !== WARLORD) throw new Error(`no Caster version ${version}`);
  VERSION = version;
}

module.exports = { compareFixture, specOf, layoutName, useVersion };

if (require.main === module) {
  main().catch(err => { console.error(err); process.exitCode = 1; });
}
