// INSTRUMENT: DOS battle records (MoM 1.31, MoM CP 1.60, CoM 1), the engine port's beside WIZARDS.EXE's own routines (tools/oracle.py). Read by whoever checks a DOS build's port against its binary.
'use strict';

// For every fixture of the build --version names, map each card onto that build's engine state,
// run its WIZARDS.EXE's own Load_Battle_Unit / Calc_Battlefield_Bonuses / BU_Construct /
// BU_Apply_Battlefield_Effects over it (tools/oracle.py, which states the builds it runs), and set
// each battle record beside the one the engine port's preparation (`prepareCards`,
// `portPrepareCards`, `Calculator/dos_prepare.js`) leaves, the record the click is made with,
// field by field. It reports; it asserts nothing.
//
// The mapping below is this instrument's own reading of the card, not the port's translation: it
// is built from the reconstruction's field constants (`Reference docs/DOS reconstructed/unitcalc.c`
// `USA_*`, `UM_*`, `ATT_*`) and the build's SPELLDAT.LBX records and shipped unit-type rows, read
// by the oracle's own readers (`buildFacts`). Hero starting bytes are mapped independently from
// MAGIC.EXE's immutable table by the Python oracle, not the calculator schema, so a disagreement
// can come from the port, from the fixture, or from this mapping. Read each one before believing
// it. The binding it takes from the calculator is the request order (`DOS_REQUEST_ORDER`,
// `Calculator/dos_translate.js`), an assumed cast order the project CLAUDE.md makes a ruling, whose
// single home that is; a build that declares none there has its cards with requests skipped. A
// card using anything the mapping does not state is skipped, and the skip reason is printed. A
// fixture the port does not prepare (its translation is unsupported) is listed as pending with the
// port's reasons, and one whose unit the port states an invalid matchup is skipped with it; `--oracle-only` still runs the oracle over the fixtures this mapping covers.
//
// Each marked spell is a request the oracle casts through the game's own admission and store
// (tools/oracle.py, *Cast requests*): an overland cast before the combat loads, or a
// combat cast after the preparation passes, as the spell's SPELLDAT record decides. Beside the
// records, each request's admission is compared: whether the port's screens refused it and the
// engine's did.
//
// Conventions the mapping adopts (each is a choice, not a derivation):
//   - the conventions are MoM 1.31's, stated on the build's own binaries;
//   - card a's unit is player 0's and card b's player 1's; card b's side is the strategic
//     defender (the project CLAUDE.md's Ruling), save where CoM 1's Overland defender control
//     states card a's, so `combat.attacker` is player 0 and `combat.defender` player 1, and the
//     preparation passes before the click are the build's for that case (`PASSES`), with
//     player 0 as `g_BD8C`;
//   - a custom card is one shipped unit-type row (`CUSTOM_ROWS`, one per side and per Fantastic
//     control) replaced by the card's numbers; `toHitMod` is the row's To_Hit. The row
//     answers the engine's tests of the type byte as a unit of that kind does (the project
//     CLAUDE.md's Ruling on a custom card's unit-type row): a non-Fantastic card sits below Magic
//     Spirit's row, which `Calc_Unit_Level` compares it with (131:0x97654, 0x977EF), and
//     a Fantastic one at or above it. No row is Floating Island's (190, the loader's and the
//     per-side status pass's test, 131:0x75DF8, 0x75FB4, 0x9E9FA), one of
//     `Battle_Unit_Is_Summoned_Creature`'s (131:0x9F0B6..0x9F122), a ship or a hero. The
//     non-Fantastic rows are two Settlers rows, which no 1.31 roster card is. Every row at or
//     above Magic Spirit's is a roster unit's, so a custom card whose row is the other side's
//     roster card's type takes the other side's row of its kind. A CoM 1 card naming a special
//     unit replaces that unit type's row instead;
//   - a custom row's bytes the card does not state are 0 (the oracle zeroes a replaced row),
//     save Move_Halves, which is `CUSTOM_MOVE_HALVES`. On the paths the oracles emulate, an
//     unstated byte is read only by the loader's row copy (`Load_Battle_Unit`, 131:0x8EAC1..
//     0x8EAEA), whose copies of them only the battle-record copy helper (0x3187) reads, and by
//     the water-entry pass (0x9E979, F424), which excludes a unit with zero Transport and
//     neither Flying nor Swimming, and three routines: `Unit_Moves2` and `Battle_Unit_Moves2` read Move_Halves and Transport
//     (131:0x985B2, 0x9864B; 0x9F2B8, 0x9F2EA), and the upkeep routine the upkeep byte +0x0C
//     (0x96264) into the record's upkeep, which only that helper reads. `BU_Construct` stores
//     `Unit_Moves2`'s return in movement_points (0x8F2B2), which the click handler tests `> 0`
//     (0x6D299; the project CLAUDE.md's Ruling that the attacker has movement left), so a
//     positive Move_Halves is the one non-zero statement the click needs;
//   - a custom card's Caster (CoM 1's; the MoM builds have none) is `USA_CASTER_20` (0x2000),
//     the calculator's translation convention: the card has one control where the engine has two
//     bits (`COM1_CONTROLS`, `Calculator/control_tables.js`);
//   - a custom row with a ranged attack (`Battle_Unit_Has_Ranged_Attack`'s test, a ranged_type
//     above 0 and below Thrown, `combat.c`:2802-2807) carries 4 ammunition, and every other custom
//     row none (the project CLAUDE.md's Ruling on a custom card's ammunition, which in the MoM
//     builds, whose custom rows carry no Caster flag, is every such row, as it is in CoM 1); a roster
//     row keeps its own;
//   - a roster card is its own unexpanded row (`templateId` is the type index);
//   - the card's Level is the unit's base experience: its XP is the least of that level's band,
//     `TBL_Experience[level]` (F486, *Data*; CP 1.60's nine words there are 1.31's), and the oracle stores `Calc_Unit_Level`'s return in
//     `Level` (the project CLAUDE.md's Ruling on the stored level). The owning wizard's Crusade
//     and Warlord retort marks are the owner's `Globals[0x11]` and `warlord` byte;
//   - a unit whose type is at or above Magic Spirit's row (`magicSpiritRow`) starts at
//     Level 0 and XP 0 with weapon 0, whatever the card's Level and Weapon: what the game's
//     `Create_Unit` gives every unit of such a type (`Reference docs/DOS reconstructed/unitcalc.c`,
//     131:0x97C9A, 0x97CAC, 0x97CFC; weapon quality only on its city path, 0x97DEA), the
//     calculator's translation convention (`Calculator/dos_translate.js`); a row the game also
//     makes from a normal unit in place (`UT_IN_PLACE_FANTASTIC_ROWS`, the realm's binding of
//     `Calculator/dos_records.js`'s list) keeps the card's weapon, as the conversion leaves it;
//   - a CoM 1 card's Armor Orihalcon is `UE_ORIHALCON` (`_UNITS` enchantments 0x08000000), which
//     `Create_Unit` sets beside a weapon quality from `City_Best_Weapon`'s high byte
//     (com1:0x97DEE..0x97DF2, F290): stated only where the unit, as this mapping states it, has
//     a weapon quality and is no hero (the project CLAUDE.md's Ruling on the Orihalcon mark);
//   - staged admission (the project CLAUDE.md's Rulings: marked effects are admitted in stages; a
//     card that states an already-converted unit). Each card's overland requests (by SPELLDAT's
//     eligibility, as the oracle tells overland from combat) that are no conversion run once, and
//     once more after each of its conversions, in the declared conversion order
//     (`DOS_REQUEST_ORDER`): its in-place conversion, its Chaos Channels outcomes, its Undead
//     marker, its Black Channels; in CoM 1 its Animated earlier, the oracle's stated conversion of
//     that name, and Blood Lust. They run once more after a conversion that is refused too, which
//     stores nothing, so that run refuses what the one before it refused. A roster card of an
//     in-place row was converted from High Men Spearmen (`SPEARMEN_ROW`) at the card's Level and
//     Weapon: the oracle starts from that unit, and its stated in-place conversion and stated
//     Undead marker are the oracle's (tools/oracle.py, *Cast requests*), at their places in
//     the stages. A request whose admission before an implicit conversion would make that
//     conversion's admission fail is held back to the stage after it, by the conversion's own
//     test (tools/oracle.py, *Cast requests*, the hold-back). The combat requests follow every
//     card's stages. A combat-summoned card (CoM 1's Combat Summoned; in MoM 1.31 and CP 1.60 a
//     roster card of a type that exists only as a combat summon, `combatSummonRows`) has no
//     overland stages: its overland requests and conversions are the oracle's "after_summon"
//     requests of the combat stage, after CoM 1's returns and before the combat requests, and its
//     Undead marker is stated alone (the project CLAUDE.md's Ruling on Combat Summoned;
//     tools/oracle.py, *CoM 1's returns*). Such a card is the oracle's combat summon
//     (tools/oracle.py, step 4a), with no Demon draw in MoM 1.31 and CP 1.60;
//   - a cast by player 1 runs through the human player's screens with the two players
//     relabelled (tools/oracle.py, *Cast requests*, `Casts.relabel`);
//   - a marked unit enchantment, Haste, Chaos Channels outcome, Prayer, High Prayer, Metal Fires,
//     Blur or Mass Invisibility is cast by the marked unit's own player, and a marked curse or Black Prayer by the
//     other player; a unit spell targets the marked unit;
//   - a marked Webbed is a Web cast by the other player, whose web the oracle then states
//     destroyed in an earlier round (tools/oracle.py, *Cast requests*);
//   - a marked True Light, Darkness or Warp Reality global is cast by player 0 (the project
//     CLAUDE.md's Ruling on the globals frame's combat enchantments);
//   - the Eternal Night global is player 0's `Globals[0]`, as the Chaos Surge global is player 0's
//     `Globals[0x0A]`; in CoM 1 (the project CLAUDE.md's Rulings, as F818 proposes them) a card's
//     Eternal Night is its owner's `Globals[0]`, the globals' count of other holders players 2
//     upward's, and the Chaos Surge count players 0 upward's, the state holding as many players
//     as the highest of them needs;
//   - CoM 1's combat-start classifier (0x9E8C0), which the protocol does not run, stores Cloud of
//     Shadow's combat enchantments, slots 0x1B, 0x07 and 0x11 at 2 (com1:0x9E901..0x9E90B):
//     the mapping states them; its Spell Wards are city enchantment bytes 0x09..0x0D, in race
//     order from Nature (com1:0x90A70); its Bad Moon and Conjunction of Nature are the events
//     record's words; its Tactician and Guardian retorts the owner's player bytes;
//   - a CoM 1 card marking Combat Summoned is the oracle's combat summon (tools/oracle.py, step
//     4a) of the card's own row, an in-place row's with no conversion stated, at Level 0, XP 0
//     and weapon 0, `Create_Unit`'s stores for the class-0 case's
//     no-city unit (com1:0x97CF5, 0x97CFA, 0x97D1B; F449.5c), and its Demon draw is face 2
//     where Demon: Caster type is marked and face 1 otherwise; Demon: Caster type without Combat
//     Summoned states nothing. A MoM 1.31 or CP 1.60 roster card of a combat-summon type
//     (`combatSummonRows`) is the oracle's combat summon of its row likewise, with no draw
//     (131:0x97C9A, 0x97CAC, 0x97CFC);
//   - a marked Terror is a cast by the other player whose preparation-pass mark the oracle then
//     states (tools/oracle.py, `terror_mark`);
//   - where both cards mark one spell, card a's request comes first;
//   - either roster's Sailing bit states an Ocean square (word 0, F443 terrain evidence)
//     with no stated city; Sailing with a city is an approved deviation and is skipped.
//     Otherwise square word 1 selects no terrain predicate;
//   - the square holds a city exactly when fixed settings state one (the project CLAUDE.md's Ruling
//     on the combat square: city walls other than None or a city enchantment; `cityOnSquare`), and then the battlefield's `city_enchantments[]` are stated:
//     Cloud of Shadow's byte 0x06, Heavenly Light's 0x15 and CP 1.60's Flying Fortress 0x08, 1
//     when marked, which the builder copies from the city record (F425). Of these the stat
//     protocol reads only Cloud of Shadow's and Heavenly Light's, the only battlefield words it
//     reads (`Calc_Battlefield_Bonuses`, 131:0x9A8B3, 0x9A8C8), and it takes structure
//     6 on Ocean and 0 otherwise (0x9E8C0, F443). The walls, Wall of Fire, Wall of Darkness and the
//     cards' squares are stated by `tools/attack_compare.js` for the attack.
//   - Received Holy Bonus and Received Resistance to All state
//     original-side off-card maxima after every native clear, before its provider scan and Holy
//     Bonus fold (CLAUDE.md, Rulings). The packet supplies those integers without another
//     combat participant.
//   - an ally control states a unit of the card's player, after the two cards' units, card a's
//     first: a High Men Spearmen unit (`ALLY_ROW`, a shipped row no custom card replaces, with no
//     ability a combat-start pass reads) at level 0, undamaged, carrying the effect in its
//     persistent enchantments (`ALLIES`). The game's water test (0x9E979) reads it as one of its
//     side's units. The attack instrument places a fourth unit past the Haste gate's stale slot
//     (tools/attack_oracle.py).
//
// Where the game's combat-entry end test (0x7B750) ends the combat with both cards' units in one
// battle, as when the water-entry pass excludes a unit that cannot enter an Ocean square, the
// game runs no combat request, while the port prepares each card alone and runs them (the project
// CLAUDE.md: each unit is prepared independently of its opponent). Such a fixture with a combat
// request has its records not compared: it is reported as ended at combat entry, with the end test's return, and the
// attack instrument checks the matchup's refusal.
//
// Usage: node tools/oracle_compare.js --version mom_1.31|mom_cp_1.60.00|com_6.08 [fixtureName ...] [--all]
//          [--json] [--oracle-only]
//   default prints disagreements and a skip census; --all prints every compared fixture.
// Requires python with unicorn on PATH (see tools/oracle.py).

const { execFileSync } = require('child_process');
const path = require('path');
const { prepareRealm } = require('./preset_evaluation');
const { bindings } = require('./calculator_sources');

// The custom rows (see the header), by build: two Settlers rows below Magic Spirit's row (CoM 1:
// below its bound 0x97, where row 87 is Gladiators and row 53 Settlers); at or above it, Skeletons
// and Ghouls (CoM 1: Night Stalker and Ghouls, since its healing target screen tests Skeletons'
// row, com1:0x86376..0x86399).
const CUSTOM_ROWS_131 = { a: { normal: 44, fantastic: 165 }, b: { normal: 87, fantastic: 166 } };
const CUSTOM_ROWS_BY_VERSION = { 'mom_1.31': CUSTOM_ROWS_131, 'mom_cp_1.60.00': CUSTOM_ROWS_131,
  'com_6.08': { a: { normal: 44, fantastic: 167 }, b: { normal: 53, fantastic: 166 } } };
let CUSTOM_ROWS = null;
// High Men Spearmen's row, the unit an in-place row's card was converted from (see the header).
const SPEARMEN_ROW = 0x68;
const OWNER = { a: 0, b: 1 };
const UNIT = { a: 0, b: 1 };   // each card's index in the spec's units

const RACES = {
  Barbarian: 0, Beastmen: 1, 'Dark Elf': 2, Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6,
  'High Elf': 7, 'High Men': 8, Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13,
  Generic: 14, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20,
  // `unitcalc.c`:157, 163: RACE_FIRST_FANTASTIC (0x0F) and rt_Fantastic_No_Realm (0x15).
  Arcane: 15, 'Fantastic, no realm': 21,
};
const RANGED_TYPES = { none: 0xFF, boulder: 10, missile: 20, magic_c: 31, magic_s: 32,
  magic_n: 37, thrown: 100, fire: 101, lightning: 102, gaze_stoning: 103, gaze_multiple: 104,
  gaze_death: 105 };
const LEVELS = { normal: 0, regular: 1, veteran: 2, elite: 3 };
const HERO_LEVELS = { hero: 0, myrmidon: 1, captain: 2, commander: 3, champion: 4,
  lord: 5, grand_lord: 6, super_hero: 7, demigod: 8 };
const WEAPONS = { normal: 0, magic: 1, mithril: 2, adamantium: 3 };
// CoM 1's Orihalcon bit of the `_UNITS` enchantments (see the header).
const UE_ORIHALCON = 0x08000000;
// The preparation passes before the first input in the header's case, by build
// (F399.combat-start.evidence.md): 1.31 runs two (`0x6B389`, `0x6B3E3`); CP 1.60 runs one in
// every case (*CP 1.60*, `0x6B3E3..0x6B3E7`), and so does CoM 1 (*CoM 1*).
const PASSES = { 'mom_1.31': 2, 'mom_cp_1.60.00': 1, 'com_6.08': 1 };

// Innate (template) abilities: [row field, bit].
const INNATE = {
  fireImmunity: ['Attribs_1', 0x0001], stoningImmunity: ['Attribs_1', 0x0002],
  missileImmunity: ['Attribs_1', 0x0004], illusionImmunity: ['Attribs_1', 0x0008],
  magicImmunity: ['Attribs_1', 0x0020],
  deathImmunity: ['Attribs_1', 0x0040], poisonImmunity: ['Attribs_1', 0x0080],
  weaponImmunity: ['Attribs_1', 0x0100], lucky: ['Attribs_1', 0x0400],
  immolation: ['Attribs_2', 0x08], fear: ['Attribs_2', 0x20],
  invisibility: ['Abilities', 0x0040], nonCorporeal: ['Abilities', 0x0800],
  createUndead: ['Abilities', 0x0080], largeShield: ['Abilities', 0x0002],
  longRange: ['Abilities', 0x0100], negateFirstStrike: ['Abilities', 0x8000],
  armorPiercing: ['attack_attributes', 0x0001], firstStrike: ['attack_attributes', 0x0002],
  destruction: ['attack_attributes', 0x0020],
  illusion: ['attack_attributes', 0x0040], dispelEvil: ['attack_attributes', 0x0800],
  exorcise: ['attack_attributes', 0x0800], // CoM 1's name of ATT_DISPEL_EVIL
  caster: ['Attribs_1', 0x2000],           // USA_CASTER_20 (see the header)
  doom: ['attack_attributes', 0x0010],     // combat.c ATT_DOOM_DAMAGE
  flying: ['Move_Flags', 0x0008],          // combat.c MV_FLYING
  teleporting: ['Move_Flags', 0x0010],     // combat.c MV_TELEPORT
  merging: ['Move_Flags', 0x0080],         // combat.c MV_MERGING
};
const DOS_SPECIAL = {
  poison: ['attack_attributes', 0x0004], lifeSteal: ['attack_attributes', 0x0008],
  stoningTouch: ['attack_attributes', 0x0080], deathTouch: ['attack_attributes', 0x0200],
  resistanceToAll: ['Attribs_2', 0x40], holyBonus: ['Attribs_2', 0x80],
};
const POSITIVE_ONLY = new Set(['poison', 'holyBonus', 'resistanceToAll']);
const RAT_THROWN = 100;                    // combat.c RAT_THROWN
const CUSTOM_AMMO = 4;                    // project CLAUDE.md, *Rulings*
const CUSTOM_MOVE_HALVES = 1;             // project CLAUDE.md, *Rulings*
// The battlefield's city_enchantments[] bytes the globals' city enchantments state (see the header).
const CITY_ENCHANTMENTS = { cloudOfShadow: '0x06', flyingFortress: '0x08', heavenlyLight: '0x15',
  spellWardNature: '0x09', spellWardSorcery: '0x0A', spellWardChaos: '0x0B', spellWardLife: '0x0C',
  spellWardDeath: '0x0D' };
// CoM 1's Cloud of Shadow's combat enchantments (see the header).
const COM1_CLOUD_OF_SHADOW_SLOTS = { '0x1B': 2, '0x07': 2, '0x11': 2 };
// Requests: the SPELLDAT.LBX record cast (by its name there, 1.31's spelling), whether it
// addresses the marked unit's own side or the enemy's, and the Random(3) face it is answered with
// where the effect is drawn: Warp Creature's writer stores Warped Attack, Defense, Resistance on
// 1, 2, 3 (`combat.c` Warp_Creature_Writer, 131:0xAE03C..0xAE04B), and Chaos Channels takes
// `Random(3) - 1` as Wings, Breath, Armor (`unitcalc.c`:133-136, Apply_Chaos_Channels).
const OWN = 'own';
const ENEMY = 'enemy';
const SPELLS = {
  immolation: ['Immolation', OWN], guardianWind: ['Guardian Wind', OWN],
  fear: ['Cloak of Fear', OWN], blackChannels: ['Black Channels', OWN],
  wraithForm: ['Wraith Form', OWN], resistElements: ['Resist Elements', OWN],
  elementalArmor: ['Elemental Armor', OWN], stoneSkin: ['Stone Skin', OWN],
  ironSkin: ['Iron Skin', OWN], invisibility: ['Invisiblity', OWN], flying: ['Flight', OWN],
  waterWalking: ['Water Walking', OWN],
  resistMagic: ['Resist Magic', OWN], magicImmunity: ['Magic Immunity', OWN],
  flameBlade: ['Flame Blade', OWN], eldritchWeapon: ['Eldritch Weapon', OWN],
  trueSight: ['True Sight', OWN], holyWeapon: ['Holy Weapon', OWN], bless: ['Bless', OWN],
  lionheart: ['Lionheart', OWN], heroism: ['Heroism', OWN], giantStrength: ['Giant Strength', OWN],
  holyArmor: ['Holy Armor', OWN], righteousness: ['Righteousness', OWN],
  invulnerability: ['Invulnerability', OWN], berserk: ['Berserk', OWN], haste: ['Haste', OWN],
  vertigo: ['Vertigo', ENEMY], mindStorm: ['Mind Storm', ENEMY], shatter: ['Shatter', ENEMY],
  weakness: ['Weakness', ENEMY], blackSleep: ['Black Sleep', ENEMY],
  warpAttack: ['Warp Creature', ENEMY, 1], warpDefense: ['Warp Creature', ENEMY, 2],
  warpResist: ['Warp Creature', ENEMY, 3],
  webbed: ['Web', ENEMY],
  ccFlight: ['Chaos Channels', OWN, 1], ccFireBreath: ['Chaos Channels', OWN, 2],
  ccDefense: ['Chaos Channels', OWN, 3],
  metalFires: ['Metal Fires', OWN], prayer: ['Prayer', OWN], highPrayer: ['High Prayer', OWN],
  blur: ['Blur', OWN], massInvisibility: ['Mass Invisibility', OWN],
  windWalking: ['Wind Walking', OWN],
  blackPrayer: ['Black Prayer', ENEMY],
};
// A build's own requests, and its spelling of a record whose 1.31 name it does not carry, by its
// SPELLDAT.LBX: CoM 1's unit enchantments 1.31 does not offer, and its "Invisibility".
const BUILD_SPELLS = {
  'com_6.08': {
    invisibility: ['Invisibility', OWN], endurance: ['Endurance', OWN],
    bloodLust: ['Blood Lust', OWN], landLinking: ['Land Linking', OWN],
    focusMagic: ['Focus Magic', OWN], spellLock: ['Spell Lock', OWN],
    blazingMarch: ['Blazing March', OWN], supremeLight: ['Supreme Light', OWN],
    terror: ['Terror', ENEMY],
    mysticSurge: ['Mystic Surge', OWN], exaltation: ['Exaltation', OWN],
    raiseDead: ['Raise Dead', OWN], animated: ['Animate Dead', OWN],
  },
};
// The requests whose preparation-pass mark the oracle states (the oracle's "terror_mark").
const TERROR_MARK = new Set(['terror']);
// The request `k`'s entry for the build --version names (SPELLS, BUILD_SPELLS), or undefined.
function spellOf(k) {
  const own = BUILD_SPELLS[realmRef.version];
  return own && Object.hasOwn(own, k) ? own[k] : SPELLS[k];
}
// The requests whose web was destroyed in an earlier round (the oracle's "destroyed_web").
const DESTROYED_WEB = new Set(['webbed']);
// The globals cast as combat enchantments, by player 0.
const GLOBAL_SPELLS = { trueLight: 'True Light', darkness: 'Darkness', warpReality: 'Warp Reality' };
const GLOBAL_CASTER = 0;
const MUTATIONS = { undead: 0x20 };
const PLAYER_GLOBALS = { holyArms: 19, charmOfLife: 21, crusade: 0x11, survivalInstinct: 0x17 };
// The owning wizard's retorts: the player record byte each states.
const PLAYER_RETORTS = { warlordRetort: 'warlord', tactician: 'tactician', guardian: 'guardian' };
// The cross-side controls a card's owning wizard holds, each its player's `Globals[]` index.
const PER_SIDE_GLOBALS = { eternalNight: 0 };
// The ally controls: the persistent enchantment bit the ally unit carries (see the header), Wind
// Walking's 0x00010000 (`combat.c`'s UNITS_ENCH_UNKNOWN_00010000, 131:0x9E9CD), on a unit of
// `ALLY_ROW`.
const ALLIES = { allyWindWalking: 0x00010000 };
const ALLY_ROW = SPEARMEN_ROW;
const IGNORED = new Set(['marionettePrimary']);
// CoM 1's combat summon (tools/oracle.py, step 4a): its two controls, and the faces of the
// loader's Demon `Random(4)` (com1:0x75D27): 1 gives the grant, and 2 stands for the faces that
// withhold it, whose writes are the same (F837.com1-demon-draw.evidence.md).
const SUMMON_KEYS = new Set(['combatSummoned', 'demonNoGrant']);
// CoM 1's Animated earlier control: a conversion the card states its unit had, the oracle's
// stated "animated_earlier" (tools/oracle.py), not a cast.
const ANIMATED_EARLIER = 'animatedEarlier';
const DEMON_GRANT_FACE = 1;
const DEMON_LOST_FACE = 2;
const NODES = { none: -1, sorcery: 0, nature: 1, chaos: 2 };

// The BATTLE_UNIT fields compared: the stat and attack fields the stat routines write, and their
// accumulators. Movement, upkeep, positions and the display fields are not compared.
const COMPARED = ['melee', 'ranged', 'ranged_type', 'ammo', 'tohit', 'defense', 'resist', 'race',
  'Cur_Figures', 'hits', 'Max_Figures', 'Spec_Att_Attrib', 'Move_Flags', 'Attribs_1', 'Attribs_2',
  'Abilities', 'attack_attributes', 'Combat_Effects', 'melee_tohit', 'ranged_tohit', 'toblock',
  'Weapon_Plus1', 'melee_attack_attributes', 'ranged_attack_attributes', 'item_enchantments',
  'Extra_Hits', 'controller_idx', 'damage', 'front_figure_damage', 'enchantments', 'mana_max',
  'Poison_Strength', 'Gold_Melee', 'Gold_Ranged', 'Gold_Defense', 'Gold_Resist', 'Gold_Hits',
  'Grey_Melee', 'Grey_Ranged', 'Grey_Defense', 'Grey_Resist'];

function int(v, what) {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`${what} is ${JSON.stringify(v)}`);
  return n;
}

let realmRef = null;
// The prepared realm, the build `version` names, the three card-state readers the mapping needs
// beside its bindings, and the request order (the mapping does not take translated engine state).
function useRealm({ realm, context }, version) {
  if (!realm.VERSION_DATA[version]) throw new Error(`--version ${version} is no calculator version`);
  if (!PASSES[version]) throw new Error(`--version ${version}: no preparation passes stated`);
  if (!CUSTOM_ROWS_BY_VERSION[version]) throw new Error(`--version ${version}: no custom rows stated`);
  CUSTOM_ROWS = CUSTOM_ROWS_BY_VERSION[version];
  // `TBL_Experience[0..8]`, DS 0x1D74, by version: its one code home, `DOS_TBL_EXPERIENCE`
  // (`Calculator/dos_records.js`; F486.calc-unit-level.evidence.md, *Data*; F449.5c).
  realmRef = { ...realm, version, ...bindings(context, ['abilityUiDefs', 'cardStateAbilityUiKey',
    'versionGatedClearedValue', 'DOS_REQUEST_ORDER', 'MV_SAILING',
    'dosPreparedRequestOutcomes', 'UT_IN_PLACE_FANTASTIC_ROWS', 'SPELL_MAGIC_SPIRIT',
    'DOS_TBL_EXPERIENCE']) };
  if (!realmRef.DOS_TBL_EXPERIENCE[version]) {
    throw new Error(`--version ${version}: no TBL_Experience stated`);
  }
}

// The --version option of `args`, which every tool sharing this mapping requires.
function versionOption(args) {
  const i = args.indexOf('--version');
  if (i === -1 || !args[i + 1]) throw new Error('--version is required: mom_1.31, mom_cp_1.60.00 or com_6.08');
  return args[i + 1];
}

// Magic Spirit's unit-type row: SPELLDAT record 201's word +0x20, the bound `Calc_Unit_Level`'s
// type gate reads (131:0x97654; F505, answer 3), as the build's SPELLDAT.LBX states it. CoM 1's
// gate compares with the immediate 0x97 instead (com1:0x97656; F449.5c).
function magicSpiritRow() {
  if (realmRef.version === 'com_6.08') return 0x97;
  return int(buildFacts().spells[realmRef.SPELL_MAGIC_SPIRIT].word20,
    "Magic Spirit's SPELLDAT word +0x20");
}

// The unit types that exist only as combat summons in MoM 1.31 and CP 1.60 (the project
// CLAUDE.md's Ruling on combat summons, as SUM proposes it;
// `Reference docs/DOS reconstructed/SUM.mom-combat-summons.evidence.md`): the unit type, word
// +0x20, of each SPELLDAT summon record (class 0) the overland book does not hold, as the build's
// SPELLDAT.LBX states them, and the Demon the Demon Lord's summon creates (`DEMON_ROW`).
const SUMMON_CLASS = 0;
// The type the Demon Lord's summon passes `Create_Unit` (131:0x87C88, 160:=).
const DEMON_ROW = 0xA9;
function combatSummonRows() {
  return new Set([...buildFacts().spells.filter(s => s.class === SUMMON_CLASS && !s.overland)
    .map(s => s.word20), DEMON_ROW]);
}

// The card's ability controls that are on, by source, as calc keys.
function markedKeys(card, source) {
  const out = [];
  for (const def of realmRef.abilityUiDefs()) {
    if (def.source !== source) continue;
    const uiKey = realmRef.cardStateAbilityUiKey(def);
    const value = card.abilities[uiKey];
    if (value === undefined || value === realmRef.versionGatedClearedValue(def, realmRef.version)) {
      continue;
    }
    out.push(def.calcKey || def.key);
  }
  return out;
}

// Whether a control states a city on the combat square (see the header).
function waterOnSquare(state) {
  return ['a', 'b'].some(side => {
    const type = state[side].identity.templateId;
    return type !== null && type !== undefined
      && !!(buildFacts().unitTypes[type].Move_Flags & realmRef.MV_SAILING);
  });
}

function cityOnSquare(state) {
  const g = state.globals;
  // Independent input mapping for the native oracle, deliberately separate from the port.
  return (g.cityWalls || 'none') !== 'none' || !!(g.wallOfFire || g.wallOfDarkness
    || Object.keys(CITY_ENCHANTMENTS).some(key => g[key]))
    || (g.spellWard || 'none') !== 'none';
}

// Returns { spec } or { skip: reason }.
function specFor(state) {
  const g = state.globals;
  const water = waterOnSquare(state);
  const skip = (why) => ({ skip: why });
  if (water && cityOnSquare(state)) return skip('approved deviation: Sailing with a stated city');
  const spec = { combat: { attacker: 0, defender: 1,
    structure: water ? 6 : 0, square: water ? 0 : 1,
    node_type: -1, combat_enchantments: {}, passes: PASSES[realmRef.version],
    received_bonuses: [] },
    players: [{ globals: {}, warlord: 0 }, { globals: {}, warlord: 0 }], units: [] };
  if (g.nodeAura && g.nodeAura !== 'none') {
    if (!(g.nodeAura in NODES)) return skip(`nodeAura ${g.nodeAura}`);
    spec.combat.node_type = NODES[g.nodeAura];
  }
  if (g.chaosSurgeHeld) spec.players[0].globals[10] = 1;   // player 0 holds Chaos Surge
  // player 0 holds Eternal Night (`combat.c`'s PLAYER_GLOBAL_ETERNAL_NIGHT)
  if (g.eternalNightHeld) spec.players[0].globals[0] = 1;
  const com1 = realmRef.version === 'com_6.08';
  const player = p => {
    while (spec.players.length <= p) spec.players.push({ globals: {} });
    return spec.players[p];
  };
  if (com1) {
    for (let p = 0; p < int(g.chaosSurge || 0, 'chaosSurge'); p++) player(p).globals[10] = 1;
    for (let k = 0; k < int(g.eternalNightOthers || 0, 'eternalNightOthers'); k++) {
      player(2 + k).globals[0] = 1;
    }
    for (const side of ['a', 'b']) {
      for (const [k, index] of Object.entries(PER_SIDE_GLOBALS)) {
        if (g.perSide[side][k]) player(OWNER[side]).globals[index] = 1;
      }
    }
    const events = {};
    if (g.badMoon) events.bad_moon = 1;
    if (g.natureConjunction) events.nature_conjunction = 1;
    if (Object.keys(events).length) spec.events = events;
    if (g.strategicDefender === 'a') {
      spec.combat.attacker = 1;
      spec.combat.defender = 0;
    }
  } else if (int(g.chaosSurge || 0, 'chaosSurge') || g.badMoon || g.natureConjunction
      || int(g.eternalNightOthers || 0, 'eternalNightOthers')) {
    return skip('a CoM 1 global on another build');
  }
  if (cityOnSquare(state)) {
    spec.combat.city = 1;
    const enchantments = {};
    for (const [k, byte] of Object.entries(CITY_ENCHANTMENTS)) if (g[k]) enchantments[byte] = 1;
    spec.combat.city_enchantments = enchantments;
    if (com1 && g.cloudOfShadow) Object.assign(spec.combat.combat_enchantments, COM1_CLOUD_OF_SHADOW_SLOTS);
  }
  for (const side of ['a', 'b']) {
    if (g.perSide[side].eyeOfHeaven) return skip(`${side}: eyeOfHeaven`);
  }
  for (const k of ['hurricane', 'poxHost', 'chaosConjunction']) if (g[k]) return skip(`global ${k}`);
  if (int(g.blazingEyes || 0, 'blazingEyes')) return skip('global blazingEyes');

  const marks = { a: [], b: [] };
  const staged = {};
  const allies = [];
  for (const side of ['a', 'b']) {
    const c = state[side];
    const id = c.identity;
    if (id.isHero && (!Number.isInteger(id.heroTypeId) || id.heroTypeId !== id.templateId)) {
      return skip(`${side}: no predefined native hero type`);
    }
    if (c.armor !== 'normal' && !(com1 && c.armor === 'orihalcon')) {
      return skip(`${side}: armor ${c.armor}`);
    }
    if (!(c.level in LEVELS)) return skip(`${side}: level ${c.level}`);
    const experience = realmRef.DOS_TBL_EXPERIENCE[realmRef.version];
    const unit = { owner: OWNER[side], level: LEVELS[c.level],
      xp: experience[LEVELS[c.level]], weapon: WEAPONS[c.weapon],
      mutations: 0, enchantments: 0, damage: int(c.dmg, 'dmg'),
      battle: { enchantments: 0, combat_effects: 0 } };
    if (id.isHero) {
      unit.level = HERO_LEVELS[c.hero.rank];
      unit.xp = experience[unit.level];
      unit.hero = { extraTalents: { ...c.hero.extraTalents } };
    }
    if (unit.level === undefined || unit.weapon === undefined) {
      return skip(`${side}: level ${c.level} / weapon ${c.weapon}`);
    }
    const innate = markedKeys(c, 'ability');
    const received = { owner: OWNER[side],
      holy_bonus: int(c.abilities.enchantment_holyBonus, `${side}:Received holy bonus`),
      resistance_to_all: int(c.abilities.enchantment_resistanceToAll, `${side}:Received res. to all`) };
    spec.combat.received_bonuses.push(received);
    const enchantments = markedKeys(c, 'enchantment');
    const marked = enchantments.filter(k => !IGNORED.has(k)
      && k !== 'holyBonus' && k !== 'resistanceToAll'
      && !(com1 && k in PER_SIDE_GLOBALS) && !(com1 && SUMMON_KEYS.has(k))
      && !(com1 && k === ANIMATED_EARLIER));
    // CoM 1's Combat Summoned is the oracle's combat summon, its Demon draw the stated face (see
    // the header).
    const summoned = com1 && enchantments.includes('combatSummoned');
    if (summoned && id.isHero) return skip(`${side}: a combat-summoned hero`);
    // In MoM 1.31 and CP 1.60 a roster card of a type that exists only as a combat summon
    // (`combatSummonRows`) is a unit summoned during the combat, the oracle's combat summon too,
    // whose loader draws nothing (see the header).
    const combatOnly = !com1 && !id.isHero && id.templateId !== null && id.templateId !== undefined
      && combatSummonRows().has(int(id.templateId, 'templateId'));
    // Undead is a mutation of the permanent record (UM_UNDEAD), on a roster card as on a custom one,
    // which the marker's stage states (see the header).
    staged[side] = { undead: innate.some(k => k in MUTATIONS), summoned: summoned || combatOnly };
    // The Ruling that refuses a combat-summoned unit's Undead marker (the port's
    // RULING_REFUSAL_UNDEAD_COMBAT_SUMMON) is the port's, which the oracle's stated marker does not
    // take.
    if (summoned && staged[side].undead) return skip(`${side}: Undead on a combat-summoned unit`);
    // CoM 1's Animated earlier is the oracle's stated conversion of that name, at its place in
    // the stages (`ANIMATED_EARLIER`). A combat-summoned unit, which the oracle creates after the
    // stages, is refused by the port at Animate Dead's plane test, which no stated record reads.
    staged[side].animatedEarlier = com1 && enchantments.includes(ANIMATED_EARLIER);
    if (summoned && staged[side].animatedEarlier) {
      return skip(`${side}: Animated earlier on a combat-summoned unit`);
    }
    // On a card marking both Animated earlier and the Undead marker, the marker is ignored
    // (the project CLAUDE.md's Rulings).
    if (staged[side].animatedEarlier) staged[side].undead = false;
    if (id.templateId !== null && id.templateId !== undefined) {
      unit.type = int(id.templateId, 'templateId');
    } else {
      if (!(id.baseRace in RACES)) return skip(`${side}: race ${id.baseRace}`);
      if (!(c.rtbType in RANGED_TYPES)) return skip(`${side}: rtbType ${c.rtbType}`);
      const toHit = int(c.toHitMod, 'toHitMod');
      if (toHit % 10) return skip(`${side}: toHitMod ${toHit}`);
      const row = { Melee: int(c.atk, 'atk'), Ranged: int(c.rtb, 'rtb'),
        ranged_type: RANGED_TYPES[c.rtbType], ammo: 0, To_Hit: toHit / 10,
        Move_Halves: CUSTOM_MOVE_HALVES,
        Defense: int(c.def, 'def'), Resist: int(c.res, 'res'), Hits: int(c.hp, 'hp'),
        Figures: int(c.figs, 'figs'), race: RACES[id.baseRace], Spec_Att_Attrib: 0, Attribs_1: 0,
        Attribs_2: 0, Abilities: id.baseFantastic ? 0x0001 : 0, attack_attributes: 0,
        Move_Flags: 0 };
      for (const k of innate) {
        if (k in DOS_SPECIAL && c.dosSpecial.flags[k]) continue;   // carried by dosSpecial below
        if (k in MUTATIONS) continue;                                // stated above
        if (!(k in INNATE)) return skip(`${side}: innate ${k}`);
        const [field, bit] = INNATE[k];
        row[field] |= bit;
      }
      // Stoning Touch, Death Touch and Life Steal are stated whatever the number: they roll
      // resistance at -abs(Spec_Att_Attrib) with no test on it (`combat.c`, 131:0x9A010..0x9A091,
      // 0x9A094..0x9A11A, 0x9A11D..0x9A154), and the Necromancer row carries Life Steal at 0.
      // Poison, Holy Bonus and Resistance to All are stated only at a positive signed byte, as
      // the game has them: every shipped row carrying one states 1 to 15, and no store but
      // Load_Battle_Unit's row copy (131:0x8EAC1..0x8EAEA) writes their bits.
      const ds = c.dosSpecial;
      row.Spec_Att_Attrib = int(ds.magnitude, 'magnitude');
      const signed = row.Spec_Att_Attrib >= 0x80 ? row.Spec_Att_Attrib - 0x100 : row.Spec_Att_Attrib;
      for (const [k, on] of Object.entries(ds.flags)) {
        if (!on) continue;
        if (POSITIVE_ONLY.has(k) && signed <= 0) continue;
        const [field, bit] = DOS_SPECIAL[k];
        row[field] |= bit;
      }
      const ranged = row.ranged_type > 0 && row.ranged_type < RAT_THROWN;
      row.ammo = ranged ? CUSTOM_AMMO : 0;
      unit.type = CUSTOM_ROWS[side][id.baseFantastic ? 'fantastic' : 'normal'];
      // A custom card names no special unit (`specialUnitCustomAllowed`, `card_state.js`).
      if (id.specialUnit && id.specialUnit !== 'none') {
        throw new Error(`${side}: a custom card names special unit ${id.specialUnit}`);
      }
      unit.row = row;
    }
    // A combat-summoned unit is as its summon's `Create_Unit` makes it, an in-place row's
    // included; any other roster card of an in-place row starts as the unit it was converted
    // from, which its stated conversion makes the row; any other Fantastic-type unit is as
    // `Create_Unit` makes it (see the header).
    // A combat-summoned unit states no XP, so the oracle stores no `Calc_Unit_Level` return in
    // its Level: it keeps `Create_Unit`'s 0 (com1:0x97CF5; the project CLAUDE.md's Ruling on the
    // stored level).
    if (summoned || combatOnly) {
      unit.level = 0;
      delete unit.xp;
      unit.weapon = 0;
      unit.summoned = combatOnly ? {} : { demon_draw: enchantments.includes('demonNoGrant')
        ? DEMON_LOST_FACE : DEMON_GRANT_FACE };
    } else if (realmRef.UT_IN_PLACE_FANTASTIC_ROWS.includes(unit.type) && !unit.row) {
      staged[side].converted = unit.type;
      unit.type = SPEARMEN_ROW;
    } else if (unit.type >= magicSpiritRow()) {
      unit.level = 0;
      unit.xp = 0;
      unit.weapon = 0;
    }
    if (c.armor === 'orihalcon' && unit.weapon > 0 && !id.isHero) unit.enchantments |= UE_ORIHALCON;
    for (const k of marked) {
      if (spellOf(k)) marks[side].push(k);
      else if (k in MUTATIONS) unit.mutations |= MUTATIONS[k];
      else if (k in PLAYER_GLOBALS) spec.players[OWNER[side]].globals[PLAYER_GLOBALS[k]] = 1;
      else if (k in PLAYER_RETORTS) spec.players[OWNER[side]][PLAYER_RETORTS[k]] = 1;
      else if (k in ALLIES) allies.push({ owner: OWNER[side], level: 0, xp: 0, weapon: 0,
        mutations: 0, enchantments: ALLIES[k], damage: 0,
        battle: { enchantments: 0, combat_effects: 0 }, type: ALLY_ROW });
      else return skip(`${side}: request ${k}`);
    }
    spec.units.push(unit);
  }
  // A Fantastic custom row overwrites a roster unit's shipped one, so a roster card of that type
  // would read the other card's numbers: the custom card then takes the other side's row of its
  // kind, which no custom card uses when the other card is a roster card.
  const [ua, ub] = spec.units;
  for (const [custom, roster, side] of [[ua, ub, 'a'], [ub, ua, 'b']]) {
    if (custom.row && !roster.row && roster.type === custom.type) {
      const kind = custom.type === CUSTOM_ROWS[side].fantastic ? 'fantastic' : 'normal';
      custom.type = CUSTOM_ROWS[side === 'a' ? 'b' : 'a'][kind];
      if (roster.type === custom.type) {
        throw new Error(`specFor: a roster card is unit type ${roster.type}, the row both `
          + 'custom rows of its kind overwrite; choose another row in CUSTOM_ROWS');
      }
    }
  }
  spec.units.push(...allies);
  // Each marked spell is a cast the oracle runs through the game's own admission and store, in
  // the request order (see the header).
  const order = realmRef.DOS_REQUEST_ORDER[realmRef.version];
  if (!order) {
    const requested = marks.a.length || marks.b.length
      || Object.keys(GLOBAL_SPELLS).some(k => g[k])
      || ['a', 'b'].some(side => staged[side].undead || staged[side].animatedEarlier
        || staged[side].converted !== undefined);
    if (requested) return skip(`no request order declared for ${realmRef.version}`);
    return { spec };
  }
  const listed = order.keys;
  for (const side of ['a', 'b']) {
    const unplaced = marks[side].filter(k => !listed.includes(k));
    if (unplaced.length) return skip(`${side}: request ${unplaced[0]} has no place in the order`);
  }
  const requests = [];
  for (const k of listed) {
    if (k in GLOBAL_SPELLS && g[k]) {
      requests.push({ spell: GLOBAL_SPELLS[k], caster: GLOBAL_CASTER, key: k, side: null });
    }
    for (const side of ['a', 'b']) {
      if (!marks[side].includes(k)) continue;
      const [spell, addresses, draw] = spellOf(k);
      const request = { spell, target: UNIT[side],
        caster: addresses === OWN ? OWNER[side] : 1 - OWNER[side], key: k, side };
      if (draw !== undefined) request.draw = draw;
      if (DESTROYED_WEB.has(k)) request.destroyed_web = true;
      if (TERROR_MARK.has(k)) request.terror_mark = true;
      if (RETURNS.has(k) && realmRef.version === 'com_6.08') request.return = true;
      requests.push(request);
    }
  }
  const casts = stagedRequests(requests, staged, order.conversions);
  if (casts.length) spec.requests = casts;
  return { spec };
}

// The build's binaries as the oracle's own readers (tools/oracle.py, `spelldat`,
// `shipped_unit_types`) give them: each SPELLDAT.LBX record, in record order, with its name,
// whether it is an overland cast (its eligibility byte +0x18 `e` has `e > -1 && e != 5`, the
// oracle's test) and its word +0x20; and each shipped unit-type row's Move_Flags and Abilities.
// Read once.
let buildFactsMemo = null;
function buildFacts() {
  if (buildFactsMemo && buildFactsMemo.version === realmRef.version) return buildFactsMemo;
  const script = [
    'import json, struct, sys, oracle as o',
    'r = o.spelldat(sys.argv[1])',
    'spells = []',
    'for s in range(o.SPELLDAT_COUNT):',
    '    rec = r[s * o.SPELLDAT_STRIDE:(s + 1) * o.SPELLDAT_STRIDE]',
    "    name = rec[:o.SPELL_NAME_LEN].split(b'\\0')[0].decode('latin-1')",
    "    e = struct.unpack_from('<b', rec, o.SPELL_ELIGIBILITY)[0]",
    "    spells.append({'name': name, 'overland': e > -1 and e != o.ELIGIBILITY_NO_BOOK,",
    "                   'class': rec[o.SPELL_CLASS], 'eligibility': e,",
    "                   'word20': struct.unpack_from('<H', rec, 0x20)[0]})",
    "rows = [{k: row[k] for k in ('Move_Flags', 'Abilities')}",
    "        for row in o.shipped_unit_types(sys.argv[1])]",
    "print(json.dumps({'spells': spells, 'unitTypes': rows}))"].join('\n');
  const facts = JSON.parse(execFileSync('python', ['-c', script, realmRef.version],
    { cwd: __dirname }).toString());
  const byName = {};
  for (const s of facts.spells) byName[s.name] = s;
  buildFactsMemo = { version: realmRef.version, ...facts, byName };
  return buildFactsMemo;
}

// The casts the oracle runs, in the stages (see the header): each card's overland requests of
// `requests` that are no conversion, once, then each of its conversions, in the declared order
// `conversions` (keys of `requests`, and `undead` for the Undead marker), each followed by those
// requests once more; then the combat requests, in their order. `staged` states each card's
// in-place conversion (`converted`, the row it makes) and whether it is marked Undead.
function stagedRequests(requests, staged, conversions) {
  const records = buildFacts().byName;
  const overland = request => request.side !== null && records[request.spell].overland
    && request.overland !== false;
  const out = [];
  for (const side of ['a', 'b']) {
    // A combat-summoned unit has no overland stages; its stated Undead marker, which is no cast,
    // still states its refusal (`run_overland_stages`, native/prepare.c).
    if (staged[side].summoned) {
      if (staged[side].undead) {
        out.push({ stated: 'undead_marker', target: UNIT[side], key: 'undead', side });
      }
      continue;
    }
    const own = requests.filter(request => request.side === side && overland(request));
    const plain = own.filter(request => !conversions.includes(request.key));
    const stage = () => out.push(...plain.map(request => ({ ...request })));
    stage();
    if (staged[side].converted !== undefined) {
      out.push({ stated: 'in_place', target: UNIT[side], type: staged[side].converted,
        key: 'inPlace', side });
      stage();
    }
    for (const key of conversions) {
      if (key === 'undead') {
        if (!staged[side].undead) continue;
        out.push({ stated: 'undead_marker', target: UNIT[side], key, side });
      } else if (key === ANIMATED_EARLIER) {
        if (!staged[side].animatedEarlier) continue;
        out.push({ stated: 'animated_earlier', target: UNIT[side], key, side });
      } else {
        const conversion = requests.find(request => request.side === side && request.key === key);
        if (!conversion) continue;
        if (!overland(conversion)) throw new Error(`stagedRequests: conversion ${key} is a combat cast`);
        out.push(conversion);
        // CoM 1's Blood Lust stage states the constructor's Undead store (the oracle's
        // "blood_lust_undead"; `state_blood_lust_undead`, native/prepare.c).
        if (key === 'bloodLust' && realmRef.version === 'com_6.08') {
          out.push({ stated: 'blood_lust_undead', target: UNIT[side], key: 'bloodLustUndead', side });
        }
      }
      stage();
    }
  }
  // CoM 1's returns run first in the combat stage; after one stores, each overland unit
  // enchantment of its side (class 1 or 15) runs again as a combat cast, or, cast only overland,
  // is cleared (the oracle's "after_return"; `run_combat_stage`, native/prepare.c).
  const combat = requests.filter(request => !overland(request));
  const returns = combat.filter(request => RETURNS.has(request.key));
  out.push(...returns);
  for (const side of ['a', 'b']) {
    if (!returns.some(request => request.side === side)) continue;
    const seen = new Set();
    for (const request of requests) {
      if (request.side !== side || !overland(request) || seen.has(request.key)) continue;
      if (![1, 15].includes(records[request.spell].class)) continue;
      seen.add(request.key);
      out.push({ ...request, overland: false, after_return: true });
    }
  }
  // A combat-summoned unit has no overland existence: after CoM 1's returns, each of its
  // overland requests, conversions included, is cast as a combat cast, or, cast only overland,
  // refused (the oracle's "after_summon"; `run_summoned_request`, native/prepare.c).
  for (const side of ['a', 'b']) {
    if (!staged[side].summoned) continue;
    for (const request of requests) {
      if (request.side !== side || !overland(request)) continue;
      out.push({ ...request, overland: false, after_summon: true });
    }
  }
  out.push(...combat.filter(request => !RETURNS.has(request.key)));
  return out;
}
// CoM 1's returns, the combat stage's conversions (the oracle's "return").
const RETURNS = new Set(['raiseDead', 'animated']);

// The port's prepared battle record for side `side`, as the oracle names its fields.
function portRecord(prepared, side) {
  const bu = prepared[side].battle;
  const out = {};
  for (const field of COMPARED) {
    if (Array.isArray(bu[field])) bu[field].forEach((v, k) => { out[`${field}[${k}]`] = v; });
    else out[field] = bu[field];
  }
  return out;
}

function compareSide(port, engine) {
  const rows = [];
  for (const [field, value] of Object.entries(port)) {
    rows.push({ what: field, port: value, engine: engine[field], ok: value === engine[field] });
  }
  return rows;
}

// Each request's admission, the port's (`run_request`, `run_overland_request`, native/prepare.c)
// beside the engine's: whether a screen, picker or overland test refused it. A combat writer's
// reroll is not an admission refusal, and the port never reaches one (Warp_Creature_Writer,
// native/combat_casts.c); a failed resistance roll is a cast that stored nothing, at the test the
// port names. A request the stages run more than once is in effect where any of its runs was
// admitted, as the port's outcome is: a later run's own-mask refusal of a request in effect does
// not count (`run_overland_request`, native/prepare.c). The stated in-place conversion is no
// request of the port's, which halts where it would be refused, and is not compared.
// An admitted Animated earlier sets the enchantments to Animate Dead's bit alone, so a run of its
// side's overland requests before it is no longer in effect (`animated_earlier`,
// native/prepare.c), and does not count.
function compareCasts(portRequests, requests, casts) {
  const runs = new Map();
  const animated = {};
  requests.forEach((request, k) => {
    if (request.stated === 'animated_earlier' && casts[k] && !casts[k].refused) {
      animated[request.side] = k;
    }
  });
  requests.forEach((request, k) => {
    if (request.stated === 'in_place' || request.stated === 'blood_lust_undead') return;
    const id = `${request.key} ${request.side}`;
    if (!runs.has(id)) runs.set(id, { request, casts: [] });
    const conversion = realmRef.DOS_REQUEST_ORDER[realmRef.version].conversions
      .includes(request.key);
    const cleared = !request.stated && !conversion && casts[k] && casts[k].overland
      && k < animated[request.side];
    if (casts[k] && !cleared) runs.get(id).casts.push(casts[k]);
  });
  return [...runs.values()].map(({ request, casts: made }) => {
    const port = portRequests.find(r => r.key === request.key && r.side === request.side);
    // A run after a return supersedes the overland ones (`run_combat_stage`, native/prepare.c).
    const after = made.filter(c => c.rerun || c.cleared);
    const cast = after.length ? after[after.length - 1]
      : made.find(c => !c.refused) || made[made.length - 1];
    if (!port || !cast) {
      return { what: request.side === null ? `${request.key} (global)`
        : `${request.key} on ${request.side}`, port: port ? 'reached' : 'not reached',
      engine: cast ? 'reached' : 'not reached', ok: !port && !cast };
    }
    const portText = port.refused ? `refused at ${port.refused}`
      : (port.stored === false ? `stored nothing at ${port.unstored}` : 'stored');
    const engineRefused = !!cast.refused && (cast.overland || cast.refused !== 'reroll');
    return { what: request.side === null ? `${request.key} (global)`
      : `${request.key} on ${request.side}`, port: portText,
      engine: cast.refused ? `refused: ${cast.refused}` : 'cast',
      ok: !!port.refused === engineRefused };
  });
}

// The fixtures `names` of `realm.PRESETS` (the realm and build `useRealm` was given), each mapped,
// run through the oracle in one batch and set beside the port's records: { report, skipped,
// pending }, as `--json` prints them. With `oracleOnly`, a fixture the port does not prepare is
// still run, and reported with the oracle's records alone.
function compareFixtures(realm, names, oracleOnly) {
  const jobs = [];
  const skipped = {};
  const pending = [];
  for (const name of names) {
    const state = realm.presetToCardState(name, realm.PRESETS[name]);
    const prepared = realm.engineRoutines(state.globals.version)
      .prepareCards(state.a, state.b, state.globals);
    const unprepared = [prepared.a, prepared.b].filter(p => !p.supported);
    const unsupported = [...new Set(unprepared.flatMap(p => p.unsupported))];
    if (unsupported.length && !oracleOnly) { pending.push({ name, reasons: unsupported }); continue; }
    // A unit whose Damage Taken leaves it no figure has no click to compare (an invalid matchup).
    const invalid = unprepared.flatMap(p => p.invalid);
    if (invalid.length) {
      const why = realm.dosInvalidMatchupMessage(invalid);
      (skipped[why] = skipped[why] || []).push(name);
      continue;
    }
    const r = specFor(state);
    if (r.skip) { (skipped[r.skip] = skipped[r.skip] || []).push(name); continue; }
    jobs.push({ name, prepared: unsupported.length ? null : prepared, spec: r.spec });
  }
  const out = jobs.length ? execFileSync('python', [path.join(__dirname, 'oracle.py'),
    '--version', realmRef.version, '-'],
  { input: JSON.stringify(jobs.map(j => j.spec)), maxBuffer: 1 << 28 }).toString() : '[]';
  const results = JSON.parse(out);

  const report = [];
  jobs.forEach((job, i) => {
    const res = results[i];
    if (res.error) { report.push({ name: job.name, error: res.error }); return; }
    if (!job.prepared) { report.push({ name: job.name, oracle: res.units }); return; }
    const ended = (res.protocol || []).find(step => /^FUN_7B750: /.test(step));
    const combatRequests = (job.spec.requests || [])
      .some(request => request.spell && (!buildFacts().byName[request.spell].overland
        || request.overland === false));
    if (combatRequests && ended && ended !== 'FUN_7B750: -1') {
      report.push({ name: job.name, ended: `combat entry ended the combat (${ended})` });
      return;
    }
    const sides = {};
    ['a', 'b'].forEach((side, k) => { sides[side] = compareSide(portRecord(job.prepared, side), res.units[k]); });
    if (job.spec.requests) {
      sides.casts = compareCasts(realmRef.dosPreparedRequestOutcomes(job.prepared.a, job.prepared.b),
        job.spec.requests, res.casts);
    }
    report.push({ name: job.name, spec: job.spec, sides,
      agree: Object.values(sides).every(rows => rows.every(r => r.ok)) });
  });

  return { report, skipped, pending };
}

function main() {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const asJson = args.includes('--json');
  const oracleOnly = args.includes('--oracle-only');
  const version = versionOption(args);
  const only = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--version');
  const prepared = prepareRealm(version);
  const { realm } = prepared;
  useRealm(prepared, version);
  const names = Object.keys(realm.PRESETS).filter(n =>
    realm.PRESETS[n].version === version && (!only.length || only.includes(n)));
  const { report, skipped, pending } = compareFixtures(realm, names, oracleOnly);

  if (asJson) { console.log(JSON.stringify({ report, skipped, pending }, null, 1)); return; }
  const compared = report.filter(r => r.sides);
  const bad = report.filter(r => r.error || (r.sides && !r.agree));
  const ended = report.filter(r => r.ended);
  console.log(`${version} fixtures: ${names.length}; port-supported and compared ${compared.length}; `
    + `agree ${compared.filter(r => r.agree).length}; disagree ${bad.length}; `
    + `pending ${pending.length}; skipped by the oracle mapping ${Object.values(skipped).flat().length}; `
    + `ended at combat entry, records not compared ${ended.length}`);
  for (const r of ended) console.log(`${r.name}: ${r.ended}`);
  for (const r of (all ? report : bad)) {
    if (r.error) { console.log(`\n${r.name}: ORACLE ERROR ${r.error}`); continue; }
    if (!r.sides) continue;
    console.log(`\n${r.name}: ${r.agree ? 'agree' : 'DISAGREE'}`);
    for (const [side, rows] of Object.entries(r.sides)) {
      const shown = all ? rows : rows.filter(x => !x.ok);
      if (shown.length) {
        console.log(`  ${side}: ` + shown.map(x => `${x.what} port ${x.port} engine ${x.engine}`
          + (x.ok ? '' : ' <<')).join('; '));
      }
    }
  }
  if (Object.keys(skipped).length) {
    console.log('\nskipped by the oracle mapping, by first unmapped feature:');
    for (const [why, list] of Object.entries(skipped).sort((x, y) => y[1].length - x[1].length)) {
      console.log(`  ${list.length}  ${why}`);
    }
  }
}

// tools/attack_compare.js reads the same card-to-engine mapping, and
// tools/combination_sweep.js compares its generated cases.
// The build's shipped unit_types rows, each as { Move_Flags, Abilities } (`buildFacts`).
const shippedUnitTypes = () => buildFacts().unitTypes;

module.exports = { versionOption, specFor, useRealm, cityOnSquare, compareFixtures,
  shippedUnitTypes };

if (require.main === module) main();
