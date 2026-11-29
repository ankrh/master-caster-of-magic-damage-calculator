// INSTRUMENT: CoM2 and Warlord preparation records and request admissions, the engine port's beside Caster.exe's own (tools/caster_preparation_oracle.py). Read by whoever checks a modern port's preparation against its binary, and by tools/combination_sweep.js.
'use strict';

// The modern counterpart of tools/oracle_compare.js. For every fixture of the version (or those
// named), and each bare roster pair named by --bare (the unit on both cards, nothing marked), each
// card is mapped onto engine state by this instrument's own reading of the card, not the port's
// translation; Caster.exe's own routines prepare it under emulation (tools/caster_oracle.py's
// protocol, with the steps tools/caster_preparation_oracle.py adds); and the records the click is made with are set field by field beside those the port's
// preparation (`prepareCards`, Calculator/caster_prepare.js) leaves, with each request's admission.
// It reports; it asserts nothing. A disagreement can come from the port, from the fixture or from
// this mapping: read each one before believing it.
//
// Compared: the whole persistent record (`BaseUnits`) and the whole calculated record (`Units`) of
// the card's unit at the click, every member but those `IGNORED` names, each array member by its
// nonzero elements; and each request's outcome: whether the port stored it and whether the game's
// admission admitted it and its cast stored anything (below).
//
// The bindings it takes from the calculator, each because an independent copy would be the port's
// own statement made twice: the version's request list (`COM2_REQUESTS`, `WARLORD_REQUESTS`;
// Calculator/control_tables.js), the assumed cast order the project CLAUDE.md makes a ruling, with
// each row's spell id, addressing and conversion role; the card-state readers (`abilityUiDefs`,
// `cardStateAbilityUiKey`, `abilityValueIsActive`, `unittypeIdsForVersion`); the headless
// preparation `casterPrepareCards`; the race the combat city's City race states
// (`casterCombatCityRace`), whose race for another than the home race is a convention; the
// buildings the Racial building control chooses among (`WARLORD_RACIAL_BUILDINGS`); and the game's own data the generators read out of Caster.exe
// and its INI files (`VERSION_DATA`).
//
// Conventions of the mapping (each a choice, not a derivation):
//   - each card is its own spec: the project CLAUDE.md prepares each unit independently of its
//     opponent. Card a's unit is slot 1, owned by player 0; card b's is slot 2, owned by player 1,
//     after a slot-1 unit of player 0 stated `dead` and otherwise zeroed, which no unit loop reads.
//     A summoned card's spec holds only such dead units, player 0's and for card b then player
//     1's, and its unit is the one the summon makes, after them. Every unit is on plane 1 at
//     (10, 10), the combat tile;
//   - the strategic defender is player 1 unless the Overland defender states card a's side, and
//     is then the combat's defender, the other player its attacker;
//   - a roster card is `NewUnit` of its template; a custom card is `NewUnit` of the row the
//     game's own `UNITS.INI` loader builds from a section stating only the card's keys (the
//     project CLAUDE.md's Ruling on a custom card's CoM2 unit): its special unit's type row, else
//     the first row the shipped `UNITS.INI` has none for. The keys: `Figures`, `Attack`,
//     `Defense`, `Resistance`, `HP`, `Ranged`, `Thrown`, `Firebreath`, `LightningBreath` as the
//     card states them; `Hit` and `ToDefend` 30 plus the card's To hit and To block points, the
//     loader's default of each being 30 (F273.1e.reconstruction.md); `Moves` 1 (the Ruling);
//     `Race`, the `races.ini` section of the card's race's name (`RACE_ALIASES` for the two the
//     roster spells otherwise); `Fantastic`; a ranged type's `RangedType`, the lowest
//     `RangedType.INI` id of its class (missile: `IsMissile`; boulder: neither; magic: `IsMagic`
//     but 30, the lightning bolt; magic_lightning: 30) and `Ammo` 4 (the Ruling); and each active
//     innate ability's key (`ABILITY_KEYS`), `Yes` for a key the loader reads with `booleanload`,
//     its number for one it reads as an integer, a checkbox on an integer key `CHECKBOX_VALUES`
//     (Caster's 20 mana and Transport's 1: the card states only that the key is set), and in
//     Warlord a control on a `CustomN` key the value `SLOT_KEYS` names;
//   - in CoM2 a non-Fantastic unit whose Weapon is not Normal was built by `Newunitfromcity` in a city of
//     the card's player and the unit's race with Philosopher's Stone, at (20, 10) on plane 1 of 60
//     by 40 tiles, with the Weapon's ore at (21, 10) and, for Armor Orihalcon, Orihalcon at
//     (19, 10) (the city-build Ruling), and has since moved to the combat tile. A Fantastic unit
//     takes no grant, and Armor Orihalcon beside Normal weapons is no grant (the Rulings): such a
//     unit is `NewUnit`'s. A combat city beside it is city 2;
//   - in Warlord a card marked Built in a city or another creation row (`creationMarked`), or
//     stating a Weapon or Armor other than Normal
//     that a city's completion grants and whose creation in it, run by the game beside one by no
//     city, leaves the unit's persistent record otherwise alike (`creationTrials`), of a unit no
//     summon, Lycanthropy or Fantastic
//     row makes (a custom card's row: its section's `Race`, no required building), was built by
//     `Newunitfromcity` in a city of the card's player at (20, 10) on plane 1 of 60 by 40 tiles
//     (`creationCityOf`): of the unit's race, or a generic unit's of its Creation city race; with the unit's required buildings (`rqbuilding`) and the buildings its
//     creation rows mark, and their prerequisites (`buildings.ini`'s `Requirement1` and
//     `Requirement2` of 1..100, transitively; CLAUDE.md, Rulings: the city-build Ruling), each present at 1, then refreshed (`refreshreplacedbuildings`); the city
//     enchantments they mark, Evil Presence and Chaos Rift held by the other card's player and the
//     rest by the card's; population 1000; `Custom[CDFOOD]` (9) 0 where Creation city famine is marked and 2 otherwise; no
//     `FortressCity`; each ore on as many squares of its
//     range, its own included, as its control states, each worked by no other city; and its
//     `CreateUnit.CAS` draws answered with the faces their outcomes name, Pillar of Faith's
//     `RND(5)` 4 for Lucky and 0 otherwise, Chaos Rift's `RND(30)` 0, 1, 2 for its warp; completed
//     with the Magic Perimeter, Sorcerer's Stone, Alchemist's Guild and ore tiles that give the card's
//     Weapon and Armor and leave the other ore blocks' reads as they were (`creationCityOf`).
//     `GD.CurrentTurn` is 1. A creation row the port's city-build Ruling refuses is mapped
//     as marked, and the two then disagree;
//   - a Werewolves card's unit is `NewUnit` of High Men Spearmen, converted by its owner's
//     overland Lycanthropy (spell 173) as the first conversion of the overland stages, after which
//     its experience is stated (the Rulings on an in-place conversion and CoM2's Werewolves);
//   - a roster card marked Combat Summoned, or a roster Demon marked Lesser Demon, states the unit
//     its side's combat summon makes (`summonOf`, the one combat-castable `SpellTypeGroup` 0
//     spell whose `SummonedUnit` is its type), cast first in its side's half-turn, a Lesser Demon
//     by a Demon Lord; the control has no effect on any other card. Its experience is the
//     template's; its overland requests that can be cast in combat are combat casts after the
//     summon, and the others, conversions among them, are refused (the Rulings);
//   - the card's Level is its experience, `@Vars@ExpToLevel[level]` with Normal level 1 to Elite
//     level 4, stated after `NewUnit`, its stored level `UnitEXPToLevel`'s; its Damage Taken is
//     `Dealdamage` after the half-turns (tools/caster_preparation_oracle.py);
//   - the wizards: each card's wizard-global, retort and per-side rows on its player
//     (`GlobalEnchantments`, `Retorts`, by MASTER.CAS ids), and in Warlord its research, data and
//     Home race (`Spells`, `Custom`, `StartingRace`); Chaos Surge and Blazing Eyes holders
//     as players 0 upward, the other Eternal Night holders as players 2 upward, and the other Ruler
//     of Underworld holder as player 2; `GD.Maxwizards` the highest player stated, at least 1;
//     Bad Moon, Good Moon and Nature Conjunction as `GD.Events[5]`, `[4]` and `[3]` begun on turn 1;
//   - in Warlord the Hurricane holders as `CGHurricane` (24) slots of the combat state, the
//     defender's for one holder and both for two, stated at the oracle's step 10 (the storm's
//     Hurricane is stated by the holders: CLAUDE.md, Rulings);
//   - the combat city, where the globals state one (City walls other than None, a city
//     enchantment, or in Warlord a city building: the project CLAUDE.md's Ruling on city context), is the oracle's city on the
//     combat tile, owned by the strategic defender, of the globals' City race in Warlord and race
//     0 in CoM2 (no compared field reads it), population 1000, in Warlord the unrest the globals' Gospel
//     of Evangelism states as its `Custom[CDUNREST]`, City Walls (`BCityWalls`, 37) where City walls is not None, every
//     segment in state 2 where damaged, and the marked city enchantments (MASTER.CAS `CE…` ids)
//     held by its owner, Gospel of Evangelism and Pestilence by the strategic attacker, and
//     Dishearten Prophecy by player 2, who is then a wizard (`Maxwizards` at least 2; CLAUDE.md,
//     Rulings). `GD.Difficulty`, which the port does not state, is 1 (as
//     tools/caster_attack_compare.js states it);
//   - with no city, either card's Sailing makes the combat tile Ocean (land type 0), else it is
//     Grassland (the oracle's default). In Warlord the combat tile's land type is the one the
//     globals' Combat tile is stated with (COMBAT_TILE_LAND_TYPES), `GD.Climate` Normal, the
//     city's buildings beside its walls their Moats (from City walls), Hive Network, Baray and
//     Hillfort (MASTER.CAS `B…` ids), and the combat map, after combat entry, holds the card's Combat square on both
//     starting squares, (9, 12) and (15, 12), every square of the map for a summoned card or one
//     marking a return, and sea (2) on (1, 11) and (1, 12) exactly on Water, else grass (1), and
//     the combat tile's `OreType` the globals' Combat tile mineral (the Warlord terrain Ruling;
//     the oracle's "terrain"). In a stated city a unit whose starting
//     square is not of its card's City position's kind stands on the first square of that kind,
//     by rows and then columns, that is not an intact wall's corner, holding the card's Combat
//     square (`cityPositionSquare`; the City positions Ruling), and a summoned or returned unit is
//     stood likewise once its placement has stored its square (the oracle's "city_position"). A
//     corrupted combat tile is skipped:
//     the oracle states no corruption;
//   - in Warlord Uphill Battle, `GD.options[35]`, is on where the globals' control names a
//     strategic side (CLAUDE.md, Rulings). Caster.exe's block gives its bonus, where player 0
//     fights, to a unit owned by a player above 0 (`UnitCalcPre.CAS~"IF ( (A=0) %OR (D=0) )"`), so
//     under the cards' player numbers the game states the control only where its side is card b's,
//     player 1; a case naming card a's side is skipped (uphillBattleSkip);
//   - in Warlord Gods Play Dices, `GD.options[36]`, is on where either card states a dice flag (the
//     hashed-outcomes Ruling), and the card's dice control its
//     unit's outcome of the option's hash at combat entry (the oracle's "hashes" `dice`; the
//     hashed-outcomes Ruling), every other unit's none (`DICE_VALUES`);
//   - in Warlord the globals' off-card Poxbearers is a live Poxbearers unit (type 358) of player 0,
//     and the other card's unit, where it is a roster Poxbearers, one of the other card's player,
//     each after the spec's units on the combat tile (the Goblin Pox Ruling). The game then runs
//     every routine on them, not only Goblin Pox's store and count: where another read of the card's
//     unit visits them (a Goblin Warboss's count of its side's Goblins), the two disagree;
//   - in Warlord a card's ally controls are live units of the card's player after the spec's units
//     on the combat tile (CLAUDE.md, Rulings: a Warlord script's loop over the units on the combat
//     tile; `ALLY_TYPES`): Barbarian Spearmen (type 82) with a base `EncLuckyStar` (93) for Ally
//     has Lucky Star, a Goblin Bowmen (348) for each Ally Goblin, a Goblin Warboss (350) for Ally
//     Warboss present and Barbarian Engineers (52) for Ally engineer present. On card a's side the
//     globals' off-card Poxbearers is one of its Ally Goblins (the Goblin Pox Ruling), so that card
//     states one Goblin Bowmen fewer. The game runs every routine on them, as on the Poxbearers
//     units;
//   - the globals' Node aura is `NodeAuraOn` on the combat tile (the oracle's "node_auras"), 1
//     Nature, 2 Sorcery, 3 Chaos (user, 2026-11-04: every participant reads the combat tile's);
//   - a marked request is a cast of its row's spell, in the request list's order: its stage is
//     overland where `spells.ini`'s `CastingLocation` is below 8 (`IsOverlandSpell`), else
//     combat, and Discipline's is the one its control names. A row addressing its own side is cast
//     by the card's player, a curse by the other player, a globals-frame row by player 0 (`global`)
//     or 1 (`defenderGlobal`). A spell targets the card's unit; a globals-frame one names its
//     caster's player-0 or own unit as the target the oracle needs for its half-turn, and is then
//     untargeted. The overland stages are the Ruling's: the overland requests that are no
//     conversion run once, and after each conversion (the Werewolves conversion and the list's
//     overland conversions, in its order) once more; then the combat requests, in the half-turns
//     the oracle assigns by caster and target: in the card's own side's half-turn its summon
//     first, then its combat-stage conversions in the list's order (Warlord's Revenant, a combat
//     cast, on a summoned unit too; the returns, Raise Dead and Animate Dead), then the requests
//     in the list's order, among them, once such a conversion stored, each overland request that
//     can be cast in combat again as a combat cast. Undead
//     earlier is the oracle's stated stage its value names, the Undead marker's or one of Animated
//     earlier's (the Rulings). The raising's tests of the Undead marker and of
//     Animated earlier's Necromancy way read the unit at that stage without the requests that are
//     no conversion: a trial spec, overland only, with the conversions before it, whose
//     calculated record `raisingRefusal` reads; a stage it refuses is not run. In Warlord a card
//     marking Obsolescence Rearmament whose unit no summon made states, after the overland
//     stages, the oracle's stated stage of `OverlandEndTurn.CAS`'s pass with `W` the card's player
//     (the Rulings); the script set keeps the lines the port runs of it. A Warlord statement
//     (Frozen) is the oracle's stated "statement" stage, cast by the other player
//     where a curse is, in the list's order.
//     The received holy bonus and resistance to all are the oracle's "received" aura entries,
//     and the Wind Walking ally, on water, its "island" for the card's side. A Chaos Channels or Warp Creature outcome states its
//     draw: Chaos Channels' `Random(3)` face 0 Armor, 1 Flight, 2 Breath ($5C4288..$5C431A,
//     F346.evidence.md), Warp Creature's 0 Attack, 1 Defense, 2 Resistance ($5C8E94,
//     F250.2.combat.reconstruction.md). Where the game draws again, finding the outcome already
//     there, the spec runs again without that request, which is reported refused ("no draw
//     stands"); so does a Warlord Conjuring Pact cast whose target it binds, which the user refused
//     (D9);
//   - an outcome. The port's: stored, or refused at its test (`requests`, casterRequestOutcomes).
//     The game's, of a request the stages run several times: stored where any run's admission
//     admitted it and its cast changed the target's persistent record in some field other than
//     `combatmovesleft` (DERIVED) that no later cast changed back (so a store a later conversion
//     removed, as Destiny's `RemoveNormalUniteffects` does, is not in effect), or the spell is a
//     combat global (`SpellTypeGroup` 10), which writes the combat state, or a stated stage; else
//     the last run's refusal.
//
// Warlord: the port's preparation is the headless `casterPrepareCards`, which the page's
// `ENGINE_ROUTINES.caster` serves it (Calculator/engines.js); and the
// game runs the script set the port executes (`WARLORD_PORTED_SCRIPTS`, the oracle's "scripts"),
// so a partial script port is compared with the game. Its data bindings are Warlord's own.
//
// Skipped, each with its reason: a hero; a received aura on a summoned unit; more than one combat
// summon making a unit type; in Warlord an Earth Elemental summon square other than the card's
// Combat square; and a request whose spell `spells.ini` states no `CastingLocation`. A fixture the port does not prepare is pending, with its reasons; one whose
// unit the port states an invalid matchup, or whose fixed settings state one (a Warlord city on a
// water tile, where the mapping's City position square would be stated for a unit that takes no
// part), is skipped with it.
//
// Usage: node tools/caster_records_compare.js [--version com2_1.05.11|com2_warlord_1.5.12.9]
//          [fixtureName ...] [--bare unitName ...] [--all] [--json]
//   the version is CoM2's unless stated; with --bare and no fixture named, only the bare pairs;
//   default prints disagreements and a skip census; --all prints every compared field of each.
// Requires python with unicorn on PATH (see tools/caster_oracle.py). The oracle runs each batch of
// specs on worker processes, one per core, and caches each result outside the repository
// (tools/caster_preparation_oracle.py, above `main`).

const { execFileSync } = require('child_process');
const path = require('path');
const { prepareRealm } = require('./preset_evaluation');
const { bindings, defaultSelectedVersion } = require('./calculator_sources');
const { layoutName } = require('./caster_attack_compare');

const COM2 = 'com2_1.05.11';
const WARLORD = 'com2_warlord_1.5.12.9';
// Each version's own data (Calculator/caster_translate.js, `CASTER_VERSION_DATA`).
const VERSION_DATA = {
  [COM2]: { REQUESTS: 'COM2_REQUESTS', UNIT_TYPES: 'COM2_UNIT_TYPES', INI: 'COM2_INI',
    VARS: 'COM2_VARS' },
  [WARLORD]: { REQUESTS: 'WARLORD_REQUESTS', UNIT_TYPES: 'WARLORD_UNIT_TYPES', INI: 'WARLORD_INI',
    VARS: 'WARLORD_VARS' },
};
// The Warlord scripts the port executes, as the oracle's "scripts" states a script set
// (tools/caster_oracle.py, *Warlord scripts*): `UnitCalcPre.CAS`'s non-hero path, without its
// hero part and the span a hero in the combat enters, whose `IF` line the cut keeps for its jump
// past the span; `UnitCalc.CAS`, likewise without its hero part and the span a hero in the combat
// enters; and `EnterCombat.CAS`, `CombatEndTurn.CAS`, `CreateUnit.CAS`, which only a city build
// runs, `OLSpell.CAS`, which only an overland request runs, and `COSpell.CAS`, but for Rust's
// block, and `SpellMysticSurge.CAS`, which only a combat request runs, whole
// (native/caster/scripts_warlord.c; a `COSpell.CAS` block no request reaches halts in the port).
// A row that ports labels states them here.
// `OverlandEndTurn.CAS` keeps the head's `LOGISTIC` lines, the unit loop with its owner test, and
// the Obsolescence Rearmament pass (`OverlandEndTurn.CAS!SKIPCHAOSEMBRACE!+8 "IF (SPELLSTATE(W,STObsolescenceRearmamen"`
// to `OverlandEndTurn.CAS!NOTBELONGTOTURNOWNER!`).
const WARLORD_PORTED_SCRIPTS = { 'UnitCalcPre.CAS': { keep: [[1, 81], [829, 1385], [1475, 1915]] },
  'UnitCalc.CAS': { keep: [[1, 108], [157, 364], [438, 1659]] },
  // Rust's block, lines 729 to 745 (`COSpell.CAS!NOTHIEROPHANY!+5 "FIRSTROLL=RND(10);"` to its
  // closing `}`), is cut: the port does not execute it (user, 2026-11-23; CoSpell_CAS).
  'COSpell.CAS': { keep: [[1, 728], [746, 1718]] },
  'OverlandEndTurn.CAS': { keep: [[60, 64], [99, 115], [334, 334], [384, 384], [389, 676],
    [678, 678]] } };
// A summoned card's unit is made after combat entry by the summon, and the other card's units,
// which in the game stand on the combat tile, are that card's spec's; so the tile holds at combat
// entry only the live units stated beside the card's (a Poxbearers or ally unit), and none where
// the spec states none. On a tile holding none, the body of `EnterCombat.CAS`'s loop over the
// tile's units, lines 219 to 462
// (`EnterCombat.CAS!NODEISSOULESS!+6 "FOR N=1 TO NOFUNITSONTILE(COMBATP(),COMBATX(),COMBATY());"` to
// `EnterCombat.CAS!ENDOFUNIT!+2 "NEXT N;"`), whose stores fall on the units it visits, is cut: the interpreter runs it
// once even on an empty tile (F924.evidence.md), where it would read a unit the tile does not
// hold. Its `FOR` and `NEXT`, and its `!NOGREATUNBINDING!` (line 279), which the neutral lair
// loop's `GOTO` names, are kept. On a tile holding a live unit the loop runs whole and visits
// those units, as in the game.
const WARLORD_SUMMONED_SCRIPTS = { ...WARLORD_PORTED_SCRIPTS,
  'EnterCombat.CAS': { keep: [[1, 219], [279, 279], [462, 662]] } };
// The value of `EnterCombat.CAS`'s `DICE=%I(100*%F(TILESUM*U/100));` the mapping states for each
// value of the card's Gods Play Dices dice control: the least whose tests store that flag
// (`EnterCombat.CAS!GODSARENOTGAMBLERS!-17 "IF (DICE>89) THEN {"` onward), 31 none.
const DICE_VALUES = { none: 31, dice1: 11, dice2: 0, dice3: 70, dice4: 90 };
// MASTER.CAS's `SGodsPlayDices`, on where either card of fixture state `state` states a dice flag.
const GODS_PLAY_DICES = 36;
const godsPlayDices = state => ['a', 'b']
  .some(side => (state[side].abilities.godsPlayDicesFlag || 'none') !== 'none');
// The Poxbearers unit type (`CombatEndTurn.CAS~"IF (GETSTAT(U,STypeID,1)=358) THEN {"`).
const POXBEARERS = 358;
// The live units a card's ally controls are mapped to: each control's unit type, and the base
// enchantment flags its record states (MASTER.CAS `EncLuckyStar`, 93).
const ALLY_TYPES = { luckyStarAlly: { type: 82, record: { EnchantmentFlags: { 93: 1 } } },
  allyGoblins: { type: 348 }, allyWarboss: { type: 350 }, mechanicalExpert: { type: 52 } };
let VERSION = COM2;
const ORACLE = path.join(__dirname, 'caster_preparation_oracle.py');
const PLAYER = { a: 0, b: 1 };
const LEVELS = { normal: 1, regular: 2, veteran: 3, elite: 4 };
const TILE = { plane: 1, x: 10, y: 10 };
// The land type each Warlord Combat tile is stated with in the game, as the port states it
// (native/caster/translate.c): `LTGrassland`, `LTOCean` and `LTSorceryNode`.
const COMBAT_TILE_LAND_TYPES = Object.freeze({ land: 4, water: 0, sorceryNode: 15 });

// Each innate ability control's `UNITS.INI` key and how the loader reads it: `bool` by
// `booleanload`, `int` by `ReadInteger` (F273.1e.reconstruction.md, the key tables).
const ABILITY_KEYS = {
  stoningGaze: ['StoningGaze', 'int'], stoningTouch: ['StoningTouch', 'int'],
  deathGaze: ['DeathGaze', 'int'], deathTouch: ['DeathTouch', 'int'], doomGaze: ['DoomGaze', 'int'],
  createUndead: ['CreateUndead', 'bool'], lifeSteal: ['Life Steal', 'int'], poison: ['Poison', 'int'],
  holyBonus: ['HolyBonus', 'int'], resistanceToAll: ['Resistance To All', 'int'],
  exorcise: ['Exorcise', 'int'], destruction: ['Destruction', 'int'],
  armorPiercing: ['ArmorPiercing', 'bool'], largeShield: ['LargeShield', 'bool'],
  lightningResist: ['LightningResist', 'bool'], fear: ['Fear', 'bool'],
  longRange: ['LongRange', 'bool'], lucky: ['Lucky', 'bool'], coldImmunity: ['ColdImmunity', 'bool'],
  magicImmunity: ['MagicImmunity', 'bool'], deathImmunity: ['DeathImmunity', 'bool'],
  missileImmunity: ['MissileImmunity', 'bool'], merging: ['Merging', 'bool'], doom: ['Doom', 'bool'],
  negateFirstStrike: ['NegateFirstStrike', 'bool'], fireImmunity: ['FireImmunity', 'bool'],
  nonCorporeal: ['Noncorporeal', 'bool'], firstStrike: ['FirstStrike', 'bool'],
  poisonImmunity: ['PoisonImmunity', 'bool'], flying: ['Flying', 'bool'],
  stoningImmunity: ['StoningImmunity', 'bool'], illusion: ['Illusion', 'bool'],
  supernatural: ['Supernatural', 'bool'], illusionImmunity: ['IllusionImmunity', 'bool'],
  teleporting: ['Teleporting', 'bool'], immolation: ['Immolation', 'bool'],
  invisibility: ['Invisibility', 'bool'], weaponImmunity: ['WeaponImmunity', 'bool'],
  waterWalking: ['Waterwalking', 'bool'], innateWindWalking: ['Windwalking', 'bool'],
  bloodSucker: ['Bloodsucker', 'bool'], caster: ['Caster', 'int'], sailing: ['Sailing', 'bool'],
  transport: ['Transport', 'int'], wallCrusher: ['WallCrusher', 'bool'],
  amplifier: ['Amplifier', 'bool'], noHealing: ['NoHealing', 'bool'],
  innateDarkForce: ['DarkForce', 'bool'], forester: ['Forester', 'bool'],
  mountaineer: ['Mountainwalk', 'bool'],
};
const CHECKBOX_VALUES = { Caster: 20, Transport: 1 };
// Warlord's controls on a `CustomN` key (MASTER.CAS: `SMariner=100;` Custom1, "1=Mariner ;
// 2=Echo of Abyss"; `SLordOfStorm=101;` Custom2; `SMultiLabel=112;` Custom13; `SRage=116;`
// Custom17; `SCustomAttribute=118;` Custom19, "1=Mechanical ; 2 = Clergy ; 3 = Tangling Root"):
// each control value's key value, a checkbox's the one the shipped `UNITS.INI` sections carry
// (Custom2=1, Custom13=14, Custom17=1).
const SLOT_KEYS = {
  mariner: ['Custom1', { mariner: 1, echoOfAbyss: 2 }], lordOfStorm: ['Custom2', { true: 1 }],
  sapiens: ['Custom13', { true: 14 }], rage: ['Custom17', { true: 1 }],
  customAttribute: ['Custom19', { mechanical: 1, clergy: 2, tanglingRoot: 3 }],
};
// The card races `races.ini` names otherwise: the roster's Lizardman ("Lizardmen") and the
// generic Special units (section 14, unnamed).
const RACE_ALIASES = { Lizardman: 10, Special: 14 };
const CUSTOM_AMMO = 4;
const CUSTOM_MOVES = 1;
const LIGHTNING_RANGED_TYPE = 30;
// MASTER.CAS ids: `GEChaosSurge`, `GEBlazingEyes`, `GEEternalNight`, `GEKingOfUnderworld`.
const GE = { chaosSurge: 11, blazingEyes: 32, eternalNight: 1, kingOfUnderworld: 30 };
const HOLDERS = [['chaosSurge', GE.chaosSurge, 0], ['blazingEyes', GE.blazingEyes, 0],
  ['eternalNightOthers', GE.eternalNight, 2]];
// MASTER.CAS `CGHurricane`, and the sides of its slots the Hurricane holders state, in order.
const CG_HURRICANE = 24;
const HURRICANE_SLOTS = ['defender', 'attacker'];
// MASTER.CAS `EvChaosC`, `EvNatureC`, `EvGoodMoon`, `EvBadMoon`.
const EVENTS = { chaosConjunction: 2, natureConjunction: 3, goodMoon: 4, badMoon: 5 };
// MASTER.CAS `BCityWalls` and the `CE…` city enchantments the globals state.
const CITY_WALLS_BUILDING = 37;
const CITY_ENCHANTMENTS = { wallOfFire: 1, cloudOfShadow: 7, flyingFortress: 9,
  spellWardNature: 10, spellWardSorcery: 11, spellWardChaos: 12, spellWardLife: 13,
  spellWardDeath: 14, heavenlyLight: 22, wallOfDarkness: 24 };
// The `CE…` city enchantments the globals state as the strategic attacker's: Warlord's
// `CEGospelOfEvangelism`, which its global states by a nonzero city unrest, and `CEPestilence`.
const ATTACKER_CITY_ENCHANTMENTS = { gospelOfEvangelism: 38, pestilence: 6 };
// The `CE…` city enchantments the globals state as a player's who owns neither card's side, and
// that player: Warlord's `CEDisheartenProphesy`, player 2 (the project CLAUDE.md's Rulings).
const THIRD_CITY_ENCHANTMENTS = { disheartenProphecy: [40, 2] };
// The `B…` city buildings the globals state beside the walls: Warlord's Hive Network, Baray and
// Hillfort, and its Moats, which a City walls option states (CITY_WALLS_WITH_MOATS,
// Calculator/fields.js).
const CITY_BUILDINGS = { hiveNetwork: 48, baray: 49, hillfort: 50 };
const B_MOATS = 41;
// MASTER.CAS `CTGrass` and `CTSea`, and the combat map's starting squares of the defender's and
// the attacker's first unit (`CombatUnitStartingPosition`).
const CT_GRASS = 1;
const CT_SEA = 2;
// MASTER.CAS's `CliNormal`, the climate the port states (native/caster/translate.c).
const CLIMATE_NORMAL = 1;
const STARTING_SQUARES = ['9,12', '15,12'];
// Warlord's Earth Elemental summon (`MASTER.CAS~"SEarthElemental = 30;"`).
const EARTH_ELEMENTAL_SUMMON = 30;
// Every square of the combat map, `Isvalidcombattile`'s diamond (13 <= x+y <= 31, |x-y| <= 9;
// F856.2.evidence.md), as "x,y".
function battlefieldSquares() {
  const out = [];
  for (let x = 1; x <= 29; x++) for (let y = 1; y <= 29; y++) {
    if (x + y >= 13 && x + y <= 31 && Math.abs(x - y) <= 9) out.push(`${x},${y}`);
  }
  return out;
}
// The square the card's unit stands on after `CombatUnitStartingPosition` in a stated city, in
// Warlord (CLAUDE.md, Rulings: City positions, a unit stands on a square of its card's City
// position at every recalculation after the placement): null where its starting square (`k` 0 the
// defender's, 1 the attacker's) is of the kind its City position `position` names; else the first
// square of that kind by rows and then columns on the combat map's diamond, not an intact wall's
// corner (`walls`), the oracle's "square". The stated city has no central structure.
function cityPositionSquare(position, k, walls) {
  const inside = (x, y) => x >= 6 && x <= 9 && y >= 10 && y <= 13;
  const wall = (x, y) => inside(x, y) && (x === 6 || x === 9 || y === 10 || y === 13);
  const of = (x, y) => (position === 'outside' ? !inside(x, y)
    : position === 'wall' ? wall(x, y) : inside(x, y) && !wall(x, y));
  if (!['outside', 'wall', 'inner'].includes(position)) throw new Error(`City position ${position}`);
  const [sx, sy] = STARTING_SQUARES[k].split(',').map(Number);
  if (of(sx, sy)) return null;
  const corner = (x, y) => (x === 6 || x === 9) && (y === 10 || y === 13);
  for (let y = 1; y <= 29; y++) {
    for (let x = 1; x <= 29; x++) {
      if (x + y < 13 || x + y > 31 || Math.abs(x - y) > 9) continue;
      if (of(x, y) && !(walls && corner(x, y))) return [x, y];
    }
  }
  throw new Error(`City position ${position} has no square`);
}
// MASTER.CAS `CDUNREST`, the city's `Custom` element `EcoUnrest.CAS` stores its unrest in.
const CD_UNREST = 11;
// The node aura's `NodeAuraOn` value of each realm (F897.evidence.md, *Realm per value*).
const NODE_AURAS = { none: null, nature: 1, sorcery: 2, chaos: 3 };
const CITY_POPULATION = 1000;
const WALL_SEGMENTS = 12;
const DAMAGED_WALL = 2;
const DIFFICULTY = 1;
// The draws of the drawn outcomes (see the header), and Mystic Surge's: CoM2's
// `SpellMysticSurge.CAS` draws `R=RND(33)+1`, which grants nothing for R 32 (face 31), then the
// `RND(2)` of `(R=4) %AND (RND(2)=1)`, which the interpreter draws whatever R is (face 0), then
// ends its loop on `RND(100)>=70` (face 70): the outcome in which every draw is a no-op (the
// project CLAUDE.md's deviation on modern Mystic Surge's draws). Warlord's Hierophany draws
// `RND(10)` twice in `COSpell.CAS` (`COSpell.CAS!NOTPERSUASIVE!`): face 9 on each, the face that
// lets the curse land wherever any does (the Ruling that a curse landed); Rust's block, which
// draws likewise, is cut (WARLORD_PORTED_SCRIPTS). Warlord's `SpellMysticSurge.CAS` draws `R=RND(46)+1`, which grants nothing for R 46
// (face 45), then ends its loop on `RND(100)>=77` (face 77). CoM2's Buried, a Cracks Call cast,
// draws `RND(100)` in `SpellCracksCall.CAS`: face 0, below 25 (the CoM2 Buried Ruling).
// Warlord's draws `RANDOMA` to `RANDOMD`, each `RND(101)`, in `SpellCracksCall.CAS`: `RANDOMA`
// face 0, below `BURIED` wherever any is (the Warlord Buried Ruling); `RANDOMB` 100, `RANDOMC`
// 100 and `RANDOMD` 0, which reach none of its `DEALCOMBATDAMAGE`s, taken as not executed.
const DRAW_FACES = { ccDefense: [0], ccFlight: [1], ccFireBreath: [2], warpAttack: [0],
  warpDefense: [1], warpResist: [2], mysticSurge: [31, 0, 70], hierophany: [9, 9], buried: [0] };
const WARLORD_DRAW_FACES = { ...DRAW_FACES, mysticSurge: [45, 77], buried: [0, 100, 100, 0] };
const COMBAT_GLOBAL_GROUP = 10;
const OVERLAND_LOCATIONS = 8;
// The card statements among the innate ability controls, which state no `UNITS.INI` key.
const CARD_STATEMENTS = new Set(['summonedInCombat', 'demonNoGrant']);
const WEREWOLF_TEMPLATE = 168;
const SP_LYCANTHROPY = 173;
// Raise Dead and Animate Dead, the combat stage's returns.
const RETURNS = [137, 195];
// The Demon, the unit Summon Demon makes (`spells.ini` [191] `SummonedUnit`).
const LESSER_DEMON_TYPE = 169;
// The `CastingLocation` values of the spells the combat spellbook offers (`IsCombatSpell`,
// F853.2.evidence.md).
const COMBAT_LOCATIONS = [0, 2, 3, 4, 6, 7, 254, 255];
// The city that built a non-Fantastic unit with a Weapon other than Normal (the project CLAUDE.md's
// city-build Ruling: Philosopher's Stone grants magic weapons, and with the ore in range Mithril,
// Adamantium or Orihalcon): MASTER.CAS `CEPhilStone` held by the card's player, and `OreMithril`,
// `OreAdamantium` or `OreOrihalcon` within its range, on a plane of 60 by 40 tiles.
const CE_PHILOSOPHERS_STONE = 27;
const WEAPON_ORES = { magic: null, mithril: 4, adamantium: 3 };
const ORE_ORIHALCON = 5;
const BUILD_CITY_TILE = { plane: 1, x: 20, y: 10 };
const WEAPON_ORE_TILE = { x: 21, y: 10 };
const ORIHALCON_TILE = { x: 19, y: 10 };
const BUILD_PLANE_SIZE = [60, 40];
// Warlord's creation city (`creationCityOf`): MASTER.CAS `RCGeneric`, `CEEvilPresence` and
// `CEChaosRift`, `CDFOOD`; and the faces of the Pillar of Faith and Chaos Rift draws.
const RC_GENERIC = 14;
const CURSING_ENCHANTMENTS = [4, 2];
const CD_FOOD = 9;
const PILLAR_FACES = { held: 0, lucky: 4 };
const RIFT_FACES = { attack: 0, defense: 1, resistance: 2 };
const CREATION_POPULATION = 1000;
// The inputs Warlord's Weapon and Armor state (the project CLAUDE.md's *Purpose and scope*), each a
// MASTER.CAS id: `CEMagicPerimeter`, `CESorcererStone`, `BAlchemistGuild`; with `CEEvilPresence`,
// `BLavaSmelter` and the three ores the weapon blocks read. The completions, smallest first.
const CE_MAGIC_PERIMETER = 42;
const CE_SORCERERS_STONE = 33;
const CE_EVIL_PRESENCE = 4;
const B_ALCHEMISTS_GUILD = 19;
const B_LAVA_SMELTER = 45;
const ORE_MITHRIL = 4;
const ORE_ADAMANTIUM = 3;
const WEAPON_COMPLETIONS = [{}, { perimeter: true }, { stone: true }, { guild: true },
  { perimeter: true, stone: true }, { perimeter: true, guild: true }, { stone: true, guild: true },
  { perimeter: true, stone: true, guild: true }];
// The ores a completion may add, one tile each, and the other ores `CreateUnit.CAS`'s Lava
// Smelter, Survival Instinct and Natural Selection blocks read (MASTER.CAS `Ore…`).
const COMPLETION_ORES = [ORE_MITHRIL, ORE_ADAMANTIUM, ORE_ORIHALCON];
const ORE = { wildGame: 1, nightshade: 2, iron: 6, coal: 7, silver: 8, gold: 9, gems: 10, crysx: 11,
  quork: 12 };

// Members not compared: the name string, and the record head.
const IGNORED = new Set(['head', 'name']);

let R = null;
function useRealm({ realm, context }, version = COM2) {
  if (!VERSION_DATA[version]) throw new Error(`no Caster version ${version}`);
  VERSION = version;
  const data = VERSION_DATA[version];
  const bound = bindings(context, [...Object.values(data), 'abilityUiDefs', 'cardStateAbilityUiKey',
    'abilityValueIsActive', 'unittypeIdsForVersion', 'CONTROL_TABLES', 'casterPrepareCards',
    'casterCombatCityRace', 'cityWallsCondition', 'cityWallsMoats', 'WARLORD_RACIAL_BUILDINGS',
    'CASTER_RETURN_KEPT_STORES', 'CASTER_RETURN_KEYS']);
  R = { realm, ...bound };
  for (const [key, name] of Object.entries(data)) R[key] = bound[name];
}

const marked = v => v !== undefined && v !== null && v !== false && v !== 'none' && v !== 0
  && v !== '0';

// The `UNITS.INI` section of custom card `card` (see the header), or { skip }.
function customSection(card) {
  const n = (key, v) => {
    const x = Number(v);
    if (!Number.isInteger(x)) throw new Error(`${key} ${v} is not an integer`);
    return x;
  };
  const m = card.modernAttacks;
  const keys = { Figures: n('figs', card.figs), Attack: n('atk', card.atk), Defense: n('def', card.def),
    Resistance: n('res', card.res), HP: n('hp', card.hp), Hit: 30 + n('hitChance', card.hitChance),
    ToDefend: 30 + n('toBlkMod', card.toBlkMod), Ranged: n('ranged', m.ranged),
    Thrown: n('thrown', m.thrown), Firebreath: n('fireBreath', m.fireBreath),
    LightningBreath: n('lightningBreath', m.lightningBreath), Moves: CUSTOM_MOVES };
  if (Number(card.toHitMod)) {
    return { skip: `custom card toHitMod ${card.toHitMod} (no UNITS.INI key)` };
  }
  const races = R.INI['races.ini'];
  const race = card.identity.baseRace in RACE_ALIASES ? RACE_ALIASES[card.identity.baseRace]
    : Object.keys(races).filter(id => races[id].name === card.identity.baseRace).map(Number);
  if (Array.isArray(race) && race.length !== 1) return { skip: `race ${card.identity.baseRace}` };
  keys.Race = Array.isArray(race) ? race[0] : race;
  if (m.rangedType !== 'none') {
    const table = R.INI['rangedtype.ini'];
    const cls = id => {
      const e = table[id];
      if (e.ismissile === 'Yes') return 'missile';
      if (e.ismagic !== 'Yes') return 'boulder';
      return Number(id) === LIGHTNING_RANGED_TYPE ? 'magic_lightning' : 'magic';
    };
    const id = Object.keys(table).filter(k => table[k].image !== undefined).map(Number)
      .sort((x, y) => x - y).find(k => cls(k) === m.rangedType);
    if (id === undefined) return { skip: `ranged type ${m.rangedType}` };
    keys.RangedType = id;
    keys.Ammo = CUSTOM_AMMO;
  }
  if (card.identity.baseFantastic) keys.Fantastic = true;
  for (const def of R.abilityUiDefs()) {
    if (def.source !== 'ability') continue;
    const ui = R.cardStateAbilityUiKey(def);
    const value = card.abilities[ui];
    if (!R.abilityValueIsActive(def, value, VERSION)) continue;
    if (CARD_STATEMENTS.has(ui)) continue;
    if (SLOT_KEYS[ui]) {
      const [slot, values] = SLOT_KEYS[ui];
      if (values[String(value)] === undefined) return { skip: `custom ability ${ui} ${value}` };
      keys[slot] = values[String(value)];
      continue;
    }
    if (!ABILITY_KEYS[ui]) return { skip: `custom ability ${ui}` };
    const [key, kind] = ABILITY_KEYS[ui];
    if (kind === 'bool') keys[key] = true;
    else keys[key] = value === true ? CHECKBOX_VALUES[key] : n(ui, value);
    if (keys[key] === undefined) return { skip: `custom ability ${ui} as a checkbox` };
  }
  const special = R.unittypeIdsForVersion(VERSION)[card.identity.specialUnit];
  return { row: Number.isInteger(special) ? special : R.UNIT_TYPES.length, keys };
}

// The card `card` on `side` as a spec unit, with what else its card states, or { skip }.
function unitOf(card, side) {
  const id = card.identity;
  if (id.isHero) return { skip: 'a hero' };
  if (!(card.level in LEVELS)) return { skip: `Level ${card.level}` };
  const roster = Number.isInteger(id.templateId);
  const werewolf = id.templateId === WEREWOLF_TEMPLATE;
  const unit = { owner: PLAYER[side], ...TILE, damage: Number(card.dmg) };
  const experience = R.VARS['@Vars@ExpToLevel'][LEVELS[card.level] - 1];
  let section = null;
  if (werewolf) unit.type = spearmenRow();
  else if (roster) unit.type = id.templateId;
  else {
    section = customSection(card);
    if (section.skip) return section;
    unit.type = section.row;
  }
  const fields = roster ? R.UNIT_TYPES[id.templateId].fields : null;
  const sails = fields ? !!(fields.Sailing || fields.sailing) : !!section.keys.Sailing;
  const fantastic = fields ? !!(fields.Fantastic || fields.fantastic) : !!section.keys.Fantastic;
  const summon = summonOf(card, roster);
  if (summon.skip) return summon;
  // The city that built the unit (see the header): none for a unit a summon or Lycanthropy made.
  let city = null;
  if (VERSION !== WARLORD && card.weapon !== 'normal' && !fantastic && !werewolf && !summon.spell) {
    if (!(card.weapon in WEAPON_ORES)) return { skip: `Weapon ${card.weapon}` };
    const ores = [];
    if (WEAPON_ORES[card.weapon] !== null) ores.push({ ...WEAPON_ORE_TILE, ore: WEAPON_ORES[card.weapon] });
    if (card.armor === 'orihalcon') ores.push({ ...ORIHALCON_TILE, ore: ORE_ORIHALCON });
    city = { owner: PLAYER[side], race: fields ? fields.race || 0 : section.keys.Race,
      ...BUILD_CITY_TILE, enchantments: { [CE_PHILOSOPHERS_STONE]: PLAYER[side] },
      plane_size: BUILD_PLANE_SIZE, ores };
    unit.built = true;
  }
  if (VERSION === WARLORD && (creationMarked(card) || card.weapon !== 'normal'
      || card.armor !== 'normal') && !fantastic && !werewolf && !summon.spell) {
    city = creationCityOf(card, side, fields || { race: section.keys.Race,
      custom: { 19: section.keys.Custom19 || 0 }, ranged: section.keys.Ranged,
      rangedtype: section.keys.RangedType, thrown: section.keys.Thrown,
      firebreath: section.keys.Firebreath });
    if (city.skip) return city;
    if (city.unbuilt) city = null;
    else unit.built = true;
  }
  if (!werewolf && !summon.spell) unit.experience = experience;
  if (VERSION === WARLORD && roster && !werewolf && !summon.spell) {
    const stores = ownerTurnStores(id.templateId, fields);
    if (stores) unit.record = { ...(unit.record || {}), ...stores };
  }
  return { unit, section, sails, city, werewolf, experience, summon };
}

// Whether the Warlord card `card` marks a creation row, Built in a city or another (the
// city-build Ruling): every row but the Creation city race's, whose select has no unmarked option.
function creationMarked(card) {
  return R.CONTROL_TABLES[VERSION].some(row => row.kind === 'creationCity' && row.role !== 'race'
    && ![undefined, false, 0, 'none'].includes(card.abilities[row.key]));
}

// The Warlord city that built the unit of card `card` on `side`, of template fields `fields` (see
// the header), as the preparation oracle's "build_city", or { skip }.
function creationCityOf(card, side, fields) {
  const rows = R.CONTROL_TABLES[VERSION].filter(row => row.kind === 'creationCity');
  const a = card.abilities;
  const race = (fields.race || 0) === RC_GENERIC ? Number(a.creationCityRace) : fields.race || 0;
  // No creation row marked: the city the completion would tick Built in a city for, `implicit`,
  // which the game's own creation then keeps only where it changes nothing else (creationTrials).
  const implicit = !creationMarked(card);
  const table = R.INI['buildings.ini'];
  const buildings = {};
  const build = b => {
    if (buildings[b]) return;
    if (!table[b]) throw new Error(`buildings.ini states no building ${b}`);
    buildings[b] = 1;
    for (const field of ['requirement1', 'requirement2']) {
      const r = Number(table[b][field]);
      if (r >= 1 && r <= 100) build(r);
    }
  };
  // A required building above 100 is a terrain code (Sea Hags' `Building1=110`), as a
  // prerequisite above 100 is.
  for (const b of Object.values(fields.rqbuilding || {})) {
    if (Number(b) >= 1 && Number(b) <= 100) build(Number(b));
  }
  // No city built the unit where none could have (the city-build Ruling): a unit of a race no
  // player plays (`races.ini` `Playable`), or one that requires a building, or a prerequisite of
  // one, forbidden to its race (`DisallowedBuilding…`).
  const raceRow = R.INI['races.ini'][race] || {};
  const barred = new Set(Object.entries(raceRow).filter(([key]) => /^disallowedbuilding\d+$/.test(key))
    .map(([, v]) => Number(v)));
  if ((fields.race || 0) !== RC_GENERIC && raceRow.playable !== '1') return { unbuilt: true };
  if (Object.keys(buildings).some(b => barred.has(Number(b)))) return { unbuilt: true };
  const enchantments = {};
  const ores = [];
  const draws = [];
  const range = [];
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
    if (!(Math.abs(dx) === 2 && Math.abs(dy) === 2)) {
      range.push({ x: BUILD_CITY_TILE.x + dx, y: BUILD_CITY_TILE.y + dy });
    }
  }
  // The Racial building control's: the racial building the race allows, with its prerequisites.
  const allowed = b => {
    const disallowed = new Set(Object.entries(R.INI['races.ini'][race] || {})
      .filter(([key]) => /^disallowedbuilding\d+$/.test(key)).map(([, v]) => Number(v)));
    const seen = new Set();
    const visit = k => {
      if (seen.has(k)) return;
      seen.add(k);
      for (const field of ['requirement1', 'requirement2']) {
        const r = Number(table[k][field]);
        if (r >= 1 && r <= 100) visit(r);
      }
    };
    visit(b);
    return ![...seen].some(k => disallowed.has(k));
  };
  for (const row of rows) {
    const v = a[row.key];
    // A marked building the race forbids, or one of whose prerequisites it forbids, is refused
    // (the city-build Ruling): the city is built without it.
    if (row.role === 'building' && v === true) { if (allowed(row.index)) build(row.index); }
    else if (row.role === 'racial' && v === true) {
      R.WARLORD_RACIAL_BUILDINGS.filter(allowed).forEach(build);
    }
    else if ((row.role === 'enchantment' && v === true) || (row.role === 'drawn' && v !== 'none')) {
      enchantments[row.index] = CURSING_ENCHANTMENTS.includes(row.index) ? 1 - PLAYER[side] : PLAYER[side];
    } else if (row.role === 'ore' && (v === true || Number(v) > 0)) {
      // A checkbox row states one tile, a count row its count.
      const count = v === true ? 1 : Number(v);
      for (let k = 0; k < count; k++) ores.push({ ...range[ores.length], ore: row.index });
    }
  }
  // The draws in the script's order: Pillar of Faith's, then Chaos Rift's. Under Evil Presence the
  // script skips the Pillar of Faith block, draw included
  // (`CreateUnit.CAS~"IF CITYENCHANT(C,CEEvilPresence)>-1 THEN { GOTO"` to `!HASEVILPRESENCE!`).
  if (a.creationPillarOfFaith && a.creationPillarOfFaith !== 'none'
      && enchantments[CE_EVIL_PRESENCE] === undefined) {
    draws.push(PILLAR_FACES[a.creationPillarOfFaith]);
  }
  if (a.creationChaosRift && a.creationChaosRift !== 'none') draws.push(RIFT_FACES[a.creationChaosRift]);
  // The card's Weapon and Armor (the city-build Ruling): the fewest of `WEAPON_COMPLETIONS`, with
  // one tile of each of `COMPLETION_ORES` the range lacks, under which this instrument's reading of
  // `CreateUnit.CAS`'s weapon blocks (`grantOf`) gives them and its reading of the other ore
  // blocks (`oreReads`) what the uncompleted city's ores give, or no city's where no creation
  // row is marked; failing that, the Weapon alone with Normal armor; its Magic Perimeter and
  // Sorcerer's Stone the card's player's, its Alchemist's Guild with its prerequisites, and none
  // with a guild the race forbids. A card none gives is mapped uncompleted, or with no city where
  // no creation row is marked.
  const forbidden = new Set(Object.entries(R.INI['races.ini'][race] || {})
    .filter(([key]) => /^disallowedbuilding\d+$/.test(key)).map(([, v]) => Number(v)));
  const guildBuildings = {};
  const closure = b => {
    if (guildBuildings[b]) return;
    guildBuildings[b] = 1;
    for (const field of ['requirement1', 'requirement2']) {
      const r = Number(table[b][field]);
      if (r >= 1 && r <= 100) closure(r);
    }
  };
  closure(B_ALCHEMISTS_GUILD);
  const guildAllowed = !Object.keys(guildBuildings).some(b => forbidden.has(Number(b)));
  const evil = enchantments[CE_EVIL_PRESENCE] !== undefined;
  const grantOf = ({ perimeter, stone, guild }, has) => {
    let weapon = a.artificer === true && (fields.custom || {})[19] === 1 ? 'magic' : 'normal';
    let armor = 'normal';
    if (!evil && perimeter) weapon = 'magic';
    if (!evil && (stone || guild)) {
      let level = has(ORE_ADAMANTIUM) ? 2 : has(ORE_MITHRIL) ? 1 : 0;
      if (buildings[B_LAVA_SMELTER]) level++;
      if (stone && guild) level++;
      weapon = ['magic', 'mithril', 'adamantium', 'adamantium'][Math.min(level, 3)];
      if (level > 2 || has(ORE_ORIHALCON)) armor = 'orihalcon';
    }
    return { weapon, armor };
  };
  // What the Lava Smelter, Survival Instinct and Natural Selection blocks give from the ores
  // `tiles` (`OREINRANGE` is 2 a tile, so `k*OREINRANGE/2` is k a tile), none under Evil
  // Presence, and none where each gives nothing.
  const oreReads = tiles => {
    if (evil) return '';
    const n = ore => tiles.filter(o => o.ore === ore).length;
    const got = [];
    if (buildings[B_LAVA_SMELTER]) {
      const [m, ad, o, x] = [ORE_MITHRIL, ORE_ADAMANTIUM, ORE_ORIHALCON, ORE.crysx].map(k => n(k) > 0);
      got.push(...[m && ad, m && x, m && o, ad && o, ad && x].map(Number));
    }
    if (a.survivalInstinct === true) got.push(7 * n(ORE.gems) + 5 * n(ORE.gold) + 3 * n(ORE.silver));
    if (a.naturalSelection === true) {
      got.push(Math.floor((n(ORE_MITHRIL) + 2 * n(ORE_ADAMANTIUM) + 3 * n(ORE_ORIHALCON)
        + 5 * n(ORE.quork) + 10 * n(ORE.crysx)) / 10), n(ORE.nightshade), n(ORE.wildGame),
      n(ORE.coal), n(ORE.iron));
    }
    return got.some(v => v > 0) ? got.join(',') : '';
  };
  const reference = implicit ? '' : oreReads(ores);
  const options = [];
  for (const oreSet of [[], ...COMPLETION_ORES.map(o => [o]), [ORE_MITHRIL, ORE_ADAMANTIUM],
    [ORE_MITHRIL, ORE_ORIHALCON], [ORE_ADAMANTIUM, ORE_ORIHALCON], COMPLETION_ORES]) {
    if (oreSet.some(o => ores.some(t => t.ore === o))) continue;
    if (ores.length + oreSet.length > range.length) continue;
    const tiles = [...ores, ...oreSet.map((ore, k) => ({ ...range[ores.length + k], ore }))];
    for (const c of WEAPON_COMPLETIONS) {
      if (c.guild && (buildings[B_ALCHEMISTS_GUILD] || !guildAllowed)) continue;
      options.push({ c, tiles, size: oreSet.length + Object.keys(c).length,
        grant: grantOf({ ...c, guild: c.guild || !!buildings[B_ALCHEMISTS_GUILD] },
          ore => tiles.some(t => t.ore === ore)),
        reads: oreReads(tiles) });
    }
  }
  options.sort((p, q) => p.size - q.size);
  const pick = (weapon, armor) => options.find(o => o.grant.weapon === weapon
    && o.grant.armor === armor && o.reads === reference);
  const completion = pick(card.weapon, card.armor)
    || (card.weapon !== 'normal' && card.armor !== 'normal' ? pick(card.weapon, 'normal') : null);
  if (!completion && implicit) return { unbuilt: true };
  if (completion) {
    ores.splice(0, ores.length, ...completion.tiles);
    if (completion.c.perimeter) enchantments[CE_MAGIC_PERIMETER] = PLAYER[side];
    if (completion.c.stone) enchantments[CE_SORCERERS_STONE] = PLAYER[side];
    if (completion.c.guild) Object.keys(guildBuildings).forEach(b => { buildings[b] = 1; });
  }
  return { owner: PLAYER[side], race, ...BUILD_CITY_TILE, buildings, enchantments,
    plane_size: BUILD_PLANE_SIZE, ores, draws, implicit,
    fields: { Population: CREATION_POPULATION, Custom: { [CD_FOOD]: a.creationFamine ? 0 : 2 } } };
}

// Warlord's stores `UnitCalcPre.CAS` makes only in the unit owner's turn, which the project
// CLAUDE.md's Ruling takes as made in an earlier turn of the owner, before the overland stages,
// on the template's base record: Holy Mother's (323) Wind Walking (`EncWindWalking`, 29) and 6
// overland moves left; the Squires' (212) Caravan Logistics (`custom[18]`) and 4 overland moves;
// the Gliders' (360) Guardian Wind (`EncGuardianWind`, 24); each where the template lacks it
// (`UnitCalcPre.CAS~"IF (GetStat(U,STypeID,1)<>323) THEN"` onward).
function ownerTurnStores(type, fields) {
  const flags = fields.EnchantmentFlags || {};
  const custom = fields.custom || {};
  if (type === 323 && !flags[29]) {
    return { EnchantmentFlags: { 29: 1 }, overlandmovesleft: (fields.overlandmovesleft || 0) + 6 };
  }
  if (type === 212 && !custom[18]) {
    return { custom: { 18: 1 }, overlandmaxmoves: (fields.overlandmaxmoves || 0) + 4,
      overlandmovesleft: (fields.overlandmovesleft || 0) + 4 };
  }
  if (type === 360 && !flags[24]) return { EnchantmentFlags: { 24: 1 } };
  return null;
}

// The High Men Spearmen row a Werewolves card's unit was converted from (the project CLAUDE.md's
// Ruling on an in-place conversion): the one template named Spearmen of `races.ini`'s High Men.
function spearmenRow() {
  const races = R.INI['races.ini'];
  const highMen = Object.keys(races).filter(k => races[k].name === 'High Men').map(Number);
  const rows = R.UNIT_TYPES.filter(row => row.fields.name === 'Spearmen'
    && highMen.includes(row.fields.race || 0));
  if (rows.length !== 1) throw new Error('no one High Men Spearmen template');
  return rows[0].type;
}

// The combat summon that made card `card`'s unit (the project CLAUDE.md's Rulings on Combat
// Summoned): `spell`, the one `spells.ini` spell of `SpellTypeGroup`
// 0 whose `CastingLocation` the combat spellbook offers (`COMBAT_LOCATIONS`) and whose
// `SummonedUnit` is the card's roster type; none on a custom card or a type no summon makes, where
// the control has no effect. Its option Yes, by a Demon Lord states the Demon Lord's summon on a
// roster Demon, and states no summon on any other card. A `Disabled` summon (Warlord's Construct
// Catapult) is cast by an off-card unit of the side (the project CLAUDE.md's Ruling), which the spec holds no record for:
// the oracle casts it as the side's wizard, since the reads that tell the two apart, the unit's
// mana test (C1b), taken as passing by the Ruling, and `CombatSummonUnit`'s Demon Lord test, which
// a Mechaniacs caster fails as a wizard does, decide nothing.
function summonOf(card, roster) {
  const type = card.identity.templateId;
  const value = card.abilities.summonedInCombat;
  const lesserDemon = value === 'demonLord';
  if (!roster || !marked(value) || (lesserDemon && type !== LESSER_DEMON_TYPE)) return { spell: 0 };
  const spells = R.INI['spells.ini'];
  const found = Object.keys(spells).filter(sp => Number(spells[sp].summonedunit) === type
    && Number(spells[sp].spelltypegroup || 0) === 0
    && COMBAT_LOCATIONS.includes(Number(spells[sp].castinglocation))).map(Number);
  if (found.length > 1) return { skip: `${found.length} combat summons make the unit` };
  return { spell: found[0] || 0, lesserDemon };
}

// Whether `spells.ini` spell `sp` can be cast in combat (`IsCombatSpell`, F853.2.evidence.md).
function combatSpell(sp) {
  return COMBAT_LOCATIONS.includes(Number(R.INI['spells.ini'][sp].castinglocation));
}

// The rows of the request list the card or globals mark, in the list's order, each with its spell
// stage, caster and target, or { skip }. `target` is the card's unit's spec index and `player0`
// a unit of player 0's.
function requestsOf(state, side, target, player0) {
  const out = [];
  const spells = R.INI['spells.ini'];
  const other = 1 - PLAYER[side];
  for (const [index, row] of R.REQUESTS.entries()) {
    // A Warlord `sideGlobal` row (True Light, Eye of Heaven) is cast by the side of each card that
    // marks it, card a's first, in both cards' specs (CLAUDE.md, *Rulings*).
    if (row.addresses === 'sideGlobal') {
      for (const owner of ['a', 'b']) {
        if (!marked(state[owner].abilities[row.key])) continue;
        const caster = PLAYER[owner];
        out.push({ key: row.key, index, side: owner, conversion: false, untargeted: true,
          request: { spell: row.spell, stage: 'combat', caster,
            target: caster === 0 ? player0 : target } });
      }
      continue;
    }
    const global = ['global', 'defenderGlobal'].includes(row.addresses);
    const value = global ? state.globals[row.key] : state[side].abilities[row.key];
    if (!marked(value)) continue;
    const entry = { key: row.key, index, side: global ? null : side, conversion: row.conversion };
    if (row.undeadEarlier) {
      const kind = { raised: 'undead_marker', necromancy: 'animated_necromancy',
        animateDead: 'animated_dead' }[value];
      if (!kind) throw new Error(`requestsOf: Undead earlier ${JSON.stringify(value)} names no stage.`);
      out.push({ ...entry, stated: true, untargeted: true,
        request: { kind, spell: 0, stage: 'overland', caster: PLAYER[side], target } });
      continue;
    }
    // A Warlord statement is no cast: the oracle's stated stage, where a curse of the other player
    // is cast.
    if (row.statement) {
      out.push({ ...entry, stated: true, untargeted: true, request: { kind: 'statement',
        statement: row.key, spell: 0, stage: 'combat', caster: other, target } });
      continue;
    }
    const spell = spells[row.spell];
    if (!spell || spell.castinglocation === undefined) {
      return { skip: `spell ${row.spell} (${row.key}) states no CastingLocation` };
    }
    const stage = row.key === 'discipline' ? (value === 'combat' ? 'combat' : 'overland')
      : Number(spell.castinglocation) < OVERLAND_LOCATIONS ? 'overland' : 'combat';
    const caster = row.addresses === 'own' ? PLAYER[side] : row.addresses === 'enemy' ? other
      : row.addresses === 'global' ? 0 : 1;
    const request = { spell: row.spell, stage, caster,
      target: row.addresses === 'global' ? player0 : target };
    if (RETURNS.includes(row.spell)) {
      out.push({ ...entry, untargeted: true, request: { ...request, kind: 'return', stage: 'combat' } });
      continue;
    }
    // A conversion cast in combat is one of the combat stage (Warlord's Revenant; the Rulings).
    if (row.conversion && stage === 'combat') request.combat_conversion = true;
    const faces = VERSION === WARLORD ? WARLORD_DRAW_FACES : DRAW_FACES;
    if (row.key in faces) request.draws = [...faces[row.key]];
    // The Webbed control states a destroyed web (`state_destroyed_web`, native/caster/requests.c).
    if (row.key === 'webbed') request.destroyed_web = true;
    out.push({ ...entry, untargeted: Number(spell.spelltypegroup) === COMBAT_GLOBAL_GROUP || global,
      request });
  }
  return { requests: out };
}

// The staged request list (see the header) of a card's requests `requests` (requestsOf), whose
// unit `mine` (unitOf) is the spec's unit `target`, with `summonTarget` the unit of the card's
// player a summon's casts name: `entries`, and `ruledOut`, the requests the Ruling on Combat
// Summoned refuses.
function staged(requests, mine, target, summonTarget, endOfTurn) {
  const clone = r => ({ ...r, request: { ...r.request } });
  const overland = requests.filter(r => r.request.stage === 'overland');
  const plain = overland.filter(r => !r.conversion);
  const out = [];
  const ruledOut = [];
  const combat = [];
  if (!mine.summon.spell) {
    out.push(...plain.map(clone));
    if (mine.werewolf) {
      out.push({ key: 'lycanthropy', side: mine.side, noCompare: true,
        request: { spell: SP_LYCANTHROPY, stage: 'overland', caster: PLAYER[mine.side], target } },
      { key: 'experience', side: mine.side, noCompare: true,
        request: { kind: 'experience', experience: mine.experience, spell: 0, stage: 'overland',
          caster: PLAYER[mine.side], target } }, ...plain.map(clone));
    }
    for (const conversion of overland.filter(r => r.conversion)) {
      out.push(clone(conversion), ...plain.map(clone));
    }
    if (endOfTurn) {
      out.push({ key: 'obsolescenceRearmament', side: mine.side, noCompare: true,
        request: { kind: 'obsolescence_rearmament', spell: 0, stage: 'overland',
          caster: PLAYER[mine.side], target } });
    }
    combat.push(...requests.filter(r => r.request.stage === 'combat'
      && (!r.request.kind || r.request.kind === 'statement') && !r.request.combat_conversion));
    // After a stored combat-stage conversion, each overland request that can be cast in combat
    // runs again as a combat cast (CLAUDE.md, Rulings).
    if (requests.some(r => r.request.kind === 'return' || r.request.combat_conversion)) {
      combat.push(...plain.filter(r => combatSpell(r.request.spell)).map(r => ({ ...clone(r),
        request: { ...r.request, stage: 'combat', if_returned: true } })));
    }
  } else {
    // A summoned unit has no overland existence (CLAUDE.md, Rulings): its requests that can be
    // cast in combat are combat casts after the summon, and the others, conversions among them,
    // are refused.
    for (const r of requests) {
      if (r.side === null) { combat.push(r); continue; }
      if (r.request.combat_conversion) continue;
      const castable = !r.conversion && (!r.request.kind || r.request.kind === 'statement')
        && (r.request.stage === 'combat' || combatSpell(r.request.spell));
      if (!castable) { ruledOut.push(r); continue; }
      combat.push({ ...clone(r), request: { ...r.request, stage: 'combat', on_summoned: true,
        target: summonTarget } });
    }
  }
  const summon = mine.summon.spell ? [{ key: 'summon', side: mine.side, noCompare: true,
    request: { kind: 'summon', spell: mine.summon.spell, stage: 'combat',
      caster: PLAYER[mine.side], target: summonTarget, lesser_demon: !!mine.summon.lesserDemon } }]
    : [];
  // The combat-stage conversions, in the list's order: on a summoned unit, which no return
  // admits, only Revenant.
  const returns = requests.filter(r => (r.request.kind === 'return' && !mine.summon.spell)
    || r.request.combat_conversion).map(r => (mine.summon.spell ? { ...clone(r),
    request: { ...r.request, on_summoned: true, target: summonTarget } } : clone(r)));
  combat.sort((x, y) => x.index - y.index);
  return { entries: [...out, ...summon, ...returns, ...combat.map(clone)], ruledOut };
}

// Why the Warlord globals `g` state an Uphill Battle the game cannot, or null: the side the
// control names is card a's, player 0, which Caster.exe's block never gives its bonus (see the
// header).
function uphillBattleSkip(g) {
  if (g.uphillBattle === 'none') return null;
  const named = g.uphillBattle === 'defender' ? g.strategicDefender
    : g.strategicDefender === 'a' ? 'b' : 'a';
  return named === 'a' ? "Uphill Battle naming card a's side (player 0)" : null;
}

// The spec of card `side` of fixture state `state`, with its request list, or { skip }.
function specOf(state, side) {
  const g = state.globals;
  const mine = unitOf(state[side], side);
  if (mine.skip) return mine;
  mine.side = side;
  const otherSide = side === 'a' ? 'b' : 'a';
  const theirs = unitOf(state[otherSide], otherSide);
  const dead = owner => ({ owner, ...TILE, record: { dead: 1 } });
  let units;
  let target;
  let summonTarget = null;
  if (mine.summon.spell) {
    units = side === 'a' ? [dead(0)] : [dead(0), dead(1)];
    summonTarget = units.length - 1;
    target = summonTarget;
  } else {
    units = side === 'a' ? [mine.unit] : [dead(0), mine.unit];
    target = units.length - 1;
  }
  // In Warlord the Poxbearers units in the combat beside the card's own (`POXBEARERS`): the other
  // card's, and the globals' off-card one on card a's side, each a live unit after the spec's.
  if (VERSION === WARLORD) {
    const bearer = owner => ({ type: POXBEARERS, owner, ...TILE });
    if (g.poxHost) units.push(bearer(PLAYER.a));
    if (!theirs.skip && theirs.unit.type === POXBEARERS) units.push(bearer(PLAYER[otherSide]));
    for (const [key, ally] of Object.entries(ALLY_TYPES)) {
      const value = state[side].abilities[key];
      let count = typeof value === 'boolean' ? Number(value) : Number(value || 0);
      // The globals' Poxbearers is one of card a's Ally Goblins (the Goblin Pox Ruling).
      if (key === 'allyGoblins' && side === 'a' && g.poxHost) count = Math.max(0, count - 1);
      for (let k = 0; k < count; k++) units.push({ ...JSON.parse(JSON.stringify(ally)), owner: PLAYER[side], ...TILE });
    }
  }
  const req = requestsOf(state, side, target, 0);
  if (req.skip) return req;
  const { entries, ruledOut } = staged(req.requests, mine, target, summonTarget,
    VERSION === WARLORD && state[side].abilities.obsolescenceRearmament === true);
  const players = new Map();
  const hold = (p, kind, index, value = 1) => {
    if (!players.has(p)) players.set(p, { retorts: {}, global_enchantments: {} });
    const w = players.get(p);
    if (kind === 'Spells' || kind === 'Custom') {
      w.fields = w.fields || {};
      w.fields[kind] = { ...(w.fields[kind] || {}), [index]: value };
    } else w[kind][index] = value;
  };
  const table = R.CONTROL_TABLES[VERSION];
  for (const s of ['a', 'b']) {
    for (const row of table) {
      if (row.kind === 'wizardGlobal' && state[s].abilities[row.key] === true) {
        hold(PLAYER[s], 'global_enchantments', row.index);
      } else if (row.kind === 'retort' && state[s].abilities[row.key] === true) {
        hold(PLAYER[s], 'retorts', row.index);
      } else if (row.kind === 'perSide' && g.perSide[s][row.key]) {
        hold(PLAYER[s], 'global_enchantments', row.index);
      } else if (row.kind === 'research' && state[s].abilities[row.key] === true) {
        // Researched: `Spells[k]` 2, which `SPELLSTATE(W, k)=2` tests.
        hold(PLAYER[s], 'Spells', row.index, 2);
        if (row.retort) hold(PLAYER[s], 'retorts', row.retort);
        if (row.wizardData) hold(PLAYER[s], 'Custom', row.wizardData.index, row.wizardData.value);
      } else if (row.kind === 'wizardData' && state[s].abilities[row.key] === true) {
        hold(PLAYER[s], 'Custom', row.index, row.value);
      } else if (row.kind === 'homeRace') {
        // The wizard's home race, `StartingRace`, which `HOMERACE` reads.
        if (!players.has(PLAYER[s])) players.set(PLAYER[s], { retorts: {}, global_enchantments: {} });
        const w = players.get(PLAYER[s]);
        w.fields = { ...(w.fields || {}), StartingRace: Number(state[s].abilities[row.key]) };
      }
    }
  }
  for (const [field, index, first] of HOLDERS) {
    for (let k = 0; k < Number(g[field] || 0); k++) hold(first + k, 'global_enchantments', index);
  }
  if (g.rulerOfUnderworldOther) hold(2, 'global_enchantments', GE.kingOfUnderworld);
  const thirdEnchantments = Object.keys(THIRD_CITY_ENCHANTMENTS).filter(key => g[key]);
  const wizards = Object.fromEntries([...players].map(([p, w]) => [String(p), w]));
  const game = { Maxwizards: Math.max(1, ...players.keys(),
    ...thirdEnchantments.map(key => THIRD_CITY_ENCHANTMENTS[key][1])) };
  if (VERSION === WARLORD) game.CurrentTurn = 1;
  for (const [field, k] of Object.entries(EVENTS)) if (g[field]) game[`Events[${k}].startturn`] = 1;
  // The game options the globals state: `GD.options[k]`, which `SCORINGOPTION(k)` reads.
  for (const row of table) {
    if (row.option === undefined) continue;
    if (row.computerSide ? g[row.key] !== 'none' : g[row.key]) game[`options[${row.option}]`] = 1;
  }
  if (VERSION === WARLORD && godsPlayDices(state)) game[`options[${GODS_PLAY_DICES}]`] = 1;
  const defender = g.strategicDefender === 'a' ? 0 : 1;
  const combat = { attacker: 1 - defender, defender, ...TILE };
  // Warlord's Hurricane holders: `CGHurricane`'s slots, the defender's own first (HURRICANE_SLOTS).
  if (VERSION === WARLORD && Number(g.hurricaneHolders || 0) > 0) {
    combat.enchantments = Object.fromEntries(HURRICANE_SLOTS.slice(0, Number(g.hurricaneHolders))
      .map(side => [side, { [CG_HURRICANE]: 1 }]));
  }
  const spec = { wizards, game, units, combat, requests: entries.map(r => r.request) };
  // Warlord's ETERNALNIGHTCOUNT: the count `OLSpell.CAS!GLOBALCOUNT!` makes of the Eternal Night
  // holders the controls state (CLAUDE.md, Rulings), which the oracle takes as stated.
  if (VERSION === WARLORD) {
    spec.master = { ETERNALNIGHTCOUNT: [...players.values()]
      .filter(w => w.global_enchantments[GE.eternalNight]).length };
  }
  if (!(g.nodeAura in NODE_AURAS)) return { skip: `node aura ${g.nodeAura}` };
  const uphill = VERSION === WARLORD ? uphillBattleSkip(g) : null;
  if (uphill) return { skip: uphill };
  if (NODE_AURAS[g.nodeAura]) spec.node_auras = [{ ...TILE, aura: NODE_AURAS[g.nodeAura] }];
  const enchantments = Object.keys(CITY_ENCHANTMENTS).filter(key => g[key]);
  const attackerEnchantments = Object.keys(ATTACKER_CITY_ENCHANTMENTS)
    .filter(key => (key === 'gospelOfEvangelism' ? Number(g[key] ?? 0) !== 0 : g[key]));
  let water = false;
  const buildings = VERSION === WARLORD ? [...(R.cityWallsMoats(g.cityWalls) ? [B_MOATS] : []),
    ...Object.keys(CITY_BUILDINGS).filter(key => g[key]).map(key => CITY_BUILDINGS[key])] : [];
  if (g.cityWalls !== 'none' || enchantments.length || attackerEnchantments.length
    || thirdEnchantments.length || buildings.length) {
    // Warlord states the city's race and unrest (City race, against the overland defender's Home
    // race, and Gospel of Evangelism's city unrest); CoM2's race is 0, which no compared field
    // reads.
    const warlordCity = VERSION === WARLORD;
    const cityRace = warlordCity ? R.casterCombatCityRace(g.cityRace,
      Number(state[g.strategicDefender === 'a' ? 'a' : 'b'].abilities.homeRace)) : 0;
    spec.city = { owner: defender, race: cityRace, ...TILE,
      buildings: { ...(g.cityWalls !== 'none' ? { [CITY_WALLS_BUILDING]: 1 } : {}),
        ...Object.fromEntries(buildings.map(building => [building, 1])) },
      enchantments: Object.fromEntries([
        ...enchantments.map(key => [CITY_ENCHANTMENTS[key], defender]),
        ...attackerEnchantments.map(key => [ATTACKER_CITY_ENCHANTMENTS[key], 1 - defender]),
        ...thirdEnchantments.map(key => THIRD_CITY_ENCHANTMENTS[key])]),
      fields: { Population: CITY_POPULATION,
        ...(warlordCity ? { Custom: { [CD_UNREST]: Number(g.gospelOfEvangelism) } } : {}) } };
    spec.difficulty = DIFFICULTY;
    if (R.cityWallsCondition(g.cityWalls) === 'damaged') {
      combat.wall_states = Object.fromEntries(Array.from({ length: WALL_SEGMENTS },
        (_, k) => [k + 1, DAMAGED_WALL]));
    }
  } else if (VERSION !== WARLORD && (mine.sails || (!theirs.skip && theirs.sails))) {
    spec.tiles = [{ ...TILE, land_type: 0 }];
    water = true;
  }
  if (VERSION === WARLORD) {
    spec.tiles = [{ ...TILE, land_type: COMBAT_TILE_LAND_TYPES[g.combatTile],
      ...(Number(g.combatMineral) ? { ore_type: Number(g.combatMineral) } : {}) }];
    water = g.combatTile === 'water';
    game.Climate = CLIMATE_NORMAL;
    const fixed = water ? CT_SEA : CT_GRASS;
    const kind = Number(state[side].abilities.combatSquare);
    // A summoned or returned unit stands on its placement's square, which the port takes as the
    // card's Combat square at every recalculation: every square of the map but the two fixed ones
    // holds it. An Earth Elemental's summon square, which its block reads, is the same square: a
    // card that states another kind for it is skipped.
    // A live unit of the card's side beside its own (a Poxbearers or ally unit) can take its starting
    // square: the card's unit is then stood on its starting square, and every square holds its
    // Combat square, as for a placed unit.
    const beside = !mine.summon.spell
      && units.some((u, k) => k !== target && !(u.record && u.record.dead)
        && u.owner === PLAYER[side]);
    const placed = mine.summon.spell || beside || entries.some(r => r.request.kind === 'return');
    const squares = placed ? battlefieldSquares() : STARTING_SQUARES;
    if (mine.summon.spell === EARTH_ELEMENTAL_SUMMON
        && state[side].abilities.earthElementalSquare !== state[side].abilities.combatSquare) {
      return { skip: 'an Earth Elemental summon square other than its Combat square' };
    }
    combat.terrain = { ...Object.fromEntries(squares.map(sq => [sq, kind])),
      '1,11': fixed, '1,12': fixed };
    const start = PLAYER[side] === defender ? 0 : 1;
    const square = (spec.city && !mine.summon.spell
      ? cityPositionSquare(state[side].cityPosition, start, g.cityWalls !== 'none')
      : null) || (beside ? STARTING_SQUARES[start].split(',').map(Number) : null);
    if (square) {
      units[target] = { ...units[target], square };
      combat.terrain[square.join(',')] = kind;
    }
    // A summoned or returned unit in a stated city then stands on a square of its City position
    // (CLAUDE.md, Rulings: City positions; the oracle's "city_position").
    if (spec.city && placed) {
      for (const r of spec.requests) {
        if (r.kind === 'summon' || r.kind === 'return') {
          Object.assign(r, { city_position: state[side].cityPosition, walls: g.cityWalls !== 'none' });
        }
      }
    }
  } else if (spec.city && entries.some(r => r.key === 'buried')) {
    // In CoM2 a Buried card's Cracks Call targets the square its unit stands on at the click, a
    // square of its City position (CLAUDE.md, Rulings: the CoM2 Buried control), which the unit
    // is stood on as above.
    if (mine.summon.spell) return { skip: 'a summoned Buried unit in a stated city' };
    const start = PLAYER[side] === defender ? 0 : 1;
    const square = cityPositionSquare(state[side].cityPosition, start, g.cityWalls !== 'none');
    if (square) units[target] = { ...units[target], square };
  }
  if (mine.section) spec.units_ini = { [mine.section.row]: mine.section.keys };
  const { implicit = false, ...built } = mine.city || {};
  if (mine.city) spec.build_city = built;
  if (mine.summon.spell) spec.summoned_damage = mine.unit.damage;
  const abilities = state[side].abilities;
  const received = [[1, Number(abilities.enchantment_holyBonus || 0)],
    [3, Number(abilities.enchantment_resistanceToAll || 0)]].filter(([, v]) => v > 0);
  if (received.length) {
    if (mine.summon.spell) return { skip: 'a received aura on a summoned unit' };
    spec.received = received.map(([kind, value]) => [target, kind, value]);
  }
  if (abilities.allyWindWalking && water) spec.island = [PLAYER[side]];
  if (VERSION === WARLORD) {
    const emptyTile = units.every(u => u.record && u.record.dead);
    spec.scripts = mine.summon.spell && emptyTile ? WARLORD_SUMMONED_SCRIPTS
      : WARLORD_PORTED_SCRIPTS;
    // Gods Play Dices' hash at combat entry, where either card states a flag: the card's unit's
    // `DICE` the least value whose tests store its dice flag, every other unit's 31, which stores
    // none (`DICE_VALUES`).
    if (godsPlayDices(state)) {
      spec.hashes = { dice: Object.fromEntries(units.map((u, k) => [k,
        k === target && !mine.summon.spell
          ? DICE_VALUES[state[side].abilities.godsPlayDicesFlag] : DICE_VALUES.none])) };
    }
  }
  return { spec, requests: entries, ruledOut, slot: mine.summon.spell ? units.length : target,
    trials: raisingTrials(spec, entries, target), implicitCity: implicit };
}

// The creation trials of a spec `m` whose city no creation row marks (`implicitCity`;
// the city-build Ruling): the spec overland only, with no combat, no requests and no damage, once
// with that city and once with none, whose unit's persistent records the game's creation leaves
// (`creationChanges`) decide whether the city is kept.
function creationTrials(m) {
  const { combat, city, difficulty, ...rest } = m.spec;
  const master = VERSION === WARLORD
    ? { master: { ...m.spec.master, OVERLANDACTIVEPLAYER: combat.attacker } } : {};
  const trial = { ...rest, ...master, units: m.spec.units.map(overlandUnit), requests: [] };
  return [{ spec: trial, requests: [] }, { spec: unbuiltSpec(trial, m.slot), requests: [] }];
}

// A spec's unit `u` in a trial with no combat: undamaged, and without the square and click record
// only a combat states (the oracle refuses them without one).
function overlandUnit(u) {
  const { square, click_record: click, ...rest } = u;
  return { ...rest, damage: 0 };
}

// The spec `spec` with its unit `slot` built by no city.
function unbuiltSpec(spec, slot) {
  const { build_city: built, ...rest } = spec;
  return { ...rest, units: spec.units.map((u, k) => (k === slot ? { ...u, built: false } : u)) };
}

// The members of the game's persistent records `p` and `q` (the oracle's "base") that differ,
// but the grant's flags on either layer: base `EncMagic`, `EncMithril`, `EncAdamant`,
// `EncOrihalcon` (1..4) and `EncTransmuteEquipment` (69), which `CreateUnit.CAS` stores from the
// last two alone and `UnitCalcPre.CAS` copies to the overland layer in its owner's turn.
function creationChanges(p, q) {
  const layers = ['EnchantmentFlags', 'OverlandEnchantmentFlags'];
  const flags = (record, layer) => Object.fromEntries(Object.entries(record[layer] || {})
    .filter(([k]) => ![1, 2, 3, 4, 69].includes(Number(k))));
  const names = new Set([...Object.keys(p), ...Object.keys(q)]);
  return [...names].filter(name => (layers.includes(name)
    ? JSON.stringify(flags(p, name)) !== JSON.stringify(flags(q, name))
    : JSON.stringify(p[name]) !== JSON.stringify(q[name])));
}

// The raising trials of the stated stages that read one (CLAUDE.md, Rulings: the CoM2 Undead
// marker): for each Undead marker or Necromancy way of Animated earlier among `entries`, the spec
// `spec` overland only, with no combat and no damage, whose requests are the conversions before it
// (and a Werewolves card's conversion), and whose unit `target`'s calculated record the raising's
// tests then read (`raisingRefusal`).
function raisingTrials(spec, entries, target) {
  const trials = [];
  entries.forEach((entry, k) => {
    const kind = entry.request.kind;
    if (kind !== 'undead_marker' && kind !== 'animated_necromancy') return;
    const before = entries.slice(0, k).filter(e => e.request.stage === 'overland'
      && (e.conversion || e.key === 'lycanthropy' || e.key === 'experience'));
    const { combat, city, difficulty, ...rest } = spec;
    // Warlord's OVERLANDACTIVEPLAYER is the strategic attacker's player (CLAUDE.md, Rulings),
    // which a spec without "combat" states.
    const master = VERSION === WARLORD
      ? { master: { ...spec.master, OVERLANDACTIVEPLAYER: combat.attacker } } : {};
    trials.push({ at: k, spec: { ...rest, ...master, units: spec.units.map(overlandUnit),
      requests: before.map(e => e.request) }, requests: before, target });
  });
  return trials;
}

// The raising's refusal of the trial's unit `record` (its calculated record), the first of
// `Combatend`'s tests, in its order, that skips it (F867.evidence.md T3): Non-Corporeal, Death
// Immune, Magic Immune, a hero; else null.
function raisingRefusal(record) {
  if (record.noncorporeal) return '$5B64F9 Non-Corporeal';
  if (record.deathimmunity) return '$5B652B Death Immune';
  if (record.magicimmunity) return '$5B655D Magic Immune';
  if (record.ishero) return '$5B6657 hero';
  return null;
}

function runOracle(specs) {
  if (!specs.length) return [];
  return JSON.parse(execFileSync('python', [ORACLE, '--version', VERSION, '-'], {
    input: JSON.stringify(specs), maxBuffer: 1 << 30 }).toString());
}

// A record as the oracle names its members: each member by its layout name, an array as its
// 1-based nonzero elements.
function oracleShape(record) {
  const out = {};
  for (const [key, value] of Object.entries(record)) {
    const name = layoutName(key);
    if (name === null || IGNORED.has(key)) continue;
    if (Array.isArray(value)) {
      const e = {};
      value.forEach((v, k) => { if (v) e[k + 1] = Number(v); });
      out[name] = e;
    } else out[name] = typeof value === 'boolean' ? Number(value) : value;
  }
  return out;
}

function compareRecord(which, port, engine) {
  const rows = [];
  const p = oracleShape(port);
  for (const [name, value] of Object.entries(p)) {
    let e = engine[name];
    if (e === undefined) { rows.push({ what: `${which}.${name}`, port: value, engine: 'absent', ok: false }); continue; }
    if (typeof value === 'object') {
      e = Object.fromEntries(Object.entries(e).map(([k, v]) => [k, Number(v)]));
      const ok = JSON.stringify(Object.entries(value).sort()) === JSON.stringify(Object.entries(e).sort());
      rows.push({ what: `${which}.${name}`, port: JSON.stringify(value), engine: JSON.stringify(e), ok });
    } else rows.push({ what: `${which}.${name}`, port: value, engine: e, ok: value === e });
  }
  return rows;
}

// Each request's outcome, the port's beside the game's (see the header).
function compareCasts(portRequests, requests, casts, dropped, outSide = null) {
  const sameTarget = c => casts.filter(x => x.target === c.target);
  const byKey = new Map();
  requests.forEach((r, k) => {
    if (r.noCompare) return;
    if (outSide && r.side === outSide && r.request.stage === 'combat' && !r.untargeted) return;
    const id = `${r.key} ${r.side}`;
    if (!byKey.has(id)) byKey.set(id, { r, runs: [] });
    const cast = casts.find(c => c.request === k);
    if (cast) byKey.get(id).runs.push(cast);
  });
  for (const r of dropped) {
    const id = `${r.key} ${r.side}`;
    if (!byKey.has(id)) byKey.set(id, { r, runs: [] });
    byKey.get(id).dropped = r.why;
  }
  return [...byKey.values()].map(({ r, runs, dropped: why }) => {
    const port = portRequests.find(q => q.key === r.key && q.side === r.side);
    const stored = runs.find(c => !c.refused && (r.untargeted || ADMISSION_STORES.has(r.key)
      || persists(c, sameTarget(c))));
    const last = runs[runs.length - 1];
    const engine = stored ? 'stored' : why ? `refused: ${why}`
      : !last ? 'not run' : last.refused ? `refused: ${last.refused}` : 'admitted, stored nothing';
    const portText = !port ? 'not reached' : port.stored ? 'stored'
      : port.ruledOut ? 'ruled out' : `refused at $${port.refused.toString(16).toUpperCase()}`;
    // A conversion ruled out on a summoned unit is refused by the port's own admission, which
    // names a summoned unit (CLAUDE.md, Rulings: the Undead marker and Animated earlier, which
    // Undead earlier states).
    // A request a stored return cleared, which cannot be cast in combat, is ruled out by the port
    // while the game's records keep the permanent changes its cast made, which the card names
    // (CASTER_RETURN_KEPT_STORES, Calculator/caster_prepare.js); the records are compared apart.
    const kept = !!port && !!port.ruledOut && !!stored
      && (R.CASTER_RETURN_KEPT_STORES[VERSION] || []).includes(r.key)
      && portRequests.some(q => q.side === r.side && R.CASTER_RETURN_KEYS.includes(q.key) && q.stored);
    const ok = !!port && (why === RULED_OUT ? !!port.ruledOut || (!!r.conversion && !port.stored)
      : kept || !!port.stored === !!stored);
    return { what: `request ${r.key}${r.side ? ` on ${r.side}` : ' (global)'}`, port: portText,
      engine, ok };
  });
}

// The fields and array elements cast `cast` changed on its target's persistent record, each as
// [name, value before, value after].
function changes(cast) {
  const out = [];
  for (const [field, [before, after]] of Object.entries(cast.target_base_writes || {})) {
    if (DERIVED.has(field)) continue;
    if (after === null || typeof after !== 'object') { out.push([field, before, after]); continue; }
    const b = before || {};
    for (const k of Object.keys({ ...b, ...after })) {
      if ((b[k] || 0) !== (after[k] || 0)) out.push([`${field}[${k}]`, b[k] || 0, after[k] || 0]);
    }
  }
  return out;
}

// Whether cast `cast`, one of `casts` (in run order, on one target), left a store in effect: it
// changed its target's persistent record, and no later cast changed every such field back.
function persists(cast, casts) {
  const mine = changes(cast);
  const later = casts.slice(casts.indexOf(cast) + 1).flatMap(changes);
  return mine.some(([name, before]) => !later.some(([n, , after]) => n === name && after === before));
}

const RULED_OUT = 'ruled out (no overland existence)';

// Requests whose admitted cast is their store even where it changes no field: Exaltation's
// `Combatheal(u, 8, True, False)` (F856.1.evidence.md) on an undamaged unit banks
// `8 div LivingFigures(u)` as bonus HP (`Combat.DamageHandling.pas`, $5B1427..$5B1434), which is
// 0 on a unit of more than 8 figures. Warlord's Transmute Equipment on a unit whose base layer
// holds it already (a `CreateUnit.CAS` grant, outside its owner's turn, when
// `UnitCalcPre.CAS!NOSPIRITLINK!`'s block leaves the overland flag clear): the cast's overland
// store is cleared again by `OLSpell.CAS!NOTCHAOSCHANNELS!`'s block, whose base stores find each
// flag set. Warlord's Revenant on a unit already Undead (the Undead marker or Animated earlier):
// its one store, base `EncUndead` (`COSpell.CAS~"IF (SP=SRevenant) THEN {"`), finds the flag set.
const ADMISSION_STORES = new Set(['exaltation', 'transmuteEquipment', 'revenant']);

// Persistent fields a cast changes only through `RecalculateUnits`, never as its own store:
// `combatmovesleft` moves by the change in `combatmaxmoves` (`Units.RecalculateUnits.pas`:2646–2650),
// so a later cast removing the store does not return it to its earlier value.
const DERIVED = new Set(['combatmovesleft']);

// A draw-exhaustion halt in a drawn request: the request index, or -1.
function noDrawRequest(result, requests) {
  if (!/the request states no draw/.test(result.error || '')) return -1;
  const last = result.casts[result.casts.length - 1];
  return last && 'request' in last && requests[last.request].request.draws ? last.request : -1;
}

// Warlord's Conjuring Pact on a Fantastic unit, which the user refused (2026-11-20, `Reference
// docs/Warlord control set.md`, D9): `UnitCalcPre.CAS!NOCONJURERINGPACT!-7 "IF FANTASTIC(U) THEN {"`
// stores its target's combat-layer Creature Binding (53), a side change. The request index of the
// first Conjuring Pact cast whose target's persistent record gained it, or -1.
const SP_CONJURING_PACT = 343;
const ENC_CREATURE_BINDING = 53;
function boundRequest(result, requests) {
  if (VERSION !== WARLORD || result.error) return -1;
  const cast = (result.casts || []).find(c => 'request' in c
    && requests[c.request].request.spell === SP_CONJURING_PACT
    && (((c.target_base_writes || {}).CombatEnchantmentFlags || [])[1] || {})[ENC_CREATURE_BINDING]);
  return cast ? cast.request : -1;
}
const BOUND = 'the user refuses Conjuring Pact on a Fantastic unit (D9)';

// Each of the runs `runs` ({ spec, requests, dropped? }) through the oracle, a spec whose drawn
// request finds no draw standing, or whose Conjuring Pact binds its target (boundRequest), run
// again without it (see the header): a Map of each run to its result.
function runWithDraws(runs) {
  const results = new Map();
  let pendingRuns = runs;
  for (let round = 0; pendingRuns.length; round++) {
    const out = runOracle(pendingRuns.map(run => run.spec));
    const again = [];
    pendingRuns.forEach((run, i) => {
      const drawn = noDrawRequest(out[i], run.requests);
      const bound = drawn < 0 ? boundRequest(out[i], run.requests) : -1;
      const k = drawn >= 0 ? drawn : bound;
      if (k < 0 || round > 6) { results.set(run, out[i]); return; }
      const r = run.requests[k];
      if (run.dropped) run.dropped.push({ ...r, why: drawn >= 0 ? 'no draw stands' : BOUND });
      run.requests = run.requests.filter(q => !(q.key === r.key && q.side === r.side));
      run.spec = { ...run.spec, requests: run.requests.map(q => q.request) };
      again.push(run);
    });
    pendingRuns = again;
  }
  return results;
}

// The port's preparation of the card states `state`: the page's for CoM2, and for Warlord, which
// the page does not publish, the headless one.
function portPreparation(realm, state) {
  if (VERSION === WARLORD) return R.casterPrepareCards(state.a, state.b, state.globals);
  return realm.engineRoutines(VERSION).prepareCards(state.a, state.b, state.globals);
}

// The fixtures `names` of the realm's corpus, and the bare roster pairs of units `bare`, each card
// mapped, run through the oracle and set beside the port's preparation: { report, skipped,
// pending }.
function compareFixtures(realm, names, bare = []) {
  const jobs = [];
  const skipped = {};
  const pending = [];
  const skip = (why, name) => (skipped[why] = skipped[why] || []).push(name);
  const cases = [...names.map(name => [name, realm.presetToCardState(name, realm.PRESETS[name])]),
    ...bare.map(unit => [`bare ${unit}`, realm.presetToCardState(`bare ${unit}`,
      { version: VERSION, aUnitName: unit, bUnitName: unit })])];
  for (const [name, state] of cases) {
    if (state.globals.version !== VERSION) throw new Error(`${name} is not ${VERSION}`);
    const prepared = portPreparation(realm, state);
    const unsupported = [...new Set([prepared.a, prepared.b].flatMap(p => p.unsupported || []))];
    if (unsupported.length) { pending.push({ name, reasons: unsupported }); continue; }
    const invalid = [prepared.a, prepared.b].flatMap(p => p.invalid || []);
    if (!invalid.length) invalid.push(...prepared.a.context.invalid);
    if (invalid.length) { skip(`invalid matchup: ${invalid.map(x => x.reason || JSON.stringify(x)).join('; ')}`, name); continue; }
    const made = ['a', 'b'].map(side => specOf(state, side));
    const bad = made.find(m => m.skip);
    if (bad) { skip(bad.skip, name); continue; }
    jobs.push({ name, prepared, made: made.map(m => ({ ...m,
      dropped: m.ruledOut.map(r => ({ ...r, why: RULED_OUT })) })) });
  }
  // The creation trials (creationTrials): a city no creation row marks is kept only where the
  // game's creation in it changes nothing but the grant.
  const creations = jobs.flatMap(job => job.made.filter(m => m.implicitCity)
    .map(m => ({ m, runs: creationTrials(m) })));
  const creationOut = runWithDraws(creations.flatMap(c => c.runs));
  for (const { m, runs } of creations) {
    const [withCity, without] = runs.map(run => creationOut.get(run));
    const error = withCity.error || without.error;
    if (error) throw new Error(`a creation trial halts: ${error.split('\n')[0]}`);
    if (!creationChanges(withCity.units[m.slot].base, without.units[m.slot].base).length) continue;
    m.spec = unbuiltSpec(m.spec, m.slot);
    m.trials = raisingTrials(m.spec, m.requests, m.slot);
  }
  // The raising trials (raisingTrials): a stated stage the raising refuses is not run.
  const trials = jobs.flatMap(job => job.made.flatMap(m => m.trials.map(t => ({ m, t }))));
  const trialOut = runWithDraws(trials.map(({ t }) => t));
  const drop = new Map();
  trials.forEach(({ m, t }, i) => {
    const res = trialOut.get(t);
    const why = res.error ? `the raising trial halts: ${res.error.split('\n')[0]}`
      : raisingRefusal(res.units[t.target].calculated);
    if (why) {
      if (!drop.has(m)) drop.set(m, new Set());
      drop.get(m).add(t.at);
      m.dropped.push({ ...m.requests[t.at], why: `the raising skips the unit: ${why}` });
    }
  });
  for (const [m, at] of drop) {
    m.requests = m.requests.filter((_, k) => !at.has(k));
    m.spec = { ...m.spec, requests: m.requests.map(q => q.request) };
  }
  const results = runWithDraws(jobs.flatMap(job => job.made));
  const report = [];
  for (const job of jobs) {
    const sides = {};
    let error = null;
    ['a', 'b'].forEach((side, k) => {
      const m = job.made[k];
      const res = results.get(m);
      if (res.error) { error = `${side}: ${res.error}`; return; }
      const engine = res.units[m.slot];
      const p = job.prepared[side];
      // A unit that takes part in the combat in neither record stands on no square any read
      // takes: the game's starting positions place none, so its square is not compared. Nor is a
      // targeted combat cast on it, or the combat layer such casts write: the oracle names the
      // card's slot as the cast's target, while `ValidCombatSpellTarget` reads the unit on the
      // square, none or another (an ally stated on the same starting square), so the game run's
      // admission is not the click a player could make on the card's unit.
      const out = !p.state.BaseUnits[k].incombat && !engine.base.incombat;
      const outRows = ['BaseUnits.cox', 'BaseUnits.coy', 'BaseUnits.CombatEnchantmentFlags',
        'Units.CombatEnchantmentFlags'];
      sides[side] = [...compareRecord('BaseUnits', p.state.BaseUnits[k], engine.base),
        ...compareRecord('Units', p.state.Units[k], engine.calculated)]
        .filter(row => !out || !outRows.includes(row.what));
      const casts = compareCasts(p.requests, m.requests, res.casts, m.dropped, out ? side : null);
      if (casts.length) sides[`${side} casts`] = casts;
    });
    if (error) { report.push({ name: job.name, error }); continue; }
    report.push({ name: job.name, sides,
      agree: Object.values(sides).every(rows => rows.every(r => r.ok)) });
  }
  return { report, skipped, pending };
}

function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const asJson = args.includes('--json');
  const only = [];
  const bare = [];
  let version = COM2;
  for (let k = 0; k < args.length; k++) {
    if (args[k] === '--version') version = args[++k];
    else if (args[k] === '--bare') bare.push(args[++k]);
    else if (!args[k].startsWith('--')) only.push(args[k]);
  }
  const prepared = prepareRealm(defaultSelectedVersion());
  useRealm(prepared, version);
  const { realm } = prepared;
  const names = bare.length && !only.length ? [] : Object.keys(realm.PRESETS)
    .filter(n => realm.PRESETS[n].version === VERSION && (!only.length || only.includes(n)));
  const t0 = Date.now();
  const { report, skipped, pending } = compareFixtures(realm, names, bare);
  if (asJson) { console.log(JSON.stringify({ report, skipped, pending }, null, 1)); return; }
  const compared = report.filter(r => r.sides);
  const errors = report.filter(r => r.error);
  console.log(`${VERSION} fixtures: ${names.length}, bare pairs ${bare.length}; compared ${compared.length}; agree `
    + `${compared.filter(r => r.agree).length}; disagree ${compared.filter(r => !r.agree).length}; `
    + `oracle errors ${errors.length}; pending ${pending.length}; skipped by the mapping `
    + `${Object.values(skipped).flat().length}; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  for (const r of errors) console.log(`\n${r.name}: ORACLE ERROR ${r.error}`);
  for (const r of compared) {
    if (r.agree && !all) continue;
    console.log(`\n${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}`);
    for (const [side, rows] of Object.entries(r.sides)) {
      const shown = all ? rows : rows.filter(x => !x.ok);
      if (shown.length) {
        console.log(`  ${side}: ` + shown.map(x => `${x.what} port ${x.port} engine ${x.engine}`
          + (x.ok ? '' : ' <<')).join('; '));
      }
    }
  }
  if (pending.length) {
    console.log('\npending, by unsupported input:');
    const census = {};
    for (const p of pending) for (const why of p.reasons) census[why] = (census[why] || 0) + 1;
    for (const [why, n] of Object.entries(census).sort((x, y) => y[1] - x[1])) console.log(`  ${n}  ${why}`);
  }
  if (Object.keys(skipped).length) {
    console.log('\nskipped by the mapping, by first unmapped feature:');
    for (const [why, list] of Object.entries(skipped).sort((x, y) => y[1].length - x[1].length)) {
      console.log(`  ${list.length}  ${why}`);
    }
  }
}

module.exports = { useRealm, compareFixtures, WARLORD_PORTED_SCRIPTS, battlefieldSquares,
  uphillBattleSkip };

if (require.main === module) main();
