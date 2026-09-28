// Resolution-time steps: the attack-specific sequences, the modern Weapon Immunity
// attack-to-weapon mapping, and the MoM 1.31 attack calls the engine port publishes in their
// place (`BU_ProcessAttack`, `Calculator/dos_attack.js`).

'use strict';

const {
  assert, assertEqual, assertClose, assertCloseToPrecision, assertDeepEqual, assertIs,
  evalInContext, portCard131, portClick131, portGlobals131, publishedUnit,
} = require('./assertions');

function runResolutionStepChecks(ctx) {
  const defenseTarget = {
    def: 4,
    unitType: 'normal',
    abilities: {
      largeShield: true,
      resistElements: true,
      bless: true,
      missileImmunity: true,
      weaponImmunity: true,
    },
  };
  const defenseTrace = [];
  const effectiveDef = ctx.effectiveDefense(defenseTarget, 'com2_1.05.11', {
    isRanged: true,
    elementalEligible: true,
    spellId: 99,
    spellRealm: 'chaos',
    magicImmunityEligible: true,
    armorPiercing: true,
    isMissile: true,
    weaponImmunityEligible: true,
  }, defenseTrace);
  // (4 base + 3 shield + 4 Resist Elements + 5 Bless) / 2 = 8;
  // Missile Immunity replaces that with 100, then Weapon Immunity adds 8.
  assertEqual(effectiveDef, 108,
    'EffectiveDefense preserves assignment-before-final-Weapon-Immunity ordering');
  assertEqual(defenseTrace.map(entry => entry.id).join(','),
    [
      'effectiveDefense:base',
      'effectiveDefense:largeShield',
      'effectiveDefense:resistElements',
      'effectiveDefense:bless',
      'effectiveDefense:armorPiercing',
      'effectiveDefense:immunities',
      'effectiveDefense:weaponImmunity',
    ].join(','),
    'EffectiveDefense trace follows the decoded execution order');
  assert(!Object.prototype.hasOwnProperty.call(defenseTarget, 'effectiveDefense'),
    'EffectiveDefense runs on a discarded scratch copy');

  const cityWallTarget = publishedUnit({ def: 9, cityWallBonus: 3 });
  assertEqual(ctx.effectiveDefense(cityWallTarget, 'com2_1.05.11', {
    extraDefense: cityWallTarget.cityWallBonus,
    armorPiercing: true,
  }), 6,
  'City Walls enters EffectiveDefense before Armor Piercing: floor((9 + 3) / 2)');

  const dosWallTarget = {
    def: 9, cityWallBonus: 3, unitType: 'normal', abilities: {},
  };
  const dosOutsideArmorPiercing = {
    cityWallBonus: 0, weapon: 'normal', unitType: 'normal', generic: false,
    rangedType: 'none', thrownType: 'none', abilities: { armorPiercing: true },
  };
  const dosOutsideIllusion = {
    ...dosOutsideArmorPiercing,
    abilities: { illusion: true },
  };
  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    const armorPiercingWall = ctx.computeDefenseProfile(
      dosWallTarget, dosOutsideArmorPiercing, version);
    assertEqual(armorPiercingWall.vsMelee, 7,
      `${version}: DOS City Walls adds after Armor Piercing: trunc(9 / 2) + 3`);
    assertEqual(armorPiercingWall.vsImmolation, 9,
      `${version}: DOS City Walls does not enter Immolation or Wall of Fire spell defense`);
    const illusionWall = ctx.computeDefenseProfile(
      dosWallTarget, dosOutsideIllusion, version);
    assertEqual(illusionWall.vsMelee, 3,
      `${version}: DOS City Walls adds after Illusion zeroes defense-special output`);
    assertEqual(illusionWall.vsImmolation, 9,
      `${version}: DOS spell defense remains independent of Illusion and City Walls`);
  }

  assertEqual(ctx.effectiveDefense({
    def: 4,
    unitType: 'normal',
    abilities: {},
  }, 'com2_1.05.11', {}), 4,
  'Modern EffectiveDefense copies the finished Defense');

  const illusionDef = ctx.effectiveDefense({
    def: 9,
    unitType: 'normal',
    abilities: { missileImmunity: true, weaponImmunity: true },
  }, 'com2_1.05.11', {
    illusion: true,
    isRanged: true,
    isMissile: true,
    weaponImmunityEligible: true,
  });
  assertEqual(illusionDef, 0,
    'Illusion halts EffectiveDefense before later immunities and bonuses');

  const resistanceTarget = {
    res: 3,
    unitType: 'hero',
    abilities: {
      charmed: true,
      magicImmunity: true,
      bless: true,
      resistMagic: true,
    },
  };
  const resistanceTrace = [];
  const effectiveRes = ctx.effectiveResistance(
    resistanceTarget, 'com2_1.05.11', 'death', true, resistanceTrace);
  assertEqual(effectiveRes, 110,
    'Charmed/Magic Immunity assignments precede Bless and Resist Magic additions');
  assertEqual(resistanceTrace.map(entry => entry.id).join(','),
    [
      'effectiveResistance:base',
      'effectiveResistance:charmed',
      'effectiveResistance:bless',
      'effectiveResistance:resistMagic',
    ].join(','),
    'EffectiveResistance trace follows the decoded execution order');
  assertEqual(resistanceTarget.res, 3,
    'EffectiveResistance does not write back to displayed Resistance');
  assertEqual(ctx.effectiveResistance(resistanceTarget, 'com2_1.05.11', null), 100,
    'Charmed applies to realm-less resistance rolls such as Poison');
  assertEqual(ctx.effectiveResistance(resistanceTarget, 'com2_1.05.11', null, false), 3,
    'Charmed is inert when GetEffectiveResistance is not serving a roll');

  const dosPoisonRes = ctx.resistanceQueries('touch',
    { res: 0, unitType: 'hero', abilities: { charmed: true } },
    'mom_cp_1.60.00', { poison: 1 }, true).poisonRes;
  assertEqual(dosPoisonRes, 30,
    'DOS Charmed adds 30 Resistance to realm-less rolls for heroes');

  const bothElemental = {
    res: 0,
    unitType: 'normal',
    abilities: { elementalArmor: true, resistElements: true },
  };
  for (const version of ['mom_cp_1.60.00']) {
    const stoningRes = ctx.resistanceQueries('touch', bothElemental, version,
      { stoningTouch: 0 }, true).stoningTouchRes;
    assertEqual(stoningRes, 10,
      `${version}: Elemental Armor supersedes Resist Elements on the resistance path`);
  }
  const comStoningRes = ctx.resistanceQueries('touch', bothElemental, 'com_6.08',
    { stoningTouch: 0 }, true).stoningTouchRes;
  assertEqual(comStoningRes, 4,
    'CoM 1 resistance ignores Elemental Armor and retains Resist Elements +4');

  const elementalDefenseTarget = {
    def: 4,
    unitType: 'normal',
    abilities: { elementalArmor: true, resistElements: true },
  };
  const natureRangedAttacker = {
    unitType: 'normal',
    weapon: 'normal',
    rangedType: 'magic_n',
    thrownType: 'none',
    abilities: {},
  };
  for (const version of ['mom_cp_1.60.00']) {
    assertEqual(ctx.computeDefenseProfile(
      elementalDefenseTarget, natureRangedAttacker, version).vsRanged, 14,
    `${version}: Elemental Armor supersedes Resist Elements on the defense path`);
  }
  assertEqual(ctx.computeDefenseProfile(
    elementalDefenseTarget, natureRangedAttacker, 'com_6.08').vsRanged, 20,
  'CoM 1 independently stacks Elemental Armor +12 and Resist Elements +4 on defense');

  // Both-marked card fixtures become expressible when F251.2 replaces the exclusive select.
  // These trace claims belong here: the fixture moments cannot identify individual writes.
  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    const resistanceTrace = [];
    ctx.dosEffectiveResistance(bothElemental, version, 'nature', resistanceTrace);
    assertEqual(resistanceTrace.filter(row => /:(elementalArmor|resistElements)$/.test(row.id))
      .map(row => row.id).join(','), version === 'com_6.08'
      ? 'dosEffectiveResistance:resistElements' : 'dosEffectiveResistance:elementalArmor',
    `${version}: elemental resistance traces only the engine write that runs`);
    const defenseTrace = [];
    ctx.dosEffectiveDefense(elementalDefenseTarget, version, { elementalEligible: true }, defenseTrace);
    assertEqual(defenseTrace.filter(row => /:(elementalArmor|resistElements)$/.test(row.id))
      .map(row => row.id).join(','), version === 'com_6.08'
      ? 'dosEffectiveDefense:elementalArmor,dosEffectiveDefense:resistElements'
      : 'dosEffectiveDefense:elementalArmor',
    `${version}: elemental defense traces writes in engine order`);
  }

  // Battle_Unit_Defense_Special carries one `defense_special` marker that the later immunity
  // steps cash in, so which marker a build writes last decides the result. CP 1.60 and CoM 1
  // write the Weapon Immunity marker first (160:0x9A66B then 0x9A68C), and the blanket value
  // survives. MoM 1.31, which writes them the other way round, is the ported routine's, below.
  const missileAttacker = {
    unitType: 'normal', weapon: 'normal', generic: false,
    rangedType: 'missile', thrownType: 'none', abilities: {},
  };
  const bothImmunities = {
    def: 4, unitType: 'normal', abilities: { missileImmunity: true, weaponImmunity: true },
  };
  const missileImmuneOnly = { def: 4, unitType: 'normal', abilities: { missileImmunity: true } };
  const markerCases = [
    ['mom_cp_1.60.00', 50, 50],
    ['com_6.08', 100, 100],
  ];
  for (const [version, both, missileOnly] of markerCases) {
    assertEqual(ctx.computeDefenseProfile(bothImmunities, missileAttacker, version).vsRanged,
      both, `${version}: Weapon and Missile Immunity resolve in the order that build writes them`);
    assertEqual(ctx.computeDefenseProfile(missileImmuneOnly, missileAttacker, version).vsRanged,
      missileOnly, `${version}: Missile Immunity alone reaches the defense-special value`);
  }

  // The mask admits the Weapon bit for Thrown where `ranged_type == RAT_THROWN` is tested
  // (160:0x99235); MoM 1.31's second `/ 10` comparison is the ported routine's, below.
  const thrownAttacker = {
    unitType: 'normal', weapon: 'normal', generic: false,
    rangedType: 'none', thrownType: 'thrown', abilities: {},
  };
  const weaponImmuneOnly = { def: 4, unitType: 'normal', abilities: { weaponImmunity: true } };
  for (const [version, expected] of [['mom_cp_1.60.00', 10], ['com_6.08', 12]]) {
    assertEqual(ctx.computeDefenseProfile(weaponImmuneOnly, thrownAttacker, version).vsThrown,
      expected, `${version}: Thrown reaches Weapon Immunity only where the mask admits it`);
  }

  // Combat_Effective_Resistance adds where GetEffectiveResistance assigns, so a DOS unit
  // accumulates every applicable bonus and can finish above the 100 the modern ceiling sets.
  const dosCharmedHero = {
    res: 70, isHero: true, unitType: 'hero',
    abilities: { charmed: true, resistMagic: true, bless: true },
  };
  const dosResistanceTrace = [];
  assertEqual(ctx.dosEffectiveResistance(dosCharmedHero, 'mom_cp_1.60.00', 'death',
    dosResistanceTrace), 108,
  'DOS Charmed adds 30 rather than assigning, so Bless and Resist Magic stack past 100');
  assertEqual(ctx.dosEffectiveResistance(dosCharmedHero, 'com_6.08', 'death'), 110,
    "CoM 1 raises only Bless's contribution, leaving the additive shape intact");
  assertEqual(ctx.dosEffectiveResistance(dosCharmedHero, 'mom_cp_1.60.00', null), 100,
    'A realm-less DOS roll takes Charmed alone: every other bonus is realm-gated');
  assert(dosResistanceTrace.length > 0,
    'Combat_Effective_Resistance emits an ordered trace, which the inline form could not');
  assert(!Object.prototype.hasOwnProperty.call(dosCharmedHero, 'effectiveResistance'),
    'Combat_Effective_Resistance runs on a discarded scratch copy');

  const dosDefenseScratchTarget = {
    def: 4, unitType: 'normal', abilities: { largeShield: true },
  };
  const dosDefenseTrace = [];
  assertEqual(ctx.dosEffectiveDefense(dosDefenseScratchTarget, 'mom_cp_1.60.00',
    { isRanged: true, armorPiercing: true }, dosDefenseTrace), 3,
  'Battle_Unit_Defense_Special halves the Large Shield bonus with the base: trunc((4 + 2) / 2)');
  assert(!Object.prototype.hasOwnProperty.call(dosDefenseScratchTarget, 'effectiveDefense')
    && !Object.prototype.hasOwnProperty.call(dosDefenseScratchTarget, 'defenseSpecial'),
  'Battle_Unit_Defense_Special runs on a discarded scratch copy');
  assert(dosDefenseTrace.length > 0,
    'Battle_Unit_Defense_Special emits an ordered trace, which the inline form could not');

  const paired = ctx.applyPairToHitModifiers(
    { toHitMelee: 0.5, toHitRtb: 0.5, abilities: {} },
    { toHitMelee: 0.5, toHitRtb: 0.5, abilities: { invisibility: true } },
    'mom_cp_1.60.00');
  assertClose(paired.a.toHitMelee, 0.4, 'CP 1.60 Invisibility costs the melee To Hit 10 points');
  assertClose(paired.a.toHitRtb, 0.4,
    'CP 1.60 Invisibility applies to the shared secondary-attack To-Hit channel');
  assertEqual(paired.aCanSeeB, false,
    'An attacker without Illusion Immunity cannot target an Invisible defender at range');

  runPortAttackCallChecks(ctx);
}

// MoM 1.31's attack calls, as the engine port publishes them (`dosCombatUnitViews`,
// `Calculator/dos_run.js`): the figures `BU_ProcessAttack` rolls with, from the ported routine.
function runPortAttackCallChecks(ctx) {
  const ranged = (aFields, bFields) => portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, ...aFields }, { hp: 4, ...bFields },
    { rangedCheck: true, rangedDist: '2' }).a.dos.calls.ranged;
  // 1.31 writes the blanket marker first (131:0x9A66E) and the Weapon Immunity one after it
  // (0x9A68C), so Weapon Immunity overwrites Missile Immunity and its floor of 10 stands.
  assertEqual(ranged({}, { def: 4, abilities: { missileImmunity: true, weaponImmunity: true } })
    .defense_special, 10, 'MoM 1.31: Weapon Immunity overwrites Missile Immunity');
  assertEqual(ranged({}, { def: 4, abilities: { missileImmunity: true } }).defense_special, 50,
    'MoM 1.31: Missile Immunity alone reaches the defense-special value');
  // Large Shield adds 2 before Armor Piercing halves, truncating (131:0x9A64F, 0x9A770).
  assertEqual(ranged({ abilities: { armorPiercing: true } },
    { def: 4, abilities: { largeShield: true } }).defense_special, 3,
  'MoM 1.31: Armor Piercing halves the Large Shield bonus with the base: trunc((4 + 2) / 2)');
  // The mask's second `/ 10` comparison is unsatisfiable, so Thrown never sets the Weapon bit
  // (131:0x99235).
  const thrown = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'thrown', rtb: 4 },
    { hp: 4, def: 4, abilities: { weaponImmunity: true } }).a.dos.calls.shared;
  assertEqual(thrown.defense_special, 4, 'MoM 1.31: Thrown does not reach Weapon Immunity');
  // The melee To Hit takes the defender's To Block (131:0x99C21..0x99C41) and Invisibility's
  // -1 (131:0x99CC4); the counterattack is the defender's own call.
  const melee = portClick131(ctx, { atk: 1, hp: 4 },
    { hp: 4, abilities: { lucky: true, invisibility: true } });
  assertEqual(melee.a.dos.calls.melee.to_hit, -2,
    'MoM 1.31: the defender\'s Lucky To Block and Invisibility each cost the melee To Hit 1');
  assertEqual(melee.b.dos.calls.melee.counterattack_flag, 1,
    'MoM 1.31: the defender\'s melee call is its counterattack');

  // `Battle_Unit_Attack` refuses a shot `Check_Attack_Ranged` does not report visible
  // (131:0x9ADD0) before any attack call, and the refusal names the test; the attacker's Illusion
  // Immunity lets the shot through (131:0x877AC).
  const unseen = portClick131(ctx, { atk: 1, hp: 4, rtbType: 'missile', rtb: 4 },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  assert(!unseen.a.dos.calls.ranged && unseen.a.dos.refusal
    && unseen.a.dos.refusal.test === 'Battle_Unit_Attack'
    && /Check_Attack_Ranged/.test(unseen.a.dos.refusal.message),
  'MoM 1.31: a shot at an invisible defender is refused on Check_Attack_Ranged, with no call');
  const refused = ctx.resolveCombat(unseen.a, unseen.b,
    { version: 'mom_1.31', isRanged: true, wallOfFire: false });
  assert(refused.refusal === unseen.a.dos.refusal
    && refused.totalDmgToA.length === 1 && refused.totalDmgToB.length === 1,
  'MoM 1.31: the refused click publishes its refusal and no damage to either side');
  const seeing = portClick131(ctx,
    { atk: 1, hp: 4, rtbType: 'missile', rtb: 4, abilities: { illusionImmunity: true } },
    { hp: 4, abilities: { invisibility: true } }, { rangedCheck: true, rangedDist: '2' });
  assert(seeing.a.dos.calls.ranged && !seeing.a.dos.refusal,
    'MoM 1.31: Illusion Immunity lets the attacker shoot an invisible defender');
  // At adjacency the engine chooses the exchange, and the view names the statement that did.
  const adjacent = portClick131(ctx, { atk: 6, hp: 4, rtbType: 'missile', rtb: 2 }, { hp: 4 },
    { rangedCheck: true, rangedDist: '1' });
  assert(!adjacent.a.dos.exchange.ranged && adjacent.a.dos.calls.melee
    && adjacent.a.dos.exchange.site === 'Battle_Unit_Attack@mom131:0x9AE55',
  'MoM 1.31: a ranged click at adjacency is the melee exchange Battle_Unit_Attack chooses');
}

function runModernWeaponImmunityMappingChecks(ctx) {
  const com2 = 'com2_1.05.11';
  const warlord = 'com2_warlord_1.5.12.9';
  // The attacker fields `computeCasterDefenseForAttack` reads: the published EncMagic pair, the
  // ranged and thrown types, and the global Armor Piercing flag.
  const attacker = fields => publishedUnit(fields);
  const encMagicMaterial = { encMagic: true, encMagicIndependentOfMaterial: false };
  const encMagicIndependent = { encMagic: true, encMagicIndependentOfMaterial: true };

  const wiTarget = publishedUnit({ def: 0, abilities: { weaponImmunity: true } });
  assertEqual(ctx.computeCasterDefenseForAttack(wiTarget, attacker({}), com2, 'melee'), 8,
    'Ordinary modern physical melee receives the CoM2 Weapon Immunity bonus');
  assertEqual(ctx.computeCasterDefenseForAttack(wiTarget, attacker(encMagicIndependent), warlord,
    'melee'), 0, 'Physical melee with EncMagic bypasses Weapon Immunity');
  assertEqual(ctx.computeCasterDefenseForAttack(wiTarget,
    attacker({ thrownType: 'thrown', ...encMagicMaterial }), com2, 'thrown'), 0,
  'EncMagic reaches Thrown');

  const magicRanged = attacker({ rtb: 2, rangedType: 'magic' });
  assertEqual(ctx.computeCasterDefenseForAttack(wiTarget, magicRanged, com2, 'ranged'), 0,
    'ApplyAttack magicranged independently bypasses Weapon Immunity, without EncMagic');

  const attackLocalMagicCases = [
    ['Magical ranged', attacker({ rtb: 2, rangedType: 'magic' }), 'ranged'],
    ['Magical lightning ranged', attacker({ rtb: 2, rangedType: 'magic_lightning' }), 'ranged'],
    ['Fire Breath', attacker({ thrownType: 'fire' }), 'thrown'],
    ['Lightning Breath', attacker({ thrownType: 'lightning' }), 'thrown'],
    ['Gaze', attacker({}), 'gaze'],
  ];
  for (const [label, unit, attackType] of attackLocalMagicCases) {
    assertEqual(ctx.computeCasterDefenseForAttack(wiTarget, unit, com2, attackType), 0,
      `${label} maps to ApplyAttack magicranged and bypasses Weapon Immunity`);
  }

  const attackLocalPhysicalCases = [
    ['physical missile ranged', attacker({ rtb: 2, rangedType: 'missile' }), 'ranged'],
    ['physical boulder ranged', attacker({ rtb: 2, rangedType: 'boulder' }), 'ranged'],
    ['Thrown', attacker({ thrownType: 'thrown' }), 'thrown'],
  ];
  for (const [label, unit, attackType] of attackLocalPhysicalCases) {
    assertEqual(ctx.computeCasterDefenseForAttack(wiTarget, unit, com2, attackType), 8,
      `${label} leaves ApplyAttack magicranged false and receives Weapon Immunity`);
  }

  // `islightning := aflags2.armorpiercing or (Units[au].rangedtype = 30)` on the ranged path
  // (`Combat.ApplyAttack.pas:230-231`), and its one consumer clears Armor Piercing against a
  // Lightning Resist defender (`Combat.ResolutionHelpers.pas:202-203`). Only the id-30 arm is
  // reachable in this calculator: `aflags2` there is `rangedflags`, written by the hero-item
  // `IPLightning` power alone (`Units.RecalculateUnits.pas:1306`), while every Armor Piercing the
  // calculator models is the global `attackflags` one — the roster's `ArmorPiercing=Yes` byte and
  // the script grants, all `AFArmorPiercing` with selector 1, "Global" (`Scripts.TXT:642-643`).
  // The expected numbers are the engine's: an unhalved 8 against a halved 4.
  const lightningResistTarget = publishedUnit({ def: 8, abilities: { lightningResist: true } });
  const plainTarget = publishedUnit({ def: 8 });
  const rosterLightningAttackers = [
    // CoM2 [33] Chaos Warrior (Warrax) and Warlord [301] Sky Lantern: `UNITS.INI` RangedType 30
    // with the roster's own Armor Piercing. Both rosters are read for the record, not restated.
    [com2, 'COM2_UNITS_DATA', 33],
    [warlord, 'WARLORD_UNITS_DATA', 301],
  ];
  for (const [version, dataName, templateId] of rosterLightningAttackers) {
    const record = evalInContext(ctx, dataName)[String(templateId)];
    assertEqual(record.ranged_type, 'Magic-lightning',
      `${dataName}[${templateId}] ${record.name} carries the id-30 projectile`);
    assert((record.abilities || []).includes('Armor Piercing'),
      `${dataName}[${templateId}] ${record.name} carries roster Armor Piercing`);
    const lightning = attacker({ rtb: record.ranged, rangedType: 'magic_lightning',
      abilities: { armorPiercing: true } });
    assertEqual(ctx.computeCasterDefenseForAttack(lightningResistTarget, lightning, version, 'ranged'), 8,
      `${record.name} id-30 ranged sets islightning, so Lightning Resist clears Armor Piercing`);
    assertEqual(ctx.computeCasterDefenseForAttack(plainTarget, lightning, version, 'ranged'), 4,
      `${record.name} id-30 ranged still halves a defender without Lightning Resist`);
    const magic = attacker({ rtb: record.ranged, rangedType: 'magic',
      abilities: { armorPiercing: true } });
    assertEqual(ctx.computeCasterDefenseForAttack(lightningResistTarget, magic, version, 'ranged'), 4,
      `${record.name} retyped to a plain magical projectile leaves islightning false, so Armor Piercing still halves`);
  }

  // King/Ruler of Underworld suppresses only the ApplyMagicWeapons material grant; an EncMagic
  // written independently of the weapon material survives it (`modernAttackIsMagic`).
  const rulerTarget = publishedUnit({ def: 0, abilities: { rulerOfUnderworld: true } });
  for (const [version, bonus] of [[com2, 8], [warlord, 10]]) {
    assertEqual(ctx.computeCasterDefenseForAttack(
      rulerTarget, attacker(encMagicMaterial), version, 'melee'), bonus,
    `${version}: enemy Ruler of Underworld suppresses a material-only EncMagic`);
    assertEqual(ctx.computeCasterDefenseForAttack(
      rulerTarget, attacker(encMagicIndependent), version, 'melee'), 0,
    `${version}: an EncMagic independent of weapon material survives Ruler of Underworld`);
  }
}

// --- F32 and F34: the modern defense-dice split, and Bless's Defense bonus reaching a spell and
// no unit attack ---

const F34_MODERN = ['com2_1.05.11', 'com2_warlord_1.5.12.9'];

// [F32-1..F32-5] The modern defense-dice split at an ordinary block probability: the first 15
// dice roll at the uncapped chance and the rest at the capped one. The corpus fixtures that reach
// the split roll their first 15 dice at 100%, so the ordinary case is asserted here.
function runDefenseSplitF32Checks(ctx) {
  // `buildToBlockContext` reads the defender's published To Block and the attacker's ranged and
  // thrown types.
  const makeUnit = (overrides = {}) => publishedUnit(overrides);
  const mean = dist => dist.reduce((sum, p, value) => sum + p * value, 0);

  for (const version of ['com2_1.05.11', 'com2_warlord_1.5.12.9']) {
    const attacker = makeUnit({ rtb: 20, rangedType: 'missile' });
    const defender = makeUnit({ def: 20, toBlock: 0.6 });
    const profile = ctx.buildToBlockContext(attacker, defender, 0, 0, version)
      .bToBlockVsARangedEW;

    // The profile the to-block context builds: 60% for the first 15 dice, 30% after.
    assertDeepEqual(profile, { chance: 0.6, capDice: 15, cappedChance: 0.3 },
      `${version}: the modern to-block profile splits after die 15`);
    // 15 x 0.6 + 5 x 0.3.
    assertCloseToPrecision(mean(ctx.defenseBlockPMF(20, profile)), 10.5, 12,
      `${version}: mean blocks over 20 dice at 60% then 30%`);
    // Exactly 15 dice never reach the cap, so the same profile means a flat 60% there.
    assertCloseToPrecision(mean(ctx.defenseBlockPMF(15, profile)), 9, 12,
      `${version}: mean blocks over 15 dice, none of them capped`);
    // And the distribution is the convolution of two independent binomials — an independent
    // statement of the rule, not a restatement of `defenseBlockPMF`'s own arithmetic.
    const independent = ctx.convolveDists(
      ctx.binomialPMF(15, 0.60), ctx.binomialPMF(5, 0.30), 20);
    const actual = ctx.defenseBlockPMF(20, profile);
    assertIs(actual.length, 21, `${version}: the 20-die block PMF has 21 outcomes`);
    for (let blocked = 0; blocked < actual.length; blocked += 1) {
      assertCloseToPrecision(actual[blocked], independent[blocked], 14,
        `${version}: block PMF at ${blocked} matches the independent convolution`);
    }
  }

  // The DOS control: one flat chance and no cap dice, so 20 dice at 60% mean 12 rather than 10.5.
  // Without it "10.5" could be read as arithmetic rather than as the modern engine's own rule.
  for (const version of ['mom_cp_1.60.00', 'com_6.08']) {
    const chance = ctx.buildToBlockContext(
      makeUnit(), makeUnit({ def: 20, toBlock: 0.6 }), 0, 0, version,
    ).bToBlockVsAMelee;
    assertIs(chance, 0.6, `${version}: the DOS block chance is a bare number, not a profile`);
    assertCloseToPrecision(mean(ctx.defenseBlockPMF(20, chance)), 12, 12,
      `${version}: mean blocks over 20 dice at a flat 60%`);
  }
}

function runBlessSpellOnlyF34Checks(ctx) {
  const target = blessed => ({
    def: 4,
    res: 0,
    unitType: 'normal',
    abilities: blessed ? { bless: true } : {},
    cityWallBonus: 0,
  });
  // One attacker per channel the engine can deal an attack on, because `spellid` is 0 for every
  // one of them and the bonus must reach none.
  const channels = {
    melee: { unitType: 'fantastic_chaos', rangedType: 'none', thrownType: 'none', abilities: {} },
    ranged: { unitType: 'fantastic_chaos', rangedType: 'magic', thrownType: 'none', abilities: {} },
    breath: { unitType: 'fantastic_chaos', rangedType: 'none', thrownType: 'fire', abilities: {} },
    gaze: {
      unitType: 'fantastic_death', rangedType: 'none', thrownType: 'none',
      abilities: { deathGaze: -2 },
    },
  };

  for (const version of F34_MODERN) {
    const defenseBonus = version.startsWith('com2_warlord') ? 7 : 5;

    // [F34-1..F34-4] no unit attack channel sees the Defense bonus
    for (const [name, attacker] of Object.entries(channels)) {
      const attackType = name === 'breath' ? 'thrown' : name;
      assertIs(
        ctx.computeCasterDefenseForAttack(target(true), attacker, version, attackType),
        ctx.computeCasterDefenseForAttack(target(false), attacker, version, attackType),
        `${version} ${name}: Bless does not change the defense against a unit attack`);
    }
    // [F34-5] The control the claim needs: a qualifying spell *does* get the bonus, so "does not
    // change" above is about the channel and not about Bless being inert on this target.
    assertIs(ctx.effectiveDefense(target(true), version, {
      spellId: 99, spellRealm: 'chaos', magicImmunityEligible: true,
    }), 4 + defenseBonus, `${version}: Bless applies against a chaos spell`);
    // [F34-6] and spell id 0 is not a spell - the term the corpus cannot reach.
    assertIs(ctx.effectiveDefense(target(true), version, {
      spellId: 0, spellRealm: 'chaos', magicImmunityEligible: true,
    }), 4, `${version}: Bless does not apply at spell id 0`);
    // [F34-7] The Death realm is the second admitted one; every fixture carrying the realm gate
    // exercises the Chaos arm.
    assertIs(ctx.effectiveDefense(target(true), version, {
      spellId: 1, spellRealm: 'death', magicImmunityEligible: true,
    }), 4 + defenseBonus, `${version}: Bless applies against a death spell too`);
    // [F34-8] and a realm neither arm admits still gets nothing.
    assertIs(ctx.effectiveDefense(target(true), version, {
      spellId: 1, spellRealm: 'life', magicImmunityEligible: true,
    }), 4, `${version}: Bless does not apply against a life spell`);
  }
}

// One entry point, so `--only defense-cap-bless-f32-f34` runs both halves.
function runDefenseCapBlessF32F34Checks(ctx) {
  runDefenseSplitF32Checks(ctx);
  runBlessSpellOnlyF34Checks(ctx);
}

// ---- F33: CoM2 and Warlord exempt heroes from physical ranged distance penalties ----
// The rule at its own function, on both physical ranged types. `distancePenalty`'s hero arm is
// CoM-plus, so this is its modern half.
const F33_MODERN = ['com2_1.05.11', 'com2_warlord_1.5.12.9'];

function runRangeLevelF33F56Checks(ctx) {
  for (const version of F33_MODERN) {
    assertIs(ctx.distancePenalty(8, 'missile', false, version, true), 0,
      `${version}: a hero takes no missile distance penalty`);
    assertIs(ctx.distancePenalty(8, 'missile', false, version, false), -22,
      `${version}: a non-hero takes the full missile distance penalty`);
    assertIs(ctx.distancePenalty(8, 'boulder', false, version, true), 0,
      `${version}: a hero takes no boulder distance penalty`);
    assertIs(ctx.distancePenalty(8, 'boulder', false, version, false), -22,
      `${version}: a non-hero takes the full boulder distance penalty`);
  }
}

module.exports = {
  runResolutionStepChecks, runModernWeaponImmunityMappingChecks,
  runDefenseCapBlessF32F34Checks, runRangeLevelF33F56Checks,
};
