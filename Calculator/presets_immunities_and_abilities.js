// Numeric presets. Weapon, Missile and Fire Immunity, Cause Fear, Illusion and Invisibility,
// and the modern unit abilities from Doom Damage through Fortification.
definePresets({
  heroFixedConstitution131: {
    summary: 'A Dwarf hero at Hero rank, with its fixed Constitution and no items, takes heavy melee damage.',
    desc: 'Dwarf at Hero rank keeps native fixed Constitution and empty equipment. Incoming overkill exposes its initialized hero hit points; the regular-damage record remains uncapped.',
    version: V_MOM_131,
    a: { atk:30, toHitMod:70, hp:99 },
    bUnitName: 'Dwarf',
    b: { hero: { rank:'hero', extraTalents:{} } },
    expected: { dmgToA: 1.494, sdDmgToA: 1.024, dmgToB: 11, sdDmgToB: 0.000,
      regDmgToB: 26.416, sdRegDmgToB: 1.580 },
  },
  heroConstitutionDemigod131: {
    summary: 'A Dwarf hero at Demi-God rank: its hit points grow with hero rank, not the normal unit ladder.',
    desc: 'Dwarf at Demi-God base experience uses the native hero XP and stat ladders, fixed Constitution and empty items. Incoming damage distinguishes its rank-scaled HP from both its base row and a normal unit ladder.',
    version: V_MOM_131,
    a: { atk:30, toHitMod:70, hp:99 },
    bUnitName: 'Dwarf',
    b: { hero: { rank:'demigod', extraTalents:{} } },
    expected: { dmgToA: 7.770, sdDmgToA: 1.768, dmgToB: 26.739, sdDmgToB: 0.600,
      regDmgToB: 26.870, sdRegDmgToB: 0.780 },
  },
  heroRandomConstitution131: {
    summary: 'A War Monk Captain with Super Agility and a random Constitution pick takes heavy melee damage.',
    desc: 'War Monk keeps fixed Super Agility and states Constitution as its one native random selection. Captain rank reaches the native hero ability and HP consumers with the complete generated record.',
    version: V_MOM_131,
    a: { atk:30, toHitMod:70, hp:99 },
    bUnitName: 'War Monk',
    b: { hero: { rank:'captain', extraTalents:{constitution:1} } },
    expected: { dmgToA: 3.187, sdDmgToA: 1.385, dmgToB: 11, sdDmgToB: 0.000,
      regDmgToB: 22.390, sdRegDmgToB: 1.316 },
  },
  heroRandomCaster131: {
    summary: 'A Warlock hero with an extra Caster pick fires its magical ranged attack from its starting mana.',
    desc: 'Warlock states extra Caster as its one native random selection and makes a magic ranged click with the native initialized mana pool.',
    version: V_MOM_131, rangedCheck:true, rangedDist:2,
    aUnitName: 'Warlock',
    a: { hero: { rank:'hero', extraTalents:{casting:1} } },
    b: { hp:50, def:0 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.391, sdDmgToB: 1.295 },
  },
  heroismPredefinedHero131: {
    summary: 'Heroism raises a Dwarf hero to Commander level before combat; its abilities and hit points follow.',
    desc: 'Heroism is admitted on the non-Fantastic, non-Undead Dwarf hero. The stored native level reaches Commander before combat entry, and the hero ability and HP consumers read that level.',
    version: V_MOM_131,
    aUnitName: 'Dwarf',
    a: { abilities:{heroism:true}, hero:{rank:'hero',extraTalents:{}} },
    b: { atk:30, toHitMod:70, hp:99 },
    expected: { dmgToA: 17, sdDmgToA: 0.000, dmgToB: 3.187, sdDmgToB: 1.385,
      regDmgToA: 26.414, sdRegDmgToA: 1.586 },
  },
  heroEmptyEquipmentMagicWeapon131: {
    summary: 'An unequipped Dwarf hero still counts as having a magic weapon and gets past Weapon Immunity.',
    desc: 'The native constructor gives an unequipped Dwarf hero a magic weapon, bypassing the defender\'s Weapon Immunity without adding an attack-strength bonus.',
    version: V_MOM_131,
    aUnitName: 'Dwarf',
    a: { hero:{rank:'hero',extraTalents:{}} },
    b: { def:0, hp:50, abilities:{weaponImmunity:true} },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
  },
  dualSourceFearCoM2: {
    desc: 'Modern innate plus Cloak of Fear triggers one -3 save: Resistance 5 leaves 20% active, 1 die at 30% gives defender mean 0.06.',
    version: 'com2_1.05.11',
    a: { atk:1, hp:20, def:0, abilities: { fear:true, enchantment_fear: true } },
    b: { atk:1, hp:20, def:0, res:5 },
    expected: { dmgToA: 0.060, sdDmgToA: 0.237, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  dualSourceFearWarlord: {
    desc: 'Warlord innate plus Cloak of Fear triggers one -3 save: Resistance 5 leaves 20% active, 1 die at 30% gives defender mean 0.06.',
    version: 'com2_warlord_1.5.12.9',
    a: { atk:1, hp:20, def:0, abilities: { fear:true, enchantment_fear: true } },
    b: { atk:1, hp:20, def:0, res:5 },
    expected: { dmgToA: 0.060, sdDmgToA: 0.237, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  // --- Weapon Immunity (MoM 1.31) ---
  weaponImmunityMelee: {
    summary: 'Weapon Immunity raises the defender\'s defense to 10 against an ordinary melee attack.',
    desc: 'Weapon Immunity Melee (MoM 1.31): normal melee vs WI (def 0→10), 10 hits vs 10 dice at 30% block → 7.0',
    version: V_MOM_131,
    a: { atk:10, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.012, sdDmgToB: 1.448 },
  },
  weaponImmunityMagicWeapon: {
    version: 'mom_1.31',
    summary: 'A magic weapon gets past Weapon Immunity, so the melee meets the defender\'s defense of 0.',
    desc: 'Weapon Immunity bypassed by magic weapon: 10 hits vs 0 def → full damage',
    a: { atk:10, toHitMod:70, hp:10, weapon: 'magic' },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: a non-normal weapon leaves `Weapon_Plus1` above 0 (`BU_Construct`, native/unitcalc.c), so `Battle_Unit_Attack_Immunities` sets no Weapon Immunity bit and the floor of 10 in `Battle_Unit_Defense_Special` (both native/attack_calls.c) never runs. a.weapon=magic is the live half - ablating it restores exactly weaponImmunityMelee\'s card, which pins 0 against this 10.',
    },
  },
  weaponImmunityFantastic: {
    version: 'mom_1.31',
    summary: 'A fantastic Chaos creature\'s melee gets past Weapon Immunity.',
    desc: 'Weapon Immunity bypassed by fantastic unit: 10 hits vs 0 def → full damage',
    a: { atk:10, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the marker is offered only against a Normal-type attacker - `BU_Construct` (native/unitcalc.c) raises a fantastic unit\'s `Weapon_Plus1` to 1, so `Battle_Unit_Attack_Immunities` never sets the Weapon Immunity bit - and the floor of 10 in `Battle_Unit_Defense_Special` (both native/attack_calls.c) never runs. The unit type is the live half - ablating it restores exactly weaponImmunityMelee\'s card, which pins 0 against this 10.',
    },
  },
  weaponImmunityUndead131: {
    version: V_MOM_131,
    summary: 'An Undead normal unit has magical weapons at the click, so its melee gets past Weapon Immunity.',
    desc: 'Undead makes the unit Death-race and Fantastic in `BU_Apply_Specials` (131:0x8F3E4, 0x8F3F0), after `BU_Construct`\'s magical-weapon test (131:0x8F251..0x8F270). The loader\'s `BU_Construct` therefore leaves `Weapon_Plus1` 0, and the combat-start pass that always follows (`0x6C5C7` at 131:0x6B389, its `BU_Construct` at 0x6C6A7) sets it to 1. 10 hits at 100% vs defense 0 → 10.',
    a: { atk:10, toHitMod:70, hp:10, abilities: { undead: true } },
    b: { def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the attacker has magical weapons at the click, so the floor of 10 never runs. Undead is the live half.',
    },
  },
  weaponImmunityBlackChannels131: {
    version: V_MOM_131,
    summary: 'A normal unit under Black Channels has magical weapons at the click, so its melee gets past Weapon Immunity.',
    desc: 'Black Channels makes the unit Death-race and Fantastic in `BU_Apply_Specials` (131:0x8F4A1, 0x8F4AD), after `BU_Construct`\'s magical-weapon test (131:0x8F251..0x8F270); the combat-start pass\'s `BU_Construct` (131:0x6B389, 0x6C6A7) sets `Weapon_Plus1` to 1. Melee 10 +2 = 12 hits at 100% vs defense 0 → 12.',
    a: { atk:10, toHitMod:70, hp:10, abilities: { blackChannels: true } },
    b: { def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the attacker has magical weapons at the click, so the floor of 10 never runs. Black Channels is the live half.',
    },
  },
  weaponImmunityCcDefense131: {
    version: V_MOM_131,
    summary: 'Chaos Channels\' Defense outcome makes a normal unit Chaos-race, which gives it magical weapons at the click.',
    desc: 'Chaos Channels\' Defense outcome makes the unit Chaos-race in `BU_Apply_Specials` (131:0x8F6FE) without the Fantastic bit; a race above Troll\'s passes `BU_Construct`\'s magical-weapon test (131:0x8F25C), which the combat-start pass\'s `BU_Construct` (131:0x6B389, 0x6C6A7) runs after the loader\'s. 10 hits at 100% vs defense 0 → 10.',
    a: { atk:10, toHitMod:70, hp:10, abilities: { ccDefense: true } },
    b: { def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the attacker has magical weapons at the click, so the floor of 10 never runs. Chaos Channels is the live half.',
    },
  },
  weaponImmunityCcFlight131: {
    version: V_MOM_131,
    summary: 'Chaos Channels\' Flight outcome makes a normal unit Chaos-race, which gives it magical weapons at the click.',
    desc: 'As weaponImmunityCcDefense131 for the Flight outcome, whose race store is 131:0x8F71B. 10 hits at 100% vs defense 0 → 10.',
    a: { atk:10, toHitMod:70, hp:10, abilities: { ccFlight: true } },
    b: { def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the attacker has magical weapons at the click, so the floor of 10 never runs. Chaos Channels is the live half.',
    },
  },
  weaponImmunityCcFireBreath131: {
    version: V_MOM_131,
    summary: 'Chaos Channels\' Fire Breath outcome makes a normal unit Chaos-race, which gives it magical weapons at the click.',
    desc: 'As weaponImmunityCcDefense131 for the Fire Breath outcome, whose race store is 131:0x8F738. Fire Breath 2 then melee 10, all at 100% vs defense 0 → 12.',
    a: { atk:10, toHitMod:70, hp:10, abilities: { ccFireBreath: true } },
    b: { def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the attacker has magical weapons at the click, so the floor of 10 never runs on the melee. Chaos Channels is the live half.',
    },
  },
  weaponImmunityHero: {
    summary: 'An unequipped Dwarf hero at Myrmidon rank gets past Weapon Immunity with its built-in magic weapon.',
    desc: 'The native unequipped Dwarf at Myrmidon rank bypasses Weapon Immunity through the constructor\'s hero magic weapon (unitcalc.c, 131:0x8EFC3..0x8EFD7). Its six melee dice meet zero defense, rather than the immunity floor of ten. Native expectations checked with tools/attack_compare.js.',
    version: V_MOM_131,
    aUnitName: 'Dwarf',
    a: { hero:{rank:'myrmidon',extraTalents:{}} },
    b: { def:0, hp:50, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.793, sdDmgToB: 1.121 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep: the native hero constructor raises Weapon_Plus1 to 1 (131:0x8EFD7, Reference docs/DOS reconstructed/unitcalc.c), so Battle_Unit_Attack_Immunities sets no Weapon Immunity bit. Removing the attempted immunity leaves the same moments. This Myrmidon case uses a different native rank and melee strength from heroEmptyEquipmentMagicWeapon131.',
    },
  },
  weaponImmunityCounter: {
    version: 'mom_1.31',
    summary: 'The attacker\'s Weapon Immunity raises its defense to 10 against the defender\'s counterattack.',
    desc: 'Weapon Immunity on attacker: A has WI (def 0→10); A 1 atk hits B (def 0) for 1; B normal counter 10 atk vs def 10 at 30% block → 7.0',
    a: { atk:1, toHitMod:70, def:0, hp:10, abilities: { weaponImmunity: true } },
    b: { atk:10, toHitMod:70, def:0, hp:10 },
    expected: { dmgToA: 7.012, sdDmgToA: 1.448, dmgToB: 1, sdDmgToB: 0.000 },
  },
  weaponImmunityThrown131: {
    summary: 'Game bug: a thrown attack ignores Weapon Immunity; the melee that follows still meets defense 10.',
    desc: 'Weapon Immunity vs Thrown (MoM 1.31): bug — thrown ignores WI → def stays 0, all 10 thrown hits land; the melee 1 meets WI def 10 at 30% block and lands with 0.7^10 → 10.028',
    version: V_MOM_131,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:10, hp:10 },
    b: { atk:0, def:0, hp:20, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.029, sdDmgToB: 0.167 },
  },
  weaponImmunityRangedMissile: {
    version: 'mom_1.31',
    summary: 'Weapon Immunity raises the defender\'s defense to 10 against a missile ranged attack.',
    desc: 'Weapon Immunity applies to ranged missile: def 0→10, 10 hits vs 10 dice at 30% block → 7.0',
    a: { toHitMod: 70, rtbType:'missile', rtb:10, hp:10 },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.012, sdDmgToB: 1.448 },
  },
  weaponImmunityRangedMagic: {
    version: 'mom_1.31',
    summary: 'Weapon Immunity gives no protection against a Chaos magical ranged attack.',
    desc: 'Weapon Immunity does not apply to ranged magic: 10 hits vs 0 def → full damage',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:10, hp:10 },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Weapon Immunity does not reach a magic ranged attack, so the only feature the fixture adds cannot move the number. The discriminator is a.rtbType, which candidates() does not enumerate.',
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the ranged branch of `Battle_Unit_Attack_Immunities` (native/attack_calls.c) offers the marker only for a physical shot - missile or boulder - and magic_c is neither. weaponImmunityRangedMissile differs only in a.rtbType and pins 0 against this 10.',
    },
  },
  // --- Weapon Immunity (version-specific) ---
  weaponImmunityThrownPatched: {
    desc: 'Weapon Immunity vs Thrown (MoM CP 1.60): fix — CP 1.60 tests the thrown type itself (160:0x9922C..0x99235), so a thrown attack without a magic weapon triggers Weapon Immunity and the defense is floored at 10 (160:0x9A66B, 0x9A784). A DOS card states no To Block modifier, so the defense dice block at 30% (faces 8 to 10 of Random(10), 153/512): 10 thrown hits and 1 melee hit deal 7.040.',
    version: V_MOM_CP,
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:10, hp:10 },
    b: { atk:0, def:0, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.040, sdDmgToB: 1.455, regDmgToB: 7.040, sdRegDmgToB: 1.457 },
  },
  weaponImmunityCom2Melee: {
    desc: 'Weapon Immunity Melee (CoM2): normal melee vs WI → def 0+8=8, 100% block → only 8 hits blocked',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2, sdDmgToB: 0.000 },
  },
  weaponImmunityWarlordMelee: {
    desc: 'Weapon Immunity Melee (Warlord): normal melee vs WI → def 0+10=10, 100% block → all 10 hits blocked',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  weaponImmunityAfterMissileImmunityCoM2: {
    desc: 'EffectiveDefense order: Missile Immunity replaces the accumulated defense with 100, then Weapon Immunity adds 8. Modern defense rolls only the first 15 dice at To Block and the rest at 30%, so 108 defense blocks 15 + 93×0.3 = 42.9 of 70 missile hits → 27.1; the 100-final chain blocks 40.5 and leaks 29.5.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:70, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:70, abilities: { missileImmunity: true, weaponImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 27.100, sdDmgToB: 4.419 },
  },
  weaponImmunityGeneric131: {
    summary: 'A Trireme\'s attack gets past Weapon Immunity on a Non-Corporeal defender in a water battle.',
    desc: 'Weapon Immunity vs Generic unit (MoM 1.31): a NonCorporeal defender enters the water battle; the hull bypasses WI and leaves defense 0.',
    version: V_MOM_131,
    aUnitName: 'Trireme',
    b: { atk:0, def:0, hp:10,
      abilities: { weaponImmunity: true, nonCorporeal: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.793, sdDmgToB: 1.121 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: 1.31 marks generic hulls as carrying a magical weapon - `BU_Construct` (native/unitcalc.c) raises `Weapon_Plus1` to 1 for a race at or above Generic - so `Battle_Unit_Attack_Immunities` refuses the marker and the floor of 10 in `Battle_Unit_Defense_Special` (both native/attack_calls.c) never runs. NonCorporeal admits the defender to water combat; removing it ends combat before the click.',
    },
  },
  waterWalkingRefused131: {
    summary: 'A Trireme means a water battle; a walking defender that can\'t fly or swim can\'t take part.',
    desc: 'A Trireme states water combat. An unescorted walking defender has no transport, Flying or Swimming; the entry pass excludes it and combat ends before the click, with zero damage to both sides.',
    version: V_MOM_131,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  waterWalkingCastDefenderMoM131: {
    summary: 'Water Walking cast on a walking defender lets it take part in a Trireme\'s water battle.',
    desc: 'Water Walking cast overland on MoM 1.31 (SPELLDAT record 0x08, eligibility 1, F405.spell-eligibility.evidence.md), admitted by the overland target screen (F404): the writer ORs 0x00000100 into the permanent record, and `BU_Apply_Specials` sets the loaded battle record\'s swimming flag (131:0x8F32F), so the water participation test admits the defender (`FUN_9E979`, 131:0x9EA99 is the exclusion it skips) and the Trireme\'s click is made: it deals 1.793 and takes 1.904 from the defender\'s counterattack. Without the cast neither side takes damage (waterWalkingRefused131). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10, abilities: { enchantment_waterWalking: true } },
    expected: { dmgToA: 1.904, sdDmgToA: 1.534, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  waterWalkingCastAttackerMoM131: {
    summary: 'Water Walking cast on a walking unit lets it attack a ship in a water battle.',
    desc: 'A Trireme states water combat. Water Walking cast overland on the MoM 1.31 attacker sets its loaded battle record\'s swimming flag (131:0x8F32F), so the water participation test admits it (`FUN_9E979`, 131:0x9EA99 is the exclusion it skips) and the click is made: melee 2 at 100% against the Trireme\'s defense 4 deals 0.895, and the Trireme counterattacks for 1.793 (as against a flier, flightCastWaterCombatMoM131). Without the cast the attacker is excluded and neither side takes damage. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { enchantment_waterWalking: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  navalCityRefused131: {
    summary: 'Galley against Trireme with a city stated: the calculator deliberately refuses sailing units in city battles.',
    desc: 'Deliberate deviation: Sailing with a stated city refuses this Galley/Trireme matchup, retaining city preparation and dealing zero damage to both sides.',
    version: V_MOM_131,
    aUnitName: 'Galley', bUnitName: 'Trireme',
    a: { cityPosition: 'inner' }, b: { cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 2,
    cityWalls: 'intact', wallOfFire: true, wallOfDarkness: true,
    cloudOfShadow: true, heavenlyLight: true,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  navalMeleeCP160: {
    summary: 'Two ships fight in a CP 1.60 water battle: each card\'s own Sailing keeps its ship in the battle.',
    desc: 'Galley against Trireme (MoM CP 1.60) with no city stated. Each card\'s Sailing states water, so `0x9E8C0` classes the combat square 6 and the loader sets neither transport aside (`FUN_75D93`, 160:0x761C8); on any other class both would be. The Galley\'s melee click deals 1.381 and the Trireme\'s counterattack 0.903. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    aUnitName: 'Galley', bUnitName: 'Trireme',
    expected: { dmgToA: 0.903, sdDmgToA: 1.067, dmgToB: 1.381, sdDmgToB: 1.320 },
  },
  navalShotCP160: {
    summary: 'A Warship shoots a Galley in a CP 1.60 water battle.',
    desc: 'Warship against Galley (MoM CP 1.60) at distance 3, no city stated. Both ships sail, so the water square keeps both in the battle (`FUN_75D93`, 160:0x761C8), and the Warship\'s boulder shot deals 1.073 with no counterattack. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    aUnitName: 'Warship', bUnitName: 'Galley',
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.073, sdDmgToB: 1.211 },
  },
  navalCityRefusedCP160: {
    summary: 'Galley against Trireme with a CP 1.60 city stated: the calculator deliberately refuses sailing units in city battles.',
    desc: 'Deliberate deviation: Sailing with a stated city refuses this Galley/Trireme matchup, with zero damage to both sides and a reason naming Sailing and the city settings. Each card is still prepared as the game loads it in that city: the square is not water, so the loader sets each sailing transport aside (`FUN_75D93`, 160:0x76233, status 3).',
    version: V_MOM_CP,
    aUnitName: 'Galley', bUnitName: 'Trireme',
    a: { cityPosition: 'inner' }, b: { cityPosition: 'wall' },
    cityWalls: 'intact',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  navalCityRequestCP160: {
    summary: 'Combat spells marked on CP 1.60 ships in a city battle have no effect: the game sets the ships aside.',
    desc: 'As navalCityRefusedCP160, with Haste marked on the Galley and Weakness on the Trireme. The loader sets each ship aside (status 3, 160:0x76233), and the target screen reads its target from the grid `FUN_6D3EE` fills, which holds a unit only where its status is 0 (131:0x6D606), so both requests are refused there and marked as having no effect. The matchup is refused by the Sailing-with-a-city deviation, with zero damage to both sides.',
    version: V_MOM_CP,
    aUnitName: 'Galley', bUnitName: 'Trireme',
    a: { cityPosition: 'inner', abilities: { haste: true } },
    b: { cityPosition: 'wall', abilities: { weakness: true } },
    cityWalls: 'intact',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  navalCityDamageTakenCP160: {
    summary: 'Damage Taken on CP 1.60 ships in a city battle is not applied: the game sets the ships aside.',
    desc: 'As navalCityRefusedCP160, with Damage Taken stated on both ships. The loader sets each ship aside (status 3, 160:0x76233); a set-aside unit is not a participant, and its Damage Taken is not applied (CLAUDE.md, Rulings). The matchup is refused by the Sailing-with-a-city deviation, with zero damage to both sides.',
    version: V_MOM_CP,
    aUnitName: 'Galley', bUnitName: 'Trireme',
    a: { cityPosition: 'inner', dmg: 3 }, b: { cityPosition: 'wall', dmg: 2 },
    cityWalls: 'intact',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  noFigureStandingCoM1: {
    summary: 'A CoM 1 attacker whose Damage Taken destroys every figure cannot attack: zero damage to both sides.',
    desc: 'Damage Taken 20 on the attacker\'s two figures of 10 hit points leaves it no figure standing, so the unit could not make the click: an invalid matchup, which deals zero damage to both sides (CLAUDE.md, Rulings) and shows no stat view for the attacker. The attack instrument (tools/attack_compare.js) cannot run it: a dead unit is not loaded.',
    version: V_COM,
    a: { figs: 2, atk: 3, toHitMod: 70, hp: 10, dmg: 20 },
    b: { hp: 10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  waterWalkingRefusedCP160: {
    summary: 'A Trireme means a CP 1.60 water battle; a walking defender that can\'t fly or swim can\'t take part.',
    desc: 'As waterWalkingRefused131, on MoM CP 1.60: the Trireme\'s Sailing states water and the loader keeps it, but the walking defender has no transport, Flying or Swimming, so the water participation test excludes it (`FUN_9E979`) and combat ends before the click, with zero damage to both sides. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  waterWalkingCastAttackerCP160: {
    summary: 'Water Walking cast on a walking unit lets it attack a ship in a CP 1.60 water battle.',
    desc: 'As waterWalkingCastAttackerMoM131, on MoM CP 1.60: the defending Trireme\'s Sailing states water, the attacker does not sail, and Water Walking cast overland sets the attacker\'s swimming flag, so the water participation test admits it and the click is made: melee 2 at 100% against the Trireme\'s defense 4 deals 0.895, and the Trireme counterattacks for 1.793. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { enchantment_waterWalking: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  windWalkingDefenderOutOfReachMoM131: {
    summary: 'MoM 1.31: a Wind Walking defender counts as flying, so a walking attacker cannot melee it.',
    desc: 'Wind Walking cast overland on the MoM 1.31 defender (SPELLDAT record 0x3F) stores 0x00010000 on its persistent record, which `Battle_Unit_Is_Flying` reads as flying (131:0x763BE, a game bug). The attacker neither flies nor has a ranged attack, so `BU_Can_Reach_Target` refuses the click (131:0x764B4) and neither side takes damage. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:4, toHitMod:70, def:0, hp:10 },
    b: { atk:2, def:0, hp:10, abilities: { windWalking: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  windWalkingAttackerFlierNoDamageMoM131: {
    summary: 'MoM 1.31: a Wind Walking attacker can melee a flying defender, but deals it no damage and takes its counterattack.',
    desc: 'Wind Walking cast overland on the MoM 1.31 attacker makes `Battle_Unit_Is_Flying` find it flying (131:0x763BE, a game bug), so `BU_Can_Reach_Target` admits its melee click on the innately flying defender (131:0x76475), which a walking attacker cannot make (flierOutOfReachMoM131). The battle record carries no flying flag from Wind Walking, so `BU_ProcessAttack`\'s flying-defender exit (131:0x99D2F) stops the melee attack, which deals nothing, while the defender\'s counterattack deals 0.598. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:4, toHitMod:70, def:0, hp:10, abilities: { windWalking: true } },
    b: { atk:2, def:0, hp:10, abilities: { flying: true, enchantment_flying: false } },
    expected: { dmgToA: 0.598, sdDmgToA: 0.647, dmgToB: 0, sdDmgToB: 0.000 },
  },
  windWalkingWaterAttackerMoM131: {
    summary: 'Wind Walking lets a walking unit attack a ship in a MoM 1.31 water battle.',
    desc: 'A Trireme states water combat. Wind Walking cast overland on the MoM 1.31 attacker sets 0x00010000 on its persistent record, which the water participation test reads for its side (`FUN_9E979`, 131:0x9E9CD -> 0x9EA26), so its side takes part and the click is made with the numbers of the Water Walking attacker (waterWalkingCastAttackerMoM131): 0.895 to the Trireme, 1.793 back. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { windWalking: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  windWalkingWaterDefenderMoM131: {
    summary: 'MoM 1.31: Wind Walking brings a walking defender into a Trireme\'s water battle, but the Trireme cannot melee it.',
    desc: 'The defender\'s Wind Walking lets its side take part in the water battle (`FUN_9E979`, 131:0x9E9CD -> 0x9EA26), but the same bit makes `Battle_Unit_Is_Flying` find it flying (131:0x763BE, a game bug), and the Trireme neither flies nor has a ranged attack, so `BU_Can_Reach_Target` refuses its click (131:0x764B4): neither side takes damage. With Water Walking instead the click is made (waterWalkingCastDefenderMoM131). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10, abilities: { windWalking: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  allyWindWalkingWaterAttackerMoM131: {
    summary: 'Another Wind Walking unit in the attacker\'s army lets a walking attacker into a MoM 1.31 water battle.',
    desc: 'The water participation test exempts a side whole when any of its units has Wind Walking (`FUN_9E979`, 131:0x9E9A1..0x9EA28), so the walking attacker, with no Wind Walking of its own, takes part and the click is made with the Water Walking attacker\'s numbers (waterWalkingCastAttackerMoM131). The attack instrument states the ally as a third unit of the attacker\'s player. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { allyWindWalking: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  allyWindWalkingWaterDefenderMoM131: {
    summary: 'Another Wind Walking unit in the defender\'s army lets a walking defender into a MoM 1.31 water battle.',
    desc: 'As allyWindWalkingWaterAttackerMoM131, for the defender: its side is exempt from the water participation test (`FUN_9E979`, 131:0x9E9A1..0x9EA28). The defender itself does not count as flying, so the Trireme\'s click is made with the Water Walking defender\'s numbers (waterWalkingCastDefenderMoM131): 1.793 to the defender, 1.904 back. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_131,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10, abilities: { allyWindWalking: true } },
    expected: { dmgToA: 1.904, sdDmgToA: 1.534, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  windWalkingDefenderCP160: {
    summary: 'MoM CP 1.60: Wind Walking no longer makes the defender count as flying, so a walking attacker melees it.',
    desc: 'As windWalkingDefenderOutOfReachMoM131, on MoM CP 1.60, whose `Battle_Unit_Is_Flying` jumps over the Wind Walking store (160:0x763C6): the click is made as without Wind Walking, melee 4 at 100% against defense 0 dealing 4 and the counterattack 0.598. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    a: { atk:4, toHitMod:70, def:0, hp:10 },
    b: { atk:2, def:0, hp:10, abilities: { windWalking: true } },
    expected: { dmgToA: 0.598, sdDmgToA: 0.647, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  windWalkingAttackerFlierOutOfReachCP160: {
    summary: 'MoM CP 1.60: a Wind Walking attacker does not count as flying, so it cannot melee a flying defender.',
    desc: 'As windWalkingAttackerFlierNoDamageMoM131, on MoM CP 1.60: `Battle_Unit_Is_Flying` skips Wind Walking (160:0x763C6), so `BU_Can_Reach_Target` refuses the walking attacker\'s melee click on the flying defender and neither side takes damage. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    a: { atk:4, toHitMod:70, def:0, hp:10, abilities: { windWalking: true } },
    b: { atk:2, def:0, hp:10, abilities: { flying: true, enchantment_flying: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  windWalkingWaterAttackerCP160: {
    summary: 'Wind Walking lets a walking unit attack a ship in a MoM CP 1.60 water battle.',
    desc: 'As windWalkingWaterAttackerMoM131, on MoM CP 1.60: the water participation test exempts the attacker\'s side (`FUN_9E979`, identical in CP 1.60), and the click is made with the Water Walking attacker\'s numbers (waterWalkingCastAttackerCP160). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { windWalking: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  windWalkingWaterDefenderCP160: {
    summary: 'Wind Walking lets a walking defender take part in a MoM CP 1.60 water battle, and the Trireme melees it.',
    desc: 'As windWalkingWaterDefenderMoM131, on MoM CP 1.60: the defender\'s side takes part in the water battle (`FUN_9E979`), and since CP 1.60 does not count the defender as flying (160:0x763C6) the Trireme\'s click is made: 1.793 to the defender, 1.904 back, the Water Walking defender\'s numbers. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10, abilities: { windWalking: true } },
    expected: { dmgToA: 1.904, sdDmgToA: 1.534, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  allyWindWalkingWaterAttackerCP160: {
    summary: 'Another Wind Walking unit in the attacker\'s army lets a walking attacker into a MoM CP 1.60 water battle.',
    desc: 'As allyWindWalkingWaterAttackerMoM131, on MoM CP 1.60, whose water participation test is 1.31\'s (`FUN_9E979`). Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    a: { atk:2, toHitMod:70, def:0, hp:10, abilities: { allyWindWalking: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.895, sdDmgToB: 0.760 },
  },
  allyWindWalkingWaterDefenderCP160: {
    summary: 'Another Wind Walking unit in the defender\'s army lets a walking defender into a MoM CP 1.60 water battle.',
    desc: 'As allyWindWalkingWaterDefenderMoM131, on MoM CP 1.60. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    aUnitName: 'Trireme',
    b: { atk:10, def:0, hp:10, abilities: { allyWindWalking: true } },
    expected: { dmgToA: 1.904, sdDmgToA: 1.534, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  walkingUnitWaterCombatRefusedCoM2: {
    summary: 'A CoM2 unit that neither sails, flies, walks on water nor is Non-Corporeal takes no part in a water battle with a Trireme: an invalid matchup.',
    desc: 'A Trireme states water combat. On water `InitIncombatStatus` keeps only the units that are `Seaworthy` (calculated flying, Sailing, Waterwalking, windwalking or noncorporeal) or whose side has an island (`Caster binary/F459.1.evidence.md`, R13 and R15, $00594ABD..$00594BC5). The custom attacker is none of these, so its side has no unit standing and the matchup is refused, with zero damage to both sides.',
    version: V_COM2,
    a: { atk:10, hitChance:70, def:0, hp:10 },
    bUnitName: 'Trireme',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  waterWalkingWaterAttackerCoM2: {
    summary: 'A CoM2 custom unit with Water Walking takes part in a water battle and attacks a Trireme.',
    desc: 'As walkingUnitWaterCombatRefusedCoM2, with `UNITS.INI` `Waterwalking` on the attacker: `Seaworthy` reads it ($005A87FD), so `InitIncombatStatus` keeps the attacker ($00594BAD) and the click is made. Enumerated with tools/caster_attack_compare.js against Caster.exe, its grassland-only skip lifted: the oracle states no water tile, and the ported click reads no terrain.',
    version: V_COM2,
    a: { atk:10, hitChance:70, def:0, hp:10, abilities: { waterWalking: true, enchantment_waterWalking: false } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 3.600, sdDmgToA: 1.587, dmgToB: 8.800, sdDmgToB: 0.917 },
  },
  drownedByOverlandCastCoM2: {
    summary: 'A CoM2 unit that neither sails, flies, walks on water nor is Non-Corporeal drowns on water when an overland spell is cast on it: an invalid matchup.',
    desc: 'As walkingUnitWaterCombatRefusedCoM2, with Bless marked on the attacker. Its overland cast ends in `SpellEffect`\'s `Checkfordrowning` ($005C89F5), which kills a unit that is not `Seaworthy`, on a tile that is not land, in a stack that is not seaworthy, by `UnitDies` ($005F2B36): the attacker is dead before the combat, and the matchup is refused, with zero damage to both sides.',
    version: V_COM2,
    a: { atk:10, hitChance:70, def:0, hp:10, abilities: { bless: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  drownedWerewolvesCoM2: {
    summary: 'A CoM2 Werewolves card on water drowns at the Lycanthropy cast that made it: an invalid matchup.',
    desc: 'A Trireme states water combat. The Werewolves card states the Lycanthropy cast on a High Men Spearmen unit (CLAUDE.md, *Rulings*), an overland cast whose `Checkfordrowning` ($005C89F5) kills the Werewolves, which are not `Seaworthy`, by `UnitDies` ($005F2B36). The matchup is refused, with zero damage to both sides.',
    version: V_COM2,
    aUnitName: 'Werewolves',
    bUnitName: 'Trireme',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  waterWalkingSpellWaterAttackerCoM2: {
    summary: 'The CoM2 Water Walking spell keeps a walking unit from drowning on water and lets it take part in a water battle.',
    desc: 'As walkingUnitWaterCombatRefusedCoM2, with the Water Walking spell (`spells.ini` [8]) marked on the attacker. `SpellEffect`\'s group-1 arm stores its enchantment, and the recalculation sets `Waterwalking` from it ($0059E6C5), so its `Checkfordrowning` finds the unit `Seaworthy` ($005A87FD) and `InitIncombatStatus` keeps it ($00594BAD). The numbers are waterWalkingWaterAttackerCoM2\'s. Enumerated with tools/caster_attack_compare.js against Caster.exe, its grassland-only skip lifted: the oracle states no water tile, and the ported click reads no terrain.',
    version: V_COM2,
    a: { atk:10, hitChance:70, def:0, hp:10, abilities: { enchantment_waterWalking: true } },
    bUnitName: 'Trireme',
    expected: { dmgToA: 3.600, sdDmgToA: 1.587, dmgToB: 8.800, sdDmgToB: 0.917 },
  },
  windWalkingSpellWaterDefenderCoM2: {
    summary: 'The CoM2 Wind Walking spell lets a walking unit take part in a water battle.',
    desc: 'As windWalkingWaterDefenderCoM2, with the Wind Walking spell (`spells.ini` [63]) on the defender in place of `UNITS.INI` `Windwalking`. The recalculation sets `windwalking` from its enchantment ($0059E71F), so the cast\'s `Checkfordrowning` finds the unit `Seaworthy` ($005A882F), and `InitIncombatStatus` gives its side an island and keeps it ($00594894, $00594B6B). Enumerated with tools/caster_attack_compare.js against Caster.exe, its grassland-only skip lifted: the oracle states no water tile, and the ported click reads no terrain.',
    version: V_COM2,
    aUnitName: 'Trireme',
    b: { atk:10, hitChance:70, def:0, hp:10, abilities: { windWalking: true } },
    expected: { dmgToA: 8.800, sdDmgToA: 0.917, dmgToB: 3.600, sdDmgToB: 1.587 },
  },
  windWalkingWaterDefenderCoM2: {
    summary: 'A CoM2 custom unit with Wind Walking takes part in a water battle and is attacked by a Trireme.',
    desc: 'A Trireme attacks a custom defender with `UNITS.INI` `Windwalking`, on the water its Sailing states. `InitIncombatStatus` gives the side of the defender an island ($00594894), and `Seaworthy` reads windwalking too ($005A882F), so the defender is kept ($00594B6B, $00594B83) and the click is made. Enumerated with tools/caster_attack_compare.js against Caster.exe, its grassland-only skip lifted: the oracle states no water tile, and the ported click reads no terrain.',
    version: V_COM2,
    aUnitName: 'Trireme',
    b: { atk:10, hitChance:70, def:0, hp:10, abilities: { innateWindWalking: true } },
    expected: { dmgToA: 8.800, sdDmgToA: 0.917, dmgToB: 3.600, sdDmgToB: 1.587 },
  },
  cityPositionsAlone131: {
    summary: 'City positions without walls or city spells state no city, so an ordinary open-field shot is made.',
    desc: 'City positions alone do not establish a city. Two Inner selections at distance 2 allow an ordinary open-field shot.',
    version: V_MOM_131,
    a: { atk: 0, hp: 10, rtb: 1, rtbType: 'magic_c', toHitMod: 70, cityPosition: 'inner' },
    b: { atk: 0, def: 0, hp: 10, cityPosition: 'inner' },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1, sdDmgToB: 0.000 },
  },
  weaponImmunityGenericPatched: {
    summary: 'In CP 1.60 Weapon Immunity holds against a Trireme\'s melee on a Non-Corporeal defender in a water battle.',
    desc: 'Weapon Immunity vs a generic Trireme (MoM CP 1.60), the card of weaponImmunityGeneric131: the Trireme\'s Sailing states water, so the loader keeps the ship (`FUN_75D93`, 160:0x761C8), and a Non-Corporeal defender enters the water battle. Unlike 1.31, the generic hull does not get past Weapon Immunity (as for the Catapult\'s boulder, weaponImmunityGenericCatapultPatched), so the defense is floored at 10: melee 6 at 30% against 10 defense dice at 30% deals 0.266, against 1.31\'s 1.793. Enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    version: V_MOM_CP,
    aUnitName: 'Trireme',
    b: { atk:0, def:0, hp:10, abilities: { weaponImmunity: true, nonCorporeal: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.266, sdDmgToB: 0.654 },
  },
  weaponImmunityGenericCatapult131: {
    summary: 'Game bug: a Catapult\'s boulder ignores Weapon Immunity, so the defender keeps defense 0.',
    desc: 'Weapon Immunity vs Generic Catapult boulder (MoM 1.31): bug — WI bypassed, def stays 0, 10 boulder 30% hit → 3.0 dmg',
    version: V_MOM_131,
    aUnitName: 'Catapult',
    b: { atk:0, def:0, hp:10, abilities: { weaponImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.988, sdDmgToB: 1.448 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that a generic hull bypasses Weapon Immunity in 1.31 on the ranged path too, so the only feature the fixture adds cannot move the number. The discriminator is aUnitName, which candidates() does not reach.',
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: a boulder is a physical shot and passes the ranged branch\'s own class test (`Battle_Unit_Attack_Immunities`, native/attack_calls.c), so it is the generic hull\'s `Weapon_Plus1` write in `BU_Construct` (native/unitcalc.c) alone that refuses the marker here. weaponImmunityGenericCatapultPatched is the same card in CP 1.60, where that gate is gone, and pins 0.802 against this 2.988.',
    },
  },
  weaponImmunityGenericCatapultPatched: {
    desc: 'Weapon Immunity vs Generic Catapult boulder (MoM CP 1.60): fix — WI applies to the boulder, so the defense is floored at 10 (160:0x9A66B, 0x9A784). A DOS card states no To Block modifier, so the defense dice block at 30% (faces 8 to 10 of Random(10), 153/512), and the boulder deals 0.802.',
    version: V_MOM_CP,
    aUnitName: 'Catapult',
    b: { atk:0, def:0, hp:10, abilities: { weaponImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.802, sdDmgToB: 1.205 },
  },

  // --- Missile Immunity ---
  missileImmunityMissile: {
    version: 'mom_1.31',
    summary: 'Missile Immunity raises defense to 50, blocking a missile ranged attack almost completely.',
    desc: 'Missile Immunity vs Missile: def 2→50, 3 atk 100% hit vs 50 dice at 30% block → blocked but for P(dmg>0) ≈ 4e-6',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10 },
    b: { def:2, hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.002 },
  },
  missileImmunityBoulder: {
    version: 'mom_1.31',
    summary: 'Missile Immunity does not protect against a boulder ranged attack.',
    desc: 'Missile Immunity does NOT apply to boulder: def stays 2 (30% block), 3 atk 100% hit → 3 − 0.6 = 2.4',
    a: { toHitMod: 70, rtbType:'boulder', rtb:3, hp:10 },
    b: { def:2, hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.402, sdDmgToB: 0.647 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Missile Immunity does not cover a boulder, so the only feature the fixture adds cannot move the number. The discriminator is a.rtbType, which candidates() does not enumerate.',
      'b.ability.missileImmunity':
        'Keep, and the absence is the rule under test: the immunity mask sets its Missile bit for the missile class alone (`Battle_Unit_Attack_Immunities`, native/attack_calls.c), so a boulder never opens the blanket marker in `Battle_Unit_Defense_Special` and the defense stays at its own 2. missileImmunityMissile differs only in a.rtbType and pins 0 against this 2.400.',
    },
  },
  missileImmunityMagic: {
    version: 'mom_1.31',
    summary: 'Missile Immunity does not protect against a Chaos magical ranged attack.',
    desc: 'Missile Immunity does NOT apply to magic ranged: def stays 0, 3 atk 100% hit → 3 dmg',
    a: { toHitMod: 70, rtbType:'magic_c', rtb:3, hp:10 },
    b: { def:0, hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Missile Immunity does not cover a magic ranged attack, so the only feature the fixture adds cannot move the number. The discriminator is a.rtbType, which candidates() does not enumerate.',
      'b.ability.missileImmunity':
        'Keep, and the absence is the rule under test: magic_c is not of the missile class, so `Battle_Unit_Attack_Immunities` sets no Missile bit and the blanket marker in `Battle_Unit_Defense_Special` (both native/attack_calls.c) never opens. missileImmunityMissile is the positive arm at the same shot strength, though not a one-value sibling - it also sets b.def 2.',
    },
  },
  missileImmunityMelee: {
    version: 'mom_1.31',
    summary: 'Missile Immunity does not protect against melee.',
    desc: 'Missile Immunity does NOT apply to melee: def stays 0, 3 atk 100% hit → 3 dmg',
    a: { atk:3, toHitMod:70, hp:10, abilities: {} },
    b: { def:0, hp:10, abilities: { missileImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Missile Immunity does not reach a melee attack, so the only feature the fixture adds cannot move the number. The discriminator is that the attacker has melee only, which candidates() does not enumerate.',
      'b.ability.missileImmunity':
        'Keep, and the absence is the rule under test: the blanket marker in `Battle_Unit_Defense_Special` is gated on a non-melee attack before it looks at any immunity bit, and the melee branch of `Battle_Unit_Attack_Immunities` (both native/attack_calls.c) sets no Missile bit. missileImmunityMissile is the positive arm, though not a one-value sibling - it also sets b.def 2.',
    },
  },
  missileImmunityArmorPiercing: {
    version: 'mom_1.31',
    summary: 'Armor Piercing halves defense first, then Missile Immunity sets it to 50: the missiles are still blocked.',
    desc: 'Missile Immunity after Armor Piercing: AP halves first, then MI raises to 50 → blocked but for P(dmg>0) ≈ 4e-6',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10, abilities: { armorPiercing: true } },
    b: { def:6, hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.002 },
  },

  missileImmunityWIOverwrite131: {
    summary: 'Weapon Immunity overrides Missile Immunity, so missiles meet defense 10 instead of 50.',
    desc: 'WI+MI vs Missile (MoM 1.31): Weapon Immunity overwrites Missile Immunity, so defense is floored at 10 rather than made 50, and 15 missile hits deal 12.012, as with Weapon Immunity alone: the defense routine sets Missile Immunity\'s full defense at 131:0x9A66E and Weapon Immunity\'s floor over it at 131:0x9A68C (WIZARDS.EXE, tools/attack_compare.js). At distance 1 the click handler turns a shot at a Missile Immune defender into melee (Battle_Unit_Attack, 131:0x9AE7C..0x9AEC8), so the fixture stands two squares away.',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'missile', rtb:15, hp:10 },
    b: { def:0, hp:20, abilities: { weaponImmunity: true, missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.012, sdDmgToB: 1.448 },
  },
  missileImmunityWIOverwriteFixed: {
    desc: 'WI+MI vs Missile (MoM CP 1.60): Missile Immunity holds beside Weapon Immunity, def=50. CP 1.60 tests Weapon Immunity before Missile Immunity (160:0x9A66B, then 160:0x9A68C), fixing the 1.31 order in which Weapon Immunity overwrites it (missileImmunityWIOverwrite131). A DOS card states no To Block modifier, so the defense dice block at 30% (faces 8 to 10 of Random(10), 153/512), and 15 missile hits leak 1.313.',
    version: V_MOM_CP,
    a: { toHitMod: 70, rtbType:'missile', rtb:15, hp:10 },
    b: { def:0, hp:20, abilities: { weaponImmunity: true, missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.313, sdDmgToB: 1.869 },
  },
  missileImmunityWraithFormOverwrite131: {
    summary: 'Wraith Form\'s Weapon Immunity overrides Missile Immunity: missiles meet defense 10, not 50.',
    desc: 'Wraith Form WI+MI vs Missile (MoM 1.31): Wraith Form\'s Weapon Immunity overwrites Missile Immunity, defense floored at 10, and 15 missile hits deal 12.012 (WIZARDS.EXE, tools/attack_compare.js). At distance 1 the click handler turns a shot at a Missile Immune defender into melee (Battle_Unit_Attack, 131:0x9AE7C..0x9AEC8), so the fixture stands two squares away.',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'missile', rtb:15, hp:10 },
    b: { def:0, hp:20, abilities: { wraithForm: true, missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 12.012, sdDmgToB: 1.448 },
  },
  missileImmunityInvulnerabilityOverwrite131: {
    summary: 'Invulnerability\'s Weapon Immunity overrides Missile Immunity: missiles meet defense 10, minus Invulnerability\'s cut.',
    desc: 'Invulnerability WI+MI vs Missile (MoM 1.31): Invulnerability\'s Weapon Immunity overwrites Missile Immunity, defense floored at 10, and Invulnerability\'s reduction brings 15 missile hits to 10.012 (WIZARDS.EXE, tools/attack_compare.js). At distance 1 the click handler turns a shot at a Missile Immune defender into melee (Battle_Unit_Attack, 131:0x9AE7C..0x9AEC8), so the fixture stands two squares away.',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'missile', rtb:15, hp:10 },
    b: { def:0, hp:20, abilities: { invulnerability: true, missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.012, sdDmgToB: 1.448 },
  },
  missileImmunityGenericKeepsMI131: {
    summary: 'A Galley\'s shot counts as a magic weapon, so Weapon Immunity can\'t replace Missile Immunity\'s defense 50.',
    desc: 'WI+MI vs Generic missile (MoM 1.31): a NonCorporeal defender enters the Galley\'s water battle. The generic hull has Weapon_Plus1=1 (BU_Construct, 131:0x8F270), so Weapon Immunity cannot overwrite Missile Immunity\'s defense 50. The shot\'s damage mean and spread round to zero; removing Missile Immunity gives 0.598 damage with spread 0.647 (WIZARDS.EXE, tools/attack_compare.js).',
    version: V_MOM_131,
    aUnitName: 'Galley',
    b: { def:0, hp:20,
      abilities: { weaponImmunity: true, missileImmunity: true, nonCorporeal: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  missileImmunityWIMagicWeapon: {
    version: 'mom_1.31',
    summary: 'A magic-weapon missile gets past Weapon Immunity, but Missile Immunity still sets defense 50.',
    desc: 'WI+MI vs magic weapon missile → WI bypassed, MI still applies, def=50: 15 hits vs 50 dice at 30% block → E[max(15 − Binomial(50,0.3), 0)] = 1.313 (WIZARDS.EXE, tools/attack_compare.js)',
    a: { toHitMod: 70, rtbType:'missile', rtb:15, hp:10, weapon:'magic' },
    b: { def:0, hp:20, abilities: { weaponImmunity: true, missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.313, sdDmgToB: 1.869 },
  },

  // --- Guardian Wind ---
  guardianWindBlocksMissile: {
    version: 'mom_1.31',
    summary: 'Guardian Wind grants Missile Immunity, blocking a missile ranged attack almost completely.',
    desc: 'Guardian Wind grants Missile Immunity: missile 3 vs def 2 + Guardian Wind → def raised to 50, blocked but for P(dmg>0) ≈ 4e-6',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10 },
    b: { def:2, hp:10, abilities: { guardianWind: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.002 },
  },

  // --- Fire Immunity ---
  fireImmunityFireBreath: {
    version: 'mom_1.31',
    summary: 'Fire Immunity blocks Fire Breath, but the melee that follows hits normally.',
    desc: 'Fire Immunity vs Fire Breath: breath 5 at 100% vs FI def 50 → blocked; melee 5 at 100% vs def 2 at 30% block → 4.4',
    a: { atk:5, rtbType:'fire', rtb:5, toHitMod:70, hp:10 },
    b: { atk:0, def:2, hp:10, abilities: { fireImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.403, sdDmgToB: 0.648 },
  },
  fireImmunityNotMelee: {
    version: 'mom_1.31',
    summary: 'Fire Immunity does not protect against melee.',
    desc: 'Fire Immunity does NOT apply to melee: def stays 0, 3 atk 100% hit → 3 dmg',
    a: { atk:3, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { fireImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Fire Immunity does not reach a melee attack, so the only feature the fixture adds cannot move the number. The discriminator is that the attacker has melee only, which candidates() does not enumerate.',
      'b.ability.fireImmunity':
        'Keep, and the absence is the rule under test: the blanket marker in `Battle_Unit_Defense_Special` is gated on a non-melee attack before it looks at any immunity bit, and the melee branch of `Battle_Unit_Attack_Immunities` (both native/attack_calls.c) sets no Fire bit. fireImmunityFireBreath is the positive arm and carries the same contrast inside one card - its breath is blocked while its melee lands against the defender\'s own 2.',
    },
  },
  fireImmunityNotThrown: {
    version: 'mom_1.31',
    summary: 'Fire Immunity does not protect against a thrown attack.',
    desc: 'Fire Immunity does NOT apply to thrown: def stays 0, 1+3 thrown+melee 100% hit → 4 dmg',
    a: { atk:1, toHitMod:70, rtbType:'thrown', rtb:3, hp:10 },
    b: { atk:0, def:0, hp:10, abilities: { fireImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Fire Immunity does not reach a physical Thrown attack, so the only feature the fixture adds cannot move the number. The discriminator is a.rtbType, which candidates() does not enumerate.',
      'b.ability.fireImmunity':
        'Keep, and the absence is the rule under test: `Battle_Unit_Attack_Immunities` sets its Fire bit only for a fire breath, so a plain Thrown leaves the blanket marker in `Battle_Unit_Defense_Special` (both native/attack_calls.c) shut to Fire Immunity and both the thrown 3 and the melee 1 land. fireImmunityFireBreath is the positive arm, though not a one-value sibling - it also differs in the attack strengths and in b.def.',
    },
  },
  fireImmunityNotMissile: {
    version: 'mom_1.31',
    summary: 'Fire Immunity does not protect against a missile ranged attack.',
    desc: 'Fire Immunity does NOT apply to missile ranged: def stays 0, 3 atk 100% hit → 3 dmg',
    a: { toHitMod: 70, rtbType:'missile', rtb:3, hp:10 },
    b: { def:0, hp:10, abilities: { fireImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Fire Immunity does not reach a missile, so the only feature the fixture adds cannot move the number. The discriminator is a.rtbType, which candidates() does not enumerate.',
      'b.ability.fireImmunity':
        'Keep, and the absence is the rule under test: `Battle_Unit_Attack_Immunities` sets its Fire bit for a fire breath alone, so a missile can open the blanket marker in `Battle_Unit_Defense_Special` (both native/attack_calls.c) only through its Missile bit, never through Fire. missileImmunityMissile shoots the identical attacker into the arm that does open and pins 0, though it is not a one-value sibling - it also sets b.def 2.',
    },
  },
  fireImmunityAfterArmorPiercing: {
    version: 'mom_1.31',
    summary: 'Armor Piercing does not halve Fire Immunity\'s defense 50 against Fire Breath; the immunity applies after it.',
    desc: 'Fire Immunity after Armor Piercing (MoM 1.31): AP halves Defense 6 to 3, then the immunity overrides it with 50. A 50-strength certain-hit breath against the game\'s base block chance deals mean 35.059; removing AP leaves the same mean. Halving the immunity\'s 50 instead would give the plain-Defense-25 control\'s 42.529. The defender has 99 HP, so neither result is capped. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    a: { toHitMod: 70, atk:0, rtbType:'fire', rtb:50, hp:10, abilities: { armorPiercing: true } },
    b: { atk:0, def:6, hp:99, abilities: { fireImmunity: true } },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 35.059, sdDmgToB: 3.237 },
    vacuity: {
      'a.ability.armorPiercing':
        'Keep: Battle_Unit_Defense_Special applies its immunity override after Armor Piercing, discarding the halved base defense. Game enumeration gives 35.059 with or without AP; the plain-Defense-25 control gives 42.529 and distinguishes the reversed order.',
    },
  },
  fireImmunityIllusionOverrides: {
    version: 'mom_1.31',
    summary: 'Illusion beats Fire Immunity: an illusionary Fire Breath meets defense 0.',
    desc: 'Illusion overrides Fire Immunity: Battle_Unit_Defense_Special returns a defense of 0 for the illusionary breath (131:0x9A62F) ahead of the immunity-mask test that would make it 50 → full breath damage',
    a: { atk:1, rtbType:'fire', rtb:5, toHitMod:70, hp:10, abilities: { illusion: true } },
    b: { atk:0, def:0, hp:10, abilities: { fireImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.fireImmunity':
        'Keep, and the absence is the rule under test: the breath carries Illusion\'s bit among its attack immunities (`Battle_Unit_Attack_Immunities`), and `Battle_Unit_Defense_Special` (both native/attack_calls.c) returns a defense of 0 for it (131:0x9A62F) ahead of the immunity-mask test that would make it 50 (131:0x9A652..0x9A66E), so Fire Immunity never reaches a write of its own. The immunity has to be on the card for the override to be what is measured; a.ability.illusion is the live half.',
    },
  },

  // --- Cause Fear (v1.31 buggy behavior) ---
  fearBasic: {
    summary: 'Game bug: the attacker\'s Cause Fear frightens its own figures as well as the defender\'s.',
    desc: 'Cause Fear Attacker (MoM 1.31): bug — A fears B (50%) + self-fear bug. E[A unfeared]=3.5 → E[dmgB]=10.5, E[B unfeared]=0.5 → E[dmgA]=1.5',
    version: V_MOM_131,
    a: { figs:4, atk:3, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: false } },
    b: { atk:3, toHitMod:70, hp:20, def:0, res:5 },
    expected: { dmgToA: 1.506, sdDmgToA: 1.500, dmgToB: 10.506, sdDmgToB: 1.500 },
  },
  fearCounterRollsRecordFigures: {
    summary: 'Cause Fear rolls for all 4 defending figures, including 2 the thrown attack just killed, before the counterattack.',
    desc: 'Cause Fear on the counterattack rolls over the defender\'s record figures (MoM 1.31): the thrown 2 kills 2 of B\'s 4 one-HP figures, but that damage is still pending, so `BU_CauseFear` rolls all 4 at Resistance 5 and the failures come off the 2 living (131:0x997FB); with no figure left the counter is not made (131:0x99803). At an even fear chance the counter keeps 2 figures with P 1/16 and 1 with P 4/16, for 6/16; the game\'s dice give 0.379 (attack instrument, enumerated). Rolling over the 2 living instead gives 1.004.',
    version: V_MOM_131,
    a: { figs:1, atk:0, rtbType:'thrown', rtb:2, toHitMod:70, def:0, hp:10, abilities: { fear: true, enchantment_fear: false } },
    b: { figs:4, atk:1, toHitMod:70, def:0, hp:1, res:5 },
    expected: { dmgToA: 0.379, sdDmgToA: 0.602, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  fearDefenderNoop: {
    summary: 'Game bug: Cause Fear on the defender has no effect; both sides strike normally.',
    desc: 'Cause Fear Defender (MoM 1.31): bug — defending Fear has no effect. Both do 5 dmg normally',
    version: V_MOM_131,
    a: { atk:5, toHitMod:70, hp:10, res:5 },
    b: { atk:5, toHitMod:70, hp:10, def:0, res:5, abilities: { fear: true, enchantment_fear: false } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that a defending unit\'s Cause Fear does nothing in this build, so the only feature the fixture adds cannot move the number. The discriminator is the version, which candidates() does not enumerate.',
      'b.ability.fear':
        'Keep, and the absence is the rule under test: 1.31\'s `BU_AttackTarget` calls `BU_CauseFear` with A as the source alone (131:0x996CA, 0x997FB, 0x998D6; native/attack_calls.c), so B\'s Cause Fear has no reach on A in this build. The expectation is what catches a build that let it through: A carries Resistance 5, so a live defender fear would fail its roll half the time and cut the 5.000 A deals.',
    },
  },
  fearDeathImmune: {
    version: 'mom_1.31',
    summary: 'Death Immunity protects the defender from Cause Fear.',
    desc: 'Cause Fear vs Death Immunity: fear blocked, both do 5 dmg normally',
    a: { atk:5, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: false } },
    b: { atk:5, toHitMod:70, hp:10, def:0, abilities: { deathImmunity: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.fear':
        'Keep, and the absence is the rule under test: `BU_CauseFear` (native/attack_calls.c) returns before any roll for a Death-Immune target, so A\'s Cause Fear moves nothing. It also leaves A itself unfeared, because 1.31\'s self-fear draws run only while that probability is positive (`plan_run`, native/plan.c) - which is what the 5.000 on the attacker side pins. b.ability.deathImmunity is the live half.',
    },
  },
  fearMagicImmune: {
    version: 'mom_1.31',
    summary: 'Magic Immunity protects the defender from Cause Fear.',
    desc: 'Cause Fear vs Magic Immunity: fear blocked, both do 5 dmg normally',
    a: { atk:5, toHitMod:70, hp:10, abilities: { fear: true, enchantment_fear: false } },
    b: { atk:5, toHitMod:70, hp:10, def:0, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.fear':
        'Keep, and the absence is the rule under test: Magic Immunity is never tested inside `BU_CauseFear`; it arrives as the +30 on the death-realm resistance (`Combat_Effective_Resistance`, native/shared_routines.c), which leaves no d10 face above the threshold (`fail_words`, native/plan.c). So A\'s Cause Fear moves nothing, and with that probability at zero the 1.31 self-fear draws do not run either (`plan_run`, native/plan.c) - the 5.000 on the attacker side is that second half. b.ability.magicImmunity is the live half.',
    },
  },
  fearNotRanged: {
    version: 'mom_1.31',
    summary: 'Cause Fear does not work with a ranged attack.',
    desc: 'Cause Fear does not apply to ranged attacks: 5 missile 100% hit → 5 dmg',
    a: { toHitMod: 70, rtbType:'missile', rtb:5, hp:10, abilities: { fear: true, enchantment_fear: false } },
    b: { def:0, hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Cause Fear does not reach a ranged exchange, so the only feature the fixture adds cannot move the number. The discriminator is rangedCheck, which candidates() does not enumerate.',
      'a.ability.fear':
        'Keep, and the absence is the rule under test: `BU_AttackTarget` calls `BU_CauseFear` only in a melee exchange (native/attack_calls.c), so a ranged exchange never makes a fear roll at all and the missile 5 stands undiminished. fearBasic is the positive arm in the same build, though not a one-value sibling - it is a four-figure melee card.',
    },
  },

  // --- Illusion ---
  illusionMelee: {
    version: 'mom_1.31',
    summary: 'An Illusion attacker\'s melee ignores the defender\'s defense entirely.',
    desc: 'Illusion Melee: 5 atk 30% hit vs def 6 → def becomes 0, E[dmg] = 5×0.3 = 1.5',
    a: { atk:5, hp:10, abilities: { illusion: true } },
    b: { def:6, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
  },
  illusionRanged: {
    version: 'mom_1.31',
    summary: 'An illusionary missile ranged attack ignores the defender\'s defense.',
    desc: 'Illusion Ranged: missile 5 atk 30% hit vs def 6 → def becomes 0, E[dmg] = 5×0.3 = 1.5',
    a: { rtbType:'missile', rtb:5, hp:10, abilities: { illusion: true } },
    b: { def:6, hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
  },
  illusionThrown: {
    version: 'mom_1.31',
    summary: 'Illusion makes both the thrown attack and the melee ignore the defender\'s defense.',
    desc: 'Illusion Thrown: thrown 5 + melee 1, 30% hit vs def 6 → def becomes 0, E[dmg] = 6×0.3 = 1.8',
    a: { atk:1, rtbType:'thrown', rtb:5, hp:10, abilities: { illusion: true } },
    b: { atk:0, def:6, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.793, sdDmgToB: 1.121 },
  },
  illusionCounter: {
    version: 'mom_1.31',
    summary: 'The defender\'s Illusion counterattack ignores the attacker\'s defense.',
    desc: 'Illusion on defender: B counter ignores A def 6. A 1 atk (100% hit vs B def 0) → 1; B 5 atk 30% hit → E[counter] = 1.5',
    a: { atk:1, toHitMod:70, def:6, hp:10 },
    b: { atk:5, def:0, hp:10, abilities: { illusion: true } },
    expected: { dmgToA: 1.494, sdDmgToA: 1.024, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  illusionImmunityNegates: {
    version: 'mom_1.31',
    summary: 'Illusion Immunity lets the defender keep its defense against an Illusion attacker.',
    desc: 'Illusion Immunity: 5 atk 30% hit vs def 6 + Illusion Immunity → def stays 6, normal damage',
    a: { atk:5, hp:10, abilities: { illusion: true } },
    b: { def:6, hp:10, abilities: { illusionImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.448, sdDmgToB: 0.789 },
    vacuity: {
      'a.ability.illusion':
        'Keep, and the absence is the rule under test: the Illusion bit is cleared when the target carries Illusion Immunity, so the zeroing return in `Battle_Unit_Defense_Special` (native/attack_calls.c) never runs and the defender keeps its own 6. illusionMelee is the same card without the immunity and pins 1.500 against this 0.449.',
    },
  },
  trueSightNegatesIllusion: {
    version: 'mom_1.31',
    summary: 'True Sight grants Illusion Immunity, so the defender keeps its defense against Illusion.',
    desc: 'True Sight grants Illusion Immunity: 5 atk 100% hit vs def 6 + True Sight → def stays 6 at 30% block → 3.201 (would be 5 if True Sight didn\'t grant immunity)',
    a: { atk:5, toHitMod:70, hp:10, abilities: { illusion: true } },
    b: { def:6, hp:10, abilities: { trueSight: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.208, sdDmgToB: 1.119 },
    vacuity: {
      'a.ability.illusion':
        'Keep, and the absence is the rule under test: True Sight grants Illusion Immunity (131:0x8F34F, `BU_Apply_Specials`, native/unitcalc.c), and `Battle_Unit_Defense_Special` (native/attack_calls.c) clears Illusion\'s bit from the attack immunities of a target carrying it (131:0x9A613..0x9A625), so the zeroing return (131:0x9A62F) is not taken and the defender keeps its own 6. What this card adds over illusionImmunityNegates is the grant rather than the gate; b.ability.trueSight is the live half.',
    },
  },
  trueSightRangedToHitWarlord: {
    desc: 'True Sight (Warlord): ranged 1 at base 30% + True Sight 5% To-Hit vs def 0 → E[dmg] = 0.35 (without True Sight, 0.30)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hp:10, abilities: { trueSight: true } },
    b: { atk:0, def:0, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.350, sdDmgToB: 0.477 },
  },
  // [131]'s own `ValidUnitSpellTarget` arm (F368 C21, $0053E477) reads the permanent
  // `BaseUnits` Illusion Immunity byte. Warlord's region-d To-Hit is the one number the cast's
  // admission moves on a target that already has the immunity, so the pair below is Warlord's.
  trueSightRefusedByInnateIllusionImmunityWarlord: {
    desc: 'True Sight [131] on an attacker with innate Illusion Immunity: the slot\'s own arm refuses a target whose permanent record already carries the byte (SPTAlreadyHasAbility, F368 C21), so EncTrueSight is never stored and the True Sight block of `UnitCalc.CAS` adds no 5 points of ranged To Hit. Ranged 1 at the base 30% against defense 0 → 0.300. Admitting the cast gives 0.350, the trueSightRangedToHitWarlord number.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hp:10, abilities: { trueSight: true, illusionImmunity: true } },
    b: { atk:0, def:0, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.300, sdDmgToB: 0.458 },
  },
  trueSightAdmittedBesideCalculatedUndeadWarlord: {
    desc: 'The layer the arm reads. Innate Undead gives the calculated record Illusion Immunity (the Undead normalization, $0059FBD0), and that byte stands when True Sight is attempted, but [131]\'s arm reads the permanent BaseUnits byte, which is clear, so the cast is admitted and the True Sight block of `UnitCalc.CAS` adds its 5: ranged 1 at 35% → 0.350. Reading the calculated record would refuse it and give 0.300. vertigoRefusedByCalculatedUndeadCoM2 is the curse whose admission reads that calculated byte.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hp:10, abilities: { trueSight: true, undead: true } },
    b: { atk:0, def:0, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.350, sdDmgToB: 0.477 },
  },
  trueSightBreathUnaffectedWarlord: {
    desc: 'True Sight (Warlord) writes SToRanged only: melee 1 and fire breath 1 both stay at 30% → 0.3 + 0.3 = 0.6. If the bonus reached the Breath channel the breath would hit at 35% and give 0.650.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { fireBreath: { strength:1, type:'fire' } }, hp:10, abilities: { trueSight: true } },
    b: { hp:10 },
    rangedCheck: false,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Warlord\'s True Sight bonus does not reach the Breath channel, so the only feature the fixture adds cannot move the number. The discriminator is which channels the attacker owns, which candidates() does not enumerate.',
      'a.ability.trueSight':
        'Keep, and the absence is the rule under test: the True Sight block writes `SToRanged` alone (`SETSTAT(U,SToRanged,0,(GetStat(U,SToRanged,0)+5))` in `UnitCalc.CAS`), and a Fire Breath channel rolls on the breath To Hit, `SToBreath`; the block names no melee field at all. So both attacks on this card stay at 30%. The expectation is what catches a bonus that reached the breath - it would hit at 35% and give 0.650.',
    },
  },
  trueSightThrownUnaffectedWarlord: {
    desc: 'True Sight (Warlord) writes SToRanged only: melee 1 and thrown 1 both stay at 30% → 0.3 + 0.3 = 0.6. If the bonus reached the Thrown channel the thrown attack would hit at 35% and give 0.650.',
    version: V_WARLORD,
    a: { atk:1, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hp:10, abilities: { trueSight: true } },
    b: { hp:10 },
    rangedCheck: false,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.600, sdDmgToB: 0.648 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Warlord\'s True Sight bonus does not reach the Thrown channel, so the only feature the fixture adds cannot move the number. The discriminator is which channels the attacker owns, which candidates() does not enumerate.',
      'a.ability.trueSight':
        'Keep, and the absence is the rule under test: the True Sight block writes `SToRanged` alone (`SETSTAT(U,SToRanged,0,(GetStat(U,SToRanged,0)+5))` in `UnitCalc.CAS`), and a Thrown channel rolls on the thrown To Hit, `SToThrown`; the block names no melee field at all. So both attacks on this card stay at 30%. The expectation is what catches a bonus that reached the thrown attack - it would hit at 35% and give 0.650.',
    },
  },
  eyeOfHeavenNegatesIllusion: {
    desc: 'Eye of Heaven grants Illusion Immunity to its own unit: 5 atk 100% hit vs def 6 + Eye of Heaven 100% block → def stays 6, 0 dmg (would be 5 if illusion still ignored armor)',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10, abilities: { illusion: true } },
    b: { def:6, toBlkMod:70, hp:10, abilities: { eyeOfHeaven: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.illusion':
        'Keep, and the absence is the rule under test: Eye of Heaven\'s whole write on its own unit is the True Sight flag, which the recalculation turns into Illusion Immunity; the modern Illusion step of the effective-defense sequence (combat_effects.js) is gated on the target not carrying that immunity, so its zeroing and HALT never run and the defender keeps its own 6. b.ability.eyeOfHeaven is the live half.',
    },
  },
  eyeOfHeavenDisablesEnemyGaze: {
    desc: 'Eye of Heaven on the defender strips the attacker\'s gaze: Doom Gaze 5 disabled → 0 dmg (would be 5 without Eye of Heaven)',
    version: V_WARLORD,
    a: { atk:0, hp:10, abilities: { doomGaze: 5 } },
    b: { def:0, hp:10, abilities: { eyeOfHeaven: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  eyeOfHeavenTrueSightToHitWarlord: {
    desc: 'Eye of Heaven (Warlord): grants True Sight, so ranged 1 at base 30% + 5% To-Hit vs def 0 → E[dmg] = 0.35 (without Eye of Heaven, 0.30)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hp:10, abilities: { eyeOfHeaven: true } },
    b: { atk:0, def:0, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.350, sdDmgToB: 0.477 },
  },
  illusionCityWalls: {
    version: 'mom_1.31',
    summary: 'Illusion ignores the defender\'s own defense, but the City Walls bonus still counts.',
    desc: 'Illusion + City Walls: def 3 base + 3 CW = 6, Illusion → only CW survives, def 3 at 30% block → 5 − 0.9 = 4.1',
    cityWalls: 'intact',
    a: { atk:5, toHitMod:70, hp:10, abilities: { illusion: true } },
    b: { def:3, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.104, sdDmgToB: 0.793 },
  },
  hiddenWallCrusher131: {
    summary: 'A Catapult clicking invisible Nightblades on an intact wall hits the wall instead; neither unit is hurt.',
    desc: 'A Catapult clicks invisible Nightblades on an intact wall two squares away. The redraw hides the unit, while Wall Crusher leaves wall target 99 on its square. Battle_Unit_Attack takes its wall arm, with no BU_AttackTarget call: neither unit takes damage. The native instrument verifies dispatch to that arm; it does not simulate wall destruction or rendering.',
    version: V_MOM_131,
    aUnitName: 'Catapult', bUnitName: 'Nightblades',
    b: { cityPosition: 'wall' }, cityWalls: 'intact',
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  cityWallIntact131: {
    version: 'mom_1.31',
    summary: 'Intact City Walls give a wall-square defender 3 extra defense against a missile shot from outside.',
    desc: 'MoM 1.31 city walls: the defender stands on a wall square of intact walls and the attacker shoots from outside, two squares off, so BU_ProcessAttack adds 3 defence draws (131:0x99F49): 5 draws against 6 missiles. A melee click from outside is made on the gate (cityWallGateMelee131)',
    cityWalls: 'intact',
    a: { rtbType:'missile', rtb:6, hp:10 },
    b: { def:2, hp:10, cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.747, sdDmgToB: 1.006 },
  },
  cityWallGateMelee131: {
    version: 'mom_1.31',
    summary: 'Melee from outside reaches a wall square only at the gate, where City Walls still add 3 defense.',
    desc: 'MoM 1.31 city walls: a melee unit outside intact walls attacks a defender on a wall square. BU_Can_Melee_Across_City_Wall (131:0x87D2D) refuses a melee from outside onto every wall square but the gate (8,12) (131:0x87DC5, 0x87DD9), so the two stand at the gate. Combat_Grid_Cell_Has_City_Wall counts the gate as a wall square, so BU_ProcessAttack adds 3 defence draws (131:0x99F49): 5 draws against 6 attacks. The attacker, outside, gets none against the counterattack',
    cityWalls: 'intact',
    a: { atk:6, hp:10 },
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.747, sdDmgToB: 1.006 },
  },
  cityWallDamaged131: {
    version: 'mom_1.31',
    summary: 'City Walls fully damaged by Wall Crusher give the wall-square defender 1 extra defense instead of 3.',
    desc: 'MoM 1.31 city walls: Wall Crusher damaged every segment (walls[] words 2), so Combat_Grid_Cell_Has_City_Wall answers 0 on the defender\'s wall square and BU_ProcessAttack adds 1 defence draw (131:0x99F4F)',
    cityWalls: 'damaged',
    a: { atk:6, hp:10 },
    b: { def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.085, sdDmgToB: 1.115 },
  },
  cityWallInnerSquareRanged131: {
    version: 'mom_1.31',
    summary: 'A defender on an inner city square gets 1 extra defense, not 3, against a shot from outside.',
    desc: 'MoM 1.31 city walls: a defender on an inner square of intact walls, shot from outside at distance 2, gets 1 defence draw (131:0x99F4F), since the inner four carry no wall word',
    cityWalls: 'intact',
    a: { rtbType:'missile', rtb:6, hp:10 },
    b: { def:2, hp:10, cityPosition: 'inner' },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.085, sdDmgToB: 1.115 },
  },
  cityWallInnerSquareRangedCP160: {
    desc: 'MoM CP 1.60 city walls: a defender on an inner square of intact walls, shot from outside at distance 2, gets 3 defence draws where 1.31 gives 1 (cityWallInnerSquareRanged131: 1.085). CP 1.60\'s BU_ProcessAttack tests walled against 1 (160:0x99F14..0x99F1A) and sends a defender on any of the four inner squares to the +3 arm before Combat_Grid_Cell_Has_City_Wall is asked (160:0x99F7C..0x99F8E, 0x99F48), so 5 draws against 6 missiles: 0.747. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    cityWalls: 'intact',
    a: { rtbType:'missile', rtb:6, hp:10 },
    b: { def:2, hp:10, cityPosition: 'inner' },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.747, sdDmgToB: 1.006 },
  },
  cityWallInnerSquareMeleeRefused131: {
    version: 'mom_1.31',
    summary: 'Melee from outside the city cannot reach an inner city square, so no attack is made.',
    desc: 'MoM 1.31 city positions: no square outside the city is next to an inner square, so a melee attack from outside on one is a refused click and deals no damage to either side',
    cityWalls: 'intact',
    a: { atk:6, hp:10 },
    b: { atk:6, def:2, hp:10, cityPosition: 'inner' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  cityWallBothInside131: {
    version: 'mom_1.31',
    summary: 'Both units stand on wall squares inside the city, so neither gets the City Walls bonus.',
    desc: 'MoM 1.31 city walls: both units stand on wall squares, so the attacker is inside the 4x4 too and neither side gets the bonus (131:0x99F06)',
    cityWalls: 'intact',
    a: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 1.293, sdDmgToA: 1.146, dmgToB: 1.293, sdDmgToB: 1.146 },
  },
  cityWallUnwalledCity131: {
    version: 'mom_1.31',
    summary: 'Without City Walls, a defender on a wall position gets no defense bonus.',
    desc: 'MoM 1.31 city without walls: the defender stands inside, but the city record\'s walls byte is -1, so battlefield walled is 0 (0xD8FC8 case 2) and no bonus is added (131:0x99F14)',
    a: { atk:6, hp:10 },
    b: { def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.293, sdDmgToB: 1.146 },
  },
  cityWallCounterattack131: {
    version: 'mom_1.31',
    summary: 'An attacker on a wall square strikes out; it gets 3 extra defense against the counterattack from outside.',
    desc: 'MoM 1.31 city walls: an attacker on a wall square strikes out at a defender outside, which gets no bonus; the counterattack finds its target inside and its source outside, so the attacker gets 3 defence draws',
    cityWalls: 'intact',
    a: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    b: { atk:6, def:2, hp:10 },
    expected: { dmgToA: 0.747, sdDmgToA: 1.006, dmgToB: 1.293, sdDmgToB: 1.146 },
  },
  cityWallIllusion131: {
    version: 'mom_1.31',
    summary: 'An illusionary missile volley ignores the defender\'s own defense, but City Walls\' 3 still count.',
    desc: 'MoM 1.31 city walls under Illusion: an illusionary missile volley from outside, two squares off, on a defender on a wall square. Battle_Unit_Defense_Special returns 0 for an illusionary attack (131:0x9A62F), and the 3 wall draws are added after it (131:0x99EEC, 0x99F49), so only they defend',
    cityWalls: 'intact',
    a: { rtbType:'missile', rtb:6, hp:10, abilities: { illusion: true } },
    b: { def:4, hp:10, cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.085, sdDmgToB: 1.115 },
  },
  cityWallOfFireFlyingAttacker131: {
    version: 'mom_1.31',
    summary: 'Wall of Fire does not burn flying Griffins attacking into the city.',
    desc: 'MoM 1.31 Wall of Fire: Check_Wall_Of_Fire_Attack returns for a flying attacker (131:0x9EDD0) before its Fireball call, so Griffins attacking a unit inside the city are not burned; the city has no walls, so no bonus either',
    wallOfFire: true,
    aUnitName: 'Griffins',
    b: { def:2, hp:20, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.806, sdDmgToB: 2.012 },
  },
  cityWallOfDarknessRanged131: {
    version: 'mom_1.31',
    summary: 'Wall of Darkness stops a ranged attack from outside the city on a unit inside.',
    desc: 'MoM 1.31 Wall of Darkness: Check_Attack_Ranged refuses a ranged attack from outside the city on a unit inside it (131:0x877EA..0x87809), so the click deals no damage to either side',
    wallOfDarkness: true,
    a: { rtbType:'missile', rtb:6, hp:10 },
    b: { def:2, hp:10, cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  cityWallOfDarknessIllusionImmunityCP160: {
    desc: 'MoM CP 1.60 Wall of Darkness: Check_Attack_Ranged lets an attacker with Illusion Immunity see through the wall, where 1.31 tests True Sight (131:0x877EC..0x877FA; 160:0x877EC..0x877FC), so an Illusion-Immune missile unit outside the city shoots a defender on a wall square three squares off, which 1.31 refuses for 0 (cityWallOfDarknessRanged131). The city has no walls, so 6 missiles at To_Hit 30% less 10% for range against 2 defence draws: 0.790. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    wallOfDarkness: true,
    a: { rtbType:'missile', rtb:6, hp:10, abilities: { illusionImmunity: true } },
    b: { def:2, hp:10, cityPosition: 'wall' },
    rangedCheck: true, rangedDist: 3,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.790, sdDmgToB: 0.932 },
  },
  flyingFortressMeleeRefusedCP160: {
    desc: 'MoM CP 1.60 Flying Fortress: BU_Can_Melee_Across_City_Wall refuses a melee attack by an attacker with neither MV_FLYING nor MV_TELEPORT whose square and the defender\'s differ in Battle_Unit_In_City_Wall_Box, while battlefield city enchantment 8 is set (160:0x87D3C..0x87D6A). A ground attacker outside the city and a defender on a wall square have no pair of squares on which the attack is made, so the matchup deals nothing to either side (City positions Ruling). The city has no walls; without Flying Fortress no city is stated and each side deals 1.293. The attack instrument agrees.',
    version: V_MOM_CP,
    flyingFortress: true,
    a: { atk:6, def:2, hp:10 },
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  flyingFortressMeleeOutwardRefusedCP160: {
    desc: 'MoM CP 1.60 Flying Fortress, the other direction: the box test compares the two squares, so a ground attacker on a wall square cannot melee a defender outside either (160:0x87D57..0x87D6A); nothing is dealt. The attack instrument agrees.',
    version: V_MOM_CP,
    flyingFortress: true,
    a: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    b: { atk:6, def:2, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  flyingFortressMeleeRefusedCoM1: {
    desc: "CoM 1 Flying Fortress, whose BU_Can_Melee_Across_City_Wall bytes are CP 1.60's (com1:0x87D3C..0x87DA1; Reference docs/DOS reconstructed/F449.3.com1-click.evidence.md): with battlefield city enchantment 8 set, an attacker with neither MV_FLYING nor MV_TELEPORT cannot melee across the city's box, so a ground attacker outside and a defender on a wall square have no pair of squares on which the attack is made, and the matchup deals nothing to either side (City positions Ruling). The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Flying Fortress no city is stated and each side deals 1.298.",
    version: V_COM,
    flyingFortress: true,
    a: { atk:6, def:2, hp:10 },
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  flyingFortressFlyingAttackerCoM1: {
    desc: "CoM 1 Flying Fortress spares an attacker with MV_FLYING (com1:0x87D3C..0x87DA1): as flyingFortressMeleeRefusedCoM1 with a flying attacker, the melee and the counterattack are made, 6 attacks against 2 Defense dice each way, 1.298 each. The city has no walls, so no defence bonus. The attack instrument (tools/attack_compare.js) agrees (enumerated).",
    version: V_COM,
    flyingFortress: true,
    a: { atk:6, def:2, hp:10, abilities: { flying: true, enchantment_flying: false } },
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 1.298, sdDmgToA: 1.147, dmgToB: 1.298, sdDmgToB: 1.147 },
  },
  flyingFortressFlyingAttackerCP160: {
    desc: 'MoM CP 1.60 Flying Fortress spares an attacker with MV_FLYING (160:0x87D3C..0x87D6A): as flyingFortressMeleeRefusedCP160 with a flying attacker, the melee and the counterattack are made, 6 attacks against 2 defence draws each way. The city has no walls, so no defence bonus. The attack instrument agrees.',
    version: V_MOM_CP,
    flyingFortress: true,
    a: { atk:6, def:2, hp:10, abilities: { flying: true, enchantment_flying: false } },
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 1.293, sdDmgToA: 1.146, dmgToB: 1.293, sdDmgToB: 1.146 },
  },
  flyingFortressTeleportingAttackerCP160: {
    desc: 'MoM CP 1.60 Flying Fortress spares an attacker with MV_TELEPORT (160:0x87D3C..0x87D6A): Unicorns, whose unit-type row teleports, melee a defender on a wall square from outside the city. The attack instrument agrees.',
    version: V_MOM_CP,
    flyingFortress: true,
    aUnitName: 'Unicorns',
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 1.085, sdDmgToA: 1.115, dmgToB: 7.473, sdDmgToB: 2.088, regDmgToB: 7.703, sdRegDmgToB: 2.452 },
  },
  flyingFortressMergingRefusedCP160: {
    desc: 'MoM CP 1.60 Flying Fortress does not spare MV_MERGING, which crosses city walls (160:0x87D8F): the Flying Fortress test (160:0x87D3C..0x87D6A) asks only MV_FLYING and MV_TELEPORT, so a Great Wyrm outside the city cannot melee a defender on a wall square, and nothing is dealt (without Flying Fortress: 10.000 to the defender). The attack instrument agrees.',
    version: V_MOM_CP,
    flyingFortress: true,
    aUnitName: 'Great Wyrm',
    b: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  flyingFortressBothInsideCP160: {
    desc: 'MoM CP 1.60 Flying Fortress refuses only a melee across the box: a ground attacker on a wall square and a defender on an inner square are both inside it (160:0x87D57..0x87D6A), so the melee and the counterattack are made, 6 attacks against 2 defence draws each way. The city has no walls. The attack instrument agrees.',
    version: V_MOM_CP,
    flyingFortress: true,
    a: { atk:6, def:2, hp:10, cityPosition: 'wall' },
    b: { atk:6, def:2, hp:10, cityPosition: 'inner' },
    expected: { dmgToA: 1.293, sdDmgToA: 1.146, dmgToB: 1.293, sdDmgToB: 1.146 },
  },
  blazeOfGloryZeroesEnchantmentArmorWarlord: {
    desc: 'Blaze of Glory transfers current Armor and then sets Defense to 0, including enchantment Armor. Iron Skin gives +5 Armor, so defender melee becomes 5 but all 4 incoming hits land. The old surviving-Armor reconstruction blocked every hit.',
    version: V_WARLORD,
    a: { atk:4, def:10, hitChance:70, toBlkMod:70, hp:20 },
    b: { atk:0, def:0, hitChance:70, toBlkMod:70, hp:20,
      abilities: { blazeOfGlory: true, ironSkin: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  illusionCityWallsCoM2: {
    desc: 'EffectiveDefense returns immediately at the Illusion step in CoM2: both base defense and the City Walls extra-defense input are discarded, so all 5 hits land.',
    cityWalls: 'intact',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10, abilities: { illusion: true } },
    b: { def:3, toBlkMod:70, hp:10, cityPosition: 'wall' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.cityPosition=wall':
        'Keep, and the absence is the rule under test: CoM2 takes City Walls as EffectiveDefense extra defense, folded into the seed at `effectiveDefense:base` (`EFFECTIVE_DEFENSE_STEPS`, combat_effects.js; no caller supplies that value at present), and the very next step, `effectiveDefense:illusion`, assigns u.effectiveDefense = 0 and returns HALT. The walls are discarded with the base Defense rather than surviving it. illusionCityWalls is the same card in MoM 1.31, except that build\'s own To Hit control, toHitMod, stands in place of hitChance and its defender has no toBlkMod, and pins 4.104, because there the bonus is added after the whole sequence has run (`BU_ProcessAttack`, after its `Battle_Unit_Defense_Special` call, native/attack_calls.c).',
    },
  },
  cityWallsAfterWarpDefenseCoM2: {
    desc: 'City Walls is EffectiveDefense extra defense, not a unit stat: Warp Defense first reduces Armor 9 to 3, then intact walls add 3 → 6. Eight hits at 100% block deal 2 (adding walls before Warp would leave 4 and deal 4).',
    cityWalls: 'intact',
    version: V_COM2,
    a: { atk:8, hitChance:70, hp:10 },
    b: { def:9, toBlkMod:70, hp:10, cityPosition: 'wall', abilities: { warpDefense: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  cityWallsAfterBlazeOfGloryWarlord: {
    desc: 'City Walls lands after Blaze of Glory: Blaze transfers base Armor 3 to melee and zeros it, then intact walls add 3 only for the incoming attack. Five hits at 100% block deal 2 (booking walls before Blaze would transfer them and deal 5).',
    cityWalls: 'intact',
    version: V_WARLORD,
    a: { atk:5, def:10, hitChance:70, toBlkMod:70, hp:10 },
    b: { atk:0, def:3, toBlkMod:70, hp:10, cityPosition: 'wall', abilities: { blazeOfGlory: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  cityWallsProtectsInitiatorOnCounterattackCoM2: {
    desc: 'Card A is inside and attacks card B outside. City Walls does not protect outside B from the initial strike, but protects inside A when B counterattacks: 4 hits − 3 blocks = 1.',
    cityWalls: 'intact',
    version: V_COM2,
    a: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20, cityPosition: 'wall' },
    b: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20 },
    expected: { dmgToA: 1.000, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  cityWallsProtectsRecipientAcrossWallCoM2: {
    desc: 'Card A is outside and attacks card B inside. City Walls protects B from the initial strike regardless of army membership: 4 hits − 3 blocks = 1; outside A gets no bonus against the counterattack.',
    cityWalls: 'intact',
    version: V_COM2,
    a: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20 },
    b: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20, cityPosition: 'wall' },
    expected: { dmgToA: 4.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  cityWallsNoBonusWhenBothInsideCoM2: {
    desc: 'Both cards are inside the walls, so neither attack crosses inward from outside and neither unit receives the City Walls defense bonus.',
    cityWalls: 'intact',
    version: V_COM2,
    a: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20, cityPosition: 'wall' },
    b: { atk:4, def:0, hitChance:70, toBlkMod:70, hp:20, cityPosition: 'wall' },
    expected: { dmgToA: 4.000, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  illusionOverridesWeaponImmunity: {
    version: 'mom_1.31',
    summary: 'Illusion beats Weapon Immunity: the illusionary melee meets defense 0, not 10.',
    desc: 'Illusion overrides Weapon Immunity: Battle_Unit_Defense_Special returns a defense of 0 for the illusionary melee (131:0x9A62F) ahead of the Weapon Immunity test whose floor would make it 10 → full damage',
    a: { atk:5, toHitMod:70, hp:10, abilities: { illusion: true } },
    b: { def:0, hp:10, abilities: { weaponImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.weaponImmunity':
        'Keep, and the absence is the rule under test: the melee carries Illusion\'s bit among its attack immunities (`Battle_Unit_Attack_Immunities`), and `Battle_Unit_Defense_Special` (both native/attack_calls.c) returns a defense of 0 for it (131:0x9A62F) ahead of its Weapon Immunity test (131:0x9A673..0x9A68C), so that marker is never set and the Weapon Immunity floor never runs. The immunity has to be on the card for the override to be what is measured; a.ability.illusion is the live half.',
    },
  },
  illusionDoesNotOverrideImmolationDefense: {
    version: 'mom_1.31',
    summary: 'Illusion ignores defense for the melee strike but not against Immolation\'s own damage.',
    desc: 'Illusion does not affect Immolation defense (MoM 1.31): Illusion makes the 1-strength melee ignore Defense 4, while Immolation still rolls its own four hits against four defense dice. Total mean 1.494; without Immolation it is 1.000, and without Illusion it is 0.735. Zeroing the spell defense as well would give 2.195. Expectations enumerated with tools/attack_compare.js against WIZARDS.EXE.',
    a: { atk:1, toHitMod:70, hp:10, abilities: { illusion: true, immolation: true, enchantment_immolation: false } },
    b: { def:4, hp:10 },
    expected: { dmgToA: 0.000, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 0.771 },
  },

  // --- Invisibility ---
  invisibilityMelee: {
    version: 'mom_1.31',
    summary: 'Attacking an invisible defender in melee costs 10% to-hit.',
    desc: 'Invisible defender melee: 5 atk 30% hit − 10% invis penalty = 20% hit vs def 0, E[dmg] = 5×0.2 = 1.0',
    a: { atk:5, hp:10 },
    b: { def:0, hp:10, abilities: { invisibility: true, enchantment_invisibility: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.996, sdDmgToB: 0.893 },
  },
  invisibilityRangedBlocked: {
    version: 'mom_1.31',
    summary: 'An invisible defender cannot be targeted by a ranged attack.',
    desc: 'Invisible defender cannot be targeted by ranged: 0 damage regardless of attacker stats',
    a: { rtbType:'missile', rtb:5, hp:10 },
    b: { def:0, hp:10, abilities: { invisibility: true, enchantment_invisibility: false } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  invisibilityRangedIllusionImmune: {
    version: 'mom_1.31',
    summary: 'An attacker with Illusion Immunity can shoot an invisible defender with no to-hit penalty.',
    desc: 'Illusion Immune attacker can target invisible defender at range with no penalty: E[dmg] = 5×0.3 = 1.5',
    a: { rtbType:'missile', rtb:5, hp:10, abilities: { illusionImmunity: true } },
    b: { def:0, hp:10, abilities: { invisibility: true, enchantment_invisibility: false } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
    vacuity: {
      'b.ability.invisibility':
        'Keep, and the absence is the rule under test: an attacker carrying Illusion Immunity sees the defender whatever it has (`Check_Attack_Ranged`), so `Battle_Unit_Attack` does not refuse the shot and the MoM To Hit penalty is not applied (`BU_ProcessAttack`; native/click_admission.c and native/attack_calls.c). Invisibility has to be on the card for that to be what is measured. invisibilityRangedBlocked is the same card without the attacker\'s immunity, and pins 0 against this 1.500: there the defender is hidden from the click\'s grid (invisibleRangedRefusedMoM131).',
    },
  },
  // MoM 1.31's ranged click on an invisible defender: the redraw hides it from the click's grid
  // (`FUN_7BE3B`, 131:0x7BF54; the fill 0x6D3EE, 131:0x6D61B).
  invisibleRangedRefusedMoM131: {
    summary: 'Longbowmen cannot target invisible Nightblades two squares away, so no attack is made.',
    desc: 'Longbowmen click Nightblades two squares off. Nightblades carry innate Invisibility, the Longbowmen neither True Sight nor Illusion Immunity, and no unit of the Longbowmen\'s side stands within one square, so the redraw gives the Nightblades Image_Effect 5 (131:0x7BF54) and the grid fill writes no index on their square (131:0x6D61B): the click never targets them and never reaches Battle_Unit_Attack. The fill leaves the square 0xFE (131:0x6D56C; no city, and an occupied square is never a move target), so the click handler stops at 131:0x6D3C1. A refused click deals no damage to either side (CLAUDE.md, Rulings), so both sides take 0; the attack instrument, which runs the game\'s own redraw and click handler, agrees.',
    version: V_MOM_131,
    aUnitName: 'Longbowmen',
    bUnitName: 'Nightblades',
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  invisibleRangedIllusionImmuneMoM131: {
    summary: 'A missile unit with Illusion Immunity can see and shoot invisible Nightblades two squares away.',
    desc: 'The same shot by a custom missile unit with innate Illusion Immunity: Check_Attack_Ranged returns CHECK_RANGED_VISIBLE on the Attribs_1 test of the attacker (131:0x877AC) before it asks about the defender, so Battle_Unit_Attack calls BU_AttackTarget with the ranged flag and it makes the ranged call; the attack instrument (tools/attack_compare.js) gives 0.653 to the Nightblades. The immunity also reveals them to the click: the redraw gives them Image_Effect 4, not 5 (131:0x7BEF2, 0x7BF1A), so the grid fill writes their index on their square. Without it the click does not target them (invisibleRangedRefusedMoM131).',
    version: V_MOM_131,
    a: { rtbType: 'missile', rtb: 5, hp: 10, abilities: { illusionImmunity: true } },
    bUnitName: 'Nightblades',
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.652, sdDmgToB: 0.713 },
  },
  // MoM 1.31's click at distance 1: the engine, not the card, chooses the exchange
  // (`Battle_Unit_Attack`, 131:0x9AE2B..0x9AEE1), and a click it makes the other kind of attack
  // than the card states is refused (CLAUDE.md, *Rulings*); a melee click is made with the
  // attacker's shots spent (CLAUDE.md, *Rulings*); the click handler refuses a melee click on a
  // flier it cannot reach (131:0x6D30F).
  adjacentShotChosenMoM131: {
    summary: 'A strong shooter clicking in melee has spent its shots, so it melees and the defender strikes back.',
    desc: 'The card states a melee click at distance 1 by a unit whose ranged 6 exceeds half its melee 2. With shots left Battle_Unit_Attack would shoot (131:0x9AECF), but a melee click is made with the attacker\'s shots spent, as the last-shot stores leave the record: no ranged type and ranged 0 (131:0x9B38C, 0x9B39E; CLAUDE.md, *Rulings*). So Battle_Unit_Attack makes the melee exchange (131:0x9AE55), and the defender strikes back. Enumerated with tools/attack_compare.js against WIZARDS.EXE, which states the spent shots as the click does',
    version: V_MOM_131,
    a: { atk:2, rtbType:'missile', rtb:6, hp:10 },
    b: { atk:6, def:2, hp:10 },
    expected: { dmgToA: 1.793, sdDmgToA: 1.121, dmgToB: 0.331, sdDmgToB: 0.556 },
  },
  adjacentMeleeChosenMoM131: {
    summary: 'Next to the defender, a weak shooter would attack in melee instead, so the ranged attack is refused.',
    desc: 'The card states a ranged click at distance 1, but Battle_Unit_Attack makes it a melee exchange: the attacker\'s ranged 2 does not exceed half its melee 6 (131:0x9AE55). The game would make the ranged click a melee attack, so the click is refused and neither side takes damage (CLAUDE.md, *Rulings*)',
    version: V_MOM_131,
    a: { atk:6, rtbType:'missile', rtb:2, def:2, hp:10 },
    b: { atk:3, def:2, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  adjacentMissileImmunityMeleeMoM131: {
    summary: 'Next to a Missile Immune defender, a shooter attacks in melee instead, and the defender strikes back.',
    desc: 'adjacentShotChosenMoM131 against a defender with Missiles Immunity: the melee click is made with the attacker\'s shots spent (CLAUDE.md, *Rulings*), so Battle_Unit_Attack makes the melee exchange (131:0x9AE55) before any immunity test, and the defender strikes back',
    version: V_MOM_131,
    a: { atk:2, rtbType:'missile', rtb:6, def:2, hp:10 },
    b: { atk:6, def:2, hp:10, abilities: { missileImmunity: true } },
    expected: { dmgToA: 1.293, sdDmgToA: 1.146, dmgToB: 0.331, sdDmgToB: 0.556 },
  },
  flierOutOfReachMoM131: {
    summary: 'A non-flying melee unit cannot reach flying Griffins, so no attack is made.',
    desc: 'A melee unit that does not fly clicks Griffins. BU_Can_Reach_Target (131:0x7645F) finds the defender flying and the attacker neither flying nor with a ranged type above 0, so the click handler makes no attack (131:0x6D30F) and neither side takes damage',
    version: V_MOM_131,
    a: { atk:6, hp:10 },
    bUnitName: 'Griffins',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  flierMeleeByShooterMoM131: {
    summary: 'A shooter clicking adjacent Griffins in melee has spent its shots, so it cannot reach the flier and no attack is made.',
    desc: 'A unit with a missile attack makes a melee click on Griffins next to it. A melee click is made with the attacker\'s shots spent: no ranged type (131:0x9B38C; CLAUDE.md, *Rulings*). A ground unit with its shots spent cannot reach a flier: BU_Can_Reach_Target finds the defender flying and the attacker neither flying nor with a ranged type above 0 (131:0x764A8), so the click handler makes no attack (131:0x6D30F) and neither side takes damage, as for a unit with no ranged attack (flierOutOfReachMoM131)',
    version: V_MOM_131,
    a: { atk:6, rtbType:'missile', rtb:2, def:2, hp:10 },
    bUnitName: 'Griffins',
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  // The modern cast half of `enchantment:invisibility`, stated through the enchantment
  // control alone (`enchantment_invisibility`), so the innate `invisible` field stays off and the
  // only route to the ability is the `EncInvisibility` write and its region-c derivation. Every
  // other modern Invisibility card ticks both halves. The first three run on the cast path: the
  // [62] handler admits the request (group-1 tests and F368's C23 arm, both clear here), writes the
  // combat layer, and region c derives the field.
  invisibilityCastCoM2: {
    desc: 'Invisibility through the cast half on CoM 2, with the innate control off: the admitted [62] request (group 1, with the permanent `invisible` byte F368 C23 reads clear) writes EncInvisibility = 28 into CombatEnchantmentFlags, the recalculation\'s enchantment merge folds it into the aggregate, and `if U.EnchantmentFlags[EncInvisibility] then U.invisible := True` (Units.RecalculateUnits.pas:1485, $0059E7B6) sets the field `if Units[du].invisible` reads in Combat.ApplyAttack.pas:570. With no Blur the reduction is MODDING.INI InvisibilitydamageReduction=20: 10 attack dice at 100% To Hit against 0 defence, each hit negated 20% → Binomial(10,0.8), E = 8.000, sd = sqrt(10*0.8*0.2) = 1.265. Without the `U.invisible` write all ten land: 10.000 at sd 0.',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, hp:100, abilities: { enchantment_invisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 1.265 },
  },
  invisibilityCastBlurWarlord: {
    desc: 'The same cast on Warlord, whose [62] record and EncInvisibility = 28 match base CoM 2 field for field, stated beside the tactical defender\'s army Blur so the number is Warlord\'s own: Blur alone is BlurDamageReduction=20, Blur with an invisible defender is BlurInvisibilityTotalReduction=40 (MODDING.INI; base CoM 2 states 30). 10 dice at 100% against 0 defence, each negated 40% → Binomial(10,0.6), E = 6.000, sd = sqrt(10*0.6*0.4) = 1.549. Without the cast half only the Blur rate applies: 8.000 at sd 1.265.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10 },
    b: { def:0, hp:100, abilities: { blur: true, enchantment_invisibility: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 1.549 },
  },
  invisibilityCastRangedBlockedCoM2: {
    desc: 'The second consumer of the cast-derived field: an invisible defender cannot be targeted by a ranged attack (combat_phases.js, the `bInvisible` ranged gate), reached here through the cast half alone with the innate control off. Three missile dice at the ordinary 30% against 0 defence would be 0.900 at sd sqrt(3*0.3*0.7) = 0.794; the cast-invisible defender takes 0. Without the cast half the volley lands for 0.900.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength: 3, type: 'missile' } }, hp: 10 },
    b: { def: 0, hp: 20, abilities: { enchantment_invisibility: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  marionetteAscensionInvisibilityWarlord: {
    desc: 'The third modern writer of EncInvisibility: the Marionette ascension grant sets the flag `UnitCalcPre.CAS!ENDOFMARIONETTESPELLSELECT!+96 "SETENCHANTMENTFLAG(U,EncInvisibility,1,1);"` names, and the recalculation\'s `if U.EnchantmentFlags[EncInvisibility] then U.invisible := True` (Units.RecalculateUnits.pas) turns that flag into the ability. A Channeler-owned Wanderer (hp 12, defense 5, one figure) with Ascension, a Sorcery primary and 5 Sorcery books takes the BOOKS(W,Sorcery)>4 ascension arm. 10 attack dice at 100% To Hit, each negated 20% (MODDING.INI InvisibilitydamageReduction=20, no Blur), against 5 defence dice at 30%: E = 10*0.8 - 5*0.3 = 6.500 (the floor at 0 moves it by under 1e-4), sd = sqrt(10*0.8*0.2 + 5*0.3*0.7) = sqrt(2.65) = 1.628. At 4 books the arm is closed and the Wanderer is visible: 8.500 at sd 1.025. The Wanderer counterattacks with its roster melee 5 at its roster 40% against defence 0: 2.000, sd sqrt(5*0.4*0.6) = 1.095. What it pins is the carrier write and its compiled reader.',
    version: V_WARLORD,
    bUnitName: 'Wanderer',
    a: { atk:10, hitChance:70, hp:10 },
    b: { abilities: { channeler: true, marionetteSorceryBooks: 5, marionetteAscension: true, marionettePrimary: 'sorcery' } },
    expected: { dmgToA: 2.000, sdDmgToA: 1.095, dmgToB: 6.500, sdDmgToB: 1.628 },
  },
  magicImmunityCastMagicRangedCoM2: {
    desc: 'Magic Immunity through the cast half on CoM 2, with the innate control off: the admitted [69] request (group 1, with the permanent `magicimmunity` byte F368 C18 reads clear) writes EncMagicImmunity = 30 into CombatEnchantmentFlags, the recalculation\'s enchantment merge folds it into the aggregate, and `if U.EnchantmentFlags[EncMagicImmunity] then U.magicimmunity := True` (Units.RecalculateUnits.pas:1667, $0059FDED) sets the field the magic-ranged defense read asks. 3 magic ranged dice at 100% against defense 0 are all stopped: 0.000. Without that write the field is never set: 3.000 at sd 0.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:3, type:'magic' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { enchantment_magicImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  magicImmunityCastGatesWeaknessCoM2: {
    desc: 'The cast half of Magic Immunity refuses a curse on the cast path. The [69] request is admitted (group-1 tests and F368 C18, whose permanent `BU.magicimmunity` byte is clear with the innate control off), writes EncMagicImmunity into CombatEnchantmentFlags, and the recalculation after it sets `U.magicimmunity` at region c ($0059FDED) before the Weakness request is attempted. Base CoM2 Weakness [162] is group 13, so `CombatSpellEffect`\'s guard at $5C9D2D refuses it on that calculated byte. Melee 10 at 100% against defense 0 stays 10.000; without the region-c derivation Weakness lands for melee 7: 7.000.',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { enchantment_magicImmunity: true, weakness: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  magicImmunityCastGatesMindStormCoM2: {
    desc: 'A cast Magic Immunity alone refuses Mind Storm. The [69] request is admitted (no permanent byte), region c writes the calculated magicimmunity, and the target tail T9 refuses Mind Storm [67] on that calculated byte; `$5C9D2D` skips group 14. magicImmunityGatesMindStorm is the innate-immunity counterpart. Melee 10 at 100% against defense 0 stays 10.000; if Mind Storm landed, melee 7: 7.000.',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { enchantment_magicImmunity: true, mindStorm: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  magicImmunityRefusesWeaknessCastCoM2: {
    desc: 'Base CoM2 Weakness is [162] group 13, so the `CombatSpellEffect` Magic Immunity guard at $5C9D2D refuses it on the calculated record and so does T9 of the target tail, and the innate-only card is refused. Melee 10 at 100% against defense 0 stays 10.000; drop both and Weakness lands for melee 7: 7.000. The Warlord group-14 row is the contrast: $5C9D2D skips it and only T9 refuses it (magicImmunityRefusesWeaknessCastWarlord).',
    version: V_COM2,
    a: { atk:10, hitChance:70, hp:10, abilities: { magicImmunity: true, enchantment_magicImmunity: false, weakness: true } },
    b: { def:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  hierophanyStripsCastMagicImmunityWarlord: {
    desc: 'The order of the two record writes: the cast half sets Magic Immunity in the compiled magic calculation ($0059FDED) and Hierophany clears it at its UnitCalc.CAS block, `SETSTAT(U,AMagicImmunity,0,0)`, which runs later in the same recalculation. So sorcery magic ranged is not blocked: 3 dice at 100% against defense 0 → 3.000. Without the late-hook clear the field stands and the 3 dice are stopped: 0.000. hierophanyStripsMagicImmunityWarlord is the innate half of the same claim.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:3, type:'magic' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { enchantment_magicImmunity: true, hierophany: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  invisibilityCounter: {
    version: 'mom_1.31',
    summary: 'An invisible attacker makes the defender\'s counterattack lose 10% to-hit.',
    desc: 'Invisible attacker: B counter gets −10% to hit penalty. A: 1×0.3=0.3; B counter: 5×0.2=1.0',
    a: { atk:1, def:0, hp:10, abilities: { invisibility: true, enchantment_invisibility: false } },
    b: { atk:5, def:0, hp:10 },
    expected: { dmgToA: 0.996, sdDmgToA: 0.893, dmgToB: 0.299, sdDmgToB: 0.458 },
  },
  invisibilityIllusionImmuneNoPenalty: {
    version: 'mom_1.31',
    summary: 'An attacker with Illusion Immunity melees an invisible defender with no to-hit penalty.',
    desc: 'Illusion Immune attacker ignores invisibility: full 30% hit, E[dmg] = 5×0.3 = 1.5',
    a: { atk:5, hp:10, abilities: { illusionImmunity: true } },
    b: { def:0, hp:10, abilities: { invisibility: true, enchantment_invisibility: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.494, sdDmgToB: 1.024 },
    vacuity: {
      'b.ability.invisibility':
        'Keep, and the absence is the rule under test: an attacker carrying Illusion Immunity is exempt from the Invisibility test in `BU_ProcessAttack` (native/attack_calls.c), so its ten-point To Hit penalty is skipped and the attack stays at its base 30%. invisibilityMelee is the same card without the attacker\'s immunity and pins 1.000 against this 1.500.',
    },
  },
  invisibilityDoomIgnores: {
    version: 'mom_1.31',
    summary: 'Melee on a defender in Black Sleep is automatic damage, so Invisibility\'s to-hit penalty does nothing.',
    desc: 'Against a defender in Black Sleep, 1.31 makes the strike automatic damage (131:0x99EBD..0x99ECB sets ATT_DOOM_DAMAGE), which takes no To Hit roll, so Invisibility\'s penalty to the attacker\'s To Hit has nothing to act on: atk 5 lands 5 against def 5.',
    a: { atk:5, hp:10 },
    b: { def:5, hp:10, abilities: { invisibility: true, enchantment_invisibility: false, blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.invisibility':
        'Keep, and the absence is the rule under test: automatic damage takes no To Hit roll, so the penalty Invisibility puts on the attacker\'s To Hit moves nothing. blackSleepIgnoresDef is the same click without Invisibility and pins the same 5.',
    },
  },

  // --- Doom Damage ---
  // No 1.31 unit type carries the Doom attack bit; 1.31's automatic damage here is the one it
  // makes against a defender in Black Sleep (131:0x99EBD).
  doomDamageRanged: {
    version: 'mom_1.31',
    summary: 'A missile shot at a defender in Black Sleep is automatic damage, even from 9 squares away.',
    desc: 'Automatic damage on a ranged attack: 1 fig missile 5 at distance 9 against a defender in Black Sleep (131:0x99EBD) lands 5 through def 5, with no To Hit roll for the distance penalty to reduce.',
    a: { rtbType:'missile', rtb:5, hp:10 },
    b: { def:5, hp:10, abilities: { blackSleep: true } },
    rangedCheck: true, rangedDist: 9,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  doomDamageThrownAffected: {
    version: 'mom_1.31',
    summary: 'Both the thrown attack and the melee on a defender in Black Sleep deal automatic damage.',
    desc: 'Automatic damage on the thrown and the melee strike: thrown 2 and melee 4 against a defender in Black Sleep (131:0x99EBD) with def 5 and 20 hp land 2 + 4 = 6.',
    a: { atk:4, rtbType:'thrown', rtb:2, hp:10 },
    b: { def:5, hp:20, abilities: { blackSleep: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  doomDamageCounterCoM1: {
    desc: 'Doom Damage Counter (CoM 1, whose roster has a Doom unit): defender 5 atk doom vs attacker 5 def — counter is floor(5/2) = 2 damage. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { atk:1, toHitMod:70, def:5, hp:10 },
    b: { atk:5, hp:10, abilities: { doom: true } },
    expected: { dmgToA: 2.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  doomStoningGazeCoM1: {
    version: V_COM,
    summary: 'A Stoning Gaze from a unit with Doom Damage deals automatic damage, halved, in the gaze phase.',
    desc: 'Doom on a Stoning Gaze (CoM 1): BU_ProcessAttack starts the call\'s flags from the attacker\'s attack_attributes, which carry the innate Doom bit (com1:0x99AA1), and a gaze call adds its ranged channel\'s to them (com1:0x99AE3). Only Multiple Gaze and Black Sleep set the full-strength marker (com1:0x99B37, 0x99EC9), so the gaze\'s 3 is automatic damage (com1:0x9A1E6) halved to 1 per figure (com1:0x9A1ED..0x9A201). Resistance 10 leaves the Stoning roll no failing face, and def 10 does not apply to automatic damage: 1 to A, and A\'s 1 lands on B. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without Doom the gaze rolls 3 hits against def 10 for 0.561 (doomStoningGazeAbsentCoM1).',
    a: { atk:1, toHitMod:70, def:10, res:10, hp:30 },
    b: { atk:0, def:0, hp:10, rtb:3, toHitMod:70, rtbType:'gaze_stoning', abilities: { doom: true }, dosSpecial: { magnitude: 0, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    rangedCheck: false,
    expected: { dmgToA: 1.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  doomStoningGazeAbsentCoM1: {
    version: V_COM,
    summary: 'Without Doom Damage the same Stoning Gaze rolls its strength against defense.',
    desc: 'The sibling of doomStoningGazeCoM1 without Doom: the gaze call has no automatic-damage flag, so its 3 hits at 100% meet A\'s 10 defense dice for 0.561 to A, against doomStoningGazeCoM1\'s automatic 1. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    a: { atk:1, toHitMod:70, def:10, res:10, hp:30 },
    b: { atk:0, def:0, hp:10, rtb:3, toHitMod:70, rtbType:'gaze_stoning', dosSpecial: { magnitude: 0, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    rangedCheck: false,
    expected: { dmgToA: 0.561, sdDmgToA: 0.811, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  doomStoningGazeMinotaursCoM1: {
    version: V_COM,
    summary: 'Doom on a Stoning Gaze kills Minotaurs figures before they strike.',
    desc: 'Minotaurs click a 3-figure custom unit with Stoning Gaze 8 and Doom (CoM 1). The gaze phase deals automatic damage halved to 4 per gazing figure, 12 regular, beside the Stoning rolls (com1:0x99AA1, 0x9A1E6..0x9A201; doomStoningGazeCoM1), so fewer Minotaurs strike; the Doom counterattack adds 4 per figure, 12, and the two fill the Minotaurs\' 24 HP: 24.000 to A and 2.534 to B. The attack instrument (tools/attack_compare.js) agrees (enumerated); the port that read only the Stoning kills in the gaze phase gave 16.387 and 6.314.',
    aUnitName: 'Minotaurs',
    a: { level:'regular', weapon:'normal' },
    b: { level:'normal', weapon:'mithril', figs:3, atk:9, def:6, res:4, hp:4, rtb:8, toHitMod:-20, rtbType:'gaze_stoning', identity: { baseRace:'High Men', baseFantastic:true }, abilities: { doom: true }, dosSpecial: { magnitude: 0, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    rangedCheck: false,
    expected: { dmgToA: 24.000, sdDmgToA: 0.000, dmgToB: 2.534, sdDmgToB: 2.270, irrDmgToA: 4.799, sdIrrDmgToA: 6.788 },
  },

  // --- Holy Bonus ---
  holyBonusMeleeAtk: {
    version: 'mom_1.31',
    summary: 'Holy Bonus 2 adds 2 to the attacker\'s melee strength.',
    desc: 'Holy Bonus Melee Atk: base 1 atk + HB 2 → effective 3 atk, 100% hit vs 0 def → 3 dmg',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  holyBonusDef: {
    version: 'mom_1.31',
    summary: 'Holy Bonus 2 adds 2 to the defender\'s defense.',
    desc: 'Holy Bonus Defense: 2 atk 100% hit vs base def 1 + HB 2 → effective 3 def at 30% block → 2 − E[min(blocks, 2)] = 1.127',
    a: { atk:2, toHitMod:70, hp:10 },
    b: { def:1, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.130, sdDmgToB: 0.736 },
  },
  holyBonusRes: {
    version: 'mom_1.31',
    summary: 'Holy Bonus 2 raises the defender\'s defense and resistance against melee and Poison Touch.',
    desc: 'Holy Bonus Resistance: melee 1 (100% hit) vs def 0 + HB 2 at 30% block → 0.49; Poison 4 vs base res 5 + HB 2 → effective res 7, pFail 30% → 1.2; total 1.69',
    a: { atk:1, toHitMod:70, hp:10, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { def:0, res:5, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.687, sdDmgToB: 1.043 },
  },
  holyBonusRangedMoM: {
    summary: 'Holy Bonus does not raise the attacker\'s missile ranged strength.',
    desc: 'Holy Bonus Ranged (MoM 1.31): HB does NOT boost ranged atk. rtb 1 + HB 2 → still 1 hit',
    version: V_MOM_131,
    a: { toHitMod: 70, rtbType:'missile', rtb:1, hp:10, dosSpecial: { magnitude: 2, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: true, resistanceToAll: false } } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that MoM\'s Holy Bonus has no ranged half at all, so the only feature the fixture adds cannot move the number. The discriminator is the version, which the sweep resolves for the fixture rather than enumerating as a candidate.',
      'a.dosSpecial.holyBonus':
        'Keep, and the absence is the rule under test: the MoM Holy Bonus writes melee, Defense and Resistance and nothing else (the `holy_bonus` block of `Reference docs/DOS reconstructed/unitcalc.c`); it has no counterpart to CoM 1\'s ranged write or CoM2\'s `B.ranged > 0` arm, so the missile keeps its base 1. The three writes the arm does make are unobservable on this card: the attacker has no melee attack, and the defender never strikes, so its Defense and Resistance are never read.',
    },
  },
  holyBonusRangedCoM2: {
    desc: 'Holy Bonus Ranged (CoM2): HB boosts ranged atk. rtb 1 + HB 2 → 3 hits, 100% hit vs 0 def → 3 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { holyBonus: 2, enchantment_holyBonus: 2 } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },

  // --- Supreme Light ---
  supremeLightLifeCreatureMeleeCoM: {
    desc: 'Supreme Light (CoM): Life creature gains +2 melee. atk 1 → 3, 100% hit vs 0 def → 3 dmg',
    version: V_COM,
    a: { atk:1, toHitMod:70, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { supremeLight: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  supremeLightCasterRangedCoM2: {
    desc: 'Supreme Light (CoM2): Caster unit gains +2 ranged. rtb 1 → 3, 100% hit vs 0 def → 3 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, abilities: { supremeLight: true, caster: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  supremeLightDefenseFromResistanceCoM2: {
    desc: 'Supreme Light (CoM2): Life creature with res 8 gains floor(8/3)=2 defense. 6 atk 100% hit vs 2 def → E[dmg]=5.4',
    version: V_COM2,
    a: { atk:6, hitChance:70, hp:10 },
    b: { res:8, hp:10, identity: { baseFantastic: true, baseRace: 'Life' }, abilities: { supremeLight: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.400, sdDmgToB: 0.648 },
  },
  supremeLightNonEligibleNoBonusCoM2: {
    desc: 'Supreme Light (CoM2): normal non-Caster unit gets no bonus. atk 1 stays 1 → 1 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { supremeLight: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that a plain normal unit meets none of Supreme Light\'s eligibility arms, so the only feature the fixture adds cannot move the number. The discriminator is what the card omits - a Life realm, a Caster flag, a magical ranged type - and candidates() enumerates only what a fixture sets.',
      'a.ability.supremeLight':
        'Keep, and the absence is the rule under test: the CoM2 eligibility asks for a magical live ranged type, a Life unit, the Caster flag, or a magical base ranged type, and this attacker answers no to all four, so neither the melee +2 nor the ranged +2 is written and the attack stays at 1.',
    },
  },

  // --- Breakthrough ---
  breakthroughMeleeCoM2: {
    desc: 'Breakthrough (CoM2) +1melee: base 1 atk becomes 2, 100% hit vs 0 def → 2.0 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { breakthrough: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  breakthroughLiveFantasticStillNormalCoM2: {
    desc: 'Breakthrough (CoM2) admits the normal package on the permanent record: Chaos Channels makes the attacker live-Fantastic over a non-Fantastic base, and the block tests `not B.Fantastic`, so the +1 melee still lands. atk 1 becomes 2 → 2.0 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { breakthrough: true, ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  breakthroughLiveFantasticStillNormalWarlord: {
    desc: 'Breakthrough (Warlord) admits the normal package on the permanent record: Chaos Channels makes the attacker live-Fantastic over a non-Fantastic base, and the block tests `not B.Fantastic`, so the +1 melee still lands. atk 1 becomes 2 → 2.0 dmg',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { breakthrough: true, ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  breakthroughRefusedByDestinyPermanentFantasticCoM2: {
    desc: 'The other side of the same `not B.Fantastic` test ($005A376D..$005A3DDE): `B.` is the permanent record, and Destiny writes `B.Fantastic := True` at $0059A390 before the recalculation copies it, so a unit trained as a regular one is outside the normal package. Negative claim, the absence being the rule under test: melee 1 doubled by Destiny is 2 at 100% hit vs def 0 -> 2.0, which is what its Destiny-only sibling destinyMeleeRemovesLevelsCoM2 measures. Reading the training-time flag instead admitted the package for 3 -> 3.000. Paired with breakthroughLiveFantasticStillNormalCoM2, which is the live-Fantastic direction of the same gate.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { destiny: true, breakthrough: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.breakthrough':
        'Keep, and the absence is the rule under test: the enchantment has to be on the card for the exclusion to be what is measured. Breakthrough\'s normal package refuses at its own gate, `(not U.combatsummoned) and (not B.Fantastic)` ($005A376D, Units.RecalculateUnits.pas), so ablating Breakthrough leaves the same 2.000. a.ability.destiny is the live half, doubling melee 1 to 2; breakthroughMeleeCoM2 is this card without Destiny and pins 2.000 from base 1 + 1 instead.',
    },
  },
  breakthroughReachesSpiritLinkedFantasticWarlord: {
    desc: 'The positive direction of the same permanent-record read: Spirit Link clears the permanent flag with `SETSTAT(TU,AFantastic,1,0)`, and that clear stands on the permanent record the recalculation reads as `B`, so a base-Fantastic unit passes `not B.Fantastic` ($005A376D) and takes the normal package. melee 1 + 1 = 2 at 100% hit vs def 0 -> 2.0; reading the training-time flag instead would refuse it for 1.000, which is what the same card without Breakthrough gives.',
    version: V_WARLORD,
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, atk:1, hitChance:70, hp:10,
      abilities: { spiritLink: true, breakthrough: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  breakthroughNormalAddsNoDefenseCoM2: {
    desc: 'Breakthrough (CoM2) on a normal defender: the package is chosen by the unit\'s identity ($005A376D..$005A3DDE), and the normal package adds no Defense (`BreakthroughDefenseBonus=0`); only the Non-Corporeal and combat-summoned packages do. Its +1 melee needs `B.attack > 0`, which this defender with no attack fails. Defense stays 0 and the one hit at 100% deals 1.0; breakthroughNonCorporealDefenseCoM2, the Non-Corporeal card, takes 0.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10 },
    b: { def:0, hp:10, abilities: { breakthrough: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the `+1mel/+1def` label cannot hand a permanent normal unit the defense half, so the only feature the fixture adds cannot move the number. The discriminator is the defender\'s identity - not combat-summoned, not permanently Fantastic, not Non-Corporeal - which is what the card omits rather than sets.',
      'b.ability.breakthrough':
        'Keep, and the absence is the rule under test: the selector value is read only to decide that Breakthrough is present at all; which package is granted is derived from identity ($005A376D, Units.RecalculateUnits.pas), and the +1 defense belongs to the Non-Corporeal and combat-summoned packages alone. This defender is neither, so it takes the normal package, whose melee +1 is gated on `B.attack > 0`, a test a defender with no attack fails. Defense therefore stays 0 and the one hit deals 1.',
    },
  },

  // The Non-Corporeal package reads the calculated record at its own position, and the normal
  // package's `not B.Fantastic` refusal.
  breakthroughNonCorporealAttackWarlord: {
    desc: 'The Breakthrough packages are independent ($005A376D..$005A3DDE): a permanent normal Non-Corporeal unit takes the normal +1 melee and the `if U.noncorporeal then` +1 melee as well. atk 1 + 1 + 1 = 3 at 100% hit vs def 0 -> 3.0; breakthroughMeleeCoM2 is the same card without Non-Corporeal at 2.0.',
    version: V_WARLORD,
    a: { atk:1, hitChance:70, hp:10, abilities: { nonCorporeal: true, breakthrough: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  breakthroughNonCorporealDefenseCoM2: {
    desc: 'The Defense half of the same Non-Corporeal package: `BreakthroughDefenseBonus2=1`, while the normal package has `BreakthroughDefenseBonus=0` and adds none. Defender def 0 + 1 blocks the single 1-point hit at 100% To Block -> 0.0; breakthroughNormalAddsNoDefenseCoM2, whose defender is not Non-Corporeal, takes 1.0.',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { nonCorporeal: true, breakthrough: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.000, sdDmgToB: 0.000 },
  },
  breakthroughNormalRefusedOnFantasticCoM2: {
    desc: 'The `not B.Fantastic` test of the normal package refuses a permanently Fantastic unit that is neither Non-Corporeal nor combat-summoned, so none of the three packages fires. melee 1 at 100% hit vs def 0 -> 1.0; breakthroughReachesSpiritLinkedFantasticWarlord is the Fantastic card whose permanent flag Spirit Link cleared, at 2.0.',
    version: V_COM2,
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, atk:1, hitChance:70, hp:10, abilities: { breakthrough: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.breakthrough':
        'Keep, and the absence is the rule under test: the global has to be up for the refusal to be what is measured. Removing it leaves the same 1.000.',
    },
  },

  // --- Combat Discipline / Overland Discipline ---
  // Combat Discipline's Negate First Strike is the compiled region-c write ($0059F2A8), so
  // Warlord Hierophany's later clear removes it. Its sibling without Hierophany is
  // combatDisciplineNegateSavesFromLethalFirstStrikeCoM2's shape: there the Negate stands and dmgToA is 5.
  combatDisciplineNegateSavesFromLethalFirstStrikeCoM2: {
    desc: 'Combat Discipline at Elite writes Negate First Strike ($0059F2A8), so A\'s First Strike is cancelled: A\'s 11 illusion damage at 100% still takes B\'s 11 HP, but simultaneously, and B counters with 2 (+1 Elite Discipline melee) at 100% vs def 0 → dmgToA 5. Without the Negate, B dies before the counter → dmgToA 0.',
    version: V_COM2,
    a: { atk:11, hitChance:70, hp:10, abilities: { firstStrike: true, illusion: true } },
    b: { atk:2, hitChance:70, hp:10, level:'elite', abilities: { discipline: 'combat' } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000 },
  },
  combatDisciplineNegateClearedByHierophanyWarlord: {
    desc: 'Combat Discipline at Elite grants Negate First Strike in region c, and Hierophany clears it in UnitCalc.CAS (UnitCalc.CAS!NOEPIPHANY!-9 "SETSTAT(U,ANegateFirstStrike,0,0)"), so A\'s First Strike stands: A\'s 11 illusion damage at 100% takes B\'s 11 HP before the counter → dmgToA 0. With the Negate standing, B counters → dmgToA 5.',
    version: V_WARLORD,
    a: { atk:11, hitChance:70, hp:10, abilities: { firstStrike: true, illusion: true } },
    b: { atk:2, hitChance:70, hp:10, level:'elite', abilities: { disciplineWarlord: 'combat', hierophany: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000 },
  },
  overlandDisciplineDefenseNormalCoM2: {
    desc: 'Overland Discipline (CoM2): normal unit gets +1 defense. 2 missile atk at 100% vs def 1 at 100% block → 1 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { discipline: 'overland' } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  overlandDisciplineDefenseRegularCoM2: {
    desc: 'Overland Discipline (CoM2): Regular+ gets another +1 defense. 3 missile atk at 100% vs def 2 at 100% block → 1 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:3, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, level:'regular', abilities: { discipline: 'overland' } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  overlandDisciplineVeteranMeleeCoM2: {
    desc: 'Overland Discipline (CoM2): Veteran+ gets +1 melee attack. base 1 + veteran 2 + discipline 1 = 4 → 4 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, level:'veteran', abilities: { discipline: 'overland' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  overlandDisciplineVeteranMissileCoM2: {
    desc: 'Overland Discipline (CoM2): Veteran+ gets +1 non-magical ranged. missile 1 + veteran 2 + discipline 1 = 4 → 4 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, level:'veteran', abilities: { discipline: 'overland' } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  overlandDisciplineVeteranMagicRangedNoBonusCoM2: {
    desc: 'Overland Discipline (CoM2): Veteran+ does not boost magical ranged. magic 1 + veteran 2 = 3, not 4',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'magic' } }, hitChance:70, hp:10, level:'veteran', abilities: { discipline: 'overland' } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.discipline':
        'Keep, and the absence is the rule under test: Discipline\'s ranged half ($0059EE76, Units.RecalculateUnits.pas) raises a non-magical ranged attack only, so a magic-typed shot is refused and the attack stays at base 1 plus veteran 2. Its other writes are Defense and melee on the attacker, and a ranged-only exchange against a defender that never strikes can show neither. a.level=veteran is the live half twice over: it is the +2 inside the 3, and it is the level gate that admits the ranged half at all.',
    },
  },

  // The cast's target gate. The target screen is where the
  // exclusion lives: `Units.RecalculateUnits.pas` applies the stat package with no identity term,
  // and `@Spelltargeting@ValidUnitSpellTarget` refuses the target instead. Each fixture below is
  // one arm of that gate, on `overlandDisciplineDefenseNormalCoM2`'s card — the same 2-missile
  // shot at 100% into def 0 with a 100% block, which pins 1 when the +1 defense lands and 2 when
  // the cast is refused.
  disciplineCastRefusedOnHeroCoM2: {
    desc: 'Discipline (CoM2): the cast is refused on a hero. spells.ini [221] carries NonHero=True, which takes ValidUnitSpellTarget’s table-driven arm at $0053DF46 and returns SPTNoHeroes off the permanent BaseUnits[u].ishero, so the flag never reaches the record and the +1 defense is never applied; base CoM2 has no other route to EncDiscipline. Admit the hero and the defender blocks one of the two hits for 1.000.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, identity: { isHero:true, baseRace:'High Men', baseFantastic:false },
      abilities: { discipline: 'overland' } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  disciplineCastRefusedOnPermanentFantasticCoM2: {
    desc: 'Discipline (CoM2): the cast is refused on a permanently fantastic unit. SpellTypeGroup=15 (SGUnitBuffNormalUnit) takes the group-15 arm at $0053DC9A, which returns SPTMustBeNormal off the permanent BaseUnits[u].Fantastic; the step reads the running u.fantastic at its own rank, which in the buffs phase is that record. Admit the unit and it blocks one of the two hits for 1.000.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, identity: { isHero:false, baseRace:'Life', baseFantastic:true },
      abilities: { discipline: 'overland' } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  disciplineCastReachesHeroWarlord: {
    desc: 'Discipline (Warlord): a hero does receive it. Neither Warlord Discipline row carries NonHero — [221] Tactical Drill and [271] Discipline both omit it, and Warlord’s four NonHero rows are Possession, Lycanthropy, Apotheosis and Blaze of Glory — so the hero arm never fires and the +1 defense lands, blocking one of the two hits. This is the half on which the two builds differ: the same card in base CoM2 is disciplineCastRefusedOnHeroCoM2, at 2.000.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, identity: { isHero:true, baseRace:'High Men', baseFantastic:false },
      abilities: { disciplineWarlord: 'overland' } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  disciplineCastRefusedOnPermanentFantasticWarlord: {
    desc: 'Discipline (Warlord): the Fantastic half survives the rename. Both Warlord rows keep SpellTypeGroup=15, so the group-15 arm refuses a permanently fantastic target exactly as in base CoM2 and the +1 defense is never applied.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, identity: { isHero:false, baseRace:'Life', baseFantastic:true },
      abilities: { disciplineWarlord: 'overland' } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  disciplineRefusedAfterDestinyCoM2: {
    desc: 'Discipline (CoM2): Destiny is a conversion of the overland stages (CLAUDE.md, *Rulings*), and the stage after it runs Discipline again on the unit Destiny made Fantastic, whose target screen refuses a group-15 spell on a Fantastic unit (`ValidUnitSpellTarget` $0053DCCF). Discipline is refused: def 0 + Destiny 4 = 4 blocks four of the six hits, 2.000. Discipline in effect would block five, 1.000',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:6, type:'missile' } }, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { discipline: 'overland', destiny: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },

  // --- Destiny ---
  destinyDefenseAndHealthCoM2: {
    desc: 'Destiny (CoM2): defender gets +4 defense and doubled HP. 24 atk vs def 4 at 100% block leaves 20 damage, which now fits under the 20 HP cap',
    version: V_COM2,
    a: { atk:24, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { destiny: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 20.000, sdDmgToB: 0.000 },
  },
  destinyGrantsSupernaturalCoM2: {
    desc: 'Destiny (CoM2): enchanted unit becomes Supernatural. doubled melee 3→6 fully blocked still deals round(6/3) = 2 damage',
    version: V_COM2,
    a: { atk:3, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { def:6, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  destinyMeleeRemovesLevelsCoM2: {
    desc: 'Destiny (CoM2): doubles base melee but removes veterancy. Veteran base 1 becomes 2, not 4',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, level:'veteran', abilities: { destiny: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  destinyRangedDoublesBaseCoM2: {
    desc: 'Destiny (CoM2): doubles base ranged attack strength. missile 2 becomes 4',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  destinyFireBreathDoublesCoM2: {
    desc: 'Destiny (CoM2): the doubling reaches Fire Breath ($0059A51F), which the modern engine keeps in its own channel rather than in the ranged field. Melee 0 isolates the breath: strength 3 doubles to 6 at 100% hit vs def 0; without Destiny the same setup deals 3.0. The 30 HP defender keeps both values clear of the HP pool.',
    version: V_COM2,
    a: { atk:0, modernAttacks: { fireBreath: { strength:3, type:'fire' } }, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  destinyLightningBreathDoublesCoM2: {
    desc: 'Destiny (CoM2): the doubling reaches Lightning Breath ($0059A559), a channel independent of both ranged and Fire Breath. Melee 0 isolates the breath: strength 4 doubles to 8 at 100% hit vs def 0; without Destiny 4.0. The 30 HP defender keeps both values clear of the HP pool.',
    version: V_COM2,
    a: { atk:0, modernAttacks: { lightningBreath: { strength:4, type:'lightning' } }, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },
  destinyThrownDoublesCoM2: {
    desc: 'Destiny (CoM2): the doubling reaches Thrown ($0059A593), the last of the six doubled attack/HP fields. Melee 0 isolates the Thrown attack: strength 5 doubles to 10 at 100% hit vs def 0; without Destiny 5.0. The 30 HP defender keeps both values clear of the HP pool.',
    version: V_COM2,
    a: { atk:0, modernAttacks: { thrown: { strength:5, type:'thrown' } }, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  destinyRefusedOnPermanentFantasticCoM2: {
    desc: 'Destiny [229] is `SpellTypeGroup=15`, and the group-15 target test refuses a permanently Fantastic unit (F264.1), so the cast never stores EncDestiny and nothing doubles: melee 1 at 100% hit vs Defense 0 → 1.0. An admitted Destiny doubles it to 2.0 (destinyMeleeRemovesLevelsCoM2).',
    version: V_COM2,
    a: { identity: { baseFantastic: true, baseRace: 'Nature' }, atk:1, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  destinyResistanceAndHpCoM2: {
    desc: 'Destiny (CoM2): +4 resistance and doubled HP turn Death Gaze vs res 3 / hp 10 into res 7 / hp 20, for 6 damage on average',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:3, hp:10, abilities: { destiny: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 9.165 },
  },
  badMoonSkipsDestinyPermanentFantasticCoM2: {
    desc: 'Bad Moon tests the **permanent** record — `(inferred_BadMoon_State <> 0) and B.incombat and (not B.Fantastic)` at $005A273C (Units.RecalculateUnits.pas), the `B.` selector beside `U.*` siblings — and Destiny writes `B.Fantastic := True` at $0059A390, so the enchanted unit is outside the event. Negative claim, and the absence is the rule under test: the fixture reproduces its verified sibling destinyResistanceAndHpCoM2 exactly, res 3 + 4 = 7 and hp 10 → 20 giving Death Gaze 6.0. Reading the training-time flag instead let Bad Moon take 3 Resistance off, for res 4 and 12.0.',
    version: V_COM2,
    badMoon: true,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:3, hp:10, abilities: { destiny: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 9.165 },
    vacuity: {
      'b.ability.badMoon':
        'Keep, and the absence is the rule under test: Destiny writes the permanent Fantastic flag, and Bad Moon\'s block is `(inferred_BadMoon_State <> 0) and B.incombat and (not B.Fantastic)` ($005A273C, Units.RecalculateUnits.pas), so the -3 Resistance is never written. Bad Moon has to be on the card for that exclusion to be what is measured. destinyResistanceAndHpCoM2 is the same card without b.abilities.badMoon and pins the same 6.000; b.ability.destiny is the live half, at +4 Resistance and doubled HP.',
    },
  },
  goodMoonSkipsDestinyPermanentFantasticCoM2: {
    desc: 'Good Moon tests the same permanent flag — `(inferred_GoodMoon_State <> 0) and (not B.Fantastic)` at $005A285E — so Destiny\'s `B.Fantastic := True` closes it for A, while B, a normal unit, takes its +1 Defense. Melee 2 doubled by Destiny is 4 at 100% hit against Defense 1, one die blocking 30%: 3.700. Reading the training-time flag instead would add Good Moon\'s +1 to the doubled melee for 4.700; without Destiny, Good Moon makes melee 3 for 2.700. Caster.exe agrees (enumerated): tools/caster_attack_compare.js cannot state an event, so its spec was run through caster_attack_oracle.py with `GD.Events[4].startturn` (GD + $0AF90B00, the dword Good Moon\'s block reads) written into the machine before the oracle\'s run.',
    version: V_COM2,
    goodMoon: true,
    a: { atk:2, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.700, sdDmgToB: 0.458 },
  },
  natureConjunctionSeesDestinyPermanentFantasticCoM2: {
    desc: 'Nature Conjunction is the positive arm of the same permanent test — `(inferred_NatureConjunction_State <> 0) and B.Fantastic` at $005A2BB6 — so Destiny\'s permanent write admits a unit trained as a regular one. Destiny doubles melee 1 to 2 and the event then adds its +2 (the block\'s own `if U.attack > 0` reads the doubled value), for 4 at 100% hit vs def 0 → 4.0. Reading the training-time flag instead would leave the event inert at 2.0. Caster.exe agrees (enumerated): tools/caster_attack_compare.js cannot state an event, so its spec was run through caster_attack_oracle.py with `GD.Events[3].startturn` written into the machine.',
    version: V_COM2,
    natureConjunction: true,
    a: { atk:1, hitChance:70, hp:10, abilities: { destiny: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  destinyAfterLuckyStarWarlord: {
    desc: 'Ordered Apotheosis (Warlord): Warlord renames Destiny to Apotheosis, so the Apotheosis control is the one that reaches this version — the CoM2-named Destiny control is hidden here and selecting it would leave Lucky Star running alone. Lucky Star adds +1 melee in UnitCalcPre, then Apotheosis doubles the live 3+1 to 8. At 100% hit vs def 0 → 8.0; without it 4.0, and applying the doubling before the hook would deal 7.0.',
    version: V_WARLORD,
    a: { atk:3, hitChance:70, hp:10, abilities: { luckyStar: true, apotheosis: true } },
    b: { def:0, toBlkMod:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 8.000, sdDmgToB: 0.000 },
  },

  // --- Focus Magic ---
  focusMagicMagicRangedCoM2: {
    desc: 'Focus Magic (CoM2): magical ranged gets +3. magic 4 → 7, 100% hit vs 0 def → 7.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:4, type:'magic' } }, hitChance:70, hp:10, abilities: { focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  focusMagicMagicalRangedIgnoresLiveStrengthWarlord: {
    desc: 'Focus Magic (Warlord): the magical-ranged +3 is the fourth arm of the ranged branch ($0059AAA3), reached on `B.ranged <> 0` and a magical `B.rangedtype` — both permanent-record reads, and the arm makes no live-strength test of its own (Units.RecalculateUnits.pas:874-909). Plague is region `b`, so its −3 has already driven the magic 2 to −1 by the time the branch runs; the arm still adds 3, and the region-`e` clamp settles it at 2. Ranged mode at 100% To Hit → 2.0. Gating the +3 on live strength instead loses the attack outright for 0.0, and removing Focus Magic does exactly that.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:2, type:'magic' } }, hitRanged:80, hitThrown:80, hitBreath:80, hp:10,
      abilities: { focusMagic: true, plague: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  focusMagicBreathCoM2: {
    desc: 'Focus Magic (CoM2): breath gets +3. fire breath 2 → 5 plus melee 1 → 6.0',
    version: V_COM2,
    a: { atk:1, hitChance:70, modernAttacks: { fireBreath: { strength:2, type:'fire' } }, hp:10, abilities: { focusMagic: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
  },
  focusMagicConvertsMissileCoM2: {
    desc: 'Focus Magic (CoM2): missile 5 converts to magic 5, bypassing Missile Immunity → 5.0',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:5, type:'missile' } }, hitChance:70, hp:10, abilities: { focusMagic: true } },
    b: { hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  focusMagicPreservesLowMissileCoM2: {
    desc: 'Focus Magic (CoM2): missile 1 converts to magic at the same strength, bypassing Missile Immunity → 1.0. Raising it to the CoM 1 minimum of 3 would deal 3.0; failing to convert it would deal 0.',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { focusMagic: true } },
    b: { hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
  },
  focusMagicConvertsThrownCoM2: {
    desc: 'Focus Magic (CoM2): thrown 5 converts to magic 5, so ranged mode uses a magical ranged attack and bypasses Missile Immunity → 5.0',
    version: V_COM2,
    a: { modernAttacks: { thrown: { strength:5, type:'thrown' } }, hitChance:70, hp:10, abilities: { focusMagic: true } },
    b: { hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  focusMagicRetypeBlocksLionheartCoM: {
    desc: 'Focus Magic\'s retype outlives the recalculation and stops Lionheart (CoM 1). Load_Battle_Unit copies the type row\'s missile type 20 (com1:0x8EAEA); each later BU_Construct pass resets the ranged strength (0x8EF21) but not the type. On the first BU_Apply_Specials pass Lionheart adds 3 to the missile 2 (0x8F69D, 0x8F6D1) and Focus Magic retypes the slot to magic 34 (0x8F840). Each Calc_Battlefield_Bonuses pass then rebuilds the strength to 2 on a record still typed 34, so Lionheart\'s missile test fails and Focus Magic raises the 2 to its minimum of 3 (0x8F845, 0x8F84C) (Reference docs/DOS reconstructed/F449.5a.com1-constructor.evidence.md, *BU_Apply_Specials*). The click fires magic 3 at 100% through Missile Immunity: 3.000. The record and attack instruments (tools/oracle_compare.js, tools/attack_compare.js) agree, the attack enumerated. A type reset with the strength would let Lionheart land on every pass, for 5; without Focus Magic the missile click is refused at Missile Immunity.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'missile', rtb:2, hp:10,
      abilities: { lionheart: true, focusMagic: true } },
    b: { hp:10, abilities: { missileImmunity: true } },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.lionheart':
        'Keep, and the absence is the rule under test: Lionheart\'s ranged +3 is lost because the record it tests at the click\'s passes is still typed 34 from the first pass. Removing Lionheart leaves the same 3; a port that reset ranged_type in BU_Construct would read 5 here.',
    },
  },
  focusMagicGrantsRangedCoM2: {
    desc: 'Focus Magic (CoM2): no qualifying attack grants strength-3 magic ranged; at base 30% To Hit that averages 0.9 dmg',
    version: V_COM2,
    a: { hp:10, abilities: { focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.900, sdDmgToB: 0.794 },
  },
  focusMagicCreatedRangedNoLevelBonusCoM2: {
    desc: 'Focus Magic (CoM2): the level ladder does not reach an attack Focus Magic created. An attack-less unit takes the creation arm and ends holding strength-3 magic ranged, and every attack gate the CoM2 ladder applies to a normal unit reads the permanent record, where this unit has no attack of any kind — so Champion rank adds nothing to the created field. (The hero path is the one that tests the calculated Thrown and Breath instead, and this unit is not a hero.) 3 at 100% hit → 3.0, and the same card at Normal rank reaches the same 3.0. That the rank never reaches the created attack is the assertion.',
    version: V_COM2,
    a: { atk:0, level:'champion', hitChance:70, hp:10,
      abilities: { focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.level=champion':
        'Keep, and the absence is the rule under test: the CoM2 level ladder (`ApplyLevelBonus`, Units.RecalculateUnits.pas) selects its ranged table from the permanent record\'s ranged type and gates its melee step on the permanent melee. Focus Magic writes only the calculated record - this fixture takes the creation arm, `U.ranged := 3` with `U.rangedtype := 34` ($0059A63B) - so an attack-less unit\'s created field is outside every arm of the ladder. The ladder\'s remaining writes cannot show either: its Resistance, Defense and HP land on an attacker nothing strikes, and its To Hit step cannot raise a shot the card already fires at 100%. The number does not turn on the order of the two blocks (the ladder runs first, at $0059A633) - the gates read the permanent record, which neither block writes.',
    },
  },
  focusMagicDoomGazeBoostCoM2: {
    desc: 'Focus Magic (CoM2): doom gaze gets +3. doom gaze 4 → 7 exact damage',
    version: V_COM2,
    a: { hp:10, abilities: { focusMagic: true, doomGaze: 4 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  // The two members below are one fixture under two versions, which is what a version-difference
  // pair has to be. A doom gaze is held differently by the two engines — the DOS record keeps its
  // strength in the shared RTB slot while CoM2 keeps it in the ability row — so each half states
  // the same unit in its own engine's notation. Selecting the type-104 slot also arms the stoning
  // and death kill loops in the DOS build, so the defender's Resistance is put out of their reach
  // and only the doom strength is left to measure. Both engines add 3 to the gaze, so the
  // difference the pair measures is **what else the block does**, which ranged mode exposes.
  focusMagicDoomGazeCoM: {
    desc: 'Focus Magic (CoM 1) creates no ranged attack for a doom-gaze unit, so a ranged click is refused. The type row\'s ranged type 104 is at least 30 and not Thrown (com1:0x8F825, 0x8F829), so Focus Magic adds 3 to the slot, making the gaze 5 (0x8F82D), and does not take the retyping arm (0x8F840) (Reference docs/DOS reconstructed/F449.5a.com1-constructor.evidence.md, *BU_Apply_Specials*). At distance 1 the unit has no missile, boulder or magic ranged attack, so Battle_Unit_Attack would make the click a melee exchange, and the Ranged attack Ruling (CLAUDE.md) refuses it: neither side takes damage. The attack instrument (tools/attack_compare.js) agrees. A ranged attack created beside the gaze, as in the paired focusMagicDoomGazeCoM2, would fire for 3. Without Focus Magic the click is refused in the same way, so this fixture does not show the gaze\'s +3 (a melee click shows it: 5 with Focus Magic, 2 without).',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'gaze_multiple', rtb:2, hp:10,
      abilities: { focusMagic: true } },
    b: { def:0, res:50, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  focusMagicDoomGazeCoM2: {
    desc: 'Focus Magic (CoM2): the doomgaze +3 test ($0059A66D) and the ranged-creation branch ($0059A790) are independent tests that both run (Units.RecalculateUnits.pas:873-910), so a doom-gaze unit gains the strength-3 magic ranged attack as well. Ranged mode at 100% To Hit fires that attack and the gaze does not, for 3.0 — against the 5.0 the CoM 1 member of this pair reports for the same unit, whose single branch spends itself on the gaze and creates nothing. Without Focus Magic there is no ranged attack, the exchange falls back to melee and the bare gaze deals 2.0. The gaze half alone is focusMagicDoomGazeBoostCoM2.',
    version: V_COM2,
    a: { hitChance:70, hp:10,
      abilities: { focusMagic: true, doomGaze: 2 } },
    b: { def:0, res:50, hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.doomGaze':
        'Keep, and the absence is the rule under test: CoM2 runs Focus Magic\'s gaze clause `if U.doomgaze > 0 then Inc(U.doomgaze, 3)` and its ranged branch ($0059A63B, Units.RecalculateUnits.pas) as independent tests, so carrying a doom gaze costs the unit nothing - it still takes the created strength-3 magic ranged attack. The raised gaze itself cannot appear in this number, because the gaze phase runs only in melee (combat.js) and the fixture measures a ranged exchange; that invisibility is exactly what makes the 3.0 a statement about the branch. CoM 1 is the contrast - its gaze arm takes the +3 and skips the creation - and focusMagicDoomGazeCoM is that engine on the same unit.',
    },
  },
  focusMagicDoomGazeRangedBranchCoM2: {
    desc: 'The other half of the same independence: a doom-gaze-only CoM2 unit still gets Focus Magic\'s created strength-3 magic ranged attack ($0059A790), so the +3 gaze clause does not consume it. Ranged mode at 100% hit → 3.0; without Focus Magic the unit has no ranged attack, the exchange falls back to melee and only the bare gaze lands, for 2.0.',
    version: V_COM2,
    a: { hitChance:70, hp:10,
      abilities: { focusMagic: true, doomGaze: 2 } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  // Arm 1 of CoM 1's three-way branch tests the **unit type's** ranged type for
  // `>= RAT_MAGIC_FIRST and <> RAT_THROWN` (com1:0x8F825, com1:0x8F829, both signed), so it admits
  // 101-105 — the two breaths and all three gazes — beside magical ranged, and it makes no
  // strength test. The four presets below hold that reach and the two shapes of arm 3.
  focusMagicStoningGazeCoM: {
    desc: 'Focus Magic (CoM 1): arm 1 admits a gaze template, so a stoning gaze of 2 becomes 5 exact damage. The gaze rides the DOS shared slot, which is the value the +3 lands on (com1:0x8F82D). Removing Focus Magic leaves 2, and so does treating the gaze as arm 3\'s fallback — retyping the slot to a magical ranged attack leaves the gaze itself at 2. Melee mode: gazes do not fire in the ranged sequence. Resistance 50 puts the petrify roll out of reach, so the gaze strength is all that is measured.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'gaze_stoning', rtb:2, hp:10, abilities: { focusMagic: true } },
    b: { def:0, res:50, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  focusMagicBreathIgnoresLiveStrengthCoM: {
    desc: 'Focus Magic (CoM 1): arm 1 makes no strength test at all (com1:0x8F825 straight to the +3 at com1:0x8F82D), so a fire-breath template standing at strength 0 still takes it. Melee 1 at 100% plus the breath raised 0 → 3 deals 4.0; a fabricated `strength > 0` gate on the arm leaves the breath at 0 for 1.0, which is also what removing Focus Magic gives.',
    version: V_COM,
    a: { atk:1, toHitMod:70, rtbType:'fire', rtb:0, hp:10,
      abilities: { focusMagic: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  focusMagicConvertsZeroThrownCoM: {
    desc: 'Focus Magic through the CoM 1 player cast: F326 admits this controller-zero target with an empty permanent/item/battle union, writes UE_FOCUS_MAGIC 0x0800 to the battle enchantment layer, and the bounded constructor-before-battlefield continuation reaches the existing consumer. A Thrown template is excluded from arm 1 by `base_rt <> RAT_THROWN` (com1:0x8F829) and from arm 2 by `> RAT_THROWN` (com1:0x8F839), so it falls to arm 3 whatever its strength — retyped to shot type 34 and floored at 3 (com1:0x8F840, com1:0x8F84C). Ranged mode at 100% To Hit → 3.0. Gating the conversion on positive Thrown strength leaves the unit with no ranged attack for 0.0, which is also what removing Focus Magic gives. Existing-carrier refusals and the Haste/Focus/Bless request ruling are structural checks because neither has a distinct published numeric result.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'thrown', rtb:0, hp:10, abilities: { focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  focusMagicFloorsTypelessSlotCoM: {
    desc: 'Focus Magic (CoM 1): arm 3 floors rather than assigns — `if (bu->ranged < 3) bu->ranged = 3` (com1:0x8F845, com1:0x8F84C) — so a typeless slot already carrying 4 keeps 4 after the retype to shot type 34. Ranged mode at 100% To Hit → 4.0; assigning 3 instead cuts it to 3.0, and removing Focus Magic leaves the slot typeless with no ranged attack, for 0.0.',
    version: V_COM,
    a: { toHitMod: 70, rtbType:'none', rtb:4, hp:10, abilities: { focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },

  // --- Blazing Eyes ---
  blazingEyesChaosCreatureGetsDoomGazeCoM2: {
    desc: 'Blazing Eyes (CoM2): Chaos creature gains Doom Gaze 3 → 3 exact damage',
    version: V_COM2,
    blazingEyes: 1,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blazingEyesChaosCreatureUpgradesDoomGazeCoM2: {
    desc: 'Blazing Eyes (CoM2): Chaos creature with Doom Gaze 4 gets +1 instead of replacing it, so it deals 5 exact damage',
    version: V_COM2,
    blazingEyes: 1,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { doomGaze: 4 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  blazingEyesChaosChannelsEligibleCoM2: {
    desc: 'Blazing Eyes (CoM2): a normal unit transformed to fantastic_chaos by Chaos Channels qualifies and gains Doom Gaze 3',
    version: V_COM2,
    blazingEyes: 1,
    a: { hp:10, abilities: { ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  blazingEyesReachesChaosChannelsUndeadCoM2: {
    desc: 'Blazing Eyes (CoM2) still reaches a Chaos-Channelled unit that a later Undead conversion re-tagged Death. The block at $005A1E16 gates on `IsChaosUnit(i)`, which is `(race = RCChaos) or (ChaosChannel(u) and EncUndead)` at $00594FE4, so the second arm recovers the Chaos realm the Chaos Channels armor arm wrote and the Undead normalization ($0059FBD0) overwrote. The conjured Doom Gaze 3 is the card\'s only attack, for 3 exact damage -> 3.000. Reading the scalar realm alone sees Death, conjures no gaze, and gives 0.000; `IsChaosUnit` tests no Fantastic flag either.',
    version: V_COM2,
    blazingEyes: 1,
    a: { hp:10, abilities: { ccDefense: true, undead: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.undead':
        'Keep, and the absence is the rule under test: the claim is that the Undead conversion does not cost this unit the Doom Gaze, so ablating Undead has to leave the same 3.000 - it removes the very overwrite the recovery arm exists to undo. Both other features are live at delta 3: without a.ability.ccDefense there is no Chaos realm to recover, and without combat.blazingEyes there is no block.',
    },
  },
  blazingEyesLandsAfterFocusMagicCoM2: {
    desc: 'Blazing Eyes is a region-c block at $005A1E16, later than Focus Magic\'s doom-gaze clause `if U.doomgaze > 0` at $0059A66D, so a Doom Gaze this block conjures is not one Focus Magic can find: the Chaos creature ends at Doom Gaze 3 and deals 3 exact damage. Melee mode, so Focus Magic\'s separately created magic ranged attack does not fire. Removing Blazing Eyes leaves no gaze and 0; removing Focus Magic leaves the same 3, which is the point. Folding the grant into the base seed would let Focus Magic see it, and the unit would deal 6.',
    version: V_COM2,
    blazingEyes: 1,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { focusMagic: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.focusMagic':
        'Keep, and the absence is the rule under test: Focus Magic\'s doom-gaze clause is `if U.doomgaze > 0 then Inc(U.doomgaze, 3)` ($0059A63B), and Blazing Eyes conjures the field later in the same recalculation, a zero gaze becoming 3 ($005A1E16), so at Focus Magic\'s position there is no gaze to find and the unit ends at 3. Focus Magic\'s other product, the created strength-3 magic ranged attack, cannot fire either: this is melee mode and the ranged phase does not run. combat.blazingEyes and a.unitType=fantastic_chaos are the live halves - the grant needs both, a nonzero holder count and `IsChaosUnit(i)` ($005A1E16).',
    },
  },
  chaosEmbraceLandsAfterFocusMagicWarlord: {
    desc: 'The Warlord arm of the same order: Chaos Embrace is Blazing Eyes renamed, writes the same $005A1E16 block, and still lands after Focus Magic ($0059A66D), so the conjured Doom Gaze 3 deals 3 exact damage rather than the 6 a base-seeded grant would have reached.',
    version: V_WARLORD,
    blazingEyes: 1,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { focusMagic: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.focusMagic':
        'Keep, and the absence is the rule under test: Chaos Embrace is the Warlord name for the same global - `spells.ini` [227] keeps `EnchantmentID=32` - and both builds state it as the one globals-frame count `blazingEyes`, so the conjuring at $005A1E16 again lands after Focus Magic\'s `if U.doomgaze > 0` clause ($0059A63B) and finds no gaze to raise; the unit ends at 3. Melee mode, so the created strength-3 magic ranged attack does not fire either. combat.blazingEyes and a.unitType=fantastic_chaos are the live halves, on the same two-term gate.',
    },
  },
  blazingEyesNonChaosNoUpgradeCoM2: {
    desc: 'Blazing Eyes (CoM2): non-Chaos creature with Doom Gaze 4 does not get the +1 bonus, so it stays at 4 damage',
    version: V_COM2,
    blazingEyes: 1,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { doomGaze: 4 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'combat.blazingEyes':
        'Keep, and the absence is the rule under test: the grant carries a nonzero holder count and `IsChaosUnit(i)` ($005A1E16), so a Nature creature never reaches the gaze write and the gaze stays at the 4 the card gave it. blazingEyesChaosCreatureUpgradesDoomGazeCoM2 differs only in a.unitType and pins 5.000 against this 4.000. Note the unit-type field cannot be measured live here either: ablation rewrites it to \'normal\' (tools/preset_vacuity_sweep.js), which is equally outside the Chaos gate. a.ability.doomGaze is the live half - it is the only damage on the card.',
    },
  },

  // The block runs once per wizard holding the global, with no owner test
  // (`Units.RecalculateUnits.pas:1890-1898`), so the globals-frame count states the holders and
  // the grant reaches both cards.
  blazingEyesTwoHoldersConjureFourCoM2: {
    desc: 'Blazing Eyes (CoM2) held by two wizards: the $005A1E16 block runs once per holder in wizard order, `if U.doomgaze = 0 then Inc(U.doomgaze, 3) else Inc(U.doomgaze, 1)`, so a Chaos creature with no Doom Gaze ends at 3 + 1 = 4 and deals 4 exact damage. One holder gives 3 (blazingEyesChaosCreatureGetsDoomGazeCoM2). Caster.exe agrees (enumerated) once `GD.Maxwizards`, the highest player the holder loop visits, is written into the oracle\'s machine as the port states it; tools/caster_attack_compare.js does not state it, and without it the game counts player 0 alone.',
    version: V_COM2,
    blazingEyes: 2,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  chaosEmbraceThreeHoldersRaiseDoomGazeWarlord: {
    desc: 'Chaos Embrace (Warlord, the same global slot) held by three wizards on a Chaos creature that already has Doom Gaze 4: each copy takes the `Inc(U.doomgaze, 1)` arm, so the gaze ends at 4 + 3 = 7 and deals 7 exact damage.',
    version: V_WARLORD,
    blazingEyes: 3,
    a: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' }, abilities: { doomGaze: 4 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
  },
  blazingEyesReachesDefenderCoM2: {
    desc: 'Blazing Eyes (CoM2) reaches the defending card as well: the block tests `IsChaosUnit(i)` and no owner, so one holder conjures Doom Gaze 3 on a Chaos defender whose card states no attack of its own, and its gaze deals 3 exact damage to the attacker.',
    version: V_COM2,
    blazingEyes: 1,
    a: { hp:10 },
    b: { hp:10, identity: { baseFantastic: true, baseRace: 'Chaos' } },
    expected: { dmgToA: 3.000, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },

  // --- Inner Power ---
  innerPowerFireImmunityMeleeCoM2: {
    desc: 'Inner Power (CoM2): Fire Immunity unit gets +3 melee, so atk 1 becomes 4 → 4 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { innerPower: true, fireImmunity: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  innerPowerLightningResistRangedCoM2: {
    desc: 'Inner Power (CoM2): Lightning Resist unit gets +3 to magical ranged, so magic 2 becomes 5 → 5 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'magic' } }, hitChance:70, hp:10, abilities: { innerPower: true, lightningResist: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  innerPowerDefenseCoM2: {
    desc: 'Inner Power (CoM2): eligible defender gets +2 defense, so 5 atk 100% hit vs def 2 at 30% block → 4.4 dmg',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, hp:10, abilities: { innerPower: true, fireImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.400, sdDmgToB: 0.648 },
  },
  innerPowerResistanceCoM2: {
    desc: 'Inner Power (CoM2): eligible defender gets +2 resistance, so Death Gaze vs res 5 becomes res 7 → 3 dmg',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { innerPower: true, lightningResist: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 4.583 },
  },
  innerPowerNoTraitNoBonusCoM2: {
    desc: 'Inner Power (CoM2): unit without Fire Immunity or Lightning Resist gets no bonus, so atk 1 stays 1 → 1 dmg',
    version: V_COM2,
    a: { atk:1, hitChance:70, hp:10, abilities: { innerPower: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Inner Power grants nothing to a unit carrying neither Fire Immunity nor Lightning Resist, so the only feature the fixture adds cannot move the number. The discriminator is the *absence* of those two flags, and candidates() enumerates only what a preset configures (`candidates` in tools/preset_vacuity_sweep.js).',
      'a.ability.innerPower':
        'Keep, and the absence is the rule under test: Inner Power\'s block is gated on `(U.Fireimmunity or U.lightningresist)` on the calculated record ($005A1957, Units.RecalculateUnits.pas). With neither flag set the block never runs, so its +3 melee is not written and atk 1 stays 1. innerPowerFireImmunityMeleeCoM2 is this card with `fireImmunity` added to the same ability map and pins 4.000 against this 1.000.',
    },
  },
  innerPowerBreathNotThrownCoM2: {
    desc: 'Exclusion the engine makes: the block\'s three secondary writes are `U.ranged`, `U.firebreath` and `U.lightningbreath`, each on its own `> 0` test, and its decode note says in as many words that it does not alter Thrown (Units.RecalculateUnits.pas:1877-1884). Fire Breath 5 → 8 while Thrown 3 stays 3, so 3 + 8 = 11.000 at 100% hit vs def 0. A grant reaching every channel would give 6 + 8 = 14.000.',
    version: V_COM2,
    a: { atk:0, modernAttacks: { thrown: { strength: 3, type: 'thrown' },
      fireBreath: { strength: 5, type: 'fire' } },
    hitChance:70, hp:10,
    abilities: { innerPower: true, fireImmunity: true } },
    b: { def:0, hp:30 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 11.000, sdDmgToB: 0.000 },
  },
  innerPowerDoomGazeUnchangedCoM2: {
    desc: 'Exclusion the engine makes: `U.doomgaze` is an independent record field named by no line of the Inner Power block (Units.RecalculateUnits.pas:1866-1885). Doom Gaze 5 still deals 5.000; a write to it would give 8.000.',
    version: V_COM2,
    a: { atk:0, hp:10, abilities: { innerPower: true, fireImmunity: true, doomGaze: 5 } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.innerPower':
        'Keep, and the absence is the rule under test: Inner Power\'s block writes melee, Defense, Resistance, ranged, Fire Breath and Lightning Breath ($005A1957, Units.RecalculateUnits.pas) - no gaze among them - so the gaze stays at 5. The card is built so nothing else the block writes can surface: base melee is 0, so the melee gate `B.attack > 0` refuses the +3; and B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js), so A\'s Defense and Resistance are never scored against. This is melee mode, so the gaze does fire. a.ability.doomGaze is the live half.',
    },
  },

  // --- Orihalcon ---
  orihalconMagicRangedBonusCoM2: {
    desc: 'Orihalcon (CoM2): magical ranged gets +2 strength, so magic 2 becomes 4 → 4 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'magic' } }, hitChance:70, hp:10, armor:'orihalcon' },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  orihalconResBonusCoM2: {
    desc: 'Orihalcon (CoM2): +1 resistance, so res 5 becomes 6 → death gaze 40% kill chance → 4 expected damage',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, armor:'orihalcon' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 4.899 },
  },
  orihalconNoMissileBonusCoM2: {
    desc: 'Orihalcon (CoM2): non-magical missile ranged gets no +2 attack bonus, so missile 2 stays 2 → 2 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, armor:'orihalcon' },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Orihalcon\'s +2 does not reach a non-magical shot, so the only feature the fixture adds cannot move the number. The discriminator is the type inside a.modernAttacks.ranged, which candidates() does not enumerate - it reaches the ability maps, the seven UNIT_FIELD_DEFAULTS fields, the identity fields and the top-level combat fields (`candidates` in tools/preset_vacuity_sweep.js).',
      'a.armor=orihalcon':
        'Keep, and the absence is the rule under test: Orihalcon\'s strength write is gated on `Ismagicalranged(U.rangedtype)` ($005A0E4B, Units.RecalculateUnits.pas), and a missile is not a magical ranged type. Its other write, +1 Resistance, cannot show on this card: B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js) and no phase rolls against A\'s Resistance. orihalconMagicRangedBonusCoM2 differs only in the ranged type and pins 4.000 against this 2.000.',
    },
  },
  orihalconFocusMagicConvertedCoM2: {
    desc: 'Orihalcon (CoM2): Focus Magic preserves missile strength 2 while converting it to magic, then Orihalcon adds +2 → 4 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, armor:'orihalcon', abilities: { focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },

  orihalconResistanceCoM1: {
    desc: 'Orihalcon (CoM 1): the card states that `City_Best_Weapon` granted the unit Orihalcon beside its Magic weapons, which `Create_Unit` stores as UE_ORIHALCON (com1:0x97DEE..0x97DF2); `BU_Apply_Specials` then adds +1 resistance (com1:0x8F853, 0x8F85E). Resistance 6 against the Death Gaze: 4.179, where resistance 5 without Orihalcon takes 5.149. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own attack, enumerated).',
    version: V_COM,
    a: { rtbType:'gaze_death', rtb:1, hp:10, dosSpecial: { magnitude: 0, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    b: { res:5, hp:10, weapon:'magic', armor:'orihalcon' },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.179, sdDmgToB: 4.765, regDmgToB: 4.299, sdRegDmgToB: 4.920 },
  },
  orihalconMagicRangedCoM1: {
    desc: 'Orihalcon (CoM 1): a magical ranged attack, `ranged_type` 30..99 signed, gets +2 strength (com1:0x8F866..0x8F879), so Fireball 2 becomes 4 at 100% against Defense 0 → 4.000; without Orihalcon, 2.000. Expectations from `tools/attack_compare.js`.',
    version: V_COM,
    a: { figs:1, atk:0, hp:10, rtbType:'magic_c', rtb:2, toHitMod:70, weapon:'magic', armor:'orihalcon' },
    b: { atk:0, def:0, hp:20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  orihalconRefusedNormalWeaponCoM1: {
    desc: 'Orihalcon (CoM 1) is refused on a unit with Normal weapons: `City_Best_Weapon` sets its Orihalcon byte only inside the loop that also gives a weapon quality (com1:0xED2DF, 0xED376), so no unit has Orihalcon without one (CLAUDE.md, *Rulings*). The card is orihalconMagicRangedCoM1 at Weapon Normal, and its Fireball stays 2 → 2.000, where Orihalcon would give 4.000. Expectations from `tools/attack_compare.js`.',
    version: V_COM,
    a: { figs:1, atk:0, hp:10, rtbType:'magic_c', rtb:2, toHitMod:70, armor:'orihalcon' },
    b: { atk:0, def:0, hp:20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.armor=orihalcon':
        'Keep, and the absence is the rule under test: the mark is refused on a unit with no weapon quality, so it moves nothing. `BU_Apply_Specials` tests only the enchantment bit (com1:0x8F853), so stating the bit regardless would give 4.000, which orihalconMagicRangedCoM1 pins with Magic weapons.',
    },
  },
  orihalconRefusedFantasticCoM1: {
    desc: 'Orihalcon (CoM 1) is refused on a Fantastic unit: the game creates such a unit with no weapon quality (CLAUDE.md, *Rulings*), since only city production passes `Create_Unit` a city (com1:0xBC908) and no city lists a row of a realm race (com1:0x423FA..0x42412), so the card’s Adamantium and Orihalcon both go. The Chaos Fireball stays 2 → 2.000, where Orihalcon would give 4.000. Expectations from `tools/attack_compare.js`.',
    version: V_COM,
    a: { figs:1, atk:0, hp:10, rtbType:'magic_c', rtb:2, toHitMod:70, weapon:'adamantium', armor:'orihalcon', identity: { baseRace:'Chaos', baseFantastic:true } },
    b: { atk:0, def:0, hp:20 },
    rangedCheck: true, rangedDist: 2,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.armor=orihalcon':
        'Keep, and the absence is the rule under test: a Fantastic-type unit has no weapon quality, so the Orihalcon mark is refused and moves nothing. The Fantastic identity is the live half: without it the same card has Adamantium and Orihalcon, and its Fireball deals 4.000.',
      'a.weapon=adamantium':
        'Keep: a Fantastic-type unit has no weapon quality whatever the card states, and the DOS material body does not reach a magical ranged attack in any case.',
    },
  },
  orihalconWerewolvesClearedCoM1: {
    desc: 'Werewolves (CoM 1) lose Orihalcon: the card states High Men Spearmen with Magic weapons and Orihalcon, made Werewolves by Lycanthropy (CLAUDE.md, *Rulings*), whose CoM 1 stores clear five enchantments, Orihalcon among them, and the weapon quality (com1:0xADA71, 0xADA77). Resistance stays 4 against the Stoning Gaze: 18.094, as without Orihalcon; kept, it would be 15.098. Expectations from `tools/attack_compare.js`.',
    version: V_COM,
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, dosSpecial: { magnitude: 0, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    bUnitName: 'Werewolves',
    b: { weapon:'magic', armor:'orihalcon' },
    expected: { dmgToA: 6.549, sdDmgToA: 3.069, dmgToB: 18.094, sdDmgToB: 5.998, regDmgToA: 7.201, sdRegDmgToA: 4.069, regDmgToB: 0.103, sdRegDmgToB: 0.304, irrDmgToB: 17.996, sdIrrDmgToB: 6.000 },
    vacuity: {
      'b.armor=orihalcon':
        'Keep, and the absence is the rule under test: Lycanthropy clears the bit (com1:0xADA71), so the mark moves nothing. Kept through the conversion it would raise resistance to 5, for 15.098; orihalconZombiesKeptCoM1 is the in-place conversion that keeps it.',
    },
  },
  orihalconZombiesKeptCoM1: {
    desc: 'Zombies (CoM 1) keep Orihalcon: the card states High Men Spearmen with Magic weapons and Orihalcon, made Zombies by Zombie Mastery (CLAUDE.md, *Rulings*), whose stores leave the enchantments and weapon quality (com1:0x9C45B..0x9C49C). Resistance 3 + 1 against the Stoning Gaze: 10.944, where without Orihalcon 12.732. Expectations from `tools/attack_compare.js`.',
    version: V_COM,
    a: { rtbType:'gaze_stoning', rtb:1, hp:10, dosSpecial: { magnitude: 0, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: false, holyBonus: false, resistanceToAll: false } } },
    bUnitName: 'Zombies',
    b: { weapon:'magic', armor:'orihalcon' },
    expected: { dmgToA: 4.736, sdDmgToA: 2.704, dmgToB: 10.944, sdDmgToB: 3.603, regDmgToA: 0.000, sdRegDmgToA: 0.000, undDmgToA: 4.801, sdUndDmgToA: 2.856, regDmgToB: 0.154, sdRegDmgToB: 0.361, irrDmgToB: 10.797, sdIrrDmgToB: 3.600 },
  },

  // --- Reinforce Magic ---
  reinforceMagicResistanceCoM2: {
    desc: 'Reinforce Magic (CoM2): all units gain +2 resistance, so Death Gaze vs res 5 becomes res 7 → 3 dmg',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { reinforceMagic: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 4.583 },
  },
  reinforceMagicMagicRangedCoM2: {
    desc: 'Reinforce Magic (CoM2): magical ranged gets +2 strength, so magic 2 becomes 4 → 4 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'magic' } }, hitChance:70, hp:10, abilities: { reinforceMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  reinforceMagicMissileNoBonusCoM2: {
    desc: 'Reinforce Magic (CoM2): non-magical missile ranged gets no +2 attack bonus, so missile 2 stays 2 → 2 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, abilities: { reinforceMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that Reinforce Magic\'s +2 does not reach a non-magical shot, so the only feature the fixture adds cannot move the number. The discriminator is the type inside a.modernAttacks.ranged, which candidates() does not enumerate (`candidates` in tools/preset_vacuity_sweep.js).',
      'a.ability.reinforceMagic':
        'Keep, and the absence is the rule under test: Reinforce Magic\'s strength write is gated on `Ismagicalranged(U.rangedtype)` ($005A1F12, Units.RecalculateUnits.pas), and a missile is not a magical ranged type. Its unconditional +2 Resistance cannot show on this card: B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js) and no phase rolls against A\'s Resistance. reinforceMagicMagicRangedCoM2 differs only in the ranged type and pins 4.000 against this 2.000.',
    },
  },
  reinforceMagicFocusConvertedCoM2: {
    desc: 'Reinforce Magic (CoM2): Focus Magic preserves missile strength 2 while converting it to magic, then Reinforce Magic adds +2 → 4 dmg',
    version: V_COM2,
    a: { modernAttacks: { ranged: { strength:2, type:'missile' } }, hitChance:70, hp:10, abilities: { reinforceMagic: true, focusMagic: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },

  // --- Survival Instinct ---
  survivalInstinctFantasticBonusCoM2: {
    desc: 'Survival Instinct (CoM2): fantastic creature gets +10% To Hit, so atk 1 at base 30% becomes 40% → 0.4 dmg',
    version: V_COM2,
    a: { atk:1, hp:10, identity: { baseFantastic: true, baseRace: 'Nature' }, abilities: { survivalInstinct: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  survivalInstinctTransformedEligibleCoM2: {
    desc: 'Survival Instinct (CoM2): a normal unit transformed by Chaos Channels counts as fantastic_chaos and gains the +10% To Hit bonus → 0.4 dmg',
    version: V_COM2,
    a: { atk:1, hp:10, abilities: { survivalInstinct: true, ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  survivalInstinctSpiritLinkAssertsFantasticWarlord: {
    desc: 'Survival Instinct (Warlord) on a Spirit-Linked normal unit: the block tests the calculated record, `if U.Fantastic` at $005A1664 (Units.RecalculateUnits.pas), and Spirit Link asserts Fantastic in region b at UnitCalcPre.CAS!NOSPIRITLINK!-11 "SETSTAT(U,AFantastic,0,1);", so the +10% To Hit applies where it stands — atk 1 at base 30% becomes 40% → 0.4 dmg, against the 0.3 the same unit deals without Spirit Link. Reading the record the recalculation leaves instead answered for the region-d clearing write at UnitCalc.CAS!NOTICEAGE!+3 "IF GETENCHANTMENTFLAG(U,EncSpiritLink,1) THEN { SETSTAT(U,AFantastic,0,0); }", which is past this block, and gave 0.3.',
    version: V_WARLORD,
    a: { atk:1, hp:10, abilities: { survivalInstinct: true, spiritLink: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },

  // --- Guardian ---
  guardianToHitCoM: {
    desc: "The Guardian retort (CoM 1) works only for the defender of a city: BU_Apply_Battlefield_Effects adds 1 To Hit, 1 Resistance and 1 To Block when `g_9284`'s low byte is 1 and the unit's controller is the combat defender (com1:0x9057C..0x905B0; Reference docs/DOS reconstructed/F449.5b.com1-battlefield.evidence.md). Intact walls state the city, and the Overland defender control makes A's side its defender; both units stand outside. A's melee 1 at 30% + 10% to hit against Defense 0 deals 0.400. The attack instrument (tools/attack_compare.js) agrees (enumerated). With no city, or with A's side the strategic attacker, the retort writes nothing and the card deals 0.300.",
    version: V_COM,
    strategicDefender: 'a', cityWalls: 'intact',
    a: { atk:1, hp:10, abilities: { guardian: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0.400, sdDmgToB: 0.490 },
  },
  guardianToDefendCoM2: {
    desc: 'Guardian (CoM2) works only for the strategic defender of a city: `RecalculateUnits` adds 10 To Hit, 10 To Defend and 1 Resistance when the unit\'s owner is the defender player (`global_0070A22C`), the settlement state (`global_00709F14`) is positive and that wizard has the retort ($005A4938..$005A4ACF, Units.RecalculateUnits.pas). Intact walls state the city, B\'s side defends it, and both units stand outside. 5 hits at 100% against Defense 1 at 30% + 10% To Block: 4.600. Derived from the code; not compared with the game, whose oracle cannot state a city. guardianNeedsCityCoM2 is the same retort without a city.',
    version: V_COM2,
    cityWalls: 'intact',
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:1, toBlkMod:0, hp:10, abilities: { guardian: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.600, sdDmgToB: 0.490 },
  },
  guardianNeedsCityCoM2: {
    desc: 'Guardian (CoM2) writes nothing without a city: its block needs the settlement state (`global_00709F14`) positive ($005A4938..$005A4ACF, Units.RecalculateUnits.pas), and no city is stated. Death Gaze against Resistance 5 kills B\'s one 10-HP figure half the time: 5.000. With the retort\'s +1 Resistance it would be 4.000. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated).',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { res:5, hp:10, abilities: { guardian: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 5.000 },
    vacuity: {
      'b.ability.guardian':
        'Keep, and the absence is the rule under test: without a city the retort\'s block is closed, so ablating it leaves the same 5.000. guardianToDefendCoM2 is the city card.',
    },
  },

  // --- Tactician ---
  tacticianNormalDefenseCoM: {
    desc: "The Tactician retort (CoM 1) adds 1 Defense to every unit its wizard controls, city or not, and more to a hero (com1:0x90AA0..0x90AD4). B's Defense 0 becomes 1: 5 melee hits at 100% to hit against one die blocking about 30% of the time deal 4.700. The attack instrument (tools/attack_compare.js) agrees (enumerated). Without the retort the card deals 5.000.",
    version: V_COM,
    a: { atk:5, toHitMod:70, hp:10 },
    b: { def:0, hp:10, abilities: { tactician: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.700, sdDmgToB: 0.458 },
  },
  tacticianHeroAttackCoM2: {
    desc: 'Tactician (CoM2): hero gets +2 melee attack. atk 1 becomes 3 → 3 dmg',
    version: V_COM2,
    a: { identity: { isHero: true }, atk:1, hitChance:70, hp:10, abilities: { tactician: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  tacticianHeroCcDefenseCoM2: {
    desc: 'Tactician (CoM2): the branch is `if U.ishero` (Units.RecalculateUnits.pas:2417) — a hero test, not a unit-type test. Chaos Channels turns the hero into a fantastic Chaos creature and leaves the hero flag untouched, so the hero package still applies: atk 1 becomes 3 → 3 dmg. Spelling the hero question through the live unit-type token would select the non-hero +1 defense arm, for 1 dmg.',
    version: V_COM2,
    a: { identity: { isHero: true }, atk:1, hitChance:70, hp:10, abilities: { tactician: true, ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.ccDefense':
        'Keep, and the absence is the rule under test: the claim is that a Chaos Channels conversion must not change which Tactician arm runs, so the spell is expected to move nothing. The Tactician block branches on `U.ishero` ($005A6135, Units.RecalculateUnits.pas), and Chaos Channels writes +3 Defense, which nothing scores against because B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js), and the race and Fantastic flag - not the hero flag. So the hero arm\'s +2 melee runs either way and atk 1 ends at 3. a.ability.tactician and a.identity.isHero=true are the live halves: without the retort nothing writes the +2, and the non-hero arm writes Defense alone, leaving 1.',
    },
  },
  tacticianHeroCcDefenseCoM: {
    desc: 'Tactician (CoM 1): the hero arm is guarded on `_UNITS[].Hero_Slot >= 0` (com1:0x90AB4), the permanent record\'s hero slot, so a Chaos-Channelled hero keeps it: atk 1 becomes 3 → 3 dmg, against 1 dmg if the gate read the live unit-type token.',
    version: V_COM,
    a: { identity: { isHero: true }, atk:1, toHitMod:70, hp:10, abilities: { tactician: true, ccDefense: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.ccDefense':
        'Keep, and the absence is the rule under test: the CoM 1 arm takes the same hero branch test the CoM2 member of this pair does. Chaos Channels cannot reach the hero flag: it writes +3 Defense, unscored here because B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js), and the race and Fantastic flag. So the hero arm\'s +2 melee runs and atk 1 ends at 3; the arm\'s ranged half writes nothing because A\'s shared slot carries no type and no gaze. a.ability.tactician and a.identity.isHero=true are the live halves - the non-hero arm writes Defense alone, leaving 1.',
    },
  },
  tacticianHeroCcDefenseWarpAttackWarlord: {
    desc: 'Tactician (Warlord): the hero grant and the region-`b` clawback net to the same +1 defense a non-hero gets, so the branch choice shows only once something between the two regions rescales the value. Warp Attack is that: melee 6 −2 at `b`, halved to 2 at `c`, +2 back after the Warp → 4 dmg. The non-hero arm, which the live token would select, halves 6 to 3 and writes defense only, for 3 dmg.',
    version: V_WARLORD,
    a: { identity: { isHero: true }, atk:6, hitChance:70, hp:10, abilities: { tactician: true, ccDefense: true, warpAttack: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.ccDefense':
        'Keep, and the absence is the rule under test: the branch test is again `U.ishero` ($005A6135, Units.RecalculateUnits.pas), and Chaos Channels does not write it - it writes +3 Defense, unscored here because B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js), and the race and Fantastic flag. What makes the branch visible on this card is the rescaling between the hero path\'s two halves: the early script hook\'s Tactician clawback (`UnitCalcPre.CAS!NOTTACTICIANHERO!`) takes 2 first, Warp Attack halves in the compiled magic calculation, and the compiled hero grant\'s +2 melee ($005A6135) comes after it. That is unchanged by the conversion, so 6 stays 4. a.ability.tactician, a.ability.warpAttack and a.identity.isHero=true are the live halves; the non-hero arm writes Defense alone and halves 6 to 3.',
    },
  },
  tacticianHeroRangedCoM2: {
    desc: 'Tactician (CoM2): hero gets +2 to ranged attack strength. missile 1 becomes 3 → 3 dmg',
    version: V_COM2,
    a: { identity: { isHero: true }, modernAttacks: { ranged: { strength:1, type:'missile' } }, hitChance:70, hp:10, abilities: { tactician: true } },
    b: { hp:10 },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  tacticianHeroThrownUnchangedCoM2: {
    desc: 'Tactician (CoM2) writes only conventional ranged: a hero\'s Thrown 1 stays 1 instead of receiving +2.',
    version: V_COM2,
    a: { identity: { isHero: true }, atk:0, modernAttacks: { thrown: { strength:1, type:'thrown' } }, hitChance:70, hp:10,
      abilities: { tactician: true } },
    b: { hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Inert by construction: the claim is that the hero package\'s +2 does not reach a Thrown channel, so neither feature the fixture adds can move the number. The discriminator is the thrown entry in a.modernAttacks, which candidates() does not enumerate (`candidates` in tools/preset_vacuity_sweep.js).',
      'a.ability.tactician':
        'Keep, and the absence is the rule under test: the hero arm\'s secondary write is `if U.ranged > 0 then Inc(U.ranged, 2)` ($005A6135, Units.RecalculateUnits.pas), and a thrown attack is `U.thrown`, not `U.ranged`, so Thrown 1 stays 1. The arm\'s other writes cannot show either: the melee +2 is refused by `B.attack > 0` with base melee 0, and A\'s Defense and Resistance are never scored against because B carries no attack (`atk` defaults to 0, UNIT_DEFAULTS, fields.js).',
      'a.identity.isHero=true':
        'Keep, and the absence is the rule under test: the hero flag is what selects the arm whose exclusion is being measured (`U.ishero`, $005A6135), so it has to stand on the card for the +2 to be attempted at all - but ablating it only substitutes the non-hero arm, whose single write is +1 Defense, and nothing scores against A\'s Defense here. Either arm leaves Thrown at 1.',
    },
  },
  tacticianHeroDefenseCoM2: {
    desc: 'Tactician (CoM2): hero gets +2 defense. 5 hits vs 2 shields at 100% block → 3 dmg',
    version: V_COM2,
    a: { atk:5, hitChance:70, hp:10 },
    b: { identity: { isHero: true }, def:0, toBlkMod:70, hp:10, abilities: { tactician: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 0.000 },
  },
  tacticianHeroResistanceCoM2: {
    desc: 'Tactician (CoM2): hero gets +2 resistance, so Death Gaze vs res 5 becomes res 7 → 3 dmg',
    version: V_COM2,
    a: { hp:10, abilities: { deathGaze: 0 } },
    b: { identity: { isHero: true }, res:5, hp:10, abilities: { tactician: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.000, sdDmgToB: 4.583 },
  },
  tacticianHeroDefenseWarlord: {
    desc: 'Tactician (Warlord): hero gets only +1 defense (not +2). 5 hits vs 1 shield at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { identity: { isHero: true }, def:0, toBlkMod:70, hp:10, abilities: { tactician: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.identity.isHero=true':
        'Keep, and the absence is the rule under test: Warlord reaches its flat +1 by subtracting from the compiled hero grant rather than replacing it, so the hero path is the compiled +2 Defense ($005A6135) with the early script hook\'s -1 (`UnitCalcPre.CAS!NOTTACTICIANHERO!`), while the non-hero path is the single compiled +1. The two nets agree, which is what this version\'s Tactician tooltip states in as many words (enchantments.js), so hero-ness cannot move the number here. What the 4.000 does pin is that net: drop the clawback and the hero stands at Defense 2, blocking 2 of the 5 hits for 3.000. tacticianHeroDefenseCoM2 is this card with only `version` changed and pins exactly that 3.000, where the hero grant stands unreduced. b.ability.tactician is the live half.',
    },
  },
  tacticianTeleportingFirstStrikeWarlord: {
    desc: 'Tactician (Warlord): teleporting unit gains First Strike — kills B before B can counter',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { tactician: true, teleporting: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  tacticianNonCorporealNegateFirstStrikeWarlord: {
    desc: 'Tactician (Warlord): non-corporeal unit gains Negate First Strike — B survives to retaliate (dmgToA=5)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, hitChance:70, hp:9, toBlkMod:70, abilities: { tactician: true, nonCorporeal: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 9.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test: the melee exchange takes the First Strike path only when the defender lacks Negate First Strike, so a negated First Strike and an absent one make that term false the same way and ablating A\'s flag cannot move anything - that equivalence is the claim. The 5.000 to A is what witnesses it: A\'s 10 at 100% takes B\'s whole 9-point pool, so on the First Strike path B is gone before the counter and dmgToA is 0. Both of B\'s features are live halves: the Tactician block (UnitCalc.CAS!TACTICIANEFFECT!) does not run without the retort and reaches `ANegateFirstStrike` here only through its `ANoncorporeal` test.',
    },
  },
  tacticianWraithFormNegateFirstStrikeWarlord: {
    desc: 'Tactician (Warlord): Wraith Form unit gains Negate First Strike — B survives to retaliate (dmgToA=5)',
    version: V_WARLORD,
    a: { atk:12, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, hitChance:70, hp:1, toBlkMod:70, abilities: { tactician: true, wraithForm: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test: the melee exchange takes the First Strike path only when the defender lacks Negate First Strike, so the negation and an absent flag close the same term and A\'s First Strike is expected to move nothing - that is the claim. The 5.000 to A carries it: A\'s 12 at 100% empties B\'s 1-point pool, so on the First Strike path the counter never happens and dmgToA is 0. This member pins Wraith Form, which makes the unit Non-Corporeal for the Tactician block\'s `ANoncorporeal` test (UnitCalc.CAS!TACTICIANEFFECT!) under its retort gate; b.ability.tactician and b.ability.wraithForm are the live halves.',
    },
  },
  tacticianRulerNegateFirstStrikeWarlord: {
    desc: 'Tactician (Warlord): Ruler of Underworld unit gains Negate First Strike — B survives to retaliate (dmgToA=5)',
    version: V_WARLORD,
    a: { atk:12, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, hitChance:70, hp:1, toBlkMod:70, abilities: { tactician: true, rulerOfUnderworld: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 1.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test: the melee exchange takes the First Strike path only when the defender lacks Negate First Strike, so the negation makes that term false exactly as an absent flag would and ablating A\'s First Strike cannot move the number - the claim itself. The 5.000 to A witnesses it: A\'s 12 at 100% empties B\'s 1-point pool, so on the First Strike path there is no counter and dmgToA is 0. This member pins Ruler of the Underworld, which makes the unit Non-Corporeal for the Tactician block\'s `ANoncorporeal` test; b.ability.tactician is the live half at the block\'s retort gate (UnitCalc.CAS!TACTICIANEFFECT!).',
    },
  },

  // Tactician's strike-flag writes (`UnitCalc.CAS!TACTICIANEFFECT!`) against the two later
  // clears in the same file, Blaze of Glory's First Strike and Hierophany's Negate First Strike and
  // Teleporting. Tactician run after both clears would give the three cards dmgToA 5, 0 and 5.
  tacticianTeleportingFirstStrikeSurvivesHierophanyWarlord: {
    desc: 'Tactician grants First Strike to a Teleporting unit (UnitCalc.CAS!TACTICIANEFFECT!+13 "IF (GETSTAT(U,ATeleporting,0)>0)") before Hierophany clears Teleporting (UnitCalc.CAS!NOEPIPHANY!-2 "SETSTAT(U,ATeleporting,0,0)"); Hierophany does not clear First Strike, so A (Planewalking) keeps it and kills B (10 at 100% vs def 0, 10 HP) before the counter → dmgToA 0. Tactician reading the stripped Teleporting would leave a simultaneous exchange → dmgToA 5.',
    version: V_WARLORD,
    a: { atk:10, def:0, hitChance:70, hp:10, abilities: { tactician: true, planewalking: true, hierophany: true } },
    b: { atk:5, def:0, hitChance:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  tacticianTeleportingFirstStrikeClearedByBlazeOfGloryWarlord: {
    desc: 'Tactician grants First Strike to a Teleporting unit, and Blaze of Glory, later in UnitCalc.CAS, clears it (UnitCalc.CAS!NOBLAZEOFGLORY!-2 "SETSTAT(U,AFirstStrike,0,0);"). A (Planewalking) attacks without First Strike: Blaze melee 10+0 = 10 at 100% kills B, and B\'s 5 at 100% vs def 0 lands simultaneously → dmgToA 5. With Tactician\'s grant after the clear, dmgToA 0.',
    version: V_WARLORD,
    a: { atk:10, def:0, hitChance:70, hp:10, abilities: { tactician: true, planewalking: true, blazeOfGlory: true } },
    b: { atk:5, def:0, hitChance:70, hp:10 },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  tacticianFavoredTerrainNegateClearedByHierophanyWarlord: {
    desc: 'Tactician\'s favored-terrain arm grants B both strike flags; Hierophany, later, clears Negate First Strike (UnitCalc.CAS!NOEPIPHANY!-9 "SETSTAT(U,ANegateFirstStrike,0,0)"), so A\'s First Strike stands. B\'s Defense: 0 + 2 (doubled terrain) + 1 (Tactician) = 3, halved by Hierophany to 1, blocked at 100%; A\'s 12 at 100% leaves 11 ≥ 10 HP, so B dies before the counter → dmgToA 0. With the Negate standing, the exchange is simultaneous → dmgToA 5.',
    version: V_WARLORD,
    a: { atk:12, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, def:0, toBlkMod:70, hitChance:70, hp:10, abilities: { forester: true, favoredTerrain: true, tactician: true, hierophany: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },

  // --- Favored Terrain ---
  favoredTerrainDefenseWarlord: {
    desc: 'Favored Terrain (Warlord): Forester unit on its forest tile gets +1 defense. 5 hits vs 1 shield at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { forester: true, favoredTerrain: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  favoredTerrainToHitWarlord: {
    desc: 'Favored Terrain (Warlord): Forester unit on its forest tile gets +5% To Hit. 10 dice at 30%+5%=35% → 3.5 dmg',
    version: V_WARLORD,
    a: { atk:10, hp:10, abilities: { forester: true, favoredTerrain: true } },
    b: { def:0, atk:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 3.500, sdDmgToB: 1.508 },
  },
  favoredTerrainTacticianDefenseWarlord: {
    desc: 'Favored Terrain + Tactician (Warlord), Forester unit: terrain bonus doubled (+2 def) stacks with Tactician +1 def → +3. 5 hits vs 3 shields at 100% block → 2 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { forester: true, favoredTerrain: true, tactician: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 2.000, sdDmgToB: 0.000 },
  },
  favoredTerrainTacticianToHitWarlord: {
    desc: 'Favored Terrain + Tactician (Warlord), Forester unit: To Hit bonus doubled to +10%. 10 dice at 30%+10%=40% → 4.0 dmg',
    version: V_WARLORD,
    a: { atk:10, hp:10, abilities: { forester: true, favoredTerrain: true, tactician: true } },
    b: { def:0, atk:0, hp:20 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 1.549 },
  },
  favoredTerrainTacticianFirstStrikeWarlord: {
    desc: 'Favored Terrain + Tactician (Warlord), Forester unit: unit gains First Strike — kills B before B can counter (dmgToA=0)',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { forester: true, favoredTerrain: true, tactician: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
  },
  favoredTerrainTacticianNegateFirstStrikeWarlord: {
    desc: 'Favored Terrain + Tactician (Warlord), Forester unit: unit gains Negate First Strike — survives A\'s First Strike to retaliate (dmgToA=5)',
    version: V_WARLORD,
    a: { atk:20, hitChance:70, hp:10, abilities: { firstStrike: true } },
    b: { atk:5, hitChance:70, hp:10, toBlkMod:70, abilities: { forester: true, favoredTerrain: true, tactician: true } },
    expected: { dmgToA: 5.000, sdDmgToA: 0.000, dmgToB: 10.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.firstStrike':
        'Keep, and the absence is the rule under test: the melee exchange takes the First Strike path only when the defender lacks Negate First Strike, so A\'s flag and its negation cancel to the same path and the ablation is expected to be inert. The claim rides on dmgToA, not dmgToB: the doubled terrain bonus puts B at Defense 2 (the Tactician arm\'s +2 Defense in place of +1, UnitCalc.CAS!TACTICIANEFFECT!), which still leaves A\'s 20 enough to take the whole 10-point pool, so dmgToB is at the pool either way while the 5.000 to A is what a lost negation would drop to 0. This member pins the favored-terrain arm, which grants both flags together (UnitCalc.CAS!TACTICIANEFFECT!) rather than going through the Non-Corporeal test; b.ability.favoredTerrain and b.ability.tactician are the live halves, the retort being the block\'s own guard.',
    },
  },

  // The block's terrain test, `(AForester AND TREE) OR (AMountaineer AND ROCKY) OR
  // (AWaterwalking AND WET)` (`UnitCalc.CAS!NOTANGLINGROOT!`), read off the calculated record: each
  // flag and each modelled writer of one, and the unit with none.
  favoredTerrainNoTerrainAbilityRefusedWarlord: {
    desc: 'Favored Terrain (Warlord) on a unit with none of Forester, Mountaineer or Water Walking: no tile satisfies the terrain test, so defense stays 0. 5 hits at 100% vs no shields → 5 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { favoredTerrain: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 5.000, sdDmgToB: 0.000 },
  },
  favoredTerrainWaterWalkingDefenseWarlord: {
    desc: 'Favored Terrain (Warlord): a Water Walking unit on ice or swamp gets +1 defense. 5 hits vs 1 shield at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { waterWalking: true, favoredTerrain: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  favoredTerrainMountaineerDefenseWarlord: {
    desc: 'Favored Terrain (Warlord): a Mountaineer unit on rock or mountain gets +1 defense. 5 hits vs 1 shield at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { mountaineer: true, favoredTerrain: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  favoredTerrainWildGameForesterWarlord: {
    desc: 'Natural Selection Wild game writes Forester at creation with no ranged test (`CreateUnit.CAS`), so a melee-only unit with no terrain flag of its own meets Favored Terrain\'s forest term: +1 defense. 5 hits vs 1 shield at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { wildGame: true, favoredTerrain: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  favoredTerrainNatureLinkForesterWarlord: {
    desc: 'Nature Link\'s compiled Land Link block writes Forester and Mountaineer before its Fantastic test ($005A09FB), so a normal unit takes the flags without the Fantastic package and meets Favored Terrain: +1 defense. 5 hits vs 1 shield at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { natureLink: true, favoredTerrain: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  favoredTerrainInnerPowerMountaineerWarlord: {
    desc: 'Inner Power gives every unit of its owner Mountaineer in tactical combat (`UnitCalcPre.CAS!NOTWATERELEMENTALTACTIC!`), ahead of Favored Terrain\'s read, so a unit with no terrain flag of its own meets the rock term: +1 defense. 5 hits vs 1 shield at 100% block → 4 dmg',
    version: V_WARLORD,
    a: { atk:5, hitChance:70, hp:10 },
    b: { def:0, toBlkMod:70, hp:10, abilities: { innerPower: true, favoredTerrain: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000 },
  },
  favoredTerrainTacticianNoTerrainAbilityWarlord: {
    desc: 'Favored Terrain + Tactician (Warlord) on a unit with no terrain flag: the doubled branch has the same terrain test, so neither First Strike nor the bonus lands and B counters: 5 hits at 100% vs A\'s Tactician defense 1 at 30% block → 4.7 to A.',
    version: V_WARLORD,
    a: { atk:10, hitChance:70, hp:10, abilities: { favoredTerrain: true, tactician: true } },
    b: { atk:5, hitChance:70, hp:10 },
    expected: { dmgToA: 4.700, sdDmgToA: 0.458, dmgToB: 10.000, sdDmgToB: 0.000 },
  },

  // --- Fortification ---
  fortificationRangedWarlord: {
    desc: 'Fortification Ranged (Warlord): missile 4 (100% hit) vs def 1+3=4 (100% block) → 0',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:4, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp: 10 },
    b: { def: 1, toBlkMod: 70, hp: 10, abilities: { fortification: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  fortificationBreathWarlord: {
    desc: 'Fortification Breath (Warlord): fire breath 4 (100% hit) vs def 1+3=4 (100% block) → 0; melee 1 vs def 1 → 0',
    version: V_WARLORD,
    a: { atk: 1, hitChance:70, modernAttacks: { fireBreath: { strength:4, type:'fire' } }, hp: 10 },
    b: { atk: 0, def: 1, toBlkMod: 70, hp: 10, abilities: { fortification: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },

  fortificationLargeShieldUpgradeWarlord: {
    desc: 'Fortification on a unit that already has Large Shield grants Missile Immunity instead: missile 12 (100% hit) vs def raised to 100 → 0 (would be 12−5=7 with only Large Shield)',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:12, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp: 10 },
    b: { def: 2, toBlkMod: 70, hp: 20, abilities: { largeShield: true, fortification: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  fortificationSeesMagitekLargeShieldWarlord: {
    desc: 'Fortification\'s already-shielded test is `GETSTAT(U,ALargeShield,0)` — the calculated record at `UnitCalc.CAS!NOHILLFORT!+7 "IF (GETSTAT(U,ALargeShield,0)>0) THEN { SETSTAT(U,AMissileImmunity,0,1); } ELSE { SETSTAT(U,ALargeShield,0,1); }"` — and Magitek Engineering set that same flag back in `UnitCalcPre.CAS!NOXENOVET!+9 "SETSTAT(U,ALargeShield,0,1);"`, region `b`. So a Power Engine unit inside the walls takes the Missile Immunity arm: missile 12 vs an immune defender is 0. Applying Fortification ahead of the reform grants would answer from before the region-`b` write and give plain Large Shield, for 12−(2+3)=7.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:12, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp: 10 },
    b: { def: 2, toBlkMod: 70, hp: 20,
      abilities: { outlanderWizard: true, mechanical: true, heatPowerEngine: true,
        magitekEngineering: true, fortification: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 0, sdDmgToB: 0.000 },
  },
  fortificationRestoresRustedLargeShieldWarlord: {
    desc: 'Rust clears the flag with `SETSTAT(U,ALargeShield,0,0)` at `UnitCalc.CAS!NOTCITY!+16 "SETSTAT(U,ALargeShield,0,0);"` and Fortification reads it 576 lines later at `UnitCalc.CAS!NOHILLFORT!+7 "IF (GETSTAT(U,ALargeShield,0)>0) THEN { SETSTAT(U,AMissileImmunity,0,1); } ELSE { SETSTAT(U,ALargeShield,0,1); }"`, so the shielded unit ends the block with plain Large Shield rather than Missile Immunity: missile 12 vs def 2+3 blocked at 100% is 7. With the clear taken after Fortification instead, Fortification would see the innate shield and grant Missile Immunity, and the strip would then remove the shield too, for 0.',
    version: V_WARLORD,
    a: { modernAttacks: { ranged: { strength:12, type:'missile' } }, hitRanged:70, hitThrown:70, hitBreath:70, hp: 10 },
    b: { def: 2, toBlkMod: 70, hp: 20,
      abilities: { largeShield: true, rust: true, fortification: true } },
    rangedCheck: true, rangedDist: 1,
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'b.ability.largeShield':
        'Keep, and the absence is the rule under test: the Rust block clears the flag (UnitCalc.CAS!NOTCITY!+16 "SETSTAT(U,ALargeShield,0,0);") and the later Fortification block reads what stands there - Large Shield becomes Missile Immunity, otherwise the unit gains Large Shield (`UnitCalc.CAS`, the block ending at UnitCalc.CAS!NOFORTIFICATION!). So the innate shield is already gone at the read, and the card with it and the card without it both end holding plain Large Shield, worth +3 effective Defense against the shot (combat_effects.js): 12 - (2+3) = 7. The shield still has to stand on the card, because it is the thing the two orderings disagree about - answer Fortification from before the clear and the innate shield selects the Missile Immunity arm instead, for 0. fortificationLargeShieldUpgradeWarlord is this card without `rust` and pins that 0. b.ability.rust is the live half.',
    },
  },
  createUndeadConventionalMoM131: {
    summary: 'Create Undead turns the attacker\'s melee damage into undeath damage.',
    desc: 'Create Undead colours the conventional roll as undeath: melee 7 at 100% against no defense crosses two whole figures of 3 hits and damages the third for 1. The native partial, whole-figure and remainder sites test Abilities 0x80 and target Attribs_1 0x20 (combat.c 131:0x9A3DC..0x9A411, 0x9A44B..0x9A47D, 0x9A4FA..0x9A51D).',
    version: V_MOM_131,
    a: { atk: 7, toHitMod: 70, hp: 10, abilities: { createUndead: true } },
    b: { figs: 3, atk: 0, hp: 3 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7, sdDmgToB: 0.000,
      regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 7.000, sdUndDmgToB: 0.000 },
  },
  createUndeadPoisonMoM131: {
    summary: 'Create Undead also turns Poison Touch damage into undeath; Invulnerability absorbs the one melee hit.',
    desc: 'Create Undead also colours Poison: four Poison rolls against Resistance 0 all fail, giving four undeath damage. A magic weapon bypasses Weapon Immunity, but Invulnerability absorbs the one conventional die (combat.c 131:0x9A348..0x9A36A).',
    version: V_MOM_131,
    a: { atk: 1, toHitMod: 70, weapon: 'magic', hp: 10, abilities: { createUndead: true }, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, hp: 10, res: 0, abilities: { invulnerability: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4, sdDmgToB: 0.000,
      regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 4.000, sdUndDmgToB: 0.000 },
  },
  createUndeadMagicImmunityMoM131: {
    summary: 'Magic Immunity stops Create Undead, but Poison Touch still deals regular damage.',
    desc: 'Magic Immunity supplies the raw 0x20 bit which blocks Create Undead routing in 1.31. Conventional 2 and Poison 4 therefore remain regular damage: Poison checks no realm, so Magic Immunity does not stop its four failed saves at Resistance 0 (combat.c 131:0x9A348..0x9A36A, 0x9A4FA..0x9A528).',
    version: V_MOM_131,
    a: { atk: 2, toHitMod: 70, hp: 10, abilities: { createUndead: true }, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, hp: 10, res: 0, abilities: { magicImmunity: true, enchantment_magicImmunity: false } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000 },
  },
  createUndeadDeathImmunityMoM131: {
    summary: 'Death Immunity alone does not stop Create Undead: melee and Poison Touch both become undeath.',
    desc: 'Death Immunity alone is not the raw 0x20 Create Undead block in 1.31. Conventional 2 and Poison 4 both become undeath; Poison checks no realm, so the Death resistance bonus does not change its saves (combat.c 131:0x9A348..0x9A36A, 0x9A4FA..0x9A528).',
    version: V_MOM_131,
    a: { atk: 2, toHitMod: 70, hp: 10, abilities: { createUndead: true }, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, hp: 10, res: 0, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000,
      regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 6.000, sdUndDmgToB: 0.000 },
  },
  createUndeadDeathImmunityCP160: {
    desc: 'MoM CP 1.60 Create Undead: every BU_ProcessAttack site that colours damage as undeath tests the target\'s Attribs_1 against 0x60 where 1.31 tests 0x20 (160:0x9A35D, 0x9A3F1, 0x9A460, 0x9A50F), so Death Immunity alone blocks it. Conventional 2 at 100% and Poison 4 failing all four saves at Resistance 0 stay regular damage, 6, where 1.31 makes all 6 undeath (createUndeadDeathImmunityMoM131). The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_MOM_CP,
    a: { atk: 2, toHitMod: 70, hp: 10, abilities: { createUndead: true }, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, hp: 10, res: 0, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6, sdDmgToB: 0.000 },
  },
  createUndeadConventionalCoM1: {
    desc: 'CoM 1 Create Undead colours the conventional roll as undeath, as 1.31 does (createUndeadConventionalMoM131): melee 7 at 100% against no defense crosses two whole figures of 3 hits and damages the third for 1, all undeath. The routing tests the attacker\'s Abilities 0x80 and the target\'s Attribs_1 against 0x60, CP 1.60\'s mask (com1:0x9A35D..0x9A363). The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { atk: 7, toHitMod: 70, hp: 10, abilities: { createUndead: true } },
    b: { figs: 3, atk: 0, hp: 3 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 7.000, sdUndDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Keep: the one feature moves the damage category, not the total.',
      'a.ability.createUndead':
        'Keep: Create Undead moves the damage category, not the total, and the category pairs carry the claim.',
    },
  },
  createUndeadPoisonCoM1: {
    desc: 'CoM 1 Create Undead also colours Poison: four Poison rolls at CoM\'s -1 save against Resistance 0 all fail, giving four undeath damage. A magic weapon bypasses Weapon Immunity, but Invulnerability absorbs the one conventional die. The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { atk: 1, toHitMod: 70, weapon: 'magic', hp: 10, abilities: { createUndead: true }, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, hp: 10, res: 0, abilities: { invulnerability: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 4.000, sdDmgToB: 0.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 4.000, sdUndDmgToB: 0.000 },
    vacuity: {
      'a.ability.createUndead':
        'Keep: Create Undead moves the damage category, not the total, and the category pairs carry the claim.',
    },
  },
  createUndeadDeathImmunityCoM1: {
    desc: 'CoM 1 Create Undead, as CP 1.60\'s (createUndeadDeathImmunityCP160): the routing tests the target\'s Attribs_1 against 0x60 (com1:0x9A35D..0x9A363), so Death Immunity alone blocks it. Conventional 2 at 100% and Poison 4 failing all four saves at Resistance 0 stay regular damage, 6, where 1.31 makes all 6 undeath (createUndeadDeathImmunityMoM131). The attack instrument (tools/attack_compare.js) agrees (enumerated).',
    version: V_COM,
    a: { atk: 2, toHitMod: 70, hp: 10, abilities: { createUndead: true }, dosSpecial: { magnitude: 4, flags: { stoningTouch: false, deathTouch: false, lifeSteal: false, poison: true, holyBonus: false, resistanceToAll: false } } },
    b: { atk: 0, hp: 10, res: 0, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 6.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.createUndead':
        'Keep: Create Undead moves the damage category, not the total, and the category pairs carry the claim.',
      'b.ability.deathImmunity':
        'Keep: Death Immunity moves the damage category, not the total; without it the 6 is undeath.',
    },
  },
  createUndeadConventionalCoM2: {
    desc: 'CoM2 Create Undead routes the attack roll\'s whole damage to undeath: after the figure loop `ApplyAttack` adds `TotalDamage` to the undead field when the attacker has Create Undead and the target is neither Magic Immune nor Death Immune, and to the normal field otherwise ($005B316A..$005B320C, Combat.ApplyAttack.pas). Melee 7 at 100% against no defense crosses two whole figures of 3 hits and damages the third for 1, all undeath: 7.000. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated), records included.',
    version: V_COM2,
    a: { atk: 7, hitChance: 70, hp: 10, abilities: { createUndead: true } },
    b: { figs: 3, atk: 0, hp: 3 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000, regDmgToB: 0.000, sdRegDmgToB: 0.000, undDmgToB: 7.000, sdUndDmgToB: 0.000 },
    vacuity: {
      'every-feature-inert':
        'Keep: the one feature moves the damage category, not the total.',
      'a.ability.createUndead':
        'Keep: Create Undead moves the damage category, not the total, and the category pairs carry the claim.',
    },
  },
  createUndeadDeathImmunityCoM2: {
    desc: 'The same CoM2 card against a Death-Immune defender: `ApplyAttack`\'s Create Undead branch requires `not Units[du].deathimmunity` ($005B316A..$005B320C, Combat.ApplyAttack.pas), so the 7 stay regular damage. createUndeadConventionalCoM2 is this card without Death Immunity, all undeath. The attack instrument (tools/caster_attack_compare.js) agrees (enumerated), records included.',
    version: V_COM2,
    a: { atk: 7, hitChance: 70, hp: 10, abilities: { createUndead: true } },
    b: { figs: 3, atk: 0, hp: 3, abilities: { deathImmunity: true } },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 7.000, sdDmgToB: 0.000 },
    vacuity: {
      'a.ability.createUndead':
        'Keep: Create Undead is refused by the Death Immunity, and the category pairs carry the claim.',
      'b.ability.deathImmunity':
        'Keep: Death Immunity moves the damage category, not the total; without it the 7 are undeath.',
    },
  },
  createUndeadDeathGazeRegularMoM131: {
    summary: 'Death Gaze kills stay regular damage under Create Undead; only the gaze\'s small direct hit becomes undeath.',
    desc: 'Create Undead does not recolour Death Gaze: its failed save writes local_damage[0] directly (combat.c 131:0x99EAE). One target figure of 10 hits at Resistance 0 takes 10 regular damage from the kill loop and 1 undeath damage from the gaze conventional die at 100% To Hit. Both category accumulators remain uncapped; the published total is capped at 10.',
    version: V_MOM_131,
    a: { atk: 0, toHitMod: 70, hp: 10, rtb: 1, rtbType: 'gaze_death', abilities: { createUndead: true } },
    b: { atk: 0, hp: 10, res: 0 },
    expected: { dmgToA: 0, sdDmgToA: 0.000, dmgToB: 10, sdDmgToB: 0.000,
      undDmgToB: 1.000, sdUndDmgToB: 0.000 },
  },
  createUndeadDoomGazeMoM131: {
    summary: 'Create Undead turns Multiple Gaze’s Doom damage into undeath damage.',
    desc: 'Doom is automatic damage: `BU_ProcessAttack` jumps from the automatic branch to the conventional damage (`goto conventional_damage_ready`, combat.c 131:0x9A204), and the Figs loop books it in the conventional kind, undeath for a Create Undead attacker whose target lacks Attribs_1 0x20 (131:0x9A3DC..0x9A528). The defender’s three figures gaze for Doom 4 each, 12 undeath damage to A; A’s Stoning and Death Immunity skip the kill loops. A’s three remaining figures then strike with 1 die at 30%. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, its dice weighted as `Random` weighs them).',
    version: V_MOM_131,
    a: { figs:4, atk:1, hp:10, abilities: { stoningImmunity: true, deathImmunity: true } },
    b: { figs:3, atk:0, def:0, hp:6, rtbType:'gaze_multiple', rtb:4, abilities: { createUndead: true } },
    expected: { dmgToA: 12, sdDmgToA: 0.000, dmgToB: 0.897, sdDmgToB: 0.793,
      regDmgToA: 0.000, sdRegDmgToA: 0.000, undDmgToA: 12.000, sdUndDmgToA: 0.000 },
  },
  regenerationDamageAtClickMoM131: {
    summary: 'Troll Spearmen with 13 damage: Regeneration heals nothing before the attack, so the damage stands.',
    desc: 'Damage Taken is the damage at the click (CLAUDE.md, *Rulings*). Trolls regenerate, but the unit enters the combat undamaged, so each preparation pass’s heal (`Battle_Unit_Heal(si, 1, 0)`, combat.c 131:0x6CB4D) finds nothing to heal, and `BU_ApplyDamage` applies the card’s 13 after the passes: it is what the Troll Spearmen hold when the attack lands, one figure standing, with 3 of its 4 hit points. Melee 5 at 100% against Defense 2 deals 3 to 5, capped at those 3 → 3.0; the one figure counterattacks with 3 dice at 30% → 0.9. Stating the 13 before the combat instead would leave the passes healing it to 11 and 5 hit points standing, for 4.4. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, its dice weighted as `Random` weighs them).',
    version: V_MOM_131,
    a: { atk:5, toHitMod:70, hp:10 },
    bUnitName: 'Troll Spearmen',
    b: { dmg: 13 },
    expected: { dmgToA: 0.896, sdDmgToA: 0.793, dmgToB: 3.000, sdDmgToB: 0.000, regDmgToB: 17.152, sdRegDmgToB: 0.555 },
  },
  regenerationMaxHpMinusOneMoM131: {
    summary: 'A Hydra with 89 damage, one figure at 1 hit point: Regeneration heals nothing before the attack.',
    desc: 'Damage Taken is the damage at the click: the unit enters the combat undamaged and takes the card’s damage after the combat-start passes (CLAUDE.md, *Rulings*). The Hydra (9 figures of 10) regenerates, so each preparation pass’s `Battle_Unit_Heal(si, 1, 0)` (combat.c 131:0x6CB4D) runs, finds nothing to heal, and `BU_ApplyDamage` (131:0x87389) then applies the 89: one figure standing with 1 hit point. Melee 3 at 100% against Defense 4 is all blocked with probability 4·0.3³·0.7 + 0.3⁴ = 0.0837, and otherwise kills that figure for its 1 → 0.9163; the one figure counterattacks with 6 dice at 40% → 2.4. Stating the 89 before the combat, with the passes healing down to it, would need 91, which loads no figure. Expectations from `tools/attack_compare.js` (WIZARDS.EXE’s own BU_AttackTarget, its dice weighted as `Random` weighs them).',
    version: V_MOM_131,
    a: { atk:3, toHitMod:70, hp:10 },
    bUnitName: 'Hydra',
    b: { dmg: 89 },
    expected: { dmgToA: 2.391, sdDmgToA: 1.199, dmgToB: 0.917, sdDmgToB: 0.276, regDmgToB: 90.813, sdRegDmgToB: 0.895 },
  },
});
