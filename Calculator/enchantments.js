// --- Enchantment Definitions ---
// Realm-sorted controls; ui_abilities.js builds the numeric and boolean blocks. They render in a
// CSS multi-column layout that flows top to bottom, so they are listed in realm order. A version's
// label for each is its control table's (`control_tables.js`), and so is its control type there,
// as for an ability (`abilities.js`).

// Warlord's playable races, as select options `[value, label]`: each `races.ini` section stating
// `Playable=1`, its value the section's id (a MASTER.CAS `RC…` id) and its label the section's
// `Name`. A wizard's home race and the creation city's race are one of them.
const WARLORD_PLAYABLE_RACES = Object.freeze(Object.entries(WARLORD_INI['races.ini'])
  .filter(([, race]) => race.playable === '1').map(([id, race]) => Object.freeze([id, race.name])));

// Warlord's terrain (CLAUDE.md, *Rulings*: the Warlord terrain Ruling), as select options
// `[value, label]`, the first option the default: the groups of the kinds of square on the
// tactical map (`CT…`) a card's Combat square and its Earth Elemental summon square state, each by
// the kind that stands for it; the combat tiles (CASTER_COMBAT_TILES, `caster_translate.js`); and
// the combat tile's minerals (`Ore…`, or none). The square kinds' and the minerals' values are
// MASTER.CAS ids.
// A unit's own square is read only by kind groups: Forest and Pine (`TREE`), Rock 2 and Mountain
// (`ROCKY`), Ice and Swamp (`WET`), before `UnitCalc.CAS!TACTICIANEFFECT!`; Ice, Swamp and
// Floating, and Sea, by `UnitCalcPre.CAS!GODNOTPLAYDICE!`'s Water Elemental block; Sea, by the
// Sailing stores before `UnitCalc.CAS!NOTSNEAKATTACK!` and `UnitCalc.CAS!NOTRAP!`; Sea and Floating,
// by Cracks Call's target screen ($0053D120); and Sea and Mountain, by a summon's or a return's
// placement screen ($0053CAAC, $0053CAEE). Grass, Rock and Desert are read by none. Each group is
// stated by the kind of it that the most squares admit: the combat city's squares can hold Grass,
// Ice, Rock or Desert (city_generation_kinds, native/caster/combat_start.c) and the placement
// screen refuses Mountain.
const WARLORD_COMBAT_SQUARE_GROUPS = Object.freeze([['1', 'Open ground (Grass, Rock, Desert)'],
  ['3', 'Trees (Forest, Pine)'], ['7', 'Rocky (Rock 2, Mountain)'], ['4', 'Wet (Ice, Swamp)'],
  ['12', 'Floating'], ['2', 'Sea']].map(Object.freeze));
// The square an Earth Elemental's summon targeted is read by `COSpell.CAS!NOTBUDDING!` up to
// `COSpell.CAS!NOTEARTHELEMENTAL!` (CoSpell_CAS, native/caster/scripts_warlord.c): Grass, Ice,
// Swamp, Desert and Floating each alone, Forest and Pine together, and Rock, Rock 2 and Mountain
// together. The placement screen refuses Sea to an Earth Elemental, which neither flies, sails,
// walks on water nor is Non-Corporeal (`UNITS.INI` [187]), and Mountain ($0053CAAC, $0053CAEE), so
// neither is offered and Rock stands for its group.
const WARLORD_SUMMON_SQUARE_GROUPS = Object.freeze([['1', 'Grass'], ['4', 'Ice'], ['10', 'Swamp'],
  ['9', 'Desert'], ['12', 'Floating'], ['6', 'Rocky (Rock, Rock 2, Mountain)'],
  ['3', 'Trees (Forest, Pine)']].map(Object.freeze));
const WARLORD_COMBAT_TILES = Object.freeze([['land', 'Land'], ['water', 'Water'],
  ['sorceryNode', 'Sorcery Node']].map(Object.freeze));
const WARLORD_MINERALS = Object.freeze([['0', 'None'], ['1', 'Wild Game'], ['2', 'Nightshade'],
  ['3', 'Adamantium'], ['4', 'Mithril'], ['5', 'Orihalcon'], ['6', 'Iron'], ['7', 'Coal'],
  ['8', 'Silver'], ['9', 'Gold'], ['10', 'Gems'], ['11', 'Crysx'], ['12', 'Quork']]
  .map(Object.freeze));

// The city that built a Warlord card's unit, as `CreateUnit.CAS` reads it (`Reference docs/Warlord
// control set.md`, D1): [key, label, MASTER.CAS id]. Its buildings (`B…`, `ISBUILT`), each one
// that changes a number at the click: not the Caravanserai, which changes only movement, the
// Animist's Guild, read only beside Call the Wild, which is not offered (CLAUDE.md, *Purpose and
// scope*), Barracks and the War College, whose veterancy the card's experience replaces, or the
// Alchemist's Guild, whose weapons the card's Weapon and Armor state (CLAUDE.md, *Purpose and
// scope*; casterCreationCity, caster_translate.js).
const WARLORD_CREATION_BUILDINGS = Object.freeze([
  ['creationLavaSmelter', 'Creation city: Lava Smelter', 45],
  ['creationMilitaryWorkshop', 'Creation city: Military Workshop', 54],
  ['creationBaray', 'Creation city: Baray', 49],
  ['creationAltarOfStorm', 'Creation city: Altar of Storm', 59],
  ['creationIdolOfDivineBull', 'Creation city: Idol of Divine Bull', 55],
  ['creationPoolOfRepentance', 'Creation city: Pool of Repentance', 57],
  ['creationDragonMound', 'Creation city: Dragon Mound', 58],
  ['creationLudusAgoge', 'Creation city: Ludus Agoge', 60],
  ['creationAltarOfTheSun', 'Creation city: Altar of the Sun', 61],
  ['creationAltarOfTheMoon', 'Creation city: Altar of the Moon', 62],
  ['creationFrostClubHall', 'Creation city: Frost Club Hall', 63],
  ['creationSanctaBasilica', 'Creation city: Sancta Basilica', 64],
  ['creationMotherFungus', 'Creation city: Mother Fungus', 65],
  ['creationAcademy', 'Creation city: Academy', 53],
  ['creationTreeOfMagic', 'Creation city: Tree of Magic', 56],
  ['creationShrine', 'Creation city: Shrine', 22],
  ['creationMonastery', 'Creation city: Monastery', 24],
  ['creationWitchesConvent', "Creation city: Witches' Convent", 52],
  ['creationCathedral', 'Creation city: Cathedral', 25],
  ['creationTemple', 'Creation city: Temple', 40],
  ['creationOracle', 'Creation city: Oracle', 18],
  ['creationArmorersGuild', "Creation city: Armorer's Guild", 6],
].map(Object.freeze));
// Its city enchantments (`CE…`, `CITYENCHANT`), [key, label, id, role]: a held enchantment, or
// one whose block draws, whose control also states the draw's outcome. Not Consecration, which is
// not offered (CLAUDE.md, *Purpose and scope*), or the Altar of Battle, whose veterancy the card's
// experience replaces, Chaos' Blessing, whose Chaos Channel the Chaos Channels controls state, or
// Magic Perimeter and Sorcerer's Stone, whose weapons the card's Weapon and Armor state (CLAUDE.md,
// *Purpose and scope*).
const WARLORD_CREATION_ENCHANTMENTS = Object.freeze([
  ['creationEvilPresence', 'Creation city: Evil Presence', 4, 'enchantment'],
  ['creationHeavenlyLight', 'Creation city: Heavenly Light', 22, 'enchantment'],
  ['creationNecropolis', 'Creation city: Necropolis', 32, 'enchantment'],
  ['creationPillarOfFaith', 'Creation city: Pillar of Faith', 31, 'drawn'],
  ['creationChaosRift', 'Creation city: Chaos Rift', 2, 'drawn'],
].map(Object.freeze));
// The ores of the creation city's range, `[key, label, ore, type]`: a `num` row states the squares
// of its range holding the ore that no other city works, each of which `OREINRANGE` counts 2
// (`GetOreAtCity`, native/caster/scripts.c); a `bool` row, for an ore whose every read on the
// click's path is `OREINRANGE(C, ore)>0` (`CreateUnit_CAS`, native/caster/scripts_warlord.c),
// states one such square.
const WARLORD_CREATION_ORES = Object.freeze([
  ['creationMithrilSquares', 'Creation city: Mithril in range', 4, 'num'],
  ['creationAdamantiumSquares', 'Creation city: Adamantium in range', 3, 'num'],
  ['creationOrihalconSquares', 'Creation city: Orihalcon in range', 5, 'num'],
  ['creationCrysxSquares', 'Creation city: Crysx in range', 11, 'num'],
  ['creationQuorkSquares', 'Creation city: Quork in range', 12, 'num'],
  ['creationGemsSquares', 'Creation city: Gems in range', 10, 'num'],
  ['creationGoldSquares', 'Creation city: Gold in range', 9, 'num'],
  ['creationSilverSquares', 'Creation city: Silver in range', 8, 'num'],
  ['creationNightshadeSquares', 'Creation city: Nightshade in range', 2, 'num'],
  ['creationWildGame', 'Creation city: Wild Game in range', 1, 'bool'],
  ['creationCoal', 'Creation city: Coal in range', 7, 'bool'],
  ['creationIron', 'Creation city: Iron in range', 6, 'bool'],
].map(Object.freeze));

// The outcomes of the two draws of a Warlord unit's creation (CLAUDE.md, *Rulings*), as select
// options `[value, label]`, the first the default: the creation city's Pillar of Faith, with the
// unit made Lucky or not, and its Chaos Rift, with the warp it stored; a draw that stores no warp
// leaves the unit as no Chaos Rift does (`CreateUnit_CAS`, native/caster/scripts_warlord.c).
const WARLORD_PILLAR_OF_FAITH = Object.freeze([['none', 'None'], ['held', 'Held, not Lucky'],
  ['lucky', 'Held, Lucky']].map(Object.freeze));
const WARLORD_CHAOS_RIFT = Object.freeze([['none', 'None'],
  ['attack', 'Held, Warp: Attack'], ['defense', 'Held, Warp: Defense'],
  ['resistance', 'Held, Warp: Resist']].map(Object.freeze));
// The most squares a city's range holds: the 21 `incityrange` admits, its own included
// (`GetOreAtCity`, native/caster/scripts.c).
const WARLORD_CREATION_ORE_MAX = 21;

const ENCHANTMENT_DEFS = [
  // All versions: Received bonuses on top, then Chaos Channels.
  { key: 'combatSummoned', type: 'bool', alwaysVisible: true, group: 'Enchantments' },
  // CoM2 and Warlord: whether a summon made the unit during the combat, and whether a Demon Lord's
  // Summon Demon did (CLAUDE.md, *Rulings*).
  { key: 'summonedInCombat', type: 'select', options: [['none','No'],['yes','Yes'],['demonLord','Yes, by a Demon Lord']], alwaysVisible: true, group: 'Enchantments' },
  { key: 'demonNoGrant', type: 'bool', group: 'Enchantments', realm: 'death' },
  { key: 'resistanceToAll', type: 'num', match: 'ResistancetoAll', group: 'Enchantments' },
  { key: 'holyBonus', type: 'num', match: 'HolyBonus', group: 'Enchantments' },
  { key: 'holyArms', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'resistElements', type: 'bool', group: 'Enchantments', realm: 'nature' },
  { key: 'elementalArmor', type: 'bool', group: 'Enchantments', realm: 'nature' },
  { key: 'prayer', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'highPrayer', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'trueSight', type: 'bool', match: 'TrueSight', group: 'Enchantments', realm: 'life' },
  { key: 'bless', type: 'bool', match: 'Bless', group: 'Enchantments', realm: 'life' },
  { key: 'invulnerability', type: 'bool', match: 'Invulnerability', group: 'Enchantments', realm: 'life' },
  { key: 'holyWeapon', type: 'bool', match: 'HolyWeapon', group: 'Enchantments', realm: 'life' },
  { key: 'lionheart', type: 'bool', match: 'Lionheart', group: 'Enchantments', realm: 'life' },
  { key: 'holyArmor', type: 'bool', match: 'HolyArmor', group: 'Enchantments', realm: 'life' },
  { key: 'charmOfLife', type: 'bool', match: 'CharmOfLife', group: 'Enchantments', realm: 'life' },
  { key: 'fear', type: 'bool', match: 'CauseFear', group: 'Enchantments', realm: 'death' },
  { key: 'animated', type: 'bool', match: 'Animated', group: 'Enchantments', realm: 'death' },
  { key: 'animatedEarlier', type: 'bool', group: 'Enchantments', realm: 'death' },
  // CoM2 and Warlord: how an earlier combat made the unit undead, the Undead marker's raising or
  // one of Animated earlier's two ways (CLAUDE.md, *Rulings*).
  { key: 'undeadEarlier', type: 'select', options: [['none','None'],['raised','Raised Undead'],['necromancy','Necromancy'],['animateDead','Animate Dead']], group: 'Enchantments', realm: 'death' },
  { key: 'blackSleep', type: 'bool', match: 'BlackSleep', group: 'Enchantments', realm: 'death' },
  { key: 'blackPrayer', type: 'bool', match: 'BlackPrayer', group: 'Enchantments', realm: 'death' },
  { key: 'raiseDead', type: 'bool', match: 'RaiseDead', group: 'Enchantments', realm: 'death' },
  { key: 'weakness', type: 'bool', match: 'Weakness', group: 'Enchantments', realm: 'death' },
  { key: 'wraithForm', type: 'bool', match: 'WraithForm', group: 'Enchantments', realm: 'death' },
  { key: 'eternalNight', type: 'bool', match: 'EternalNight', group: 'Enchantments', realm: 'death' },
  { key: 'ccDefense', type: 'bool', group: 'Enchantments', realm: 'chaos' },
  { key: 'ccFireBreath', type: 'bool', group: 'Enchantments', realm: 'chaos' },
  { key: 'ccFlight', type: 'bool', group: 'Enchantments', realm: 'chaos' },
  { key: 'immolation', type: 'bool', match: 'Immolation', group: 'Enchantments', realm: 'chaos' },
  { key: 'flameBlade', type: 'bool', match: 'FlameBlade', group: 'Enchantments', realm: 'chaos' },
  { key: 'shatter', type: 'bool', match: 'Shatter', group: 'Enchantments', realm: 'chaos' },
  { key: 'warpAttack', type: 'bool', match: 'WarpAttack', group: 'Enchantments', realm: 'chaos' },
  { key: 'warpDefense', type: 'bool', match: 'WarpDefense', group: 'Enchantments', realm: 'chaos' },
  { key: 'warpResist', type: 'bool', match: 'WarpResist', group: 'Enchantments', realm: 'chaos' },
  { key: 'ironSkin', type: 'bool', match: 'IronSkin', group: 'Enchantments', realm: 'nature' },
  { key: 'waterWalking', type: 'bool', group: 'Enchantments', realm: 'nature' },
  { key: 'invisibility', type: 'bool', match: 'Invisibility', group: 'Enchantments', realm: 'sorcery' },
  { key: 'magicImmunity', type: 'bool', match: 'MagicImmunity', group: 'Enchantments', realm: 'sorcery' },
  { key: 'guardianWind', type: 'bool', match: 'MissileImmunity', group: 'Enchantments', realm: 'sorcery' },
  { key: 'flying', type: 'bool', group: 'Enchantments', realm: 'sorcery' },
  { key: 'windWalking', type: 'bool', group: 'Enchantments', realm: 'sorcery' },
  { key: 'allyWindWalking', type: 'bool', group: 'Enchantments', realm: 'sorcery' },
  { key: 'blur', type: 'bool', match: 'Blur', group: 'Enchantments', realm: 'sorcery' },
  { key: 'massInvisibility', type: 'bool', group: 'Enchantments', realm: 'sorcery' },
  { key: 'resistMagic', type: 'bool', match: 'ResistMagic', group: 'Enchantments', realm: 'sorcery' },
  { key: 'haste', type: 'bool', match: 'Haste', group: 'Enchantments', realm: 'sorcery' },
  { key: 'vertigo', type: 'bool', match: 'Vertigo', group: 'Enchantments', realm: 'sorcery' },
  { key: 'mindStorm', type: 'bool', match: 'MindStorm', group: 'Enchantments', realm: 'sorcery' },
  // Enchantments — MoM only (removed in CoM) — visual order: life → death → chaos → nature
  { key: 'heroism', type: 'bool', match: 'Heroism', group: 'Enchantments', realm: 'life' },
  { key: 'crusade', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'warlordRetort', type: 'bool', group: 'Enchantments' },
  { key: 'righteousness', type: 'bool', match: 'Righteousness', group: 'Enchantments', realm: 'life' },
  { key: 'berserk', type: 'bool', match: 'Berserk', group: 'Enchantments', realm: 'death' },
  { key: 'blackChannels', type: 'bool', match: 'BlackChannels', group: 'Enchantments', realm: 'death' },
  { key: 'metalFires', type: 'bool', match: 'MetalFires', group: 'Enchantments', realm: 'chaos' },
  { key: 'eldritchWeapon', type: 'bool', match: 'EldritchWeapon', group: 'Enchantments', realm: 'chaos' },
  { key: 'giantStrength', type: 'bool', match: 'GiantStrength', group: 'Enchantments', realm: 'nature' },
  { key: 'stoneSkin', type: 'bool', match: 'StoneSkin', group: 'Enchantments', realm: 'nature' },
  { key: 'webbed', type: 'bool', group: 'Enchantments', realm: 'nature' },
  // CoM2: the other side's Ice Bolt, a Nature spell (`spells.ini` [13]), left the unit Frozen.
  // Warlord: a freeze before the click left the unit Frozen (CLAUDE.md, *Rulings*).
  { key: 'frozen', type: 'bool', group: 'Enchantments', realm: 'nature' },
  // The other side's Cracks Call, a Nature spell (`spells.ini` [11]), buried the unit, a combat
  // cast (CLAUDE.md, *Rulings*).
  { key: 'buried', type: 'bool', group: 'Enchantments', realm: 'nature' },
  // Enchantments — CoM, CoM2 & Warlord (added in CoM, kept in CoM2) — visual order: life → death → chaos → nature → sorcery
  { key: 'guardian', type: 'bool', match: 'Guardian', group: 'Enchantments' },
  { key: 'tactician', type: 'bool', match: 'Tactician', group: 'Enchantments' },
  { key: 'supremeLight', type: 'bool', match: 'SupremeLight', group: 'Enchantments', realm: 'life' },
  { key: 'endurance', type: 'bool', match: 'Endurance', group: 'Enchantments', realm: 'life' },
  { key: 'bloodLust', type: 'bool', match: 'BloodLust', group: 'Enchantments', realm: 'death' },
  { key: 'mysticSurge', type: 'bool', match: 'MysticSurge', group: 'Enchantments', realm: 'chaos' },
  { key: 'blazingMarch', type: 'bool', match: 'BlazingMarch', group: 'Enchantments', realm: 'chaos' },
  { key: 'survivalInstinct', type: 'bool', match: 'SurvivalInstinct', group: 'Enchantments', realm: 'nature' },
  { key: 'landLinking', type: 'bool', match: 'LandLinking', group: 'Enchantments', realm: 'nature' },
  { key: 'focusMagic', type: 'bool', match: 'FocusMagic', group: 'Enchantments', realm: 'sorcery' },
  { key: 'spellLock', type: 'bool', match: 'SpellLock', group: 'Enchantments', realm: 'sorcery' },
  { key: 'terror', type: 'bool', group: 'Enchantments', realm: 'death' },
  { key: 'exaltation', type: 'bool', group: 'Enchantments', realm: 'life' },
  // Enchantments — CoM2 & Warlord — select first, then bools interleaved for life → death → chaos → sorcery
  { key: 'discipline', type: 'select', options: [['none','None'],['overland','Overland'],['combat','Combat']], match: 'Discipline', group: 'Enchantments', realm: 'life' },
  { key: 'breakthrough', type: 'bool', match: 'Breakthrough', group: 'Enchantments', realm: 'chaos' },
  { key: 'guidingBeaconAura', type: 'num', min: 0, max: 99, group: 'Enchantments', realm: 'sorcery' },
  { key: 'prayermasterAura', type: 'num', min: 0, max: 99, group: 'Enchantments', realm: 'life' },
  { key: 'divineBarrierAura', type: 'num', min: 0, max: 99, group: 'Enchantments', realm: 'life' },
  { key: 'soulLinkerAura', type: 'num', min: 0, max: 99, group: 'Enchantments', realm: 'life' },
  { key: 'leadershipAura', type: 'num', min: 0, max: 99, group: 'Enchantments', realm: 'life' },
  { key: 'badMoon', type: 'bool', match: 'BadMoon', group: 'Enchantments', realm: 'death' },
  { key: 'goodMoon', type: 'bool', match: 'GoodMoon', group: 'Enchantments', realm: 'life' },
  { key: 'natureConjunction', type: 'bool', match: 'NatureConjunction', group: 'Enchantments', realm: 'nature' },
  { key: 'destiny', type: 'bool', match: 'Destiny', group: 'Enchantments', realm: 'life' },
  { key: 'rulerOfUnderworld', type: 'bool', match: 'RulerOfUnderworld', group: 'Enchantments', realm: 'death' },
  { key: 'mislead', type: 'bool', match: 'Mislead', group: 'Enchantments', realm: 'death' },
  { key: 'innerPower', type: 'bool', match: 'InnerPower', group: 'Enchantments', realm: 'chaos' },
  { key: 'reinforceMagic', type: 'bool', match: 'ReinforceMagic', group: 'Enchantments', realm: 'sorcery' },
  { key: 'windMastery', type: 'bool', group: 'Enchantments', realm: 'sorcery' },
  // Enchantments — Renamed in Warlord (CoM2 spells given new names in the Warlord mod;
  // Warlord's control table offers these and not the matching CoM2-named entries above).
  { key: 'apotheosis', calcKey: 'destiny', type: 'bool', match: 'Apotheosis', group: 'Enchantments', realm: 'life' },
  { key: 'liability', calcKey: 'mislead', type: 'bool', match: 'Liability', group: 'Enchantments', realm: 'death' },
  { key: 'natureLink', calcKey: 'landLinking', type: 'bool', match: 'NatureLink', group: 'Enchantments', realm: 'nature' },
  // Enchantments — Warlord only
  { key: 'ballisticsTraining', type: 'bool', match: 'BallisticsTraining', group: 'Enchantments' },
  { key: 'artificer', type: 'bool', match: 'Artificer', group: 'Enchantments' },
  { key: 'energyBeamWeapons', type: 'bool', match: 'EnergyBeamWeapons', group: 'Enchantments' },
  { key: 'explosive', type: 'bool', match: 'ExplosiveReform', group: 'Enchantments' },
  { key: 'magitekEngineering', type: 'bool', match: 'MagitekEngineering', group: 'Enchantments' },
  // An engineer of the card's side on the combat square, which the friendly-side scan finds
  // (UnitCalc.CAS!NOTGOBLINCOUNT!+5..+27 "FOR N=1 TO NMAXCOMBAT;" "NEXT N;") among the eight
  // `STypeID`s at UnitCalc.CAS!NOTGOBLINCOUNT!+13..+20 "%OR (GETSTAT(UOT,STypeID,1)=52)" "%OR (GETSTAT(UOT,STypeID,1)=363)":
  // `Unit rosters/Warlord mod unit data/UNITS.INI` sections [52] [78] [110] [117] [144] [292]
  // [357] [363], which agree with `Calculator/units_warlord.js`.
  { key: 'mechanicalExpert', type: 'bool', match: 'MechanicalExpert', group: 'Enchantments' },
  { key: 'pneumaReactor', type: 'bool', match: 'PneumaReactor', group: 'Enchantments' },
  { key: 'psychoConverter', type: 'bool', match: 'PsychoConverter', group: 'Enchantments' },
  { key: 'radio', type: 'bool', match: 'Radio', group: 'Enchantments' },
  { key: 'xenopsychology', type: 'bool', match: 'Xenopsychology', group: 'Enchantments' },
  { key: 'xenoveterinary', type: 'bool', match: 'Xenoveterinary', group: 'Enchantments', realm: 'nature' },
  { key: 'outlanderWizard', type: 'bool', match: 'OutlanderWizard', group: 'Enchantments' },
  // Warlord's Flame Blade is an arcane unit ability rather than the wizard spell above, but it
  // sets the same record flag and runs the same block, so the two controls — disjoint by
  // version, one visible in each — name one `calcKey`. A second
  // key would make the spell's control a Warlord input it is not.
  // Warlord: the two Discipline casts, Tactical Drill [221] overland and Discipline [271] in
  // combat by the side's Centurion (user, 2026-11-21).
  { key: 'tacticalDrill', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'disciplineCombat', type: 'bool', group: 'Enchantments', realm: 'arcane' },
  // Warlord: the dice flag Gods Play Dices' hash stored on the unit (CLAUDE.md, *Rulings*).
  { key: 'godsPlayDicesFlag', type: 'select', options: [['none', 'None'], ['dice1', '−1'],
    ['dice2', '−2'], ['dice3', '+1'], ['dice4', '+2']], group: 'Enchantments' },
  // Warlord: what the side's other units on the combat square supply.
  { key: 'luckyStarAlly', type: 'bool', group: 'Enchantments', realm: 'arcane' },
  { key: 'allyGoblins', type: 'num', min: 0, max: 6, group: 'Enchantments' },
  { key: 'allyWarboss', type: 'bool', group: 'Enchantments' },
  // Warlord: the owning wizard's global enchantments, retorts and research, and its side's
  // combat enchantments.
  { key: 'zombieMastery', type: 'bool', group: 'Enchantments', realm: 'death' },
  { key: 'bloodAndIron', type: 'bool', group: 'Enchantments' },
  { key: 'stateOfRot', type: 'bool', group: 'Enchantments', realm: 'death' },
  { key: 'clairvoyance', type: 'bool', group: 'Enchantments', realm: 'sorcery' },
  { key: 'aetherSurge', type: 'bool', group: 'Enchantments' },
  { key: 'ownTrueLight', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'lordProtector', type: 'bool', group: 'Enchantments' },
  // Warlord: the owning wizard's home race, which `HOMERACE(W)` reads.
  { key: 'homeRace', type: 'select', options: WARLORD_PLAYABLE_RACES, group: 'Enchantments' },
  // Warlord: the kind of the unit's square on the tactical map, and of the square a Combat
  // Summoned Earth Elemental was summoned on.
  { key: 'combatSquare', type: 'select', options: WARLORD_COMBAT_SQUARE_GROUPS,
    group: 'Enchantments' },
  { key: 'earthElementalSquare', type: 'select', options: WARLORD_SUMMON_SQUARE_GROUPS,
    group: 'Enchantments' },
  // Warlord: what `CreateUnit.CAS` reads of the owning wizard, and the city that built the unit
  // (WARLORD_CREATION_BUILDINGS, above): whether one did, its race (read for a
  // generic unit), whether it starves, its buildings and enchantments, the
  // outcome of the draw of its Pillar of Faith and of its Chaos Rift, and its ores in range.
  { key: 'enlightenment', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'naturalSelection', type: 'bool', group: 'Enchantments', realm: 'nature' },
  { key: 'rocketry', type: 'bool', group: 'Enchantments' },
  { key: 'militaryDrilling', type: 'bool', group: 'Enchantments' },
  { key: 'heatPowerEngine', type: 'bool', group: 'Enchantments' },
  { key: 'temporalEngineering', type: 'bool', group: 'Enchantments' },
  { key: 'armorcladReform', type: 'bool', group: 'Enchantments' },
  { key: 'magitekScience', type: 'bool', group: 'Enchantments' },
  { key: 'creationCity', type: 'bool', group: 'Enchantments' },
  { key: 'creationCityRace', type: 'select', options: WARLORD_PLAYABLE_RACES,
    group: 'Enchantments' },
  { key: 'creationFamine', type: 'bool', group: 'Enchantments' },
  ...WARLORD_CREATION_BUILDINGS.map(([key]) => ({ key, type: 'bool', group: 'Enchantments' })),
  ...WARLORD_CREATION_ENCHANTMENTS.filter(([, , , role]) => role === 'enchantment')
    .map(([key]) => ({ key, type: 'bool', group: 'Enchantments' })),
  { key: 'creationPillarOfFaith', type: 'select', options: WARLORD_PILLAR_OF_FAITH,
    group: 'Enchantments', realm: 'life' },
  { key: 'creationChaosRift', type: 'select', options: WARLORD_CHAOS_RIFT, group: 'Enchantments',
    realm: 'chaos' },
  ...WARLORD_CREATION_ORES.map(([key, , , type]) => (type === 'bool'
    ? { key, type, group: 'Enchantments' }
    : { key, type, min: 0, max: WARLORD_CREATION_ORE_MAX, group: 'Enchantments' })),
  { key: 'obsolescenceRearmament', type: 'bool', group: 'Enchantments' },
  { key: 'gaiaMastery', type: 'bool', group: 'Enchantments', realm: 'nature' },
  { key: 'aetherMastery', type: 'bool', group: 'Enchantments', realm: 'sorcery' },
  { key: 'chaosMastery', type: 'bool', group: 'Enchantments', realm: 'chaos' },
  { key: 'lifeMastery', type: 'bool', group: 'Enchantments', realm: 'life' },
  { key: 'deathMastery', type: 'bool', group: 'Enchantments', realm: 'death' },
  { key: 'flameBladeWarlord', calcKey: 'flameBlade', type: 'bool', match: 'FlameBlade', group: 'Enchantments', realm: 'arcane' },
  { key: 'rebuild', type: 'bool', match: 'Rebuild', group: 'Enchantments', realm: 'arcane' },
  { key: 'spiritLink', type: 'bool', match: 'SpiritLink', group: 'Enchantments', realm: 'arcane' },
  { key: 'luckyStar', type: 'bool', match: 'LuckyStar', group: 'Enchantments', realm: 'arcane' },
  { key: 'rally', type: 'bool', match: 'Rally', group: 'Enchantments', realm: 'arcane' },
  { key: 'nausea', type: 'bool', match: 'Nausea', group: 'Enchantments', realm: 'arcane' },
  { key: 'divineProtection', type: 'bool', match: 'DivineProtection', group: 'Enchantments', realm: 'life' },
  { key: 'angelicGuardians', type: 'bool', match: 'AngelicGuardians', group: 'Enchantments', realm: 'life' },
  { key: 'eyeOfHeaven', type: 'bool', match: 'EyeOfHeaven', group: 'Enchantments', realm: 'life' },
  { key: 'sanctify', type: 'bool', match: 'Sanctify', group: 'Enchantments', realm: 'life' },
  { key: 'zeal', type: 'bool', match: 'Zeal', group: 'Enchantments', realm: 'arcane' },
  { key: 'hierophany', type: 'bool', match: 'Hierophany', group: 'Enchantments', realm: 'life' },
  { key: 'shadowStrike', type: 'bool', match: 'ShadowStrike', group: 'Enchantments', realm: 'death' },
  { key: 'revenant', type: 'bool', match: 'Revenant', group: 'Enchantments', realm: 'death' },
  { key: 'vampirism', type: 'bool', match: 'Vampirism', group: 'Enchantments', realm: 'death' },
  { key: 'soulFlay', type: 'bool', match: 'SoulFlay', group: 'Enchantments', realm: 'death' },
  { key: 'berserkWarlord', type: 'bool', match: 'Berserk', group: 'Enchantments', realm: 'arcane' },
  { key: 'blazeOfGlory', type: 'bool', match: 'BlazeOfGlory', group: 'Enchantments', realm: 'chaos' },
  { key: 'fieryFury', type: 'bool', match: 'FieryFury', group: 'Enchantments', realm: 'chaos' },
  { key: 'insulation', type: 'bool', match: 'Insulation', group: 'Enchantments', realm: 'chaos' },
  { key: 'beatOfSwiftness', type: 'bool', match: 'BeatOfSwiftness', group: 'Enchantments', realm: 'chaos' },
  { key: 'rust', type: 'bool', match: 'Rust', group: 'Enchantments', realm: 'chaos' },
  { key: 'colossalStrength', type: 'bool', match: 'ColossalStrength', group: 'Enchantments', realm: 'nature' },
  { key: 'venom', type: 'bool', match: 'Venom', group: 'Enchantments', realm: 'nature' },
  // The Transmute Equipment cast. `spells.ini` `[264]`, Realm 1 (Nature),
  // `EnchantmentID=69`, `SpellTypeGroup=15` — the group that refuses a permanently Fantastic
  // target. Warlord alone: the base CoM2 script set names `EncTransmuteEquipment` nowhere and
  // its `spells.ini` has no such spell. `DisAbil.CAS` prints the hero result as "Body
  // Augmented", which is why the label names both.
  { key: 'transmuteEquipment', type: 'bool', group: 'Enchantments', realm: 'nature' },
  { key: 'planewalking', calcKey: 'teleporting', type: 'bool', match: 'Planewalking', group: 'Enchantments', realm: 'sorcery' },
  { key: 'temporalTwist', type: 'bool', match: 'TemporalTwist', group: 'Enchantments', realm: 'sorcery' },
  { key: 'greatUnbinding', type: 'bool', match: 'GreatUnbinding', group: 'Enchantments', realm: 'sorcery' },
];
