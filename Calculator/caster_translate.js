// --- Card state and globals into Caster engine state ---
//
// Each card is translated into the Caster module's preparation input (casterTranslateCard,
// casterPreparationInput): CasterPreparation's source (`caster_abi.js`), from which the module
// states the card's private engine records (native/caster/translate.c) and creates its unit
// (native/caster/prepare.c).
//
// **The support table.** Each version the Caster engine serves has one, below. It declares what
// the port executes; an input outside it makes the translation return `unsupported` with the list
// of what fell outside, rather than throw. A value that is not a value its control offers still
// halts.
//
// Translation conventions — statements the card cannot make and the engine needs, each a choice
// named here rather than a derivation:
//   - card a's unit is `GD.BaseUnits[1]`, owned by player 0, and card b's is `GD.BaseUnits[2]`,
//     owned by player 1 (CLAUDE.md, *Rulings*: card A's side is player 0, card B's player 1):
//     `GD.Maxunits` is the card's index before its unit is created, and the other card's slot holds
//     no record (each card is prepared independently of its opponent) and is `dead`, which every
//     unit loop skips (native/caster/translate.c; user, 2026-10-28): card a's slot in card b's
//     preparation, and card b's in card a's, which lies above `Maxunits` and which only the combat
//     square's unit list visits (CLAUDE.md, *Rulings*: a Warlord script's loop over the units on
//     the combat tile visits the two cards' units); the players are those two
//     and the other holders the globals state (casterStatedWizards, and a city enchantment's,
//     CASTER_CITY_ENCHANTMENT_GLOBALS), `GD.Maxwizards` the highest player that holds a stated
//     retort, global or city enchantment, and at least 1;
//   - the unit is created outside combat: the combat square's cells hold `SetOutsideCombat`'s -1
//     (`F852.evidence.md`, F852.1), so `NewUnit` sets no `incombat` and recalculates it overland;
//   - a roster card's unit is `NewUnit` of its own template row (COM2_UNIT_TYPES), and every number
//     the card states must be the row's: a card stating another is a different unit, which is
//     unsupported. A Fantastic row's unit is the one `NewUnit` creates, with none of the
//     `CreateUnit` script's grants (CLAUDE.md, *Rulings*);
//   - a Werewolves card's unit is the one `WereWolfEffect` makes of the unit it converts
//     (CLAUDE.md, *Rulings*; F854.4.evidence.md), the unit the Lycanthropy arm of `SpellEffect`
//     converts: High Men Spearmen, the row casterWerewolfSource names, made by `NewUnit`. The
//     conversion keeps of that unit only its overland enchantments, less twelve, its owner and its
//     square, and a unit `NewUnit` creates holds the same overland enchantments whatever its row:
//     every row's are 0 (`@Init@LoadUnitsINI`'s clear, $00629A89), and the recalculation's one
//     store into them before a request runs, Wind Mastery's Hovering, reads the owner and the
//     square (`Units.RecalculateUnits.pas`:1338-1340). The conversion is the cast
//     `SpellEffect(173, w)` (native/caster/spelleffect.c), its `SpellTargetUnit` the card's unit
//     and its caster `w` the unit's owner, made on the unit `NewUnit` created as the first
//     conversion of the overland stages, after which the card's experience is stated
//     (werewolf_conversion, native/caster/requests.c; user, 2026-10-28);
//   - a custom card's unit is `NewUnit` of the row `@Init@LoadUnitsINI` builds from a section
//     stating only the card's keys (CLAUDE.md, *Rulings*), casterCustomSection: each stat, attack,
//     identity and ability control's key, `Moves` 1, and `Ammo` 4 where the card states a ranged
//     type (CLAUDE.md, *Rulings*: the custom card's ammunition). The section is the row of the
//     card's special unit's type id (`unittypeIdsForVersion`, `card_state.js`), else the first row
//     the shipped `UNITS.INI` has no section for (COM2_UNIT_TYPES' length). The card's To hit and
//     To block are `Hit` and `ToDefend`, 30 plus the card's points (the roster's reading of them,
//     `tools/generate_com2_units_json.py`); its race is `Race`, the id the roster's rows of that
//     race carry, or `races.ini`'s for a race no roster unit has; its Ranged type is `RangedType`, the lowest id `RangedType.INI` gives that class,
//     magic other than lightning being the lowest magic id but 30, the lightning bolt
//     `Combat.ApplyAttack.pas`:231 tests (the compiled reads of a ranged type are its class and
//     that test). A checkbox on an integer key states the value CASTER_CUSTOM_CHECKBOX_VALUES
//     names: `Caster` 20, the commonest roster mana, since a click reads only whether the mana is
//     above 0 (`Reference docs/Caster binary/CoM2 custom-card keys.md`), and `Transport` 1, which
//     the loader reads as a flag where it is above 0 ($006292F3); a Warlord control on a `CustomN`
//     slot states the value CASTER_CUSTOM_SLOT_KEYS names;
//   - a unit no city built is created by `NewUnit` on Arcanus, plane 1, at (10, 10)
//     (native/caster/prepare.c), the square `tools/caster_oracle.py` states units on, and the
//     combat is fought on that square. In CoM2 its land type is Ocean where no city is stated and
//     either card has Sailing (the Ruling that, with no stated city, either unit's Sailing states
//     water), else Grassland: the port's reads of it, `IsNonlandTile`'s and `CityTile`'s, take only
//     its class. In Warlord the terrain is stated (CLAUDE.md, *Rulings*: the Warlord terrain Ruling;
//     casterWarlordTerrain): the tile's land type, its corruption, the climate and the sea map are
//     the globals', and the unit's square on the tactical map is the card's Combat square;
//   - the strategic defender is card B's side unless the globals' Overland defender control
//     states card A's (CLAUDE.md, *Rulings*), and the strategic attacker is the other card's side,
//     whose unit moved onto the defender's square (casterStrategicDefender;
//     `nonlaircombat`, native/caster/prepare.c);
//   - where the globals state a city (CLAUDE.md, *Rulings*: city context), it is the combat city,
//     city 2, on the combat square (casterCombatCity): the strategic defender's, not its owner's
//     fortress (no wizard's `FortressCity` is stated), of population 1000, the least
//     `CentralStructure` does not read as an outpost's, with City Walls where City walls is not
//     None, and the city enchantments the globals state, each held by its owner, or by the
//     strategic attacker for one it casts on the city (Gospel of Evangelism). In Warlord it also
//     has the buildings its globals state (CASTER_CITY_BUILDING_GLOBALS), and its race and its
//     unrest are the globals' City race and City unrest; in CoM2 they are not stated: no ported
//     routine reads them. Its buildings are then as the refresh of its replaced buildings leaves
//     them (native/caster/prepare.c). The units are on its square, the strategic attacker's
//     unit having moved onto it (CLAUDE.md, *Rulings*: a city combat is the strategic attacker's
//     overland move into the city). Damaged walls are stated once the combat has started
//     (native/caster/prepare.c);
//   - a unit with no grant of a city is stated as no city built it. `Newunitfromcity` differs from
//     `NewUnit` by the city's rally point, which the stated city has none of, by the `CreateUnit`
//     script, whose level writes the card's experience overwrites (below) and whose Chaos Channel
//     needs Doom Mastery, which is absent (CLAUDE.md, *Rulings*), and by a second recalculation;
//   - a unit whose Weapon is a grant of a city was built by `Newunitfromcity` in the city with
//     Philosopher's Stone the city-build Ruling states (casterCityBuild), city 1, owned by the
//     card's side and of the unit's race, with no building and no other enchantment, on Arcanus
//     at (20, 10), on a plane of 60 by 40 tiles. The ore of the card's Weapon lies uncorrupted at
//     (21, 10), and for Armor Orihalcon Orihalcon at (19, 10), each counted by no city (which
//     changes only `OREINRANGE`'s magnitude, F854.3c.evidence.md, *Findings*). The city's
//     Philosopher's Stone holds the owner's player; the script tests only that it is not below 0
//     (F854.3c.evidence.md, *Findings*). The unit has since moved to the combat square, which is stated as its square once it is built
//     (native/caster/prepare.c);
//   - in Warlord a card marked Built in a city was built by `Newunitfromcity` in the city its
//     creation-city controls state (casterCreationCity), city 1, owned by the card's side, at
//     (20, 10) on a plane of 60 by 40 tiles, of population 1000, which it feeds
//     (`Custom[CDFOOD]` 2) unless it starves (0), no wizard's fortress,
//     and with the ore tiles of its counts in its range; it has since moved to the combat square.
//     A card not so marked was built by no city. The game is on turn 1, its `GD.CurrentTurn`, the
//     turn the stated events began on;
//   - the card's Level states the unit's experience as the least of that level's,
//     `@Vars@ExpToLevel[level]` (COM2_VARS): Normal is level 1, Regular 2, Veteran 3 and Elite 4,
//     the levels `UnitEXPToLevel` gives a unit that is no hero (`@Vars@MaxNormalLevel` 4,
//     F854.1.evidence.md). The card's experience is the unit's at the click, stated after the unit
//     is created, and its stored level is `UnitEXPToLevel` of it (CLAUDE.md, *Rulings*: the stored
//     level). The Level control offers no level above Elite (`cardLevelOptions`): Ultra Elite and
//     Champion are reached through the Warlord retort and Crusade;
//   - no wizard holds a retort or a global enchantment no control states, and no random event is
//     under way (`GD.Events`) but those the globals state, each begun on turn 1 (the recalculation
//     reads only whether its `startturn` is nonzero); the map is the zeroed map startup leaves:
//     every tile without ore, road and uncorrupted, counted by no city, and without a city, a
//     node, a node's aura or a lair on it, and no tower (`GD.MaxTowers` 0), but the combat
//     square's aura the globals' Node aura states (casterNodeAura);
//   - a Combat Summoned card's summon targets the first square of its side, x outer and y inner,
//     that `ValidCombatSpellTarget` admits (native/caster/requests.c, `combat_summon`), and a Lesser
//     Demon's off-card Demon Lord caster is stated by its control (CombatSummonUnit,
//     native/caster/combat_spells.c), which on a roster Demon also states the summon, Combat
//     Summoned marked or not (casterCardSummon; user, 2026-10-28);
//   - the debug sight of hidden units, `DebugInvis`, is off, as startup leaves it;
//   - no wizard has researched a spell or holds `Custom` data but those its card's controls state,
//     and no game option is on but those the globals state and, in Warlord, Gods Play Dices where
//     either card states a dice flag (casterGameOptions); in Warlord the
//     card's side's wizard's home race is its Home race control's, the other card's wizard's its
//     card's (casterOtherCardWizard), and no other wizard's is stated;
//   - in Warlord the master variables the ported scripts read are stated as the Rulings state them
//     (native/caster/translate.c): `OVERLANDACTIVEPLAYER` the strategic attacker's player,
//     `ETERNALNIGHTCOUNT` the number of players holding Eternal Night, `ICEAGECOUNT` and
//     `TIMESTOPCOUNT` 0, since no control states an Ice Age or Time Stop holder, and
//     `TACTICALCOMBAT`, `COMBATTURN`, `SNEAKATTACK`, `COMBATACTIVESIDE` and the combat-map
//     switches 0, as the game's load leaves them, before `EnterCombat.CAS` stores them;
//   - in Warlord the stores `UnitCalcPre.CAS` makes only in the unit owner's turn are made before
//     the overland stages (CLAUDE.md, *Rulings*; native/caster/prepare.c);
//   - in Warlord Gods Play Dices' hash at combat entry stores no dice flag on the other card's
//     dead slot, a record no read of the preparation reaches (enter_combat_dice,
//     native/caster/scripts_warlord.c);
//   - in Warlord the Poxbearers units in the combat that a preparation's records do not hold, the
//     other card's unit and the globals' off-card unit, are stated by their sides (casterPoxbearers):
//     each sets its side's Goblin Pox slot from combat entry and is counted by `CombatEndTurn.CAS`
//     (CLAUDE.md, *Rulings*: in Warlord Goblin Pox is a fixed setting), and no other read of the
//     preparation visits it.
'use strict';

// The panel kinds whose marked control states engine state the translation makes rather than
// a cast (`control_tables.js`): the card's side's wizard's global enchantments, retorts, data,
// research and home race, the unit's square on the tactical map, a global its wizard holds that
// the other card's units also read, the off-card units' received contributions, the off-card
// Wind Walking ally, and in Warlord the city that built the unit (casterCreationCity) and the dice
// flag Gods Play Dices' hash stored on the unit (CASTER_DICE_FLAGS).
const CASTER_STATED_KINDS = Object.freeze(['wizardGlobal', 'retort', 'wizardData', 'research',
  'homeRace', 'square', 'summonSquare', 'perSide', 'receivedBonus', 'ally', 'creationCity',
  'dice']);
// CasterPreparation's `dice` of each value of the dice row's control: 0 none, k `EncDICEk`.
const CASTER_DICE_FLAGS = Object.freeze({ none: 0, dice1: 1, dice2: 2, dice3: 3, dice4: 4 });
// The CasterPreparation members the ally rows state (CLAUDE.md, *Rulings*: the off-card units of
// the card's original side its ally controls state): the Wind Walking ally, which
// `InitIncombatStatus` reads, and in Warlord the units the scripts' loops visit, it among them
// (ally_units, native/caster/scripts_warlord.c), each a flag or, where true, a count.
const CASTER_ALLY_MEMBERS = Object.freeze({ ally_wind_walking: false, ally_lucky_star: false,
  ally_goblins: true, ally_warboss: false, ally_engineer: false });
// The received rows' fields, in CasterPreparation's `received` order.
const CASTER_RECEIVED_FIELDS = Object.freeze(['holy_bonus', 'resistance_to_all']);
// The globals' holder counts: each field, the `GlobalEnchantments` index it states (MASTER.CAS's
// `GEChaosSurge`, `GEBlazingEyes` and `GEEternalNight`) and the first player holding it
// (casterStatedWizards).
const CASTER_HOLDER_COUNTS = Object.freeze([['chaosSurge', 11, 0], ['blazingEyes', 32, 0],
  ['eternalNightOthers', 1, 2]]);
// MASTER.CAS's `GEKingOfUnderworld`, Ruler of Underworld.
const CASTER_GE_KING_OF_UNDERWORLD = 30;

// Each card's unit index, which is also its owner's player (conventions above).
const CASTER_CARD_UNIT = Object.freeze({ a: 0, b: 1 });

// CasterPreparation's codes of the City walls and of the City positions, by their values.
const CASTER_CITY_WALLS = Object.freeze(['none', 'damaged', 'intact']);
const CASTER_CITY_POSITIONS = Object.freeze(['outside', 'wall', 'inner']);
// CasterPreparation's codes of the node aura, by their values: `NodeAuraOn`'s realms, 1 Nature,
// 2 Sorcery and 3 Chaos (`RecalculateUnits` $005A26AB..$005A2737, F897.evidence.md).
const CASTER_NODE_AURAS = Object.freeze(['none', 'nature', 'sorcery', 'chaos']);
// The city enchantment each city global states, by MASTER.CAS's index, and its holder: the
// strategic defender's `CEWallofFire`, `CECloudofShadow`, `CEFlyingFortress`, the wards
// `CENatureWard`..`CEDeathWard`, `CEHeavenlyLight` and `CEWallofDarkness`; the strategic
// attacker's `CEGospelOfEvangelism` and `CEPestilence`, a city curse, which its reader tests only
// for any holder (`EnterCombat.CAS~"IF ( (CITYENCHANT(C,CEPestilence)>-1)"`); and
// `CEDisheartenProphesy`, a city curse held by player 2, a wizard who owns neither card's side
// (CLAUDE.md, *Rulings*; user, 2026-11-28), whose reader tests its holder above player 0
// (`UnitCalcPre.CAS~"IF (CITYENCHANT(C,CEDisheartenProphesy)>0) THEN {"`).
const CASTER_CITY_ENCHANTMENT_GLOBALS = Object.freeze({ wallOfFire: [1, 'defender'],
  cloudOfShadow: [7, 'defender'], flyingFortress: [9, 'defender'],
  spellWardNature: [10, 'defender'], spellWardSorcery: [11, 'defender'],
  spellWardChaos: [12, 'defender'], spellWardLife: [13, 'defender'],
  spellWardDeath: [14, 'defender'], heavenlyLight: [22, 'defender'],
  wallOfDarkness: [24, 'defender'], gospelOfEvangelism: [38, 'attacker'],
  pestilence: [6, 'attacker'], disheartenProphecy: [40, 2] });
// The building of the combat city each city global states, by MASTER.CAS's index, where the
// version offers it as a ported global: `BMoats`, `BHiveNetwork`, `BBaray` and `BHillfort`.
const CASTER_CITY_BUILDING_GLOBALS = Object.freeze({ fortification: 41, hiveNetwork: 48,
  baray: 49, hillfort: 50 });

// Each Caster version's own data, from its own file set (one executable serves both): its INI
// tables and loaded globals (`ini_<v>.js`) and its unit templates (`unit_types_<v>.js`), build
// products of tools/generate_com2_engine_data.py, and its request list (`control_tables.js`).
const CASTER_VERSION_DATA = Object.freeze({
  'com2_1.05.11': Object.freeze({ ini: COM2_INI, vars: COM2_VARS, unitTypes: COM2_UNIT_TYPES,
    requests: COM2_REQUESTS }),
  'com2_warlord_1.5.12.9': Object.freeze({ ini: WARLORD_INI, vars: WARLORD_VARS,
    unitTypes: WARLORD_UNIT_TYPES, requests: WARLORD_REQUESTS }),
});

// The data of `version` (CASTER_VERSION_DATA); a version with none halts.
function casterVersionData(version) {
  const data = CASTER_VERSION_DATA[version];
  if (!data) throw new Error(`Preparation: ${version} has no Caster data.`);
  return data;
}

// The template `WereWolfEffect` copies, `Unittable[168]` ($005C46D1, F854.4.evidence.md).
const CASTER_WEREWOLF_TEMPLATE = 168;

// The template row of the unit a Werewolves card's unit was converted from (conventions): the one
// row named Spearmen whose race is High Men's in `races.ini`.
function casterWerewolfSource(version) {
  const { ini, unitTypes } = casterVersionData(version);
  const races = ini['races.ini'];
  const highMen = Object.keys(races).filter(id => races[id].name === 'High Men').map(Number);
  const rows = unitTypes.filter(row => row.fields.name === 'Spearmen'
    && highMen.includes(row.fields.race || 0));
  if (highMen.length !== 1 || rows.length !== 1) {
    throw new Error(`Preparation: the ${version} tables name no one High Men Spearmen row.`);
  }
  return rows[0].type;
}

// The id `Combat.ApplyAttack.pas`:231 tests a ranged type against, the lightning bolt.
const CASTER_LIGHTNING_RANGED_TYPE = 30;

// The Ranged type token (`MODERN_RANGED_TYPES`) of `RangedType` id `id`: its class in
// `RangedType.INI`, or 'none' for an id of 0 or less or one with no image.
function casterRangedTypeToken(version, id) {
  const table = casterVersionData(version).ini['rangedtype.ini'];
  if (!(id > 0) || !table[id] || table[id].image === undefined) return 'none';
  if (table[id].ismissile === 'Yes') return 'missile';
  if (table[id].ismagic !== 'Yes') return 'boulder';
  return id === CASTER_LIGHTNING_RANGED_TYPE ? 'magic_lightning' : 'magic';
}

// The `RangedType` id a custom card states for the Ranged type `token` (conventions): the lowest
// id of the token's class in `RangedType.INI` (casterRangedTypeToken).
function casterCustomRangedType(version, token) {
  const table = casterVersionData(version).ini['rangedtype.ini'];
  const id = Object.keys(table).map(Number).sort((x, y) => x - y)
    .find(entry => token !== 'none' && casterRangedTypeToken(version, entry) === token);
  if (id === undefined) {
    throw new Error(`Preparation: RangedType.INI gives no id the class ${token}.`);
  }
  return id;
}

// The `Race` id of the base race `name` (conventions): the race of the template rows of the
// version's roster units of that base race, or for a race no roster unit has, its `races.ini` id
// (`versionUnrosteredRaces`, `data.js`).
function casterCustomRace(version, name) {
  const unrostered = versionUnrosteredRaces(version);
  if (Object.prototype.hasOwnProperty.call(unrostered, name)) return unrostered[name].id;
  const ids = new Set(Object.values(VERSION_DATA[version]).filter(unit => unit.baseRace === name)
    .map(unit => casterVersionData(version).unitTypes[unit.templateId].fields.race || 0));
  if (ids.size !== 1) {
    throw new Error(`Preparation: the ${version} roster's ${name} units name ${ids.size} races.`);
  }
  return [...ids][0];
}

// The base race (`versionBaseRaces`, `data.js`) whose `Race` id is `id` in `version`, the
// inverse of casterCustomRace. An id no base race has halts.
const _casterRaceNames = {};
function casterRaceName(version, id) {
  if (!_casterRaceNames[version]) {
    _casterRaceNames[version] = new Map(versionBaseRaces(version)
      .map(name => [casterCustomRace(version, name), name]));
  }
  const name = _casterRaceNames[version].get(id);
  if (name === undefined) throw new Error(`casterRaceName: ${version} has no base race with Race ${id}.`);
  return name;
}

// The ammunition a custom card that states a ranged type carries (CLAUDE.md, *Rulings*).
const CASTER_CUSTOM_AMMO = 4;
// The `Moves` a custom card's section states (CLAUDE.md, *Rulings*).
const CASTER_CUSTOM_MOVES = 1;

// The `UNITS.INI` key each ability control of a custom card states (CASTER_UNITS_INI_KEYS,
// `caster_abi.js`): a checkbox's key `Yes` where it is ticked, a number's key its value where it
// is active.
const CASTER_CUSTOM_ABILITY_KEYS = Object.freeze({
  stoningGaze: 'StoningGaze', stoningTouch: 'StoningTouch', deathGaze: 'DeathGaze',
  deathTouch: 'DeathTouch', doomGaze: 'DoomGaze', createUndead: 'CreateUndead',
  lifeSteal: 'Life Steal', poison: 'Poison', holyBonus: 'HolyBonus',
  resistanceToAll: 'Resistance To All', exorcise: 'Exorcise', destruction: 'Destruction',
  armorPiercing: 'ArmorPiercing', largeShield: 'LargeShield', lightningResist: 'LightningResist',
  fear: 'Fear', longRange: 'LongRange', lucky: 'Lucky', coldImmunity: 'ColdImmunity',
  magicImmunity: 'MagicImmunity', deathImmunity: 'DeathImmunity',
  missileImmunity: 'MissileImmunity', merging: 'Merging', doom: 'Doom',
  negateFirstStrike: 'NegateFirstStrike', fireImmunity: 'FireImmunity',
  nonCorporeal: 'Noncorporeal', firstStrike: 'FirstStrike', poisonImmunity: 'PoisonImmunity',
  flying: 'Flying', stoningImmunity: 'StoningImmunity', illusion: 'Illusion',
  supernatural: 'Supernatural', illusionImmunity: 'IllusionImmunity', teleporting: 'Teleporting',
  immolation: 'Immolation', invisibility: 'Invisibility', weaponImmunity: 'WeaponImmunity',
  waterWalking: 'Waterwalking', innateWindWalking: 'Windwalking', bloodSucker: 'Bloodsucker',
  caster: 'Caster', sailing: 'Sailing', transport: 'Transport', wallCrusher: 'WallCrusher',
  amplifier: 'Amplifier', noHealing: 'NoHealing',
  innateDarkForce: 'DarkForce', forester: 'Forester', mountaineer: 'Mountainwalk',
});
// The value a ticked checkbox states for an integer key (conventions).
const CASTER_CUSTOM_CHECKBOX_VALUES = Object.freeze({ Caster: 20, Transport: 1 });
// The Warlord ability controls that state a `CustomN` key (`MASTER.CAS`'s names of the slots, which
// `GETSTAT` reads as `custom[sel − 100]`, native/caster/scripts.c): the key, and the value each
// control value states. A checkbox states the value the roster's sections carry, the only one its
// readers tell from 0: Lord of Storm `Custom2=1` (`SLordOfStorm=101;`, read `>0`), Rage
// `Custom17=1` (`SRage=116;`, read `=0`) and Sapiens `Custom13=14` (`SMultiLabel=112;`, read `<>14`).
// A select states its option's value: Mariner `Custom1` (`SMariner=100;`, "1=Mariner ; 2=Echo of
// Abyss") and the custom attribute `Custom19` (`SCustomAttribute=118;`, "1=Mechanical ; 2 = Clergy
// ; 3 = Tangling Root").
const CASTER_CUSTOM_SLOT_KEYS = Object.freeze({
  lordOfStorm: ['Custom2', { true: 1 }], rage: ['Custom17', { true: 1 }],
  sapiens: ['Custom13', { true: 14 }],
  mariner: ['Custom1', { mariner: 1, echoOfAbyss: 2 }],
  customAttribute: ['Custom19', { mechanical: 1, clergy: 2, tanglingRoot: 3 }],
});

// The preparation input's `units_ini` (CasterUnitsSection) of the section `keys`, each key the
// section states by its text with its value: an integer key's integer, a boolean key's `true`
// (`Yes`). A key the loader does not read, or a value of another kind, halts.
function casterUnitsIniSection(keys) {
  const known = new Map();
  for (const entry of CASTER_UNITS_INI_KEYS) {
    if (entry.count) {
      for (let k = 1; k <= entry.count; k++) known.set(`${entry.key}${k}`, entry);
    } else known.set(entry.key, entry);
  }
  for (const [key, value] of Object.entries(keys)) {
    const entry = known.get(key);
    if (!entry || (entry.kind === 'boolean' ? value !== true : !Number.isInteger(value))) {
      throw new Error(`Preparation: a UNITS.INI section states ${key}=${JSON.stringify(value)}, `
        + 'which the loader does not read so.');
    }
  }
  const section = {};
  for (const { key, kind, count, member } of CASTER_UNITS_INI_KEYS) {
    if (kind === 'boolean') { section[member] = keys[key] === true; continue; }
    const texts = count ? Array.from({ length: count }, (_, k) => `${key}${k + 1}`) : [key];
    const values = texts.map(text => (text in keys ? keys[text] : 0));
    const stated = texts.map(text => text in keys);
    section[member] = count ? values : values[0];
    section[`${member}_stated`] = count ? stated : stated[0];
  }
  return section;
}

// The `UNITS.INI` section of the custom card `state` of `version` (conventions): its `row` and
// `keys`.
function casterCustomSection(state, version) {
  const number = (key, value) => {
    const n = Number(value);
    if (!Number.isInteger(n)) throw new Error(`Preparation: ${key} ${value} is not an integer.`);
    return n;
  };
  const attacks = state.modernAttacks;
  const keys = {
    Figures: number('Figs', state.figs), Attack: number('Atk', state.atk),
    Defense: number('Def', state.def), Resistance: number('Res', state.res),
    HP: number('HP', state.hp), Hit: 30 + number('HitChance', state.hitChance),
    ToDefend: 30 + number('ToBlkMod', state.toBlkMod),
    Ranged: number('ModernRanged', attacks.ranged), Thrown: number('ModernThrown', attacks.thrown),
    Firebreath: number('ModernFireBreath', attacks.fireBreath),
    LightningBreath: number('ModernLightningBreath', attacks.lightningBreath),
    Moves: CASTER_CUSTOM_MOVES,
    Race: casterCustomRace(version, state.identity.baseRace),
  };
  if (attacks.rangedType !== 'none') {
    keys.RangedType = casterCustomRangedType(version, attacks.rangedType);
    keys.Ammo = CASTER_CUSTOM_AMMO;
  }
  if (state.identity.baseFantastic) keys.Fantastic = true;
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (def.source !== 'ability' || !abilityValueIsActive(def, state.abilities[uiKey], version)) {
      continue;
    }
    if (CASTER_CUSTOM_SLOT_KEYS[uiKey]) {
      const [slot, values] = CASTER_CUSTOM_SLOT_KEYS[uiKey];
      const value = values[String(state.abilities[uiKey])];
      if (value === undefined) {
        throw new Error(`Preparation: ${uiKey} ${JSON.stringify(state.abilities[uiKey])} states `
          + `no ${slot}.`);
      }
      keys[slot] = value;
      continue;
    }
    const key = CASTER_CUSTOM_ABILITY_KEYS[uiKey];
    if (!key) continue;
    const entry = CASTER_UNITS_INI_KEYS.find(row => row.key === key);
    if (entry.kind === 'boolean') keys[key] = true;
    else if (state.abilities[uiKey] === true) keys[key] = CASTER_CUSTOM_CHECKBOX_VALUES[key];
    else keys[key] = number(uiKey, state.abilities[uiKey]);
  }
  const special = unittypeIdsForVersion(version)[state.identity.specialUnit];
  return { row: Number.isInteger(special) ? special : casterVersionData(version).unitTypes.length,
    keys };
}

// The support tables. CoM2's module creates a unit through `NewUnit` and its recalculation, and runs
// the combat start before card A's side's click (native/caster/combat_start.c), with the combat
// city the globals frame's city settings state (casterCombatCity) and the click's squares its City
// positions state (native/caster/click.c). Its table's rows state what its translation executes:
// roster cards that are no hero, custom cards, the four levels a unit that is no hero reaches by
// experience, each weapon and armor the card offers, Orihalcon refused beside Normal weapons
// (casterCityBuild), and a Werewolves card (`werewolves`).
// `requests` lists the keys of the request list's rows (COM2_REQUESTS, `control_tables.js`) whose
// cast the module executes: its screens, its effect routine and that routine's continuation
// (native/caster/requests.c): the overland unit enchantments `SpellEffect`'s group 1 and 15 arm
// stores (native/caster/spelleffect.c), Blood Lust, Destiny and Wraith Form among them, the other
// overland conversions (the Chaos Channels outcomes, through `SpellEffect`'s spell-93 arm, and the
// stages of the Undead marker and Animated earlier, which cast nothing), and the combat ones
// `CombatSpellEffect`'s group 1 and 15 store makes (native/caster/combat_spells.c): Haste, Mystic
// Surge and Discipline cast in combat; Exaltation, through its arm's `Combatheal`; Frozen, Ice
// Bolt through its SpellGroup 4 arm's `ApplyDamageSpell`, whose damage is not dealt; and the curses
// its resistance roll and curse stores make: Mind Storm, Web (its spell-5 arm), the Warp Creature outcomes, Vertigo, Weakness, Black Sleep,
// Shatter and Mislead; the combat globals its group-10 body stores (Prayer, High Prayer, Blazing
// March, Supreme Light, Breakthrough, Mass Invisibility, Black Prayer and Terror on a card, and the
// globals frame's Darkness, Warp Reality and Blur); and the combat stage's conversions, Raise Dead
// and Animate Dead, through `InitializeCombatSpellcasting`'s cases. An overland cast, a Werewolves
// card's Lycanthropy among them, ends in `SpellEffect`'s common tail, whose `Checkfordrowning`
// drowns no unit (CLAUDE.md, *Rulings*: the seaworthy stack; native/caster/spelleffect.c).
// `combatSummoned`: the Combat Summoned control and its Lesser Demon sub-control are executed, a
// summon whose `CombatSummonUnit` creates the card's unit in the combat stage (casterCardSummon);
// the summoned unit's requests are combat casts. `unitCastSummons`: the summons, by spell id, that
// `spells.ini` marks `Disabled`, each with the type of the off-card unit of the card's side that
// casts it (CLAUDE.md, *Rulings*: Construct Catapult [260] by a Mechaniacs unit, type 357).
// `unportedSummons`: the summons, by spell id, the table does not execute, each with its reason.
// `click`: the module resolves the click of two prepared units (native/caster/click.c), for the
// card and the matrix (casterClickSupported, `caster_card.js`).
// `page`: false where the page publishes nothing for the version, which it serves as one that
// executes nothing (engineRoutines, `engines.js`), and only headless callers prepare its cards.
// `creationCity`: the city that built the unit is the one the card's creation-city controls state
// (casterCreationCity), not the city-build Ruling's (casterCityBuild).
// Warlord's module creates a roster card's unit as CoM2's does, but its scripts on that path
// (native/caster/scripts_warlord.c) are ported only in part, so its preparation is not published:
// it executes custom cards, as CoM2's, with Warlord's slot keys (CASTER_CUSTOM_SLOT_KEYS), a
// Werewolves card, as CoM2's (`werewolves`), each weapon and armor the card offers, which state the
// creation city's grants (casterCreationCity), and the four levels of experience; the click, on
// the shared routines, whose closing `RecalculateUnits` runs Warlord's `UnitCalcPre.CAS` and `UnitCalc.CAS` (native/caster/terminal.c); its requests (WARLORD_REQUEST_ROWS), each overland one through
// `SpellEffect` and its tail's `OLSpell.CAS` and each combat one through `CombatSpellEffect` and
// its tail's `COSpell.CAS`, the returns through `InitializeCombatSpellcasting`, and the Undead
// marker and Animated earlier as their stages, and the statement Frozen as its own
// (run_statement); its Combat Summoned
// and Lesser Demon controls, Construct Catapult's summon by an off-card Mechaniacs unit among them,
// but for the summons `unportedSummons` names (Budding and Air Support Doctrine, left unsupported
// by the user's decisions, 2026-11-23 and 2026-11-24); and of its other
// controls, the ported rows (WARLORD_PORTED, `control_tables.js`).
const CASTER_SUPPORT_TABLES = Object.freeze({
  'com2_1.05.11': Object.freeze({
    requests: Object.freeze(['resistElements', 'elementalArmor', 'ironSkin', 'resistMagic',
      'guardianWind', 'enchantment_invisibility', 'enchantment_magicImmunity', 'trueSight', 'bless',
      'lionheart', 'invulnerability', 'enchantment_fear', 'enchantment_immolation', 'endurance',
      'landLinking', 'focusMagic', 'spellLock', 'holyWeapon', 'holyArmor', 'flameBlade',
      'discipline', 'heroism', 'enchantment_flying', 'enchantment_waterWalking', 'windWalking',
      'haste', 'mysticSurge', 'mindStorm',
      'warpResist', 'warpAttack', 'warpDefense', 'vertigo', 'weakness', 'blackSleep', 'shatter',
      'mislead', 'ccDefense', 'ccFireBreath', 'ccFlight', 'undead', 'animatedEarlierWay',
      'bloodLust', 'destiny', 'wraithForm', 'raiseDead', 'animated', 'prayer', 'highPrayer',
      'blazingMarch', 'supremeLight', 'breakthrough', 'massInvisibility', 'blackPrayer', 'terror',
      'webbed', 'frozen', 'buried', 'darkness', 'warpReality', 'defenderBlur', 'exaltation']),
    level: Object.freeze({ normal: 1, regular: 2, veteran: 3, elite: 4 }),
    weapon: Object.freeze(['normal', 'magic', 'mithril', 'adamantium']),
    armor: Object.freeze(['normal', 'orihalcon']),
    customCards: true,
    werewolves: true,
    combatSummoned: true,
    click: true,
    page: true,
  }),
  'com2_warlord_1.5.12.9': Object.freeze({
    requests: Object.freeze(WARLORD_REQUEST_ROWS.map(({ key }) => key)),
    level: Object.freeze({ normal: 1, regular: 2, veteran: 3, elite: 4 }),
    weapon: Object.freeze(['normal', 'magic', 'mithril', 'adamantium']),
    armor: Object.freeze(['normal', 'orihalcon']),
    creationCity: true,
    customCards: true,
    werewolves: true,
    combatSummoned: true,
    unitCastSummons: Object.freeze({ 260: 357 }),
    unportedSummons: Object.freeze({
      ...Object.fromEntries([286, 287, 288, 289].map(spell => [spell, "Budding, cast by a "
        + "unit's ability, is left unsupported in this version by the user's decision"])),
      380: "Air Support Doctrine's summon, which reads its caster's fortress city and every city "
        + "it owns, is left unsupported in this version by the user's decision",
    }),
    click: true,
    page: true,
  }),
});

// The support table of `version`, or null where no Caster table states one.
function casterSupportTable(version) {
  return CASTER_SUPPORT_TABLES[version] || null;
}

// Whether the page publishes the preparations of `version` (its table's `page`).
function casterPagePublishes(version) {
  const table = casterSupportTable(version);
  return !!(table && table.page);
}

// The experience `level` (a support table's level, 1 upward) starts at: `@Vars@ExpToLevel[level]`.
function casterLevelExperience(version, level) {
  const table = casterVersionData(version).vars['@Vars@ExpToLevel'];
  if (!Number.isInteger(level) || level < 1 || level > table.length) {
    throw new Error(`Preparation: level ${level} is outside @Vars@ExpToLevel[1..${table.length}].`);
  }
  return table[level - 1];
}

// The translated card `state` on `side` of `version`: `source`, CasterPreparation's members by
// name, or the reasons it is unsupported (`unsupported`), each naming the side.
function casterTranslateCard(state, version, side) {
  if (!(side in CASTER_CARD_UNIT)) throw new Error(`Preparation: unknown side ${side}.`);
  const table = casterSupportTable(version);
  if (!table) throw new Error(`Preparation: ${version} has no Caster support table.`);
  const reasons = [];
  const label = side === 'a' ? 'Attacker' : 'Defender';
  const unsupported = text => reasons.push(`${label}: ${text}`);
  const identity = state.identity || {};
  const roster = Number.isInteger(identity.templateId);
  let type = identity.templateId;
  let section = null;
  const werewolf = roster && identity.templateId === CASTER_WEREWOLF_TEMPLATE;
  if (identity.isHero) unsupported('Heroes are not supported for this version yet');
  if (!roster) {
    if (!table.customCards) unsupported('A custom unit is not ported for this version yet');
    else {
      section = casterCustomSection(state, version);
      type = section.row;
    }
  } else {
    const template = casterVersionData(version).unitTypes[identity.templateId];
    if (!template || template.type !== identity.templateId) {
      throw new Error(`Preparation: side ${side} names template ${identity.templateId}, which `
        + `the ${version} unit table does not have.`);
    }
    const name = template.fields.name;
    if (werewolf) {
      if (table.werewolves !== true) unsupported(`${name}: ${table.werewolves}`);
      type = casterWerewolfSource(version);
    }
    const numbers = [['figs', 'figures', 'Figures'], ['atk', 'attack', 'Melee'],
      ['def', 'defense', 'Defense'], ['res', 'resistance', 'Resistance'],
      ['hp', 'hp', 'Hit Points']];
    for (const [key, field, what] of numbers) {
      const value = Number(state[key]);
      if (value !== (template.fields[field] || 0)) {
        unsupported(`${what} ${state[key]} differs from the ${name} template's `
          + `${template.fields[field] || 0}`);
      }
    }
    // The modern attack channels; the ranged strength as the stat view reads it, 0 for a
    // `rangedtype` of 0 or less (CASTER_STAT_CHAINS, `caster_prepare.js`).
    const fields = template.fields;
    const channels = [['ranged', fields.rangedtype > 0 ? fields.ranged || 0 : 0, 'Ranged'],
      ['thrown', fields.thrown || 0, 'Thrown'], ['fireBreath', fields.firebreath || 0, 'Fire Breath'],
      ['lightningBreath', fields.lightningbreath || 0, 'Lightning Breath']];
    for (const [key, base, what] of channels) {
      if (Number(state.modernAttacks[key]) !== base) {
        unsupported(`${what} ${state.modernAttacks[key]} differs from the ${name} template's ${base}`);
      }
    }
    const rangedType = casterRangedTypeToken(version, fields.rangedtype);
    if (state.modernAttacks.rangedType !== rangedType) {
      unsupported(`Ranged type ${state.modernAttacks.rangedType} differs from the ${name} `
        + `template's ${rangedType}`);
    }
  }
  if (!(state.level in table.level)) {
    throw new Error(`Preparation: side ${side} states level ${JSON.stringify(state.level)}, `
      + `which ${version} does not offer.`);
  }
  // The card's Damage Taken, which the module's preparation deals after the combat start
  // (apply_card_damage, native/caster/prepare.c).
  const damage = Number(state.dmg);
  if (!Number.isInteger(damage) || damage < 0) {
    throw new Error(`Preparation: side ${side} states Damage Taken ${JSON.stringify(state.dmg)}.`);
  }
  for (const [key, values] of [['weapon', table.weapon], ['armor', table.armor]]) {
    if (values.includes(state[key])) continue;
    const option = cardField(key).options.find(([value]) => value === state[key]);
    if (!option) {
      throw new Error(`Preparation: side ${side} states ${key} ${JSON.stringify(state[key])}, `
        + 'which no control offers.');
    }
    unsupported(`${cardField(key).control} ${option[1]} is not ported for this version yet`);
  }
  // A marked control the roster record does not state is an effect the port does not execute,
  // unless it is a request the table executes (casterOrderedRequests), or it states the card's
  // side's wizard or the off-card units of its side (below).
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!(uiKey in state.abilities)) continue;
    if (state.abilities[uiKey] === versionGatedClearedValue(def, version)) continue;
    if (roster && rosterRecordStatesAbility(def, version)) continue;
    if (!roster && def.source === 'ability'
      && (CASTER_CUSTOM_ABILITY_KEYS[uiKey] || CASTER_CUSTOM_SLOT_KEYS[uiKey])) continue;
    if (table.requests.includes(uiKey)) continue;
    if (table.combatSummoned && CASTER_SUMMON_KEYS.includes(uiKey)) continue;
    const row = controlTable(version).panel.get(uiKey);
    if (!row) {
      throw new Error(`Preparation: side ${side} marks '${uiKey}', which the ${version} control `
        + 'table does not offer.');
    }
    if (CASTER_STATED_KINDS.includes(row.kind)) continue;
    unsupported(`${row.label} is not ported for this version yet`);
  }
  if (!CASTER_CITY_POSITIONS.includes(state.cityPosition)) {
    throw new Error(`Preparation: side ${side} states City position `
      + `${JSON.stringify(state.cityPosition)}, which no control offers.`);
  }
  const summon = casterCardSummon(state, version, roster, type, unsupported);
  const refusals = [...summon.refusals];
  // A Combat Summoned card's unit has no overland existence (CLAUDE.md, *Rulings*): no end of its
  // owner's turn passed with it in play, so `OverlandEndTurn.CAS`'s Obsolescence Rearmament pass,
  // which its control states (native/caster/prepare.c), never ran on it.
  if (summon.spell && state.abilities.obsolescenceRearmament === true
    && controlTable(version).panel.has('obsolescenceRearmament')) {
    refusals.push({ key: 'obsolescenceRearmament', reason: 'the summon creates the unit during '
      + 'the combat, after every end of turn before it' });
  }
  const city = table.creationCity
    ? casterCreationCity(state, version, roster ? identity.templateId : null, werewolf,
      summon.spell, section, side, refusal => refusals.push(refusal))
    : casterCityBuild(state, version, roster ? identity.templateId : null, werewolf,
      summon.spell, section, side, refusal => refusals.push(refusal));
  const requests = casterCardRequests(state, version, side);
  if (reasons.length) return { supported: false, unsupported: reasons };
  // The card's side's wizard, player CASTER_CARD_UNIT[side]: each marked global enchantment and
  // retort row's entry. A per-side row is stated from the globals' `perSide`
  // (casterCreatePreparationContext), which carries both cards'.
  const player = CASTER_CARD_UNIT[side];
  const retorts = new Array(CASTER_PLAYERS * 18).fill(0);
  const globals = new Array(CASTER_PLAYERS * 100).fill(0);
  const research = new Array(400).fill(0);
  const wizardData = new Array(100).fill(0);
  const received = [0, 0];
  // The ally rows' CasterPreparation members, each none where no row states it.
  const allies = Object.fromEntries(Object.entries(CASTER_ALLY_MEMBERS)
    .map(([member, count]) => [member, count ? 0 : false]));
  let homeRace = 0;
  let squareKind = 0;
  let summonSquareKind = 0;
  let dice = 0;
  for (const row of controlTable(version).panel.values()) {
    if (row.kind === 'dice') {
      const value = state.abilities[row.key];
      if (!(value in CASTER_DICE_FLAGS)) {
        throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(value)}, `
          + 'which its control does not offer.');
      }
      // A unit its summon creates during the combat is not on the combat tile when combat entry
      // hashes the flag (`EnterCombat.CAS!NODEISSOULESS!`'s loop over the tile's units).
      if (summon.spell && CASTER_DICE_FLAGS[value]) {
        refusals.push({ key: row.key, reason: 'the summon creates the unit during the combat, '
          + "after combat entry's hash" });
      } else dice = CASTER_DICE_FLAGS[value];
      continue;
    }
    if (row.kind === 'summonSquare') {
      const def = casterAbilityUiDef(row.key);
      const value = state.abilities[row.key];
      if (!def || !def.options.some(([option]) => option === value)) {
        throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(value)}, `
          + 'which its control does not offer.');
      }
      if (summon.spell === CASTER_EARTH_ELEMENTAL_SUMMON) summonSquareKind = Number(value);
      else if (value !== versionGatedClearedValue(def, version)) {
        refusals.push({ key: row.key, reason: 'only an Earth Elemental summoned during the '
          + 'combat states the square its summon targeted' });
      }
      continue;
    }
    if (row.kind === 'square') {
      const def = casterAbilityUiDef(row.key);
      const value = state.abilities[row.key];
      if (!def || !def.options.some(([option]) => option === value)) {
        throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(value)}, `
          + 'which its control does not offer.');
      }
      squareKind = Number(value);
      continue;
    }
    if (row.kind === 'homeRace') {
      const def = casterAbilityUiDef(row.key);
      const value = state.abilities[row.key];
      if (!def || !def.options.some(([option]) => option === value)) {
        throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(value)}, `
          + 'which its control does not offer.');
      }
      homeRace = Number(value);
      continue;
    }
    if (row.kind === 'ally') {
      if (!Object.hasOwn(CASTER_ALLY_MEMBERS, row.member)) {
        throw new Error(`Preparation: the ${version} ally row '${row.key}' states no `
          + 'CasterPreparation member.');
      }
      const value = state.abilities[row.key];
      if (CASTER_ALLY_MEMBERS[row.member]) {
        const count = numberControlEntry(abilityNumberRange(casterAbilityUiDef(row.key)), value);
        if (count === null) {
          throw new Error(`Preparation: side ${side} ${row.label} ${JSON.stringify(value)} is `
            + 'outside its integer range.');
        }
        allies[row.member] = count;
      } else {
        if (typeof value !== 'boolean') {
          throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(value)}, `
            + 'not a checkbox state.');
        }
        allies[row.member] = value;
      }
      continue;
    }
    if (row.kind === 'receivedBonus') {
      const def = casterAbilityUiDef(row.key);
      const value = numberControlEntry(abilityNumberRange(def), state.abilities[row.key]);
      if (value === null) {
        throw new Error(`Preparation: side ${side} ${row.label} `
          + `${JSON.stringify(state.abilities[row.key])} is outside its integer range.`);
      }
      received[CASTER_RECEIVED_FIELDS.indexOf(row.field)] = value;
      continue;
    }
    if (!['wizardGlobal', 'retort', 'wizardData', 'research'].includes(row.kind)) continue;
    if (typeof state.abilities[row.key] !== 'boolean') {
      throw new Error(`Preparation: side ${side} ${row.label} is `
        + `${JSON.stringify(state.abilities[row.key])}, not a checkbox state.`);
    }
    if (!state.abilities[row.key]) continue;
    if (row.kind === 'wizardGlobal') globals[player * 100 + row.index - 1] = 1;
    else if (row.kind === 'retort') retorts[player * 18 + row.index - 1] = 1;
    else if (row.kind === 'wizardData') wizardData[row.index - 1] = row.value;
    else {
      research[row.index - 1] = 1;
      if (row.retort) retorts[player * 18 + row.retort - 1] = 1;
    }
  }
  return { supported: true, source: {
    card: CASTER_CARD_UNIT[side], type,
    experience: casterLevelExperience(version, table.level[state.level]), damage,
    section: !!section, units_ini: casterUnitsIniSection(section ? section.keys : {}),
    werewolf, water: false, summon: summon.spell, summon_caster: summon.caster,
    ...city,
    retorts, globals, bad_moon: false, good_moon: false, nature_conjunction: false,
    chaos_conjunction: false, received,
    ...allies, strategic_defender: CASTER_CARD_UNIT.b,
    ...casterCombatCity(null),
    city_position: CASTER_CITY_POSITIONS.indexOf(state.cityPosition), node_aura: 0,
    ...casterRequestSource(requests), research, wizard_data: wizardData,
    options: new Array(100).fill(0), home_race: homeRace, other_home_race: 0,
    square_kind: squareKind,
    summon_square_kind: summonSquareKind, ...casterWarlordTerrain(null), dice,
    poxbearers: [0, 0], hurricane_holders: 0, uphill_battle: 0,
  }, requests, refusals };
}

// CasterPreparation's `request_count` and `requests` of the ordered requests `requests`
// (casterCardRequests, casterOrderedRequests), the rest zero requests.
function casterRequestSource(requests) {
  return { request_count: requests.length, requests: [...requests.map(({ request }) => request),
    ...Array.from({ length: CASTER_REQUESTS - requests.length }, () => ({ spell: 0, side: 0,
      beneficial: false, conversion: false, undead_marker: false, animated_earlier: 0, cause: 1,
      combat: false, drawn: 0, unit_cast: false, statement: 0 }))] };
}

// The ability or enchantment def (abilityUiDefs, built once) whose control key
// (cardStateAbilityUiKey) is `key`, the first where several share it; undefined where none does.
let casterAbilityUiDefsByKey = null;
function casterAbilityUiDef(key) {
  if (!casterAbilityUiDefsByKey) {
    casterAbilityUiDefsByKey = new Map();
    for (const def of abilityUiDefs()) {
      const uiKey = cardStateAbilityUiKey(def);
      if (!casterAbilityUiDefsByKey.has(uiKey)) casterAbilityUiDefsByKey.set(uiKey, def);
    }
  }
  return casterAbilityUiDefsByKey.get(key);
}

// Whether the card or globals control `key` of `version` is marked in `values`: set to other than
// its off value.
function casterRequestMarked(values, key, version) {
  const def = casterAbilityUiDef(key);
  if (def) return key in values && values[key] !== versionGatedClearedValue(def, version);
  const row = globalField(key);
  const off = fieldOffValue(row);
  return row.type === 'num' ? Number(values[key]) !== off : values[key] !== off;
}

// The write cause (CASTER_WRITE_CAUSES) of each executed request's effect, by its key: the cause
// of the `RecalculateUnits` block that applies the enchantment it stores, or, where none does, a
// cause of its own.
const CASTER_REQUEST_CAUSES = Object.freeze({
  resistElements: 'resistElements', elementalArmor: 'elementalArmor', ironSkin: 'ironSkin',
  resistMagic: 'resistMagic', guardianWind: 'guardianWind',
  enchantment_invisibility: 'invisibility', enchantment_magicImmunity: 'magicImmunity',
  trueSight: 'trueSight', bless: 'bless', lionheart: 'lionheart',
  invulnerability: 'invulnerability', enchantment_fear: 'cloakOfFear',
  enchantment_immolation: 'immolation', endurance: 'endurance', landLinking: 'landLink',
  focusMagic: 'focusMagic', spellLock: 'spellLock', holyWeapon: 'holyWeapon',
  holyArmor: 'holyArmor', flameBlade: 'flameBlade', discipline: 'discipline',
  heroism: 'heroism', enchantment_flying: 'flight', enchantment_waterWalking: 'waterWalking',
  windWalking: 'windWalking', haste: 'haste', mysticSurge: 'mysticSurge',
  mindStorm: 'mindStorm', webbed: 'web', warpResist: 'warpResist', warpAttack: 'warpAttack',
  warpDefense: 'warpDefense', vertigo: 'vertigo', weakness: 'weakness', blackSleep: 'blackSleep',
  shatter: 'shatter', mislead: 'misfortuneAura',
  ccDefense: 'chaosChannelsArmor', ccFireBreath: 'chaosChannelsBreath',
  ccFlight: 'chaosChannelsFlight', undead: 'undead', animatedEarlierWay: 'animated',
  bloodLust: 'bloodLust', destiny: 'destiny', wraithForm: 'wraithForm',
  raiseDead: 'raiseDead', animated: 'animateDead', prayer: 'prayer', highPrayer: 'highPrayer',
  blazingMarch: 'blazingMarch', supremeLight: 'supremeLight', breakthrough: 'breakthrough',
  massInvisibility: 'massInvisibility', blackPrayer: 'blackPrayer', terror: 'terror',
  frozen: 'frozen', buried: 'buried', darkness: 'darkness', warpReality: 'warpReality',
  defenderBlur: 'blur', exaltation: 'exaltation',
  // Warlord's own requests.
  ownTrueLight: 'trueLight', eyeOfHeaven: 'eyeOfHeaven',
  spiritLink: 'spiritLink', rebuild: 'rebuild', vampirism: 'vampirism', apotheosis: 'apotheosis',
  natureLink: 'natureLink', tacticalDrill: 'discipline', transmuteEquipment: 'transmuteEquipment',
  divineProtection: 'divineProtection', sanctify: 'sanctify', fieryFury: 'fieryFury',
  insulation: 'insulation', shadowStrike: 'shadowStrike', colossalStrength: 'colossalStrength',
  venom: 'venom', planewalking: 'planewalking', rally: 'rally',
  beatOfSwiftness: 'beatOfSwiftness', aetherSurge: 'aetherSurge', blazeOfGlory: 'blazeOfGlory',
  luckyStar: 'luckyStar', flameBladeWarlord: 'flameBlade', disciplineCombat: 'discipline',
  zeal: 'zeal', berserkWarlord: 'berserk', temporalTwist: 'temporalTwist', soulFlay: 'soulFlay',
  liability: 'misfortuneAura', rust: 'rust', nausea: 'conjuringPact', hierophany: 'hierophany',
  revenant: 'revenant',
});

// CasterRequest's `statement` of each Warlord `statement` row (WARLORD_REQUEST_ROWS): which state
// the other side left on the unit (run_statement, native/caster/requests.c).
const CASTER_STATEMENTS = Object.freeze({ frozen: 1 });

// The enchantment each row marking an outcome of a spell drawn at random stores, which the
// effect's draw is taken to have picked (CLAUDE.md, *Rulings*): Warp Creature's, whose
// `WarpCreatureEffect` maps its draw 0 to `EncWarpAttack` (6), 1 to `EncWarpDefense` (7) and any
// other to `EncWarpResist` (8) (`F250.2.combat.reconstruction.md`, $5C8E9C..$5C8EBA); and Chaos
// Channels', whose `ChaosChannelsEffect` stores `EncCCArmor` (35), `EncCCFlight` (34) or
// `EncCCBreath` (33) for its draw 0, 1 or 2 (F346.evidence.md).
const CASTER_DRAWN_OUTCOMES = Object.freeze({ warpAttack: 6, warpDefense: 7, warpResist: 8,
  ccDefense: 35, ccFlight: 34, ccFireBreath: 33 });

// The C code of the request `key`'s write cause (CASTER_REQUEST_CAUSES): its position in
// CASTER_WRITE_CAUSES, from 1.
function casterRequestCause(key) {
  const code = CASTER_WRITE_CAUSES.findIndex(cause => cause.key === CASTER_REQUEST_CAUSES[key]) + 1;
  if (!code) throw new Error(`Preparation: the request '${key}' names no write cause.`);
  return code;
}

// Each modern curse row's `resistanceRoll` (COM2_REQUESTS, WARLORD_REQUESTS) is
// `CombatSpellEffect`'s: the cast of a spell of `SpellGroup` 13 or 16, or of spell 68 or 89, rolls
// `ResistanceRoll` ($005CA006..$005CA0EC), except in group 14 ($005CA088..$005CA0AC); every other
// cast joins the dispatch without one (native/caster/combat_spells.c); or, for a Warlord row of
// WARLORD_SCRIPT_ROLLS, its script's. Halts when the page loads otherwise.
for (const [name, requests, vars, scriptRolls] of [['CoM2', COM2_REQUESTS, COM2_VARS, []],
  ['Warlord', WARLORD_REQUESTS, WARLORD_VARS, WARLORD_SCRIPT_ROLLS]]) {
  for (const row of requests.filter(entry => entry.addresses === 'enemy')) {
    const group = vars['@Vars@SpellTable.SpellGroup'][row.spell];
    const rolls = ((group === 13 || group === 16 || row.spell === 68 || row.spell === 89)
      && group !== 14) || scriptRolls.includes(row.key);
    if (rolls !== row.resistanceRoll) {
      throw new Error(`Preparation: the ${name} curse '${row.key}' states resistanceRoll `
        + `${row.resistanceRoll}; its cast of spell ${row.spell} rolls ${rolls}.`);
    }
  }
}

// The ways of Animated earlier, by the value of its control, as CasterRequest's
// `animated_earlier`.
const CASTER_ANIMATED_EARLIER_WAYS = Object.freeze({ necromancy: 1, animateDead: 2 });

// The side CasterRequest states for a marked global of the addressing `addresses`
// (COM2_GLOBAL_ADDRESSES): -1 for one card A's side casts, -2 for one card B's side casts.
const CASTER_GLOBAL_SIDES = Object.freeze({ global: -1, defenderGlobal: -2 });
// The CasterRequest side of a `sideGlobal` row (SIDE_GLOBAL_ADDRESSES) by the card that marks it,
// as a global's: -1 where card A's side casts it, -2 where card B's does.
const CASTER_SIDE_GLOBAL_SIDES = Object.freeze({ a: -1, b: -2 });

// The request `row` (COM2_REQUESTS) on the card `side`, or a marked global (CASTER_GLOBAL_SIDES), as
// a CasterRequest, with its control's value `value`: a control whose value names the layer the
// spell was cast in (CoM2 Discipline, CLAUDE.md, *Rulings*) states a combat cast by `combat`, and
// Animated earlier's names its way. A Warlord `statement` row states its statement
// (CASTER_STATEMENTS).
function casterRequest(row, side, value) {
  const way = row.animated ? CASTER_ANIMATED_EARLIER_WAYS[value] : 0;
  if (way === undefined) {
    throw new Error(`Preparation: ${row.key} ${JSON.stringify(value)} names no way of Animated `
      + 'earlier.');
  }
  const global = row.addresses === SIDE_GLOBAL_ADDRESSES ? CASTER_SIDE_GLOBAL_SIDES[side]
    : CASTER_GLOBAL_SIDES[row.addresses];
  const statement = row.statement ? CASTER_STATEMENTS[row.key] : 0;
  if (statement === undefined) {
    throw new Error(`Preparation: the statement row '${row.key}' names no statement.`);
  }
  return { spell: row.spell, side: global === undefined ? CASTER_CARD_UNIT[side] : global,
    beneficial: row.addresses !== 'enemy', conversion: row.conversion,
    undead_marker: row.marker, animated_earlier: way, cause: casterRequestCause(row.key),
    combat: value === 'combat', drawn: CASTER_DRAWN_OUTCOMES[row.key] || 0,
    unit_cast: !!row.unitCast, statement };
}

// The Combat Summoned control and its Lesser Demon sub-control (casterCardSummon).
const CASTER_SUMMON_KEYS = Object.freeze(['combatSummoned', 'lesserDemon']);
// The unit type Summon Demon creates, the Demon, `spells.ini` [191]'s `SummonedUnit`.
const CASTER_LESSER_DEMON_TYPE = 169;
// The Demon Lord's `UNITS.INI` row, the casting unit `CombatSummonUnit` tests for
// (Spells.CombatSummonUnit.pas, `inferred_DemonLordUnitType = $00AD`).
const CASTER_DEMON_LORD_TYPE = 173;
// Warlord's Earth Elemental summon (`MASTER.CAS~"SEarthElemental = 30;"`), the one whose card
// states the square it targeted (`summonSquare`, the Warlord terrain Ruling).
const CASTER_EARTH_ELEMENTAL_SUMMON = 30;

// The city that built a card's unit (conventions): its square and the plane's size, the square of
// the ore granting the card's Weapon and of the Orihalcon granting its Armor.
const CASTER_CITY_SQUARE = Object.freeze({ plane: 1, x: 20, y: 10 });
const CASTER_CITY_PLANE_SIZE = Object.freeze({ x: 60, y: 40 });
const CASTER_WEAPON_ORE_SQUARE = Object.freeze({ x: 21, y: 10 });
const CASTER_ORIHALCON_ORE_SQUARE = Object.freeze({ x: 19, y: 10 });
// The `CreateUnit.CAS` constant of the ore whose tile in the city's range grants each Weapon's
// material (CASTER_NATIVE_SCRIPT_CONSTANTS, `caster_abi.js`).
const CASTER_WEAPON_ORES = Object.freeze({ magic: null, mithril: 'CAS_OREMITHRIL',
  adamantium: 'CAS_OREADAMANTIUM' });

// CasterPreparation's city members of the card `state` (conventions): no city, or the city with
// Philosopher's Stone that built the unit, for a card whose Weapon is a grant of that city's
// `CreateUnit.CAS` (CLAUDE.md, *Rulings*: the city-build Ruling; F854.3c.evidence.md, *Findings*).
// `template` is a roster card's template row, null for a custom card, whose `section`
// (casterCustomSection) states its race. A Fantastic row's unit, a Werewolves card's, which
// `WereWolfEffect` makes keeping none of the converted unit's grants, and a Combat Summoned card's
// (`summon`) are the units the game creates with none of the script's grants, so their Weapon and
// Armor state none, and each that is not Normal is refused (`refuse`, a `{ key, reason }`
// no-effect mark). The script grants Orihalcon only beside magic weapons, so Armor Orihalcon is
// refused on a card whose Weapon is Normal (CLAUDE.md, *Rulings*: the city-build Ruling), and the
// unit is stated as no city built it.
function casterCityBuild(state, version, template, werewolf, summon, section, side, refuse) {
  const { unitTypes } = casterVersionData(version);
  const none = { city: false, city_race: 0, city_owner: 0, city_plane: 1, city_x: 1, city_y: 1,
    plane_size_x: 0, plane_size_y: 0,
    building_count: 0, buildings: new Array(CASTER_CITY_BUILDINGS).fill(0),
    enchantment_count: 0, enchantments: new Array(CASTER_CITY_ENCHANTMENTS).fill(0),
    enchantment_values: new Array(CASTER_CITY_ENCHANTMENTS).fill(0),
    tile_count: 0, tiles: Array.from({ length: CASTER_STATED_TILES }, () => ({ plane: 1, x: 1,
      y: 1, ore: 0, corrupted: false, city_count: 0 })),
    city_famine: false, pillar_lucky: false, chaos_rift_warp: 0 };
  if (template === null && !section) return none;
  const fantastic = template === null ? !!state.identity.baseFantastic
    : !!unitTypes[template].fields.Fantastic;
  if (fantastic || werewolf || summon) {
    const created = werewolf
      ? "Werewolves are made from a converted unit, keeping none of its city's grants"
      : summon ? "the summon creates the unit with none of a city's grants"
        : "a Fantastic unit is created with none of a city's grants";
    if (state.weapon !== 'normal') {
      refuse({ key: 'weapon', reason: `${created}, so its weapons are Normal` });
    }
    if (state.armor === 'orihalcon') {
      refuse({ key: 'armor', reason: `${created}, so it has no Orihalcon` });
    }
    return none;
  }
  if (state.weapon === 'normal') {
    if (state.armor === 'orihalcon') {
      refuse({ key: 'armor', reason: 'the city grants Orihalcon only with magic weapons, and the '
        + 'unit has Normal weapons' });
    }
    return none;
  }
  if (!(state.weapon in CASTER_WEAPON_ORES)) {
    throw new Error(`Preparation: side ${side} states weapon ${JSON.stringify(state.weapon)}, `
      + 'which no city grant makes.');
  }
  const owner = CASTER_CARD_UNIT[side];
  const ores = [];
  if (CASTER_WEAPON_ORES[state.weapon] !== null) {
    ores.push({ ...CASTER_WEAPON_ORE_SQUARE,
      ore: CASTER_NATIVE_SCRIPT_CONSTANTS[version][CASTER_WEAPON_ORES[state.weapon]] });
  }
  if (state.armor === 'orihalcon') {
    ores.push({ ...CASTER_ORIHALCON_ORE_SQUARE,
      ore: CASTER_NATIVE_SCRIPT_CONSTANTS[version].CAS_OREORIHALCON });
  }
  const enchantments = [...none.enchantments];
  const values = [...none.enchantment_values];
  enchantments[0] = CASTER_NATIVE_SCRIPT_CONSTANTS[version].CAS_CEPHILSTONE;
  values[0] = owner;
  const tiles = none.tiles.map((tile, k) => (k < ores.length
    ? { plane: CASTER_CITY_SQUARE.plane, x: ores[k].x, y: ores[k].y, ore: ores[k].ore,
      corrupted: false, city_count: 0 } : tile));
  return { ...none, city: true,
    city_race: template === null ? section.keys.Race : unitTypes[template].fields.race || 0,
    city_owner: owner, city_plane: CASTER_CITY_SQUARE.plane, city_x: CASTER_CITY_SQUARE.x,
    city_y: CASTER_CITY_SQUARE.y, plane_size_x: CASTER_CITY_PLANE_SIZE.x,
    plane_size_y: CASTER_CITY_PLANE_SIZE.y, enchantment_count: 1, enchantments,
    enchantment_values: values, tile_count: ores.length, tiles };
}

// MASTER.CAS's `CEEvilPresence` and `CEChaosRift`.
const CASTER_CEEVILPRESENCE = 4;
const CASTER_CECHAOSRIFT = 2;

// The MASTER.CAS race of a generic unit, `RCGeneric`, which `CreateUnit.CAS` converts to the race
// of the city that built it.
const CASTER_GENERIC_RACE = 14;
// The tiles of the creation city's range, its own included, x outer and y inner, each
// `incityrange` admits (`GetOreAtCity`, native/caster/scripts.c): within 2 on each axis, the
// corners excluded.
const CASTER_CITY_RANGE = Object.freeze([-2, -1, 0, 1, 2].flatMap(dx => [-2, -1, 0, 1, 2]
  .filter(dy => !(Math.abs(dx) === 2 && Math.abs(dy) === 2))
  .map(dy => Object.freeze({ x: CASTER_CITY_SQUARE.x + dx, y: CASTER_CITY_SQUARE.y + dy }))));
// The Chaos Rift warp each Creation city: Chaos Rift outcome states (`chaos_rift_warp`).
const CASTER_CHAOS_RIFT_WARPS = Object.freeze({ noWarp: 0, attack: 1, defense: 2, resistance: 3 });

// The buildings a Warlord city of `race` cannot have (CLAUDE.md, *Rulings*: the city-build
// Ruling; `races.ini`'s `DisallowedBuilding…`), and building `b` with its prerequisites
// (`buildings.ini`'s `Requirement1` and `Requirement2`; a requirement above 100 is a terrain code,
// and a building that requires itself has no other prerequisite).
function casterForbiddenBuildings(version, race) {
  const row = casterVersionData(version).ini['races.ini'][race];
  if (!row) throw new Error(`Preparation: races.ini states no race ${race}.`);
  return new Set(Object.entries(row).filter(([key]) => /^disallowedbuilding\d+$/.test(key))
    .map(([, value]) => Number(value)));
}
function casterBuildingClosure(version, b) {
  const table = casterVersionData(version).ini['buildings.ini'];
  const seen = new Set();
  const visit = k => {
    if (seen.has(k)) return;
    if (!table[k]) throw new Error(`Preparation: buildings.ini states no building ${k}.`);
    seen.add(k);
    for (const field of ['requirement1', 'requirement2']) {
      const r = Number(table[k][field]);
      if (r >= 1 && r <= 100) visit(r);
    }
  };
  visit(b);
  return seen;
}

// The weapons and Orihalcon `CreateUnit.CAS` grants a unit built in the creation city `c`, as the
// card's Weapon and Armor state them (`{ weapon, armor }`, CARD_FIELDS' values): the Alchemist
// retort's block (`CreateUnit.CAS~"IF RETORT(W,ALCHEMIST) %AND (RACE<>RCBarbarian) THEN {"`), whose
// retort no wizard holds (CLAUDE.md, *Purpose and scope*); the Artificer retort's
// (`CreateUnit.CAS~"IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {"`), for
// `c.artificer`, the retort held and the unit Mechanical; the Magic Perimeter block; and the
// Sorcerer's Stone or Alchemist's Guild block (`CreateUnit.CAS~"ORELEVEL=0;"` block), whose
// Strategic Logistic arms no input reaches (no input states that research). Base `EncMithril` is
// set at ore level 1 and `EncAdamant` above it, so the two exclude each other.
function warlordCreationGrant(c) {
  let magic = c.artificer;
  if (!c.evilPresence && c.magicPerimeter) magic = true;
  let level = 0;
  let orihalcon = false;
  if (!c.evilPresence && (c.sorcerersStone || c.alchemistsGuild)) {
    if (c.mithril) level = 1;
    if (c.adamantium) level = 2;
    if (c.lavaSmelter) level += 1;
    if (c.alchemistsGuild && c.sorcerersStone) level += 1;
    magic = true;
    orihalcon = level > 2 || c.orihalcon;
  }
  return { weapon: level > 1 ? 'adamantium' : level === 1 ? 'mithril' : magic ? 'magic' : 'normal',
    armor: orihalcon ? 'orihalcon' : 'normal' };
}
// What else the ores in the creation city's range give the unit through `CreateUnit.CAS`, beside
// the weapon grants (warlordCreationGrant), as a string two cities compare by: none under Evil
// Presence, which skips these blocks (`CreateUnit.CAS~"IF CITYENCHANT(C,CEEvilPresence)>-1 THEN"`);
// the Lava Smelter block's accesses (`CreateUnit.CAS!NOACADEMY!` up to
// `CreateUnit.CAS!NOLAVASMELTER!`), a Dwarf building, whose block the unique buildings before it,
// each of another race, never skip; Survival Instinct's `OREGUILED`; and Natural Selection's `OREPOWER` and its Nightshade, Wild Game, Coal and Iron
// terms (up to `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!`). `OREINRANGE` counts 2 for each of the
// city's tiles (`GetOreAtCity`), so each `k*(OREINRANGE)/2` is k for each tile, in the script's
// exact arithmetic. A city's `squares` counts its tiles of each ore; `holds` names the wizard
// globals and buildings these blocks test. A block that gives nothing contributes nothing, so a
// city whose ores give nothing reads as no city.
function warlordOreEffects(constants, squares, holds) {
  if (holds.evilPresence) return '{}';
  const n = ore => squares[ore] || 0;
  const out = {};
  if (holds.lavaSmelter) {
    const [m, a, o, x] = [constants.CAS_OREMITHRIL, constants.CAS_OREADAMANTIUM,
      constants.CAS_OREORIHALCON, constants.CAS_ORECRYSX].map(ore => n(ore) > 0);
    const access = [m && a, m && x, m && o, a && o, a && x];
    if (access.some(Boolean)) out.lavaSmelter = access;
  }
  if (holds.survivalInstinct) {
    const guiled = 7 * n(constants.CAS_OREGEMS) + 5 * n(constants.CAS_OREGOLD)
      + 3 * n(constants.CAS_ORESILVER);
    if (guiled > 0) out.survivalInstinct = guiled;
  }
  if (holds.naturalSelection) {
    const power = Math.floor((n(constants.CAS_OREMITHRIL) + 2 * n(constants.CAS_OREADAMANTIUM)
      + 3 * n(constants.CAS_OREORIHALCON) + 5 * n(constants.CAS_OREQUORK)
      + 10 * n(constants.CAS_ORECRYSX)) / 10);
    const terms = [power, n(constants.CAS_ORENIGHTSHADE), n(constants.CAS_OREWILDGAME),
      n(constants.CAS_ORECOAL), n(constants.CAS_OREIRON)];
    if (terms.some(t => t > 0)) out.naturalSelection = terms;
  }
  return JSON.stringify(out);
}
// The creation city's inputs the card's Weapon and Armor state rather than a control (CLAUDE.md,
// *Purpose and scope*), which casterCreationCity completes the city with: on a click's path only
// `CreateUnit.CAS`'s weapon grants read them (warlordCreationGrant), so two completions that
// grant the same weapons and Orihalcon leave the same unit. Each completion is a subset of them.
const WARLORD_CREATION_COMPLETIONS = Object.freeze([[], ['magicPerimeter'], ['sorcerersStone'],
  ['alchemistsGuild'], ['magicPerimeter', 'sorcerersStone'], ['magicPerimeter', 'alchemistsGuild'],
  ['sorcerersStone', 'alchemistsGuild'], ['magicPerimeter', 'sorcerersStone', 'alchemistsGuild']]
  .map(Object.freeze));
// The ores casterCreationCity may put in the creation city's range, by MASTER.CAS name: those the
// weapon grants read. Each it adds lies on one tile, the least that `OREINRANGE(C, ore)>0` reads.
const WARLORD_COMPLETION_ORES = Object.freeze(['CAS_OREMITHRIL', 'CAS_OREADAMANTIUM',
  'CAS_OREORIHALCON']);
// The Midget Submarine, whose Invisibility `CreateUnit.CAS` grants
// (`CreateUnit.CAS~"IF (GetStat(U,STypeID,1)=361)"`), and Settlers, the generic unit it does not
// convert (`CreateUnit.CAS~"%OR (GETSTAT(U,STypeID,1)=44)"`).
const WARLORD_SUBMARINE_TYPE = 361;
const WARLORD_UNCONVERTED_GENERIC_TYPE = 44;
// A grant (warlordCreationGrant) in words.
function warlordGrantText({ weapon, armor }) {
  const weapons = `${cardField('weapon').options.find(([value]) => value === weapon)[1]} weapons`;
  return armor === 'orihalcon' ? `${weapons} and Orihalcon` : weapons;
}
const WARLORD_NO_GRANT = Object.freeze({ weapon: 'normal', armor: 'normal' });

// CasterPreparation's city members of the Warlord card `state` (conventions): the city that built
// the unit, which its Built in a city control states, and what its creation-city controls state of
// it (`creationCity` rows, `control_tables.js`; `Reference docs/Warlord control set.md`, D1),
// completed to grant the weapons and Orihalcon its Weapon and Armor state (CLAUDE.md, *Rulings*:
// the city-build Ruling).
// `template` is the roster card's template row, null for a custom card, whose row is its
// `section` (casterCustomSection). As for casterCityBuild, a Fantastic row's unit, a
// Werewolves card's and a Combat Summoned card's are created by no city, and on them, as on a card
// no city built, each marked creation control has no effect (`refuse`).
// The city is of the unit's race, or for a generic unit of the race its Creation city race states,
// and it has the unit's required buildings (`Building1`..`Building3`, `rqbuilding`) and the
// buildings its controls mark (CLAUDE.md, *Rulings*: the city-build Ruling), and every
// prerequisite of each (casterBuildingClosure), each at 1; the
// preparation's `refreshreplacedbuildings` then marks each building they replace 2
// (native/caster/prepare.c). Where a building, or
// one of its prerequisites, is forbidden to that race, no city could have built the unit with it:
// a required building's refuses Built in a city, and a marked building's that building's control.
// Its enchantments are each held by its owner, but Evil Presence and Chaos Rift, curses another
// wizard casts on it, held by the other card's side. Each ore lies on as many squares of its range
// as its control states, each worked by no other city (`GetOreAtCity` counts 2 for each); an ore
// whose squares the range, 21 squares, no longer holds is refused.
// The city is then completed with what the card leaves unmarked: Built in a city, its Magic
// Perimeter and Sorcerer's Stone held by its owner, its Alchemist's Guild with that building's
// prerequisites (not where the race forbids one), and one tile of each ore of
// WARLORD_COMPLETION_ORES it lacks, the fewest additions first. A completion is taken where it
// grants the stated weapons and Orihalcon and changes nothing else the click reads: its ores give
// what the stated city's give (warlordOreEffects), and where it ticks Built in a city, no other
// `CreateUnit.CAS` block then changes the unit: no creation control but the ores is marked (each
// would then apply), the unit is not a converted generic one, the Midget Submarine, or Mechanical
// under the Artificer retort, Heat Power Engine or Armorclad, and its owner has neither
// Enlightenment nor Military Drilling, nor Rocketry where the unit has a missile, boulder, thrown
// or Fire Breath attack. Where no completion grants both, one that grants the stated weapons alone
// is taken. A Weapon or Armor no completion grants has no effect (`refuse`), and the unit is
// built from the city as its controls state it.
function casterCreationCity(state, version, template, werewolf, summon, section, side, refuse) {
  const none = casterCityBuild(state, version, null, false, 0, null, side, () => {});
  const panel = controlTable(version).panel;
  const rows = [...panel.values()].filter(row => row.kind === 'creationCity');
  const stated = { weapon: state.weapon, armor: state.armor };
  const value = row => {
    const def = casterAbilityUiDef(row.key);
    const v = state.abilities[row.key];
    if (def.type === 'bool') {
      if (typeof v !== 'boolean') {
        throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(v)}, not a `
          + 'checkbox state.');
      }
      return v;
    }
    if (def.type === 'num') {
      const n = numberControlEntry(abilityNumberRange(def), v);
      if (n === null) {
        throw new Error(`Preparation: side ${side} ${row.label} ${JSON.stringify(v)} is outside `
          + 'its integer range.');
      }
      return n;
    }
    if (!def.options.some(([option]) => option === v)) {
      throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(v)}, which its `
        + 'control does not offer.');
    }
    return v;
  };
  const marked = row => {
    const v = value(row);
    return row.role === 'race' ? false : v !== false && v !== 0 && v !== 'none';
  };
  const built = rows.find(row => row.role === 'built');
  const builtMarked = value(built);
  const notBuilt = 'no city built the unit: Built in a city is not marked';
  const refuseMarked = reason => rows.filter(marked)
    .forEach(row => refuse({ key: row.key, reason }));
  // The Weapon and Armor, where the unit's grant is `landed` (warlordCreationGrant).
  const refuseGrant = (landed, reason) => {
    if (stated.weapon !== landed.weapon) refuse({ key: 'weapon', reason });
    if (stated.armor !== landed.armor) refuse({ key: 'armor', reason });
  };
  if (!builtMarked && stated.weapon === 'normal' && stated.armor === 'normal') {
    refuseMarked(notBuilt);
    return none;
  }
  // No city built the unit: its marked creation controls and its stated grant have no effect.
  const noCity = reason => {
    refuseMarked(builtMarked ? reason : notBuilt);
    refuseGrant(WARLORD_NO_GRANT, builtMarked ? reason : `${notBuilt}, and ${reason}`);
    return none;
  };
  // A custom card's row is its section's: its `Race` and `Fantastic`, and no required building,
  // since the section states no `Building1`..`Building3` (casterCustomSection).
  const fields = template === null
    ? { race: section.keys.Race, Fantastic: !!section.keys.Fantastic }
    : casterVersionData(version).unitTypes[template].fields;
  if (fields.Fantastic || fields.fantastic || werewolf || summon) {
    return noCity(werewolf ? 'Werewolves are made from a converted unit, keeping none of its '
      + "city's grants" : summon ? "the summon creates the unit with none of a city's grants"
      : "a Fantastic unit is created with none of a city's grants");
  }
  const unitRace = fields.race || 0;
  const generic = unitRace === CASTER_GENERIC_RACE;
  const race = generic ? Number(value(rows.find(row => row.role === 'race'))) : unitRace;
  const raceName = (casterVersionData(version).ini['races.ini'][race] || {}).name;
  if (!generic && !WARLORD_PLAYABLE_RACES.some(([id]) => Number(id) === race)) {
    return noCity(`no city is of the unit's race, ${raceName || race}`);
  }
  const forbidden = casterForbiddenBuildings(version, race);
  const blocked = b => [...casterBuildingClosure(version, b)].find(k => forbidden.has(k));
  const buildingName = b => casterVersionData(version).ini['buildings.ini'][b].name;
  const required = Object.values(fields.rqbuilding || {}).map(Number).filter(b => b > 0);
  for (const b of required) {
    const k = blocked(b);
    if (k === undefined) continue;
    return noCity(`no ${raceName} city could have built the unit: it requires `
      + `${buildingName(b)}, and ${buildingName(k)} is forbidden to that race`);
  }
  const constants = CASTER_NATIVE_SCRIPT_CONSTANTS[version];
  const label = key => panel.get(key).label;
  const customAttribute = template === null ? section.keys.Custom19 || 0
    : (fields.custom || {})[19] || 0;
  const mechanical = customAttribute === 1;
  const held = key => state.abilities[key] === true;
  // Built in a city, ticked by the completion: what else a city that built the unit gives it.
  if (!builtMarked) {
    const also = [];
    const markedRows = rows.filter(row => marked(row) && row.role !== 'built'
      && row.role !== 'ore');
    if (markedRows.length) {
      also.push(`${markedRows.map(row => row.label).join(', ')} would then apply`);
    }
    const typeId = template === null ? section.row : template;
    if (generic && typeId !== WARLORD_UNCONVERTED_GENERIC_TYPE) {
      also.push(`the generic unit would become a unit of the city's race, ${raceName}`);
    }
    if (typeId === WARLORD_SUBMARINE_TYPE) also.push('the Midget Submarine would get Invisibility');
    if (mechanical) {
      for (const key of ['artificer', 'heatPowerEngine', 'armorcladReform']) {
        if (held(key)) also.push(`${label(key)} would also change the Mechanical unit`);
      }
    }
    for (const key of ['enlightenment', 'militaryDrilling']) {
      if (held(key)) also.push(`${label(key)} would give the unit Discipline`);
    }
    const stat = (key, sectionKey) => Number(template === null ? section.keys[sectionKey] || 0
      : fields[key] || 0);
    const rangedType = template === null ? section.keys.RangedType : fields.rangedtype;
    if (held('rocketry') && ((stat('ranged', 'Ranged') > 0 && Number(rangedType) < 30)
      || stat('thrown', 'Thrown') > 0 || stat('firebreath', 'Firebreath') > 0)) {
      also.push(`${label('rocketry')} would upgrade the unit's attacks`);
    }
    if (also.length) return noCity(`in a city that built it ${also.join('; ')}`);
  }
  const buildings = new Set();
  const build = b => casterBuildingClosure(version, b).forEach(k => buildings.add(k));
  required.forEach(build);
  const enchantments = [];
  const owner = CASTER_CARD_UNIT[side];
  const enemy = 1 - owner;
  const tiles = [];
  const out = { city_famine: false, pillar_lucky: false, chaos_rift_warp: 0 };
  for (const row of rows) {
    if (!marked(row) || row.role === 'built') continue;
    const v = value(row);
    if (row.role === 'famine') out.city_famine = true;
    else if (row.role === 'building') {
      const k = blocked(row.index);
      if (k === undefined) build(row.index);
      else {
        refuse({ key: row.key, reason: `a ${raceName} city cannot have ${buildingName(row.index)}`
          + (k === row.index ? '' : `: ${buildingName(k)} is forbidden to that race`) });
      }
    } else if (row.role === 'enchantment' || row.role === 'drawn') {
      enchantments.push([row.index, [CASTER_CEEVILPRESENCE, CASTER_CECHAOSRIFT].includes(row.index)
        ? enemy : owner]);
      if (row.key === 'creationPillarOfFaith') out.pillar_lucky = v === 'lucky';
      else if (row.key === 'creationChaosRift') {
        if (!(v in CASTER_CHAOS_RIFT_WARPS)) {
          throw new Error(`Preparation: side ${side} ${row.label} ${JSON.stringify(v)} names no `
            + 'warp.');
        }
        out.chaos_rift_warp = CASTER_CHAOS_RIFT_WARPS[v];
      } else if (row.role === 'drawn') {
        throw new Error(`Preparation: the ${version} creation row '${row.key}' states no draw.`);
      }
    } else if (row.role === 'ore') {
      const needed = v;
      if (tiles.length + needed > CASTER_CITY_RANGE.length) {
        refuse({ key: row.key, reason: `the city's range holds ${CASTER_CITY_RANGE.length} tiles, `
          + 'which the ores before it fill' });
        continue;
      }
      for (let k = 0; k < needed; k++) {
        const square = CASTER_CITY_RANGE[tiles.length];
        tiles.push({ plane: CASTER_CITY_SQUARE.plane, x: square.x, y: square.y, ore: row.index,
          corrupted: false, city_count: 0 });
      }
    } else {
      throw new Error(`Preparation: the ${version} creation row '${row.key}' states no role.`);
    }
  }
  // The completion: the fewest additions that grant the stated weapons and Orihalcon, or failing
  // that the stated weapons alone, and change nothing else the click reads.
  const guild = constants.CAS_BALCHEMISTGUILD;
  const squares = {};
  for (const tile of tiles) squares[tile.ore] = (squares[tile.ore] || 0) + 1;
  const evilPresence = enchantments.some(([e]) => e === constants.CAS_CEEVILPRESENCE);
  const holds = { evilPresence, lavaSmelter: buildings.has(constants.CAS_BLAVASMELTER),
    survivalInstinct: held('survivalInstinct'), naturalSelection: held('naturalSelection') };
  const baseline = builtMarked ? warlordOreEffects(constants, squares, holds) : '{}';
  const marks = { evilPresence, lavaSmelter: holds.lavaSmelter,
    artificer: held('artificer') && mechanical, magicPerimeter: false, sorcerersStone: false,
    alchemistsGuild: buildings.has(guild) };
  const guildForbidden = blocked(guild) !== undefined;
  const oreSets = WARLORD_COMPLETION_ORES.map(name => constants[name])
    .filter(ore => !squares[ore])
    .reduce((sets, ore) => [...sets, ...sets.map(set => [...set, ore])], [[]]);
  const candidates = oreSets.flatMap(ores => WARLORD_CREATION_COMPLETIONS
    .filter(added => !added.includes('alchemistsGuild')
      || (!marks.alchemistsGuild && !guildForbidden))
    .map(added => ({ ores, added })))
    .filter(({ ores }) => tiles.length + ores.length <= CASTER_CITY_RANGE.length)
    .sort((p, q) => p.ores.length + p.added.length - q.ores.length - q.added.length)
    .map(({ ores, added }) => {
      const with_ = { ...squares };
      for (const ore of ores) with_[ore] = 1;
      const has = name => (with_[constants[name]] || 0) > 0;
      return { ores, added, effects: warlordOreEffects(constants, with_, holds),
        grant: warlordCreationGrant({ ...marks, mithril: has('CAS_OREMITHRIL'),
          adamantium: has('CAS_OREADAMANTIUM'), orihalcon: has('CAS_OREORIHALCON'),
          ...Object.fromEntries(added.map(input => [input, true])) }) };
    });
  const same = (p, q) => p.weapon === q.weapon && p.armor === q.armor;
  // Armor Orihalcon with Weapon Normal, which no city grants: the Orihalcon store is in the block
  // that also stores base `EncMagic`.
  const orihalconAlone = stated.weapon === 'normal' && stated.armor === 'orihalcon'
    ? 'a city grants Orihalcon only with magic weapons, and the Weapon is Normal' : null;
  const targets = [stated, ...(stated.armor !== 'normal' && stated.weapon !== 'normal'
    ? [{ weapon: stated.weapon, armor: 'normal' }] : [])];
  let completion = null;
  for (const target of targets) {
    completion = candidates.find(c => same(c.grant, target) && c.effects === baseline);
    if (completion) break;
  }
  if (!completion && !builtMarked) {
    return noCity(orihalconAlone || `no city that built it grants ${warlordGrantText(stated)} `
      + 'without another change to the unit');
  }
  const uncompleted = candidates[0];
  const landed = completion ? completion.grant : uncompleted.grant;
  if (!same(landed, stated)) {
    const named = [];
    if (evilPresence) named.push(label('creationEvilPresence'));
    for (const row of rows) {
      if (row.role === 'building' && value(row) === true && blocked(row.index) === undefined
        && casterBuildingClosure(version, row.index).has(guild)) named.push(row.label);
      if (row.role === 'ore' && value(row) > 0 && WARLORD_COMPLETION_ORES
        .some(name => constants[name] === row.index)) named.push(row.label);
    }
    for (const b of required) {
      if (casterBuildingClosure(version, b).has(guild)) {
        named.push(`the unit's required ${buildingName(b)}`);
      }
    }
    if (marks.artificer) named.push(`${label('artificer')} on a Mechanical unit`);
    if (guildForbidden && !evilPresence && (['mithril', 'adamantium'].includes(stated.weapon)
      || stated.armor === 'orihalcon')) {
      named.push(`a ${raceName} city, which cannot have an Alchemist's Guild`);
    }
    const others = candidates.some(c => same(c.grant, stated) && c.effects !== baseline);
    const why = orihalconAlone || `no city that built the unit grants ${warlordGrantText(stated)}`
      + (named.length ? ` with ${named.join(', ')}` : '')
      + (others ? ', but with ores in range that would also change what '
        + `${[holds.lavaSmelter && label('creationLavaSmelter'),
          holds.naturalSelection && label('naturalSelection')].filter(Boolean).join(' and ')} `
        + 'gives the unit' : '');
    refuseGrant(landed, `${why}; the unit has ${warlordGrantText(landed)}`);
  }
  if (completion) {
    for (const ore of completion.ores) {
      const square = CASTER_CITY_RANGE[tiles.length];
      tiles.push({ plane: CASTER_CITY_SQUARE.plane, x: square.x, y: square.y, ore,
        corrupted: false, city_count: 0 });
    }
    if (completion.added.includes('magicPerimeter')) {
      enchantments.push([constants.CAS_CEMAGICPERIMETER, owner]);
    }
    if (completion.added.includes('sorcerersStone')) {
      enchantments.push([constants.CAS_CESORCERERSTONE, owner]);
    }
    if (completion.added.includes('alchemistsGuild')) build(guild);
  }
  const list = [...buildings].sort((p, q) => p - q);
  return { ...none, ...out, city: true, city_race: race, city_owner: owner,
    city_plane: CASTER_CITY_SQUARE.plane, city_x: CASTER_CITY_SQUARE.x,
    city_y: CASTER_CITY_SQUARE.y, plane_size_x: CASTER_CITY_PLANE_SIZE.x,
    plane_size_y: CASTER_CITY_PLANE_SIZE.y,
    building_count: list.length, buildings: none.buildings.map((b, k) => list[k] || 0),
    enchantment_count: enchantments.length,
    enchantments: none.enchantments.map((e, k) => (enchantments[k] || [0])[0]),
    enchantment_values: none.enchantment_values.map((e, k) => (enchantments[k] || [0, 0])[1]),
    tile_count: tiles.length, tiles: none.tiles.map((tile, k) => tiles[k] || tile) };
}
// The summon of the card `state` of `version`, whose unit is a roster row's (`roster`) or a
// custom one's, row `type` (CLAUDE.md, *Rulings*: a Combat Summoned card's unit is created by the
// summon during the combat): `spell`, the summon whose combat cast creates it, 0 where the card
// states none; `caster`, the type of the off-card unit of the card's side that cast it, 0 where
// the side's wizard did; and `refusals`, each control with no
// effect on the card, `{ key, reason }`. The summon is the one spell whose combat cast the combat
// spellbook offers (`IsCombatSpell`, F853.2.evidence.md: `Loc` 0, 2, 3, 4, 6, 7, 254 or 255) that
// is a summon (`SpellGroup` 0, F856.5.evidence.md) of row `type` (`summonedunit`). On a custom
// card, and on a roster card whose unit no such spell creates, the Combat Summoned control has no
// effect, since the summon that made such a unit, and so its realm, is not known (user,
// 2026-10-28): the card prepares as an ordinary unit. On a card whose unit the summon creates, the
// Level control has no effect (user, 2026-10-28): `CombatSummonUnit` creates the unit with the
// experience its template holds, 0, and the preparation states no other on it
// (native/caster/prepare.c); Heroism, Crusade and the Warlord retort still apply. The Lesser Demon
// control states that a Demon Lord's Summon Demon made the unit (CLAUDE.md, *Rulings*), so on a
// roster Demon it states the combat summon whether or not Combat Summoned is marked (user,
// 2026-10-28); it is refused on any other card. A summon `spells.ini` marks `Disabled` is cast by
// the off-card unit its table's `unitCastSummons` names (CLAUDE.md, *Rulings*).
function casterCardSummon(state, version, roster, type, unsupported) {
  const table = casterSupportTable(version);
  const out = { spell: 0, caster: 0, refusals: [] };
  const marked = key => casterRequestMarked(state.abilities, key, version);
  if (!table.combatSummoned) return out;
  if (marked('lesserDemon')) {
    if (roster && type === CASTER_LESSER_DEMON_TYPE) out.caster = CASTER_DEMON_LORD_TYPE;
    else {
      out.refusals.push({ key: 'lesserDemon',
        reason: 'only a Demon summoned during the combat can have been summoned by a Demon Lord' });
    }
  }
  if (!marked('combatSummoned') && !out.caster) return out;
  const noSummon = reason => out.refusals.push({ key: 'combatSummoned', reason });
  if (!roster) {
    noSummon('no summon spell creates a custom unit, so the summon that placed it, and its '
      + 'realm, are not known');
    return out;
  }
  const v = casterVersionData(version).vars;
  const spells = v['@Vars@SpellTable.summonedunit'].map((unit, sp) => ({ unit, sp }))
    .filter(({ unit, sp }) => unit === type && v['@Vars@SpellTable.SpellGroup'][sp] === 0
      && [0, 2, 3, 4, 6, 7, 254, 255].includes(v['@Vars@SpellTable.Loc'][sp]));
  if (!spells.length) {
    noSummon('no combat summon creates this unit, so the summon that placed it, and its realm, '
      + 'are not known');
    return out;
  }
  if (spells.length > 1) {
    unsupported(`Combat Summoned: ${spells.length} combat summons create this unit type`);
    return out;
  }
  if (state.level !== 'normal') {
    out.refusals.push({ key: 'level', reason: 'the summon creates the unit with no experience, '
      + 'so its level is Normal before Heroism, Crusade and the Warlord retort' });
  }
  const unported = (table.unportedSummons || {})[spells[0].sp];
  if (unported) {
    unsupported(`Combat Summoned: ${unported}`);
    return out;
  }
  out.spell = spells[0].sp;
  const unitCast = (table.unitCastSummons || {})[out.spell];
  if (unitCast && out.caster) throw new Error('Preparation: a Demon Lord casts no unit-cast summon.');
  if (unitCast) out.caster = unitCast;
  return out;
}

// The card `state`'s marked requests on `side` that the table of `version` executes, each with
// its request-list index. On a card that marks both Animated earlier and the Undead marker, the
// marker is ignored (CLAUDE.md, *Rulings*).
function casterCardRequests(state, version, side) {
  const table = casterSupportTable(version);
  const marked = key => table.requests.includes(key)
    && casterRequestMarked(state.abilities, key, version);
  const { requests } = casterVersionData(version);
  return requests.map((row, index) => ({ row, index }))
    .filter(({ row }) => !COM2_GLOBAL_ADDRESSES.includes(row.addresses)
      && row.addresses !== SIDE_GLOBAL_ADDRESSES && marked(row.key)
      && !(row.marker && requests.some(other => other.animated && marked(other.key))))
    .map(({ row, index }) => ({ index, key: row.key,
      request: casterRequest(row, side, state.abilities[row.key]) }));
}

// The preparation's requests (CasterPreparation's `requests`): the card's (casterCardRequests),
// the marked globals' the table executes, and each `sideGlobal` row either card marks, from the
// globals' `perSide`, card A's before card B's, in the request list's order.
function casterOrderedRequests(cardRequests, globals) {
  const version = globals.version;
  const table = casterSupportTable(version);
  const rows = casterVersionData(version).requests.map((row, index) => ({ row, index }))
    .filter(({ row }) => table.requests.includes(row.key));
  const marked = rows.filter(({ row }) => COM2_GLOBAL_ADDRESSES.includes(row.addresses)
      && casterRequestMarked(globals, row.key, version))
    .map(({ row, index }) => ({ index, key: row.key,
      request: casterRequest(row, null, globals[row.key]) }));
  const perSide = globals.perSide || {};
  const sideGlobals = rows.filter(({ row }) => row.addresses === SIDE_GLOBAL_ADDRESSES)
    .flatMap(({ row, index }) => ['a', 'b'].filter(side => {
      const held = (perSide[side] || {})[row.key];
      if (typeof held !== 'boolean') {
        throw new Error(`Preparation: the globals' perSide states no ${row.key} for side ${side}.`);
      }
      return held;
    }).map(side => ({ index, key: row.key, request: casterRequest(row, side, true) })));
  return [...cardRequests, ...marked, ...sideGlobals].sort((x, y) => x.index - y.index);
}

// The fixed settings both cards are prepared under, from the cards `stateA` and `stateB`
// (casterContextFromFacts of each card's casterContextFacts).
function casterCreatePreparationContext(stateA, stateB, globals) {
  if (!globals || typeof globals.version !== 'string') {
    throw new Error('Preparation: globals state no version.');
  }
  return casterContextFromFacts(casterContextFacts(stateA, 'a', globals.version),
    casterContextFacts(stateB, 'b', globals.version), globals);
}

// What the fixed settings read of the card `state` on `side` (CLAUDE.md, *Architecture*: a fixed
// setting a Ruling derives from both cards is decided before either preparation): whether its unit
// sails (casterCardSails), whether it is a roster Poxbearers unit (casterPoxbearers), and the
// value of each of its `otherCard` rows (casterOtherCardWizard). Cards with equal facts give the
// other card the same context.
function casterContextFacts(state, side, version) {
  if (!state || !state.abilities || typeof state.abilities !== 'object'
      || !state.identity || typeof state.identity !== 'object') {
    throw new Error(`Preparation: side ${side}'s card states no abilities or no identity.`);
  }
  const otherCard = {};
  for (const row of controlTable(version).panel.values()) {
    if (!row.otherCard) continue;
    if (!Object.hasOwn(state.abilities, row.key)) {
      throw new Error(`Preparation: side ${side} states no ${row.label}.`);
    }
    otherCard[row.key] = state.abilities[row.key];
  }
  return { sails: casterCardSails(state, version),
    poxbearers: casterRosterType(state) === CASTER_POXBEARERS_TYPE, dice: casterCardDice(state, version),
    goblinCount: casterGoblinCountFacts(state, version), otherCard };
}

// The unit type `UnitCalc.CAS`'s count tests for a Goblin Warboss
// (`UnitCalc.CAS~"IF (GETSTAT(UOT,STypeID,1)=350) THEN { WARBOSS=WARBOSS+1; }"`).
const CASTER_WARBOSS_TYPE = 350;

// What the Goblin count of `UnitCalc.CAS` (up to `UnitCalc.CAS!NOTGOBLINCOUNT!`) reads of the card
// `state` before either preparation: whether its unit's base race is Goblin, which the count
// tests first (`UnitCalc.CAS~"IF (GETSTAT(U,SRace,1)<>RCGoblin) THEN { GOTO"`); whether its side
// has a Warboss in the combat, its unit or the one its Ally Warboss present control states, without
// which the count adds nothing (`UnitCalc.CAS~"IF (WARBOSS=0) THEN { GOTO"`); and its Ally Goblins
// count. Null where the version has no Ally Goblins row.
function casterGoblinCountFacts(state, version) {
  const panel = controlTable(version).panel;
  const goblins = panel.get('allyGoblins');
  const warboss = panel.get('allyWarboss');
  if (!goblins || goblins.kind !== 'ally' || !warboss || warboss.kind !== 'ally') return null;
  const count = numberControlEntry(abilityNumberRange(casterAbilityUiDef('allyGoblins')),
    state.abilities.allyGoblins);
  if (count === null) {
    throw new Error(`Preparation: ${goblins.label} ${JSON.stringify(state.abilities.allyGoblins)} `
      + 'is outside its integer range.');
  }
  if (typeof state.abilities.allyWarboss !== 'boolean') {
    throw new Error(`Preparation: ${warboss.label} is ${JSON.stringify(state.abilities.allyWarboss)}, `
      + 'not a boolean.');
  }
  return { goblin: state.identity.baseRace === 'Goblin',
    warboss: casterRosterType(state) === CASTER_WARBOSS_TYPE || state.abilities.allyWarboss,
    allyGoblins: count };
}

// Whether the card `state` states a dice flag (CASTER_DICE_FLAGS), which turns Gods Play Dices on
// for both cards (casterGameOptions); false where the version has no dice row.
function casterCardDice(state, version) {
  const row = [...controlTable(version).panel.values()].find(r => r.kind === 'dice');
  if (!row) return false;
  const value = state.abilities[row.key];
  if (!(value in CASTER_DICE_FLAGS)) {
    throw new Error(`Preparation: ${row.label} is ${JSON.stringify(value)}, which its control `
      + 'does not offer.');
  }
  return CASTER_DICE_FLAGS[value] !== 0;
}

// The fixed settings both cards are prepared under, from each card's facts `factsA` and `factsB`
// (casterContextFacts): `supported` false, with the reasons, where a global the version's table
// does not execute is set; the wizards the globals state (`wizards`, casterStatedWizards); what
// each card's preparation reads of the other card's wizard (`otherCard`); the events under way;
// whether the combat square is water; the invalid matchup the fixed settings state (`invalid`,
// casterPreparedStats); the strategic defender's player (`strategicDefender`,
// casterStrategicDefender); and the combat city the globals state (`combatCity`,
// casterCombatCity).
function casterContextFromFacts(factsA, factsB, globals) {
  if (!globals || typeof globals.version !== 'string') {
    throw new Error('Preparation: globals state no version.');
  }
  const version = globals.version;
  const table = casterSupportTable(version);
  if (!table) return { supported: false, globals, unsupported: [`${version} is not ported yet`] };
  const reasons = [];
  for (const field of REQUIRED_GLOBAL_FIELDS.filter(key => key !== 'version')) {
    const row = globalField(field);
    const off = fieldOffValue(row);
    const value = globals[field];
    const isOff = row.type === 'num' ? Number(value) === off : value === off;
    if (isOff) continue;
    if (table.requests.includes(field)) continue;
    const control = globalEnchantmentAllowedForVersion(field, version)
      && controlTable(version).globals.get(field);
    // A ported global is translated below; the click's own settings are read by the click.
    if (control && control.kind === 'global') continue;
    reasons.push(control ? `${control.label} is not ported for this version yet`
      : `${dosOfferedControlLabel('globals', field)} is not available in this version`);
  }
  // The combat square is water where no city is stated and either card has Sailing
  // (conventions).
  const city = globalsStateCity(globals);
  const event = field => {
    if (!globalEnchantmentAllowedForVersion(field, version)) return false;
    if (typeof globals[field] !== 'boolean') {
      throw new Error(`Preparation: global ${field} is ${JSON.stringify(globals[field])}, not a `
        + 'boolean.');
    }
    return globals[field];
  };
  // In Warlord the combat tile's land type is stated (casterWarlordTerrain), and the square is
  // water exactly where it is one of the four water types: a unit's Sailing does not state water,
  // and `InitIncombatStatus`'s own test decides whether the unit takes part. A stated city on a
  // water tile is an invalid matchup whose reason names the city settings (CLAUDE.md, *Rulings*:
  // the Warlord terrain Ruling): both cards are prepared under them, and only the matchup is
  // refused (user, 2026-11-23; casterPreparedStats, casterNativeMatrixCells).
  const sails = factsA.sails || factsB.sails;
  const terrain = casterWarlordTerrain(controlTable(version).globals.has('combatTerrain')
    ? globals : null);
  let water = !city && sails;
  const invalid = [];
  if (terrain.combat_terrain >= 0) {
    water = terrain.combat_terrain < CASTER_LAND_TYPE_GRASSLAND;
    if (city && water) {
      const tile = globalField('combatTerrain').options
        .find(([value]) => Number(value) === terrain.combat_terrain)[1];
      invalid.push({ reason: 'the city settings state a city on the Combat tile terrain '
        + `${tile}, a water tile`, test: 'City settings', site: null,
      detail: 'The Warlord terrain ruling (CLAUDE.md, *Rulings*): a stated city on a combat '
        + 'tile whose terrain class is water is an invalid matchup.' });
    }
  }
  // Moats with City walls None is an invalid matchup whose reason names both controls (user,
  // 2026-11-28): Fortification, the building Moats states, requires City Walls and replaces it
  // (`buildings.ini` [41] `Requirement1=37`, `Replaces=37`), and each refresh of the city's
  // replaced buildings marks City Walls present while Fortification stands
  // (`@City@refreshreplacedbuildings` `$005350D1`, Reference docs/Caster binary/F938.evidence.md),
  // so no city with Moats lacks walls. Both cards are prepared under the refresh's walls, and only
  // the matchup is refused, as for a city on a water tile.
  const moats = controlTable(version).globals.get('fortification');
  if (moats && moats.kind === 'global' && globals.fortification === true
    && globals.cityWalls === 'none') {
    invalid.push({ reason: 'the city settings state Moats with City walls None: Moats requires '
      + 'City Walls and replaces it, so no city with Moats lacks walls', test: 'City settings',
    site: null,
    detail: 'Moats with City walls None is refused (CLAUDE.md, *Rulings*: in Warlord the Moats '
      + 'control is refused where City walls is None): Fortification requires and '
      + 'replaces City Walls (buildings.ini [41] Requirement1=37, Replaces=37), and '
      + '@City@refreshreplacedbuildings marks City Walls present while it stands ($005350D1).' });
  }
  // The globals' off-card Poxbearers unit is a Goblin of card A's side (`UNITS.INI` [358]
  // `Race=25`, `RCGoblin`) and one of the Goblins card A's Ally Goblins control counts. Where that
  // count can change a number, card A's unit being of base race Goblin with a Warboss of its side
  // in the combat (casterGoblinCountFacts), an Ally Goblins of 0 states no such unit, and the
  // matchup is invalid with a reason naming both controls (CLAUDE.md, *Rulings*: in Warlord Goblin
  // Pox is a fixed setting).
  const count = factsA.goblinCount;
  if (count && globals.poxHost === true && count.goblin && count.warboss && count.allyGoblins === 0) {
    invalid.push({ reason: 'the globals state an off-card Poxbearers unit on the Attacker\'s side '
      + 'while its Ally Goblins is 0: that Poxbearers unit is one of those Goblins',
    test: 'Ally Goblins', site: null,
    detail: 'The off-card Poxbearers unit is a Goblin (UNITS.INI [358] Race=25) that card A\'s Ally '
      + 'Goblins counts; with a Goblin unit and a Warboss on that side the count adds To hit and To '
      + 'block (UnitCalc.CAS!NOTGOBLINCOUNT! block), so a count of 0 contradicts it '
      + '(CLAUDE.md, *Rulings*: in Warlord Goblin Pox is a fixed setting).' });
  }
  return { supported: true, globals, globalsUnsupported: reasons, invalid,
    wizards: casterStatedWizards(version, globals),
    otherCard: { a: casterOtherCardWizard(factsB, version, 'b'),
      b: casterOtherCardWizard(factsA, version, 'a') },
    events: { bad_moon: event('badMoon'), good_moon: event('goodMoon'),
      nature_conjunction: event('natureConjunction'),
      chaos_conjunction: event('chaosConjunction') },
    water, terrain,
    nodeAura: casterNodeAura(globals), options: casterGameOptions(version, globals, factsA, factsB),
    poxbearers: casterPoxbearers(factsA, factsB, globals),
    hurricaneHolders: casterHurricaneHolders(version, globals),
    uphillBattle: casterUphillBattle(version, globals),
    strategicDefender: casterStrategicDefender(globals),
    combatCity: casterCombatCity(city ? globals : null) };
}

// What the card on `side`, of facts `facts` (casterContextFacts), states of its wizard that the
// other card's preparation also reads, as a fixed setting decided before either preparation
// (CLAUDE.md, *Rulings*: in Warlord a script's read of the other card's wizard): each marked
// `otherCard` retort row on the card's side's player, as CasterPreparation's `retorts`, and its
// `otherCard` Home race, 0 where the version has no such row.
function casterOtherCardWizard(facts, version, side) {
  const retorts = new Array(CASTER_PLAYERS * 18).fill(0);
  let homeRace = 0;
  for (const row of controlTable(version).panel.values()) {
    if (!row.otherCard) continue;
    const value = facts.otherCard[row.key];
    if (row.kind === 'retort') {
      if (typeof value !== 'boolean') {
        throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(value)}, `
          + 'not a checkbox state.');
      }
      if (value) retorts[CASTER_CARD_UNIT[side] * 18 + row.index - 1] = 1;
    } else if (row.kind === 'homeRace') {
      const def = casterAbilityUiDef(row.key);
      if (!def || !def.options.some(([option]) => option === value)) {
        throw new Error(`Preparation: side ${side} ${row.label} is ${JSON.stringify(value)}, `
          + 'which its control does not offer.');
      }
      homeRace = Number(value);
    } else {
      throw new Error(`Preparation: the ${version} row '${row.key}' of kind ${row.kind} is read `
        + "of the other card's wizard, which no other-card statement covers.");
    }
  }
  return { retorts, home_race: homeRace };
}

// The unit type `UnitCalc.CAS` and `CombatEndTurn.CAS` test for a Poxbearers unit
// (`CombatEndTurn.CAS~"IF (GETSTAT(U,STypeID,1)=358) THEN {"`).
const CASTER_POXBEARERS_TYPE = 358;

// The unit type of the card `state`'s roster unit, its template's; 0 for a custom card, which no
// version porting the off-card Poxbearers control prepares (CASTER_SUPPORT_TABLES).
function casterRosterType(state) {
  const id = state.identity.templateId;
  return Number.isInteger(id) ? id : 0;
}

// CasterPreparation's `poxbearers` of each card's preparation, by side (CLAUDE.md, *Rulings*: in
// Warlord Goblin Pox is a fixed setting, decided before either preparation from both cards and the
// globals): by player, whether that card's side has a Poxbearers unit (type 358) in the combat
// that the preparation's records do not hold. Card A's side has one where the globals' off-card
// Poxbearers control is marked, and in card B's preparation also where card A's unit is
// Poxbearers; card B's side has one in card A's preparation where card B's unit is Poxbearers
// (each card's facts, casterContextFacts). A card's own unit is its preparation's, whose own
// recalculation and count make its side's slot. None where the version does not port the control.
function casterPoxbearers(factsA, factsB, globals) {
  const row = controlTable(globals.version).globals.get('poxHost');
  if (!row || row.kind !== 'global') return { a: [0, 0], b: [0, 0] };
  if (typeof globals.poxHost !== 'boolean') {
    throw new Error(`Preparation: global poxHost is ${JSON.stringify(globals.poxHost)}, not a `
      + 'boolean.');
  }
  const offCard = globals.poxHost ? 1 : 0;
  return { a: [offCard, factsB.poxbearers ? 1 : 0],
    b: [offCard || (factsA.poxbearers ? 1 : 0), 0] };
}

// MASTER.CAS's `LTGrassland`, the first land type that is not water.
const CASTER_LAND_TYPE_GRASSLAND = 4;

// CasterPreparation's terrain members (CLAUDE.md, *Rulings*: the Warlord terrain Ruling): none
// where `globals` is null (CoM2, and a card before its globals join it), else the globals'
// Combat tile terrain, whether the tile is corrupted, the Climate, whether the tactical map is
// a sea map and the Combat tile mineral (CLAUDE.md, *Rulings*: the Warlord mineral Ruling), each
// a MASTER.CAS id. The card's square is the card's (casterTranslateCard).
function casterWarlordTerrain(globals) {
  if (!globals) {
    return { combat_terrain: -1, combat_corrupted: false, climate: 0, sea_map: false,
      combat_mineral: 0 };
  }
  const select = field => {
    const option = globalField(field).options.find(([value]) => value === globals[field]);
    if (!option) {
      throw new Error(`Preparation: global ${field} ${JSON.stringify(globals[field])} is none of `
        + 'the options its control offers.');
    }
    return Number(option[0]);
  };
  const flag = field => {
    if (typeof globals[field] !== 'boolean') {
      throw new Error(`Preparation: global ${field} is ${JSON.stringify(globals[field])}, not a `
        + 'boolean.');
    }
    return globals[field];
  };
  return { combat_terrain: select('combatTerrain'), combat_corrupted: flag('combatCorrupted'),
    climate: select('climate'), sea_map: flag('seaMap'), combat_mineral: select('combatMineral') };
}

// MASTER.CAS's `SGodsPlayDices`, the game option whose hash stores the dice flags.
const CASTER_GODS_PLAY_DICES_OPTION = 36;

// CasterPreparation's `options`, `GD.options[1..100]`, a fixed setting decided from both cards'
// facts `factsA` and `factsB` (casterContextFacts): each globals row stating a game option
// (`option`, `control_tables.js`) that the globals mark, or for one stating the computer's side
// (`computerSide`), that name a side (casterUphillBattle), and Gods Play Dices where either card
// states a dice flag (CLAUDE.md, *Rulings*: the hashed-outcomes Ruling).
function casterGameOptions(version, globals, factsA, factsB) {
  const options = new Array(100).fill(0);
  for (const row of controlTable(version).globals.values()) {
    if (row.option === undefined) continue;
    if (row.computerSide) {
      if (casterUphillBattle(version, globals)) options[row.option - 1] = 1;
      continue;
    }
    if (typeof globals[row.key] !== 'boolean') {
      throw new Error(`Preparation: global ${row.key} is ${JSON.stringify(globals[row.key])}, not `
        + 'a boolean.');
    }
    if (globals[row.key]) options[row.option - 1] = 1;
  }
  if (factsA.dice || factsB.dice) options[CASTER_GODS_PLAY_DICES_OPTION - 1] = 1;
  return options;
}

// CasterPreparation's codes of the strategic side the Uphill Battle control names as the
// computer's, by their values: 0 none, 1 the strategic attacker and 2 the strategic defender.
const CASTER_UPHILL_BATTLE_SIDES = Object.freeze(['none', 'attacker', 'defender']);

// CasterPreparation's `uphill_battle`: the strategic side the globals' Uphill Battle names as the
// computer's against a human (CLAUDE.md, *Rulings*), CASTER_UPHILL_BATTLE_SIDES's code; 0 where
// the version does not port the control.
function casterUphillBattle(version, globals) {
  const row = controlTable(version).globals.get('uphillBattle');
  if (!row || row.kind !== 'global') return 0;
  const code = CASTER_UPHILL_BATTLE_SIDES.indexOf(globals.uphillBattle);
  if (code < 0) {
    throw new Error(`Preparation: Uphill Battle ${JSON.stringify(globals.uphillBattle)} is none `
      + `of ${CASTER_UPHILL_BATTLE_SIDES.join(', ')}.`);
  }
  return code;
}

// CasterPreparation's `node_aura` (conventions): the aura the globals state on the combat square,
// which every participant reads at its own persistent tile, the combat square (CLAUDE.md,
// *Rulings*; user, 2026-11-04).
function casterNodeAura(globals) {
  const code = CASTER_NODE_AURAS.indexOf(globals.nodeAura);
  if (code < 0) {
    throw new Error(`Preparation: the node aura ${JSON.stringify(globals.nodeAura)} is none of `
      + `${CASTER_NODE_AURAS.join(', ')}.`);
  }
  return code;
}

// CasterPreparation's `hurricane_holders`: the number of `CGHurricane` slots the globals' Hurricane
// holders state (CLAUDE.md, *Rulings*: the storm's Hurricane is stated by the Hurricane holders;
// hurricane_stated, native/caster/scripts_warlord.c); 0 where the version does not port the
// control.
function casterHurricaneHolders(version, globals) {
  const row = controlTable(version).globals.get('hurricaneHolders');
  if (!row || row.kind !== 'global') return 0;
  const value = numberControlEntry(fieldNumberRange(globalField('hurricaneHolders'), version),
    globals.hurricaneHolders);
  if (value === null) {
    throw new Error('Preparation: global hurricaneHolders '
      + `${JSON.stringify(globals.hurricaneHolders)} is outside its integer range.`);
  }
  return value;
}

// The strategic defender's player (conventions): card A's side's where the globals' Overland
// defender control states it, else card B's.
function casterStrategicDefender(globals) {
  if (!['a', 'b'].includes(globals.strategicDefender)) {
    throw new Error('Preparation: the Overland defender is '
      + `${JSON.stringify(globals.strategicDefender)}, neither card's side.`);
  }
  return CASTER_CARD_UNIT[globals.strategicDefender];
}

// CasterPreparation's combat city members (conventions): none where `globals` is null, else the
// city the globals state, with its City walls, the city enchantments its globals mark, each held
// by its holder (CASTER_CITY_ENCHANTMENT_GLOBALS), and, where the version offers them, its
// buildings, its race and its unrest. It is the strategic defender's (`strategic_defender`).
function casterCombatCity(globals) {
  const holders = new Array(CASTER_CITY_ENCHANTMENTS).fill(-1);
  const buildings = new Array(CASTER_CITY_BUILDINGS).fill(0);
  if (!globals) {
    return { combat_city: false, city_walls: 0, combat_city_enchantment_holders: holders,
      combat_city_race: 0, combat_city_unrest: 0,
      combat_city_building_count: 0, combat_city_buildings: buildings };
  }
  const walls = CASTER_CITY_WALLS.indexOf(globals.cityWalls);
  if (walls < 0) {
    throw new Error(`Preparation: City walls ${JSON.stringify(globals.cityWalls)} is none of `
      + `${CASTER_CITY_WALLS.join(', ')}.`);
  }
  const rows = controlTable(globals.version).globals;
  const offered = field => rows.has(field) && rows.get(field).kind === 'global';
  const defender = casterStrategicDefender(globals);
  for (const [field, [index, holder]] of Object.entries(CASTER_CITY_ENCHANTMENT_GLOBALS)) {
    if (!offered(field)) continue;
    if (typeof globals[field] !== 'boolean') {
      throw new Error(`Preparation: global ${field} is ${JSON.stringify(globals[field])}, not a `
        + 'boolean.');
    }
    if (!globals[field]) continue;
    holders[index - 1] = holder === 'defender' ? defender : holder === 'attacker' ? 1 - defender
      : holder;
  }
  const built = Object.keys(CASTER_CITY_BUILDING_GLOBALS).filter(field => {
    if (!offered(field)) return false;
    if (typeof globals[field] !== 'boolean') {
      throw new Error(`Preparation: global ${field} is ${JSON.stringify(globals[field])}, not a `
        + 'boolean.');
    }
    return globals[field];
  });
  built.forEach((field, k) => { buildings[k] = CASTER_CITY_BUILDING_GLOBALS[field]; });
  let race = 0;
  let unrest = 0;
  if (offered('cityRace')) {
    const option = globalField('cityRace').options.find(([value]) => value === globals.cityRace);
    if (!option) {
      throw new Error(`Preparation: City race ${JSON.stringify(globals.cityRace)} is none of the `
        + 'races its control offers.');
    }
    race = Number(option[0]);
  }
  if (offered('cityUnrest')) {
    unrest = numberControlEntry(fieldNumberRange(globalField('cityUnrest'), globals.version),
      globals.cityUnrest);
    if (unrest === null) {
      throw new Error(`Preparation: City unrest ${JSON.stringify(globals.cityUnrest)} is outside `
        + 'its integer range.');
    }
  }
  return { combat_city: true, city_walls: walls,
    combat_city_enchantment_holders: holders,
    combat_city_race: race, combat_city_unrest: unrest,
    combat_city_building_count: built.length, combat_city_buildings: buildings };
}

// Whether the card `state` has Sailing: a roster card's Sailing is its template row's, and a
// custom card's its Sailing control, its section's `Sailing` key (CASTER_CUSTOM_ABILITY_KEYS).
function casterCardSails(state, version) {
  const { unitTypes } = casterVersionData(version);
  const id = state.identity.templateId;
  if (!Number.isInteger(id)) return state.abilities.sailing === true;
  return !!(unitTypes[id] && unitTypes[id].fields.Sailing);
}

// The `GlobalEnchantments` entries the globals state (CasterPreparation's `globals`), under the
// version's controls (CLAUDE.md, *Rulings*): each card's per-side rows, from the globals'
// `perSide`, on its side's player (CASTER_CARD_UNIT); the Chaos Surge and Blazing Eyes holders,
// which the recalculation only counts, as players 0 upward; the Eternal Night holders who own
// neither card's side as players 2 upward; and the other Ruler of Underworld holder as player 2.
function casterStatedWizards(version, globals) {
  const entries = new Array(CASTER_PLAYERS * 100).fill(0);
  const hold = (player, index) => { entries[player * 100 + index - 1] = 1; };
  const rows = controlTable(version);
  const perSide = globals.perSide || {};
  for (const row of rows.panel.values()) {
    if (row.kind !== 'perSide') continue;
    for (const side of ['a', 'b']) {
      const held = (perSide[side] || {})[row.key];
      if (held === undefined) {
        throw new Error(`Preparation: the globals' perSide states no ${row.key} for side ${side}.`);
      }
      if (held) hold(CASTER_CARD_UNIT[side], row.index);
    }
  }
  const count = field => {
    if (!rows.globals.has(field)) return 0;
    const value = numberControlEntry(fieldNumberRange(globalField(field), version), globals[field]);
    if (value === null) {
      throw new Error(`Preparation: global ${field} ${JSON.stringify(globals[field])} is outside `
        + 'its integer range.');
    }
    return value;
  };
  for (const [field, index, first] of CASTER_HOLDER_COUNTS) {
    const holders = count(field);
    if (first + holders > CASTER_PLAYERS) {
      throw new Error(`Preparation: ${holders} holders of ${field} from player ${first} overrun `
        + `the ${CASTER_PLAYERS} players.`);
    }
    for (let k = 0; k < holders; k++) hold(first + k, index);
  }
  if (rows.globals.has('rulerOfUnderworldOther')) {
    if (typeof globals.rulerOfUnderworldOther !== 'boolean') {
      throw new Error('Preparation: global rulerOfUnderworldOther is '
        + `${JSON.stringify(globals.rulerOfUnderworldOther)}, not a boolean.`);
    }
    if (globals.rulerOfUnderworldOther) hold(2, CASTER_GE_KING_OF_UNDERWORLD);
  }
  return entries;
}

// The preparation input of the card `state` on `side` under `context`
// (casterCreatePreparationContext): `source`, CasterPreparation's members by name, the card's
// own wizard entries joined with the globals'; or the reasons it is unsupported, the context's
// and then the card's.
function casterPreparationInput(state, side, context) {
  if (!context.supported) return { supported: false, unsupported: context.unsupported };
  const card = casterTranslateCard(state, context.globals.version, side);
  const unsupported = [...context.globalsUnsupported, ...(card.supported ? [] : card.unsupported)];
  if (unsupported.length) return { supported: false, unsupported };
  const requests = casterOrderedRequests(card.requests, context.globals);
  const globals = card.source.globals.map((held, k) => (held || context.wizards[k] ? 1 : 0));
  const other = context.otherCard[side];
  const retorts = card.source.retorts.map((held, k) => (held || other.retorts[k] ? 1 : 0));
  return { supported: true, requests: requests.map(({ key }) => key), refusals: card.refusals,
    source: { ...card.source, globals, retorts, other_home_race: other.home_race,
      ...context.events, water: context.water,
      ...context.terrain,
      node_aura: context.nodeAura, options: context.options,
      poxbearers: context.poxbearers[side], hurricane_holders: context.hurricaneHolders,
      uphill_battle: context.uphillBattle,
      strategic_defender: context.strategicDefender, ...context.combatCity,
      city_position: context.combatCity.combat_city ? card.source.city_position : 0,
      ...casterRequestSource(requests) } };
}
