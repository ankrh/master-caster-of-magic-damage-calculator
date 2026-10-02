// --- One click through the DOS engine port ---
//
// `dosRunClick` runs the combat from its entry to the click on a translation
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


function dosRunClick(translation, options = {}) {
  if (!translation || !translation.supported) {
    throw new Error('dosRunClick: the translation is unsupported; the caller shows its reasons.');
  }
  portTraceBegin(!!options.trace);
  const prepared = options.preparationCache && !options.trace
    ? options.preparationCache.prepare(translation) : dosPrepareClick(translation);
  return dosFinishClick(prepared, options);
}

// The engine's entry and stated damage, before the pair's positions and targeting queries.
function dosPrepareClick(translation) {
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
  const start = FUN_6B110(g, args.L, args.S, args.list, args.list.length,
    args.square.wx, args.square.wy, args.square.wp);
  const entryUnits = Object.fromEntries(Object.keys(translation.unitRecords).map(side =>
    [side, dosCopyPreparedValue(g.BATTLE_UNIT[click.units[side]])]));
  if (start.ended !== -1) {
    return { g, click, entryUnits, requests: overland, unsupported: [],
      unsupportedBySide: { a: [], b: [] },
      entryRefusal: { test: 'Combat_Ended', site: 'FUN_7B750@mom131:0x7B750',
        message: 'Attack refused: the end-of-combat test (131:0x7B750, called at '
          + '131:0x6B3EE) ends the combat before the first action, so this matchup makes no '
          + 'attack and deals no damage to either side.' } };
  }
  const requests = dosRunRequests(g,
    translation.requests.filter(request => !dosRequestIsOverland(g, request.spell)), click);
  // Damage Taken is the damage the unit has at the click: it entered the combat undamaged and
  // received the card's damage during the combat, after the combat-start passes and before the
  // click (CLAUDE.md, *Rulings*). It is applied as regular damage through the engine's own
// `BU_ApplyDamage` (`combat.c`, section R6.2f). Damage that leaves no figure standing would take the routine into its
  // elimination tail, which is not ported: the unit could not make or receive the click.
  const unsupported = [];
  const unsupportedBySide = { a: [], b: [] };
  for (const side of Object.keys(translation.unitRecords)) {
    const idx = click.units[side];
    const bu = g.BATTLE_UNIT[idx];
    const damage = translation.clickDamage[side];
    if (damage >= bu.Cur_Figures * bu.hits - bu.front_figure_damage) {       // 131:0x8747E, 0x87518
      const reason = `${side === 'a' ? 'Attacker' : 'Defender'}: Damage Taken ${damage} `
        + 'leaves no figure standing';
      unsupported.push(reason);
      unsupportedBySide[side].push(reason);
      continue;
    }
    const damage_types = [0, 0, 0];
    damage_types[DMG_REGULAR] = damage;
    BU_ApplyDamage(g, idx, damage_types);
    if (dosBattleDamage(bu) !== damage) {
      throw new Error(`dosRunClick: BU_ApplyDamage left side ${side}'s record holding `
        + `${dosBattleDamage(bu)} damage, and its card states ${damage}.`);
    }
  }
  return { g, click, entryUnits, requests: [...overland, ...requests], unsupported,
    unsupportedBySide };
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
  // The redraw and native fill run from the records at the click (CLAUDE.md, Rulings).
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
  const clickOn = () => Combat_Click_Grid_Square(g, click.units.a, defender.cgx, defender.cgy);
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
        FUN_774FB(g);
        FUN_6D3EE(g);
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
  if (clickable && !unsupported.length) {
    FUN_774FB(g);
    FUN_6D3EE(g);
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
    const caster = g.unitPreparation ? (request.beneficial ? owner : 1 - owner)
      : g._UNITS[request.beneficial ? target
        : unitRecords[request.side === 'a' ? 'b' : 'a']].owner_idx;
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
// screen's validity clear; one the resolver refuses stores nothing.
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
      const owner = g.unitPreparation ? DOS_CARD_UNIT[request.side]
        : g.BATTLE_UNIT[target].controller_idx;
      caster = g.unitPreparation ? (request.beneficial ? owner : 1 - owner)
        : g.BATTLE_UNIT[request.beneficial ? target
          : click.units[request.side === 'a' ? 'b' : 'a']].controller_idx;
    }
    const screen = enchantment ? { target: DOS_NO_TARGET }
      : Combat_Spell_Target_Screen(g, request.spell, target, caster);
    if (screen.refused) {
      outcomes.push({ ...request, caster, refused: screen.refused });
      continue;
    }
    const stored = Spell_Resolve(g, request.spell, screen.target,
      DOS_CASTER_WIZARD_BASE + caster, request.draw);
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
// joint cell (`mom131CellState`, `engine.js`) and cannot run the port: the matrix resolves in a
// worker through structured cloning. So the port's heals are run here, at the click, from
// the record the click stands on, for every amount a roll of the side's calls can drain, over as
// many heals as its calls can make (one per attacking figure per call, and a Haste repeat of
// each); the cells read the result.
//
// Each heal runs on a copy of the click's record in the side's slot, so the click's own records
// are left as they stand. The rebuild reproduces every other field of the record, because the
// preparation passes made the same rebuild before the click; that is checked, not assumed, since
// the attack calls are published once, from the click's records. The one other field it moves is
// `Gold_Hits`, the display accumulator `BU_Recompute_Hit_Points` adds Extra_Hits into
// (131:0x8EAA1), which no attack reads.
const DOS_HEAL_UNREAD_FIELDS = Object.freeze(['Gold_Hits']);
const DOS_HEAL_TABLE_LIMIT = 50000;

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

// The side's table of heals, or null when none of its calls heals: `records` by key
// (`mom131RecordKey`), and `next[key][amount]` the key a heal of `amount` leads to. A record
// reached by the last heal the calls can make has no `next` entry. Front damage retains its
// integer subtraction (deviating from 131:0x7FD99..0x7FDC0); Extra Hits and rebuilt hits follow the integer-HP
// deviation (CLAUDE.md). `halt` is the first heal whose required record store the port refuses,
// or null; unread fields retain raw bits in the scratch record (`dosRunLifeStealHeal`).
//
// `wallOfFire` is the Fireball call `Check_Wall_Of_Fire_Attack` makes on the side, or null. Its
// `BU_ApplyDamage` moves the record between the side's heals (131:0x9EE79), so the table also
// holds, for every record a heal before it can leave, each record a burn that leaves a figure
// standing makes of it (`mom131CellApplyDamage`, `engine.js`), and the heals from those.
function dosLifeStealHealTable(g, idx, calls, haste, wallOfFire) {
  const healing = Object.values(calls).map(call => call && call.riders
    && call.riders.find(rider => rider.key === 'lifeSteal' && rider.heals)).filter(Boolean);
  if (!healing.length) return null;
  const clickRecord = g.BATTLE_UNIT[idx];
  // ENGINE-CLAIM[runResistanceMargin]
// PROVENANCE[runResistanceMargin]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:15:0156ae3b61d6f7c5b6a5f25f
// `Combat_Resistance_Check` returns the roll's margin over the resistance, 0 when it holds
  // (131:0x98FFB..0x99005), so a roll drains 0 .. D10_SIDES - (resistance + save_modifier).
  const amounts = Math.max(0, ...healing.map(rider =>
    D10_SIDES - (rider.resistance + rider.save_modifier)));
  const depth = healing.length * clickRecord.Max_Figures * (haste ? 2 : 1);
  const start = dosHealRecordOf(clickRecord);
  const records = { [mom131RecordKey(start)]: start };
  const next = {};
  const remaining = record => record.Cur_Figures * record.hits - record.front_figure_damage;
  let halt = null;
  let count = 1;
  const add = (key, record, into) => {
    if (records[key]) return;
    records[key] = record;
    into.push(key);
    if (++count > DOS_HEAL_TABLE_LIMIT) {
      throw new Error(`dosLifeStealHealTable: the side's heals reach more than `
        + `${DOS_HEAL_TABLE_LIMIT} records.`);
    }
  };
  const expand = firstFrontier => {
    let frontier = firstFrontier;
    for (let heal = 0; heal < depth && frontier.length; heal++) {
      const following = [];
      for (const key of frontier) {
        next[key] = [];
        for (let amount = 0; amount <= amounts; amount++) {
          let after;
          try {
            after = dosRunLifeStealHeal(g, idx, clickRecord, records[key], amount);
          } catch (err) {
            if (!/^put: /.test(err.message)) throw err;
            if (!halt) halt = { amount, from: key, message: err.message };
            continue;
          }
          const afterKey = mom131RecordKey(after);
          // Require a zero drain to preserve the table's combat-record key. This is checked
          // after the ported heal and rebuild, before recording the transition.
          if (amount === 0 && afterKey !== key) {
            throw new Error(`dosLifeStealHealTable: a heal of 0 takes the record from ${key} to `
              + `${afterKey}.`);
          }
          next[key][amount] = afterKey;
          add(afterKey, after, following);
        }
      }
      frontier = following;
    }
  };
  expand([mom131RecordKey(start)]);
  if (wallOfFire && !wallOfFire.exit) {
    const burnt = [];
    for (const record of Object.values(records)) {
      for (let amount = 1; amount < remaining(record); amount++) {
        let after;
        try {
          after = mom131CellApplyDamage(record, [amount, 0, 0]);
        } catch (error) {
          // This table includes burns no reached path may draw. Resolution applies each
          // actual burn itself and reports a support gap if that burn reaches it.
          if (!error.combatSupportGap) throw error;
          continue;
        }
        add(mom131RecordKey(after), after, burnt);
      }
    }
    expand(burnt);
  }
  return { amounts, depth, records, next, halt };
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
    calls.b.melee = dosAttackCall(g, trace, B, A, am_Melee, BU_PA_COUNTERATTACK);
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
    const cls = RAT_CLASS(bu.ranged_type);
    const damage = dosBattleDamage(bu);
    return {
      figs: bu.Max_Figures,
      atk: bu.melee,
      rtb: bu.ranged_type === RAT_NONE ? 0 : bu.ranged,
      def: bu.defense,
      res: bu.resist,
      hp: bu.hits,
      rangedType: bu.ranged_type !== RAT_NONE && cls >= RAT_CLASS_BOULDER && cls <= RAT_CLASS_MAGIC
        ? token : 'none',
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
        lifeStealHeal: dosLifeStealHealTable(g, idx, parameters[side].calls,
          parameters[side].haste, parameters[side].wallOfFire),
      },
      modifierTraces: run.preparedUnits ? run.preparedUnits[side].modifierTraces : dosStatChains(run, bu, row),
    };
  };
  return { a: view('a'), b: view('b') };
}

// A heal the port halts on has no record to publish. Unsupported continuations are detected
// when resolution actually reaches them.
function dosHealUnsupported(views) {
  const reasons = [];
  for (const side of ['a', 'b']) {
    const table = views[side].dos.lifeStealHeal;
    if (!table) continue;
    const who = side === 'a' ? 'Attacker' : 'Defender';
    if (table.halt) {
      reasons.push(`${who}: Life Steal: a heal of ${table.halt.amount} from the record `
        + `${table.halt.from} halts the port: ${table.halt.message}`);
    }
  }
  return reasons;
}

// The click from card states to both published views: `{ supported: false, unsupported }` or
// `{ supported: true, a, b, run }`. Every version enters here; a version with no support table
// is unsupported whole (`dosTranslateClick`).
function portResolveCards(stateA, stateB, globals, options = {}) {
  if (options.preparationCache) options.preparationCache.checkGlobals(globals);
  const translation = dosTranslateClick(stateA, stateB, globals, options.preparationCache);
  if (!translation.supported) return translation;
  let run;
  try {
    run = dosRunClick(translation, options);
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { supported: false, unsupported: [error.message] };
  }
  if (run.unsupported.length) return { supported: false, unsupported: run.unsupported };
  const views = dosCombatUnitViews(run);
  const unreached = dosHealUnsupported(views);
  if (unreached.length) return { supported: false, unsupported: unreached };
  return { supported: true, run, ...views };
}

// Matrix inputs are immutable for one build. Cache the native entry/request results per card,
// with separate terrain/city, custom-row, wizard and opposing combat-enchantment contexts.
// Combat enchantments rebuild both sides. The full ordered request profile also preserves
// the shared target-screen fields, so it belongs in both keys. An entry that ends combat skips the combat requests
// and stated damage and therefore has its own cached state.
function dosCreatePreparationCache() {
  const projections = { a: new WeakMap(), b: new WeakMap() };
  const entries = { a: new WeakMap(), b: new WeakMap() };
  let globalsKey = null;
  const counts = { preparations: 0, hits: 0 };
  function card(state, table, version, side) {
    let projection = projections[side].get(state);
    if (!projection) {
      projection = dosTranslateCard(state, table, version, side);
      projections[side].set(state, projection);
    }
    // Custom slot assignment is pair-dependent; it must not mutate the cached projection.
    return { ...projection };
  }
  function contexts(translation) {
    const { g, cards } = translation;
    const common = [g.grid.square, g._CITIES, cards.a.wizardGlobals, cards.b.wizardGlobals,
      translation.requests];
    return Object.fromEntries(['a', 'b'].map(side =>
      [side, JSON.stringify([...common, cards[side].type])]));
  }
  function mapFor(translation, side) {
    const state = translation.states[side];
    let map = entries[side].get(state);
    if (!map) { map = new Map(); entries[side].set(state, map); }
    return map;
  }
  function save(translation, prepared, keys) {
    prepared = { ...prepared, g: dosCopyPreparedValue(prepared.g) };
    // The loader's unused slots are never written by the click/query suffix. Share them
    // read-only; a future store outside the two participants must fail rather than leak.
    for (let i = prepared.g.DGROUP._combat_total_unit_count; i < DOS_BATTLE_UNIT_SLOTS; i++) {
      const record = prepared.g.BATTLE_UNIT[i];
      for (const value of Object.values(record)) if (Array.isArray(value)) Object.freeze(value);
      Object.freeze(record);
    }
    const ended = !!prepared.entryRefusal;
    for (const side of ['a', 'b']) {
      const map = mapFor(translation, side);
      let entry = map.get(keys[side]);
      if (!entry) {
        entry = { unit: prepared.entryUnits[side], states: new Map() };
        map.set(keys[side], entry);
      }
      if (!entry.states.has(ended)) entry.states.set(ended, prepared);
    }
  }
  function prepare(translation) {
    const keys = contexts(translation);
    const a = mapFor(translation, 'a').get(keys.a);
    const b = mapFor(translation, 'b').get(keys.b);
    let ended = false;
    if (a && b) {
      const prior = a.states.values().next().value;
      const entry = { ...prior.g, BATTLE_UNIT: prior.g.BATTLE_UNIT.slice() };
      entry.BATTLE_UNIT[translation.click.units.a] = a.unit;
      entry.BATTLE_UNIT[translation.click.units.b] = b.unit;
      ended = FUN_7B750(entry) !== -1;
    }
    const pa = a && a.states.get(!!ended);
    const pb = b && b.states.get(!!ended);
    if (!pa || !pb) {
      counts.preparations++;
      const prepared = dosPrepareClick(translation);
      save(translation, prepared, keys);
      return prepared;
    }
    counts.hits++;
    return dosCopyPreparedClick(translation, pa, pb);
  }
  return { card, prepare, counts, checkGlobals(globals) {
    const key = JSON.stringify(globals);
    if (globalsKey === null) globalsKey = key;
    else if (globalsKey !== key) throw new Error('Preparation cache: globals changed within a matrix build.');
  } };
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

function dosCopyPreparedClick(translation, pa, pb) {
  const { g, click } = translation;
  // The shared frame is determined by the cached contexts. The grids are fresh translation
  // records; the native redraw/fill below runs for the actual pair and positions.
  for (const family of ['DGROUP', 'battlefield', 'combat_enchantments', 'g_D144']) {
    g[family] = dosCopyPreparedValue(pa.g[family]);
  }
  g.BATTLE_UNIT = pa.g.BATTLE_UNIT.slice();
  for (const [side, prepared] of [['a', pa], ['b', pb]]) {
    const owner = DOS_CARD_UNIT[side];
    const idx = click.units[side];
    g.BATTLE_UNIT[idx] = dosCopyPreparedValue(prepared.g.BATTLE_UNIT[idx]);
    g._UNITS[owner] = dosCopyPreparedValue(prepared.g._UNITS[owner]);
    g.players[owner] = dosCopyPreparedValue(prepared.g.players[owner]);
    g._HEROES2[owner] = dosCopyPreparedValue(prepared.g._HEROES2[owner]);
  }
  for (const family of ['holy_bonus', 'resistance_to_all', 'leadership_bonus']) {
    g[family] = dosCopyPreparedValue(pa.g[family]);
    putStated(g[family], 'value', pb.g[family].value[DOS_CARD_UNIT.b],
      'translation:restore the defender side of the prepared native frame', DOS_CARD_UNIT.b);
  }
  const defenderSide = g.DGROUP._combat_defender_player === DOS_CARD_UNIT.a ? pa : pb;
  const attackerSide = g.DGROUP._combat_attacker_player === DOS_CARD_UNIT.a ? pa : pb;
  putStated(g.DGROUP, 'g_D380', defenderSide.g.DGROUP.g_D380,
    'translation:restore the strategic defender of the prepared native frame');
  putStated(g.DGROUP, 'g_D382', attackerSide.g.DGROUP.g_D382,
    'translation:restore the strategic attacker of the prepared native frame');
  const outcomes = [...pa.requests.filter(request => request.side !== 'b'),
    ...pb.requests.filter(request => request.side === 'b')];
  const requests = [true, false].flatMap(overland => translation.requests
    .filter(request => dosRequestIsOverland(g, request.spell) === overland)
    .map(request => outcomes.find(outcome =>
      outcome.side === request.side && outcome.key === request.key)).filter(Boolean));
  const unsupportedBySide = { a: pa.unsupportedBySide.a, b: pb.unsupportedBySide.b };
  return { g, click, requests, unsupportedBySide,
    unsupported: [...unsupportedBySide.a, ...unsupportedBySide.b],
    entryUnits: { a: pa.entryUnits.a, b: pb.entryUnits.b },
    ...(pa.entryRefusal ? { entryRefusal: pa.entryRefusal } : {}) };
}

// One actual unit, with a private unit-type table. No opponent record is constructed.
// The native loader and preparation calls retain their order; participation and targeting
// are deferred under the preparation/refusal contract.
function dosPrepareUnit(state, side, context, options = {}) {
  portTraceBegin(!!options.trace);
  try {
    const translation = dosTranslatePreparation(state, side, context);
    if (!translation.supported) return translation;
    const run = dosPrepareClick(translation);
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
  // Typed arrays cannot be frozen. Preparation keeps private bytes for native decoding;
  // matchup construction copies them alongside the native records.
  if (ArrayBuffer.isView(value)) return value;
  for (const child of Object.values(value)) dosFreezePrepared(child, seen);
  return Object.freeze(value);
}

// A matchup owns only working copies. The prepared records and their stat write chains
// remain untouched, including when admission refuses the click.
function dosMatchPreparedUnits(a, b, options = {}) {
  const unsupported = [a, b].flatMap(p => p.supported ? [] : p.unsupported);
  if (unsupported.length) return { supported: false, unsupported };
  if (a.side !== 'a' || b.side !== 'b' || a.context !== b.context) {
    throw new Error('Matchup requires opposite sides of the same fixed preparation context.');
  }
  portTraceBegin(!!options.trace);
  try {
    const context = a.context;
    const globals = context.globals;
    const g = dosCopyPreparedValue(a.g);
    delete g.unitPreparation;
    delete g.preparationEntry;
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
    putStated(g.DGROUP, '_combat_total_unit_count', 2, 'translation:two prepared units');
    putStated(g.DGROUP, 'g_C582', units.a, 'ruling:card A makes the click');
    const city = globalsStateCity(globals, 'outside', 'outside');
    const water = !!((a.row.Move_Flags | b.row.Move_Flags) & MV_SAILING);
    const distance = globals.rangedCheck ? dosInteger(globals.rangedDist, 'Ranged attack distance') : 1;
    const positions = city ? { a: context.sides.a.cityPosition, b: context.sides.b.cityPosition } : null;
    const openSquares = positions ? null : dosOpenSquarePair(distance);
    const positionRefusal = positions
      ? (dosCitySquarePairs(positions.a, positions.b, distance).next().done
        ? `no square ${DOS_CITY_POSITION_NAMES[positions.a]} lies ${distance} squares from one ${DOS_CITY_POSITION_NAMES[positions.b]}` : null)
      : !openSquares ? `no pair of combat grid squares realizes distance ${distance}` : null;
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
      preparedUnits: { a, b }, requests: [...a.requests, ...b.requests] };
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
