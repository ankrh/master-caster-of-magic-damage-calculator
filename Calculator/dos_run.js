// --- One click through the DOS engine port ---
//
// `dosRunClick` runs the combat from its entry to the click on a translation
// (`dos_translate.js`): the combat routine's entry, its loader, both preparation passes and the
// non-input side's turn, as F399 schedules them for this click. The attacker's side is player 0
// and the human (`g_BD8C`), which is F399's case A: the defender's side gets a non-input turn
// between the passes and the click is the attacker's first action. The records as they stand
// then are the click's state.
//
// `dosCombatUnitView` is the published view `resolveCombat` reads until its readers read the
// records (TASKS F408): the old result shape, every value in it taken from the records.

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

// The legacy compact unit-type token off the battle record: `race` and the Fantastic bit, as
// the combat readers still ask for them. A race byte of 15 and above is a realm
// (`RACE_FIRST_FANTASTIC`); a Fantastic unit of a mundane race reads as Arcane.
function dosUnitTypeToken(bu) {
  const realm = { 15: 'arcane', 16: 'nature', 17: 'sorcery', 18: 'chaos', 19: 'life',
    20: 'death', 21: 'unaligned' }[bu.race];
  if (!(bu.Abilities & UA_FANTASTIC)) return realm ? `normal_${realm}` : 'normal';
  return `fantastic_${realm || 'arcane'}`;
}

const DOS_WEAPON_TOKENS = Object.freeze(['normal', 'magic', 'mithril', 'adamantium']);
const DOS_RACE_NAMES = Object.freeze(Object.fromEntries(
  Object.entries(DOS_RACE_BYTES).map(([name, byte]) => [byte, name])));

// The ability keys the combat readers ask, each read off the battle record's bit: the record's
// `Attribs_1`, `Attribs_2`, `Abilities` and `attack_attributes` as the load and the passes left
// them, which is where the attack routines read them (`combat.c`, `BU_ProcessAttack` and its
// helpers). The touch riders' magnitudes travel in `dosRiderRecord` instead.
const DOS_PUBLISHED_ABILITY_BITS = Object.freeze({
  fireImmunity: ['Attribs_1', USA_IMMUNITY_FIRE],
  stoningImmunity: ['Attribs_1', USA_IMMUNITY_STONING],
  missileImmunity: ['Attribs_1', USA_IMMUNITY_MISSILES],
  illusionImmunity: ['Attribs_1', USA_IMMUNITY_ILLUSION],
  coldImmunity: ['Attribs_1', USA_IMMUNITY_COLD],
  magicImmunity: ['Attribs_1', USA_IMMUNITY_MAGIC],
  deathImmunity: ['Attribs_1', USA_IMMUNITY_DEATH],
  poisonImmunity: ['Attribs_1', USA_IMMUNITY_POISON],
  weaponImmunity: ['Attribs_1', USA_IMMUNITY_WEAPON],
  lucky: ['Attribs_1', USA_LUCKY],
  immolation: ['Attribs_2', USA2_IMMOLATION],
  fear: ['Attribs_2', USA2_CAUSE_FEAR],
  largeShield: ['Abilities', UA_LARGE_SHIELD],
  createUndead: ['Abilities', UA_CREATE_UNDEAD],
  longRange: ['Abilities', UA_LONG_RANGE],
  nonCorporeal: ['Abilities', UA_NONCORPOREAL],
  negateFirstStrike: ['Abilities', UA_NEGATE_FIRST_STRIKE],
  armorPiercing: ['attack_attributes', ATT_ARMOR_PIERCING],
  firstStrike: ['attack_attributes', ATT_FIRST_STRIKE],
  doom: ['attack_attributes', ATT_DOOM_DAMAGE],
  illusion: ['attack_attributes', ATT_ILLUSIONARY],
});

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

// The published view of one side at the click.
function dosCombatUnitView(run, side, translation) {
  const { g, click } = run;
  const idx = DOS_CLICK_BATTLE_UNIT[side];
  const bu = g.BATTLE_UNIT[idx];
  const unit = g._UNITS[bu.unit_idx];
  const row = g.unit_types[unit.type];
  const slotToken = dosRangedTypeToken(bu.ranged_type);
  const cls = RAT_CLASS(bu.ranged_type);
  const conventional = bu.ranged_type !== RAT_NONE && cls >= RAT_CLASS_BOULDER
    && cls <= RAT_CLASS_MAGIC;
  const thrownOrBreath = bu.ranged_type >= RAT_THROWN && bu.ranged_type <= RAT_LIGHTNING_BREATH;
  // The shared slot's strength: a Stoning or Death Gaze rolls it as the gaze's conventional
  // component, and type 104 delivers it as Doom damage (`combat.c` 131:0x9A1E6 -> 0x9A204).
  const gazeRanged = bu.ranged_type === RAT_STONING_GAZE || bu.ranged_type === RAT_DEATH_GAZE;
  const doomGaze = bu.ranged_type === RAT_MULTIPLE_GAZE;
  // The distance penalty of `BU_ProcessAttack`'s ranged channel, which 1.31 applies only on a
  // ranged attack by a unit whose type is conventional and not magic: `Range_To_Battle_Unit /
  // MOM_RANGED_DISTANCE_DIVISOR`, one step at most with Long Range (`combat.c` 131:0x99B97..
  // 0x99BDC). The combat readers take it folded into the published chance.
  let distancePenalty = 0;
  if (side === click.attacker && click.ranged
      && Battle_Unit_Has_Ranged_Attack(g, idx) !== 0
      && RAT_CLASS(bu.ranged_type) !== RAT_CLASS_MAGIC) {
    distancePenalty = Math.trunc(Range_To_Battle_Unit(g, DOS_CLICK_BATTLE_UNIT.a,
      DOS_CLICK_BATTLE_UNIT.b) / MOM_RANGED_DISTANCE_DIVISOR);
    if ((bu.Abilities & UA_LONG_RANGE) && distancePenalty > 0) {
      distancePenalty = LONG_RANGE_DISTANCE_PENALTY;
    }
  }
  const fantastic = !!(bu.Abilities & UA_FANTASTIC);
  const templateId = unit.type < dosShippedUnitTypeRows(g.version).length ? unit.type : null;
  const unitType = dosUnitTypeToken(bu);
  const damage = unit.Damage;
  const abilities = {
    baseRace: DOS_RACE_NAMES[row.race],
    baseFantastic: !!(row.Abilities & UA_FANTASTIC),
    liveRace: DOS_RACE_NAMES[bu.race],
    liveFantastic: fantastic,
    unitType,
  };
  for (const [key, [field, bit]] of Object.entries(DOS_PUBLISHED_ABILITY_BITS)) {
    if (bu[field] & bit) abilities[key] = true;
  }
  // Invisibility: the merged enchantments' bit or the type's (`combat.c` 131:0x99C89..0x99CAD).
  const enchantments = (unit.enchantments | bu.item_enchantments | bu.enchantments) >>> 0;
  if ((enchantments & UE_INVISIBILITY) || (bu.Abilities & UA_INVISIBILITY)) {
    abilities.invisibility = true;
  }
  if (unit.mutations & UM_UNDEAD) abilities.undead = true;
  // The gazes select their kill loops by type and read their modifier off the shared byte.
  Object.assign(abilities, dosGazeAbilityValues(slotToken, bu.Spec_Att_Attrib));
  if (doomGaze) abilities.doomGaze = bu.ranged;
  // `Weapon_Plus1` is the attack's magic-weapon test (`Battle_Unit_Attack_Immunities`, `combat.c`
  // 131:0x99249, 0x99266): a weapon quality above normal, and every other grant, set it.
  const quality = unit.mutations & UM_WEAPON_QUALITY_MASK;
  const weapon = bu.Weapon_Plus1 === 0 ? 'normal' : (quality > 0 ? DOS_WEAPON_TOKENS[quality] : 'magic');
  return {
    figs: bu.Max_Figures,
    atk: bu.melee,
    rtb: bu.ranged_type === RAT_NONE ? 0 : bu.ranged,
    def: bu.defense,
    displayDef: bu.defense,
    res: bu.resist,
    hp: bu.hits,
    baseAtk: row.Melee, baseRtb: row.Ranged, baseDef: row.Defense, baseRes: row.Resist,
    baseHP: row.Hits,
    effectiveGazeRanged: gazeRanged ? bu.ranged : 0,
    effectiveDoomGaze: doomGaze ? bu.ranged : 0,
    baseGazeRanged: gazeRanged ? row.Ranged : 0,
    baseDoomGaze: doomGaze ? row.Ranged : 0,
    rtbDistPenalty: -10 * distancePenalty,
    // 30% plus 10% per stored increment: `CMB_AttackRoll` succeeds on a d10 of at least
    // 8 - to_hit (`combat.c` 131:0x98F84), `CMB_DefenseRoll` blocks on one of at least
    // 8 - to_block (131:0x98FB5..0x98FBA).
    toHitMelee: (30 + 10 * (bu.tohit + bu.melee_tohit)) / 100,
    toHitRtb: (30 + 10 * (bu.tohit + bu.ranged_tohit - distancePenalty)) / 100,
    toHitImmolation: 0.3,
    toBlock: Math.max(0, Math.min(1, (30 + 10 * bu.toblock) / 100)),
    weapon,
    unitType,
    isHero: false,
    generic: false,
    encMagic: false,
    encMagicIndependentOfMaterial: false,
    baseDeathImmunity: !!(row.Attribs_1 & USA_IMMUNITY_DEATH),
    unittype: templateId,
    herotype: null,
    dmg: damage,
    totalDamage: damage,
    irrecoverableDamage: 0,
    undeadDamage: 0,
    baseBonusHp: 0,
    noHealing: false,
    raceNoHeal: false,
    rangedType: conventional ? slotToken : 'none',
    thrownType: thrownOrBreath ? slotToken : 'none',
    cityWallBonus: 0,
    abilities,
    dosRiderRecord: {
      attack_attributes: bu.attack_attributes,
      Spec_Att_Attrib: bu.Spec_Att_Attrib,
      Poison_Strength: bu.Poison_Strength,
    },
    marionette: null,
    modifierTraces: dosStatChains(run, bu, row),
  };
}

// The click from card states to both published views: `{ supported: false, unsupported }` or
// `{ supported: true, a, b, run }`. Every version enters here; a version with no support table
// is unsupported whole (`dosTranslateClick`).
function portResolveCards(stateA, stateB, globals, options = {}) {
  const translation = dosTranslateClick(stateA, stateB, globals);
  if (!translation.supported) return translation;
  const run = dosRunClick(translation, options);
  return {
    supported: true,
    run,
    a: dosCombatUnitView(run, 'a', translation),
    b: dosCombatUnitView(run, 'b', translation),
  };
}
