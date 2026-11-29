// Numeric presets. Berserk, the Warlord combat enchantments and curses (Blood Lust through
// Blaze of Glory), the Warlord globals granted by city resources and buildings, and Black Channels.
definePresets({
  // --- Berserk ---
  berserkDoublesMelee: {
    version: 'mom_1.31',
    summary: 'Berserk doubles the attacker\'s melee strength, from 3 to 6.',
    desc: 'Berserk doubles melee attack: base 3 atk × 2 = 6, 100% hit vs 0 def → E[dmg]=6.0',
    a: { atk:3, toHitMod:70, hp:10, abilities: { berserk: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  berserkDoublesAfterHighPrayer: {
    version: 'mom_1.31',
    summary: 'Berserk doubles melee after High Prayer\'s +2 is added: (3 + 2) x 2 = 10.',
    desc: 'Berserk is a combat spell in 1.31 (SPELLDAT eligibility -2 keeps it out of the overland book, F405.spell-eligibility.evidence.md), so its cast stores the bit on the battle record alone (131:0x82673), and `BU_Apply_Battlefield_Effects`\' second `BU_Apply_Specials` call doubles melee (131:0x90A1D) after High Prayer\'s +2 (131:0x902CF): (3 + 2) × 2 = 10 → E[dmg]=10.0 (without Berserk: 5.0). The attack instrument (tools/attack_compare.js) agrees.',
    a: { atk:3, toHitMod:70, hp:10, abilities: { berserk: true, highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  berserkSetsDefToZero: {
    version: 'mom_1.31',
    summary: 'A Berserk defender with defense 5 blocks nothing: its defense drops to 0.',
    desc: 'Berserk drives own def to -20, which the end-of-recalculation clamp floors to 0: Berserked unit has def=5 but effective def=0 → all atk hits land, E[dmg]=4.0',
    a: { atk:4, toHitMod:70, hp:10 },
    b: { def:5, hp:10, abilities: { berserk: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  berserkNegativeDefenseAbsorbsHighPrayer: {
    version: 'mom_1.31',
    summary: 'Berserk wipes out High Prayer\'s defense bonus; a missile shot meets no defense at all.',
    desc: 'Berserk stores defense -20 (0xEC, 131:0x8F879, 160:0x8F876), not 0, and the floor is the clamp at the end of the recalculation. Berserk is a combat cast in 1.31 (SPELLDAT eligibility -2), so its block runs in `BU_Apply_Battlefield_Effects`\' second `BU_Apply_Specials` call (131:0x90A1D), after High Prayer\'s +2 (131:0x902CF), and overwrites it: missile 4 at 100% hit vs def 5 → +2 → -20 → 0, no defence dice → 4.0. The attack is missile because 1.31 alone gives High Prayer a −10% To Hit against enemy *melee*.',
    a: { toHitMod: 70, rtbType:'missile', rtb:4, hp:10 },
    b: { def:5, hp:20, abilities: { berserk: true, highPrayer: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.highPrayer':
        'Keep, and the absence of movement is the rule under test. Ablating High Prayer leaves 4.000 because Berserk\'s absolute -20 (131:0x8F879) stands after High Prayer\'s +2 on a combat cast and clamps to 0 either way; that the +2 cannot show through is exactly the claim.',
    },
  },
  berserkIronSkinOverridden: {
    version: 'mom_1.31',
    summary: 'Berserk overrides Iron Skin\'s defense bonus, so every melee hit lands.',
    desc: 'Berserk overrides Iron Skin: Iron Skin would give +5 def, but Berserk forces def=0 → all hits land, E[dmg]=4.0',
    a: { atk:4, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { berserk: true, ironSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.ironSkin':
        'Keep, and the absence is the rule under test. Berserk writes an absolute defense of -20 (131:0x8F879), floored to 0 by the end-of-recalculation clamp, and Iron Skin\'s block (131:0x8F4F9) stands ahead of Berserk\'s (131:0x8F860) in MoM 1.31, so Iron Skin\'s +5 is overwritten rather than added and cannot reach the block roll. Berserk is the live half. berserkSetsDefToZero is the nearest control at the same 4.0, but not a one-value sibling: it carries b.def 5 in place of the Iron Skin grant.',
    },
  },

  berserkAfterMindStormStoresNegativeGreyDefense: {
    version: 'mom_1.31',
    summary: 'A Berserk defender under Mind Storm stores its negative defense in Grey_Defense, and every hit lands.',
    desc: 'Mind Storm takes 5 from defense 0, so Berserk\'s block in the second `BU_Apply_Specials` call (131:0x90A1D) stores -5 in Grey_Defense (131:0x8F872), a signed byte (F782), before writing defense -20 (131:0x8F879), which the end-of-recalculation clamp floors to 0: melee 4 at 100% hit meets no defense dice → 4.0. The attack instrument (tools/attack_compare.js) agrees, enumerated.',
    a: { atk:4, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { berserk: true, mindStorm: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },

  // --- Warlord Berserk: +15% To Hit, -1 armor, no atk doubling, no def-zero ---
  // --- Transmute Equipment (Warlord) ---
  // The cast is `spells.ini` [264], `EnchantmentID=69`, and its block is two arms: the permanent
  // flag for every admitted target, then a non-hero re-equip. The flag is read back 298 lines
  // into `UnitCalcPre.CAS` by the hero augmentation, so hero and non-hero take disjoint halves.
  transmuteEquipmentHeroMeleeWarlord: {
    desc: 'Transmute Equipment (Warlord): the hero augmentation block reads the permanent flag the cast wrote (UnitCalcPre.CAS!NOHEROAUGMENT!-12..-2 ": Hero augmentation effect of transmute equipment spell :" "SETSTAT(U,SResistBuff,0,(GetStat(U,SResistBuff,0)+1));"), so melee 1 + 2 = 3 at 100% hit → 3 dmg',
    version: V_WARLORD,
    a: { identity: { isHero: true }, atk:1, hitChance:70, hp:10, abilities: { transmuteEquipment: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  transmuteEquipmentHeroRangedWarlord: {
    desc: 'Transmute Equipment (Warlord): the same block\'s `SETSTAT(U,SRanged,0,(GetStat(U,SRanged,0)+2))` carries no strength and no type test, so a hero missile 3 becomes 5 at 100% → 5 dmg. Gating that write on a slot flag would make it vanish for every hero the cast reached.',
    version: V_WARLORD,
    a: { identity: { isHero: true }, atk:0, modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp:10, abilities: { transmuteEquipment: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  transmuteEquipmentNonHeroAdamantiumWarlord: {
    desc: 'Transmute Equipment (Warlord): the non-hero arm writes EncMagic, EncAdamant and EncOrihalcon, and adamantium overrides the other two in the quality ladder, so melee 1 + 2 = 3 at the base 30% plus the material 10% → 1.2 dmg. A hero takes the augmentation instead and no material at all.',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { transmuteEquipment: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.849 },
  },
  transmuteEquipmentNonHeroOrihalconResWarlord: {
    desc: 'Transmute Equipment (Warlord): the same arm\'s EncOrihalcon is the armour material, so a non-hero res 5 becomes 6 and a death gaze kills at 40% → 4 expected damage',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { transmuteEquipment: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 4.899 },
  },
  transmuteEquipmentFantasticRefusedWarlord: {
    desc: 'Transmute Equipment (Warlord): `spells.ini` [264] carries `SpellTypeGroup=15`, the group whose arm of `@Spelltargeting@ValidUnitSpellTarget` refuses a permanently Fantastic target, so a fantastic creature keeps melee 1 → 1 dmg and reaches neither arm',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Chaos' }, atk:1, hitChance:70, hp:10, abilities: { transmuteEquipment: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.transmuteEquipment':
        'Keep, and the absence is the rule under test: the claim is exactly that the cast does not land on a permanently Fantastic target, so the mark is expected to move nothing. The cast refuses a Fantastic target, and a.unitType=fantastic_chaos is the live half - drop it and the same mark takes the hero augmentation or the material re-equip and the total goes from 1.000 to 3.000 (transmuteEquipmentHeroMeleeWarlord pins that value on the hero arm).',
    },
  },

  // --- Beat of Swiftness (Warlord) ---
  beatOfSwiftnessArmorPenaltyWarlord: {
    desc: 'Beat of Swiftness: def 10 loses round-to-even(10/10)=1, leaving 9. atk 10 @100% hit, 100% block → 10−9=1 dmg (without it: 10−10=0)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:10, toBlkMod:70, hp:20, abilities: { beatOfSwiftness: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  berserkWarlordPlus15ToHit: {
    desc: 'Warlord Berserk grants +15% To Hit, no atk doubling: 4 atk @ 30%+15%=45% vs def=0 → E[dmg]=1.8',
    version: V_WARLORD,
    a: { atk:4, hp:10, abilities: { berserkWarlord: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 0.995 },
  },
  berserkWarlordArmorPenalty: {
    desc: 'Warlord Berserk on defender: -1 armor and no To Block penalty (UnitCalcPre.CAS!NOTCOMBATOUTLANDER!+2..+11 ": new unit enchantment" "!NOBERSERK!", which replaced the -10% To Defend the block carried in UnitCalc.CAS before 1.5.12.8). def 10 becomes 9; atk 10 @100% hit vs 100% block → 10-9=1.0 (without it: 10-10=0). A surviving -10% To Block would move this off 1.0, so the preset pins the removal as well as the armor loss.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:10, toBlkMod:70, hp:20, abilities: { berserkWarlord: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },

  // --- Conjuring Pact nausea (Warlord) ---
  nauseaMinus10ToHit: {
    desc: 'Nausea on attacker: -10% To Hit. atk=10 @ 100%-10%=90% hit vs def=0 → E[dmg]=9.0 (without it: 10.0)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { nausea: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.949 },
  },
  nauseaMinus10ToDefend: {
    desc: 'Nausea on defender: -10% To Defend. atk=1 @100% hit; def=1 @ 100%-10%=90% block → E[dmg]=0.1 (without it: 0)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:20, abilities: { nausea: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.300 },
  },
  nauseaReadsIdentityAtItsOwnBlockWarlord: {
    desc: 'The branch is `IF FANTASTIC(U)` at UnitCalcPre.CAS!NOBERSERK!+5 "IF FANTASTIC(U) THEN {", read where that block stands. Region b runs before region c, so Raise Dead — a region-c conversion — has not made the defender fantastic yet, and the ELSE arm still applies: def=1 at 100%-10% = 90% block against atk=1 at 100% hit gives 0.1, the same as the sibling nauseaMinus10ToDefend. Reading the record the recalculation leaves instead saw a fantastic creature, took the creature-binding arm and left 0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:20, abilities: { nausea: true, raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.300 },
  },
  nauseaSpiritLinkTakesFantasticArmWarlord: {
    desc: 'Spirit Link asserts Fantastic at UnitCalcPre.CAS!NOSPIRITLINK!-11 "SETSTAT(U,AFantastic,0,1);", ahead of the Conjuring Pact branch at UnitCalcPre.CAS!NOBERSERK!+5 "IF FANTASTIC(U) THEN {" in the same file, so the defender is fantastic where that branch reads it and its creature-binding arm stores Creature Binding, a side change: the request is refused on a Fantastic unit (user, 2026-11-20, `Reference docs/Warlord control set.md` D9), and the cast is taken back. Without the -10% To Defend, def=1 blocks at a full 100% and takes 0, against the 0.1 of the sibling nauseaMinus10ToDefend.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:20, abilities: { nausea: true, spiritLink: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.nausea':
        'Keep, and the absence is the rule under test. Spirit Link\'s Fantastic assertion (ending at UnitCalcPre.CAS!NOSPIRITLINK!) stands ahead of the Nausea block in the early script hook, so the defender is already Fantastic where Nausea\'s `IF FANTASTIC(U)` (UnitCalcPre.CAS!NOBERSERK!+5 "IF FANTASTIC(U) THEN {") reads it — and the -10% To Hit / To Defend never lands. nauseaMinus10ToDefend differs only in b.abilities.spiritLink and pins 0.100 against this 0; Spirit Link is the live half.',
    },
  },

  nauseaReachesHeroWarlord: {
    desc: 'The branch is `IF FANTASTIC(U)` at UnitCalcPre.CAS!NOBERSERK!+5 "IF FANTASTIC(U) THEN {" and the -10% To Hit / To Defend pair is its ELSE arm, which the block hands to every unit it does not send to creature binding — a hero included, there being no hero test anywhere in the block. So a hero defender takes the penalty exactly as a normal one does: def=1 at 100%-10% = 90% block against atk=1 at 100% hit gives 0.1, the same as the sibling nauseaMinus10ToDefend. A gate that excluded heroes as well as Fantastic units would leave 0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10 },
    b: { identity: { isHero: true }, def:1, toBlkMod:70, hp:20, abilities: { nausea: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.300 },
    vacuity: {
      'b.identity.isHero=true':
        'Keep, and the inertness is the claim: the sweep ablates unitType to \'normal\' (UNIT_FIELD_DEFAULTS, tools/preset_vacuity_sweep.js), and \'normal\' is precisely the identity a hero is asserted to answer alike. The ELSE arm of `IF FANTASTIC(U)` (UnitCalcPre.CAS!NOBERSERK!+5 "IF FANTASTIC(U) THEN {") carries no hero test, so the gate admits both; no ablation between the two can move a number. b.ability.nausea is the live half, and nauseaMinus10ToDefend pins the same 0.100 on the normal identity.',
    },
  },

  // --- Magic Immunity curse gating ---
  // Magic Immunity (and, for Mind Storm, Illusion Immunity) hard-blocks these
  // magic-based curses: the gated attacker keeps its full strength / to-hit.
  // Each test diverges from the ungated result, so removing the gate fails it.
  magicImmunityGatesWeakness: {
    desc: 'Magic Immunity blocks Weakness: melee stays 10 (ungated −3 → 7). 100% hit vs def 0 → 10',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, weakness: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.weakness':
        'Keep, and the absence is the rule under test. The curse is refused and its flag is never written: the modern handler refuses at T9 of the target tail and at `CombatSpellEffect`\'s $5C9D2D guard, both on the calculated Magic Immunity byte, after the [69] request that the same innate byte refuses (F368 C18), so the curse the fixture configures is gone before any block could read it. Magic Immunity is the live half — ablating it lets Weakness land and the melee falls to 7.',
    },
  },
  magicImmunityGatesBlackSleep: {
    desc: 'Magic Immunity blocks Black Sleep: defender rolls normally (ungated = max damage). atk 10 @ 30% hit vs def 0 → 3.0 (ungated 10)',
    version: V_COM2,
    a: { atk:10, hp:10 },
    b: { def:0, hp:20, abilities: { magicImmunity: true, enchantment_magicImmunity: true, blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 1.449 },
    vacuity: {
      'b.ability.blackSleep':
        'Keep, and the absence is the rule under test. The curse is refused and its flag is never written: the modern handler refuses at T9 of the target tail and at `CombatSpellEffect`\'s $5C9D2D guard, both on the calculated Magic Immunity byte, after the [69] request that the same innate byte refuses (F368 C18), so the defender rolls normally instead of taking doom-style assigned damage. Magic Immunity is the live half. CoM2\'s positive Black Sleep is blackSleepCastAdmittedCoM2 (presets_curses_and_undead.js).',
    },
  },
  magicImmunityGatesShatter: {
    desc: 'Magic Immunity blocks Shatter: melee stays 10 (ungated → 1). 100% hit vs def 0 → 10',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, shatter: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.shatter':
        'Keep, and the absence is the rule under test. The curse is refused and its flag is never written, so the melee is never capped at 1. Magic Immunity is the live half. The refusal it witnesses is the Shatter handler\'s tail T9 and $5C9D2D guard on the calculated Magic Immunity byte. CoM2\'s positive Shatter behaviour is asserted elsewhere — shatterCastAdmittedCoM2 and shatterCastRefusedFantasticCoM2 (presets_curses_and_undead.js) carry it on the cast path.',
    },
  },
  magicImmunityGatesVertigo: {
    desc: 'Magic Immunity blocks Vertigo: To Hit stays 100% (ungated −25% → 75%). atk 10 vs def 0 → 10 (ungated 7.5)',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, vertigo: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.vertigo':
        'Keep, and the absence is the rule under test. The curse is refused and its flag is never written: the modern handler refuses at T9 of the target tail and at `CombatSpellEffect`\'s $5C9D2D guard, both on the calculated Magic Immunity byte, after the [69] request that the same innate byte refuses (F368 C18), so the -25% To Hit never lands. Magic Immunity is the live half — ablating it drops the hit chance to 75% and the total to 7.5.',
    },
  },
  magicImmunityGatesWarpAttack: {
    desc: 'Magic Immunity blocks Warp Creature (attack): melee stays 10 (ungated halved → 5). 100% hit vs def 0 → 10',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, warpAttack: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.warpAttack':
        'Keep, and the absence is the rule under test. The curse is refused and its flag is never written: the modern handler refuses at T9 of the target tail and at `CombatSpellEffect`\'s $5C9D2D guard, both on the calculated Magic Immunity byte, after the [69] request that the same innate byte refuses (F368 C18), so the melee halving never runs. Magic Immunity is the live half — ablating it halves the melee to 5.',
    },
  },
  magicImmunityGatesMindStorm: {
    desc: 'Magic Immunity blocks Mind Storm: melee stays 10 (ungated −3 → 7). 100% hit vs def 0 → 10',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, mindStorm: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.mindStorm':
        'Keep, and the absence is the rule under test. The curse is refused and its flag is never written, so the -3 melee never lands. Mind Storm [67] is group 14, which `CombatSpellEffect`\'s $5C9D2D guard skips, so the refusal is the target tail\'s T9 alone, on the calculated Magic Immunity byte, under the CLAUDE.md Immunitycheck ruling. Magic Immunity is the live half — ablating it drops the melee to 7. illusionImmunityGatesMindStorm is the Illusion arm (tail T8).',
    },
  },
  illusionImmunityGatesMindStorm: {
    desc: 'Illusion Immunity blocks Mind Storm: melee stays 10 (ungated −3 → 7). 100% hit vs def 0 → 10',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { illusionImmunity: true, mindStorm: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.mindStorm':
        'Keep, and the absence is the rule under test. Mind Storm\'s admission asks the target tail\'s T8 and then `CombatSpellEffect`\'s Illusion guard ($5C9C43) of the calculated record, so the handler refuses and the -3 melee never lands. Illusion Immunity is the live half — ablating it drops the melee to 7.',
    },
  },
  illusionImmunityGatesVertigo: {
    desc: 'Illusion Immunity blocks Vertigo: To Hit stays 100% (ungated −25% → 75%). atk 10 vs def 0 → 10 (ungated 7.5)',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { illusionImmunity: true, vertigo: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.vertigo':
        'Keep, and the absence is the rule under test. `CombatSpellEffect`\'s Illusion guard ($5C9C43) refuses Vertigo\'s admission on the calculated Illusion Immunity, so the -25% To Hit never lands. Illusion Immunity is the live half — ablating it drops the hit chance to 75% and the total to 7.5.',
    },
  },
  magicImmunityGatesNausea: {
    desc: 'Magic Immunity blocks Nausea: To Hit stays 100% (ungated −10% → 90%). atk 10 vs def 0 → 10 (ungated 9)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, nausea: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.nausea':
        'Keep, and the absence is the rule under test. Nausea is refused on Magic Immunity and the flag is never written, so the Nausea block\'s -10% To Hit (the ELSE arm of UnitCalcPre.CAS!NOBERSERK!+5 "IF FANTASTIC(U) THEN {") never fires. Magic Immunity is the live half — ablating it drops the hit chance to 90% and the total to 9. This refusal is inferred rather than read: Nausea is a UnitCalcPre.CAS effect with no spells.ini record, so no `NonMagic` flag decides it.',
    },
  },
  temporalTwistBypassesMagicImmunity: {
    desc: 'Temporal Twist bypasses Magic Immunity: the Warlord block gates on the side-wide CGTemporalTwist combat global and carries no per-unit flag and no immunity term, so there is no roll for the immunity to refuse. A loses First Strike and B retaliates (dmgToA=5)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, firstStrike: true, temporalTwist: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.magicImmunity':
        'Keep, and the absence of its effect is the rule under test: the immunity must not reach Temporal Twist, so ablating it changes nothing. It did until 2026-09-03, when `temporalTwist` left MAGIC_IMMUNITY_GATED_CURSES — before that the strip cleared the Twist here, First Strike stood and dmgToA was 0. a.ability.temporalTwist is the live half: ablating it leaves First Strike in place and A kills B before the counter. The sibling assertion for a combat global that was never gated is blackPrayerBypassesMagicImmunity.',
      'a.ability.firstStrike':
        'Keep. Inert as a consequence of the assertion, exactly as in temporalTwistStripsFirstStrikeWarlord: the Temporal Twist block (ending at UnitCalc.CAS!NOTEMPORALTWIST!) clears the flag before the melee exchange reads it, so removing it from the fixture as well changes nothing.',
    },
  },
  // The grant/strip combination: every fixture above states its immunity directly, so none of
  // them says what happens when the immunity is *granted* during the derivation. These two do,
  // one per grant that reaches the strip's own gates.
  blackPrayerBypassesMagicImmunity: {
    desc: 'Black Prayer is NOT gated by Magic Immunity (on the MoM bypass list): melee 10 still −1 → 9 vs def 0 at 100% hit',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, blackPrayer: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.magicImmunity':
        'Keep, and the absence is the rule under test. Black Prayer has no per-unit cast for an immunity to refuse, so the immunity moves no number: Black Prayer is a combat global gated on a side-indexed global rather than a flag on the unit, so no per-unit resistance roll is ever made for the immunity to close. Black Prayer is the live half at melee 10 -> 9.',
    },
  },

  // --- Blood Lust ---
  bloodLustDoublesVsNormalCoM: {
    desc: 'Blood Lust doubles melee vs normal units in CoM: 3 atk → 6, 100% hit vs 0 def → 6.0',
    version: V_COM,
    a: { atk:3, toHitMod:70, hp:10, abilities: { bloodLust: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  bloodLustHeroTargetCoM2: {
    desc: 'Blood Lust treats heroes as normal targets in CoM2: 3 atk → 6 vs hero → 6.0',
    version: V_COM2,
    a: { atk:3, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { identity: { isHero: true }, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.identity.isHero=true':
        'Keep, and the absence is the rule under test. The sweep ablates unitType to \'normal\' (UNIT_FIELD_DEFAULTS, tools/preset_vacuity_sweep.js), which is the claim itself: `ApplyAttack` doubles a melee or thrown strength under Blood Lust against any target that is not Fantastic ($005B214E..$005B21C4; native/caster/apply_attack.c), and a hero is no more Fantastic than a normal unit, so the two answer alike and no ablation can separate them. Blood Lust is the live half.',
    },
  },
  bloodLustDoublesThrownCoM2: {
    desc: 'Blood Lust (CoM2): Thrown 3 doubles to 6 vs a normal 6-HP target and kills it before melee. Without the Thrown doubling, Thrown 3 + doubled melee 2 would deal only 5',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hp:10, abilities: { bloodLust: true } },
    b: { def:0, toBlkMod:70, hp:6 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  bloodLustDoesNotDoubleFireBreathCoM2: {
    desc: 'Blood Lust (CoM2): Fire Breath 3 remains 3 against a normal target; only melee and Thrown enter the doubling block',
    version: V_COM2,
    a: { atk:0, modernAttacks: { fireBreath: { strength:3, type:'fire' } }, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { def:0, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Blood Lust does not reach the breath channel, so the only feature the fixture adds cannot move the breath 3.',
      'a.ability.bloodLust':
        'Keep, and the absence is the rule under test. `ApplyAttack` doubles the strength under Blood Lust only on a melee or thrown call ($005B214E..$005B21C4; native/caster/apply_attack.c); Fire Breath is a call of its own attack type and keeps its strength, so Blood Lust has no breath effect to remove. bloodLustDoublesThrownCoM2 runs the same version and ability with a thrown channel and pins the doubling at 6.000, though it is not a one-value sibling — it differs in a.atk, the channel, the To Hit fields and b.hp.',
    },
  },
  bloodLustThrownCoM1MeleeOnly: {
    desc: 'CoM 1 Blood Lust remains melee-only: melee 1 doubles to 2 while Thrown 3 stays 3, for 5 total damage',
    version: V_COM,
    a: { atk:1, rtbType:'thrown', rtb:3, toHitMod:70, hp:10, abilities: { bloodLust: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  bloodLustThrownCoM2: {
    desc: 'CoM2 Blood Lust doubles melee 1 and Thrown 3 against a non-Fantastic target, for 8 total damage',
    version: V_COM2,
    a: { atk:1, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  bloodLustThrownFantasticTargetCoM2: {
    desc: 'CoM2 Blood Lust does not double melee 1 or Thrown 3 against a Fantastic target, for 4 total damage',
    version: V_COM2,
    a: { atk:1, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { def:0, hp:20, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.bloodLust':
        'Keep, and the absence is the rule under test. `ApplyAttack`\'s Blood Lust doubling is gated on a target that is not Fantastic ($005B214E..$005B21C4; native/caster/apply_attack.c), so against a fantastic defender the strength is unchanged on both the melee and the thrown call and Blood Lust has nothing to remove. bloodLustThrownCoM2 differs only in b.unitType and pins 8.000 against this 4.000; b.unitType is the live half.',
    },
  },
  bloodLustThrownWarlord: {
    desc: 'Warlord Blood Lust doubles melee 1 and Thrown 3 against a non-Fantastic target, for 8 total damage',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  bloodLustLightningBreathUndoubledWarlord: {
    desc: 'Warlord Blood Lust leaves Lightning Breath undoubled: breath 3 + doubled melee 1 to 2 = 5.0',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { lightningBreath: { strength:3, type:'lightning' } }, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  bloodLustPhysicalRangedUndoubledCoM2: {
    desc: 'CoM2 Blood Lust leaves physical ranged undoubled: missile 3 = 3.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Blood Lust does not reach the conventional ranged channel, so the only feature the fixture adds cannot move the missile 3.',
      'a.ability.bloodLust':
        'Keep, and the absence is the rule under test. `ApplyAttack` doubles the strength under Blood Lust only on a melee or thrown call ($005B214E..$005B21C4; native/caster/apply_attack.c), and a ranged volley is neither, so Blood Lust has no ranged strength to double and nothing to remove. bloodLustMagicalRangedUndoubledWarlord makes the same claim at the other modern engine; it is not a one-value sibling, differing in `version` and in the ranged `type`.',
    },
  },
  bloodLustMagicalRangedUndoubledWarlord: {
    desc: 'Warlord Blood Lust leaves magical ranged undoubled: a magical shot of 3 stays 3.0 where the doubling would make it 6.0. The attack type token is the modern `magic` — the spelled-out magic_sorcery this preset used before is in no type list, so the unit had no attack at all and the preset could never fail.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:3, type:'magic' } }, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Warlord Blood Lust does not reach the conventional ranged channel, so the only feature the fixture adds cannot move the magical shot of 3.',
      'a.ability.bloodLust':
        'Keep, and the absence is the rule under test. `ApplyAttack` doubles the strength under Blood Lust only on a melee or thrown call ($005B214E..$005B21C4; native/caster/apply_attack.c), and a ranged volley is neither; the version is not what withholds the doubling here, since CoM2 and Warlord run the one `ApplyAttack`. bloodLustPhysicalRangedUndoubledCoM2 makes the same claim at CoM2; it is not a one-value sibling, differing in `version` and in the ranged `type`.',
    },
  },
  bloodLustDoomGazeUndoubledCoM2: {
    desc: 'CoM2 Blood Lust leaves Doom Gaze undoubled: gaze 3 + doubled melee 1 to 2 = 5.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { bloodLust: true, doomGaze: 3 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  bloodLustNoDoubleVsFantasticCoM: {
    desc: 'Blood Lust does not double against fantastic units: 3 atk stays 3 vs fantastic target → 3.0',
    version: V_COM,
    a: { atk:3, toHitMod:70, hp:10, abilities: { bloodLust: true } },
    b: { hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.bloodLust':
        'Keep, and the absence is the rule under test. `targetIsNormal` is false for a fantastic defender, so `bloodLustMeleeAttack` returns the strength unchanged (combat_effects.js) and Blood Lust has nothing to remove. bloodLustDoublesVsNormalCoM differs only in b.unitType and pins 6.000 against this 3.000; b.unitType is the live half.',
    },
  },
  bloodLustFantasticBecomesDeathRealmCoM2: {
    desc: 'Blood Lust converts a fantastic_chaos unit into Death realm in CoM2: Darkness gives +1 atk to Death units, so atk 1 → 2, doubled to 4 vs normal → 4.0',
    version: V_COM2,
    darkness: true,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { bloodLust: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  bloodLustBypassesWeaponImmunityCoM2: {
    desc: 'Blood Lust makes a normal attacker undead/Fantastic before CoM2 derives EncMagic, so Weapon Immunity is bypassed; the normal target still takes doubled melee: 5 atk → 10 vs def 2 → 9.4',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { def:2, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.400, sdDmgToB: 0.648 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test. Blood Lust\'s compiled block ($0059F5DC) makes the unit Fantastic ahead of the Chaos Surge block, so the Fantastic arm of EncMagic, read there, is set. `ApplyAttack` passes that flag as `EffectiveDefense`\'s `ismagic` ($005B292A), and its Weapon Immunity test, `not ismagic and weaponimmunity` ($0059681A; native/caster/apply_attack.c), never adds its bonus. The defender\'s Weapon Immunity therefore has no defense to contribute. bloodLustDoesNotBypassWeaponImmunityWarlord differs only in `version` and pins 6.400 against this 9.400; Blood Lust is the live half.',
    },
  },
  bloodLustVulnerableToExorciseCoM2: {
    desc: 'Blood Lust makes a normal unit a created-undead fantastic Death unit in CoM2, so Exorcise can target it: −6 plus the created-undead −3 leaves res 12 at effective 3, so pFail=0.7 and 1 attacking figure vs a 2-figure target gives E[banish]=7 plus 1 physical → 8.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -6 } },
    b: { figs:2, def:0, res:12, hp:10, abilities: { bloodLust: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.583, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 7.000, sdIrrDmgToB: 4.583 },
  },
  bloodLustNotUndeadWarlord: {
    desc: 'Warlord: Bloodlust no longer turns the unit undead, so it stays non-fantastic and Exorcise cannot target it. Same setup as the CoM2 pair (1 fig Exorcise −6 vs 2-fig res 12 normal w/ bloodLust); only the 1 physical melee hit lands → 1.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -6 } },
    b: { figs:2, def:0, res:12, hp:10, abilities: { bloodLust: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that neither half can act. Warlord Blood Lust leaves the defender a normal unit, so the Exorcise the attacker carries has no fantastic target, and the 1.000 is the bare melee hit that remains.',
      'b.ability.bloodLust':
        'Keep, and the absence is the rule under test. Warlord\'s Blood Lust is written by the late script hook (ending at UnitCalc.CAS!NOTFRENZY!), which "no longer turn unit undead", after the compiled Blood Lust block ($0059F5DC) that makes a CoM2 unit Undead and Fantastic has run. The defender stays non-fantastic and `ApplyAttack` makes no Exorcise roll, which it gates on the target\'s calculated `Fantastic` ($005B2ABF; native/caster/apply_attack.c). bloodLustVulnerableToExorciseCoM2 differs only in `version` and pins 8.000 against this 1.000.',
    },
  },
  bloodLustDoesNotBypassWeaponImmunityWarlord: {
    desc: 'Warlord: Bloodlust attacker stays normal, so Weapon Immunity DOES apply (+10 def). atk 5 doubled to 10 vs effective def 12 (2+10), 100% hit, 30% block → 10 - 12*0.3 = 6.4',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { bloodLust: true } },
    b: { def:2, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.400, sdDmgToB: 1.587 },
  },

  // --- Bloodsucker (Warlord) ---
  // Per-phase trigger: if base attack deals ≥1 dmg through armor, +2 dmg / +2 heal.
  // Cap: 1 trigger per phase regardless of attacker figure count.
  bloodsuckerBasicMeleeWarlord: {
    desc: 'Bloodsucker melee: 1 fig atk 5, 100% hit vs def 0 → 5 base + 2 BS = 7.0',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { bloodSucker: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact. The fixture\'s one candidate is the `bloodSucker` ability, whose terms are its key and its label \'Blood Sucker\' (tools/preset_vacuity_sweep.js; abilities.js); both tokenise to \'blood sucker\', while the preset key tokenises to \'bloodsucker basic melee warlord\', where the ability is one unsplittable token, so `containsRun` cannot match it (tools/preset_vacuity_sweep.js). The candidate itself is live: Blood Sucker adds its damage to any result above zero ($005B3216..$005B3295; native/caster/frontier_steps.c).',
    },
  },
  bloodsuckerMultiFigCapWarlord: {
    desc: 'Bloodsucker cap: 4 figs each atk 1 (100% hit, def 0) = 4 base dmg, +2 BS once (not 4×2). Total 6.0.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:3, abilities: { bloodSucker: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact: `containsRun` looks for \'blood sucker\', the tokens of both terms the one candidate offers (tools/preset_vacuity_sweep.js; label in abilities.js), and the key tokenises to \'bloodsucker multi fig cap warlord\', in which the ability is one unsplittable token (tools/preset_vacuity_sweep.js). The candidate is live, and the fixture pins the once-per-call rule: Blood Sucker reads the finished result of one `ApplyAttack` ($005B3216..$005B3295), so four attacking figures still add 2 once rather than 4x2. bloodsuckerBasicMeleeWarlord is the one-figure control at the same 2, differing in a.figs, a.atk and a.hp.',
    },
  },
  bloodsuckerArmorBlocksAllNoTriggerWarlord: {
    desc: 'Bloodsucker requires ≥1 dmg through armor: 1 fig atk 1 (100% hit) vs def 5 (100% block) → 0 base dmg, no trigger. Total 0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { bloodSucker: true } },
    b: { def:5, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: Blood Sucker fires only on a result above zero ($005B3216..$005B3295), which is the assertion itself, so with the armor blocking every point the one feature the fixture adds cannot move the zero.',
      'name-binds-nothing':
        'Keep, and the absence is the rule under test. A tokenisation artefact as well: `containsRun` looks for \'blood sucker\', the tokens of both terms the one candidate offers (tools/preset_vacuity_sweep.js; label in abilities.js), and the key tokenises to \'bloodsucker armor blocks all no trigger warlord\', where the ability is one unsplittable token (tools/preset_vacuity_sweep.js). bloodsuckerBasicMeleeWarlord is the positive arm at 7.000; it differs in a.atk, b.def and b.hp.',
    },
  },
  bloodsuckerThrownMeleeDoubleTriggerWarlord: {
    desc: 'Bloodsucker fires per phase: 1 fig thrown 1 + melee 1 (both 100% hit, def 0) → thrown 1+2 + melee 1+2 = 6.0.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hitChance:70, hp:10, abilities: { bloodSucker: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact: `containsRun` looks for \'blood sucker\', the tokens of both terms the one candidate offers (tools/preset_vacuity_sweep.js; label in abilities.js), and the key tokenises to \'bloodsucker thrown melee double trigger warlord\', in which the ability is one unsplittable token (tools/preset_vacuity_sweep.js). The candidate is live, and the fixture pins the per-phase multiplicity: the thrown and the melee attack are each their own `ApplyAttack`, so the 2 is added twice.',
    },
  },
  bloodsuckerHasteDoublesWarlord: {
    desc: 'Bloodsucker with Haste: each of two melee strikes is a separate trigger. 1 fig atk 1, def 0, hasted: (1+2) + (1+2) = 6.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { bloodSucker: true, haste: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  bloodsuckerRangedWarlord: {
    desc: 'Bloodsucker fires on ranged: 1 fig missile 1 (100% hit, def 0) → 1+2 = 3.0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { bloodSucker: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact: `containsRun` looks for \'blood sucker\', the tokens of both terms the one candidate offers (tools/preset_vacuity_sweep.js; label in abilities.js), and the key tokenises to \'bloodsucker ranged warlord\', in which the ability is one unsplittable token (tools/preset_vacuity_sweep.js). The candidate is live, and the fixture pins the ranged channel: the ranged `ApplyAttack` reads the flag too, so the 2 lands on a missile shot as well as in melee.',
    },
  },
  bloodsuckerCapAtRemHPWarlord: {
    desc: 'Bloodsucker +2 is added after the attack, uncapped inside the phase: atk 5 vs hp 6 (no figs lost) → base 5 + BS 2 = 7, which the phase publishes clipped at the target\'s remaining 6.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { bloodSucker: true } },
    b: { def:0, toBlkMod:70, hp:6 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000, regDmgToB: 7.000, sdRegDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact: `containsRun` looks for \'blood sucker\', the tokens of both terms the one candidate offers (tools/preset_vacuity_sweep.js; label in abilities.js), and the key tokenises to \'bloodsucker cap at rem hp warlord\', in which the ability is one unsplittable token (tools/preset_vacuity_sweep.js). The candidate is live, and the fixture pins where the clamp is: Blood Sucker adds its damage to the result uncapped ($005B3271), so 5 + 2 is 7 inside the phase, clipped when the phase publishes it to the target\'s remaining 6.',
    },
  },
  bloodsuckerCounterAttackWarlord: {
    desc: 'Bloodsucker fires on counter-attack: defender (BS) counters with atk 3 → 3 base + 2 BS = 5 to attacker. Attacker atk 1 deals 1 to defender (no BS).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, def:0, toBlkMod:70 },
    b: { atk:3, hitChance:70, def:0, toBlkMod:70, hp:20, abilities: { bloodSucker: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact: `containsRun` looks for \'blood sucker\', the tokens of both terms the one candidate offers (tools/preset_vacuity_sweep.js; label in abilities.js), and the key tokenises to \'bloodsucker counter attack warlord\', in which the ability is one unsplittable token (tools/preset_vacuity_sweep.js). The candidate is live, and the fixture pins the side: the counterattack\'s `ApplyAttack` reads the defender\'s own flag, so the 2 rides B\'s counterattack for dmgToA 5.000 while A\'s melee, which carries no Blood Sucker, stays at dmgToB 1.000.',
    },
  },

  // --- Vampirism (Warlord enchantment: grants undead + Blood Sucker, thrown/breath → melee) ---
  vampirismGrantsBloodSuckerWarlord: {
    desc: 'Vampirism grants Blood Sucker: 1 fig atk 5, 100% hit vs def 0 → 5 base + 2 BS = 7.0. (Without the granted BS it would be 5.0.)',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { vampirism: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000, regDmgToB: 2.000, sdRegDmgToB: 0.000, undDmgToB: 5.000, sdUndDmgToB: 0.000 },
  },
  vampirismGrantsUndeadImmunityWarlord: {
    desc: 'Vampirism makes defender undead → Life Steal immune. Atk 1 (100% blocked by def 1) + attacker Life Steal -3 vs res 5 → 0 (immune). Without undead it would be 3.6.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { lifeSteal: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { vampirism: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  vampirismUndeadNormalizationEnablesDarknessWarlord: {
    desc: 'A landed Vampirism cast stores permanent EncUndead before recalculation, so Undead normalization writes Death realm and Darkness raises melee 1 to 2. Blood Sucker adds 2, for 4.0 at 100% hit against Defense 0; a normalization that ignored the cast mark would deal 3.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { vampirism: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    darkness: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000, regDmgToB: 2.000, sdRegDmgToB: 0.000, undDmgToB: 2.000, sdUndDmgToB: 0.000 },
  },
  vampirismThrownToMeleeTransferWarlord: {
    desc: 'Vampirism script transfer: thrown 5, melee 2 vs def 2 (100% hit/block). Melee becomes 2+trunc(5/2)=4 → 2 through +2 Blood Sucker = 4; thrown drops to 1 → 0. Total 4.0. Without transfer: thrown 5→3 +2 Blood Sucker = 5, melee 2→0 = 5.0.',
    version: V_WARLORD,
    a: { atk:2, modernAttacks: { thrown: { strength:5, type:'thrown' } }, hitChance:70, hp:10, abilities: { vampirism: true } },
    b: { def:2, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000, regDmgToB: 2.000, sdRegDmgToB: 0.000, undDmgToB: 2.000, sdUndDmgToB: 0.000 },
  },
  vampirismRefusedOnFantasticWarlord: {
    desc: 'Vampirism is spells.ini [257], SpellTypeGroup=15, the normal-unit buff class, and the group-15 arm of the target ladder refuses a permanently Fantastic unit. The same 1 fig atk 5 at 100% hit vs def 0 as vampirismGrantsBloodSuckerWarlord, but Fantastic: the cast is refused, no Blood Sucker is granted, and the attack deals 5.0 rather than 7.0.',
    version: V_WARLORD,
    a: { figs:1, atk:5, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { vampirism: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  // --- Revenant (Warlord enchantment: grants undead + melee Death Touch 0) ---
  revenantGrantsDeathTouchWarlord: {
    desc: 'Revenant grants Death Touch 0: atk 1 (100% blocked by def 1) + granted Death Touch 0 vs Res 5 — pFail (10−5)/10 = 0.5, E[dmg] = 0.5 × 10 = 5.0. Without Revenant it would be 0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { revenant: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 5.000 },
  },
  revenantDeathTouchOnThrownWarlord: {
    desc: 'Revenant writes Death Touch 0 to melee flags, which Caster.exe also uses for Thrown: thrown 1 is fully '
        + 'blocked by def 1, and the Thrown call and the unconditional melee call each make one Death 0 attempt '
        + 'vs Res 5, so 1 - 0.5^2 = 0.75 x 10 hp = 7.5. Without the Thrown record sharing only melee would roll, '
        + 'for 5.0.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hitChance:70, hp:10, abilities: { revenant: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.500, sdDmgToB: 4.330 },
  },
  revenantDeathTouchNotRangedWarlord: {
    desc: 'Revenant clears the general/ranged Death Touch records: magic 1 fully blocked by def 1 and the melee-only Death Touch does not join the ranged attack → 0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { revenant: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the melee-only Death Touch does not join a ranged attack, and the magic 1 is fully blocked by def 1, so the one feature the fixture adds cannot move the zero.',
      'a.ability.revenant':
        'Keep, and the absence is the rule under test. The admitted Revenant cast leaves the early script hook\'s Revenant block to clear the general and ranged AttackFlagsT Death Touch and set melee to 0 (`UnitCalcPre.CAS`, up to `UnitCalcPre.CAS!NOTREVENANT!`; native/caster/scripts_warlord.c). A ranged call merges the general flags with the ranged ones (`mergeflags`, $005B2149), neither of which then carries Death Touch, so `ApplyAttack` makes no Death Touch roll ($005B2C4D; native/caster/apply_attack.c). revenantDeathTouchOnThrownWarlord is the positive arm at 7.500, where a thrown call merges the melee flags ($005B1EBF), which carry the Death Touch the block sets; it is not a one-value sibling, differing in a.atk, in the channel, and in the rangedCheck/rangedDist pair.',
    },
  },
  revenantOverwritesStrongerDeathTouchWarlord: {
    desc: 'Revenant unconditionally replaces intrinsic Death Touch -3 with melee Death Touch 0: fully blocked melee averages 5.0, not the intrinsic 8.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { revenant: true, deathTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 5.000 },
    vacuity: {
      'a.ability.deathTouch':
        'Keep, and the absence is the rule under test. the early script hook\'s Revenant block clears the general AttackFlagsT Death Touch the intrinsic -3 was seeded into and sets the melee record to 0 (`UnitCalcPre.CAS`), so the -3 can never reach `ApplyAttack`\'s Death Touch roll ($005B2C4D; native/caster/apply_attack.c). That the ablation changes nothing is the assertion: revenantGrantsDeathTouchWarlord differs only in a.abilities.deathTouch and pins the same 5.000. The discriminating control is Revenant itself, which the sweep measures as live — remove it and the intrinsic -3 survives into the melee call.',
    },
  },
  revenantClearsIntrinsicRangedDeathTouchWarlord: {
    desc: 'Revenant clears an intrinsic general Death Touch for the ranged channel too: the region-b block writes the general and ranged Death Touch to the absent 100 and only melee to 0, so magic 1 fully blocked by def 1 deals 0. deathTouchRangedMagicWarlord is the same card without Revenant, where the general -3 joins the ranged attack for 8.0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { revenant: true, deathTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  revenantGrantsUndeadImmunityWarlord: {
    desc: 'Revenant makes defender undead → Death Touch immune. Atk 1 (100% blocked by def 1) + attacker Death Touch -3 vs Res 5 → 0 (immune). Without undead it would be (10−5−3)/10 × 10 = 2.0. '
        + 'The subject is that dmgToB stays 0; dmgToA is the defender\'s own Revenant Death Touch 0, which rides '
        + 'its unconditional counterattack at melee 0 against Res 0 and kills the attacking figure for 10.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { deathTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { revenant: true } },
    expected: { dmgToA: 10.000, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  revenantUndeadTakesTrueLightPenaltyWarlord: {
    desc: 'A landed Revenant cast stores permanent EncUndead before recalculation, so True Light reduces melee 5 to 4. At 100% hit against Defense 0 that deals 4.0; Death Immunity suppresses Revenant Death Touch so the one-point difference isolates the True Light reader. A gate that ignored the Revenant cast mark would deal 5.0.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { ownTrueLight: true, revenant: true } },
    b: { def:0, toBlkMod:70, res:5, hp:20, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  // --- Exorcise (Warlord touch: resist-or-banish vs fantastic units) ---
  exorciseFantasticWarlord: {
    desc: 'Exorcise -3 vs fantastic Res 5: atk 1 (100% blocked by def 1) + Exorcise touch, effRes 5-3=2 → pFail 0.8 × 10 hp = 8.0. Non-fantastic defender would be immune (0).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  exorciseNonFantasticImmuneWarlord: {
    desc: 'Exorcise only affects fantastic units: same Exorcise -3 vs a NORMAL defender → 0. (As fantastic it would be 8.0.)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Exorcise cannot touch a non-fantastic defender, and the melee 1 is fully blocked by def 1, so the one feature the fixture adds cannot move the zero.',
      'a.ability.exorcise':
        'Keep, and the absence is the rule under test. `ApplyAttack` makes the Exorcise roll only against a Fantastic target ($005B2ABF; native/caster/apply_attack.c), and this fixture leaves b.unitType at the default \'normal\' (UNIT_DEFAULTS, fields.js), so there is no banish roll for the ablation to remove. exorciseFantasticWarlord differs only in b.unitType and pins 8.000 against this 0; b.unitType is the live half.',
    },
  },
  exorciseUndeadExtraPenaltyWarlord: {
    desc: 'Exorcise (like Dispel Evil) hits created-undead with an additional -3: Exorcise 0 vs an undead (fantastic_death) defender Res 5 → effRes 5-3=2 → pFail 0.8 × 10 = 8.0. A non-undead fantastic defender would be effRes 5 → 0.5 × 10 = 5.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: 0 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { undeadEarlier: 'raised' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  // --- Destruction (CoM2/Warlord touch: one roll per attacking figure, whole-unit outcome) ---
  // Defenders are 4 figures x 10 hp = 40 total so a whole-unit kill is distinguishable from
  // the per-figure kill that Stoning/Death Touch would produce (which would be 10 per fail).
  destructionWholeUnitCoM2: {
    desc: 'Destruction 0 vs Res 5: one attacker figure makes one attempt. Melee atk 1 is fully blocked; a failure assigns the engine\'s flat 150 to the irrecoverable bucket, and the phase publishes that clipped at the 4 x 10 = 40 HP pool → 0.5 x 40 = 20.0.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 20.000, sdDmgToB: 20.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 75.000, sdIrrDmgToB: 75.000 },
  },
  destructionPerAttackerFigureCoM2: {
    desc: 'Destruction rolls once per surviving attacker figure: 4 figures each fail independently with p=0.5, so P(any failure)=1-0.5^4=0.9375. The flat 150 clips at the 40 HP pool for E[dmg]=37.5; one whole-call roll would deal 20.0.',
    version: V_COM2,
    a: { figs:4, atk:1, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 37.500, sdDmgToB: 9.682, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 140.625, sdIrrDmgToB: 36.309 },
  },
  destructionSaveModifierCoM2: {
    desc: 'Destruction -3 vs Res 5: effRes 5-3=2 → pFail 0.8, and the flat 150 clips at the 40 HP pool → 32.0 (vs 20.0 at modifier 0).',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { destruction: -3 } },
    b: { figs:4, def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 32.000, sdDmgToB: 16.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 120.000, sdIrrDmgToB: 60.000 },
  },
  destructionMagicImmunityCoM2: {
    desc: 'Magic Immunity blocks Destruction: same setup as destructionWholeUnitCoM2 but the defender has Magic Immunity → 0 (would be 20.0 without it).',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:5, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.destruction':
        'Keep, and the absence is the rule under test. `ApplyAttack` makes the Destruction roll only against a target without Magic Immunity ($005B2DB6; native/caster/apply_attack.c), before its save is read at all, so the Destruction the fixture arms has no roll left for the ablation to remove; that gate tests no Death or Stoning Immunity, unlike the Death Touch and Stoning Touch gates beside it. Magic Immunity is the live half. destructionWholeUnitCoM2 differs only in b.abilities.magicImmunity and pins 20.000 against this 0.',
    },
  },
  destructionHighResistanceCoM2: {
    desc: 'Destruction 0 vs Res 10: effRes 10 is never failed → 0 (Res 5 would give 20.0).',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:10, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: at effective Res 10 no Destruction roll can fail, so the result is 0 whatever save modifier the fixture sets, and the melee 1 is fully blocked by def 1.',
      'a.ability.destruction':
        'Keep, and the absence is the rule under test. The discriminator is b.res, which is not an ablatable feature: the Destruction roll fails only where `Random(10) + 1` exceeds the effective resistance plus its save (`ResistanceRoll`, $00595CEC..$00595DAD; native/caster/apply_attack.c), and res 10 with save 0 makes that 10, which no die exceeds. destructionWholeUnitCoM2 differs only in b.res and pins 20.000 against this 0.',
    },
  },
  destructionRangedMagicCoM2: {
    desc: 'Destruction fires on magical ranged (CoM2): one attacker figure makes one attempt at effRes 5, so pFail 0.5 x the flat 150, clipped at the 40 HP pool, = 20.0.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 20.000, sdDmgToB: 20.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 75.000, sdIrrDmgToB: 75.000 },
  },
  destructionRangedMagicWarlord: {
    desc: 'Destruction still fires on magical ranged in Warlord — unlike Stoning/Death Touch, it has no ranged exclusion (Energy Cannon triggers it from its beam projectile, and the Magician only attacks at range) → 0.5 x the flat 150 clipped at the 40 HP pool = 20.0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:5, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 20.000, sdDmgToB: 20.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 75.000, sdIrrDmgToB: 75.000 },
  },
  destructionBlessCoM2: {
    desc: 'Destruction is Chaos-realm, so Bless protects: Res 2 + Bless 5 = 7 → pFail 0.3 against the 40 HP pool = 12.0. Without Bless it would be pFail 0.8 → 32.0.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:2, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.000, sdDmgToB: 18.330, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 45.000, sdIrrDmgToB: 68.739 },
  },
  destructionBlessWarlord: {
    desc: "Warlord's Bless resistance bonus is 4, not CoM2's 5: Res 2 + 4 = 6 → pFail 0.4 against the 40 HP pool = 16.0 (12.0 in CoM2).",
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:2, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.000, sdDmgToB: 19.596, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 60.000, sdIrrDmgToB: 73.485 },
  },
  destructionDeathImmunityNoProtectionCoM2: {
    desc: 'Death Immunity does NOT stop Destruction — the realm is Chaos, not Death: still 0.5 against the 40 HP pool = 20.0 (a Death-realm touch would be 0).',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { destruction: 0 } },
    b: { figs:4, def:1, toBlkMod:70, res:5, hp:10, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 20.000, sdDmgToB: 20.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 75.000, sdIrrDmgToB: 75.000 },
    vacuity: {
      'b.ability.deathImmunity':
        'Keep, and the absence is the rule under test. `ApplyAttack` gates the Destruction roll on Magic Immunity alone ($005B2DB6; native/caster/apply_attack.c), with no Death Immunity test, unlike its Death Gaze, Death Touch and Life Steal gates. Destruction is the live half. destructionWholeUnitCoM2 differs only in b.abilities.deathImmunity and pins the same 20.000, which is the assertion. CoM2\'s positive Death Immunity behaviour is asserted elsewhere: createUndeadDeathImmunityCoM2, misleadRefusedDeathImmuneCoM2 and blackSleepRefusedDeathImmuneCoM2 configure it at com2_1.05.11.',
    },
  },
  destructionFiguresMoM131: {
    summary: 'Each of two attacking figures rolls Destruction against a four-figure defender\'s resistance.',
    desc: 'Each attacking figure rolls Destruction once; two attacker figures add seven irreversible HP per failed Chaos save against four target figures.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    a: { figs:2, hp:10, rtbType:'missile', rtb:1, toHitMod:-20, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{} },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 7.172, sdDmgToB: 4.968, regDmgToB: 0.199, sdRegDmgToB: 0.424, irrDmgToB: 6.973, sdIrrDmgToB: 4.950 },
  },
  destructionResistElements131: {
    summary: 'Resist Elements raises the defender\'s resistance against Destruction, cutting its damage.',
    desc: 'Resist Elements raises the defender’s Chaos resistance for Destruction.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    a: { figs:2, hp:10, rtbType:'missile', rtb:1, toHitMod:-20, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{resistElements:true} },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 2.988, sdDmgToB: 3.977, regDmgToB: 0.199, sdRegDmgToB: 0.424, irrDmgToB: 2.789, sdIrrDmgToB: 3.954 },
  },
  destructionElementalArmor131: {
    summary: 'Elemental Armor makes the defender pass every Destruction roll; only the missile hurts.',
    desc: 'Elemental Armor leaves a reached Destruction roll with no failing die.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    a: { figs:2, hp:10, rtbType:'missile', rtb:1, toHitMod:-20, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{elementalArmor:true} },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.199, sdDmgToB: 0.424 },
    vacuity: { 'a.ability.destruction': 'Elemental Armor raises Chaos resistance above every failing die; Destruction remains reached with all its mass at zero. Removing that protection gives destructionFiguresMoM131; the protection is the live half.' },
  },
  destructionMagicImmunity131: {
    summary: 'Magic Immunity blocks Destruction outright, but the plain missile still deals damage.',
    desc: 'Magic Immunity skips the Destruction rider while the ordinary missile can still deal damage.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    a: { figs:2, hp:10, rtbType:'missile', rtb:1, toHitMod:-20, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{magicImmunity:true, enchantment_magicImmunity: false} },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.199, sdDmgToB: 0.424 },
    vacuity: { 'a.ability.destruction': 'Magic Immunity excludes the Destruction rider before its resistance roll. Removing that protection gives destructionFiguresMoM131; the protection is the live half.' },
  },
  destructionBless131: {
    summary: 'Bless adds its resistance bonus against Chaos to the defender\'s Destruction rolls.',
    desc: 'Bless adds its Chaos resistance bonus to the Destruction roll.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    a: { figs:2, hp:10, rtbType:'missile', rtb:1, toHitMod:-20, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{bless:true} },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 2.988, sdDmgToB: 3.977, regDmgToB: 0.199, sdRegDmgToB: 0.424, irrDmgToB: 2.789, sdIrrDmgToB: 3.954 },
  },
  destructionGaze131: {
    summary: 'A gaze carries Destruction once per attacking figure, against a Death- and Stoning-immune defender.',
    desc: 'Doom Gaze carries Destruction once per attacking figure. Death and Stoning Immunity isolate that rider from the shared slot’s other gaze loops.',
    version: V_MOM_131,
    a: { figs:2, hp:10, rtbType:'gaze_multiple', rtb:1, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{deathImmunity:true,stoningImmunity:true} },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 8.973, sdDmgToB: 4.950, regDmgToB: 2.000, sdRegDmgToB: 0.000, irrDmgToB: 6.973, sdIrrDmgToB: 4.950 },
  },
  destructionFiguresCP160: {
    summary: 'CP 1.60 keeps MoM 1.31\'s Destruction: each failed save deals the target\'s hits per figure.',
    desc: 'destructionFiguresMoM131 in CP 1.60, whose Destruction damage is 1.31\'s bytes (160:0x9A1D1..0x9A1E3): each failed Chaos save adds the target\'s 7 hits per figure as irreversible damage. Expectations from tools/attack_compare.js (WIZARDS.EXE\'s own BU_AttackTarget, enumerated).',
    version: V_MOM_CP, rangedCheck:true, rangedDist:2,
    a: { figs:2, hp:10, rtbType:'missile', rtb:1, toHitMod:-20, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{} },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 7.172, sdDmgToB: 4.968, regDmgToB: 0.199, sdRegDmgToB: 0.424, irrDmgToB: 6.973, sdIrrDmgToB: 4.950 },
  },
  destructionFlatDamageCoM1: {
    summary: 'In CoM 1 each failed Destruction save deals a flat 100, not the target\'s hits per figure.',
    desc: 'destructionFiguresMoM131 in CoM 1. Each failed Chaos save adds a flat 100 irreversible damage (com1:0x9A1E0..0x9A1E3), where MoM 1.31 adds the target\'s hits per figure (131:0x9A1D1..0x9A1E3), so one failure takes all of B\'s 28 HP and the irreversible damage on B\'s record averages about 100. Expectations from tools/attack_compare.js (CASTER.EXE\'s own BU_AttackTarget, enumerated).',
    version: V_COM, rangedCheck:true, rangedDist:2,
    a: { figs:2, hp:10, rtbType:'missile', rtb:1, toHitMod:-20, abilities:{destruction:true} },
    b: { figs:4, hp:7, res:5, abilities:{} },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 21.047, sdDmgToB: 12.042, regDmgToB: 0.200, sdRegDmgToB: 0.424, irrDmgToB: 99.976, sdIrrDmgToB: 70.711 },
  },
  destructionFloorCoM1: {
    summary: 'In CoM 1 a Destruction attack deals at least half of its hits less 5, whatever the target blocks.',
    desc: 'CoM 1 floors a Destruction attack\'s damage at (hits − 5) / 2 against a defense below 80 (com1:0x9984E..0x99853, 0x9985B..0x99870). A\'s 15 hits at 100% give a floor of 5, so B\'s Defense 20 can block no more than 10 of them: B takes 5 to 15, never less. Resistance 10 passes every Destruction save, so the floor is Destruction\'s only effect here. Expectations from tools/attack_compare.js (CASTER.EXE\'s own BU_AttackTarget, enumerated).',
    version: V_COM,
    a: { figs:1, atk:15, hp:10, toHitMod:70, abilities:{destruction:true} },
    b: { figs:1, atk:0, def:20, toBlkMod:70, res:10, hp:30, abilities:{} },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.025, sdDmgToB: 1.992 },
  },
  // --- Angelic Guardians (Warlord global: grants/improves Exorcise on friendly units) ---
  angelicGuardiansGrantsExorciseRegularWarlord: {
    desc: 'Angelic Guardians on a regular unit grants Exorcise -0: vs fantastic Res 5, effRes 5 → pFail 0.5 × 10 = 5.0. Without the enchantment it would be 0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { angelicGuardians: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 5.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 5.000, sdIrrDmgToB: 5.000 },
  },
  angelicGuardiansLifeTierWarlord: {
    desc: 'Angelic Guardians on a Sanctified (life-realm) unit grants Exorcise -1: vs fantastic Res 5, effRes 4 → pFail 0.6 × 10 = 6.0. A regular unit would only get -0 → 5.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { angelicGuardians: true, sanctify: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 4.899, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 6.000, sdIrrDmgToB: 4.899 },
  },
  angelicGuardiansLifeHeroTierWarlord: {
    desc: 'The Life tier reached by a hero: the Angelic Guardians block reads the race the calculated record carries (UnitCalc.CAS!NOANGELICGUARDIAN!), whatever the unit type. A Life-race hero therefore gains Exorcise -1 rather than the regular -0: vs fantastic Res 5, effRes 4 -> pFail 0.6 x 10 = 6.0. Read the realm off the unit type alone and it is 5.0. angelicGuardiansLifeTierWarlord pins the same 6.000 through Sanctify, whose `normal_life` unit type answers without the race read; this fixture is that claim with the unit type blinded.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, identity: { isHero:true, baseRace:'Life', baseFantastic:false }, abilities: { angelicGuardians: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 4.899, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 6.000, sdIrrDmgToB: 4.899 },
  },
  angelicGuardiansImprovesExistingExorciseWarlord: {
    desc: 'Angelic Guardians on a regular unit that already has Exorcise -1 adds -2 → -3: vs fantastic Res 5, effRes 2 → pFail 0.8 × 10 = 8.0. Without the enchantment, Exorcise -1 → effRes 4 → 0.6 × 10 = 6.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { angelicGuardians: true, exorcise: -1 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  angelicGuardiansFantasticChaosNotBuffedWarlord: {
    desc: 'Angelic Guardians does not buff non-Life fantastic creatures: a fantastic Chaos attacker gains no Exorcise → 0 (atk 1 fully blocked). A realm-less/Life unit would have gained Exorcise -0 → 5.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { angelicGuardians: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.angelicGuardians':
        'Keep, and the absence is the rule under test. With no Exorcise already on the record, the Angelic Guardians block (UnitCalc.CAS!NOANGELICGUARDIAN!) writes nothing whenever the base record is Fantastic and the calculated race is not Life. A fixture that states `unitType: \'fantastic_chaos\'` is base-Fantastic with realm Chaos, so the enchantment writes nothing and the ablation has nothing to take away. a.unitType=fantastic_chaos is the live half, which the sweep measures: angelicGuardiansGrantsExorciseRegularWarlord differs only in carrying no a.unitType at all — defaulting to \'normal\' (UNIT_DEFAULTS, fields.js), which is also the value the ablation writes (tools/preset_vacuity_sweep.js) — and pins 5.000 against this 0.',
    },
  },
  angelicGuardiansImprovesExistingExorciseOnChaosWarlord: {
    desc: 'Angelic Guardians improves an existing Exorcise even on a non-Life fantastic unit: Chaos Exorcise -1 becomes -3, so Res 5 fails 80% of the time for 8.0 expected damage. Without the improvement it would deal 6.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { angelicGuardians: true, exorcise: -1 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  angelicGuardiansUsesBaseFantasticGateWarlord: {
    desc: 'Angelic Guardians grants Exorcise only to a Life-race or non-base-Fantastic unit: `IF ( (GETSTAT(U,SRace,0)=RCLife) %OR (BASEFANTASTIC(U)=0) )` (UnitCalc.CAS!NOANGELICGUARDIAN!). A unit a combat summon made is base-Fantastic whatever its template: `CombatSummonUnit` writes `BaseUnits.Fantastic := True` at $005CBFF2 and the race of the spell\'s realm. A Catapult, whose `UNITS.INI` row is not Fantastic, made by Construct Catapult [260] of the Arcane realm, therefore gains no Exorcise, and its boulder 10, fully blocked by B\'s defense 20 at 100%, deals 0. A built Catapult gains Exorcise -0, which its ranged attack carries (`ApplyAttack` reads `attackflags` for every attack type), against B\'s resistance 5 for 5.0. The preparation oracle (tools/caster_records_compare.js) and the attack instrument (tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    aUnitName: 'Catapult',
    a: { abilities: { summonedInCombat: 'yes', angelicGuardians: true } },
    b: { def:20, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  angelicGuardiansSpiritLinkedChaosWarlord: {
    desc: 'Angelic Guardians reads BASEFANTASTIC where its block runs (UnitCalc.CAS!NOANGELICGUARDIAN!), after Spirit Link has cleared the permanent Fantastic flag: `IF BASEFANTASTIC(TU) THEN { ... SETSTAT(TU,AFantastic,1,0); ... }` (OLSpell.CAS). A Spirit-Linked fantastic Chaos unit is therefore base non-Fantastic and gains Exorcise -0 even though its race stays Chaos: vs fantastic Res 5, effRes 5 -> pFail 0.5 x 10 = 5.0. angelicGuardiansFantasticChaosNotBuffedWarlord is the same card without Spirit Link and pins 0. A post-chain rewrite reading the pre-cast Fantastic flag would give 0 here.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { angelicGuardians: true, spiritLink: true } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 5.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 5.000, sdIrrDmgToB: 5.000 },
  },
  shadowStrikeGrantsThrownWarlord: {
    desc: 'Shadow Strike (Warlord): melee-only unit gains a thrown attack at 1 + 1/3 of melee. Melee 9 → thrown 1+floor(9/3)=4. Both 100% hit vs def 0 → 9 + 4 = 13.0 (without Shadow Strike, melee 9 only → 9.0)',
    version: V_WARLORD,
    a: { atk:9, hitChance:70, hp:10, abilities: { shadowStrike: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.000, sdDmgToB: 0.000 },
  },
  shadowStrikeBoostsExistingThrownWarlord: {
    desc: 'Shadow Strike (Warlord): a unit with existing thrown gains 1 + 1/3 of melee as added thrown. Melee 9, thrown 4 → thrown 4+1+floor(9/3)=8. Both 100% hit vs def 0 → 9 + 8 = 17.0 (without Shadow Strike, 9 + 4 = 13.0)',
    version: V_WARLORD,
    a: { atk:9, modernAttacks: { thrown: { strength:4, type:'thrown' } }, hitChance:70, hp:10, abilities: { shadowStrike: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 17.000, sdDmgToB: 0.000 },
  },
  shadowStrikeAfterColossalWarlord: {
    desc: 'Ordered Shadow Strike (Warlord): Colossal Strength raises melee 9 → 13, then Shadow Strike creates thrown 1+floor(13/3)=5. Both hit at 100% vs def 0 → 18.0; using pre-Colossal melee would deal 17.0',
    version: V_WARLORD,
    a: { atk:9, hitChance:70, hp:10, abilities: { colossalStrength: true, shadowStrike: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 18.000, sdDmgToB: 0.000 },
  },
  shadowStrikeGrantPrecedesNoBlazingMarchWarlord: {
    desc: 'Ordered Shadow Strike (Warlord): Blazing March adds +3 melee in region c, so the grant reads melee 12 and creates thrown 1+floor(12/3)=5 in region d. Its +3 Thrown bonus is written in region c, where the Thrown field does not exist yet, so the created attack does not carry it: 12 + 5 = 17.0, not the 20.0 a pre-sequence grant would take',
    version: V_WARLORD,
    a: { atk:9, hitChance:70, hp:10, abilities: { blazingMarch: true, shadowStrike: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 17.000, sdDmgToB: 0.000 },
  },
  shadowStrikeFillsThrownFocusMagicVacatedWarlord: {
    desc: 'Focus Magic moves the Thrown field rather than retyping it (Units.RecalculateUnits.pas:885-891), so `SThrown` stands empty when Shadow Strike reaches `UnitCalc.CAS!NOVAMPIRISM!+2 ", gain thrown at strength half of its melee power :"` and the grant is the whole of it. Melee 9, thrown 4: the 4 leaves for the Ranged field, the grant makes thrown 1+floor(9/3)=4, and melee mode fires melee plus thrown for 9 + 4 = 13.0. Without Focus Magic the grant lands on the untouched 4 for 9 + 8 = 17.0; without Shadow Strike the vacated field stays empty for 9.0.',
    version: V_WARLORD,
    a: { atk:9, modernAttacks: { thrown: { strength:4, type:'thrown' } }, hitChance:70, hp:10,
      abilities: { focusMagic: true, shadowStrike: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13.000, sdDmgToB: 0.000 },
  },
  shadowStrikeDoublePoisonWarlord: {
    desc: 'Shadow Strike (Warlord): the granted thrown is a separate phase, so Poison fires on both thrown and melee. Melee 9 grants thrown 4, both 100% hit vs def 0 → 13 physical; Poison 3 vs res 5 (CoM2 fail = (11−5)/10 = 0.6) → 1.8 per phase × 2 = 3.6, total 16.6 (without Shadow Strike, melee 9 + single poison 1.8 = 10.8)',
    version: V_WARLORD,
    a: { atk:9, hitChance:70, hp:10, abilities: { shadowStrike: true, poison: 3 } },
    b: { def:0, toBlkMod:70, res:5, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 16.600, sdDmgToB: 1.200 },
  },

  // --- Received holy bonus and resistance to all (Warlord): the off-card units' strongest contribution enters `BuildAuraTable` (CLAUDE.md, *Rulings*) ---
  specialistLifeMasteryWarlord: {
    desc: 'Specialist Life Mastery (Warlord) states the Specialist retort and Life Mastery researched, which `UnitCalcPre.CAS!NOGOBLINPOX!` block tests together: a Life unit gets +10% To hit, so 4 melee dice at 70% (the base 30, the card\'s +30 and the Mastery\'s +10) vs def 0, 2.800 (without it, 60%: 2.400). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Life' }, atk:4, hitChance:30, hp:20, abilities: { lifeMastery: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.800, sdDmgToB: 0.917 },
  },
  receivedHolyMeleeWarlord: {
    desc: 'Received holy bonus (Warlord): the stated contribution 3 enters `BuildAuraTable`\'s table under the Holy Bonus kind after its clear (CLAUDE.md, *Rulings*), and the aura adds it to the positive melee (Units.RecalculateUnits.pas:2530): melee 1 becomes 4, at 100% vs def 0, 4.000 (without it, 1.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:20, abilities: { enchantment_holyBonus: 3 } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  receivedHolyProviderMaxWarlord: {
    desc: 'Received holy bonus (Warlord) beside the unit\'s own Holy bonus: `AddtoAuraTable` keeps the largest value per tile, owner and kind (Units.RecalculateUnits.pas:2753–2767), so the unit\'s own 4 replaces the received 2 rather than adding to it: melee 1 + 4 = 5 at 100% vs def 0, 5.000 (summed, 7.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:20, abilities: { holyBonus: 4, enchantment_holyBonus: 2 } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  receivedResistanceToAllWarlord: {
    desc: 'Received res. to all (Warlord): the stated contribution 3 enters `BuildAuraTable`\'s table under the Prayermaster kind (CLAUDE.md, *Rulings*), +3 resistance on B. Melee 1 at 100% vs def 0, 1; Poison 3 vs res 5 + 3 = 8 fails at (11 − 8)/10 = 0.3 per point, 0.9: 1.900 (without it, 2.800). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 3 } },
    b: { def:0, res:5, hp:20, abilities: { enchantment_resistanceToAll: 3 } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.900, sdDmgToB: 0.794 },
  },

  // --- Combat globals (Warlord): the node aura and the events, read only by the compiled code ---
  nodeAuraNatureWarlord: {
    desc: 'Node aura (Warlord): a Nature node aura on the combat tile, which the compiled recalculation reads at the unit\'s own overland tile (`RecalculateUnits` $005A2671, arm 1 for calculated race 16, $005A26DC; CLAUDE.md, *Rulings*), on a Fantastic Nature unit: `applynodeaura` adds 2 to its positive melee, 2 to 4 at 100% vs def 0, 4.000 (without the aura, 2.000). The combat tile is Land: the aura, not the land type, is what the compiled code reads. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    nodeAura: 'nature',
    a: { atk:2, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Nature' } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  sorceryNodeWithoutItsAuraRefusedWarlord: {
    desc: 'The Sorcery Node Combat tile with Node aura None, on a Fantastic Sorcery unit, is an invalid matchup (CLAUDE.md, *Rulings*: the Warlord terrain Ruling): a node\'s own square has its realm\'s aura (`InitNodeAuraOn` $005D9C72; Reference docs/Caster binary/F459.11.evidence.md T4), and under the Sorcery aura `RecalculateUnits`\' node-aura test (arm 2, calculated race 15, $005A2714) would give this unit `applynodeaura`\'s bonus, which None withholds: zero damage to both sides. sorceryNodeWithoutItsAuraAdmittedWarlord is the same tile on a unit the aura does not reach. The refusal is at no engine test, so the attack instrument (tools/caster_attack_compare.js) holds the card to the rule rather than comparing it with the game.',
    version: V_WARLORD,
    combatTile: 'sorceryNode', nodeAura: 'none',
    a: { atk:2, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Sorcery' } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  sorceryNodeWithoutItsAuraAdmittedWarlord: {
    desc: 'The Sorcery Node Combat tile with Node aura None, on units of no realm: neither the stated aura nor the Sorcery aura the tile has would give either unit `applynodeaura`\'s bonus (`RecalculateUnits` $005A2671), so the aura changes no number and the matchup is admitted (CLAUDE.md, *Rulings*: the Warlord terrain Ruling). Melee 2 vs def 0, 2.000.',
    version: V_WARLORD,
    combatTile: 'sorceryNode', nodeAura: 'none',
    a: { atk:2, hitChance:70, hp:10 },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  sorceryNodeWithItsAuraWarlord: {
    desc: 'The Sorcery Node Combat tile with Node aura Sorcery, the aura a node\'s own square has (F459.11.evidence.md T4), is admitted: `applynodeaura` adds 2 to the Fantastic Sorcery unit\'s melee (arm 2, calculated race 15, $005A2714), 4 vs def 0, 4.000.',
    version: V_WARLORD,
    combatTile: 'sorceryNode', nodeAura: 'sorcery',
    a: { atk:2, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Sorcery' } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  nodeAuraOnLandWarlord: {
    desc: 'A Chaos node aura on the Land Combat tile, one of a node\'s tiles other than its centre (F459.11.evidence.md T4, T7), is admitted: `applynodeaura` adds 2 to the Fantastic Chaos unit\'s melee (`IsChaosUnit`, calculated race 18, $0059501E), 4 at 100% vs def 0, 4.000.',
    version: V_WARLORD,
    combatTile: 'land', nodeAura: 'chaos',
    a: { atk:2, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Chaos' } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  chaosConjunctionImmolationWarlord: {
    desc: 'Chaos Conjunction (Warlord): `DamageSpell` takes Trunc(10 * 1.34) = 13 for Immolation, spell 99 of `SChaosConjunctionScaled`, with `GD.Events[2].startturn` above 0 ($005C1141..$005C118D); Warlord\'s spells.ini keeps Immolation [99] at Attack 10. Melee 1 at 100% vs def 0, then 13 Immolation dice at 30%: 1 + 3.9 = 4.900 (without the event, 4.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    chaosConjunction: true,
    a: { atk:1, hitChance:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.900, sdDmgToB: 1.652 },
  },
  goodMoonSkipsApotheosisWarlord: {
    desc: 'Good Moon (Warlord) tests the persistent record\'s Fantastic (`not B.Fantastic`, $005A2863..$005A2894), which Apotheosis sets ($0059A390): A, under Apotheosis, gets no +1, while B, a normal unit, gets +1 defense. Melee 2 doubled by Apotheosis is 4 at 100% vs def 1, one die blocking at 30%: 3.700 (with A\'s +1, 4.700). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    goodMoon: true,
    a: { atk:2, hitChance:70, hp:10, abilities: { apotheosis: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.700, sdDmgToB: 0.458 },
  },
  goodMoonNormalWarlord: {
    desc: 'Good Moon (Warlord) on two normal units (`not B.Fantastic`, $005A2863..$005A2894): A\'s melee 2 + 1 = 3 at 100%, against B\'s defense 0 + 1, one die blocking at 30%: 2.700 (without the event, 2.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    goodMoon: true,
    a: { atk:2, hitChance:70, hp:10 },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.700, sdDmgToB: 0.458 },
  },
  natureConjunctionSeesApotheosisWarlord: {
    desc: 'Nature Conjunction (Warlord) tests the persistent record\'s Fantastic (`B.Fantastic`, $005A2BBB..$005A2BEC), which Apotheosis sets ($0059A390), so a unit built normal takes it: melee 1 doubled by Apotheosis is 2, +2 is 4, at 100% vs def 0: 4.000 (without the event, 2.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    natureConjunction: true,
    a: { atk:1, hitChance:70, hp:10, abilities: { apotheosis: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  natureConjunctionSkipsSpiritLinkWarlord: {
    desc: 'Nature Conjunction (Warlord) skips a Fantastic unit with Spirit Link, whose cast clears the persistent Fantastic (OLSpell.CAS!NOTAIRSUPPORT!+9 "SETSTAT(TU,AFantastic,1,0);") that the event tests (`B.Fantastic`, $005A2BBB..$005A2BEC): melee 1 at 100% vs def 0 stays 1, 1.000 (without Spirit Link, 3.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    natureConjunction: true,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Nature' }, abilities: { spiritLink: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  badMoonNormalWarlord: {
    desc: 'Bad Moon (Warlord) on a normal unit in combat (`B.incombat and not B.Fantastic`, $005A2741..$005A27A4): resistance 9 − 3 = 6, and Stoning Gaze −3 leaves 3, so each figure fails at 0.7: 7.000 of 10 HP (without the event, 0.4 and 4.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    badMoon: true,
    a: { hp:10, abilities: { stoningGaze: -3 } },
    b: { res:9, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 4.583, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 7.000, sdIrrDmgToB: 4.583 },
  },

  // --- Holder counts (Warlord): Chaos Surge, read by the compiled code, and Hurricane's slots ---
  chaosSurgeTwoHoldersWarlord: {
    desc: 'Chaos Surge (Warlord) held by two wizards: the compiled block counts every player\'s copy, k = 2, adds 1, and gives a Chaos unit\'s melee k + 1 = 4 more (`RecalculateUnits` $005A1274..$005A152C): melee 2 + 4 = 6 at 100% vs def 0, 6.000 (one holder, 5.000; none, 2.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    chaosSurge: 2,
    a: { atk:2, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Chaos' } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  hurricaneTwoHoldersRangedWarlord: {
    desc: 'Hurricane (Warlord) held by both armies: both `CGHurricane` slots, so HURRICANESTR is 1 + 2 = 3 (UnitCalc.CAS!NOAETHERSURGE!+9..+10 "HURRICANESTR=1;" "IF (HASCOMBATGLOBAL(W,CGHurricane,1)>0) THEN { HURRICANESTR=HURRICANESTR+1; }") and To Hit with ranged attacks falls by 30: missile 3 at 100% drops to 70%, 2.100 (one holder, 80% and 2.400; none, 3.000). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    hurricaneHolders: 2,
    a: { modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.100, sdDmgToB: 0.794 },
  },

  // --- Spell Ward (Warlord): the combat city's ward of the unit's realm, read by the compiled code ---
  spellWardChaosFantasticWarlord: {
    desc: 'Chaos Spell Ward (Warlord) on a Chaos Fantastic defender: the compiled block at `RecalculateUnits` $005A5D36..$005A607F, as CoM2\'s, takes 3 defense through its IsChaosUnit arm: def 6 becomes 3, so 8 certain hits against 3 certain blocks deal 5 (2 without the ward). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    spellWardChaos: true,
    a: { atk:8, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:7, toBlkMod:70, hp:10, identity: { baseFantastic:true, baseRace:'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5, sdDmgToB: 0.000 },
  },
  spellWardWrongRealmWarlord: {
    desc: 'Nature Spell Ward (Warlord) on the same Chaos Fantastic defender: each arm of the block at $005A5D36 pairs a realm with its own ward, so def stays 6 and 8 certain hits against 6 certain blocks deal 2. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    spellWardNature: true,
    a: { atk:8, hitChance:70, hp:10 },
    b: { atk:0, def:6, res:7, toBlkMod:70, hp:10, identity: { baseFantastic:true, baseRace:'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2, sdDmgToB: 0.000 },
  },
  spellWardLifeAttackerToHitWarlord: {
    desc: 'Life Spell Ward (Warlord) reaches the strategic attacker\'s Life unit too: the block at $005A5D36 tests the unit\'s realm, not its side, and takes 20 To Hit: melee 5 at 80% vs def 0, 4.000 (5.000 without the ward). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    spellWardLife: true,
    a: { atk:5, hitChance:70, hp:10, identity: { baseFantastic:true, baseRace:'Life' } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.894 },
  },

  // --- Soul Flay (Warlord Death curse: −1 melee / −1 ranged / −2 armor / −2 resistance per experience level; Recruit counts as level 1) ---
  soulFlayMeleeRecruitWarlord: {
    desc: 'Soul Flay (Warlord) on a Recruit (normal level = level 1): melee 5 − 1 = 4, 100% hit vs def 0 → 4.0 (without Soul Flay it would be 5.0)',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { soulFlay: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  soulFlayMeleeScalesEliteWarlord: {
    desc: 'Soul Flay (Warlord) scales with level: Elite (level 4) melee 10 + 2 (Elite level bonus) − 4 = 8, 100% hit vs def 0 → 8.0 (a flat −1 penalty would give 11.0)',
    version: V_WARLORD,
    a: { atk:10, level:'elite', hitChance:70, hp:10, abilities: { soulFlay: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  soulFlayRangedRecruitWarlord: {
    desc: 'Soul Flay (Warlord) on a Recruit missile attacker: SRanged 5 − 1 = 4, 100% hit vs def 0 → 4.0. Without the ranged write it would be 5.0; without Soul Flay entirely, also 5.0.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { ranged: { strength:5, type:'missile' } }, hitChance:70, hp:10, abilities: { soulFlay: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  soulFlayArmorRecruitWarlord: {
    desc: 'Soul Flay (Warlord) on a Recruit defender: armor 2 − 2 = 0, so atk 2 (100% hit/block) passes a defenseless target → 2.0 (without Soul Flay, def 2 blocks all → 0.0)',
    version: V_WARLORD,
    a: { atk:2, hitChance:70, hp:10 },
    b: { def:2, toBlkMod:70, hp:10, abilities: { soulFlay: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  soulFlayResistanceRecruitWarlord: {
    desc: 'Soul Flay (Warlord) on a Recruit defender: resistance 5 − 2 = 3. Death Touch 0 vs res 3 → pFail (10−3)/10 = 0.7 × 10 hp = 7.0. Melee atk 1 fully blocked by armor 3−2=1. (Without Soul Flay, res 5 → pFail 0.5 → 5.0)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { deathTouch: 0 } },
    b: { def:3, toBlkMod:70, res:5, hp:10, abilities: { soulFlay: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 4.583 },
  },
  soulFlayWarlordRetortWarlord: {
    desc: 'Soul Flay (Warlord) on a Recruit attacker whose wizard has the Warlord retort: the theoretical level adds 1 for the retort (`UnitCalcPre.CAS~"IF (RETORT(W,Warlord)>0) THEN { THEORECTICALLEVEL"`), so the flay is 2: melee 5 − 2 = 3, and the compiled retort raises the level to Regular ($0059A2A5), whose level bonus is +1: 4, 100% hit vs def 0 → 4.0 (soulFlayMeleeRecruitWarlord, without the retort, pins 4.0 by 5 − 1). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { soulFlay: true, warlordRetort: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },

  soulFlayAfterApotheosisWarlord: {
    desc: 'Soul Flay after Apotheosis: the combat curse is admitted on the unit Apotheosis has made Fantastic, as the game\'s own admission admits it (tools/caster_records_compare.js agrees). Apotheosis\' cast leaves the unit at level 1, so no Elite bonus is added; the Soul Flay block (UnitCalcPre.CAS!NOSOULFLAY!) takes melee 4 to 3, and Apotheosis\' step of the recalculation raises it to 6: 6 dice at 100% vs def 0, 6.0. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:4, level:'elite', hitChance:70, hp:10, abilities: { apotheosis: true, soulFlay: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  soulFlayReachesSpiritLinkedFantasticWarlord: {
    desc: 'The positive direction of the same targeting read: the `SETSTAT(TU,AFantastic,1,0)` of Spirit Link clears the permanent flag ahead of the copy, so a base-Fantastic unit becomes a legal Soul Flay target. The same cast puts the level back to Recruit, so the multiplier is 1: melee 4 - 1 = 3 at 100% hit vs def 0 -> 3.0, against the 4.000 the same card without Soul Flay gives. Reading the training-time flag instead refused the curse for that same 4.000.',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, atk:4, level:'elite', hitChance:70, hp:10,
      abilities: { spiritLink: true, soulFlay: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },

  // --- Plague (Warlord combat curse: −3 melee / −3 ranged / −3 armor / −6 resistance / −10% To Hit) ---

  // --- Pox Host / Goblin Pox (Warlord global combat debuff, race-dependent) ---
  // Non-Goblin: −3 melee / −3 ranged / −3 armor / −1 resistance, no To Hit. Goblin: −1 melee / −1 ranged / −1 armor (no resistance penalty).
  goblinPoxNonGoblinMeleeWarlord: {
    desc: 'Pox Host (Warlord) on a non-Goblin attacker: melee 8 − 3 = 5, 100% hit vs def 0 → 5.0 (no To Hit penalty, unlike Plague). Without Pox Host it would be 8.0',
    version: V_WARLORD,
    poxHost: true,
    a: { atk:8, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact. The fixture\'s one candidate is the top-level `poxHost` flag, whose terms are the field name and its value (tools/preset_vacuity_sweep.js), so `containsRun` looks for \'pox host\'; the key tokenises to \'goblin pox non goblin melee warlord\', which spells the effect by its in-game name and never puts \'host\' after \'pox\' (tools/preset_vacuity_sweep.js). The candidate is live — it is the only one the fixture offers and the sweep reports no `every-feature-inert` — and it is what takes melee 8 to 5: the Goblin Pox block\'s ELSE arm takes 3 off `SAttack` for a non-Goblin (ending at UnitCalcPre.CAS!NOGOBLINPOX!). goblinPoxGoblinMilderWarlord differs only in carrying a.race \'Goblin\' and pins 7.000.',
    },
  },
  goblinPoxNonGoblinArmorWarlord: {
    desc: 'Pox Host (Warlord) on a non-Goblin defender: armor 3 − 3 = 0, so thrown 3 (100% hit/block) passes a defenseless target → 3.0 (without Pox Host, def 3 blocks all → 0.0). Pox Host is a global, so both sides take it; the attack uses Thrown, the one channel the script leaves alone, which keeps the attack strength at 3 and isolates the armor rule. A conventional missile would be reduced to 0 and print 0.0.',
    version: V_WARLORD,
    poxHost: true,
    a: { atk:0, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hitChance:70, hp:10 },
    b: { def:3, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. The same tokenisation artefact: the one candidate is the top-level `poxHost` flag, whose terms are the field name and its value (tools/preset_vacuity_sweep.js), while the key tokenises to \'goblin pox non goblin armor warlord\', in which \'host\' never follows \'pox\' (tools/preset_vacuity_sweep.js). The candidate is live — the fixture offers no other and the sweep reports no `every-feature-inert` — and this is the fixture that pins the channel split: the Goblin Pox block takes 3 off the defender\'s `SDefense` while its strength arm writes `SRanged` alone (ending at UnitCalcPre.CAS!NOGOBLINPOX!), so the attacker\'s Thrown 3 arrives undiminished.',
    },
  },
  goblinPoxNonGoblinRangedWarlord: {
    desc: 'Pox Host (Warlord) on a non-Goblin missile attacker: SRanged 8 − 3 = 5, 100% hit vs def 0 → 5.0 (no To Hit penalty, unlike Plague). Without the ranged write it would be 8.0.',
    version: V_WARLORD,
    poxHost: true,
    a: { atk:0, modernAttacks: { ranged: { strength:8, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. The same tokenisation artefact: the one candidate is the top-level `poxHost` flag, whose terms are the field name and its value (tools/preset_vacuity_sweep.js), and the key tokenises to \'goblin pox non goblin ranged warlord\', where \'host\' never follows \'pox\' (tools/preset_vacuity_sweep.js). The candidate is live — the fixture offers no other and the sweep reports no `every-feature-inert` — and it is what takes the missile 8 to 5: the non-Goblin branch subtracts 3 from `SRanged` (ending at UnitCalcPre.CAS!NOGOBLINPOX!). goblinPoxGoblinRangedMilderWarlord differs only in carrying a.race \'Goblin\' and pins 7.000.',
    },
  },
  goblinPoxNonGoblinResistanceWarlord: {
    desc: 'Pox Host (Warlord) on a non-Goblin defender: resistance 5 − 1 = 4 (helptext: non-Goblins take −1 resistance). Death Touch 0 vs res 4 → pFail (10−4)/10 = 0.6 × 10 hp = 6.0. Melee atk 1 fully blocked by armor 4−3=1. (Without Pox Host, res 5 → pFail 0.5 → 5.0; the manual −3 would give res 2 → 8.0)',
    version: V_WARLORD,
    poxHost: true,
    a: { atk:1, hitChance:70, hp:10, abilities: { deathTouch: 0 } },
    b: { def:4, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 4.899 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact, and here neither candidate is named. `poxHost`\'s terms are the top-level field name and its value (tools/preset_vacuity_sweep.js), so `containsRun` looks for \'pox host\'; Death Touch\'s are its key and its label \'Death Touch\' (tools/preset_vacuity_sweep.js; abilities.js), so it looks for \'death touch\'. The key tokenises to \'goblin pox non goblin resistance warlord\' and carries neither run (tools/preset_vacuity_sweep.js). The fixture pins the resistance asymmetry, the one of the three stat mods whose Goblin branch is zero rather than -1: the Goblin Pox block takes 1 Resistance from a non-Goblin and none from a Goblin, beside -1/-3 for melee and armor (ending at UnitCalcPre.CAS!NOGOBLINPOX!). goblinPoxGoblinResistanceWarlord differs only in carrying b.race \'Goblin\' and pins 5.000 against this 6.000.',
    },
  },
  goblinPoxGoblinMilderWarlord: {
    desc: 'Pox Host (Warlord) on a GOBLIN attacker: only −1 melee (not −3). melee 8 − 1 = 7, 100% hit vs def 0 → 7.0 (without Pox Host, 8.0; if it wrongly used the non-Goblin −3 it would be 5.0)',
    version: V_WARLORD,
    poxHost: true,
    a: { atk:8, hitChance:70, hp:10, identity: { baseRace: 'Goblin' } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  goblinPoxGoblinRangedMilderWarlord: {
    desc: 'Pox Host (Warlord) on a GOBLIN missile attacker: only −1 ranged (not −3). SRanged 8 − 1 = 7, 100% hit vs def 0 → 7.0 (without Pox Host, 8.0; if it wrongly used the non-Goblin −3 it would be 5.0)',
    version: V_WARLORD,
    poxHost: true,
    a: { atk:0, modernAttacks: { ranged: { strength:8, type:'missile' } }, hitChance:70, hp:10, identity: { baseRace: 'Goblin' } },
    b: { def:0, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  goblinPoxGoblinResistanceWarlord: {
    desc: 'Pox Host (Warlord) on a GOBLIN defender: resistance is NOT penalized (helptext: Goblins take only −1 melee / −1 armor). res stays 5 → Death Touch 0 vs res 5 → pFail (10−5)/10 = 0.5 × 10 = 5.0. Melee atk 1 fully blocked by armor 4−1=3. (If the Goblin branch wrongly applied a −1 resistance, res 4 → 6.0; a non-Goblin −1 also → res 4 → 6.0)',
    version: V_WARLORD,
    poxHost: true,
    a: { atk:1, hitChance:70, hp:10, abilities: { deathTouch: 0 } },
    b: { def:4, toBlkMod:70, res:5, hp:10, identity: { baseRace: 'Goblin' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 5.000 },
  },
  goblinPoxFromDefenderPoxbearersWarlord: {
    summary: 'The defending Goblin Poxbearers\' Goblin Pox takes the Barbarian Bowmen\'s missiles from 3 to 0.',
    desc: 'Warlord Goblin Pox from card B\'s Goblin Poxbearers, a fixed setting (CLAUDE.md, *Rulings*: in Warlord Goblin Pox is a fixed setting): card B\'s side\'s slot is set from combat entry to the click, and the attacker reads either slot (`UnitCalcPre.CAS!NOPLAGUE!+2 "IF (HASCOMBATGLOBAL(W,CGGoblinPox,1)=0)"`). The non-Goblin Barbarian Bowmen lose 3 ranged, 3 to 0, so the ranged click deals nothing, and a ranged click draws no counterattack: zero damage to both sides. Without the Poxbearers\' slot, 6 figures fire 3 missiles each at its Defense 1.',
    version: V_WARLORD,
    aUnitName: 'Barbarian Bowmen',
    bUnitName: 'Goblin Poxbearers',
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  goblinPoxOffCardRosterRangedWarlord: {
    desc: 'Warlord Goblin Pox from the globals\' off-card Poxbearers on card A\'s side, a fixed setting (CLAUDE.md, *Rulings*): the Barbarian Bowmen lose 3 ranged, 3 to 0, so the ranged click deals nothing and draws no counterattack: zero damage to both sides. The roster counterpart of goblinPoxNonGoblinRangedWarlord.',
    version: V_WARLORD,
    poxHost: true,
    aUnitName: 'Barbarian Bowmen',
    bUnitName: 'Barbarian Spearmen',
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },

  // --- Goblin Warboss count (Warlord: a Goblin unit's To Hit and To Defend + 3 per Goblin of its side in the combat, at most 20, while the side has a Warboss) ---
  allyWarbossGoblinToHitWarlord: {
    desc: 'An off-card Goblin Warboss of the side (Warlord): the Goblin count over the units on the combat tile visits the Goblin unit itself and the Warboss, a Goblin of type 350 (UnitCalc.CAS!NOTCOUNTGOBLIN!-3 "GOBLIN=GOBLIN+3;"; CLAUDE.md, *Rulings*: a Warlord script\'s loop over the units on the combat tile), so GOBLIN is 6 and WARBOSS 1: To Hit 30% + 6% = 36%. 10 atk vs def 0 → E[dmg] = 3.6 (without the Warboss, 3.0).',
    version: V_WARLORD,
    a: { identity: { baseRace: 'Goblin' }, atk:10, hp:10, abilities: { allyWarboss: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.600, sdDmgToB: 1.518 },
  },
  allyGoblinsWarbossCapWarlord: {
    desc: 'Six off-card Goblins and a Goblin Warboss of the side (Warlord): the Goblin unit itself, the six and the Warboss count 3 each, 24, capped at 20 (UnitCalc.CAS!NOWARBOSS!-4 "IF (GOBLIN>20) THEN { GOBLIN=20; }"): To Hit 30% + 20% = 50%. 10 atk vs def 0 → E[dmg] = 5.0 (uncapped, 5.4).',
    version: V_WARLORD,
    a: { identity: { baseRace: 'Goblin' }, atk:10, hp:10, abilities: { allyGoblins: 6, allyWarboss: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 1.581 },
  },
  poxHostWithoutAllyGoblinsRefusedWarlord: {
    desc: 'The globals\' off-card Poxbearers is a Goblin of card A\'s side (UNITS.INI [358] Race=25) and one of the Goblins its Ally Goblins counts (user, 2026-11-25 and 2026-11-28). Card A\'s Goblin unit with a Warboss of its side reads that count (UnitCalc.CAS!NOWARBOSS! block), so an Ally Goblins of 0 contradicts the Poxbearers unit and the matchup is invalid: 0 to both sides. Admitted, the Goblin\'s melee 10 would deal damage.',
    version: V_WARLORD,
    poxHost: true,
    a: { identity: { baseRace: 'Goblin' }, atk:10, hp:10, abilities: { allyWarboss: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  poxHostCountedAmongAllyGoblinsWarlord: {
    desc: 'The globals\' off-card Poxbearers stated as card A\'s one Ally Goblin (user, 2026-11-25 and 2026-11-28): the Goblin count visits the unit, the Poxbearers and the Warboss, 3 each, 9 To hit (UnitCalc.CAS!NOWARBOSS! block), and Goblin Pox takes 1 from the Goblin\'s melee (UnitCalcPre.CAS!NOGOBLINPOX! block): melee 9 at 30 + 9 = 39% vs def 0 → 3.51.',
    version: V_WARLORD,
    poxHost: true,
    a: { identity: { baseRace: 'Goblin' }, atk:10, hp:10, abilities: { allyGoblins: 1, allyWarboss: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.510, sdDmgToB: 1.463 },
  },

  // --- Great Unbinding (Warlord Sorcery global: −20% To Hit / −20% To Defend / −2 Resistance on opponent Fantastic, Undead, Revenant, Vampirism and Chaos Channels units; a Spirit Linked unit is exempt) ---
  greatUnbindingToHitWarlord: {
    desc: 'Great Unbinding (Warlord), held by the defender\'s wizard, on a fantastic attacker: To Hit 100% − 20% = 80%. melee 10 (1 fig) vs def 0 → 10 × 0.8 = 8.0 (without Great Unbinding, 100% → 10.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { def:0, toBlkMod:70, hp:20, abilities: { greatUnbinding: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 1.265 },
  },
  greatUnbindingToBlockWarlord: {
    desc: 'Great Unbinding (Warlord), held by the attacker\'s wizard, on a fantastic defender: To Block 100% − 20% = 80%. atk 10 (100% hit) vs def 10 blocking at 80% → ~2 leak through (without Great Unbinding, def 10 at 100% blocks all → 0.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:20, abilities: { greatUnbinding: true } },
    b: { def:10, toBlkMod:70, hp:20, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 1.265 },
  },
  greatUnbindingResistanceWarlord: {
    desc: 'Great Unbinding (Warlord), held by the attacker\'s wizard, on a fantastic defender: resistance 5 − 2 = 3. Death Touch 0 vs res 3 → pFail (10−3)/10 = 0.7 × 10 hp = 7.0 (without Great Unbinding, res 5 → 0.5 → 5.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { deathTouch: 0, greatUnbinding: true } },
    b: { def:4, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 4.582, regDmgToB: 7.002, sdRegDmgToB: 4.583 },
  },
  greatUnbindingNonFantasticUnaffectedWarlord: {
    desc: 'Great Unbinding (Warlord), held by the defender\'s wizard, on a non-fantastic attacker carrying none of the other eligibility flags (`UnitCalcPre.CAS!NOETERNALNIGHT!+7..+14 "IF FANTASTIC(U)" "%OR (GETENCHANTMENTFLAG(U,EncVampirism,0)>0)"`): no effect. melee 10 (1 fig, 100% hit) vs def 0 → 10.0 (a normal unit keeps full To Hit). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:20, abilities: { greatUnbinding: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Great Unbinding does not reach a non-fantastic unit, so the one feature the fixture adds cannot move the melee 10.',
      'b.ability.greatUnbinding':
        'Keep, and the absence is the rule under test. Great Unbinding requires one of the script\'s eligibility terms — live Fantastic, Undead, Revenant, Vampirism or a Chaos Channels flag (`UnitCalcPre.CAS!NOETERNALNIGHT!+7..+14 "IF FANTASTIC(U)" "%OR (GETENCHANTMENTFLAG(U,EncVampirism,0)>0)"`) — and this fixture states `unitType: \'normal\'` with none of those abilities, so the block\'s three writes never run. The discriminator is a.unitType, which cannot be an ablation candidate here because it is already stated at the value the sweep would ablate it to, and a field equal to its default is skipped (tools/preset_vacuity_sweep.js). greatUnbindingToHitWarlord differs only in a.unitType \'fantastic_chaos\' and pins 8.000 against this 10.000.',
    },
  },
  greatUnbindingSpiritLinkExemptWarlord: {
    desc: 'Great Unbinding (Warlord), held by the defender\'s wizard, on a Spirit Linked fantastic attacker: exempt outright. `UnitCalcPre.CAS!NOETERNALNIGHT!+3 "IF (HASGLOBAL(W,GEGreatUnbinding)) %OR (GETENCHANTMENTFLAG(U,EncSpiritLink,0)>0) THEN { GOTO"` leaves the block on `GETENCHANTMENTFLAG(U,EncSpiritLink,0)>0`, so To Hit stays 100%: melee 10 (1 fig) vs def 0 → 10.0 (greatUnbindingToHitWarlord, the same fixture without Spirit Link, pins 8.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { spiritLink: true } },
    b: { def:0, toBlkMod:70, hp:20, abilities: { greatUnbinding: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.greatUnbinding':
        'Keep. Ablating it cannot move the 10.0 precisely because Spirit Link already exempts the unit — that is the claim under test. It is the effect the exemption blocks; without it there is nothing for Spirit Link to exempt the unit from, and the discriminating fixture is greatUnbindingToHitWarlord, identical but for Spirit Link, which pins 8.0.',
    },
  },
  greatUnbindingLiveFantasticWarlord: {
    desc: 'Great Unbinding (Warlord), held by the defender\'s wizard, on a Sanctified Clergy attacker with a non-fantastic base: `FANTASTIC(U)` at `UnitCalcPre.CAS!NOETERNALNIGHT!+7 "IF FANTASTIC(U)"` is a live read, and the Sanctify block earlier in region b has already made a non-hero Clergy fantastic, so the gate admits it. To Hit 100% − 20% = 80%: melee 10 (1 fig) vs def 0 → 10 × 0.8 = 8.0 (a base-Fantastic gate would read 10.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:10, abilities: { customAttribute: 'clergy', sanctify: true } },
    b: { def:0, toBlkMod:70, hp:20, abilities: { greatUnbinding: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 1.265 },
  },
  greatUnbindingUndeadFlagWarlord: {
    desc: 'Great Unbinding (Warlord), held by the defender\'s wizard, on a non-fantastic Undead attacker: the script\'s eligibility disjunction reads `GETENCHANTMENTFLAG(U,EncUndead,0)>0` beside `FANTASTIC(U)` (`UnitCalcPre.CAS!NOETERNALNIGHT!+7..+8 "IF FANTASTIC(U)" "%OR (GETENCHANTMENTFLAG(U,EncUndead,0)>0)"`), and the Undead realm write lands in region c, after this region-b block — so the flag, not the live Fantastic state, is what admits it. To Hit 100% − 20% = 80%: melee 10 (1 fig) vs def 0 → 10 × 0.8 = 8.0 (greatUnbindingNonFantasticUnaffectedWarlord, the same fixture without Undead, pins 10.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:10, abilities: { undeadEarlier: 'raised' } },
    b: { def:0, toBlkMod:70, hp:20, abilities: { greatUnbinding: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 1.265 },
  },

  greatUnbindingOwnHolderExemptWarlord: {
    desc: 'Great Unbinding (Warlord) held by both wizards: the fantastic attacker\'s own wizard holds it, which exempts it (`UnitCalcPre.CAS!NOETERNALNIGHT!+3 "IF (HASGLOBAL(W,GEGreatUnbinding)) %OR"`), so To Hit stays 100%: melee 10 (1 fig) vs def 0 → 10.0 (greatUnbindingToHitWarlord, without the attacker\'s holder, pins 8.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { greatUnbinding: true } },
    b: { def:0, toBlkMod:70, hp:20, abilities: { greatUnbinding: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },

  // --- The owning wizard's compiled global enchantments and the Warlord retort ---
  holyArmsToHitWarlord: {
    desc: 'Holy Arms (Warlord) grants a normal unit Holy Weapon ($005A1088), +10% To Hit ($005A1142): melee 10 (1 fig) at 30% + 10% = 40% vs def 0 → 4.0 (without Holy Arms, 3.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hp:10, abilities: { holyArms: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 1.549 },
  },
  holyArmsFantasticUnaffectedWarlord: {
    desc: 'Holy Arms (Warlord) skips a unit whose persistent record is Fantastic ($005A10B6): melee 10 (1 fig) at 30% vs def 0 → 3.0 (holyArmsToHitWarlord, on a normal unit, pins 4.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { holyArms: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 1.449 },
  },
  charmOfLifeHpWarlord: {
    desc: 'Charm of Life (Warlord) adds a quarter of the HP, at least 1 ($005A2437..$005A24F8): hp 8 + 2 = 10, so 9 melee at 100% vs def 0 → 9.0 (without Charm of Life the 8 HP cap it at 8.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { atk:9, hitChance:70, hp:10 },
    b: { def:0, hp:8, abilities: { charmOfLife: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
  },
  reinforceMagicResistanceWarlord: {
    desc: 'Reinforce Magic (Warlord) gives +2 resistance ($005A1FBF): Death Gaze vs res 5 + 2 = 7 → 3.0 (reinforceMagicResistanceCoM2 is the same card in CoM2). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { reinforceMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 4.583 },
  },
  clairvoyanceForestToHitWarlord: {
    desc: 'Clairvoyance (Warlord) grants Forester ($005A194F), which the favored-terrain block reads on a Forest square (`UnitCalc.CAS!TACTICIANEFFECT!-10 "IF ( ( (GETSTAT(U,AForester,0)>0) %AND TREE )"`): +5% To Hit, so melee 10 (1 fig) at 35% vs def 0 → 3.5 (without Clairvoyance, 3.0). tools/caster_attack_compare.js and tools/caster_records_compare.js agree.',
    version: V_WARLORD,
    a: { figs:1, atk:10, hp:10, abilities: { clairvoyance: true, combatSquare: '3' } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.500, sdDmgToB: 1.508 },
  },

  // --- Natural Selection (Warlord Nature global: recruitment bonuses from city resources) ---

  // --- Survival Instinct +To Block (Warlord recruitment bonus: +N% To Defend on normal units) ---

  // --- Hierophany (Warlord Life curse: halves Defense, strips all immunities / Lightning Resist / Negate First Strike) ---
  hierophanyHalvesDefenseWarlord: {
    desc: 'Hierophany (Warlord) halves the cursed unit\'s Defense: def 8 → 4. atk 8 (100% hit/block): 8 − 4 = 4.0 (without Hierophany, def 8 blocks all → 0.0)',
    version: V_WARLORD,
    a: { atk:8, hitChance:70, hp:10 },
    b: { def:8, toBlkMod:70, hp:20, abilities: { hierophany: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  hierophanyRefusedAboveEveryFaceWarlord: {
    desc: 'Hierophany’s `COSpell.CAS` roll clears the curse where half the unit’s resistance exceeds `FIRSTROLL=RND(10)` (`COSpell.CAS!NOTHIEROPHANY!-8 "IF ( (HRESIST)>(FIRSTROLL) )"`); resistance 20 gives 10, above the top face 9, so no roll lets the curse land and the request is refused (CLAUDE.md, *Rulings*: a curse whose roll no die can pass). Def 8 keeps all 8 and blocks atk 8 at 100% → 0.0, against the 4.0 of hierophanyHalvesDefenseWarlord, this card without the resistance.',
    version: V_WARLORD,
    a: { atk:8, hitChance:70, hp:10 },
    b: { def:8, toBlkMod:70, res:20, hp:20, abilities: { hierophany: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  // FirewallEffect reads the attacker's calculated Teleporting and Merging
  // (`wallOfFireEligible`), and Hierophany's block clears both (ending at UnitCalc.CAS!NOEPIPHANY!).
  wallOfFireSkipsTeleportingWarlord: {
    desc: 'A Teleporting attacker (Planewalking) crosses the Wall of Fire without being burned: melee 1 at 100% vs def 0, 1 to B. The defender, not base-Fantastic, in the city with Wall of Fire gains +1 melee and magic weapons (UnitCalcPre.CAS\'s city-defender block, ending at UnitCalcPre.CAS!NOWALLOFFIRE!), so its counter of melee 1 at 30% gives A 0.3. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, def:0, hp:10, abilities: { planewalking: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0.300, sdDmgToA: 0.458, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  hierophanyStripsTeleportingWallOfFireWarlord: {
    desc: 'Hierophany clears Teleporting (UnitCalc.CAS!NOEPIPHANY!-2 "SETSTAT(U,ATeleporting,0,0)"), so the Planewalking attacker is burned as if it had none: 7.453 to A, the fire and the defender\'s counter of melee 1 (Wall of Fire\'s +1 for the city\'s defenders, ending at UnitCalcPre.CAS!NOWALLOFFIRE!), as hierophanyStripsMergingWallOfFireWarlord. With Teleporting standing it would take only the counter, 0.3 (wallOfFireSkipsTeleportingWarlord). The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, def:0, hp:10, abilities: { planewalking: true, hierophany: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 7.453, sdDmgToA: 1.670, dmgToB: 0.917, sdDmgToB: 0.277, regDmgToA: 7.475, sdRegDmgToA: 1.711 },
  },
  hierophanyStripsMergingWallOfFireWarlord: {
    desc: 'Hierophany clears Merging (UnitCalc.CAS!NOEPIPHANY!-8 "SETSTAT(U,AMerging,0,0)"), so a Merging attacker is burned as if it had none: 7.453 to A, the fire and the defender\'s counter of melee 1 (Wall of Fire\'s +1 for the city\'s defenders, ending at UnitCalcPre.CAS!NOWALLOFFIRE!). The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, def:0, hp:10, abilities: { merging: true, hierophany: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 7.453, sdDmgToA: 1.670, dmgToB: 0.917, sdDmgToB: 0.277, regDmgToA: 7.475, sdRegDmgToA: 1.711 },
  },
  hierophanyStripsWeaponImmunityWarlord: {
    desc: 'Hierophany (Warlord) strips Weapon Immunity from the cursed unit: a normal melee attacker is no longer blocked. atk 8 (100% hit/block) vs def 0 → 8.0 (with Weapon Immunity intact, Warlord raises def to 10 → 0.0)',
    version: V_WARLORD,
    a: { atk:8, hitChance:70, hp:10, weapon:'normal' },
    b: { def:0, toBlkMod:70, hp:20, abilities: { weaponImmunity: true, hierophany: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test. The Hierophany block clears `AWeaponImmunity` on a cursed Warlord unit (`SETSTAT(U,AWeaponImmunity,0,0)`, ending at UnitCalc.CAS!NOEPIPHANY!). So the flag the fixture states is already gone where the melee arm reads it, and Warlord\'s `WeaponImmunityDefenseBonus` 10 (`EffectiveDefense`, $0059681A; native/caster/apply_attack.c) is never added to the effective defense. Hierophany is the live half, which the sweep measures: it is the fixture\'s other named candidate and is not reported inert.',
    },
  },
  hierophanyStripsMagicImmunityWarlord: {
    desc: 'Hierophany (Warlord) strips Magic Immunity: sorcery magic ranged is no longer blocked. rtb 3 (100% hit/block) vs def 0 → 3.0 (with Magic Immunity intact, def is raised to 100 → 0.0)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:3, type:'magic' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true, hierophany: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.magicImmunity':
        'Keep, and the absence is the rule under test. The same script block clears Magic Immunity (`SETSTAT(U,AMagicImmunity,0,0)`, ending at UnitCalc.CAS!NOEPIPHANY!), so `EffectiveDefense`\'s test that sets the defense to 100 on a magic-immune target ($005967F0; native/caster/apply_attack.c) finds no flag to read — its other term, `ismagic2`, is satisfied here, the ranged arm setting it from `Ismagicalranged` of the ranged type ($005B1B5D). Hierophany is the live half, which the sweep measures: it is the fixture\'s other named candidate and is not reported inert.',
    },
  },
  hierophanyAdmitsBlackSleepMagicImmuneWarlord: {
    desc: 'Hierophany, then Black Sleep, on an innately Magic-Immune Warlord unit. The Hierophany request is admitted first (the assumed cast order) and its block (ending at UnitCalc.CAS!NOEPIPHANY!) clears calculated Magic Immunity; Black Sleep is group 13, and its admission reads that calculated byte as the `CombatSpellEffect` guard at $5C9D2D does, so it lands: 10 at 30% against defense 0 becomes doom-style 10.000. Read the permanent record instead and it is refused: 3.000.',
    version: V_WARLORD,
    a: { atk:10, hp:10 },
    b: { def:0, hp:20, abilities: { magicImmunity: true, enchantment_magicImmunity: false, hierophany: true, blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  hierophanyAdmitsShatterMagicImmuneWarlord: {
    desc: 'Hierophany, then Shatter ([272], group 13 on Warlord), on an innately Magic-Immune attacker. The admission reads the calculated Magic Immunity Hierophany cleared, and the write routine carries no permanent-record immunity term on the cast path, so Shatter caps melee at 1: 1.000. With either read on the permanent record the curse is refused and melee stays 10: 10.000.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false, hierophany: true, shatter: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  hierophanyAdmitsWeaknessMagicImmuneWarlord: {
    desc: 'Hierophany, then Weakness ([162], group 14 on Warlord), on an innately Magic-Immune attacker. With calculated Magic Immunity cleared neither $5C9D2D (which skips group 14) nor T9 of the target tail can refuse it, so melee 10 falls to 7.000. Without Hierophany T9 refuses it (magicImmunityRefusesWeaknessCastWarlord). Read the permanent record and the curse is refused: 10.000.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false, hierophany: true, weakness: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  magicImmunityRefusesWeaknessCastWarlord: {
    desc: 'Warlord Weakness is [162] group 14, which the `CombatSpellEffect` Magic Immunity guard $5C9D2D skips. The `ValidUnitSpellTarget` target tail runs (CLAUDE.md: `Immunitycheck` is taken as true), selects group 14 and its T9 ($0053E958..$0053E9B3) refuses on calculated Magic Immunity with no group exemption, so on an innately Magic-Immune card the curse is refused: melee 10 at 100% against defense 0 stays 10.000. Drop T9 and Weakness lands for melee 7: 7.000. The base CoM2 group-13 row is refused by $5C9D2D instead (magicImmunityRefusesWeaknessCastCoM2).',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false, weakness: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  hierophanyAdmitsWarpAttackMagicImmuneWarlord: {
    desc: 'Hierophany, then a Warp Creature [89] cast drawn on Attack, on an innately Magic-Immune attacker. Hierophany\'s request comes first (the assumed cast order) and its block (ending at UnitCalc.CAS!NOEPIPHANY!) clears calculated Magic Immunity, which is what `CombatSpellEffect`\'s $5C9D2D guard (slot 89 is in its gate) and the tail\'s T9 both read, so Warp lands and melee 10 halves to 5: 1.500. Read the permanent record and the cast is refused: 3.000.',
    version: V_WARLORD,
    a: { atk: 10, hp: 10, abilities: { magicImmunity: true, enchantment_magicImmunity: false, hierophany: true, warpAttack: true } },
    b: { def: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.500, sdDmgToB: 1.025 },
  },
  hierophanyAdmitsMindStormIllusionImmuneWarlord: {
    desc: 'Hierophany, then Mind Storm [67] (group 14, Illusion=True), on an innately Illusion-Immune attacker. Hierophany\'s block (ending at UnitCalc.CAS!NOEPIPHANY!) clears calculated Illusion Immunity, which `CombatSpellEffect`\'s $5C9C43 guard and the tail\'s T8 read, so Mind Storm lands and melee 10 falls to 7: 2.100. Read the permanent record and it is refused: 3.000.',
    version: V_WARLORD,
    a: { atk: 10, hp: 10, abilities: { illusionImmunity: true, hierophany: true, mindStorm: true } },
    b: { def: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.100, sdDmgToB: 1.212 },
  },

  // --- Pillar of Faith (Warlord Life city enchantment: 20% Lucky grant, +1 Resistance per Religious Building) ---

  // --- Blaze of Glory (Warlord Chaos enchantment: Armor→Melee, Defense→0, Ranged→Thrown, +Armor Piercing, +Wall Crusher, −First Strike) ---
  blazeOfGloryArmorToMeleeWarlord: {
    desc: 'Blaze of Glory: Melee gains the unit\'s full Armor. Melee 2, Armor 6 → melee 2+6=8, 100% hit vs def 0 → 8.0. (Without Blaze, melee 2 → 2.0.)',
    version: V_WARLORD,
    a: { atk:2, def:6, hitChance:70, hp:10, abilities: { blazeOfGlory: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryArmorPiercingWarlord: {
    desc: 'Blaze of Glory grants Armor Piercing. Attacker base armor 0 (melee stays 4), AP halves defender def 4 → 2, 100% hit/block → 4−2 = 2.0. (Without the granted AP, 4−4 = 0.)',
    version: V_WARLORD,
    a: { atk:4, def:0, hitChance:70, hp:10, abilities: { blazeOfGlory: true } },
    b: { def:4, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryRangedToThrownWarlord: {
    desc: 'Blaze of Glory turns the Ranged attack into a Thrown attack of the same strength, so it fires in the melee engagement. Melee 1, missile 6 (rangedCheck off → missile would not fire) → thrown 6 + melee 1 = 7.0. (Without Blaze, only melee 1 fires → 1.0.)',
    version: V_WARLORD,
    a: { atk:1, def:0, modernAttacks: { ranged: { strength:6, type:'missile' } }, hitChance:70, hp:10, abilities: { blazeOfGlory: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryFollowsRustWarlord: {
    desc: 'Rust (UnitCalc.CAS!NOTCITY!+11 "IF (GETENCHANTMENTFLAG(U,EncRust,0)=0) THEN { GOTO") runs before Blaze of Glory (UnitCalc.CAS!IMMUNETOROT!+14 ", gain first strike, and doom damage but lose all base defense, lose original range attack and become throw power instead :"), so Rust still sees a missile attack and takes its −3 before the transfer. Melee 1−3 → 0, missile 6−3=3 → thrown 3 → 3.0. (Without Rust, thrown 6 + melee 1 → 7.0; with the transfer applied first, Rust would find no missile and the thrown would be 6.)',
    version: V_WARLORD,
    a: { atk:1, def:0, modernAttacks: { ranged: { strength:6, type:'missile' } }, hitChance:70, hp:10, abilities: { blazeOfGlory: true, rust: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryCarriesRangedlessLionheartWarlord: {
    desc: 'Lionheart\'s ranged +3 is gated on not Ismagicalranged(U.rangedtype) (Units.RecalculateUnits.pas:1730), which is True for a zero ranged type (:2968-2975), so it lands on the Ranged field of a unit with no ranged attack; Blaze of Glory then moves that whole field into Thrown (UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));"). Melee 1+3 = 4 plus a new thrown 3 → 7.0. (Without Blaze, melee 4 only → 4.0; without Lionheart, melee 1 and nothing to transfer → 1.0.)',
    version: V_WARLORD,
    a: { atk:1, def:0, hitChance:70, hp:10, abilities: { blazeOfGlory: true, lionheart: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryCarriesWeaknessThrownPenaltyWarlord: {
    desc: 'Weakness writes Dec(U.ranged, 3) and Dec(U.thrown, 3) with no positivity and no type gate (Units.RecalculateUnits.pas:2273-2279), so both record fields carry the penalty before Blaze of Glory adds Ranged into Thrown (UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));"): missile 7-3 = 4 arrives on a Thrown field already standing at -3 → thrown 1, beside melee 5-3 = 2 → 3.0. (Without Weakness, melee 5 plus thrown 7 → 12.0; without Blaze of Glory the missile attack does not fire in melee, leaving melee 2 → 2.0.)',
    version: V_WARLORD,
    a: { atk:5, modernAttacks: { ranged: { strength:7, type:'missile' } }, def:0, hitChance:70, hp:10, abilities: { blazeOfGlory: true, weakness: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryCarriesWeaknessRangedPenaltyWarlord: {
    desc: 'Dec(U.ranged, 3) has no type gate either (Units.RecalculateUnits.pas:2273-2279), so it reaches a typeless Ranged field: Lionheart\'s own ungated +3 (:1730) puts 3 there, Weakness takes it back to 0, and Blaze of Glory transfers that 0 into Thrown (UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));"). Melee 5+3-3 = 5 plus thrown 4-3 = 1 → 6.0. (Without Weakness, melee 8 plus thrown 4+3 = 7 → 15.0; reading the ranged arm as a type predicate leaves SRanged at 3 and gives thrown 4 → 9.0.)',
    version: V_WARLORD,
    a: { atk:5, modernAttacks: { thrown: { strength:4, type:'thrown' } }, def:0, hitChance:70, hp:10,
      abilities: { blazeOfGlory: true, weakness: true, lionheart: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.blazeOfGlory':
        'Keep, and the absence is the rule under test: the transfer carrying nothing is what the 6.000 asserts. The Blaze of Glory block adds the Ranged field into the Thrown field (`UnitCalc.CAS!IMMUNETOROT!+18 "BLAZETHROWN=GetStat(U,SRanged,0);"`), and that field stands at exactly 0 here — Lionheart\'s compiled block puts +3 on a non-magical Ranged field (`if not Ismagicalranged(U.rangedtype)`, Units.RecalculateUnits.pas) and Weakness takes the same 3 back off it, both ahead of the late script hook\'s transfer. The block\'s other writes have nothing to act on either: a.def is 0, so moving Armor into Melee changes nothing; the Wall Crusher the block grants reaches no resolver in any fixture, since wall breaking is unmodelled; the Armor Piercing the block grants reaches a defender armor already at 0, halved by `EffectiveDefense`\'s Armor Piercing division ($00596722; native/caster/apply_attack.c); and the fixture carries no First Strike to clear. Weakness is the live half, which the sweep measures.',
    },
  },
  blazeOfGloryCarriesMindStormRangedPenaltyWarlord: {
    desc: 'Mind Storm\'s Dec(U.ranged, 5) is ungated in the same way (Units.RecalculateUnits.pas:2281-2295), so an empty typeless Ranged field stands at -5 when Blaze of Glory adds it into Thrown (UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));"). Melee 9-3 = 6 with an armor of 5-5 = 0 to carry, plus thrown 12-5 = 7 taking the -5 → 2 → 8.0. (Without Mind Storm, melee 9+5 = 14 plus thrown 12 → 26.0; gating the ranged arm on a live slot leaves the transfer nothing to carry and gives thrown 7 → 13.0.)',
    version: V_WARLORD,
    a: { atk:9, modernAttacks: { thrown: { strength:12, type:'thrown' } }, def:5, hitChance:70, hp:10,
      abilities: { blazeOfGlory: true, mindStorm: true } },
    b: { def:0, toBlkMod:70, hp:40 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryCarriesNoBombsGrenadesGrantWarlord: {
    desc: 'SETSTAT(U,SThrown,0,GETSTAT(U,SThrown,0)+%I(8-SFigures/2)) (UnitCalcPre.CAS!NOMAGITEKENGINE!+11 "SETSTAT(U,SThrown,0,( GETSTAT(U,SThrown,0)+%I( 8 - (GETSTAT(U,SFigures,1)/2) ) );") is one '
      + 'write to one field, so the Ranged field Blaze of Glory needs standing by for its transfer '
      + '(UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));") never takes a copy of the grant merely because it is empty and '
      + 'typeless when the block runs. 1-figure melee 5 with Armor 2: Blaze moves the armor into '
      + 'melee for 7, Bombs&Grenades grants Thrown floor(8 - 1/2) = 7, and there is nothing in the '
      + 'Ranged field for the transfer to carry, so 100% hit vs def 0 gives 7 + 7 = 14.0. (Letting '
      + 'the grant fire on every empty typeless slot puts 7 in the Ranged field too and Blaze adds '
      + 'it in for Thrown 14 and 21.0; dropping Explosive Reform leaves melee 7 alone → 7.0, and '
      + 'dropping Blaze of Glory leaves melee 5 beside the same Thrown 7 → 12.0.)',
    version: V_WARLORD,
    a: { figs:1, atk:5, def:2, hitChance:70, hp:10,
      abilities: { outlanderWizard: true, explosive: true, blazeOfGlory: true } },
    b: { def:0, toBlkMod:70, hp:40 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 14.000, sdDmgToB: 0.000 },
  },
  blazeOfGloryThrownReadsHolyWeaponToHitWarlord: {
    desc: 'Inc(U.hitchancethrown, 10) is unconditional (Units.RecalculateUnits.pas:1803-1809), so Holy Weapon\'s +10 already stands on the record\'s Thrown threshold when Blaze of Glory puts an attack there (UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));"). Melee 5 at 30+10 = 40% plus the transferred thrown 7 at the same 40% → 2.0 + 2.8 = 4.8. (Without Holy Weapon both read 30% → 3.6; without Blaze of Glory the missile does not fire in melee, leaving melee 5 at 40% → 2.0.)',
    version: V_WARLORD,
    a: { atk:5, modernAttacks: { ranged: { strength:7, type:'missile' } }, def:0, hp:10, abilities: { blazeOfGlory: true, holyWeapon: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.800, sdDmgToB: 1.697 },
  },
  // No fixture here asserts Blaze of Glory against the distance penalty. The block empties
  // the Ranged field (`UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));"`)
  // and nothing later refills it, so a Blaze of Glory attacker never carries a conventional ranged
  // attack at the end of the recalculation: no volley is fired and the distance
  // penalty is never asked, so a claim about which projectile type it reads is not observable on
  // this ability at all. The distance penalty's finished-type read is asserted instead where a
  // retyped attack stays live: `focusMagicRetypeSkipsDistancePenaltyCoM2`
  // (`presets_ranged_and_haste.js`). What Blaze of Glory does to the Ranged field is
  // `blazeOfGloryRangedToThrownWarlord` and, through the two post-hook auras that then find
  // nothing to add to, `supremeLightSkipsBlazedRangedWarlord` and
  // `guidingBeaconSkipsBlazedRangedWarlord`.
  blazeOfGloryHeroUnaffectedWarlord: {
    desc: 'Blaze of Glory targets a non-hero unit, so a hero is unaffected: no Armor→Melee transfer. Hero melee 2, Armor 6 → melee stays 2 vs def 0 → 2.0. (If wrongly applied, melee 2+6 = 8.)',
    version: V_WARLORD,
    a: { identity: { isHero: true }, atk:2, def:6, hitChance:70, hp:10, abilities: { blazeOfGlory: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.blazeOfGlory':
        'Keep, and the absence is the rule under test. The Blaze of Glory cast refuses a hero (the spell record\'s `NonHero=True`), and `unitType: \'hero\'` makes the unit one, so the record never carries `EncBlazeOfGlory` and none of the Wall Crusher and Armor Piercing grants, the First Strike clear, the Armor-into-Melee move or the Ranged-into-Thrown transfer runs. a.identity.isHero=true is the live half, which the sweep measures: blazeOfGloryArmorToMeleeWarlord differs only in carrying no a.unitType at all — defaulting to \'normal\' (UNIT_DEFAULTS, fields.js), which is also the value the ablation writes (tools/preset_vacuity_sweep.js) — and pins 8.000 against this 2.000.',
    },
  },
  // Two orders among the three offensive casts. Each reader asks the
  // calculated record at its own block, so an earlier block's write is what a later one reads.
  blazeOfGloryReadsBerserkArmorWarlord: {
    desc: 'Berserk\'s −1 Defense is written in region b (UnitCalcPre.CAS), so Blaze of Glory\'s BLAZEMELEE in region d reads the lowered Armor. Melee 2, Armor 6 → Berserk 5 → melee 2+5 = 7; To Hit 30+55+15 = 100% vs def 0 → 7.0. Reading the Armor before Berserk would give 8.0; without Berserk\'s +15 To Hit, 85% of 8 = 6.8.',
    version: V_WARLORD,
    a: { atk:2, def:6, hitChance:55, hp:10, abilities: { berserkWarlord: true, blazeOfGlory: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  shadowStrikeReadsPreBlazeMeleeWarlord: {
    desc: 'Shadow Strike (UnitCalc.CAS NOVAMPIRISM block) runs before Blaze of Glory (IMMUNETOROT block), so the grant reads melee before the Armor transfer. Melee 3, Armor 6: thrown 1+floor(3/3) = 2, then melee 3+6 = 9, 100% hit vs def 0 → 9 + 2 = 11.0. Blaze first would grant 1+floor(9/3) = 4 → 13.0.',
    version: V_WARLORD,
    a: { atk:3, def:6, hitChance:70, hp:10, abilities: { shadowStrike: true, blazeOfGlory: true } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000 },
  },

  // --- Black Channels ---
  blackChannelsMeleeBonus: {
    version: 'mom_1.31',
    summary: 'Black Channels gives the attacker +2 melee, from 3 to 5.',
    desc: 'Black Channels +2 melee: base 3 atk + BC = 5, 100% hit vs 0 def → E[dmg]=5.0',
    a: { atk:3, toHitMod:70, hp:10, abilities: { blackChannels: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackChannelsRangedBonus: {
    version: 'mom_1.31',
    summary: 'Black Channels gives the attacker +1 missile ranged, from 2 to 3.',
    desc: 'Black Channels +1 ranged: base 2 rtb + BC = 3, 100% hit vs 0 def → E[dmg]=3.0',
    a: { toHitMod: 70, rtbType:'missile', rtb:2, hp:10, abilities: { blackChannels: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blackChannelsDefBonus: {
    version: 'mom_1.31',
    summary: 'Black Channels gives the defender +1 defense, so some melee hits are blocked.',
    desc: 'Black Channels +1 def: 4 atk 100% hit vs def 0+1=1 (30% block) → E[dmg]=3.7',
    a: { atk:4, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { blackChannels: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.701, sdDmgToB: 0.458 },
  },
  blackChannelsResBonus: {
    version: 'mom_1.31',
    summary: 'Black Channels gives the defender +1 resistance and +1 hit point against a Stoning Touch attack.',
    desc: 'Black Channels +1 res: melee 1 (100% hit) vs def 0+1 (30% block) + Stoning -1 vs res 5+1=6 (effective 5, pFail 0.5) on hp 10+1=11 → 0.5 × 11 + 0.5 × 0.7 = 5.85',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { blackChannels: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.830, sdDmgToB: 5.160, regDmgToB: 0.701, sdRegDmgToB: 0.458, irrDmgToB: 5.479, sdIrrDmgToB: 5.500 },
  },
  blackChannelsHpBonus: {
    version: 'mom_1.31',
    summary: 'Black Channels gives a 1 hit point defender +1 hit point; damage is capped at its 2 hit points.',
    desc: 'Black Channels +1 HP: 1-fig unit hp=1+1=2; 3 atk 100% hit 0 def → damage capped at remHP=2',
    a: { atk:3, toHitMod:70, hp:10 },
    b: { hp:1, abilities: { blackChannels: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000, regDmgToB: 2.492, sdRegDmgToB: 0.500 },
  },
  blackChannelsPoisonImmune: {
    version: 'mom_1.31',
    summary: 'Black Channels makes the defender immune to Poison Touch; only the melee hit counts.',
    desc: 'Black Channels grants Poison Immunity: poison 4 does nothing; melee 1 (100% hit) vs def 0+1 at 30% block → 0.7',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { blackChannels: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.701, sdDmgToB: 0.458 },
    vacuity: {
      'a.dosSpecial.poison':
        'Keep, and the absence is the rule under test. Black Channels grants the MoM defender Poison Immunity (131:0x8F4BE, the `UE_BLACK_CHANNELS` block of `BU_Apply_Specials`, native/unitcalc.c), and `BU_ProcessAttack` (native/attack_calls.c) lists no Poison roll against that flag (131:0x9A2F0..0x9A303), before the resistance is read at all, so the Poison Touch 4 the fixture arms makes no roll for the ablation to remove; the melee 1 meets the defender\'s Defense 1 at 30% To Block. b.ability.blackChannels is the live half, which the sweep measures.',
    },
  },
  blackChannelsDeathImmune: {
    version: 'mom_1.31',
    summary: 'Black Channels makes the defender immune to Death, so Cause Fear does not affect it.',
    desc: 'Black Channels grants Death Immunity: Cause Fear does not affect BC unit → 3 atk land (minus BC +1 def at 30% block → E[dmg]=2.7)',
    a: { atk:3, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: false } },
    b: { res:0, hp:10, abilities: { blackChannels: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.701, sdDmgToB: 0.458 },
  },
  blackChannelsFantasticDeath: {
    version: 'mom_1.31',
    summary: 'Black Channels makes the attacker a Death creature, so the defender\'s Bless adds +3 defense.',
    desc: 'Black Channels → fantastic_death: triggers opponent Bless (+3 def vs death) → melee 1+2 = 3 (100% hit) vs def 3 at 30% block → 2.1',
    a: { atk:1, toHitMod:70, hp:10, abilities: { blackChannels: true } },
    b: { def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.104, sdDmgToB: 0.793 },
  },
  blackChannelsThrownBonus: {
    version: 'mom_1.31',
    summary: 'Black Channels gives +1 thrown and +2 melee; both the thrown and melee attacks hit harder.',
    desc: 'Black Channels +1 thrown: atk 1+2=3, thrown 1+1=2, 100% hit vs 0 def → E[dmg]=5.0 (thrown+melee)',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, abilities: { blackChannels: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blackChannelsCastUndeadDispelEvilMoM131: {
    version: 'mom_1.31',
    summary: 'Black Channels makes the defender undead, so Dispel Evil hits it at -9 resistance, not -4.',
    desc: 'The Black Channels cast writes UM_UNDEAD 0x20 into the permanent mutation byte (131:0xB374F..0xB3762), and MoM Dispel Evil reads that byte: -4 for a Chaos or Death target, a further -5 when the mutation is set (131:0x99FA4..0x99FCB), so this defender resists at -9 rather than -4. That is the number the row pins, and it is reachable only through the cast on side B, because the mutation byte is what the cast writes. Independent arithmetic: Black Channels gives res 10+1=11, def 0+1=1, hp 10+1=11 on one figure. Dispel Evil fail probability is (10 - (11 - 9))/10 = 0.8, against 0.3 at the unmutated -4. A kill takes the whole 11 hp, so the melee half only contributes in the 0.2 where the target survives: 1 die at the ordinary 30% To Hit past 1 defence die at the ordinary 30% To Block is 0.3*0.7 = 0.21. E = 0.8*11 + 0.2*0.21 = 8.842. E[X^2] = 0.8*121 + 0.2*0.21 = 96.842, so sd = sqrt(96.842 - 8.842^2) = 4.320. Without the mutation write the same card gives 0.3*11 + 0.7*0.21 = 3.447 at sd 4.956. Neither side carries a To Hit or To Block override. The two category rows are the uncapped per-category accumulators rather than a split of the 8.842: the kill books 0.8*11 = 8.800 irreversible at sd 11*sqrt(0.16) = 4.400, and the melee books its whole 0.21 regular at sd sqrt(0.21*0.79) = 0.407, because a rider histogram is not capped and the riders bound the phase total rather than summing to it.',
    a: { atk:1, hp:10, abilities: { dispelEvil: true } },
    b: { res:10, hp:10, identity: { templateId: 50, baseRace: 'High Men', baseFantastic: false },
      abilities: { blackChannels: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.808, sdDmgToB: 4.345, regDmgToB: 0.210, sdRegDmgToB: 0.407, irrDmgToB: 8.766, sdIrrDmgToB: 4.426 },
  },
  // Combat summons (CLAUDE.md, *Rulings*: a card marked Combat Summoned; the Warlord terrain
  // Ruling's Earth Elemental summon square).
  catapultSummonedOnSeaRefusedWarlord: {
    desc: 'A Catapult made by Construct Catapult [260], a `Disabled` summon cast by an off-card Mechaniacs unit of its side (CLAUDE.md, *Rulings*), whose card states a Sea Combat square: the placement arm of `ValidCombatSpellTarget` refuses the summon on terrain 2 (`$0053CAAC`, F856.2.evidence.md) on every square of its side, and the matchup is invalid: 0 to both sides. On a Grass square the summon is admitted, and its records agree with the Caster.exe preparation oracle (tools/caster_records_compare.js), on either card, inside a city and outside one.',
    version: V_WARLORD,
    aUnitName: 'Catapult',
    a: { abilities: { summonedInCombat: 'yes', combatSquare: '2' } },
    bUnitName: 'Barbarian Spearmen',
    b: { abilities: { tactician: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  frozenAttackerRefusedWarlord: {
    summary: 'A frozen attacker cannot attack.',
    desc: 'Warlord Frozen on the attacker, a statement that a freeze before the click left the unit Frozen (CLAUDE.md, *Rulings*: the Warlord Frozen control), made where card B\'s side\'s curses on it are, in its half-turn: Freezing Rain\'s store, base `EncFrozen` (`CombatEndTurn.CAS~"SETENCHANTMENTFLAG(U,EncFrozen,1,FREEZE);"`). The `CombatEndTurn` that starts card A\'s side\'s half-turn leaves a frozen unit of that side no moves ($005BC2EA..$005BC33E), so `CombatUI` refuses to click with the unit ($006D3A22): zero damage to both sides.',
    version: V_WARLORD,
    aUnitName: 'Barbarian Spearmen',
    a: { abilities: { frozen: true } },
    bUnitName: 'Barbarian Spearmen',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  frozenColdImmuneFlierRefusedWarlord: {
    desc: 'Warlord Frozen is refused on a Cold Immune unit (CLAUDE.md, *Rulings*: no freeze reaches it, `CombatEndTurn.CAS~"IF (GETSTAT(U,AColdImmunity,0)>0) THEN { GOTO"`): the Doom Bat keeps its Flight, and the melee of the ground attacker, which has no thrown, breath or gaze attack, is refused by `Meleeattackvalid` ($005BB3B0): zero damage to both sides.',
    version: V_WARLORD,
    aUnitName: 'High Men Spearmen',
    bUnitName: 'Doom Bat',
    b: { abilities: { frozen: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  frozenFlyingDefenderWarlord: {
    desc: 'Warlord Frozen on a flying defender, made where card A\'s side\'s curses on it are, in the click\'s half-turn: base `EncFrozen`, which the recalculation reads as no flying ($005A5C37), so the ground attacker\'s melee is made: 3 dice at 100% against Defense 0, 3.0. Without Frozen, `Meleeattackvalid` refuses the melee ($005BB3B0): zero damage to both sides.',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, hp:10 },
    b: { def:0, hp:10, abilities: { flying: true, enchantment_flying: false, frozen: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  buriedAttackerRefusedWarlord: {
    summary: 'A buried attacker cannot attack.',
    desc: 'Warlord Buried on the attacker: card B\'s side casts Cracks Call [11] in its half-turn. `CombatSpellEffect`\'s arm for it ($005CB71F..$005CB7AA, F856.3.evidence.md) runs `SpellCracksCall.CAS`, whose `RANDOMA` is taken as drawn below four times the unit\'s defense and whose damage is the card\'s Damage Taken (CLAUDE.md, *Rulings*: the Warlord Buried control), and which stores the combat-layer base `EncBuried` (`SpellCracksCall.CAS~"SETCOMBATENCHANTMENTFLAG(U,EncBuried,ABase,1);"`). The `CombatEndTurn` that starts card A\'s side\'s half-turn leaves a buried unit of that side no moves ($005BC262..$005BC2B6), so `CombatUI` refuses to click with the unit ($006D3A22): zero damage to both sides. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree.',
    version: V_WARLORD,
    aUnitName: 'Barbarian Spearmen',
    a: { abilities: { buried: true } },
    bUnitName: 'Barbarian Spearmen',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  buriedMinus10ToDefendWarlord: {
    desc: 'Warlord Buried on the defender: -10% To Defend (`UnitCalc.CAS~": additional effect of Buried :"`). atk=1 @100% hit; def=1 @ 100%-10%=90% block → E[dmg]=0.1 (without it: 0), as nauseaMinus10ToDefend.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:20, abilities: { buried: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.300, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 0.100, sdIrrDmgToB: 0.300 },
  },
  buriedFlierRefusedWarlord: {
    desc: 'Warlord Buried is refused on a flying unit: Cracks Call\'s script skips it (`SpellCracksCall.CAS~"IF (GETSTAT(U,AMERGING,ACURR))"`), so the Draconian Spearmen keep their Flight, and the melee of the ground attacker, which has no thrown, breath or gaze attack, is refused by `Meleeattackvalid` ($005BB3B0): zero damage to both sides.',
    version: V_WARLORD,
    aUnitName: 'High Men Spearmen',
    bUnitName: 'Draconian Spearmen',
    b: { abilities: { buried: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  cityWallsProtectsRecipientAcrossWallWarlord: {
    desc: 'Warlord City walls: card A outside attacks card B on a wall square, and the intact wall adds `MODDING.INI`\'s `CityWallDefBonus` 3 to B\'s defense against the strike ($005B283E): 4 hits at 100% against 3 blocks at 100% deal 1. A outside gets no bonus against the counterattack: 4. cityWallsProtectsRecipientAcrossWallCoM2 is the same card in CoM2.',
    cityWalls: 'intact',
    version: V_WARLORD,
    a: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20 },
    b: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20, cityPosition: 'wall' },
    expected: { dmgToA: 4.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  sacredAncientInCityWarlord: {
    summary: 'A Sacred Ancient fights in a city.',
    desc: 'Warlord Sacred Ancient (type 270) as defender in a city, both units on inner squares. In the combat `UnitCalc.CAS`\'s block after `UnitCalc.CAS!ENDOFTACTICIANEFFECT!` gives it calculated Sailing, without Flight or Wind Mastery; the Sailing-and-city deviation reads only the Sailing its card states (CLAUDE.md, *Deliberate deviations*), so the matchup is not refused. 4 hits at 100% against its Defense 9 at 30% a block: 4·0.7^9 + 3·9·0.3·0.7^8 + 2·36·0.3²·0.7^7 + 84·0.3³·0.7^6 = 1.429. Its counterattack, melee 10 at 30% + its To hit 10 against Defense 0: 10·0.4 = 4.0.',
    cityWalls: 'intact',
    version: V_WARLORD,
    a: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20, cityPosition: 'inner' },
    bUnitName: 'Sacred Ancient',
    b: { cityPosition: 'inner' },
    expected: { dmgToA: 4.000, sdDmgToA: 1.549, dmgToB: 1.429, sdDmgToB: 1.157 },
  },
  cityWallsDamagedWarlord: {
    desc: 'Warlord damaged City walls: every segment is in state 2 (CLAUDE.md, *Rulings*: damaged city walls), so B on a wall square gets `MODDING.INI`\'s `CityWallBrokenDefBonus` 1 instead of 3 ($005B284E): 4 hits at 100% against 1 block at 100% deal 3.',
    cityWalls: 'damaged',
    version: V_WARLORD,
    a: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20 },
    b: { atk:0, def:0, toBlkMod:70, hp:20, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  buriedIntactWallRefusedWarlord: {
    desc: 'Warlord Buried on a defender standing on a wall square under intact City walls is refused: the Cracks Call that buried the unit would have broken the segment under it (`destroywall` where `MODDING.INI`\'s `CracksCallDestroyWall` is 1, $005CB724, $005CB738), which the card states by City walls Damaged (CLAUDE.md, *Rulings*: a Warlord Buried control on a unit whose City position is Wall). The High Men Engineers keep the intact segment\'s `CityWallDefBonus` 3 ($005B283E) and their damage stays regular: 1.005 to A and 2.363 to B (with the walls damaged, buriedDamagedWallWarlord: 5.573 to B). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated), records included.',
    cityWalls: 'intact',
    version: V_WARLORD,
    aUnitName: 'Barbarian Spearmen',
    bUnitName: 'High Men Engineers',
    b: { cityPosition: 'wall', abilities: { buried: true } },
    expected: { dmgToA: 1.005, sdDmgToA: 0.878, dmgToB: 2.363, sdDmgToB: 1.313 },
  },
  buriedDamagedWallWarlord: {
    desc: 'Warlord Buried on a defender standing on a wall square under damaged City walls: the segment under it is already damaged, so `destroywall` stores nothing ($005BB7E2), and Cracks Call buries the High Men Engineers (`SpellCracksCall.CAS~"SETCOMBATENCHANTMENTFLAG(U,EncBuried,ABase,1);"`): -10% To Defend (`UnitCalc.CAS~": additional effect of Buried :"`) and all their damage irrecoverable ($005B4271), behind the damaged segment\'s `CityWallBrokenDefBonus` 1 ($005B284E): 0.844 to A and 5.573 to B, whose damage the attack instrument\'s records find all irrecoverable (buriedIntactWallRefusedWarlord is the same card under intact walls). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated), records included.',
    cityWalls: 'damaged',
    version: V_WARLORD,
    aUnitName: 'Barbarian Spearmen',
    bUnitName: 'High Men Engineers',
    b: { cityPosition: 'wall', abilities: { buried: true } },
    expected: { dmgToA: 0.844, sdDmgToA: 0.815, dmgToB: 5.573, sdDmgToB: 1.699, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 5.684, sdIrrDmgToB: 1.904 },
  },
  buriedTransportNotInCombatWarlord: {
    summary: 'A transport that takes no part in a land combat cannot be buried, and the matchup has no defender.',
    desc: 'Warlord Buried on a custom defender with Transport on a land combat tile: `InitIncombatStatus` leaves a transport that neither flies nor is a Non-Corporeal ship out of the combat ($0059496E, $0059497A), so the square the Cracks Call targets holds no unit to bury, and the control is refused (CLAUDE.md, *Rulings*: the Warlord Buried control; run_combat_request, native/caster/requests.c). With no unit standing on the defender\'s side the combat ends at `CheckCombatEnd`: zero damage to both sides. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree, the game ending the combat at the same test.',
    version: V_WARLORD,
    a: { atk:5, hp:10 },
    b: { def:0, hp:10, abilities: { transport: true, buried: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  buriedNoDefenseRefusedWarlord: {
    desc: 'Warlord Buried is refused on a unit of defense below 1: the other side\'s Black Prayer leaves the High Men Engineers defense 0, and `SpellCracksCall.CAS` buries only where `RANDOMA`, `RND(101)`, 0..100 (F929.evidence.md), falls below four times the unit\'s calculated defense (`SpellCracksCall.CAS~"BURIED=(4*(GETSTAT(U,SDEFENSE,ACURR)));"`, `SpellCracksCall.CAS~"IF (RANDOMA<BURIED) THEN"`), which no face does. Their damage stays regular: 7.654 to B, none to A (buriedDefenseOneIrrecoverableWarlord is the same card without Black Prayer). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated), records included.',
    version: V_WARLORD,
    aUnitName: 'Barbarian Spearmen',
    bUnitName: 'High Men Engineers',
    b: { abilities: { blackPrayer: true, buried: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.654, sdDmgToB: 0.833, regDmgToB: 9.596, sdRegDmgToB: 2.397 },
  },
  buriedDefenseOneIrrecoverableWarlord: {
    summary: 'Damage to a buried unit is irrecoverable.',
    desc: 'Warlord Buried on the High Men Engineers, defense 1: four times it, 4, is above `RANDOMA`\'s face 0, so `SpellCracksCall.CAS` buries them (`SpellCracksCall.CAS~"IF (RANDOMA<BURIED) THEN"`): -10% To Defend (`UnitCalc.CAS~": additional effect of Buried :"`), and `Dealdamage` moves all damage a buried unit takes to irrecoverable ($005B4271): 0.772 to A and 6.723 to B, whose damage the attack instrument\'s records find all irrecoverable (buriedNoDefenseRefusedWarlord is the same card at defense 0). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated), records included.',
    version: V_WARLORD,
    aUnitName: 'Barbarian Spearmen',
    bUnitName: 'High Men Engineers',
    b: { abilities: { buried: true } },
    expected: { dmgToA: 0.772, sdDmgToA: 0.785, dmgToB: 6.723, sdDmgToB: 1.464, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 7.243, sdIrrDmgToB: 2.129 },
  },
  lordProtectorOverlandDefenderWarlord: {
    desc: 'Warlord Guardian\'s Lord Protector bonus needs the unit\'s owner to be other than `OVERLANDACTIVEPLAYER`, the strategic attacker (`UnitCalcPre.CAS~"IF (Retort(W,Guardian)=0) THEN { GOTO"` onward; CLAUDE.md, *Rulings*: the combat is fought in the strategic attacker\'s overland turn). The Overland defender control makes card A\'s side the strategic defender, so A\'s Barbarian unit, of its wizard\'s home race and with no city, gains +10 To Hit: melee 1 at 40% deals 0.400. lordProtectorStrategicAttackerWarlord is the same card with A\'s side the strategic attacker.',
    version: V_WARLORD,
    strategicDefender: 'a',
    a: { atk:1, hp:10, identity: { baseRace: 'Barbarian' },
      abilities: { guardian: true, lordProtector: true, homeRace: '0' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  lordProtectorCityOfHomeRaceWarlord: {
    desc: "Warlord Guardian's Lord Protector bonus in a city needs the city to be of another race than the owner's home race (`UnitCalcPre.CAS!NOTSPECIALIST!` block: `CITYRACE(C) <> HOMERACE(W)`). Card A's side is the strategic defender, in its city (Dishearten Prophecy states it, and changes only resistance), whose City race is its home race: A's Barbarian unit gains only the compiled Guardian retort's +10 To Hit for the defender of a city ($005A49E1), melee 1 at 40% deals 0.400. lordProtectorCityOfAnotherRaceWarlord is the same card with the city of another race.",
    version: V_WARLORD,
    strategicDefender: 'a',
    disheartenProphecy: true,
    cityRace: 'home',
    a: { atk:1, hp:10, identity: { baseRace: 'Barbarian' },
      abilities: { guardian: true, lordProtector: true, homeRace: '0' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  lordProtectorCityOfAnotherRaceWarlord: {
    desc: "Warlord Guardian's Lord Protector bonus in a city of another race than the owner's home race, for a unit of that home race (`UnitCalcPre.CAS!NOTSPECIALIST!` block): card A's side is the strategic defender, in its city (Dishearten Prophecy states it, and changes only resistance), so A's Barbarian unit gains +10 To Hit beside the compiled Guardian retort's +10 for the defender of a city ($005A49E1): melee 1 at 50% deals 0.500. lordProtectorCityOfHomeRaceWarlord is the same card with the city of the home race.",
    version: V_WARLORD,
    strategicDefender: 'a',
    disheartenProphecy: true,
    cityRace: 'other',
    a: { atk:1, hp:10, identity: { baseRace: 'Barbarian' },
      abilities: { guardian: true, lordProtector: true, homeRace: '0' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.500, sdDmgToB: 0.500 },
  },
  lordProtectorStrategicAttackerWarlord: {
    desc: 'Warlord Guardian\'s Lord Protector bonus is skipped for the strategic attacker\'s units, whose owner is `OVERLANDACTIVEPLAYER` (`UnitCalcPre.CAS~"IF (Retort(W,Guardian)=0) THEN { GOTO"` onward). With card B\'s side the strategic defender, A\'s melee 1 stays at 30%: 0.300. lordProtectorOverlandDefenderWarlord is the same card with A\'s side the strategic defender.',
    version: V_WARLORD,
    a: { atk:1, hp:10, identity: { baseRace: 'Barbarian' },
      abilities: { guardian: true, lordProtector: true, homeRace: '0' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },

  // --- The click (Warlord: the shared Caster routines, the closing RecalculateUnits running UnitCalcPre.CAS and UnitCalc.CAS) ---
  wallOfFireRosterSpillWarlord: {
    desc: 'Warlord Wall of Fire strikes as one attack: spells.ini [87] states no `Area`, so `DamageSpell` makes one attack of strength 12 that spills past the front figure, a fresh DefenseRoll off each spill (`Spells.DamageSpells.pas`, $005C1750..$005C188C), instead of one capped attack per figure. The Orc Swordsmen cross onto the Orc Spearmen\'s wall square: 3.938 to A, then the melee and counterattack, 2.326 to B. The attack instrument (tools/caster_attack_compare.js --version com2_warlord_1.5.12.9) agrees (sampled).',
    version: V_WARLORD,
    aUnitName: 'Orc Swordsmen',
    bUnitName: 'Orc Spearmen',
    b: { cityPosition: 'wall' },
    wallOfFire: true,
    expected: { dmgToA: 3.938, sdDmgToA: 1.335, dmgToB: 2.326, sdDmgToB: 1.366, regDmgToA: 4.003, sdRegDmgToA: 1.466, regDmgToB: 2.326, sdRegDmgToB: 1.367 },
  },
  createUndeadRosterGhoulsWarlord: {
    desc: 'Warlord Create Undead routes the attack\'s whole damage to undeath as the compiled `ApplyAttack` does ($005B316A..$005B320C, Combat.ApplyAttack.pas); no Warlord script runs inside the attack, only at the closing `RecalculateUnits`. Ghouls against Orc Spearmen: 1.960 to A, 4.092 to B. The attack instrument (tools/caster_attack_compare.js --version com2_warlord_1.5.12.9) agrees (enumerated), records included.',
    version: V_WARLORD,
    aUnitName: 'Ghouls',
    bUnitName: 'Orc Spearmen',
    expected: { dmgToA: 1.960, sdDmgToA: 1.397, dmgToB: 4.092, sdDmgToB: 1.594, regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 4.101, sdUndDmgToB: 1.619 },
  },
  exorciseUndeadRosterAngelWarlord: {
    desc: 'Warlord Exorcise against an Undead unit: the compiled extra -3 on `EncUndead` ($005B2A85, Combat.ApplyAttack.pas), which no Warlord script overwrites. An Angel against Zombies: 1.871 to A, 9.424 to B. The attack instrument (tools/caster_attack_compare.js --version com2_warlord_1.5.12.9) agrees (sampled), records included.',
    version: V_WARLORD,
    aUnitName: 'Angel',
    bUnitName: 'Zombies',
    expected: { dmgToA: 1.871, sdDmgToA: 1.710, dmgToB: 9.424, sdDmgToB: 2.316, regDmgToA: 0.000, sdRegDmgToA: 0.000, undDmgToA: 1.871, sdUndDmgToA: 1.710, regDmgToB: 7.024, sdRegDmgToB: 1.981, irrDmgToB: 2.400, sdIrrDmgToB: 1.200 },
  },
  rangedDistanceNearRosterWarlord: {
    desc: 'A Warlord ranged click at distance 3 or less: Longbowmen against Orc Spearmen, no counterattack: 0 to A, 4.714 to B. The attack instrument (tools/caster_attack_compare.js --version com2_warlord_1.5.12.9) agrees (enumerated).',
    version: V_WARLORD,
    aUnitName: 'Longbowmen',
    bUnitName: 'Orc Spearmen',
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.714, sdDmgToB: 1.659, regDmgToB: 4.743, sdRegDmgToB: 1.729 },
  },
  obsolescenceXenoveterinaryArmorcladFantasticWarlord: {
    desc: 'Obsolescence Rearmament\'s pass (OverlandEndTurn.CAS!NOPNEUMA! to OverlandEndTurn.CAS!NOXENOVET!) gives a base-Fantastic unit whose owner has researched Xenoveterinary and Armorclad the Armorclad enchantment and +6 base Defense: melee 10 at 100% vs Defense 6 at 100% block, 4. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { identity: { baseFantastic: true, baseRace: 'Nature' }, def:0, toBlkMod:70, hp:20,
      abilities: { obsolescenceRearmament: true, xenoveterinary: true, armorcladReform: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  obsolescenceBeamWeaponsMechanicalWarlord: {
    desc: 'Obsolescence Rearmament\'s pass on a mechanical unit: Heat Power Engine gives it a Power Engine (before OverlandEndTurn.CAS!NOTENGINEADDED!), and Energy Beam Weapons then makes its ranged attack, which has ammunition, type 40 with half again its strength and Doom (OverlandEndTurn.CAS!NOANTIGRAVITY! to OverlandEndTurn.CAS!NOBEAMCANNON!): missile 4 becomes 6, and Doom deals `DoomDamagePercentage` 50% of it ($005B2E83..$005B2EAF), 3, whatever B\'s Defense 5. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { figs:1, modernAttacks: { ranged: { strength:4, type:'missile' } }, hitChance:70, hp:10,
      abilities: { customAttribute: 'mechanical', obsolescenceRearmament: true, heatPowerEngine: true,
        energyBeamWeapons: true } },
    b: { def:5, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
});
