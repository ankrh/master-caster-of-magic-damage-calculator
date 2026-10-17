// Numeric presets. The predefined-unit matchups, the fire effects (Immolation, Wall of Fire,
// Warp Reality), Bless and the elemental protections, and the prayers.
definePresets({
  receivedHolyExternalMoM131: {
    summary: 'Holy Bonus 3 received from a nearby unit raises the attacker\'s melee 1 to 4.',
    desc: 'Received Holy Bonus 3 seeds the original side maximum after each native clear, under CLAUDE.md Rulings. BU_Apply_Battlefield_Effects adds it to positive melee (131:0x900CE): melee 1 becomes 4, at 100% against no defense.',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, hp: 20, abilities: { enchantment_holyBonus: 3 } },
    b: { atk: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000 },
  },
  receivedResistancePrayermasterMoM131: {
    summary: 'A Myrmidon Paladin\'s own Prayermaster beats a received Resistance to All 1 when resisting Poison Touch.',
    desc: 'Paladin at Myrmidon rank supplies native Prayermaster Level+1, which exceeds Received Resistance to All 1 (combat.c 131:0x9AB2E). The initialized rank and the stronger hero maximum set the four Poison saves; its ordinary defense and counterattack remain native.',
    version: V_MOM_131,
    a: { atk: 1, weapon: 'magic', hp: 99,
      dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    bUnitName: 'Paladin',
    b: { hero: { rank: 'myrmidon', extraTalents: { noble: 1 } }, abilities: { enchantment_resistanceToAll: 1 } },
    expected: { dmgToA: 3.885, sdDmgToA: 1.650, dmgToB: 0.446, sdDmgToB: 0.635 },
    vacuity: { 'b.ability.enchantment_resistanceToAll': 'Keep: external 1 is weaker than this hero rank’s Prayermaster maximum; receivedResistanceBeatsPrayermasterMoM131 states the stronger external contribution.' },
  },
  receivedResistanceBeatsPrayermasterMoM131: {
    summary: 'A received Resistance to All 3 beats the Paladin\'s own Prayermaster (no stacking) against Poison Touch.',
    desc: 'Received Resistance to All 3 exceeds the Myrmidon Paladin native Prayermaster maximum Level+1 (combat.c 131:0x9AB2E). The external maximum replaces it without stacking; the extra resistance distinguishes the Poison saves from receivedResistancePrayermasterMoM131.',
    version: V_MOM_131,
    a: { atk: 1, weapon: 'magic', hp: 99,
      dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    bUnitName: 'Paladin',
    b: { hero: { rank: 'myrmidon', extraTalents: { noble: 1 } }, abilities: { enchantment_resistanceToAll: 3 } },
    expected: { dmgToA: 3.885, sdDmgToA: 1.650, dmgToB: 0.047, sdDmgToB: 0.212 },
  },
  receivedHolyProviderDominatesMoM131: {
    summary: 'The attacker\'s own Holy Bonus 5 beats a received Holy Bonus 3; they don\'t stack, so melee 1 becomes 6.',
    desc: 'The participating unit supplies Holy Bonus 5; Received Holy Bonus 3 is the weaker off-card contribution. Native provider maximum (combat.c 131:0x9AA1C) remains 5, giving melee 1+5=6 rather than stacking to 9.',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, hp: 20, abilities: { enchantment_holyBonus: 3 },
      dosSpecial: { magnitude: 5, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    b: { atk: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000 },
    vacuity: { 'a.ability.enchantment_holyBonus': 'Keep: the weaker external contribution is deliberately inert; the native maximum must select the participating provider 5. receivedHolyExternalDominatesMoM131 reverses the ordering.' },
  },
  receivedHolyExternalDominatesMoM131: {
    summary: 'A received Holy Bonus 8 beats the attacker\'s own Holy Bonus 5; they don\'t stack, so melee 1 becomes 9.',
    desc: 'Received Holy Bonus 8 exceeds the participating provider 5. Native maximum (combat.c 131:0x9AA1C) retains 8, giving melee 1+8=9 rather than stacking to 14.',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, hp: 20, abilities: { enchantment_holyBonus: 8 },
      dosSpecial: { magnitude: 5, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    b: { atk: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9, sdDmgToB: 0.000 },
    vacuity: { 'a.dosSpecial.holyBonus': 'Keep: the participating provider 5 is deliberately weaker than the external maximum 8; receivedHolyProviderDominatesMoM131 reverses the ordering.' },
  },
  receivedResistanceHolyFoldMoM131: {
    summary: 'Received Resistance to All 3 plus Holy Bonus 2 gives resistance 5 against Poison Touch; Holy counts once.',
    desc: 'Received Resistance to All 3 is before Holy Bonus 2. Native final fold adds Holy once (combat.c 131:0x9ACDD), yielding Resistance 5 from base 0. Four Poison saves therefore fail on die faces 6..10. Invulnerability absorbs the magic conventional attack.',
    version: V_MOM_131,
    a: { atk: 1, weapon: 'magic', hp: 20,
      dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, res: 0, hp: 20, abilities: { invulnerability: true, enchantment_holyBonus: 2, enchantment_resistanceToAll: 3 } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.992, sdDmgToB: 1.000 },
  },
  receivedResistanceProviderDominatesMoM131: {
    summary: 'The defender\'s own Resistance to All 5 beats a received 3, then Holy Bonus 2 adds: resistance 7 vs Poison.',
    desc: 'A participating Resistance to All provider 5 beats the stated off-card maximum 3; Holy Bonus 2 is added once afterwards, yielding Resistance 7. Four Poison saves fail on die faces 8..10 (combat.c 131:0x9AA70, 0x9ACDD). Invulnerability absorbs the magic conventional attack.',
    version: V_MOM_131,
    a: { atk: 1, weapon: 'magic', hp: 20,
      dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, res: 0, hp: 20, abilities: { invulnerability: true, enchantment_holyBonus: 2, enchantment_resistanceToAll: 3 },
      dosSpecial: { magnitude: 5, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: true } } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.195, sdDmgToB: 0.915 },
    vacuity: { 'b.ability.enchantment_resistanceToAll': 'Keep: external Resistance to All 3 must not stack with the participating provider 5. receivedResistanceHolyFoldMoM131 is the case without that provider.' },
  },
  receivedHolyExternalCP160: {
    summary: 'Holy Bonus 3 received from a nearby unit raises the attacker\'s melee 1 to 4.',
    desc: 'Received Holy Bonus 3 (MoM CP 1.60) joins the original side maximum after the native clear (160:0x9A96E), under CLAUDE.md Rulings. BU_Apply_Battlefield_Effects adds it to positive melee: melee 1 becomes 4, at 100% against no defense. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 1, toHitMod: 70, hp: 20, abilities: { enchantment_holyBonus: 3 } },
    b: { atk: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000 },
  },
  receivedHolyExternalDominatesCP160: {
    summary: 'A received Holy Bonus 8 beats the attacker\'s own Holy Bonus 5; they don\'t stack, so melee 1 becomes 9.',
    desc: 'Received Holy Bonus 8 (MoM CP 1.60) exceeds the participating provider 5, which the provider scan does not replace (160:0x9AA1C): melee 1+8=9 rather than 14. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 1, toHitMod: 70, hp: 20, abilities: { enchantment_holyBonus: 8 },
      dosSpecial: { magnitude: 5, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    b: { atk: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9, sdDmgToB: 0.000 },
    vacuity: { 'a.dosSpecial.holyBonus': 'Keep: the participating provider 5 is deliberately weaker than the received maximum 8, which it must not stack with.' },
  },
  receivedResistanceHolyFoldCP160: {
    summary: 'Received Resistance to All 3 plus Holy Bonus 2 gives resistance 5 against Poison Touch; Holy counts once.',
    desc: 'Received Resistance to All 3 and Received Holy Bonus 2 (MoM CP 1.60) join their side maxima (160:0x9A96E); the final fold adds Holy once, yielding Resistance 5 from base 0 against four Poison saves. Invulnerability absorbs the magic conventional attack. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 1, weapon: 'magic', hp: 20,
      dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, res: 0, hp: 20, abilities: { invulnerability: true, enchantment_holyBonus: 2, enchantment_resistanceToAll: 3 } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.992, sdDmgToB: 1.000 },
  },
  receivedResistanceProviderDominatesCP160: {
    summary: 'The defender\'s own Resistance to All 5 beats a received 3, then Holy Bonus 2 adds: resistance 7 vs Poison.',
    desc: 'A participating Resistance to All provider 5 (MoM CP 1.60) beats the received 3 in the provider scan (160:0x9AA70); Holy Bonus 2 is added once afterwards, yielding Resistance 7 against four Poison saves. Invulnerability absorbs the magic conventional attack. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 1, weapon: 'magic', hp: 20,
      dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, res: 0, hp: 20, abilities: { invulnerability: true, enchantment_holyBonus: 2, enchantment_resistanceToAll: 3 },
      dosSpecial: { magnitude: 5, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: true } } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.195, sdDmgToB: 0.915 },
    vacuity: { 'b.ability.enchantment_resistanceToAll': 'Keep: the received Resistance to All 3 must not stack with the participating provider 5. receivedResistanceHolyFoldCP160 is the case without that provider.' },
  },
  elementalPairDefenseMoM: {
    summary: 'Elemental Armor and Resist Elements don\'t stack against Nature magical ranged; only Armor\'s +10 applies.',
    desc: 'Both protections: 20 Nature magical ranged hits; Armor supersedes Resist Elements, def 10 at 30% block → 20 − 3 = 17 (16.1 if they stacked to 13). Source: combat.c Battle_Unit_Defense_Special / Combat.ResolutionHelpers.pas GetEffectiveDefense.',
    version: 'mom_1.31',
    a: { toHitMod: 70, rtbType:'magic_n', rtb:20, hp:30 },
    b: { def:0, hp:30, abilities: { resistElements:true, elementalArmor:true } },
    rangedCheck:true, rangedDist:2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 17.012, sdDmgToB: 1.448 },
  },
  elementalPairResistanceMoM: {
    summary: 'Elemental Armor and Resist Elements don\'t stack on resistance against Stoning Gaze; only Armor\'s +10 applies.',
    desc: 'Both protections vs Stoning Gaze -1: base resistance 0, Armor +10 supersedes Resist Elements, 10% failure times 10 HP; the gaze\'s physical 1 at To hit −20 lands nothing → E[dmg] = 1.002 (WIZARDS.EXE, tools/attack_compare.js). Source: combat.c Combat_Effective_Resistance / Combat.ResolutionHelpers.pas GetEffectiveResistance.',
    version: 'mom_1.31',
    a: { toHitMod: -20, atk:0, rtbType:'gaze_stoning', rtb:1, hp:30, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:1, res:0, hp:10, abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.998, sdDmgToB: 2.994, regDmgToB: 0.002, sdRegDmgToB: 0.045, irrDmgToB: 0.996, sdIrrDmgToB: 2.995 },
  },
  elementalPairDefenseCP: {
    desc: 'Both protections (CP 1.60) against 20 Nature magical ranged hits at 100%: Battle_Unit_Defense_Special adds Elemental Armor\'s 10 and skips Resist Elements (160:0x9A750, jmp at 160:0x9A753). A DOS card states no To Block modifier, so the ten defense dice block at 30% (faces 8 to 10 of Random(10), 153/512): 17.012. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: 'mom_cp_1.60.00',
    a: { toHitMod: 70, rtbType:'magic_n', rtb:20, hp:30 },
    b: { def:0, toBlkMod:70, hp:30, abilities: { resistElements:true, elementalArmor:true } },
    rangedCheck:true, rangedDist:2,
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 17.012, sdDmgToB: 1.448 },
  },
  elementalPairResistanceCP: {
    desc: 'Both protections (CP 1.60) vs Stoning Gaze -1: Combat_Effective_Resistance adds Elemental Armor\'s 10 and skips Resist Elements (160:0x990F5), so resistance 0 + 10 - 1 fails only on a Random(10) face of 10 (51/512), stoning the 10 HP figure: 0.996 irreversible, and the gaze\'s physical 1 adds 0.002 regular. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: 'mom_cp_1.60.00',
    a: { toHitMod: -30, atk:0, rtbType:'gaze_stoning', rtb:1, hp:30, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:1, toBlkMod:70, res:0, hp:10, abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 0.998, sdDmgToB: 2.994, regDmgToB: 0.002, sdRegDmgToB: 0.045, irrDmgToB: 0.996, sdIrrDmgToB: 2.995 },
  },
  elementalPairDefenseCoM1: {
    desc: 'Both protections: 20 Nature magical ranged hits; independent +12 and +4 defense, 16 blocks. Source: combat.c Battle_Unit_Defense_Special / Combat.ResolutionHelpers.pas GetEffectiveDefense.',
    version: 'com_6.08',
    a: { toHitMod: 70, rtbType:'magic_n', rtb:20, hp:30 },
    b: { def:0, toBlkMod:70, hp:30, abilities: { resistElements:true, elementalArmor:true } },
    rangedCheck:true, rangedDist:1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000 },
  },
  elementalPairResistanceCoM1: {
    desc: 'Both protections vs Stoning Gaze -1: base resistance 0, Resist Elements +4 alone, 70% failure times 10 HP. Source: combat.c Combat_Effective_Resistance / Combat.ResolutionHelpers.pas GetEffectiveResistance.',
    version: 'com_6.08',
    a: { toHitMod: -30, atk:0, rtbType:'gaze_stoning', rtb:1, hp:30, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:1, toBlkMod:70, res:0, hp:10, abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 4.583, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 7.000, sdIrrDmgToB: 4.583 },
  },
  elementalPairDefenseCoM2: {
    desc: 'Both protections: 20 magical ranged hits; independent +12 and +4 defense; modern 16th block die at 30%. Source: combat.c Battle_Unit_Defense_Special / Combat.ResolutionHelpers.pas GetEffectiveDefense.',
    version: 'com2_1.05.11',
    a: { modernAttacks:{ ranged:{ strength:20, type:'magic' } }, hitRanged:70, hp:30 },
    b: { def:0, toBlkMod:70, hp:30, abilities: { resistElements:true, elementalArmor:true } },
    rangedCheck:true, rangedDist:1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.7, sdDmgToB: 0.458 },
  },
  elementalPairResistanceCoM2: {
    desc: 'Both protections vs Stoning Gaze -1: base resistance 0, Resist Elements +4 alone, 70% failure times 10 HP. Source: combat.c Combat_Effective_Resistance / Combat.ResolutionHelpers.pas GetEffectiveResistance.',
    version: 'com2_1.05.11',
    a: { atk:0, hp:30, abilities: { stoningGaze:-1 } },
    b: { atk:0, def:1, toBlkMod:70, res:0, hp:10, abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 4.583, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 7.000, sdIrrDmgToB: 4.583 },
  },
  elementalPairDefenseWarlord: {
    desc: 'Both protections: 20 magical ranged hits; independent +12 and +4 defense; modern 16th block die at 30%. Source: combat.c Battle_Unit_Defense_Special / Combat.ResolutionHelpers.pas GetEffectiveDefense.',
    version: 'com2_warlord_1.5.12.9',
    a: { modernAttacks:{ ranged:{ strength:20, type:'magic' } }, hitRanged:70, hp:30 },
    b: { def:0, toBlkMod:70, hp:30, abilities: { resistElements:true, elementalArmor:true } },
    rangedCheck:true, rangedDist:1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.7, sdDmgToB: 0.458 },
  },
  elementalPairResistanceWarlord: {
    desc: 'Both protections vs Stoning Gaze -1: base resistance 0, Resist Elements +4 alone, 70% failure times 10 HP. Source: combat.c Combat_Effective_Resistance / Combat.ResolutionHelpers.pas GetEffectiveResistance.',
    version: 'com2_warlord_1.5.12.9',
    a: { atk:0, hp:30, abilities: { stoningGaze:-1 } },
    b: { atk:0, def:1, toBlkMod:70, res:0, hp:10, abilities: { resistElements:true, elementalArmor:true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 4.583, regDmgToB: 0.000, sdRegDmgToB: 0.000, irrDmgToB: 7.000, sdIrrDmgToB: 4.583 },
  },
  dualSourceImmolationCoM2: {
    desc: 'Modern innate plus cast Immolation sets one ability: 1 melee die and 10 fire dice at 30%, no defense or HP cap. Mean 3.3.',
    version: 'com2_1.05.11',
    a: { atk:1, hp:20, abilities: { immolation:true, enchantment_immolation: true } },
    b: { hp:20, def:0 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 3.300, sdDmgToB: 1.520 },
  },
  dualSourceImmolationWarlord: {
    desc: 'Warlord innate plus cast Immolation sets one ability: 1 melee die and 10 fire dice at 30%, no defense or HP cap. Mean 3.3.',
    version: 'com2_warlord_1.5.12.9',
    a: { atk:1, hp:20, abilities: { immolation:true, enchantment_immolation: true } },
    b: { hp:20, def:0 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 3.300, sdDmgToB: 1.520 },
  },
  // --- Predefined-unit Tests ---
  predefBarbSwordsVsSpears: {
    version: 'mom_1.31',
    summary: 'Barbarian Swordsmen attack Barbarian Spearmen: a basic melee matchup between normal units.',
    desc: 'Barbarian Swordsmen vs Barbarian Spearmen: basic normal-vs-normal melee',
    aUnitName: 'Barbarian Swordsmen',
    bUnitName: 'Barbarian Spearmen',
    expected: { dmgToA: 1.046, sdDmgToA: 0.953, dmgToB: 3.755, sdDmgToB: 1.728, regDmgToB: 3.764, sdRegDmgToB: 1.755 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. A roster-integration fixture: everything under test comes through aUnitName and bUnitName, which candidates() does not reach. Both records are asserted, so it is red if either roster entry drifts.',
    },
  },
  predefLongbowmenVsOrcSpears: {
    version: 'mom_1.31',
    summary: 'Longbowmen shoot Orc Spearmen from 2 squares: a basic missile ranged matchup.',
    desc: 'Longbowmen vs Orc Spearmen: ranged missile matchup at range 2',
    aUnitName: 'Longbowmen',
    bUnitName: 'Orc Spearmen',
    rangedCheck: true,
    rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.922, sdDmgToB: 1.671, regDmgToB: 3.930, sdRegDmgToB: 1.692 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. A roster-integration fixture on the ranged path: everything under test comes through aUnitName and bUnitName, which candidates() does not reach.',
    },
  },
  predefWarBearsVsDwarvenHalberdiers: {
    version: 'mom_1.31',
    summary: 'War Bears attack Dwarven Halberdiers: a Nature creature against tough normal infantry.',
    desc: 'War Bears vs Dwarven Halberdiers: Nature fantastic vs tough normal infantry',
    aUnitName: 'War Bears',
    bUnitName: 'Dwarven Halberdiers',
    expected: { dmgToA: 3.732, sdDmgToA: 2.041, dmgToB: 2.598, sdDmgToB: 1.639 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. A roster-integration fixture pairing a Nature fantastic record against tough normal infantry; everything under test comes through aUnitName and bUnitName, which candidates() does not reach.',
    },
  },
  predefGreatDrakeVsHydra: {
    version: 'mom_1.31',
    summary: 'Great Drake attacks a Hydra: creature against creature, with breath and the Hydra\'s many heads.',
    desc: 'Great Drake vs Hydra: fantastic vs fantastic, breath and multi-attack',
    aUnitName: 'Great Drake',
    bUnitName: 'Hydra',
    expected: { dmgToA: 3.730, sdDmgToA: 2.474, dmgToB: 31.055, sdDmgToB: 4.005 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. A roster-integration fixture on the fantastic-versus-fantastic path, breath and multi-attack included; everything under test comes through aUnitName and bUnitName, which candidates() does not reach.',
    },
  },
  predefDeathKnightsVsPaladins: {
    version: 'mom_1.31',
    summary: 'Death Knights attack Ultra Elite Paladins (Elite plus Warlord, adamantium): Life Steal vs strong troops.',
    desc: 'Death Knights vs Ultra Elite Paladins (Elite experience and the owner\'s Warlord retort): Death fantastic (life steal) vs strong normal unit',
    aUnitName: 'Death Knights',
    bUnitName: 'Paladins',
    b: { level: 'elite', weapon: 'adamantium', abilities: { warlordRetort: true } },
    expected: { dmgToA: 7.672, sdDmgToA: 4.180, dmgToB: 14.796, sdDmgToB: 2.983, regDmgToB: 14.829, sdRegDmgToB: 3.052 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A tokenisation artefact - containsRun looks for \'weapon adamantium\', \'level elite\' and \'warlord retort\' and the key names the two units. The rest of the fixture comes through aUnitName and bUnitName.',
    },
  },
  predefChaosSpawnVsUnicorns: {
    desc: 'Chaos Spawn vs Unicorns (MoM CP 1.60): multi-gaze + poison vs resistance-to-all, poison immunity. Type 104 runs both kill loops over the same unreduced four figures (160:0x99D73..0x99EAE), so a figure failing both is charged twice; the gaze publishes 22.142 of the 22.180. Chaos Spawn\'s Cause Fear rolls against the Unicorns\' figures in the counterattack block (BU_CauseFear(attacker, defender), 160:0x997FB) and takes 0.134 figures off the retaliation on average; with the figures the gaze killed, the retaliation deals 0.434. Enumerated against CP 1.60\'s WIZARDS.EXE (tools/attack_compare.js).',
    version: V_MOM_CP,
    aUnitName: 'Chaos Spawn',
    bUnitName: 'Unicorns',
    // The Unicorns' Resistance to All (+2) puts record Resistance at 9: against the gaze's −4,
    // each kill loop fails on a d10 above 5, faces 6 to 10, 255/512 of Random(10)'s words. The
    // stoning and death loops each roll once per defending figure over the same `Cur_Figures` 4,
    // independently, and the surviving figures retaliate, which is what dmgToA measures.
    expected: { dmgToA: 0.434, sdDmgToA: 1.078, dmgToB: 22.180, sdDmgToB: 3.495, regDmgToB: 16.056, sdRegDmgToB: 6.008, irrDmgToB: 11.953, sdIrrDmgToB: 6.000 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. A roster-integration fixture: everything under test comes through aUnitName and bUnitName, which candidates() does not reach.',
    },
  },

  // Roster-wiring coverage: the roster's Illusion token reaches the attack, and the
  // category expectations also pin the defender's retaliation against the stated loadout.
  predefPhantomWarriorsVsPaladins: {
    version: 'mom_1.31',
    summary: 'Phantom Warriors attack normal Paladins: Illusion ignores the Paladins\' defense.',
    desc: 'Phantom Warriors vs normal-rank, normal-weapon Paladins (MoM 1.31): roster Illusion zeroes defense; the game-weighted attack deals 5.379 mean damage.',
    aUnitName: 'Phantom Warriors',
    bUnitName: 'Paladins',
    b: { level: 'normal', weapon: 'normal' },
    expected: { dmgToB: 5.379, sdDmgToB: 1.942, regDmgToA: 8.367, sdRegDmgToA: 2.422 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. Roster-wiring coverage: the roster\'s Illusion token must reach the ability; a custom-stat fixture cannot detect a broken roster-token match. The discriminator is aUnitName, which candidates() does not reach.',
    },
  },
  predefPhantomWarriorsVsGreatDrakeCoM: {
    desc: 'Phantom Warriors vs Great Drake (CoM): roster Illusion zeroes defense 11 → 7 figs x 3 melee x 30% = 6.300 (0.321 if the roster token fails to match)',
    version: V_COM,
    aUnitName: 'Phantom Warriors',
    bUnitName: 'Great Drake',
    expected: { dmgToB: 6.300, sdDmgToB: 2.100, regDmgToA: 7.000, sdRegDmgToA: 0.001 },
    vacuity: {
      'no-ablatable-feature':
        'Keep. The CoM 1 arm of the roster-wiring coverage; the discriminator is aUnitName together with the version, neither of which candidates() reaches. A failed token match gives 0.321 against this 6.300.',
    },
  },

  // --- Immolation ---
  immolationMelee: {
    version: 'mom_1.31',
    summary: 'Immolation adds a Strength 4 fire hit to the attacker\'s melee against a one-figure defender.',
    desc: 'Immolation melee: 1atk 100% hit + immolation(4) 30% hit vs 1fig 0def 10HP → 1 + 1.2 = 2.2',
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:10 },
    expected: { dmgToB: 2.195, sdDmgToB: 0.915 },
  },
  immolationMoMStrength: {
    summary: 'Immolation strikes at Strength 4 alongside a melee 1 attack.',
    desc: 'Immolation Strength (MoM 1.31): strength 4 — 1atk 100% + imm(4)@30% vs 0def 20HP → 1 + 1.2 = 2.2',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:20 },
    expected: { dmgToB: 2.195, sdDmgToB: 0.915 },
  },
  immolationAreaMultiFig: {
    version: 'mom_1.31',
    summary: 'Immolation burns each of 4 one-HP figures; the game counts damage twice on figures melee also kills.',
    desc: 'Immolation area vs 4fig 1HP 0def: imm(4)@30% per fig capped at 1HP each + melee 1. The record takes the uncapped sum: an Immolation point on a figure the melee also kills is booked twice, so regular damage exceeds the 4 HP the unit had. The attack instrument agrees.',
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { figs:4, def:0, hp:1 },
    expected: { dmgToB: 3.703, sdDmgToB: 0.561, regDmgToB: 4.033, sdRegDmgToB: 0.856 },
  },
  immolationNoOverflow: {
    version: 'mom_1.31',
    summary: 'Immolation burns each of 2 two-HP figures, each burn capped at that figure\'s hit points.',
    desc: 'Immolation no overflow: vs 2fig 2HP 0def, imm(4)@30% per fig capped at 2HP + melee 1',
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { figs:2, def:0, hp:2 },
    expected: { dmgToB: 3.089, sdDmgToB: 0.911, regDmgToB: 3.209, sdRegDmgToB: 1.074 },
  },
  immolationMagicImmunity: {
    version: 'mom_1.31',
    summary: 'Magic Immunity stops Immolation completely; only the melee hit lands.',
    desc: 'Immolation blocked by Magic Immunity: melee 1 only, immolation does 0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.immolation':
        'Keep. Inert as a consequence of the assertion: Magic Immunity blocks the immolation outright, so its strength cannot move a result the immunity has already emptied down to the melee 1. Magic Immunity is the live half at delta 1.2, which is immolationMelee\'s immolation share.',
    },
  },
  immolationRighteousness: {
    version: 'mom_1.31',
    summary: 'Righteousness blocks all Immolation damage; only the melee hit lands.',
    desc: 'Immolation vs Righteousness: def→50, str 4 @30% all blocked → melee 1 only',
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:10, abilities: { righteousness: true } },
    expected: { dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.immolation':
        'Keep. Inert as a consequence of the assertion: Righteousness raises Defense to 50 and every immolation point is blocked, so its strength cannot move the melee 1 that is left. Righteousness is the live half at delta 1.2.',
    },
  },
  immolationFireImmunity: {
    version: 'mom_1.31',
    summary: 'Fire Immunity blocks all Immolation damage; only the melee hit lands.',
    desc: 'Immolation vs Fire Immunity: def raised to 50, str 4 @ 30% all blocked → melee only',
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:10, abilities: { fireImmunity: true } },
    expected: { dmgToB: 1.000, sdDmgToB: 0.001 },
    vacuity: {
      'a.ability.immolation':
        'Keep. Inert as a consequence of the assertion: Fire Immunity raises Defense to 50 against the fire and every immolation point is blocked. Fire Immunity is the live half at delta 1.2.',
    },
  },
  immolationArmorPiercingIgnored: {
    version: 'mom_1.31',
    summary: 'Armor Piercing does not halve Large Shield\'s defense against Immolation.',
    desc: 'Armor Piercing does not halve Immolation defense (MoM 1.31): Large Shield supplies two defense dice against the spell, while melee meets Defense 0 for 1 certain damage. The total mean is 1.779 with or without AP; removing Large Shield gives 2.195. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false, armorPiercing: true } },
    b: { def:0, hp:20, abilities: { largeShield: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 1.779, sdDmgToB: 0.885 },
    vacuity: {
      'a.ability.armorPiercing':
        'Keep: the spell path supplies its own attack flags, so Armor Piercing does not halve Large Shield\'s two defense dice. Game enumeration gives 1.779 with or without AP; Immolation and Large Shield both change the total when removed.',
    },
  },
  immolationBothSides: {
    version: 'mom_1.31',
    summary: 'Both units have Immolation: each side\'s attack and counterattack burn the other.',
    desc: 'Both have immolation: A(1fig 1atk) + imm@30% vs B(4fig 1atk 0def 2HP) + imm@30%',
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { figs:4, atk:1, toHitMod:70, def:0, hp:2, abilities: { immolation: true, enchantment_immolation: false } },
    expected: { dmgToA: 5.195, sdDmgToA: 0.915, dmgToB: 5.404, sdDmgToB: 1.490,
      regDmgToB: 5.418, sdRegDmgToB: 1.519 },
  },
  immolationNotRangedCoM: {
    desc: 'Immolation + Ranged (CoM): does NOT fire with ranged → missile only (5 100% hit, 0 def = 5 dmg)',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { immolation: true, enchantment_immolation: true } },
    b: { def:0, hp:20 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that immolation does not fire on the ranged path in CoM, so the only feature the fixture adds cannot move the missile 5.',
      'a.ability.immolation':
        'Keep, and the absence is the rule under test. immolationRangedMoM runs the same card in MoM 1.31, where it does fire, and pins 6.200 against this 5.000; immolationNotRangedPatched is the CP 1.60 arm that adopts CoM\'s behaviour.',
    },
  },
  immolationRangedMoM: {
    summary: 'Immolation also fires with a missile ranged attack.',
    desc: 'Immolation + Ranged (MoM 1.31): fires with ranged → missile 5@100% + imm(4)@30% vs 0def = 5 + 1.2 = 6.2',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToB: 6.195, sdDmgToB: 0.915 },
  },
  immolationWithThrown: {
    summary: 'Immolation fires with both the thrown attack and the melee attack.',
    desc: 'Immolation + Thrown (MoM 1.31): fires in thrown+melee → thrown 3@100% + imm@30% + melee 1@100% + imm@30% = 6.4',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:3, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:20 },
    expected: { dmgToB: 6.391, sdDmgToB: 1.295 },
  },
  immolationNotThrownCoM2: {
    desc: 'Immolation is melee-only in CoM2: ApplyAttack runs it under `at = ATmelee`, so the Thrown call '
        + 'carries none — thrown 3@100% + melee 1@100% + one immolation(10)@30% = 7.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { thrown: { strength:3, type:'thrown' } }, hp:10, abilities: { immolation: true, enchantment_immolation: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 1.449 },
  },
  immolationCoMStrength10: {
    desc: 'Immolation Strength (CoM): strength 10 — 1atk 100% + imm(10)@30% vs 0def 20HP → 1 + 3 = 4',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: true } },
    b: { def:0, hp:20 },
    expected: { dmgToB: 4.000, sdDmgToB: 1.449 },
  },
  elemArmorImmolationCoM: {
    desc: 'CoM 1 Elemental Armor covers Immolation: melee 1 is blocked by base def 1; immolation str 10 is fully blocked by def 1+12 at 100% To Block → 0',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: true } },
    b: { def:1, toBlkMod:70, hp:20, abilities: { elementalArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.immolation':
        'Keep. Inert as a consequence of the assertion: CoM 1\'s Elemental Armor covers immolation, and def 1 + 12 at a 100% To Block blocks all ten points, so the strength cannot move a zero. Elemental Armor is the live half at delta 2.028.',
    },
  },
  immolationAtkZeroNoFire: {
    version: 'mom_1.31',
    summary: 'A unit with melee 0 deals no Immolation damage when it attacks.',
    desc: 'MoM 1.31: a melee call with attack 0 makes its Immolation call (131:0x99D6B) and then returns at its strength abort (0x99ED4), before the per-figure loop that adds `local_damage` to the damage of the call (0x9A544..0x9A566), so the Immolation lands nothing. The attack instrument agrees.',
    a: { atk:0, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:10 },
    expected: { dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the call with no melee strength discards its Immolation damage, so the only feature the fixture adds cannot move the zero.',
      'a.ability.immolation':
        'Keep, and the absence is the rule under test. The discriminator is a.atk 0, which candidates() does not enumerate: immolationMelee is the nearest positive arm at 2.200, though not a one-value sibling - it also sets toHitMod.',
    },
  },
  immolationNotRangedPatched: {
    desc: 'Immolation + Ranged (MoM CP 1.60): fix — BU_ProcessAttack fires Immolation only on a melee or thrown attack (attack_mode <= am_Melee, 160:0x99D3D..0x99D41), so the missile volley deals its 5 at 100% against no defense and nothing more. The overland Immolation cast is refused on a unit with innate Immolation (160:0xB32A4); the innate ability is what the click reads. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { immolation: true, enchantment_immolation: true } },
    b: { def:0, hp:20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CP 1.60 patched the ranged firing out, so the only feature the fixture adds cannot move the missile 5.',
      'a.ability.immolation':
        'Keep, and the absence is the rule under test. immolationRangedMoM runs the same card in 1.31, before the fix, and pins 6.200 against this 5.000.',
    },
  },


  // --- Wall of Fire ---
  wallOfFireBasic: {
    version: 'mom_1.31',
    summary: 'Attacking a city wall defender behind Wall of Fire burns the attacker with Strength 5 fire.',
    desc: 'Wall of Fire basic (MoM str 5): 1 atk 100% hit vs 0 def — melee 1, WoF 5@30% vs 0def → 1.5 dmg to A',
    a: { atk:1, toHitMod:70, def:0, hp:10 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 1.494, sdDmgToA: 1.024, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  wallOfFireMultiFig: {
    version: 'mom_1.31',
    summary: 'Wall of Fire burns each of the attacker\'s 4 one-HP figures separately.',
    desc: 'Wall of Fire area: 4 figs 1hp — each fig binomial(5,0.3) capped at 1hp → 4×(1-0.7^5) = 3.3277',
    a: { figs:4, atk:1, toHitMod:70, def:0, hp:1 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 3.322, sdDmgToA: 0.750, dmgToB: 0.678, sdDmgToB: 0.750 },
  },
  wallOfFireMagicImmunity: {
    version: 'mom_1.31',
    summary: 'Magic Immunity protects the attacker from Wall of Fire.',
    desc: 'Wall of Fire blocked by Magic Immunity: melee 1 to B, WoF does 0 to A',
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'combat.wallOfFire':
        'Keep. Inert as a consequence of the assertion: the attacker\'s Magic Immunity blocks the wall outright, so the wall\'s presence cannot move a dmgToA of zero. Magic Immunity is the live half at delta 1.5, which is wallOfFireBasic\'s number.',
    },
  },
  wallOfFireRighteousness: {
    version: 'mom_1.31',
    summary: 'Righteousness protects the attacker from Wall of Fire.',
    desc: 'Wall of Fire vs Righteousness: def→50, str 5 @30% all blocked → 0 to A, melee 1 to B',
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { righteousness: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'combat.wallOfFire':
        'Keep. Inert as a consequence of the assertion: Righteousness raises the attacker\'s Defense to 50 and every wall point is blocked. Righteousness is the live half at delta 1.5.',
    },
  },
  wallOfFireFireImmunity: {
    version: 'mom_1.31',
    summary: 'Fire Immunity protects the attacker from Wall of Fire.',
    desc: 'Wall of Fire vs Fire Immunity: def raised to 50, str 5 @ 30% all blocked → 0 to A',
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { fireImmunity: true } },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.002, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'combat.wallOfFire':
        'Keep. Inert as a consequence of the assertion: Fire Immunity raises the attacker\'s Defense to 50 against the fire and every wall point is blocked. Fire Immunity is the live half at delta 1.5.',
    },
  },
  wallOfFireNotRanged: {
    version: 'mom_1.31',
    summary: 'A ranged attack does not cross Wall of Fire, so the attacker is not burned.',
    desc: 'Wall of Fire does NOT fire during ranged attack (attacker does not pass through)',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, def:0, hp:10 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    rangedCheck: true, rangedDist: 2,
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: a ranged attacker does not pass through the wall, so the wall has no effect available for the fixture to remove.',
      'combat.wallOfFire':
        'Keep, and the absence is the rule under test. The discriminator is a.rtbType, which candidates() does not enumerate: wallOfFireBasic is the melee card with the same wall and pins dmgToA 1.500.',
    },
  },
  wallOfFireCoM2Strength: {
    desc: 'Wall of Fire CoM2 strength 10: str 10 @ 30% vs 0 def → mean 3.0 dmg to A',
    version: V_COM2,
    a: { atk:1, hitChance:70, def:0, hp:20 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 3.000, sdDmgToA: 1.449, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  wallOfFireCoMStrength: {
    desc: 'Wall of Fire CoM 6.08 strength 10: str 10 @ 30% vs 0 def → mean 3.0 dmg to A',
    version: V_COM,
    a: { atk:1, toHitMod:70, def:0, hp:20 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 3.000, sdDmgToA: 1.449, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  resistElementsWallOfFireCoM: {
    desc: 'CoM 1 Resist Elements covers Wall of Fire: str 10 is fully blocked by def 6+4 at 100% To Block; melee 1 is blocked by defender def 1 → 0',
    version: V_COM,
    a: { atk:1, toHitMod:70, def:6, toBlkMod:70, hp:20, abilities: { resistElements: true } },
    b: { cityPosition: 'wall', atk:0, def:1, toBlkMod:70, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'combat.wallOfFire':
        'Keep. Inert as a consequence of the assertion: CoM 1\'s Resist Elements covers the wall, and def 6 + 4 at a 100% To Block stops all ten points, so the wall\'s presence cannot move a zero. Resist Elements is the live half at delta 0.012, the residue being the melee the defender\'s own def 1 otherwise blocks.',
    },
  },
  wallOfFireWarlordStrength: {
    desc: 'Wall of Fire Warlord: single figure str 12 @ 60% vs 0 def → mean 7.2 dmg to A',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, def:0, hp:20 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 7.200, sdDmgToA: 1.697, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  wallOfFireWarlordSingleFigure: {
    desc: 'Wall of Fire Warlord strikes ONE figure: 4 figs hp20 — str 12 @ 60% on a single fig → 7.2 to A (not 4×). Melee 4×1 to B.',
    version: V_WARLORD,
    a: { figs:4, atk:1, hitChance:70, def:0, hp:20 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 7.200, sdDmgToA: 1.697, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  wallOfFireWarlordDefenderMetalFires: {
    desc: 'Wall of Fire garrison boost grants defender +1 non-magic attack (Metal Fires): B melee counter 5→6 vs 0 def; WoF fire 7.2 + counter 6 = 13.2 to A',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, def:0, hp:100 },
    b: { cityPosition: 'wall', atk:5, hitChance:70, def:0, hp:10, abilities: { wallOfFireBoost: true } },
    wallOfFire: true,
    expected: { dmgToA: 13.200, sdDmgToA: 1.697, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  wallOfFireWarlordDefenderMagicWeapon: {
    desc: 'Wall of Fire garrison boost grants defender magic weapons (Metal Fires): B counter (atk 5+1) bypasses A Weapon Immunity (def 0+10 → 0). WoF fire 7.2 + counter 6 = 13.2 to A (0 without bypass)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, def:0, toBlkMod:70, hp:100, abilities: { weaponImmunity: true } },
    b: { cityPosition: 'wall', atk:5, hitChance:70, def:0, hp:10, abilities: { wallOfFireBoost: true } },
    wallOfFire: true,
    expected: { dmgToA: 13.200, sdDmgToA: 1.697, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  wallOfFireWarlordBoostOnAttacker: {
    desc: 'Garrison boost is per-unit and side-independent: boost on attacker A (no fire line). A melee 5→6 vs B def 0 → 6.0 to B (5.0 without the boost)',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, def:0, hp:10, abilities: { wallOfFireBoost: true } },
    b: { atk:0, toBlkMod:70, def:0, hp:20 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. A pure tokenisation artefact - containsRun looks for \'wall of fire boost\' and the key says \'wall of fire warlord boost\'. The feature is live at delta 1, and the claim is that the garrison bonus is per-unit and side-independent, so it lands on an attacker with no fire line at all.',
    },
  },
  wallOfFireWarlordBoostAfterCombatConversion: {
    desc: 'The block skips on `IF (BASEFANTASTIC(U)>0)` (UnitCalcPre.CAS!NOLUCKYSTAR!+15 "IF (BASEFANTASTIC(U)>0) THEN { GOTO") — the permanent record — so a combat conversion cannot withdraw the garrison bonus. Raise Dead makes A an unaligned fantastic creature during combat and the +1 melee stands: 5 -> 6 vs B def 0 gives 6.0, the same as the sibling wallOfFireWarlordBoostOnAttacker. Gating on the converted identity instead dropped the bonus and left 5.0.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, def:0, hp:10,
      abilities: { wallOfFireBoost: true, raiseDead: true } },
    b: { atk:0, toBlkMod:70, def:0, hp:20 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. The same tokenisation artefact; the boost is live at delta 1. a.abilities.raiseDead is inert on purpose and is the fixture\'s claim: the block skips on BASEFANTASTIC(U) (UnitCalcPre.CAS!NOLUCKYSTAR!+15 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"), the permanent record, so a combat conversion cannot withdraw the bonus and the total stays at wallOfFireWarlordBoostOnAttacker\'s 6.0. Gating on the converted identity instead dropped it to 5.0.',
    },
  },
  wallOfFireGarrisonSkipsApotheosisPermanentFantasticWarlord: {
    desc: 'The garrison block skips on `IF (BASEFANTASTIC(U)>0)` (UnitCalcPre.CAS!NOLUCKYSTAR!+15 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"), the permanent record, and Apotheosis writes `B.Fantastic := True` at $0059A390 into BaseUnits, where every later recalculation reads it. So the enchanted unit is Fantastic to this gate and takes no garrison bonus. Negative claim, the absence being the rule under test: melee 5 doubled by Apotheosis is 10 at 100% hit vs def 0 → 10.0. Reading the training-time flag instead added the +1 before the doubling, for 12.0; the sibling wallOfFireWarlordBoostOnAttacker without Apotheosis still measures the +1 at 6.0.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, def:0, hp:10,
      abilities: { wallOfFireBoost: true, apotheosis: true } },
    b: { atk:0, toBlkMod:70, def:0, hp:30 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.wallOfFireBoost':
        'Keep, and the absence is the rule under test: Apotheosis writes B.Fantastic into the permanent record the garrison gate at UnitCalcPre.CAS!NOLUCKYSTAR!+15 "IF (BASEFANTASTIC(U)>0) THEN { GOTO" reads, so the unit is Fantastic to that gate and takes no bonus. Apotheosis is the live half at delta 4; reading the training-time flag instead added the +1 before the doubling, for 12.0, and wallOfFireWarlordBoostOnAttacker measures the +1 without Apotheosis at 6.0.',
    },
  },
  wallOfFireGarrisonReachesHeroWarlord: {
    desc: 'The garrison block skips only on `IF (BASEFANTASTIC(U)>0)` (UnitCalcPre.CAS!NOLUCKYSTAR!+15 "IF (BASEFANTASTIC(U)>0) THEN { GOTO") and has no hero arm of its own, so a hero takes the +1 melee like any other non-Fantastic unit: 5 -> 6 at 100% hit vs def 0 gives 6.0, the same as the sibling wallOfFireWarlordBoostOnAttacker on a normal identity. A `!isHero` term taken from the helptext\'s "regular units" — prose, which the script outranks — would leave 5.0.',
    version: V_WARLORD,
    a: { identity: { isHero: true }, atk:5, hitChance:70, def:0, hp:10, 
      abilities: { wallOfFireBoost: true } },
    b: { atk:0, toBlkMod:70, def:0, hp:20 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.identity.isHero=true':
        'Keep, and the inertness is the claim: the sweep ablates unitType to \'normal\' (UNIT_FIELD_DEFAULTS, tools/preset_vacuity_sweep.js), and \'normal\' is precisely the identity a hero is asserted to answer alike. The block\'s only eligibility test is BASEFANTASTIC(U) (UnitCalcPre.CAS!NOLUCKYSTAR!+15 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"), so the gate admits both; no ablation between the two can move a number. a.ability.wallOfFireBoost is the live half at delta 1, and wallOfFireWarlordBoostOnAttacker pins the same 6.000 on the normal identity.',
    },
  },
  wallOfFireWarlordBoostBoulder: {
    desc: 'Garrison boost now covers boulder physical ranged: A boulder 5→6 @100% vs B def 0 → 6.0 to B (5.0 without boulder coverage)',
    version: V_WARLORD,
    rangedCheck: true, rangedDist: 1,
    a: { modernAttacks: { ranged: { strength:5, type:'boulder' } }, hitRanged:70, hitThrown:70, hitBreath:70, def:0, hp:10, abilities: { wallOfFireBoost: true } },
    b: { atk:0, toBlkMod:70, def:0, hp:20 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'name-binds-nothing':
        'Keep. The same tokenisation artefact; the feature is live at delta 1. The claim is the boulder coverage, and the discriminator for that is the modernAttacks ranged type, which candidates() does not enumerate.',
    },
  },
  wallOfFireWarlordFireLineNoBoost: {
    desc: 'Split: fire-line global alone does NOT grant the garrison boost. B has no boost → counter stays 5; WoF fire 7.2 + counter 5 = 12.2 to A (13.2 if the fire line still boosted)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, def:0, hp:100 },
    b: { cityPosition: 'wall', atk:5, hitChance:70, def:0, hp:10 },
    wallOfFire: true,
    expected: { dmgToA: 12.200, sdDmgToA: 1.697, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  // --- Magic Immunity vs Breath (version difference) ---
  magicImmunityFireBreathMoM: {
    summary: 'Magic Immunity blocks Fire Breath completely; only the melee hit lands.',
    desc: 'Magic Immunity vs Fire Breath (MoM): MI sets def to 50 — fire breath 4 blocked; melee atk 1 vs def 0 = 1 dmg',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'fire', rtb:4, hp:10 },
    b: { def:0, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.007 },
  },
  magicImmunityFireBreathCoM: {
    desc: 'Magic Immunity vs Fire Breath (CoM): MI no longer blocks breath (CoM v2.3) — fire breath 4 + melee 1 = 5 dmg',
    version: V_COM,
    a: { atk:1, toHitMod:70, rtbType:'fire', rtb:4, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CoM v2.3 stopped Magic Immunity blocking breath, so the only feature the fixture adds cannot move the 5.',
      'b.ability.magicImmunity':
        'Keep, and the absence is the rule under test. The MoM arm is elsewhere in the suite, where the same immunity does block a fire breath. version-dead is literally true and uninformative: this is the only com_6.08 preset that configures magicImmunity at all, so CoM 1\'s positive Magic Immunity behaviour is unasserted.',
    },
  },

  wallOfFireAfterThrown: {
    version: 'mom_1.31',
    summary: 'The thrown attack uses all figures before Wall of Fire burns them; melee uses the survivors.',
    desc: 'WoF sequence: thrown fires at full A count (4×1=4), then WoF kills ~3.33 A figs, melee uses survivors (~0.67) → 4.672',
    a: { figs:4, atk:1, toHitMod:70, rtbType:'thrown', rtb:1, def:0, hp:1 },
    b: { cityPosition: 'wall', atk:0, def:0, hp:20 },
    wallOfFire: true,
    expected: { dmgToA: 3.322, sdDmgToA: 0.750, dmgToB: 4.678, sdDmgToB: 0.750 },
  },
  wallOfFireAfterGazeCounter: {
    version: 'mom_1.31',
    summary: 'Wall of Fire burns both attacker figures though the defender\'s gaze already killed one; gaze damage is lost.',
    desc: 'WoF sequence: B gaze 3 overflow kills 1 of 2 A figs (2hp each) as pending damage; WoF reads the record, which still holds both figures, and burns both, so A dies on any wall point (P 0.972) → 3.972 to A, 0.028 to B. When the burn, applied at once, leaves the record with no figure, the pending gaze damage is never applied (131:0x873CE), so the regular damage of A is the burn alone. The attack instrument agrees.',
    a: { figs:2, atk:1, toHitMod:70, def:0, hp:2, abilities: { stoningImmunity: true } },
    b: { toHitMod: 70, cityPosition: 'wall', rtbType:'gaze_stoning', rtb:3, atk:0, def:0, hp:20, abilities: {  } },
    wallOfFire: true,
    expected: { dmgToA: 3.971, sdDmgToA: 0.167, dmgToB: 0.029, sdDmgToB: 0.167, regDmgToA: 4.939, sdRegDmgToA: 0.890 },
  },
  wallOfFireAfterThrownAndGaze: {
    version: 'mom_1.31',
    summary: 'Thrown attack, then the defender\'s gaze, then Wall of Fire burning a figure the gaze already killed.',
    desc: 'WoF sequence: thrown (2×1=2 to B), B gaze overflow (3 kills 1 A fig, pending), WoF burns both figures of the record, melee → 3.972 to A, 2.028 to B (wallOfFireAfterGazeCounter). The attack instrument agrees.',
    a: { figs:2, atk:1, toHitMod:70, rtbType:'thrown', rtb:1, def:0, hp:2, abilities: { stoningImmunity: true } },
    b: { toHitMod: 70, cityPosition: 'wall', rtbType:'gaze_stoning', rtb:3, atk:0, def:0, hp:20, abilities: {  } },
    wallOfFire: true,
    expected: { dmgToA: 3.971, sdDmgToA: 0.167, dmgToB: 2.029, sdDmgToB: 0.167, regDmgToA: 4.939, sdRegDmgToA: 0.890 },
  },
  wallOfFireBilateralGaze: {
    version: 'mom_1.31',
    summary: 'Both units gaze, then Wall of Fire burns the attacker before melee and counterattack.',
    desc: 'WoF with bilateral gaze: A gaze (2 to B) → B gaze (2 to A) → WoF (1.5 to A) → melee 1 + counter 1',
    a: { rtbType:'gaze_stoning', rtb:2, atk:1, toHitMod:70, def:0, hp:10, abilities: { stoningImmunity: true } },
    b: { cityPosition: 'wall', rtbType:'gaze_stoning', rtb:2, atk:1, toHitMod:70, def:0, hp:10, abilities: { stoningImmunity: true } },
    wallOfFire: true,
    expected: { dmgToA: 4.494, sdDmgToA: 1.024, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  wallOfFireLifeStealHealMoM131: {
    summary: 'Life Steal from the attacker\'s melee can heal back the Wall of Fire burn taken just before.',
    desc: 'MoM 1.31: the Wall of Fire burn is applied to the attacker at once (131:0x9EE79), so the Life Steal heals of its melee right after can take the burn back off. The attack instrument agrees.',
    version: V_MOM_131,
    a: { figs: 2, atk: 1, toHitMod: 70, def: 0, hp: 3, dosSpecial: { magnitude: 1, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { cityPosition: 'wall', atk: 0, def: 0, res: 0, hp: 10 },
    wallOfFire: true,
    expected: { dmgToA: 2.923, sdDmgToA: 1.349, dmgToB: 8.005, sdDmgToB: 2.669,
      regDmgToA: 0.310, sdRegDmgToA: 1.058, healToA: 8.270, sdHealToA: 4.480, regDmgToB: 1.360, sdRegDmgToB: 0.532, undDmgToB: 8.818, sdUndDmgToB: 4.810 },
  },
  immolationEnchantmentCastMoM131: {
    summary: 'Immolation cast as an enchantment on the attacker works like the Immolation ability.',
    desc: 'MoM 1.31 Immolation is an overland cast onto the permanent record (SPELLDAT eligibility 0), admitted by the overland target screen for a unit without the Immolation bit (131:0xB32A4), and BU_Apply_Specials sets it (131:0x8F66C): melee 1 at 100% + imm(4)@30% vs 0def 20HP → 2.2. The attack instrument agrees.',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, hp: 10, abilities: { enchantment_immolation: true } },
    b: { def: 0, hp: 20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.195, sdDmgToB: 0.915 },
  },
  doomBatVsBarbarianSpearmenMoM131: {
    summary: 'Doom Bat attacks Barbarian Spearmen; its Immolation burns all eight figures, in melee and counterattack.',
    desc: 'MoM 1.31 Doom Bat (roster Immolation) attacks Barbarian Spearmen: its melee call and the counterattack each carry the Immolation call, which reads all eight Spearmen figures as the record holds them. The attack instrument agrees.',
    version: V_MOM_131,
    aUnitName: 'Doom Bat',
    bUnitName: 'Barbarian Spearmen',
    expected: { dmgToA: 0.405, sdDmgToA: 0.620, dmgToB: 6.358, sdDmgToB: 1.510, regDmgToB: 6.591, sdRegDmgToB: 1.858 },
  },

  // --- Warp Reality ---
  warpRealityBasic: {
    version: 'mom_1.31',
    summary: 'Warp Reality cuts a non-Chaos attacker\'s to-hit from 30% to 10%.',
    desc: 'Warp Reality: non-chaos A gets -20% to hit (30%→10%), 1 atk vs 0 def → 0.1 dmg',
    a: { atk:1, hp:10 },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.299 },
  },
  warpRealityChaosExempt: {
    version: 'mom_1.31',
    summary: 'Warp Reality does not lower a Chaos creature\'s to-hit.',
    desc: 'Warp Reality: Chaos Fantastic A is exempt (30% to hit unchanged), 1 atk vs 0 def → 0.3 dmg',
    a: { atk:1, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'combat.warpReality':
        'Keep, and the absence is the rule under test: a Chaos Fantastic attacker is exempt, so the -20% is never charged and the 30% To Hit stands. The realm is the live half at delta 0.2 - ablating it drops the attacker out of the exemption and the total falls to 0.100.',
    },
  },
  warpRealityChaosRaceMoM131: {
    summary: 'Warp Reality also spares a normal (non-creature) unit of the Chaos race.',
    desc: 'Warp Reality (MoM 1.31): scalar `bu->race != rt_Chaos` at 131:0x9077A exempts a non-Fantastic Chaos-race attacker; 1 atk at 30% vs 0 def → 0.300.',
    version: V_MOM_131,
    a: { atk:1, hp:10, identity: { baseFantastic:false, baseRace:'Chaos' } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  warpRealityChaosRaceCP160: {
    desc: 'Warp Reality (CP 1.60): the battle race test `bu->race != rt_Chaos` (160:0x9077A, as in 1.31) exempts a non-Fantastic Chaos-race attacker, and only the defender takes the -2 To Hit (160:0x9079D); melee 1 at 30% (faces 8 to 10 of Random(10), 153/512) against no defense: 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, hp:10, identity: { baseFantastic:false, baseRace:'Chaos' } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  warpRealityChaosRaceCoM1: {
    desc: 'Warp Reality (CoM 1): scalar `bu->race != rt_Chaos` at com1:0x904DF exempts a non-Fantastic Chaos-race attacker; 1 atk at 30% vs 0 def → 0.300.',
    version: V_COM,
    a: { atk:1, hp:10, identity: { baseFantastic:false, baseRace:'Chaos' } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  warpRealityChaosChannelsExempt: {
    version: 'mom_1.31',
    summary: 'A unit with Chaos Channels counts as Chaos and ignores Warp Reality\'s to-hit penalty.',
    desc: 'Warp Reality: Chaos Channels unit is exempt (counts as Chaos), 1 atk vs 0 def → 0.3 dmg',
    a: { atk:1, hp:10, abilities: { ccDefense: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'combat.warpReality':
        'Keep, and the absence is the rule under test: Chaos Channels counts as Chaos for the exemption, so the -20% is never charged. Chaos Channels is the live half at delta 0.2, and warpRealityChaosExempt is the base-realm arm of the same claim.',
    },
  },
  warpRealityChaosChannelsUndeadExemptCoM2: {
    desc: 'Warp Reality (CoM2) still exempts a Chaos-Channelled attacker that a later Undead conversion re-tagged Death. The block is `(ownCG or oppCG) and (not IsChaosUnit(i))` at $005A3E33, and the helper\'s second arm, `ChaosChannel(u) and EncUndead` at $00594FE4, recovers the Chaos realm the Undead normalization ($0059FBD0) overwrote - so the -20% is never charged and 1 atk keeps the unmodified 30% To Hit against Defense 0 -> 0.300. Reading the scalar realm alone sees Death, charges the penalty, and gives 1 atk at 10% -> 0.100.',
    version: V_COM2,
    a: { atk:1, hp:10, abilities: { ccDefense: true, undead: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
    vacuity: {
      'combat.warpReality':
        'Keep, and the absence is the rule under test: the exemption holds, so the -20% is never charged and the 30% To Hit stands. a.ability.ccDefense is the live half at delta 0.2 - ablating it leaves a plain Death unit no arm of the helper names, and the total falls to 0.100.',
      'a.ability.undead':
        'Keep, and the absence is the rule under test: the claim is that the Undead conversion does not cost this attacker the exemption, so ablating Undead has to leave the same 0.300 - it removes the very overwrite the recovery arm exists to undo. warpRealityChaosChannelsExempt is this fixture without the Undead half and pins the same 0.300 in MoM 1.31, where the engine has no helper and none is needed.',
    },
  },
  warpRealityMagicImmunityNotExempt: {
    version: 'mom_1.31',
    summary: 'Magic Immunity does not protect against Warp Reality\'s to-hit penalty.',
    desc: 'Warp Reality bypasses Magic Immunity: non-chaos A with MagicImm still gets -20% to hit → 0.1 dmg',
    a: { atk:1, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.299 },
    vacuity: {
      'a.ability.magicImmunity':
        'Keep, and the absence is the rule under test: the exemption is realm-based, not immunity-based, so Magic Immunity does not buy out of the -20%. Warp Reality is the live half at delta 0.2, and warpRealityChaosExempt is the same card with a realm that does exempt, at 0.300.',
    },
  },
  warpRealityBothSides: {
    version: 'mom_1.31',
    summary: 'Warp Reality lowers to-hit for both the attack and the defender\'s counterattack.',
    desc: 'Warp Reality penalizes both sides: A 1 atk 10%, B 1 atk 10% → 0.1 dmg each',
    a: { atk:1, hp:10 },
    b: { atk:1, hp:10 },
    warpReality: true,
    expected: { dmgToA: 0.100, sdDmgToA: 0.299, dmgToB: 0.100, sdDmgToB: 0.299 },
  },
  warpRealityFloorAt10: {
    version: 'mom_1.31',
    summary: 'Warp Reality cannot push to-hit below the 10% minimum.',
    desc: 'Warp Reality floors at 10%: A starts at 10% (toHitMod -20), WR -20% → still 10% → 0.1 dmg',
    a: { atk:1, toHitMod:-20, hp:10 },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.299 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the attacker already stands at the 10% floor, so the -20% has nowhere to take it and nothing the fixture configures can move the number.',
      'combat.warpReality':
        'Keep, and the absence is the rule under test. The discriminator is a.toHitMod -20, which candidates() does not enumerate: warpRealityMagicImmunityNotExempt is the same non-exempt attacker at the default To Hit and pins 0.100 from 0.300, the full -20%.',
    },
  },
  warpRealityChaosExemptAtBlockWarlord: {
    desc: 'Warp Reality reads its Chaos exemption at its own block, not against the record the recalculation leaves. Spirit Link asserts Fantastic in the early script hook (UnitCalcPre.CAS!NOSPIRITLINK!-16..-13 "IF GETENCHANTMENTFLAG(U,EncDummyArmor,1) THEN { SETOLENCHANTMENTFLAG(U,EncHolyArmor,0,1); }" "IF (GetEnchantmentFlag(U,EncSpiritLink,1)=0) THEN { GOTO") and clears it again in the late script hook (UnitCalc.CAS!NOTICEAGE!+2..+3 ": Effect of Sentience, enchanted fantastic unit could not be targeted by fantastic-only spell and gain +2 resistance :" "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }"), and the Warp Reality block ($005A3E33) is compiled into the magic calculation, which runs between the two hooks — so a spirit-linked Chaos creature is still Chaos where the block stands and keeps its 30% to hit: 1 atk vs 0 def → 0.3. Reading the record the recalculation leaves instead sees normal_chaos, applies the -20% and gives 0.1.',
    version: V_WARLORD,
    a: { atk:1, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { spiritLink: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
    vacuity: {
      'combat.warpReality':
        'Keep, and the absence is the rule under test: the exemption holds, so the -20% is never charged. The claim is positional - the compiled Warp Reality block ($005A3E33) runs before the late script hook clears Spirit Link\'s Fantastic, so the block reads a still-Chaos record even though the recalculation later leaves normal_chaos. The realm is the live half at delta 0.2, and a.abilities.spiritLink is inert exactly because its clearing of Fantastic comes too late to be seen. Reading the record the recalculation leaves gives 0.100. version-dead holds across Warlord - the two Warlord presets configuring warpReality are this one and warpRealityDoesNotReachImmolationWarlord, and both deliberately make the key inert: this one because the Chaos exemption holds, that one because Immolation does not read a unit To Hit field.',
    },
  },
  // Warp Reality has no Immolation To Hit consumer: the modern damage-spell roll reads
  // `SpellTable[sp].hitchance`, not `U.hitchance`. The *unit* To Hit half of the positional claim
  // is asserted by `warpRealityChaosExemptAtBlockWarlord` above; the fixture below pins that
  // Immolation takes the spell table's chance.
  warpRealityDoesNotReachImmolationWarlord: {
    desc: 'Warp Reality does not reach Immolation. Its write is `Dec(U.hitchance,20)`, and the melee Immolation delivered by `DamageSpell` (Combat.ApplyAttack.pas:378-383, SImmolation = 99) rolls `AttackRoll(str, SpellTable[sp].hitchance)` at $005C1696..$005C16FF — the spell table\'s chance, never the unit\'s. Spell 99 sets no HitChance in either spells.ini, so it takes the documented 30% default. The attacker is non-Chaos, so the unit-side −20% is charged in full and has no melee strength to charge it against: Immolation 10 at 30% vs 0 def → 3.0. Charging the −20% to Immolation as well would give 1.0.',
    version: V_WARLORD,
    a: { atk:0, hp:10, abilities: { immolation: true, enchantment_immolation: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 1.449 },
    vacuity: {
      'combat.warpReality':
        'Keep, and the absence is the rule under test: Warp Reality is charged against this attacker (it is not Chaos and takes no exemption) and still moves nothing, because Immolation reads SpellTable[99].hitchance rather than U.hitchance. Ablation-inert is the assertion. Charging it would give 1.000. a.ability.immolation is the live half at delta 3.',
    },
  },
  warpRealityDoesNotReachImmolationMoM: {
    summary: 'Warp Reality lowers melee to-hit but not the to-hit of the attacker\'s Immolation.',
    desc: 'The DOS engines separate the two halves of the same claim in one fixture. `BU_ProcessAttack` hands Immolation to `Apply_Battle_Unit_Damage_From_Spell` (far target 0388:0039 = 0x87036, combat.c:2596), whose roll is `CMB_AttackRoll(attack_strength, 0)` at 131:0x87239, identical in CP 1.60 and CoM 1: the to-hit argument is a literal zero, so `bu->tohit -= 2` (131:0x9079D) cannot reach it. So the melee half takes the −20% and the Immolation half does not — 1 atk at 30%→10% = 0.1, plus Immolation 4 at an unmoved 30% = 1.2, total 1.3. Charging the −20% to the Immolation half as well would give 0.1 + 0.4 = 0.5.',
    version: V_MOM_131,
    a: { atk:1, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { def:0, hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.295, sdDmgToB: 0.963 },
  },
  warpRealityRanged: {
    version: 'mom_1.31',
    summary: 'Warp Reality\'s to-hit penalty also applies to missile ranged attacks.',
    desc: 'Warp Reality vs ranged: missile 1 atk, 30%→10% to hit vs 0 def → 0.1 dmg',
    a: { rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.299 },
  },

  hurricaneRanged: {
    desc: 'Hurricane: missile 1 atk gets -20% to hit (30%→10%) vs 0 def → 0.1 dmg',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.100, sdDmgToB: 0.300 },
  },
  hurricaneBreath: {
    desc: 'Hurricane: fire breath 1 atk gets -30% to hit (30%→10%, floored) vs 0 def → 0.1 dmg. Without Hurricane breath would hit at 30% → 0.3, so the breath-specific penalty is exercised.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { fireBreath: { strength:1, type:'fire' } }, hp:10 },
    b: { hp:10 },
    rangedCheck: false,
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.548 },
  },
  hurricaneMeleeUnaffected: {
    desc: 'Hurricane does not touch melee: 1 atk stays at 30% to hit vs 0 def → 0.3 dmg',
    version: V_WARLORD,
    a: { atk:1, hp:10 },
    b: { hp:10 },
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Hurricane does not reach melee, so the only feature the fixture adds cannot move the 0.300.',
      'combat.hurricane':
        'Keep, and the absence is the rule under test. hurricaneRanged and hurricaneBreath are the positive arms on the channels it does reach.',
    },
  },
  hurricanePenaltySizeRanged: {
    desc: 'Hurricane’s ranged penalty is 20 points, not 30: missile 2 at 100% to hit drops to 80% → 1.6 dmg. Paired with hurricanePenaltySizeBreath, which starts from the same 100% and lands on 70%. The 30%-base presets above cannot tell the two penalties apart because both floor at 10%. Without Hurricane this is 2.0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.600, sdDmgToB: 0.566 },
  },
  hurricanePenaltySizeBreath: {
    desc: 'Hurricane’s breath penalty is 30 points: fire breath 2 at 100% to hit drops to 70% → 1.4, plus 1 melee at an untouched 30% → 1.7 dmg. Paired with hurricanePenaltySizeRanged: same base, 10 points further down because Fire and Lightning Breath read the separate breath modifier. Without Hurricane this is 2.3.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { fireBreath: { strength:2, type:'fire' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { hp:10 },
    rangedCheck: false,
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.700, sdDmgToB: 0.794 },
  },
  // The Hurricane block skips a unit whose calculated `SLordOfStorm` is positive,
  // UnitCalc.CAS!NOAETHERSURGE!+7 "IF (GETSTAT(U,SLordOfStorm,0)>0) THEN { GOTO", and
  // `MASTER.CAS~"SLordOfStorm=101;"` names that stat `UNITS.INI` Custom2.
  hurricaneLordOfStormRosterWarlord: {
    desc: 'Hurricane skips a Lord of Storm roster unit. The Warlord Storm Giant [193] states Custom2=1 in UNITS.INI, so its magical ranged 18 keeps its To Hit of 30% + 20% = 50% vs 0 def → 9.0 dmg. Without the skip Hurricane takes it to 30% → 5.4. hurricaneFireGiantControlWarlord is the same shape on a giant without Custom2.',
    version: V_WARLORD,
    aUnitName: 'Storm Giant',
    b: { def: 0, hp: 100 },
    rangedCheck: true, rangedDist: 1,
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 2.121 },
  },
  hurricaneFireGiantControlWarlord: {
    desc: 'Control for hurricaneLordOfStormRosterWarlord: the Warlord Fire Giant [157] has no Custom2, so Hurricane takes its magical ranged 13 from 30% + 20% = 50% to 30% To Hit vs 0 def → 3.9 dmg. Without Hurricane this is 6.5.',
    version: V_WARLORD,
    aUnitName: 'Fire Giant',
    b: { def: 0, hp: 100 },
    rangedCheck: true, rangedDist: 1,
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.900, sdDmgToB: 1.652 },
  },
  hurricaneLordOfStormCustomWarlord: {
    desc: 'Hurricane skips a custom card stating Lord of Storm: the same unit as hurricanePenaltySizeBreath, whose fire breath 2 falls from 100% to 70% To Hit there, keeps its 100% here → 2.0, plus 1 melee at 30% → 2.3 dmg.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { fireBreath: { strength:2, type:'fire' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10, abilities: { lordOfStorm: true } },
    b: { hp:10 },
    rangedCheck: false,
    hurricane: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.300, sdDmgToB: 0.458 },
  },

  ccFireBreathClearedByDestinyCoM2: {
    desc: 'Base CoM2. Chaos Channels [93] leads the overland requests, so its Breath outcome is stored first (`OverlandEnchantmentFlags[EncCCBreath]`, F346 $005C431A). Destiny [229] still admits the unit: its admission reads owner, permanent Fantastic, hero, Create Outpost and its own base flag (F368.evidence.md:240-244), none of which the helper writes. Its `RemoveNormalUniteffects` then clears EncCCBreath (F276-source.evidence.md:87, $5C4403), so the unit ends as Destiny alone: no breath, Life realm, and Warp Reality charges its -20%: melee 1 doubled to 2 at 10% = 0.2. Without the clear the Chaos breath would survive and the pair deal 1.403.',
    version: V_COM2,
    a: { atk:1, hp:10, abilities: { destiny: true, ccFireBreath: true } },
    b: { hp:10, abilities: { fireImmunity: true } },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.200, sdDmgToB: 0.424 },
  },
  ccDefenseClearedByDestinyCoM2: {
    desc: 'Base CoM2. As ccFireBreathClearedByDestinyCoM2 for the Defense outcome: Destiny admits the Chaos-Channelled unit and its `RemoveNormalUniteffects` clears EncCCArmor (F276-source.evidence.md:89, $5C445B), so the unit is not Chaos and Warp Reality charges -20%: melee 2 at 10% = 0.2. Without the clear the unit stays Chaos, exempt, 0.6.',
    version: V_COM2,
    a: { atk:1, hp:10, abilities: { destiny: true, ccDefense: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.200, sdDmgToB: 0.424 },
  },
  ccFlightClearedByDestinyCoM2: {
    desc: 'Base CoM2. As ccFireBreathClearedByDestinyCoM2 for the Flight outcome: Destiny’s `RemoveNormalUniteffects` clears EncCCFlight (F276-source.evidence.md:88, $5C442F), so Warp Reality charges -20%: melee 2 at 10% = 0.2. Without the clear the unit stays Chaos, exempt, 0.6.',
    version: V_COM2,
    a: { atk:1, hp:10, abilities: { destiny: true, ccFlight: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.200, sdDmgToB: 0.424 },
  },
  ccFlightRefusedOnRosterFlyerCoM2: {
    desc: 'Base CoM2, roster Draconian Spearmen (template 66, `UNITS.INI` Flying=Yes, so the roster locks the Flying control on). The Flight outcome acts as if unchecked (user ruling 2026-09-23), which is the helper’s own exclusion on `BaseUnits.flying` (F346 $005C41C7; the byte LoadUnitsINI loads from Flying, F273.1e +$BC). The unit stays a normal Draconian and Warp Reality charges -20%, so the card deals exactly what it deals with Chaos Channels unchecked: 1.800 (measured). Admitted, the unit would be Chaos and exempt: 5.392.',
    version: V_COM2, aUnitName: 'Draconian Spearmen',
    a: { abilities: { ccFlight: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 1.273 },
  },
  bloodLustUndeadFlagRecoversChaosCoM2: {
    desc: 'Blood Lust sets `EncUndead` and only then writes `RCDeath` ($0059F600, the flag first and the race at $0059F68A; Q31 ladder block 4), so the Chaos realm it overwrites on a Chaos-Channelled unit is exactly what `IsChaosUnit` recovers through its `ChaosChannel(u) and EncUndead` arm ($00594FE4). Warp Reality therefore exempts this attacker: Blood Lust doubles melee 1 to 2 against the normal target, the To Hit stays the unmodified 30%, and the pair deal 0.600. Reading the scalar realm sees Death, charges the -20%, and gives 0.200. The type precedence this fixture was named for still holds - Chaos Channels Armor writes Chaos at $0059F5A5 and Blood Lust overwrites it at $0059F68A - but it is no longer observable through Warp Reality, because a unit carrying both flags answers True to the helper whichever write landed last.',
    version: V_COM2,
    a: { atk:1, hp:10, abilities: { bloodLust: true, ccDefense: true } },
    b: { hp:10 },
    warpReality: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
    vacuity: {
      'combat.warpReality':
        'Keep, and the absence is the rule under test: the exemption holds, so the -20% is never charged and the 30% To Hit stands. Both unit features are live - a.ability.ccDefense at delta 0.4, because without a Chaos Channels flag the helper has no recovery arm and the penalty lands for 0.200, and a.ability.bloodLust at delta 0.3, because without it the unit is plainly Chaos and only the undoubled 1 melee swings, for 0.300.',
    },
  },
  ccDefenseOverridesBlackChannelsMoM: {
    summary: 'Chaos Channels armor with Black Channels: the unit counts as Chaos, so Darkness adds no defense.',
    desc: 'Type precedence (MoM 1.31): BU_Apply_Specials writes Black Channels\' Death realm at 0x8F4A1 before demon-skin armor\'s Chaos realm at 0x8F6FE, so Chaos wins and Darkness gives nothing. Defense 2 + Black Channels 1 + armor 3 twice = 9; 12 certain melee hits against the base block chance deal mean 9.311, unchanged without Darkness. A Death realm would add one defense die and give 9.012. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    darkness: true,
    a: { atk:12, toHitMod:70, hp:10 },
    b: { atk:0, def:2, res:5, hp:20, abilities: { blackChannels: true, ccDefense: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 9.311, sdDmgToB: 1.373 },
    vacuity: {
      'combat.darkness':
        'Keep: Chaos Channels overwrites Black Channels\' Death realm with Chaos, so Darkness is inert. Game enumeration gives 9.311 with or without Darkness; removing Chaos Channels restores the Death realm and changes the mean to 10.805.',
    },
  },
  ccDefenseOverridesUndeadCoM1: {
    desc: 'Type precedence (CoM 1): the same two blocks are reordered — Undead\'s Death realm at com1:0x8F4BC, demon-skin armor\'s Chaos realm at com1:0x8F757 — so Chaos still wins and Darkness gives nothing. Defence 2 + armor 3 = 5; 12 certain hits against 5 certain blocks deal 7 (Death would take Darkness\' +1 and leave 6).',
    version: V_COM,
    darkness: true,
    a: { atk:12, toHitMod:70, hp:10 },
    b: { atk:0, def:2, res:5, toBlkMod:70, hp:10, abilities: { undead: true, ccDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: CoM 1 orders Undead\'s Death realm at com1:0x8F4BC before demon-skin armor\'s Chaos realm at com1:0x8F757, so Chaos wins and the unit is not Death. combat.darkness is inert for the same reason and by the same claim - a Death unit would take its +1 and leave 6 instead of 7. Chaos Channels is the live half at delta 2.',
    },
  },
  raiseDeadOverridesUndeadCoM2: {
    desc: 'Type precedence (CoM2): Raise Dead makes the unit unaligned fantastic, overriding Undead, so Exorcise −4 still reaches it but loses the created-undead −3: res 7 stays at effective 3, pFail=0.7, E[banish]=7 plus 1 physical → 8.0 (11.0 without Raise Dead)',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -4 } },
    b: { figs:2, def:0, res:7, hp:10, abilities: { undead: true, raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.583, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 7.000, sdIrrDmgToB: 4.583 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: Raise Dead makes the unit unaligned fantastic, overriding Undead, so Exorcise loses the created-undead -3 and the Undead status contributes nothing. Both other features are live - exorcise at delta 7 and raiseDead at delta 3, the latter being the 11.0 the same card reaches without the override.',
    },
  },
  raiseDeadOverridesUndeadWarlord: {
    desc: 'The Warlord arm of raiseDeadOverridesUndeadCoM2: Warlord ships the same $005A0420 conversion and the same spells.ini [137], so the Raise Dead cast writes the same EncNoHeal carrier and it overrides Undead here too. Exorcise -4 then loses the created-undead -3: res 7 stays at effective 3, pFail=0.7, E[banish]=7 plus 1 physical -> 8.0 (11.0 without Raise Dead). Warlord is a first-class rule set, and this row is its witness for the conversion.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -4 } },
    b: { figs:2, def:0, res:7, hp:10, abilities: { undead: true, raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 4.583, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 7.000, sdIrrDmgToB: 4.583 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: Raise Dead makes the unit unaligned fantastic, overriding Undead, so Exorcise loses the created-undead -3 and the Undead status contributes nothing. Both other features are live - exorcise at delta 7 and raiseDead at delta 3, the latter being the 11.0 the same card reaches without the override.',
    },
  },
  raiseDeadRefusedOnPermanentFantasticCoM: {
    desc: 'The CoM 1 Raise Dead race refusal: `F468_Raise_Dead` skips any candidate whose `bu->race >= RACE_FIRST_FANTASTIC` (com1:0xAB0A3), so a permanently Fantastic unit could never have been raised and the request is refused. The card keeps its Death realm, and CoM 1 reads that realm scalar twice: the Eternal Night enemy-resistance block is `bu->race != rt_Death` at com1:0x90B2A, so a Death unit is exempt and keeps res 5; the Darkness block is `bu->race == rt_Death` at com1:0x908F0 and pays it +1 Attack, +1 Defense and +1 Resistance. So res 5 + 1 = 6, and Poison 4 at CoM\'s -1 save gives 4 x (11 - 6)/10 = 2.000. Melee 1 against Defense 1 + 1 (Darkness) behind a 100% To Block adds nothing. Without the refusal the unit would be re-tagged No Heal, lose the exemption and the Darkness bonus, and pay 4 x (11 - 4)/10 = 2.800 - which is what eternalNightEnemyResistanceStaysScalarChaosChannelsUndeadNoHealCoM measures on a card whose realm is not permanent. The delta this fixture pins is 0.800.',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, abilities: { eternalNight: true}, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:1, toBlkMod:70, res:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' }, abilities: { raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 1.000 },
    vacuity: {
      'b.ability.raiseDead':
        'Keep, and the absence is the rule under test: the refusal makes a marked Raise Dead inert on a permanently Fantastic CoM 1 card, so ablating the mark must not move the number. The live halves are a.ability.eternalNight and a.dosSpecial.poison; dropping the race refusal (com1:0xAB0A3) moves this card to 2.800.',
    },
  },
  raiseDeadDoesNotOverrideUndeadMoM: {
    desc: 'CP 1.60 offers no Raise Dead control: the click reads nothing the returned unit\'s writes tell apart (`Reference docs/DOS reconstructed/F468.raise-animate-dead.evidence.md`, *What the click reads, CP 1.60 Raise Dead*), so the mark is cleared and the card is Undead alone. Undead makes the defender Death-race (160:0x8F3E4), so Dispel Evil\'s save takes -4 (160:0x99FA4) and, for the Undead mutation, a further -5 (160:0x99FCB): resistance 7 - 9 always fails, and Dispel Evil adds one figure\'s 10 HP as irreversible damage (160:0x9A00D) beside the melee 1 at 100%: 11. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, hp:10, abilities: { dispelEvil: true } },
    b: { figs:2, def:0, res:7, hp:10, abilities: { undead: true, raiseDead: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000, regDmgToB: 1.000, sdRegDmgToB: 0.000, irrDmgToB: 10.000, sdIrrDmgToB: 0.000 },
    vacuity: {
      'b.ability.raiseDead':
        'Inert because CP 1.60 does not offer the control (see the description): the mark is cleared before the card is prepared. Both other features are live at delta 10, and raiseDeadOverridesUndeadCoM2 is the CoM2 arm where Raise Dead overrides Undead.',
    },
  },
  mysticSurgeOverridesUndeadCoM2: {
    desc: 'Type precedence (CoM2): Mystic Surge makes the unit unaligned fantastic, overriding Undead, so Exorcise −4 loses the created-undead −3; its own −2 resistance leaves res 7 at effective 1, pFail=0.9, and its +2 defense cuts the physical hit to 0.49 → 9.49 (11.0 without Mystic Surge)',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { exorcise: -4 } },
    b: { figs:2, def:0, res:7, hp:10, abilities: { undead: true, mysticSurge: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.490, sdDmgToB: 3.041, regDmgToB: 0.490, sdRegDmgToB: 0.500, irrDmgToB: 9.000, sdIrrDmgToB: 3.000 },
    vacuity: {
      'b.ability.undead':
        'Keep, and the absence is the rule under test: Mystic Surge makes the unit unaligned fantastic, overriding Undead, so Exorcise loses the created-undead -3. Both other features are live - exorcise at delta 9 and mysticSurge at delta 1.51, the latter being the 11.0 the same card reaches without the override.',
    },
  },

  // --- Heroism ---
  heroismAttackerMoM131: {
    summary: 'Heroism makes normal Barbarian Spearmen fight as Elite in melee and thrown.',
    desc: 'MoM 1.31 Heroism on a Normal (XP 0) Barbarian Spearmen: the overland writer stores Calc_Unit_Level\'s return in _UNITS.Level (131:0xB3738). The XP gives level 0, and the kept Heroism bit raises it to 3 (131:0x9779D), so the unit fights with the Elite level bonuses: its battle record carries melee 3, thrown 3 and tohit 1, as the game\'s does. The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    aUnitName: 'Barbarian Spearmen',
    a: { abilities: { heroism: true } },
    b: { def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 19.125, sdDmgToB: 3.392 },
  },
  heroismDefenderVeteranMoM131: {
    summary: 'Heroism lifts Veteran High Men Spearmen to Elite, replacing the Veteran bonuses.',
    desc: 'MoM 1.31 Heroism on a Veteran (XP 60) High Men Spearmen defender: Calc_Unit_Level gives level 2 from the XP and raises it to 3 (131:0x9779D), so the Elite level bonuses and the +1 hit replace the Veteran ones (melee 2 to 3, resistance 6 to 7, hits 1 to 2). The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { figs: 4, atk: 4, toHitMod: 20, hp: 10 },
    bUnitName: 'High Men Spearmen',
    b: { level: 'veteran', abilities: { heroism: true } },
    expected: { dmgToA: 9.563, sdDmgToA: 2.398, dmgToB: 4.525, sdDmgToB: 1.882 },
  },
  heroismCustomAttackerMoM131: {
    summary: 'Heroism makes a normal custom attacker fight as Elite, just as on a roster unit.',
    desc: 'MoM 1.31 Heroism on a Normal (XP 0) non-Fantastic custom card: its row is below Magic Spirit\'s (CLAUDE.md, *Rulings*), so Calc_Unit_Level recomputes the level from the XP (131:0x9764A) and the kept Heroism bit raises it to 3 (131:0x9779D), as on a roster unit: 6.375 against 2.391 without Heroism. The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { figs: 4, atk: 2, hp: 1, abilities: { heroism: true } },
    b: { def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.375, sdDmgToB: 1.958 },
  },
  heroismCustomDefenderVeteranMoM131: {
    summary: 'Heroism lifts a Veteran custom High Men defender to Elite, replacing the Veteran bonuses.',
    desc: 'MoM 1.31 Heroism on a Veteran (XP 60) non-Fantastic custom defender: Calc_Unit_Level gives level 2 from the XP and raises it to 3 (131:0x9779D), so the Elite level bonuses replace the Veteran ones. The attack instrument agrees (enumerated).',
    version: V_MOM_131,
    a: { figs: 4, atk: 4, toHitMod: 20, hp: 10 },
    b: { identity: { baseRace: 'High Men' }, figs: 4, atk: 1, def: 2, res: 4, hp: 1, level: 'veteran', abilities: { heroism: true } },
    expected: { dmgToA: 4.781, sdDmgToA: 1.696, dmgToB: 4.501, sdDmgToB: 1.827, regDmgToB: 4.525, sdRegDmgToB: 1.882 },
  },
  heroismWarlordAttackerMoM131: {
    summary: 'Heroism plus the Warlord retort makes a normal custom attacker fight as Ultra Elite.',
    desc: 'MoM 1.31 Heroism on a Normal (XP 0) custom attacker whose owning wizard has the Warlord retort: Calc_Unit_Level raises the XP level 0 to 3 for the kept Heroism bit (131:0x9779D) and adds 1 for the retort (131:0x977C1), so the unit fights Ultra Elite: melee 1 + 2 at To_Hit 30% + 20%: 1.494 with the game\'s dice, where 3 x 0.5 = 1.5.',
    version: V_MOM_131,
    a: { figs: 1, atk: 1, hp: 10, abilities: { heroism: true, warlordRetort: true } },
    b: { atk: 0, def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 0.866 },
  },
  heroismEliteCrusadeWarlordDefenderMoM131: {
    summary: 'Elite defender with Heroism, Warlord and Crusade is Champion; game bug: Crusade counts twice for hit points.',
    desc: 'MoM 1.31 Heroism on an Elite (XP 120) custom defender whose owning wizard has the Warlord retort and Crusade: the XP level is already 3, so the writer\'s Calc_Unit_Level clears the bit it was just given (131:0x97775) and the retort and Crusade raise the stored level to 5, Champion. BU_Recompute_Hit_Points adds Crusade again (131:0x8E8FB), so the hit points count level 6: 1 + 3 = 4, where Champion alone gives 3. The attacker\'s 20 melee at To_Hit 100% overwhelms any block, so the defender takes its 4 hit points. Both wizards hold the retort and Crusade.',
    version: V_MOM_131,
    a: { figs: 1, atk: 20, toHitMod: 70, hp: 10, abilities: { warlordRetort: true, crusade: true } },
    b: { figs: 1, atk: 0, def: 0, hp: 1, level: 'elite', abilities: { heroism: true, warlordRetort: true, crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000, regDmgToB: 18.043, sdRegDmgToB: 1.328 },
  },

  // --- The owning wizard's Crusade and Warlord retort (MoM 1.31) ---
  crusadeAddsLevelAttackerMoM131: {
    summary: 'Crusade raises a Veteran custom attacker to Elite.',
    desc: 'MoM 1.31 Crusade: Calc_Unit_Level adds 1 to the level of a unit below Magic Spirit\'s row that is not Undead (131:0x977DC..0x97809), so a Veteran (XP 60) custom attacker fights Elite: melee 1 + 2 at To_Hit 30% + 10%: 1.195 with the game\'s dice, where Veteran\'s 2 at 30% gives 0.598.',
    version: V_MOM_131,
    a: { figs: 1, atk: 1, hp: 10, level: 'veteran', abilities: { crusade: true } },
    b: { atk: 0, def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.195, sdDmgToB: 0.848 },
  },
  crusadeHitPointsCountLevelTwiceMoM131: {
    summary: 'Game bug: Crusade counts twice for hit points, giving a Regular defender the Elite extra hit point.',
    desc: 'MoM 1.31 bug: a Regular (XP 20) custom defender whose owning wizard has Crusade is stored Veteran (Calc_Unit_Level, 131:0x97809), and BU_Recompute_Hit_Points adds Crusade to that stored level again (131:0x8E8C3..0x8E8FB), so its hit points count level 3 and gain the Elite hit (131:0x8EA3B): 1 + 1 = 2. Counted once, level 2 gives no hit and the defender would take 1. The attacker\'s 20 melee at To_Hit 100% overwhelms the Veteran defense 1.',
    version: V_MOM_131,
    a: { figs: 1, atk: 20, toHitMod: 70, hp: 10 },
    b: { figs: 1, atk: 0, def: 0, hp: 1, level: 'regular', abilities: { crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000, regDmgToB: 17.310, sdRegDmgToB: 1.209 },
  },
  crusadeUndeadHitPointsOnlyMoM131: {
    summary: 'Crusade does not raise an Undead unit\'s level, but still adds to its hit points.',
    desc: 'MoM 1.31: Calc_Unit_Level skips Crusade for a unit whose mutations carry Undead (131:0x97802), and BU_Recompute_Hit_Points has no such test (131:0x8E8C3..0x8E8F9). An Elite (XP 120) Undead custom defender whose owning wizard has the Warlord retort and Crusade is stored Ultra Elite, 3 + 1, and its hit points count level 5: 1 + 2 = 3. Crusade in the stored level too would give 4; Crusade in neither, 2. The attacker\'s 20 melee at To_Hit 100% overwhelms any block.',
    version: V_MOM_131,
    a: { figs: 1, atk: 20, toHitMod: 70, hp: 10 },
    b: { figs: 1, atk: 0, def: 0, hp: 1, level: 'elite', abilities: { undead: true, warlordRetort: true, crusade: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000, regDmgToB: 16.475, sdRegDmgToB: 1.343 },
  },
  warlordRetortAddsLevelMoM131: {
    summary: 'The Warlord retort raises an Elite custom attacker to Ultra Elite.',
    desc: 'MoM 1.31 Warlord retort: Calc_Unit_Level adds 1 to the level when the owner\'s warlord byte is positive (131:0x977BA..0x977C1), so an Elite (XP 120) custom attacker fights Ultra Elite: melee 1 + 2 at To_Hit 30% + 20%: 1.494 with the game\'s dice, where Elite\'s 40% gives 1.195.',
    version: V_MOM_131,
    a: { figs: 1, atk: 1, hp: 10, level: 'elite', abilities: { warlordRetort: true } },
    b: { atk: 0, def: 0, hp: 50 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 0.866 },
  },

  // --- Bless ---
  blessMeleeFromDeath: {
    version: 'mom_1.31',
    summary: 'Bless gives +3 defense against melee from a Death creature.',
    desc: 'Bless +3 def vs Death Fantastic melee: 5 atk 100% hit vs def 0+3=3 at 30% block → 5 − 0.9 = 4.1',
    a: { atk:5, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { atk:0, def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.104, sdDmgToB: 0.793 },
  },
  blessMeleeFromChaos: {
    version: 'mom_1.31',
    summary: 'Bless gives +3 defense against melee from a Chaos creature.',
    desc: 'Bless +3 def vs Chaos Fantastic melee: 5 atk 100% hit vs def 0+3=3 at 30% block → 5 − 0.9 = 4.1',
    a: { atk:5, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { atk:0, def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.104, sdDmgToB: 0.793 },
  },
  blessMeleeFromDeathCoM2: {
    desc: 'CoM2 Bless does NOT apply vs Death Fantastic melee: 5 atk 100% hit, def 0, 100% block → 5 dmg',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { atk:0, def:0, toBlkMod:70, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CoM2\'s Bless does not reach a melee attack whatever the attacker\'s realm, so neither the realm nor the Bless can move the 5.',
      'b.ability.bless':
        'Keep, and the absence is the rule under test: CoM2\'s Bless defense arm is gated on a spell attack (effectiveDefense:bless requires ctx.spellId > 0), which a melee attack is not. blessResistBonusCoM2 and destructionBlessCoM2 are the live CoM2 arms, at delta 5 and 75.',
    },
  },
  blessMeleeFromChaosCoM2: {
    desc: 'CoM2 Bless does NOT apply vs Chaos Fantastic melee: 5 atk 100% hit, def 0, 100% block → 5 dmg',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { atk:0, def:0, toBlkMod:70, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CoM2\'s Bless does not reach a melee attack whatever the attacker\'s realm, so neither the realm nor the Bless can move the 5.',
      'b.ability.bless':
        'Keep, and the absence is the rule under test, and the Chaos half of the realm pair blessMeleeFromDeathCoM2 opens: both realms the spell-attack arm would admit are refused on the melee path. blessResistBonusCoM2 and destructionBlessCoM2 are the live CoM2 arms.',
    },
  },
  blessMeleeFromNormal: {
    version: 'mom_1.31',
    summary: 'Bless gives no defense against melee from a normal unit.',
    desc: 'Bless does NOT apply vs Normal unit melee: 5 atk 100% hit vs def 0 → 5 dmg',
    a: { atk:5, toHitMod:70, hp:10 },
    b: { atk:0, def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Bless does not reach a melee attack, so the only feature the fixture adds cannot move the 5.',
      'b.ability.bless':
        'Keep, and the absence is the rule under test: the defense arm is realm-gated and a normal attacker\'s melee carries no realm. blessMeleeFromDeathCoM2 and blessMeleeFromChaosCoM2 close the other two realms in CoM2.',
    },
  },
  blessFireBreathAlwaysChaos: {
    version: 'mom_1.31',
    summary: 'Bless defends against Fire Breath even from a normal unit, as Fire Breath counts as Chaos.',
    desc: 'Bless +3 def vs Fire Breath (always Chaos) even from Normal unit: breath 5 vs def 3 at 30% block → 4.1, melee 1 vs def 0 (bless n/a) → 1; total 5.1',
    a: { atk:1, rtbType:'fire', rtb:5, toHitMod:70, hp:10 },
    b: { atk:0, def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.104, sdDmgToB: 0.793 },
  },
  blessLightningBreathAlwaysChaos: {
    version: 'mom_1.31',
    summary: 'Bless defends against Lightning Breath, but the breath\'s armor piercing halves the bonus.',
    desc: 'Bless +3 def vs Lightning Breath (always Chaos) — intrinsic AP halves bless: breath def floor((0+3)/2)=1 at 30% block → 4.7, melee 1 vs def 0 → 1; total 5.7',
    a: { atk:1, rtbType:'lightning', rtb:5, toHitMod:70, hp:10 },
    b: { atk:0, def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.701, sdDmgToB: 0.458 },
  },
  blessMagicChaosRanged: {
    version: 'mom_1.31',
    summary: 'Bless gives +3 defense against Chaos magical ranged attacks.',
    desc: 'Bless +3 def vs Chaos Magic ranged (always Chaos): 5 hits vs def 0+3=3 at 30% block → 4.1',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:5, hp:10 },
    b: { def:0, hp:10, abilities: { bless: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.104, sdDmgToB: 0.793 },
  },
  blessMissileFromDeathNoBonus: {
    version: 'mom_1.31',
    summary: 'Bless gives no defense against missiles, even when a Death creature fires them.',
    desc: 'Bless does NOT apply vs Missile from a Death Fantastic: a missile is realm-less (ranged_type 20−29), so it never inherits the attacker\'s Death realm. 5 hits vs def 0 → 5 dmg (would be 2 if the realm carried over)',
    a: { toHitMod:70, rtbType:'missile', rtb:5, hp:10, identity: { baseFantastic: true, baseRace: 'Death' } },
    b: { def:0, hp:10, abilities: { bless: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the missile never inherits the attacker\'s realm, so neither the realm nor the Bless can move the 5.',
      'b.ability.bless':
        'Keep, and the absence is the rule under test: a missile is realm-less (ranged_type 20-29), so a Death Fantastic firing one produces no realm for Bless to match. The Death Fantastic identity is inert for the same reason and is the other half of that claim; the realm carrying over would give 2.',
    },
  },
  blessThrownFromChaosNoBonus: {
    version: 'mom_1.31',
    summary: 'Bless gives no defense against a Chaos creature\'s thrown attack, but does against its melee.',
    desc: 'Bless does NOT apply vs plain Thrown from a Chaos Fantastic: Thrown is realm-less (ranged_type 100), unlike the attacker\'s melee. Thrown 5 vs def 0 = 5; melee 1 vs def 0+3=3 at 30% block → 0.343. Total 5.343 (4.443 if the realm carried over)',
    a: { atk:1, rtbType:'thrown', rtb:5, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { atk:0, def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.345, sdDmgToB: 0.475 },
  },
  blessArmorPiercingHalves: {
    version: 'mom_1.31',
    summary: 'Armor Piercing halves defense after Bless\'s +3 is added.',
    desc: 'Bless + Armor Piercing: pre-AP def 3+3=6, AP halves to 3 at 30% block, 7 atk → 7 − 0.9 = 6.1 (without bless def 1: 6.7)',
    a: { atk:7, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { armorPiercing: true } },
    b: { atk:0, def:3, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.104, sdDmgToB: 0.793 },
  },
  blessCauseFear: {
    version: 'mom_1.31',
    summary: 'Bless raises resistance against Cause Fear; game bug: the attacker can frighten itself.',
    desc: 'Bless +3 res vs Cause Fear (v1.31 self-fear bug fires even for immune A): B res 5+3=8, pFear=0.2; bug: E[A self-feared]=0.2 → E[A figs]=3.8 → dmgToB=11.4; E[B unfeared]=0.8 → dmgToA=2.4',
    a: { figs:4, atk:3, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: false, deathImmunity: true } },
    b: { atk:3, toHitMod:70, hp:99, def:0, res:5, abilities: { bless: true } },
    expected: { dmgToA: 2.402, sdDmgToA: 1.198, dmgToB: 11.402, sdDmgToB: 1.198 },
  },
  blessCauseFearImmune: {
    version: 'mom_1.31',
    summary: 'Bless lifts resistance to 10, so Cause Fear never works and the defender counterattacks in full.',
    desc: 'Bless +3 res → effective res 10 immune to Fear (no self-fear bug: bPFear=0): B res 7+3=10, not feared, full counter 1×3=3',
    a: { figs:4, atk:3, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: false, deathImmunity: true } },
    b: { atk:3, toHitMod:70, hp:99, def:0, res:7, abilities: { bless: true } },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 12.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.fear':
        'Keep. Inert as a consequence of the assertion: Bless takes B\'s Resistance from 7 to an effective 10, which no fear roll can beat, so the attacker\'s Cause Fear has no effect left to remove. a.abilities.deathImmunity is inert for the same reason. Bless is the live half at delta 0.9, and the fixture\'s second claim is dmgToA 3.000 - the full counter, so there is no self-fear.',
    },
  },
  blessLifeSteal: {
    version: 'mom_1.31',
    summary: 'Bless\'s +3 resistance reduces Life Steal damage.',
    desc: 'Bless +3 res vs Life Steal −3: melee 1 (100% hit vs 0 def) + effRes=5+3−3=5, sum(1..5)/10=1.5 → 2.5',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: true, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:20, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.494, sdDmgToB: 1.802, healToA: 1.494, sdHealToA: 1.802, regDmgToB: 1.000, sdRegDmgToB: 0.000, undDmgToB: 1.494, sdUndDmgToB: 1.802 },
  },
  blessDeathGaze: {
    version: 'mom_1.31',
    summary: 'Bless adds resistance against Death Gaze, and defense against the gaze itself, which counts as Death.',
    desc: 'Bless vs Death Gaze −3 (hidden ranged 1 so gaze fires in v1.31): +3 res → effRes=5+3−3=5, fail=0.5 → 5.0 death. Bless also grants +3 def against the gaze itself, since a Death Gaze is Death-realm regardless of the attacker\'s unit type, so the hidden 1 adds 0.5×0.3×0.7³=0.051',
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.032, sdDmgToB: 4.953, regDmgToB: 5.083, sdRegDmgToB: 5.009 },
  },
  blessMagicRangedDefMoM: {
    summary: 'Bless gives +3 defense against a Strength 7 Chaos magical ranged attack.',
    desc: 'MoM Bless +3 def vs Chaos magic ranged: 7 hits vs 3 dice at 30% block → 7 − 0.9 = 6.1',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'magic_c', rtb:7, hp:10 },
    b: { def:0, hp:10, abilities: { bless: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.104, sdDmgToB: 0.793 },
  },
  blessMagicRangedNoDefCoM: {
    desc: 'CoM 1 Bless gives NO def bonus vs Chaos magical ranged: its defense half needs ranged_type > 39, which excludes every conventional ranged type. 7 hits − 0 = 7 dmg (4 in MoM)',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'magic_c', rtb:7, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { bless: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CoM 1\'s Bless defense half cannot see a conventional ranged type, so the only feature the fixture adds cannot move the 7.',
      'b.ability.bless':
        'Keep, and the absence is the rule under test: the arm needs ranged_type > 39, which excludes every conventional ranged type. The MoM arm of the same card blocks 3.',
    },
  },
  blessMagicRangedNoDefCoM2: {
    desc: 'CoM2 Bless gives NO def bonus vs a magical ranged unit attack: its defense half is gated on a positive spell ID and ApplyAttack passes 0 for every unit channel. 7 hits − 0 = 7 dmg (MoM blocks 3, and a +5 here would leave 2)',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:7, type:'magic' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { bless: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CoM2\'s Bless defense half is closed for every unit attack channel, so the only feature the fixture adds cannot move the 7.',
      'b.ability.bless':
        'Keep, and the absence is the rule under test: the arm is gated on a positive spell ID and ApplyAttack passes 0 for every unit channel. MoM blocks 3 on the same card, and a +5 here would leave 2. blessResistBonusCoM2 and destructionBlessCoM2 are the live CoM2 arms, so the key is not dead in this version.',
    },
  },
  blessResistBonusMoM: {
    summary: 'Bless\'s resistance and defense bonuses both apply against a Death Gaze attack.',
    desc: 'MoM Bless vs Death Gaze −3: +3 res → effRes=5+3−3=5, pFail=0.5 → 5.0 death; +3 def vs the Death-realm gaze → physical 0.5×0.3×0.7³=0.051 = 5.051',
    version: V_MOM_131,
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 3, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { atk:0, def:0, res:5, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.032, sdDmgToB: 4.953, regDmgToB: 5.083, sdRegDmgToB: 5.009 },
  },
  blessResistBonusCoM2: {
    desc: 'CoM2 Bless +5 res vs Death Gaze −3: effRes=5+5−3=7, pFail=0.3 → 3.0. No hidden gaze strength: CoM2 stores stoning/death/doom gaze as three independent stats with no attack-strength slot, and the gaze fires without one.',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: -3 } },
    b: { atk:0, def:0, res:5, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 4.583 },
  },
  blessMagicRangedNoDefWarlord: {
    desc: 'Warlord Bless gives NO def bonus vs a magical ranged unit attack: the same positive-spell-ID gate excludes every ApplyAttack unit channel. 7 hits − 0 = 7 dmg (a +7 here would leave 0)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:7, type:'magic' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { bless: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Warlord\'s Bless defense half is closed for every unit attack channel, so the only feature the fixture adds cannot move the 7.',
      'b.ability.bless':
        'Keep, and the absence is the rule under test: the same positive-spell-ID gate excludes every ApplyAttack unit channel. A +7 here would leave 0.',
    },
  },
  blessFireBreathDefMoM: {
    summary: 'Bless defends against Strength 7 Fire Breath from a normal unit, but not against its melee.',
    desc: 'MoM Bless +3 def vs Fire Breath from a Normal unit: breath 7 vs 3 dice at 30% block → 6.1, melee 1 vs def 0 (bless n/a) → 1; total 7.1',
    version: V_MOM_131,
    a: { atk:1, rtbType:'fire', rtb:7, toHitMod:70, hp:10 },
    b: { atk:0, def:0, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.104, sdDmgToB: 0.793 },
  },
  blessFireBreathDefCoM: {
    desc: 'CoM 1 Bless +5 def vs Fire Breath: breath is ranged_type 101, the one attack class its defense half still covers. Breath 7 − 5 = 2, melee 1 − 0 = 1 → 3 dmg (5 in MoM)',
    version: V_COM,
    a: { atk:1, rtbType:'fire', rtb:7, toHitMod:70, hp:10 },
    b: { atk:0, def:0, toBlkMod:70, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blessImmolationDefMoM: {
    summary: 'Bless adds +3 defense against Immolation, which counts as Chaos, but not against normal melee.',
    desc: 'Bless adds three defense dice against Immolation (MoM 1.31): the spell path uses ranged_type 38 and the Chaos realm, with no type gate on Bless. Immolation meets Defense 1 + 3 = 4; the 3-strength certain-hit melee still meets Defense 1. Total mean 3.195, versus 3.670 without Bless or 2.701 without Immolation. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: false } },
    b: { atk:0, def:1, hp:20, abilities: { bless: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 3.195, sdDmgToB: 0.897 },
  },
  blessImmolationDefCoM: {
    desc: 'CoM 1 Bless gives NO def bonus vs Immolation — a channel exclusion, not an inert fixture: CoM 1 gates the Bless arm on ranged_type > 39 and the spell-damage helper passes exactly 39. Immolation def stays 1 vs strength 10 at 100% block → 2.028, plus melee 3 − 1 = 2 → 4.028 (a +5 here would leave 2.012)',
    version: V_COM,
    a: { atk:3, toHitMod:70, hp:10, abilities: { immolation: true, enchantment_immolation: true } },
    b: { atk:0, def:1, toBlkMod:70, hp:20, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.028, sdDmgToB: 1.399 },
    vacuity: {
      'b.ability.bless':
        'Keep, and the absence is the rule under test - a channel exclusion, not an inert fixture: CoM 1 gates the Bless arm on ranged_type > 39 and the spell-damage helper passes exactly 39. Immolation is the live half at delta 2.028, and blessImmolationDefMoM carries the MoM arm where the +3 does land.',
    },
  },
  blessResistBonusWarlord: {
    desc: 'Warlord Bless +4 res vs Death Gaze −3: effRes=5+4−3=6, pFail=0.4 → 4.0. Bless\'s +7 Defense half does not touch gaze (HELP.TXT: fire/lightning and Chaos/Death damage spells only), and Warlord has no hidden gaze strength stat.',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: -3 } },
    b: { atk:0, def:0, res:5, hp:10, abilities: { bless: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 4.899 },
  },

  // --- Elemental Armor / Resist Elements ---
  elemArmorMagicCRanged: {
    version: 'mom_1.31',
    summary: 'Elemental Armor gives +10 defense against Chaos magical ranged attacks.',
    desc: 'Elemental Armor +10 def vs Chaos magic ranged: 10 hits vs def 0+10=10 at 30% block → 7.0',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:10, hp:10 },
    b: { def:0, hp:10, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.012, sdDmgToB: 1.448 },
  },
  elemArmorMagicNRanged: {
    version: 'mom_1.31',
    summary: 'Elemental Armor gives +10 defense against Nature magical ranged attacks.',
    desc: 'Elemental Armor +10 def vs Nature magic ranged: 10 hits vs def 0+10=10 at 30% block → 7.0',
    a: { toHitMod: 70, rtbType:'magic_n', rtb:10, hp:10 },
    b: { def:0, hp:10, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.012, sdDmgToB: 1.448 },
  },
  elemArmorNotVsMagicS: {
    version: 'mom_1.31',
    summary: 'Elemental Armor gives no defense against Sorcery magical ranged attacks.',
    desc: 'Elemental Armor does NOT apply to Sorcery ranged: 5 hits vs def 0, 0 blocks → 5 dmg',
    a: { toHitMod: 70, rtbType:'magic_s', rtb:5, hp:10 },
    b: { def:0, hp:10, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Elemental Armor does not cover the Sorcery realm, so the only feature the fixture adds cannot move the 5.',
      'b.ability.elementalArmor':
        'Keep, and the absence is the rule under test: the cover is realm-gated and Sorcery is outside it. elemArmorImmolationCoM is a live arm of the same ability elsewhere in the suite.',
    },
  },
  elemArmorNotMelee: {
    version: 'mom_1.31',
    summary: 'Elemental Armor gives no defense against ordinary melee.',
    desc: 'Elemental Armor does NOT apply to melee: 10 hits vs def 0, no bonus → 10 dmg',
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { elementalArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Elemental Armor does not reach melee at all, so the only feature the fixture adds cannot move the 10.',
      'b.ability.elementalArmor':
        'Keep, and the absence is the rule under test: the cover is for elemental attack channels, and melee is not one. The discriminator is a.atk against the ranged siblings\' rtbType, which candidates() does not enumerate.',
    },
  },
  elemArmorFireBreath: {
    version: 'mom_1.31',
    summary: 'Elemental Armor gives +10 defense against Fire Breath, but not against melee.',
    desc: 'Elemental Armor +10 def vs Fire Breath: 5 breath hits vs 10 dice at 30% block → 2.06; melee 1 hit vs 0 def = 1; total 3.06',
    a: { atk:1, rtbType:'fire', rtb:5, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { elementalArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.070, sdDmgToB: 1.330 },
  },
  elemArmorLightningBreath: {
    version: 'mom_1.31',
    summary: 'Elemental Armor against Lightning Breath: the breath\'s armor piercing halves the defense.',
    desc: 'Elemental Armor +10 def vs Lightning Breath (intrinsic AP halves): floor((0+10)/2)=5 def at 30% block, 10 hits − 1.5 = 8.5 breath; melee 1 → 9.5',
    a: { atk:1, rtbType:'lightning', rtb:10, toHitMod:70, hp:10 },
    b: { def:0, hp:20, abilities: { elementalArmor: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.506, sdDmgToB: 1.024 },
  },
  resistElementsMagicC: {
    version: 'mom_1.31',
    summary: 'Resist Elements gives +3 defense against Chaos magical ranged attacks.',
    desc: 'Resist Elements +3 def vs Chaos magic ranged: 5 hits vs def 0+3=3 at 30% block → 4.1',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:5, hp:10 },
    b: { def:0, hp:10, abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.104, sdDmgToB: 0.793 },
  },
  elemArmorNotCumulative: {
    version: 'mom_1.31',
    summary: 'Elemental Armor and Resist Elements don\'t stack against Chaos magical ranged; only Armor\'s +10 applies.',
    desc: 'Elemental Armor supersedes Resist Elements: 15 hits vs def max(10,3)=10 at 30% block → 12.0 (11.1 if they stacked to 13)',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:15, hp:10 },
    b: { def:0, hp:20, abilities: { resistElements:true, elementalArmor:true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.012, sdDmgToB: 1.448 },
  },
  resistElementsNotVsMagicSMoM: {
    version: 'mom_1.31',
    summary: 'Resist Elements gives no defense against Sorcery magical ranged attacks.',
    desc: 'MoM Resist Elements does NOT apply to Sorcery ranged: 5 hits vs def 0 → 5 dmg',
    a: { toHitMod: 70, rtbType:'magic_s', rtb:5, hp:10 },
    b: { def:0, hp:10, abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Resist Elements does not cover the Sorcery realm, so the only feature the fixture adds cannot move the 5.',
      'b.ability.resistElements':
        'Keep, and the absence is the rule under test, and the Resist Elements twin of elemArmorNotVsMagicS: the weaker protection is gated the same way. resistElementsWallOfFireCoM is a live arm of the same value elsewhere in the suite.',
    },
  },
  resistElementsFireBreathMoM: {
    version: 'mom_1.31',
    summary: 'Resist Elements gives +3 defense against Fire Breath, but not against melee.',
    desc: 'MoM Resist Elements +3 def vs Fire Breath: 5 breath vs def 3 at 30% block → 4.1 + 1 melee = 5.1',
    a: { atk:1, rtbType:'fire', rtb:5, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { resistElements: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.104, sdDmgToB: 0.793 },
  },
  resistElementsFireBreathCoM2: {
    desc: 'CoM2 Resist Elements +4 def vs Fire Breath: 5 breath vs def 4 → 1 dmg + 1 melee = 2 total',
    version: V_COM2,
    a: { atk:1, modernAttacks: { fireBreath: { strength:5, type:'fire' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { resistElements: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  resistElementsMagicRangedCoM2: {
    desc: 'CoM2 Resist Elements +4 def vs magic ranged: 5 hits vs def 4 → 1 dmg. The modern engine attaches no realm to a projectile, so this one case is the CoM2 endpoint of both MoM contrasts beside it: +4 against `resistElementsMagicC`\'s +3, and applying at all where `resistElementsNotVsMagicSMoM`\'s Sorcery arm is excluded.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:5, type:'magic' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { resistElements: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  elemArmorMagicRangedCoM2: {
    desc: 'CoM2 Elemental Armor +12 def vs magic ranged: 5 hits vs def 12 → 0 dmg, where MoM\'s `elemArmorNotVsMagicS` takes nothing on the Sorcery realm its table has and the modern engine does not.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:5, type:'magic' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { elementalArmor: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  // --- Eldritch Weapon ---
  eldritchWeaponMelee: {
    summary: 'Eldritch Weapon lowers the defender\'s to-block from 30% to 20% against melee.',
    desc: 'Eldritch Weapon melee: toBlock 30% → 20% (1 shield, 20% block) → E[dmg]=0.800',
    a: { atk:1, toHitMod:70, hp:10, abilities: { eldritchWeapon: true } },
    b: { def:1, hp:10 },
    version: V_MOM_131,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.801, sdDmgToB: 0.399 },
  },
  eldritchWeaponRangedMissile: {
    summary: 'Eldritch Weapon also lowers the defender\'s to-block to 20% against missile fire.',
    desc: 'Eldritch Weapon missile ranged: toBlock 30% → 20% (1 shield, 20% block) → E[dmg]=0.800',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, abilities: { eldritchWeapon: true } },
    b: { def:1, hp:10 },
    version: V_MOM_131,
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.801, sdDmgToB: 0.399 },
  },
  eldritchWeaponWeaponUpgrade: {
    summary: 'Eldritch Weapon makes melee magical, bypassing Weapon Immunity, and lowers to-block.',
    desc: 'Eldritch Weapon upgrades normal→magic: bypasses WI (def stays 5 not 10) + toBlock 20% → E[dmg]=4.000',
    a: { atk:5, toHitMod:70, hp:10, abilities: { eldritchWeapon: true } },
    b: { def:5, hp:10, abilities: { weaponImmunity: true } },
    version: V_MOM_131,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.004, sdDmgToB: 0.893 },
  },
  eldritchWeaponRangedBypassesWI: {
    // MoM 1.31: Eldritch Weapon sets Weapon_Plus1 to 1 when it is 0 (BU_Apply_Specials,
    // 131:0x8F6C7..0x8F6D1), and a missile attack adds USA_IMMUNITY_WEAPON to its immunity mask
    // only while Weapon_Plus1 is 0 (131:0x99244..0x9924D), so Weapon Immunity does not raise the
    // defense. The -10% To Block (131:0x99EEF..0x99EF6, the ATT_ELDRITCH_WEAPON bit set on the missile at
    // 131:0x8F6BA) still applies: 5 hits vs 5 shields @20% block. Mean and spread from
    // tools/attack_compare.js (WIZARDS.EXE's BU_AttackTarget, Eldritch Weapon stated on
    // the permanent record).
    summary: 'Eldritch Weapon missiles bypass Weapon Immunity and lower to-block.',
    desc: 'Eldritch Weapon missile bypasses Weapon Immunity (Weapon_Plus1 set, 131:0x8F6D1; missile WI mask only at Weapon_Plus1 0, 131:0x99249): def stays 5, toBlock 20% → E[dmg]=4.000',
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { eldritchWeapon: true } },
    b: { def:5, hp:10, abilities: { weaponImmunity: true } },
    version: V_MOM_131,
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.004, sdDmgToB: 0.893 },
  },

  // --- Giant Strength ---
  giantStrengthMelee: {
    summary: 'Giant Strength adds +1 melee.',
    desc: 'Giant Strength +1 melee: base 1 atk + GS → 2 atk, 100% hit vs 0 def → E[dmg]=2.0',
    a: { atk:1, toHitMod:70, hp:10, abilities: { giantStrength: true } },
    b: { hp:10 },
    version: V_MOM_131,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  giantStrengthThrown: {
    summary: 'Giant Strength adds +1 to both thrown and melee.',
    desc: 'Giant Strength +1 thrown: atk 1+1=2, thrown 1+1=2, 100% hit vs 0 def → E[dmg]=4.0 (thrown+melee)',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, abilities: { giantStrength: true } },
    b: { hp:10 },
    version: V_MOM_131,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  giantStrengthZeroMelee: {
    summary: 'Giant Strength adds no melee to a unit with melee 0, but still adds +1 thrown.',
    desc: 'Giant Strength on a unit with no melee: the melee point is gated on `bu->melee > 0` (131:0x8F607) and is refused, while the thrown +1 carries no such gate. atk 0, thrown 1+1=2, 100% hit vs 0 def → E[dmg]=2.0, the thrown channel alone. giantStrengthThrown is this card with base melee 1 and pins 4.000, so the pair separates the gated write from the ungated one.',
    a: { atk:0, toHitMod:70, rtbType:'thrown', rtb:1, hp:10, abilities: { giantStrength: true } },
    b: { hp:10 },
    version: V_MOM_131,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  giantStrengthNotMissile: {
    summary: 'Giant Strength does not boost missile ranged attacks.',
    desc: 'Giant Strength does NOT boost missile ranged: base 1 + GS → still 1 rtb → E[dmg]=1.0',
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, abilities: { giantStrength: true } },
    b: { hp:10 },
    version: V_MOM_131,
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Giant Strength does not reach the missile slot, so the only feature the fixture adds cannot move the 1.',
      'a.ability.giantStrength':
        'Keep, and the absence is the rule under test: the bonus goes to melee only. The discriminator is a.rtbType, which candidates() does not enumerate.',
    },
  },

  // --- Prayer ---
  prayerToHit: {
    version: 'mom_1.31',
    summary: 'Prayer adds +10% to-hit to melee.',
    desc: 'Prayer To Hit: 1 atk, base 30% + Prayer +10% = 40% hit vs 0 def → 0.4',
    a: { atk:1, hp:10, abilities: { prayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  prayerToHitRanged: {
    version: 'mom_1.31',
    summary: 'Prayer adds +10% to-hit to missile ranged attacks.',
    desc: 'Prayer To Hit Ranged: missile 1 atk, base 30% + Prayer +10% = 40% hit vs 0 def → 0.4',
    a: { rtbType:'missile', rtb:1, hp:10, abilities: { prayer: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  prayerToBlock: {
    version: 'mom_1.31',
    summary: 'Prayer gives the defender +10% to-block and lowers the attacker\'s melee to-hit.',
    desc: 'Prayer To Block: 1 atk 90% hit (v1.31 Prayer penalty) vs def 1, 40% block → 0.9×0.6 = 0.54',
    a: { atk:1, toHitMod:70, hp:10 },
    b: { def:1, hp:10, abilities: { prayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.540, sdDmgToB: 0.498 },
  },
  prayerResistance: {
    version: 'mom_1.31',
    summary: 'Prayer adds +1 resistance against Poison Touch and also lowers the attacker\'s melee to-hit.',
    desc: 'Prayer Resistance: Prayer\'s +1 To Block also comes off the attacker\'s melee To Hit (131:0x99C21..0x99C41), so melee 1 at 90% vs def 0 → 0.9; Poison 4 vs base res 5 + Prayer +1 = res 6, pFail 40% → 1.6; total 2.5',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { prayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.492, sdDmgToB: 1.025 },
  },
  prayerEnemyMeleePenalty131: {
    summary: 'Game bug: the defender\'s Prayer lowers the attacker\'s melee to-hit from 30% to 20%.',
    desc: 'Prayer Enemy Melee Penalty (MoM 1.31): bug — B Prayer, A melee 30% → 20%. 1 atk vs 0 def → 0.2',
    version: V_MOM_131,
    a: { atk:1, hp:10 },
    b: { hp:10, abilities: { prayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.199, sdDmgToB: 0.399 },
  },
  prayerEnemyPenaltyNotRanged131: {
    summary: 'The enemy\'s Prayer does not lower the attacker\'s missile to-hit.',
    desc: 'Prayer Enemy Ranged Penalty (MoM 1.31): enemy penalty does NOT apply to ranged. Missile 1 atk 30% → still 0.3',
    version: V_MOM_131,
    a: { rtbType:'missile', rtb:1, hp:10 },
    b: { hp:10, abilities: { prayer: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that 1.31\'s enemy penalty does not reach a ranged attack, so the only feature the fixture adds cannot move the 0.300.',
      'b.ability.prayer':
        'Keep, and the absence is the rule under test: the penalty is charged against melee only in 1.31. The discriminator is a.rtbType, which candidates() does not enumerate, and prayerEnemyPenaltyRemovedPatched is the CP arm where even the melee penalty is gone.',
    },
  },
  prayerEnemyPenaltyRemovedPatched: {
    desc: 'Prayer Enemy Melee Penalty (MoM CP 1.60): fix — BU_ProcessAttack\'s melee arm no longer subtracts the defender\'s To Block, which Prayer raises (160:0x90371), from the attacker\'s To Hit (NOPs at 160:0x99C3A..0x99C3B). Melee 1 stays at 30% (faces 8 to 10 of Random(10), 153/512): 0.299. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, hp:10 },
    b: { hp:10, abilities: { prayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.299, sdDmgToB: 0.458 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that CP 1.60 removed the enemy penalty entirely, so the only feature the fixture adds cannot move the 0.299.',
      'b.ability.prayer':
        'Keep, and the absence is the rule under test: this is a melee card, where 1.31 does charge the penalty, so the version is the discriminator. version-dead is literally true and uninformative: this is the only mom_cp_1.60.00 preset that configures prayer at all, so CP\'s positive Prayer behaviour is unasserted.',
    },
  },

  // --- High Prayer ---
  highPrayerMeleeAtk: {
    version: 'mom_1.31',
    summary: 'High Prayer adds +2 melee.',
    desc: 'High Prayer Melee Atk: base 1 atk + HP +2 = 3 atk, 100% hit vs 0 def → 3 dmg',
    a: { atk:1, toHitMod:70, hp:10, abilities: { highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  highPrayerDefense: {
    version: 'mom_1.31',
    summary: 'High Prayer adds +2 defense and raises to-block to 40% against missiles.',
    desc: 'High Prayer Defense: missile 4 100% hit vs base def 1 + HP +2 = 3 at High Prayer\'s 40% block → 4 − 1.2 = 2.8',
    a: { toHitMod: 70, rtbType:'missile', rtb:4, hp:10 },
    b: { def:1, hp:10, abilities: { highPrayer: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.805, sdDmgToB: 0.848 },
  },
  highPrayerResistance: {
    version: 'mom_1.31',
    summary: 'High Prayer adds +3 resistance against Poison Touch and lowers the attacker\'s melee to-hit.',
    desc: 'High Prayer Resistance: High Prayer\'s +1 To Block also comes off the attacker\'s melee To Hit (131:0x99C21..0x99C41), so melee 1 at 90% vs def 0+2 at 40% block → 0.324; Poison 4 vs base res 5 + HP +3 = res 8, pFail 20% → 0.8; total 1.124',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { highPrayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.122, sdDmgToB: 0.926 },
  },
  highPrayerEnemyPenaltyRemovedCP160: {
    desc: 'High Prayer Enemy Melee Penalty (MoM CP 1.60): fix, as for Prayer (prayerEnemyPenaltyRemovedPatched) — BU_ProcessAttack\'s melee arm no longer subtracts the defender\'s To Block, which High Prayer raises by 1 (131:0x90296, 160:=), from the attacker\'s To Hit (NOPs at 160:0x99C3A..0x99C3B). Melee 1 at To_Hit 100% against High Prayer\'s defense 2 at To Block 40%: 0.362, where 1.31\'s To_Hit 90% gives 0.325 (as in highPrayerResistance). The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, hp:10 },
    b: { hp:10, abilities: { highPrayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.362, sdDmgToB: 0.481 },
  },
  highPrayerToHit: {
    version: 'mom_1.31',
    summary: 'High Prayer adds +10% to-hit to a missile attack, without boosting its strength.',
    desc: 'High Prayer To Hit: missile 1, base 30% + HP +10% = 40% hit vs 0 def → 0.4 (ranged isolates from +2 melee)',
    a: { rtbType:'missile', rtb:1, hp:10, abilities: { highPrayer: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.398, sdDmgToB: 0.490 },
  },
  highPrayerToBlock: {
    version: 'mom_1.31',
    summary: 'High Prayer raises the defender\'s to-block from 30% to 40%.',
    desc: 'High Prayer To Block: missile 10 100% hit vs def 8 + HP +2 = 10, 40% block → 10−4 = 6.0 (30% would give 7.0)',
    a: { toHitMod: 70, rtbType:'missile', rtb:10, hp:10 },
    b: { def:8, hp:20, abilities: { highPrayer: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.016, sdDmgToB: 1.548 },
  },
  highPrayerMeleeNotRanged: {
    version: 'mom_1.31',
    summary: 'High Prayer\'s +2 melee does not boost missile ranged attacks.',
    desc: 'High Prayer +2 melee does NOT boost ranged: missile 3, 100% hit, HP → still 3 (not 5)',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10, abilities: { highPrayer: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that High Prayer\'s +2 melee does not reach the ranged slot, so the only feature the fixture adds cannot move the 3.',
      'a.ability.highPrayer':
        'Keep, and the absence is the rule under test. The discriminator is a.rtbType, which candidates() does not enumerate; highPrayerMeleeAtk is the melee arm where the +2 does land.',
    },
  },
  highPrayerCombined: {
    version: 'mom_1.31',
    summary: 'High Prayer\'s +2 melee and +10% to-hit combine.',
    desc: 'High Prayer combined: atk 3+2=5 at 40% (30+10) vs 0 def → 5×0.4 = 2.0',
    a: { atk:3, hp:10, abilities: { highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.992, sdDmgToB: 1.095 },
  },

  // --- Warlord: Prayer + High Prayer stacking ---
  warlordPrayerStackAtk: {
    desc: 'Warlord Prayer+HP stack: atk 1 + HP +2 + Prayer +1 = 4, 100% hit vs 0 def → 4.0 (CoM2 would be 3.0)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { prayer: true, highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  warlordPrayerStackDef: {
    desc: 'Warlord Prayer+HP stack: atk 5 100% hit vs def 1 + HP +2 + Prayer +1 = 4, 100% block → 5−4 = 1.0 (CoM2 def 3 → 2.0). the 0.4 counterattack is the ungated-melee-write rule: the High Prayer +2 melee is the compiled region-c block and keeps its `B.attack > 0` gate, so it is skipped, while the Prayer Warlord top-up (UnitCalcPre.CAS!NORAGE!+7 "SETSTAT(U,SAttack,0,((GetStat(U,SAttack,0))+1));") is ungated and lands — permanent melee 0 becomes 1, at 30+10 = 40%',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:70, hp:20, abilities: { prayer: true, highPrayer: true } },
    expected: { dmgToA: 0.400, sdDmgToA: 0.490, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  warlordPrayerStackRes: {
    desc: 'Warlord Prayer+HP stack: Poison 5 vs base res 5 + HP +3 + Prayer +1 = res 9 (CoM2 −1 mod → eff 8), pFail 20%, poison E[dmg] = 1.0. Melee dmg = 0 (atk 1 vs def 10, all blocked). (CoM2 no stack: res 8 → eff 7 → pFail 30% → 1.5). the 0.4 counterattack is the ungated-melee-write rule: the High Prayer +2 melee is the compiled region-c block and keeps its `B.attack > 0` gate, so it is skipped, while the Prayer Warlord top-up (UnitCalcPre.CAS!NORAGE!+7 "SETSTAT(U,SAttack,0,((GetStat(U,SAttack,0))+1));") is ungated and lands — permanent melee 0 becomes 1, at 30+10 = 40%',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 5 } },
    b: { def:10, toBlkMod:70, res:5, hp:10, abilities: { prayer: true, highPrayer: true } },
    expected: { dmgToA: 0.400, sdDmgToA: 0.490, dmgToB: 1.000, sdDmgToB: 0.894 },
  },
  warlordPrayerStackToHitNoStack: {
    desc: 'Warlord Prayer+HP stack: To Hit does NOT stack. atk 1 + HP+2 + Prayer+1 = 4, base 30% + 10% (single bonus) = 40% vs 0 def → 4×0.4 = 1.6 (stacked 50% would give 2.0)',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { prayer: true, highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.600, sdDmgToB: 0.980 },
  },
  warlordPrayerStackToBlockNoStack: {
    desc: 'Warlord Prayer+HP stack: To Block does NOT stack. atk 10 100% hit vs def 0 + HP +2 + Prayer +1 = 3, base 30% + 10% (single bonus) = 40% block → 10 − 3×0.4 = 8.80 (stacked 50% would be 8.50). the 0.4 counterattack is the ungated-melee-write rule: the High Prayer +2 melee is the compiled region-c block and keeps its `B.attack > 0` gate, so it is skipped, while the Prayer Warlord top-up (UnitCalcPre.CAS!NORAGE!+7 "SETSTAT(U,SAttack,0,((GetStat(U,SAttack,0))+1));") is ungated and lands — permanent melee 0 becomes 1, at 30+10 = 40%',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, hp:20, abilities: { prayer: true, highPrayer: true } },
    expected: { dmgToA: 0.400, sdDmgToA: 0.490, dmgToB: 8.800, sdDmgToB: 0.849 },
  },
  com2PrayerHpSupersedes: {
    desc: 'CoM2 Prayer+HP: HP supersedes (no stack). atk 1 + HP +2 = 3 (Prayer adds nothing), 40% hit vs 0 def → 1.2',
    version: V_COM2,
    a: { atk:1, hp:10, abilities: { prayer: true, highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.200, sdDmgToB: 0.849 },
    vacuity: {
      'a.ability.prayer':
        'Keep, and the absence is the rule under test: High Prayer supersedes Prayer rather than stacking with it, so removing Prayer leaves the same 1.2. High Prayer is the live half at delta 0.8 - ablating it drops both the +2 attack and the To Hit step, to 0.4. This card measures the To Hit arm; prayerHpStackPairCoM2 measures the attack arm at a 100% hit.',
    },
  },
  prayerHpStackPairCoM2: {
    desc: 'Prayer+HP atk pair (CoM2): HP supersedes, atk 1 + 2 = 3, 100% hit vs 0 def → 3.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { prayer: true, highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.prayer':
        'Keep, and the absence is the rule under test: the attack arm of the same supersession com2PrayerHpSupersedes states, measured at a 100% To Hit so the attack value is the whole of it. High Prayer is the live half at delta 2, taking atk 1 to 3 rather than the 5 a stacking pair would give.',
    },
  },
  prayerHpStackPairWarlord: {
    desc: 'Prayer+HP atk pair (Warlord): stack, atk 1 + HP+2 + Prayer+1 = 4, 100% hit vs 0 def → 4.0',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { prayer: true, highPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },

  // --- Black Prayer ---
  blackPrayerAtkPenalty: {
    version: 'mom_1.31',
    summary: 'Black Prayer lowers the attacker\'s melee by 1.',
    desc: 'Black Prayer Atk: base 2 atk − 1 = 1, 100% hit vs 0 def → 1 dmg',
    a: { atk:2, toHitMod:70, hp:10, abilities: { blackPrayer: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  blackPrayerDefPenalty: {
    version: 'mom_1.31',
    summary: 'Black Prayer lowers the defender\'s defense by 1.',
    desc: 'Black Prayer Def: 2 atk 100% hit vs base def 2 − 1 = 1 at 30% block → 1.7',
    a: { atk:2, toHitMod:70, hp:10 },
    b: { def:2, hp:10, abilities: { blackPrayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.701, sdDmgToB: 0.458 },
  },
  blackPrayerResPenalty: {
    version: 'mom_1.31',
    summary: 'Black Prayer lowers resistance by 2 against Poison Touch.',
    desc: 'Black Prayer Res: melee 1 (100% hit) vs def 0 − 1 → 1; Poison 4 vs res 5−2=3, pFail 70% → 2.8; total 3.8',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, abilities: { blackPrayer: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.789, sdDmgToB: 0.919 },
  },
  blackPrayerRangedAtk: {
    version: 'mom_1.31',
    summary: 'Black Prayer lowers the attacker\'s missile ranged attack by 1.',
    desc: 'Black Prayer Ranged Atk: base 2 missile − 1 = 1, 100% hit vs 0 def → 1 dmg',
    a: { toHitMod: 70, rtbType:'missile', rtb:2, hp:10, abilities: { blackPrayer: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  blackPrayerThrownAtk: {
    version: 'mom_1.31',
    summary: 'Black Prayer lowers both thrown and melee by 1.',
    desc: 'Black Prayer Thrown Atk: base thrown 2 − 1 = 1, 100% hit vs 0 def → 1 thrown + base melee 2 − 1 = 1 at 100% hit → 2 total',
    a: { atk:2, rtbType:'thrown', rtb:2, toHitMod:70, hp:10, abilities: { blackPrayer: true } },
    b: { atk:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  blackPrayerDoomGazeUnchangedCoM2: {
    desc: 'Black Prayer (CoM2) does not write the independent Doom Gaze field: Doom Gaze 5 still deals 5 damage.',
    version: V_COM2,
    a: { atk:0, hp:10, abilities: { blackPrayer: true, doomGaze: 5 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.blackPrayer':
        'Keep, and the absence is the rule under test: CoM2 carries Doom Gaze in an independent field, which Black Prayer does not write, so the gaze is untouched. The gaze half is live at delta 5.',
    },
  },
  fieryFuryApotheosisTakesBaseFantasticArmWarlord: {
    desc: 'Fiery Fury branches once, on `IF (BASEFANTASTIC(U))` (UnitCalcPre.CAS!NOTHERO!+6 "IF (BASEFANTASTIC(U)) THEN {"), and that is the permanent record: Apotheosis writes `B.Fantastic := True` at $0059A390 into BaseUnits. So a unit trained as a regular one takes the THEN arm — First Strike and the Chaos realm — instead of the regular-unit package. A kills B (melee 5 doubled to 10 vs 8 HP) before B can counter, so B deals 0. Taking the ELSE arm instead gave +3 melee before the doubling, 16 rather than 10 and no First Strike, so B still countered — 5 melee at the default 30% block against the +4 Defense Apotheosis gives A, for 3.8. Both arms cap dmgToB at B\'s 8 HP, which is why the discriminating number is dmgToA.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { fieryFury: true, apotheosis: true } },
    b: { atk:5, hitChance:70, def:0, hp:8 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  fieryFuryUsesBaseFantasticForFirstStrikeWarlord: {
    desc: 'Fiery Fury branches on `IF (BASEFANTASTIC(U))` (UnitCalcPre.CAS!NOTHERO!+6 "IF (BASEFANTASTIC(U)) THEN {"), and a Combat Summoned unit is base-Fantastic: `CombatSummonUnit` writes the permanent flag at $005CBFF2 before it calls RecalculateUnits, so the flag is set by template rank. So this unit takes the THEN arm — First Strike and the Chaos realm — and not the ELSE arm\'s Flame Blade. Only First Strike suppresses the counter; a unit that dies in the exchange still counters otherwise, which is the rule fieryFuryApotheosisTakesBaseFantasticArmWarlord states from the other side. So the arm is carried by dmgToA: with First Strike, melee 5 kills B\'s 5 HP before it can answer, for 0. Taking the ELSE arm instead would give the regular-unit package\'s +3 for 8, capped at B\'s 5 HP — the same dmgToB — but no First Strike, so B would still counter for 5. B holds 5 HP rather than 8 so that dmgToA carries the First Strike half of the arm rather than dmgToB merely carrying the +3 half.',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { fieryFury: true, combatSummoned: true } },
    b: { atk:5, hitChance:70, def:0, hp:5 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
});
