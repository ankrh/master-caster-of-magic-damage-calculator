// --- The causes of the Caster engine port's record writes ---
//
// Every write the Caster module's recorder makes (native/common/record_store.c) states its cause,
// read off the branch the write stands in; this is the one list of them. tools/build_native.js
// declares each to C as CAUSE_<KEY> (the key in upper snake case), numbered from 1 in the list's
// order (CASTER_NATIVE_WRITE_CAUSES, `caster_abi.js`). The kinds are the DOS list's
// (`dos_write_causes.js`): `reset`, `recompute`, `change` and `stated`; and, as there, a change
// that holds the value to a bound or replaces it outright is marked `bound`.
'use strict';

const CASTER_WRITE_CAUSES = Object.freeze([
  // `@Init@LoadUnitsINI`'s stores of a template row from its `UNITS.INI` section.
  { key: 'unitsIni', kind: 'reset', label: 'UNITS.INI' },
  // `NewUnit`'s copy of the unit's template (`$005968CC`) and its stores of the new unit's owner,
  // plane, square and type.
  { key: 'unitTemplate', kind: 'reset', label: 'Unit template' },
  { key: 'unitCreation', kind: 'reset', label: 'Unit creation' },
  // `UnitEXPToLevel`'s level from experience.
  { key: 'unitLevel', kind: 'recompute', label: 'Experience level' },
  // `WereWolfEffect`'s conversion of the unit into the Werewolves template's, and
  // `RemoveNormalUniteffects`'s clears inside it.
  { key: 'lycanthropy', kind: 'change', label: 'Lycanthropy' },
  // `Newunitfromcity`'s rally-point stores, and the writes of the city's `CreateUnit` script.
  { key: 'rallyPoint', kind: 'reset', label: 'City rally point' },
  { key: 'cityProduction', kind: 'change', label: 'Built in a city' },
  // `RecalculateUnits`' region a: its clear of the combat sight flags, its copy of the persistent
  // record into the calculated one, the enchantment merge, and the stores of its own rules.
  { key: 'sightReset', kind: 'reset', label: 'Combat sight of Invisible units' },
  { key: 'persistentUnit', kind: 'reset', label: 'Persistent unit record' },
  { key: 'enchantmentSources', kind: 'recompute', label: 'Enchantments from every source' },
  { key: 'confusionEnded', kind: 'reset', label: 'No Confusion' },
  { key: 'golemResistElements', kind: 'change', label: 'Golem: Resist Elements' },
  { key: 'pandoraBoxRefill', kind: 'reset', label: "Pandora's Box budget refill" },
  { key: 'chaosChannelsBreath', kind: 'change', label: 'Chaos Channels: Fire Breath' },
  { key: 'combatSummoned', kind: 'change', label: 'Combat summoned' },
  // `ApplyLevelBonus`' and `SetMaxMp`'s level-table additions, and `ApplyMagicWeapons`' magic
  // weapon and its material.
  { key: 'levelBonus', kind: 'change', label: 'Experience level bonus' },
  { key: 'magicWeapon', kind: 'change', label: 'Magic weapon' },
  { key: 'weaponMaterial', kind: 'change', label: 'Weapon material' },
  // `RecalculateUnits`' region c: each block's writes, by the effect that block applies.
  { key: 'heroism', kind: 'change', label: 'Heroism' },
  { key: 'fantasticLevel', kind: 'reset', label: 'Fantastic: level 1' },
  { key: 'crusade', kind: 'change', label: 'Crusade' },
  { key: 'warlordRetort', kind: 'change', label: 'Warlord' },
  { key: 'levelCap', kind: 'change', label: 'Maximum level', bound: true },
  { key: 'destiny', kind: 'change', label: 'Destiny' },
  { key: 'focusMagic', kind: 'change', label: 'Focus Magic' },
  { key: 'ammunitionSpent', kind: 'change', label: 'No ammunition left' },
  { key: 'windMastery', kind: 'change', label: 'Wind Mastery' },
  { key: 'lucky', kind: 'change', label: 'Lucky' },
  { key: 'darkForce', kind: 'change', label: 'Dark Force' },
  { key: 'regeneration', kind: 'change', label: 'Regeneration' },
  { key: 'waterWalking', kind: 'change', label: 'Water Walking' },
  { key: 'windWalking', kind: 'change', label: 'Wind Walking' },
  { key: 'invisibility', kind: 'change', label: 'Invisibility' },
  { key: 'trueSight', kind: 'change', label: 'True Sight' },
  { key: 'invulnerability', kind: 'change', label: 'Invulnerability' },
  { key: 'flight', kind: 'change', label: 'Flight' },
  { key: 'cloakOfFear', kind: 'change', label: 'Cloak of Fear' },
  { key: 'kingOfUnderworld', kind: 'change', label: 'King of the Underworld' },
  { key: 'wraithForm', kind: 'change', label: 'Wraith Form' },
  { key: 'endurance', kind: 'change', label: 'Endurance' },
  { key: 'discipline', kind: 'change', label: 'Discipline' },
  { key: 'chaosChannelsFlight', kind: 'change', label: 'Chaos Channels: Flight' },
  { key: 'chaosChannelsArmor', kind: 'change', label: 'Chaos Channels: Defense' },
  { key: 'bloodLust', kind: 'change', label: 'Blood Lust' },
  { key: 'chosenUnit', kind: 'change', label: 'Chosen unit' },
  { key: 'animated', kind: 'change', label: 'Animated' },
  { key: 'undead', kind: 'change', label: 'Undead' },
  { key: 'guardianWind', kind: 'change', label: 'Guardian Wind' },
  { key: 'magicImmunity', kind: 'change', label: 'Magic Immunity' },
  { key: 'flameBlade', kind: 'change', label: 'Flame Blade' },
  { key: 'immolation', kind: 'change', label: 'Immolation' },
  { key: 'mysticSurge', kind: 'change', label: 'Mystic Surge' },
  { key: 'noHeal', kind: 'change', label: 'No healing' },
  { key: 'lionheart', kind: 'change', label: 'Lionheart' },
  { key: 'ironSkin', kind: 'change', label: 'Iron Skin' },
  { key: 'landLink', kind: 'change', label: 'Land Link' },
  { key: 'holyArmor', kind: 'change', label: 'Holy Armor' },
  { key: 'orihalcon', kind: 'change', label: 'Orihalcon' },
  { key: 'holyArms', kind: 'change', label: 'Holy Arms' },
  { key: 'holyWeapon', kind: 'change', label: 'Holy Weapon' },
  { key: 'fantasticMagicWeapon', kind: 'change', label: 'Fantastic: magic weapon' },
  { key: 'chaosSurge', kind: 'change', label: 'Chaos Surge' },
  { key: 'survivalInstinct', kind: 'change', label: 'Survival Instinct' },
  { key: 'clairvoyance', kind: 'change', label: 'Clairvoyance' },
  { key: 'innerPower', kind: 'change', label: 'Inner Power' },
  { key: 'blazingEyes', kind: 'change', label: 'Blazing Eyes' },
  { key: 'reinforceMagic', kind: 'change', label: 'Reinforce Magic' },
  { key: 'eternalNight', kind: 'change', label: 'Eternal Night' },
  { key: 'charmOfLife', kind: 'change', label: 'Charm of Life' },
  { key: 'sanctify', kind: 'change', label: 'Sanctify' },
  { key: 'flyingScouting', kind: 'change', label: 'Flying: scouting' },
  { key: 'nodeAura', kind: 'change', label: 'Node aura' },
  { key: 'badMoon', kind: 'change', label: 'Bad Moon' },
  { key: 'goodMoon', kind: 'change', label: 'Good Moon' },
  { key: 'natureConjunction', kind: 'change', label: 'Nature Conjunction' },
  // Region e: the To Hit limits and the floor of the attack and defense values, the aura table
  // `BuildAuraTable` and `AddtoAuraTable` fill and each aura's effect, Supreme Light, the mana
  // limit, the movement left for a changed maximum, the debug sight of hidden units, and the
  // damage held over.
  { key: 'toHitLimit', kind: 'change', label: 'To Hit limit', bound: true },
  { key: 'statFloor', kind: 'change', label: 'No negative value', bound: true },
  { key: 'auraTable', kind: 'recompute', label: 'Aura table' },
  { key: 'holyBonusAura', kind: 'change', label: 'Holy Bonus aura' },
  { key: 'guidingBeaconAura', kind: 'change', label: 'Guiding Beacon aura' },
  { key: 'prayermasterAura', kind: 'change', label: 'Resistance aura' },
  { key: 'divineBarrierAura', kind: 'change', label: 'Divine Barrier aura' },
  { key: 'soulLinkerAura', kind: 'change', label: 'Soul Linker aura' },
  { key: 'supplyCommanderAura', kind: 'change', label: 'Supply Commander aura' },
  { key: 'logisticsAura', kind: 'change', label: 'Logistics aura' },
  { key: 'leadershipAura', kind: 'change', label: 'Leadership aura' },
  { key: 'misfortuneAura', kind: 'change', label: 'Misfortune aura' },
  { key: 'supremeLight', kind: 'change', label: 'Supreme Light' },
  { key: 'manaLimit', kind: 'change', label: 'Mana limit', bound: true },
  { key: 'movesLeft', kind: 'change', label: 'Movement left' },
  { key: 'debugInvisibility', kind: 'change', label: 'Debug: hidden units seen' },
  { key: 'heldDamage', kind: 'change', label: 'Damage held over' },
  // `RecalculateUnits`' Hovering arm, and for a unit in combat region a's owner swaps, the
  // defenders' city and node package, region c's combat tail and its side's combat enchantments,
  // by the effect each block applies.
  { key: 'hovering', kind: 'change', label: 'Hovering' },
  { key: 'ownerSwap', kind: 'change', label: 'Possession or Creature Binding' },
  { key: 'confusionSwap', kind: 'change', label: 'Confusion: changed sides' },
  { key: 'defendedCity', kind: 'change', label: 'Defending its city or node' },
  { key: 'strategicCombat', kind: 'change', label: 'Strategic combat' },
  { key: 'highPrayer', kind: 'change', label: 'High Prayer' },
  { key: 'prayer', kind: 'change', label: 'Prayer' },
  { key: 'blazingMarch', kind: 'change', label: 'Blazing March' },
  { key: 'breakthrough', kind: 'change', label: 'Breakthrough' },
  { key: 'massInvisibility', kind: 'change', label: 'Mass Invisibility' },
  { key: 'warpReality', kind: 'change', label: 'Warp Reality' },
  { key: 'blackPrayer', kind: 'change', label: 'Black Prayer' },
  { key: 'darkness', kind: 'change', label: 'Darkness' },
  { key: 'guardianRetort', kind: 'change', label: 'Guardian' },
  { key: 'entangle', kind: 'change', label: 'Entangle' },
  { key: 'haste', kind: 'change', label: 'Haste' },
  { key: 'vertigo', kind: 'change', label: 'Vertigo' },
  { key: 'weakness', kind: 'change', label: 'Weakness' },
  { key: 'mindStorm', kind: 'change', label: 'Mind Storm' },
  { key: 'warpAttack', kind: 'change', label: 'Warp Creature: attack' },
  { key: 'warpDefense', kind: 'change', label: 'Warp Creature: defense' },
  { key: 'warpResist', kind: 'change', label: 'Warp Creature: resistance' },
  { key: 'flyingFortress', kind: 'change', label: 'Flying Fortress' },
  { key: 'shatter', kind: 'change', label: 'Shatter' },
  { key: 'web', kind: 'change', label: 'Web' },
  { key: 'frozen', kind: 'change', label: 'Frozen' },
  { key: 'blackSleep', kind: 'change', label: 'Black Sleep' },
  { key: 'terror', kind: 'change', label: 'Terror' },
  { key: 'spellWard', kind: 'change', label: 'Spell Ward' },
  { key: 'illusionSight', kind: 'change', label: 'Combat sight of Illusions' },
  { key: 'tacticianRetort', kind: 'change', label: 'Tactician' },
  // The combat start (`F459.1.evidence.md`, `F459.6.evidence.md`): the combat's own state and its
  // participants, the starting squares and what they restore, and each half-turn's start
  // (`CombatEndTurn`, `F857.1.evidence.md`) with its end-of-turn phases (`CETProcess`,
  // `F459.10.evidence.md`), the regeneration heal it makes (`Combatheal`) and its Mana Leak drains.
  { key: 'combatSetup', kind: 'reset', label: 'Combat start' },
  { key: 'combatParticipant', kind: 'reset', label: 'Takes part in the combat' },
  { key: 'startingPosition', kind: 'reset', label: 'Starting position' },
  { key: 'turnStart', kind: 'reset', label: 'Half-turn start' },
  { key: 'endOfTurnPhase', kind: 'reset', label: 'End-of-turn phases' },
  { key: 'combatHeal', kind: 'change', label: 'Regeneration heal' },
  { key: 'webBurn', kind: 'change', label: 'Web burnt' },
  { key: 'frozenCleared', kind: 'reset', label: 'Frozen ends' },
  { key: 'manaLeak', kind: 'change', label: 'Mana Leak' },
  // Warlord's `UnitCalcPre.CAS` (native/caster/scripts_warlord.c): each block's writes, by the
  // effect that block applies.
  { key: 'dummyArmor', kind: 'change', label: 'Dummy Armor' },
  { key: 'spiritLink', kind: 'change', label: 'Spirit Link' },
  { key: 'transmuteEquipment', kind: 'change', label: 'Transmute Equipment' },
  { key: 'rebuild', kind: 'change', label: 'Rebuild' },
  { key: 'vampirism', kind: 'change', label: 'Vampirism' },
  { key: 'fieryFury', kind: 'change', label: 'Fiery Fury' },
  { key: 'insulation', kind: 'change', label: 'Insulation' },
  { key: 'khanTheConqueror', kind: 'change', label: 'Khan the Conqueror' },
  { key: 'divineProtection', kind: 'change', label: 'Divine Protection' },
  { key: 'natureLink', kind: 'change', label: 'Nature Link' },
  { key: 'zombieMastery', kind: 'change', label: 'Zombie Mastery' },
  { key: 'antiGravityDrive', kind: 'change', label: 'Anti-Gravity Drive' },
  { key: 'nursingAndSurgery', kind: 'change', label: 'Nursing and Surgery' },
  { key: 'xenoveterinary', kind: 'change', label: 'Xenoveterinary' },
  { key: 'magitekEngineering', kind: 'change', label: 'Magitek Engineering' },
  { key: 'explosive', kind: 'change', label: 'Explosive reform' },
  { key: 'ballisticsTraining', kind: 'change', label: 'Ballistics Training' },
  { key: 'xenopsychology', kind: 'change', label: 'Xenopsychology' },
  { key: 'radio', kind: 'change', label: 'Radio' },
  { key: 'armorclad', kind: 'change', label: 'Armorclad' },
  { key: 'berserk', kind: 'change', label: 'Berserk' },
  { key: 'conjuringPact', kind: 'change', label: 'Conjuring Pact' },
  { key: 'uphillBattle', kind: 'change', label: 'Uphill Battle' },
  { key: 'luckyStar', kind: 'change', label: 'Lucky Star' },
  { key: 'fieryFuryEternalNight', kind: 'change', label: 'Fiery Fury: Eternal Night' },
  { key: 'fieryFuryDarkness', kind: 'change', label: 'Fiery Fury: Darkness' },
  { key: 'doomMasteryWarp', kind: 'change', label: 'Doom Mastery: Warp Creature' },
  { key: 'domainOfEnchanter', kind: 'change', label: 'Domain of Enchanter' },
  { key: 'mariner', kind: 'change', label: 'Mariner' },
  { key: 'echoOfTheDeep', kind: 'change', label: 'Echo of the Deep' },
  { key: 'midgetSubmarine', kind: 'change', label: 'Midget Submarine' },
  { key: 'soulFlay', kind: 'change', label: 'Soul Flay' },
  { key: 'bloodAndIron', kind: 'change', label: 'Blood and Iron' },
  { key: 'poorVision', kind: 'change', label: 'Eternal Night: Poor Vision' },
  { key: 'greatUnbinding', kind: 'change', label: 'Great Unbinding' },
  { key: 'rage', kind: 'change', label: 'Rage' },
  { key: 'stackedPrayer', kind: 'change', label: 'Prayer with High Prayer' },
  { key: 'rally', kind: 'change', label: 'Rally' },
  { key: 'trueLight', kind: 'change', label: 'True Light' },
  { key: 'plague', kind: 'change', label: 'Plague' },
  { key: 'goblinPox', kind: 'change', label: 'Goblin Pox' },
  { key: 'specialistMastery', kind: 'change', label: 'Specialist: Mastery' },
  { key: 'lordProtector', kind: 'change', label: 'Lord Protector' },
  { key: 'luckyStarAlly', kind: 'change', label: 'Lucky Star ally' },
  { key: 'disheartenProphecy', kind: 'change', label: 'Dishearten Prophecy' },
  { key: 'wallOfFireDefender', kind: 'change', label: 'Wall of Fire: defender' },
  { key: 'gospelOfEvangelism', kind: 'change', label: 'Gospel of Evangelism' },
  { key: 'lordLiberator', kind: 'change', label: 'Lord Liberator' },
  { key: 'godsPlayDices', kind: 'change', label: 'Gods Play Dices' },
  { key: 'waterElemental', kind: 'change', label: 'Water Elemental on wet ground' },
  { key: 'eyeOfStorm', kind: 'change', label: 'Eye of Storm' },
  { key: 'revenant', kind: 'change', label: 'Revenant' },
  { key: 'marinerMastery', kind: 'change', label: 'Mariner Mastery' },
  { key: 'tacticianStrategic', kind: 'change', label: 'Tactician: strategic combat' },
  { key: 'moats', kind: 'change', label: 'Moats' },
  { key: 'hillfort', kind: 'change', label: 'Hillfort' },
  { key: 'eyeOfHeaven', kind: 'change', label: 'Eye of Heaven' },
  { key: 'strategicRecall', kind: 'change', label: 'Strategic Recall' },
  { key: 'planeCarry', kind: 'change', label: 'Plane Carry' },
  { key: 'holyMotherWindWalking', kind: 'change', label: 'Holy Mother: Wind Walking' },
  { key: 'caravanLogistic', kind: 'change', label: 'Caravan Logistics' },
  { key: 'gliderGuardianWind', kind: 'change', label: 'Gliders: Guardian Wind' },
  // Warlord's `UnitCalc.CAS` (native/caster/scripts_warlord.c): each block's writes, by the effect
  // that block applies, where no cause above names it.
  { key: 'planewalking', kind: 'change', label: 'Planewalking' },
  { key: 'venom', kind: 'change', label: 'Venom' },
  { key: 'liftedShip', kind: 'change', label: 'Lifted Ship' },
  { key: 'goblinNotFantastic', kind: 'change', label: 'Goblin: not Fantastic' },
  { key: 'goblinWarboss', kind: 'change', label: 'Goblin Warboss' },
  { key: 'engineers', kind: 'change', label: 'Engineers present' },
  { key: 'zeal', kind: 'change', label: 'Zeal' },
  { key: 'angelicGuardians', kind: 'change', label: 'Angelic Guardians' },
  { key: 'nightGoblin', kind: 'change', label: 'Night Goblin in darkness' },
  { key: 'treeOfLife', kind: 'change', label: 'Tree of Life' },
  { key: 'hiveNetwork', kind: 'change', label: 'Hive Network' },
  { key: 'baray', kind: 'change', label: 'Baray' },
  { key: 'cloudOfShadow', kind: 'change', label: 'Cloud of Shadow' },
  { key: 'rust', kind: 'change', label: 'Rust' },
  { key: 'buried', kind: 'change', label: 'Buried' },
  { key: 'aetherSurge', kind: 'change', label: 'Aether Surge' },
  { key: 'hurricane', kind: 'change', label: 'Hurricane' },
  { key: 'temporalTwist', kind: 'change', label: 'Temporal Twist' },
  { key: 'favoredTerrain', kind: 'change', label: 'Favored terrain' },
  { key: 'tacticianTactical', kind: 'change', label: 'Tactician: tactical combat' },
  { key: 'sacredAncient', kind: 'change', label: 'Sacred Ancient: immobile' },
  { key: 'colossalStrength', kind: 'change', label: 'Colossal Strength' },
  { key: 'shadowStrike', kind: 'change', label: 'Shadow Strike' },
  { key: 'apotheosis', kind: 'change', label: 'Apotheosis' },
  { key: 'heavyUnit', kind: 'change', label: 'Too heavy to fly' },
  { key: 'iceAge', kind: 'change', label: 'Ice Age' },
  { key: 'liftedShipDropped', kind: 'change', label: 'Lifted Ship dropped' },
  { key: 'firstTurnSkipped', kind: 'change', label: 'First turn skipped' },
  // `UnitCalc.CAS`'s clears of the combat-map switches `EnterCombat.CAS` raises.
  { key: 'combatMap', kind: 'reset', label: 'Combat map' },
  // Translation-stated values.
  { key: 'card', kind: 'stated', label: 'Card' },
  { key: 'globals', kind: 'stated', label: 'Globals' },
  { key: 'convention', kind: 'stated', label: 'Convention' },
  { key: 'ruling', kind: 'stated', label: 'Ruling' },
  // The card's Damage Taken, received after the combat start (`Dealdamage`'s stores).
  { key: 'damageTaken', kind: 'change', label: 'Damage Taken' },
  // `@Spells@SpellEffect`'s bookkeeping of an overland cast: its `SpellHadEffect` flag, the
  // caster's `CurrentCasting` around its cost, and `TimeStop`'s clear of the Time Stop counter.
  { key: 'overlandCast', kind: 'reset', label: 'Overland spell cast' },
  // The unit enchantments a request stores whose effect no `RecalculateUnits` block applies, as
  // the request's cause (CASTER_REQUEST_CAUSES, `caster_translate.js`).
  { key: 'resistElements', kind: 'change', label: 'Resist Elements' },
  { key: 'elementalArmor', kind: 'change', label: 'Elemental Armor' },
  { key: 'resistMagic', kind: 'change', label: 'Resist Magic' },
  { key: 'bless', kind: 'change', label: 'Bless' },
  { key: 'spellLock', kind: 'change', label: 'Spell Lock' },
  // The combat global a request stores whose effect no `RecalculateUnits` block applies: Blur,
  // which the click reads (`ApplyAttack`, native/caster/apply_attack.c).
  { key: 'blur', kind: 'change', label: 'Blur' },
  // `@Spells@CombatSpellEffect`'s bookkeeping of a combat cast: its `SpellHadEffect` flag.
  { key: 'combatCast', kind: 'reset', label: 'Combat spell cast' },
  // `@Combatterrain@GenerateCombatTerrain`'s and `GenerateCombatCity`'s combat terrain grid.
  { key: 'combatTerrain', kind: 'reset', label: 'Combat terrain' },
  // `@Spells@CombatSummonUnit`'s stores of the unit a combat summon creates, and of its
  // `SpellTargetUnit`; and its Demon Lord block's, which make the unit a Lesser Demon.
  { key: 'combatSummon', kind: 'change', label: 'Summoned in combat' },
  { key: 'lesserDemon', kind: 'change', label: 'Lesser Demon' },
  // A combat-stage return's stores: the kill `Dealdamage` makes before it, and
  // `InitializeCombatSpellcasting`'s Raise Dead and Animate Dead cases with the enchantment removal
  // they call.
  { key: 'raiseDead', kind: 'change', label: 'Raise Dead' },
  { key: 'animateDead', kind: 'change', label: 'Animate Dead' },
  // `CombatSpellEffect`'s Exaltation arm: its `Combatheal`'s stores.
  { key: 'exaltation', kind: 'change', label: 'Exaltation' },
  // The terms of the click's figures (native/caster/apply_attack.c): `GetEffectiveResistance`'s
  // and `EffectiveDefense`'s, the city wall's defense `ApplyAttack` passes to it and the immunities
  // `DamageSpell` adds after it, and the save each of `ApplyAttack`'s resistance rolls adds.
  { key: 'magicImmunityResistance', kind: 'change', label: 'Magic Immunity', bound: true },
  { key: 'cityWall', kind: 'change', label: 'City walls' },
  { key: 'cityWallDamaged', kind: 'change', label: 'Damaged city walls' },
  { key: 'illusionAttack', kind: 'change', label: 'Illusion', bound: true },
  { key: 'largeShield', kind: 'change', label: 'Large Shield' },
  { key: 'armorPiercing', kind: 'change', label: 'Armor Piercing' },
  { key: 'fireImmunity', kind: 'change', label: 'Fire Immunity', bound: true },
  { key: 'coldImmunity', kind: 'change', label: 'Cold Immunity', bound: true },
  { key: 'poisonImmunity', kind: 'change', label: 'Poison Immunity', bound: true },
  { key: 'magicImmunityDefense', kind: 'change', label: 'Magic Immunity', bound: true },
  { key: 'missileImmunity', kind: 'change', label: 'Missile Immunity', bound: true },
  { key: 'deathImmunity', kind: 'change', label: 'Death Immunity', bound: true },
  { key: 'stoningImmunity', kind: 'change', label: 'Stoning Immunity', bound: true },
  { key: 'nonCorporeal', kind: 'change', label: 'Non-Corporeal', bound: true },
  { key: 'weaponImmunity', kind: 'change', label: 'Weapon Immunity' },
  { key: 'causeFearSave', kind: 'change', label: 'Cause Fear save' },
  { key: 'deathGaze', kind: 'change', label: 'Death Gaze' },
  { key: 'stoningGaze', kind: 'change', label: 'Stoning Gaze' },
  { key: 'exorcise', kind: 'change', label: 'Exorcise' },
  { key: 'stoningTouch', kind: 'change', label: 'Stoning Touch' },
  { key: 'deathTouch', kind: 'change', label: 'Death Touch' },
  { key: 'lifeSteal', kind: 'change', label: 'Life Steal' },
  { key: 'destruction', kind: 'change', label: 'Destruction' },
  { key: 'poisonSave', kind: 'change', label: 'Poison save' },
].map(cause => Object.freeze(cause)));

// The cause `key` (CASTER_WRITE_CAUSES); a key outside the list halts.
const CASTER_WRITE_CAUSE_BY_KEY = new Map(CASTER_WRITE_CAUSES.map(cause => [cause.key, cause]));
function casterWriteCause(key) {
  const cause = CASTER_WRITE_CAUSE_BY_KEY.get(key);
  if (!cause) throw new Error(`casterWriteCause: '${key}' is no write cause.`);
  return cause;
}

// The C name of the cause `key`: its key in upper snake case.
function casterWriteCauseName(key) {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
}
