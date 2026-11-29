// Numeric presets. Hillfort through Rage, the race-gated city buildings and their recruitment
// grants, and the mechanical-unit abilities (Artificer, Mechanical Expert, Rebuild).
definePresets({
  // --- Hillfort ---
  hillfortMissileWarlord: {
    desc: 'Hillfort Missile Immunity (Warlord): the block grants it to a unit of the strategic defender standing in the city (UnitCalc.CAS!NOTFIRSTTURN!+9 "IF (W=D) %AND (GETSTAT(U,SCoX,1)>5)"), here on a wall square. Missile 3 (100% hit) vs def 2 raised to 50 → 0; outside the city, 3 − 2 = 1',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp: 10 },
    b: { def: 2, toBlkMod: 70, hp: 10, cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 3,
    hillfort: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  hillfortMeleeUnaffectedWarlord: {
    desc: 'Hillfort does NOT protect vs melee: atk 3 (100% hit) vs def 2 (100% block) → 1',
    version: V_WARLORD,
    a: { atk: 3, hitChance:70, hp: 10 },
    b: { atk: 0, def: 2, toBlkMod: 70, hp: 10 },
    hillfort: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Hillfort does not reach a melee attack, so the only feature the fixture adds cannot move the number.',
      'b.ability.hillfort':
        'Keep, and the absence is the rule under test. Hillfort grants Missile Immunity in the late script hook (`UnitCalc.CAS`), and Missile Immunity changes the block roll only against a missile attack (`EffectiveDefense`\'s Missile Immunity test, $00596805, reads its `ismissile` argument, which `ApplyAttack` sets only on its ranged arm, from `Ismissileranged` of the ranged type, $005B1B90; native/caster/apply_attack.c). A melee attack meets def 2 unchanged, so 3 - 2 = 1. hillfortMissileWarlord is the positive arm at 0 against this 1; it is not a one-value sibling, since it also swaps the melee attack for a missile one and sets rangedCheck and rangedDist.',
    },
  },

  hillfortStrippedByHierophanyWarlord: {
    desc: 'Hillfort then Hierophany (Warlord): UnitCalc grants Hillfort Missile Immunity at its siege block to the defender on its wall square, and the later Hierophany block strips every immunity and halves Defense. Missile 3 (100% hit) vs def 2 halved to 1 → 2 (Hillfort after the strip would give 0)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp: 10 },
    b: { def: 2, toBlkMod: 70, hp: 10, cityPosition: 'wall', abilities: { hierophany: true } },
    rangedCheck: true, rangedDist: 3,
    hillfort: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.hillfort':
        'Keep, and the inertness is the rule under test: Hierophany strips the immunity Hillfort wrote earlier in UnitCalc.CAS, so removing Hillfort cannot move the number. Placing Hillfort after the strip would give 0. hillfortMissileWarlord is the sibling without Hierophany, at 0.',
    },
  },

  // --- Planewalking ---
  planewalkingTacticianFirstStrikeWarlord: {
    desc: 'Planewalking grants Teleporting: Tactician + Planewalking unit gains First Strike — kills B before B can counter',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { tactician: true, planewalking: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },

  // --- Temporal Twist ---
  temporalTwistStripsFirstStrikeWarlord: {
    desc: 'Temporal Twist strips First Strike: A loses FS, so B retaliates simultaneously (dmgToA=5)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { firstStrike: true, temporalTwist: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep. Inert as a consequence of the assertion: the Temporal Twist block clears `AFirstStrike` (`SETSTAT(U,AFirstStrike,0,0)`, ending at UnitCalc.CAS!NOTEMPORALTWIST!), so with the Twist on there is no flag left for the melee exchange to read and removing it from the fixture as well changes nothing. a.ability.temporalTwist is the live half - ablating it lets the First Strike stand, A kills B before the counter, and dmgToA goes from 5.000 to 0.',
    },
  },
  temporalTwistStripsNegateFirstStrikeWarlord: {
    desc: "Temporal Twist strips Negate First Strike: B loses NFS, so A's First Strike kills B before counter (dmgToA=0)",
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, hitChance:70, hp:10, abilities: { negateFirstStrike: true, temporalTwist: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.negateFirstStrike':
        'Keep, and the absence is the rule under test: the Temporal Twist block clears `ANegateFirstStrike` (`SETSTAT(U,ANegateFirstStrike,0,0)`, ending at UnitCalc.CAS!NOTEMPORALTWIST!) before the melee exchange reads it, so B enters the exchange without the flag and removing it from the fixture changes nothing. a.ability.firstStrike and b.ability.temporalTwist are both live here. version-dead is literally true and uninformative. No Warlord fixture *configures* the ability directly - the only other preset that does is `negateFirstStrike` in presets_ranged_and_haste.js, which sits in the artificial MoM 1.31 group (test_tree.js). Its effect is asserted in Warlord all the same, through the grants that write the flag: tacticianNonCorporealNegateFirstStrikeWarlord, tacticianWraithFormNegateFirstStrikeWarlord, tacticianRulerNegateFirstStrikeWarlord and favoredTerrainTacticianNegateFirstStrikeWarlord (presets_immunities_and_abilities.js), plus temporalTwistTacticianRestoresNonCorporealNegateWarlord and zealGrantsNegateFirstStrikeWarlord in this file.',
    },
  },
  temporalTwistStripsTeleportingWarlord: {
    desc: 'Temporal Twist strips Teleporting: Tactician no longer grants First Strike, so B retaliates. 5 hits vs 1 shield (Tactician +1 def) at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:10, def:0, hitChance:70, toBlkMod:70, hp:10, abilities: { tactician: true, teleporting: true, temporalTwist: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 4.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.teleporting':
        'Keep, and the absence is the rule under test: the Temporal Twist block clears `ATeleporting` and ends at UnitCalc.CAS!NOTEMPORALTWIST!, before the Tactician block at UnitCalc.CAS!TACTICIANEFFECT! reads it, so Tactician\'s teleporting arm finds nothing and grants no First Strike. A carrying the flag or not carrying it therefore reach the same exchange. a.ability.temporalTwist is live here. planewalkingTacticianFirstStrikeWarlord runs the same Tactician grant with Teleporting intact and pins dmgToA 0 against this 4.000; it is not a one-value sibling - it reaches Teleporting through Planewalking and sets no def or toBlkMod.',
    },
  },
  temporalTwistTacticianRestoresNonCorporealNegateWarlord: {
    desc: 'Temporal Twist clears Negate First Strike before the later Tactician step restores it from Non-Corporeal, so B survives A\'s First Strike and retaliates for 5. B\'s own Tactician also gives it +1 Defense (Units.RecalculateUnits.pas:2409-2435 grants non-heroes exactly +1), rolled here at 100% block, so A\'s 10 hits deal 9. B\'s 9 HP is load-bearing: at 10 the control that drops Non-Corporeal leaves B alive and countering too, and side A would not move.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, hitChance:70, hp:9, toBlkMod:70, abilities: { tactician: true, nonCorporeal: true, temporalTwist: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.temporalTwist':
        'Keep, and the absence is the rule under test: the strip is inert precisely because the later block restores what it took, and that is the ordering claim. The Temporal Twist block ends at UnitCalc.CAS!NOTEMPORALTWIST! and the Tactician block at UnitCalc.CAS!TACTICIANEFFECT! follows it, so the clear is followed by the non-corporeal arm rewriting `ANegateFirstStrike` and B ends the calculation with the flag either way. Swap the two and B loses it: A\'s First Strike takes B\'s 9 HP before the counter and dmgToA becomes 0 rather than 5.000. The fixture\'s other three candidates - b.tactician, b.nonCorporeal and a.firstStrike - are all live.',
    },
  },

  // --- Zeal ---
  zealGrantsFirstStrikeWarlord: {
    desc: 'Zeal grants First Strike: A kills B (10hp) before B can counter — dmgToA=0',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { zeal: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  zealGrantsNegateFirstStrikeWarlord: {
    desc: "Zeal grants Negate First Strike: B's Zeal cancels A's First Strike → simultaneous trade (dmgToA=5)",
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, hitChance:70, hp:10, abilities: { zeal: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep. Inert as a consequence of the assertion: B\'s Zeal grants Negate First Strike in the late script hook (`UnitCalc.CAS`), the melee exchange gives A First Strike only when B lacks Negate First Strike, and a negated First Strike yields the same simultaneous exchange as no First Strike at all - so removing it changes nothing. The same shape is already declared on `negateFirstStrike` in presets_ranged_and_haste.js. b.ability.zeal is the live half: ablating it lets A\'s First Strike stand and dmgToA goes to 0. That delta is attributable to the Negate alone - the exchange reads no First Strike on the defender, so Zeal\'s other grant cannot be what moves the number here, and zealGrantsFirstStrikeWarlord pins that other grant separately.',
    },
  },
  zealStrippedByTemporalTwistWarlord: {
    desc: 'Temporal Twist strips Zeal-granted First Strike: A loses FS, B retaliates simultaneously (dmgToA=5)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { zeal: true, temporalTwist: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.zeal':
        'Keep, and the absence is the rule under test: the grant happens and is then taken away, which is an ordering claim. The Zeal grant writes both strike flags and the Temporal Twist block (ending at UnitCalc.CAS!NOTEMPORALTWIST!) follows it, and the strip clears exactly the two flags Zeal writes, so A ends with neither and dropping Zeal from the fixture changes nothing. a.ability.temporalTwist is the live half, and zealGrantsFirstStrikeWarlord differs only in a.abilities.temporalTwist and pins dmgToA 0 against this 5.000.',
    },
  },
  // Zeal's grant is `UnitCalc.CAS`'s block after Weakness, so the two later clears of its
  // flags follow it. A grant made after both clears would give the first card dmgToA 0 and the
  // second 5.
  zealFirstStrikeClearedByBlazeOfGloryWarlord: {
    desc: 'Blaze of Glory clears First Strike after Zeal grants it (UnitCalc.CAS: Zeal block after Weakness, Blaze of Glory past the tactical-combat guard), so A attacks without First Strike and B counters simultaneously. A atk 10, def 0 → Blaze melee 10+0 = 10, 100% hit vs def 0 → 10 (B dies); B atk 5, 100% hit vs A def 0 → dmgToA 5. With Zeal\'s First Strike standing, B would die first → dmgToA 0.',
    version: V_WARLORD,
    a: { atk:10, def:0, hitChance:70, hp:10, abilities: { zeal: true, blazeOfGlory: true } },
    b: { atk:5, def:0, hitChance:70, hp:10 },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  zealNegateFirstStrikeClearedByHierophanyWarlord: {
    desc: 'Hierophany clears Negate First Strike after Zeal grants it (UnitCalc.CAS: Zeal block after Weakness, Hierophany\'s strip near the end of the file), so A\'s First Strike stands: A atk 10, 100% hit vs def 0 → 10, B (hp 10) dies before countering → dmgToA 0. With Zeal\'s Negate First Strike standing, the exchange would be simultaneous → dmgToA 5.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, def:0, hitChance:70, hp:10, abilities: { zeal: true, hierophany: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },

  // --- Rage ---
  rageMeleePreCombatLossWarlord: {
    desc: 'Rage (Warlord) melee, pre-combat losses: 6-fig unit at 3 dmg (hp 1) → 3 figs alive, 3 lost → +3 melee. atk 1+3=4, 3 figs × 4 at 100% hit vs def 0 → 12 dmg',
    version: V_WARLORD,
    a: { figs:6, atk:1, hitChance:70, hp:1, dmg:3, abilities: { rage: true } },
    b: { atk:0, def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.000, sdDmgToB: 0.000, regDmgToA: 3.000, sdRegDmgToA: 0.000 },
  },
  rageRangedPreCombatLossWarlord: {
    desc: 'Rage (Warlord) ranged, pre-combat losses: 6-fig unit at 3 dmg (hp 1) → 3 figs alive, 3 lost → +3 ranged. rtb 1+3=4, 3 figs × 4 at 100% hit vs def 0 → 12 dmg',
    version: V_WARLORD,
    a: { figs:6, modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:1, dmg:3, abilities: { rage: true } },
    b: { atk:0, def:0, hp:30 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.000, sdDmgToB: 0.000, regDmgToA: 3.000, sdRegDmgToA: 0.000 },
  },
  rageDynamicCounterFirstStrikeWarlord: {
    desc: 'Rage (Warlord) in the click: A first-strikes for 3 (atk 3, 100% hit, def 0), killing 3 of B\'s 6 figures (hp 1). B was undamaged when its record was last calculated, so Rage adds nothing, and its 3 surviving figures counter at melee 1, 100% hit: 3 to A. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, def:0, hp:20, abilities: { firstStrike: true } },
    b: { figs:6, atk:1, hitChance:70, def:0, hp:1, abilities: { rage: true } },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },

  // --- Altar of the Moon ---

  // --- Altar of the Sun ---

  // --- Alumni of Academy ---

  // --- Dragon Mound ---

  // --- Lava Smelter ---
  // Each mineral pair records an independent permanent grant carried by a new Dwarf unit or by
  // an existing non-fantastic unit after Upgrade & Retrain.
  lavaSmelterReplacesAlchemistsGuildWarlord: {
    summary: 'A city with a Lava Smelter also counts the Alchemist\'s Guild it replaces, so its Dwarf Swordsmen get magic Mithril weapons.',
    desc: 'The creation city states only its racial building, a Dwarf city\'s Lava Smelter (45), and with it its prerequisites, the Alchemist\'s Guild (19) and the Library (16) (user, 2026-11-27). Before production, `CityProductionProgress` runs `@City@refreshreplacedbuildings` ($005F59BB), which sets `Buildings[19]` to 2 because Lava Smelter replaces the Alchemist\'s Guild (`BuildingTable[45].Replaces` = 19). `ISBUILT` counts any value of at least 1 (F938.evidence.md). So `CreateUnit.CAS`\'s guild test ("%OR (ISBUILT(C,BAlchemistGuild)) ) THEN {") passes, and its block grants magic weapons and, from Lava Smelter\'s "ORELEVEL=ORELEVEL+1;", Mithril, which the card\'s Weapon states (CLAUDE.md, *Rulings*: the city-build Ruling); with Weapon Normal or Magic no city with a Lava Smelter built the unit, and the card is refused. A unit with normal weapons gives 2.647 each way, and magic weapons without Mithril 3.767. The port gives these numbers. Check them against tools/caster_records_compare.js and tools/caster_attack_compare.js.',
    version: V_WARLORD,
    aUnitName: 'Dwarf Swordsmen',
    a: { weapon: 'mithril', abilities: { creationCity: true, creationRacialBuilding: true } },
    bUnitName: 'Dwarf Swordsmen',
    expected: { dmgToA: 2.102, sdDmgToA: 1.430, dmgToB: 5.006, sdDmgToB: 1.944, regDmgToB: 5.006, sdRegDmgToB: 1.946 },
  },

  // --- Tree of Magic ---
  treeOfMagicPrerequisiteAlchemistsGuildWarlord: {
    summary: 'A city with a Tree of Magic also has its prerequisites, the Alchemist\'s Guild among them, so its Dark Elf Swordsmen get magic weapons.',
    desc: 'The creation city states only its racial building, a Dark Elf city\'s Tree of Magic (56). The city also has every building it requires, transitively (`buildings.ini`: Tree of Magic requires the Wizard\'s Guild, 21, which requires the Sage\'s Guild, 17, which requires the Alchemist\'s Guild, 19) (user, 2026-11-27). Tree of Magic replaces only the Wizard\'s Guild, so the guild is in the city only as a prerequisite. `CreateUnit.CAS`\'s guild test ("%OR (ISBUILT(C,BAlchemistGuild)) ) THEN {") passes and the block grants magic weapons (+10% To hit), which the card\'s Weapon states (CLAUDE.md, *Rulings*: the city-build Ruling), with no ore and no Lava Smelter: 3.767 to the Dwarf Swordsmen. With Weapon Normal no city with a Tree of Magic built the unit, and the card is refused; normal weapons would give 2.647. Tree of Magic\'s mana changes no melee click. Check the records against tools/caster_records_compare.js and the click against tools/caster_attack_compare.js.',
    version: V_WARLORD,
    aUnitName: 'Dark Elf Swordsmen',
    a: { weapon: 'magic', abilities: { creationCity: true, creationRacialBuilding: true } },
    bUnitName: 'Dwarf Swordsmen',
    expected: { dmgToA: 2.058, sdDmgToA: 1.181, dmgToB: 3.767, sdDmgToB: 1.736, regDmgToA: 2.058, sdRegDmgToA: 1.184 },
  },
  seaHagsTerrainRequirementBuiltInCityWarlord: {
    summary: 'Sea Hags can be built in a city: their required building 110 is a terrain code, not a building.',
    desc: 'Sea Hags\' `UNITS.INI` row states `Building1=110` and `Building2=21`. A requirement above 100 is a terrain code, as Ship Yard\'s `Requirement1=110` in `buildings.ini` is, not a building, so the creation city needs only the Wizard\'s Guild (21) and its prerequisites (CLAUDE.md, *Rulings*: the city-build Ruling; casterCreationCity, caster_translate.js). The card\'s magic weapons are `CreateUnit.CAS`\'s Alchemist\'s Guild grant, which the translation completes the Lizardman city with: +10% To hit, 7.554 to the Barbarian Spearmen (7.108 with normal weapons and no city). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated), records included.',
    version: V_WARLORD,
    aUnitName: 'Sea Hags',
    a: { weapon: 'magic', abilities: { creationCity: true } },
    bUnitName: 'Barbarian Spearmen',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.554, sdDmgToB: 0.847, regDmgToB: 8.614, sdRegDmgToB: 1.848 },
  },
  nightshadeFullRangeNaturalSelectionWarlord: {
    summary: 'A creation city whose whole range, its own tile included, holds Nightshade raises a Natural Selection unit\'s resistance by 42.',
    desc: 'Nightshade in range 21 states Nightshade on all 21 squares `GetOreAtCity` visits, the city\'s own among them (`incityrange` admits (0, 0), $005F8184), each worked by no other city, so each adds 2 to `OREINRANGE`, 42 in all (native/caster/scripts.c). Under Natural Selection `CreateUnit.CAS` adds the count to the unit\'s base resistance ("SETSTAT U,SResist,ABase,RESIST+(1*(OREINRANGE(C,OreNightshade));"): 6 + 42 = 48. A melee click reads no resistance, so the damage is that of the pair with nothing marked. Check the records against tools/caster_records_compare.js and the click against tools/caster_attack_compare.js.',
    version: V_WARLORD,
    aUnitName: 'Dwarf Swordsmen',
    a: { abilities: { creationCity: true, naturalSelection: true, creationNightshadeSquares: 21 } },
    bUnitName: 'Dwarf Swordsmen',
    expected: { dmgToA: 2.647, sdDmgToA: 1.552, dmgToB: 2.647, sdDmgToB: 1.552 },
  },

  // --- Lightning Blade ---

  // --- Ludus Agoge ---
  // Orc-race building. Trained Orc units gain +1 Attack, +1 existing ranged,
  // +1 Resistance, and +1 HP.
  // Legionaries gain +1 Movement instead (not modelled) and heroes are excluded.

  // --- Mother Fungus ---
  // Goblin building. Trained Goblin units gain +2 Attack, +2 existing ranged,
  // +10% To Defend, and Poison 1
  // (heroes excluded; the ×2 Spellcharge bonus is not modelled). Attack and To-Defend cases
  // give the defender Poison Immunity so the always-on Poison 1 grant does not contaminate the
  // effect under test.

  // --- Pool of Repentance ---
  // Rakhshasa building. Units trained here gain +1 Armor and +1 Resistance. Race-gated to
  // Rakhshasa; heroes excluded.

  // --- Sancta Basilica ---
  // CreateUnit.CAS: +3 Resistance, then exact template branches: 108/231 Sanctify and
  // Exorcise -1/-3; 111 Lucky only; 113 Magic Immunity only. D38 retains race/hero proxies.

  // --- Military Workshop ---
  // XuanYuan building. Upgrades any normal unit (heroes/fantastic excluded), not race-gated.
  // Physical ranged/thrown → Armor Piercing (or +2 strength if Doom); Fire Breath +4; small
  // physical projectiles → heavy (boulder, bypassing Missile Immunity); +1 Poison.
  // The non-poison cases give the defender Poison Immunity so the always-on +1 Poison grant
  // does not contaminate the effect under test.

  // --- Venom (Warlord enchantment) ---
  venomGrantsPoisonWarlord: {
    desc: 'Venom (Warlord): a unit with no poison gains Poison 1. Melee 1 (100% hit) vs def 1 (100% block) → 0 physical, but Poison 1 lands (res 1, CoM2 fail = (11−1)/10 = 1.0) → 1.0 poison damage (without the grant, no poison → 0)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { venom: true } },
    b: { atk:0, def:1, toBlkMod:70, res:1, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  venomBoostsExistingPoisonWarlord: {
    desc: 'Venom (Warlord): +1 Poison boosts an existing attack. Poison 2 → 3 vs res 5 (CoM2 fail = (11−5)/10 = 0.6) → 3 × 0.6 = 1.8 poison. Melee 1 vs def 1 (100% block) → 0 physical (without the grant, Poison 2 → 1.2)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { venom: true, poison: 2 } },
    b: { atk:0, def:1, toBlkMod:70, res:5, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.800, sdDmgToB: 0.849 },
  },
  venomGrantsPoisonImmunityWarlord: {
    desc: 'Venom (Warlord): grants Poison Immunity. A Venom defender is immune → attacker Poison 4 negated → 0; melee 1 vs def 1 (100% block) → 0 (without immunity, Poison 4 vs res 5 → 4 × 0.6 = 2.4). '
        + 'The subject is that dmgToB stays 0; dmgToA is the Poison 1 Venom also grants the defender, riding its '
        + 'unconditional counterattack at melee 0 against Res 0 for 1.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 4 } },
    b: { atk:0, def:1, toBlkMod:70, res:5, hp:10, abilities: { venom: true } },
    expected: { dmgToA: 1.000, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.poison':
        'Keep. Inert as a consequence of the assertion: the Venom block of `UnitCalc.CAS` (ending at UnitCalc.CAS!NOVENOM!) writes Poison Immunity, and `ApplyAttack` makes its Poison rolls only against a target without Poison Immunity ($005B2DF9..$005B2E0B; native/caster/apply_attack.c) rather than the immunity modifying the roll, so the attacker\'s poison strength has no roll left to size and any value of it reaches the same 0. b.ability.venom is the live half - ablating it removes the immunity and the poison lands. dmgToA is untouched by this ablation: the 1.000 is the Poison 1 the same block grants B, riding B\'s counterattack.',
    },
  },

  // --- Artificer ---
  artificerMechanicalMeleeWarlord: {
    desc: 'Artificer (Warlord): a mechanical unit built in a city of the Artificer\'s gets +1 melee (CreateUnit.CAS!NOLOGISTIC!+8 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {"; the creation-city Ruling: the grant needs Built in a city). Its Magic weapons are also the retort\'s grant, which the card\'s Weapon states. atk 1 to 2, 100% hit vs 0 def: 2 dmg.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, weapon:'magic', abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  artificerMechanicalRangedWarlord: {
    desc: 'Artificer (Warlord): a mechanical unit built in a city of the Artificer\'s gets +1 ranged (the creation-city Ruling: the grant needs Built in a city). missile 1 → 2, 100% hit → 2 dmg',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, weapon:'magic', abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  artificerMechanicalDefenseWarlord: {
    desc: 'Artificer (Warlord): mechanical unit gets +1 armor. 5 atk vs 0 def + Artificer → 1 shield at 100% block → 4 dmg. B\'s counterattack is the ungated-melee-write rule: CreateUnit.CAS!NOLOGISTIC!+10 "SETSTAT(U,SAttack,1,(GetStat(U,SAttack,0)+1));" gates its `SAttack` write on nothing, so B\'s permanent melee 0 becomes 1, and the retort\'s Magic Weapons grant puts it at 30+10 = 40% → 0.4',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, weapon:'magic', abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true } },
    expected: { dmgToA: 0.400, sdDmgToA: 0.490, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  artificerMechanicalResistanceWarlord: {
    desc: 'Artificer (Warlord): mechanical unit gets +2 resistance — CreateUnit.CAS!NOLOGISTIC!+13 "SETSTAT(U,SResist,1,(GetStat(U,SResist,1)+2));", matching manual changelog 1.4.22 and the shipped helptext (Source discrepancies.md §6). Death Gaze vs res 5 → res 7 → pFail (10−7)/10 = 0.3 → 1 fig × 10 hp × 0.3 = 3 dmg (at +1 it would be res 6 → 4 dmg)',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, weapon:'magic', abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true } },
    // B's counterattack is the ungated script melee write (see artificerMechanicalDefenseWarlord): melee 1 at
    // 40% = 0.4, surviving the gaze 70% of the time → 0.28.
    expected: { dmgToA: 0.280, sdDmgToA: 0.449, dmgToB: 3.000, sdDmgToB: 4.583 },
  },
  artificerMagicWeaponBypassesWIWarlord: {
    desc: 'Artificer (Warlord): a mechanical attacker built in a city of the Artificer\'s gets Magic Weapons, and so bypasses the defender\'s Weapon Immunity. atk 5 (+1 Artificer = 6, +10% to-hit from magic) vs 0 def + WI: WI bypassed, 6 dmg.',
    version: V_WARLORD,
    a: { atk:5, hitChance:60, hp:10, weapon:'magic', abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true } },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  artificerFantasticRefusedWarlord: {
    desc: 'Negative claim, and the absence is the rule under test: the retort block reads the owner of the producing city, and Fantastic units cannot be built in a city (CLAUDE.md, *Rulings*), so a permanently Fantastic Mechanical unit takes none of the package. atk 1, 100% hit vs 0 def → 1 dmg; artificerMechanicalMeleeWarlord differs only in unitType and reads 2.',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, atk:1, hitChance:70, hp:10, abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  artificerNoBonusForNonMechanicalWarlord: {
    desc: 'Artificer (Warlord): non-mechanical unit gets no bonus. atk 1, 100% hit vs 0 def → 1 dmg (not 2)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { artificer: true, creationCity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the Artificer retort reaches no non-Mechanical unit, so the only feature the fixture adds cannot move the number.',
      'a.ability.artificer':
        'Keep, and the absence is the rule under test: the Artificer block is gated on the Mechanical flag, `GetStat(U,SCustomAttribute,1)=1` at CreateUnit.CAS!NOLOGISTIC!+8 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {". With no Mechanical the block never runs, so its +1 Attack, +1 Defense, +2 Resistance and +1 ranged all stay away. Its Magic Weapons half is inside the same block, so the closed gate withholds that too and the weapon stays normal, the attack keeping its base To Hit. artificerMechanicalMeleeWarlord differs only in a.abilities.mechanical and pins 2.000 against this 1.000.',
    },
  },
  artificerSkipsThrownAndBreathWarlord: {
    desc: 'Exclusion the engine makes: the Artificer retort names four stats and the four movement fields, and `SRanged` is the only attack among them (CreateUnit.CAS!NOLOGISTIC!+8..+17 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {" "SETSTAT(U,SCombatMovesLeft,1,(GetStat(U,SCombatMovesLeft,1)+2));"). Thrown 3 and Fire Breath 5 both stay put — 3 + 5 = 8.000 at 100% hit vs def 0. The +1 on top is the melee the retort does create: `SAttack` at CreateUnit.CAS!NOLOGISTIC!+10 "SETSTAT(U,SAttack,1,(GetStat(U,SAttack,0)+1));" is ungated, so permanent melee 0 becomes 1, also at 100%. The unit is built in a city, which the grant needs (the creation-city Ruling). A grant reaching every channel would give 4 + 6 + 1 = 11.000.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { thrown: { strength: 3, type: 'thrown' },
      fireBreath: { strength: 5, type: 'fire' } },
    hitChance:70, hp:10,
    weapon:'magic', abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
  },
  artificerDoomGazeUnchangedWarlord: {
    desc: 'Exclusion the engine makes: `SDoomGaze` (MASTER.CAS~"SDoomGaze=57;") is an independent record field that the Artificer block never names, and the only script write to it is a zeroing in UnitCalc.CAS!IMMUNETOROT!+11 "SETSTAT(U,SDoomGaze,0,0);". Doom Gaze 5 still deals 5.000; the +0.4 beside it is the melee the retort does create (CreateUnit.CAS!NOLOGISTIC!+10 "SETSTAT(U,SAttack,1,(GetStat(U,SAttack,0)+1));" ungated, 40% with Magic Weapons). A write to it would give 6.000 + 0.4.',
    version: V_WARLORD,
    a: { atk:0, hp:10, weapon:'magic', abilities: { customAttribute: 'mechanical', artificer: true, creationCity: true, doomGaze: 5 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.400, sdDmgToB: 0.490 },
  },

  // --- Mechanical Expert ---
  mechanicalExpertToHitWarlord: {
    desc: 'Mechanical Expert (Warlord): mechanical attacker gets +20% To Hit. 10 atk at 30%+20%=50% vs 0 def → 5 dmg (not 3)',
    version: V_WARLORD,
    a: { atk:10, hp:10, abilities: { customAttribute: 'mechanical', mechanicalExpert: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 1.581 },
  },
  mechanicalExpertToDefendWarlord: {
    desc: 'Mechanical Expert (Warlord): mechanical defender gets +10% To Defend. 10 hits vs 10 def at 30%+10%=40% block → 4 blocks → 6 dmg (not 7)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:20 },
    b: { def:10, hp:20, abilities: { customAttribute: 'mechanical', mechanicalExpert: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 1.549 },
  },
  mechanicalExpertNoBonusForNonMechanicalWarlord: {
    desc: 'Mechanical Expert (Warlord): non-mechanical unit gets no bonus. 10 atk at base 30% vs 0 def → 3 dmg (not 5)',
    version: V_WARLORD,
    a: { atk:10, hp:10, abilities: { mechanicalExpert: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 1.449 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Mechanical Expert reaches no non-Mechanical unit, so the only feature the fixture adds cannot move the number.',
      'a.ability.mechanicalExpert':
        'Keep, and the absence is the rule under test: the Engineers and Mechaniacs block (ending at UnitCalc.CAS!NOTENGINEERCOUNT!) is gated on the permanent Mechanical flag, `GETSTAT(U,SCustomAttribute,1)`, so with no Mechanical its +20% To Hit and +10% To Defend never land and the attack keeps the base 30% To Hit. mechanicalExpertToHitWarlord differs only in a.abilities.mechanical and pins 5.000 against this 3.000.',
    },
  },
  mechanicalExpertRebuildMakesMechanicalWarlord: {
    desc: 'Rebuild + Mechanical Expert (Warlord): Rebuild makes the unit mechanical, so +20% To Hit applies. atk 10 + Rebuild(+2) = 12 at 50% vs 0 def → 6 dmg',
    version: V_WARLORD,
    a: { atk:10, hp:10, abilities: { rebuild: true, mechanicalExpert: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 1.732 },
  },
  mechanicalExpertRebuildHeroNoBonusWarlord: {
    desc: 'Rebuild + Mechanical Expert on a hero (Warlord): no To Hit bonus. Rebuild\'s two branches write different records — the non-hero branch writes the permanent Mechanical flag, `SETSTAT(TU,SCustomAttribute,1,1)` (OLSpell.CAS!NOTMARKOFCONQUEROR!+8 "SETSTAT(TU,SCustomAttribute,1,1);", inside `IF (ISHERO(TU)=0)` at OLSpell.CAS!NOTMARKOFCONQUEROR!+7 "IF (ISHERO(TU)=0) THEN {"), while the hero branch writes the calculated one, `SETSTAT(U,SCustomAttribute,0,1)` (UnitCalcPre.CAS!NOHEROAUGMENT!+5 "SETSTAT(U,SCustomAttribute,0,1);"). Mechanical Expert gates on the permanent record, `IF (GETSTAT(U,SCustomAttribute,1)<>1)` (UnitCalc.CAS!NOTGOBLINCOUNT!+3 "IF (GETSTAT(U,SCustomAttribute,1)<>1) THEN { GOTO"), and no script line reads selector 0 for value 1 at all, so the hero write reaches nothing. atk 10 + Rebuild(+2) = 12 at the base 30% vs 0 def → 3.6 dmg, against the 6.000 mechanicalExpertRebuildMakesMechanicalWarlord takes on the same package without the hero marker.',
    version: V_WARLORD,
    a: { identity: { isHero: true }, atk:10, hp:10, abilities: { rebuild: true, mechanicalExpert: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.600, sdDmgToB: 1.587 },
    vacuity: {
      'a.ability.mechanicalExpert':
        'Keep, and the absence is the rule under test: the claim is exactly that Mechanical Expert does not reach a Rebuilt hero. The Engineers and Mechaniacs block (ending at UnitCalc.CAS!NOTENGINEERCOUNT!) is gated on the permanent Mechanical flag, `GETSTAT(U,SCustomAttribute,1)`, and Rebuild\'s hero augmentation (ending at UnitCalcPre.CAS!NOHEROREBUILD!) writes `SCustomAttribute` on the calculated record only, so its +20% To Hit and +10% To Defend never land and the attack keeps the base 30% To Hit. a.identity.isHero=true and a.ability.rebuild are both live: rebuild supplies the +2 melee that makes the total 3.600 rather than 3, and dropping the hero marker is exactly mechanicalExpertRebuildMakesMechanicalWarlord, which pins 6.000 against this 3.600.',
    },
  },

  // --- Rebuild ---
  rebuildMeleeWarlord: {
    desc: 'Rebuild (Warlord): +2 melee. atk 1 → 3, 100% hit vs 0 def → 3 dmg',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { rebuild: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  rebuildArmorWarlord: {
    desc: 'Rebuild (Warlord): +2 armor. 5 atk vs 0 def + Rebuild → 2 shields at 100% block → 3 dmg. B\'s counterattack is the ungated-melee-write rule: OLSpell.CAS!NOTMARKOFCONQUEROR!+9 "SETSTAT(TU,SAttack,1,GETSTAT(TU,SAttack,1)+2);" gates its `SAttack` write on nothing, so B\'s permanent melee 0 becomes 2, at the base 30% → 0.6',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { rebuild: true } },
    expected: { dmgToA: 0.600, sdDmgToA: 0.648, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  rebuildHeroCcDefenseLionheartWarlord: {
    desc: 'Rebuild (Warlord): the phase split is `ISHERO`, not unit type. A hero is re-applied at `b` (UnitCalcPre.CAS!NOHEROAUGMENT!+2..+10 ": Hero augmentation effect of Rebuild spell :" "SETSTAT(U,ADeathImmunity,0,1);", inside the hero region opened at UnitCalcPre.CAS!NOVAMPIRISM!+3 "IF ( ISHERO(U) = 0 ) THEN { GOTO"); a non-hero was written permanently when the spell landed (OLSpell.CAS!NOTMARKOFCONQUEROR!+9 "SETSTAT(TU,SAttack,1,GETSTAT(TU,SAttack,1)+2);"), which is the `buffs` phase. Only the permanent write reaches the permanent record Lionheart\'s melee gate reads, so a Chaos-Channelled hero with permanent melee 0 takes Rebuild\'s +2 alone → 2 dmg. Choosing the phase off the live unit-type token would give the hero the non-hero base write, and Lionheart would add 3 more, for 5 dmg.',
    version: V_WARLORD,
    a: { identity: { isHero: true }, atk:0, hitChance:70, hp:10, abilities: { rebuild: true, ccDefense: true, lionheart: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.lionheart':
        'Keep, and the absence is the rule under test: Lionheart is the probe the hero branch is read through: its melee +3 is gated on the permanent record\'s melee (`if B.attack > 0` under `EncLionheart`, Units.RecalculateUnits.pas), and Rebuild\'s hero augmentation writes its +2 melee in the early script hook (ending at UnitCalcPre.CAS!NOHEROREBUILD!), on the calculated record only, so the permanent melee stays 0 and the arm is closed. Its other writes cannot surface here either: nothing rolls against A\'s Resistance, A states no ranged or thrown channel, and B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js) so A\'s hit points are never scored against. A +2 written to the permanent record instead would open the arm for +3 and take the total from 2.000 to 5. a.ability.rebuild and a.identity.isHero=true are both live.',
      'a.ability.ccDefense':
        'Keep, and the absence is the rule under test: the claim is that Rebuild\'s hero augmentation reads hero-ness and not the unit\'s realm, so Chaos Channels is expected to move nothing. Its two writes are the +3 Defense, which nothing scores against because B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js), and the conversion to a fantastic Chaos creature, which writes no hero flag. So the hero keeps the hero augmentation whether or not it is Chaos-Channelled. a.ability.lionheart is the detector that would report a regression here.',
    },
  },
  rebuildArmorPiercingWarlord: {
    desc: 'Rebuild (Warlord): grants Armor Piercing. Missile rtb 2 100% hit vs def 3 100% block → AP halves def to 1 → 1 dmg (Rebuild +2 melee does not affect ranged attack)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, abilities: { rebuild: true } },
    b: { def:3, toBlkMod:70, hp:10 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  colossalStrengthMeleeWarlord: {
    desc: 'Colossal Strength (Warlord): +1 + 40% of base melee. Base atk 10 → +1+floor(0.4×10)=+5 → 15. 1 fig, 100% hit, def 2 fully blocks 2 → E[dmg] = 13 (without Colossal Strength, 10 − 2 = 8)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { colossalStrength: true } },
    b: { def:2, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13, sdDmgToB: 0.000 },
  },
  colossalStrengthPhysicalRangedWarlord: {
    desc: 'Colossal Strength (Warlord): physical ranged gains +1 + 40% of base. Base missile 10 → 15. 100% hit, def 2 blocks 2 → E[dmg] = 13 (without Colossal Strength, 10 − 2 = 8)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:10, type:'missile' } }, hitChance:70, hp:10, abilities: { colossalStrength: true } },
    b: { def:2, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13, sdDmgToB: 0.000 },
  },
  colossalStrengthThrownWarlord: {
    desc: 'Colossal Strength (Warlord): thrown gains +1 + 40% of base. Base thrown 10 → 15. 100% hit, def 2 blocks 2 → E[dmg] = 13 (without Colossal Strength, 10 − 2 = 8)',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { thrown: { strength:10, type:'thrown' } }, hitChance:70, hp:10, abilities: { colossalStrength: true } },
    b: { def:2, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 13, sdDmgToB: 0.000 },
  },
  colossalStrengthMagicRangedNoBonusWarlord: {
    desc: 'Colossal Strength (Warlord): magic ranged is not physical ranged, so it gets no bonus. Base magic 10, 100% hit, def 2 blocks 2 → E[dmg] = 8 (unchanged by Colossal Strength)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:10, type:'magic' } }, hitChance:70, hp:10, abilities: { colossalStrength: true } },
    b: { def:2, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Colossal Strength does not reach a magical ranged attack, so the only feature the fixture adds cannot move the number.',
      'a.ability.colossalStrength':
        'Keep, and the absence is the rule under test: the block\'s secondary arm admits physical channels only - the script\'s own `SRangedType>0 %AND <30` gate at UnitCalc.CAS!NOCOMBAT!+12 "IF (GetStat(U,SRangedType,0)>0) %AND (GetStat(U,SRangedType,0)<30) THEN {" and the `SThrown>0` gate at UnitCalc.CAS!NOCOMBAT!+16 "IF (GetStat(U,SThrown,0)>0) THEN {" - so a `magic` ranged type fails it and the ranged strength is not raised. The melee line above it is ungated (`SETSTAT(U,SAttack,0,…+CSM)` at UnitCalc.CAS!NOCOMBAT!+10 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+CSM));") and does raise A\'s melee from 0 to 1, but one point of melee cannot pass the defender\'s 2 Defense at full block, so it reaches no total either. colossalStrengthPhysicalRangedWarlord differs only in the ranged `type` - `missile` against this `magic` - and pins 13 against this 8.',
    },
  },
  colossalStrengthScalesBuffedMeleeWarlord: {
    desc: 'Colossal Strength (Warlord) scales CURRENT melee, not base (UnitCalc.CAS!NOCOMBAT!+4..+20 ", +40% melee and non-magic range attack :" "!NOCOLOSSALSTRENGTH!" reads GetStat(U,SAttack,0) in phase d). Base atk 10 + Lionheart +3 = 13 → +1+floor(0.4×13)=+6 → 19. 100% hit, def 2 blocks 2 → E[dmg] = 17 (if it scaled base instead: 10+3+5 = 18 → 16)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { colossalStrength: true, lionheart: true } },
    b: { def:2, toBlkMod:70, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 17, sdDmgToB: 0.000 },
  },
  colossalStrengthScalesAfterRustWarlord: {
    desc: 'Colossal Strength (Warlord) is applied after Rust within phase d — Rust is UnitCalc.CAS!NOTCITY!+10..+22 "unit loses 1/2 of melee/physical range/thrown strength :" "!NOTRUST!", Colossal UnitCalc.CAS!NOCOMBAT!+4 ", +40% melee and non-magic range attack :", so Colossal scales the already-reduced melee. Base atk 10 − 3 = 7 → +1+floor(0.4×7)=+3 → 10. 100% hit, def 2 blocks 2 → E[dmg] = 8 (if Colossal scaled base instead: 10−3+5 = 12 → 10)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { colossalStrength: true, rust: true } },
    b: { def:2, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8, sdDmgToB: 0.000 },
  },
  colossalStrengthScalesBuffedRangedWarlord: {
    desc: 'Colossal Strength (Warlord) scales current physical ranged, not base. Base missile 10 + Lionheart +3 (non-magic ranged) = 13 → +1+floor(0.4×13)=+6 → 19. 100% hit, def 2 blocks 2 → E[dmg] = 17 (if it scaled base instead: 10+3+5 = 18 → 16)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:10, type:'missile' } }, hitChance:70, hp:10, abilities: { colossalStrength: true, lionheart: true } },
    b: { def:2, toBlkMod:70, hp:30 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 17, sdDmgToB: 0.000 },
  },
  rustMeleePenaltyWarlord: {
    desc: 'Rust (Warlord): −3 melee attack. Base atk 10 → 7, 1 fig, 100% hit, def 0 → E[dmg] = 7 (without Rust, 10)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { rust: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 0.000 },
  },
  rustPhysicalRangedPenaltyWarlord: {
    desc: 'Rust (Warlord): −3 to physical ranged (missile). Missile 10 → 7, 100% hit, def 0 → E[dmg] = 7 (without Rust, 10)',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { ranged: { strength:10, type:'missile' } }, hitChance:70, hp:10, abilities: { rust: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 0.000 },
  },
  rustBoulderRangedPenaltyWarlord: {
    desc: 'Rust (Warlord): −3 to physical ranged (boulder). Boulder 10 → 7, 100% hit, def 0 → E[dmg] = 7 (without Rust, 10)',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { ranged: { strength:10, type:'boulder' } }, hitChance:70, hp:10, abilities: { rust: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 0.000 },
  },
  rustEliminatesThrownWarlord: {
    desc: 'Rust (Warlord): thrown attack eliminated. Thrown 10 (no melee), 100% hit, def 0 → with Rust no thrown phase → E[dmg] = 0 (without Rust, thrown lands → 10)',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { thrown: { strength:10, type:'thrown' } }, hitChance:70, hp:10, abilities: { rust: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  rustEliminatesLargeShieldWarlord: {
    desc: 'Rust (Warlord): Large Shield eliminated on the cursed defender. Missile 10 vs def 0; Large Shield would add +3 vs ranged → with Rust shield gone, def 0 → E[dmg] = 10 (without Rust, def 3 → 7)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:10, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:20, abilities: { rust: true, largeShield: true } },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.largeShield':
        'Keep, and the absence is the rule under test: the Rust block clears the flag, `SETSTAT(U,ALargeShield,0,0)` at UnitCalc.CAS!NOTCITY!+16 "SETSTAT(U,ALargeShield,0,0);". The ranged Defense bonus is read from the calculated abilities (`EffectiveDefense`\'s Large Shield test on a ranged call, $0059664B; native/caster/apply_attack.c), which by then sees no Large Shield, so the +3 never lands and stating the ability or not reaches the same Defense. b.ability.rust is the live half. The clear is positioned rather than final, which is a separate claim held elsewhere: fortificationRestoresRustedLargeShieldWarlord (presets_immunities_and_abilities.js) is the fixture where a later block reads what the clear left and grants Large Shield back.',
    },
  },
  rustFantasticUnaffectedWarlord: {
    desc: 'Rust targets a regular (non-fantastic) unit, so a fantastic creature is unaffected: no −3 melee. Fantastic atk 10 → stays 10, 1 fig, 100% hit, def 0 → 10 (if wrongly applied, 7).',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Chaos' }, atk:10, hitChance:70, hp:10, abilities: { rust: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.rust':
        'Keep: the creature remains Fantastic in both permanent and calculated records, so Rust is refused and removing its request leaves damage at 10. F264.1 establishes the calculated target-time read. The live field is a.unitType=fantastic_chaos: a normal target takes the Rust penalty, as rustMeleePenaltyWarlord pins at 7. Spirit Link clears both copies and admits the later Rust request; rustCalculatedAdmissionAfterSpiritLinkApotheosisWarlord separately distinguishes the two record choices.',
    },
  },
  rustAppliesToSpiritLinkedFantasticWarlord: {
    desc: 'Spirit Link’s OLSpell continuation clears the permanent Fantastic flag and its late UnitCalc write clears the calculated flag. Rust group 16 reads the calculated flag once at request time, so the later Rust request is admitted and its native region-d block reduces melee 10 → 7. Without Spirit Link, rustFantasticUnaffectedWarlord pins the calculated-Fantastic refusal at 10.',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Chaos' }, atk:10, hitChance:70, hp:10, abilities: { rust: true, spiritLink: true } },
    b: { def:0, toBlkMod:70, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 0.000 },
  },
  rustCalculatedAdmissionAfterSpiritLinkApotheosisWarlord: {
    desc: 'Spirit Link then Apotheosis then Rust: Apotheosis reasserts permanent Fantastic, while Spirit Link’s later UnitCalc clear leaves calculated Fantastic false. Rust group 16 reads that calculated record once and lands; Apotheosis doubles missile strength 10 → 20, then Rust reduces it to 17.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks:{ ranged:{ strength:10, type:'missile' } }, hp:10,
      abilities: { spiritLink:true, apotheosis:true, rust:true } },
    b: { def:0, hp:30 },
    rangedCheck:true, rangedDist:3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.1, sdDmgToB: 1.889 },
  },
  rustRefusedBySanctifiedClergyCalculatedFantasticWarlord: {
    desc: 'Sanctify leaves a clergy target permanently normal but calculated Fantastic. Rust group 16 reads the calculated record, refuses the request, and missile strength remains 10.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks:{ ranged:{ strength:10, type:'missile' } }, hp:10,
      abilities: { customAttribute: 'clergy', sanctify:true, rust:true } },
    b: { def:0, hp:20 },
    rangedCheck:true, rangedDist:3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3, sdDmgToB: 1.449 },
  },
  divineProtectionLuckyToHitWarlord: {
    desc: 'Divine Protection (Warlord): grants Lucky. 1 atk, base 30% + Lucky +10% = 40% hit vs 0 def → E[dmg] = 0.4 (without Divine Protection, 30% → 0.3)',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { divineProtection: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.4, sdDmgToB: 0.490 },
  },
  divineProtectionLuckyResistanceWarlord: {
    desc: 'Divine Protection (Warlord): grants Lucky +1 Resistance. Poison 6 vs base res 5 + Lucky +1 = res 6, CoM −1 poison penalty → effective 5, pFail 50%, E[dmg] = 3.0 (without grant, res 5 −1 = 4 → pFail 60% → 3.6)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 6 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { divineProtection: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.0, sdDmgToB: 1.225 },
  },
  divineProtectionDeathImmunityWarlord: {
    desc: 'Divine Protection (Warlord): grants Death Immunity. Death Gaze vs res 5 + Death Immunity → fully blocked, 0 dmg (without grant, res 5 → P(die) 0.3 × 10 HP = 3.0)',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { divineProtection: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  // Divine Protection is `spells.ini` [278], `SpellTypeGroup=15`, whose target gate refuses a
  // permanently Fantastic unit (F264.1 $0053DCC5). A grant read off the card's mark would give
  // dmgToB 0.
  divineProtectionRefusedFantasticWarlord: {
    desc: 'Divine Protection refused on a Fantastic unit (spells.ini [278] SpellTypeGroup=15, "Target: friendly regular unit"): no Death Immunity and no Lucky, so the derived record is the unmarked card\'s (res 5, same abilities) and Death Gaze kills the single 10-HP figure half the time, E = 5.0, sd 5.0. Admitted, Death Immunity would block it (0).',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { identity: { baseFantastic: true, baseRace: 'Chaos' }, res:5, hp:10, abilities: { divineProtection: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.0, sdDmgToB: 5.000 },
  },
  divineProtectionAfterSpiritLinkFantasticWarlord: {
    desc: 'Order: the overland Spirit Link request clears the permanent Fantastic flag before the combat Divine Protection request is admitted, so the group-15 gate admits it and Death Immunity blocks Death Gaze → 0. The sibling divineProtectionRefusedFantasticWarlord differs only in Spirit Link and measures 5.0.',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { identity: { baseFantastic: true, baseRace: 'Chaos' }, res:5, hp:10, abilities: { divineProtection: true, spiritLink: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  luckyStarAuraMeleeWarlord: {
    desc: 'Lucky Star (Warlord): the enchanted unit counts itself among the side\'s Lucky Star units on the combat tile, so the aura gives it +1 melee (UnitCalcPre.CAS\'s Lucky Star block, ending at UnitCalcPre.CAS!NOLUCKYSTAR!), and its own enchantment gives it Lucky (UnitCalcPre.CAS!NOTUPHILL! onward), +10 To Hit: 2 dice at 40% vs def 0, 0.8. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { luckyStar: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.800, sdDmgToB: 0.693 },
  },
  luckyStarCreatesMeleeWarlord: {
    desc: 'A script melee write carries no presence gate, so it creates the attack. `SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1))` (UnitCalcPre.CAS!NOTGUARDIAN!+5 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1));") is reached on `LUCKYSTAR<>0` and no other test, and the recompute\'s melee tail is a floor, not a zeroing (Units.RecalculateUnits.pas:2483). Permanent melee 0 becomes 1, at 40% with Lucky Star\'s Lucky, vs def 0: 0.4. Discarding the bonus on a zero melee slot would give 0.000. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:0, hp:10, abilities: { luckyStar: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  luckyStarCreatedMeleeSkipsCompiledAuraWarlord: {
    desc: 'Melee a script write created does not open the compiled blocks, because their gate reads the permanent record and the script wrote the calculated one. Holy Bonus 3 is `if B.attack > 0` (Units.RecalculateUnits.pas:2530) and `B.attack` is still 0, so it adds nothing to melee — 1 atk at 40% with Lucky Star\'s Lucky → 0.400. Implementing the ungated script write by widening the melee predicate instead would open every compiled block in the same run and give 1+3 = 4 atk → 1.600. Holy Bonus still reaches Defense (0+1+3 = 4) and Resistance, which carry no such gate. The received Holy Bonus 3 enters `BuildAuraTable` as an off-card provider\'s (CLAUDE.md, *Rulings*). The attack instrument (tools/caster_attack_compare.js) agrees (enumerated), and tools/caster_records_compare.js agrees on the records.',
    version: V_WARLORD,
    a: { atk:0, hp:10, abilities: { luckyStar: true, holyBonus: 3, enchantment_holyBonus: 3 } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  luckyStarEnchantedUnitWarlord: {
    desc: 'Lucky Star (Warlord) on its enchanted unit: the aura plus the Lucky grant, which is the separate Lucky control. (1+1) atk at base 30% + Lucky 10% To-Hit vs def 0 → E[dmg] = 0.8',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { luckyStar: true, lucky: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.8, sdDmgToB: 0.693 },
  },
  luckyStarAuraResistanceWarlord: {
    desc: 'Lucky Star (Warlord) on the defender: the aura\'s +1 Resistance and Lucky\'s +1. Poison 6 vs res 5 + 1 + 1 = 7, CoM -1 poison penalty, effective 6, pFail 40%: 2.4. B\'s counter is the aura\'s ungated `SAttack` write (UnitCalcPre.CAS!NOTGUARDIAN!+5 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1));"), melee 0 becoming 1, at 40% with Lucky: 0.4. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 6 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { luckyStar: true } },
    // B's counterattack comes from the aura's `SAttack` write (UnitCalcPre.CAS!NOTGUARDIAN!+5 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1));") is
    // ungated, so B's permanent melee 0 becomes 1, at the base 30% → 0.3.
    expected: { dmgToA: 0.400, sdDmgToA: 0.490, dmgToB: 2.400, sdDmgToB: 1.200 },
  },
  luckyStarAuraArmorWarlord: {
    desc: 'Lucky Star aura (Warlord): defender gains +1 Armor. 3 atk at 100% hit vs def 1 + 1 at 100% block: 1 dmg (without the aura bonus, 2). B\'s counter is the aura\'s ungated `SAttack` write (UnitCalcPre.CAS!NOTGUARDIAN!+5 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1));"), B\'s stated melee 0 becoming 1, at 40% with Lucky Star\'s Lucky: 0.4. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, hp:10 },
    b: { atk:0, def:1, toBlkMod:70, hp:10, abilities: { luckyStar: true } },
    expected: { dmgToA: 0.400, sdDmgToA: 0.490, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  luckyStarAuraRangedWarlord: {
    desc: 'Lucky Star aura (Warlord): the block\'s one attack-channel write is `SETSTAT(U,SRanged,0,…+1)` (UnitCalcPre.CAS!NOTGUARDIAN!+7 "SETSTAT(U,SRanged,0,(GetStat(U,SRanged,0)+1));"), the conventional-ranged field. missile 2 → 3 at 100% hit vs def 0 → 3.000; without the enchantment, 2.000.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, abilities: { luckyStar: true } },
    b: { def:0, hp:30 },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  luckyStarAuraSkipsThrownAndBreathWarlord: {
    desc: 'Exclusion the engine makes: the Lucky Star aura writes `SAttack`, `SRanged`, `SDefense`, `SResist` and their four bonus mirrors and nothing else (UnitCalcPre.CAS!NOTGUARDIAN!+5..+12 "SETSTAT(U,SAttack,0,(GetStat(U,SAttack,0)+1));" "SETSTAT(U,SResistBuff,0,(GetStat(U,SResistBuff,0)+1));"), so Thrown 3 and Fire Breath 5 both stay put — 3 + 5 = 8.000 at 100% hit vs def 0. The +1 on top is the `SAttack` write itself, which is ungated: melee 0 becomes 1, also at 100%. A grant reaching every channel would give 4 + 6 + 1 = 11.000.',
    version: V_WARLORD,
    a: { atk:0, modernAttacks: { thrown: { strength: 3, type: 'thrown' },
      fireBreath: { strength: 5, type: 'fire' } },
    hitChance:70, hp:10, abilities: { luckyStar: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
  },
  luckyStarDoomGazeUnchangedWarlord: {
    desc: 'Exclusion the engine makes: `SDoomGaze` (MASTER.CAS~"SDoomGaze=57;") is an independent record field that the Lucky Star block never names, and the only script write to it is a zeroing in UnitCalc.CAS!IMMUNETOROT!+11 "SETSTAT(U,SDoomGaze,0,0);". Doom Gaze 5 still deals 5.000; the +0.4 beside it is the block\'s ungated `SAttack` write, melee 0 becoming 1, at 40% with Lucky Star\'s Lucky. A write to it would give 6.000 + 0.4. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_WARLORD,
    a: { atk:0, hp:10, abilities: { luckyStar: true, doomGaze: 5 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.400, sdDmgToB: 0.490 },
  },
  luckyStarAllyMeleeWarlord: {
    desc: 'An off-card unit of the side with Lucky Star (Warlord): the Lucky Star count over the units on the combat tile visits it as an alive unit of the owner (UnitCalcPre.CAS!NOTOURHERO!+2 "IF (GETENCHANTMENTFLAG(UOT,EncLuckyStar,0)>0) THEN { LUCKYSTAR=LUCKYSTAR+1; }"; CLAUDE.md, *Rulings*: a Warlord script\'s loop over the units on the combat tile), so the unit gains the aura\'s +1 melee and no Lucky. (1+1) atk at base 30% To-Hit vs def 0 → E[dmg] = 0.6 (without the ally, 0.3), as luckyStarAuraMeleeWarlord.',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { luckyStarAlly: true } },
    b: { def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.6, sdDmgToB: 0.648 },
  },
  rallyResistanceWarlord: {
    desc: 'Rally (Warlord): grants +2 Resistance. Poison 7 vs base res 5 + Rally +2 = res 7, CoM −1 poison penalty → effective 6, pFail 40%, E[dmg] = 2.8 (without Rally, res 5 −1 = 4 → pFail 60% → 4.2)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 7 } },
    b: { def:1, toBlkMod:70, res:5, hp:10, abilities: { rally: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.8, sdDmgToB: 1.296 },
  },
  disheartenProphecyResistanceWarlord: {
    desc: 'Dishearten Prophesy (Warlord): garrison suffers −2 Resistance, held by player 2 (CLAUDE.md, *Rulings*), which passes the `>0` test after `UnitCalcPre.CAS!NOLUCKYSTAR!`. Poison 7 vs base res 7 − Dishearten 2 = res 5, CoM −1 poison penalty → effective 4, pFail 60%, E[dmg] = 4.2 (without Dishearten, res 7 −1 = 6 → pFail 40% → 2.8). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { poison: 7 } },
    b: { def:1, toBlkMod:70, res:7, hp:10 },
    disheartenProphecy: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.2, sdDmgToB: 1.296 },
  },
  disheartenProphecyCardADefenderWarlord: {
    desc: 'Dishearten Prophesy (Warlord) with card A\'s side the strategic defender: the block after `UnitCalcPre.CAS!NOLUCKYSTAR!` skips only the strategic attacker\'s units (`W=A`), and its holder, player 2 (CLAUDE.md, *Rulings*), passes its `>0` test whichever card is player 0, so card A\'s unit takes −2 resistance. B\'s counterattack, melee 1 at 100% vs def 0 with Poison 7, against res 7 − 2 = 5, CoM −1 poison penalty → effective 4, pFail 60%: 1 + 4.2 = 5.2 (without Dishearten, 1 + 2.8 = 3.8). The records and attack instruments (tools/caster_records_compare.js, tools/caster_attack_compare.js) agree (enumerated).',
    version: V_WARLORD,
    strategicDefender: 'a',
    a: { atk:1, hitChance:70, def:0, res:7, hp:10 },
    b: { atk:1, hitChance:70, def:0, hp:10, abilities: { poison: 7 } },
    disheartenProphecy: true,
    expected: { dmgToA: 5.2, sdDmgToA: 1.296, dmgToB: 1, sdDmgToB: 0.000 },
  },
  insulationFireImmunityWarlord: {
    desc: 'Insulation (Warlord): grants Fire Immunity. Fire Breath 5 (100% hit) vs Insulation def → blocked (FI def 50); melee 5 (100% hit) vs def 2 → 3 dmg (without Insulation, breath 5 vs def 2 = 3 + melee 3 = 6)',
    version: V_WARLORD,
    a: { atk:5, modernAttacks: { fireBreath: { strength:5, type:'fire' } }, hitChance:70, hp:10 },
    b: { atk:0, def:2, toBlkMod:70, hp:10, abilities: { insulation: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  insulationLightningResistWarlord: {
    desc: 'Insulation (Warlord): grants Lightning Resist, cancelling Lightning Breath AP. Breath 2 (100% hit) vs def 2 (100% block) → AP cancelled, 2−2 = 0 (without Insulation, lightning is AP → def 2 halved to 1, 2−1 = 1)',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, modernAttacks: { lightningBreath: { strength:2, type:'lightning' } }, hp:10 },
    b: { atk:0, def:2, toBlkMod:70, hp:10, abilities: { insulation: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  insulationEnablesInnerPowerWarlord: {
    desc: 'Insulation (Warlord) makes a unit Inner Power eligible. Inner Power\'s own test is `(U.Fireimmunity or U.lightningresist)` on the **calculated** record at $005A1957 — "current Fire Immunity or Lightning Resistance", its decode note — and the Insulation block (`UnitCalcPre.CAS!NOFIERYFURY!+4..+8 "IF (GetEnchantmentFlag(U,EncInsulation,0)>0) %AND (GETITEMPOWER(U,37)=0) THEN {" "}"`) writes both flags in the early script hook, before the compiled magic calculation, so Inner Power sees them and grants +3 melee: atk 1 becomes 4 → 4 dmg. Without Insulation the unit is ineligible and deals 1.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { innerPower: true, insulation: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  rebuildDeathImmunityWarlord: {
    desc: 'Rebuild (Warlord): grants Death Immunity. Death Gaze vs res 5 + Death Immunity → fully blocked, 0 dmg. B\'s 0.6 counterattack is the ungated-melee-write rule (see rebuildArmorWarlord): permanent melee 0 becomes 2 at 30%',
    version: V_WARLORD,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { rebuild: true } },
    expected: { dmgToA: 0.600, sdDmgToA: 0.648, dmgToB: 0, sdDmgToB: 0.000 },
  },
  rebuildIllusionImmunityWarlord: {
    desc: 'Rebuild (Warlord): grants Illusion Immunity. Illusion attack vs def 6 + Rebuild → def stays 6 (not 0), 0 dmg. B\'s 0.6 counterattack is the ungated-melee-write rule (see rebuildArmorWarlord): permanent melee 0 becomes 2 at 30%',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { illusion: true } },
    b: { def:6, toBlkMod:70, hp:10, abilities: { rebuild: true } },
    expected: { dmgToA: 0.600, sdDmgToA: 0.648, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.illusion':
        'Keep, and the absence is the rule under test: `EffectiveDefense` returns Defense 0 against an Illusion attack ($0059663B) only where the defender lacks Illusion Immunity, which clears the attack\'s Illusion flag first ($00596625..$00596637; native/caster/apply_attack.c), and Rebuild grants the defender Illusion Immunity. With the immunity standing the arm is closed, so the attack is scored against the defender\'s full Defense exactly as an ordinary one would be and removing it from the fixture changes nothing. b.ability.rebuild is the live half, and it moves both numbers: the immunity goes with it and the Defense collapses to 0, while B also loses Rebuild\'s ungated +2 melee that its 0.600 counterattack is made of.',
    },
  },
  rebuildBaseDeathImmunitySkipsCauseFearWarlord: {
    desc: 'A non-hero\'s Rebuild writes Death Immunity to the permanent record — `SETSTAT(TU,ADeathImmunity,1,1)`, selector 1, at OLSpell.CAS!NOTMARKOFCONQUEROR!+13 "SETSTAT(TU,ADeathImmunity,1,1);" — and Cause Fear\'s immunity test reads that record (`BaseUnits + 0xC7` at 0x5B1D1C, `CoM2 binary - combat flow.md`). So the Rebuilt defender is never feared and keeps its counterattack: its permanent melee 0 + 2 at 30% → 0.6. A\'s melee 3 at 100% vs Defense 0 + 2 at 30% → 2.4. Treating the grant as recalculation-only let Cause Fear roll at res 0 − 3, removing the counter for 0.',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, hp:10, abilities: { fear: true, enchantment_fear: true } },
    b: { res:0, hp:10, abilities: { rebuild: true } },
    expected: { dmgToA: 0.600, sdDmgToA: 0.648, dmgToB: 2.400, sdDmgToB: 0.648 },
  },
  rebuildEndsClergyForSanctifyWarlord: {
    desc: '`SCustomAttribute` is one Custom19 scalar — 1 = Mechanical, 2 = Clergy (MASTER.CAS~"SCustomAttribute=118;") — and Rebuild stores 1 into it on the permanent record (OLSpell.CAS!NOTMARKOFCONQUEROR!+8 "SETSTAT(TU,SCustomAttribute,1,1);"). Sanctify\'s clergy-Fantastic arm reads that record, `GETSTAT(U,SCustomAttribute,1)=2` (UnitCalcPre.CAS), so a Rebuilt clergy unit is no longer Fantastic, gets no Magic Weapons, and Weapon Immunity\'s +10 Defense holds: melee 6 + 2 + True Light 1 = 9 vs Defense 12 at 100% block → 0. sanctifyClergyFantasticWarlord is the same card without Rebuild, at 5.0; keeping Clergy beside the new Mechanical value would give 9 − 2 = 7.0.',
    version: V_WARLORD,
    a: { figs:1, atk:6, res:5, hp:10, hitChance:70, weapon:'normal', abilities: { ownTrueLight: true, customAttribute: 'clergy', sanctify: true, rebuild: true } },
    b: { figs:1, atk:0, def:2, res:5, hp:10, toBlkMod:70, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  rebuildMechanicalTooLateForArtificerWarlord: {
    desc: 'Exclusion the engine makes, by rank: Rebuild writes Mechanical (`SCustomAttribute` 1) permanently at OLSpell.CAS!NOTMARKOFCONQUEROR!+8 "SETSTAT(TU,SCustomAttribute,1,1);" when the spell is cast, but the Artificer retort reads that same permanent flag at CreateUnit.CAS!NOLOGISTIC!+8 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {", which runs once when the city builds the unit — and Rebuild is cast on a unit that already exists, so the retort never sees it. atk 1 + Rebuild(+2) = 3, 100% hit vs 0 def → 3 dmg; the retort\'s +1 melee and its Magic Weapons grant both stay away (they would give 4). Later readers do see the write: `mechanicalExpertRebuildMakesMechanicalWarlord` is the same unit taking Mechanical Expert\'s +20% To Hit from region d. The engine displays the retort\'s ability lines on a Rebuilt unit anyway — DisAbil.CAS!NOLOGISTIC!+3 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {" and DisAbil.CAS!NOLOGISTIC!+9 "%OR ( (RETORT(W,Artificer)) %AND (GetStat(U,SCustomAttribute,1)=1) )" recompute them from the base record every draw — which is display and AI only.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { rebuild: true, artificer: true, creationCity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.artificer':
        'Keep, and the absence is the rule under test - the claim is exactly that the retort cannot see the flag Rebuild writes. The Artificer block runs when the unit is created (`GetStat(U,SCustomAttribute,1)=1` at CreateUnit.CAS!NOLOGISTIC!+8 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {"), while Rebuild, which makes the unit Mechanical, is a later cast. The gate therefore reads false and the retort\'s +1 Attack, +1 Defense, +2 Resistance and +1 ranged all stay away. Its Magic Weapons half is inside the same block, so it is withheld by that same gate and not by a second one. a.ability.rebuild is the live half. mechanicalExpertRebuildMakesMechanicalWarlord is the later reader that does see the write.',
    },
  },
});
