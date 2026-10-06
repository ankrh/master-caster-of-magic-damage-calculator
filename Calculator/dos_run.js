// --- One click through the DOS engine port ---
//
// Unit preparation runs combat entry on a single-unit translation
// (`dos_translate.js`): the combat routine's entry, its loader, the preparation passes and any
// non-input side's turn, as F399 schedules them for this click. Card a's unit is player 0's and
// `g_BD8C` is 0 (CLAUDE.md, *Rulings*; `Reference docs/DOS reconstructed/F444.player-zero.evidence.md`):
// with card b's side the strategic defender that is F399's case A, two passes with the defender's non-input turn between them; with card a's side
// the strategic defender, one pass, and the click is still card a's first action. Each unit's
// stored level is stated first, then the marked overland requests run before the combat
// routine's entry (`dosRunOverlandRequests`), on the persistent records the combat loads from. The combat requests run after the combat start
// (`dosRunRequests`), then each card's Damage Taken is applied to its unit, and the records as
// they stand are the click's state. Which of the combat requests and the damage comes first is a
// convention: both fall after the combat start and before the click (CLAUDE.md, *Architecture*
// and *Rulings*), and taking the damage last leaves the unit with the card's damage at the
// click.
//
// The click is card a's unit clicking card b's square, through the click handler
// (`Combat_Click_Grid_Square`, `dos_attack.js`), whose tests decide whether an attack is made and
// which exchange it is. `dosCombatUnitViews` publishes each side at the click for combat
// resolution: its records' figures, and the attack calls the click makes, ported up to their
// rolls.


// The engine's entry and stated damage, before the pair's positions and targeting queries.
function dosPrepareNativeUnit(translation) {
  const { g, args, click } = translation;
  // The stored level at the click is `Calc_Unit_Level` of the card's base experience, Crusade and
  // the owner's Warlord retort, as the translation states them (CLAUDE.md, *Rulings*). A Heroism
// request's writer recomputes it with Heroism (`overland.c`, `overland_writer_splice`).
  for (const idx of Object.values(translation.unitRecords)) {
    putStated(g._UNITS[idx], 'Level', Calc_Unit_Level(g, idx),
      'ruling:the stored level is Calc_Unit_Level of the stated experience');
  }
  const overland = dosRunOverlandRequests(g,
    translation.requests.filter(request => dosRequestIsOverland(g, request.spell)),
    translation.unitRecords);
  FUN_6B110(g, args.L, args.S, args.list, args.list.length,
    args.square.wx, args.square.wy, args.square.wp);
  const requests = dosRunRequests(g,
    translation.requests.filter(request => !dosRequestIsOverland(g, request.spell)), click);
  // Damage Taken is the damage the unit has at the click: it entered the combat undamaged and
  // received the card's damage during the combat, after the combat-start passes and before the
  // click (CLAUDE.md, *Rulings*). It is applied as regular damage through the engine's own
// `BU_ApplyDamage` (`combat.c`, section R6.2f). Damage that leaves no figure standing would take the routine into its
  // elimination tail, which is not ported: the unit could not make or receive the click.
  const unsupported = [];
  for (const side of Object.keys(translation.unitRecords)) {
    const idx = click.units[side];
    const bu = g.BATTLE_UNIT[idx];
    const damage = translation.clickDamage[side];
    if (damage >= bu.Cur_Figures * bu.hits - bu.front_figure_damage) {       // 131:0x8747E, 0x87518
      const reason = `${side === 'a' ? 'Attacker' : 'Defender'}: Damage Taken ${damage} `
        + 'leaves no figure standing';
      unsupported.push(reason);
      continue;
    }
    const damage_types = [0, 0, 0];
    damage_types[DMG_REGULAR] = damage;
    BU_ApplyDamage(g, idx, damage_types);
    if (dosBattleDamage(bu) !== damage) {
      throw new Error(`dosPrepareNativeUnit: BU_ApplyDamage left side ${side}'s record holding `
        + `${dosBattleDamage(bu)} damage, and its card states ${damage}.`);
    }
  }
  return { g, click, requests: [...overland, ...requests], unsupported };
}

// The redraw's only click-visible result is whether the defender gets a grid index.
// With exactly two active units, its illusion scan has at most one opposing witness.
function dosClickImageEffect(g, unit, other) {
  if (unit.status !== bus_Active) return unit.Image_Effect;
  const enchantments = (unit.enchantments | g._UNITS[unit.unit_idx].enchantments) >>> 0;
  if (!(enchantments & UE_INVISIBILITY) && !(unit.Abilities & UA_INVISIBILITY)) {
    if (unit.Combat_Effects & (BUE_WARPED_ATTACK | BUE_WARPED_DEFENSE | BUE_WARPED_RESIST)) {
      return F509_IE_WARPED;
    }
    return unit.Combat_Effects & BUE_BLACK_SLEEP ? F509_IE_BLACK_SLEEP : F509_IE_NONE;
  }
  const sameSide = unit.controller_idx === other.controller_idx;
  const seenByIllusions = !sameSide && other.status === bus_Active
    && !!(other.Attribs_1 & USA_IMMUNITY_ILLUSION);
  const seenByProximity = !sameSide && other.status === bus_Active
    && Math.max(Math.abs(unit.cgx - other.cgx), Math.abs(unit.cgy - other.cgy)) < F509_SEEN_RANGE;
  return seenByIllusions || unit.controller_idx === g.DGROUP.g_C436 || seenByProximity
    ? F509_IE_INVISIBLE_SEEN : F509_IE_INVISIBLE_HIDDEN;
}

// FUN_6D3EE's final byte at the defender's square. An active visible defender
// overwrites a wall mark, and the movement pass cannot overwrite an occupied cell.
function dosDirectClickedCell(g, attackerIndex, defenderIndex) {
  const attacker = g.BATTLE_UNIT[attackerIndex];
  const defender = g.BATTLE_UNIT[defenderIndex];
  if (attacker.cgx === defender.cgx && attacker.cgy === defender.cgy) return attackerIndex;
  if (defender.status === bus_Active && defender.Image_Effect !== F509_IE_INVISIBLE_HIDDEN) {
    return defenderIndex;
  }
  if (g.battlefield.walled === ST_TRUE
      && attacker.controller_idx === g.DGROUP._combat_attacker_player
      && (attacker.Abilities & UA_WALL_CRUSHER)
      && Combat_Grid_Cell_Has_City_Wall(g, defender.cgx, defender.cgy) === ST_TRUE) {
    return CMB_GRID_WALL_CELL;
  }
  // The click handler treats either empty grid byte alike. A move target cannot
  // be the clicked occupied square, even when an invisible unit is omitted.
  return 254;
}

function dosDirectClick(g, attackerIndex, defenderIndex) {
  const attacker = g.BATTLE_UNIT[attackerIndex];
  const defender = g.BATTLE_UNIT[defenderIndex];
  putStated(attacker, 'Image_Effect', dosClickImageEffect(g, attacker, defender),
    'direct click: image effect from the two prepared units');
  putStated(defender, 'Image_Effect', dosClickImageEffect(g, defender, attacker),
    'direct click: image effect from the two prepared units');
  putStated(g.combat_grid[defender.cgy], 'cell',
    dosDirectClickedCell(g, attackerIndex, defenderIndex),
    'direct click: clicked cell from visibility and wall state', defender.cgx);
  return Combat_Click_Grid_Square(g, attackerIndex, defender.cgx, defender.cgy);
}

function dosFinishClick(prepared, options = {}) {
  const { g, click, unsupported } = prepared;
  if (prepared.entryRefusal) {
    const log = portTraceLog();
    portTraceBegin(false);
    return dosPublishAttackParameters({ ...prepared, log, traced: !!options.trace });
  }
  // The squares. Movement is out of scope, so the two units stand where the translation's
  // conventions put them (`dos_translate.js`): with no city, the attacker at the origin and the
  // defender `distance` squares along an axis that fits the grid; in a city, on the first pair
  // of squares of the kinds the
  // cards' City positions name on which the click handler reaches its `BU_AttackTarget` call, each
  // pair tried on the records as they stand and then taken back (`portDryRun`), or on the first
  // pair when none does. Where no pair exists the click is refused (`dosCombatUnitViews`) and
// nothing reads a square. Damaged walls use the outer `walls[]` words 2, as the translation's
// City walls convention states (`dos_translate.js`).
  const attacker = g.BATTLE_UNIT[click.units.a];
  const defender = g.BATTLE_UNIT[click.units.b];
  if (click.wallsWord === 2) {
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        if (g.battlefield.walls[dosWallIndex(row, col)] !== WALLS_CELL_UNKNOWN_1) continue;
        putStated(g.battlefield, 'walls', 2, 'globals:city walls (damaged by Wall Crusher)',
          dosWallIndex(row, col));
      }
    }
  }
  // The full port remains available as a comparison oracle. Production queries
  // read the clicked cell directly from the two prepared records.
  const clickable = !click.positionRefusal && !unsupported.length;
  // The click on the defender's square (CLAUDE.md, *Rulings*: card A's unit makes the click).
  const place = pair => {
    for (const side of ['a', 'b']) {
      const [cgx, cgy] = pair[side];
      const bu = g.BATTLE_UNIT[click.units[side]];
      putStated(bu, 'cgx', cgx, 'cards:city positions and attack distance');
      putStated(bu, 'cgy', cgy, 'cards:city positions and attack distance');
    }
  };
  const clickOn = () => options.clickOracle
    ? Combat_Click_Grid_Square(g, click.units.a, defender.cgx, defender.cgy)
    : dosDirectClick(g, click.units.a, click.units.b);
// ENGINE-CLAIM[runWallCellArm]
// PROVENANCE[runWallCellArm]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:24:d26d6c4e3e54fc96408b3bc9
// A wall-cell byte sends the click to `Battle_Unit_Attack`'s wall arm (`combat.c`, section
// F549). It makes no BU_AttackTarget call; candidate selection seeks a unit attack.
  let squares = null;
  if (!click.positions && !click.positionRefusal) {
    squares = click.openSquares;
    place(squares);
  } else if (!click.positionRefusal) {
    for (const pair of dosCitySquarePairs(click.positions.a, click.positions.b, click.distance)) {
      if (!squares) squares = pair;
      if (!clickable || unsupported.length) break;
      const reached = portDryRun(() => {
        place(pair);
        if (options.clickOracle) {
          FUN_774FB(g);
          FUN_6D3EE(g);
        }
        const trial = clickOn();
        return !!trial.attack && !trial.attack.refused && !trial.attack.wall;
      });
      if (reached) {
        squares = pair;
        break;
      }
    }
    place(squares);
  }
  if (options.clickOracle && clickable && !unsupported.length) {
    FUN_774FB(g);
    const visibleDefender = defender.status === bus_Active && defender.Image_Effect !== 5;
    const distinctSquare = attacker.cgx !== defender.cgx || attacker.cgy !== defender.cgy;
    // Combat_Click_Grid_Square reads only the clicked grid cell (131:0x6D1B6).
    // FUN_6D3EE places the visible defender there (131:0x6D653), marks occupied
    // movement cells 255 (131:0x6D44C), and its path pass cannot overwrite one
    // (FUN_DC12F, 131:0xDC1D5..0xDC389; 131:0x6D6FD). Matrix means consume only
    // the published attack facts; traced and ordinary queries run the full redraw.
    if (options.matrixMeans && !options.trace && !PORT_TRACE.undo && !PORT_TRACE.values
        && !click.positions && visibleDefender && distinctSquare
        && g.DGROUP.g_D152 === 0 && g.battlefield.walled !== ST_TRUE) {
      putStated(g.combat_grid[defender.cgy], 'cell', click.units.b,
        'matrix:visible active defender occupies the clicked grid square', defender.cgx);
    } else {
      FUN_6D3EE(g);
    }
  }
  let attack = null;
  if (clickable && !unsupported.length) attack = clickOn();
  const log = portTraceLog();
  portTraceBegin(false);
  return dosPublishAttackParameters({ ...prepared, squares, attack, log, traced: !!options.trace });
}

// Materialize the immutable attack queries once, after targeting. Their value chains own
// their entries; later preparation or tracing cannot change a published matchup.
function dosPublishAttackParameters(run) {
  return { ...run, parameters: run.unsupported.length ? null
    : dosFreezePrepared(dosAttackParameters(run)) };
}

// --- The overland requests: each marked cast through the overland target screen and writer ---
//
// A spell that can also be cast overland is an overland cast, stored on the persistent unit
// record before the combat loads (CLAUDE.md, *Rulings*): a request is one when its record is in
// the overland spellbook: its signed eligibility is non-negative and not 5
// (`Reference docs/DOS reconstructed/F405.spell-eligibility.evidence.md`, *The
// spellbook builder*). The caster is the target's own side for a beneficial spell and the other
// side for a curse, and the screen's player is the caster's (`OverlandCast_B29D4`,
// `dos_overland.js`). A refused request writes nothing, and its outcome names the refusing site.
const DOS_ELIGIBILITY_NO_BOOK = 5;
function dosRequestIsOverland(g, spell) {
  const eligibility = dosSpellField(g, spell, 'eligibility');
  return eligibility >= 0 && eligibility !== DOS_ELIGIBILITY_NO_BOOK;
}

function dosRunOverlandRequests(g, requests, unitRecords) {
  const outcomes = [];
  for (const request of requests) {
    const target = unitRecords[request.side];
    const owner = g._UNITS[target].owner_idx;
    const caster = request.beneficial ? owner : 1 - owner;
    const result = OverlandCast_B29D4(g, request.spell, target, caster, request.draw);
    outcomes.push({ ...request, caster, overland: true, ...result });
  }
  return outcomes;
}

// --- The combat requests: each marked cast through the engine's target screen and resolver ---
//
// A request is a cast by one side's wizard on one card's unit, in the request list's order
// (`dos_translate.js`). The caster is the target's own side for a beneficial spell and the other
// side for a curse, and the target screen is read with the caster's side as its player (CLAUDE.md,
// *Rulings*: the target screen). A wizard casts: the resolver's caster argument is 0x14 plus its
// player (131:0x81DCC). A combat enchantment, class 0x0A or 0x15, has no target: the caster's
// routine skips the screen and passes the resolver the target 0x63 (131:0x83C01..0x83C1F,
// 0x83CBF), and the side it addresses is the caster's own or the enemy's as for a unit target.
// A marked global's request (`side` null) is a combat enchantment its caster player casts.
// A request the screen refuses writes nothing, and its outcome names the site that left the
// screen's validity clear; one the resolver refuses stores nothing. A stored request marked
// `destroyedWeb` (the Webbed control) is then given its destroyed web (`dosStateDestroyedWeb`).
const DOS_NO_TARGET = 0x63;
function dosRunRequests(g, requests, click) {
  const outcomes = [];
  for (const request of requests) {
    const type = dosSpellField(g, request.spell, 'type');
    const enchantment = type === SPELL_CLASS_UNKNOWN_0A || type === SPELL_CLASS_UNKNOWN_15;
    let caster = request.caster;
    let target = null;
    if (request.side === null) {
      if (!enchantment) {
        throw new Error(`dosRunRequests: the global '${request.key}' is not a combat enchantment.`);
      }
    } else {
      target = click.units[request.side];
      const owner = DOS_CARD_UNIT[request.side];
      caster = request.beneficial ? owner : 1 - owner;
    }
    const screen = enchantment ? { target: DOS_NO_TARGET }
      : Combat_Spell_Target_Screen(g, request.spell, target, caster);
    if (screen.refused) {
      outcomes.push({ ...request, caster, refused: screen.refused });
      continue;
    }
    const stored = Spell_Resolve(g, request.spell, screen.target,
      DOS_CASTER_WIZARD_BASE + caster, request.draw);
    if (stored && request.destroyedWeb) dosStateDestroyedWeb(g, screen.target);
    outcomes.push({ ...request, caster, stored });
  }
  return outcomes;
}

// Build the page's realm token from the battle record's race and Fantastic bit, using
// `RACE_FIRST_FANTASTIC` and `RACE_REALM_BIAS` (`dos_records.js`).
function dosUnitTypeToken(bu) {
  const realm = { 15: 'arcane', 16: 'nature', 17: 'sorcery', 18: 'chaos', 19: 'life',
    20: 'death', 21: 'unaligned' }[bu.race];
  if (!(bu.Abilities & UA_FANTASTIC)) return realm ? `normal_${realm}` : 'normal';
  return `fantastic_${realm || 'arcane'}`;
}

const DOS_RACE_NAMES = Object.freeze(Object.fromEntries(
  Object.entries(DOS_RACE_BYTES).map(([name, byte]) => [byte, name])));

// --- The hover chains: the write log, read back per displayed stat ---
//
// Each chain is one displayed stat of one side's battle record: the fields it is read from, how
// it is read, and the `unit_types` value the card states for it (the editable base). The chain is
// every logged write to those fields of that record, in execution order, each with the value the
// stat held before and after it; a write that leaves the stat where it was is not a transform and
// is left out. It ends on the value the record holds at the click, which is the displayed result.
// The `Gold_*`/`Grey_*` accumulators are read by no chain: their signedness is unresolved
// (`Reference docs/DOS reconstructed/F398.records.evidence.md`).
const DOS_STAT_CHAINS = Object.freeze({
  figures: { fields: ['Max_Figures'], read: r => r.Max_Figures, base: row => row.Figures },
  melee: { fields: ['melee'], read: r => r.melee, base: row => row.Melee },
  sharedAttack: { fields: ['ranged'], read: r => r.ranged, base: row => row.Ranged,
    // The view publishes no shared attack for a record without a ranged type, so it has no chain.
    shown: bu => bu.ranged_type !== RAT_NONE },
  defense: { fields: ['defense'], read: r => r.defense, base: row => row.Defense },
  resistance: { fields: ['resist'], read: r => r.resist, base: row => row.Resist },
  hits: { fields: ['hits'], read: r => r.hits, base: row => row.Hits },
  // ENGINE-CLAIM[runRecordChances]
// PROVENANCE[runRecordChances]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:21:340f6a1d0b01887de1987e3a | Reference docs/DOS reconstructed/combat.c@span:22:f1bd863bb2e19d690ca89983
// The chances as the view publishes them before an attack: 30% plus 10% per stored step
  // (`CMB_AttackRoll`, `combat.c` 131:0x98F84; `CMB_DefenseRoll`, 131:0x98FB5..0x98FBA). The
  // ranged distance penalty is the attack's, not the record's, and is not in the chain.
  toHitMelee: { fields: ['tohit', 'melee_tohit'], unit: 'percent',
    read: r => 30 + 10 * (r.tohit + r.melee_tohit), base: row => 30 + 10 * row.To_Hit },
  toHitShared: { fields: ['tohit', 'ranged_tohit'], unit: 'percent',
    read: r => 30 + 10 * (r.tohit + r.ranged_tohit), base: row => 30 + 10 * row.To_Hit },
  toBlock: { fields: ['toblock'], unit: 'percent', read: r => 30 + 10 * r.toblock, base: () => 30 },
  race: { fields: ['race'], read: r => DOS_RACE_NAMES[r.race], base: row => DOS_RACE_NAMES[row.race] },
  fantastic: { fields: ['Abilities'], read: r => !!(r.Abilities & UA_FANTASTIC),
    base: row => !!(row.Abilities & UA_FANTASTIC) },
});

function dosStatChain(log, bu, row, spec, afterLoad) {
  const writes = log.filter(entry => entry.record === bu && spec.fields.includes(entry.field));
  // The fields as they stood before the first logged write to each, which is where the stat's
  // running value starts.
  const held = {};
  for (const field of spec.fields) {
    const first = writes.find(entry => entry.field === field);
    held[field] = first ? first.before : bu[field];
  }
  let running = spec.read(held);
  const entries = [];
  let modified = false;
  for (const entry of writes) {
    if (entry.index !== undefined) {
      throw new Error(`dosStatChain: ${entry.family}.${entry.field} is an array field.`);
    }
    held[entry.field] = entry.after;
    const value = spec.read(held);
    if (value === running) continue;
    if (afterLoad.has(entry)) modified = true;
    entries.push({ site: entry.site, stack: entry.stack, calls: entry.calls, from: running,
      to: value });
    running = value;
  }
  const result = spec.read(bu);
  if (running !== result) {
    throw new Error(`dosStatChain: the write log of ${spec.fields.join(', ')} ends on `
      + `${running}, and the record holds ${result}: a write reached the record outside put.`);
  }
  return { fields: spec.fields, ...(spec.unit ? { unit: spec.unit } : {}), base: spec.base(row),
    entries, result, modified };
}

// Every displayed stat's chain for one battle record, or none when the click ran untraced.
function dosStatChains(run, bu, row) {
  if (!run.traced) return {};
  // The first complete loader call establishes the baseline, including its nested
  // constructor. Preserve those writes in each chain, but only later changes to the
  // displayed value make the result a modified stat. A later reset/reapply counts even
  // when the final value equals the loaded value.
  const firstLoad = run.log.find(entry => entry.record === bu
    && entry.stack.includes('Load_Battle_Unit'));
  if (!firstLoad) throw new Error('dosStatChains: the battle record has no traced loading call.');
  const loadCall = firstLoad.calls[firstLoad.stack.indexOf('Load_Battle_Unit')];
  const loadEnd = run.log.findLastIndex(entry => entry.record === bu
    && entry.calls.includes(loadCall));
  const afterLoad = new Set(run.log.slice(loadEnd + 1));
  const chains = {};
  for (const [key, spec] of Object.entries(DOS_STAT_CHAINS)) {
    if (spec.shown && !spec.shown(bu)) continue;
    chains[key] = dosStatChain(run.log, bu, row, spec, afterLoad);
  }
  return chains;
}

// --- The attack calls of the click ---
//
// The calls `BU_AttackTarget` (`combat.c`:4221) makes for this click, each ported up to its rolls
// (`BU_ProcessAttack`, `dos_attack.js`), and the Cause Fear checks it makes. Which calls it makes
// depends on the joint state only through their figure counts, which combat resolution supplies
// per cell; the calls themselves are the ones listed here, for the ranged flag
// `Battle_Unit_Attack` passes (`dosClickExchange`):
//   - a ranged exchange: the attacker's `am_Ranged` call (131:0x9932C), unless the ranged gate
//     refuses it (`dosAttackTargetRangedGate`);
//   - a melee exchange: the attacker's `am_ThrownOrBreath` call when its `ranged_type` is Thrown or
//     above (131:0x994A0..0x994C5); the defender's `am_ThrownOrBreath` counterattack when it is
//     not asleep and its `ranged_type` is a gaze (131:0x99574..0x9962A); the attacker's melee
//     (131:0x99934, and 131:0x99715 for First Strike); the defender's melee counterattack
//     (131:0x9981F); and `BU_CauseFear` in both directions (131:0x996CA, 0x997FB, 0x998D6).
//     Between the gaze counterattack and the melee it calls `Check_Wall_Of_Fire_Attack` on the
//     attacker (131:0x99670), whose Fireball call is ported up to its rolls.
//
// `SpFx` is 1: `BU_AttackTarget`'s one caller pushes `mov ax, 1; push ax` as its last argument
// (131:0x9AF2E..0x9AF31, ahead of the call at 0x9AF40), so the Cause Fear and the Life Steal
// healing the routines gate on it run.
const DOS_CLICK_SPFX = 1;

const DOS_REALM_NAMES = Object.freeze({ [sbr_NONE]: null, [sbr_Nature]: 'nature',
  [sbr_Sorcery]: 'sorcery', [sbr_Chaos]: 'chaos', [sbr_Life]: 'life', [sbr_Death]: 'death',
  [sbr_Arcane]: 'arcane' });

// A chain of one returned figure, read back from the values the routine that computed it logged
// (`portValue`): the first is the record field it starts from, and each later value that moves
// the figure is a transform with its site. The shape is the stat chains' (`dosStatChain`).
function dosValueChain(values) {
  if (!values.length) throw new Error('dosValueChain: the routine logged no value.');
  const entries = [];
  let running = values[0].value;
  for (const entry of values.slice(1)) {
    if (entry.value === running) continue;
    entries.push({ site: entry.site, stack: entry.stack, calls: entry.calls, from: running,
      to: entry.value });
    running = entry.value;
  }
  return { base: values[0].value, baseLabel: 'Record value', entries, result: running,
    resultLabel: 'Figure the roll used' };
}

// The resistance chains of one run of a routine, one per `Combat_Effective_Resistance` call, in
// call order.
function dosResistanceChains(values) {
  const groups = new Map();
  for (const entry of values) {
    if (entry.quantity !== 'resistance') continue;
    const depth = entry.stack.lastIndexOf('Combat_Effective_Resistance');
    const call = entry.calls[depth];
    if (!groups.has(call)) groups.set(call, []);
    groups.get(call).push(entry);
  }
  return [...groups.values()].map(dosValueChain);
}

// The values an `Apply_Battle_Unit_Damage_From_Spell` call logged, and the rest.
const DOS_SPELL_ROUTINE = 'Apply_Battle_Unit_Damage_From_Spell';
function dosSplitSpellValues(values) {
  if (!values) return { spell: null, rest: null };
  return { spell: values.filter(entry => entry.stack.includes(DOS_SPELL_ROUTINE)),
    rest: values.filter(entry => !entry.stack.includes(DOS_SPELL_ROUTINE)) };
}

// A spell call's defense chain, from the values its `Battle_Unit_Defense_Special` call logged.
// A call that returns before that call has none.
function dosSpellDefenseChain(spell, values) {
  const defense = values.filter(entry => entry.quantity === 'defense');
  if (spell.exit) {
    if (defense.length) {
      throw new Error(`dosSpellDefenseChain: the ${spell.spell} call returned early `
        + `(${spell.exit}) and logged a defense.`);
    }
    return;
  }
  const chain = dosValueChain(defense);
  if (chain.result !== spell.defense) {
    throw new Error(`dosSpellDefenseChain: the ${spell.spell} defense chain ends on `
      + `${chain.result}, and the call used ${spell.defense}.`);
  }
  spell.defenseChain = { quantity: 'defense', realm: null, chain };
}

// One `BU_ProcessAttack` call, with its chains when `trace`: the defense chain on the call, and
// each roll's resistance chain on the roll. The rolls are listed in the order the routine makes
// their resistance queries (`combat.c`, `BU_ProcessAttack`): the gaze kills, the rider blocks,
// then Poison. The Immolation call's
// own defense chain is on it.
function dosAttackCall(g, trace, attacker, defender, attack_mode, counterattack) {
  const { value: call, values: collected } = portCollectValues(trace, () => BU_ProcessAttack(g,
    attacker, g.BATTLE_UNIT[attacker].Cur_Figures, defender, attack_mode, counterattack,
    DOS_CLICK_SPFX));
  const { spell: spellValues, rest: values } = dosSplitSpellValues(collected);
  if (trace && call.immolation) dosSpellDefenseChain(call.immolation, spellValues);
  const rolls = [...(call.gazeKills || []), ...(call.riders || []),
    ...(call.poison ? [call.poison] : [])];
  for (const roll of rolls) roll.realm = DOS_REALM_NAMES[roll.magic_realm];
  if (trace) {
    const chains = dosResistanceChains(values);
    if (chains.length !== rolls.length) {
      throw new Error(`dosAttackCall: the call made ${chains.length} resistance queries for `
        + `${rolls.length} rolls.`);
    }
    rolls.forEach((roll, k) => {
      if (chains[k].result !== roll.resistance) {
        throw new Error(`dosAttackCall: a ${roll.key || 'Poison'} chain ends on `
          + `${chains[k].result}, and the roll used ${roll.resistance}.`);
      }
      roll.chain = { quantity: 'resistance', realm: roll.realm, chain: chains[k] };
    });
    const defense = values.filter(entry => entry.quantity === 'defense');
    if (defense.length) {
      const chain = dosValueChain(defense);
      if (chain.result !== call.defense_special) {
        throw new Error(`dosAttackCall: the defense chain ends on ${chain.result}, and the call `
          + `used ${call.defense_special}.`);
      }
      call.defenseChain = { quantity: 'defense', realm: null, chain };
    }
  }
  return call;
}

function dosFearCheck(g, trace, source, target) {
  const { value: fear, values } = portCollectValues(trace, () => BU_CauseFear(g, source, target));
  if (fear.roll) {
    fear.roll.realm = DOS_REALM_NAMES[fear.roll.magic_realm];
    if (trace) {
      const [chain] = dosResistanceChains(values);
      fear.roll.chain = { quantity: 'resistance', realm: fear.roll.realm, chain };
    }
  }
  return fear;
}

// The damage a battle record holds, and a check that its figure count and front-figure damage
// say the same: the combat readers take the unit's remaining hit points from the one total.
function dosBattleDamage(bu) {
  const total = bu.damage.reduce((sum, kind) => sum + (kind & 0xFF), 0);
  if ((bu.Max_Figures - bu.Cur_Figures) * bu.hits + bu.front_figure_damage !== total
      || bu.Extra_Hits !== 0) {
    throw new Error(`dosBattleDamage: the record holds damage ${total} beside ${bu.Cur_Figures} of `
      + `${bu.Max_Figures} figures, ${bu.front_figure_damage} front-figure damage and `
      + `${bu.Extra_Hits} extra hits; the readers take one total.`);
  }
  return total;
}

// --- Life Steal's heal, through the port ---
//
// `BU_ProcessAttack` heals its attacker by each Life Steal roll's margin when `SpFx` is set:
// `Battle_Unit_Heal(attacker, i, 1)` (`combat.c`:5236, 131:0x9A196). The heal rewrites the
// record's damage kinds, front-figure damage, figure count and Extra_Hits, and rebuilds it with
// `BU_Construct` and `BU_Apply_Battlefield_Effects` (131:0x7FEF7, 0x7FF10), so a later read of
// the record in the same click sees the heal. Combat resolution carries each side's record per
// joint cell (`mom131CellState`, `engine.js`). A serializable own-unit context lets resolution
// run the native heal when a transition is reached, including inside a matrix worker.
//
// Each heal runs on a copy of the click's record in the side's slot, so the click's own records
// are left as they stand. The rebuild reproduces every other field of the record, because the
// preparation passes made the same rebuild before the click; that is checked, not assumed, since
// the attack calls are published once, from the click's records. The one other field it moves is
// `Gold_Hits`, the display accumulator `BU_Recompute_Hit_Points` adds Extra_Hits into
// (131:0x8EAA1), which no attack reads.
const DOS_HEAL_UNREAD_FIELDS = Object.freeze(['Gold_Hits']);

function dosHealRecordOf(bu) {
  const record = {};
  for (const field of MOM131_CELL_RECORD_FIELDS) {
    record[field] = Array.isArray(bu[field]) ? bu[field].slice() : bu[field];
  }
  return record;
}

function dosRunLifeStealHeal(g, idx, clickRecord, from, amount) {
  const template = dosNewRecord('BATTLE_UNIT');
  const scratch = { ...template };
  const fields = { ...template.__layout.fields };
  // The heal's byte writes to unread fields have established bits, but no signed numeric
  // meaning is chosen for them. Keep those bits through the recorder on this scratch record;
  // dosHealRecordOf retains none of these fields in a combat cell.
  for (const name of DOS_HEAL_UNREAD_FIELDS) {
    if (fields[name].sign === null) fields[name] = { ...fields[name], sign: 'bits' };
  }
  Object.defineProperty(scratch, '__layout', {
    value: { ...template.__layout, fields }, enumerable: false });
  for (const field of Object.values(scratch.__layout.fields)) {
    const source = field.name in from ? from : clickRecord;
    const value = source[field.name];
    if (field.count) {
      value.forEach((entry, i) => putStated(scratch, field.name, entry, 'a joint cell\'s record', i));
    } else {
      putStated(scratch, field.name, value, 'a joint cell\'s record');
    }
  }
  const slot = g.BATTLE_UNIT[idx];
  g.BATTLE_UNIT[idx] = scratch;
  try {
    Battle_Unit_Heal(g, idx, amount, 1);                           // 131:0x9A196
  } finally {
    g.BATTLE_UNIT[idx] = slot;
  }
  for (const field of Object.keys(scratch)) {
    if (MOM131_CELL_RECORD_FIELDS.includes(field) || DOS_HEAL_UNREAD_FIELDS.includes(field)) {
      continue;
    }
    if (JSON.stringify(scratch[field]) !== JSON.stringify(clickRecord[field])) {
      throw new Error(`dosRunLifeStealHeal: the heal's rebuild moved ${field} from `
        + `${JSON.stringify(clickRecord[field])} to ${JSON.stringify(scratch[field])}, and the `
        + 'attack calls were published from the click\'s record.');
    }
  }
  return dosHealRecordOf(scratch);
}

// Only the state read by Battle_Unit_Heal and its constructor/battlefield-effect callees.
// This plain descriptor survives structured cloning; mutable scratch frames and transitions
// stay in runtime-local weak caches. No opponent, geometry, trace log or drain bound is stored.
const DOS_HEALING_SOURCES = new WeakMap();
const DOS_HEALING_TRANSITIONS = new WeakMap();

function dosCreateHealingSource(g, battle, row = dosUnitTypeFor(g, battle.unit_idx)) {
  const unit = g._UNITS[battle.unit_idx];
  const select = (value, names) => Object.fromEntries(names.map(name => [name, value[name]]));
  const players = {};
  for (const owner of new Set([PLAYER0_CHAOS_SURGE_PLAYER, unit.owner_idx, battle.controller_idx])) {
    players[owner] = { famous: g.players[owner].famous,
      Globals: select(g.players[owner].Globals,
        [OE_CHAOS_SURGE, OE_HOLY_ARMS, OE_CHARM_OF_LIFE, OE_CRUSADE]) };
  }
  const hero = unit.Hero_Slot > HERO_SLOT_NONE ? {
    template: select(dosHeroRecord(g, unit.owner_idx, unit.type), ['abilities', 'CastingSkill']),
    slot: { Items: dosHeroSlot(g, unit).Items.slice() },
  } : null;
  const bonuses = {};
  for (const name of ['holy_bonus', 'resistance_to_all', 'leadership_bonus']) {
    bonuses[name] = { value: { [battle.controller_idx]: g[name].value[battle.controller_idx] } };
  }
  return dosFreezePrepared(dosCopyPreparedValue({
    build: g.build,
    unit: select(unit, ['type', 'owner_idx', 'Hero_Slot', 'Level', 'enchantments', 'mutations']),
    row,
    battle: { ...battle, unit_idx: 0 }, players, hero, bonuses,
    DGROUP: select(g.DGROUP,
      ['num_players', '_combat_node_type', '_combat_attacker_player', '_combat_defender_player']),
    combat_enchantments: { CE: g.combat_enchantments.CE },
  }));
}

function dosHealingSource(run, side) {
  const prepared = run.preparedUnits[side];
  const battle = prepared.battle;
  const identity = prepared;
  if (!DOS_HEALING_SOURCES.has(identity)) {
    DOS_HEALING_SOURCES.set(identity, dosCreateHealingSource(prepared.g, battle, prepared.row));
  }
  return DOS_HEALING_SOURCES.get(identity);
}

function dosHealingFrame(source) {
  const g = { build: source.build, DGROUP: source.DGROUP,
    _UNITS: [source.unit], unit_types: { [source.unit.type]: source.row },
    BATTLE_UNIT: [source.battle], players: {}, _HEROES2: {},
    combat_enchantments: source.combat_enchantments, ...source.bonuses };
  for (const [owner, player] of Object.entries(source.players)) {
    g.players[owner] = { ...player, Heroes: {} };
  }
  if (source.hero) {
    // Structured cloning omits the non-enumerable native layouts. Restore only the records
    // whose accessors require them; all other context fields are read without mutation.
    const hero = Object.assign(dosNewRecord('s_HERO'), source.hero.template);
    const slot = Object.assign(dosNewRecord('hero_slots'), source.hero.slot);
    g._HEROES2[source.unit.owner_idx] = { [source.unit.type]: hero };
    g.players[source.unit.owner_idx].Heroes[source.unit.Hero_Slot] = slot;
  }
  return g;
}

// Pending attack damage does not enter the native heal. It is applied separately when
// resolution measures the change in remaining HP. An immediate wall burn is already in from.
function dosLifeStealTransition(source, from, amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`dosLifeStealTransition: invalid heal amount ${amount}.`);
  }
  let cache = DOS_HEALING_TRANSITIONS.get(source);
  if (!cache) {
    cache = { g: dosHealingFrame(source), next: new Map() };
    DOS_HEALING_TRANSITIONS.set(source, cache);
  }
  const key = mom131RecordKey(from);
  let next = cache.next.get(key);
  if (!next) { next = new Map(); cache.next.set(key, next); }
  if (next.has(amount)) return next.get(amount);
  let after;
  try {
    after = dosRunLifeStealHeal(cache.g, 0, source.battle, from, amount);
  } catch (error) {
    if (!/^put: /.test(error.message)) throw error;
    combatSupportGap(`Life Steal: a heal of ${amount} from the record ${key} halts the port: ${error.message}`);
  }
  if (amount === 0 && mom131RecordKey(after) !== key) {
    throw new Error(`dosLifeStealTransition: a heal of 0 changes the record ${key}.`);
  }
  dosFreezePrepared(after);
  next.set(amount, after);
  return after;
}

// Why `Check_Attack_Ranged` (131:0x876C0) does not report the defender visible.
const DOS_CHECK_RANGED_REASONS = Object.freeze({
  [CHECK_RANGED_INVISIBLE]: 'the defender is invisible, and the attacker has neither True Sight '
    + 'nor Illusion Immunity',
  [CHECK_RANGED_DARKNESS]: 'Wall of Darkness hides the defender',
});

// Why the click handler made no `Battle_Unit_Attack` call, by the test after which it stopped
// (`Combat_Click_Grid_Square`, `dos_attack.js`).
const DOS_CLICK_STOPPED_REASONS = Object.freeze({
  'Combat_Click_Grid_Square@mom131:0x6D3C1': 'the clicked cell holds no unit: the defender is '
    + 'invisible and no unit of the attacker\'s side has Illusions Immunity or stands within one '
    + 'square of it, so the redraw gives it Image_Effect 5 (131:0x7BF54) and the grid fill '
    + 'FUN_6D3EE writes no index on its square (131:0x6D61B)',
  'Combat_Click_Grid_Square@mom131:0x6D1F3': 'the clicked unit is on the attacker\'s side',
  'Combat_Click_Grid_Square@mom131:0x6D209': 'the clicked unit\'s battle status is not 0',
  'Combat_Click_Grid_Square@mom131:0x6D299': 'the attacker has no movement points left',
  'Combat_Click_Grid_Square@mom131:0x6D2ED': 'the clicked wall square is not adjacent, and the '
    + 'attacker has no boulder, missile or magic ranged attack',
  'Combat_Click_Grid_Square@mom131:0x6D30F': 'BU_Can_Reach_Target (131:0x7645F) finds the '
    + 'defender flying, and the attacker neither flying nor with any ranged, thrown, breath or '
    + 'gaze attack',
  'Combat_Click_Grid_Square@mom131:0x6D36A': 'BU_Can_Melee_Across_City_Wall (131:0x87D2D) finds '
    + 'the defender on an intact city wall the attacker cannot strike across from outside, and '
    + 'the attacker has no boulder, missile or magic ranged attack to shoot with',
  'Combat_Click_Grid_Square@mom131:0x6D3A9': 'the defender is not adjacent, and the attacker has '
    + 'no boulder, missile or magic ranged attack',
});

// Which exchange `Battle_Unit_Attack` passes `BU_AttackTarget`, by the statement that decided it.
const DOS_EXCHANGE_DECIDED = Object.freeze({
  'Battle_Unit_Attack@mom131:0x9AE23': 'the defender is more than one square away',
  'Battle_Unit_Attack@mom131:0x9AECF': 'at distance 1 the attacker shoots, since its ranged '
    + 'strength exceeds half its melee strength, its attack is a boulder, missile or magic one, '
    + 'and the defender is neither immune to it nor unseen',
  'Battle_Unit_Attack@mom131:0x9AE55': 'at distance 1 the attacker\'s ranged strength does not '
    + 'exceed half its melee strength',
  'Battle_Unit_Attack@mom131:0x9AE5C': 'at distance 1 the attacker has no boulder, missile or '
    + 'magic ranged attack',
  'Battle_Unit_Attack@mom131:0x9AE8E': 'at distance 1 the defender has Missiles Immunity',
  'Battle_Unit_Attack@mom131:0x9AEC0': 'at distance 1 the defender has Magic Immunity',
  'Battle_Unit_Attack@mom131:0x9AEE1': 'at distance 1 Check_Attack_Ranged does not report the '
    + 'defender visible',
});

// A site's address as the messages cite it: `131:0x6D30F`.
function dosSiteAddress(site) { return site.slice(site.indexOf('@') + 1).replace(/^mom/, ''); }

// The refused click, when the click reaches no `BU_AttackTarget` call: the handler's test, or
// `Battle_Unit_Attack`'s refusal or wall target. Null when it reaches the call.
function dosClickRefusal(attack) {
  if (!attack.attack) {
    const why = DOS_CLICK_STOPPED_REASONS[attack.stopped];
    if (!why) throw new Error(`dosClickRefusal: no reason is stated for ${attack.stopped}.`);
    return { test: 'Combat_Click_Grid_Square', site: attack.stopped,
      message: 'Attack refused by the click handler Combat_Click_Grid_Square '
        + `(${dosSiteAddress(attack.stopped)}): ${why}.` };
  }
  if (attack.attack.wall) {
    const { admitted, decided } = attack.attack;
    const why = admitted
      ? 'the click targets the wall, not the hidden unit standing on it'
      : ({
        'Battle_Unit_Attack@mom131:0x9B20E': 'the attacker has no Wall Crusher ability',
        'Battle_Unit_Attack@mom131:0x9B229': 'the attacker is controlled by the strategic defender',
        'Battle_Unit_Attack@mom131:0x9B23B': 'the clicked segment is not an intact city wall',
      })[decided];
    if (!why) throw new Error(`dosClickRefusal: no wall reason is stated for ${decided}.`);
    return { test: 'Battle_Unit_Attack', site: decided, wall: true,
      message: `No unit attack: ${why} (${dosSiteAddress(decided)}). `
        + 'Battle_Unit_Attack makes no BU_AttackTarget call, so neither unit takes damage.' };
  }
  if (attack.attack.refused) {
    const why = DOS_CHECK_RANGED_REASONS[attack.attack.ranged_block];
    return { test: 'Battle_Unit_Attack', site: attack.attack.refused,
      message: `Attack refused by Battle_Unit_Attack (${dosSiteAddress(attack.attack.refused)}), `
        + `testing Check_Attack_Ranged (131:0x876C0): ${why}.` };
  }
  return null;
}

// The exchange the click makes: `Battle_Unit_Attack`'s ranged flag, and why.
function dosClickExchange(attack) {
  const { ranged_attack, decided } = attack.attack;
  const why = DOS_EXCHANGE_DECIDED[decided];
  if (!why) throw new Error(`dosClickExchange: no reason is stated for ${decided}.`);
  const ranged = ranged_attack === ST_TRUE;
  return { ranged, site: decided,
    message: `The engine makes this a ${ranged ? 'ranged' : 'melee'} attack, not the player: `
      + `Battle_Unit_Attack (${dosSiteAddress(decided)}) chooses it because ${why}.` };
}

// `BU_AttackTarget`'s ranged gate (`combat.c`:4251-4270): a ranged exchange whose attacker has no
// `ranged` strength, or which `Check_Attack_Ranged` does not report visible, returns before any
// attack call (131:0x992EF, 0x992F9; the return at 0x99489). The engine books
// `RANGED_ATTACK_REFUSED` into the defender's damage kinds on that return; a refused attack deals
// no damage to either side (CLAUDE.md, *Rulings*). `Battle_Unit_Attack` passes a ranged flag only
// where `Check_Attack_Ranged` reports the defender visible, so a click never meets the second
// test. Returns the refusal with the test that made it, or null.
function dosAttackTargetRangedGate(attacker, ranged_attack_check) {
  if (attacker.ranged <= 0) {
    return { test: 'BU_AttackTarget', site: 'BU_AttackTarget@mom131:0x992EF',
      message: 'Attack refused by BU_AttackTarget (131:0x992EF): the attacker has no ranged '
        + 'strength.' };
  }
  if (ranged_attack_check === CHECK_RANGED_VISIBLE) return null;
  const why = DOS_CHECK_RANGED_REASONS[ranged_attack_check];
  if (!why) {
    throw new Error(`dosAttackTargetRangedGate: Check_Attack_Ranged returned ${ranged_attack_check}.`);
  }
  return { test: 'Check_Attack_Ranged', site: 'BU_AttackTarget@mom131:0x992F9',
    message: 'Attack refused by Check_Attack_Ranged (131:0x876C0, tested by BU_AttackTarget at '
      + `131:0x992F9): ${why}.` };
}

// ENGINE-CLAIM[runRangedHasteGate]
// PROVENANCE[runRangedHasteGate]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:33:ead97363c25b6d39330c2697 | Reference docs/DOS reconstructed/combat.c@span:15:4b623766b55c680f54ba5c36
// `BU_AttackTarget`'s 1.31 Haste repeat gate on a ranged exchange (`combat.c`:4309-4333): whether
// the second `BU_ProcessAttack` call (131:0x9944B) is made. The magic test reads battle unit 3's
// `ranged_type`, the index the damage loop leaves (131:0x9936C), which is taken as not magic
// (CLAUDE.md, *Rulings*), so the attacker's Caster bits choose the mana branch (131:0x99389)
// and the rest the ammunition branch. The first volley's call reads neither field, so the gate
// reads the records as the click finds them. Its stores, `mana -= 3` (131:0x993BF..0x993D4) and
// `--ammo` (131:0x99405..0x9941A), are not made: nothing in the click reads either field again.
function dosHasteRangedRepeat(attacker) {
  if (!(attacker.Combat_Effects & BUE_HASTE)) return false;                  // 131:0x9935C
  const slot3Magic = false;                                                  // 131:0x9936C
  if (slot3Magic || (attacker.Attribs_1 & USA_CASTER_MASK)) {                // 131:0x99389..0x9939C
    return (attacker.mana & 0xFF) > MOM_HASTE_MANA_FLOOR;                    // 131:0x993AB
  }
  return attacker.ammo > 1;                                                  // 131:0x993F3
}

// Read the native attack parameters from the records at the click. These queries neither
// rebuild unit stats nor generate healing transitions.
function dosAttackParameters(run) {
  const { g, click } = run;
  const trace = run.traced;
  const A = click.units.a;
  const B = click.units.b;
  const calls = { a: {}, b: {} };
  const fear = { a: null, b: null };
  let refusal = run.entryRefusal || (click.positionRefusal
    ? { test: click.positions ? 'city positions' : 'combat grid distance', site: null,
      message: `Attack refused: ${click.positionRefusal} (CLAUDE.md, *Rulings*: positions).` }
    : dosClickRefusal(run.attack));
  let exchange = null;
  let wallOfFire = null;
  if (!refusal) {
    exchange = dosClickExchange(run.attack);
    // ENGINE-CLAIM[runRangedVisibilityQuery]
// PROVENANCE[runRangedVisibilityQuery]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:26:72717cca0c3846faba62d5b3
// `BU_AttackTarget` asks `Check_Attack_Ranged` on every call (131:0x992CF), and tests it on a
    // ranged exchange alone.
    const ranged_attack_check = Check_Attack_Ranged(g, A, B);
    if (exchange.ranged) refusal = dosAttackTargetRangedGate(g.BATTLE_UNIT[A], ranged_attack_check);
    if (refusal) exchange = null;
  }
  if (refusal) {
    // The click makes no attack call.
  } else if (exchange.ranged) {
    calls.a.ranged = dosAttackCall(g, trace, A, B, am_Ranged, BU_PA_OWN_ATTACK);
  } else {
    if (g.BATTLE_UNIT[A].ranged_type >= RAT_THROWN) {
      calls.a.shared = dosAttackCall(g, trace, A, B, am_ThrownOrBreath, BU_PA_OWN_ATTACK);
    }
    if (!(g.BATTLE_UNIT[B].Combat_Effects & BUE_BLACK_SLEEP)
        && g.BATTLE_UNIT[B].ranged_type >= RAT_STONING_GAZE) {
      calls.b.shared = dosAttackCall(g, trace, B, A, am_ThrownOrBreath, BU_PA_COUNTERATTACK);
    }
    const burn = portCollectValues(trace,
      () => Check_Wall_Of_Fire_Attack(g, A));                     // 131:0x99669..0x99670
    wallOfFire = burn.value;
    if (trace && wallOfFire) {
      dosSpellDefenseChain(wallOfFire, dosSplitSpellValues(burn.values).spell);
    }
    calls.a.melee = dosAttackCall(g, trace, A, B, am_Melee, BU_PA_OWN_ATTACK);
    // The counterattack block, its Cause Fear call and its Haste repeat, runs only for a defender
    // not in Black Sleep (`combat.c`:4755-4807).
    if (!(g.BATTLE_UNIT[B].Combat_Effects & BUE_BLACK_SLEEP)) {                // 131:0x9975E
      calls.b.melee = dosAttackCall(g, trace, B, A, am_Melee, BU_PA_COUNTERATTACK);
    }
    fear.a = dosFearCheck(g, trace, A, B);
    fear.b = dosFearCheck(g, trace, B, A);
  }
  const sideParameters = side => {
    const bu = g.BATTLE_UNIT[click.units[side]];
    return {
      calls: calls[side],
      fear: fear[side],
      firstStrike: !!(bu.attack_attributes & ATT_FIRST_STRIKE),        // 131:0x9968E
      negateFirstStrike: !!(bu.Abilities & UA_NEGATE_FIRST_STRIKE),    // 131:0x996A9
      haste: !!(bu.Combat_Effects & BUE_HASTE),                        // 131:0x99364, 0x99862
      hasteRangedRepeat: side === 'a' && !!exchange && exchange.ranged && dosHasteRangedRepeat(bu),
      blackSleep: !!(bu.Combat_Effects & BUE_BLACK_SLEEP),             // 131:0x9975E
      refusal: side === 'a' ? refusal : null,
      exchange: side === 'a' ? exchange : null,
      wallOfFire: side === 'a' ? wallOfFire : null,
    };
  };
  return { a: sideParameters('a'), b: sideParameters('b') };
}

// Both published views reuse the matchup's attack parameters and each preparation's stat
// chains. The preparedUnits retain each side's private native context for healing rebuilds.
function dosCombatUnitViews(run) {
  const { g, click, parameters } = run;
  const view = side => {
    const idx = click.units[side];
    const bu = g.BATTLE_UNIT[idx];
    const unit = g._UNITS[bu.unit_idx];
    const row = dosUnitTypeFor(g, bu.unit_idx);
    const token = dosRangedTypeToken(bu.ranged_type);
    const damage = dosBattleDamage(bu);
    return {
      figs: bu.Max_Figures,
      atk: bu.melee,
      rtb: bu.ranged_type === RAT_NONE ? 0 : bu.ranged,
      def: bu.defense,
      res: bu.resist,
      hp: bu.hits,
      rangedType: dosConventionalRangedType(bu.ranged_type) ? token : 'none',
      thrownType: bu.ranged_type >= RAT_THROWN && bu.ranged_type <= RAT_LIGHTNING_BREATH
        ? token : 'none',
      unitType: dosUnitTypeToken(bu),
      isHero: false,
      // The type byte `Battle_Unit_Is_Summoned_Creature` reads (131:0x9F0B6..0x9F0D8).
      unittype: unit.type,
      dmg: damage,
      totalDamage: damage,
      irrecoverableDamage: bu.damage[DMG_IRREVERSIBLE] & 0xFF,
      undeadDamage: bu.damage[DMG_UNDEATH] & 0xFF,
      baseBonusHp: 0,
      // What combat resolution reads of the engine for this side: the attack calls it makes and
      // the tests `BU_AttackTarget` itself makes on the records (`combat.c`:4221).
      dos: {
        ...parameters[side],
        // The record combat resolution carries per joint cell, and the port's heals of it.
        record: dosHealRecordOf(bu),
        healingSource: Object.values(parameters[side].calls).some(call => call && call.riders
          && call.riders.some(rider => rider.key === 'lifeSteal' && rider.heals))
          ? dosHealingSource(run, side) : null,
      },
      modifierTraces: run.preparedUnits[side].modifierTraces,
    };
  };
  return { a: view('a'), b: view('b') };
}

// Preparation and matchup are separate stages. Matrices share one fixed context and call
// dosPrepareUnit once per distinct row; the single calculator prepares its two cards here.
function portPrepareCards(stateA, stateB, globals, options = {}) {
  const context = dosCreatePreparationContext(stateA, stateB, globals);
  return { a: dosPrepareUnit(stateA, 'a', context, options),
    b: dosPrepareUnit(stateB, 'b', context, options) };
}

function portResolvePrepared({ a, b }, options = {}) {
  const run = dosMatchPreparedUnits(a, b,
    { trace: !!(a.traced || b.traced), matrixMeans: !!options.matrixMeans,
      clickOracle: !!options.clickOracle });
  if (!run.supported) return run;
  return { supported: true, run, ...dosCombatUnitViews(run) };
}

// Copy existing engine records, retaining their layouts and integer HP values. These are
// snapshots of the native writes, not new stat calculations. The click mutates only its copy.
function dosCopyPreparedValue(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(dosCopyPreparedValue);
  if (ArrayBuffer.isView(value)) return value.slice();
  const copy = { ...value };
  for (const key of Object.keys(copy)) {
    if (copy[key] && typeof copy[key] === 'object') copy[key] = dosCopyPreparedValue(copy[key]);
  }
  if (value.__layout) Object.defineProperty(copy, '__layout', { value: value.__layout });
  return copy;
}

// One actual unit, with a private unit-type table. No opponent record is constructed.
// The native loader and preparation calls retain their order; participation and targeting
// are deferred under the preparation/refusal contract.
function dosPrepareUnit(state, side, context, options = {}) {
  portTraceBegin(!!options.trace);
  try {
    const translation = dosTranslatePreparation(state, side, context);
    if (!translation.supported) return translation;
    const run = dosPrepareNativeUnit(translation);
    if (run.unsupported.length) return { supported: false, unsupported: run.unsupported };
    const g = run.g;
    const battle = g.BATTLE_UNIT[0];
    const unit = g._UNITS[battle.unit_idx];
    const row = g.unit_types[unit.type];
    g.unit_types_bytes = Array.from(g.unit_types_bytes);
    run.log = portTraceLog();
    run.traced = !!options.trace;
    return dosFreezePrepared({ supported: true, side, context, g, battle, unit,
      row, entry: g.preparationEntry, requests: run.requests, log: run.log, traced: run.traced,
      modifierTraces: dosStatChains(run, battle, row), record: dosHealRecordOf(battle) });
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { supported: false, unsupported: [error.message] };
  } finally {
    portTraceBegin(false);
  }
}

function dosFreezePrepared(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  // Typed arrays cannot be frozen. Preparation converts its unit-type bytes to an ordinary
  // array before freezing them, so matchup queries can share the read-only table.
  if (ArrayBuffer.isView(value)) return value;
  for (const child of Object.values(value)) dosFreezePrepared(child, seen);
  return Object.freeze(value);
}

// Structured clone retains graph identity but omits non-enumerable record layouts.
// Carry references to those records alongside the graph so the receiver can restore
// its local layout definitions without translating or preparing the units again.
function dosPreparedTransport(value) {
  const layouts = [];
  const families = new Map(Object.entries(DOS_LAYOUTS).map(([name, layout]) => [layout, name]));
  const seen = new Set();
  function visit(record) {
    if (!record || typeof record !== 'object' || seen.has(record)) return;
    seen.add(record);
    if (record.__layout) {
      const family = families.get(record.__layout);
      if (!family) throw new Error('Preparation transport: unknown native record layout.');
      layouts.push({ record, family });
    }
    for (const child of Object.values(record)) visit(child);
  }
  visit(value);
  return { value, layouts };
}

function dosRestorePreparedTransport({ value, layouts }) {
  for (const { record, family } of layouts) {
    const layout = DOS_LAYOUTS[family];
    if (!layout) throw new Error(`Preparation transport: unknown native record family ${family}.`);
    Object.defineProperty(record, '__layout', { value: layout });
  }
  return dosFreezePrepared(value);
}

// A matchup owns only working copies. The prepared records and their stat write chains
// remain untouched, including when admission refuses the click.
function dosMatchPreparedUnits(a, b, options = {}) {
  const unsupported = [...new Set([a, b].flatMap(p => p.supported ? [] : p.unsupported))];
  if (unsupported.length) return { supported: false, unsupported };
  if (a.side !== 'a' || b.side !== 'b' || a.context !== b.context) {
    throw new Error('Matchup requires opposite sides of the same fixed preparation context.');
  }
  portTraceBegin(!!options.trace);
  try {
    const context = a.context;
    const globals = context.globals;
    // The unit-type table is immutable input. The per-unit arrays are constructed below,
    // and preparation-only state is not part of the click. Copy only the remaining working
    // state; copying the entire roster and then discarding unit snapshots costs every cell.
    // The click reads each selected unit's type row through unitTypeByUnit. A direct
    // calculator result retains the full table for callers that run native routines on
    // its returned records; matrix workers omit it after preparation.
    const { unit_types, unit_types_bytes, BATTLE_UNIT, _UNITS,
      unitPreparation, preparationEntry, ...working } = a.g;
    const g = { ...dosCopyPreparedValue(working),
      ...(unit_types ? { unit_types } : {}),
      ...(unit_types_bytes ? { unit_types_bytes } : {}) };
    const units = { a: 0, b: 1 };
    g.BATTLE_UNIT = [dosCopyPreparedValue(a.battle), dosCopyPreparedValue(b.battle)];
    g._UNITS = [dosCopyPreparedValue(a.unit), dosCopyPreparedValue(b.unit)];
    g.unitTypeByUnit = [a.row, b.row];
    for (const [side, p] of [['a', a], ['b', b]]) {
      const idx = units[side];
      putStated(g.BATTLE_UNIT[idx], 'unit_idx', idx, 'translation:prepared matchup unit index');
      g.players[idx] = dosCopyPreparedValue(p.g.players[idx]);
      g._HEROES2[idx] = dosCopyPreparedValue(p.g._HEROES2[idx]);
    }
    // Each card's combat enchantments are cast in its own unit's preparation, and the globals' in
    // both; the combat's one array holds them all, which the click reads for Blur
    // (`BU_ProcessAttack`, 131:0x9A223..0x9A284).
    const CE = g.combat_enchantments.CE;
    b.g.combat_enchantments.CE.forEach((value, slot) => {
      if (value === 0 || value === CE[slot]) return;
      if (CE[slot] !== 0) {
        throw new Error(`Matchup: combat enchantment slot ${slot} is ${CE[slot]} in card a's `
          + `preparation and ${value} in card b's.`);
      }
      putStated(g.combat_enchantments, 'CE', value, 'translation:card b\'s preparation', slot);
    });
    putStated(g.DGROUP, '_combat_total_unit_count', 2, 'translation:two prepared units');
    putStated(g.DGROUP, 'g_C582', units.a, 'ruling:card A makes the click');
    const city = globalsStateCity(globals);
    const water = !!((a.row.Move_Flags | b.row.Move_Flags) & MV_SAILING);
    const distance = globals.rangedCheck ? dosInteger(globals.rangedDist, 'Ranged attack distance') : 1;
    if (distance < 1) throw new Error(`Matchup: Ranged attack distance ${distance} is below 1.`);
    const positions = city ? { a: context.sides.a.cityPosition, b: context.sides.b.cityPosition } : null;
    const openSquares = positions ? null : dosOpenSquarePair(distance);
    const positionRefusal = positions
      ? (dosCitySquarePairs(positions.a, positions.b, distance).next().done
        ? `no square ${DOS_CITY_POSITION_NAMES[positions.a]} lies ${distance} squares from one ${DOS_CITY_POSITION_NAMES[positions.b]}` : null)
      : !openSquares ? `no pair of combat grid squares realizes distance ${distance}: columns 0..${COMBAT_GRID_WIDTH - 1} `
          + `and rows 0..${COMBAT_GRID_ROWS - 1} allow at most distance `
          + `${Math.max(COMBAT_GRID_WIDTH - 1, COMBAT_GRID_ROWS - 1)} `
          + '(Range_To_Battle_Unit, 131:0x9B53F..0x9B585; grid bounds, 131:0xDB876..0xDB890)'  : null;
    const click = { attacker: 'a', distance, positions, openSquares, positionRefusal,
      wallsWord: dosSupportTable(globals.version).cityWalls[globals.cityWalls], units };
    let entryRefusal = null;
    const specialUnit = g.BATTLE_UNIT.find(bu => dosLoaderSpecialUnit(g, bu));
    if (city && water) {
      entryRefusal = { test: 'Sailing with a stated city', site: null,
        message: 'Attack refused: Sailing cannot participate with the stated city walls or city enchantments (CLAUDE.md, deliberate deviations).' };
    } else if (specialUnit) {
      entryRefusal = { test: 'FUN_75D93', site: specialUnit.controller_idx === g.DGROUP._combat_attacker_player
        ? 'FUN_75D93@mom131:0x75E39' : 'FUN_75D93@mom131:0x75FF5',
        message: 'Attack refused: the combat loader excludes the special transport unit (131:0x75E39 or 0x75FF5), leaving a side without a combat participant.' };
    } else if (water) {
      // FUN_75D93 calls FUN_9E979 before the combat-start passes and combat requests
      // (combat.c, F399/F424, 131:0x76242..0x76250). Query those loaded snapshots.
      const finalBattle = g.BATTLE_UNIT, finalUnits = g._UNITS;
      g.BATTLE_UNIT = [dosCopyPreparedValue(a.entry.battle), dosCopyPreparedValue(b.entry.battle)];
      g._UNITS = [dosCopyPreparedValue(a.entry.unit), dosCopyPreparedValue(b.entry.unit)];
      g.BATTLE_UNIT.forEach((bu, i) => putStated(bu, 'unit_idx', i, 'translation:loaded matchup unit index'));
      putStated(g.grid, 'square', 0, 'ruling:Sailing without a city states water');
      FUN_9E979(g, g.DGROUP._combat_attacker_player);
      FUN_9E979(g, g.DGROUP._combat_defender_player);
      if (g.BATTLE_UNIT.some(bu => bu.status !== bus_Active)) {
        entryRefusal = { test: 'FUN_9E979', site: 'FUN_9E979@mom131:0x9EA99',
          message: 'Attack refused: the loaded unit fails the native water-participation test (131:0x9E979), leaving a side without a combat participant.' };
      }
      g.BATTLE_UNIT = finalBattle;
      g._UNITS = finalUnits;
    }
    if (!entryRefusal && FUN_7B750(g) !== -1) {
      entryRefusal = { test: 'Combat_Ended', site: 'FUN_7B750@mom131:0x7B750',
        message: 'Attack refused: the native end-of-combat test leaves no opposing participants before the click (131:0x7B750).' };
    }
    const prepared = { g, click, unsupported: [], entryRefusal,
      preparedUnits: { a, b }, requests: dosPreparedRequestOutcomes(a, b) };
    return { supported: true, ...dosFinishClick(prepared, options) };
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { supported: false, unsupported: [error.message] };
  } finally {
    portTraceBegin(false);
  }
}

// Custom rows retain their native category identity independently of the opposing row.
function dosUnitTypeFor(g, unitIndex) {
  return g.unitTypeByUnit ? g.unitTypeByUnit[unitIndex] : g.unit_types[g._UNITS[unitIndex].type];
}

// Publish each request once, preserving the declared order without replaying its native stores.
function dosPreparedRequestOutcomes(a, b) {
  const order = DOS_REQUEST_ORDER[a.context.globals.version];
  const keys = [...order.immunities, ...order.buffs, ...order.debuffs];
  const outcomes = [...a.requests.filter(r => r.side !== 'b'),
    ...b.requests.filter(r => r.side === 'b')];
  return outcomes.sort((x, y) => Number(!!y.overland) - Number(!!x.overland)
    || keys.indexOf(x.key) - keys.indexOf(y.key)
    || [null, 'a', 'b'].indexOf(x.side) - [null, 'a', 'b'].indexOf(y.side));
}

function dosConventionalRangedType(type) {
  const cls = RAT_CLASS(type);
  return type !== RAT_NONE && cls >= RAT_CLASS_BOULDER && cls <= RAT_CLASS_MAGIC;
}
