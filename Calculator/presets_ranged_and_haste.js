// Numeric presets. Ranged distance penalties and their version differences, Warlord
// experience bonuses, the Warlord source-record placement for Stoning and Death Touch, and Haste.
definePresets({
  mom131Distance20Missile: {
    summary: 'A missile shot from 20 squares loses to-hit to six steps of distance penalty.',
    desc: 'MoM 1.31 missile at distance 20: a valid horizontal pair, six distance-penalty steps. Native expectations checked with tools/attack_compare.js.',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType: 'missile', rtb: 1, hp: 10 },
    b: { hp: 10 },
    rangedCheck: true, rangedDist: 20,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  mom131Distance21Missile: {
    summary: 'A missile shot from 21 squares loses to-hit to seven steps of distance penalty.',
    desc: 'MoM 1.31 missile at distance 21: a valid vertical pair, seven distance-penalty steps. Native expectations checked with tools/attack_compare.js.',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType: 'missile', rtb: 1, hp: 10 },
    b: { hp: 10 },
    rangedCheck: true, rangedDist: 21,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  mom131Distance21Magic: {
    summary: 'A magical ranged attack from 21 squares pays no distance penalty.',
    desc: 'MoM 1.31 magic at distance 21: the vertical pair admits the shot and magic pays no distance penalty. Native expectations checked with tools/attack_compare.js.',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType: 'magic_c', rtb: 1, hp: 10 },
    b: { hp: 10 },
    rangedCheck: true, rangedDist: 21,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  mom131Distance22Refused: {
    summary: 'No two battlefield squares are 22 apart, so the ranged attack cannot be made.',
    desc: 'MoM 1.31 distance 22 has no pair on the 21-column, 22-row grid: refuse the click before any damage. Range_To_Battle_Unit uses the greater coordinate difference (combat.c, 131:0x9B53F..0x9B585); grid bounds are 0..20 by 0..21 (F426, 131:0xDB876..0xDB890).',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType: 'magic_c', rtb: 1, hp: 10 },
    b: { hp: 10 },
    rangedCheck: true, rangedDist: 22,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  mom131Distance99Refused: {
    summary: 'No two battlefield squares are 99 apart, so the ranged attack cannot be made.',
    desc: 'MoM 1.31 offered distance 99 remains stated and returns a zero-damage geometry refusal: no native grid pair realizes it (combat.c, Range_To_Battle_Unit 131:0x9B53F..0x9B585; F426 grid bounds 131:0xDB876..0xDB890).',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType: 'magic_c', rtb: 1, hp: 10 },
    b: { hp: 10 },
    rangedCheck: true, rangedDist: 99,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  rangedMissileBasic: {
    version: 'mom_1.31',
    summary: 'A missile shot from 9 squares loses 30% to-hit to the distance penalty.',
    desc: 'Ranged Missile: 100% base to hit, range 9 → 70% effective (−30% penalty)',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 9,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.697, sdDmgToB: 0.459 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rtbType, which candidates() does not enumerate. Missile is a class `BU_ProcessAttack`\'s distance penalty (`native/attack_calls.c`) charges, as it charges every ranged class but magic; rangedMagicBasic differs only in rtbType and pins 1.000.',
    },
  },
  rangedBoulderBasic: {
    version: 'mom_1.31',
    summary: 'A boulder shot from 9 squares loses 30% to-hit to the distance penalty.',
    desc: 'Ranged Boulder: 100% base to hit, range 9 → 70% effective (−30% penalty)',
    a: { toHitMod: 70, rtbType:'boulder', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 9,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.697, sdDmgToB: 0.459 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rtbType, which candidates() does not enumerate. Boulder is a class `BU_ProcessAttack`\'s distance penalty (`native/attack_calls.c`) charges, as it charges every ranged class but magic; rangedMagicBasic differs only in rtbType and pins 1.000. longRangeBoulder also carries boulder, so this is not the only fixture that would catch boulder going uncharged.',
    },
  },
  rangedMagicBasic: {
    version: 'mom_1.31',
    summary: 'A magical ranged attack from 9 squares keeps its full to-hit: no distance penalty.',
    desc: 'Ranged Magic: 100% base to hit, range 9 → 100% effective (no distance penalty)',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 9,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep, and the absence is the subject. The discriminator is rtbType, which candidates() does not enumerate. Magic ranged is the class `BU_ProcessAttack`\'s distance penalty (`native/attack_calls.c`) skips, so it takes none at all; rangedMissileBasic and rangedBoulderBasic differ only in rtbType and pin 0.700.',
    },
  },
  magicImmunityMagicRanged: {
    version: 'mom_1.31',
    summary: 'Magic Immunity raises defense to 50 and almost always blocks a Sorcery magical ranged attack.',
    desc: 'Magic Immunity vs sorcery magic ranged: def raised to 50 → rtb 3 blocked but for P(dmg>0) ≈ 4e-6',
    a: { toHitMod: 70, rtbType:'magic_s', rtb:3, hp:10 },
    b: { def:0, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.002 },
  },
  longRangeMissile: {
    version: 'mom_1.31',
    summary: 'Long Range caps a missile\'s distance penalty at 10% from 9 squares.',
    desc: 'Long Range Missile: 100% base to hit, range 9 → penalty capped at −10% → 90% effective',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, abilities: { longRange: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 9,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.898, sdDmgToB: 0.302 },
  },
  longRangeBoulder: {
    version: 'mom_1.31',
    summary: 'Long Range caps a boulder\'s distance penalty at 10% from 6 squares.',
    desc: 'Long Range Boulder: 100% base to hit, range 6 → penalty capped at −10% → 90% effective',
    a: { toHitMod: 70, rtbType:'boulder', rtb:1, hp:10, abilities: { longRange: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 6,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.898, sdDmgToB: 0.302 },
  },
  longRangeClose: {
    version: 'mom_1.31',
    summary: 'Long Range changes nothing at 2 squares, where there is no distance penalty anyway.',
    desc: 'Long Range at range 2: no penalty anyway, Long Range has no effect',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, abilities: { longRange: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction. At range 2 the MoM ladder gives -10 * floor(2/3) = 0, so the cap has nothing to clamp and the assertion is that the value stays at 1.000.',
      'a.ability.longRange':
        'Keep, and the only fixture that pins the Long Range cap in `BU_ProcessAttack`\'s distance penalty (`native/attack_calls.c`) as conditional. A cap that applied at every range would give 0.900 here; longRangeMissile is unmoved by that error.',
    },
  },
  // --- Ranged distance penalty version differences ---
  distPenaltyMoM3: {
    desc: 'MoM CP 1.60: range 3 → −10% penalty (penalty kicks in at 3 tiles), so To Hit 100% falls to faces 2 to 10 of Random(10), 460/512 = 0.898',
    version: V_MOM_CP,
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.898, sdDmgToB: 0.302 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. Pins the MoM 3-tile divisor (`Reference docs/MoM binary analysis.md`, *Ranged distance penalty*) at its first step; distPenaltyMoM12 differs only in rangedDist and pins 0.598.',
    },
  },
  distPenaltyMoM12: {
    desc: 'MoM CP 1.60: range 12 → −40% penalty (uncapped per-3-tile penalty), so To Hit 100% falls to faces 5 to 10 of Random(10), 306/512 = 0.598',
    version: V_MOM_CP,
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 12,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.598, sdDmgToB: 0.490 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. Pins the MoM ladder as uncapped at four steps (`Reference docs/MoM binary analysis.md`, *Ranged distance penalty*); distPenaltyMoM3 differs only in rangedDist and pins 0.898.',
    },
  },
  distPenaltyCoM3: {
    desc: 'CoM 6.08: range 3 → no penalty (threshold is 4 tiles) → 100% effective',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. Pins the CoM threshold as 4 rather than MoM\'s 3 (`Reference docs/MoM binary analysis.md`, *Ranged distance penalty*): floor(3/4) = 0, so range 3 costs nothing. distPenaltyCoM6, CoM12 and CoM16 differ only in rangedDist and pin 0.900, 0.700 and 0.600.',
    },
  },
  distPenaltyCoM12: {
    desc: 'CoM 6.08: range 12 → −30% penalty → 70% effective (per-4-tile penalty)',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 12,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.700, sdDmgToB: 0.458 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. Pins the CoM ladder\'s third step (`Reference docs/MoM binary analysis.md`, *Ranged distance penalty*); its three rangedDist siblings pin 1.000, 0.900 and 0.600.',
    },
  },
  distPenaltyHeroMoM12: {
    desc: 'MoM CP 1.60: a hero archer at range 12 takes the full −40% penalty, as distPenaltyMoM12 does: BU_ProcessAttack\'s distance block (160:0x99B79..0x99BDC) has no hero test, where CoM 1 skips it for a hero (com1:0x99B64..0x99B77). Pending while CP 1.60 heroes are not ported; the expectation is the JavaScript port\'s 0.600, not taken from the game, and is re-taken when the port computes the card.',
    version: V_MOM_CP,
    a: { toHitMod: 70, identity: { isHero: true }, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 12,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.490 },
    vacuity: {
      'every-feature-inert':
        'Inert by design: MoM grants no hero exemption, so the hero takes the full -40. distPenaltyMoM12 differs only in a.identity.isHero; its 0.598 is the game\'s, and this pending block\'s 0.600 predates it.',
      'a.identity.isHero=true':
        'Keep, and the absence is the rule under test. Among the DOS builds the hero exemption is CoM 1\'s alone (`Reference docs/MoM binary analysis.md`, *Ranged distance penalty*), and this is its MoM arm. distPenaltyHeroCoM12 is the positive arm: the same fixture in CoM pins 1.000 against distPenaltyCoM12\'s 0.700. version-dead is expected here - no other mom_cp_1.60.00 preset makes hero move a number.',
    },
  },
  distPenaltyHeroCoM12: {
    desc: 'CoM 6.08: hero archer at range 12 → no penalty at all → 100% effective '
      + '(WIZARDS.EXE 0x99B64 skips the block when Hero_Slot >= 0)',
    version: V_COM,
    a: { toHitMod: 70, identity: { isHero: true }, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 12,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  distPenaltyCoM6: {
    desc: 'CoM 6.08: range 6 → −10% (4–7 tile tier) → 90% effective',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 6,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.900, sdDmgToB: 0.300 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. Pins the CoM ladder\'s first step (`Reference docs/MoM binary analysis.md`, *Ranged distance penalty*); its three rangedDist siblings pin 1.000, 0.700 and 0.600.',
    },
  },
  distPenaltyCoM2_6: {
    desc: 'CoM2 1.05.11: range 6 → −10% − 3%×(6−4) = −16% → 84% effective',
    version: V_COM2,
    a: { hitChance:70, modernAttacks: { ranged: { strength:1, type:'missile' } }, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 6,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.840, sdDmgToB: 0.367 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. Pins the CoM2 ladder as -10 - 3*(d-4) rather than a per-tier step (`Combat.RangedPenalty`, `Reference docs/Caster binary/Combat.ResolutionHelpers.pas`); distPenaltyCoM2_9 differs only in rangedDist and pins 0.750, and the two together fix both the intercept and the slope.',
    },
  },
  // Which projectile type the penalty asks about: the finished one, not the permanent one.
  // Blaze of Glory's transfer empties the Ranged field, so no ranged attack is left for the type
  // to be read on; Focus Magic is the retype that leaves the attack live.
  focusMagicRetypeSkipsDistancePenaltyCoM2: {
    desc: 'The distance penalty is a resolution-time read of the **finished** projectile type '
      + '(`Combat.RangedPenalty`, `Reference docs/Caster binary/Combat.ResolutionHelpers.pas`). Focus Magic finds a live conventional Ranged attack '
      + 'whose permanent type is not already magical and retypes it in place to shot type 34, '
      + 'IsMagic (the Focus Magic block of `RecalculateUnits`, $0059A63B..$0059ABF7, whose retype '
      + 'is $0059AA3B..$0059AA9E; Units.RecalculateUnits.pas), leaving strength 1 in a '
      + 'Ranged field that is neither missile nor boulder — so nothing is charged at range 6 and '
      + 'the volley lands at 30+70 = 100% for 1.0. distPenaltyCoM2_6 is the same unit without '
      + 'Focus Magic: still a missile at range 6, and it pays CoM2\'s −10 − 3×(6−4) = −16% for '
      + '0.840. Reading the permanent type here charges the retyped attack that same −16%, for '
      + '0.840; strength, To Hit and distance are the same in both, so the 0.16 is the type read '
      + 'alone.',
    version: V_COM2,
    a: { hitChance:70, modernAttacks: { ranged: { strength:1, type:'missile' } }, hp:10,
      abilities: { focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 6,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  distPenaltyCoM16: {
    desc: 'CoM 6.08: range 16 → −40% penalty → 60% effective (uncapped per-4-tile penalty)',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 16,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.490 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. Pins the CoM ladder as uncapped at four steps (`Reference docs/MoM binary analysis.md`, *Ranged distance penalty*); its three rangedDist siblings pin 1.000, 0.900 and 0.700.',
    },
  },
  distPenaltyCoM2_9: {
    desc: 'CoM2 1.05.11: range 9, the farthest the control offers → −10% − 3%×(9−4) = −25% → 75% effective',
    version: V_COM2,
    a: { hitChance:70, modernAttacks: { ranged: { strength:1, type:'missile' } }, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 9,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.750, sdDmgToB: 0.433 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rangedDist, which candidates() does not enumerate. The far end of the CoM2 ladder (`Combat.RangedPenalty`, `Reference docs/Caster binary/Combat.ResolutionHelpers.pas`), and with distPenaltyCoM2_6 it fixes both the intercept and the slope.',
    },
  },

  thrownBasic: {
    version: 'mom_1.31',
    summary: 'A thrown attack kills the 1 hit point defender before it can counterattack.',
    desc: 'Thrown: 100% to hit thrown, B dies before its counter; the melee call still books 1 on its record',
    a: { toHitMod: 70, atk:1, rtbType:'thrown', rtb:1, def:0, hp:1 },
    b: { atk:1, toHitMod:70, def:0, hp:1 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1, sdDmgToB: 0.000, regDmgToB: 2.000, sdRegDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rtbType, which candidates() does not enumerate. dmgToA 0 is the claim: the thrown channel resolves before melee, so B dies without ever countering. Lose the channel and B survives to counter for 1.',
    },
  },
  fireBreathBasic: {
    version: 'mom_1.31',
    summary: 'Fire Breath kills the 1 hit point defender before it can counterattack.',
    desc: 'Fire Breath: 100% to hit breath, B dies before its counter; the melee call still books 1 on its record',
    a: { toHitMod: 70, atk:1, rtbType:'fire', rtb:1, def:0, hp:1 },
    b: { atk:1, toHitMod:70, def:0, hp:1 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1, sdDmgToB: 0.000, regDmgToB: 2.000, sdRegDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rtbType, which candidates() does not enumerate. thrownBasic differs only in rtbType and pins the same 0/1, which is the assertion: fire breath resolves on the same pre-melee channel as thrown. Lose the channel and B survives to counter for 1.',
    },
  },
  lightningBreathBasic: {
    version: 'mom_1.31',
    summary: 'Lightning Breath is armor piercing and kills a 1 hit point defender despite its defense.',
    desc: 'Lightning Breath: 100% to hit breath, B dies despite 1 defense (lightning is AP); the melee call still books its damage on the record',
    a: { toHitMod: 70, atk:1, rtbType:'lightning', rtb:1, def:0, hp:1 },
    b: { atk:1, toHitMod:70, def:1, hp:1 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1, sdDmgToB: 0.000, regDmgToB: 1.701, sdRegDmgToB: 0.458 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is rtbType, which candidates() does not enumerate. B holds def 1, so a non-AP breath 1 can be blocked and B counters; lightning\'s own AP arm (`BU_ProcessAttack`, native/attack_calls.c) halves def to 0 for the kill. No one-value sibling exists - fireBreathBasic differs in b.def as well.',
    },
  },
  // MoM 1.31 has no Lightning Resist (Reference docs/DOS reconstructed/F412.lightning-resist.evidence.md):
  // its Lightning Breath sets Armor Piercing unconditionally (131:0x99B46..0x99B52). The two
  // breath claims are CoM 2's, pending until CoM 2 has a support table; their expectations are
  // re-derived from Caster.exe when it runs.
  lightningResistCancelsAPBreathCoM2: {
    desc: 'Lightning Resist cancels AP (CoM 2): breath 2 (100% hit) vs def 2 (100% block) — AP cancelled, 2−2=0',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { lightningBreath: { strength:2, type:'lightning' } }, hp:10 },
    b: { atk:0, def:2, toBlkMod:70, hp:10, abilities: { lightningResist: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  lightningResistCancelsAbilityAPBreathCoM2: {
    desc: 'Lightning Resist cancels Armor Piercing whatever set it (CoM2): `EffectiveDefense` clears the one `flags.armorpiercing` bit when the target has Lightning Resist and the attack is lightning ($0059670A..$00596718, Combat.ResolutionHelpers.pas), and the attacker\'s own Armor Piercing ability sets that same bit, so it is cancelled with the breath\'s. Breath 2 at 100% against Defense 2 at 100% To Block: 2 − 2 = 0. Were the ability\'s Armor Piercing kept, Defense would halve to 1 for 1. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { lightningBreath: { strength:2, type:'lightning' } }, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:2, toBlkMod:70, hp:10, abilities: { lightningResist: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.armorPiercing':
        'Keep, and the absence is the rule under test: Lightning Resist clears the attack\'s one Armor Piercing bit, so the ability has nothing left to add. lightningResistCancelsAPBreathCoM2 is this card without it and pins the same 0; Lightning Resist is the live half (1 without it).',
    },
  },
  adjacentRangedClickStaysRangedCoM2: {
    desc: 'The CoM2 ranged click at distance 3 or less, which states adjacent units too (`click_squares`, native/caster/click.c), is ranged whatever the strengths: with Shift up `@Ui@HumanAttackType` chooses ranged whenever `@Combat@Rangedattackvalid` holds, and that test reads only the ranged type and ammunition, with no distance test (Caster binary/F521.evidence.md). So missile 1 at 100% against Defense 0 deals 1.000 and draws no counter, where the DOS builds\' adjacent test, ranged only when ranged strength exceeds half the melee, would melee for 10 and a counter. The attack instrument (tools/caster_attack_compare.js) agrees with the ranged attack\'s numbers (enumerated); it calls the routine the card chose, so the choice itself rests on F521.',
    version: V_COM2,
    a: { atk:10, hitChance:70, modernAttacks: { ranged: { strength:1, type:'missile' } }, hp:10 },
    b: { atk:1, def:0, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  // `ApplyAttack`'s ATRanged arm ($005B1B9C..$005B1BD9, `Combat.ApplyAttack.pas`) sets
  // `islightning` on the modern conventional ranged path from the projectile id — `rangedtype = 30`, the lightning bolt — and Lightning Resist then
  // clears Armor Piercing in `EffectiveDefense`. The pair below is the id-30 arm and its boundary:
  // a plain magical projectile is not lightning, so Armor Piercing still halves.
  lightningResistCancelsAPLightningBoltRangedCoM2: {
    desc: 'Lightning Resist vs id-30 ranged (CoM2): magical-lightning ranged 4 (100% hit) + AP vs def 4 (100% block) — AP cancelled, def stays 4, 4−4=0',
    version: V_COM2,
    a: { atk:0, modernAttacks: { ranged: { strength:4, type:'magic_lightning' } }, hitChance:70, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:4, toBlkMod:70, hp:10, abilities: { lightningResist: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  lightningResistKeepsAPMagicRangedCoM2: {
    desc: 'Lightning Resist boundary (CoM2): a plain magical ranged 4 is not id 30, so AP still halves def 4→2 — 4−2=2. The exclusion is the rule under test: `islightning` keys on the projectile id, not on magical-ness',
    version: V_COM2,
    a: { atk:0, modernAttacks: { ranged: { strength:4, type:'magic' } }, hitChance:70, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:4, toBlkMod:70, hp:10, abilities: { lightningResist: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.lightningResist':
        'Keep, and the absence is the rule under test. `ApplyAttack`\'s ranged arm sets `islightning` from the ranged flags\' Armor Piercing or the ranged type 30 ($005B1B9C..$005B1BD9; native/caster/apply_attack.c). The card\'s Armor Piercing is the general `attackflags.armorpiercing` the `UNITS.INI` loader stores (native/caster/init.c), and a plain magical ranged is not type 30, so `EffectiveDefense`\'s Lightning Resist test ($0059670A) leaves Armor Piercing standing and its halving ($00596722) still runs. lightningResistCancelsAPLightningBoltRangedCoM2 differs only in the ranged type and pins 0.',
    },
  },
  lightningResistCancelsAPLightningBoltRangedWarlord: {
    desc: 'Lightning Resist vs id-30 ranged (Warlord): magical-lightning ranged 4 (100% hit) + AP vs def 4 (100% block) — AP cancelled, def stays 4, 4−4=0',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { ranged: { strength:4, type:'magic_lightning' } }, hitChance:70, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:4, toBlkMod:70, hp:10, abilities: { lightningResist: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  lightningResistKeepsAPMagicRangedWarlord: {
    desc: 'Lightning Resist boundary (Warlord): a plain magical ranged 4 is not id 30, so AP still halves def 4→2 — 4−2=2. The exclusion is the rule under test: `islightning` keys on the projectile id, not on magical-ness',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { ranged: { strength:4, type:'magic' } }, hitChance:70, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:4, toBlkMod:70, hp:10, abilities: { lightningResist: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.lightningResist':
        'Keep, and the absence is the rule under test. `ApplyAttack`\'s ranged arm sets `islightning` from the ranged flags\' Armor Piercing or the ranged type 30 ($005B1B9C..$005B1BD9; native/caster/apply_attack.c). The card\'s Armor Piercing is the general `attackflags.armorpiercing` the `UNITS.INI` loader stores (native/caster/init.c), and a plain magical ranged is not type 30, so `EffectiveDefense`\'s Lightning Resist test ($0059670A) leaves Armor Piercing standing and its halving ($00596722) still runs. lightningResistCancelsAPLightningBoltRangedWarlord differs only in the ranged type and pins 0.',
    },
  },
  levelWeaponBonus: {
    version: 'mom_1.31',
    summary: 'Champion with Warlord, Crusade and Adamantium; Crusade\'s level counts twice in hit points.',
    desc: 'Level+Weapon Bonus: Champion+Adamantium (base 1atk/2def/1hp) matches defender with equivalent effective stats. On 1.31 Champion is Elite experience with the owner\'s Warlord retort and Crusade, and the hit points count Crusade\'s level a second time (BU_Recompute_Hit_Points, 131:0x8E8FB): 1 + 3 = 4 hp, where Champion alone gives 1 + 2.',
    a: { figs:8, atk:1, def:2, res:5, hp:1, level:'elite', weapon:'adamantium', abilities: { warlordRetort: true, crusade: true } },
    b: { figs:8, atk:6, toHitMod:40, def:6, res:10, hp:4 },
    expected: { dmgToA: 18.875, sdDmgToA: 3.828, dmgToB: 18.875, sdDmgToB: 3.828 },
  },
  levelIgnoredFantasticCustomMoM131: {
    version: V_MOM_131,
    summary: 'A Fantastic custom card fights at level 0 whatever its Level control states.',
    desc: 'MoM 1.31 creates every unit of a type at or above Magic Spirit\'s row at Level 0 (Create_Unit, 131:0x97C9A), and Calc_Unit_Level returns the stored level for such a type (131:0x9765B), so the Elite card fights as Normal: 1.793 and 1.558, where a non-Fantastic Elite card takes 1.530 and deals 3.676.',
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, figs: 2, atk: 4, def: 0, res: 5, hp: 10, level: 'elite' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 1.558, sdDmgToB: 1.252 },
    vacuity: {
      'a.level=elite':
        'Keep, and the absence is the rule under test: a Fantastic-type unit is at level 0 whatever the card states. The Fantastic identity is the live half: without it the Elite card takes 1.530 and deals 3.676.',
    },
  },
  levelIgnoredFantasticRosterMoM131: {
    version: V_MOM_131,
    summary: 'A Fantastic roster unit fights at level 0 whatever its Level control states.',
    desc: 'As levelIgnoredFantasticCustomMoM131 for War Bears, whose own row is at or above Magic Spirit\'s: the Elite card fights as Normal War Bears do.',
    aUnitName: 'War Bears',
    a: { level: 'elite' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.085, sdDmgToA: 1.115, dmgToB: 3.132, sdDmgToB: 1.777 },
    vacuity: {
      'a.level=elite':
        'Keep, and the absence is the rule under test: a Fantastic-type unit is at level 0 whatever the card states.',
    },
  },
  weaponIgnoredFantasticCustomMoM131: {
    version: V_MOM_131,
    summary: 'A Fantastic custom card has no weapon quality whatever its Weapon control states.',
    desc: 'MoM 1.31 writes weapon quality only on Create_Unit\'s city path (131:0x97DEA), which only city production takes (131:0xBC908), and a city builds no Fantastic type; every unit of such a type has quality 0 (131:0x97CFC). The Adamantium card fights as a normal-weapon one: 1.793 and 1.558, where a non-Fantastic Adamantium card takes 1.293 and deals 3.676.',
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, figs: 2, atk: 4, def: 0, res: 5, hp: 10, weapon: 'adamantium' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 1.558, sdDmgToB: 1.252 },
    vacuity: {
      'a.weapon=adamantium':
        'Keep, and the absence is the rule under test: a Fantastic-type unit has no weapon quality whatever the card states. The Fantastic identity is the live half: without it the Adamantium card takes 1.293 and deals 3.676.',
    },
  },
  weaponIgnoredFantasticRosterMoM131: {
    version: V_MOM_131,
    summary: 'A Fantastic roster unit other than Zombies and Werewolves has no weapon quality whatever its Weapon control states.',
    desc: 'As weaponIgnoredFantasticCustomMoM131 for War Bears: the Adamantium card fights as War Bears with normal weapons do.',
    aUnitName: 'War Bears',
    a: { weapon: 'adamantium' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.085, sdDmgToA: 1.115, dmgToB: 3.132, sdDmgToB: 1.777 },
    vacuity: {
      'a.weapon=adamantium':
        'Keep, and the absence is the rule under test: a Fantastic-type unit has no weapon quality whatever the card states.',
    },
  },
  weaponKeptZombiesMoM131: {
    version: V_MOM_131,
    summary: 'Zombies keep the card\'s weapon quality, since Zombie Mastery makes them from a normal unit in place.',
    desc: 'Zombie Mastery stores the Zombies row over a dead normal unit’s type (131:0x9C441) and writes XP 0 and Level 0 (0x9C483, 0x9C4A4) but not its mutations, so the unit keeps its weapon quality, which BU_Construct applies with no type test (131:0x8F02A..0x8F10F). The Mithril Zombies take 0.886 and deal 11.554, where normal-weapon Zombies take 1.065 and deal 6.632.',
    aUnitName: 'Zombies',
    a: { weapon: 'mithril' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.886, sdDmgToA: 1.022, dmgToB: 11.554, sdDmgToB: 3.004 },
  },
  weaponKeptWerewolvesMoM131: {
    version: V_MOM_131,
    summary: 'Werewolves keep the card\'s weapon quality, since Lycanthropy makes them from a normal unit in place.',
    desc: 'As weaponKeptZombiesMoM131 for Lycanthropy, which stores the Werewolves row, SPELLDAT record 173’s word +0x20, over a normal unit’s type (131:0xADA5A) and writes XP 0 and Level 0 (0xADA6B, 0xADA7E) but not its mutations. The Mithril Werewolves deal 14.452, where normal-weapon Werewolves deal 8.789; the counterattack’s 0.266 is unchanged.',
    aUnitName: 'Werewolves',
    a: { weapon: 'mithril' },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.266, sdDmgToA: 0.653, dmgToB: 14.452, sdDmgToB: 3.297 },
  },

  zombiesFlameBladeMoM131: {
    version: V_MOM_131,
    summary: 'Flame Blade, cast on the High Men Spearmen that Zombie Mastery made Zombies, stays on the Zombies and takes effect.',
    desc: 'A roster Zombies card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Flame Blade; Zombie Mastery\'s stores (131:0x9C441) leave the unit\'s enchantments, so the Zombies keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Zombies with the carried enchantment bit. Effect: Flame Blade (131:0x8F56E). The Zombies deal 11.029, where without Flame Blade they deal 6.632.',
    aUnitName: 'Zombies',
    a: { abilities: { flameBlade: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.065, sdDmgToA: 1.069, dmgToB: 11.029, sdDmgToB: 3.137 },
  },
  zombiesEldritchWeaponMoM131: {
    version: V_MOM_131,
    summary: 'Eldritch Weapon, cast on the High Men Spearmen that Zombie Mastery made Zombies, stays on the Zombies and takes effect.',
    desc: 'A roster Zombies card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Eldritch Weapon; Zombie Mastery\'s stores (131:0x9C441) leave the unit\'s enchantments, so the Zombies keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Zombies with the carried enchantment bit. Effect: Eldritch Weapon (131:0x8F675). The Zombies deal 7.568, where without Eldritch Weapon they deal 6.632.',
    aUnitName: 'Zombies',
    a: { abilities: { eldritchWeapon: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.065, sdDmgToA: 1.069, dmgToB: 7.568, sdDmgToB: 2.497 },
  },
  zombiesHolyWeaponMoM131: {
    version: V_MOM_131,
    summary: 'Holy Weapon, cast on the High Men Spearmen that Zombie Mastery made Zombies, stays on the Zombies and takes effect.',
    desc: 'A roster Zombies card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Holy Weapon; Zombie Mastery\'s stores (131:0x9C441) leave the unit\'s enchantments, so the Zombies keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Zombies with the carried enchantment bit. Effect: Holy Weapon (BU_Construct, 131:0x8F1C9). The Zombies deal 8.730, where without Holy Weapon they deal 6.632.',
    aUnitName: 'Zombies',
    a: { abilities: { holyWeapon: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 1.065, sdDmgToA: 1.069, dmgToB: 8.730, sdDmgToB: 2.655 },
  },
  zombiesHolyArmorMoM131: {
    version: V_MOM_131,
    summary: 'Holy Armor, cast on the High Men Spearmen that Zombie Mastery made Zombies, stays on the Zombies and takes effect.',
    desc: 'A roster Zombies card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Holy Armor; Zombie Mastery\'s stores (131:0x9C441) leave the unit\'s enchantments, so the Zombies keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Zombies with the carried enchantment bit. Effect: Holy Armor (131:0x8F7E7). The Zombies take 0.733, where without Holy Armor they take 1.065.',
    aUnitName: 'Zombies',
    a: { abilities: { holyArmor: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.733, sdDmgToA: 0.965, dmgToB: 6.632, sdDmgToB: 2.469 },
  },
  zombiesHeroismMoM131: {
    version: V_MOM_131,
    summary: 'Heroism, cast on the High Men Spearmen that Zombie Mastery made Zombies, stays on the Zombies and takes effect.',
    desc: 'A roster Zombies card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Heroism; Zombie Mastery\'s stores (131:0x9C441) leave the unit\'s enchantments, so the Zombies keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Zombies with the carried enchantment bit. Effect: Heroism, whose level floor of 3 applies in BU_Apply_Level_Bonus (131:0x8F8A8) and BU_HitPoints (0x8E6A2) although the stored Level stays 0. The Elite Zombies deal 14.452 and take 0.901, where without Heroism they deal 6.632 and take 1.065.',
    aUnitName: 'Zombies',
    a: { abilities: { heroism: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.901, sdDmgToA: 1.059, dmgToB: 14.452, sdDmgToB: 3.297 },
  },
  werewolvesFlameBladeMoM131: {
    version: V_MOM_131,
    summary: 'Flame Blade, cast on the High Men Spearmen that Lycanthropy made Werewolves, stays on the Werewolves and takes effect.',
    desc: 'A roster Werewolves card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Flame Blade; Lycanthropy\'s stores (131:0xADA5A) leave the unit\'s enchantments, so the Werewolves keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Werewolves with the carried enchantment bit. Effect: Flame Blade (131:0x8F56E). The Werewolves deal 13.321, where without Flame Blade they deal 8.789.',
    aUnitName: 'Werewolves',
    a: { abilities: { flameBlade: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.266, sdDmgToA: 0.653, dmgToB: 13.321, sdDmgToB: 3.408 },
  },
  werewolvesEldritchWeaponMoM131: {
    version: V_MOM_131,
    summary: 'Eldritch Weapon, cast on the High Men Spearmen that Lycanthropy made Werewolves, stays on the Werewolves and takes effect.',
    desc: 'A roster Werewolves card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Eldritch Weapon; Lycanthropy\'s stores (131:0xADA5A) leave the unit\'s enchantments, so the Werewolves keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Werewolves with the carried enchantment bit. Effect: Eldritch Weapon (131:0x8F675). The Werewolves deal 9.813, where without Eldritch Weapon they deal 8.789.',
    aUnitName: 'Werewolves',
    a: { abilities: { eldritchWeapon: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.266, sdDmgToA: 0.653, dmgToB: 9.813, sdDmgToB: 2.830 },
  },
  werewolvesHolyWeaponMoM131: {
    version: V_MOM_131,
    summary: 'Holy Weapon, cast on the High Men Spearmen that Lycanthropy made Werewolves, stays on the Werewolves and takes effect.',
    desc: 'A roster Werewolves card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Holy Weapon; Lycanthropy\'s stores (131:0xADA5A) leave the unit\'s enchantments, so the Werewolves keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Werewolves with the carried enchantment bit. Effect: Holy Weapon (BU_Construct, 131:0x8F1C9). The Werewolves deal 11.554, where without Holy Weapon they deal 8.789.',
    aUnitName: 'Werewolves',
    a: { abilities: { holyWeapon: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.266, sdDmgToA: 0.653, dmgToB: 11.554, sdDmgToB: 3.004 },
  },
  werewolvesHolyArmorMoM131: {
    version: V_MOM_131,
    summary: 'Holy Armor, cast on the High Men Spearmen that Lycanthropy made Werewolves, stays on the Werewolves and takes effect.',
    desc: 'A roster Werewolves card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Holy Armor; Lycanthropy\'s stores (131:0xADA5A) leave the unit\'s enchantments, so the Werewolves keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Werewolves with the carried enchantment bit. Effect: Holy Armor (131:0x8F7E7). Against an opponent with magic weapons, which Weapon Immunity does not stop, the Werewolves take 1.589, where without Holy Armor they take 2.105.',
    aUnitName: 'Werewolves',
    a: { abilities: { holyArmor: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30, weapon: 'magic' },
    expected: { dmgToA: 1.589, sdDmgToA: 1.277, dmgToB: 8.789, sdDmgToB: 2.827 },
  },
  werewolvesHeroismMoM131: {
    version: V_MOM_131,
    summary: 'Heroism, cast on the High Men Spearmen that Lycanthropy made Werewolves, stays on the Werewolves and takes effect.',
    desc: 'A roster Werewolves card was converted from High Men Spearmen (CLAUDE.md, *Rulings*: a card that states an already-converted unit), on which the first stage admits Heroism; Lycanthropy\'s stores (131:0xADA5A) leave the unit\'s enchantments, so the Werewolves keep it, and the retry\'s refusal by the own-mask test (131:0xB30B5) does not count. The attack instrument states the converted record, the Werewolves with the carried enchantment bit. Effect: Heroism, whose level floor of 3 applies in BU_Apply_Level_Bonus (131:0x8F8A8) and BU_HitPoints (0x8E6A2) although the stored Level stays 0. The Elite Werewolves deal 17.391, where without Heroism they deal 8.789.',
    aUnitName: 'Werewolves',
    a: { abilities: { heroism: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.266, sdDmgToA: 0.654, dmgToB: 17.391, sdDmgToB: 3.550, regDmgToB: 17.391, sdRegDmgToB: 3.551 },
  },
  werewolvesEliteHeroismMoM131: {
    version: V_MOM_131,
    summary: 'Heroism on the Elite High Men Spearmen that Lycanthropy made Werewolves is cleared before the conversion and leaves the Werewolves nothing.',
    desc: 'As werewolvesHeroismMoM131 with the card at Level Elite. The first stage admits Heroism on the Elite High Men Spearmen, and the writer’s level call, Calc_Unit_Level, clears the Heroism bit from a unit already at Heroism’s level (131:0x97775). Lycanthropy then stores XP 0 and Level 0 (131:0xADA6B, 0xADA7E), and the retry is refused by the screen’s test of a Fantastic or Undead unit (131:0xB323B), not the own-mask test, which the cleared bit no longer meets. Heroism’s outcome stays the first stage’s, and the Werewolves deal 8.789, as without Heroism, where the Normal card with Heroism deals 17.391.',
    aUnitName: 'Werewolves',
    a: { level: 'elite', abilities: { heroism: true } },
    b: { figs: 1, atk: 6, def: 2, res: 5, hp: 30 },
    expected: { dmgToA: 0.266, sdDmgToA: 0.653, dmgToB: 8.789, sdDmgToB: 2.827 },
  },

  // --- Warlord experience bonuses (Ultra Elite / Champion differ from CoM2) ---
  // Each Warlord case is paired with a CoM2 scenario at the same level. CoM2's Level control stops
  // at Elite, so the CoM2 case states Ultra Elite as Elite with the Warlord retort, and Champion as
  // Elite with the Warlord retort and Crusade.
  experienceChampionMeleeCoM2: {
    desc: 'Champion melee (CoM2), Elite with the Warlord retort and Crusade (each +1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`): +3 attack. base 2 + 3 = 5 → 5 dmg at 100% hit vs def 0. The attack and records instruments (tools/caster_attack_compare.js, tools/caster_records_compare.js) agree (enumerated).',
    version: V_COM2,
    a: { atk:2, hitChance:70, hp:10, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  experienceChampionMeleeWarlord: {
    desc: 'Champion melee (Warlord), Elite with the Warlord retort and Crusade (each +1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`, UnitCalcPre.CAS~": Theorectical Level of unit :"): +4 attack (vs CoM2 +3). base 2 + 4 = 6 → 6 dmg at 100% hit vs def 0. tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:2, hitChance:70, hp:10, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  experienceUltraEliteThrownCoM2: {
    desc: 'Ultra Elite thrown (CoM2), Elite with the Warlord retort (+1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`): +1 thrown (melee +3 same both versions). melee 1+3=4 + thrown 1+1=2 = 6 dmg at 100% hit vs def 0. The attack and records instruments (tools/caster_attack_compare.js, tools/caster_records_compare.js) agree (enumerated).',
    version: V_COM2,
    a: { atk:1, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hitChance:70, hp:10, level:'elite', abilities: { warlordRetort: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  experienceUltraEliteThrownWarlord: {
    desc: 'Ultra Elite thrown (Warlord), Elite with the Warlord retort (+1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`, UnitCalcPre.CAS~": Theorectical Level of unit :"): +2 thrown (vs CoM2 +1; melee +3 same). melee 1+3=4 + thrown 1+2=3 = 7 dmg at 100% hit vs def 0. tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hitChance:70, hp:10, level:'elite', abilities: { warlordRetort: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  experienceChampionDefenseCoM2: {
    desc: 'Champion defense (CoM2), Elite with the Warlord retort and Crusade (each +1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`): +3 armor. atk 10 at 100% block vs def 3 → 7 dmg. The attack and records instruments (tools/caster_attack_compare.js, tools/caster_records_compare.js) agree (enumerated).',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10 },
    b: { atk:0, def:0, toBlkMod:70, hp:30, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  experienceChampionDefenseWarlord: {
    desc: 'Champion defense (Warlord), Elite with the Warlord retort and Crusade (each +1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`, UnitCalcPre.CAS~": Theorectical Level of unit :"): +5 armor (vs CoM2 +3). atk 10 at 100% block vs def 5 → 5 dmg. tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { atk:0, def:0, toBlkMod:70, hp:30, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  experienceUltraEliteToHitCoM2: {
    desc: 'Ultra Elite to-hit (CoM2), Elite with the Warlord retort (+1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`): +0% to-hit. atk 10 + UE 3 = 13 at base 30% vs def 0 → 13×0.30 = 3.9. The attack and records instruments (tools/caster_attack_compare.js, tools/caster_records_compare.js) agree (enumerated).',
    version: V_COM2,
    a: { atk:10, hp:10, level:'elite', abilities: { warlordRetort: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.900, sdDmgToB: 1.652 },
  },
  experienceUltraEliteToHitWarlord: {
    desc: 'Ultra Elite to-hit (Warlord), Elite with the Warlord retort (+1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`, UnitCalcPre.CAS~": Theorectical Level of unit :"): +5% to-hit (vs CoM2 +0%). atk 10 + UE 3 = 13 at 35% vs def 0 → 13×0.35 = 4.55. tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:10, hp:10, level:'elite', abilities: { warlordRetort: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.550, sdDmgToB: 1.720 },
  },
  // Note: a champion defender also gains the version's defense bonus, so the attack
  // strength is set far above any possible block to overwhelm defense — damage then
  // caps deterministically at the single figure's HP pool, isolating the HP difference.
  experienceChampionHpCoM2: {
    desc: 'Champion HP (CoM2), Elite with the Warlord retort and Crusade (each +1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`): +2 hp → single figure pool 1+2=3. 20 melee overwhelms def, dmg caps at pool → 3; the pending regular damage is uncapped, 15.102. The attack and records instruments (tools/caster_attack_compare.js, tools/caster_records_compare.js) agree (enumerated).',
    version: V_COM2,
    a: { atk:20, hitChance:70, hp:10 },
    b: { atk:0, def:0, hp:1, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000, regDmgToB: 15.102, sdRegDmgToB: 1.448 },
  },
  experienceChampionHpWarlord: {
    desc: 'Champion HP (Warlord), Elite with the Warlord retort and Crusade (each +1 level, `RecalculateUnits` $0059A172..$0059A35E, `Units.RecalculateUnits.pas`, UnitCalcPre.CAS~": Theorectical Level of unit :"): +1 hp (vs CoM2 +2) → single figure pool 1+1=2. 20 melee overwhelms def, dmg caps at pool → 2; the regular-damage accumulator is uncapped, 11.086. tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:20, hitChance:70, hp:10 },
    b: { atk:0, def:0, hp:1, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000, regDmgToB: 11.086, sdRegDmgToB: 1.473 },
  },

  // --- The level ladder's four base-record gates ---
  // `ApplyLevelBonus` gates its ranged write on `BaseUnits[i].rangedtype > 0` alone, with no
  // strength test, and its Thrown and two Breath writes on `BaseUnits[i].thrown`,
  // `.firebreath` and `.lightningbreath` being positive — the permanent record in the normal
  // arm, the calculated fields in the hero arm (`ApplyLevelBonus`, Units.RecalculateUnits.pas:
  // normal arm $005987F7..$00598949 and $00598A33..$00598C1C, hero arm $00598295..$0059835D and
  // $00598425..$0059860E).
  levelRangedGateZeroStrengthCoM2: {
    desc: 'The ranged level bonus is gated on the permanent ranged *type*, with no strength test: a record carrying a magical ranged type at strength 0 finishes Champion, Elite with the Warlord retort and Crusade, on the CoM2 MagicRanged column, 0 + 3 = 3, so the ladder creates the attack. UNITS.INI ships one such record (Warlord [362] Wanderer, RangedType=30 with Ranged=0). The same card at level normal deals 0. The attack and records instruments (tools/caster_attack_compare.js, tools/caster_records_compare.js) agree (enumerated).',
    version: V_COM2,
    a: { figs:1, atk:0, modernAttacks: { ranged: { strength: 0, type: 'magic' } },
      level:'elite', hitChance:70, hp:10,
      abilities: { warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  levelRangedGateZeroStrengthWarlord: {
    desc: 'The same zero-strength typed ranged record under Warlord, whose MagicRanged column gives Champion (Elite with the Warlord retort and Crusade) 4 where CoM2 gives 3: 0 + 4 = 4. The same card at level normal deals 0. tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:0, modernAttacks: { ranged: { strength: 0, type: 'magic' } },
      level:'elite', hitChance:70, hp:10,
      abilities: { warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  levelThrownGateBaseRecordWarlord: {
    desc: 'Explosive Reform writes `SETSTAT(U,SThrown,0,...)` (UnitCalcPre.CAS!NOMAGITEKENGINE!+11 "SETSTAT(U,SThrown,0,( GETSTAT(U,SThrown,0)+%I( 8 - (GETSTAT(U,SFigures,1)/2) ) );") — record selector 0, the calculated record — so `BaseUnits[i].thrown` is still zero when the normal arm reads it and the Thrown ladder adds nothing. One figure gives Thrown 7, and Elite melee is 5 + 2 = 7, for 14.0. An Outlander wizard reaches no Champion.',
    version: V_WARLORD,
    a: { figs:1, atk:5, level:'elite', hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true } },
    b: { atk:0, def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 14.000, sdDmgToB: 0.000 },
  },
  levelThrownGateHeroCalculatedWarlord: {
    desc: 'The paired hero case: the hero arm tests the *calculated* Thrown field, so the same Explosive Reform grant does take the Champion Thrown step — Thrown 7 + 2 = 9 beside melee 9, for 18.0 where the normal arm gives 16.0. The +2 comes from the [Normal] ladder because the separate nine-step [Hero] progression is not modelled (F41); what this pair fixes is which record each arm reads.',
    version: V_WARLORD,
    a: { identity: { isHero: true }, figs:1, atk:5, level:'elite', hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true, warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 18.000, sdDmgToB: 0.000 },
  },
  wandererRosterRangedTypeWarlord: {
    desc: 'The one shipped record of that shape, read from the roster instead of a projection: `UNITS.INI [362]` Wanderer states `RangedType=30` (`RangedType.INI [30] IsMagic=Yes`) with `Ranged=0`, so `ranged_type` is a roster fact and `Ranged` is not. A Champion (Elite with the Warlord retort and Crusade) strayed Wanderer therefore takes the Warlord MagicRanged ladder on a record it has no strength in, and Transmute Equipment adds 2: 0 + 4 + 2 = 6 at the Champion 50% To Hit, for 3.0. A build whose roster generation drops `RangedType` when `Ranged` is zero leaves the record typeless, the ladder skips it, and the same card deals 1.0 (Transmute Equipment\'s 2 at 50%).',
    version: V_WARLORD,
    aUnitName: 'Wanderer',
    a: { level: 'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, hp:50 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 1.225 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A tokenisation artefact, not a defect: the key names the roster record and its RangedType, neither of which candidates() enumerates, and the one feature it does enumerate is live - taking the Champion rank (a.level=elite with a.ability.warlordRetort and a.ability.crusade) down to Normal moves 3.0 to 0.8.',
    },
  },

  // --- Warlord source-record placement for Stoning Touch and Death Touch ---
  // Unit-card/roster values occupy the general record, so both physical and magical
  // ranged attacks merge them. Focus Magic and Revenant supply the record-specific cases.
  stoningTouchRangedMissileCoM2: {
    desc: 'Stoning Touch on ranged missile (CoM2): rtb 1 fully blocked, stoningTouch -3 vs Res 5 fires per arrow → pFail 0.8 × 10 hp = 8.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { stoningTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  stoningTouchRangedMissileWarlord: {
    desc: 'Global Stoning Touch on ranged missile (Warlord): rtb 1 fully blocked, Stoning -3 vs Res 5 fires → 8.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { stoningTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  stoningTouchRangedMagicCoM2: {
    desc: 'Stoning Touch on magical ranged (CoM2): magic rtb 1 fully blocked, stoningTouch -3 vs Res 5 fires → 8.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { stoningTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  stoningTouchRangedMagicWarlord: {
    desc: 'Global Stoning Touch on magical ranged (Warlord): magic rtb 1 fully blocked, Stoning -3 fires → 8.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { stoningTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  deathTouchRangedMissileCoM2: {
    desc: 'Death Touch on ranged missile (CoM2): rtb 1 fully blocked, deathTouch -3 vs Res 5 fires per arrow → pFail 0.8 × 10 hp = 8.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { deathTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000 },
  },
  deathTouchRangedMissileWarlord: {
    desc: 'Global Death Touch on ranged missile (Warlord): rtb 1 fully blocked, Death Touch -3 fires → 8.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { deathTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000 },
  },
  deathTouchRangedMagicCoM2: {
    desc: 'Death Touch on magical ranged (CoM2): magic rtb 1 fully blocked, deathTouch -3 vs Res 5 fires → 8.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { deathTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000 },
  },
  deathTouchRangedMagicWarlord: {
    desc: 'Global Death Touch on magical ranged (Warlord): magic rtb 1 fully blocked, Death Touch -3 fires → 8.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { deathTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000 },
  },
  focusMagicMovesStoningOffRangedWarlord: {
    desc: 'Focus Magic moves global Stoning Touch -3 to melee/Thrown: magic 1 becomes 4 but is fully blocked by def 4; ranged touch no longer fires → 0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { focusMagic: true, stoningTouch: -3 } },
    b: { def:4, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  focusMagicMovesDeathOffBreathWarlord: {
    desc: 'Focus Magic moves global Death Touch -3 to melee/Thrown: fire breath 1 becomes 4 but is fully blocked '
        + 'by def 4, and Breath reads only general flags, so the touch rides the unconditional melee call alone '
        + '- one Death -3 attempt vs Res 5, pFail 0.8 x 10 hp = 8.0. A Breath that carried it too would make two '
        + 'attempts, 1 - 0.2^2 = 0.96 x 10 = 9.6, so the Breath exclusion is what the number measures.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { fireBreath: { strength:1, type:'fire' } }, hitChance:70, hp:10, abilities: { focusMagic: true, deathTouch: -3 } },
    b: { def:4, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000 },
  },
  stoningTouchMultipleModernChannelsWarlord: {
    desc: 'Global Stoning Touch joins every attack call: Lightning Breath 1 and Chaos Channels Fire Breath 4 are '
        + 'fully blocked, and the melee call runs unconditionally at melee 0, so three Stoning -3 attempts vs '
        + 'Res 5 average 3 x 0.8 = 2.4 kills x 10 hp = 24.0. Without the two breath channels the melee call '
        + 'alone gives 8.0.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { lightningBreath: { strength:1, type:'lightning' } }, hitChance:70, hp:10, abilities: { ccFireBreath: true, stoningTouch: -3 } },
    b: { figs:4, def:20, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 24.000, sdDmgToB: 6.928, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 24.000, sdIrrDmgToB: 6.928 },
  },
  poisonTouchBasic: {
    version: 'mom_1.31',
    summary: 'Poison Touch 4 against resistance 5 adds poison damage on top of the melee hit.',
    desc: 'Poison Touch: 1 atk (100% hit vs 0 def) + Poison 4 vs Res 5 — 1 + 4 rolls × 50% fail = 3.0',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.992, sdDmgToB: 1.000 },
  },
  poisonPlusMelee: {
    version: 'mom_1.31',
    summary: 'Poison Touch 2 against resistance 5 adds poison damage on top of the melee hit.',
    desc: 'Poison + Melee: 1 atk 100% hit + Poison 2, vs 0 def Res 5 — 1.0 melee + 1.0 poison',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.996, sdDmgToB: 0.707 },
  },
  poisonImmunity: {
    version: 'mom_1.31',
    summary: 'Poison Immunity stops Poison Touch: only the melee hit gets through.',
    desc: 'Poison Immunity: 1 atk (100% hit vs 0 def) + Poison 4 vs Poison Immune — the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { poisonImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.poison':
        'Keep. Inert as a consequence of the assertion rather than despite it: Poison Immunity zeroes the poison term, so removing the poison as well cannot move the melee-only result. The immunity is the live half - ablating it returns poisonTouchBasic\'s 3.0, and poisonTouchBasic differs only in that ability.',
    },
  },
  magicImmunityPoisonTouch: {
    version: 'mom_1.31',
    summary: 'Magic Immunity does not block Poison Touch: poison still adds damage to the melee hit.',
    desc: 'Magic Immunity does NOT block poison (poison is not a magical effect): melee 1 (100% hit vs 0 def) + 4 rolls × Res 5 (50% fail) = 1 + 2.0',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.992, sdDmgToB: 1.000 },
    vacuity: {
      'b.ability.magicImmunity':
        'Keep, and the absence is the rule under test: poison is realm-less, so Magic Immunity does not reach it. poisonTouchBasic differs only in this ability and pins the same 3.0, which is the control; the poison half is live at delta 2.',
    },
  },
  poisonHighRes: {
    version: 'mom_1.31',
    summary: 'Resistance 10 shrugs off Poison Touch: only the melee hit gets through.',
    desc: 'Poison vs High Res: 1 atk (100% hit vs 0 def) + Poison 4 vs Res 10 — immune, the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:10, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: at Res 10 no poison roll can fail, so the result is the melee 1 whatever the poison strength.',
      'a.dosSpecial.poison':
        'Keep. The discriminator is b.res, which candidates() does not enumerate: poisonTouchBasic differs only in b.res 10 -> 5 and pins 3.0. The absence is the subject - Resistance at or above the strength closes the roll.',
    },
  },
  charmedPoisonCoM2: {
    desc: 'Charmed is a roll-only assignment to Resistance 100, even for realm-less Poison: melee is blocked and all four Poison rolls succeed.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 4 } },
    b: { identity: { isHero: true }, def:1, toBlkMod:70, res:0, hp:10, abilities: { charmed: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.poison':
        'Keep. Inert as a consequence of the assertion: Charmed\'s roll-only assignment to Resistance 100 closes every poison save, so the poison strength cannot move a zero. Both live halves carry the claim - ablating b.abilities.charmed or b.identity.isHero=true returns 4.0.',
    },
  },
  charmedPoisonMoM: {
    summary: 'A Charmed Orc Warrior hero\'s resistance bonus stops poison from a weak missile shot.',
    desc: 'Orc Warrior states Charmed as its one extra talent. Its native +30 roll Resistance prevents Poison; the weak missile still has its ordinary minimum hit chance.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    a: { rtbType:'missile', rtb:1, toHitMod:-20, hp:10,
      dosSpecial:{magnitude:4,flags:{stoningTouch:false,deathTouch:false,lifeSteal:false,poison:true,holyBonus:false,resistanceToAll:false}} },
    bUnitName: 'Orc Warrior',
    b: { hero:{rank:'hero',extraTalents:{charmed:1}} },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.024, sdDmgToB: 0.153 },
    vacuity: {
      'a.dosSpecial.poison':
        'Keep. Charmed closes every Poison save, so removing Poison leaves the ordinary missile damage unchanged. The same hero with the legal extra Noble instead of Charmed is heroPoisonWithoutCharmed131.',
    },
  },
  heroPoisonWithoutCharmed131: {
    summary: 'The same Orc Warrior hero with Noble instead of Charmed: poison now rolls against resistance.',
    desc: 'The same Orc Warrior states Noble instead of Charmed as its one extra talent. Poison now reaches the ordinary native Resistance roll.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    a: { rtbType:'missile', rtb:1, toHitMod:-20, hp:10,
      dosSpecial:{magnitude:4,flags:{stoningTouch:false,deathTouch:false,lifeSteal:false,poison:true,holyBonus:false,resistanceToAll:false}} },
    bUnitName: 'Orc Warrior',
    b: { hero:{rank:'hero',extraTalents:{noble:1}} },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.618, sdDmgToB: 0.991 },
  },
  poisonRanged: {
    version: 'mom_1.31',
    summary: 'Poison on a missile attack adds poison damage on top of the ranged hit.',
    desc: 'Poison + Ranged: 1 missile 100% hit + Poison 2 vs 0 def Res 5 — 1.0 ranged + 1.0 poison',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.996, sdDmgToB: 0.707 },
  },
  poisonThrown: {
    version: 'mom_1.31',
    summary: 'Poison rides both the thrown attack and the melee, adding damage in each.',
    desc: 'Poison + Thrown + Melee: 1 thrown + 1 melee (100% hit, 0 def) + Poison 2 × 2 phases vs Res 5 — 2 + 2 poison',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.992, sdDmgToB: 1.000 },
  },
  chaosSpawnPoisonGazeMom: {
    summary: 'Chaos Spawn under Weakness vs gaze-immune defense 50: only Doom Gaze and its poison land.',
    desc: 'DOS roster Chaos Spawn keeps Poison 4 in the common attack flags, so its Multiple Gaze carries four realm-less saves. Weakness suppresses its 1.31 melee call; gaze immunities and Defense 50 leave the unavoidable Doom Gaze 4 plus 2.0 poison EV.',
    version: V_MOM_131,
    aUnitName: 'Chaos Spawn',
    a: { abilities: { weakness: true } },
    b: { atk:0, figs:1, def:50, res:5, hp:99,
      abilities: { stoningImmunity: true, deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.992, sdDmgToB: 1.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A tokenisation artefact: the key names the roster record, its Poison 4 and its Multiple Gaze, none of which candidates() reaches through aUnitName. All three features it does enumerate are live - weakness at delta 2, and each immunity at delta 84.6.',
    },
  },
  stoningTouchBasic: {
    version: 'mom_1.31',
    summary: 'Stoning Touch against resistance 5 usually petrifies the single 10 hit point figure.',
    desc: 'Stoning Touch: 1 atk (100% hit vs 0 def) + Stoning -3 vs Res 5 — pFail 80% stones the 10 HP figure, otherwise the melee 1 → 0.8 × 10 + 0.2 × 1 = 8.2',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.172, sdDmgToB: 3.621, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 7.969, sdIrrDmgToB: 4.023 },
  },
  stoningImmunity: {
    version: 'mom_1.31',
    summary: 'Stoning Immunity stops Stoning Touch: only the melee hit gets through.',
    desc: 'Stoning Immunity: 1 atk (100% hit vs 0 def) + Stoning -3 vs Stoning Immune — the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  stoningMagicImmunity: {
    version: 'mom_1.31',
    summary: 'Magic Immunity stops Stoning Touch: only the melee hit gets through.',
    desc: 'Magic Immunity blocks Stoning: 1 atk (100% hit vs 0 def) + Stoning -3 vs Magic Immune — the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  stoningHighRes: {
    version: 'mom_1.31',
    summary: 'Resistance 13 shrugs off Stoning Touch -3: only the melee hit gets through.',
    desc: 'Stoning vs High Res: 1 atk (100% hit vs 0 def) + Stoning -3 vs Res 13 (effective 10) — immune, the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:13, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: Res 13 against a -3 modifier leaves effective Res 10, so no petrify roll can fail and the result is the melee 1 whatever the modifier.',
      'name-binds-nothing':
        'Keep. The discriminator is b.res, which candidates() does not enumerate: stoningTouchBasic differs only in b.res 13 -> 5 and pins 8.2. The absence is the subject.',
    },
  },
  stoningMultiFig: {
    version: 'mom_1.31',
    summary: 'Four attacking figures with Stoning Touch against four defending figures.',
    desc: 'Stoning Multi-fig: 4 figs × 1 atk (100% hit vs 0 def) + Stoning -1 vs Res 5 (pFail 60%) on 4 figs of 5 hp → E[dmg] = 15.482 (WIZARDS.EXE, tools/attack_compare.js)',
    a: { figs:4, atk:1, toHitMod:70, hp:5, dosSpecial: { magnitude: 1, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:4, def:0, res:5, hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 15.443, sdDmgToB: 4.197, regDmgToB: 4.000, sdRegDmgToB: 0.000, irrDmgToB: 11.953, sdIrrDmgToB: 4.904 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'stoning touch\' and the key says \'stoning multi fig\'. The feature is live, and the discriminators the key does name, a.figs and b.figs, are outside candidates().',
    },
  },
  stoningTouchNegativeResistMoM131: {
    summary: 'Darkness drops a Life defender\'s resistance below 0, so every Stoning Touch roll fails.',
    desc: 'A resistance below 0 (MoM 1.31): Darkness takes the Life defender\'s resistance 0 to -1, which the resistance check reads signed (131:0x9903C) and which fails every d10 roll (131:0x98FFB), so each Stoning -4 roll kills at probability 1, not the 1.5 the unbounded formula gives',
    version: V_MOM_131,
    a: { atk:2, toHitMod:30, hp:5, dosSpecial: { magnitude: 4, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:1, def:1, res:0, hp:3, figs:2 },
    darkness: true,
    expected: { dmgToA: 0.598, sdDmgToA: 0.647, dmgToB: 3.945, sdDmgToB: 0.744, regDmgToB: 0.945, sdRegDmgToB: 0.744, irrDmgToB: 3.000, sdIrrDmgToB: 0.000 },
  },
  stoningTouchMeleeAtkZeroMoM: {
    summary: 'Stoning Touch on a unit with melee strength 0 never gets to roll.',
    desc: 'Touch riders at melee strength 0 (MoM 1.31): BU_ProcessAttack aborts the call before its '
        + 'rider dispatcher, so Stoning -7 vs Res 0 never rolls. The exclusion is the rule under test.',
    version: V_MOM_131,
    a: { atk:0, toHitMod:70, hp:10, dosSpecial: { magnitude: 7, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: with the melee call aborted there is no rider dispatch at all, so nothing the fixture configures can move the zero.',
      'a.dosSpecial.stoningTouch':
        'Keep, and the absence is the rule under test. The discriminator is a.atk 0 together with the version: BU_ProcessAttack aborts before its rider dispatcher in MoM 1.31, and the CoM2 and Warlord twins stoningTouchMeleeAtkZeroCoM2/Warlord run the same card to 10.0 because ApplyAttack is issued unconditionally there.',
    },
  },
  stoningTouchMeleeAtkZeroCoM2: {
    desc: 'Touch riders at melee strength 0 (CoM2): ApplyAttack is issued unconditionally and its riders '
        + 'test no strength, so Stoning -7 vs Res 0 kills the 10 HP figure with 0 physical damage → 10.0',
    version: V_COM2,
    a: { atk:0, hitChance:70, hp:10, abilities: { stoningTouch: -7 } },
    b: { def:0, res:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 10.000, sdIrrDmgToB: 0.000 },
  },
  stoningTouchMeleeAtkZeroWarlord: {
    desc: 'Touch riders at melee strength 0 (Warlord): the same unconditional melee call → 10.0',
    version: V_WARLORD,
    a: { atk:0, hitChance:70, hp:10, abilities: { stoningTouch: -7 } },
    b: { def:0, res:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 10.000, sdIrrDmgToB: 0.000 },
  },
  stoningGazeBasic: {
    version: 'mom_1.31',
    summary: 'A Stoning Gaze against one figure: petrification plus the gaze\'s small physical attack.',
    desc: 'Stoning Gaze: Gaze -3 + 1 ranged vs 1 fig Res 5, 10 hp — stoning 0.8×10 = 8.0 plus the physical 1 at 30% = 0.3, clipped at the 10 HP pool, = 8.06',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.029, sdDmgToB: 3.908, regDmgToB: 0.299, sdRegDmgToB: 0.458, irrDmgToB: 7.969, sdIrrDmgToB: 4.023 },
  },
  stoningGazeMultiFig: {
    version: 'mom_1.31',
    summary: 'A Stoning Gaze against four figures: each figure rolls against petrification.',
    desc: 'Stoning Gaze Multi-fig: Gaze -1 + 1 ranged vs 4 figs Res 5, 5hp — stoning 4×0.6×5 = 12.0 plus the physical 0.3, clipped at the 20 HP pool, = 12.261',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:4, res:5, hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.214, sdDmgToB: 4.861, regDmgToB: 0.299, sdRegDmgToB: 0.458, irrDmgToB: 11.953, sdIrrDmgToB: 4.904 },
  },
  stoningGazeStrengthZeroNoKill: {
    version: 'mom_1.31',
    summary: 'A Stoning Gaze with ranged strength 0 kills nothing.',
    desc: 'MoM 1.31: a gaze call with ranged strength 0 runs its stoning kill loop (131:0x99D97..0x99E0F) into `local_damage` and then returns at its strength abort (0x99ED4), before the per-figure loop that adds `local_damage` to the damage of the call (0x9A544..0x9A566), so the gaze kills nothing. The attack instrument agrees.',
    a: { rtbType:'gaze_stoning', rtb:0, atk:0, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:2, atk:0, def:0, res:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  stoningGazeBilateral: {
    version: 'mom_1.31',
    summary: 'Both units have Stoning Gaze; the defender\'s gaze fires only if it survives the attacker\'s.',
    desc: 'Bilateral Gaze: both -3 + 1 ranged, Res 5 — A gaze 8.06; B gaze fires on B\'s 20% survival for 0.2×8.06 = 1.612',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, res:5, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { rtbType:'gaze_stoning', rtb:1, hp:10, res:5, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 1.631, sdDmgToA: 3.680, dmgToB: 8.029, sdDmgToB: 3.908, regDmgToA: 0.061, sdRegDmgToA: 0.239, irrDmgToA: 1.619, sdIrrDmgToA: 3.683, regDmgToB: 0.299, sdRegDmgToB: 0.458, irrDmgToB: 7.969, sdIrrDmgToB: 4.023 },
  },
  stoningGazeImmunity: {
    version: 'mom_1.31',
    summary: 'Stoning Immunity stops the petrification, but the gaze\'s physical attack still hits.',
    desc: 'Stoning Gaze vs Stoning Immunity — stoning blocked, but physical 1 ranged still hits (0.3)',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'a.dosSpecial.magnitude':
        'Keep. Inert as a consequence of the assertion: Stoning Immunity removes the kill roll, leaving only the hidden physical gaze 0.300, which the gaze modifier does not size. The immunity is the live half - stoningGazeBasic differs only in that ability and pins 8.060.',
    },
  },
  stoningGazeMagicImmunity: {
    version: 'mom_1.31',
    summary: 'Magic Immunity stops both the stoning roll and the gaze\'s physical attack.',
    desc: 'Magic Immunity vs stoning gaze: MI blocks physical gaze (def 50) AND skips the stoning roll → 0 dmg',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.magnitude':
        'Keep. Inert as a consequence of the assertion, and a stronger one than stoningGazeImmunity\'s: Magic Immunity removes the kill roll and raises Defense to 50, so even the hidden physical component is blocked and the modifier has nothing left to size. The immunity is live at delta 8.06.',
    },
  },
  deathGazeBasic: {
    version: 'mom_1.31',
    summary: 'A Death Gaze against one figure: instant death plus the gaze\'s small physical attack.',
    desc: 'Death Gaze: Gaze -3 + 1 ranged vs 1 fig Res 5, 10 hp — death 8.0 + physical 0.06 = 8.06',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.029, sdDmgToB: 3.908, regDmgToB: 8.268, sdRegDmgToB: 4.049 },
  },
  deathGazeMultiFig: {
    version: 'mom_1.31',
    summary: 'A Death Gaze against four figures: each figure rolls against death.',
    desc: 'Death Gaze Multi-fig: Gaze -1 + 1 ranged vs 4 figs Res 5, 5hp — death 12.0 + physical ~0.26',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:4, res:5, hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.214, sdDmgToB: 4.861, regDmgToB: 12.252, sdRegDmgToB: 4.925 },
  },
  deathGazeDeathImmunity: {
    version: 'mom_1.31',
    summary: 'Death Immunity stops the death rolls, but the gaze\'s physical attack still hits.',
    desc: 'Death Gaze vs Death Immunity — death blocked, but physical 1 ranged still hits (0.3)',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'a.dosSpecial.magnitude':
        'Keep. Inert as a consequence of the assertion: Death Immunity removes the kill roll, leaving only the hidden physical gaze 0.300, which the gaze modifier does not size. The immunity is live at delta 7.76.',
    },
  },
  deathGazeMagicImmunity: {
    version: 'mom_1.31',
    summary: 'Magic Immunity stops both the Death Gaze kill and the gaze\'s physical attack.',
    desc: 'Magic Immunity blocks Death Gaze kill AND physical gaze ranged (def set to 50) — 0 dmg',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.magnitude':
        'Keep. Inert as a consequence of the assertion: Magic Immunity removes the kill roll and raises Defense to 50, so the hidden physical component goes too and the modifier has nothing left to size. The immunity is live at delta 8.06.',
    },
  },
  deathGazeStoningImmunityNotBlocked: {
    version: 'mom_1.31',
    summary: 'Stoning Immunity does not block Death Gaze: it has full effect.',
    desc: 'Stoning Immunity does NOT block Death Gaze — full effect (8.0 + 0.06)',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.029, sdDmgToB: 3.908, regDmgToB: 8.268, sdRegDmgToB: 4.049 },
    vacuity: {
      'b.ability.stoningImmunity':
        'Keep, and the absence is the rule under test: the two kill loops take separate immunities, so Stoning Immunity does not reach a death gaze. deathGazeBasic differs only in this ability and pins the same 8.060, which is the control; the gaze half is live at delta 2.91.',
    },
  },
  deathGazeHighRes: {
    version: 'mom_1.31',
    summary: 'Resistance 13 stops Death Gaze\'s kill; only the physical gaze attack lands.',
    desc: 'Death Gaze vs High Res: Death Gaze -3 vs Res 13 (effective 10) — kill blocked, physical 0.3 (unreduced)',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:13, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: Res 13 against a -3 modifier leaves effective Res 10, so no kill roll can fail and only the hidden physical 0.300 remains.',
      'a.dosSpecial.magnitude':
        'Keep. The discriminator is b.res, which candidates() does not enumerate: deathGazeBasic differs only in b.res 13 -> 5 and pins 8.060. The absence is the subject, and 0.300 rather than 0 is the second half of the claim - a blocked kill does not reduce the physical component.',
    },
  },
  combinedStoningDeathGaze: {
    version: 'mom_1.31',
    summary: 'Chaos Spawn-style combined stoning and death gaze against one 10 hit point figure.',
    desc: 'Chaos-Spawn-style combined gaze: type 104, strength 1, special value 3 vs Res 5, 10 hp — effective Res 2, so each kill roll fails 80% of the time. The two loops are independent and both charge the figure\'s full 10 hp, into different buckets, so the phase-internal total is 1 + 10·S + 10·D with S,D ~ Bernoulli(0.8): 1 at p=0.04, 11 at p=0.32, 21 at p=0.64, expectation 1 + 8 + 8 = 17, split irreversible 8 / regular 9. Published clipped at the 10 HP pool: 0.04×1 + 0.96×10 = 9.640. NOT a guard on the double charge — the clip absorbs it, and a one-charge-per-figure model publishes the same 9.640. combinedStoningDeathGazeUnclipped below is the fixture that pins it.',
    a: { rtbType:'gaze_multiple', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.629, sdDmgToB: 1.790, regDmgToB: 8.969, sdRegDmgToB: 4.023, irrDmgToB: 7.969, sdIrrDmgToB: 4.023 },
  },
  combinedStoningDeathGazeUnclipped: {
    version: 'mom_1.31',
    summary: 'Game bug: a figure failing both the stoning and death gaze rolls has its hit points counted twice.',
    desc: 'The guard on the double charge: the same combined type-104 gaze as combinedStoningDeathGaze, moved to a pool the clip cannot hide it in. Special value 3 vs Res 12 leaves effective Res 9, so each loop fails 10% per defending figure, and 8 figures × 10 hp is an 80 HP pool. Both loops run 0..Cur_Figures−1 over the same unreduced 8, so S,D ~ Binomial(8, 0.1) independently: the stoning loop charges 10·S into irreversible (mean 8) and the death loop 10·D into regular, alongside the doom 1 (mean 9). Total 1 + 10·(S+D) with S+D ~ Binomial(16, 0.1) = 1 + 16 = 17.000; only 6.1e-5 of the mass reaches the 80 pool, costing 0.000125. One charge per figure — 1−0.9² = 0.19 per figure, 8 × 0.19 × 10 + 1 — would publish 16.20.',
    a: { rtbType:'gaze_multiple', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:8, res:12, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.937, sdDmgToB: 11.978, regDmgToB: 8.969, sdRegDmgToB: 8.471, irrDmgToB: 7.969, sdIrrDmgToB: 8.471 },
  },
  hiddenGazePerAttackerFigure: {
    version: 'mom_1.31',
    summary: 'A gaze\'s physical attack is rolled once per attacking figure.',
    desc: 'The hidden gaze component is rolled once per ATTACKING figure (it sits inside BU_ProcessAttack\'s per-figure loop): 4 figs × 3 str × 100% hit vs Defense 0 = 12. Would be 3 if it fired only once.',
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:3, figs:4, atk:0, hp:10, abilities: {  } },
    b: { atk:0, def:0, hp:20, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. The discriminators are a.figs and a.rtb, which candidates() does not enumerate - 4 figures at strength 3 is the 12, and the claim is that it would be 3 if the hidden component fired once per attack. The one feature enumerated, b.abilities.stoningImmunity, is live at delta 8 and is there to isolate the hidden component from the kill rolls.',
    },
  },
  hiddenGazeStoningKillsPerDefenderFigure: {
    version: 'mom_1.31',
    summary: 'Gaze kill rolls are made once per defending figure, however many figures attack.',
    desc: 'The kill rolls, by contrast, are once per DEFENDING figure and resolve once per attack regardless of attacker figures. 2 attacker figs vs 4 defender figs × 5 hp; Stoning −5 vs Res 5 → effRes 0, every figure dies = 20, and the physical 2 rides on top inside the phase; the published total clips at the 20 HP pool = 20. Scaling kills by the attacker instead would kill only 2 figures → 12.',
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:1, figs:2, atk:0, hp:10, dosSpecial: { magnitude: 5, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:4, atk:0, def:0, res:5, hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 20, sdDmgToB: 0.000, regDmgToB: 2.000, sdRegDmgToB: 0.000, irrDmgToB: 20.000, sdIrrDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'stoning gaze\' and the key says \'gaze stoning\'. The feature is live, and the figure counts the key does name are outside candidates().',
    },
  },
  hiddenGazeIgnoresWeaponImmunity: {
    version: 'mom_1.31',
    summary: 'Weapon Immunity never protects against a gaze\'s physical attack.',
    desc: 'Weapon Immunity can never apply to a gaze — the immunity-mask builder admits bit 0x100 only for ranged_type/10 < 3, and gaze is 103-105. Normal-unit attacker with a normal weapon vs Weapon Immunity: still the full 5, not the Defense-10 floor.',
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:5, atk:0, hp:10, abilities: {  } },
    b: { atk:0, def:0, hp:20, abilities: { stoningImmunity: true, weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the immunity-mask builder admits the Weapon bit only for ranged_type/10 < 3 and gaze is 103-105, so Weapon Immunity can never reach a gaze. The other half is live - ablating b.abilities.stoningImmunity moves 5 to 20, which shows the fixture is otherwise wired up.',
    },
  },
  // The hidden component is the shared `.ranged` byte, and the recompute floors that byte once
  // with an ungated `if (bu->ranged < 0) bu->ranged = 0` (131:0x90B2F 160:= com1:0x90B54). A
  // gaze template shipping strength 0 — Gorgons and Night Stalker both do — therefore keeps
  // whatever an earlier write put in the byte, and the delivery path reads that same byte
  // (`attack_strength = bu->ranged`, 131:0x99B0B). The pair below raises it two different ways.
  hiddenGazeLevelLadderNeedsStrength: {
    version: 'mom_1.31',
    summary: 'Level bonuses do not raise a gaze of strength 0, so the gaze does nothing.',
    desc: 'Exclusion the engine makes: every ranged step of MoM\'s level ladder is `if (bu->ranged > 0) bu->ranged++` — 131:0x8FA8E, 0x8FAD4, 0x8FB21 on the six-step normal ladder and 0x8F8FB, 0x8F935, 0x8F961, 0x8F994, 0x8F9C7 on the nine-step hero one — so Champion\'s +3 never reaches a gaze template that ships strength 0, and 1.31\'s effective-strength gaze test then suppresses the gaze outright: 0. `doomGazeLevelLadderMoM` is the positive twin, where the same ladder does reach a gaze whose byte carries strength. Applying the ladder ungated would give 3.',
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:0, atk:0, hp:10, level:'elite', abilities: { warlordRetort: true, crusade: true } },
    b: { atk:0, def:0, res:50, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the level ladder never reaches this record, so no level the fixture sets can move the zero.',
      'a.level=elite':
        'Keep, and the absence is the rule under test. Every ranged step of MoM\'s ladder is gated `if (bu->ranged > 0)`, so Champion\'s +3 never reaches a gaze template shipping strength 0 and 1.31\'s effective-strength gaze test then suppresses the gaze outright. doomGazeLevelLadderMoM is the positive twin, where the same ladder does reach a gaze whose byte carries strength; run the ladder ungated and this fixture returns 3.',
      'a.ability.warlordRetort':
        'Keep, as a.level=elite: the Warlord retort is one of the three statements that make the card Champion.',
      'a.ability.crusade':
        'Keep, as a.level=elite: Crusade is one of the three statements that make the card Champion.',
    },
  },
  // One byte, one gate. Each preset below names the test its own block makes on `bu->ranged`,
  // and each is red against a static `baseGazeRanged > 0` gate on the gaze arm.
  hiddenGazeTakesBlackChannelsTypeGate: {
    version: 'mom_1.31',
    summary: 'Black Channels raises a strength 0 Stoning Gaze to 1, so its physical attack hits.',
    desc: 'Black Channels writes the shared byte under `if (bu->ranged_type != RAT_NONE) bu->ranged += 1` (131:0x8F437) — the -1 sentinel, not a strength test — so a stoning-gaze template shipping strength 0 reaches 1 and the terminal floor keeps it: 1 hidden damage at 100% To Hit vs Defense 0. Res 50 puts the petrify roll out of reach; melee stays 0 because the card carries no melee attack. Asking the byte\'s strength instead of its type gives 0.',
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:0, atk:0, hp:10, abilities: { blackChannels: true } },
    b: { atk:0, def:0, res:50, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1, sdDmgToB: 0.000 },
  },
  hiddenGazeTakesBlackPrayerUngatedCoM: {
    desc: 'CoM 1: Focus Magic\'s arm 1 raises the strength-0 gaze template\'s shared byte to 3 (com1:0x8F82D), then Black Prayer\'s `bu->ranged--` (com1:0x9054A) reaches it with no strength or type test at all, leaving 2 hidden damage at 100% To Hit vs Defense 0. Res 50 puts the petrify roll out of reach. A decrement that reached the ranged projection and not the gaze one would give 3.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:0, atk:0, hp:10, abilities: { focusMagic: true, blackPrayer: true } },
    b: { atk:0, def:0, res:50, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2, sdDmgToB: 0.000 },
  },
  hiddenGazeMindStormFlooredCoM: {
    desc: 'CoM 1: Focus Magic raises the same strength-0 gaze template to 3, then Mind Storm\'s unconditional `bu->ranged -= 5` (com1:0x906D1) drives that one byte to -2 and the terminal floor (com1:0x90B54) settles it at 0, so nothing is delivered. A decrement that missed the gaze view would deliver 3.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:0, atk:0, hp:10, abilities: { focusMagic: true, mindStorm: true } },
    b: { atk:0, def:0, res:50, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  holyBonusNeedsRangedStrengthCoM: {
    desc: 'Exclusion the engine makes: CoM 1\'s Holy Bonus ranged half is `if (bu->ranged > 0) bu->ranged += cl` (com1:0x900E8), a live-strength test on the shared byte and not a type test, so a Missile record carrying a projectile type at strength 0 takes nothing and fires for 0. Treating any typed slot as live, as the general dead-slot rule does, hands it Holy Bonus 2 for 2.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:0, atk:0, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    b: { atk:0, def:0, hp:10 },
    // The tick is the measuring instrument, not a configuration slip: a typed slot left at
    // strength 0 carries no conventional ranged attack, and the expected 0 assumes the engine's
    // click then makes the melee exchange. Hand the slot the Holy Bonus 2 this fixture says it
    // must not take and the volley fires for 2. The game's click makes it the melee exchange
    // (Battle_Unit_Attack, 131:0x9AE55, com1:=), which the Ranged attack Ruling refuses
    // (CLAUDE.md), and `tools/attack_compare.js` agrees.
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the record is not live enough for the bonus to attach, so nothing the fixture configures can move the zero.',
      'a.dosSpecial.holyBonus':
        'Keep, and the absence is the rule under test. CoM 1\'s Holy Bonus ranged half is `if (bu->ranged > 0) bu->ranged += cl` (com1:0x900E8), a live-strength test on the shared byte rather than a type test, so a Missile record typed at strength 0 takes nothing. Treating any typed slot as live, as the general dead-slot rule does, hands it Holy Bonus 2 and returns 2.',
    },
  },
  hiddenGazeKeepsFocusMagicRaiseCoM: {
    desc: 'CoM 1: Focus Magic\'s arm 1 admits a gaze template with no strength test (com1:0x8F825, +3 at com1:0x8F82D), so a stoning gaze shipping strength 0 — Gorgons on the shipped roster — reaches 3, and the terminal floor keeps it for 3 hidden damage at 100% To Hit vs Defense 0. Res 50 puts the petrify roll out of reach. Reading the template\'s base strength at the floor throws the +3 away for 0, which is also what removing Focus Magic gives.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:0, atk:0, hp:10, abilities: { focusMagic: true } },
    b: { atk:0, def:0, res:50, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3, sdDmgToB: 0.000 },
  },
  // Doom Gaze is ranged_type 104, whose damage is the shared strength slot, and 104 runs the
  // stoning and death kill loops as well. Res 10 makes every kill save succeed (effective
  // res >= 10 is a certain pass), which isolates the doom damage; doomGazeChaosSpawn below is
  // the paired test of the kill rolls themselves.
  doomGazeBasic: {
    version: 'mom_1.31',
    summary: 'Doom Gaze 4 deals exactly 4 damage: no to-hit or defense rolls.',
    desc: 'Doom Gaze 4 vs 10 hp — exact 4 damage, no rolls, no defense. Res 10 suppresses 104\'s kill rolls so only the doom damage lands.',
    a: { rtbType:'gaze_multiple', rtb:4, hp:10 },
    b: { def:10, res:10, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminators are rtbType and rtb, which candidates() does not enumerate: type 104 delivers its shared strength as exact doom damage with no roll and no Defense subtraction, and doomGazeKill differs only in a.rtb 4 -> 12 and pins 10. Res 10 and def 10 are there to suppress the kill rolls and the physical component so the doom total is the only thing measured.',
    },
  },
  doomGazeMagicImmunity: {
    version: 'mom_1.31',
    summary: 'Doom Gaze ignores Magic Immunity and still deals exactly 4 damage.',
    desc: 'Doom Gaze 4 vs Magic Immune 10 hp — doom gaze ignores Magic Immunity, exact 4 damage.',
    a: { rtbType:'gaze_multiple', rtb:4, hp:10 },
    b: { def:10, res:10, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Magic Immunity has nothing to act on here, so the one feature the fixture adds to doomGazeBasic cannot move the number.',
      'b.ability.magicImmunity':
        'Keep, and the absence is the rule under test: doom damage is assigned rather than rolled, so Magic Immunity has no roll to close and no Defense term to raise against it. doomGazeBasic differs only in this ability and pins the same 4, which is the control.',
    },
  },
  doomGazeKill: {
    version: 'mom_1.31',
    summary: 'Doom Gaze 12 overkills a 10 hit point defender.',
    desc: 'Doom Gaze 12 vs 10 hp — exact 12 damage inside the phase, which kills the unit; the published total clips at the 10 HP pool.',
    a: { rtbType:'gaze_multiple', rtb:12, hp:10 },
    b: { def:10, res:10, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000, regDmgToB: 12.000, sdRegDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminator is a.rtb, which candidates() does not enumerate: strength 12 against a 10 HP pool is the overkill case, and doomGazeBasic differs only in a.rtb 12 -> 4 and pins 4. The phase publishes its total clipped at the pool, so the expectation sits at 10.',
    },
  },
  doomGazeChaosSpawn: {
    version: 'mom_1.31',
    summary: 'Chaos Spawn\'s gaze: Doom Gaze plus stoning and death rolls; a figure can be counted twice.',
    desc: 'Chaos Spawn gaze suite: type 104 with strength 4 and special value 4 — doom exact 4; effective Res 8, so stoning and death each fail 20% per defending figure. The two loops are sequential and mutually blind, both bounded by the same unreduced 4 figures, so a figure failing both is charged twice: S,D ~ Binomial(4, 0.2) independently, 5·S into irreversible (mean 4) and 4 + 5·D into regular (mean 8). Total 4 + 5·N with N = S + D ~ Binomial(8, 0.2): 4 at 0.16777, 9 at 0.33554, 14 at 0.29360, 19 at 0.14680, and 0.05628 of the mass at 24 or more, published clipped at the 20 HP pool. E = 11.716.',
    a: { rtbType:'gaze_multiple', rtb:4, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:4, res:12, hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.689, sdDmgToB: 5.062, regDmgToB: 7.984, sdRegDmgToB: 3.994, irrDmgToB: 3.984, sdIrrDmgToB: 3.994 },
  },
  // The doom damage's figure bound is the sharpest MoM/CoM2 divergence in the gaze block, so the
  // three presets below are one paired set: the DOS builds assign `hits = attack_strength` inside
  // BU_ProcessAttack's per-attacker-figure loop, while CoM2/Warlord call ApplyAttack with a
  // literal 1 for Doom Gaze alone. Res 10 suppresses 104's kill rolls and the 50 hp defender
  // keeps the cap out of the measurement, so the number is the doom total and nothing else.
  doomGazePerAttackerFigureMoM: {
    summary: 'Doom Gaze is delivered once per attacking figure: three figures triple it.',
    desc: 'Doom Gaze is delivered once per ATTACKING figure in MoM 1.31: 3 figs x strength 4 = 12. One figure would be 4, which is what the same fixture reports on CoM2.',
    version: V_MOM_131,
    a: { rtbType:'gaze_multiple', rtb:4, figs:3, hp:10 },
    b: { def:10, res:10, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminators are a.figs and the version, which candidates() does not enumerate. It is one of a three-preset set: the DOS builds assign hits = attack_strength inside BU_ProcessAttack\'s per-attacker-figure loop, so 3 figures deal 12, and doomGazeOncePerAttackCoM2 runs the same shape to 4 because CoM2 passes a literal figure count of 1.',
    },
  },
  doomGazePerAttackerFigureCoM: {
    desc: 'CoM 6.08 shares MoM\'s per-figure doom delivery — its automatic-damage arm sits at the same 0x9A1E6 site inside the same loop — so 3 figs x strength 4 = 12 here too. CoM 1 reaches the arm through its own marker test, which the Multiple Gaze setup always sets, so the full strength is taken rather than the halved one.',
    version: V_COM,
    a: { rtbType:'gaze_multiple', rtb:4, figs:3, hp:10 },
    b: { def:10, res:10, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12, sdDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The discriminators are a.figs and the version, which candidates() does not enumerate. It is the CoM 1 member of the same three-preset set, and it carries its own claim beyond doomGazePerAttackerFigureMoM\'s: CoM 1 reaches the automatic-damage arm through a marker test the Multiple Gaze setup always sets, so the full strength is taken rather than the halved one.',
    },
  },
  doomGazeOncePerAttackCoM2: {
    desc: 'CoM2 passes a literal figure count of 1 for Doom Gaze, so the same 3-figure gazer at strength 4 deals 4, not the 12 the DOS members of this set report. The two kill-roll gazes beside it do pass LivingFigures, which is why this is a Doom-Gaze-only difference.',
    version: V_COM2,
    a: { figs:3, hp:10, abilities: { doomGaze: 4 } },
    b: { def:10, res:10, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000 },
  },
  lifeStealBasic: {
    version: 'mom_1.31',
    summary: 'Life Steal -3 against resistance 5 drains extra damage on top of the melee hit.',
    desc: 'Life Steal: 1 atk (100% hit vs 0 def) + Life Steal -3 vs Res 5 — effective res 2, 1 + sum(1..8)/10 = 1 + 3.6 = 4.6',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:20 },
    expected: { dmgToA: -3.586, sdDmgToA: 2.732, dmgToB: 4.586, sdDmgToB: 2.732, regDmgToA: 0.000, sdRegDmgToA: 0.000, healToA: 3.586, sdHealToA: 2.732, regDmgToB: 1.000, sdRegDmgToB: 0.000, undDmgToB: 3.586, sdUndDmgToB: 2.732 },
  },
  lifeStealRangedMoM131: {
    summary: 'Life Steal on a missile attack drains extra damage against resistance 5.',
    desc: 'MoM 1.31 ranged missile Life Steal -3 against Resistance 5. WIZARDS.EXE enumeration checked with tools/attack_compare.js.',
    version: V_MOM_131,
    a: { atk:0, rtbType:'missile', rtb:1, toHitMod:70,
      hp:10, dosSpecial:{magnitude:3,flags:{stoningTouch:false,deathTouch:false,
        lifeSteal:true,poison:false,holyBonus:false,resistanceToAll:false}} },
    b: { def:0,res:5,hp:20 },
    rangedCheck:true,rangedDist:2,
    expected: { dmgToA: -3.586, sdDmgToA: 2.732, dmgToB: 4.586, sdDmgToB: 2.732, regDmgToA: 0.000, sdRegDmgToA: 0.000, healToA: 3.586, sdHealToA: 2.732, regDmgToB: 1.000, sdRegDmgToB: 0.000, undDmgToB: 3.586, sdUndDmgToB: 2.732 },
  },
  lifeStealDeathImmune: {
    version: 'mom_1.31',
    summary: 'Death Immunity stops Life Steal: only the melee hit gets through.',
    desc: 'Life Steal vs Death Immunity: 1 atk (100% hit vs 0 def) + Life Steal -3 vs Death Immune — the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.lifeSteal':
        'Keep. Inert as a consequence of the assertion rather than despite it: Death Immunity closes the drain, so the drain\'s own modifier cannot move the melee-only result. The immunity is the live half at delta 3.6: lifeStealBasic pins 4.6 against this 1.0.',
    },
  },
  lifeStealMagicImmune: {
    version: 'mom_1.31',
    summary: 'Magic Immunity stops Life Steal: only the melee hit gets through.',
    desc: 'Life Steal vs Magic Immunity: 1 atk (100% hit vs 0 def) + Life Steal -3 vs Magic Immune — the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.lifeSteal':
        'Keep. Inert as a consequence of the assertion: Magic Immunity closes the drain, so its modifier cannot move the melee 1. The immunity is the live half at delta 3.6: lifeStealBasic pins 4.6 against this 1.0.',
    },
  },
  lifeStealHighRes: {
    version: 'mom_1.31',
    summary: 'Resistance 13 shrugs off Life Steal -3: only the melee hit gets through.',
    desc: 'Life Steal vs High Res: 1 atk (100% hit vs 0 def) + Life Steal -3 vs Res 13 (effective 10) — immune, the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:13, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: Res 13 against a -3 modifier leaves effective Res 10, which no drain roll can beat, so the result is the melee 1 whatever the modifier.',
      'a.dosSpecial.lifeSteal':
        'Keep. The discriminator is b.res, which candidates() does not enumerate; lifeStealNegativeRes and lifeStealNoMod are the same shape at Res 0 and modifier 0. The absence is the subject - Resistance at or above the reach of the roll closes it.',
    },
  },
  lifeStealNoMod: {
    version: 'mom_1.31',
    summary: 'Life Steal with no resistance modifier against resistance 5, healing the undamaged attacker.',
    desc: 'Life Steal at modifier 0 against Resistance 5 (MoM 1.31): the game-weighted drain mean is 1.494, plus 1 certain melee damage against Defense 0 gives 2.494. The drain is undeath damage and heals the undamaged attacker into Extra Hits; without Life Steal the total is 1.000. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 0, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:20 },
    expected: { dmgToA: -1.494, sdDmgToA: 1.802, dmgToB: 2.494, sdDmgToB: 1.802, regDmgToA: 0.000, sdRegDmgToA: 0.000, healToA: 1.494, sdHealToA: 1.802, regDmgToB: 1.000, sdRegDmgToB: 0.000, undDmgToB: 1.494, sdUndDmgToB: 1.802 },
  },
  lifeStealNegativeRes: {
    version: 'mom_1.31',
    summary: 'Life Steal -3 against resistance 0: every roll drains.',
    desc: 'Life Steal -3 vs Res 0: 1 atk (100% hit vs 0 def) + effective res -3, so every roll drains 4..13 equally; E[dmg] = 1 + 8.5 = 9.5',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:0, hp:20 },
    expected: { dmgToA: -8.484, sdDmgToA: 2.878, dmgToB: 9.484, sdDmgToB: 2.878, regDmgToA: 0.000, sdRegDmgToA: 0.000, healToA: 8.484, sdHealToA: 2.878, regDmgToB: 1.000, sdRegDmgToB: 0.000, undDmgToB: 8.484, sdUndDmgToB: 2.878 },
  },
  lifeStealFirstStrikeExtraHitsMoM131: {
    summary: 'First Strike Life Steal heals the attacker past full, so the Death Touch counter kills more.',
    desc: 'The heal reaches the counterattack. A’s First Strike melee (`BU_AttackTarget`, combat.c 131:0x9972A) drains each of its two figures’ margin over B’s Death resistance 2 at −3, 2..11 per roll, and `Battle_Unit_Heal(attacker, i, 1)` (131:0x9A196) banks each on the undamaged record as Extra Hits, i/2 per heal rounded down, which the rebuild adds to A’s hits. When B survives, its counter (131:0x99823) kills an A figure with Death Touch (A’s Resistance 0 at −4 always fails) worth A’s hits as the heals left them, 5 plus the Extra Hits: 7..10 against A’s 10. Read at the click’s 5 hits instead, the counter would deal A 0.927 rather than 1.489. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_131,
    a: { figs:2, atk:1, hp:5, res:0, abilities: { firstStrike: true }, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:1, def:0, res:2, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: -10.480, sdDmgToA: 6.582, dmgToB: 9.552, sdDmgToB: 1.131, regDmgToA: 1.489, sdRegDmgToA: 3.226, healToA: 11.969, sdHealToA: 4.008, regDmgToB: 0.598, sdRegDmgToB: 0.647, undDmgToB: 12.969, sdUndDmgToB: 4.070 },
  },
  lifeStealCounterExtraHitsMoM131: {
    summary: 'The defender\'s Life Steal counter heals it past full before the attacker\'s Death Touch melee.',
    desc: 'The defender’s heal reaches the attacker’s melee. MoM 1.31 makes B’s counter (`BU_AttackTarget`, combat.c 131:0x99823) before A’s melee (131:0x99939). The counter’s three figures drain from A (Resistance 5 at −3, 1..8 per roll) and `Battle_Unit_Heal(attacker, i, 1)` (131:0x9A196) banks each on B’s undamaged record as Extra Hits, i/3 per heal rounded down. A’s melee then kills a B figure with Death Touch (B’s Resistance 0 at −4 always fails) worth B’s hits as the heals left them, 5 plus the Extra Hits. Read at the click’s 5 hits instead, A’s melee would deal B 5.3 rather than 7.988. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points B’s record gained.',
    version: V_MOM_131,
    a: { atk:1, res:5, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:3, atk:1, def:0, res:0, hp:5, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 8.786, sdDmgToA: 2.145, dmgToB: -0.080, sdDmgToB: 2.915, regDmgToA: 0.896, sdRegDmgToA: 0.793, undDmgToA: 10.758, sdUndDmgToA: 4.731, regDmgToB: 7.988, sdRegDmgToB: 1.510, healToB: 8.068, sdHealToB: 4.318 },
  },
  lifeStealRestoresFigureMoM131: {
    summary: 'First Strike Life Steal brings a dead figure back before the Death Touch counterattack.',
    desc: 'A heal that restores a figure. A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. Its First Strike melee drains 1..6 per roll (B’s Resistance 6 at −2), and `Battle_Unit_Heal(attacker, i, 1)` (combat.c 131:0x9A196) heals A’s record: the regular damage first, then, as the front figure’s damage goes below zero, the dead figure comes back (131:0x7FE00) and what is left over is banked as Extra Hits. B’s counter (131:0x99823) kills an A figure with Death Touch worth A’s hits as the heals left them. Read at the click’s record instead, the counter would deal A 3.599 rather than 3.785. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_131,
    a: { figs:3, atk:1, hp:4, res:2, dmg:5, abilities: { firstStrike: true }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:1, def:1, res:6, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: -0.430, sdDmgToA: 3.509, dmgToB: 4.536, sdDmgToB: 2.977, regDmgToA: 5.495, sdRegDmgToA: 2.772, healToA: 4.215, sdHealToA: 2.747, regDmgToB: 0.419, sdRegDmgToB: 0.576, undDmgToB: 4.184, sdUndDmgToB: 3.062 },
  },
  lifeStealRestoresFigureCP160: {
    summary: 'CP 1.60: a Life Steal heal that brings a figure back banks no Extra Hits from what is left over.',
    desc: 'lifeStealRestoresFigureMoM131 in CP 1.60. A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. Its First Strike melee drains 1..6 per roll (B’s Resistance 6 at −2), and `Battle_Unit_Heal(attacker, i, 1)` heals A’s record. Where the heal brings the dead figure back and leaves a positive remainder on the front figure, CP 1.60 stores that remainder as `front_figure_damage` and clears the low byte of its local (combat.c, 160:0x7FE5B), so the remainder adds no Extra Hits; 1.31 also banks it, remainder / 3 per heal. B’s Death Touch counter then kills an A figure worth A’s hits as the heals left them. With 1.31’s Extra Hits, A would take 3.785 and heal 4.215. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_CP,
    a: { figs:3, atk:1, hp:4, res:2, dmg:5, abilities: { firstStrike: true }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:1, def:1, res:6, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: -0.115, sdDmgToA: 3.487, dmgToB: 4.536, sdDmgToB: 2.977, regDmgToA: 5.361, sdRegDmgToA: 2.702, healToA: 3.766, sdHealToA: 2.629, regDmgToB: 0.419, sdRegDmgToB: 0.576, undDmgToB: 4.184, sdUndDmgToB: 3.062 },
  },
  lifeStealStonedFigureMoM131: {
    summary: 'A Life Steal heal brings back a dead figure although Stoning Touch has stoned another earlier in the same click.',
    desc: 'A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. B’s counter (`BU_AttackTarget`, combat.c 131:0x99823) comes before A’s melee, and its Stoning Touch (A’s Resistance 0 at −1 always fails) books one A figure’s 4 hits as irreversible damage. That damage is pending, not on A’s record, until the click’s end. A’s melee then drains 1..6 per roll (B’s Resistance 6 at −2), and each `Battle_Unit_Heal(attacker, i, 1)` heals A’s record, which still holds no irreversible damage and two standing figures: as the front figure’s damage goes below zero the dead figure comes back (131:0x7FE00), up to `max_figures` (131:0x7FE2C..0x7FE52), and the rest is banked as Extra Hits. The heal is that of lifeStealRestoresFigureMoM131, 4.215; the stoned figure is lost when the pending damage is applied. Expectations from `tools/attack_compare.js` (the game’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_131,
    a: { figs:3, atk:1, hp:4, res:0, dmg:5, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:1, def:1, res:6, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 0.084, sdDmgToA: 2.785, dmgToB: 4.536, sdDmgToB: 2.977, regDmgToA: 2.009, sdRegDmgToA: 1.984, irrDmgToA: 4.000, sdIrrDmgToA: 0.000, healToA: 4.215, sdHealToA: 2.747, regDmgToB: 0.419, sdRegDmgToB: 0.576, undDmgToB: 4.184, sdUndDmgToB: 3.062 },
  },
  lifeStealStonedFigureCP160: {
    summary: 'CP 1.60: a figure stoned earlier in the click does not stop a Life Steal heal bringing back a dead figure.',
    desc: 'A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. B’s counter (`BU_AttackTarget`, combat.c 131:0x99823) comes before A’s melee, and its Stoning Touch (A’s Resistance 0 at −1 always fails) books one A figure’s 4 hits as irreversible damage. That damage is pending, not on A’s record, until the click’s end. A’s melee then drains 1..6 per roll (B’s Resistance 6 at −2), and each `Battle_Unit_Heal(attacker, i, 1)` heals A’s record, which still holds no irreversible damage and two standing figures. CP 1.60 restores figures only up to `max_figures` less the figures the record’s irreversible damage has destroyed (160:0x7FCE0..0x7FCEF, 0x7FE2C..0x7FE52); the record holds none, so the dead figure comes back as in 1.31, and the remainder adds no Extra Hits (160:0x7FE5B). The heal is that of lifeStealRestoresFigureCP160, 3.766, against 1.31’s 4.215. Had the heal counted the stoned figure as destroyed, no figure could come back. Expectations from `tools/attack_compare.js` (the game’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_CP,
    a: { figs:3, atk:1, hp:4, res:0, dmg:5, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:1, def:1, res:6, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 0.533, sdDmgToA: 2.669, dmgToB: 4.536, sdDmgToB: 2.977, regDmgToA: 2.009, sdRegDmgToA: 1.984, irrDmgToA: 4.000, sdIrrDmgToA: 0.000, healToA: 3.766, sdHealToA: 2.629, regDmgToB: 0.419, sdRegDmgToB: 0.576, undDmgToB: 4.184, sdUndDmgToB: 3.062 },
  },
  lifeStealStonedFigureCoM1: {
    summary: 'CoM 1: a figure stoned earlier in the click does not stop a Life Steal heal bringing back a dead figure.',
    desc: 'A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. B’s counter (`BU_AttackTarget`, combat.c 131:0x99823) comes before A’s melee, and its Stoning Touch (A’s Resistance 0 at −1 always fails) books one A figure’s 4 hits as irreversible damage. That damage is pending, not on A’s record, until the click’s end. A’s melee then drains 1..6 per roll (B’s Resistance 6 at −2), and each `Battle_Unit_Heal(attacker, i, 1)` heals A’s record, which still holds no irreversible damage and two standing figures: the dead figure comes back up to `max_figures` as in 1.31 (com1:0x7FE2C..0x7FE52), and the remainder adds no Extra Hits, as in CP 1.60 (com1:0x7FE5B). The heal is 3.779, against 1.31’s 4.215. Expectations from `tools/attack_compare.js` (the game’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_COM,
    a: { figs:3, atk:1, hp:4, res:0, dmg:5, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:1, def:1, res:6, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 0.521, sdDmgToA: 2.669, dmgToB: 4.552, sdDmgToB: 2.977, regDmgToA: 2.001, sdRegDmgToA: 1.980, irrDmgToA: 4.000, sdIrrDmgToA: 0.000, healToA: 3.779, sdHealToA: 2.629, regDmgToB: 0.420, sdRegDmgToB: 0.576, undDmgToB: 4.199, sdUndDmgToB: 3.063 },
  },
  lifeStealHasteRestoresFigureCP160: {
    summary: 'CP 1.60: Life Steal heals across a Haste repeat restore figures without banking the remainder as Extra Hits.',
    desc: 'lifeStealHasteRestoresFigureMoM131 in CP 1.60. A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. B has no attack. A’s melee and its Haste repeat drain 1..7 per roll (B’s Resistance 5 at −2), and each `Battle_Unit_Heal(attacker, i, 1)` heals A’s record; a heal that brings the dead figure back leaves its positive remainder as `front_figure_damage` with the low byte of its local cleared (combat.c, 160:0x7FE5B), so that remainder adds no Extra Hits. Heals once all three figures stand still bank their excess. B’s damage is unchanged from 1.31; A’s healing falls from 1.31’s 11.377. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_CP,
    a: { figs:3, atk:1, toHitMod:70, hp:4, dmg:5, abilities: { haste: true }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:40 },
    expected: { dmgToA: -10.896, sdDmgToA: 5.032, dmgToB: 18.370, sdDmgToB: 6.141, regDmgToA: 0.174, sdRegDmgToA: 0.740, healToA: 10.896, sdHealToA: 5.032, regDmgToB: 4.848, sdRegDmgToB: 0.359, undDmgToB: 13.521, sdUndDmgToB: 5.940 },
  },
  lifeStealHasteRestoresFigureMoM131: {
    summary: 'Haste\'s second melee strike uses the figure that Life Steal brought back.',
    desc: 'The Haste repeat strikes with the figures the first strike’s heals left. A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. B has no attack, so its counter deals nothing. A’s melee (`BU_AttackTarget`, combat.c 131:0x99939) hits once per figure and drains 1..7 per roll (B’s Resistance 5 at −2), and each `Battle_Unit_Heal(attacker, i, 1)` (131:0x9A196) heals A’s record; a heal that takes the front figure’s damage below zero brings the dead figure back (131:0x7FE00). The Haste repeat (131:0x9999D) reads `Cur_Figures` again, so it strikes and drains with three figures where a heal restored one: B’s regular damage is 4 plus the chance of that, 0.848. Struck again with the two figures the first strike had, B would take 15.156. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_131,
    a: { figs:3, atk:1, toHitMod:70, hp:4, dmg:5, abilities: { haste: true }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:40 },
    expected: { dmgToA: -11.377, sdDmgToA: 5.008, dmgToB: 18.370, sdDmgToB: 6.141, regDmgToA: 0.174, sdRegDmgToA: 0.740, healToA: 11.377, sdHealToA: 5.008, regDmgToB: 4.848, sdRegDmgToB: 0.359, undDmgToB: 13.521, sdUndDmgToB: 5.940 },
  },
  lifeStealRangedHasteRestoresFigureMoM131: {
    summary: 'Haste\'s second ranged volley uses the figures that Life Steal brought back.',
    desc: 'The volley’s Haste repeat strikes with the figures the first volley’s heals left. A holds Damage Taken 4 at the click: two of its four 2-hit figures standing. Its boulder volley drains 0..4 per figure (the Nagas’ Resistance 7 at −1), and each `Battle_Unit_Heal(attacker, i, 1)` (combat.c 131:0x9A196) heals A’s record; a heal that takes the front figure’s damage below zero brings a dead figure back (131:0x7FE00). The Haste repeat is a second `BU_ProcessAttack` call (131:0x9944B) passed `Cur_Figures` again, so it strikes and drains with three or four figures where the heals restored them. Struck again with the first volley’s two figures, B would take 9.714 and A heal 3.167. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget; the enumeration exceeded 600 s, so the calculator’s values, which the 1,000,000-sample game run agrees with): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_131,
    a: { figs:4, atk:4, def:3, res:6, hp:2, rtb:5, toHitMod:20, rtbType:'boulder', dmg:4,
      abilities: { haste: true }, dosSpecial: { magnitude: 1, flags: { stoningTouch: false,
      deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    bUnitName: 'Nagas', b: {}, rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: -3.616, sdDmgToA: 2.489, dmgToB: 10.382, sdDmgToB: 2.439, regDmgToA: 1.007, sdRegDmgToA: 1.469, healToA: 3.616, sdHealToA: 2.489, regDmgToB: 8.389, sdRegDmgToB: 3.130, undDmgToB: 5.007, sdUndDmgToB: 3.726 },
  },
  lifeStealHasteGazeCounterFiguresMoM131: {
    summary: 'Haste\'s second strike still loses the figure counted dead from the Doom Gaze counter.',
    desc: 'The attacker’s Haste repeat takes off the figures its first strike counted. A holds Damage Taken 1 at the click: three 4-hit figures standing, the front one down 1. B’s Doom Gaze 3 counter (`BU_AttackTarget`, combat.c 131:0x99635) leaves 3 damage pending on A (A’s Resistance 10 passes the kill rolls), so A’s melee counts `Feared_Figures` as (3 + 1) / 4 = 1 (131:0x998F3) and strikes with two figures. Each drains 1..7 (B’s Resistance 5 at −2), and `Battle_Unit_Heal(attacker, i, 1)` (131:0x9A196) clears the front figure’s damage without restoring a figure. The Haste repeat (131:0x9999D) reads `Cur_Figures` again, 3, less the same `Feared_Figures`: two figures again, so B’s regular damage is 4. Counted from the healed record with the pending damage, three figures, B would take 18.598. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_131,
    a: { figs:3, atk:1, toHitMod:70, def:10, res:10, hp:4, dmg:1, abilities: { haste: true }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { rtbType:'gaze_multiple', rtb:3, atk:0, def:0, res:5, hp:40 },
    expected: { dmgToA: -5.509, sdDmgToA: 4.608, dmgToB: 15.156, sdDmgToB: 4.966, regDmgToA: 3.008, sdRegDmgToA: 0.091, healToA: 8.509, sdHealToA: 4.608, regDmgToB: 4.000, sdRegDmgToB: 0.000, undDmgToB: 11.156, sdUndDmgToB: 4.966 },
  },
  lifeStealFirstStrikeHasteFearFiguresMoM131: {
    summary: 'First Strike, Haste and Cause Fear: Haste\'s second strike adds a figure Life Steal restored.',
    desc: 'The attacker’s Haste repeat after a First Strike adds the figures the First Strike’s heals restored. A holds Damage Taken 5 at the click: two of its three 4-hit figures standing, the front one down 1. A’s Cause Fear also fears A’s own figures in 1.31 (`BU_CauseFear(attacker, defender)`, combat.c 131:0x996CA), and the First Strike block counts the feared figures and the pending damage’s into `Feared_Figures` before its melee (131:0x9972A). Each striking figure drains 1..7 (B’s Resistance 5 at −2), and `Battle_Unit_Heal(attacker, i, 1)` (131:0x9A196) heals A’s record; a heal that takes the front figure’s damage below zero brings the dead figure back (131:0x7FE00). The Haste repeat (131:0x9999D) reads `Cur_Figures` again less the same `Feared_Figures`, so it strikes with one more figure where a heal restored one. Struck again with the First Strike’s figures, B would take 11.382. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained.',
    version: V_MOM_131,
    a: { figs:3, atk:1, toHitMod:70, hp:4, dmg:5, abilities: { haste: true, firstStrike: true, fear: true, enchantment_fear: false }, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:40 },
    expected: { dmgToA: -8.938, sdDmgToA: 5.174, dmgToB: 14.123, sdDmgToB: 7.118, regDmgToA: 0.595, sdRegDmgToA: 1.385, healToA: 8.938, sdHealToA: 5.174, regDmgToB: 3.727, sdRegDmgToB: 1.204, undDmgToB: 10.396, sdUndDmgToB: 6.270 },
  },
  lifeStealCounterHealsHasteRepeatTargetMoM131: {
    summary: 'The defender\'s Life Steal counter heals it past full before the attacker\'s Haste repeat.',
    desc: 'The defender’s heal reaches the attacker’s Haste repeat after a First Strike. A’s First Strike melee (`BU_AttackTarget`, combat.c 131:0x9972A) is made with its one figure unless its own Cause Fear fears it (1.31’s `BU_CauseFear(attacker, defender)`, 131:0x996CA), and kills a B figure with Death Touch (B’s Resistance 9 at −1). B’s counter (131:0x99823) then drains 1..8 per figure (A’s Resistance 5 at −3), and `Battle_Unit_Heal(attacker, i, 1)` (131:0x9A196) banks each on B’s undamaged record as Extra Hits, i/4 per heal rounded down. A’s Haste repeat (131:0x9999D) strikes B as the counter left it, so its Death Touch kill is worth B’s hits plus those Extra Hits: 11..19. Struck as the First Strike left B, A’s strikes would deal B 3.933 rather than 4.199. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points B’s record gained.',
    version: V_MOM_131,
    a: { figs:1, atk:1, toHitMod:70, res:5, hp:10, abilities: { haste: true, firstStrike: true, fear: true, enchantment_fear: false }, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:4, atk:1, def:0, res:9, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 9.036, sdDmgToA: 2.029, dmgToB: -4.098, sdDmgToB: 8.159, regDmgToA: 1.037, sdRegDmgToA: 0.877, undDmgToA: 12.446, sdUndDmgToA: 5.654, regDmgToB: 4.199, sdRegDmgToB: 5.902, healToB: 8.297, sdHealToB: 5.207 },
  },
  lifeStealCounterHasteFiguresMoM131: {
    summary: 'A hasted counterattacker\'s second strike uses the first strike\'s figure count despite healing.',
    desc: 'The counterattacker’s Haste repeat strikes with the figures its first strike had. B holds Damage Taken 1 at the click: three 4-hit figures standing, the front one down 1. A’s First Strike melee (`BU_AttackTarget`, combat.c 131:0x9972A) leaves 3 damage pending on B, which with the front figure’s 1 kills a figure, so B counters with `Figs` = 3 − (3 + 1) / 4 = 2 (131:0x9979C). Each drains 1..8 (A’s Resistance 5 at −3), and `Battle_Unit_Heal(attacker, i, 1)` (131:0x9A196) clears the front figure’s damage, after which the pending damage no longer kills a figure. The Haste repeat (131:0x99876) passes the same `Figs`, 2, so A’s regular damage is 4. Counted from the healed record with the pending damage, three figures, A would take 22.738. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points B’s record gained.',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, def:0, res:5, hp:40, abilities: { firstStrike: true } },
    b: { figs:3, atk:1, toHitMod:70, def:0, res:0, hp:4, dmg:1, abilities: { haste: true }, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 18.344, sdDmgToA: 5.463, dmgToB: -8.007, sdDmgToB: 4.987, regDmgToA: 4.000, sdRegDmgToA: 0.000, undDmgToA: 14.344, sdUndDmgToA: 5.463, regDmgToB: 3.002, sdRegDmgToB: 0.041, healToB: 11.007, sdHealToB: 4.987 },
  },
  lifeStealHealUnderCounterDamageMoM131: {
    summary: 'The attacker\'s Life Steal heals are measured with the defender\'s counter damage already pending.',
    desc: 'Each heal is read with the damage pending at it. A holds Damage Taken 9 at the click: one of its five 2-hit figures standing, 1 HP left. MoM 1.31 makes B’s counter (`BU_AttackTarget`, combat.c 131:0x99823) before A’s melee (131:0x99939), so when A’s Life Steal heals (`Battle_Unit_Heal(attacker, i, 1)`, 131:0x9A196) the counter’s damage is pending against A. Read with it applied and floored at zero, A’s remaining HP almost never rises, so almost every heal restores 0 HP. Read without the counter’s damage, the healing would be 0.996. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, enumerated, its dice weighted as `Random` weighs them): the totals, the damage kinds of the records it leaves, and the healing as the hit points A’s record gained with the pending damage applied.',
    version: V_MOM_131,
    a: { figs:5, atk:6, hp:2, dmg:9, toHitMod:20, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    bUnitName: 'Berserkers', b: {},
    expected: { dmgToA: 1.000, sdDmgToA: 0.019, dmgToB: 3.012, sdDmgToB: 1.865, regDmgToA: 20.555, sdRegDmgToA: 3.286, healToA: 0.000, sdHealToA: 0.019, regDmgToB: 2.016, sdRegDmgToB: 1.217, undDmgToB: 0.996, sdUndDmgToB: 1.413 },
  },
  deathTouchBasic: {
    version: 'mom_1.31',
    summary: 'Death Touch -3 against resistance 5 usually kills the single 10 hit point figure.',
    desc: 'Death Touch: 1 atk (100% hit vs 0 def) + Death Touch -3 vs Res 5 — pFail 80% kills the 10 HP figure, otherwise the melee 1 → 0.8 × 10 + 0.2 × 1 = 8.2',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.172, sdDmgToB: 3.621, regDmgToB: 8.969, sdRegDmgToB: 4.023 },
  },
  deathTouchDeathImmune: {
    version: 'mom_1.31',
    summary: 'Death Immunity stops Death Touch: only the melee hit gets through.',
    desc: 'Death Touch vs Death Immunity: 1 atk (100% hit vs 0 def) + Death Touch -3 vs Death Immune — the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.deathTouch':
        'Keep. Inert as a consequence of the assertion: Death Immunity closes the kill roll, so its modifier cannot move the melee 1. deathTouchBasic differs only in this immunity and pins 8.2, and ablating the immunity here returns that same 8.2.',
    },
  },
  deathTouchMagicImmune: {
    version: 'mom_1.31',
    summary: 'Magic Immunity stops Death Touch: only the melee hit gets through.',
    desc: 'Death Touch vs Magic Immunity: 1 atk (100% hit vs 0 def) + Death Touch -3 vs Magic Immune — the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.deathTouch':
        'Keep. Inert as a consequence of the assertion: Magic Immunity closes the kill roll, so its modifier cannot move the melee 1. The immunity is the live half at delta 7.2: deathTouchBasic pins 8.2 against this 1.0.',
    },
  },
  deathTouchHighRes: {
    version: 'mom_1.31',
    summary: 'Resistance 13 shrugs off Death Touch -3: only the melee hit gets through.',
    desc: 'Death Touch vs High Res: 1 atk (100% hit vs 0 def) + Death Touch -3 vs Res 13 (effective 10) — immune, the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:13, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: Res 13 against a -3 modifier leaves effective Res 10, so no kill roll can fail and the result is the melee 1 whatever the modifier.',
      'a.dosSpecial.deathTouch':
        'Keep. The discriminator is b.res, which candidates() does not enumerate: deathTouchBasic differs only in b.res 13 -> 5 and pins 8.2. The absence is the subject.',
    },
  },
  deathTouchStoningImmunityNotBlocked: {
    version: 'mom_1.31',
    summary: 'Stoning Immunity does not block Death Touch: it has full effect.',
    desc: 'Stoning Immunity does NOT block Death Touch — full effect: 0.8 × 10 + 0.2 × the melee 1 = 8.2',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.172, sdDmgToB: 3.621, regDmgToB: 8.969, sdRegDmgToB: 4.023 },
    vacuity: {
      'b.ability.stoningImmunity':
        'Keep, and the absence is the rule under test: the petrify and death kill loops take separate immunities, so Stoning Immunity does not reach Death Touch. deathTouchBasic differs only in this ability and pins the same 8.2, which is the control; the touch half is live at delta 7.2.',
    },
  },
  deathTouchMultiFig: {
    version: 'mom_1.31',
    summary: 'Four attacking figures with Death Touch against four defending figures.',
    desc: 'Death Touch Multi-fig: 4 figs × 1 atk (100% hit vs 0 def) + Death Touch -1 vs Res 5 (pFail 60%) on 4 figs of 5 hp → E[dmg] = 15.482 (WIZARDS.EXE, tools/attack_compare.js)',
    a: { figs:4, atk:1, toHitMod:70, hp:5, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:4, def:0, res:5, hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 15.443, sdDmgToB: 4.197, regDmgToB: 15.953, sdRegDmgToB: 4.904 },
  },
  deathTouchRighteousness: {
    version: 'mom_1.31',
    summary: 'Righteousness gives +30 resistance, so Death Touch fails: only the melee hit gets through.',
    desc: 'Death Touch vs Righteousness (+30 res): Death Touch -3 vs Res 5 → effective 32 — immune, the melee 1 (100% hit vs 0 def) only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: true, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { righteousness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.dosSpecial.deathTouch':
        'Keep. Inert as a consequence of the assertion: Righteousness puts effective Resistance at 32, out of reach of any roll, so the touch modifier cannot move the melee 1. deathTouchBasic differs only in Righteousness and pins 8.2, and ablating it here returns that same 8.2.',
    },
  },
  firstStrikeKillsBeforeCounter: {
    version: 'mom_1.31',
    summary: 'First Strike kills the defender before it can counterattack.',
    desc: 'First Strike: 1-fig A (atk 10, 100% hit) kills 1-fig B (10hp) before B can counter — dmgToA=0',
    a: { atk:10, toHitMod:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, toHitMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
  },
  firstStrikeCountIgnoresFrontFigureMoM131: {
    summary: 'First Strike\'s figure count ignores damage on the front figure, so all four figures strike.',
    desc: 'MoM 1.31 First Strike strikes with Cur_Figures less, per damage kind, the pending damage over hits (131:0x996D2..0x996FF), without the front figure. A: 4 figures of 3 HP, Damage Taken 2 on the front figure; B\'s Chaos Spawn gaze deals its 1 doom damage first. 1/3 truncates to 0, so all 4 figures strike 1 at 100% against Defense 0 → 4 to B. Counting from the record with the pending 1 applied (2 + 1 = 3) would strike with 3 → 3.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, figs:4, hp:3, dmg:2, res:10, abilities: { firstStrike: true } },
    b: { atk:0, def:0, hp:10, rtbType:'gaze_multiple', rtb:1 },
    expected: { dmgToA: 1, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000, regDmgToA: 3.000, sdRegDmgToA: 0.000 },
  },
  negateFirstStrike: {
    version: 'mom_1.31',
    summary: 'Negate First Strike cancels First Strike: both units strike at the same time.',
    desc: 'Negate First Strike cancels First Strike — simultaneous exchange: A takes 5, B takes 10',
    a: { atk:10, toHitMod:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, toHitMod:70, hp:10, abilities: { negateFirstStrike: true } },
    expected: { dmgToA: 5, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep. Inert as a consequence of the assertion: Negate First Strike cancels it, so with both on the exchange is simultaneous and removing First Strike as well changes nothing. firstStrikeKillsBeforeCounter differs only in the negation and pins dmgToA 0, and ablating the negation here returns that same 0.',
    },
  },
  firstStrikeMultiFig: {
    version: 'mom_1.31',
    summary: 'First Strike kills a defending figure, so only one figure counterattacks.',
    desc: 'First Strike Multi-fig: A (4 figs × 1 atk, 100% hit) kills 1 B fig, B (2→1 figs × 2 atk) counters for 2',
    a: { figs:4, atk:1, toHitMod:70, hp:4, abilities: { firstStrike: true } },
    b: { figs:2, atk:2, toHitMod:70, hp:4 },
    expected: { dmgToA: 2, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000 },
  },
  firstStrikeNoKillUnchanged: {
    version: 'mom_1.31',
    summary: 'First Strike that kills no figures deals the same damage as a simultaneous exchange.',
    desc: 'First Strike but no figures killed: damage matches simultaneous (A 1 atk, B 10hp, B 2 atk)',
    a: { atk:1, toHitMod:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:2, toHitMod:70, hp:10 },
    expected: { dmgToA: 2, sdDmgToA: 0.000, dmgToB: 1, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that with no figure killed the exchange is indistinguishable from a simultaneous one, so nothing the fixture configures can move it.',
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test. First Strike only matters through a figure that dies before it can counter; A\'s 1 attack cannot kill B\'s 10 HP figure, so B counters for its full 2 exactly as it would without the ability. firstStrikeKillsBeforeCounter is the positive arm at atk 10.',
    },
  },
  firstStrikeIgnoredOnRanged: {
    version: 'mom_1.31',
    summary: 'First Strike has no effect on a ranged attack.',
    desc: 'First Strike has no effect on ranged attacks (no counter exists anyway)',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10, abilities: { firstStrike: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: a ranged attack draws no counter, so there is no counter for First Strike to pre-empt and nothing the fixture configures can move the result.',
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test. The discriminator is rtbType, which candidates() does not enumerate - the same ability on the melee path is what firstStrikeKillsBeforeCounter measures.',
    },
  },
  firstStrikeCapCoM: {
    desc: 'First Strike cap (CoM): B top figure has 30hp (>24) so FS is simultaneous — B counters with all 6 atk despite dying',
    version: V_COM,
    a: { atk:30, toHitMod:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:6, toHitMod:70, hp:30 },
    expected: { dmgToA: 6, sdDmgToA: 0.000, dmgToB: 30, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the CoM cap suspends First Strike for this fixture, so the ability has no effect left to remove.',
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test. B\'s top figure holds 30 HP, above CoM\'s 24 cutoff, so First Strike is simultaneous and B counters with all 6 despite dying. firstStrikeCapCoM2 runs the same card in CoM2, where the cap is gone, and pins dmgToA 0. version-dead is expected - firstStrikeCapIgnoresThrownCoM is the only other com_6.08 First Strike preset and it asserts the same suspension.',
    },
  },
  firstStrikeCapCoM2: {
    desc: 'First Strike cap removed (CoM2): A (atk 30) kills B (30hp) before counter — dmgToA=0',
    version: V_COM2,
    a: { atk:30, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:6, hitChance:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 30, sdDmgToB: 0.000 },
  },
  firstStrikeCapIgnoresThrownCoM: {
    desc: 'CoM 1: 6 pending Thrown damage does not lower the 30-HP top figure for the First Strike cutoff',
    version: V_COM,
    a: { atk:30, rtbType:'thrown', rtb:6, toHitMod:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:1, toHitMod:70, hp:30 },
    expected: { dmgToA: 1, sdDmgToA: 0.000, dmgToB: 30, sdDmgToB: 0.000, regDmgToB: 36.000, sdRegDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the CoM cap suspends First Strike for this fixture, so the ability has no effect left to remove.',
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test. BU_AttackTarget grants First Strike only while the defender\'s `(int8)(hits - front_figure_damage)` is below 25. It reads that from the record after the thrown call (com1:0x996A8..0x996B2), and the thrown damage is still pending, not on the record. So the 30-HP figure stays above the cutoff, First Strike is suspended, and B counters for 1. Counting the pending damage would leave 24 and A would strike first, for dmgToA 0. The regular-damage record holds the uncapped 6 + 30 = 36. firstStrikeCapRemovedThrownCoM2 runs the same shape in CoM2, where the cap is gone, and pins dmgToA 0. version-dead is expected - firstStrikeCapCoM is the only other com_6.08 First Strike preset and it asserts the same suspension.',
    },
  },
  firstStrikeCapRemovedThrownCoM2: {
    desc: 'CoM2: no 24-HP First Strike cutoff after the same 6-damage Thrown attack. Thrown 6 and melee 30 at 100% against Defense 0: A strikes first and B\'s 30 HP are gone before its counter, so dmgToA 0 and B\'s net loss is its 30 HP. The record holds the uncapped 6 + 30 = 36 regular damage. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated), records included.',
    version: V_COM2,
    a: { atk:30, modernAttacks: { thrown: { strength:6, type:'thrown' } }, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:1, hitChance:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 30, sdDmgToB: 0.000, regDmgToB: 36.000, sdRegDmgToB: 0.000 },
  },
  firstStrikeVsGazeLifeStealCoM1: {
    desc: 'CoM 1: the Defender’s Life Steal gaze heals it before the First Strike test, but not across it. B’s Stoning Gaze counter (com1:0x99635) drains at most 10 − (5 − 1) = 6 from its one figure, which raises B’s 5 hits through Extra_Hits to at most 11 (Battle_Unit_Heal, com1:0x7FEA0..0x7FF10), still below the 25 that `(int8)(hits − front_figure_damage)` must stay under (com1:0x9969C..0x996B2): A strikes first on every roll, and its 6 kills B before B counters wherever the heal left B 6 hits or fewer. Without First Strike A would take 7.997. Expectations from `tools/attack_compare.js` (CASTER.EXE’s own BU_AttackTarget, enumerated).',
    version: V_COM,
    a: { atk:6, toHitMod:70, hp:10, res:5, abilities: { firstStrike: true } },
    b: { atk:2, def:0, res:4, hp:5, rtbType:'gaze_stoning', rtb:1, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 7.457, sdDmgToA: 3.852, dmgToB: -1.538, sdDmgToB: 4.492, regDmgToA: 0.780, sdRegDmgToA: 0.777, undDmgToA: 3.779, sdUndDmgToA: 3.278, irrDmgToA: 5.999, sdIrrDmgToA: 4.899, regDmgToB: 2.401, sdRegDmgToB: 2.940, healToB: 3.779, sdHealToB: 3.278 },
  },
  firstStrikeGazeLifeStealRaisesHitsCoM1: {
    desc: 'CoM 1, pending: the Defender’s Life Steal gaze can lift it over the First Strike cutoff. B’s one 20-hit figure drains 4 to 13 against A’s Resistance 0 at −3 (com1:0x99635), and Battle_Unit_Heal raises its hits by the drain through Extra_Hits (com1:0x7FEA0..0x7FF10). On a drain of 4, `(int8)(hits − front_figure_damage)` is 24 and A strikes first; on any other it is 25 or more and the exchange is simultaneous (com1:0x9969C..0x996B2). The plan states one First Strike outcome for every roll, so the card is a native gap. Expectations from `tools/attack_compare.js` (CASTER.EXE’s own BU_AttackTarget, enumerated).',
    version: V_COM,
    a: { atk:3, hp:10, res:0, abilities: { firstStrike: true, stoningImmunity: true } },
    b: { atk:2, def:0, res:4, hp:20, rtbType:'gaze_stoning', rtb:1, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 9.982, sdDmgToA: 0.157, dmgToB: 0.513, sdDmgToB: 0.747, regDmgToA: 0.900, sdRegDmgToA: 0.794, undDmgToA: 16.998, sdUndDmgToA: 4.062, healToB: 16.998, sdHealToB: 4.062 },
  },
  firstStrikeGazeLifeStealRestoresFigureCoM1: {
    desc: 'CoM 1, pending: the Defender’s Life Steal gaze can drop it under the First Strike cutoff. B holds Damage Taken 30: one of its two 30-hit figures standing, unhurt, so `(int8)(hits − front_figure_damage)` is 30 at the click. A drain of 1 to 6 (A’s Resistance 5 at −1, com1:0x99635) passes front_figure_damage, and Battle_Unit_Heal restores the dead figure with only the excess as its hit points (com1:0x7FDEC..0x7FE68), leaving the test 1 to 6, so A strikes first (com1:0x9969C..0x996B2); a drain of 0 leaves 30 and the exchange simultaneous. The plan states one First Strike outcome for every roll, so the card is a native gap. Expectations from `tools/attack_compare.js` (CASTER.EXE’s own BU_AttackTarget, enumerated).',
    version: V_COM,
    a: { atk:3, hp:10, res:5, abilities: { firstStrike: true, stoningImmunity: true } },
    b: { figs:2, atk:2, def:0, res:4, hp:30, dmg:30, rtbType:'gaze_stoning', rtb:1, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    expected: { dmgToA: 5.834, sdDmgToA: 3.395, dmgToB: 0.900, sdDmgToB: 0.794, regDmgToA: 1.206, sdRegDmgToA: 0.966, undDmgToA: 5.269, sdUndDmgToA: 4.087, healToB: 5.269, sdHealToB: 4.087 },
  },

  // --- Haste ---
  hasteMeleeDoubles: {
    version: 'mom_1.31',
    summary: 'Haste doubles the attacker\'s melee strikes.',
    desc: 'Haste doubles melee: 1 atk 100% hit, no def — single strike 1 → hasted 2',
    a: { atk:1, toHitMod:70, def:0, hp:20, abilities: { haste: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  // The two rows below witness the DOS Haste cast and `BUE_HASTE` `0x0800` in
  // `BATTLE_UNIT.Combat_Effects`: the other DOS sides that mark Haste state a To Hit or To Block
  // override and carry no established race. Neither of these states a threshold, and both therefore roll at the
  // ordinary 30%.
  //
  // There is deliberately **no refusal fixture beside them**, and the reason is that no card can
  // reach the refusal: the handler's two terms are ownership, which every cast record the
  // calculator builds satisfies by construction, and occupancy of the bit, which nothing sets
  // before this rank — the only reconstructed producer of `BUE_HASTE` besides the cast is a hero
  // item's power inside the recompute (`BU_Apply_Battlefield_Effects`, 131:0x9021F), and
  // equipment is out of scope. An unreachable arm is stated in the handler's comment rather than
  // pinned by a fixture that would have to lie about how it got there.
  hasteCastAdmittedMoM131: {
    summary: 'A Haste cast makes four melee dice at the ordinary 30% to-hit strike twice.',
    desc: 'Haste through the admitted cast handler\'s write, not a preloaded flag: the admitted handler ORs BUE_HASTE 0x0800 into BATTLE_UNIT.Combat_Effects, the word every DOS Haste consumer tests, and the attacker melee repeat at 131:0x9996C (`BU_AttackTarget`, combat.c) reads that bit alone. Four melee dice at the ordinary 30% To Hit against 0 defence dice, struck twice: 8 dice, E = 8*0.3 = 2.400, sd = sqrt(8*0.3*0.7) = 1.296. Losing the bit leaves the single strike, E = 1.200 at sd 0.917. The defender has no attack, so nothing else rolls.',
    version: V_MOM_131,
    a: { atk: 4, def: 0, hp: 10, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { haste: true } },
    b: { def: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.391, sdDmgToB: 1.295 },
  },
  hasteCastAdmittedRangedMoM160: {
    desc: 'The same cast on CP 1.60 and a second consumer channel: the resolver ORs BUE_HASTE 0x0800 into Combat_Effects (160:0x82657), and the ranged repeat tests that bit (160:0x9935C) and, for a missile, takes the ammunition branch (160:0x993F1; the custom card carries 4 by the Ruling). Three missile dice at the ordinary 30% (faces 8 to 10 of Random(10), 153/512), fired twice: 6 dice, 1.793. hasteCustomCastCoM1 below is the CoM 1 fixture.',
    version: V_MOM_CP,
    a: { rtbType: 'missile', rtb: 3, hp: 10,
      identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { haste: true } },
    b: { def: 0, hp: 20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  // The third build the DOS Haste handler covers, on a custom card with no
  // stated type byte.
  hasteCustomCastCoM1: {
    desc: 'Haste on CoM 1, on a custom card. The admitted handler ORs BUE_HASTE into BATTLE_UNIT.Combat_Effects and the attacker melee repeat reads that bit alone: 6 melee dice at the ordinary 30% To Hit against 0 defence dice, struck twice - 12 dice, E = 3.600, sd = sqrt(12*0.3*0.7) = 1.587. Losing the bit leaves the single strike, E = 1.800 at sd 1.122. hasteCastAdmittedMoM131 and hasteCastAdmittedRangedMoM160 state the other two builds; this row needs no stated unit type to reach the handler.',
    version: V_COM,
    a: { atk: 6, hp: 20, abilities: { haste: true } },
    b: { hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.600, sdDmgToB: 1.587 },
  },
  // The two rows below state the modern Haste cast's melee repeat as their own claim.
  // `hasteIndependentFearSampleCoM2` and `bloodsuckerHasteDoublesWarlord` also reach the cast, but
  // neither states the repeat, and every layer projects back to the same published ability.
  //
  // Neither row below states a To Hit or To Block override or an innate kill gaze; both therefore
  // roll at the ordinary 30%.
  //
  // There is deliberately **no refusal fixture beside them**, for the DOS sibling's reason: both
  // admission terms are unreachable. Ownership holds by construction, and neither permanent cast
  // layer can carry `EncHaste` before the cast - the Temporal Drive grant writes the base layer,
  // not the overland or combat one the admission reads, and the only other modern producers are a
  // hero item's power and the Power of Sorcery / Mystic Surge scripts.
  hasteCastAdmittedCoM2: {
    desc: 'Haste through the admitted cast handler\'s write, not a preloaded flag: the admitted handler writes EncHaste = 15 into BaseUnits[].CombatEnchantmentFlags, the layer the base CoM2 spells.ini [77] forces with CastingLocation=255 (combat only), the recalculation\'s enchantment merge folds it into the calculated EnchantmentFlags, and `if Units[au].EnchantmentFlags[EncHaste] then j := 2` (`PerformMeleeAttack`, $005B3772, Combat.PerformAttacks.pas) repeats the attacker melee off that flag alone. Four melee dice at the ordinary 30% To Hit against 0 defence dice, struck twice: 8 dice, E = 2.400, sd = sqrt(8*0.3*0.7) = 1.296. Losing the flag leaves the single strike, E = 1.200 at sd 0.917. The defender has no attack, and the modern counter is single in any case.',
    version: V_COM2,
    a: { atk: 4, def: 0, hp: 10, abilities: { haste: true } },
    b: { def: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.400, sdDmgToB: 1.296 },
  },
  hasteCastAdmittedRangedWarlord: {
    desc: 'The second modern build and a second consumer channel: the ranged repeat in `PerformRangedAttack` ($005B33E2, Combat.PerformAttacks.pas), which the melee row above never reaches, reading the same calculated EnchantmentFlags[EncHaste] the cast supplies. Three missile dice at the ordinary 30%, fired twice: 6 dice, E = 1.800, sd = sqrt(6*0.3*0.7) = 1.122. Losing the flag takes this to the single volley E = 0.900 at sd 0.794. It does not pin the per-build [77] CastingLocation (6 here against the base CoM2 255), which no published number can see.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength: 3, type: 'missile' } }, hp: 10, 
      abilities: { haste: true } },
    b: { def: 0, hp: 20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 1.122 },
  },
  hasteRangedDoubles: {
    version: 'mom_1.31',
    summary: 'Haste doubles a missile volley; the unit has ammunition to spare.',
    desc: 'Haste doubles missile ranged: 1 rtb 100% hit → 2.0 damage. MoM 1.31 repeats the volley on the ammunition branch, ammo 4 > 1 (131:0x993F3); the custom row carries 4 ammunition by the Ruling, and with none the volley would not repeat.',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, abilities: { haste: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  hasteMagicRangedDoublesNoCaster: {
    version: 'mom_1.31',
    summary: 'Haste doubles a magical ranged volley from a unit without the Caster ability.',
    desc: 'Haste doubles magic ranged when attacker is not Caster → 2.0 damage. MoM 1.31 takes the ammunition branch (131:0x993F3), slot 3 read as not magic by the Ruling, and the custom row carries 4 ammunition.',
    a: { toHitMod:70, rtbType:'magic_c', rtb:1, hp:10, abilities: { haste: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  hasteMagicRangedHeroNoRepeatMoM131: {
    summary: 'A Sage hero under Haste fires only one magical volley: its hero mana does not count.',
    desc: 'MoM 1.31: the native Sage at Hero rank, with its fixed talents and no random selections, fires one magical volley under Haste. Its initialized hero mana does not set the Caster 20/40 unit flags, so the repeat gate takes the empty-ammunition branch (combat.c, 131:0x99389..0x9941A). Native expectations checked with tools/attack_compare.js.',
    version: V_MOM_131,
    aUnitName: 'Sage',
    a: { hero:{rank:'hero',extraTalents:{}}, abilities:{haste:true} },
    b: { hp:50, def:0 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.793, sdDmgToB: 1.121 },
    vacuity: {
      'a.ability.haste':
        'Keep: Haste cannot repeat this native hero volley. Removing Haste leaves the same single-volley moments; the hero constructor supplies mana but neither Caster unit flags nor ammunition, so the Haste repeat gate (`haste_ranged_repeat`, native/attack_calls.c) refuses the repeat.',
    },
  },
  hasteMagicRangedHeroRepeatsMoM160: {
    desc: 'CP 1.60\'s Haste repeat reads the attacker\'s own magic ranged type and repeats it for a hero or a Caster with the mana (160:0x99380..0x993D8), so this hero\'s magical volley repeats. Pending while CP 1.60 heroes are not ported; the expectation is the JavaScript port\'s 2.000, not taken from the game.',
    version: V_MOM_CP,
    a: { toHitMod: 70, identity: { isHero: true }, rtbType:'magic_c', rtb:1, hp:10, abilities: { haste: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.identity.isHero=true':
        'Keep. Inert as a consequence of the assertion: without the hero-ness the custom card\'s 4 ammunition (CLAUDE.md, *Rulings*) takes CP 1.60\'s ammunition branch, which repeats too, so removing it cannot move the number. Haste is the live half; hasteMagicRangedHeroNoRepeatMoM131 covers the missing repeat on a native 1.31 hero.',
    },
  },
  hasteThrownDoubles: {
    version: 'mom_1.31',
    summary: 'Haste doubles both the thrown attack and the melee.',
    desc: 'Haste doubles thrown (+ hasted melee): thrown 2 + melee 2 → 4.0 total damage',
    a: { atk:1, rtbType:'thrown', rtb:1, toHitMod:70, def:0, hp:20, abilities: { haste: true } },
    b: { atk:0, def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  hasteGazeNotDoubled: {
    version: 'mom_1.31',
    summary: 'Haste does not double a Stoning Gaze.',
    desc: 'Haste does NOT double gaze: expected damage matches stoningGazeBasic (8.06)',
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, abilities: { haste: true }, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.029, sdDmgToB: 3.908, regDmgToB: 0.299, sdRegDmgToB: 0.458, irrDmgToB: 7.969, sdIrrDmgToB: 4.023 },
    vacuity: {
      'a.ability.haste':
        'Keep, and the absence is the rule under test: Haste does not repeat a gaze, so the result equals stoningGazeBasic\'s 8.060 with or without it. The gaze half is live, which shows the fixture is otherwise wired up.',
    },
  },
  hasteCounterDoublesMoM: {
    summary: 'A hasted defender counterattacks twice.',
    desc: 'MoM: Hasted defender doubles counter-attack → 2.0 damage to A',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, def:0, hp:20 },
    b: { atk:1, toHitMod:70, def:0, hp:20, abilities: { haste: true } },
    expected: { dmgToA: 2.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  hasteCounterNotDoubledCoM: {
    desc: 'CoM 1: Hasted defender does NOT double counter-attack → 1.0 damage to A',
    version: V_COM,
    a: { atk:1, toHitMod:70, def:0, hp:20 },
    b: { atk:1, toHitMod:70, def:0, hp:20, abilities: { haste: true } },
    expected: { dmgToA: 1.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CoM 1 does not repeat the counter, so the only feature the fixture adds to a plain exchange cannot move it.',
      'b.ability.haste':
        'Keep, and the absence is the rule under test. CoM 1 replaces MoM\'s counter-repeat block with an unconditional jump at 0x99849, so a hasted defender counters once. hasteCounterDoublesMoM is the MoM arm of the same card at dmgToA 2.0. version-dead is expected - this is the only com_6.08 preset that puts Haste on the defender.',
    },
  },
  hasteFirstStrikeSecondConcurrent: {
    version: 'mom_1.31',
    summary: 'First Strike with Haste: the second strike and the counterattack land together.',
    desc: 'FS+Haste: 1st strike deals 1 to B (survives) → 2nd strike + counter simultaneous → A=1, B=2',
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { firstStrike: true, haste: true } },
    b: { atk:1, toHitMod:70, def:0, hp:10 },
    expected: { dmgToA: 1.000, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test: A\'s first strike does not kill B, so the second strike and B\'s counter resolve together and the totals match a First-Strike-less exchange. The ordering claim is the point - the counter is not deferred behind both hasted strikes - and Haste is the live half at delta 1.',
    },
  },
  hasteIndependentFearSampleCoM2: {
    desc: 'Haste + defender Cause Fear on a two-figure attacker (CoM 2): res 8 - 3 = effective 5, so each figure is feared at (10-5)/10 = 0.5. Each of the two Hasted melee ApplyAttack calls draws its own Cause Fear sample, so the unfeared figures are Binomial(2, 1/2) twice and the 1-damage strikes total Binomial(4, 1/2) -> 2.000 with sd 1.000. A single shared sample would give 2 x Binomial(2, 1/2): the same mean 2.000 but sd 1.414.',
    version: V_COM2,
    a: { figs:2, atk:1, hitChance:70, res:8, hp:10, abilities: { haste: true } },
    b: { figs:1, def:0, res:8, hp:10, abilities: { fear: true, enchantment_fear: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 1.000 },
  },
  hasteComplexThrownDefenderGaze: {
    summary: 'Haste, First Strike, thrown vs a hasted gaze, with Wall of Fire, Immolation, Cause Fear, Poison.',
    desc: 'Haste FS+Thrown vs Hasted Gaze: WoF, Imm, Fear, Poison (MoM 1.31)',
    version: V_MOM_131,
    a: { atk:1, rtbType:'thrown', rtb:1, toHitMod:70, def:0, res:5, hp:20, abilities: { stoningImmunity: true, haste:true, firstStrike:true, immolation:true, enchantment_immolation: false, fear:true, enchantment_fear: false}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { cityPosition: 'wall', rtbType:'gaze_stoning', rtb:1, atk:1, toHitMod:70, def:0, res:5, hp:20, abilities: { haste:true, immolation:true, enchantment_immolation: false, fear:true, enchantment_fear: false}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    wallOfFire: true,
    expected: { dmgToA: 6.891, sdDmgToA: 3.238, dmgToB: 8.091, sdDmgToB: 3.244 },
  },
  hasteComplexThrownDefenderGaze160: {
    desc: 'Haste FS+Thrown vs Hasted Gaze: WoF, Imm, Fear, Poison (MoM CP 1.60), the CP 1.60 arm of hasteComplexThrownDefenderGaze. The game\'s enumeration does not finish in 30 s; the expectation is the calculator\'s, which the attack instrument\'s 1,000,000-sample run agrees with.',
    version: V_MOM_CP,
    a: { atk:1, rtbType:'thrown', rtb:1, toHitMod:70, def:0, res:5, hp:20, abilities: { stoningImmunity: true, haste:true, firstStrike:true, immolation:true, enchantment_immolation: true, fear:true, enchantment_fear: true}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { cityPosition: 'wall', rtbType:'gaze_stoning', rtb:1, atk:1, toHitMod:70, def:0, res:5, hp:20, abilities: { haste:true, immolation:true, enchantment_immolation: true, fear:true, enchantment_fear: true}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    wallOfFire: true,
    expected: { dmgToA: 5.696, sdDmgToA: 3.105, dmgToB: 5.700, sdDmgToB: 2.974 },
  },
  hasteComplexBilateralGaze: {
    summary: 'Haste, First Strike, gaze vs a hasted gaze, with Wall of Fire, Immolation, Cause Fear, Poison.',
    desc: 'Haste FS+Gaze vs Hasted Gaze: WoF, Imm, Fear, Poison (MoM 1.31)',
    version: V_MOM_131,
    a: { rtbType:'gaze_stoning', rtb:1, atk:1, toHitMod:70, def:0, res:5, hp:20, abilities: { stoningImmunity: true, haste:true, firstStrike:true, immolation:true, enchantment_immolation: false, fear:true, enchantment_fear: false}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { cityPosition: 'wall', rtbType:'gaze_stoning', rtb:1, atk:1, toHitMod:70, def:0, res:5, hp:20, abilities: { stoningImmunity: true, haste:true, immolation:true, enchantment_immolation: false, fear:true, enchantment_fear: false}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    wallOfFire: true,
    expected: { dmgToA: 6.891, sdDmgToA: 3.238, dmgToB: 5.397, sdDmgToB: 3.072 },
  },
  hasteComplexBilateralGaze160: {
    desc: 'Haste FS+Gaze vs Hasted Gaze: WoF, Imm, Fear, Poison (MoM CP 1.60), the CP 1.60 arm of hasteComplexBilateralGaze. The game\'s enumeration does not finish in 30 s; the expectation is the calculator\'s, which the attack instrument\'s 1,000,000-sample run agrees with.',
    version: V_MOM_CP,
    a: { rtbType:'gaze_stoning', rtb:1, atk:1, toHitMod:70, def:0, res:5, hp:20, abilities: { stoningImmunity: true, haste:true, firstStrike:true, immolation:true, enchantment_immolation: true, fear:true, enchantment_fear: true}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { cityPosition: 'wall', rtbType:'gaze_stoning', rtb:1, atk:1, toHitMod:70, def:0, res:5, hp:20, abilities: { stoningImmunity: true, haste:true, immolation:true, enchantment_immolation: true, fear:true, enchantment_fear: true}, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    wallOfFire: true,
    expected: { dmgToA: 5.696, sdDmgToA: 3.105, dmgToB: 4.202, sdDmgToB: 2.932 },
  },
  nodeAuraChaos: {
    version: 'mom_1.31',
    summary: 'A Chaos node gives a Chaos creature +2 melee and +2 defense.',
    desc: 'Node Aura: Chaos Fantastic 4atk/2def in Chaos Node → effective 6atk/4def (+2 each)',
    a: { figs:1, atk:4, def:2, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { figs:1, def:0, res:0, hp:10 },
    nodeAura: 'chaos',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  nodeAuraNonFantastic: {
    version: 'mom_1.31',
    summary: 'A Chaos node also boosts a non-Fantastic unit of the Chaos race.',
    desc: 'Node Aura reaches a non-Fantastic unit of the node realm: the block gates on race alone. MoM 1.31 BU_Apply_Battlefield_Effects (unitcalc.c) tests bu->race == rt_Chaos with no Fantastic term (131:0x8FF38..0x8FF49, the race test at 131:0x8FF42), and CoM2 Units.RecalculateUnits.pas $005A25F0 dispatches on race 16/17 and IsChaosUnit alike. Chaos-race non-Fantastic 4atk/2def in a Chaos node -> 6 atk, 30% hit -> 1.800',
    a: { figs:1, atk:4, def:2, res:5, hp:10, identity: { baseFantastic:false, baseRace:'Chaos' } },
    b: { figs:1, def:0, res:0, hp:10 },
    nodeAura: 'chaos',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  nodeAuraNonFantasticNatureCoM2: {
    desc: 'Node Aura reaches a non-Fantastic unit in CoM 2: the Nature arm is a plain race test. Units.RecalculateUnits.pas $005A25F0 dispatches `1: if U.race = 16`, with no Fantastic term. Nature-race non-Fantastic 4 atk in a Nature node -> 6 atk, 30% hit -> 1.800',
    version: V_COM2,
    a: { figs:1, atk:4, def:2, res:5, hp:10, identity: { baseFantastic:false, baseRace:'Nature' } },
    b: { figs:1, def:0, res:0, hp:10 },
    nodeAura: 'nature',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 1.122 },
  },
  nodeAuraSorceryLightningBreathCoM2: {
    desc: "A Sorcery node aura on a Sorcery unit (calculated race 17, `RecalculateUnits`' arm 2, $005A2714; F897.evidence.md): `applynodeaura` ($0059718C) adds 2 to melee and to lightning breath ($00597303). Lightning breath 3 -> 5 and melee 2 -> 4 at 100% To hit against Defense 0: 9.000. tools/caster_attack_compare.js (enumerated) and tools/caster_records_compare.js agree.",
    version: V_COM2,
    a: { figs:1, atk:2, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Sorcery' }, modernAttacks: { lightningBreath: { strength:3, type:'lightning' } } },
    b: { figs:1, def:0, res:0, hp:30 },
    nodeAura: 'sorcery',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
  },
  nodeAuraChaosRangedNoMeleeCoM2: {
    desc: 'A Chaos node aura on a Chaos unit (calculated race 18, `IsChaosUnit`, $0059501E): ranged +2 where the calculated ranged is above 0 ($00597257), fire breath +2 ($005972C7), and no melee for a unit whose persistent attack is 0 ($005971E7). Magical ranged 4 -> 6 at 100% against Defense 0: 6.000. The records show fire breath 3 -> 5 and attack 0. tools/caster_attack_compare.js (enumerated) and tools/caster_records_compare.js agree.',
    version: V_COM2,
    a: { figs:1, atk:0, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Chaos' }, modernAttacks: { ranged: { strength:4, type:'magic' }, fireBreath: { strength:3, type:'fire' } } },
    b: { figs:1, def:0, res:0, hp:30 },
    nodeAura: 'chaos',
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  nodeAuraNoMeleeWithoutAttackCoM2: {
    desc: "The CoM2 node aura gives no melee to a unit without one: `applynodeaura`'s melee +2 is gated on the persistent record's attack above 0 ($005971E7; F897.evidence.md). A Chaos unit of melee 0 in a Chaos node still makes a melee attack of 0: 0.000, where an ungated +2 would give 2.000. tools/caster_attack_compare.js (enumerated) and tools/caster_records_compare.js agree.",
    version: V_COM2,
    a: { figs:1, atk:0, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Chaos' } },
    b: { figs:1, def:0, res:0, hp:30 },
    nodeAura: 'chaos',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  nodeAuraNatureThrownGazeCoM2: {
    desc: 'The CoM2 node aura does not touch thrown or gaze attacks: `applynodeaura` ($0059718C..$005973A3) writes attack, ranged, the two breaths, defense and resistance only (F897.evidence.md). A Nature unit in a Nature node: Doom Gaze 2 and thrown 3 unchanged, melee 2 -> 4, each at 100% against Defense 0: 9.000 (13.000 if both took the aura). tools/caster_attack_compare.js (enumerated) and tools/caster_records_compare.js agree.',
    version: V_COM2,
    a: { figs:1, atk:2, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Nature' }, modernAttacks: { thrown: { strength:3, type:'thrown' } }, abilities: { doomGaze: 2 } },
    b: { figs:1, def:0, res:0, hp:30 },
    nodeAura: 'nature',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
  },
  nodeAuraSorceryLostToChaosChannelsCoM2: {
    desc: "A race-changing effect removes the node aura of a Sorcery unit: Chaos Channels' Armor outcome makes the calculated race 18 (one of `RecalculateUnits`' Chaos Channels race stores, $00599F71, $0059F3B2, $0059F5A5; F897.evidence.md, *Which race T2 tests*) before the Sorcery arm's test of race 17 ($005A2714), so the unit takes no Sorcery aura. Melee 5 at 100% against Defense 0: 5.000, where the aura would give 7.000. tools/caster_attack_compare.js (enumerated) and tools/caster_records_compare.js agree.",
    version: V_COM2,
    a: { figs:1, atk:5, hitChance:70, hp:10, identity: { baseFantastic:false, baseRace:'Sorcery' }, abilities: { ccDefense: true } },
    b: { figs:1, def:0, res:0, hp:30 },
    nodeAura: 'sorcery',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  nodeAuraNoMatch: {
    version: 'mom_1.31',
    summary: 'A Nature node gives a Chaos creature no bonus.',
    desc: 'Node Aura Mismatch: same Chaos Fantastic in Nature Node → no bonus, effective 4atk/2def',
    a: { figs:1, atk:4, def:2, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { figs:1, def:0, res:0, hp:10 },
    nodeAura: 'nature',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.195, sdDmgToB: 0.915 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the assertion is that no bonus is granted, and every ablation available also grants no bonus - dropping the realm makes the unit non-Fantastic, dropping the aura makes the node neutral.',
      'combat.nodeAura':
        'Keep, and the absence is the rule under test: the aura only pays a unit of its own realm. nodeAuraChaos differs only in nodeAura nature -> chaos and pins 1.800 against this 1.200.',
    },
  },
  chaosSurgeMeleeCoM2: {
    desc: 'Chaos Surge (CoM2): Chaos creature gains +3 melee from one copy. atk 1 -> 4',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  chaosSurgeRangedCoM2: {
    desc: 'Chaos Surge (CoM2): Chaos creature gains +2 ranged from one copy. missile 1 -> 3',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  chaosSurgeBreathCoM2: {
    desc: 'Chaos Surge (CoM2): Chaos creature gains +2 breath from one copy. fire breath 1 -> 3, plus 1 melee',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:1, type:'fire' } }, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  chaosSurgeResistanceCoM2: {
    desc: 'Chaos Surge (CoM2): Chaos creature gains +2 resistance from one copy. Poison 4 vs res 5 -> 7',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison:4 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.600, sdDmgToB: 0.980 },
  },
  chaosSurgeStackingCoM2: {
    desc: 'Chaos Surge (CoM2): subsequent copies add +1 melee each, so 3 copies = +5 melee, not +9. atk 1 -> 6: `RecalculateUnits` counts the k holders, adds 1, and raises melee by k + 2 ($005A1286..$005A12D9). Caster.exe agrees (enumerated).',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    chaosSurge: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  chaosSurgeNonChaosNoBonusCoM2: {
    desc: 'Chaos Surge (CoM2): non-Chaos unit gets no bonus. atk 1 stays 1',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the assertion is that no bonus is granted, and both ablations available also grant none - dropping the realm makes the unit non-Fantastic, dropping the surge removes the source.',
      'combat.chaosSurge':
        'Keep, and the absence is the rule under test: the surge pays only Chaos creatures. chaosSurgeMeleeCoM2 is the same card at unitType fantastic_chaos and pins 7.000 against this 1.000.',
    },
  },
  chaosSurgeMeleeMoM: {
    summary: 'Chaos Surge gives a Chaos creature +2 melee.',
    desc: 'Chaos Surge (MoM 1.31, player 0 holds it): Chaos creature gains +2 melee. atk 1 -> 3',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  chaosSurgeRangedMoM: {
    summary: 'Chaos Surge gives a Chaos creature +2 to its missile attack.',
    desc: 'Chaos Surge (MoM 1.31, player 0 holds it): Chaos creature gains +2 ranged. missile 1 -> 3',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { toHitMod:70, rtbType:'missile', rtb:1, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  chaosSurgeThrownMoM: {
    summary: 'Chaos Surge gives a Chaos creature +2 thrown and +2 melee.',
    desc: 'Chaos Surge (MoM 1.31, player 0 holds it): Chaos creature gains +2 thrown and +2 melee. thrown 1 + melee 1 -> 6 total',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  chaosSurgeDoomGazeMoM: {
    summary: 'Chaos Surge gives a Chaos creature\'s Doom Gaze +2.',
    desc: 'Chaos Surge (MoM 1.31, player 0 holds it): Chaos Spawn-style Doom Gaze gains +2. doom gaze 4 -> 6. Res 10 suppresses 104\'s kill rolls.',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { rtbType:'gaze_multiple', rtb:4, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10, res:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  chaosSurgeNoResistanceMoM: {
    summary: 'Chaos Surge gives no resistance bonus: Poison Touch on a Chaos creature works as usual.',
    desc: 'Chaos Surge (MoM 1.31, player 0 holds it): no resistance bonus. Melee 1 (100% hit vs 0 def) + Poison 4 vs res 5 = 1 + 2.0',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.992, sdDmgToB: 1.000 },
    vacuity: {
      'combat.chaosSurgeHeld':
        'Keep, and the absence is the rule under test: MoM\'s surge has no resistance arm, so the poison saves are unchanged. chaosSurgeResistanceCoM2 is the same shape in CoM2, where the +2 Resistance exists, and pins 1.600 against the 2.0 of poison in this 3.000. The poison half is live at delta 2.',
    },
  },
  chaosSurgeStackingMoM: {
    summary: 'Game bug: the attacker\'s Chaos Surge also boosts the defender\'s Chaos creature counterattack.',
    desc: 'Chaos Surge (MoM 1.31): the surge test reads player 0\'s flag at an address with no player index, once per player (131:0x8F11C), so it counts no holders and reaches a Chaos unit of either side. Player 0 (card A\'s side) holds it; card B\'s Chaos unit counterattacks with melee 1 + 2 = 3 (1 without it). WIZARDS.EXE\'s own attack (tools/attack_compare.js) agrees.',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { atk:1, toHitMod:70, hp:10 },
    b: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  chaosSurgeChaosChannelsBreathMoM: {
    summary: 'Chaos Surge boosts a unit that Chaos Channels gave Fire Breath.',
    desc: 'Chaos Surge (MoM 1.31, player 0 holds it) on a Chaos-Channelled unit: the surge\'s +2 lands, 5 in all (3 without Chaos Surge; WIZARDS.EXE, tools/attack_compare.js, and the port agrees). The earlier reading — the realm test at 131:0x8F138 running before every realm write inside the BU_Apply_Specials call at 131:0x8F2A2, so that the unit collects nothing — is contradicted by the executable.',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  chaosSurgeChaosChannelsBreathCoM: {
    desc: 'Chaos Surge (CoM 1): Chaos Channels Fire Breath IS boosted (the constructor runs Chaos Surge after BU_Apply_Specials). melee 1 -> 4, breath 4 -> 6. MoM 1.31 boosts a Chaos-Channelled unit too (chaosSurgeChaosChannelsBreathMoM, WIZARDS.EXE), so this outcome does not contrast with MoM.',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  chaosSurgeChaosChannelsArmorMoM: {
    summary: 'Chaos Surge boosts a unit that Chaos Channels\' demon skin made a Chaos unit.',
    desc: 'Chaos Surge (MoM 1.31, player 0 holds it) on a unit Chaos Channels\' demon-skin armor made Chaos: melee 5 + 2 = 7 (WIZARDS.EXE, tools/attack_compare.js, and the port agrees), as a base-Chaos unit takes it (chaosSurgeMeleeMoM). The earlier reading — the realm test at 131:0x8F138 running before the armor\'s realm write at 131:0x8F6FE, so 5 — is contradicted by the executable.',
    version: V_MOM_131,
    chaosSurgeHeld: true,
    a: { atk:5, toHitMod:70, hp:10, abilities: { ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  chaosSurgeChaosChannelsArmorCP: {
    desc: 'Chaos Surge (CP 1.60, player 0 holds it) on a unit Chaos Channels\' demon-skin armor made Chaos: melee 5 + 2 = 7, as in chaosSurgeChaosChannelsArmorMoM. The battle load\'s constructor fails the realm test (160:0x8F138), but its BU_Apply_Specials call writes race Chaos on the battle record (160:0x8F6FE), so the combat preparation\'s constructor (FUN_6C5C7) passes it and adds the +2 (160:0x8F168). The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:5, toHitMod:70, hp:10, abilities: { ccDefense: true } },
    b: { hp:10 },
    chaosSurgeHeld: true,
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'combat.chaosSurgeHeld':
        'Keep: the surge\'s +2 is the claim, and it reaches the unit only through the race Chaos Channels writes (see the description). chaosSurgeChaosChannelsArmorCoM pins 8.000 on the same card in CoM 1. This is the only mom_cp_1.60.00 preset that configures Chaos Surge.',
    },
  },
  chaosSurgeChaosChannelsArmorCoM: {
    desc: 'Chaos Surge (CoM 1): the demon-skin armor card is boosted; CoM 1 calls BU_Apply_Specials at com1:0x8F0E8 before its Chaos Surge block at com1:0x8F110. melee 5 -> 8. MoM 1.31 boosts the same card too (chaosSurgeChaosChannelsArmorMoM, WIZARDS.EXE), so this outcome does not contrast with MoM 1.31.',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10, abilities: { ccDefense: true } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  chaosSurgeThrownCoM: {
    desc: 'Chaos Surge (CoM 1): thrown is boosted. thrown 1 -> 3 plus melee 1 -> 4',
    version: V_COM,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  chaosSurgeThrownCoM2: {
    desc: 'Chaos Surge (CoM2): thrown is not boosted. thrown stays 1 plus melee 1 -> 4',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  chaosSurgeDoomGazeCoM: {
    desc: 'Chaos Surge (CoM 1): Doom Gaze shares the ranged slot and is boosted. doom gaze 4 -> 6. Res 10 suppresses 104\'s kill rolls.',
    version: V_COM,
    a: { rtbType:'gaze_multiple', rtb:4, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10, res:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  chaosSurgeDoomGazeCoM2: {
    desc: 'Chaos Surge (CoM2): Doom Gaze is not boosted. doom gaze stays 4',
    version: V_COM2,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { doomGaze:4 } },
    b: { hp:10 },
    chaosSurge: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'combat.chaosSurge':
        'Keep, and the absence is the rule under test: the surge\'s melee arm does not reach Doom Gaze. chaosSurgeMeleeCoM2 is the same realm and surge on a melee card and pins 7.000, so the surge is otherwise live in this version. The gaze half is live at delta 4.',
    },
  },
  darknessDeathVsLife: {
    version: 'mom_1.31',
    summary: 'Darkness raises a Death creature\'s melee and defense and lowers a Life creature\'s.',
    desc: 'Darkness: Death 4atk/3def→5/4, Life 4atk/3def→3/2, mirror match',
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    darkness: true,
    expected: { dmgToA: 0.323, sdDmgToA: 0.608, dmgToB: 1.030, sdDmgToB: 1.023 },
  },
  darknessDeathArmReachesChaosChannelsUndeadNoHealCoM2: {
    desc: 'Darkness (CoM2) still pays a Chaos-Channelled Undead unit that Raise Dead re-tagged No Heal. The Death arm gates on `IsDeathUnit(i)` at $005A45EF, and the helper is `(race = RCDeath) or (ChaosChannel(u) and EncUndead)` at $0059504C, so the Death realm the Undead normalization ($0059FBD0) wrote and the No Heal conversion ($005A0420) then overwrote with No Heal is recovered by the second arm. One Darkness copy is +1 melee: atk 1 -> 2, 100% To Hit against Defense 0 -> 2.000. Reading the scalar realm alone sees No Heal, the arm pays nothing, and the card deals 1.000.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { ccDefense: true, undeadEarlier: 'raised', raiseDead: true } },
    b: { atk:0, hp:10 },
    darkness: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.raiseDead':
        'Keep, and the absence is the rule under test: Raise Dead\'s No Heal write is the very overwrite the recovery arm exists to undo, so ablating it leaves the scalar saying Death and the same 2.000. The other three features are live at delta 1: without a.ability.ccDefense there is no ChaosChannel term, without a.ability.undead no EncUndead term, and without combat.darkness no block.',
    },
  },
  darknessDeathArmStaysScalarChaosChannelsUndeadNoHealCoM: {
    desc: 'Darkness (CoM 1): the control for darknessDeathArmReachesChaosChannelsUndeadNoHealCoM2. CoM 1\'s Death arm is `bu->race == rt_Death` at com1:0x908F0 and has no classifier helper, and Chaos Channels\' Chaos overwrites Undead\'s Death, so a Chaos-Channelled Undead unit is not Death there: atk 1 stays 1, 100% To Hit against Defense 0 -> 1.000. Raise Dead is refused: F468_Raise_Dead lists no unit of a Fantastic race (com1:0xAB0A3), and Chaos is. The attack instrument (tools/attack_compare.js) agrees (enumerated). Paying the arm would give 2.000, which the same card without Chaos Channels takes.',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccDefense: true, undead: true, raiseDead: true } },
    b: { atk:0, hp:10 },
    darkness: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.undead':
        'Keep, and the absence is the rule under test: Chaos Channels\' Chaos overwrites Undead\'s Death, so the Undead flag cannot make this unit Death in CoM 1. Chaos Channels is live: without it the unit is Death and takes the arm\'s +1 (2.000).',
      'combat.darkness':
        'Keep, and the absence is the rule under test: the unit is Chaos, so the Darkness Death arm has nothing to pay.',
    },
  },
  trueLightDeathVsLife: {
    version: 'mom_1.31',
    summary: 'True Light raises a Life creature\'s melee and defense and lowers a Death creature\'s.',
    desc: 'True Light: Death 4atk/3def→3/2, Life 4atk/3def→5/4, mirror match',
    a: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { figs:1, atk:4, def:3, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    trueLight: true,
    expected: { dmgToA: 1.030, sdDmgToA: 1.023, dmgToB: 0.323, sdDmgToB: 0.608 },
  },
  trueLightDeathVsLifeWarlord: {
    desc: 'True Light (Warlord): re-enabled in Warlord. Death atk6→5/def2→1, Life atk6→7/def2→3, 100% hit/block: A=7-1=6, B=5-3=2',
    version: V_WARLORD,
    a: { figs:1, atk:6, def:2, res:5, hp:10, hitChance:70, toBlkMod:70, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { ownTrueLight: true } },
    b: { figs:1, atk:6, def:2, res:5, hp:10, hitChance:70, toBlkMod:70, identity: { baseFantastic: true, baseRace: 'Life' } },
    expected: { dmgToA: 6.000, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  trueLightWarlordIllusionToHit: {
    desc: 'True Light (Warlord): an Illusion attack loses 10 To Hit where the other card\'s True Light control is marked (CLAUDE.md, Rulings; UnitCalcPre.CAS!NOUPLIFTSPEECH! up to UnitCalcPre.CAS!NOTRUELIGHT!). B holds True Light; A\'s melee 4, Illusion (def to 0), at 100% - 10 = 90%: 3.6.',
    version: V_WARLORD,
    a: { figs:1, atk:4, hitChance:70, res:5, hp:10, abilities: { illusion: true } },
    b: { figs:1, atk:0, res:5, hp:10, abilities: { ownTrueLight: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.600, sdDmgToB: 0.600 },
  },
  trueLightReadsRealmAtItsOwnBlockWarlord: {
    desc: 'True Light (Warlord): the Death arm reads the realm at its own region-b block, before Chaos Channels converts it. A base-Death unit given CC:+Defense is still Death at UnitCalcPre.CAS!NOUPLIFTSPEECH!+7 "IF ( (GetStat(U,SRace,0)=RCDeath)", so it takes -1: atk6->5 vs def 0, 100% hit = 5. Reading the post-conversion realm would see Chaos and give nothing.',
    version: V_WARLORD,
    a: { figs:1, atk:6, res:5, hp:10, hitChance:70, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { ownTrueLight: true, ccDefense: true } },
    b: { figs:1, atk:0, def:0, res:5, hp:10, toBlkMod:70 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  trueLightSeesDestinysPermanentLifeRealmWarlord: {
    desc: 'True Light (Warlord): Destiny/Apotheosis writes the *permanent* record — `B.race := 19; B.Fantastic := True` at $0059A390 — so the unit is already a Life creature when the region-b True Light block reads `GetStat(U,SRace,0)` at UnitCalcPre.CAS!NOUPLIFTSPEECH!+7 "IF ( (GetStat(U,SRace,0)=RCDeath)". True Light adds +1 (atk 5→6) and the region-c Destiny package then doubles the live value to 12; 100% hit vs def 0 = 12. Treating the realm write as a region-c write of the calculated record leaves True Light inert here and gives 10.',
    version: V_WARLORD,
    a: { figs:1, atk:5, res:5, hp:20, hitChance:70, abilities: { ownTrueLight: true, apotheosis: true } },
    b: { figs:1, atk:0, def:0, res:5, hp:20, toBlkMod:70 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.000, sdDmgToB: 0.000 },
  },
  sanctifyTrueLightWarlord: {
    desc: 'Sanctify (Warlord): sanctified normal unit becomes life-realm, so True Light gives +1. atk5->6 vs def2, 100% hit/block: 6-2=4 (unsanctified normal would stay 5 -> 3)',
    version: V_WARLORD,
    a: { figs:1, atk:5, res:5, hp:10, hitChance:70, abilities: { ownTrueLight: true, sanctify: true } },
    b: { figs:1, atk:0, def:2, res:5, hp:10, toBlkMod:70 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  sanctifyClergyFantasticWarlord: {
    desc: 'Sanctify (Warlord): clergy becomes Life Fantastic before the standing EncMagic rule, so its attacks bypass Weapon Immunity. atk6+TL=7 vs def2, 100% hit/block: 7-2=5. Non-clergy stays non-fantastic without EncMagic, so WI would add +10 def -> 0.',
    version: V_WARLORD,
    a: { figs:1, atk:6, res:5, hp:10, hitChance:70, weapon:'normal', abilities: { ownTrueLight: true, customAttribute: 'clergy', sanctify: true } },
    b: { figs:1, atk:0, def:2, res:5, hp:10, toBlkMod:70, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  darknessZeroMeleeMoM131: {
    summary: 'Darkness gives no melee bonus to a Death creature with melee 0.',
    desc: 'Darkness (MoM 1.31): the Death unit\'s Darkness melee bonus is gated on melee > 0 (BU_Apply_Battlefield_Effects, 131:0x90511), so a 0-melee Death attacker stays at 0 and deals nothing',
    version: V_MOM_131,
    a: { atk:0, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { atk:0, hp:10 },
    darkness: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  darknessZeroThrownMoM131: {
    summary: 'Darkness gives no bonus to Thrown 0, but raises the Death creature\'s melee 2 to 3.',
    desc: 'Darkness (MoM 1.31): the Death unit\'s Darkness ranged bonus is gated on ranged > 0 (131:0x90538), so a Thrown 0 stays 0 and throws nothing; melee 2 -> 3',
    version: V_MOM_131,
    a: { atk:2, rtb:0, rtbType:'thrown', toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { atk:0, hp:10 },
    darkness: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  cloudOfShadowDarknessMoM131: {
    summary: 'Cloud of Shadow brings Darkness, raising a Death creature\'s melee.',
    desc: "Cloud of Shadow (MoM 1.31): the city's byte 0x06 makes the battlefield's Darkness (Calc_Battlefield_Bonuses, 131:0x9A8B3), so a Death unit's melee 1 -> 2",
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { atk:0, hp:10 },
    cloudOfShadow: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  heavenlyLightTrueLightMoM131: {
    summary: 'Heavenly Light brings True Light, raising a Life creature\'s melee.',
    desc: "Heavenly Light (MoM 1.31): the city's byte 0x15 makes the battlefield's True Light (Calc_Battlefield_Bonuses, 131:0x9A8C8), so a Life unit's melee 1 -> 2",
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    b: { atk:0, hp:10 },
    heavenlyLight: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  eternalNightDarknessCoM: {
    desc: 'Eternal Night (CoM): Death unit gets normal Darkness melee bonus, not doubled. atk 1 -> 2',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { eternalNight: true } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  eternalNightEnemyResistanceCoM: {
    desc: "Eternal Night (CoM 1), held by A's wizard, takes 1 Resistance from an enemy unit of a race other than Death: BU_Construct calls the helper that does so for each holder other than the unit's controller (com1:0x8F2A3, 0x90B11..0x90B31). B's Resistance 5 becomes 4. With CoM 1's poison save modifier of -1 (com1:0x9A30F; Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md), each of the 4 poison points is lost about 70% of the time, for 2.800; the melee 1 at 100% to hit meets Defense 1, blocked about 30% of the time, for 0.700. Total 3.499. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Eternal Night the poison lands about 60% of the time, for 3.099.",
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { eternalNight: true}, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:1, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.499, sdDmgToB: 1.025 },
  },
  eternalNightOthersStackCoM1: {
    desc: "Eternal Night (CoM 1) held by two players who own neither card's side (the globals' count): the helper runs once for each holder other than the unit's controller (com1:0x8F2A3, 0x90B11..0x90B31), so B, of a race other than Death, loses 1 Resistance to each, and 5 becomes 3. With CoM 1's poison save modifier of -1 (com1:0x9A30F) each of the 4 poison points is lost about 80% of the time, 3.2, and melee 1 at 100% against Defense 0 adds 1: 4.199. The attack instrument (tools/attack_compare.js) agrees (enumerated). One holder leaves 3.799, none 3.399.",
    version: V_COM,
    eternalNightOthers: 2,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.199, sdDmgToB: 0.800 },
  },

  // --- CoM 1's two astronomical events ---
  // `BU_Apply_Battlefield_Effects`'s CoM 1 arm (unitcalc.c, com1:0x90374..0x9039A, with
  // Green Conjunction's test at com1:0x90306..0x9032B) compiles both where MoM 1.31/1.60 keep True
  // Light and Darkness (131:0x903A1..0x90635), so the controls are live in CoM 1 and the rules
  // are not the modern ones. CoM 1 has no Good Moon block.
  badMoonCoM1ReachesFantastic: {
    desc: "Bad Moon (CoM 1), the globals' event (stated since F457.3, Reference docs/DOS reconstructed/F457.3.com1-combat-enchantments.evidence.md), takes 2 Resistance from every unit and has no unit test (com1:0x90374..0x90382), so it reaches this Fantastic Nature defender, which the modern block's `not B.Fantastic` arm would skip. Resistance 5 - 2 = 3, and with the poison save modifier of -1 (com1:0x9A30F; Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md) each of the 4 poison points is lost about 80% of the time, for 3.200; the melee 1 at 100% to hit meets Defense 1, blocked about 30% of the time, for 0.700. Total 3.899. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Bad Moon the card takes 3.099; CoM2's 3 would leave 4.299.",
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    badMoon: true,
    b: { def:1, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.899, sdDmgToB: 0.922 },
  },
  natureConjunctionCoM1FantasticResistance: {
    desc: "Green Conjunction (CoM 1), the globals' event (stated since F457.3, Reference docs/DOS reconstructed/F457.3.com1-combat-enchantments.evidence.md), adds 2 Resistance as well as 2 Defense to a unit whose running race is Fantastic and not Death (com1:0x90306; the Resistance store at 0x90317, the Defense one at 0x90321). This card is the Resistance half's witness, read through a save. Resistance 5 + 2 = 7, and with the poison save modifier of -1 (com1:0x9A30F; Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md) each of the 4 poison points is lost about 40% of the time, for 1.600; the melee 1 at 100% to hit gets through Defense 1 + 2, three dice blocking about 30% each, about 34% of the time, for 0.343. Total 1.943. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the Resistance store the poison takes 2.400, for 2.743. The Defense half is pinned by natureConjunctionCoM1ReadsLiveRaceByte.",
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    natureConjunction: true,
    b: { def:1, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.943, sdDmgToB: 1.089 },
  },
  natureConjunctionCoM1DeathExcluded: {
    desc: "Green Conjunction (CoM 1), the globals' event (stated since F457.3, Reference docs/DOS reconstructed/F457.3.com1-combat-enchantments.evidence.md), excludes the Death race (`bu->race != rt_Death`, com1:0x90306), which the CoM2 block does not. A Fantastic Death defender keeps Defense 3: 10 melee hits at 100% to hit against 3 dice blocking about 30% each deal 9.100. The attack instrument (tools/attack_compare.js) agrees (enumerated). The CoM2 rule, which tests base Fantastic and nothing else, would add 2 Defense and leave 8.500.",
    version: V_COM,
    a: { figs:1, atk:10, toHitMod:70, hp:20 },
    natureConjunction: true,
    b: { def:3, hp:20, identity: { baseFantastic: true, baseRace: 'Death' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.100, sdDmgToB: 0.794 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the event excludes this unit, so neither the event nor the race moves the 9.100.',
      'combat.natureConjunction':
        'Keep, and the absence is the rule under test: the event excludes the Death race (com1:0x90306), so it adds no Defense here.',
      'b.identity.baseRace=Death':
        'Keep: the sweep ablates the race to Barbarian, whose race byte is below RACE_FIRST_FANTASTIC, which the event excludes as well. natureConjunctionCoM1ReadsLiveRaceByte is the admitted arm.',
    },
  },
  natureConjunctionCoM1ReadsLiveRaceByte: {
    desc: "Green Conjunction (CoM 1), the globals' event (stated since F457.3, Reference docs/DOS reconstructed/F457.3.com1-combat-enchantments.evidence.md), compares the running `bu->race` with RACE_FIRST_FANTASTIC (com1:0x90306), not a Fantastic flag, so a Nature-race unit whose Fantastic bit is clear is admitted: race byte 16 is at least 15 and is not 20. Defense 3 + 2 = 5 dice blocking about 30% each leave 10 melee hits at 100% to hit at 8.500. The attack instrument (tools/attack_compare.js) agrees (enumerated). The modern pair read the permanent `B.Fantastic`, false here, and would leave 9.100; this card separates the two families' reads.",
    version: V_COM,
    a: { figs:1, atk:10, toHitMod:70, hp:20 },
    natureConjunction: true,
    b: { def:3, hp:20, identity:{ baseRace:'Nature', baseFantastic:false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.500, sdDmgToB: 1.025 },
  },
  natureConjunctionCoM1NoAttackWrite: {
    desc: "Green Conjunction (CoM 1), the globals' event, writes Resistance and Defense only — com1:0x90317..0x90326 is four stores and none of them is an attack. A Fantastic Nature attacker keeps melee 10, so 10 hits at 100% vs def 0 deal 10.000. The attack instrument (tools/attack_compare.js) agrees (enumerated). The CoM2 block's `+2` to positive current melee would make it 12.000.",
    version: V_COM,
    a: { figs:1, atk:10, toHitMod:70, hp:20, identity: { baseFantastic: true, baseRace: 'Nature' } },
    natureConjunction: true,
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the event writes no attack, so neither the event nor the race that admits the unit to it can move the 10.000.',
      'combat.natureConjunction':
        'Keep, and the absence is the rule under test: the event writes Resistance and Defense only, and the defender has neither in play.',
      'a.identity.baseRace=Nature':
        'Keep: the race only admits the unit to the event, which writes no attack.',
    },
  },
  eternalNightDoubleDarknessCoM2: {
    desc: 'Eternal Night (CoM2): Death unit gets doubled Darkness attack bonus. atk 1 -> 3',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { eternalNight: true } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  eternalNightEnemyLifeResistanceCoM2: {
    desc: 'Eternal Night (CoM2): enemy Life unit gets Darkness -1 res and enemy -1 res. Poison 4 vs res 5 -> 3 gives 3.2',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { eternalNight: true, poison:4 } },
    b: { def:3, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.200, sdDmgToB: 0.800 },
  },
  eternalNightOthersResistanceCoM2: {
    desc: "Eternal Night held by a player owning neither side (CoM2): the loop at $005A22C8 lowers the non-Death defender's Resistance by 1 for a holder other than its owner, so res 5 becomes 4 and Poison 4 deals 2.800 (2.400 without the holder). The Caster.exe oracle agrees, enumerated.",
    eternalNightOthers: 1,
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison:4 } },
    b: { def:3, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.800, sdDmgToB: 0.917 },
  },
  eternalNightDoubleDarknessReachesChaosChannelsUndeadNoHealCoM2: {
    desc: 'Eternal Night (CoM2) still doubles Darkness for a Chaos-Channelled Undead unit that Raise Dead re-tagged No Heal. The doubling is the `for j := 1 to k` loop inside the `IsDeathUnit(i)` branch at $005A45EF, so it reads the same helper as the arm, and the helper\'s `ChaosChannel(u) and EncUndead` term recovers the Death realm the No Heal conversion ($005A0420) overwrote with No Heal. atk 1 + 2 = 3, 100% To Hit against Defense 0 -> 3.000. Reading the scalar realm alone sees No Heal and the card deals 1.000.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { ccDefense: true, undeadEarlier: 'raised', raiseDead: true, eternalNight: true } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.raiseDead':
        'Keep, and the absence is the rule under test: Raise Dead\'s No Heal write is the overwrite the recovery arm undoes, so without it the scalar already says Death and the same 3.000 stands. The other three are live at delta 2: without a.ability.ccDefense or a.ability.undead the helper has no second arm, and without a.ability.eternalNight there is no Darkness to double.',
    },
  },
  eternalNightEnemyResistanceExemptsChaosChannelsUndeadNoHealCoM2: {
    desc: 'Eternal Night (CoM2) exempts a Chaos-Channelled Undead unit that Raise Dead re-tagged No Heal from the enemy -1 Resistance. The block gates on `not IsDeathUnit(i)` at $005A22D9, and the helper\'s `ChaosChannel(u) and EncUndead` term recovers the Death realm the No Heal conversion ($005A0420) overwrote with No Heal, so the unit is Death to it. The same helper then pays Darkness\'s Death arm at $005A45EF, whose Resistance sits outside the doubling loop: res 5 + 1 = 6. Poison 4 at CoM\'s -1 save: 4 x (11 - 6)/10 = 2.000. Melee 1 against Defense 1 + 3 (Chaos Channels) + 2 (doubled Darkness) at 100% To Block adds nothing. Reading the scalar realm alone charges the -1 and pays no arm: res 4, 4 x 0.7 = 2.800.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { eternalNight: true, poison:4 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { ccDefense: true, undeadEarlier: 'raised', raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 1.000 },
    vacuity: {
      'b.ability.raiseDead':
        'Keep, and the absence is the rule under test: Raise Dead\'s No Heal write is the overwrite the recovery arm undoes, so without it the scalar already says Death, the unit is exempt and paid +1 res the same way, and the same 2.000 stands. The other features are live: without b.ability.ccDefense or b.ability.undead the helper has no second arm and the card returns to 2.800 (the ccDefense ablation is BUG-Q31 as written: Undead alone in the No Heal corner is not Death), without a.ability.eternalNight there is neither penalty nor Darkness (res 5, 2.400), and without a.ability.poison nothing rolls.',
    },
  },
  eternalNightEnemyResistanceStaysScalarChaosChannelsUndeadNoHealCoM: {
    desc: "Eternal Night (CoM 1): the control for eternalNightEnemyResistanceExemptsChaosChannelsUndeadNoHealCoM2. CoM 1's block is `bu->race != rt_Death` at com1:0x90B2A and has no classifier helper, and Chaos Channels' armor writes the Chaos realm over Undead's Death, so the unit is not Death there and takes the -1: res 5 - 1 = 4. Its Darkness block is `bu->race == rt_Death` at com1:0x908F0 and pays nothing. Raise Dead is never admitted: F468_Raise_Dead skips a candidate whose race is Fantastic (com1:0xAB0A3), and Chaos is, so the CoM2 No Heal re-tag has no CoM 1 counterpart. Poison 4 at CoM's -1 save fails about 70% of the time; melee 1 against Defense 1 + 3 (Chaos Channels), four dice each blocking about 30%, gets through about 24% of the time: 3.040. The attack instrument (tools/attack_compare.js) agrees (enumerated). Exempting the unit would give res 5 and 2.640.",
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { eternalNight: true}, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:1, res:5, hp:10, abilities: { ccDefense: true, undead: true, raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.040, sdDmgToB: 1.011 },
    vacuity: {
      'b.ability.undead':
        "Keep, and the absence is the rule under test: CoM 1 reads the scalar realm alone, and Chaos Channels' Chaos overwrites Undead's Death, so the Undead flag cannot make this unit Death and the -1 lands either way. Chaos Channels is live: without it the unit is Death, exempt and paid Darkness' +1 Defense and +1 Resistance, for 2.490.",
    },
  },
  eternalNightEnemyPoorSightWarlord: {
    desc: 'Eternal Night (Warlord): enemy non-Death unit gets -2 ranged attack strength ("poor vision"). Missile rtb 4 - 2 = 2 at 100% hit vs def 0 = 2 dmg',
    version: V_WARLORD,
    a: { hitChance:70, modernAttacks: { ranged: { strength:4, type:'missile' } }, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { eternalNight: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  eternalNightMagicRangedWarlord: {
    desc: 'Eternal Night (Warlord): -2 ranged penalty also applies to magic ranged. Magic ranged rtb 4 - 2 = 2 at 100% hit vs def 0 = 2 dmg',
    version: V_WARLORD,
    a: { hitChance:70, modernAttacks: { ranged: { strength:4, type:'magic' } }, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { eternalNight: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  eternalNightDeathUnitNoPoorSightWarlord: {
    desc: 'Eternal Night (Warlord): Death-realm unit is NOT affected by the -2 ranged penalty. Missile rtb 4 + doubled Darkness +2 = 6 × 100% hit vs def 0 = 6 dmg',
    version: V_WARLORD,
    a: { hitChance:70, modernAttacks: { ranged: { strength:4, type:'missile' } }, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { def:0, toBlkMod:70, hp:10, abilities: { eternalNight: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  eternalNightPoorVisionReadsRealmAtItsOwnBlockWarlord: {
    desc: 'Eternal Night (Warlord): the Poor Vision exemption reads the realm at its own region-b block, before Chaos Channels converts it. A non-Fantastic base-Death unit given CC:+Defense is still Death at UnitCalcPre.CAS!NOBLOODANDIRON!+8 "%AND (GetEnchantmentFlag(U,EncUndead,0)=0)", so it keeps its missile rtb 4 at 100% hit vs def 0 = 4. Reading the post-conversion realm would see Chaos and charge the -2. Darkness stays at its own later region-c position, where the unit is Chaos, so it adds nothing here (without Chaos Channels it adds 2, for 6). The unit is non-Fantastic because spell 93 refuses a permanently Fantastic target (F346 $0053DD65).',
    version: V_WARLORD,
    a: { figs:1, hitChance:70, modernAttacks: { ranged: { strength:4, type:'missile' } }, hp:10, identity: { baseRace: 'Death' }, abilities: { ccDefense: true } },
    b: { def:0, toBlkMod:70, hp:10, abilities: { eternalNight: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.eternalNight':
        'Keep. Inert as a consequence of the assertion: the claim is that this attacker is exempt from the Poor Vision penalty, so removing the source of the penalty is expected to leave the 4 standing. The exemption is measured by the live halves - ablating a.race=Death charges the -2 and returns 2, which is exactly the reading of the post-conversion realm the fixture rules out.',
    },
  },
  eternalNightNightGoblinsExemptWarlord: {
    desc: 'Eternal Night (Warlord): Goblin Night Goblins, template 356, are named by the Poor Vision gate itself — `(GetStat(U,STypeID,1)<>356)`, UnitCalcPre.CAS!NOBLOODANDIRON!+6 "%AND (GetStat(U,STypeID,1)<>356)" — so they keep the full Missile 5 the roster gives them. 8 figures x strength 5 = 40 dice at 30+5+10 = 45% To Hit, against defense 0 (no block dice), = 18.000. Taking the -2 would leave strength 3, 24 dice, 10.800. The defender carries Poison Immunity because the roster record also has Poison Touch=1, which would add 8 guaranteed points on top of the number under test. The +10 is the second engine block on template 356, UnitCalc.CAS!NOANGELICGUARDIAN!+3..+12 "IF (GetStat(U,STypeID,1)<>356) THEN { GOTO", which gives template 356 +10 To Hit and +10 To Defend under Eternal Night or Darkness; without it the record\'s own 35% would give 14.000.',
    version: V_WARLORD,
    aUnitName: 'Goblin Night Goblins',
    b: { figs:9, def:0, toBlkMod:70, hp:10, abilities: { eternalNight: true, poisonImmunity: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 18.000, sdDmgToB: 3.146 },
  },
  eternalNightGoblinBowmenNotExemptWarlord: {
    desc: 'Eternal Night (Warlord): the control for the template-356 exemption. Goblin Bowmen, template 348, are Goblins with a Missile attack and are not named by the gate, so strength 3 - 2 = 1. 8 figures x strength 1 = 8 dice at the record\'s 30+5 = 35% To Hit, against defense 0, = 2.800. Without the penalty it would be 24 dice, 8.400. The defender is the same record as in eternalNightNightGoblinsExemptWarlord, Poison Immunity included, so the two fixtures differ only in aUnitName.',
    version: V_WARLORD,
    aUnitName: 'Goblin Bowmen',
    b: { figs:9, def:0, toBlkMod:70, hp:10, abilities: { eternalNight: true, poisonImmunity: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.800, sdDmgToB: 1.349 },
  },
  eternalNightThrownUnaffectedWarlord: {
    desc: 'Eternal Night (Warlord): -2 ranged penalty does not apply to thrown. Melee 1 + thrown 3 at 100% hit vs def 0 = 4 dmg',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { eternalNight: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the penalty never reaches a thrown attack, so the only feature the fixture adds cannot move the total.',
      'b.ability.eternalNight':
        'Keep, and the absence is the rule under test: the -2 is a ranged penalty and the thrown channel is outside it, so melee 1 + thrown 3 stays 4 with or without Eternal Night.',
    },
  },
  armorPiercingMelee: {
    version: 'mom_1.31',
    summary: 'Armor Piercing halves the defender\'s defense against melee.',
    desc: 'Armor Piercing Melee: 2 atk 100% hit vs def 3 — AP halves and rounds down def to 1, one die at 30% block → 2 − 0.3 = 1.7',
    a: { atk:2, toHitMod:70, hp:10, abilities: { armorPiercing: true } },
    b: { def:3, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.701, sdDmgToB: 0.458 },
  },
  armorPiercingRanged: {
    version: 'mom_1.31',
    summary: 'Armor Piercing halves the defender\'s defense against a missile attack.',
    desc: 'Armor Piercing Ranged: missile rtb 2 100% hit vs def 3 — AP halves and rounds down def to 1, one die at 30% block → 1.7',
    a: { toHitMod: 70, rtbType:'missile', rtb:2, hp:10, abilities: { armorPiercing: true } },
    b: { def:3, hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.701, sdDmgToB: 0.458 },
  },
  armorPiercingThrown: {
    version: 'mom_1.31',
    summary: 'Armor Piercing halves defense against both the thrown attack and the melee.',
    desc: 'Armor Piercing Thrown: thrown 2 + melee 1 (100% hit) vs def 2 — AP halves to 1 (30% block): thrown 2 − 0.3 + melee 1 − 0.3 = 2.4',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:2, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:2, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.402, sdDmgToB: 0.647 },
  },
  armorPiercingLightningNoDoubleHalve: {
    version: 'mom_1.31',
    summary: 'Armor Piercing with Lightning Breath halves defense only once, not twice.',
    desc: 'AP + Lightning Breath: def 2 halved once (not twice) to 1 at 30% block. Breath 2 − 0.3 + melee 1 − 0.3 = 2.4 (3.0 if halved twice)',
    a: { atk:1, toHitMod:70, rtbType:'lightning', rtb:2, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:2, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.402, sdDmgToB: 0.647 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the second source of Armor Piercing adds nothing, so removing it leaves the number where it was.',
      'a.ability.armorPiercing':
        'Keep, and the absence is the rule under test: Lightning Breath already carries Armor Piercing on the thrown path (`BU_ProcessAttack`, native/attack_calls.c), so the ability is a second source of one flag and Defense is halved once, not twice. Halving twice would take def 2 to 0 and return 3.0 rather than 2.4.',
    },
  },
  armorPiercingDefenderCounter: {
    version: 'mom_1.31',
    summary: 'A defender with Armor Piercing halves the attacker\'s defense on its counterattack.',
    desc: 'Defender Armor Piercing: A 1 atk vs B def 1 at 30% block → 0.7; B 2 atk counter halves A def 2→1 → 2 − 0.3 = 1.7',
    a: { atk:1, toHitMod:70, def:2, hp:10 },
    b: { atk:2, toHitMod:70, def:1, hp:10, abilities: { armorPiercing: true } },
    expected: { dmgToA: 1.701, sdDmgToA: 0.458, dmgToB: 0.701, sdDmgToB: 0.458 },
  },
});
