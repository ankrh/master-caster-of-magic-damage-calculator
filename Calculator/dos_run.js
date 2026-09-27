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
  return { g, click, log };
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

// The published view of one side at the click.
function dosCombatUnitView(run, side, translation) {
  const { g, click } = run;
  const idx = DOS_CLICK_BATTLE_UNIT[side];
  const bu = g.BATTLE_UNIT[idx];
  const unit = g._UNITS[bu.unit_idx];
  const row = g.unit_types[unit.type];
  const rangedType = dosRangedTypeToken(bu.ranged_type);
  const conventional = rangedType !== 'none' && bu.ranged > 0;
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
  return {
    figs: bu.Max_Figures,
    atk: bu.melee,
    rtb: conventional ? bu.ranged : 0,
    def: bu.defense,
    displayDef: bu.defense,
    res: bu.resist,
    hp: bu.hits,
    baseAtk: row.Melee, baseRtb: row.Ranged, baseDef: row.Defense, baseRes: row.Resist,
    baseHP: row.Hits,
    effectiveGazeRanged: 0, effectiveDoomGaze: 0, baseGazeRanged: 0, baseDoomGaze: 0,
    rtbDistPenalty: -10 * distancePenalty,
    // 30% plus 10% per stored increment: `CMB_AttackRoll` succeeds on a d10 of at least
    // 8 - to_hit (`combat.c` 131:0x98F84), `CMB_DefenseRoll` blocks on one of at least
    // 8 - to_block (131:0x98FB5..0x98FBA).
    toHitMelee: (30 + 10 * (bu.tohit + bu.melee_tohit)) / 100,
    toHitRtb: (30 + 10 * (bu.tohit + bu.ranged_tohit - distancePenalty)) / 100,
    toHitImmolation: 0.3,
    toBlock: Math.max(0, Math.min(1, (30 + 10 * bu.toblock) / 100)),
    weapon: DOS_WEAPON_TOKENS[unit.mutations & UM_WEAPON_QUALITY_MASK],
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
    rangedType,
    thrownType: 'none',
    cityWallBonus: 0,
    abilities: {
      baseRace: DOS_RACE_NAMES[row.race],
      baseFantastic: !!(row.Abilities & UA_FANTASTIC),
      liveRace: DOS_RACE_NAMES[bu.race],
      liveFantastic: fantastic,
      unitType,
    },
    dosRiderRecord: {
      attack_attributes: bu.attack_attributes,
      Spec_Att_Attrib: bu.Spec_Att_Attrib,
      Poison_Strength: bu.Poison_Strength,
    },
    marionette: null,
    modifierTraces: {},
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
