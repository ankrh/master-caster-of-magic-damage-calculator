// The preset browser's grouping tree: which presets appear under which version and ability
// group. Each key names a fixture of PRESETS (presets.js), which states its own version
// (assertPresetCorpus, card_state.js).

const TEST_TREE = [
  {
    name: 'Artificial MoM 1.31 tests',
    subs: [
      { name: 'Armor Piercing', keys: ['armorPiercingMelee', 'armorPiercingRanged', 'armorPiercingThrown', 'armorPiercingLightningNoDoubleHalve', 'armorPiercingDefenderCounter'] },
      { name: 'Berserk', keys: ['berserkDoublesMelee', 'berserkDoublesAfterHighPrayer', 'berserkSetsDefToZero', 'berserkNegativeDefenseAbsorbsHighPrayer', 'berserkIronSkinOverridden', 'berserkAfterMindStormStoresNegativeGreyDefense'] },
      { name: 'Black Channels', keys: ['blackChannelsMeleeBonus', 'blackChannelsRangedBonus', 'blackChannelsThrownBonus', 'blackChannelsDefBonus', 'blackChannelsResBonus', 'blackChannelsHpBonus', 'blackChannelsPoisonImmune', 'blackChannelsDeathImmune', 'blackChannelsFantasticDeath', 'blackChannelsCastUndeadDispelEvilMoM131'] },
      { name: 'Black Prayer', keys: ['blackPrayerAtkPenalty', 'blackPrayerDefPenalty', 'blackPrayerResPenalty', 'blackPrayerRangedAtk', 'blackPrayerThrownAtk'] },
      { name: 'Black Sleep', keys: ['blackSleepIncomingMelee', 'blackSleepIgnoresDef', 'blackSleepIncomingRanged', 'blackSleepIncomingGazeRanged', 'blackSleepCannotAttack', 'blackSleepAttackerCannotInitiateMelee', 'blackSleepAttackerCannotInitiateRanged', 'blackSleepIgnoresMissileImmunity', 'blackSleepSkipsCounterPoisonMoM131', 'blackSleepSkipsCounterStoningTouchMoM131', 'blackSleepSkipsCounterImmolationMoM131'] },
      { name: 'Bless', keys: ['blessMeleeFromDeath', 'blessMeleeFromChaos', 'blessMeleeFromNormal', 'blessFireBreathAlwaysChaos', 'blessLightningBreathAlwaysChaos', 'blessMagicChaosRanged', 'blessMissileFromDeathNoBonus', 'blessThrownFromChaosNoBonus', 'blessArmorPiercingHalves', 'blessCauseFear', 'blessCauseFearImmune', 'blessLifeSteal', 'blessDeathGaze'] },
      { name: 'Blur', keys: ['blurBasicMoM131', 'blurCastAdmittedMoM131', 'blurIllImmBugV131', 'blurIllImmAtkBugV131', 'blurVsDoom', 'blurRangedMissile131', 'blurBoulder131', 'blurMagicRanged131', 'blurThrown131', 'blurFireBreath131', 'blurGazeRanged131'] },
      { name: 'Breath', keys: ['fireBreathBasic', 'lightningBreathBasic'] },
      { name: 'Cause Fear', keys: ['fearBasic', 'fearCounterRollsRecordFigures', 'cloakOfFearCastMoM131', 'fearDefenderNoop', 'fearDeathImmune', 'fearMagicImmune', 'fearNotRanged', 'fearDefenderFixedFirstStrike'] },
      { name: 'Chaos Channels', keys: ['ccDefense131', 'ccFlightCastMoM131', 'ccFlightRefusedOnInnateFlyerMoM131', 'ccSecondOutcomeRefusedMoM131', 'ccFireBreathRefusedOnMissileUnitMoM131', 'ccDefenseOverridesBlackChannelsMoM', 'ccFireBreathBasic', 'ccFireBreathAfterLevelMoM', 'ccFireBreathReplacesThrown', 'ccFireBreathVsFireImmunity', 'ccBypassWeaponImmunity', 'ccNodeAuraChaos'] },
      { name: 'Chaos Surge', keys: ['chaosSurgeMeleeMoM', 'chaosSurgeRangedMoM', 'chaosSurgeThrownMoM', 'chaosSurgeDoomGazeMoM', 'chaosSurgeNoResistanceMoM', 'chaosSurgeStackingMoM', 'chaosSurgeChaosChannelsBreathMoM', 'chaosSurgeChaosChannelsArmorMoM'] },
      { name: 'Charm of Life', keys: ['charmOfLifeHpLow', 'charmOfLifeHpHigh', 'charmOfLifeReadsLiveHpCoM2', 'charmOfLifeHpWarlord'] },
      { name: 'City walls', keys: ['hiddenWallCrusher131', 'cityWallDamagedWallSquareCoM2', 'cityWallDamagedInnerSquareCoM2', 'wallOfDarknessRangedRefusedCoM2', 'wallOfDarknessIllusionImmunityCoM2', 'cityWallIntact131', 'cityWallGateMelee131', 'cityWallDamaged131', 'cityWallInnerSquareRanged131', 'cityWallInnerSquareRangedCP160', 'cityWallInnerSquareMeleeRefused131', 'cityWallBothInside131', 'cityWallUnwalledCity131', 'cityWallCounterattack131', 'cityWallIllusion131', 'cityWallOfFireFlyingAttacker131', 'cityWallOfDarknessRanged131', 'cityWallOfDarknessIllusionImmunityCP160'] },
      { name: 'Click', keys: ['adjacentShotChosenMoM131', 'adjacentMeleeChosenMoM131', 'adjacentMissileImmunityMeleeMoM131', 'flierOutOfReachMoM131', 'flierMeleeByShooterMoM131', 'waterWalkingRefused131', 'navalCityRefused131', 'cityPositionsAlone131', 'cityPositionsInnerMeleeNoPairCoM2', 'sailingCityRefusedCoM2', 'sacredAncientInCityWarlord'] },
      { name: 'Combined gaze', keys: ['combinedStoningDeathGaze', 'combinedStoningDeathGazeUnclipped'] },
      { name: 'Cloud of Shadow', keys: ['cloudOfShadowBlackPrayerTerrorCoM2', 'cloudOfShadowDarknessDeathDefenderCoM2', 'cloudOfShadowOverlandDefenderACoM2', 'cloudOfShadowRefusesBlackPrayerTerrorCoM2', 'cloudOfShadowManaLeakCoM2'] },
      { name: 'Create Undead', keys: ['createUndeadConventionalMoM131', 'createUndeadPoisonMoM131', 'createUndeadMagicImmunityMoM131', 'createUndeadDeathImmunityMoM131', 'createUndeadDeathImmunityCP160', 'createUndeadConventionalCoM1', 'createUndeadConventionalCoM2', 'createUndeadDeathImmunityCoM2', 'createUndeadPoisonCoM1', 'createUndeadDeathImmunityCoM1', 'createUndeadDeathGazeRegularMoM131', 'createUndeadDoomGazeMoM131', 'createUndeadRosterGhoulsWarlord'] },
      { name: 'Hidden gaze attack', keys: ['hiddenGazePerAttackerFigure', 'hiddenGazeStoningKillsPerDefenderFigure', 'hiddenGazeIgnoresWeaponImmunity', 'hiddenGazeLevelLadderNeedsStrength', 'hiddenGazeKeepsFocusMagicRaiseCoM', 'hiddenGazeTakesBlackChannelsTypeGate', 'hiddenGazeTakesBlackPrayerUngatedCoM', 'hiddenGazeMindStormFlooredCoM', 'holyBonusNeedsRangedStrengthCoM'] },
      { name: 'Dark Force', keys: ['darkForceDamageTakenCoM2'] },
      { name: 'Darkness / True Light', keys: ['darknessDeathVsLife', 'darknessZeroMeleeMoM131', 'darknessZeroThrownMoM131', 'cloudOfShadowDarknessMoM131', 'trueLightDeathVsLife', 'trueLightDeathVsLifeWarlord', 'trueLightWarlordIllusionToHit', 'trueLightReadsRealmAtItsOwnBlockWarlord', 'trueLightSeesDestinysPermanentLifeRealmWarlord', 'sanctifyTrueLightWarlord', 'sanctifyClergyFantasticWarlord', 'darknessDeathArmReachesChaosChannelsUndeadNoHealCoM2', 'darknessDeathArmStaysScalarChaosChannelsUndeadNoHealCoM'] },
      { name: 'Death gaze', keys: ['deathGazeBasic', 'deathGazeMultiFig', 'deathGazeDeathImmunity', 'deathGazeMagicImmunity', 'deathGazeStoningImmunityNotBlocked', 'deathGazeHighRes'] },
      { name: 'Death touch', keys: ['deathTouchBasic', 'deathTouchDeathImmune', 'deathTouchMagicImmune', 'deathTouchHighRes', 'deathTouchStoningImmunityNotBlocked', 'deathTouchMultiFig', 'deathTouchRighteousness'] },
      { name: 'Discipline', keys: ['combatDisciplineNegateSavesFromLethalFirstStrikeCoM2', 'disciplineRefusedAfterDestinyCoM2', 'disciplineCastReachesHeroWarlord', 'disciplineCastRefusedOnHeroCoM2', 'disciplineCastRefusedOnPermanentFantasticCoM2', 'disciplineCastRefusedOnPermanentFantasticWarlord', 'overlandDisciplineDefenseNormalCoM2', 'overlandDisciplineDefenseRegularCoM2', 'overlandDisciplineVeteranMeleeCoM2', 'overlandDisciplineVeteranMagicRangedNoBonusCoM2', 'overlandDisciplineVeteranMissileCoM2'] },
      { name: 'Dispel Evil', keys: ['dispelEvilBasicDC', 'dispelEvilUndead', 'dispelEvilUndeadRosterSwordsmen', 'dispelEvilNormalImmune', 'dispelEvilMagicImmune', 'dispelEvilHighRes', 'dispelEvilChaosChanneled', 'dispelEvilChaos', 'dispelEvilMultiFig', 'dispelEvilThrown', 'dispelEvilRanged'] },
      { name: 'Doom damage', keys: ['doomDamageRanged', 'doomDamageThrownAffected', 'doomDamageCounterCoM1', 'doomStoningGazeCoM1', 'doomStoningGazeAbsentCoM1', 'doomStoningGazeMinotaursCoM1'] },
      { name: 'Doom gaze', keys: ['doomGazeBasic', 'doomGazeMagicImmunity', 'doomGazeKill', 'doomGazeChaosSpawn', 'doomGazePerAttackerFigureMoM', 'doomGazePerAttackerFigureCoM', 'doomGazeOncePerAttackCoM2'] },
      { name: 'Elemental Armor / Resist Elements', keys: ['elementalCastmom131Resist', 'elementalCastmom131Armor', 'elementalCastmom131Both', 'elementalCastcp160Resist', 'elementalCastcp160Armor', 'elementalCastcp160Both', 'elementalCastcom1Resist', 'elementalCastcom1Armor', 'elementalCastcom1Both', 'elementalCastcom2Resist', 'elementalCastcom2Armor', 'elementalCastcom2Both', 'elementalCastwarlordResist', 'elementalCastwarlordArmor', 'elementalCastwarlordBoth', 'elementalPairDefenseMoM', 'elementalPairResistanceMoM', 'elementalPairDefenseCP', 'elementalPairResistanceCP', 'elementalPairDefenseCoM1', 'elementalPairResistanceCoM1', 'elemArmorMagicCRanged', 'elemArmorMagicNRanged', 'elemArmorNotVsMagicS', 'elemArmorNotMelee', 'elemArmorFireBreath', 'elemArmorLightningBreath', 'resistElementsMagicC', 'resistElementsNotVsMagicSMoM', 'resistElementsFireBreathMoM', 'elemArmorNotCumulative', 'elemArmorImmolationCoM', 'resistElementsWallOfFireCoM'] },
      { name: 'Eldritch Weapon', keys: ['eldritchWeaponMelee', 'eldritchWeaponRangedMissile', 'eldritchWeaponWeaponUpgrade', 'eldritchWeaponRangedBypassesWI'] },
      { name: 'Eternal Night', keys: ['eternalNightGlobalMoM131', 'eternalNightBesideDarknessMoM131', 'eternalNightHeavenlyLightMoM131'] },
      { name: 'Fiery Fury', keys: ['fieryFuryMeleeWarlord', 'fieryFuryMissileWarlord', 'fieryFuryBoulderWarlord', 'fieryFuryThrownWarlord', 'fieryFuryNoBreathBonusWarlord', 'fieryFuryFantasticNoStatBonus', 'fieryFuryFantasticFirstStrike', 'fieryFuryFantasticFirstStrikeStrippedByTemporalTwistWarlord', 'fieryFuryUsesBaseFantasticOnSummonedUnitWarlord', 'fieryFuryApotheosisTakesBaseFantasticArmWarlord', 'fieryFuryFantasticChaosConversion', 'fieryFuryUndeadNoChaosConversion', 'fieryFurySanctifyNoChaosConversionWarlord', 'fieryFuryWeaponImmunityBypass'] },
      { name: 'Fire Immunity', keys: ['fireImmunityFireBreath', 'fireImmunityNotMelee', 'fireImmunityNotThrown', 'fireImmunityNotMissile', 'fireImmunityAfterArmorPiercing', 'fireImmunityIllusionOverrides'] },
      { name: 'First Strike', keys: ['firstStrikeKillsBeforeCounter', 'firstStrikeCountIgnoresFrontFigureMoM131', 'negateFirstStrike', 'firstStrikeMultiFig', 'firstStrikeNoKillUnchanged', 'firstStrikeIgnoredOnRanged'] },
      { name: 'Flight', keys: ['flightCastDefenderMoM131', 'flightCastAttackerReachesFlierMoM131', 'flightCastWallOfFireMoM131', 'flightCastWaterCombatMoM131'] },
      { name: 'Flying', keys: ['innateFlyingDefenderMoM131', 'innateFlyingAttackerReachesFlierMoM131', 'innateFlyingWallOfFireMoM131'] },
      { name: 'Flying Fortress', keys: ['flyingFortressMeleeRefusedCP160', 'flyingFortressMeleeOutwardRefusedCP160', 'flyingFortressFlyingAttackerCP160', 'flyingFortressTeleportingAttackerCP160', 'flyingFortressMergingRefusedCP160', 'flyingFortressBothInsideCP160', 'flyingFortressMeleeRefusedCoM1', 'flyingFortressFlyingAttackerCoM1', 'flyingFortressMeleeRefusedCoM2', 'flyingFortressFlyingAttackerCoM2'] },
      { name: 'Giant Strength', keys: ['giantStrengthMelee', 'giantStrengthThrown', 'giantStrengthZeroMelee', 'giantStrengthNotMissile'] },
      { name: 'Guardian Wind', keys: ['guardianWindBlocksMissile', 'gliderGuardianWindPresenceWarlord', 'otherTemplateNoGuardianWindWarlord'] },
      { name: 'Haste', keys: ['hasteMeleeDoubles', 'hasteRangedDoubles', 'hasteMagicRangedDoublesNoCaster', 'hasteThrownDoubles', 'hasteGazeNotDoubled', 'hasteCounterDoublesMoM', 'hasteFirstStrikeSecondConcurrent'] },
      { name: 'Heavenly Light', keys: ['heavenlyLightTrueLightMoM131', 'heavenlyLightRangedCoM2', 'heavenlyLightNotBreathCoM2', 'heavenlyLightDefenderCoM2', 'heavenlyLightTailRefusedByApotheosisWarlord', 'heavenlyLightTailReachesSpiritLinkedFantasticWarlord', 'heavenlyLightRangedTailRefusedByApotheosisWarlord', 'heavenlyLightRangedTailReachesSpiritLinkedFantasticWarlord', 'heavenlyLightMeleeCoM', 'heavenlyLightToHitNeedsBareWeaponCoM', 'heavenlyLightMissileCoM', 'heavenlyLightBreathStrengthNoToHitCoM', 'heavenlyLightMagicWeaponCoM', 'heavenlyLightTypeCutoffCoM', 'heavenlyLightCustomFantasticCutoffCoM'] },
      { name: 'Holy Arms', keys: ['holyArmsEligibleMoM131', 'holyArmsRefusedFantasticMoM131', 'holyArmsEligibleCP160', 'holyArmsRefusedFantasticCP160', 'holyArmsEligibleCoM', 'holyArmsTypeCutoffCoM', 'holyArmsEligibleCoM2', 'holyArmsRefusedFantasticCoM2', 'holyArmsRefusedDestinyCoM2', 'holyArmsCombatSummonedCustomCoM2', 'holyArmsToHitWarlord', 'holyArmsFantasticUnaffectedWarlord'] },
      { name: 'High Prayer', keys: ['highPrayerMeleeAtk', 'highPrayerDefense', 'highPrayerResistance', 'highPrayerEnemyPenaltyRemovedCP160', 'highPrayerToHit', 'highPrayerToBlock', 'highPrayerMeleeNotRanged', 'highPrayerCombined'] },
      { name: 'Holy Armor', keys: ['holyArmorDef', 'holyArmorVsRanged', 'holyArmorStacksWithStoneSkin'] },
      { name: 'Holy Bonus', keys: ['holyBonusMeleeAtk', 'holyBonusDef', 'holyBonusRes', 'holyBonusRangedMoM', 'receivedHolyExternalMoM131', 'receivedHolyProviderDominatesMoM131', 'receivedHolyExternalDominatesMoM131', 'receivedHolyExternalCP160', 'receivedHolyExternalDominatesCP160'] },
      { name: 'Holy Weapon', keys: ['sanctifyOverlandClergyHolyWeapon', 'sanctifyOverlandFantasticAdmitted', 'sanctifyLateRaceAfterChaosArmor', 'f277SummonBeforeSurvival', 'f277SummonThenHolyWeapon', 'holyWeaponPilotmom131Admitted', 'holyWeaponPilotmom131Refused', 'holyWeaponPilotcp160Admitted', 'holyWeaponPilotcp160Refused', 'holyWeaponPilotcom1Admitted', 'holyWeaponPilotcom1Refused', 'holyWeaponCustomNormalCastCoM1', 'holyWeaponCustomFantasticRefusedCoM1', 'holyWeaponCustomUndeadReadsPermanentCoM1', 'holyWeaponPilotcom2Admitted', 'holyWeaponPilotcom2Refused', 'holyWeaponPilotwarlordAdmitted', 'holyWeaponPilotwarlordRefused', 'holyWeaponMelee', 'holyWeaponMissile', 'holyWeaponBoulder', 'holyWeaponNotStoningGaze', 'holyWeaponNotMagicRanged', 'holyWeaponNotFireBreath', 'holyWeaponBypassesWI'] },
      { name: 'Hurricane', keys: ['hurricaneRanged', 'hurricaneBreath', 'hurricaneMeleeUnaffected', 'hurricanePenaltySizeRanged', 'hurricanePenaltySizeBreath', 'hurricaneLordOfStormRosterWarlord', 'hurricaneFireGiantControlWarlord', 'hurricaneLordOfStormCustomWarlord'] },
      { name: 'Illusion', keys: ['illusionMelee', 'illusionRanged', 'illusionThrown', 'illusionCounter', 'illusionImmunityNegates', 'illusionCityWalls', 'illusionOverridesWeaponImmunity', 'illusionDoesNotOverrideImmolationDefense'] },
      { name: 'Immolation', keys: ['immolationMelee', 'immolationAreaMultiFig', 'immolationNoOverflow', 'immolationMagicImmunity', 'immolationRighteousness', 'immolationFireImmunity', 'immolationArmorPiercingIgnored', 'immolationBothSides', 'immolationRangedMoM', 'immolationWithThrown', 'immolationAtkZeroNoFire'] },
      { name: 'Invisibility', keys: ['invisibilityMelee', 'invisibilityCastMeleeMoM131', 'invisibilityRangedBlocked', 'invisibilityRangedIllusionImmune', 'invisibilityCounter', 'invisibilityIllusionImmuneNoPenalty', 'invisibilityDoomIgnores', 'invisibleRangedRefusedMoM131', 'invisibleRangedIllusionImmuneMoM131', 'invisibilityCastCoM2', 'invisibilityCastBlurWarlord', 'invisibilityCastRangedBlockedCoM2'] },
      { name: 'Mass Invisibility', keys: ['massInvisibilityDefenderMoM131', 'massInvisibilityAttackerMoM131', 'massInvisibilityAttackerIllusionImmuneMoM131', 'massInvisibilityRangedRefusedMoM131', 'massInvisibilityRangedTrueSightMoM131', 'massInvisibilityMagicImmuneMoM131', 'massInvisibilityDefenderCP160', 'massInvisibilityAttackerCP160', 'massInvisibilityAttackerIllusionImmuneCP160', 'massInvisibilityRangedRefusedCP160', 'massInvisibilityRangedTrueSightCP160', 'massInvisibilityMagicImmuneCP160'] },
      { name: 'Magic Immunity (cast)', keys: ['magicImmunityCastMagicRangedCoM2', 'magicImmunityCastGatesWeaknessCoM2', 'magicImmunityCastGatesMindStormCoM2', 'magicImmunityRefusesWeaknessCastCoM2'] },
      { name: 'Invulnerability', keys: ['invulnerabilityMelee', 'invulnerabilityFloorsAtZero', 'invulnerabilityGrantsWeaponImmunity', 'invulnerabilityRanged', 'invulnerabilityImmolation', 'invulnerabilityNotDoom', 'invulnerabilityMultiFigOverflow'] },
      { name: 'Large Shield', keys: ['largeShieldRangedMissile', 'largeShieldMeleeNoEffect', 'largeShieldThrown', 'largeShieldArmorPiercing', 'largeShieldFireBreath'] },
      { name: 'Hero starting state', keys: ['heroFixedConstitution131', 'heroConstitutionDemigod131', 'heroRandomConstitution131', 'heroRandomCaster131', 'heroismPredefinedHero131', 'heroEmptyEquipmentMagicWeapon131'] },
      { name: 'Level & Weapon bonuses', keys: ['levelWeaponBonus', 'levelIgnoredFantasticCustomMoM131', 'levelIgnoredFantasticRosterMoM131', 'weaponIgnoredFantasticCustomMoM131', 'weaponIgnoredFantasticRosterMoM131', 'weaponKeptZombiesMoM131', 'weaponKeptWerewolvesMoM131', 'cityMagicWeaponBypassesWICoM2', 'cityMithrilWeaponCoM2', 'cityAdamantiumWeaponCoM2', 'cityOrihalconResBonusCoM2', 'lavaSmelterReplacesAlchemistsGuildWarlord', 'treeOfMagicPrerequisiteAlchemistsGuildWarlord', 'weaponMithrilOrihalconCompletionWarlord', 'weaponAdamantiumOrihalconCompletionAttackerWarlord', 'weaponCompletionSquiresCaravanWarlord', 'weaponBelowLavaSmelterGrantNoEffectWarlord', 'weaponUnderEvilPresenceNoEffectWarlord', 'weaponCompletionTicksBuiltWarlord', 'weaponCompletionRaisesOreWarlord', 'weaponCompletionBesideShrineWarlord', 'weaponCompletionUnderEnlightenmentNoEffectWarlord', 'nightshadeFullRangeNaturalSelectionWarlord', 'seaHagsTerrainRequirementBuiltInCityWarlord'] },
      { name: 'Life steal', keys: ['lifeStealBasic', 'lifeStealSaveBeyondDieCoM2', 'lifeStealMysticRaceIrrecoverableCoM2', 'lifeStealRangedMoM131', 'lifeStealDeathImmune', 'lifeStealMagicImmune', 'lifeStealHighRes', 'lifeStealNoMod', 'lifeStealNegativeRes', 'lifeStealIntegerExtraHitsHasteThrownMoM131', 'lifeStealIntegerHitsMoM131', 'lifeStealIntegerFrontDamageMoM131', 'lifeStealIntegerHitsHasteMoM131', 'lifeStealIntegerHitsCounterMoM131', 'lifeStealIntegerHitsDeathTouchMoM131', 'lifeStealIntegerHitsFreshTouchMoM131', 'lifeStealIntegerHitsFreshTouchHasteMoM131', 'lifeStealIntegerHitsGazeMoM131', 'lifeStealIntegerHitsGazeImmolationMoM131', 'lifeStealFirstStrikeExtraHitsMoM131', 'lifeStealCounterExtraHitsMoM131', 'lifeStealRestoresFigureMoM131', 'lifeStealRestoresFigureCP160', 'lifeStealStonedFigureMoM131', 'lifeStealStonedFigureCP160', 'lifeStealStonedFigureCoM1', 'lifeStealHasteRestoresFigureCP160', 'lifeStealHasteRestoresFigureMoM131', 'lifeStealRangedHasteRestoresFigureMoM131', 'lifeStealHasteGazeCounterFiguresMoM131', 'lifeStealFirstStrikeHasteGazeFiguresMoM131', 'lifeStealFirstStrikeHasteFearFiguresMoM131', 'lifeStealCounterHealsHasteRepeatTargetMoM131', 'lifeStealCounterHasteFiguresMoM131', 'lifeStealHealUnderCounterDamageMoM131', 'totalCapAfterCounterHealMoM131', 'totalCapFirstStrikeHasteHealMoM131'] },
      { name: 'Lionheart', keys: ['lionheartMeleeAtk', 'lionheartRes', 'lionheartMissileBonus', 'lionheartBoulderBonus', 'lionheartNoMagicRangedBonus', 'lionheartThrownBonus'] },
      { name: 'Lucky', keys: ['luckyToHit', 'luckyToHitRanged', 'luckyToBlock', 'luckyResistance', 'luckyEnemyMeleePenalty131', 'luckyEnemyPenaltyNotRanged131'] },
      { name: 'Merging', keys: ['innateMergingWallOfFireMoM131'] },
      { name: 'Metal Fires / Flame Blade / Fiery Blade', keys: ['metalFiresMelee', 'metalFiresFantasticUnaffected', 'metalFiresFantasticMissileUnaffected', 'metalFiresFantasticThrownUnaffected', 'metalFiresMissile', 'metalFiresNotBoulder', 'metalFiresThrown', 'metalFiresWeaponUpgrade', 'flameBladeCustomNormalCastCoM1', 'flameBladeCustomFantasticRefusedCoM1', 'flameBladeMelee', 'flameBladeMissile', 'flameBladeThrown', 'flameBladeMetalFiresNoStack', 'flameBladeMeleeCoM2', 'flameBladeThrownNotBoostedCoM2', 'flameBladeMeleeWarlord', 'flameBladeCombatSummonedRefusedWarlord', 'flameBladeMissileWarlord', 'flameBladeBoulderWarlord', 'flameBladeThrownWarlord', 'flameBladeFireBreathWarlord', 'flameBladeCreatesFireBreathWarlord'] },
      { name: 'Mind Storm', keys: ['mindStormCastMeleeMoM131', 'mindStormCastDefenseCP160', 'mindStormCastMeleeCoM1', 'mindStormCastResolverRefusedMagicImmunityMoM131', 'mindStormTargetScreenRefusedIllusionImmunityMoM131', 'mindStormMeleePenaltyMoM', 'mindStormRangedPenaltyMoM', 'mindStormDefPenaltyMoM'] },
      { name: 'Missile Immunity', keys: ['missileImmunityMissile', 'missileImmunityBoulder', 'missileImmunityMagic', 'missileImmunityMelee', 'missileImmunityArmorPiercing', 'missileImmunityWIOverwrite131', 'missileImmunityWraithFormOverwrite131', 'missileImmunityInvulnerabilityOverwrite131', 'missileImmunityGenericKeepsMI131', 'missileImmunityWIMagicWeapon'] },
      { name: 'Node aura', keys: ['nodeAuraChaos', 'nodeAuraNoMatch', 'nodeAuraNonFantastic', 'nodeAuraNonFantasticNatureCoM2', 'nodeAuraChaosReachesChaosChannelsUndeadCoM2', 'nodeAuraNatureStaysScalarUnderUndeadCoM2', 'nodeAuraSorceryLightningBreathCoM2', 'nodeAuraChaosRangedNoMeleeCoM2', 'nodeAuraNoMeleeWithoutAttackCoM2', 'nodeAuraNatureThrownGazeCoM2', 'nodeAuraSorceryLostToChaosChannelsCoM2'] },
      { name: 'Poison touch', keys: ['poisonTouchBasic', 'poisonPlusMelee', 'poisonImmunity', 'magicImmunityPoisonTouch', 'poisonHighRes', 'charmedPoisonMoM', 'heroPoisonWithoutCharmed131', 'poisonRanged', 'poisonThrown', 'chaosSpawnPoisonGazeMom'] },
      { name: 'Prayer', keys: ['prayerToHit', 'prayerToHitRanged', 'prayerToBlock', 'prayerResistance', 'prayerEnemyMeleePenalty131', 'prayerEnemyPenaltyNotRanged131'] },
      { name: 'Ranged', keys: ['rangedMissileBasic', 'rangedBoulderBasic', 'rangedMagicBasic', 'magicImmunityMagicRanged', 'magicImmunityCastMagicRangedMoM131', 'longRangeMissile', 'longRangeBoulder', 'longRangeClose'] },
      { name: 'Resist Magic', keys: ['resistMagicBlocks', 'resistMagicNotPoison', 'resistMagicCastMoM131', 'resistMagicBlocksCoM2', 'resistMagicBlocksWarlord', 'resistMagicNotPoisonCoM2', 'resistMagicRefusedByInnateMagicImmunityWarlord'] },
      { name: 'Resistance to All', keys: ['resistanceToAllBasic', 'resistanceToAllCap', 'holyBonusPlusResistanceToAll', 'receivedResistanceHolyFoldMoM131', 'receivedResistanceProviderDominatesMoM131', 'receivedResistancePrayermasterMoM131', 'receivedResistanceBeatsPrayermasterMoM131', 'receivedResistanceHolyFoldCP160', 'receivedResistanceProviderDominatesCP160'] },
      { name: 'Righteousness', keys: ['righteousnessMagicChaos', 'righteousnessMagicNatureNotBlocked', 'righteousnessFireBreath', 'righteousnessLightningBreath', 'righteousnessPhysicalThrownNotBlocked', 'righteousnessMissileNotBlocked', 'righteousnessCauseFear', 'righteousnessLifeSteal', 'righteousnessLifeStealDrain', 'righteousnessLifeStealDrain160', 'righteousnessDeathGaze', 'righteousnessStoningGazeNotBlocked', 'immolationRighteousness', 'wallOfFireRighteousness', 'righteousnessCastAdmittedMoM131'] },
      { name: 'Staged admission', keys: ['zombiesFlameBladeMoM131', 'zombiesEldritchWeaponMoM131', 'zombiesHolyWeaponMoM131', 'zombiesHolyArmorMoM131', 'zombiesHeroismMoM131', 'werewolvesFlameBladeMoM131', 'werewolvesEldritchWeaponMoM131', 'werewolvesHolyWeaponMoM131', 'werewolvesHolyArmorMoM131', 'werewolvesHeroismMoM131', 'werewolvesEliteHeroismMoM131', 'undeadFlameBladeNormalMoM131', 'undeadRefusedPhantomWarriorsMoM131', 'undeadRefusedSkeletonsMoM131', 'zombiesCombatSummonedHolyWeaponRefusedCoM1', 'zombiesCombatSummonedFlameBladeRefusedCoM1', 'combatSummonedEnduranceRefusedCoM1', 'combatSummonedIronSkinCombatCastCoM1', 'summonWindWalkingRefusedMoM131', 'summonGiantStrengthCombatCastMoM131'] },
      { name: 'Stone Skin / Iron Skin', keys: ['stoneSkinDef', 'ironSkinDef', 'ironSkinDefCoM2', 'ironSkinReachesPermanentFantasticCoM2', 'ironSkinStoneSkinNoStack'] },
      { name: 'Stoning gaze', keys: ['stoningGazeBasic', 'stoningGazeMultiFig', 'stoningGazeStrengthZeroNoKill', 'stoningGazeBilateral', 'stoningGazeImmunity', 'stoningGazeMagicImmunity'] },
      { name: 'Stoning touch', keys: ['stoningTouchBasic', 'stoningImmunity', 'stoningMagicImmunity', 'stoningHighRes', 'stoningMultiFig'] },
      { name: 'Teleporting', keys: ['innateTeleportingWallOfFireMoM131'] },
      { name: 'Thrown', keys: ['thrownBasic'] },
      { name: 'True Sight', keys: ['trueSightNegatesIllusion', 'trueSightRangedToHitWarlord', 'trueSightBreathUnaffectedWarlord', 'trueSightThrownUnaffectedWarlord', 'trueSightRefusedByInnateIllusionImmunityWarlord', 'trueSightAdmittedBesideCalculatedUndeadWarlord'] },
      { name: 'Terror', keys: ['terrorMeleeHitCoM2'] },
      { name: 'Undead', keys: ['undeadDeathImmunity131', 'undeadBypassesWeaponImmunity', 'undeadTriggersBless'] },
      { name: 'Vertigo', keys: ['vertigoMeleeHitMoM', 'vertigoRangedHitMoM', 'vertigoDefenseMoM', 'vertigoImmolationDefenseMoM', 'vertigoWallOfFireDefenseMoM'] },
      { name: 'Wall of Fire', keys: ['wallOfFireBasic', 'wallOfFireMultiFig', 'wallOfFireMagicImmunity', 'wallOfFireRighteousness', 'wallOfFireFireImmunity', 'wallOfFireNotRanged', 'wallOfFireAfterThrown', 'wallOfFireAfterGazeCounter', 'wallOfFireAfterThrownAndGaze', 'wallOfFireBilateralGaze', 'wallOfFireLifeStealHealMoM131', 'wallOfFireReturnLifeStealMoM131', 'wallOfFireReturnFearMoM131', 'wallOfFireReturnLifeStealCP160', 'wallOfFireReturnFearCP160'] },
      { name: 'Water Walking', keys: ['waterWalkingCastDefenderMoM131', 'waterWalkingCastAttackerMoM131', 'summonedEarthElementalWaterCombatMoM131', 'summonedEarthElementalWaterCombatCP160', 'combatSummonedEarthElementalWaterCombatCoM1', 'combatSummonedAirElementalWaterCombatCoM1', 'combatSummonedPhantomWarriorsWaterCombatCoM1', 'walkingUnitWaterCombatRefusedCoM2', 'waterWalkingWaterAttackerCoM2', 'waterWalkingSpellWaterAttackerCoM2', 'catapultSummonedOnSeaRefusedWarlord'] },
      { name: 'Wind Walking', keys: ['windWalkingDefenderOutOfReachMoM131', 'windWalkingAttackerFlierNoDamageMoM131', 'windWalkingWaterAttackerMoM131', 'windWalkingWaterDefenderMoM131', 'allyWindWalkingWaterAttackerMoM131', 'allyWindWalkingWaterDefenderMoM131', 'windWalkingDefenderCP160', 'windWalkingAttackerFlierOutOfReachCP160', 'windWalkingWaterAttackerCP160', 'windWalkingWaterDefenderCP160', 'allyWindWalkingWaterAttackerCP160', 'allyWindWalkingWaterDefenderCP160', 'windWalkingWaterDefenderCoM2', 'windWalkingSpellWaterDefenderCoM2', 'allyWindWalkingBlessWaterAttackerCoM2', 'allyWindWalkingWerewolvesWaterAttackerCoM2', 'allyWindWalkingWaterDefenderCoM2', 'allyWindWalkingWaterAttackerWarlord', 'allyWindWalkingWaterDefenderWarlord'] },
      { name: 'Warp Creature', keys: ['warpAttackMelee', 'warpAttackNotRangedMoM', 'warpDefenseHalfMoM', 'warpResistSetsToZero', 'warpResistMagicSurvives'] },
      { name: 'Warp Reality', keys: ['warpRealityBasic', 'warpRealityChaosExempt', 'warpRealityChaosRaceMoM131', 'warpRealityChaosRaceCP160', 'warpRealityChaosRaceCoM1', 'warpRealityChaosChannelsExempt', 'warpRealityChaosChannelsUndeadExemptCoM2', 'warpRealityChaosExemptAtBlockWarlord', 'warpRealityDoesNotReachImmolationWarlord', 'warpRealityDoesNotReachImmolationMoM', 'warpRealityMagicImmunityNotExempt', 'warpRealityBothSides', 'warpRealityFloorAt10', 'warpRealityRanged'] },
      { name: 'Weakness', keys: ['weaknessMeleePenalty', 'weaknessMissileRangedPenalty', 'weaknessThrownNotAffected131', 'weaknessBoulderNotAffected'] },
      { name: 'Weapon Immunity', keys: ['weaponImmunityMelee', 'weaponImmunityMagicWeapon', 'weaponImmunityFantastic', 'weaponImmunityUndead131', 'weaponImmunityBlackChannels131', 'weaponImmunityCcDefense131', 'weaponImmunityCcFlight131', 'weaponImmunityCcFireBreath131', 'weaponImmunityHero', 'weaponImmunityCounter', 'weaponImmunityThrown131', 'weaponImmunityRangedMissile', 'weaponImmunityRangedMagic'] },
      { name: 'Web', keys: ['webbedFlyingDefenderMoM131', 'webbedFlyingAttackerMoM131', 'webbedAttackerHasMovementMoM131', 'webbedNonCorporealRefusedMoM131', 'webbedFlightDefenderMoM131', 'webbedFlightAttackerWaterCombatMoM131', 'webbedFlightDefenderWaterCombatMoM131', 'webbedCcFlightAttackerWaterCombatMoM131', 'webbedFlyingDefenderCoM2', 'webbedMagicImmuneDefenderCoM2', 'webbedNonCorporealRefusedCoM2', 'webbedAttackerHasMovementCoM2'] },
      { name: 'Frozen', keys: ['frozenFlyingDefenderCoM2', 'frozenColdImmuneRefusedCoM2', 'frozenImmolationRefusedCoM2', 'frozenNonCorporealRefusedCoM2', 'frozenMagicImmuneRefusedCoM2', 'frozenAttackerRefusedCoM2', 'frozenAttackerRefusedWarlord', 'frozenColdImmuneFlierRefusedWarlord', 'frozenFlyingDefenderWarlord'] },
      { name: 'Buried', keys: ['buriedDefenderIrrecoverableCoM2', 'buriedAttackerRefusedCoM2', 'buriedNormalUnitRefusedCoM2', 'buriedIntactWallRefusedCoM2', 'buriedDamagedWallAttackerRefusedCoM2', 'buriedAttackerRefusedWarlord', 'buriedMinus10ToDefendWarlord', 'buriedFlierRefusedWarlord', 'buriedNoDefenseRefusedWarlord', 'buriedDefenseOneIrrecoverableWarlord', 'buriedIntactWallRefusedWarlord', 'buriedDamagedWallWarlord', 'buriedTransportNotInCombatWarlord'] },
      { name: 'Wraith Form', keys: ['wraithFormGrantsWeaponImmunity', 'wraithFormBypassesWIMoM'] },
    ],
  },
  {
    name: 'Predefined units tests',
    subs: [
      {
        name: 'Basic matchups',
        keys: ['predefBarbSwordsVsSpears', 'predefLongbowmenVsOrcSpears', 'predefWarBearsVsDwarvenHalberdiers', 'predefGreatDrakeVsHydra', 'predefDeathKnightsVsPaladins', 'predefChaosSpawnVsUnicorns'],
      },
      {
        name: 'Roster ability wiring',
        keys: ['predefPhantomWarriorsVsPaladins', 'predefPhantomWarriorsVsStoneGiantCoM', 'regenerationDamageAtClickMoM131', 'regenerationMaxHpMinusOneMoM131'],
      },
    ],
  },
  {
    name: 'Artificial CoM / CoM2 tests',
    subs: [
      {
        name: 'Angelic Guardians',
        keys: ['angelicGuardiansGrantsExorciseRegularWarlord', 'angelicGuardiansLifeTierWarlord', 'angelicGuardiansLifeHeroTierWarlord', 'angelicGuardiansImprovesExistingExorciseWarlord', 'angelicGuardiansFantasticChaosNotBuffedWarlord', 'angelicGuardiansImprovesExistingExorciseOnChaosWarlord', 'angelicGuardiansUsesBaseFantasticGateWarlord', 'angelicGuardiansSpiritLinkedChaosWarlord'],
      },
      {
        name: 'Animate Dead',
        keys: ['animatedAttackAndToHitCoM', 'animatedBypassesWeaponImmunityCoM', 'animatedBreathBonusCoM2', 'animatedMagicImmuneAttackerRefusedCoM2', 'animatedDoomGazeUnchangedCoM2', 'animatedGrantsWeaponImmunityCoM', 'animatedEarlierCrusadeLevelDroppedCoM1', 'animatedEarlierKeepsEnduranceCoM1', 'animatedEarlierIgnoresUndeadMarkerCoM1', 'animatedRefusedAfterBloodLustStageCoM1', 'animatedCombatSummonedDefenderRefusedCoM1', 'everyRequestMarkedDefenderCoM1', 'exorciseAnimatedCoM2'],
      },
      {
        name: 'Artificer',
        keys: ['artificerMechanicalMeleeWarlord', 'artificerFantasticRefusedWarlord', 'artificerMechanicalRangedWarlord', 'artificerMechanicalDefenseWarlord', 'artificerMechanicalResistanceWarlord', 'artificerMagicWeaponBypassesWIWarlord', 'artificerNoBonusForNonMechanicalWarlord', 'artificerSkipsThrownAndBreathWarlord', 'artificerDoomGazeUnchangedWarlord'],
      },
      {
        name: 'Ballistics Training (Warlord)',
        keys: ['ballisticsTrainingRangedWarlord', 'ballisticsTrainingThrownWarlord'],
      },
      {
        name: 'Beat of Swiftness (Warlord)',
        keys: ['beatOfSwiftnessArmorPenaltyWarlord'],
      },
      {
        name: 'Berserk (Warlord)',
        keys: ['berserkWarlordPlus15ToHit', 'berserkWarlordArmorPenalty'],
      },
      {
        name: 'Bad Moon',
        keys: ['badMoonCoM1ReachesFantastic'],
      },
      {
        name: 'Black Prayer',
        keys: ['blackPrayerDoomGazeUnchangedCoM2'],
      },
      {
        name: 'Bombs&Grenades',
        keys: ['bombsGrenadesWarlord', 'bombsGrenadesAfterFieryFuryWarlord', 'bombsGrenadesAfterCombatConversionWarlord', 'bombsGrenadesReadsPermanentMeleeAfterRebuildWarlord', 'bombsGrenadesSkipsApotheosisPermanentFantasticWarlord', 'bombsGrenadesSapiensLabelKeepsGrantThroughApotheosisWarlord', 'bombsGrenadesSpiritLinkLabelSurvivesApotheosisWarlord', 'bombsGrenadesSpiritLinkLabelNeedsBaseFantasticWarlord'],
      },
      {
        name: 'Conjuring Pact nausea (Warlord)',
        keys: ['nauseaMinus10ToHit', 'nauseaMinus10ToDefend', 'nauseaReadsIdentityAtItsOwnBlockWarlord', 'nauseaSpiritLinkTakesFantasticArmWarlord', 'nauseaReachesHeroWarlord'],
      },
      {
        name: 'Magic Immunity curse gating',
        keys: ['magicImmunityGatesWeakness', 'magicImmunityGatesBlackSleep', 'magicImmunityGatesShatter', 'magicImmunityGatesVertigo', 'magicImmunityGatesWarpAttack', 'magicImmunityGatesMindStorm', 'illusionImmunityGatesMindStorm', 'illusionImmunityGatesVertigo', 'magicImmunityGatesNausea', 'temporalTwistBypassesMagicImmunity', 'blackPrayerBypassesMagicImmunity'],
      },
      {
        name: 'Blaze of Glory (Warlord)',
        keys: ['blazeOfGloryArmorToMeleeWarlord', 'blazeOfGloryArmorPiercingWarlord', 'blazeOfGloryZeroesEnchantmentArmorWarlord', 'blazeOfGloryRangedToThrownWarlord', 'blazeOfGloryFollowsRustWarlord', 'blazeOfGloryCarriesRangedlessLionheartWarlord', 'blazeOfGloryCarriesWeaknessThrownPenaltyWarlord', 'blazeOfGloryCarriesWeaknessRangedPenaltyWarlord', 'blazeOfGloryCarriesMindStormRangedPenaltyWarlord', 'blazeOfGloryCarriesNoBombsGrenadesGrantWarlord', 'blazeOfGloryThrownReadsHolyWeaponToHitWarlord', 'blazeOfGloryHeroUnaffectedWarlord', 'blazeOfGloryReadsBerserkArmorWarlord', 'shadowStrikeReadsPreBlazeMeleeWarlord'],
      },
      {
        name: 'Blazing Eyes',
        keys: ['blazingEyesChaosCreatureGetsDoomGazeCoM2', 'blazingEyesChaosCreatureUpgradesDoomGazeCoM2', 'blazingEyesChaosChannelsEligibleCoM2', 'blazingEyesReachesChaosChannelsUndeadCoM2', 'blazingEyesLandsAfterFocusMagicCoM2', 'chaosEmbraceLandsAfterFocusMagicWarlord', 'blazingEyesNonChaosNoUpgradeCoM2', 'blazingEyesTwoHoldersConjureFourCoM2', 'chaosEmbraceThreeHoldersRaiseDoomGazeWarlord', 'blazingEyesReachesDefenderCoM2'],
      },
      {
        name: 'Blazing March',
        keys: ['blazingMarchFlameBladeStacksCoM2', 'blazingMarchMeleeCoM1', 'blazingMarchMeleeCoM2', 'blazingMarchMissileIgnoresWICoM2', 'blazingMarchThrownIgnoresWIWarlord', 'blazingMarchThrownNotBoostedCoM2', 'blazingMarchThrownWarlord'],
      },
      {
        name: 'Blood Lust',
        keys: ['bloodLustBypassesWeaponImmunityCoM2', 'bloodLustDoesNotBypassWeaponImmunityWarlord', 'bloodLustDoublesVsNormalCoM', 'bloodLustDoomGazeUndoubledCoM2', 'bloodLustFantasticBecomesDeathRealmCoM2', 'bloodLustHeroTargetCoM2', 'bloodLustDoublesThrownCoM2', 'bloodLustDoesNotDoubleFireBreathCoM2', 'bloodLustLightningBreathUndoubledWarlord', 'bloodLustMagicalRangedUndoubledWarlord', 'bloodLustNoDoubleVsFantasticCoM', 'bloodLustNotUndeadWarlord', 'bloodLustPhysicalRangedUndoubledCoM2', 'bloodLustThrownCoM1MeleeOnly', 'bloodLustThrownCoM2', 'bloodLustThrownFantasticTargetCoM2', 'bloodLustThrownWarlord', 'bloodLustVulnerableToExorciseCoM2'],
      },
      {
        name: 'Blood Sucker',
        keys: ['bloodsuckerBasicMeleeWarlord', 'bloodsuckerMultiFigCapWarlord', 'bloodsuckerArmorBlocksAllNoTriggerWarlord', 'bloodsuckerThrownMeleeDoubleTriggerWarlord', 'bloodsuckerHasteDoublesWarlord', 'bloodsuckerRangedWarlord', 'bloodsuckerCapAtRemHPWarlord', 'bloodsuckerCounterAttackWarlord'],
      },
      {
        name: 'Breakthrough',
        keys: ['breakthroughLiveFantasticStillNormalCoM2', 'breakthroughLiveFantasticStillNormalWarlord', 'breakthroughRefusedByDestinyPermanentFantasticCoM2', 'breakthroughReachesSpiritLinkedFantasticWarlord', 'breakthroughMeleeCoM2', 'breakthroughNormalAddsNoDefenseCoM2', 'breakthroughNonCorporealAttackWarlord', 'breakthroughNonCorporealDefenseCoM2', 'breakthroughNormalRefusedOnFantasticCoM2'],
      },
      {
        name: 'Cause Fear',
        keys: ['fearDefenderPenaltyCoM', 'fearDefenderPenaltyCoM2'],
      },
      {
        name: 'Chaos Channels (modern cast)',
        keys: ['ccFireBreathRefusedOnFireBreatherCoM2', 'ccFireBreathRefusedOnFireBreatherWarlord', 'ccFireBreathRefusedOnRangedCoM2', 'ccFlightRefusedOnFlyerWarlord', 'ccDefenseRefusedFantasticCoM2', 'ccDefenseAdmittedNormalCoM2', 'ccDefenseBeforeFireBreathCoM2', 'ccDefenseBeforeSpiritLinkRefusedWarlord', 'ccDefenseRefusedFantasticWarlord'],
      },
      {
        name: 'Chaos Surge',
        keys: ['chaosSurgeBreathCoM2', 'chaosSurgeMeleeCoM2', 'chaosSurgeNonChaosNoBonusCoM2', 'chaosSurgeRangedCoM2', 'chaosSurgeReachesChaosChannelsUndeadCoM2', 'chaosSurgeResistanceCoM2', 'chaosSurgeStackingCoM2'],
      },
      {
        name: 'Clairvoyance (Warlord)',
        keys: ['clairvoyanceForestToHitWarlord'],
      },
      {
        name: 'Colossal Strength',
        keys: ['colossalStrengthMeleeWarlord', 'colossalStrengthPhysicalRangedWarlord', 'colossalStrengthThrownWarlord', 'colossalStrengthMagicRangedNoBonusWarlord', 'colossalStrengthScalesBuffedMeleeWarlord', 'colossalStrengthScalesAfterRustWarlord', 'colossalStrengthScalesBuffedRangedWarlord'],
      },
      {
        name: 'Destiny',
        keys: ['destinyAfterLuckyStarWarlord', 'destinyDefenseAndHealthCoM2', 'destinyFireBreathDoublesCoM2', 'destinyGrantsSupernaturalCoM2', 'apotheosisKeepsWeaponMaterialWarlord', 'spiritLinkApotheosisKeepsPermanentFantasticWarlord', 'destinyLightningBreathDoublesCoM2', 'destinyMeleeRemovesLevelsCoM2', 'destinyRangedDoublesBaseCoM2', 'destinyResistanceAndHpCoM2', 'destinyThrownDoublesCoM2', 'destinyRefusedOnPermanentFantasticCoM2', 'apotheosisRefusedOnPermanentFantasticWarlord', 'badMoonSkipsDestinyPermanentFantasticCoM2', 'goodMoonSkipsDestinyPermanentFantasticCoM2', 'natureConjunctionSeesDestinyPermanentFantasticCoM2'],
      },
      {
        name: 'Destruction',
        keys: ['destructionWholeUnitCoM2', 'destructionPerAttackerFigureCoM2', 'destructionSaveModifierCoM2', 'destructionMagicImmunityCoM2', 'destructionHighResistanceCoM2', 'destructionRangedMagicCoM2', 'destructionRangedMagicWarlord', 'destructionBlessCoM2', 'destructionBlessWarlord', 'destructionDeathImmunityNoProtectionCoM2', 'destructionFiguresMoM131', 'destructionResistElements131', 'destructionElementalArmor131', 'destructionMagicImmunity131', 'destructionBless131', 'destructionGaze131', 'destructionFiguresCP160', 'destructionFlatDamageCoM1', 'destructionFloorCoM1'],
      },
      {
        name: 'Discipline',
        keys: ['combatDisciplineNegateSavesFromLethalFirstStrikeCoM2', 'combatDisciplineNegateClearedByHierophanyWarlord', 'disciplineRefusedAfterDestinyCoM2', 'disciplineCastReachesHeroWarlord', 'disciplineCastRefusedOnHeroCoM2', 'disciplineCastRefusedOnPermanentFantasticCoM2', 'disciplineCastRefusedOnPermanentFantasticWarlord', 'overlandDisciplineDefenseNormalCoM2', 'overlandDisciplineDefenseRegularCoM2', 'overlandDisciplineVeteranMagicRangedNoBonusCoM2', 'overlandDisciplineVeteranMeleeCoM2', 'overlandDisciplineVeteranMissileCoM2'],
      },
      {
        name: 'Dishearten Prophesy',
        keys: ['disheartenProphecyResistanceWarlord', 'disheartenProphecyCardADefenderWarlord'],
      },
      {
        name: 'Divine Protection',
        keys: ['divineProtectionLuckyToHitWarlord', 'divineProtectionLuckyResistanceWarlord', 'divineProtectionDeathImmunityWarlord', 'divineProtectionRefusedFantasticWarlord', 'divineProtectionAfterSpiritLinkFantasticWarlord'],
      },
      {
        name: 'Energy Weaponry',
        keys: ['energyWeaponryMeleeWarlord', 'energyWeaponryRangedUnaffectedWarlord', 'energyWeaponrySkipsApotheosisPermanentFantasticWarlord'],
      },
      {
        name: 'Endurance',
        keys: ['enduranceDefenseCoM', 'enduranceHpBonusCoM2', 'enduranceHpMinimumCoM2'],
      },
      {
        name: 'Eternal Night',
        keys: ['eternalNightDarknessCoM', 'eternalNightDoubleDarknessCoM2', 'eternalNightEnemyLifeResistanceCoM2', 'eternalNightOthersResistanceCoM2', 'eternalNightEnemyResistanceCoM', 'eternalNightOthersStackCoM1', 'eternalNightDoubleDarknessReachesChaosChannelsUndeadNoHealCoM2', 'eternalNightEnemyResistanceExemptsChaosChannelsUndeadNoHealCoM2', 'eternalNightEnemyResistanceStaysScalarChaosChannelsUndeadNoHealCoM', 'eternalNightEnemyPoorSightWarlord', 'eternalNightMagicRangedWarlord', 'eternalNightDeathUnitNoPoorSightWarlord', 'eternalNightPoorVisionReadsRealmAtItsOwnBlockWarlord', 'eternalNightNightGoblinsExemptWarlord', 'eternalNightGoblinBowmenNotExemptWarlord', 'eternalNightThrownUnaffectedWarlord'],
      },
      {
        name: 'Eye of Heaven',
        keys: ['eyeOfHeavenNegatesIllusion', 'eyeOfHeavenDisablesEnemyGaze', 'eyeOfHeavenTrueSightToHitWarlord'],
      },
      {
        name: 'Exorcise',
        keys: ['exorciseFantasticWarlord', 'exorciseNonFantasticImmuneWarlord', 'exorciseUndeadExtraPenaltyWarlord', 'exorciseUndeadRosterAngelWarlord', 'exorciseFantasticCoM1', 'exorciseUndeadCoM1', 'exorciseNormalRaceCoM1'],
      },
      {
        name: 'Focus Magic',
        keys: ['focusMagicBreathCoM2', 'focusMagicBreathIgnoresLiveStrengthCoM', 'focusMagicConvertsMissileCoM2', 'focusMagicConvertsZeroThrownCoM', 'focusMagicFloorsTypelessSlotCoM', 'focusMagicStoningGazeCoM', 'focusMagicPreservesLowMissileCoM2', 'focusMagicConvertsThrownCoM2', 'focusMagicDoomGazeBoostCoM2', 'focusMagicDoomGazeRangedBranchCoM2', 'focusMagicCreatedRangedNoLevelBonusCoM2', 'focusMagicRetypeBlocksLionheartCoM', 'focusMagicGrantsRangedCoM2', 'focusMagicMagicRangedCoM2'],
      },
      {
        name: 'Fortification',
        keys: ['fortificationRangedWarlord', 'fortificationBreathWarlord', 'fortificationLargeShieldUpgradeWarlord', 'fortificationRestoresRustedLargeShieldWarlord'],
      },
      {
        name: 'Goblin Pox',
        keys: ['goblinPoxNonGoblinMeleeWarlord', 'goblinPoxNonGoblinRangedWarlord', 'goblinPoxNonGoblinArmorWarlord', 'goblinPoxNonGoblinResistanceWarlord', 'goblinPoxGoblinMilderWarlord', 'goblinPoxFromDefenderPoxbearersWarlord', 'goblinPoxOffCardRosterRangedWarlord', 'goblinPoxGoblinRangedMilderWarlord', 'goblinPoxGoblinResistanceWarlord'],
      },
      {
        name: 'Goblin Warboss',
        keys: ['allyWarbossGoblinToHitWarlord', 'allyGoblinsWarbossCapWarlord', 'poxHostWithoutAllyGoblinsRefusedWarlord', 'poxHostCountedAmongAllyGoblinsWarlord'],
      },
      {
        name: 'Great Unbinding',
        keys: ['greatUnbindingToHitWarlord', 'greatUnbindingToBlockWarlord', 'greatUnbindingResistanceWarlord', 'greatUnbindingNonFantasticUnaffectedWarlord', 'greatUnbindingSpiritLinkExemptWarlord', 'greatUnbindingLiveFantasticWarlord', 'greatUnbindingUndeadFlagWarlord', 'greatUnbindingOwnHolderExemptWarlord'],
      },
      {
        name: 'Guardian',
        keys: ['guardianNeedsCityCoM2', 'guardianToDefendCoM2', 'guardianToHitCoM', 'lordProtectorOverlandDefenderWarlord', 'lordProtectorStrategicAttackerWarlord', 'lordProtectorCityOfHomeRaceWarlord', 'lordProtectorCityOfAnotherRaceWarlord'],
      },
      {
        name: 'Haste',
        keys: ['hasteIndependentFearSampleCoM2'],
      },
      {
        name: 'Hierophany',
        keys: ['hierophanyHalvesDefenseWarlord', 'hierophanyRefusedAboveEveryFaceWarlord', 'hierophanyStripsWeaponImmunityWarlord', 'hierophanyStripsTeleportingWallOfFireWarlord', 'hierophanyStripsMergingWallOfFireWarlord', 'wallOfFireSkipsTeleportingWarlord', 'hierophanyStripsMagicImmunityWarlord', 'hierophanyStripsCastMagicImmunityWarlord', 'hierophanyAdmitsBlackSleepMagicImmuneWarlord', 'hierophanyAdmitsShatterMagicImmuneWarlord', 'hierophanyAdmitsWeaknessMagicImmuneWarlord', 'magicImmunityRefusesWeaknessCastWarlord', 'hierophanyAdmitsWarpAttackMagicImmuneWarlord', 'hierophanyAdmitsMindStormIllusionImmuneWarlord'],
      },
      {
        name: 'Hillfort',
        keys: ['hillfortMissileWarlord', 'hillfortMeleeUnaffectedWarlord', 'hillfortStrippedByHierophanyWarlord'],
      },
      {
        name: 'Holy Armor',
        keys: ['holyArmorLowDefCoM2'],
      },
      {
        name: 'Inner Power',
        keys: ['innerPowerFireImmunityMeleeCoM2', 'innerPowerLightningResistRangedCoM2', 'innerPowerDefenseCoM2', 'innerPowerResistanceCoM2', 'innerPowerNoTraitNoBonusCoM2', 'innerPowerBreathNotThrownCoM2', 'innerPowerDoomGazeUnchangedCoM2'],
      },
      {
        name: 'Insulation',
        keys: ['insulationFireImmunityWarlord', 'insulationLightningResistWarlord', 'insulationEnablesInnerPowerWarlord'],
      },
      {
        name: 'Land Linking',
        keys: ['raiseDeadClearsLandLinkingCoM', 'landLinkingFantasticMeleeCoM', 'landLinkingAfterMysticSurgeRealmCoM', 'landLinkingFantasticBreathCoM2', 'landLinkingFantasticDefenseCoM2', 'landLinkingFantasticMeleeCoM2', 'landLinkingNormalNoBonusCoM2'],
      },
      {
        name: 'Level ladder gates',
        keys: ['levelRangedGateZeroStrengthCoM2', 'levelRangedGateZeroStrengthWarlord', 'levelThrownGateBaseRecordWarlord', 'levelThrownGateHeroCalculatedWarlord', 'wandererRosterRangedTypeWarlord'],
      },
      {
        name: 'Lightning Resist',
        keys: ['lightningResistCancelsAPBreathCoM2', 'lightningResistCancelsAbilityAPBreathCoM2', 'lightningResistCancelsAPLightningBoltRangedCoM2', 'lightningResistKeepsAPMagicRangedCoM2', 'lightningResistCancelsAPLightningBoltRangedWarlord', 'lightningResistKeepsAPMagicRangedWarlord'],
      },
      {
        name: 'Lucky Star',
        keys: ['luckyStarAuraMeleeWarlord', 'luckyStarAllyMeleeWarlord', 'luckyStarCreatesMeleeWarlord', 'luckyStarCreatedMeleeSkipsCompiledAuraWarlord', 'luckyStarEnchantedUnitWarlord', 'luckyStarAuraResistanceWarlord', 'luckyStarAuraArmorWarlord', 'luckyStarAuraRangedWarlord', 'luckyStarAuraSkipsThrownAndBreathWarlord', 'luckyStarDoomGazeUnchangedWarlord'],
      },
      {
        name: 'Mechanical Expert',
        keys: ['mechanicalExpertToHitWarlord', 'mechanicalExpertToDefendWarlord', 'mechanicalExpertNoBonusForNonMechanicalWarlord', 'mechanicalExpertRebuildMakesMechanicalWarlord', 'mechanicalExpertRebuildHeroNoBonusWarlord'],
      },
      {
        name: 'Mislead/Misfortune',
        keys: ['misleadMisfortuneNormalMeleeCoM2', 'misleadMisfortuneNormalRangedCoM2', 'misleadMisfortuneNormalDefenseCoM2', 'misleadMisfortuneNormalResistanceCoM2', 'misleadMisfortuneHeroAffectedCoM2', 'misleadRefusedDeathImmuneCoM2', 'misleadRefusedIllusionImmuneCoM2', 'misleadRefusedMagicImmuneCoM2', 'liabilityCastAdmittedWarlord', 'liabilityRefusedIllusionImmuneWarlord'],
      },
      {
        name: 'Exaltation',
        keys: ['exaltationCustomFantasticAttackerCoM1', 'exaltationBonusHpCoM2', 'exaltationAmplifierCoM2', 'exaltationFiguresCoM2'],
      },
      {
        name: 'Mystic Surge',
        keys: ['mysticSurgeDefenseBonusCoM1', 'mysticSurgeThenSurvivalInstinctCoM1', 'mysticSurgeDefenseBonusCoM2', 'mysticSurgeDefenseBonusWarlord', 'mysticSurgeBesideChaosChannelsDefenseWarlord', 'mysticSurgeFantasticAndToDefendCoM2', 'mysticSurgeRefusesShatterOnAttackerCoM2', 'mysticSurgeRefusesShatterOnDefenderCoM2', 'mysticSurgeResistPenaltyCoM2'],
      },
      {
        name: 'Green Conjunction',
        keys: ['natureConjunctionCoM1FantasticResistance', 'natureConjunctionCoM1DeathExcluded', 'natureConjunctionCoM1ReadsLiveRaceByte', 'natureConjunctionCoM1NoAttackWrite'],
      },
      {
        name: 'Nature Link',
        keys: ['natureLinkBeforeSpiritLinkClearWarlord', 'natureLinkFantasticMeleeWarlord', 'natureLinkNormalResistanceWarlord', 'natureLinkSpiritLinkAssertsFantasticWarlord'],
      },
      {
        name: 'Orihalcon',
        keys: ['orihalconMagicRangedBonusCoM2', 'orihalconResBonusCoM2', 'orihalconNoMissileBonusCoM2', 'orihalconFocusMagicConvertedCoM2', 'orihalconRefusedNormalWeaponCoM2', 'orihalconResistanceCoM1', 'orihalconMagicRangedCoM1', 'orihalconRefusedNormalWeaponCoM1', 'orihalconRefusedFantasticCoM1', 'orihalconWerewolvesClearedCoM1', 'orihalconZombiesKeptCoM1'],
      },
      {
        name: 'Planewalking',
        keys: ['planewalkingTacticianFirstStrikeWarlord'],
      },
      {
        name: 'Pneuma Field',
        keys: ['pneumaFieldWarlord', 'pneumaFieldStacksLifeStealWarlord'],
      },
      {
        name: 'Prayer / High Prayer (Warlord stacking)',
        keys: ['warlordPrayerStackAtk', 'warlordPrayerStackDef', 'warlordPrayerStackRes', 'warlordPrayerStackToHitNoStack', 'warlordPrayerStackToBlockNoStack', 'com2PrayerHpSupersedes'],
      },
      {
        name: 'Obsolescence Rearmament',
        keys: ['obsolescenceXenoveterinaryArmorcladFantasticWarlord', 'obsolescenceBeamWeaponsMechanicalWarlord'],
      },
      {
        name: 'Psycho Force',
        keys: ['psychoForceWarlord'],
      },
      {
        name: 'Radio',
        keys: ['radioToHitWarlord', 'radioSkipsApotheosisPermanentFantasticWarlord'],
      },
      {
        name: 'Rage',
        keys: ['rageMeleePreCombatLossWarlord', 'rageRangedPreCombatLossWarlord', 'rageDynamicCounterFirstStrikeWarlord'],
      },
      {
        name: 'Rally',
        keys: ['rallyResistanceWarlord'],
      },
      {
        name: 'Received auras (Warlord)',
        keys: ['receivedHolyMeleeWarlord', 'receivedHolyProviderMaxWarlord', 'receivedResistanceToAllWarlord'],
      },
      {
        name: 'Specialist Masteries (Warlord)',
        keys: ['specialistLifeMasteryWarlord'],
      },
      {
        name: 'Combat globals (Warlord)',
        keys: ['nodeAuraNatureWarlord', 'sorceryNodeWithoutItsAuraRefusedWarlord', 'sorceryNodeWithoutItsAuraAdmittedWarlord', 'sorceryNodeWithItsAuraWarlord', 'nodeAuraOnLandWarlord', 'chaosConjunctionImmolationWarlord', 'goodMoonSkipsApotheosisWarlord', 'goodMoonNormalWarlord', 'natureConjunctionSeesApotheosisWarlord', 'natureConjunctionSkipsSpiritLinkWarlord', 'badMoonNormalWarlord'],
      },
      {
        name: 'Holder counts (Warlord)',
        keys: ['chaosSurgeTwoHoldersWarlord', 'hurricaneTwoHoldersRangedWarlord'],
      },
      {
        name: 'Spell Ward',
        keys: ['spellWardChaosCoM1', 'spellWardNatureCoM1', 'spellWardSorceryCoM1', 'spellWardLifeCoM1', 'spellWardDeathCoM1', 'spellWardDeathWrongRealmCoM1'],
      },
      {
        name: 'Rebuild',
        keys: ['rebuildMeleeWarlord', 'rebuildArmorWarlord', 'rebuildArmorPiercingWarlord', 'rebuildHeroCcDefenseLionheartWarlord', 'rebuildDeathImmunityWarlord', 'rebuildIllusionImmunityWarlord', 'rebuildMechanicalTooLateForArtificerWarlord', 'rebuildBaseDeathImmunitySkipsCauseFearWarlord', 'rebuildEndsClergyForSanctifyWarlord'],
      },
      {
        name: 'Reinforce Magic',
        keys: ['reinforceMagicResistanceCoM2', 'reinforceMagicMagicRangedCoM2', 'reinforceMagicMissileNoBonusCoM2', 'reinforceMagicFocusConvertedCoM2', 'reinforceMagicResistanceWarlord'],
      },
      {
        name: 'Resolution sequences',
        keys: ['charmedPoisonCoM2', 'illusionCityWallsCoM2', 'cityWallsAfterWarpDefenseCoM2', 'cityWallsAfterBlazeOfGloryWarlord', 'cityWallsNoBonusWhenBothInsideCoM2', 'cityWallsProtectsInitiatorOnCounterattackCoM2', 'cityWallsProtectsRecipientAcrossWallCoM2', 'cityWallsProtectsRecipientAcrossWallWarlord', 'cityWallsDamagedWarlord', 'weaponImmunityAfterMissileImmunityCoM2', 'noFigureStandingCoM1'],
      },
      {
        name: 'Revenant',
        keys: ['revenantGrantsDeathTouchWarlord', 'revenantDeathTouchOnThrownWarlord', 'revenantDeathTouchNotRangedWarlord', 'revenantOverwritesStrongerDeathTouchWarlord', 'revenantClearsIntrinsicRangedDeathTouchWarlord', 'revenantGrantsUndeadImmunityWarlord', 'revenantUndeadTakesTrueLightPenaltyWarlord'],
      },
      {
        name: 'Ruler of Underworld',
        keys: ['rulerOfUnderworldBypassesWICoM2', 'rulerOfUnderworldPreservesMagicWICoM2', 'rulerOfUnderworldOtherStripsMagicWeaponCoM2'],
      },
      {
        name: 'Rust (Warlord)',
        keys: ['rustMeleePenaltyWarlord', 'rustPhysicalRangedPenaltyWarlord', 'rustBoulderRangedPenaltyWarlord', 'rustEliminatesThrownWarlord', 'rustEliminatesLargeShieldWarlord', 'rustFantasticUnaffectedWarlord', 'rustAppliesToSpiritLinkedFantasticWarlord', 'rustCalculatedAdmissionAfterSpiritLinkApotheosisWarlord', 'rustRefusedBySanctifiedClergyCalculatedFantasticWarlord'],
      },
      {
        name: 'Scoring options',
        keys: ['godsPlayDicesResistanceWarlord', 'godsPlayDicesRosterWarlord', 'uphillBattleAiAttackerToHitWarlord', 'uphillBattleCardADefenderToHitWarlord', 'uphillBattleCardBAttackerResistanceWarlord', 'uphillBattleResistanceWarlord', 'uphillBattleToHitWarlord'],
      },
      {
        name: 'Shadow Strike',
        keys: ['shadowStrikeAfterColossalWarlord', 'shadowStrikeGrantsThrownWarlord', 'shadowStrikeBoostsExistingThrownWarlord', 'shadowStrikeDoublePoisonWarlord', 'shadowStrikeFillsThrownFocusMagicVacatedWarlord', 'shadowStrikeGrantPrecedesNoBlazingMarchWarlord'],
      },
      {
        name: 'Soul Flay',
        keys: ['soulFlayMeleeRecruitWarlord', 'soulFlayMeleeScalesEliteWarlord', 'soulFlayRangedRecruitWarlord', 'soulFlayArmorRecruitWarlord', 'soulFlayResistanceRecruitWarlord', 'soulFlayWarlordRetortWarlord', 'soulFlayAfterApotheosisWarlord', 'soulFlayReachesSpiritLinkedFantasticWarlord'],
      },
      {
        name: 'Werewolves (Warlord)',
        keys: ['werewolvesWarlord', 'werewolvesIronSkinWarlord', 'werewolvesHolyWeaponWarlord'],
      },
      {
        name: 'Spell Ward (Warlord)',
        keys: ['spellWardChaosFantasticWarlord', 'spellWardWrongRealmWarlord', 'spellWardLifeAttackerToHitWarlord'],
      },
      {
        name: 'Spell Ward',
        keys: ['spellWardFantasticCoM2', 'spellWardNonFantasticCoM2', 'spellWardWrongRealmCoM2', 'spellWardSorceryCoM2', 'spellWardChaosReachesChaosChannelsUndeadCoM2', 'spellWardDeathRecoversRaisedChaosChannelsUndeadCoM2', 'spellWardLifeStaysScalarUnderUndeadCoM2'],
      },
      {
        name: 'Spirit Link',
        keys: ['spiritLinkExorciseImmuneWarlord', 'spiritLinkWeaponImmunityBypassWarlord', 'spiritLinkBlessNoBonusWarlord', 'spiritLinkResistanceWarlord', 'spiritLinkCastResetsLevelWarlord'],
      },
      {
        name: 'Stat derivation order',
        keys: ['warpBeforeColossalStrengthWarlord', 'holyBonusAfterWarpCoM2', 'holyBonusSkipsThrownCoM2', 'holyBonusReachesThrownCoM1', 'holyBonusReachesMissileCoM2', 'supremeLightReadsWarpedResistanceCoM2', 'supremeLightUnwarpedResistanceCoM2', 'holyBonusSkipsFocusCreatedRangedCoM2', 'supremeLightSkipsZeroedRangedCoM2', 'supremeLightSkipsBlazedRangedWarlord', 'holyArmorThresholdBeforeNodeAuraCoM2', 'eternalNightBeforeSupremeLightCoM1', 'zombiesToBlockByUnitTypeCoM', 'golemResistElementsByUnitTypeCoM2', 'golemElementalIntrinsicCoM1', 'golemElementalArmorCoM1', 'golemElementalBothCoM1', 'golemElementalArmorCoM2', 'golemElementalBothCoM2', 'golemElementalIntrinsicWarlord', 'rustKeepsElementalArmorWarlord', 'golemElementalArmorWarlord', 'golemElementalBothWarlord', 'ccFireBreathSeparatesThrownWarlord', 'weaponToHitReadsOwnRangedChannelWarlord', 'weaponToHitSkipsMagicRangedChannelWarlord', 'weaponMaterialRangedHasNoStrengthGateWarlord', 'weaponMaterialThrownReadsCalculatedFieldWarlord', 'weaponMaterialDosThrownHasNoStrengthGateMoM', 'weaponMaterialDosMissileHasNoStrengthGateMoM', 'weaponMaterialDosThrownHasNoStrengthGateCoM1', 'weaponMaterialDosMeleeGateIsLiveRecordCoM1', 'weaponMaterialDosSecondarySkippedByFocusMagicCoM1'],
      },
      {
        name: 'Spell Lock',
        keys: ['spellLockBlocksExorciseCoM1'],
      },
      {
        name: 'Supernatural',
        keys: ['supernaturalFloorBelowDefense80CoM2', 'supernaturalFloorWithheldAtDefense100CoM2'],
      },
      {
        name: 'Supreme Light',
        keys: ['casterSupremeLightCoM1', 'casterDemonSupremeLightCoM1', 'demonSummonGrantCoM1', 'demonSummonNoGrantCoM1', 'supremeLightLifeCreatureMeleeCoM', 'supremeLightCasterRangedCoM2', 'supremeLightDefenseFromResistanceCoM2', 'supremeLightNonEligibleNoBonusCoM2'],
      },
      {
        name: 'Survival Instinct',
        keys: ['survivalInstinctFantasticBonusCoM2', 'survivalInstinctTransformedEligibleCoM2', 'survivalInstinctSpiritLinkAssertsFantasticWarlord'],
      },
      {
        name: 'Tactician',
        keys: ['tacticianHeroAttackCoM2', 'tacticianHeroCcDefenseCoM2', 'tacticianHeroDefenseCoM2', 'tacticianHeroRangedCoM2', 'tacticianHeroResistanceCoM2', 'tacticianHeroThrownUnchangedCoM2', 'tacticianHeroCcDefenseCoM', 'tacticianNormalDefenseCoM', 'tacticianHeroCcDefenseWarpAttackWarlord', 'tacticianHeroDefenseWarlord', 'tacticianNonCorporealNegateFirstStrikeWarlord', 'tacticianRulerNegateFirstStrikeWarlord', 'tacticianTeleportingFirstStrikeWarlord', 'tacticianTeleportingFirstStrikeSurvivesHierophanyWarlord', 'tacticianTeleportingFirstStrikeClearedByBlazeOfGloryWarlord', 'tacticianWraithFormNegateFirstStrikeWarlord'],
      },
      {
        name: 'Temporal Twist',
        keys: ['temporalTwistStripsFirstStrikeWarlord', 'temporalTwistStripsNegateFirstStrikeWarlord', 'temporalTwistStripsTeleportingWarlord', 'temporalTwistTacticianRestoresNonCorporealNegateWarlord'],
      },
      {
        name: 'Transmute Equipment',
        keys: ['transmuteEquipmentHeroMeleeWarlord', 'transmuteEquipmentHeroRangedWarlord', 'transmuteEquipmentNonHeroAdamantiumWarlord', 'transmuteEquipmentNonHeroOrihalconResWarlord', 'transmuteEquipmentFantasticRefusedWarlord'],
      },
      {
        name: 'Type precedence',
        keys: ['bloodLustUndeadFlagRecoversChaosCoM2', 'ccDefenseClearedByDestinyCoM2', 'ccDefenseOverridesUndeadCoM1', 'ccFireBreathClearedByDestinyCoM2', 'ccFlightClearedByDestinyCoM2', 'ccFlightRefusedOnRosterFlyerCoM2', 'mysticSurgeKeepsUndeadExorcisePenaltyCoM2', 'raiseDeadRefusedOnUndeadCoM2'],
      },
      {
        name: 'Vampirism',
        keys: ['vampirismGrantsBloodSuckerWarlord', 'vampirismGrantsUndeadImmunityWarlord', 'vampirismUndeadNormalizationEnablesDarknessWarlord', 'vampirismThrownToMeleeTransferWarlord', 'vampirismRefusedOnFantasticWarlord'],
      },
      {
        name: 'Venom',
        keys: ['venomGrantsPoisonWarlord', 'venomBoostsExistingPoisonWarlord', 'venomGrantsPoisonImmunityWarlord'],
      },
      {
        name: 'Vertigo',
        keys: ['vertigoWallOfFireDefenseCoM'],
      },
      {
        name: 'Wall of Fire (Warlord)',
        keys: ['wallOfFireWarlordSingleFigure', 'wallOfFireWarlordDefenderBoostWarlord', 'wallOfFireRosterSpillWarlord'],
      },
      {
        name: 'Warp Creature',
        keys: ['warpAttackBeforeSupremeLightCoM', 'warpAttackHalvesGazeCoM', 'warpAttackBeforeTacticianCoM', 'warpDefenseBeforeSupremeLightCoM', 'warpDefenseSignedBeforeSupremeLightCoM', 'warpDefenseSignedBeforeTacticianCoM', 'shatterBeforeSupremeLightCoM', 'shatterCastAdmittedMoM131', 'shatterCastRefusedRealmRaceMoM131', 'shatterRefusedOnSummonedCatapultCoM1', 'shatterCustomCastCoM1', 'shatterCustomUndeadRefusedCoM1', 'warpAttackCustomCastCoM1', 'weaknessCastAdmittedMoM131', 'weaknessCastAdmittedMoM160', 'weaknessCastAdmittedCoM1', 'weaknessDeathImmunityRefusedMoM131', 'weaknessDeathImmunityBypassedCoM1', 'blackSleepCastAdmittedMoM160', 'blackSleepCastAdmittedCoM1', 'blackSleepDosSpellDamageDoomMoM131', 'weaknessCastAdmittedCoM2', 'weaknessCastAdmittedWarlord', 'blackSleepCastAdmittedCoM2', 'blackSleepCastAdmittedWarlord', 'blackSleepAttackerRefusedCoM2', 'blackSleepRefusedDeathImmuneCoM2', 'blackSleepRefusedByCalculatedUndeadWarlord', 'vertigoRefusedByCalculatedUndeadCoM2', 'warpDefenseCastAdmittedCoM2', 'shatterCastAdmittedCoM2', 'shatterCastRefusedFantasticCoM2', 'shatterCastAdmittedFantasticWarlord', 'shatterCastRefusedMagicImmunityWarlord', 'warpAttackCastAdmittedMoM131', 'warpResistCastAdmittedMoM131', 'warpAttackAndDefenseCastOneRecordMoM131', 'warpCastRefusedMagicImmunityMoM131'],
      },
      {
        name: 'Xenoveterinary',
        keys: ['xenoveterinaryReadsFantasticAtItsOwnBlockWarlord'],
      },
      {
        name: 'Zeal',
        keys: ['zealGrantsFirstStrikeWarlord', 'zealGrantsNegateFirstStrikeWarlord', 'zealStrippedByTemporalTwistWarlord', 'zealFirstStrikeClearedByBlazeOfGloryWarlord', 'zealNegateFirstStrikeClearedByHierophanyWarlord'],
      },
    ],
  },
  { name: 'Version differences tests', subs: [
      { name: 'CP 1.60 water battles', keys: ['navalMeleeCP160', 'navalShotCP160', 'navalCityRefusedCP160', 'navalCityRequestCP160', 'navalCityDamageTakenCP160', 'waterWalkingRefusedCP160', 'waterWalkingCastAttackerCP160'] },
      { name: 'CP 1.60 requests', keys: ['warpCreatureOutcomesCastCP160', 'shatterCastAdmittedCP160', 'webbedFlightDefenderCP160', 'blackPrayerCastCP160', 'berserkCastCP160', 'resistMagicBesideWraithFormCP160', 'blackChannelsRefusedChaosChannelsCP160', 'heroismAttackerCP160', 'heroismDefenderVeteranCP160', 'crusadeAddsLevelAttackerCP160', 'crusadeHitPointsCountLevelOnceCP160', 'crusadeUndeadNoHitPointsCP160', 'warlordRetortAddsLevelCP160', 'eldritchWeaponMeleeCP160', 'weaponKeptWerewolvesCP160', 'zombiesCP160', 'weaponKeptZombiesCP160', 'zombiesEldritchWeaponCP160', 'trueLightGlobalCP160'] },
      { name: 'CP 1.60 Eternal Night', keys: ['darknessGlobalCP160', 'eternalNightGlobalCP160', 'eternalNightBesideDarknessCP160', 'eternalNightHeavenlyLightCP160'] },
      { name: 'Bless', keys: ['blessMeleeFromDeath', 'blessMeleeFromDeathCoM2', 'blessMeleeFromChaos', 'blessMeleeFromChaosCoM2', 'blessMagicRangedDefMoM', 'blessMagicRangedNoDefCoM', 'blessMagicRangedNoDefCoM2', 'blessMagicRangedNoDefWarlord', 'blessFireBreathDefMoM', 'blessFireBreathDefCoM', 'blessImmolationDefMoM', 'blessImmolationDefCoM', 'blessResistBonusMoM', 'blessResistBonusCoM2', 'blessResistBonusWarlord'] },
      { name: 'Blood Lust', keys: ['bloodLustThrownCoM1MeleeOnly', 'bloodLustThrownCoM2'] },
      { name: 'Blur', keys: ['blurBasicMoM131', 'blurFixedMoM160', 'blurCoM2', 'blurCoM2CounterOwnSide', 'blurIllImmBugV131', 'blurIllImmDefenderFixed', 'blurIllImmAtkBugV131', 'blurIllImmFixed', 'blurPlusInvisCoM', 'blurPlusInvisCoM2v2', 'blurPlusInvisWarlord'] },
      { name: 'Cause Fear', keys: ['dualSourceFearCoM2', 'dualSourceFearWarlord', 'fearBasic', 'fearAttackerFixed', 'fearDefenderNoop', 'fearDefenderFixed', 'fearDefenderPenaltyCoM2', 'fearDefenderFixedFirstStrike'] },
      { name: 'Chaos Channels', keys: ['ccDefense131', 'ccDefenseFixed', 'ccFireBreathBasic', 'ccFireBreathAfterLevelMoM', 'ccFireBreathCoM', 'ccFireBreathReplacesThrown', 'ccFireBreathRejectsPositiveThrownCP', 'ccFireBreathRepeatsAtRecompute131', 'ccFireBreathRecomputeFixedCP', 'ccFireBreathCoexistsWithLightningCoM2', 'ccFireBreathCoexistsWithGazeCoM2', 'ccFireBreathRefusedOnFireBreatherCoM2', 'ccFireBreathRefusedOnFireBreatherWarlord'] },
      { name: 'Chaos Surge', keys: ['chaosSurgeThrownCoM', 'chaosSurgeThrownCoM2', 'chaosSurgeDoomGazeCoM', 'chaosSurgeDoomGazeCoM2', 'chaosSurgeChaosChannelsBreathMoM', 'chaosSurgeChaosChannelsBreathCoM', 'chaosSurgeChaosChannelsArmorMoM', 'chaosSurgeChaosChannelsArmorCP', 'chaosSurgeChaosChannelsArmorCoM'] },
      { name: 'Defense Rollover', keys: ['defRolloverWoundedCoM', 'defRolloverWoundedCoM2'] },
      { name: 'Elemental Armor / Resist Elements', keys: ['elementalPairDefenseCoM2', 'elementalPairResistanceCoM2', 'elementalPairDefenseWarlord', 'elementalPairResistanceWarlord', 'resistElementsMagicC', 'resistElementsNotVsMagicSMoM', 'resistElementsMagicRangedCoM2', 'resistElementsFireBreathMoM', 'resistElementsFireBreathCoM2', 'elemArmorNotVsMagicS', 'elemArmorMagicRangedCoM2'] },
      { name: 'Endurance', keys: ['enduranceEffectCoM', 'enduranceEffectCoM2'] },
      { name: 'Experience bonuses', keys: ['experienceChampionMeleeCoM2', 'experienceChampionMeleeWarlord', 'experienceUltraEliteThrownCoM2', 'experienceUltraEliteThrownWarlord', 'experienceChampionDefenseCoM2', 'experienceChampionDefenseWarlord', 'experienceUltraEliteToHitCoM2', 'experienceUltraEliteToHitWarlord', 'experienceChampionHpCoM2', 'experienceChampionHpWarlord'] },
      { name: 'First Strike', keys: ['firstStrikeCapCoM', 'firstStrikeCapCoM2', 'firstStrikeCapIgnoresThrownCoM', 'firstStrikeCapRemovedThrownCoM2', 'firstStrikeVsGazeLifeStealCoM1', 'firstStrikeGazeLifeStealRaisesHitsCoM1', 'firstStrikeGazeLifeStealRestoresFigureCoM1'] },
      { name: 'Flame Blade', keys: ['flameBladeMelee', 'flameBladeMeleeCoM2'] },
      { name: 'Focus Magic', keys: ['focusMagicDoomGazeCoM', 'focusMagicDoomGazeCoM2'] },
      { name: 'Haste', keys: ['hasteCastAdmittedMoM131', 'hasteCastAdmittedRangedMoM160', 'hasteCustomCastCoM1', 'hasteCastAdmittedCoM2', 'hasteCastAdmittedRangedWarlord', 'hasteCounterDoublesMoM', 'hasteCounterNotDoubledCoM', 'hasteMagicRangedHeroNoRepeatMoM131', 'hasteMagicRangedHeroRepeatsMoM160'] },
      { name: 'Haste (complex)', keys: ['hasteComplexThrownDefenderGaze', 'hasteComplexThrownDefenderGaze160', 'hasteComplexBilateralGaze', 'hasteComplexBilateralGaze160'] },
      { name: 'Holy Armor', keys: ['holyArmorHighDefMoM', 'holyArmorHighDefCoM2'] },
      { name: 'Holy Bonus', keys: ['holyBonusRangedMoM', 'holyBonusRangedCoM2'] },
      { name: 'Holy Weapon', keys: ['holyWeaponThrownMoM', 'holyWeaponThrownPatched', 'holyWeaponThrownFlatPathMoM131'] },
      { name: 'Immolation', keys: ['dualSourceImmolationCoM2', 'dualSourceImmolationWarlord', 'immolationRangedMoM', 'immolationNotRangedPatched', 'immolationNotRangedCoM', 'immolationMoMStrength', 'immolationEnchantmentCastMoM131', 'doomBatVsBarbarianSpearmenMoM131', 'immolationCoMStrength10', 'immolationWithThrown', 'immolationNotThrownCoM2', 'immolationMagicImmuneCoM2', 'chaosConjunctionImmolationCoM2'] },
      { name: 'Invisibility', keys: ['invisToHitMoM', 'blurInvisCoM', 'massInvisibilityCoM2'] },
      { name: 'Large Shield', keys: ['largeShieldRangedMissile', 'largeShieldRangedCoM1'] },
      { name: 'Land Linking', keys: ['raiseDeadClearsLandLinkingCoM', 'landLinkingFantasticMeleeCoM', 'landLinkingRangedCoM', 'landLinkingRangedCoM2'] },
      { name: 'Lionheart', keys: ['lionheartHpMoM', 'lionheartHpCoM1', 'lionheartHpUnflooredCoM2', 'lionheartThrownMoM', 'lionheartThrownCoM2', 'combatSummonedLionheartCoM1'] },
      { name: 'Heroism', keys: ['heroismAttackerMoM131', 'heroismDefenderVeteranMoM131', 'heroismCustomAttackerMoM131', 'heroismCustomDefenderVeteranMoM131', 'heroismWarlordAttackerMoM131', 'heroismEliteCrusadeWarlordDefenderMoM131'] },
      { name: 'Crusade and Warlord retort', keys: ['crusadeAddsLevelAttackerMoM131', 'crusadeHitPointsCountLevelTwiceMoM131', 'crusadeUndeadHitPointsOnlyMoM131', 'warlordRetortAddsLevelMoM131', 'combatSummonedCatapultCrusadeLevelZeroCoM1', 'combatSummonedCatapultWarlordCrusadeLevelZeroCoM1', 'combatSummonedCatapultHeroismCrusadeFloorCoM1'] },
      { name: 'Magic Immunity', keys: ['magicImmunityFireBreathMoM', 'magicImmunityFireBreathCoM'] },
      { name: 'Mind Storm', keys: ['mindStormMeleePenaltyMoM', 'mindStormMeleePenaltyCoM2'] },
      { name: 'Lucky', keys: ['luckyEnemyMeleePenalty131', 'luckyEnemyPenaltyRemovedPatched'] },
      { name: 'Missile Immunity', keys: ['missileImmunityWIOverwrite131', 'missileImmunityWIOverwriteFixed'] },
      { name: 'Prayer', keys: ['prayerEnemyMeleePenalty131', 'prayerEnemyPenaltyRemovedPatched', 'prayerHpStackPairCoM2', 'prayerHpStackPairWarlord', 'prayerAndDefenderBlackPrayerCoM2'] },
      { name: 'Raise Dead', keys: ['raiseDeadHealedToDamageTakenCoM', 'raiseDeadRefusedOnPermanentFantasticCoM', 'raiseDeadRefusedOnUndeadCoM2', 'raiseDeadRefusedOnUndeadWarlord'] },
      { name: 'Ranged Distance Penalty', keys: ['distPenaltyMoM3', 'distPenaltyCoM3', 'distPenaltyMoM12', 'distPenaltyCoM12', 'distPenaltyHeroMoM12', 'distPenaltyHeroCoM12', 'distPenaltyCoM6', 'distPenaltyCoM2_6', 'distPenaltyCoM16', 'distPenaltyCoM2_9', 'focusMagicRetypeSkipsDistancePenaltyCoM2', 'adjacentRangedClickStaysRangedCoM2', 'mom131Distance20Missile', 'mom131Distance21Missile', 'mom131Distance21Magic', 'mom131Distance22Refused', 'mom131Distance99Refused', 'rangedDistanceNearRosterWarlord'] },
      { name: 'Supernatural', keys: ['supernaturalFloorBelowDefense80CoM2', 'supernaturalFloorWithheldAtDefense100CoM2'] },
      { name: 'Tactician', keys: ['tacticianHeroDefenseCoM2', 'tacticianHeroDefenseWarlord'] },
      { name: 'Touch flag placement (Warlord)', keys: ['stoningTouchRangedMissileCoM2', 'stoningTouchRangedMissileWarlord', 'stoningTouchRangedMagicCoM2', 'stoningTouchRangedMagicWarlord', 'deathTouchRangedMissileCoM2', 'deathTouchRangedMissileWarlord', 'deathTouchRangedMagicCoM2', 'deathTouchRangedMagicWarlord', 'focusMagicMovesStoningOffRangedWarlord', 'focusMagicMovesDeathOffBreathWarlord', 'stoningTouchMultipleModernChannelsWarlord', 'revenantDeathTouchOnThrownWarlord', 'revenantDeathTouchNotRangedWarlord', 'revenantOverwritesStrongerDeathTouchWarlord', 'revenantClearsIntrinsicRangedDeathTouchWarlord'] },
      { name: 'Touch rider admission at 0 strength', keys: ['stoningTouchMeleeAtkZeroMoM', 'stoningTouchMeleeAtkZeroCoM2', 'stoningTouchMeleeAtkZeroWarlord', 'stoningTouchNegativeResistMoM131'] },
      { name: 'Undead', keys: ['undeadBypassesWeaponImmunity', 'undeadTriggersBless', 'undeadDeathImmunity131', 'undeadPoisonImmunityPatched', 'undeadIllusionImmunityPatched', 'undeadPoisonNotImmune131', 'undeadNoPoisonImmunityCoM2', 'undeadIllusionNotImmune131'] },
      { name: 'Vertigo', keys: ['vertigoCastDefenseMoM131', 'vertigoCastDefenseCP160', 'vertigoCastExitRebuildCoM1', 'vertigoCastResistedMagicImmunityMoM131', 'vertigoLandsAfterBlackPrayerMoM131', 'vertigoLandsAfterDarknessMoM131', 'vertigoMeleeHitMoM', 'vertigoMeleeHitCoM', 'vertigoMeleeHitMoM', 'vertigoMeleeHitCoM2', 'vertigoRangedHitMoM', 'vertigoRangedExitRebuildCoM1', 'vertigoRangedHitMoM', 'vertigoRangedHitCoM2', 'vertigoDefenseMoM', 'vertigoDefenseCoM', 'vertigoDefenseMoM', 'vertigoDefenseCoM2', 'vertigoWallOfFireDefenseMoM', 'vertigoWallOfFireDefenseCoM'] },
      { name: 'Wall of Fire', keys: ['wallOfFireBasic', 'wallOfFireCoM2Strength', 'wallOfFireAmplifierCoM2', 'wallOfFireCoMStrength', 'chaosConjunctionWallOfFireUnscaledCoM2', 'wallOfFireWarlordStrength'] },
      { name: 'Warp Creature', keys: ['warpAttackNotRangedMoM', 'warpAttackHalvedCoM', 'warpDefenseHalfMoM', 'warpDefenseThirdCoM', 'warpDarknessOrderMoM', 'warpDarknessOrderCoM', 'gazeLevelLadderMoM', 'gazeLevelLadderCoM', 'doomGazeLevelLadderMoM', 'doomGazeLevelLadderCoM'] },
      { name: 'Weakness', keys: ['weaknessThrownNotAffected131', 'weaknessThrownFixed160', 'weaknessMeleePenaltyMoM', 'weaknessMeleePenaltyCoM2', 'weaknessBoulderNotAffectedMoM', 'weaknessBoulderPenaltyCoM', 'weaknessMagicRangedNotAffectedMoM', 'weaknessMagicRangedPenaltyCoM', 'weaknessBreathNotAffectedCoM2', 'weaknessBreathPenaltyWarlord'] },
      { name: 'Weapon Immunity', keys: ['weaponImmunityThrown131', 'weaponImmunityThrownPatched', 'weaponImmunityMelee', 'weaponImmunityCom2Melee', 'weaponImmunityCom2Melee', 'weaponImmunityWarlordMelee', 'weaponImmunityGeneric131', 'weaponImmunityGenericPatched', 'weaponImmunityGenericCatapult131', 'weaponImmunityGenericCatapultPatched'] },
      { name: 'Wraith Form', keys: ['wraithFormBypassesWIMoM', 'wraithFormBypassesWICoM2'] },
      { name: 'Zero-strength melee attacker', keys: ['zeroMeleeAttackerStillCounteredMoM131', 'zeroMeleeAttackerStillCounteredMoM160', 'zeroMeleeAttackerStillCounteredCoM', 'zeroMeleeAttackerStillCounteredCoM2'] },
    ],
  },
];
