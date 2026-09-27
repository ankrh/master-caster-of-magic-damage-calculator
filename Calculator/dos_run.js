// --- One click through the DOS engine port ---
//
// `dosRunClick` runs the combat from its entry to the click on a translation
// (`dos_translate.js`): the combat routine's entry, its loader, both preparation passes and the
// non-input side's turn, as F399 schedules them for this click. The attacker's side is player 0
// and the human (`g_BD8C`), which is F399's case A: the defender's side gets a non-input turn
// between the passes and the click is the attacker's first action. The records as they stand
// then are the click's state.
//
// `dosCombatUnitViews` publishes each side at the click for combat resolution: its records'
// figures, and the attack calls the click makes, ported up to their rolls (`dos_attack.js`).

// The two battle units of a click, by card side: the loader places the attacker's list first
// and then the units it finds on the square (F399, terms L and S).
const DOS_CLICK_BATTLE_UNIT = Object.freeze({ a: 0, b: 1 });

function dosRunClick(translation, options = {}) {
  if (!translation || !translation.supported) {
    throw new Error('dosRunClick: the translation is unsupported; the caller shows its reasons.');
  }
  const { g, args, click } = translation;
  portTraceBegin(!!options.trace);
  ovl90_0x6B110(g, args.L, args.S, args.list, args.list.length,
    args.square.wx, args.square.wy, args.square.wp);
  // The click. Movement is out of scope, so the two units stand where the click's distance puts
  // them: the attacker at the origin, the defender `distance` squares along x.
  const attacker = g.BATTLE_UNIT[DOS_CLICK_BATTLE_UNIT.a];
  const defender = g.BATTLE_UNIT[DOS_CLICK_BATTLE_UNIT.b];
  putStated(attacker, 'cgx', 0, 'card:ranged attack distance');
  putStated(defender, 'cgx', click.distance, 'card:ranged attack distance');
  const log = portTraceLog();
  portTraceBegin(false);
  return { g, click, log, traced: !!options.trace };
}

// The page's realm token for a battle record: `race` and the Fantastic bit (`applyPanelRealmClass`,
// `ui.js`). A race byte of 15 and above is a realm (`RACE_FIRST_FANTASTIC`); a Fantastic unit of a
// mundane race reads as Arcane.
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
// The `Gold_*`/`Grey_*` accumulators are read by no chain: their signedness is open (TASKS F401).
const DOS_STAT_CHAINS = Object.freeze({
  figures: { fields: ['Max_Figures'], read: r => r.Max_Figures, base: row => row.Figures },
  melee: { fields: ['melee'], read: r => r.melee, base: row => row.Melee },
  sharedAttack: { fields: ['ranged'], read: r => r.ranged, base: row => row.Ranged,
    // The view publishes no shared attack for a record without a ranged type, so it has no chain.
    shown: bu => bu.ranged_type !== RAT_NONE },
  defense: { fields: ['defense'], read: r => r.defense, base: row => row.Defense },
  resistance: { fields: ['resist'], read: r => r.resist, base: row => row.Resist },
  hits: { fields: ['hits'], read: r => r.hits, base: row => row.Hits },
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

function dosStatChain(log, bu, row, spec) {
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
  for (const entry of writes) {
    if (entry.index !== undefined) {
      throw new Error(`dosStatChain: ${entry.family}.${entry.field} is an array field.`);
    }
    held[entry.field] = entry.after;
    const value = spec.read(held);
    if (value === running) continue;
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
    entries, result };
}

// Every displayed stat's chain for one battle record, or none when the click ran untraced.
function dosStatChains(run, bu, row) {
  if (!run.traced) return {};
  const chains = {};
  for (const [key, spec] of Object.entries(DOS_STAT_CHAINS)) {
    if (spec.shown && !spec.shown(bu)) continue;
    chains[key] = dosStatChain(run.log, bu, row, spec);
  }
  return chains;
}

// --- The attack calls of the click ---
//
// The calls `BU_AttackTarget` (`combat.c`:4221) makes for this click, each ported up to its rolls
// (`BU_ProcessAttack`, `dos_attack.js`), and the Cause Fear checks it makes. Which calls it makes
// depends on the joint state only through their figure counts, which combat resolution supplies
// per cell; the calls themselves are the ones listed here:
//   - a ranged click: the attacker's `am_Ranged` call (131:0x9932C);
//   - a melee click: the attacker's `am_ThrownOrBreath` call when its `ranged_type` is Thrown or
//     above (131:0x994A0..0x994C5); the defender's `am_ThrownOrBreath` counterattack when it is
//     not asleep and its `ranged_type` is a gaze (131:0x99574..0x9962A); the attacker's melee
//     (131:0x99934, and 131:0x99715 for First Strike); the defender's melee counterattack
//     (131:0x9981F); and `BU_CauseFear` in both directions (131:0x996CA, 0x997FB, 0x998D6).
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

// One `BU_ProcessAttack` call, with its chains when `trace`: the defense chain on the call, and
// each roll's resistance chain on the roll. The rolls are listed in the order the routine makes
// their resistance queries: the gaze kills, the rider blocks, then Poison.
function dosAttackCall(g, trace, attacker, defender, attack_mode, counterattack) {
  const { value: call, values } = portCollectValues(trace, () => BU_ProcessAttack(g, attacker,
    g.BATTLE_UNIT[attacker].Cur_Figures, defender, attack_mode, counterattack, DOS_CLICK_SPFX));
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

// Both published views at the click: each side's records and the attack calls it makes.
function dosCombatUnitViews(run) {
  const { g, click } = run;
  const trace = run.traced;
  const A = DOS_CLICK_BATTLE_UNIT.a;
  const B = DOS_CLICK_BATTLE_UNIT.b;
  const calls = { a: {}, b: {} };
  const fear = { a: null, b: null };
  if (click.ranged) {
    calls.a.ranged = dosAttackCall(g, trace, A, B, am_Ranged, BU_PA_OWN_ATTACK);
  } else {
    if (g.BATTLE_UNIT[A].ranged_type >= RAT_THROWN) {
      calls.a.shared = dosAttackCall(g, trace, A, B, am_ThrownOrBreath, BU_PA_OWN_ATTACK);
    }
    if (!(g.BATTLE_UNIT[B].Combat_Effects & BUE_BLACK_SLEEP)
        && g.BATTLE_UNIT[B].ranged_type >= RAT_STONING_GAZE) {
      calls.b.shared = dosAttackCall(g, trace, B, A, am_ThrownOrBreath, BU_PA_COUNTERATTACK);
    }
    calls.a.melee = dosAttackCall(g, trace, A, B, am_Melee, BU_PA_OWN_ATTACK);
    calls.b.melee = dosAttackCall(g, trace, B, A, am_Melee, BU_PA_COUNTERATTACK);
    fear.a = dosFearCheck(g, trace, A, B);
    fear.b = dosFearCheck(g, trace, B, A);
  }
  const view = side => {
    const idx = DOS_CLICK_BATTLE_UNIT[side];
    const bu = g.BATTLE_UNIT[idx];
    const unit = g._UNITS[bu.unit_idx];
    const row = g.unit_types[unit.type];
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
      unittype: unit.type < dosShippedUnitTypeRows(g.version).length ? unit.type : null,
      dmg: damage,
      totalDamage: damage,
      irrecoverableDamage: bu.damage[DMG_IRREVERSIBLE] & 0xFF,
      undeadDamage: bu.damage[DMG_UNDEATH] & 0xFF,
      baseBonusHp: 0,
      // What combat resolution reads of the engine for this side: the attack calls it makes and
      // the tests `BU_AttackTarget` itself makes on the records (`combat.c`:4221).
      dos: {
        calls: calls[side],
        fear: fear[side],
        firstStrike: !!(bu.attack_attributes & ATT_FIRST_STRIKE),        // 131:0x9968E
        negateFirstStrike: !!(bu.Abilities & UA_NEGATE_FIRST_STRIKE),    // 131:0x996A9
        haste: !!(bu.Combat_Effects & BUE_HASTE),                        // 131:0x99364, 0x99862
        blackSleep: !!(bu.Combat_Effects & BUE_BLACK_SLEEP),             // 131:0x9975E
        // `BU_AttackTarget`'s ranged refusal: 1.31 tests the attacker's `ranged` (131:0x99316).
        rangedRefused: bu.ranged <= 0,
        invisible: !!((dosMergedEnchantments(g, bu) & UE_INVISIBILITY)
          || (bu.Abilities & UA_INVISIBILITY)),
        illusionImmune: !!(bu.Attribs_1 & USA_IMMUNITY_ILLUSION),
      },
      modifierTraces: dosStatChains(run, bu, row),
    };
  };
  return { a: view('a'), b: view('b') };
}

// The damage each side's battle record holds at the click.
function dosClickDamage(run) {
  return {
    a: dosBattleDamage(run.g.BATTLE_UNIT[DOS_CLICK_BATTLE_UNIT.a]),
    b: dosBattleDamage(run.g.BATTLE_UNIT[DOS_CLICK_BATTLE_UNIT.b]),
  };
}

// The click from card states to both published views: `{ supported: false, unsupported }` or
// `{ supported: true, a, b, run }`. Every version enters here; a version with no support table
// is unsupported whole (`dosTranslateClick`).
//
// The card states the damage at the click, and the engine's preparation passes can heal before
// it (a regenerating unit, `Battle_Unit_Heal` at 131:0x6CB4D). So the combat is run from a
// pre-combat damage, and a side whose record reaches the click holding less than its card states
// is run again from that much more, until the engine's own passes leave each record at the
// card's value. A side the passes do not heal is run once, from the card's value.
const DOS_PRE_COMBAT_DAMAGE_RUNS = 8;
function portResolveCards(stateA, stateB, globals, options = {}) {
  let preCombat = {};
  for (let attempt = 0; attempt < DOS_PRE_COMBAT_DAMAGE_RUNS; attempt++) {
    const translation = dosTranslateClick(stateA, stateB, globals, preCombat);
    if (!translation.supported) return translation;
    const run = dosRunClick(translation, options);
    const at = dosClickDamage(run);
    const wanted = translation.clickDamage;
    if (at.a === wanted.a && at.b === wanted.b) {
      // A unit loads with `Max_Figures - Damage / hits` figures (131:0x8ECD4); one that would
      // load with none has no `_UNITS` row to be loaded from.
      const reasons = [];
      for (const side of ['a', 'b']) {
        const bu = run.g.BATTLE_UNIT[DOS_CLICK_BATTLE_UNIT[side]];
        const before = preCombat[side] === undefined ? wanted[side] : preCombat[side];
        if (Math.trunc(before / bu.hits) >= bu.Max_Figures) {
          reasons.push(`${side === 'a' ? 'Attacker' : 'Defender'}: Damage Taken ${wanted[side]} `
            + (before === wanted[side] ? 'leaves no figure standing'
              : `at the click needs ${before} before the combat, which leaves no figure standing `
                + 'when the combat loads'));
        }
      }
      if (reasons.length) return { supported: false, unsupported: reasons };
      return { supported: true, run, ...dosCombatUnitViews(run) };
    }
    preCombat = { ...preCombat };
    for (const side of ['a', 'b']) {
      const from = preCombat[side] === undefined ? wanted[side] : preCombat[side];
      if (at[side] > wanted[side]) {
        throw new Error(`portResolveCards: side ${side} reaches the click holding ${at[side]} `
          + `damage from ${from} before the combat, more than the ${wanted[side]} its card `
          + 'states.');
      }
      preCombat[side] = from + (wanted[side] - at[side]);
    }
  }
  throw new Error(`portResolveCards: no pre-combat damage within ${DOS_PRE_COMBAT_DAMAGE_RUNS} `
    + 'runs leaves the records at the damage the cards state.');
}
