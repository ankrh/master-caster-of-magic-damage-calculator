// Numeric presets. Protective enchantments (Endurance through Wraith Form), the weapon
// enchantments (Metal Fires, Flame Blade, Fiery Blade, Chaos Channels), Lucky, Large Shield,
// and Blur.
definePresets({
  gliderGuardianWindPresenceWarlord: {
    desc: 'CreateUnit.CAS gives native template 360 permanent Guardian Wind. Its compiled consumer and early UnitCalc.CAS permanent-source repair both grant Missile Immunity: three missile dice at 100% hit face 100 defense at the roster 20% block (Combat.ResolutionHelpers.pas Missile Immunity). E[max(3-Binomial(100,.2),0)] = 7.38171e-8, published as zero.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp:10 },
    bUnitName: 'Goblin Gliders',
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  otherTemplateNoGuardianWindWarlord: {
    desc: 'The Glider creation grant is native type 360 only. Great Drake (164) has no Guardian Wind. Its roster defense 11 and 30% block give E[max(3-Binomial(11,.3),0)] = 0.445504 against three certain missile hits.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp:10 },
    bUnitName: 'Great Drake',
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.446, sdDmgToB: 0.743 },
  },

  // Qualified elemental cast execution; authored means, generated spread snapshots.
  elementalCastmom131Resist: {
    summary: 'Resist Elements adds 3 defense against a Strength 10 Nature magical ranged attack.',
    desc: 'F272.3 qualified elemental cast: Resist, 3 eligible defense dice. Source: Reference docs/DOS reconstructed/F272.3-source.evidence.md. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(3,0.3),0)] = 2.161144. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'mom_1.31',
    a: { rtbType: 'magic_n', rtb: 10, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.153, sdDmgToB: 1.542 },
  },
  elementalCastmom131Armor: {
    summary: 'Elemental Armor adds 10 defense against a Strength 10 Nature magical ranged attack.',
    desc: 'F272.3 qualified elemental cast: Armor, 10 eligible defense dice. Source: Reference docs/DOS reconstructed/F272.3-source.evidence.md. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(10,0.3),0)] = 0.803354. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'mom_1.31',
    a: { rtbType: 'magic_n', rtb: 10, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.802, sdDmgToB: 1.205 },
  },
  elementalCastmom131Both: {
    summary: 'Resist Elements and Elemental Armor together give only Elemental Armor\'s +10 defense.',
    desc: 'F272.3 qualified elemental cast: Both, 10 eligible defense dice. Source: Reference docs/DOS reconstructed/F272.3-source.evidence.md. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(10,0.3),0)] = 0.803354. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'mom_1.31',
    a: { rtbType: 'magic_n', rtb: 10, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true, elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.802, sdDmgToB: 1.205 },
  },
  elementalCastcp160Resist: {
    desc: 'CP 1.60 Resist Elements, cast overland (F272.3-source.evidence.md), adds 3 defense against a Nature attack (Battle_Unit_Defense_Special, 160:0x9A766). Ten Nature magical ranged dice at 30% against three defense dice at 30% (faces 8 to 10 of Random(10), 153/512): 2.153. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: 'mom_cp_1.60.00',
    a: { rtbType: 'magic_n', rtb: 10, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 2.153, sdDmgToB: 1.542 },
  },
  elementalCastcp160Armor: {
    desc: 'CP 1.60 Elemental Armor, cast overland (F272.3-source.evidence.md), adds 10 defense against a Nature attack (Battle_Unit_Defense_Special, 160:0x9A750). Ten Nature magical ranged dice at 30% against ten defense dice at 30% (faces 8 to 10 of Random(10), 153/512): 0.802. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: 'mom_cp_1.60.00',
    a: { rtbType: 'magic_n', rtb: 10, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.802, sdDmgToB: 1.205 },
  },
  elementalCastcp160Both: {
    desc: 'CP 1.60 Resist Elements and Elemental Armor, both cast overland (F272.3-source.evidence.md): Battle_Unit_Defense_Special adds Elemental Armor\'s 10 and skips Resist Elements (160:0x9A750, jmp at 160:0x9A753), so the result is elementalCastcp160Armor\'s 0.802. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: 'mom_cp_1.60.00',
    a: { rtbType: 'magic_n', rtb: 10, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true, elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.802, sdDmgToB: 1.205 },
  },
  elementalCastcom1Resist: {
    desc: 'F272.3 qualified Resist cast on Boars (source roster defense 5, HP 5). Eligible defense 9; four attack dice cannot cross the first figure HP. Source: Reference docs/DOS reconstructed/F272.3-source.evidence.md. Independent E[max(Binomial(4,0.3)-Binomial(9,0.3),0)] = 0.143582.',
    version: 'com_6.08',
    bUnitName: 'Boars',
    a: { rtbType: 'magic_n', rtb: 4, hp: 30 },
    b: { abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.144, sdDmgToB: 0.449 },
  },
  elementalCastcom1Armor: {
    desc: 'F272.3 qualified Armor cast on Boars (source roster defense 5, HP 5). Eligible defense 17; four attack dice cannot cross the first figure HP. Source: Reference docs/DOS reconstructed/F272.3-source.evidence.md. Independent E[max(Binomial(4,0.3)-Binomial(17,0.3),0)] = 0.016594.',
    version: 'com_6.08',
    bUnitName: 'Boars',
    a: { rtbType: 'magic_n', rtb: 4, hp: 30 },
    b: { abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.017, sdDmgToB: 0.152 },
  },
  elementalCastcom1Both: {
    desc: 'F272.3 qualified Both cast on Boars (source roster defense 5, HP 5). Eligible defense 21; four attack dice cannot cross the first figure HP. Source: Reference docs/DOS reconstructed/F272.3-source.evidence.md. Independent E[max(Binomial(4,0.3)-Binomial(21,0.3),0)] = 0.005334.',
    version: 'com_6.08',
    bUnitName: 'Boars',
    a: { rtbType: 'magic_n', rtb: 4, hp: 30 },
    b: { abilities: { resistElements: true, elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.005, sdDmgToB: 0.085 },
  },
  elementalCastcom2Resist: {
    desc: 'F272.3 qualified elemental cast: Resist, 4 eligible defense dice. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(4,0.3),0)] = 1.910770. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'com2_1.05.11',
    a: { modernAttacks: { ranged: { strength: 10, type: 'magic' } }, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.911, sdDmgToB: 1.536 },
  },
  elementalCastcom2Armor: {
    desc: 'F272.3 qualified elemental cast: Armor, 12 eligible defense dice. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(12,0.3),0)] = 0.576814. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'com2_1.05.11',
    a: { modernAttacks: { ranged: { strength: 10, type: 'magic' } }, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.577, sdDmgToB: 1.050 },
  },
  elementalCastcom2Both: {
    desc: 'F272.3 qualified elemental cast: Both, 16 eligible defense dice. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(16,0.3),0)] = 0.282114. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'com2_1.05.11',
    a: { modernAttacks: { ranged: { strength: 10, type: 'magic' } }, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true, elementalArmor: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.282, sdDmgToB: 0.752 },
  },
  elementalCastwarlordResist: {
    desc: 'F272.3 qualified elemental cast: Resist, 4 eligible defense dice. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(4,0.3),0)] = 1.910770. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'com2_warlord_1.5.12.9',
    a: { modernAttacks: { ranged: { strength: 10, type: 'magic' } }, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.911, sdDmgToB: 1.536 },
  },
  elementalCastwarlordArmor: {
    desc: 'F272.3 qualified elemental cast: Armor, 12 eligible defense dice. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(12,0.3),0)] = 0.576814. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'com2_warlord_1.5.12.9',
    a: { modernAttacks: { ranged: { strength: 10, type: 'magic' } }, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.577, sdDmgToB: 1.050 },
  },
  elementalCastwarlordBoth: {
    desc: 'F272.3 qualified elemental cast: Both, 16 eligible defense dice. Independent arithmetic E[max(Binomial(10,0.3)-Binomial(16,0.3),0)] = 0.282114. Friendly Fantastic target bypasses the Holy Weapon kind gate.',
    version: 'com2_warlord_1.5.12.9',
    a: { modernAttacks: { ranged: { strength: 10, type: 'magic' } }, hp: 30 },
    b: { hp: 30, identity: { templateId: 50, baseRace: 'Nature', baseFantastic: true }, abilities: { resistElements: true, elementalArmor: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.282, sdDmgToB: 0.752 },
  },
  // --- Land Linking ---
  raiseDeadClearsLandLinkingCoM: {
    desc: "Land Linking (CoM 1) does not survive a return. Raise Dead clears the unit's persistent enchantments (com1:0xAB324..0xAB32A), and Land Linking cannot be cast in combat, so the request is refused (CLAUDE.md, *Rulings*, as F818 proposes the return Rulings). The raised unit is Fantastic of no realm (com1:0xAB2B8), so a surviving Land Linking would reach the block at com1:0x8F75C and give +2 melee, 3.000. Damage Taken 5 is the damage the return leaves one figure of 10 hits (com1:0xAB254..0xAB25E), so neither a heal nor further damage is applied, and the record keeps the 10 regular damage the unit died of (regDmgToA). Melee 1 at 100% against Defense 0 deals 1.000. The attack instrument (tools/attack_compare.js) agrees (enumerated).",
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, dmg:5, abilities: { landLinking: true, raiseDead: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000, regDmgToA: 10.000, sdRegDmgToA: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Keep, and the absence is the rule under test: no number moves, because the return clears Land Linking and an unraised unit is not Fantastic, so Land Linking is inert both with and without Raise Dead. What the fixture pins is that the raised unit does not get the +2 melee (3.000).',
      'a.ability.raiseDead':
        'Keep: without Raise Dead the unit is not Fantastic, and Land Linking gives it nothing (1.000).',
      'a.ability.landLinking':
        'Keep, and the absence is the rule under test: the return cleared Land Linking, so marking it moves nothing.',
    },
  },
  landLinkingFantasticMeleeCoM: {
    desc: 'Land Linking (CoM 1), the positive arm: the block at com1:0x8F75C gives a unit whose `bu->race >= RACE_FIRST_FANTASTIC` +2 melee, so a Fantastic Nature unit\'s melee 1 becomes 3, and 3 hits at 100% against Defense 0 deal 3.000. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Land Linking it deals 1.000.',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { landLinking: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  landLinkingAfterMysticSurgeRealmCoM: {
    desc: 'Land Linking (CoM 1) beside Mystic Surge. The block tests the running `bu->race` at com1:0x8F765, and Mystic Surge writes the unaligned-fantastic realm below it at com1:0x8F79E, so the cast\'s own rebuild leaves the unit without the +2 melee. The records at the click are those one more all-unit rebuild leaves (CLAUDE.md, *Rulings*), whose Land Link test sees the stored race: melee 1 + 2 = 3, and 3 certain hits against Defense 0 deal 3.000. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the further rebuild it deals 1.000.',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { landLinking: true, mysticSurge: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  landLinkingFantasticMeleeCoM2: {
    desc: 'Land Linking (CoM2): fantastic creature gets +2 melee. atk 1 to 3, 100% hit vs 0 def gives 3 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { landLinking: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  landLinkingFantasticBreathCoM2: {
    desc: 'Land Linking (CoM2): fantastic creature gets +2 breath and melee. fire breath 2 to 4, melee 1 to 3, for 7 damage',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:2, type:'fire' } }, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { landLinking: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  landLinkingFantasticDefenseCoM2: {
    desc: 'Land Linking (CoM2): fantastic creature gets +2 defense. 5 atk at 100% vs def 2 at 100% block gives 3 dmg. The card is also permanently Fantastic - its identity states `baseFantastic: true` - so it pins the admission: `spells.ini` [16] is SpellTypeGroup=1, not group 15, so a permanently Fantastic target is admitted. Under a group-15 refusal the cast would not land, def would stay 0 and this would be 5.000.',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { landLinking: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  landLinkingNormalNoBonusCoM2: {
    desc: 'Land Linking (CoM2): normal unit only gets Pathfinding, so combat stats are unchanged. atk 1 stays 1',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { landLinking: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that a normal unit is outside Land Linking\'s eligibility altogether, so the only feature the fixture adds cannot move the number.',
      'a.ability.landLinking':
        'Keep, and the absence is the rule under test: the record half of eligibility is the Fantastic identity and nothing else, so CoM 2 grants a normal unit no combat stat. landLinkingFantasticMeleeCoM2 is this card with `unitType: \'fantastic_nature\'` added and nothing else changed, and pins 3.000 against this 1.000. The Warlord rename is where a normal unit does gain something - the +1 Resistance written by the Nature Link block (ending at UnitCalcPre.CAS!NOTNATURELINK!) that natureLinkNormalResistanceWarlord pins - and that arm is deliberately absent in CoM 2.',
    },
  },
  landLinkingRangedCoM: {
    desc: 'Land Linking (CoM): fantastic creature does not get +2 ranged attack. missile 2 stays 2',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:2, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { landLinking: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the Land Linking package never reaches a ranged slot, so neither the enchantment nor the fantastic unitType that admits it can move a missile number.',
      'a.ability.landLinking':
        'Keep, and the absence is the rule under test: the block\'s attack-strength half is gated on a breath attack, so a Missile slot is outside it, and the melee half has no melee attack to take. Drop the breath test and missile 2 becomes 4 for 4.000. version-dead is expected: this fixture states an absence. CoM 1 does have positive Land Linking fixtures - landLinkingFantasticMeleeCoM and landLinkingAfterMysticSurgeRealmCoM, where the +2 melee lands for 3.000.',
    },
  },
  landLinkingRangedCoM2: {
    desc: 'Land Linking (CoM2): fantastic creature does not get +2 ranged attack. missile 2 stays 2',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { landLinking: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the Land Linking package never reaches a ranged slot, so neither the enchantment nor the fantastic unitType that admits it can move a missile number.',
      'a.ability.landLinking':
        'Keep, and the absence is the rule under test: the attack-strength half is gated on a breath attack, so the modern Ranged channel is outside it. Its two positive arms are landLinkingFantasticBreathCoM2, where the same +2 does reach a Fire Breath channel for 7.000, and landLinkingFantasticMeleeCoM2 for the melee half at 3.000; drop the breath test here and missile 2 becomes 4 for 4.000.',
    },
  },

  // --- Nature Link (Warlord rename of Land Linking) ---
  natureLinkBeforeSpiritLinkClearWarlord: {
    desc: 'Nature Link (Warlord): the region-c block tests `U.Fantastic`, and Spirit Link clears it only in the late hook (UnitCalc.CAS!NOTICEAGE!+3 "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }", region d), so a Mystic-Surged unit still gets the +2 melee there. atk 1 to 3 for 3 dmg',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { natureLink: true, mysticSurge: true, spiritLink: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.spiritLink':
        'Keep, and the absence is the rule under test: Spirit Link makes two writes to the same field - the early script hook asserting Fantastic (ending at UnitCalcPre.CAS!NOSPIRITLINK!) and the late script hook clearing it (UnitCalc.CAS!NOTICEAGE!+3 "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }") - and the claim is that the clear lands too late to take the +2 melee back. Ablating the enchantment removes both writes, so it can never show that; the position is what does. The late hook follows the compiled Land Linking block, and a clear ahead of it would clear the Fantastic Mystic Surge wrote before the block reads it, dropping this to 1.000. natureLinkSpiritLinkAssertsFantasticWarlord is this card without Mystic Surge, where the early-hook write is the only source of Fantastic and Spirit Link is the live half.',
    },
  },
  natureLinkSpiritLinkAssertsFantasticWarlord: {
    desc: 'Spirit Link on an otherwise non-fantastic unit: `SETSTAT(U,AFantastic,0,1)` at UnitCalcPre.CAS!NOSPIRITLINK!-11 "SETSTAT(U,AFantastic,0,1);" asserts Fantastic in region b, and the region-c Nature Link block reads that record, so the +2 melee applies. atk 1 to 3 for 3 dmg, against the 1 the same unit deals without Spirit Link. The clearing write at UnitCalc.CAS!NOTICEAGE!+3 "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }" is region d, past both blocks.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { natureLink: true, spiritLink: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  natureLinkFantasticMeleeWarlord: {
    desc: 'Nature Link (Warlord): fantastic creature still gets the Land Linking +2 melee. atk 1 to 3, 100% hit vs 0 def gives 3 dmg',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { natureLink: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  natureLinkNormalResistanceWarlord: {
    desc: 'Nature Link (Warlord): normal unit gains only +1 resistance (Land Linking gives normal units nothing). Death Gaze 0 vs res 5 to 6 drops P(die) from 0.5 to 0.4, so 10 HP yields 4.0 dmg',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { natureLink: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 4.899 },
  },

  // --- Endurance ---
  enduranceDefenseCoM: {
    desc: 'Endurance (CoM): defender gains +2 defense, so 5 atk at 100% hit vs 2 def blocks 0.6 on average → 4.4 dmg',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { endurance: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.400, sdDmgToB: 0.648 },
  },
  enduranceHpBonusCoM2: {
    desc: 'Endurance (CoM2): 2-figure unit gets floor(4/2)=2 HP per figure, so stoning kill deals 4 plus 1 physical → 5.0 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { stoningTouch: -7 } },
    b: { figs:2, def:0, res:0, hp:2, abilities: { endurance: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 4.000, sdIrrDmgToB: 0.000 },
  },
  enduranceHpMinimumCoM2: {
    desc: 'Endurance (CoM2): minimum +1 HP per figure still applies above 4 figures, so 9 figs at hp 1 become hp 2 and one stoning kill deals 2 plus 1 physical → 3.0 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { stoningTouch: -7 } },
    b: { figs:9, def:0, res:0, hp:1, abilities: { endurance: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 2.000, sdIrrDmgToB: 0.000 },
  },
  enduranceEffectCoM: {
    desc: 'Endurance (CoM): same 2-figure target keeps hp 2 but gains +2 defense, so damage is 2 from stoning plus 0.49 physical → 2.49',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 7, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { figs:2, def:0, res:0, hp:2, abilities: { endurance: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.490, sdDmgToB: 0.500, regDmgToB: 0.490, sdRegDmgToB: 0.500, irrDmgToB: 2.000, sdIrrDmgToB: 0.000 },
  },
  enduranceEffectCoM2: {
    desc: 'Endurance (CoM2): same 2-figure target gets hp 4 per figure and no defense bonus, so damage is 4 from stoning plus 1 physical → 5.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { stoningTouch: -7 } },
    b: { figs:2, def:0, res:0, hp:2, abilities: { endurance: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 4.000, sdIrrDmgToB: 0.000 },
  },

  // --- Malnourished ---

  // --- Mislead / Misfortune ---
  misleadMisfortuneNormalMeleeCoM2: {
    desc: 'Mislead/Misfortune (CoM2): affected normal unit loses 1 melee attack, so base 1 atk becomes 0 → 0 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { mislead: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  misleadMisfortuneNormalRangedCoM2: {
    desc: 'Mislead/Misfortune (CoM2): affected normal unit loses 1 ranged attack, so missile 2 becomes 1 → 1 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, abilities: { mislead: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  misleadMisfortuneNormalDefenseCoM2: {
    desc: 'Mislead/Misfortune (CoM2): affected normal defender loses 1 defense, so 2 atk 100% hit vs base def 1 drops to def 0 → 2 dmg',
    version: V_COM2,
    a: { atk:2, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:10, abilities: { mislead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  misleadMisfortuneNormalResistanceCoM2: {
    desc: 'Mislead/Misfortune (CoM2): affected normal defender loses 1 resistance, so Death Gaze vs res 5 becomes res 4 → 6 dmg',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { mislead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 4.899 },
  },
  misleadMisfortuneHeroAffectedCoM2: {
    desc: 'Mislead/Misfortune (CoM2): heroes count as normal-unit targets here, so atk 1 drops to 0 → 0 dmg',
    version: V_COM2,
    a: { identity: { isHero: true }, atk:1, hitChance:70, hp:10, abilities: { mislead: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.identity.isHero=true':
        'Keep, and the absence is the rule under test: the eligibility gate is the calculated Fantastic flag and nothing else, so a hero takes the same four penalties a normal unit does. misleadMisfortuneNormalMeleeCoM2 is this fixture with the unitType line removed and pins the same 0.000, which is the control; add a hero exemption to the gate and atk 1 survives for 1.000. Mislead is the live half.',
    },
  },
  misleadRefusedDeathImmuneCoM2: {
    desc: 'Base CoM2 Mislead [230] is group 16 with Death=True (spells.ini:3820), so the target tail\'s T6 and `CombatSpellEffect`\'s Death guard ($5C9CA5) refuse it on this card\'s calculated Death Immunity. No EncMisfortune is written and melee 1 survives: one certain hit, 1.000. misleadMisfortuneNormalMeleeCoM2 is this card without Death Immunity, at 0.000.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { mislead: true, deathImmunity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  misleadRefusedIllusionImmuneCoM2: {
    desc: 'Base CoM2 Mislead [230] is group 16 with Illusion=True (spells.ini:3821); group 16 is not the exempt group 4, so the tail\'s T8 and `CombatSpellEffect`\'s $5C9C43 refuse it on calculated Illusion Immunity. Melee 1 survives: 1.000. Admitted, it is 0.000.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { mislead: true, illusionImmunity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  misleadRefusedMagicImmuneCoM2: {
    desc: 'Base CoM2 Mislead [230] is group 16 with no NonMagic key (spells.ini:3805-3821), so the tail\'s T9 and `CombatSpellEffect`\'s $5C9D2D (which skips only group 14) refuse it on calculated Magic Immunity. Melee 1 survives: 1.000. Admitted, it is 0.000.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { mislead: true, magicImmunity: true, enchantment_magicImmunity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  liabilityCastAdmittedWarlord: {
    desc: 'Warlord Liability [230], the same group-16 Death/Illusion record as base CoM2\'s Mislead (spells.ini:4159-4175), admitted on a normal unit with no immunity: EncMisfortune lands and melee 1 drops to 0, so 0.000. The control for liabilityRefusedIllusionImmuneWarlord.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { liability: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  liabilityRefusedIllusionImmuneWarlord: {
    desc: 'Warlord Liability [230] is group 16 with Illusion=True (spells.ini:4175), so the tail\'s T8 and `CombatSpellEffect`\'s $5C9C43 refuse it on calculated Illusion Immunity. Melee 1 survives: 1.000. liabilityCastAdmittedWarlord is this card without the immunity, at 0.000.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { liability: true, illusionImmunity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },

  // --- Exaltation ---
  exaltationCustomFantasticAttackerCoM1: {
    desc: "CoM 1 Exaltation on a custom Fantastic card A: the healing target screen refuses only Fantastic of no realm, Zombies, Skeletons and the Undead mutation (com1:0x86376..0x863A0), so the cast lands on side A as on side B, whichever shipped row the card replaces. Battle_Unit_Heal's surplus arm gives the undamaged unit 8 bonus hit points (com1:0x82C1E, 0x82C21), so the defender's 15-point counter is not capped at the card's 10: 15.000, against 10.000 with the cast refused. The record oracle (tools/oracle_compare.js) and the attack instrument (tools/attack_compare.js) agree (enumerated).",
    version: V_COM,
    a: { identity: { baseFantastic: true, baseRace: 'Life' }, figs:1, atk:1, def:0, toHitMod:70, hp:10, abilities: { exaltation: true } },
    b: { figs:1, atk:15, def:0, toHitMod:70, hp:50 },
    expected: { dmgToA: 15.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  exaltationBonusHpCoM2: {
    desc: "CoM2 Exaltation [148] on card A's own unit, a combat cast in its side's half-turn: `CombatSpellEffect`'s arm heals `ExaltationHealedamount` 8 with `Combatheal(u, 8, True, False)` ($005CA5C4..$005CA5FA). The combat requests are cast before the card's Damage Taken (CLAUDE.md, *Rulings*), so the unit is undamaged and the overheal arm banks 8 div 1 living figure = 8 bonus HP ($005B1431, $005B1522), none of it healing the card's 5. A holds 10 + 8 - 5 = 13 HP, so B's certain 20-point counter deals 13.000; without the cast, 5.000. The record oracle (tools/caster_oracle.py) agrees on the cast's `bonushp` store, and the attack instrument (tools/caster_attack_compare.js) on the click (enumerated), records included.",
    version: V_COM2,
    a: { figs:1, atk:1, hitChance:70, def:0, hp:10, dmg:5, abilities: { exaltation: true } },
    b: { atk:20, hitChance:70, def:0, hp:50 },
    expected: { dmgToA: 13.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000, regDmgToA: 25.000, sdRegDmgToA: 0.000 },
  },
  exaltationAmplifierCoM2: {
    desc: "CoM2 Exaltation beside the `UNITS.INI` `Amplifier` key on the target itself: `AmplifiedHeal` is true for a living, in-combat Amplifier of the target's owner, the target included ($005BED98..$005BEEC9), so the amount is 8 + 1 = 9 ($005CA5E1) and A holds 10 + 9 - 5 = 14 HP: B's certain 20-point counter deals 14.000, against 13.000 in exaltationBonusHpCoM2. The record oracle (tools/caster_oracle.py) agrees on the cast's `bonushp` store, and the attack instrument (tools/caster_attack_compare.js) on the click (enumerated), records included.",
    version: V_COM2,
    a: { figs:1, atk:1, hitChance:70, def:0, hp:10, dmg:5, abilities: { exaltation: true, amplifier: true } },
    b: { atk:20, hitChance:70, def:0, hp:50 },
    expected: { dmgToA: 14.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000, regDmgToA: 25.000, sdRegDmgToA: 0.000 },
  },
  exaltationFiguresCoM2: {
    desc: "CoM2 Exaltation on four figures of 2 HP: the overheal arm banks the amount divided among the living figures, 8 div 4 = 2 bonus HP each ($005B1431..$005B1434, $005B1522), so A holds 4 x (2 + 2) = 16 HP and B's certain 20-point counter deals 16.000; without the cast, 8.000. The record oracle (tools/caster_oracle.py) agrees on the cast's `bonushp` store, and the attack instrument (tools/caster_attack_compare.js) on the click (enumerated), records included.",
    version: V_COM2,
    a: { figs:4, atk:1, hitChance:70, def:0, hp:2, abilities: { exaltation: true } },
    b: { atk:20, hitChance:70, def:0, hp:50 },
    expected: { dmgToA: 16.000, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000, regDmgToA: 20.000, sdRegDmgToA: 0.000 },
  },
  // --- Mystic Surge ---
  mysticSurgeDefenseBonusCoM1: {
    desc: 'CoM 1 Mystic Surge through its cast route: the opaque random-grant helper is not sampled, then the fixed battle high-word 0x0020 is stored and the bounded continuation reaches the +2 Defense consumer. Five certain hits against two 30% defense dice deal 4.4 damage.',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { mysticSurge: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.400, sdDmgToB: 0.648 },
  },
  mysticSurgeThenSurvivalInstinctCoM1: {
    desc: 'CoM 1 Mystic Surge beside Survival Instinct. Mystic Surge stores the unaligned-fantastic race late in the rebuild (com1:0x8F79E), after Survival Instinct\'s race test (com1:0x8F27F), so the cast\'s own rebuild leaves the unit without the Survival Instinct package. The records at the click are those one more all-unit rebuild leaves (CLAUDE.md, *Rulings*), whose race test sees the stored race: Defense 0 + 2 (Mystic Surge) + 1 (Survival Instinct) = 3. Five certain hits against three 30% defense dice deal 4.1. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the further rebuild the Defense is 2, for 4.4 (mysticSurgeDefenseBonusCoM1).',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { mysticSurge: true, survivalInstinct: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.100, sdDmgToB: 0.794 },
  },
  mysticSurgeDefenseBonusCoM2: {
    desc: 'Mystic Surge (CoM2): surged defender gets +2 defense. 5 atk 100% hit vs 2 def at 30% block → 4.4 dmg',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, hp:10, abilities: { mysticSurge: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.400, sdDmgToB: 0.648 },
  },
  mysticSurgeDefenseBonusWarlord: {
    desc: 'Warlord Mystic Surge through its cast: the [94] group-1 store writes EncMysticSurge = 32 into BaseUnits[].CombatEnchantmentFlags, the draw loop writes nothing (the named deviation), the Transmute tail finds no Adamant/Orihalcon pair, and the recalculation Mystic Surge block gives +2 Defense (Units.RecalculateUnits.pas, $005A016D). Five certain hits against two 30% defense dice deal 4.4 damage; without the block, 5.000 at sd 0.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, hp:10, abilities: { mysticSurge: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.400, sdDmgToB: 0.648 },
  },
  mysticSurgeBesideChaosChannelsDefenseWarlord: {
    desc: 'Warlord Mystic Surge beside a Chaos Channels Defense outcome, through the cast path. The overland [93] request comes first in the assumed cast order and writes EncCCArmor; Mystic Surge then stores EncMysticSurge, and the Doom Mastery completion in its script tail (`SpellMysticSurge.CAS~",GEDoomMastery)>0)"`) is false under the CLAUDE.md Doom Mastery ruling, so no other outcome is added. Defense 0 + 3 (Chaos Channels) + 2 (Mystic Surge) = 5: five certain hits against five 30% defense dice deal 3.5. Either write alone gives 4.4 (mysticSurgeDefenseBonusWarlord) or 4.1.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, hp:10, abilities: { mysticSurge: true, ccDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.500, sdDmgToB: 1.025 },
  },
  mysticSurgeRefusesShatterOnAttackerCoM2: {
    desc: "Order case, card A. Mystic Surge on card A is card A's side's own cast, made in its half-turn before card B's side's; Shatter on card A is card B's side's, cast in that later half-turn (CLAUDE.md, Rulings: in CoM2 the half-turns are made by `CombatEndTurn`). Mystic Surge's recalculation makes the unit Fantastic ($005A0420), and base CoM2 Shatter [88], SpellTypeGroup=16, reads the calculated Fantastic in its normal-unit term (F264.1, $0053DD20), so the curse is refused. Mystic Surge's To Hit carries all 5 dice at 100% against defense 0: 5.000 at sd 0. Shatter landing would cap melee 5 at 1, 1.000.",
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, abilities: { mysticSurge: true, shatter: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  mysticSurgeRefusesShatterOnDefenderCoM2: {
    desc: "Order case, card B. Mystic Surge on card B is card B's side's cast, made before the `CombatEndTurn` that starts card A's side's half-turn; Shatter on card B is card A's side's, cast in that half-turn after it (CLAUDE.md, Rulings). Mystic Surge's recalculation makes the unit Fantastic ($005A0420), and base CoM2 Shatter [88], SpellTypeGroup=16, reads the calculated Fantastic in its normal-unit term (F264.1, $0053DD20), so the curse is refused. Card A's melee click of attack 0 deals nothing, and card B's counterattack lands all 5 dice at 100% against defense 0: 5.000 at sd 0. Shatter landing would cap the counterattack at 1.",
    version: V_COM2,
    a: { atk:0, def:0, hp:10 },
    b: { atk:5, hitChance:70, def:0, hp:10, abilities: { mysticSurge: true, shatter: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  mysticSurgeResistPenaltyCoM2: {
    desc: 'Mystic Surge (CoM2): surged unit loses 2 resistance. Death Gaze vs 2-figure res 5 stack becomes res 3 → pFail=0.7 per figure → 14.0 dmg',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { figs:2, res:5, hp:10, abilities: { mysticSurge: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 14.000, sdDmgToB: 6.481 },
  },
  mysticSurgeFantasticAndToDefendCoM2: {
    desc: 'Mystic Surge (CoM2): directly grants EncMagic and makes the attacker unaligned Fantastic; Weapon Immunity is bypassed, and its -10% To Defend gives 5 atk vs 1 def at 20% block → 4.8 dmg',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, abilities: { mysticSurge: true } },
    b: { def:1, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.800, sdDmgToB: 0.400 },
  },

  // --- Supernatural ---
  supernaturalFloorBelowDefense80CoM2: {
    desc: 'Supernatural (CoM2) raises a blocked attack to its floor while the effective defense is below 80: `ApplyAttack` sets `dam2 := supernaturaldam` when `aflags.supernatural`, `def < 80` and `dam2 < supernaturaldam` ($005B308E, Combat.ApplyAttack.pas), the floor being Round((hits − SupernaturalStarts) × SupernaturalRatio / 100) with MODDING.INI\'s 0 and 34 ($005B2ED9..$005B2F1E). Fire breath 6 at 100% against Defense 6 at 100% To Block is blocked whole, and the floor is Round(6 × 0.34) = 2: 2.000. Without Supernatural, 0. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_COM2,
    a: { atk:0, modernAttacks: { fireBreath: { strength:6, type:'fire' } }, hitChance:70, hp:10, abilities: { supernatural: true } },
    b: { def:6, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  supernaturalFloorWithheldAtDefense100CoM2: {
    desc: 'Supernatural (CoM2) withholds its floor at an effective defense of 80 or more: Fire Immunity sets `EffectiveDefense` to 100 against a fire attack ($00596769..$00596777, Combat.ResolutionHelpers.pas), which fails `ApplyAttack`\'s `def < 80` ($005B308E). Fire breath 6 at 100% against Defense 1 at 100% To Block under Fire Immunity is blocked whole and stays at 0: 0.000. Without the gate the floor would give Round(6 × 0.34) = 2. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_COM2,
    a: { atk:0, modernAttacks: { fireBreath: { strength:6, type:'fire' } }, hitChance:70, hp:10, abilities: { supernatural: true } },
    b: { def:1, toBlkMod:70, hp:10, abilities: { fireImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.supernatural':
        'Keep, and the absence is the rule under test: the effective defense of 100 closes the floor, so ablating Supernatural leaves the same 0. supernaturalFloorBelowDefense80CoM2 is the open gate; Fire Immunity is the live half here (5 without it).',
    },
  },

  // --- Resistance to All ---
  resistanceToAllBasic: {
    version: 'mom_1.31',
    summary: 'Resistance to All raises the defender\'s resistance by 2 against Poison Touch.',
    desc: 'Resistance to All: melee 1 (100% hit vs 0 def) + Poison 4 vs base res 5 + RTA 2 → effective res 7, pFail 30% → 1 + 1.2 = 2.2',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: true } } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.195, sdDmgToB: 0.915 },
  },
  resistanceToAllCap: {
    version: 'mom_1.31',
    summary: 'Resistance to All lifts resistance to 10, so Poison Touch never lands; only melee hurts.',
    desc: 'Resistance to All caps immunity: melee 1 (100% hit vs 0 def) + Poison 4 vs res 8 + RTA 2 → effective res 10, pFail 0% → the melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:8, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: true } } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  holyBonusPlusResistanceToAll: {
    version: 'mom_1.31',
    summary: 'Holy Bonus and Resistance to All stack: +1 defense, +2 resistance against Poison Touch.',
    desc: 'HB + RTA stacking: melee 1 (100% hit) vs def 0 + HB 1 at 30% block → 0.7; Poison 4 vs res 4 + HB 1 + RTA 1 → effective res 6, pFail 40% → 1.6; total 2.3',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:4, hp:10, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: true } } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.295, sdDmgToB: 1.081 },
  },

  // --- Resist Magic ---
  resistMagicBlocks: {
    version: 'mom_1.31',
    summary: 'Resist Magic\'s +5 resistance makes a Stoning Touch attack much less likely to petrify.',
    desc: 'Resist Magic +5 res vs stoning: melee 1 (100% hit vs 0 def) + stoningTouch -3 vs res 5+5=10 → effectiveRes 7, pFail 30% → 0.3 × 10 + 0.7 × 1 = 3.7. Without RM pFail=80% → 8.2.',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { resistMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.689, sdDmgToB: 4.120, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 2.988, sdIrrDmgToB: 4.577 },
  },
  resistMagicNotPoison: {
    version: 'mom_1.31',
    summary: 'Resist Magic does not help against Poison Touch.',
    desc: 'Resist Magic does not apply to poison: melee 1 (100% hit vs 0 def) + poison 4 vs res 5 → pFail 50% → 1 + 2.0 = 3.0 (1.0 if RM applied).',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { resistMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.992, sdDmgToB: 1.000 },
    vacuity: {
      'b.ability.resistMagic':
        'Keep, and the absence is the rule under test: `Combat_Effective_Resistance` adds the +5 only for a realm of Nature or above (131:0x9913B..0x99143), and `BU_ProcessAttack` (native/shared_routines.c, native/attack_calls.c) reads Poison\'s resistance with no realm, `sbr_NONE` (131:0x9A30F..0x9A315). Drop that realm test and res 5 + 5 = 10 puts Poison 4 out of reach for the melee 1 alone. resistMagicBlocks is the same defender against a realm-carrying Stoning Touch and pins 3.689, so the write itself is live in this version. Poison is the live half here.',
    },
  },

  // The modern half of `enchantment:resistMagic`: the three rows above are MoM 1.31's, and these
  // carry the modern `+5` and the modern cast. Each build gets its own row because each ships its own `spells.ini` [41], and the
  // handler re-asserts that row before admitting.
  resistMagicBlocksCoM2: {
    desc: 'Resist Magic through a cast on CoM 2, reaching the +5 at Combat.ResolutionHelpers.pas:128 ($00595C9D..$00595CD8) through the EncResistMagic carrier rather than a card flag: res 5+5=10, stoningTouch -3 → effectiveRes 7, so the d10 fails on 8-10, 30% → the single 10 hp figure is stoned, E=3.000, sd=sqrt(100*0.3*0.7)=4.583. Melee is 1 die at 100% against 1 block die at 100%, so it contributes nothing. Refuse the cast and res stays 5, effectiveRes 2, 80% → 8.000. resistMagicBlocks is the same claim on MoM 1.31.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { stoningTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { resistMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 4.583, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 3.000, sdIrrDmgToB: 4.583 },
  },
  resistMagicBlocksWarlord: {
    desc: 'The same claim on Warlord, which is a separate rule set and not a flavour of CoM 2: its own spells.ini [41] is SpellTypeGroup=1 / CastingLocation=2 / EnchantmentID=23, the same in every field the admission reads (the records do differ elsewhere - ResearchCost 280 against 320 in the base file), and its MODDING.INI states the same +5 — so the number is the same 3.000/4.583 and this row is what says so rather than an assumption that it must be. Refuse the cast and it is 8.000.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { stoningTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { resistMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 4.583, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 3.000, sdIrrDmgToB: 4.583 },
  },
  // [41]'s own `ValidUnitSpellTarget` arm (F368 C13, $0053E12E). A calculated Magic
  // Immunity stops every realm resistance roll, so on its own it hides the +5 either way; only
  // Warlord's Hierophany, which clears the calculated byte later and leaves the permanent one,
  // lets a number see whether the cast was admitted.
  resistMagicRefusedByInnateMagicImmunityWarlord: {
    desc: 'Resist Magic [41] on an innately Magic-Immune defender, then Hierophany. The arm refuses Resist Magic on the permanent BaseUnits Magic Immunity byte (SPTAlreadyHasMaxResistance, F368 C13), and Hierophany, a later debuff request, clears only the calculated byte (its `UnitCalc.CAS` block), so Stoning Touch reaches the unit at res 5: effectiveRes 2, fails 80%. Defense 1 blocks the one melee die at 100%, so the total is the stoning alone: 0.8 * 10 = 8.000, sd 4.000. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { stoningTouch: -3 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { resistMagic: true, hierophany: true, magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 8.000, sdIrrDmgToB: 4.000 },
  },
  resistMagicNotPoisonCoM2: {
    desc: 'The realm gate on the modern consumer, which is a different step from the DOS one that resistMagicNotPoison pins: `if (realm <> 0) and Units[i].EnchantmentFlags[EncResistMagic]` (Combat.ResolutionHelpers.pas:128) refuses the realm-less Poison roll, so the +5 never lands. Poison reads the realm-less resistance 5, and its save adds `PoisonSavePenalty` -1 (`ApplyAttack`\'s roll at $005B2E53; native/caster/apply_attack.c), threshold 4 → each of the 4 poison rolls fails 60% → Binomial(4,0.6): E=2.400, sd=sqrt(4*0.6*0.4)=0.980. This is 2.400 rather than the MoM value 2.000 because of that -1, not because of anything Resist Magic does. Drop the realm term and res 5+5=10 → threshold 9 → 10% → 0.400.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 4 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { resistMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.400, sdDmgToB: 0.980 },
    vacuity: {
      'b.ability.resistMagic':
        'Keep, and the absence is the rule under test: the modern +5 is gated on a nonzero realm (`GetEffectiveResistance`, $00595C9D..$00595CD8; native/caster/apply_attack.c), and Poison is the realm-less roll. Drop that term and res 5+5=10 puts the four Poison rolls at 10% for 0.400 against this 2.400. resistMagicBlocksCoM2 is the same defender against a realm-carrying Stoning Touch on the same build and pins 3.000, so the carrier write itself is live here. Poison is the live half in this row.',
    },
  },

  // --- Stone Skin / Iron Skin ---
  stoneSkinDef: {
    version: 'mom_1.31',
    summary: 'Stone Skin gives the defender +1 defense against melee.',
    desc: 'Stone Skin: +1 Def. 1 atk 100% hit vs def 0 + Stone Skin → def 1, 30% block → E[dmg]=0.7',
    a: { atk:1, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { stoneSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.701, sdDmgToB: 0.458 },
  },
  ironSkinDef: {
    version: 'mom_1.31',
    summary: 'Iron Skin gives the defender +5 defense against melee.',
    desc: 'Iron Skin: +5 Def. 5 atk 100% hit vs def 0 + Iron Skin → def 5, E[blocks]=1.5 → E[dmg]=3.5',
    a: { atk:5, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { ironSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.506, sdDmgToB: 1.024 },
  },
  ironSkinDefCoM2: {
    desc: 'Iron Skin on CoM 2: the +5 Def at $005A091D. 8 atk 100% hit vs def 0 + Iron Skin → def 5, 100% block → 5 of the 8 hits blocked → E[dmg]=3.0. ironSkinDef is the same claim on MoM; refuse the cast and def 0 leaves all 8.',
    version: V_COM2,
    a: { atk:8, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { ironSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  ironSkinReachesPermanentFantasticCoM2: {
    desc: 'Iron Skin is `spells.ini` [24] SpellTypeGroup=1, not group 15, so a permanently fantastic target is admitted: 10 atk 100% hit vs def 2 + Iron Skin → def 7, 100% block → E[dmg]=3.0. This is what pins the admission choice — under a group-15 gate the cast would be refused, def would stay 2 and the number would be 8.000, as disciplineCastRefusedOnPermanentFantasticCoM2 shows that arm doing on the same permanent record.',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:2, toBlkMod:70, hp:20, identity: { isHero:false, baseRace:'Life', baseFantastic:true },
      abilities: { ironSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  ironSkinStoneSkinNoStack: {
    version: 'mom_1.31',
    summary: 'Iron Skin and Stone Skin do not stack: the defender gets +5 defense, not +6.',
    desc: 'Iron Skin + Stone Skin do not stack: only +5 Def applies (not +6). 5 atk 100% hit vs def 5 → E[blocks]=1.5 → E[dmg]=3.5',
    a: { atk:5, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { ironSkin: true, stoneSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.506, sdDmgToB: 1.024 },
    vacuity: {
      'b.ability.stoneSkin':
        'Keep, and the absence is the rule under test: MoM compiles the two writes as one `if` / `else if` - 131:0x8F4F9 is `jmp 0x8F52C` - and Stone Skin\'s write is that else-arm, which runs only where Iron Skin is absent (`Reference docs/DOS reconstructed/unitcalc.c`, the `UE_IRON_SKIN` block). So Iron Skin supersedes Stone Skin rather than stacking with it. ironSkinDef is this fixture with Stone Skin removed and pins the same 3.500, which is the control; make them independent writes and def 6 drops this to 3.200. The +1 is not inert in general - holyArmorStacksWithStoneSkin has it stack with Holy Armor for def 3.',
    },
  },

  // --- Invulnerability ---
  invulnerabilityMelee: {
    version: 'mom_1.31',
    summary: 'Invulnerability cuts 2 damage from a magic-weapon melee attack of 5.',
    desc: 'Invulnerability: -2 damage per defense roll. 5 atk 100% hit vs def 0 + invuln → net 5-0-2=3 dmg (magic weapon bypasses granted WI)',
    a: { atk:5, toHitMod:70, hp:10, weapon:'magic' },
    b: { hp:10, abilities: { invulnerability: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  invulnerabilityFloorsAtZero: {
    version: 'mom_1.31',
    summary: 'Invulnerability\'s 2-point reduction cannot go below zero: a 1-damage hit deals nothing.',
    desc: 'Invulnerability: reduction cannot go negative. 1 atk 100% hit vs def 0 + invuln → max(0, 1-2) = 0 dmg',
    a: { atk:1, toHitMod:70, hp:10, weapon:'magic' },
    b: { hp:10, abilities: { invulnerability: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  invulnerabilityGrantsWeaponImmunity: {
    version: 'mom_1.31',
    summary: 'Invulnerability also grants Weapon Immunity, so normal weapons face 10 defense, then lose 2.',
    desc: 'Invulnerability grants Weapon Immunity (def→10 vs normal weapons): 10 atk 100% hit vs 10 dice at 30% block → 7, less Invulnerability\'s 2 → 5.0',
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { invulnerability: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.012, sdDmgToB: 1.447 },
  },
  invulnerabilityRanged: {
    version: 'mom_1.31',
    summary: 'Invulnerability cuts 2 damage from a magic-weapon missile attack of 5.',
    desc: 'Invulnerability vs ranged missile: 5 rtb 100% hit vs def 0, magic weapon bypasses WI → net 5-2=3',
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, weapon:'magic' },
    b: { hp:10, abilities: { invulnerability: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  invulnerabilityImmolation: {
    summary: 'Invulnerability also reduces Immolation damage by 2 against a single-figure defender.',
    desc: 'Invulnerability reduces immolation damage by 2 per defense roll',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, weapon:'magic', abilities: { immolation: true, enchantment_immolation: false } },
    b: { figs:1, def:0, hp:10, abilities: { invulnerability: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.091, sdDmgToB: 0.314 },
  },
  invulnerabilityNotDoom: {
    version: 'mom_1.31',
    summary: 'A strike on a defender in Black Sleep is automatic damage, which Invulnerability does not reduce.',
    desc: 'Invulnerability does not reduce automatic damage. Against a defender in Black Sleep 1.31 makes the strike automatic (131:0x99EBD..0x99ECB), so atk 6 lands in full against Invulnerability, an overland cast on the permanent record.',
    a: { atk:6, hp:10 },
    b: { hp:10, abilities: { invulnerability: true, blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.invulnerability':
        'Keep, and the absence is the rule under test: automatic damage takes no defence roll, so Invulnerability\'s -2 on the defence roll has nothing to reduce. invulnerabilityMelee is the same defender against a conventional melee and shows the -2 live. Black Sleep is the live half here.',
    },
  },
  invulnerabilityMultiFigOverflow: {
    version: 'mom_1.31',
    summary: 'Invulnerability takes 2 off again for each figure the damage spills onto.',
    desc: 'Invulnerability -2 fires on each fresh defense roll during overflow. 5 atk 100% hit vs 3-fig hp=2: fig1 takes 2 (5-2=3, dies, excess 1), fig2 takes max(0,1-2)=0 → total 2 (vs 5 without invuln)',
    a: { atk:5, toHitMod:70, hp:10, weapon:'magic' },
    b: { figs:3, hp:2, abilities: { invulnerability: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },

  // --- Holy Armor ---
  holyArmorDef: {
    version: 'mom_1.31',
    summary: 'Holy Armor gives the defender +2 defense against melee.',
    desc: 'Holy Armor: +2 Def. 2 atk 100% hit vs def 0 + Holy Armor → def 2, 30% block → E[dmg]=1.4',
    a: { atk:2, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { holyArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.402, sdDmgToB: 0.647 },
  },
  holyArmorVsRanged: {
    version: 'mom_1.31',
    summary: 'Holy Armor\'s +2 defense also works against a missile attack.',
    desc: 'Holy Armor applies vs ranged too: 2 rtb 100% hit vs def 0 + Holy Armor → def 2 → E[dmg]=1.4',
    a: { toHitMod: 70, rtbType:'missile', rtb:2, hp:10 },
    b: { hp:10, abilities: { holyArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.402, sdDmgToB: 0.647 },
  },
  holyArmorStacksWithStoneSkin: {
    version: 'mom_1.31',
    summary: 'Holy Armor (+2) and Stone Skin (+1) stack for +3 defense.',
    desc: 'Holy Armor (+2) stacks with Stone Skin (+1): 3 atk 100% hit vs def 0 → def 3, E[blocks]=0.9 → E[dmg]=2.1',
    a: { atk:3, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { holyArmor: true, stoneSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.104, sdDmgToB: 0.793 },
  },
  holyArmorHighDefMoM: {
    summary: 'Holy Armor always gives +2 defense, even on a defender with defense 8.',
    desc: 'Holy Armor (MoM): always +2 def regardless of base def. 15 atk 100% hit vs def 8+2=10, 30% block → E[blocks]=3.0 → E[dmg]=12.0',
    version: V_MOM_131,
    a: { atk:15, toHitMod:70, hp:30 },
    b: { def:8, hp:30, abilities: { holyArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.012, sdDmgToB: 1.448 },
  },
  holyArmorLowDefCoM2: {
    desc: 'Holy Armor (CoM2): def 5 ≤ 5 → +2 defense. 10 atk 100% hit vs def 5+2=7, 30% block → E[blocks]=2.1 → E[dmg]=7.9',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:20 },
    b: { def:5, hp:20, abilities: { holyArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.900, sdDmgToB: 1.212 },
  },
  holyArmorHighDefCoM2: {
    desc: 'Holy Armor (CoM2): def 8 > 5 → +10% To Defend instead of +2 def. 15 atk 100% hit vs def 8, toBlock 40% → E[blocks]=3.2 → E[dmg]=11.8',
    version: V_COM2,
    a: { atk:15, hitChance:70, hp:30 },
    b: { def:8, hp:30, abilities: { holyArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.800, sdDmgToB: 1.386 },
  },

  // --- Holy Weapon ---
  f277SummonBeforeSurvival: {
    desc: "The CoM 1 roster Catapult made on plane 9 (Combat Summoned) gets magic weapons (com1:0x8EEA4..0x8EEAF), +10% To Hit (com1:0x8F05E). The summon loader writes race Nature (com1:0x75D65) and the Fantastic bit; the resolver's exit then rebuilds every battle unit through Calc_Battlefield_Bonuses, whose BU_Construct copies Abilities from the type row again (com1:0x8EF02), so the Fantastic bit is lost, but leaves the race (Reference docs/DOS reconstructed/F455.3.com1-summon.evidence.md, *The arrival call and the exit*). That BU_Construct's Survival Instinct tests only the controller's wizard global and race >= 15 (com1:0x8F277, 0x8F27F; Reference docs/DOS reconstructed/F449.5a.com1-constructor.evidence.md), so the summoned Catapult takes its +10% To Hit, +2 Resistance and +1 Defense. The boulder, ranged 9 at 30% + 20% for the row's To Hit + 10% + 10% = 70% against Defense 0, deals 6.300 (6.298 with the engine's die). If the rebuild ran before the race write, Survival Instinct would miss and the card would deal 5.400. The attack instrument (tools/attack_compare.js) agrees (enumerated), records included.",
    version: 'com_6.08',
    aUnitName: 'Catapult',
    a: { abilities:{combatSummoned:true,survivalInstinct:true} },
    b: { hp:20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.298, sdDmgToB: 1.375 },
  },
  f277SummonThenHolyWeapon: {
    desc: 'CoM 1 Holy Weapon on the summoned roster Catapult after the summon reruns the constructor: the Nature race survives, the template Fantastic bit is recopied false, Survival Instinct adds 10%, then the second Specials pass adds Holy Weapon\'s 10%. The boulder, ranged 9 at 80%, deals 7.200 (7.198 with the engine\'s die); Survival Instinct alone gives 6.298. The attack instrument (tools/attack_compare.js) agrees (enumerated), records included.',
    version: 'com_6.08',
    aUnitName: 'Catapult',
    a: { abilities:{combatSummoned:true,survivalInstinct:true,holyWeapon:true} },
    b: { hp:20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.198, sdDmgToB: 1.200 },
  },
  sanctifyOverlandClergyHolyWeapon: {
    desc: 'Warlord overland Sanctify sets calculated clergy Fantastic, retaining permanent non-Fantastic for combat Holy Weapon admission: one melee die at 30% + 10% = 0.4.',
    version: V_WARLORD,
    a: { atk:1, hp:10, dmg:3, identity: { templateId:50, baseRace:'High Men', baseFantastic:false }, abilities: { customAttribute: 'clergy', sanctify:true, holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490, regDmgToA: 3.000, sdRegDmgToA: 0.000 },
  },
  sanctifyOverlandFantasticAdmitted: {
    desc: 'Warlord Sanctify group 1 permits permanent Fantastic. Life replaces Chaos before the attack, so Bless adds no defense: one melee die at 30% deals mean 0.3.',
    version: V_WARLORD,
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'Chaos', baseFantastic:true }, abilities: { sanctify:true } },
    b: { hp:10, abilities: { bless:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  sanctifyLateRaceAfterChaosArmor: {
    desc: 'Warlord UnitCalc late Sanctify restores Life after compiled Chaos Channels armor writes Chaos. Bless sees final Life, adding no defense: five certain melee hits deal 5.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { sanctify:true, ccDefense:true } },
    b: { hp:10, toBlkMod:70, abilities: { bless:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.ccDefense': 'The source-position sentinel is intentional: the compiled Chaos rewrite is overwritten by late Sanctify. Omitting the late write makes Bless block three of the five hits; removing Chaos Channels leaves the same final Life result.',
      'b.ability.bless': 'Bless must remain inactive against final Life. Without the late Sanctify correction, the intervening Chaos rewrite activates its three defense dice.',
    },
  },
  holyWeaponPilotmom131Admitted: {
    summary: 'Holy Weapon cast overland on a normal (non-Fantastic) unit raises melee to-hit by 10%.',
    desc: 'MoM 1.31 Holy Weapon is an overland cast onto the permanent record (SPELLDAT eligibility 0), admitted by the overland target screen: its class-15 test refuses only a Fantastic type or an Undead-mutated unit (helper 0x986BD, F404), and this card is neither, so the inline consumer (131:0x8F1C9) raises melee_tohit: melee 1 at 30% + 10% = 0.400. holyWeaponPilotmom131Refused is the same card on a Fantastic row.',
    version: 'mom_1.31',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'Nature', baseFantastic:false }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  holyWeaponPilotmom131Refused: {
    summary: 'The game refuses Holy Weapon on a Fantastic unit, so its melee to-hit stays at 30%.',
    desc: 'MoM 1.31 Holy Weapon on a Fantastic row is refused by the overland target screen\'s class-15 test (helper 0x986BD, refusal 131:0xB323B; F404), so it writes nothing and melee 1 stays at 30%: 0.300. The attack instrument (tools/attack_compare.js), which casts it through WIZARDS.EXE\'s own overland screen, agrees.',
    version: 'mom_1.31',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:true }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  holyWeaponPilotcp160Admitted: {
    desc: 'CP 1.60 Holy Weapon on a normal unit is admitted by the overland target screen and stored on the permanent record (160:0xB3718); the relocated BU_Apply_Specials tail raises melee_tohit (160:0x8F1DD), which the normalization moves into tohit (160:0x8F25B): melee 1 at 40% (faces 7 to 10 of Random(10), 204/512) = 0.398. holyWeaponPilotcp160Refused is the same card on a Fantastic row. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: 'mom_cp_1.60.00',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'Nature', baseFantastic:false }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  holyWeaponPilotcp160Refused: {
    desc: 'CP 1.60 Holy Weapon on a Fantastic row is refused by the overland target screen\'s class-15 test (refusal 160:0xB323B, as in 1.31; F404), so it writes nothing and melee 1 stays at 30% (faces 8 to 10 of Random(10), 153/512): 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: 'mom_cp_1.60.00',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:true }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  holyWeaponPilotcom1Admitted: {
    desc: 'Holy Weapon local admission in com_6.08: current source record selects the gate; melee mean 4.8.',
    version: 'com_6.08',
    aUnitName: 'High Men Spearmen',
    a: { abilities: { holyWeapon:true } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.800, sdDmgToB: 1.697 },
  },
  holyWeaponPilotcom1Refused: {
    desc: 'Holy Weapon local refusal in com_6.08: current source record selects the gate; melee mean 7.2.',
    version: 'com_6.08',
    aUnitName: 'Boars',
    a: { abilities: { holyWeapon:true } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.200, sdDmgToB: 2.078 },
  },
  holyWeaponPilotcom2Admitted: {
    desc: 'Holy Weapon local admission in com2_1.05.11: current source record selects the gate; melee mean 0.4.',
    version: 'com2_1.05.11',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:false }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  holyWeaponPilotcom2Refused: {
    desc: 'Holy Weapon local refusal in com2_1.05.11: current source record selects the gate; melee mean 0.3.',
    version: 'com2_1.05.11',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:true }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  holyWeaponPilotwarlordAdmitted: {
    desc: 'Holy Weapon local admission in com2_warlord_1.5.12.9: current source record selects the gate; melee mean 0.4.',
    version: 'com2_warlord_1.5.12.9',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:false }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  holyWeaponPilotwarlordRefused: {
    desc: 'Holy Weapon local refusal in com2_warlord_1.5.12.9: current source record selects the gate; melee mean 0.3.',
    version: 'com2_warlord_1.5.12.9',
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:true }, abilities: { holyWeapon:true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },

  // --- The CoM 1 class-15 kind gate on a *custom* card ---------------------------------------
  //
  // The two pilot rows above take the gate through a stated permanent type byte - High Men
  // Spearmen below 0x97 and Boars above it. A custom card states no byte at all, and the three
  // rows below witness that derived half of the gate: `type < 0x97` reduces to `!fantastic` on the **permanent**
  // record, which is the only record that answers the engine's question.
  holyWeaponCustomNormalCastCoM1: {
    desc: 'CoM 1 Holy Weapon on a custom card. The class-15 kind gate is `type < 0x97` on the permanent record (`unitcalc.c`:2797/:2815 and the class-15 entry), and a custom card has no type byte to compare - shape (b) gives it none, because the byte\'s value *is* a roster row and stating one would contradict every stat the same card states beside it. The predicate reduces to `!fantastic`: over the 192 CoM 6.08 roster rows every template below 0x97 is non-Fantastic and every one above it is Fantastic, with no row at 0x97 (Settlers is not on the combat roster). This card is non-Fantastic, so the cast is admitted and the +10 percentage points land: 6 dice at 40%, E = 2.400, sd = sqrt(6*0.4*0.6) = 1.200. Refusing it would leave the base 30% and 1.800, which is the sibling row below.',
    version: V_COM,
    a: { atk:6, hp:20, abilities: { holyWeapon: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.400, sdDmgToB: 1.200 },
  },
  holyWeaponCustomFantasticRefusedCoM1: {
    desc: 'The other side of the same cut. A permanently Fantastic custom card answers the derived `!fantastic` false, so the class-15 gate refuses and melee stays at the base 30%: 6 dice, E = 1.800, sd = sqrt(6*0.3*0.7) = 1.122. `holyWeaponPilotcom1Refused` states the same refusal through a stated byte (Boars, above 0x97); this one is the only statement of it where no byte exists. The magic weapon it still shows comes from its Fantastic identity, not from the refused cast. Applying Holy Weapon without the gate would give 2.400.',
    version: V_COM,
    a: { atk:6, hp:20, identity: { baseRace:'Chaos', baseFantastic:true },
      abilities: { holyWeapon: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 1.122 },
  },
  holyWeaponCustomUndeadReadsPermanentCoM1: {
    desc: 'Which record the derived gate reads, discriminated rather than inspected. The engine test is purely `type < 0x97` on the permanent record, so a unit whose *battle* record gained Fantastic stays eligible. The Undead conversion writes race Death and the Fantastic flag on the calculated record during the initial pass, before any cast request is attempted - the sibling fixture `shatterCustomUndeadRefusedCoM1` is the witness that it really has, since Shatter\'s class-16 test refuses on that same calculated race. Holy Weapon is nevertheless admitted here, because its gate reads the permanent flag, which is still false: 6 dice at 40%, E = 2.400, sd = 1.200. Reading the calculated flag instead refuses the cast and gives 1.800 (measured by flipping the read).',
    version: V_COM,
    a: { atk:6, hp:20, abilities: { undead: true, holyWeapon: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.400, sdDmgToB: 1.200 },
  },

  // --- The Holy Weapon channel family ---------------------------------------------------------
  //
  // The seven fixtures below - holyWeaponMelee, holyWeaponMissile, holyWeaponBoulder,
  // holyWeaponNotStoningGaze, holyWeaponNotMagicRanged, holyWeaponNotFireBreath and
  // holyWeaponBypassesWI - state which channels Holy Weapon's +10% reaches and that its magic
  // weapon bypasses Weapon Immunity.
  //
  // The marked control is an overland cast on the permanent carrier, which every DOS build reads
  // at the constructor's Specials mask (1.31's consumer, inlined in the constructor, reads
  // `_UNITS[si].enchantments_hi | bu->item_enchantments_hi`), so holyWeaponMelee,
  // holyWeaponNotFireBreath and holyWeaponBypassesWI state the group's mom_1.31.
  //
  // holyWeaponMissile, holyWeaponBoulder and holyWeaponNotMagicRanged stay on CP 1.60.
  // The four secondary-slot rows are one paired family:
  // each is described as another with only `rtbType` changed, and holyWeaponNotStoningGaze's own
  // claim is CP-specific - it exercises the widened `RAT_CLASS(ranged_type) <= RAT_CLASS_MISSILE`
  // gate and the `RAT_NONE` normalization that follows it, neither of which 1.31 has. Moving the
  // other three to 1.31 would leave that pairing false, so the family stays where its narrowest
  // member has to be.
  //
  // 1.31's own secondary arm is not left unstated by that: it names `== RAT_THROWN` outright
  // (131:0x8F1FF), and holyWeaponThrownMoM is the fixture that reads it.
  holyWeaponMelee: {
    version: 'mom_1.31',
    summary: 'Holy Weapon raises the attacker\'s melee to-hit from 30% to 40%.',
    desc: 'Holy Weapon melee: atk 1 @ base 30% + HW +10% = 40% vs def 0 → E[dmg]=0.4',
    // The group's mom_1.31; see the family note above.
    a: { atk:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  holyWeaponMissile: {
    desc: 'Holy Weapon missile (CP 1.60): the ranged arm admits a missile (160:0x8F1FB) and raises ranged_tohit (160:0x8F203), and the normalization moves the +1 it shares with melee_tohit into tohit (160:0x8F25B): missile 1 at 40% (faces 7 to 10 of Random(10), 204/512) = 0.398. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    // Held on CP 1.60 by the secondary-slot pairing; see the family note above holyWeaponMelee.
    version: V_MOM_CP,
    a: { rtbType:'missile', rtb:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  holyWeaponBoulder: {
    desc: 'Holy Weapon boulder (CP 1.60): as holyWeaponMissile, the ranged arm admits a boulder (160:0x8F1FB) and the normalization moves the +1 into tohit (160:0x8F25B): boulder 1 at 40% (204/512) = 0.398. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    // Held on CP 1.60 by the secondary-slot pairing; see the family note above holyWeaponMelee.
    version: V_MOM_CP,
    a: { rtbType:'boulder', rtb:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  holyWeaponNotStoningGaze: {
    desc: 'Holy Weapon does not boost a gaze (CP 1.60): gaze 1 at 30% (faces 8 to 10 of Random(10), 153/512) = 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    // A gaze is a `ranged_type` value, raw 103..105, so `RAT_CLASS` is 10 and the CP 1.60
    // secondary gate `ranged_type == RAT_THROWN || RAT_CLASS(ranged_type) <= RAT_CLASS_MISSILE`
    // (`unitcalc.c`, 160:0x8F1E9/0x8F1FB) excludes it - and the normalization that follows takes
    // its guarded arm, `common = min(melee_tohit, ranged_tohit)` = 0, because the same value is
    // not `RAT_NONE` (160:0x8F23E). The attacker is holyWeaponNotMagicRanged's with only
    // `rtbType` changed, clicking in melee so that the gaze fires, and gives the same 0.299
    // against holyWeaponMissile's 0.398. The defender's Stoning Immunity keeps the petrify roll
    // out of the number: what is asserted is the gaze's damage.
    version: V_MOM_CP,
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10, abilities: { stoningImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  holyWeaponNotMagicRanged: {
    desc: 'Holy Weapon does not boost a magical ranged attack (CP 1.60): the ranged arm excludes a magic type (160:0x8F1FB) and the normalization takes nothing from melee (160:0x8F23E), so magic 1 stays at 30% (faces 8 to 10 of Random(10), 153/512) = 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    // Held on CP 1.60 with its three one-field siblings; see the family note above
    // holyWeaponMelee. Its own mean does not move on either build - the claim is an absence - but
    // the vacuity note below calls holyWeaponMissile and holyWeaponBoulder "this card with only
    // rtbType changed", and holyWeaponNotStoningGaze says the same of this card, so the four stay
    // on the one build holyWeaponNotStoningGaze's claim needs.
    version: V_MOM_CP,
    a: { rtbType:'magic_c', rtb:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Holy Weapon reaches no part of a magical ranged attack, and the fixture leaves it nothing else to touch - the card carries no melee for the To Hit half, and the defender no Weapon Immunity for the bypass - so the only feature the fixture adds cannot move the number.',
      'a.ability.holyWeapon':
        'Keep, and the absence is the rule under test: the secondary threshold is picked per channel, and its ranged arm admits missile, boulder and thrown only, so a magic_c type takes nothing. holyWeaponMissile and holyWeaponBoulder are this card with only rtbType changed and both pin 0.398 against this 0.299, the difference being the +10% this fixture denies.',
    },
  },
  holyWeaponNotFireBreath: {
    version: 'mom_1.31',
    summary: 'Holy Weapon raises melee to-hit but not Fire Breath\'s to-hit.',
    desc: 'Holy Weapon does NOT boost fire breath: melee 1 @ 40% + fire rtb 1 @ 30% = 0.4+0.3=0.7',
    a: { atk:1, rtbType:'fire', rtb:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.697, sdDmgToB: 0.670 },
  },
  // What this fixture states is **1.31's own secondary arm**, which names its three admitted
  // types outright - `ranged_type == RAT_THROWN || RAT_CLASS(ranged_type) == RAT_CLASS_BOULDER ||
  // RAT_CLASS(ranged_type) == RAT_CLASS_MISSILE`, 131:0x8F1FF/0x8F214/0x8F227 - against
  // holyWeaponThrownPatched's 1.60 arm, which admits Thrown through the widened
  // `RAT_CLASS(ranged_type) <= RAT_CLASS_MISSILE` (160:0x8F1FB) and then moves the +1 into
  // tohit through the normalization block 1.31 does not have. Both builds raise ranged_tohit for
  // Thrown; only in CP 1.60 does the thrown attack read it, 0.797 against 0.697.
  holyWeaponThrownMoM: {
    summary: 'Holy Weapon raises melee to-hit but not the Thrown attack\'s to-hit.',
    desc: 'Holy Weapon vs Thrown (MoM 1.31): 1.31\'s `== RAT_THROWN` arm (131:0x8F1FF) raises ranged_tohit, which a thrown attack does not read: `BU_ProcessAttack` adds ranged_tohit to a ranged attack and melee_tohit to melee only. Melee 1 @ 30% + 10% and thrown 1 @ 30% = 0.4 + 0.3 = 0.7; the attack instrument (tools/attack_compare.js) agrees.',
    version: V_MOM_131,
    a: { atk:1, rtbType:'thrown', rtb:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.697, sdDmgToB: 0.670 },
  },
  holyWeaponThrownPatched: {
    desc: 'Holy Weapon vs Thrown (MoM CP 1.60): the widened arm admits Thrown (160:0x8F1FB) and the normalization moves the +1 shared by melee_tohit and ranged_tohit into tohit (160:0x8F25B), which the thrown attack reads too: melee 1 and thrown 1, each at 40% (faces 7 to 10 of Random(10), 204/512) = 0.797, against holyWeaponThrownMoM\'s 0.697. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, rtbType:'thrown', rtb:1, hp:10, abilities: { holyWeapon: true } },
    b: { hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.797, sdDmgToB: 0.692 },
  },
  // The same 1.31 thrown channel on a card that also states a To Block modifier. The
  // modifier is inert in the number: the defender states no attack, so the attacker never
  // blocks. One thrown die at the base 30% + 10% = 40% at strength 1: E = 0.400,
  // sd = sqrt(0.4*0.6) = 0.490. Withholding the channel gives 0.300, which is what this row pins
  // against.
  holyWeaponThrownFlatPathMoM131: {
    summary: 'Holy Weapon does not raise the to-hit of a Thrown attack alone (no melee strength).',
    desc: 'Holy Weapon vs Thrown on MoM 1.31, the thrown attack alone: 1.31\'s `== RAT_THROWN` arm (131:0x8F1FF) raises ranged_tohit, which a thrown attack does not read, so thrown 1 @ 30% = 0.3. holyWeaponThrownMoM is the same channel with a melee 1 beside it (0.7).',
    version: V_MOM_131,
    a: { rtbType:'thrown', rtb:1, hp:10,
      abilities: { holyWeapon: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  holyWeaponBypassesWI: {
    version: 'mom_1.31',
    summary: 'Holy Weapon makes normal weapons magical, so Weapon Immunity does not apply.',
    desc: 'Holy Weapon bypasses Weapon Immunity: 10 atk normal weapon + HW vs WI def 0 → weapon treated as magic, WI does not trigger, 40% hit = E[dmg]=4.0',
    // The group's mom_1.31; see the family note above holyWeaponMelee.
    a: { atk:10, hp:10, abilities: { holyWeapon: true } },
    b: { def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.984, sdDmgToB: 1.548 },
  },

  // --- Heavenly Light ---
  heavenlyLightRangedCoM2: {
    desc: 'Heavenly Light (CoM 2) on an eligible normal unit: +1 conventional ranged strength and +10% Ranged To Hit → missile 3 at 40% = 1.200. Without the enchantment this is missile 2 at 30% = 0.600.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.849 },
  },
  heavenlyLightNotBreathCoM2: {
    desc: 'Channel boundary: Units.RecalculateUnits.pas:1451-1454 writes Ranged and Thrown only, and the strength bonus reads the conventional Ranged field, so a Fire Breath unit gains neither — breath 2 at 30% = 0.600, the same as without the enchantment. A leak into the Breath To Hit modifier gives 0.800; one into the Breath strength gives 0.900. Paired with heavenlyLightRangedCoM2, which is the same unit with a missile attack.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM2,
    a: { modernAttacks: { fireBreath: { strength:2, type:'fire' } }, hp:10 },
    b: { hp:10 },
    rangedCheck: false,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the CoM 2 block writes the Ranged and Thrown channels only, so on a Fire Breath card the enchantment has no channel left to reach; its +1 Defence and +1 Resistance sit on the attacker in a one-way exchange, and its melee arm reads a base melee this card does not have.',
      'combat.heavenlyLight':
        'Keep, and the absence is the rule under test: the modern strength half is gated on a conventional ranged attack, and the To Hit half answers for ranged and thrown only. heavenlyLightRangedCoM2 is the same card with a missile Ranged channel instead and pins 1.200; the 0.800 and 0.900 the desc names are what a Breath arm on either half would give here.',
    },
  },
  heavenlyLightTailRefusedByApotheosisWarlord: {
    desc: 'The material tail is `not B.Fantastic and not B.ishero` (Units.RecalculateUnits.pas:1447-1448) — the `B.` selector, so the permanent record, which the Apotheosis cast (Warlord renames Destiny to Apotheosis, `enchantments.js`) writes Fantastic at $0059A390 on that permanent record. The strength half has no such gate and still lands: melee 2 doubled by that cast is 4, +1 from the block is 5, and the To Hit stays at the base 30% -> 1.500. Negative claim on the tail alone; reading the training-time flag instead would grant the +10% for 5 at 40% = 2.000. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_WARLORD,
    a: { atk:2, hp:10, abilities: { apotheosis: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.500, sdDmgToB: 1.025 },
    vacuity: {
      'combat.heavenlyLight':
        'Keep: the enchantment supplies the +1 melee this card scores, so ablating it drops 5 to 4 and the number to 1.200. What is asserted is the *absence of its To Hit tail*, which is why the pinned value is 1.500 rather than the 2.000 the same card gives with the tail. a.ability.apotheosis is the other live half.',
    },
  },
  heavenlyLightTailReachesSpiritLinkedFantasticWarlord: {
    desc: 'The positive direction of the same permanent-record read: the `SETSTAT(TU,AFantastic,1,0)` of Spirit Link clears the flag ahead of the copy, so a base-Fantastic unit passes `not B.Fantastic` and takes the tail. melee 2 + 1 = 3 at 40% -> 1.200; reading the training-time flag instead withheld the tail for 3 at 30% = 0.900. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, atk:2, hp:10,
      abilities: { spiritLink: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.849 },
  },
  heavenlyLightRangedTailRefusedByApotheosisWarlord: {
    desc: 'The secondary To Hit half of the same tail, : the Ranged threshold is withheld on an Apotheosis unit for the same `not B.Fantastic` reason. Missile 2 doubled by that cast is 4, +1 from the block is 5, at the base 30% -> 1.500, against the 2.000 the granted threshold gives. Paired with heavenlyLightTailRefusedByApotheosisWarlord, the melee half of the same claim. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hp:10,
      abilities: { apotheosis: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.500, sdDmgToB: 1.025 },
  },
  heavenlyLightRangedTailReachesSpiritLinkedFantasticWarlord: {
    desc: 'The positive direction of the secondary half: missile 2 + 1 = 3 at 40% -> 1.200 on a Spirit-Linked base-Fantastic unit, against 3 at 30% = 0.900 when the tail is read off the training-time flag. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Nature' },
      modernAttacks: { ranged: { strength:2, type:'missile' } }, hp:10,
      abilities: { spiritLink: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.849 },
  },
  heavenlyLightMeleeCoM: {
    desc: 'Heavenly Light (CoM 1), the defender-side city block at com1:0x905BB: a positive melee attack gains +1, and a unit carrying no weapon material also gains +10% melee To Hit → 3 at 40% = 1.200. Without the enchantment this is 2 at 30% = 0.600.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM,
    a: { atk:2, toHitMod:0, hp:10 },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.848 },
  },
  heavenlyLightToHitNeedsBareWeaponCoM: {
    desc: 'Material boundary: com1:0x90600 grants the melee threshold only where `mutations & UM_WEAPON_QUALITY_MASK` is clear, so a mithril unit takes the +1 strength and none of the To Hit. Mithril alone is 3 at 40% = 1.200; with Heavenly Light it is 4 at 40% = 1.600, not the 4 at 50% = 2.000 an unconditional threshold gives. Paired with heavenlyLightMeleeCoM, the same unit with a bare weapon.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM,
    a: { atk:2, toHitMod:0, weapon:'mithril', hp:10 },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.600, sdDmgToB: 0.980 },
  },
  heavenlyLightMissileCoM: {
    desc: 'The shared-slot half: com1:0x90610 raises a positive ranged strength and com1:0x9062B adds the threshold for Thrown, Missile and Boulder types → missile 3 at 40% = 1.200. Without the enchantment this is missile 2 at 30% = 0.600.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM,
    a: { atk:0, rtbType:'missile', rtb:2, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.848 },
  },
  heavenlyLightBreathStrengthNoToHitCoM: {
    desc: 'Type boundary inside one slot: the CoM 1 strength write carries no `ranged_type` test, so the DOS shared slot takes +1 whatever stands in it, while the threshold at com1:0x90618 admits only Thrown and types below RAT_MAGIC_FIRST. A Fire Breath unit is therefore breath 3 at 30% = 0.900, not the 2 at 30% = 0.600 it is without the enchantment and not the 3 at 40% = 1.200 a leaking threshold gives. Paired with heavenlyLightMissileCoM, the same unit with a missile attack.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM,
    a: { atk:0, rtbType:'fire', rtb:2, hp:10 },
    b: { hp:10 },
    rangedCheck: false,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.900, sdDmgToB: 0.794 },
  },
  heavenlyLightMagicWeaponCoM: {
    desc: 'The minimum weapon quality: com1:0x9063F raises `Weapon_Plus1` to 1 where it was 0, so a bare-weapon unit bypasses Weapon Immunity. atk 10 at a forced 100% To Hit against a Weapon-Immune defender: 11 (the block\'s own +1) all land for 11.000. Without the enchantment Weapon Immunity raises the defense to 8 dice, each blocking about 30%, and 7.601 gets through; a plain magic weapon and no enchantment gives 10.000, which is the same bypass without the strength bonus.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000 },
  },
  heavenlyLightTypeCutoffCoM: {
    desc: "Heavenly Light (CoM 1) on the city's defender: Boars (template 152) still get its +1 melee, +1 Defense, +1 Resistance and magic weapon, but a unit type of 151 or more reads Magic Weapons into the block's weapon-quality test (com1:0x905E7..0x905EE), which then withholds the +10% To Hit (com1:0x90600..0x90605). Three figures attack at strength 6 + 1 = 7 and their own 40% To Hit against Defense 0, for 8.398. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the type cutoff the Boars would hit at 50%, for 10.500.",
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM,
    aUnitName: 'Boars',
    a: { },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.398, sdDmgToB: 2.245 },
  },
  heavenlyLightCustomFantasticCutoffCoM: {
    desc: 'Approved custom-unit fallback for the same CoM 1 source gate: without a template id, Fantastic withholds only Heavenly Light\'s To Hit increment. The rest of the package still changes attack 2 to 3, producing 0.900 at 30%.',
    heavenlyLight: true,
    strategicDefender: 'a',
    version: V_COM,
    a: { atk:2, hp:10, identity: { baseFantastic: true, baseRace: 'Life' } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.900, sdDmgToB: 0.794 },
  },
  holyArmsEligibleCoM: {
    desc: 'Holy Arms is an owning-wizard global grant, separate from the direct Holy Weapon mark. CoM 1 High Men Spearmen (template 104) pass the exact <151 source test; six figures attack at strength 2 with the granted +10% threshold, for mean 4.800.',
    version: V_COM,
    aUnitName: 'High Men Spearmen',
    a: { abilities: { holyArms:true } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.800, sdDmgToB: 1.697 },
  },
  holyArmsTypeCutoffCoM: {
    desc: 'The paired CoM 1 Holy Arms refusal: Boars (template 152) fail the persistent <151 grant test. With no direct Holy Weapon cast, three figures attack at strength 6 and 40% base To Hit, for mean 7.200.',
    version: V_COM,
    aUnitName: 'Boars',
    a: { abilities: { holyArms:true } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.200, sdDmgToB: 2.078 },
  },
  holyArmsEligibleCoM2: {
    desc: 'Modern Holy Arms runs as an owning-wizard grant before the Holy Weapon consumer. A normal unit receives +10% melee To Hit, so attack 2 produces mean 0.800 at 40%.',
    version: V_COM2,
    a: { atk:2, hp:10, abilities: { holyArms:true } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.800, sdDmgToB: 0.693 },
  },
  holyArmsRefusedFantasticCoM2: {
    desc: 'The modern owning-wizard Holy Arms grant reads the permanent Fantastic flag. A Fantastic unit receives no Holy Weapon threshold, so attack 2 remains at 30% for mean 0.600.',
    version: V_COM2,
    a: { atk:2, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { holyArms:true } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
  },
  holyArmsRefusedDestinyCoM2: {
    desc: 'The owning-wizard Holy Arms grant reads the permanent Fantastic flag ($005A1088), which Destiny sets ($0059A3E3) earlier in the same recalculation. The unit under Destiny receives no Holy Weapon threshold: attack 2 doubled by Destiny to 4 stays at 30% for mean 1.200. Holy Weapon in effect would give 40%, 1.600.',
    version: V_COM2,
    a: { atk:2, hp:10, abilities: { destiny:true, holyArms:true } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.917 },
    vacuity: {
      'a.ability.holyArms':
        'Keep, and the absence is the rule under test: Holy Arms has to be on the card for its refusal under Destiny to be what is measured. Its grant refuses at `not B.Fantastic` ($005A1088, Units.RecalculateUnits.pas), so ablating it leaves the same 1.200. a.ability.destiny is the live half, doubling melee 2 to 4; holyArmsEligibleCoM2 is the card without Destiny, where the grant lands.',
    },
  },
  holyArmsCombatSummonedCustomCoM2: {
    desc: 'Combat Summoned has no effect on a custom card, since no summon spell creates its unit and so the summon that placed it, and its realm, are not known (user, 2026-10-28): the card is the normal unit holyArmsEligibleCoM2 states, which CombatSummonUnit\'s permanent Fantastic flag ($005CBFF2) never reaches. Holy Arms gives it +10% melee To Hit, so attack 2 produces mean 0.800 at 40%. The game cannot show the decision: no summon creates the card\'s unit.',
    version: V_COM2,
    a: { atk:2, hp:10, abilities: { holyArms:true, summonedInCombat:'yes' } },
    b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.800, sdDmgToB: 0.693 },
  },
  holyArmsEligibleMoM131: {
    summary: 'Holy Arms gives a normal High Men unit Holy Weapon\'s +10% melee to-hit.',
    desc: 'MoM 1.31 Holy Arms grants Holy Weapon to a normal living unit in the constructor path. Attack 1 gains +10% To Hit, for mean 0.400.',
    version: V_MOM_131,
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:false }, abilities: { holyArms:true } }, b: { hp:99 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  holyArmsRefusedFantasticMoM131: {
    summary: 'Holy Arms does not affect a Fantastic unit, so its melee to-hit stays at 30%.',
    desc: 'MoM 1.31 Holy Arms refuses a Fantastic unit. With no direct Holy Weapon cast, attack 2 remains at 30%, for mean 0.600.',
    version: V_MOM_131,
    a: { atk:2, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { holyArms:true } }, b: { hp:99 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.598, sdDmgToB: 0.647 },
  },
  holyArmsEligibleCP160: {
    desc: 'CP 1.60 Holy Arms grants the battle enchantment during constructor Specials; the later battlefield Specials invocation consumes the copied battle mask. Attack 1 gains +10% To Hit, hitting on faces 7 to 10 of Random(10) (204/512), for mean 0.398.',
    version: V_MOM_CP,
    a: { atk:1, hp:10, identity: { templateId:50, baseRace:'High Men', baseFantastic:false }, abilities: { holyArms:true } }, b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  holyArmsRefusedFantasticCP160: {
    desc: 'CP 1.60 Holy Arms refuses a Fantastic unit before the grant. With no direct Holy Weapon cast, attack 2 remains at 30%, faces 8 to 10 of Random(10) (153/512), for mean 0.598.',
    version: V_MOM_CP,
    a: { atk:2, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { holyArms:true } }, b: { hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.598, sdDmgToB: 0.647 },
  },

  // --- Channel fields on the modern record ---
  ccFireBreathSeparatesThrownWarlord: {
    desc: 'Record fields: `Caster.exe` $00599F3E adds 4 to the Fire Breath field and writes no other attack, so a Thrown unit finishes with two attacks rather than one boosted one. Hurricane separates them by channel — UnitCalc.CAS!NOAETHERSURGE!+3 "IF (HASCOMBATGLOBAL(W,CGHurricane,1)=0)", UnitCalc.CAS!NOAETHERSURGE!+14..+16 "SETSTAT(U,SToBreath,0,( GetStat(U,SToBreath,0) - 15*(HURRICANESTR) ) );" "SETSTAT(U,SToRanged,0,( GetStat(U,SToRanged,0) - 10*(HURRICANESTR) ) );" takes 20 points off Thrown and 30 off Breath — so from a 100% base the Thrown 2 fires at 80% and the granted Fire Breath 4 at 70%: 1.6 + 2.8 = 4.400. A grant landing on the Thrown field instead leaves one attack of 6 (4.200 as Breath, 4.800 as Thrown), and a lost Breath field leaves the Thrown alone at 1.600.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { thrown: { strength:2, type:'thrown' } }, hitChance:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    hurricaneHolders: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.400, sdDmgToB: 1.077 },
  },
  weaponToHitReadsOwnRangedChannelWarlord: {
    desc: 'ApplyMagicWeapons (Units.RecalculateUnits.pas:639-662) gates `hitchanceranged` on the record\'s own `rangedtype` and `hitchancethrown` on the record\'s Thrown field, so the Ranged modifier is decided by the Ranged channel even while the unit also carries the Thrown attack Bombs & Grenades creates. The Magic weapon is a grant of the city that built the unit (CLAUDE.md, *Rulings*: the city-build Ruling), which the translation completes with Magic Perimeter: `CreateUnit.CAS` stores base `EncMagic` (CreateUnit.CAS~"%AND (CITYENCHANT(C,CEMagicPerimeter)>-1)"). Magic weapon on missile 3: 3 at 40% = 1.200. Without the material this is 0.900. Paired with weaponToHitSkipsMagicRangedChannelWarlord, the same unit with a magical ranged type. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, weapon:'magic', modernAttacks: { ranged: { strength:3, type:'missile' } }, hp:10,
      abilities: { outlanderWizard: true, explosive: true, creationCity: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.849 },
  },
  weaponToHitSkipsMagicRangedChannelWarlord: {
    desc: 'Channel boundary: the same unit with a magical ranged attack. `Ismagicalranged` holds, so ApplyMagicWeapons withholds the material To Hit modifier from the Ranged channel and the attack stays at 30% — 3 at 30% = 0.900, the same as with no weapon material at all. That inertness is the rule under test, and it is not general: its missile pair reaches 1.200 from the same material, and reading this gate from the Thrown channel Bombs & Grenades created, whose own material gate passes, would reach 1.200 here too. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, weapon:'magic', modernAttacks: { ranged: { strength:3, type:'magic' } }, hp:10,
      abilities: { outlanderWizard: true, explosive: true, creationCity: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.900, sdDmgToB: 0.794 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction. The material To Hit is withheld by the magical-ranged gate, which is the claim; the Outlander pair is present to give the fixture a second material gate - the Thrown one, which passes - on a channel the ranged exchange never fires, and the asserted 0.900 is exactly ranged 3 at 30% with nothing else in it.',
      'a.weapon=magic':
        'Keep, and the absence is the rule under test: ApplyMagicWeapons\' Ranged To Hit write is gated on a non-magical ranged type, and the modern branch answers the Ranged field from that gate alone rather than summing both halves the way the DOS shared slot does, so a magical ranged type keeps its 30%. weaponToHitReadsOwnRangedChannelWarlord is this fixture with the ranged type changed from magic to missile and nothing else, and pins 1.200.',
    },
  },
  weaponMaterialRangedHasNoStrengthGateWarlord: {
    desc: 'ApplyMagicWeapons writes `Inc(Units[i].ranged, j)` inside `if not Ismagicalranged(Units[i].rangedtype)` with no positive-strength gate at all (Units.RecalculateUnits.pas:648-656), and `Ismagicalranged` is False for a zero ranged type (:2968-2975), so the adamantium +2 lands on the `SRanged` field of a unit that owns no ranged attack. The Adamantium is a grant of the city that built the unit (CLAUDE.md, *Rulings*: the city-build Ruling), which the translation completes with Sorcerer\'s Stone: with the Adamantium in range the ore level is 2, so `CreateUnit.CAS` stores base `EncMagic` and `EncAdamant` (CreateUnit.CAS~"IF (ORELEVEL>1) THEN { SETENCHANTMENTFLAG(U,EncAdamant,ABase,1); }"). Blaze of Glory then moves that whole field into Thrown (UnitCalc.CAS!IMMUNETOROT!+18..+24 "BLAZETHROWN=GetStat(U,SRanged,0);" "SETSTAT(U,SRanged,0,((GetStat(U,SRanged,0))-BLAZETHROWN));"): melee 3 + 2 material + 2 for the Armor the material gave = 7, beside a new Thrown 2 → 9.0. (Gating that write on the slot\'s input strength leaves nothing to transfer, for 7.0; without Blaze of Glory melee 5 and Armor 2 stay where they are, for 5.0; without the material, melee 3 → 3.0.) The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:3, def:0, hitChance:70, hp:10, weapon:'adamantium',
      abilities: { blazeOfGlory: true, creationCity: true, creationAdamantiumSquares: 1 } },
    b: { def:0, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
  },
  weaponMaterialThrownReadsCalculatedFieldWarlord: {
    desc: 'The Thrown half of the same block is gated on `if Units[i].thrown > 0` — the *calculated* Thrown field at ApplyMagicWeapons\' own position (Units.RecalculateUnits.pas:658-662), which region `b` has already written. Bombs & Grenades creates Thrown floor(8 − 4/2) = 6 at `UnitCalcPre.CAS!NOMAGITEKENGINE!+11 "SETSTAT(U,SThrown,0,( GETSTAT(U,SThrown,0)+%I( 8 - (GETSTAT(U,SFigures,1)/2) ) );"` on a card with no Thrown input at all, so the adamantium +2 reaches it (the Adamantium is a grant of the city that built the unit, which the translation completes with Sorcerer\'s Stone: with the Adamantium in range the ore level is 2, so `CreateUnit.CAS` stores base `EncMagic` and `EncAdamant` (CreateUnit.CAS~"IF (ORELEVEL>1) THEN { SETENCHANTMENTFLAG(U,EncAdamant,ABase,1); }")): 4 figures at melee 1+2 = 3 and Thrown 6+2 = 8 deal (3 + 8) × 4 = 44.0. (Reading the slot\'s input strength instead withholds the material from the created attack, leaving Thrown 6 for 36.0; the sibling bombsGrenadesWarlord fixture without the material is 28.0.) The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, hp:10, weapon:'adamantium',
      abilities: { outlanderWizard: true, explosive: true, creationCity: true,
        creationAdamantiumSquares: 1 } },
    b: { def:0, toBlkMod:70, hp:50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 44.000, sdDmgToB: 0.000 },
  },
  weaponCompletionSquiresCaravanWarlord: {
    summary: 'Squires with Magic weapons were built in a city, though a city also gives them Caravan Logistics.',
    desc: 'Weapon Magic on the Squires with no creation control marked: the translation completes a city that built them (CLAUDE.md, *Rulings*: the city-build Ruling). `CreateUnit.CAS` gives a city-built Squires Caravan Logistics and 4 overland moves (`CreateUnit.CAS!NOTGENERIC!` block), which every Squires card gets anyway, as made in an earlier turn of its owner (`UnitCalcPre.CAS!NOTHOLYMOTHER!` up to `UnitCalcPre.CAS!NOTSQUIRE!`; CLAUDE.md, *Rulings*), so they are no other change the city makes (native_create_unit, native/caster/prepare.c). The magic weapons\' +10% To hit: 7.709 to the Barbarian Spearmen (6.666 with normal weapons). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree.',
    version: V_WARLORD,
    aUnitName: 'Squires',
    a: { weapon:'magic' },
    bUnitName: 'Barbarian Spearmen',
    expected: { dmgToA: 1.491, sdDmgToA: 1.215, dmgToB: 7.709, sdDmgToB: 0.748, regDmgToB: 9.894, sdRegDmgToB: 2.508 },
  },
  weaponAdamantiumOrihalconCompletionAttackerWarlord: {
    summary: 'A unit built with Adamantium weapons and Orihalcon gets both on the attacker\'s side too.',
    desc: 'Weapon Adamantium and Armor Orihalcon are grants of the city that built card A\'s Dwarf Swordsmen (CLAUDE.md, *Rulings*: the city-build Ruling). With both, `CreateUnit.CAS` stores base `EncTransmuteEquipment` (`CreateUnit.CAS~"IF GETENCHANTMENTFLAG(U,EncAdamant,ABase) %AND GETENCHANTMENTFLAG(U,EncOrihalcon,ABase) THEN"`), which `UnitCalcPre.CAS` copies to the overland layer in its owner\'s turn (`UnitCalcPre.CAS!NOSPIRITLINK!` block). Card A\'s side is the strategic attacker, whose turn it is (CLAUDE.md, *Rulings*: `OVERLANDACTIVEPLAYER`), so every city with the grant stores that copy alike, and it is part of the grant, not another change (warlordRecordChanges, caster_translate.js). Orihalcon\'s +1 resistance ($005A0F85) makes each of the counterattack\'s five Poison resistance rolls fail 4 times in 10 rather than 5: 2.000 Poison damage (2.500 without the Orihalcon). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree.',
    version: V_WARLORD,
    aUnitName: 'Dwarf Swordsmen',
    a: { weapon:'adamantium', armor:'orihalcon', abilities: { creationCity: true } },
    b: { figs:1, atk:0, def:0, hitChance:70, hp:40, abilities: { poison: 5 } },
    expected: { dmgToA: 2.000, sdDmgToA: 1.095, dmgToB: 14.400, sdDmgToB: 2.939 },
  },
  weaponMithrilOrihalconCompletionWarlord: {
    desc: 'Weapon Mithril and Armor Orihalcon are grants of the city that built the unit (CLAUDE.md, *Rulings*: the city-build Ruling), a High Men city, with one Orihalcon square in range and no other ore (a Barbarian city, a custom card\'s default, cannot have the Alchemist\'s Guild, and refuses the card). Magic Perimeter gives Magic weapons alone, and Sorcerer\'s Stone or the Alchemist\'s Guild alone Magic weapons with the Orihalcon in range (ore level 0), so the translation completes the city with both: their ore level is 1 (CreateUnit.CAS~"IF (ISBUILT(C,BAlchemistGuild)) %AND (CITYENCHANT(C,CESorcererStone)>-1) THEN { ORELEVEL=ORELEVEL+1; }"), which stores base `EncMithril`, and the Orihalcon in range base `EncOrihalcon`. Orihalcon\'s +2 to a magical ranged type ($005A0E6F) takes ranged 3 to 5, and the Mithril adds nothing to a magical ranged attack: 5 at 100% against defense 0 = 5.000 (3.000 without the Orihalcon). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { identity: { baseRace: 'High Men' }, atk:0, weapon:'mithril', armor:'orihalcon',
      hitChance:70, hp:10,
      modernAttacks: { ranged: { strength:3, type:'magic' } },
      abilities: { creationCity: true, creationOrihalconSquares: 1 } },
    b: { def:0, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  weaponBelowLavaSmelterGrantNoEffectWarlord: {
    desc: 'A Dwarf Swordsmen card built in a city with its racial building, a Lava Smelter, states Magic weapons. The Lava Smelter requires the Alchemist\'s Guild (buildings.ini [45] Requirement2=19), so the Sorcerer\'s Stone or Alchemist\'s Guild block runs and its "ORELEVEL=ORELEVEL+1;" makes the weapons at least Mithril (CreateUnit.CAS~"IF (ISBUILT(C,BLavaSmelter)) THEN { ORELEVEL=ORELEVEL+1; }"): no completion of the city grants Magic weapons, so the Weapon has no effect (CLAUDE.md, *Rulings*: the city-build Ruling) and the unit keeps the Mithril its city grants. The numbers are lavaSmelterReplacesAlchemistsGuildWarlord\'s, this pair with Weapon Mithril: 5.006 and 2.102; Magic weapons would give 3.767. The records instrument (tools/caster_records_compare.js) agrees, and the attack instrument (tools/caster_attack_compare.js) agrees sampled.',
    version: V_WARLORD,
    aUnitName: 'Dwarf Swordsmen',
    a: { weapon: 'magic', abilities: { creationCity: true, creationRacialBuilding: true } },
    bUnitName: 'Dwarf Swordsmen',
    expected: { dmgToA: 2.102, sdDmgToA: 1.430, dmgToB: 5.006, sdDmgToB: 1.944, regDmgToB: 5.006, sdRegDmgToB: 1.946 },
  },
  weaponUnderEvilPresenceNoEffectWarlord: {
    desc: 'Evil Presence on the creation city skips the Magic Perimeter block and the Sorcerer\'s Stone or Alchemist\'s Guild block (CreateUnit.CAS~"%AND (CITYENCHANT(C,CEMagicPerimeter)>-1)" and CreateUnit.CAS~"ORELEVEL=0;" blocks), and the Alchemist retort is held by no wizard (CLAUDE.md, *Purpose and scope*), so no completion of the city grants the Magic weapons the card states: the Weapon has no effect (CLAUDE.md, *Rulings*: the city-build Ruling) and the unit keeps Normal weapons, melee 1 at 30% = 0.300. Without Evil Presence the Magic Perimeter completes it: melee 1 at 40% = 0.400. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, weapon:'magic', hp:10, abilities: { creationCity: true, creationEvilPresence: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  weaponCompletionTicksBuiltWarlord: {
    desc: 'Weapon Magic on a custom card that leaves Built in a city unmarked (CLAUDE.md, *Rulings*: the city-build Ruling). The grant needs a city that built the unit, so the translation ticks Built in a city: the custom card\'s Barbarian unit is no generic unit and no Mechanical one, its owner holds no research a built unit reads, and no other creation control is marked, so `CreateUnit.CAS` changes nothing else; the city is completed with Magic Perimeter, which stores base `EncMagic` (CreateUnit.CAS~"%AND (CITYENCHANT(C,CEMagicPerimeter)>-1)"). Melee 1 at 30% + 10% = 0.400; Normal weapons give 0.300. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, weapon:'magic', hp:10 },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  weaponCompletionRaisesOreWarlord: {
    desc: 'Weapon Adamantium on a custom Barbarian card built in a city with no ore marked (CLAUDE.md, *Rulings*: the city-build Ruling). A Barbarian city cannot have the Alchemist\'s Guild, so Sorcerer\'s Stone alone gives ore level 0 and the translation puts one Adamantium tile in the city\'s range beside it: ore level 2 (CreateUnit.CAS~"IF (OREINRANGE(C,OreAdamantium)>0) %OR ( (LOGISTIC>0) %AND (OWNADAMANTIUM>0) ) THEN { ORELEVEL=2; }"), which stores base `EncMagic` and `EncAdamant`. No Lava Smelter or Natural Selection reads the ore. Melee 1 + 2 at 100% against defense 0 = 3.000, as apotheosisKeepsWeaponMaterialWarlord without Destiny; Normal weapons give 1.000. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, weapon:'adamantium', abilities: { creationCity: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  weaponCompletionBesideShrineWarlord: {
    desc: 'Weapon Magic on a custom card that marks Creation city: Shrine and leaves Built in a city and Pillar of Faith unmarked (CLAUDE.md, *Rulings*: the city-build Ruling). The Shrine states the city that built the unit, as Built in a city would, and of `CreateUnit.CAS` only the count of Pillar of Faith reads it (CreateUnit.CAS~"IF ISBUILT(C,BShrine) THEN"), so the creation the translation runs on each candidate (native_create_unit) leaves the record of the Shrine city but the grant where the completion adds Magic Perimeter, which stores base `EncMagic`. Melee 1 at 30% + 10% = 0.400, as weaponCompletionTicksBuiltWarlord; Normal weapons give 0.300. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, weapon:'magic', hp:10, abilities: { creationShrine: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  weaponCompletionUnderEnlightenmentNoEffectWarlord: {
    desc: 'Weapon Magic on a custom card that leaves Built in a city unmarked, whose owner holds Enlightenment (CLAUDE.md, *Rulings*: the city-build Ruling). Every city that built the unit would also give it base `EncDiscipline` (CreateUnit.CAS~"IF HASGLOBAL(W,GEEnlightenment)"), which the creation the translation runs on each candidate (native_create_unit) leaves beside the grant, so no completion ticks Built in a city: the Weapon has no effect and the unit keeps Normal weapons, melee 1 at 30% = 0.300, where weaponCompletionTicksBuiltWarlord gives 0.400. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, weapon:'magic', hp:10, abilities: { enlightenment: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  weaponMaterialDosThrownHasNoStrengthGateMoM: {
    summary: 'Adamantium weapons add +2 to melee and to a Thrown attack, even a Thrown of strength 0.',
    desc: 'The DOS material body admits the shared slot by type alone — `RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE || RAT_CLASS_BOULDER || bu->ranged_type == RAT_THROWN` (`unitcalc.c`, 131:0x8F089/0x8F09C/0x8F0A4) — and the `bu->ranged += quality - 1` inside it (131:0x8F0BA) makes no strength test, so adamantium\'s +2 lands on a Thrown slot whose input strength is 0. One figure at 100%: the Thrown phase deals 0 + 2 and the melee 3 + 2, for 7.0. (Gating the write on the slot\'s input strength would leave the Thrown attack at 0 for 5.0; mithril is quality 2 and reaches 5.0; a magic weapon is quality 1 and adds nothing, 3.0; no material at all is 3.0.)',
    version: V_MOM_131,
    a: { figs:1, atk:3, def:0, hp:20, rtbType:'thrown', rtb:0, weapon:'adamantium',
      toHitMod:70 },
    b: { atk:0, def:0, hp:40 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  weaponMaterialDosMissileHasNoStrengthGateMoM: {
    summary: 'Adamantium weapons turn a missile attack of strength 0 into a real ranged attack of 2.',
    desc: 'The Missile half of the same type-only gate (`unitcalc.c`, 131:0x8F089): a Missile slot at input strength 0 takes adamantium\'s +2 and becomes a real ranged attack of 2, fired at range 2 with no counter-attack, for 2.0 (at range 1 the engine makes the melee exchange instead: melee 3 + 2 = 5.0). (With the fabricated input-strength gate the slot stays at 0 and the card offers no ranged attack at all.) Paired with weaponMaterialDosThrownHasNoStrengthGateMoM, the Thrown half of the same gate.',
    version: V_MOM_131,
    a: { figs:1, atk:3, def:0, hp:20, rtbType:'missile', rtb:0, weapon:'adamantium',
      toHitMod:70 },
    b: { atk:0, def:0, hp:40 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  weaponMaterialDosThrownHasNoStrengthGateCoM1: {
    desc: 'CoM 1 compiles the same type-only gate at com1:0x8F070/0x8F083/0x8F08B and the same three writes at com1:0x8F0A1/0x8F0A5/0x8F0AF, so the MoM 1.31 result repeats: Thrown 0 + 2 beside melee 3 + 2 = 7.0, against 5.0 with the input-strength gate. It is also the control for weaponMaterialDosSecondarySkippedByFocusMagicCoM1, which is this fixture plus Focus Magic.',
    version: V_COM,
    a: { figs:1, atk:3, def:0, hp:20, rtbType:'thrown', rtb:0, weapon:'adamantium',
      toHitMod:70 },
    b: { atk:0, def:0, hp:40 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  weaponMaterialDosMeleeGateIsLiveRecordCoM1: {
    desc: 'The DOS material block gates its melee half on the *calculated* record in front of it: `if (bu->melee > 0)` wraps `bu->melee += quality - 1`, `Gold_Melee` and `melee_tohit++` (`unitcalc.c`, com1:0x8F03A). This unit has melee 0, so adamantium adds nothing to it and only CoM 1\'s Supreme Light does — melee 0 + 2 = 2 for 2.0. (Without the gate the material also lands, for melee 4 and 4.0; Supreme Light is what makes it visible at all, because it is the one CoM 1 effect that widens the terminal slot clamp for a melee-less unit.) Defense stays outside the gate in both engines: 2 from Supreme Light\'s trunc(6/3) plus adamantium\'s 2. The magical ranged 5 + 2 is Supreme Light\'s and moves either way — the DOS material body admits Missile, Boulder and Thrown only.',
    version: V_COM,
    a: { figs:1, atk:0, def:0, res:6, hp:20, rtbType:'magic_s', rtb:5, weapon:'adamantium',
      toHitMod:70, abilities: { supremeLight: true } },
    b: { atk:0, def:0, hp:40 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.weapon=adamantium':
        'Keep, and the absence is the rule under test: the DOS melee half is gated on the *calculated* melee being positive, and this card enters the block with melee 0, so the material is withheld and only Supreme Light\'s +2 lands. Drop the gate and the material\'s +2 joins it for 4.000. The material\'s other two arms are deliberately out of reach here - its Defence write is on the attacker in a one-way exchange, and the DOS secondary body admits Missile, Boulder and Thrown only, not the magic_s slot this card carries. weaponMaterialDosThrownHasNoStrengthGateCoM1 is the same engine with melee 3 > 0, where the material\'s +2 melee does land.',
    },
  },
  weaponMaterialDosSecondarySkippedByFocusMagicCoM1: {
    desc: 'Negative claim — the exclusion is the rule under test. CoM 1 alone wraps the whole secondary half of the material block in `if (!(ench_lo & UE_FOCUS_MAGIC))` (`unitcalc.c`, com1:0x8F095), so a Focus Magic unit takes none of its strength, display bonus or threshold even though the block runs before the conversion at com1:0x8F7E6 and the slot still carries its Thrown type. Only the melee half lands: 3 + 2 = 5.0. Its control is weaponMaterialDosThrownHasNoStrengthGateCoM1, the identical fixture without Focus Magic, which reaches 7.0; removing the exclusion from the calculator raises this fixture to 7.0 too, so the inertness is the engine\'s and not the fixture\'s.',
    version: V_COM,
    a: { figs:1, atk:3, def:0, hp:20, rtbType:'thrown', rtb:0, weapon:'adamantium',
      toHitMod:70, abilities: { focusMagic: true } },
    b: { atk:0, def:0, hp:40 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },

  // --- Wraith Form ---
  wraithFormGrantsWeaponImmunity: {
    summary: 'Wraith Form gives the defender Weapon Immunity against normal weapons.',
    desc: 'Wraith Form grants Weapon Immunity: normal melee 10 (100% hit) vs WI def 10 at 30% block → 7.0',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { wraithForm: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.012, sdDmgToB: 1.448 },
  },
  wraithFormBypassesWIMoM: {
    summary: 'Wraith Form on the attacker does not get it past the defender\'s Weapon Immunity.',
    desc: 'Wraith Form offense in MoM: no WI bypass yet, so normal unit + WF still meets enemy WI def 10 at 30% block → 7.0',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10, abilities: { wraithForm: true } },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.012, sdDmgToB: 1.448 },
    vacuity: {
      'a.ability.wraithForm':
        'Keep, and the absence is the rule under test: the bypass is a CoM-family rule, so MoM 1.31 leaves the weapon normal: the Wraith Form block of `BU_Apply_Specials` (native/unitcalc.c, 131:0x8F39A..0x8F3D3) makes no `Weapon_Plus1` write, so `Battle_Unit_Attack_Immunities` still sets the Weapon Immunity bit and `Battle_Unit_Defense_Special` (both native/attack_calls.c) floors the enemy defence at 10. wraithFormBypassesWICoM2 is the same card in CoM 2 and pins 10.000, which is what such a write would give here. The enchantment is not dead in this version - its defensive half, the Weapon Immunity the same block grants (131:0x8F3C2), is live, which wraithFormGrantsWeaponImmunity pins. Weapon Immunity is the live half here.',
    },
  },
  wraithFormBypassesWICoM2: {
    desc: 'Wraith Form offense in CoM2: unit attacks as though it had magic weapons, bypassing enemy WI',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { wraithForm: true } },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  rulerOfUnderworldBypassesWICoM2: {
    desc: 'Ruler of Underworld (CoM2): attacks count as magical for Weapon Immunity bypass, so 10 atk vs enemy WI deals full 10.0',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { rulerOfUnderworld: true } },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  rulerOfUnderworldPreservesMagicWICoM2: {
    desc: 'Ruler of Underworld (CoM2): a material-only Magic Weapon grant no longer bypasses the granted Weapon Immunity, so 10 magic atk vs def 0 still faces WI +8 → 2.0 dmg',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, weapon: 'magic' },
    b: { def:0, toBlkMod:70, hp:20, abilities: { rulerOfUnderworld: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.weapon=magic':
        "Keep, and the absence is the rule under test: the claim is that city-built magic weapons cannot bypass a Ruler of Underworld defender, so the grant has to be inert. `ApplyMagicWeapons` (native/caster/recalculate.c) sets the calculated magic-weapon flag only where no player other than the unit's owner holds King of the Underworld ($00598E6A..$00598E96), and the defender's owner holds it, which also gives the defender Wraith Form's Weapon Immunity in combat ($0059EB17, $0059EBA3). So 10 - 8 = 2.000; cityMagicWeaponBypassesWICoM2 is the same attacker against plain Weapon Immunity and pins 10.000.",
    },
  },
  rulerOfUnderworldOtherStripsMagicWeaponCoM2: {
    desc: "Ruler of Underworld held by a player owning neither side (CoM2): `ApplyMagicWeapons` sets EncMagic only where no player other than the unit's owner holds King of the Underworld ($00598E6A..$00598E96), so the city-built magic weapons no longer bypass Weapon Immunity's +8 and 10 atk deals 2.0 (10.0 in cityMagicWeaponBypassesWICoM2). The Caster.exe oracle agrees, enumerated.",
    rulerOfUnderworldOther: true,
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, weapon: 'magic' },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  cityMagicWeaponBypassesWICoM2: {
    desc: "City-built magic weapons (CoM2): the Philosopher's Stone city grants EncMagic, so 10 atk bypasses Weapon Immunity's +8 → 10.0 dmg",
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, weapon: 'magic' },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  cityMithrilWeaponCoM2: {
    desc: "City-built Mithril weapons (CoM2): Mithril ore in the Philosopher's Stone city's range adds 1 attack, so 10 atk vs def 0 → 11.0 dmg",
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, weapon: 'mithril' },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000 },
  },
  cityAdamantiumWeaponCoM2: {
    desc: "City-built Adamantium weapons (CoM2): Adamantium ore in the Philosopher's Stone city's range adds 2 attack, so 10 atk vs def 0 → 12.0 dmg",
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, weapon: 'adamantium' },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.000, sdDmgToB: 0.000 },
  },
  cityOrihalconResBonusCoM2: {
    desc: "City-built Orihalcon (CoM2): beside magic weapons, Orihalcon ore in range gives +1 resistance, so res 5 becomes 6 → death gaze 40% kill chance → 4 expected damage",
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, weapon: 'magic', armor:'orihalcon' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 4.899 },
  },

  // --- Metal Fires / Flame Blade / Fiery Blade ---
  metalFiresMelee: {
    version: 'mom_1.31',
    summary: 'Metal Fires gives the attacker +1 melee.',
    desc: 'Metal Fires +1 melee: base 1 atk + MF → 2 atk, 100% hit vs 0 def → E[dmg]=2.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { metalFires: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  metalFiresFantasticUnaffected: {
    version: 'mom_1.31',
    summary: 'Metal Fires does not affect a Fantastic unit: its melee stays 1.',
    desc: 'Metal Fires is non-Fantastic-only: a Fantastic Chaos unit keeps melee 1 instead of receiving +1.',
    a: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { metalFires: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.metalFires':
        'Keep, and the absence is the rule under test: Metal Fires is gated on a non-Fantastic unit, so a Fantastic card takes neither the melee +1 nor the secondary +1, and ablating the enchantment must leave 1.000. The live candidate is the Fantastic Chaos identity: metalFiresMelee is this fixture with its `identity` block removed and nothing else changed, and pins 2.000. The block states the same exclusion a second time for the magic-weapon upgrade, but that arm cannot move this number - the defender has no Weapon Immunity.',
    },
  },
  metalFiresFantasticMissileUnaffected: {
    version: 'mom_1.31',
    summary: 'Metal Fires does not boost a Fantastic unit\'s missile attack.',
    desc: 'Metal Fires does not boost a Fantastic unit\'s missile attack: strength 1 stays 1.',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10,
      identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { metalFires: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.metalFires':
        'Keep, and the absence is the rule under test: the same non-Fantastic gate withholds the whole block, so the secondary write that would admit a missile attack never runs and ablating the enchantment must leave 1.000. metalFiresMissile is this fixture with its `identity` block removed and nothing else changed, and pins 2.000; the Fantastic Chaos identity is the live candidate.',
    },
  },
  metalFiresFantasticThrownUnaffected: {
    version: 'mom_1.31',
    summary: 'Metal Fires boosts neither melee nor Thrown on a Fantastic unit.',
    desc: 'Metal Fires does not boost a Fantastic unit\'s melee or Thrown attacks: strength 1 + 1 deals 2.',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10,
      identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { metalFires: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.metalFires':
        'Keep, and the absence is the rule under test: the non-Fantastic gate withholds both halves at once, so melee 1 and Thrown 1 each stay where they are and ablating the enchantment must leave 2.000. metalFiresThrown is this fixture with its `identity` block removed and nothing else changed, and pins 4.000 - the two-channel spread is what separates this fixture from metalFiresFantasticUnaffected and metalFiresFantasticMissileUnaffected, which pin the halves singly.',
    },
  },
  metalFiresMissile: {
    version: 'mom_1.31',
    summary: 'Metal Fires gives the attacker\'s missile attack +1.',
    desc: 'Metal Fires +1 missile: base 1 + MF → 2 rtb, 100% hit vs 0 def → E[dmg]=2.0',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, abilities: { metalFires: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  metalFiresNotBoulder: {
    version: 'mom_1.31',
    summary: 'Metal Fires does not boost a boulder attack.',
    desc: 'Metal Fires does NOT boost boulder: base 1 boulder + MF → still 1 rtb → E[dmg]=1.0',
    a: { toHitMod: 70, rtbType:'boulder', rtb:1, hp:10, abilities: { metalFires: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the enchantment is the only feature the fixture configures, and the claim is that it does not reach a boulder slot.',
      'a.ability.metalFires':
        'Keep, and the absence is the rule under test: this card is not Fantastic, so Metal Fires does fire, but its secondary write admits missile and thrown alone and boulder is neither. The melee half beside it writes into an `atk` left at the default 0 (UNIT_DEFAULTS, fields.js) on a fixture that resolves a range-2 ranged exchange, so only that type test can move a number here. Widen it to boulder and the attack becomes 1 + 1 for 2.000, which metalFiresMissile - this fixture with `rtbType: \'missile\'` in place of `\'boulder\'` and nothing else changed - pins.',
    },
  },
  metalFiresThrown: {
    version: 'mom_1.31',
    summary: 'Metal Fires gives +1 to both the Thrown attack and melee.',
    desc: 'Metal Fires +1 thrown: atk 1+1=2, thrown 1+1=2, 100% hit vs 0 def → E[dmg]=4.0 (thrown+melee)',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, abilities: { metalFires: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  metalFiresWeaponUpgrade: {
    version: 'mom_1.31',
    summary: 'Metal Fires makes normal weapons magical, so Weapon Immunity does not apply.',
    desc: 'Metal Fires upgrades weapon to magic, bypassing WI: 1+1=2 atk (100% hit) vs def 0, WI skipped → E[dmg]=2.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { metalFires: true } },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  flameBladeMelee: {
    version: 'mom_1.31',
    summary: 'Flame Blade gives the attacker +2 melee.',
    desc: 'Flame Blade +2 melee: base 1 atk + FB → 3 atk, 100% hit vs 0 def → E[dmg]=3.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { flameBlade: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  flameBladeMissile: {
    version: 'mom_1.31',
    summary: 'Flame Blade gives the attacker\'s missile attack +2.',
    desc: 'Flame Blade +2 missile: base 1 + FB → 3 rtb, 100% hit vs 0 def → E[dmg]=3.0',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, abilities: { flameBlade: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  flameBladeThrown: {
    version: 'mom_1.31',
    summary: 'Flame Blade gives +2 to both the Thrown attack and melee.',
    desc: 'Flame Blade +2 thrown: atk 1+2=3, thrown 1+2=3, 100% hit vs 0 def → E[dmg]=6.0 (thrown+melee)',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, abilities: { flameBlade: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  // Flame Blade is SPELLDAT class 15 too, so it takes Holy Weapon's kind gate through its
  // own call site, and these two rows are that site's witnesses on a custom CoM 1 card.
  flameBladeCustomNormalCastCoM1: {
    desc: 'CoM 1 Flame Blade through the cast path on a custom card. Class 15 is Holy Weapon\'s dispatcher entry, so Flame Blade inherits its kind gate, which on CoM 1 is `type < 0x97` on the permanent record and on a card stating no byte reduces to `!fantastic`. Admitted on this non-Fantastic card, CoM 1\'s block adds +3 melee (the two MoM builds add +2): 9 dice at the ordinary 30%, E = 2.700, sd = sqrt(9*0.3*0.7) = 1.375. `flameBladeMelee` states the MoM +2; this is the CoM 1 statement of the +3 made through the gate that decides it.',
    version: V_COM,
    a: { atk:6, hp:20, abilities: { flameBlade: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.700, sdDmgToB: 1.375 },
  },
  flameBladeCustomFantasticRefusedCoM1: {
    desc: 'The same card permanently Fantastic. The derived `!fantastic` answers false, the class-15 gate refuses, and no melee point is written: 6 dice at 30%, E = 1.800, sd = 1.122. This is a second call site of the same predicate, not a restatement of the Holy Weapon pair - the Flame Blade handler asks it in its own `admit`. Applying the +3 without the gate would give 2.700.',
    version: V_COM,
    a: { atk:6, hp:20, identity: { baseRace:'Chaos', baseFantastic:true },
      abilities: { flameBlade: true } },
    b: { hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 1.122 },
  },
  flameBladeMetalFiresNoStack: {
    version: 'mom_1.31',
    summary: 'Flame Blade and Metal Fires do not stack: melee gets +2, not +3.',
    desc: 'Flame Blade + Metal Fires do not stack: only +2 melee applies (not +3). base 1 atk + FB → 3 atk, 100% hit vs 0 def → E[dmg]=3.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { flameBlade: true, metalFires: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.metalFires':
        'Keep, and the absence is the rule under test: Metal Fires does not apply while Flame Blade is on the card, so only Flame Blade\'s +2 lands and the melee stays 3. Drop that disjunct and Metal Fires\' +1 joins it for 4.000. flameBladeMelee is this fixture without Metal Fires and pins the same 3.000; metalFiresMelee is this fixture without Flame Blade and pins 2.000, so the pair brackets the non-stacking from both sides. The block states the same exclusion again for the magic-weapon upgrade, but that arm cannot move this number - the defender has no Weapon Immunity.',
    },
  },
  flameBladeMeleeCoM2: {
    desc: 'CoM2 Flame Blade +3 melee: 1 atk + FB → 4 atk, 100% hit vs 0 def → E[dmg]=4.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { flameBlade: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  flameBladeThrownNotBoostedCoM2: {
    desc: 'CoM2 Flame Blade does NOT boost thrown (helptext: missile only): melee 1+3=4, thrown 1 (unchanged), 100% hit vs 0 def → E[dmg]=5.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hp:10, abilities: { flameBlade: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  flameBladeCombatSummonedRefusedWarlord: {
    desc: 'Flame Blade is a group-15 record ([281] in Warlord), and group 15 is `SGUnitBuffNormalUnit`, whose gate reads the permanent `BaseUnits[].Fantastic` ($0053DC9A/$0053DCC5, F264.1). A Combat Summoned unit is permanently Fantastic — `CombatSummonUnit` writes the flag at $005CBFF2 unconditionally, before its RecalculateUnits call — so the cast is refused outright. The card is a Catapult, whose type is not Fantastic, made by Construct Catapult (a custom card\'s Combat Summoned has no effect, CLAUDE.md, *Rulings*): it keeps its melee 0 and gains no fire breath, 0.0. The same Catapult not marked Combat Summoned admits the cast, whose SFireBreath += 1 then hits (flameBladeMeleeWarlord pins that +1). This fixture is what stops the group-15 refusal being reachable only through a stated unit-type token.',
    version: V_WARLORD,
    aUnitName: 'Catapult',
    a: { abilities: { flameBladeWarlord: true, summonedInCombat: 'yes' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  flameBladeMeleeWarlord: {
    desc: 'Warlord Flame Blade +3 melee: 1 atk + FB → 4 atk at 100% hit vs 0 def. Combat-cast Flame Blade also does an unconditional SFireBreath += 1 (UnitCalc.CAS!NOTZEAL!+7..+10 ": Combat cast Flame Blade now nolonger buff rock type range attack but give fire breath+1 :" "}"), creating a strength-1 fire breath on a unit that had none; at the same 100% To Hit that adds 1 → E[dmg]=5.0. Without the ability the same unit deals 1.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10,
      abilities: { flameBladeWarlord: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  flameBladeMissileWarlord: {
    desc: 'Warlord Flame Blade +2 missile: 1 rtb + FB → 3 rtb, 100% hit vs 0 def → E[dmg]=3.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { flameBladeWarlord: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  flameBladeBoulderWarlord: {
    desc: 'Warlord Flame Blade does NOT boost boulder (helptext: rock bonus belongs to Fiery Fury): 1 rtb, 100% hit vs 0 def → E[dmg]=1.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'boulder' } }, hitChance:70, hp:10, abilities: { flameBladeWarlord: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the enchantment is the only feature the fixture configures, and the claim is that it does not reach a boulder channel.',
      'a.ability.flameBladeWarlord':
        'Keep, and the absence is the rule under test: the compiled Flame Blade block admits missile and thrown alone on Warlord, so a boulder Ranged channel takes nothing. Its melee half is gated on a melee attack existing and this card\'s `atk` is the default 0 (UNIT_DEFAULTS, fields.js), and the late script hook\'s +1 lands on Fire Breath (`UnitCalc.CAS`, "Combat cast Flame Blade now nolonger buff rock type range attack but give fire breath+1"), which a range-1 ranged exchange never fires - so the type test is the only thing left that could move the number. Widen it to boulder and the attack becomes 1 + 2 for 3.000, which flameBladeMissileWarlord - this fixture with `type: \'missile\'` in place of `\'boulder\'` and nothing else changed - pins. fieryFuryBoulderWarlord is the same card with Fiery Fury in place of Flame Blade, and reaches 3.000 on a boulder because that effect\'s test admits every physical ranged type.',
    },
  },
  flameBladeThrownWarlord: {
    desc: 'Warlord Flame Blade: +3 melee and +2 thrown, plus the unconditional SFireBreath += 1 at UnitCalc.CAS!NOTZEAL!+7..+10 ": Combat cast Flame Blade now nolonger buff rock type range attack but give fire breath+1 :" "}" that creates a strength-1 fire breath from the empty breath field. atk 1+3=4, thrown 1+2=3, created breath 1, all at 100% hit → E[dmg]=8.0. Without the ability the same unit deals 2.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hp:10, abilities: { flameBladeWarlord: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  flameBladeFireBreathWarlord: {
    desc: 'Warlord Flame Blade +1 fire breath: 1 + FB → 2 breath, 100% hit + melee atk 1+3=4 → E[dmg]=6.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:1, type:'fire' } }, hp:10, abilities: { flameBladeWarlord: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  flameBladeCreatesFireBreathWarlord: {
    desc: 'Warlord combat Flame Blade creates Fire Breath 1 from an empty field: melee 1+3=4 plus breath 1 at 100% hit → E[dmg]=5.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { flameBladeWarlord: true } },
    b: { def:0, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  fieryFuryMeleeWarlord: {
    desc: 'Warlord Fiery Fury +3 melee (regular unit): 1 atk + FF → 4 atk, 100% hit vs 0 def → E[dmg]=4.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { fieryFury: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  fieryFuryMissileWarlord: {
    desc: 'Warlord Fiery Fury +2 missile (regular unit): 1 rtb + FF → 3 rtb, 100% hit vs 0 def → E[dmg]=3.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { fieryFury: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  fieryFuryBoulderWarlord: {
    desc: 'Warlord Fiery Fury +2 boulder (regular unit): 1 rtb + FF → 3 rtb, 100% hit vs 0 def → E[dmg]=3.0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'boulder' } }, hitChance:70, hp:10, abilities: { fieryFury: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  fieryFuryThrownWarlord: {
    desc: 'Warlord Fiery Fury: +3 melee + +2 thrown (regular). atk 1+3=4, thrown 1+2=3 → E[dmg]=7.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hp:10, abilities: { fieryFury: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  fieryFuryNoBreathBonusWarlord: {
    desc: 'Warlord Fiery Fury does NOT boost fire breath (elemental). breath 1 + 0 = 1, melee 1+3=4 → E[dmg]=5.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:1, type:'fire' } }, hp:10, abilities: { fieryFury: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  fieryFuryFantasticNoStatBonus: {
    desc: 'Warlord Fiery Fury on a fantastic creature: no stat bonuses (only First Strike + Chaos conversion). atk stays 1 → E[dmg]=1.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { fieryFury: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.fieryFury':
        'Keep: Fiery Fury writes calculated EncFlameBlade for a non-Fantastic target. The compiled Flame Blade consumer applies the one melee bonus, so an existing permanent or combat blade does not stack another bonus. The Fantastic branch does not write this flag.',
    },
  },
  fieryFuryFantasticFirstStrike: {
    desc: 'Warlord Fiery Fury on fantastic gives First Strike: A kills B before B can swing. atk 5 + FS, B atk 5 no FS, B has 5 HP → A wins unscathed → dmgToA=0, dmgToB=5.0',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, figs:1, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { fieryFury: true } },
    b: { atk:5, hitChance:70, def:0, hp:5, figs:1 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  // Fiery Fury's First Strike is the THEN arm's own write in UnitCalcPre.CAS, so Temporal
  // Twist's clear in UnitCalc.CAS removes it. A grant made after the clear would survive it
  // (dmgToA 0).
  fieryFuryFantasticFirstStrikeStrippedByTemporalTwistWarlord: {
    desc: 'Warlord Fiery Fury on a fantastic unit sets First Strike (UnitCalcPre.CAS!NOTHERO!+7 "SETSTAT(U,AFirstStrike,0,1);"), and Temporal Twist, in UnitCalc.CAS, clears it (UnitCalc.CAS!NOHURRICANE!+5 "SETSTAT(U,AFirstStrike,0,0);"). Without First Strike B counters: atk 5 at 100% vs def 0 → dmgToA 5, and A\'s 5 takes B\'s 5 HP → dmgToB 5.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, figs:1, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { fieryFury: true, temporalTwist: true } },
    b: { atk:5, hitChance:70, def:0, hp:5, figs:1 },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  fieryFuryFantasticChaosConversion: {
    desc: 'Warlord Fiery Fury on a fantastic non-undead creature converts it to Chaos: Chaos Surge (count 1, Warlord) then grants +3 melee. atk 1 + ChaosSurge(3) = 4 → E[dmg]=4.0',
    version: V_WARLORD,
    chaosSurge: 1,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { fieryFury: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  fieryFuryUndeadNoChaosConversion: {
    desc: 'Fiery Fury\'s Chaos write applies to every base-fantastic unit and carries no undead test (UnitCalcPre.CAS!NOTHERO!+3..+9 "IF (GETENCHANTMENTFLAG(U,EncFieryFury,0)=0) THEN { GOTO" "} ELSE {"); the undead exclusion comes later, from the compiled aggregate Undead normalization that forces race := 20 (Units.RecalculateUnits.pas, $0059FBD0..$0059FD93). So the Undead flag, not the Death realm, is what keeps this unit off the Chaos realm and out of Chaos Surge: atk stays 1 → E[dmg]=1.0. Dropping only the Undead flag gives 4.0, matching the sibling fieryFuryFantasticChaosConversion, so the pair brackets the rule.',
    version: V_WARLORD,
    chaosSurge: 1,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { fieryFury: true, undeadEarlier: 'raised' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.fieryFury':
        'Keep. Both of the enchantment\'s arms are already answered on this card, so ablating it cannot move the number: the stat package needs a non-Fantastic permanent record and this unit is base-Fantastic, while the Chaos realm its THEN arm writes in the early script hook (ending at UnitCalcPre.CAS!NOFIERYFURY!) is overwritten by the Undead normalization\'s race Death ($0059FBD0), which runs after it, so Chaos Surge finds no Chaos unit and pays nothing. The live half is the Undead flag, which is what the fixture measures. Run the race write after the Undead normalization and the Chaos Surge melee bonus lands for 4.000 - the value fieryFuryFantasticChaosConversion pins on a base-Fantastic card that does reach the Chaos realm, differing from this one in two fields: `unitType` fantastic_nature rather than fantastic_death, and no `undead`.',
    },
  },
  fieryFurySanctifyNoChaosConversionWarlord: {
    desc: 'Sanctify overrides Fiery Fury\'s Chaos write from a different source line (UnitCalcPre.CAS!NODOMAINOFENCHANTER!+6 "SETSTAT(U,SRace,0,RCLife);") than the Undead normalization does: the unit ends Life rather than Chaos, so Chaos Surge does not reach it and atk stays 1 → E[dmg]=1.0. Dropping Sanctify gives 4.0.',
    version: V_WARLORD,
    chaosSurge: 1,
    a: { atk:1, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { fieryFury: true, sanctify: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.fieryFury':
        'Keep. Same shape as fieryFuryUndeadNoChaosConversion, with the override coming from the other source: the stat package needs a non-Fantastic permanent record and this unit is base-Fantastic, while the Chaos realm the Fiery Fury block writes (ending at UnitCalcPre.CAS!NOFIERYFURY!) is replaced by Sanctify\'s race Life, written later, so Chaos Surge finds no Chaos unit and pays nothing. Ablating Fiery Fury changes neither answer; Sanctify is the live half, and fieryFuryFantasticChaosConversion is this fixture with Sanctify removed and nothing else changed, pinning 4.000.',
    },
  },
  fieryFuryWeaponImmunityBypass: {
    desc: 'Warlord Fiery Fury bypasses Weapon Immunity (effective weapon → magic). atk 4+3=7 hits WI 10 def 0+10=10 normally but bypass leaves def 0 → E[dmg]=7.0',
    version: V_WARLORD,
    a: { atk:4, hitChance:70, hp:10, abilities: { fieryFury: true } },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the defender\'s flag has to be unable to add anything, or there is no bypass. Fiery Fury\'s package makes the attack magic, so no Weapon Immunity bonus is added and the melee 4 + 3 lands whole; without it, Weapon Immunity\'s +10 Defence meets the 7-strength attack. Fiery Fury is the live candidate.',
    },
  },

  // --- Spirit Link (Warlord, Conjurer signature) ---
  spiritLinkExorciseImmuneWarlord: {
    desc: 'Spirit Link: spirit-linked fantastic_death is no longer fantastic for targeting, so Exorcise −4 cannot affect it — only physical 1 atk lands → 1.0 (vs 10.0 without Spirit Link)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -4 } },
    b: { figs:2, def:0, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { spiritLink: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.exorcise':
        'Keep, and the absence is the rule under test: `ApplyAttack` makes the Exorcise roll only against a target whose calculated `Fantastic` is set (the gate of its roll at $005B2ABF; native/caster/apply_attack.c), the record the recalculation finished. Spirit Link clears Fantastic in the late script hook (UnitCalc.CAS!NOTICEAGE!+3 "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }"), which is the identity a combat-time classification reads, so there is no banish roll for the ablation to remove and only the physical melee 1 lands. Spirit Link is the live half: without it the base fantastic_death survives to that read and the -4 fires.',
    },
  },
  spiritLinkWeaponImmunityBypassWarlord: {
    desc: 'Spirit Link: phase c grants magical attacks while the unit is still fantastic; phase d then clears Fantastic without clearing EncMagic. The spirit-linked attacker therefore still bypasses Weapon Immunity and deals 10.0.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { spiritLink: true } },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is about *when* the EncMagic flag is read, and no feature the fixture could give up moves that read. The attacker is Fantastic where the flag is taken either way - it is base-Fantastic through `unitType`, and dropping that to normal leaves Spirit Link\'s own early-hook assertion (ending at UnitCalcPre.CAS!NOSPIRITLINK!) standing in its place - so both attacker-side candidates leave 10.000, and the defender\'s Weapon Immunity has nothing to add once the flag is set.',
      'a.ability.spiritLink':
        'Keep, and the ordering is the rule under test: EncMagic\'s Fantastic arm is read in the compiled magic calculation, and Spirit Link\'s clearing write (UnitCalc.CAS!NOTICEAGE!+3 "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }") comes after it in the late script hook, so the `EncMagic` flag its Fantastic arm sets ($005A123B..$005A1269, native/caster/recalculate.c) stands, and `ApplyAttack` passes it as `EffectiveDefense`\'s `ismagic` ($005B292A; native/caster/apply_attack.c). Ablating the enchantment removes the clear along with the assertion and can never show that; the position is what does. Take the flag from the finished identity instead and the attack is no longer magical, Weapon Immunity holds and Warlord\'s `WeaponImmunityDefenseBonus` +10 (`EffectiveDefense`, $0059681A) meets a 10-strength attack against Defence 0 at a 100% block chance. Spirit Link is not the source of the Fantastic this read finds, only of the later clear; spiritLinkExorciseImmuneWarlord is where the same clearing write is the live half.',
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the defender\'s flag has to be unable to add anything, or there is no bypass. `EffectiveDefense`\'s Weapon Immunity test is `not ismagic and weaponimmunity` ($0059681A; native/caster/apply_attack.c), and `ismagic` is set here, so the bonus never lands, leaving the melee 10 whole. Removing the flag reaches the same 10.000 through the other term of that conjunction instead.',
    },
  },
  spiritLinkBlessNoBonusWarlord: {
    desc: 'Spirit Link: a spirit-linked fantastic_chaos missile attacker grants the enemy no anti-Chaos Bless bonus, and neither does any other Warlord unit attack. The defence half needs `ismagic2` and `spellid > 0` with a Chaos or Death realm (`EffectiveDefense`\'s Bless test, $005966B8..$00596700), and `ApplyAttack` passes `spellid` 0 on every call, melee, ranged, breath, thrown and gaze ($005B292A; native/caster/apply_attack.c), so no missile configuration can reach it; only `DamageSpell`\'s calls pass a spell (Immolation\'s and Wall of Fire\'s), and Spirit Link does not participate there. missile 10 vs def 0 → 10.0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:10, type:'missile' } }, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { spiritLink: true } },
    b: { def:0, toBlkMod:70, res:5, hp:10, abilities: { bless: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  spiritLinkResistanceWarlord: {
    // Spirit Link gives Res 5+2=7, Stoning Gaze −3 → effRes 4, pFail 0.6. One defending figure
    // at 10 HP → 6.000. No hidden physical gaze component is added: CoM2 and Warlord carry gazes
    // as save-modifier stats with no attack-strength slot, so there is nothing to roll.
    desc: 'Spirit Link: +2 Resistance. Stoning Gaze −3 vs Res 5+2=7 → effRes 4, pFail 0.6 → 6.0 damage; Warlord has no hidden gaze component',
    version: V_WARLORD,
    a: { hp:10, abilities: { stoningGaze: -3 } },
    b: { res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { spiritLink: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 4.899, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 6.000, sdIrrDmgToB: 4.899 },
  },
  spiritLinkCastResetsLevelWarlord: {
    desc: 'Spirit Link’s cast puts a fantastic creature back to Recruit: `SETSTAT(TU,ALevel,1,1)` at OLSpell.CAS!NOTAIRSUPPORT!+10 "SETSTAT(TU,ALevel,1,1);", under the same `IF BASEFANTASTIC(TU)` as the Fantastic clear, and writing the base level "also sets experience to the amount required for that level" (MASTER.CAS~"ALevel=26;"). A marked enchantment is a cast that landed, so the stated Elite is the pre-cast record and the cast discards it, as Rust discards the weapon control\'s material. atk 1, 100% hit vs def 0 → 1.0, where the same card without the enchantment reaches 1.0 by the other route, the level ladder\'s Fantastic exclusion.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, level:'elite', identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { spiritLink: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.spiritLink':
        'Keep, and the inertness is the rule under test: the two routes to Recruit meet on this card. With the enchantment the cast’s own level write does it; without it the permanent record stays Fantastic and the level ladder\'s Fantastic exclusion does it instead. Ablating the enchantment therefore cannot move the number, and that it cannot is the claim. a.unitType is the live half: dropped to normal, neither route fires and the Elite ladder row survives for 3.000.',
      'a.level=elite':
        'Keep for the same reason and from the other side: the field is what the cast discards, so ablating it to normal reaches the same 1.000 by construction. Its presence is what makes the discard visible at all — with the card already at Recruit the step would write the value that stands there. The cast’s Fantastic clear is the live half of badMoonSkipsDestinyPermanentFantasticCoM2’s Warlord sibling and of rustAppliesToSpiritLinkedFantasticWarlord; it is not the loadout gate’s, which reads the record four phases earlier.',
    },
  },
  apotheosisKeepsWeaponMaterialWarlord: {
    desc: 'The material is a stored flag the creation city writes once (the Weapon\'s grant, which the translation completes with Sorcerer\'s Stone beside the Adamantium in range: CreateUnit.CAS~"IF (ORELEVEL>1) THEN { SETENCHANTMENTFLAG(U,EncAdamant,ABase,1); }"), and no block in either engine family gates the read on Fantastic: `Caster.exe` reads `BaseUnits[i].EnchantmentFlags[EncMagic] or EncMithril or EncAdamant` ($00598D91) and the DOS builds `_UNITS[si].mutations & UM_WEAPON_QUALITY_MASK`. Destiny’s permanent identity write, `B.race := 19; B.Fantastic := True` ($0059A390), touches no material flag, so a normal unit that was equipped when it was built stays equipped after the cast: the material is written when the unit is built, before Destiny. Destiny doubles the melee first (atk 1 → 2) and the weapon material adds adamantium’s +2 behind it (→ 4): 100% hit vs def 0 → 4.0. Both named features are live — without Destiny the same card reaches 3.0, without the material 2.0. A gate read after the cast would give 2.0, discarding a material the cast never writes. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, weapon:'adamantium', abilities: { apotheosis: true,
      creationCity: true, creationAdamantiumSquares: 1 } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  spiritLinkApotheosisKeepsPermanentFantasticWarlord: {
    desc: 'The two permanent identity writes on one card, and the order between them is what the number measures. Spirit Link’s cast clears the flag once — `SETSTAT(TU,AFantastic,1,0)` (OLSpell.CAS!NOTAIRSUPPORT!+9 "SETSTAT(TU,AFantastic,1,0);") — while Apotheosis’ `B.race := 19; B.Fantastic := True` ($0059A390) is a write the recalculation re-makes on every pass, so it stands behind Spirit Link\'s clear and the permanent record the recalculation reads is Fantastic. Bad Moon is the probe: its `(not B.Fantastic)` arm ($005A273C) therefore refuses the unit and the −3 Resistance is never written. res 6 + 2 (Spirit Link’s cast) + 4 (Apotheosis) = 12, Stoning Gaze −3 → effRes 9 → pFail 0.1 against hp 10 × 2 (Apotheosis) = 20 → 2.0. Ordering the two writes the other way round would leave the permanent record non-Fantastic, Bad Moon would land for res 9 → effRes 6 → 0.4 → 8.0, and this is the only fixture in the corpus that marks both. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { hp:10, abilities: { stoningGaze: -3 } },
    b: { res:6, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { spiritLink: true, apotheosis: true } },
    badMoon: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 6.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 2.000, sdIrrDmgToB: 6.000 },
    vacuity: {
      'b.ability.badMoon':
        'Keep, and the absence is the rule under test: Bad Moon\'s block carries `(not B.Fantastic)` ($005A273C, Units.RecalculateUnits.pas), and Apotheosis’ permanent write re-asserts that flag behind Spirit Link’s clear, so the −3 Resistance is never written. Bad Moon has to be on the card for the exclusion to be what is measured, and it is what makes the order of the two writes observable at all: swap them and this fixture reads 8.000. Both other marks are live — without Spirit Link’s +2 Resistance the card reads 6.000, and without Apotheosis the clear stands, Bad Moon lands, and it reads 8.000 by the other route.',
    },
  },

  // --- Chaos Channels ---
  ccDefense131: {
    summary: 'Game bug: Chaos Channels\' armor outcome gives +6 defense instead of the intended +3.',
    desc: 'Chaos Channels Defense (MoM 1.31): +6 def bug → 7 atk 100% hit vs def 0+6=6 at 30% block → 7 − 1.8 = 5.2 (6.1 at the intended +3)',
    version: V_MOM_131,
    a: { atk:7, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { ccDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.207, sdDmgToB: 1.121 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - the version suffix carries no capital to break on, so camelTokens splits the key into `cc`/`defense131` and the candidate\'s `cc`/`defense` is not a contiguous run inside it. The feature is live: without Chaos Channels the 7 hits meet no defence at all.',
    },
  },
  ccDefenseFixed: {
    desc: 'Chaos Channels Defense (CP 1.60): the demon-skin armor adds 3 defense (160:0x8F6E2) once, since CP 1.60 passes the stat recompute\'s BU_Apply_Specials call no mutations (`Reference docs/MoM binary analysis.md`, *BU_Apply_Specials runs twice*), where 1.31 adds it twice (ccDefense131). A DOS card states no To Block modifier, so 7 hits at 100% meet three defense dice at 30% (faces 8 to 10 of Random(10), 153/512): 6.104. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:7, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { ccDefense: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 6.104, sdDmgToB: 0.793 },
  },
  ccFireBreathBasic: {
    summary: 'Chaos Channels\' Fire Breath outcome gives the attacker Strength 2 Fire Breath before melee.',
    desc: 'Chaos Channels Fire Breath 2: atk 1 melee + breath 2 (forced), 100% hit → 3 dmg',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  ccFireBreathAfterLevelMoM: {
    summary: 'Chaos Channels\' Fire Breath stays 2 on an Elite unit; it gets no level bonus.',
    desc: 'Chaos Channels Fire Breath (MoM 1.31) is written inside BU_Apply_Specials at 0x8F720, after the level bonus, and it assigns the shared slot rather than adding to it — so an elite unit breathes 2, not 2 + the elite ranged bonus. Elite melee 1 + 2 = 3 plus breath 2 → 5 dmg (7 if the assignment ran before the level bonus; a normal-level unit deals 3).',
    version: V_MOM_131,
    a: { atk:1, level:'elite', toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  ccFireBreathCoM: {
    desc: 'Chaos Channels Fire Breath 4 in CoM: atk 1 melee + breath 4 → 5 dmg',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  ccFireBreathReplacesThrown: {
    summary: 'Chaos Channels\' Fire Breath replaces the unit\'s Thrown 3 with Fire Breath 2.',
    desc: 'Chaos Channels Fire Breath (MoM 1.31): base Thrown 3 is admitted at the signed ceiling and replaced by Fire Breath 2, so melee 1 + breath 2 = 3 dmg',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:3, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  ccFireBreathRejectsPositiveThrownCP: {
    desc: 'Chaos Channels Fire Breath (CP 1.60): the base Thrown 3 exceeds the patched ceiling of 0 (160:0xA4E4F..0xA4E5E), so the outcome is one the engine\'s draw never produces for this unit, and by the Rulings the request is refused. The unit stays non-Chaos, so the Chaos node aura gives it nothing: melee 1 + Thrown 3 at 100% = 4. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:3, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    nodeAura: 'chaos',
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  ccFireBreathRepeatsAtRecompute131: {
    summary: 'A Chaos node raises Chaos Channels\' melee by 2, but its Fire Breath is reset to 2.',
    desc: 'MoM 1.31 passes the mutations byte whole to the recompute\'s second BU_Apply_Specials call (131:0x90A1D), so the fire-breath block assigns the shared slot a second time, after the Chaos node aura has already raised it. Melee 1 + 2 (aura, on the Chaos identity Chaos Channels grants) = 3, plus breath 2 → 5 dmg; 7 if the second assignment is missing and the aura keeps its +2 on the slot, which is what CP 1.60 does once its zeroed mutations byte stops the repeat.',
    version: V_MOM_131,
    nodeAura: 'chaos',
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  ccFireBreathRecomputeFixedCP: {
    desc: 'The same fixture on CP 1.60, which passes the stat recompute\'s BU_Apply_Specials call no mutations, so the fire-breath block (160:0x8F728) does not run again after the Chaos node aura: the aura\'s +2 on melee (160:0x8FF6F) and on the breath (160:0x8FF97) stands, giving melee 3 + breath 4 = 7 against 1.31\'s 5. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    nodeAura: 'chaos',
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  ccFireBreathCoexistsWithLightningCoM2: {
    // `Caster.exe` $00599EE8 does `firebreath += 4` and writes no other
    // attack field, and the CoM2 manual says CC "can still add Fire Breath to units that have
    // Thrown, Gaze or Lightning Breath". CoM2's channels are independent, so both fire.
    desc: 'Chaos Channels in CoM2 adds Fire Breath alongside an existing Lightning Breath: melee 1 + lightning 5 + fire 4 = 10',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { lightningBreath: { strength:5, type:'lightning' } }, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  ccFireBreathCoexistsWithGazeCoM2: {
    // The gaze does not suppress the breath. Defender Resistance 20 against a −3 gaze puts the
    // kill roll out of reach, so this isolates the grant: melee 1 + fire breath 4 = 5.000, where
    // a suppression would give melee 1 alone.
    desc: 'Chaos Channels in CoM2 adds Fire Breath to a unit that already has a Stoning Gaze: melee 1 + breath 4 = 5 (1 if the gaze wrongly suppresses the grant)',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { ccFireBreath: true, stoningGaze: -3 } },
    b: { res:20, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  ccFireBreathVsFireImmunity: {
    version: 'mom_1.31',
    summary: 'Fire Immunity blocks Chaos Channels\' Fire Breath; only the melee hit lands.',
    desc: 'CC Fire Breath vs Fire Immunity: breath blocked (def 50) → melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10, abilities: { fireImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.001 },
    vacuity: {
      'a.ability.ccFireBreath':
        'Keep. Inert as a consequence of the assertion: Fire Immunity has already closed the channel the grant writes, so removing the grant cannot move the number. The grant sets the shared slot\'s type to fire at the MoM strength 2 (the `UM_CHAOS_CHANNELS_BREATH` block of `BU_Apply_Specials`, native/unitcalc.c, 131:0x8F720..0x8F738), `Battle_Unit_Attack_Immunities` puts Fire Immunity\'s bit among a fire breath\'s attack immunities (131:0x991D0, 0x991D2), and `Battle_Unit_Defense_Special` (both native/attack_calls.c) returns Defence 50 for a defender carrying a bit of them (131:0x9A652..0x9A66E, 0x9A78D) - the breath contributes 0 either way and only the melee 1 lands. Fire Immunity is the live half: ccFireBreathBasic states the same two units without it and pins 3.000.',
    },
  },
  ccBypassWeaponImmunity: {
    version: 'mom_1.31',
    summary: 'Chaos Channels makes the unit a Chaos creature, so Weapon Immunity does not apply.',
    desc: 'CC unit attacks Weapon Immune: CC makes unit fantastic_chaos, so WI does not apply → 3 dmg',
    a: { atk:3, toHitMod:70, hp:10, abilities: { ccDefense: true } },
    b: { hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the defender\'s flag has to be unable to add anything, or there is no bypass. The Chaos Channels armor block of `BU_Apply_Specials` has made this attacker a Chaos creature (`bu->race = rt_Chaos`, 131:0x8F6FE), so the preparation pass\'s rebuild (`FUN_6C5C7`, native/combat_start.c) finds the race already written and its `BU_Construct` (native/unitcalc.c) raises the attacker\'s `Weapon_Plus1` to 1 (131:0x8F270). `Battle_Unit_Attack_Immunities` then sets no Weapon Immunity bit, so `Battle_Unit_Defense_Special`\'s Weapon Immunity test never fires and 1.31\'s floor of 10 (131:0x9A784, both native/attack_calls.c) never runs - Defence stays 0 and the melee 3 lands whole. Removing the flag reaches the same 3.000 with no Weapon Immunity on the defender for that test to match. Chaos Channels is the live half here; its own +6 Defence lands on the attacker, which never has to defend on this card.',
    },
  },
  ccNodeAuraChaos: {
    version: 'mom_1.31',
    summary: 'Chaos Channels makes the unit a Chaos creature, so a Chaos node gives it +2 melee.',
    desc: 'CC unit benefits from Chaos Node aura: +2 atk. 1 atk + CC (fantastic_chaos) + chaos node aura → 3 atk, 100% hit → 3 dmg',
    nodeAura: 'chaos',
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  // The modern Chaos Channels breath block *adds* 4 to an existing Fire Breath rather than
  // assigning it (`Caster.exe` $00599F3E), but the cast cannot reach that case: `@Spells@ChaosChannelsEffect` never draws Breath for a unit whose base
  // `firebreath > 0` (F346 $005C4234), and the helper is the only writer of the flag a stated mark
  // stands for. Every origin that could still set the flag on a
  // fire-breather (Warlord's Chaos' Blessing creation, Chaos Boon, a Mystic Surge draw) is outside
  // the calculator's inputs, and Doom Mastery is ruled absent (CLAUDE.md). The pair states the refusal, one fixture per
  // build, since both builds ship the one `Caster.exe`.
  ccFireBreathRefusedOnFireBreatherCoM2: {
    desc: 'Chaos Channels cannot draw Breath for a unit with a base Fire Breath (CoM2): `ChaosChannelsEffect` excludes Breath while base firebreath > 0 (F346 $005C4234), so the stated Breath outcome is refused and the unit keeps melee 1 + its own fire breath 3 = 4 at 100%. Admitted, the block would add 4 and deal 8.',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:3, type:'fire' } }, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  ccFireBreathRefusedOnFireBreatherWarlord: {
    desc: 'The same refusal on Warlord, which ships the same `Caster.exe`: base firebreath 3 excludes the Breath outcome, so melee 1 + fire breath 3 = 4. Admitted, 8.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:3, type:'fire' } }, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  ccFireBreathRefusedOnRangedCoM2: {
    desc: 'Chaos Channels cannot draw Breath for a unit with a base ranged attack while `CCRangedFBAllowed` is 0 (F346 $005C4266/$005C4275; both builds\' MODDING.INI:439 ship 0), so the Breath outcome is refused and the melee attack deals 1 at 100%. Admitted, the block would create a fire breath of 4 and deal 5.',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { ranged: { strength:2, type:'missile' } }, hp:10, abilities: { ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  ccFlightRefusedOnFlyerWarlord: {
    desc: 'Chaos Channels cannot draw Flight for a unit whose base record flies (F346 $005C41C7): the Flight outcome is refused, the unit stays a normal Barbarian, and Warp Reality charges its -20% To Hit: 10% of melee 1 = 0.1. Admitted, the unit would be Chaos, exempt, and deal 0.3.',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { flying: true, enchantment_flying: false, ccFlight: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.300 },
  },
  ccDefenseRefusedFantasticCoM2: {
    desc: 'Spell 93 refuses a permanently Fantastic target (`SPTMustBeNormal`, F346 $0053DD65), so a Fantastic Nature defender marked CC:+Defense keeps Defense 0 and takes the full 3 at 100%. Admitted, its +3 Defense at 100% To Block would stop all 3.',
    version: V_COM2,
    a: { atk:3, hitChance:70, hp:10 },
    b: { identity: { baseFantastic: true, baseRace: 'Nature' }, def:0, toBlkMod:70, hp:10, abilities: { ccDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  ccDefenseAdmittedNormalCoM2: {
    desc: 'The admitted sibling of ccDefenseRefusedFantasticCoM2: a normal Barbarian defender is not Fantastic, so the [93] request is admitted, the helper writes the overland EncCCArmor, and its +3 Defense at 100% To Block stops all 3 = 0.',
    version: V_COM2,
    a: { atk:3, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { ccDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  ccDefenseBeforeFireBreathCoM2: {
    desc: 'Two outcomes marked together: one [93] cast writes one flag, and once it is in the calculated record spell 93 refuses the next (`SPTAlreadyHasBuff`, F346 $0053E408). The request order is the assumed cast order (CLAUDE.md, *Current stat derivation*), Defense first, so Breath is refused and the unit deals melee 1 at 100% = 1. Both landing would deal 5.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { ccDefense: true, ccFireBreath: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  ccDefenseBeforeSpiritLinkRefusedWarlord: {
    desc: 'Order (Warlord): the Chaos Channels outcomes are the first conversion and Spirit Link a later one (CLAUDE.md, Rulings), so spell 93\'s `SPTMustBeNormal` reads the permanent Fantastic before Spirit Link clears it, and CC Defense is refused on the Fantastic Nature defender: Defense stays 0 and it takes 3. ccDefenseRefusedFantasticWarlord is the same card without Spirit Link. The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, hp:10 },
    b: { identity: { baseFantastic: true, baseRace: 'Nature' }, def:0, toBlkMod:70, hp:10, abilities: { spiritLink: true, ccDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  ccDefenseRefusedFantasticWarlord: {
    desc: 'Spell 93 refuses a permanently Fantastic target on Warlord too (same `Caster.exe`, F346 $0053DD65): Defense stays 0 and the defender takes 3.',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, hp:10 },
    b: { identity: { baseFantastic: true, baseRace: 'Nature' }, def:0, toBlkMod:70, hp:10, abilities: { ccDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },

  // --- Lucky ---
  luckyToHit: {
    version: 'mom_1.31',
    summary: 'Lucky raises the attacker\'s melee to-hit from 30% to 40%.',
    desc: 'Lucky To Hit: 1 atk, base 30% + Lucky +10% = 40% hit vs 0 def → E[dmg] = 0.4',
    a: { atk:1, hp:10, abilities: { lucky: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  luckyToHitRanged: {
    version: 'mom_1.31',
    summary: 'Lucky raises the attacker\'s missile to-hit from 30% to 40%.',
    desc: 'Lucky To Hit Ranged: missile 1 atk, base 30% + Lucky +10% = 40% hit vs 0 def → 0.4',
    a: { rtbType:'missile', rtb:1, hp:10, abilities: { lucky: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  luckyToBlock: {
    version: 'mom_1.31',
    summary: 'A Lucky defender blocks at 40%, and also cuts the attacker\'s melee to-hit by 10%.',
    desc: 'Lucky To Block: 1 atk 90% hit (v1.31 Lucky penalty) vs def 1, 40% block → 0.9×0.6 = 0.54',
    a: { atk:1, toHitMod:70, hp:10 },
    b: { def:1, hp:10, abilities: { lucky: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.540, sdDmgToB: 0.498 },
  },
  darkForceDamageTakenCoM2: {
    summary: 'A CoM2 custom unit with Dark Force gets +10% To hit and +10% To block, and its Damage Taken is its damage at the click.',
    desc: "CoM2 `UNITS.INI` `DarkForce` adds 10 to `hitchance` and `defendchance` in `RecalculateUnits` ($0059DEE6..$0059DF47): A's melee 5 at 80% against Defense 0 deals 4.000. B's counter of 7 at 100% meets A's Defense 2 at 80% To block, 7 - Bin(2, 0.8), and A holds 10 - 4 = 6 HP: 5 with probability 0.64, else 6, mean 5.360. `CombatEndTurn`'s Dark Force damage before the click ($005BCBB0) is part of the card's Damage Taken (CLAUDE.md, *Rulings*), so A's damage at the click is the card's 4; dealt, it would leave 5 HP and 5.000. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated), records included; it states the port's record at the click, so the Damage Taken Ruling is the port's, not the game's.",
    version: V_COM2,
    a: { atk:5, hitChance:40, def:2, toBlkMod:40, hp:10, dmg:4, abilities: { innateDarkForce: true } },
    b: { atk:7, hitChance:70, def:0, hp:20 },
    expected: { dmgToA: 5.360, sdDmgToA: 0.480, dmgToB: 4.000, sdDmgToB: 0.894, regDmgToA: 9.362, sdRegDmgToA: 0.484 },
  },
  luckyResistance: {
    version: 'mom_1.31',
    summary: 'A Lucky defender gets +1 resistance against Poison Touch and lowers the melee to-hit.',
    desc: 'Lucky Resistance: Lucky\'s +1 To Block also comes off the attacker\'s melee To Hit (131:0x99C21..0x99C41), so melee 1 at 90% vs def 0 → 0.9; Poison 4 vs base res 5 + Lucky +1 = res 6, pFail 40% → 1.6; total 2.5',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { lucky: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.492, sdDmgToB: 1.025 },
  },
  luckyEnemyMeleePenalty131: {
    summary: 'Game bug: a Lucky defender lowers the attacker\'s melee to-hit from 30% to 20%.',
    desc: 'Lucky Enemy Melee Penalty (MoM 1.31): bug — B Lucky, A melee 30% → 20%. 1 atk vs 0 def → E[dmg] = 0.2',
    version: V_MOM_131,
    a: { atk:1, hp:10 },
    b: { hp:10, abilities: { lucky: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.199, sdDmgToB: 0.399 },
  },
  luckyEnemyPenaltyNotRanged131: {
    summary: 'A Lucky defender\'s to-hit penalty does not apply to a missile attack.',
    desc: 'Lucky Enemy Ranged Penalty (MoM 1.31): enemy penalty does NOT apply to ranged. Missile 1 atk 30% → still 0.3',
    version: V_MOM_131,
    a: { rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10, abilities: { lucky: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the 1.31 enemy penalty is melee-only, and the defender\'s Lucky is the only feature the fixture adds. Its own four writes (131:0x8EF6F, `Reference docs/DOS reconstructed/unitcalc.c`) have nothing to act on here either - the defender never attacks, its Defence 0 rolls no blocking dice, and the fixture makes no resistance roll.',
      'b.ability.lucky':
        'Keep, and the absence is the rule under test: the 1.31 penalty is the defender\'s To Block, which Lucky raises, coming off the attacker\'s To Hit in the melee arm of `BU_ProcessAttack` (native/attack_calls.c) and nowhere else, where the Invisibility decrement after both arms reaches every attack mode, so a missile attacker is outside it and the 30% base To Hit stands. Give the ranged arm the same subtraction and this reads 0.199 - the value its melee twin luckyEnemyMeleePenalty131 pins against the same Lucky defender.',
    },
  },
  luckyEnemyPenaltyRemovedPatched: {
    desc: 'Lucky Enemy Melee Penalty (MoM CP 1.60): fix — BU_ProcessAttack\'s melee arm no longer subtracts the defender\'s To Block, which Lucky raises (160:0x8EF8A), from the attacker\'s To Hit (NOPs at 160:0x99C3A..0x99C3B). Melee 1 stays at 30% (faces 8 to 10 of Random(10), 153/512): 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, hp:10 },
    b: { hp:10, abilities: { lucky: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CP 1.60 removed the enemy penalty, so the defender\'s Lucky has to move nothing. Its own writes (160:0x8EF7A..0x8EF9A, `Reference docs/DOS reconstructed/unitcalc.c`) have nothing to act on here either - the defender never attacks, its Defence 0 rolls no blocking dice, and the fixture makes no resistance roll.',
      'b.ability.lucky':
        'Keep, and the absence is the fix under test: 1.31\'s melee arm of `BU_ProcessAttack` takes the defender\'s To Block, which Lucky raises, off the attacker\'s To Hit, and CP 1.60 replaces that subtraction with two NOPs (160:0x99C3A..0x99C3B, `Reference docs/DOS reconstructed/combat.c`), so the 30% base To Hit stands. luckyEnemyMeleePenalty131 is this fixture with `version` alone changed and pins 0.199. version-dead is a coverage fact rather than a second claim: this is the only mom_cp_1.60.00 preset in the suite that configures `lucky`.',
    },
  },

  // --- Defense Rollover (wounded top figure) ---
  defRolloverWoundedCoM: {
    desc: 'CoM 1: wounded top figure (1 of 2 HP). 3 hits at 100% less a 30% Defense die. The spill takes the figure\'s full 2 HP off the strike while its old 1 damage stays in the running total, so only the strike\'s remainder meets the next figure\'s fresh die: 3 land with probability 0.49, else 2. E = 2.490',
    version: V_COM,
    a: { figs: 1, atk: 3, toHitMod: 70, def: 0, hp: 20 },
    b: { figs: 2, hp: 2, dmg: 1, def: 1, atk: 0 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.490, sdDmgToB: 0.500, regDmgToB: 3.490, sdRegDmgToB: 0.500 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. Nothing to ablate by construction, because the rule is a numeric state rather than a feature: the fixture states only figs/atk/toHitMod/def/hp/dmg, and none of those is an ability, one of `candidates()`\' unit or identity fields, or a combat global (tools/preset_vacuity_sweep.js). What decides the number is `b`\'s `dmg: 1` against a 2x2 pool. BU_ProcessAttack adds the front figure\'s damage to the running total (com1:0x9A3AB). It runs the figure loop while the figure\'s full hits are at most strike plus total (0x9A4CE..0x9A4E6). Each pass takes the full 2 hits off the strike (0x9A3B4) and rolls Defense again on what the strike has left (0x9A4A7); the overflow held in the total meets no die. With 3 unblocked hits the strike keeps 1, which the second die blocks 30% of the time. With 2 hits after a block, the strike keeps 0. So the total is 3 with probability 0.7 x 0.7 and otherwise 2. Two other models give different numbers: one Defense roll for the whole strike gives 2.700, and a fresh die on the whole overflow at the remaining 1 HP gives 2.400. The regular-damage record includes the 1 damage the figure already had.',
    },
  },
  defRolloverWoundedCoM2: {
    desc: 'CoM2: top fig wounded (1/2 HP); rollover at topFigHP=1, excess hits fresh defense roll → blocked → E=1.000',
    version: V_COM2,
    a: { figs: 1, atk: 3, hitChance:70, def: 0, hp: 20 },
    b: { figs: 2, hp: 2, dmg: 1, def: 1, toBlkMod: 70, atk: 0 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000, regDmgToB: 2.000, sdRegDmgToB: 0.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep, and nothing to ablate for the same reason as its DOS half defRolloverWoundedCoM: the fixture states only numeric fields, none of which `candidates()` enumerates (tools/preset_vacuity_sweep.js). Here the defender\'s front figure has 1 of its 2 HP left, and `ApplyAttack`\'s spill loop, `while dam2 + topfdam > enemyhpperfigure` ($005B309E..$005B3145; native/caster/frontier_steps.c), books that 1 HP of the 2 that pass Defense and sends the excess 1 into a fresh `DefenseRoll`, which a 100% block chance takes - 1.000 against the DOS 2.000.',
    },
  },

  // --- Predefined unit matchups (MoM 1.31) ---
  // --- Large Shield ---
  largeShieldRangedMissile: {
    summary: 'Large Shield gives the defender +2 defense against a missile attack.',
    desc: 'Large Shield Ranged (MoM 1.31): missile 4 (100% hit) vs def 1+2=3 at 30% block → 4 − 0.9 = 3.1',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'missile', rtb:4, hp:10 },
    b: { def:1, hp:10, abilities: { largeShield: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.104, sdDmgToB: 0.793 },
  },
  largeShieldMeleeNoEffect: {
    version: 'mom_1.31',
    summary: 'Large Shield gives no defense bonus against melee.',
    desc: 'Large Shield Melee: LS does NOT apply — atk 4 (100% hit) vs def 1 at 30% block → 3.7',
    a: { atk:4, toHitMod:70, hp:10 },
    b: { atk:0, def:1, hp:10, abilities: { largeShield: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.701, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Large Shield is a ranged-only bonus, so the only feature the fixture adds cannot move the 3.7.',
      'b.ability.largeShield':
        'Keep, and the absence is the rule under test: the Large Shield term of `Battle_Unit_Defense_Special` is gated on an attack other than the melee channel, and the melee arm of `BU_ProcessAttack` is the one caller that passes that channel (both native/attack_calls.c), so Defence stays 1 and 4 - 0.3 = 3.7. Drop the melee test and MoM\'s +2 (`MOM_LARGE_SHIELD_DEFENSE`) makes it three dice, 4 - 0.9 = 3.1, which is what its ranged twin largeShieldRangedMissile pins against the same Defence-1 Large Shield defender.',
    },
  },
  largeShieldThrown: {
    version: 'mom_1.31',
    summary: 'Large Shield adds +2 defense against a Thrown attack but not against the melee after it.',
    desc: 'Large Shield Thrown: thrown 4 (100% hit) vs def 1+2=3 at 30% block → 3.1; melee 1 vs def 1 (no LS) → 0.7; total 3.8',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:4, hp:10 },
    b: { atk:0, def:1, hp:10, abilities: { largeShield: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.805, sdDmgToB: 0.915 },
  },
  largeShieldArmorPiercing: {
    version: 'mom_1.31',
    summary: 'Armor Piercing halves the defense after Large Shield\'s +2 is added.',
    desc: 'Large Shield + AP Ranged: def 4+2=6 halved to 3 — missile 4 (100% hit) vs 3 dice at 30% block → 3.1',
    a: { toHitMod: 70, rtbType:'missile', rtb:4, hp:10, abilities: { armorPiercing: true } },
    b: { def:4, hp:10, abilities: { largeShield: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.104, sdDmgToB: 0.793 },
  },
  largeShieldFireBreath: {
    version: 'mom_1.31',
    summary: 'Large Shield adds +2 defense against Fire Breath but not against the melee after it.',
    desc: 'Large Shield Breath: fire breath 4 (100% hit) vs def 1+2=3 at 30% block → 3.1; melee 1 vs def 1 (no LS) → 0.7; total 3.8',
    a: { atk:1, toHitMod:70, rtbType:'fire', rtb:4, hp:10 },
    b: { atk:0, def:1, hp:10, abilities: { largeShield: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.805, sdDmgToB: 0.915 },
  },

  // --- Large Shield (CoM/CoM2: +3) ---
  largeShieldRangedCoM1: {
    desc: 'Large Shield Ranged (CoM 1): +3 Defense (com1:0x9A64F). Missile 4 at 100% to hit against Defense 1+3 = 4 at 30% a die: 4 - 1.2 = 2.800 (MoM\'s +2 would give 3.100, no shield 3.700)',
    a: { toHitMod: 70, rtbType:'missile', rtb:4, hp:10 },
    b: { def:1, hp:10, abilities: { largeShield: true } },
    rangedCheck: true, rangedDist: 2,
    version: V_COM,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.800, sdDmgToB: 0.916 },
  },

  // --- Blur ---
  // blurBasicMoM131: 10 atk, 100% to hit, def 0, hp 99 (no overflow). Buggy v1.31: skip-on-success.
  // E[negated] per DP recurrence = 0.9174, E[surviving] = 9.083.
  blurBasicMoM131: {
    summary: 'Game bug: Blur\'s flawed 10% roll stops a little under 10% of melee hits.',
    desc: 'Blur v1.31 (buggy, 10%): 10 atk 100% hit, B has blur — skip-on-success bug, E[dmg]≈9.083',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:99, abilities: { blur: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 0.833 },
  },
  // `blurBasicMoM131` with an established base race on each card and the shared To Hit
  // threshold stated on both halves, so the pair describes one template `To_Hit` byte.
  //
  // The number is `blurBasicMoM131`'s, unchanged, and that is the claim: Blur is *side* state in
  // the DOS engines — `combat_enchantments[BLUR_DFNDR]`, read at `BU_ProcessAttack` and nowhere in
  // any recalculation routine (`combat.c`) — so the mark must reach the attack untouched. Giving
  // the key a record carrier, or clearing the card mark the way an admitted cast's key is cleared,
  // would delete the Blur and leave all ten hits standing at 10.000.
  blurCastAdmittedMoM131: {
    summary: 'Blur on a High Men defender against a High Men attacker: the same buggy ~10% melee protection.',
    desc: 'Blur on a MoM 1.31 card with an established race and a stated To Hit on both sides. 10 attack dice at the stated 100% To Hit against 0 defence dice; B\'s side carries Blur, so each landed hit is negated at 10% under 1.31\'s skip-on-success bug, E[negated] = 0.9174 by the DP recurrence and E[surviving] = 9.083. Deleting the mark — a carrier the key does not have, or a clear of the card mark — returns the row to 10.000.',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10,
      identity: { baseRace: 'High Men', baseFantastic: false } },
    b: { def:0, hp:99, identity: { baseRace: 'High Men', baseFantastic: false },
      abilities: { blur: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 0.833 },
  },
  blurFixedMoM160: {
    desc: 'Blur (CP 1.60), cast on B\'s side: each landed hit is removed on a Random(10) face of 1 (160:0x9A291..0x9A29A), 52/512, and the loop does not skip the hit after a removed one (160:0x9A29D), where 1.31 tests face 10 and skips. 10 hits at 100%, each kept with 460/512: 8.984. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:100, abilities: { blur: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 8.984, sdDmgToB: 0.955 },
  },
  blurCoM2: {
    desc: 'Blur CoM2 (20%): tactical defender Card B\'s army has Blur; E[dmg]=8.0',
    version: V_COM2,
    defenderBlur: true,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, hp:100 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 1.265 },
  },
  blurCoM2CounterOwnSide: {
    desc: 'CoM2 Card B army Blur reduces both the initiating strike and Card B\'s counterattack; E[dmg]=8 each',
    version: V_COM2,
    a: { atk:10, def:0, hitChance:70, hp:100 },
    defenderBlur: true,
    b: { atk:10, def:0, hitChance:70, hp:100 },
    expected: { dmgToA: 8.000, sdDmgToA: 1.265, dmgToB: 8.000, sdDmgToB: 1.265 },
  },
  blurIllImmBugV131: {
    summary: 'Game bug: the defender\'s own Illusion Immunity switches off its Blur.',
    desc: 'Blur v1.31 bug: defender illusionImmunity disables their own blur — E[dmg]=10 (no protection)',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:99, abilities: { blur: true, illusionImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.blur':
        'Keep. Inert as a consequence of the assertion: the claim is that 1.31 lets the defender\'s own Illusion Immunity switch its Blur off, so the Blur has to be worth nothing. the Blur test in `BU_ProcessAttack` (native/attack_calls.c) reads the *defender\'s* flag, so the side\'s 10% Blur never arms, leaving all 10 hits to land. Illusion Immunity is the live half. Move that test to the attacker, who carries none, and the Blur survives - blurIllImmDefenderFixed is this fixture with `version` alone changed to CP 1.60 and pins 9.000, the round 9 rather than blurBasicMoM131\'s 9.083 because only 1.31\'s Blur skips the roll after a success (`attack_build`, native/frontier_steps.c).',
    },
  },
  blurIllImmAtkBugV131: {
    summary: 'Game bug: the attacker\'s Illusion Immunity does not get past the defender\'s Blur.',
    desc: 'Blur v1.31 bug: attacker illusionImmunity does NOT disable blur (checked on wrong unit) — E[dmg]≈9.083',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10, abilities: { illusionImmunity: true } },
    b: { def:0, hp:99, abilities: { blur: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 0.833 },
  },
  blurIllImmFixed: {
    desc: 'Blur (CP 1.60) with Illusion Immunity on the attacker: CP 1.60 tests the attacker\'s Illusion Immunity (160:0x9A239..0x9A24C, 0x9A271..0x9A284), where 1.31 tests the defender\'s, so Blur removes nothing and 10 hits at 100% deal 10. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:10, toHitMod:70, hp:10, abilities: { illusionImmunity: true } },
    b: { def:0, hp:100, abilities: { blur: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.blur':
        'Keep. Inert as a consequence of the assertion: the claim is that CP 1.60 reads Illusion Immunity on the attacker (`BU_ProcessAttack`, native/attack_calls.c), which is where this fixture puts it, so the defender\'s Blur has to be worth nothing. The attacker\'s Illusion Immunity is the live half; blurIllImmAtkBugV131 is the 1.31 arm, where the flag is read on the defender and the Blur survives at 9.086.',
    },
  },
  blurIllImmDefenderFixed: {
    desc: 'Blur (CP 1.60) with Illusion Immunity on the defender: CP 1.60 tests the attacker\'s (160:0x9A239..0x9A24C, 0x9A271..0x9A284), so the defender\'s own does not disable its Blur, and the result is blurFixedMoM160\'s 8.984. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:100, abilities: { blur: true, illusionImmunity: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 8.984, sdDmgToB: 0.955 },
  },
  blurVsDoom: {
    summary: 'A strike on a defender in Black Sleep is automatic damage, which Blur does not stop.',
    desc: 'Blur does not apply to automatic damage: against a defender in Black Sleep 1.31 makes the strike automatic (131:0x99EBD..0x99ECB), so atk 10 lands the full 10 although B has Blur.',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:99, abilities: { blur: true, blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.blur':
        'Keep, and the absence is the rule under test: Blur is cast into its side byte and read for the defender (`native/attack_calls.c`, 131:0x9A223..0x9A284), but automatic damage is not filtered by it, so the total is the full strike of 10. Black Sleep is the live half: blurBasicMoM131 is this fixture with it removed and pins 9.086.',
    },
  },
  invisToHitMoM: {
    desc: 'Invisibility (CP 1.60): BU_ProcessAttack takes 10% off the attacker\'s To Hit against an invisible defender (160:0x99C89..0x99CC4, as in 1.31), so 10 hits at 90% (faces 2 to 10 of Random(10), 460/512): 8.984. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:100, abilities: { invisibility: true, enchantment_invisibility: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 8.984, sdDmgToB: 0.955 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - the key abbreviates the ability, so camelTokens gives `invis`/`to`/`hit`/`mo`/`m` while the candidate\'s only terms are its key and label, `invisibility` and `Invisibility` (`ENCHANTMENT_DEFS`, enchantments.js). The feature is live: Invisibility\'s To Hit decrement in `BU_ProcessAttack` (native/attack_calls.c) takes 100% to 90% for 8.984, where a visible defender takes the full 10.',
    },
  },
  blurInvisCoM: {
    desc: 'Invisibility grants Blur-equivalent in CoM (20%, no to-hit penalty): 10 atk 100% hit → E[dmg]=8.0',
    version: V_COM,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:100, abilities: { invisibility: true, enchantment_invisibility: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 1.265 },
    vacuity: {
      'name-binds-nothing':
        'Keep. The same tokenisation artefact - camelTokens gives `blur`/`invis`/`co`/`m` against the candidate\'s `invisibility`/`Invisibility` (enchantments.js), and the key\'s `blur` names the modelled effect rather than a second feature, since the fixture sets no Blur. The feature is live, and this is the other side of invisToHitMoM: `invisGivesBlur` is true for a `com` version (combat_effects.js), so Invisibility alone takes the 20% rate while the MoM To-Hit penalty is skipped (combat_phases.js), giving 8.000 where MoM gives 9.000. The `CoM` suffix is com_6.08, matching the fixture\'s `version`; blurPlusInvisCoM is the same version\'s Blur+Invisibility arm and blurPlusInvisCoM2v2 the actual CoM 2 one.',
    },
  },
  blurPlusInvisCoM: {
    desc: "Blur and Invisibility together (CoM 1): after the attack roll each hit is removed when `Random(100)` is at most 30, the chance for a defender with both, against 20 for either alone, and Invisibility costs no To Hit (com1:0x9A216..0x9A292, 0x99C89..0x99CC6; Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md). The Invisibility cast sets `Abilities` 0x40. 10 melee hits at 100% to hit against Defense 0 deal 6.997. The attack instrument (tools/attack_compare.js) agrees (enumerated). Either spell alone leaves about 8.",
    version: V_COM,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:100, abilities: { blur: true, enchantment_invisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.997, sdDmgToB: 1.450 },
  },
  blurPlusInvisCoM2v2: {
    desc: 'Card B army Blur + Card B Invisibility CoM2 combined 30%: 10 atk 100% hit → E[dmg]=7.0',
    version: V_COM2,
    defenderBlur: true,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, hp:100, abilities: { invisibility: true, enchantment_invisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 1.449 },
  },
  blurPlusInvisWarlord: {
    desc: 'Card B army Blur + Card B Invisibility Warlord combined 40% → E[dmg]=6.0',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, hp:100, abilities: { invisibility: true, enchantment_invisibility: true } },
    defenderBlur: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 1.549 },
  },
  // Blur applies to missile, boulder, magic ranged, thrown, fire breath, gaze ranged (v1.31 buggy 10%)
  blurRangedMissile131: {
    summary: 'Blur\'s buggy ~10% protection also works against a missile attack.',
    desc: 'Blur applies to ranged missile (v1.31 buggy 10%): rtb=10 100% hit → E[dmg]≈9.083',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'missile', rtb:10, hp:10 },
    b: { def:0, hp:99, abilities: { blur: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 0.833 },
  },
  blurBoulder131: {
    summary: 'Blur\'s buggy ~10% protection also works against a boulder attack.',
    desc: 'Blur applies to boulder (v1.31 buggy 10%): rtb=10 100% hit → E[dmg]≈9.083',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'boulder', rtb:10, hp:10 },
    b: { def:0, hp:99, abilities: { blur: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 0.833 },
  },
  blurMagicRanged131: {
    summary: 'Blur\'s buggy ~10% protection also works against Chaos magical ranged.',
    desc: 'Blur applies to magic ranged (v1.31 buggy 10%): rtb=10 100% hit → E[dmg]≈9.083',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'magic_c', rtb:10, hp:10 },
    b: { def:0, hp:99, abilities: { blur: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 0.833 },
  },
  // Thrown/fire breath require atk>0 to trigger, so melee fires too: E = thrown blur (9.083) + melee blur (0.9) = 9.983
  blurThrown131: {
    summary: 'Blur\'s buggy ~10% protection also works against a Thrown attack and the melee after it.',
    desc: 'Blur applies to thrown (v1.31 buggy 10%): rtb=10 + atk=1 both 100% hit → E[dmg]≈9.983',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:10, hp:10 },
    b: { atk:0, def:0, hp:99, abilities: { blur: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.986, sdDmgToB: 0.885 },
  },
  blurFireBreath131: {
    summary: 'Blur\'s buggy ~10% protection also works against Fire Breath and the melee after it.',
    desc: 'Blur applies to fire breath (v1.31 buggy 10%): rtb=10 + atk=1 both 100% hit → E[dmg]≈9.983',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'fire', rtb:10, hp:10 },
    b: { atk:0, def:0, hp:99, abilities: { blur: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.986, sdDmgToB: 0.885 },
  },
  blurGazeRanged131: {
    summary: 'Blur also works against the ranged hit of a Stoning Gaze on a Stoning-immune defender.',
    desc: 'Blur applies to hidden gaze ranged component (v1.31 buggy 10%): shared gaze strength 10 100% hit → E[dmg]≈9.083',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:10, hp:10, abilities: {  } },
    b: { def:0, hp:99, abilities: { stoningImmunity: true, blur: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.086, sdDmgToB: 0.833 },
  },

  // --- Cause Fear (v1.60 fixed behavior) ---
  fearAttackerFixed: {
    desc: 'Cause Fear Attacker (MoM CP 1.60): A\'s 4 figures deal 12 at 100%; before B\'s counterattack, A\'s Fear rolls against B\'s one figure (BU_CauseFear(attacker, defender), 160:0x997FB), which fails resistance 5 on faces 6 to 10 of Random(10) (255/512), so B counters 3 with 257/512: 1.506. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { figs:4, atk:3, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: true } },
    b: { atk:3, toHitMod:70, hp:20, def:0, res:5 },
    expected: { dmgToA: 1.506, sdDmgToA: 1.500, dmgToB: 12.000, sdDmgToB: 0.000 },
  },
  fearDefenderFixed: {
    desc: 'Cause Fear Defender (MoM CP 1.60): fix — before A\'s melee, CP 1.60 rolls the defender\'s Fear against the attacker\'s figures (BU_CauseFear(defender, attacker), 160:0x998D6), where 1.31 passes the attacker as the source. A\'s one figure fails resistance 5 with 255/512, so A deals 5 with 257/512: 2.510; B counters 5. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:5, toHitMod:70, hp:10, res:5 },
    b: { atk:5, toHitMod:70, hp:10, def:0, res:5, abilities: { fear: true, enchantment_fear: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 2.510, sdDmgToB: 2.500 },
  },
  fearDefenderPenaltyCoM: {
    desc: 'Cause Fear Defender (CoM): B defending Fear works with -3 resistance. A res 5 becomes 2, so only 20% attack → E[dmgB]=1',
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10, res:5 },
    b: { atk:5, toHitMod:70, hp:10, def:0, res:5, abilities: { fear: true, enchantment_fear: false } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 2.001 },
  },
  fearDefenderPenaltyCoM2: {
    desc: 'Cause Fear Defender (CoM2): B defending Fear works with -3 resistance. A res 5 becomes 2, so only 20% attack → E[dmgB]=1',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, res:5 },
    b: { atk:5, hitChance:70, hp:10, def:0, res:5, abilities: { fear: true, enchantment_fear: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 2.000 },
  },
  fearDefenderFixedFirstStrike: {
    desc: 'Cause Fear bilateral + First Strike (MoM CP 1.60): B\'s Fear rolls against A before A\'s first strike (160:0x996CA), so A\'s 10 land with 257/512: 5.020. B, if alive, counters after A\'s Fear rolls against it (160:0x997FB): 10 with 255/512 * 257/512 = 2.500. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:10, toHitMod:70, hp:10, res:5, abilities: { firstStrike: true, fear: true, enchantment_fear: true } },
    b: { atk:10, toHitMod:70, hp:10, def:0, res:5, abilities: { fear: true, enchantment_fear: true } },
    expected: { dmgToA: 2.500, sdDmgToA: 4.330, dmgToB: 5.020, sdDmgToB: 5.000 },
  },

  // --- MoM 1.31 overland unit enchantments (F405) ---
  // Each is an overland cast onto the permanent record, admitted by the overland target screen
  // (overland.c, section F404), stated through the enchantment control alone.
  resistMagicCastMoM131: {
    summary: 'Resist Magic cast overland gives +5 resistance against Stoning Touch.',
    desc: 'Resist Magic cast overland on MoM 1.31 (SPELLDAT eligibility 2, F405.spell-eligibility.evidence.md) and admitted by the overland target screen (F404): the writer ORs 0x00040000 into the permanent record, and `Combat_Effective_Resistance` adds its +5 (131:0x9913B). Res 5 + 5 = 10, Stoning Touch -3 → 7, so the d10 fails on 8-10: melee 1 at 100% plus 30% × the remaining 9 hp = 3.7 (without the cast: res 2, 80%, 8.2). The attack instrument (tools/attack_compare.js) agrees.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: true, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { resistMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.689, sdDmgToB: 4.120, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 2.988, sdIrrDmgToB: 4.577 },
  },
  invisibilityCastMeleeMoM131: {
    summary: 'Invisibility cast on the defender takes 10% off the attacker\'s melee to-hit.',
    desc: 'Invisibility cast overland on MoM 1.31 through the enchantment control alone (the innate control off), onto the permanent record: `BU_ProcessAttack` reads the enchantment bit and takes 10% off the melee To Hit (131:0x99CC4), 60% → 50%: 10 × 0.5 = 5.0 (without the cast: 6.0). The attack instrument (tools/attack_compare.js) agrees.',
    version: V_MOM_131,
    a: { atk:10, toHitMod:30, hp:10 },
    b: { def:0, hp:99, abilities: { enchantment_invisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.980, sdDmgToB: 1.581 },
  },
  // Mass Invisibility, a combat enchantment cast by the marked unit's own side: the store sets the
  // side's slot, 0x16 for the combat attacker's player and 0x17 otherwise (F402, 131:0x827D2..
  // 0x827F9, 160:=), and `BU_Apply_Battlefield_Effects` ORs the Invisibility enchantment into the
  // battle record of each unit of that side (131:0x9072B..0x9075D, 160:=). Its numbers are the
  // Invisibility spell's: every reader of the bit also reads the persistent record's, and neither
  // spell's admission tests Magic Immunity (F404, *Tests per record*).
  massInvisibilityDefenderMoM131: {
    summary: 'Mass Invisibility on the defender\'s side takes 10% off the attacker\'s melee to-hit.',
    desc: 'Mass Invisibility cast by the defender\'s side: `BU_ProcessAttack` finds the bit on the defender\'s battle record and takes 10% off the melee To Hit (131:0x99CC4), 60% → 50%: 10 × 0.5 = 5.0, as invisibilityCastMeleeMoM131 (without it: 6.0). The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { atk:10, toHitMod:30, hp:10 },
    b: { def:0, hp:99, abilities: { massInvisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.980, sdDmgToB: 1.581 },
  },
  massInvisibilityAttackerMoM131: {
    summary: 'Mass Invisibility on the attacker\'s side takes 10% off the counterattack\'s to-hit.',
    desc: 'Mass Invisibility cast by the attacker\'s side: the counterattack finds the bit on the attacker\'s battle record (131:0x99CC4), so the defender\'s 10 melee at 60% falls to 50%: 5.0; the attacker\'s 1 at 30% deals 0.3. The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { atk:1, def:0, hp:99, abilities: { massInvisibility: true } },
    b: { atk:10, toHitMod:30, def:0, hp:99 },
    expected: { dmgToA: 4.980, sdDmgToA: 1.581, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  massInvisibilityAttackerIllusionImmuneMoM131: {
    summary: 'Illusion Immunity sees through Mass Invisibility: the counterattack keeps its to-hit.',
    desc: 'Mass Invisibility on the attacker\'s side beside the defender\'s Illusion Immunity: `BU_ProcessAttack` skips the Invisibility penalty for a source with Illusion Immunity (131:0x99CC4), so the counterattack stays at 60%: 6.0 (massInvisibilityAttackerMoM131: 5.0). The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { atk:1, def:0, hp:99, abilities: { massInvisibility: true } },
    b: { atk:10, toHitMod:30, def:0, hp:99, abilities: { illusionImmunity: true } },
    expected: { dmgToA: 5.977, sdDmgToA: 1.551, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  massInvisibilityRangedRefusedMoM131: {
    summary: 'A defender under Mass Invisibility cannot be targeted by a ranged attack.',
    desc: 'Mass Invisibility on the defender\'s side, shot at from distance 2: the redraw hides the invisible defender from the click\'s grid (131:0x7BF54; the fill, 131:0x6D61B), as invisibleRangedRefusedMoM131, so no attack is made and neither side takes damage (without it: 1.5). The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { rtbType:'missile', rtb:5, hp:10 },
    b: { def:0, hp:10, abilities: { massInvisibility: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  massInvisibilityRangedTrueSightMoM131: {
    summary: 'True Sight lets the attacker shoot a defender under Mass Invisibility at full to-hit.',
    desc: 'Mass Invisibility on the defender\'s side beside the attacker\'s True Sight, which gives it Illusion Immunity: the defender is seen and `BU_ProcessAttack` makes no Invisibility penalty (131:0x99CC4), so missile 5 at 30% deals 1.5 (massInvisibilityRangedRefusedMoM131: 0). The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { rtbType:'missile', rtb:5, hp:10, abilities: { trueSight: true } },
    b: { def:0, hp:10, abilities: { massInvisibility: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
  },
  massInvisibilityMagicImmuneMoM131: {
    summary: 'Mass Invisibility also covers a Magic-Immune unit.',
    desc: 'Mass Invisibility on the side of a Magic-Immune defender: the cast has no target screen (131:0x83C01..0x83C08) and its battlefield effect tests no immunity (131:0x9072B), so the melee To Hit falls to 50% as in massInvisibilityDefenderMoM131: 5.0. The Invisibility spell gives the same numbers: its target screen tests no immunity either (F404). The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { atk:10, toHitMod:30, hp:10 },
    b: { def:0, hp:99, abilities: { magicImmunity: true, enchantment_magicImmunity: false, massInvisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.980, sdDmgToB: 1.581 },
  },
  massInvisibilityDefenderCP160: {
    desc: 'Mass Invisibility cast by the defender\'s side on CP 1.60: the store and the battlefield effect are 1.31\'s (160:0x827F9, 0x9075D), and `BU_ProcessAttack` takes 10% off the melee To Hit, 60% → 50%: 5.0 (without it: 6.0). The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:10, toHitMod:30, hp:10 },
    b: { def:0, hp:99, abilities: { massInvisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.980, sdDmgToB: 1.581 },
  },
  massInvisibilityAttackerCP160: {
    desc: 'Mass Invisibility cast by the attacker\'s side on CP 1.60: the counterattack\'s 10 melee at 60% falls to 50%: 5.0; the attacker\'s 1 at 30% deals 0.3. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, def:0, hp:99, abilities: { massInvisibility: true } },
    b: { atk:10, toHitMod:30, def:0, hp:99 },
    expected: { dmgToA: 4.980, sdDmgToA: 1.581, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  massInvisibilityAttackerIllusionImmuneCP160: {
    desc: 'Mass Invisibility on the attacker\'s side beside the defender\'s Illusion Immunity on CP 1.60: the counterattack makes no Invisibility penalty and stays at 60%: 6.0 (massInvisibilityAttackerCP160: 5.0). The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, def:0, hp:99, abilities: { massInvisibility: true } },
    b: { atk:10, toHitMod:30, def:0, hp:99, abilities: { illusionImmunity: true } },
    expected: { dmgToA: 5.977, sdDmgToA: 1.551, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  massInvisibilityRangedRefusedCP160: {
    desc: 'Mass Invisibility on the defender\'s side on CP 1.60, shot at from distance 2: the invisible defender is hidden from the click\'s grid, so no attack is made and neither side takes damage (without it: 1.5). The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { rtbType:'missile', rtb:5, hp:10 },
    b: { def:0, hp:10, abilities: { massInvisibility: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  massInvisibilityRangedTrueSightCP160: {
    desc: 'Mass Invisibility on the defender\'s side beside the attacker\'s True Sight on CP 1.60: the defender is seen and no Invisibility penalty is made, so missile 5 at 30% deals 1.5 (massInvisibilityRangedRefusedCP160: 0). The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { rtbType:'missile', rtb:5, hp:10, abilities: { trueSight: true } },
    b: { def:0, hp:10, abilities: { massInvisibility: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
  },
  massInvisibilityMagicImmuneCP160: {
    desc: 'Mass Invisibility on the side of a Magic-Immune defender on CP 1.60: the cast has no target screen and its battlefield effect tests no immunity, so the melee To Hit falls to 50%: 5.0, as massInvisibilityDefenderCP160. The attack instrument agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:10, toHitMod:30, hp:10 },
    b: { def:0, hp:99, abilities: { magicImmunity: true, enchantment_magicImmunity: false, massInvisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.980, sdDmgToB: 1.581 },
  },
  magicImmunityCastMagicRangedMoM131: {
    summary: 'Magic Immunity cast on the defender gives 50 defense against Chaos magical ranged.',
    desc: 'Magic Immunity cast overland on MoM 1.31 through the enchantment control alone: the writer ORs 0x00080000 into the permanent record, `BU_Apply_Specials` turns it into the battle record\'s Attribs_1 Magic Immunity (131:0x8F564), and the magic ranged attack of 6 meets defense 50: 6 hits against 50 dice at 30% block land 0.001. The attack instrument (tools/attack_compare.js) agrees.',
    version: V_MOM_131,
    a: { rtbType:'magic_c', rtb:6, toHitMod:70, hp:10 },
    b: { def:2, hp:20, abilities: { enchantment_magicImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.001, sdDmgToB: 0.039 },
  },
  cloakOfFearCastMoM131: {
    summary: 'The attacker\'s Cloak of Fear frightens defender figures, weakening the counterattack.',
    desc: 'Cloak of Fear cast overland on MoM 1.31 through the enchantment control alone, on the attacker: `BU_CauseFear` reads the permanent record\'s bit (131:0x9BBCE), and each of the defender\'s four figures (res 2) is frightened on 8 of 10 faces, so the counterattack of 4 × 2 at 100% falls to 1.6. The attack instrument (tools/attack_compare.js) agrees on both sides.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:99, abilities: { enchantment_fear: true } },
    b: { figs:4, atk:2, toHitMod:70, def:0, res:2, hp:5 },
    expected: { dmgToA: 1.625, sdDmgToA: 1.609, dmgToB: 0.002, sdDmgToB: 0.041 },
  },
  flightCastDefenderMoM131: {
    summary: 'Flight cast on the defender puts it out of a ground unit\'s melee reach.',
    desc: 'Flight cast overland on MoM 1.31 (SPELLDAT record 0x38, eligibility 2, F405.spell-eligibility.evidence.md), admitted by the overland target screen (F404): the writer ORs 0x00020000 into the permanent record. `BU_Can_Reach_Target` finds the defender flying (131:0x7645F) and the ground attacker without a ranged type, so the click handler makes no attack (131:0x6D30F) and neither side takes damage (without the cast: 3.0).',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { enchantment_flying: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  flightCastAttackerReachesFlierMoM131: {
    summary: 'Flight cast on the attacker lets it melee a defender that also flies.',
    desc: 'Flight cast overland on both MoM 1.31 units: the attacker flies, so `BU_Can_Reach_Target` admits the click (131:0x7645F), and `BU_ProcessAttack`\'s flying-defender exit (131:0x99D2F) does not apply to a flying attacker, whose Move_Flags `BU_Apply_Specials` sets from the enchantment (131:0x8F391). Melee 3 at 100% against no defense deals 3 (without the attacker\'s cast: 0, flightCastDefenderMoM131).',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10, abilities: { enchantment_flying: true } },
    b: { def:0, hp:10, abilities: { enchantment_flying: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  flightCastWallOfFireMoM131: {
    summary: 'Flight cast on the attacker keeps it out of Wall of Fire.',
    desc: 'Flight cast overland on a MoM 1.31 attacker clicking a defender on a Wall of Fire city\'s wall square: `BU_Apply_Specials` sets the battle record\'s flying flag (131:0x8F391), and `Check_Wall_Of_Fire_Attack` returns for a flying attacker before its Fireball call (131:0x9EDD0), so the attacker takes nothing and deals its melee 1 (without the cast: 1.494 to the attacker, wallOfFireBasic).',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { enchantment_flying: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  flightCastWaterCombatMoM131: {
    summary: 'Flight cast on a unit lets it fight a ship in a water battle.',
    desc: 'A Trireme states water combat. Flight cast overland on the MoM 1.31 attacker sets its loaded battle record\'s flying flag (131:0x8F391), so the water participation test admits it (`FUN_9E979`, 131:0x9EA99 is the exclusion it skips) and the click is made: melee 2 at 100% against the Trireme\'s defense 4 deals 0.895, and the Trireme still counterattacks the flier for 1.793. Without the cast the attacker is excluded and neither side takes damage (waterWalkingRefused131). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { enchantment_flying: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  innateFlyingDefenderMoM131: {
    summary: 'A custom unit with innate Flying cannot be reached by a ground unit\'s melee click.',
    desc: 'Flying marked on a MoM 1.31 custom defender states `Move_Flags` 0x08 on its `unit_types` row. `Battle_Unit_Is_Flying` reads the row\'s bit (131:0x76406) and the battle record\'s copy of it (131:0x7641D), so `BU_Can_Reach_Target` refuses the ground attacker\'s melee click (131:0x6D30F) and nothing is dealt (without Flying: 3.0). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { flying: true, enchantment_flying: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  innateFlyingAttackerReachesFlierMoM131: {
    summary: 'A custom unit with innate Flying can melee a flying custom unit.',
    desc: 'Flying marked on both MoM 1.31 custom cards: `Load_Battle_Unit` copies each row\'s `Move_Flags` 0x08 to the battle record, so `BU_Can_Reach_Target` admits the flying attacker\'s click (131:0x7645F) and `BU_ProcessAttack`\'s flying-defender exit (131:0x99D2F) does not apply. Melee 3 at 100% against no defense deals 3 (without the attacker\'s Flying: 0, innateFlyingDefenderMoM131). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10, abilities: { flying: true, enchantment_flying: false } },
    b: { def:0, hp:10, abilities: { flying: true, enchantment_flying: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  innateFlyingWallOfFireMoM131: {
    summary: 'A custom unit with innate Flying is not burned by Wall of Fire.',
    desc: 'Flying marked on a MoM 1.31 custom attacker clicking a defender on a Wall of Fire city\'s wall square: the battle record carries the row\'s flying flag, and `Check_Wall_Of_Fire_Attack` returns for a flying attacker before its Fireball call (131:0x9EDD0), so the attacker takes nothing and deals its melee 1 (without Flying: 1.494 to the attacker, wallOfFireBasic). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { flying: true, enchantment_flying: false } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  innateTeleportingWallOfFireMoM131: {
    summary: 'A custom unit with innate Teleporting is not burned by Wall of Fire.',
    desc: 'Teleporting marked on a MoM 1.31 custom attacker clicking a defender on a Wall of Fire city\'s wall square: `Load_Battle_Unit` copies the row\'s `Move_Flags` 0x10 to the battle record, and `Check_Wall_Of_Fire_Attack` returns for a teleporting attacker before its Fireball call (131:0x9EDDA), so the attacker takes nothing and deals its melee 1 (without Teleporting: 1.494 to the attacker, wallOfFireBasic). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { teleporting: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  innateMergingWallOfFireMoM131: {
    summary: 'A custom unit with innate Merging is not burned by Wall of Fire.',
    desc: 'Merging marked on a MoM 1.31 custom attacker clicking a defender on a Wall of Fire city\'s wall square: `Load_Battle_Unit` copies the row\'s `Move_Flags` 0x80 to the battle record, and `Check_Wall_Of_Fire_Attack` returns for a merging attacker before its Fireball call (131:0x9EDF1), so the attacker takes nothing and deals its melee 1 (without Merging: 1.494 to the attacker, wallOfFireBasic). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { merging: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  ccFlightRefusedOnInnateFlyerMoM131: {
    summary: 'Chaos Channels\' Wings cannot be drawn for a unit with innate Flying, so it stays a Barbarian.',
    desc: 'Chaos Channels\' Wings on a MoM 1.31 custom attacker with innate Flying: `Apply_Chaos_Channels` reads the unit type row\'s `Move_Flags` and refuses the outcome for a flying type (131:0xA4E25), so no mutation is written and the attacker keeps its Barbarian race. The defender\'s Bless then finds no Chaos melee and adds no defense: melee 3 at 100% deals 3. Admitted, the outcome would make the attacker a Chaos creature, against which Bless adds 3 defense. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10, abilities: { flying: true, enchantment_flying: false, ccFlight: true } },
    b: { def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  ccFlightCastMoM131: {
    summary: 'Chaos Channels\' Wings make the defender fly, so a ground unit cannot attack it in melee.',
    desc: 'Chaos Channels\' Wings on MoM 1.31, stated as the drawn outcome (CLAUDE.md, *Rulings*): the cast writes `mutations` 0x08 on the permanent record (`Apply_Chaos_Channels`, 131:0xA4EBA), the defender flies, and the click handler\'s `BU_Can_Reach_Target` test (131:0x6D308) refuses the ground attacker\'s melee click, so nothing is dealt (without the cast: 3.0). The attack instrument (tools/attack_compare.js) agrees.',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { ccFlight: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  ccSecondOutcomeRefusedMoM131: {
    summary: 'A unit with Chaos Channels\' armor cannot get a second outcome, so Fire Breath is refused.',
    desc: 'Two Chaos Channels outcomes marked on one MoM 1.31 unit are two casts (CLAUDE.md, *Rulings*): Armor lands first in the request order, and the second cast\'s screen refuses a unit whose `mutations` carry any Chaos Channels outcome (131:0xA4F9A), so Fire Breath is not written and the attacker deals its melee 1 alone. The attack instrument (tools/attack_compare.js), which casts both through WIZARDS.EXE\'s own overland screen, agrees.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, abilities: { ccDefense: true, ccFireBreath: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  ccFireBreathRefusedOnMissileUnitMoM131: {
    summary: 'Chaos Channels can never give Fire Breath to a unit with a missile attack.',
    desc: 'Chaos Channels\' Fire Breath stated on a MoM 1.31 unit with a missile attack: `Apply_Chaos_Channels`\' reroll rejects Fire Breath for a type whose ranged_type is neither none nor thrown (131:0xA4E71), so the draw can never produce it and the request is refused (CLAUDE.md, *Rulings*): the unit keeps its missile attack. A melee click is made with that attack spent (CLAUDE.md, *Rulings*), so Battle_Unit_Attack makes the melee exchange (131:0x9AE55) and the attacker deals its melee 1. Enumerated with tools/attack_compare.js against WIZARDS.EXE, which states the spent shots as the click does.',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'missile', rtb:1, hp:10, abilities: { ccFireBreath: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
});
