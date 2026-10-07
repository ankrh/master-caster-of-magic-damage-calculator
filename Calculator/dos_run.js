// --- Unit preparation through the DOS engine port ---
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
// The click itself, card a's unit clicking card b's square, its attack calls and their
// resolution are the native module's (`dosNativeCard`, `dos_native.js`). This file also holds
// the stat chains of a prepared unit and the messages the native card's click is explained by.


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

// The displayed stats that read each field.
const DOS_STAT_CHAIN_READERS = (() => {
  const readers = new Map();
  for (const [key, spec] of Object.entries(DOS_STAT_CHAINS)) {
    for (const field of spec.fields) readers.set(field, [...(readers.get(field) || []), key]);
  }
  return readers;
})();

// One stat's chain from `writes`, the positions in `log` of the logged writes to its fields of
// `bu`, in execution order. A write after the position `loadEnd` is one after the record's
// loading call.
function dosStatChain(log, writes, bu, row, spec, loadEnd) {
  // The fields as they stood before the first logged write to each, which is where the stat's
  // running value starts.
  const held = {};
  for (const field of spec.fields) {
    const first = writes.find(position => log[position].field === field);
    held[field] = first === undefined ? bu[field] : log[first].before;
  }
  let running = spec.read(held);
  const entries = [];
  let modified = false;
  for (const position of writes) {
    const entry = log[position];
    if (entry.index !== undefined) {
      throw new Error(`dosStatChain: ${entry.family}.${entry.field} is an array field.`);
    }
    held[entry.field] = entry.after;
    const value = spec.read(held);
    if (value === running) continue;
    if (position > loadEnd) modified = true;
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

// Every displayed stat's chain for one battle record, or none when the click ran untraced. One
// pass over the log finds the record's loading call and each displayed stat's writes.
function dosStatChains(run, bu, row) {
  if (!run.traced) return {};
  // The first complete loader call establishes the baseline, including its nested
  // constructor. Preserve those writes in each chain, but only later changes to the
  // displayed value make the result a modified stat. A later reset/reapply counts even
  // when the final value equals the loaded value.
  const shown = Object.entries(DOS_STAT_CHAINS).filter(([, spec]) => !spec.shown || spec.shown(bu));
  const writes = Object.fromEntries(shown.map(([key]) => [key, []]));
  const log = run.log;
  let loadCall;
  let loadEnd = -1;
  for (let position = 0; position < log.length; position++) {
    const entry = log[position];
    if (entry.record !== bu) continue;
    if (loadCall === undefined) {
      const depth = entry.stack.indexOf('Load_Battle_Unit');
      if (depth >= 0) loadCall = entry.calls[depth];
    }
    if (loadCall !== undefined && entry.calls.includes(loadCall)) loadEnd = position;
    for (const key of DOS_STAT_CHAIN_READERS.get(entry.field) || []) {
      if (writes[key]) writes[key].push(position);
    }
  }
  if (loadCall === undefined) {
    throw new Error('dosStatChains: the battle record has no traced loading call.');
  }
  const chains = {};
  for (const [key, spec] of shown) {
    chains[key] = dosStatChain(log, writes[key], bu, row, spec, loadEnd);
  }
  return chains;
}

// --- The native card's click explained ---
//
// What the native card (`dosNativeCardClick`, `dos_native.js`) explains its click with: the
// value chains of the figures its attack calls compute, and the messages of the click
// handler's, `Battle_Unit_Attack`'s and `BU_AttackTarget`'s tests.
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

// The damage a battle record holds, and a check that its figure count and front-figure damage
// say the same: the stat view publishes the one total.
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

// Why `Check_Attack_Ranged` (131:0x876C0) does not report the defender visible.
const DOS_CHECK_RANGED_REASONS = Object.freeze({
  [CHECK_RANGED_INVISIBLE]: 'the defender is invisible, and the attacker has neither True Sight '
    + 'nor Illusion Immunity',
  [CHECK_RANGED_DARKNESS]: 'Wall of Darkness hides the defender',
});

// Why the click handler made no `Battle_Unit_Attack` call, by the test after which it stopped
// (`Combat_Click_Grid_Square`, native/click_admission.c).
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

// The refused click, when the click reaches no `BU_AttackTarget` call: the handler's test
// (`{ attack: null, stopped: site }`), or `Battle_Unit_Attack`'s refusal
// (`{ attack: { refused: site, ranged_block } }`) or wall target
// (`{ attack: { wall: true, admitted, decided: site } }`). Null when it reaches the call.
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

// The exchange the click makes: `Battle_Unit_Attack`'s ranged flag and the statement that
// decided it (`{ attack: { ranged_attack, decided: site } }`), and why.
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

// --- The prepared stat view ---
//
// One prepared unit's displayed stats, read off its battle record as preparation left it, which
// is the record the click is made with, and its stat chains (`dosStatChains`). No click is made:
// the page's modified display and the ranged control read it, and the click's own output is
// the native card's.
function dosPreparedStatView(prepared) {
  const bu = prepared.battle;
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
    unittype: prepared.unit.type,
    dmg: damage,
    totalDamage: damage,
    irrecoverableDamage: bu.damage[DMG_IRREVERSIBLE] & 0xFF,
    undeadDamage: bu.damage[DMG_UNDEATH] & 0xFF,
    baseBonusHp: 0,
    modifierTraces: prepared.modifierTraces,
  };
}

// Both cards' prepared stat views (`dosPreparedStatView`), or the reasons either card is not
// prepared.
function portPreparedStats({ a, b }) {
  const unsupported = [...new Set([a, b].flatMap(p => p.supported ? [] : p.unsupported))];
  if (unsupported.length) return { supported: false, unsupported };
  return { supported: true, a: dosPreparedStatView(a), b: dosPreparedStatView(b) };
}

// Preparation and matchup are separate stages. Matrices share one fixed context and call
// dosPrepareUnit once per distinct row; the single calculator prepares its two cards here.
function portPrepareCards(stateA, stateB, globals, options = {}) {
  const context = dosCreatePreparationContext(stateA, stateB, globals);
  return { a: dosPrepareUnit(stateA, 'a', context, options),
    b: dosPrepareUnit(stateB, 'b', context, options) };
}

// Copy existing engine records, retaining their layouts and integer HP values. These are
// snapshots of the native writes, not new stat calculations.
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
//
// The prepared unit keeps what is read after preparation: its battle and persistent records,
// its `unit_types` row, the participation snapshot (`entry`), the requests, the write log and
// its chains, and the parts of the engine state the native packing reads
// (DOS_NATIVE_ENGINE_PARTS). The rest of the engine state, the private `unit_types` table among
// it, is left behind.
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
    const kept = {};
    for (const part of DOS_NATIVE_ENGINE_PARTS) {
      if (!(part in g)) throw new Error(`dosPrepareUnit: the engine state has no ${part}.`);
      kept[part] = g[part];
    }
    const log = portTraceLog();
    const traced = !!options.trace;
    return dosFreezePrepared({ supported: true, side, context, g: kept, battle, unit,
      row, entry: g.preparationEntry, requests: run.requests, log, traced,
      modifierTraces: dosStatChains({ log, traced }, battle, row) });
  } catch (error) {
    if (!error.combatSupportGap) throw error;
    return { supported: false, unsupported: [error.message] };
  } finally {
    portTraceBegin(false);
  }
}

// Freezes `value` and everything reachable from it. A typed array cannot be frozen, so one
// reached halts.
function dosFreezePrepared(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return value;
  seen.add(value);
  if (ArrayBuffer.isView(value)) {
    throw new Error('dosFreezePrepared: a typed array is reachable, and it cannot be frozen.');
  }
  for (const child of Object.values(value)) dosFreezePrepared(child, seen);
  return Object.freeze(value);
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
