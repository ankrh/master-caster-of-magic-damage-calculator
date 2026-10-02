// --- Card state and globals into DOS engine state ---
//
// `dosTranslateClick` turns two card states and the globals into the engine state one click
// starts from: the `unit_types` table the click reads, the two `_UNITS` rows, the player
// records, the battlefield and the combat-entry tables, and the combat routine's arguments.
// It is the one place a card control meets an engine field.
//
// **The support table.** Each version has one, below, and it declares every control and value
// the port executes. An input outside it makes the translation return `unsupported` with the
// list of what fell outside, rather than throw: the port does not execute it yet. A value that
// is not a value its control offers still halts. A version with no table is unsupported whole.
//
// Translation conventions — statements the card cannot make and the engine needs, each a choice
// named here rather than a derivation:
//   - card a's unit is `_UNITS[0]`, owned by player 0, and card b's is `_UNITS[1]`, owned by
//     player 1. Card a's index is not arbitrary: card A's side is player 0, the human player
//     (CLAUDE.md, *Rulings*), and the port's reads of the human player depend on it —
//     `HUMAN_PLAYER_IDX` (`Battle_Unit_Attack`), `g_BD8C` (0, its only stored value; F399,
//     *Extraction*) in the combat-start passes, and `PLAYER0_CHAOS_SURGE_PLAYER`; the target
//     screen follows its own Ruling. With card a on another player those reads take their
//     branches for a player other than the human, so `dosTranslateClick` halts rather than
//     translate such a state. Any other read that treats player 0 specially is decided case by case (CLAUDE.md,
//     *Rulings*). Card a's unit makes the click, as the tactical attacker.
//     The strategic sides are the globals' Strategic defender: `_combat_attacker_player` and
//     `_combat_defender_player` are the players of its other side and of it. The combat
//     routine's list is the strategic attacker's unit, and the loader finds the strategic
//     defender's on the square (F399, terms L and S), so the battle units are in that order;
//   - a custom card is a shipped `unit_types` row replaced by the card's row
//     (`DOS_CUSTOM_UNIT_TYPES`), so the engine's tests of the type byte read a real row index.
//     The row's bytes the card does not state are 0, save Move_Halves, which is 1 so that the
//     unit has movement left (CLAUDE.md, *Rulings*, the custom card's `unit_types` row):
//     `Unit_Moves2` reads it (131:0x985B2) for
//     `BU_Construct`'s movement store (0x8F2B2), which the click handler tests (0x6D299). Past
//     `Load_Battle_Unit`'s row copy, the ported routines read no other unstated byte but
//     Transport (the loader, 131:0x761CF), and the engine's beyond them only Transport
//     (`Unit_Moves2`, `Battle_Unit_Moves2`) and the upkeep byte +0x0C, into a battle-record
//     field the click does not read (131:0x96264).
//     The engine's tests of a type range answer from the card's Fantastic control (CLAUDE.md,
//     *Rulings*): a non-Fantastic card's row is below Magic Spirit's, 0x9A, and a Fantastic
//     card's at or above it, which is what `Calc_Unit_Level`'s two tests read (131:0x9764A,
//     0x977EF). No candidate row is one a ported equality test names: Floating Island's, the
//     loader's and the per-side status pass's (`special_type_word`, below), or one of
//     `Battle_Unit_Is_Summoned_Creature`'s (131:0x9F0B6..0x9F122). No candidate is a hero's or a
//     ship's row. Each kind has two candidates, side a's and side b's. The non-Fantastic ones
//     are rows no roster card is, so no card's row reads the other's numbers. Every row at or
//     above Magic Spirit's is a roster unit's, so a Fantastic card whose candidate is the other
//     card's roster row takes its kind's other candidate;
//   - the unit's XP is `TBL_Experience[level]` for the base experience the card states, Normal
//     to Elite: the least XP of that level, the value `Create_Unit` gives a unit built at it
//     (`unitcalc.c`, 131:0x97D6D..0x97DD1). `Calc_Unit_Level` is the one ported reader of XP and
//     reads only which threshold band the XP is in, so every XP of the band gives its result.
//     `_UNITS[].Level` is stated as the same level, which `Calc_Unit_Level` returns unchanged
//     for a type at or above Magic Spirit's row; `dosRunClick` stores its return, the stored
//     level at the click (CLAUDE.md, *Rulings*);
//   - each owner's `warlord` byte is 1 when the card marks the owning wizard's Warlord retort
//     and 0 otherwise: `Calc_Unit_Level` tests it `> 0` (131:0x977BA) and is its one located
//     reader (F505, answer 5);
//   - a custom card's Caster control is the row bit `USA_CASTER_20` (UC:78), the bit two of the
//     1.31 roster's three Caster rows carry (Efreet and Djinn; Arch Angel carries `USA_CASTER_40`).
//     The card has one control where the engine has two bits. Which bit a unit carries moves only
//     its `mana_max` (UC:2387-2392) and the `mana` copied from it, which the one ported read,
//     the Haste ranged repeat's `mana > 6` (`dosHasteRangedRepeat`), passes at either;
//   - either card's roster Sailing bit states a water combat, with no city conditions or city
//     enchantments (user decision, F443). Its grid word is 0, labelled Ocean by the game's
//     description; otherwise it is 1, which selects none of the terrain tests. The two values
//     give opposite answers in `0xED6A5` (`Reference docs/DOS reconstructed/F443.terrain-source.evidence.md`);
//   - otherwise a city is on the combat square when a control states one (CLAUDE.md, *Rulings*): a card's
//     City position inside, the City walls global other than None, or a city enchantment global
//     (in 1.31: Wall of Fire, Wall of Darkness, Cloud of Shadow, Heavenly Light). Otherwise `num_cities` and `g_9284` are 0: the
//     battlefield builder `0xD89F0` matches no city record (F425), and `0x9E8C0`'s city arm does
//     not run;
//   - with a city, the combat is the one the strategic attacker's overland move into the city
//     starts: `g_9284` is 1 and `g_9286` the city's index, as the move writes them
//     (131:0x73AC2, 0x73AC5; F398, *City record*). The city belongs to the strategic defender;
//     no ported routine reads its owner byte. It is `_CITIES` record 0, the one record below
//     `num_cities`, on the combat square. Its byte `+0x14` is 1: the builder takes its first arm,
//     which never walls the battlefield, when the byte is 0 (131:0xD8A96), and 1..25 are the
//     values the city growth pass holds once it leaves 0 (131:0xBDA43, 0xBDAFC); no ported
//     routine reads which. Its walls byte `+0x42` is 1 when City walls is Damaged or Intact and
//     -1 for None: the value one located writer stores (131:0xADBFF) and the one the record
//     constructor clears it to (131:0x3E25A..0x3E277). Its Wall of Fire and Wall of Darkness
//     bytes are 1 when those globals are on, which the builder tests `!= 0` (131:0xD8B7A,
//     0xD8BA0), and so are its Cloud of Shadow and Heavenly Light bytes, which `0x9E8C0` and
//     `Calc_Battlefield_Bonuses` test `> 0` (131:0x9E8E6, 0x9E904; 0x9A8B3, 0x9A8C8); every other
//     enchantment byte is 0. No row of the builder's per-player `[0x9CC8]`
//     table names the square (the table holds no record, below), so the builder takes case 2 of
//     `0xD8FC8` rather than case 3 (131:0xD8AA4, 0xD8B07). The two cases write `walled` and
//     `walls[]` alike (F413) and differ only in stores the port does not make (F426), so no
//     ported read depends on which. Damaged walls are the twelve outer `walls[]` words 2, Wall
//     Crusher's damage (CLAUDE.md, *Rulings*), which `dosRunClick` states after the combat start
//     leaves them 1;
//   - positions (CLAUDE.md, *Rulings*): with no city, the attacker stands at (0, 0) and the
//     defender `distance` squares along x where it fits, or y for distance 21, outside the city's
//     4x4 (cgx 5..8, cgy 10..13). A distance beyond the grid's extent is refused. In a
//     city each unit stands on a square of the kind its card's City position names: outside the
//     4x4, one of its twelve outer squares, or one of its inner four. The pairs of such squares
//     at the click's distance are taken in row order over the combat grid, the defender's square
//     first and then the attacker's (`dosCitySquarePairs`), and the two stand on the first pair
//     on which the engine's click handler reaches its `BU_AttackTarget` call, or on the first
//     pair when none does (`dosRunClick`, `dos_run.js`). The handler's wall test exempts the
//     gate (8,12) (`BU_Can_Melee_Across_City_Wall`, 131:0x87DC5), so a melee from outside on a
//     defender on a wall square is made there. Where no pair exists, the click is refused and
//     deals no damage to either side (`dos_run.js`). The engine's own placement (`0x87823`,
//     which reads battlefield `+0x14F2`, 131:0x87A24) is not ported. The attacker's target
//     square is the defender's: the click is on the defender;
//   - the builder's location tables at far [0x9CC0], [0x9CC4] and [0x9CC8] hold no record, and
//     the node the node aura states is not on the combat square: its row's `+0x00`/`+0x01`,
//     which the builder compares with the square's x and y (131:0xD8C72, 0xD8C87), are 0. The
//     tables' meanings are not established (F425 open question 6);
//   - `g_709C`, which the builder tests before calling `0xD8FC8` (131:0xD8F73), holds its
//     file-image 0: no writer is located (F425 open question 3);
//   - the battlefield's `walled` is 0 before the builder, which leaves it unwritten outside its
//     cases 2 and 3; what it holds there is not in evidence (F426 open question 1);
//   - the word at far [0x912C]+0x62C, which the loader compares with each unit's type (F399,
//     schedule row 2), is SPELLDAT record 43's +0x20, 0x00BE, Floating Island's type
//     (`F430.retreat-test.evidence.md`); no card is that type;
//   - two players take part (`num_players` 2) and the `_UNITS` table holds the two cards' units;
//   - the card's Damage Taken is the damage the unit has at the click, and the unit enters the
//     combat undamaged (CLAUDE.md, *Rulings*): `_UNITS[].Damage` is 0, and `dosRunClick`
//     (`dos_run.js`) applies the card's damage after the combat-start passes.

// Each card's `_UNITS` index, which is also its owner's player (conventions above).
const DOS_CARD_UNIT = Object.freeze({ a: 0, b: 1 });

// The ammunition a custom card's shot-using row carries (CLAUDE.md, *Rulings*).
const DOS_CUSTOM_AMMO = 4;

// Race names the card offers, as `unit_types.race` bytes (`unitcalc.c`:176-190 for the realms;
// the mundane races are the Tweaker roster's order, `Unit rosters/MoM 1.31 unit data.txt`).
const DOS_RACE_BYTES = Object.freeze({ Barbarian: 0, Beastmen: 1, 'Dark Elf': 2,
  Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6, 'High Elf': 7, 'High Men': 8,
  Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13, Generic: 14,
  Arcane: 15, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20, 'No Heal': 21 });

const DOS_SUPPORT_TABLES = Object.freeze({
  'mom_1.31': Object.freeze({
    build: 'mom131',
// `_UNITS[].Level` and weapon quality `_UNITS[].mutations & 3` (`unitcalc.c`,
// `Calc_Unit_Level` and `BU_Construct`).
    // The card's Level control on 1.31 states the base experience (`cardLevelOptions`).
    level: Object.freeze({ normal: 0, regular: 1, veteran: 2, elite: 3 }),
    weapon: Object.freeze({ normal: 0, magic: 1, mithril: 2, adamantium: 3 }),
    // The shared slot's `ranged_type` (`combat.c`:70-89). A custom card states a class and a
    // realm for a conventional attack, not a type, so each such token takes one `ranged_type` of
    // its class and of the realm `Battle_Unit_Attack_Magic_Realm`'s value table gives it.
    rtbType: Object.freeze({ none: RAT_NONE, boulder: 10, missile: 20, magic_c: 31,
      magic_s: 32, magic_n: 37, thrown: RAT_THROWN, fire: RAT_FIRE_BREATH,
      lightning: RAT_LIGHTNING_BREATH, gaze_stoning: RAT_STONING_GAZE,
      gaze_multiple: RAT_MULTIPLE_GAZE, gaze_death: RAT_DEATH_GAZE }),
    // The globals' City walls: `null` for none, else the word every outer `walls[]` square holds
// at the click, 1 intact or 2 damaged by Wall Crusher (conventions above;
// `Reference docs/DOS reconstructed/F413.city-wall-tests.evidence.md`). A card's
    // City position: outside the city's 4x4, one of its twelve outer squares, one of its inner
    // four. The Strategic defender: the card whose side it is.
    cityWalls: Object.freeze({ none: null, damaged: 2, intact: WALLS_CELL_UNKNOWN_1 }),
    cityPosition: Object.freeze(['outside', 'wall', 'inner']),
    strategicDefender: Object.freeze(['a', 'b']),
    armor: Object.freeze(['normal']),
    // `_combat_node_type` 0/1/2 (UC:3336-3346), read off the node table at the combat square.
    nodeAura: Object.freeze({ none: null, sorcery: CMB_NODE_SORCERY, nature: CMB_NODE_NATURE,
      chaos: CMB_NODE_CHAOS }),
    // Globals the port does not execute yet: each is held to its off value, and a value other
    // than that is unsupported with the reason given.
    offGlobals: Object.freeze({
      chaosConjunction: [false, 'no 1.31 engine field'],
      hurricane: [false, 'no 1.31 engine field'],
      poxHost: [false, 'no 1.31 engine field'],
      // 1.31 reads player 0's Chaos Surge byte alone (UC:2519-2539): `chaosSurgeHeld` states it.
      chaosSurge: [0, 'not a 1.31 control'],
      blazingEyes: [0, 'no 1.31 engine field'],
      realmWard: ['none', 'not a 1.31 city enchantment'],
      spellWard: ['none', 'not a 1.31 city enchantment'],
    }),
    // Innate ability controls, each the `unit_types` row bit it states
    // (`unitcalc.c`:68-94, `combat.c`:93-133). A custom card's row carries the marked ones; a
    // roster card's controls must agree with its row.
    innate: Object.freeze({
      fireImmunity: ['Attribs_1', USA_IMMUNITY_FIRE],
      stoningImmunity: ['Attribs_1', USA_IMMUNITY_STONING],
      missileImmunity: ['Attribs_1', USA_IMMUNITY_MISSILES],
      illusionImmunity: ['Attribs_1', USA_IMMUNITY_ILLUSION],
      coldImmunity: ['Attribs_1', USA_IMMUNITY_COLD],
      magicImmunity: ['Attribs_1', USA_IMMUNITY_MAGIC],
      deathImmunity: ['Attribs_1', USA_IMMUNITY_DEATH],
      poisonImmunity: ['Attribs_1', USA_IMMUNITY_POISON],
      weaponImmunity: ['Attribs_1', USA_IMMUNITY_WEAPON],
      lucky: ['Attribs_1', USA_LUCKY],
      fear: ['Attribs_2', USA2_CAUSE_FEAR],
      immolation: ['Attribs_2', USA2_IMMOLATION],
      largeShield: ['Abilities', UA_LARGE_SHIELD],
      invisibility: ['Abilities', UA_INVISIBILITY],
      createUndead: ['Abilities', UA_CREATE_UNDEAD],
      longRange: ['Abilities', UA_LONG_RANGE],
      nonCorporeal: ['Abilities', UA_NONCORPOREAL],
      negateFirstStrike: ['Abilities', UA_NEGATE_FIRST_STRIKE],
      armorPiercing: ['attack_attributes', ATT_ARMOR_PIERCING],
      firstStrike: ['attack_attributes', ATT_FIRST_STRIKE],
      illusion: ['attack_attributes', ATT_ILLUSIONARY],
      dispelEvil: ['attack_attributes', ATT_DISPEL_EVIL],
      // Destruction uses a literal zero modifier, independent of the shared value.
      destruction: ['attack_attributes', ATT_DESTRUCTION],
    }),
    // The DOS special block's consumers: each flag's bit beside the shared `Spec_Att_Attrib`
// byte the block's magnitude states (`combat.c`, `BU_ProcessAttack` and
// `Calc_Battlefield_Bonuses`; `unitcalc.c`, `Load_Battle_Unit`, for Poison).
    specialFlags: Object.freeze({
      stoningTouch: ['attack_attributes', ATT_STONING_TOUCH],
      deathTouch: ['attack_attributes', ATT_DEATH_TOUCH],
      lifeSteal: ['attack_attributes', ATT_LIFE_STEAL],
      poison: ['attack_attributes', ATT_POISON],
      holyBonus: ['Attribs_2', BU_ATTRIBS2_HOLY_BONUS],
      resistanceToAll: ['Attribs_2', BU_ATTRIBS2_RESIST_ALL],
    }),
    // The consumers whose bit is stated only when the signed byte is positive, where the game
    // sets it. The bits reach a battle record only through Load_Battle_Unit's copy of the unit
    // type row (`unitcalc.c`, 131:0x8EAC1..0x8EAEA): `scan_mom_binary.py census` finds no other
    // store to them, nor to the row's fields, and every shipped row carrying one states a byte of
    // 1 to 15 (`unit_types_mom131.js`). At a byte of 0 the bits are inert (131:0x9A370..0x9A385,
    // 0x9A9E7, 0x9AA3B); below 0, Poison's would also clear the byte (131:0x8EC27..0x8EC4A).
    // Stoning Touch, Death Touch and Life Steal roll at -abs of the byte whatever it is
    // (CB:4958-4984), and the Necromancer row carries Life Steal at 0.
    specialFlagsPositiveOnly: Object.freeze(['poison', 'holyBonus', 'resistanceToAll']),
    // A persistent mutation stated on `_UNITS[].mutations` (UC:126, read in Specials at UC:763).
    mutations: Object.freeze({ undead: UM_UNDEAD }),
// The Caster control: a roster card marking it names a row carrying either bit
// (`unitcalc.c`, `USA_CASTER_20` / `USA_CASTER_40`),
    // and a custom card's row carries `custom` (conventions above).
    caster: Object.freeze({ bits: USA_CASTER_20 | USA_CASTER_40, custom: USA_CASTER_20 }),
    // Conditions of the side's owning wizard, stated on `players[owner].Globals[]` (UC:297-303):
    // Holy Arms (UC:2607), Charm of Life (UC:1622), Crusade (`Calc_Unit_Level`, 131:0x977DC;
    // `BU_Recompute_Hit_Points`, 131:0x8E8C3). Eternal Night, whose one stat read sets the
    // Darkness slots (CB:3692-3712, 131:0x9A8E1), is not offered: the Darkness global states that
    // end state however it was reached, so `Globals[OE_ETERNAL_NIGHT]` is stated 0.
    wizardGlobals: Object.freeze({ holyArms: OE_HOLY_ARMS, charmOfLife: OE_CHARM_OF_LIFE,
      crusade: OE_CRUSADE }),
    // The owning wizard's retorts, each the `players[owner]` byte it states (conventions above).
    wizardRetorts: Object.freeze({ warlordRetort: 'warlord' }),
    // Card controls the port does not execute, with the reason.
    unsupportedControls: Object.freeze({
      // The gazes are the shared slot's types; type 104's Doom Gaze strength is the slot's.
      doomGaze: "a Doom Gaze value (the shared slot's gaze_multiple states Doom Gaze)",
      charmed: 'Charmed is a fixed or stated random hero talent; an arbitrary unit toggle states no native hero record',
      supernatural: 'Supernatural is offered by CoM 1 and the modern versions, not MoM 1.31',
    }),
    receivedBonuses: Object.freeze({
      enchantment_holyBonus: 'holy_bonus',
      enchantment_resistanceToAll: 'resistance_to_all',
    }),
    // Marked requests the port executes, by card control: the SPELLDAT record cast (dos_records.js)
    // and whether the spell addresses its caster's own side (a beneficial spell) or the enemy's
    // (a curse; CLAUDE.md, *Rulings*: the target screen). Whether a request is an overland or a
    // combat cast is its record's (`dosRequestIsOverland`, `dos_run.js`).
    // A Warp Creature or Chaos Channels outcome also states the `Random(3)` face its writer draws,
    // assumed drawn (CLAUDE.md, *Rulings*: a spell whose effect is drawn at random;
    // `Warp_Creature_Writer`, `Apply_Chaos_Channels`).
    requests: Object.freeze({
      haste: Object.freeze({ spell: SPELL_HASTE_131, beneficial: true }),
      mindStorm: Object.freeze({ spell: SPELL_MIND_STORM, beneficial: false }),
      weakness: Object.freeze({ spell: SPELL_WEAKNESS, beneficial: false }),
      blackSleep: Object.freeze({ spell: SPELL_BLACK_SLEEP, beneficial: false }),
      vertigo: Object.freeze({ spell: SPELL_VERTIGO, beneficial: false }),
      shatter: Object.freeze({ spell: SPELL_SHATTER, beneficial: false }),
      warpAttack: Object.freeze({ spell: SPELL_WARP_CREATURE, beneficial: false, draw: 1 }),
      warpDefense: Object.freeze({ spell: SPELL_WARP_CREATURE, beneficial: false, draw: 2 }),
      warpResist: Object.freeze({ spell: SPELL_WARP_CREATURE, beneficial: false, draw: 3 }),
      // Combat enchantments: a side spell on the card is its side's (the tooltips of Prayer,
      // High Prayer, Metal Fires and Blur), and Black Prayer's penalty is the enemy's cast.
      prayer: Object.freeze({ spell: SPELL_PRAYER, beneficial: true }),
      highPrayer: Object.freeze({ spell: SPELL_HIGH_PRAYER, beneficial: true }),
      metalFires: Object.freeze({ spell: SPELL_METAL_FIRES, beneficial: true }),
      blur: Object.freeze({ spell: SPELL_BLUR, beneficial: true }),
      blackPrayer: Object.freeze({ spell: SPELL_BLACK_PRAYER, beneficial: false }),
      // Unit enchantments, each on its caster's own unit.
      resistElements: Object.freeze({ spell: SPELL_RESIST_ELEMENTS, beneficial: true }),
      elementalArmor: Object.freeze({ spell: SPELL_ELEMENTAL_ARMOR, beneficial: true }),
      trueSight: Object.freeze({ spell: SPELL_TRUE_SIGHT, beneficial: true }),
      bless: Object.freeze({ spell: SPELL_BLESS, beneficial: true }),
      invulnerability: Object.freeze({ spell: SPELL_INVULNERABILITY, beneficial: true }),
      holyWeapon: Object.freeze({ spell: SPELL_HOLY_WEAPON, beneficial: true }),
      lionheart: Object.freeze({ spell: SPELL_LIONHEART, beneficial: true }),
      heroism: Object.freeze({ spell: SPELL_HEROISM, beneficial: true }),
      holyArmor: Object.freeze({ spell: SPELL_HOLY_ARMOR, beneficial: true }),
      enchantment_fear: Object.freeze({ spell: SPELL_CLOAK_OF_FEAR, beneficial: true }),
      enchantment_immolation: Object.freeze({ spell: SPELL_IMMOLATION, beneficial: true }),
      wraithForm: Object.freeze({ spell: SPELL_WRAITH_FORM, beneficial: true }),
      flameBlade: Object.freeze({ spell: SPELL_FLAME_BLADE, beneficial: true }),
      ironSkin: Object.freeze({ spell: SPELL_IRON_SKIN, beneficial: true }),
      enchantment_invisibility: Object.freeze({ spell: SPELL_INVISIBILITY, beneficial: true }),
      enchantment_magicImmunity: Object.freeze({ spell: SPELL_MAGIC_IMMUNITY, beneficial: true }),
      guardianWind: Object.freeze({ spell: SPELL_GUARDIAN_WIND, beneficial: true }),
      resistMagic: Object.freeze({ spell: SPELL_RESIST_MAGIC, beneficial: true }),
      righteousness: Object.freeze({ spell: SPELL_RIGHTEOUSNESS, beneficial: true }),
      blackChannels: Object.freeze({ spell: SPELL_BLACK_CHANNELS, beneficial: true }),
      eldritchWeapon: Object.freeze({ spell: SPELL_ELDRITCH_WEAPON, beneficial: true }),
      giantStrength: Object.freeze({ spell: SPELL_GIANT_STRENGTH, beneficial: true }),
      stoneSkin: Object.freeze({ spell: SPELL_STONE_SKIN, beneficial: true }),
      berserk: Object.freeze({ spell: SPELL_BERSERK, beneficial: true }),
      // Chaos Channels' options: `Random(3) - 1` is 0 Wings, 1 Fire Breath, 2 Armor (UC:133-136).
      ccFlight: Object.freeze({ spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 1 }),
      ccFireBreath: Object.freeze({ spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 2 }),
      ccDefense: Object.freeze({ spell: SPELL_CHAOS_CHANNELS, beneficial: true, draw: 3 }),
    }),
    // Marked globals the port executes as requests: the combat enchantments the globals frame
    // states for the whole battlefield, each cast by player 0, the wizard of card a's side
    // (CLAUDE.md, *Rulings*), through the store (`F402_Resolve_Combat_Enchantment`).
    globalRequests: Object.freeze({
      trueLight: Object.freeze({ spell: SPELL_TRUE_LIGHT, caster: 0 }),
      darkness: Object.freeze({ spell: SPELL_DARKNESS, caster: 0 }),
      warpReality: Object.freeze({ spell: SPELL_WARP_REALITY, caster: 0 }),
    }),
  }),
});

// The request list: the marked effects a click attempts, in the groups and the order it attempts
// them — immunities, then buffs, then debuffs. The calculator has no cast history, so the order
// within each group is an assumed cast order, declared here once and treated as a ruling rather
// than a derivation (CLAUDE.md, *Architecture*). The overland requests run before the combat
// loads and the combat requests after it, each in this order. Keys are the effects' calc keys.
// Where both cards mark one effect, card a's request comes first; that too is an assumed order.
// The support table's `requests` and `globalRequests` are the ones the port executes.
const DOS_REQUEST_ORDER = Object.freeze({
  'mom_1.31': Object.freeze({
    immunities: Object.freeze(['magicImmunity', 'guardianWind']),
    buffs: Object.freeze(['flameBlade', 'eldritchWeapon', 'immolation', 'holyWeapon',
      'trueSight', 'resistMagic', 'resistElements', 'elementalArmor', 'haste', 'bless', 'holyArmor',
      'invulnerability', 'ironSkin', 'lionheart', 'heroism', 'invisibility', 'wraithForm', 'fear',
      'stoneSkin', 'giantStrength', 'righteousness', 'ccDefense', 'ccFireBreath', 'ccFlight',
      'blackChannels', 'berserk', 'prayer', 'highPrayer', 'metalFires', 'blur', 'trueLight',
      'darkness']),
    // The user's condition on the no-roll-can-land curse Ruling (2026-09-29): "approve B, but we
    // need to make sure that all resistance-reducing curses land first". The debuffs that lower
    // a unit's resistance come first: Black Prayer (-2, 131:0x90800) and Mind Storm (-5,
    // 0x9096E), which roll no resistance check, then Warp Creature's Resistance outcome (0,
    // 0x90AC9), which rolls one; then the curses whose admission rolls against resistance.
    // True Light and Darkness, which lower a Death or a Life unit's resistance (0x905F5,
    // 0x904AB), are buffs and come before every debuff.
    debuffs: Object.freeze(['blackPrayer', 'mindStorm', 'warpResist', 'weakness', 'blackSleep',
      'shatter', 'vertigo', 'warpAttack', 'warpDefense', 'warpReality']),
  }),
});

// The card's shared-slot token for a `ranged_type`: for a conventional attack its class, and for
// a magic attack the realm `Battle_Unit_Attack_Magic_Realm` gives it (`combat.c`
// 131:0x9A7A9..0x9A84D); Thrown, the two Breaths and the three gazes by type (`combat.c`:84-89).
const DOS_SPECIAL_RANGED_TOKENS = Object.freeze({ [RAT_THROWN]: 'thrown',
  [RAT_FIRE_BREATH]: 'fire', [RAT_LIGHTNING_BREATH]: 'lightning',
  [RAT_STONING_GAZE]: 'gaze_stoning', [RAT_MULTIPLE_GAZE]: 'gaze_multiple',
  [RAT_DEATH_GAZE]: 'gaze_death' });
function dosRangedTypeToken(rangedType) {
  if (rangedType === RAT_NONE) return 'none';
  if (rangedType in DOS_SPECIAL_RANGED_TOKENS) return DOS_SPECIAL_RANGED_TOKENS[rangedType];
  const cls = RAT_CLASS(rangedType);
  if (cls === RAT_CLASS_BOULDER) return 'boulder';
  if (cls === RAT_CLASS_MISSILE) return 'missile';
  if (cls === RAT_CLASS_MAGIC) {
// ENGINE-CLAIM[translateRangedRealms]
// PROVENANCE[translateRangedRealms]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:35:cf4ab0cdb857e3fc2fb98537 | Reference docs/DOS reconstructed/combat.c@span:22:e75af0ad84433181ba29fac1
// `Battle_Unit_Attack_Magic_Realm` maps 1.31 types 30, 31, 33 and 36 to Chaos, 32 to Sorcery,
// and 34, 35, 37 and 38 to Nature.
    if ([30, 31, 33, 36].includes(rangedType)) return 'magic_c';
    if (rangedType === 32) return 'magic_s';
    if ([34, 35, 37, 38].includes(rangedType)) return 'magic_n';
  }
  throw new Error(`dosRangedTypeToken: ranged_type ${rangedType} has no card token.`);
}

// The pairs of squares of a city combat (conventions above): `{ a, b }`, in row order over the
// combat grid of the defender's square and then of the attacker's, of the kinds the cards' City
// positions name, whose `Range_To_Battle_Unit` distance is the click's.
const DOS_CITY_POSITION_NAMES = Object.freeze({ outside: 'outside the city',
  wall: 'on a wall square', inner: 'on an inner square' });

function dosCitySquareKind(cgx, cgy) {
  if (cgx < CITY_WALL_BOX_CGX_FIRST || cgx > CITY_WALL_BOX_CGX_LAST
      || cgy < CITY_WALL_BOX_CGY_FIRST || cgy > CITY_WALL_BOX_CGY_LAST) return 'outside';
  if ((cgx === WALL_PATCH_X_FIRST || cgx === WALL_PATCH_X_LAST)
      && (cgy === WALL_PATCH_Y_FIRST || cgy === WALL_PATCH_Y_LAST)) return 'inner';
  return 'wall';
}

// Rectangles partition the categories read by the native wall-box, wall-cell and gate
// tests (combat.c, F413/F442). A Chebyshev-distance shell has four axis-aligned faces;
// intersecting each face with two rectangles supplies its first row-ordered witness.
// No combat-grid square pairs are enumerated.
function dosCityPositionRegions(kind) {
  const x0 = CITY_WALL_BOX_CGX_FIRST, x1 = CITY_WALL_BOX_CGX_LAST;
  const y0 = CITY_WALL_BOX_CGY_FIRST, y1 = CITY_WALL_BOX_CGY_LAST;
  if (kind === 'outside') return [[0, 0, COMBAT_GRID_WIDTH - 1, y0 - 1],
    [0, y0, x0 - 1, y1], [x1 + 1, y0, COMBAT_GRID_WIDTH - 1, y1],
    [0, y1 + 1, COMBAT_GRID_WIDTH - 1, COMBAT_GRID_ROWS - 1]];
  if (kind === 'inner') return [[x0 + 1, y0 + 1, x1 - 1, y1 - 1]];
  if (kind !== 'wall') throw new Error(`Unknown city position ${kind}.`);
  const regions = [];
  const gx = CITY_GATE_CGX, gy = CITY_GATE_CGY;
  for (const r of [[x0, y0, x1, y0], [x0, y1, x1, y1],
    [x0, y0 + 1, x0, y1 - 1], [x1, y0 + 1, x1, y1 - 1]]) {
    if (gx < r[0] || gx > r[2] || gy < r[1] || gy > r[3]) regions.push(r);
    else {
      regions.push([gx, gy, gx, gy]);
      for (const part of [[r[0], r[1], r[2], gy - 1], [r[0], gy + 1, r[2], r[3]],
        [r[0], gy, gx - 1, gy], [gx + 1, gy, r[2], gy]]) {
        if (part[0] <= part[2] && part[1] <= part[3]) regions.push(part);
      }
    }
  }
  return regions;
}

function dosPositionPairOrder(p, q) {
  return p.b[1] - q.b[1] || p.b[0] - q.b[0] || p.a[1] - q.a[1] || p.a[0] - q.a[0];
}

function dosRectangleDistancePair(a, b, distance) {
  const axis = (amin, amax, bmin, bmax, delta) => {
    if (delta !== null) {
      const bv = Math.max(bmin, amin - delta);
      return bv <= Math.min(bmax, amax - delta) ? [bv + delta, bv] : null;
    }
    const bv = Math.max(bmin, amin - distance);
    if (bv > Math.min(bmax, amax + distance)) return null;
    return [Math.max(amin, bv - distance), bv];
  };
  const pairs = [];
  for (const [dx, dy] of [[distance, null], [-distance, null],
    [null, distance], [null, -distance]]) {
    const x = axis(a[0], a[2], b[0], b[2], dx);
    const y = axis(a[1], a[3], b[1], b[3], dy);
    if (x && y) pairs.push({ a: [x[0], y[0]], b: [x[1], y[1]] });
  }
  return pairs.sort(dosPositionPairOrder)[0] || null;
}

function* dosCitySquarePairs(attackerPosition, defenderPosition, distance) {
  const pairs = [];
  for (const a of dosCityPositionRegions(attackerPosition)) {
    for (const b of dosCityPositionRegions(defenderPosition)) {
      const pair = dosRectangleDistancePair(a, b, distance);
      if (pair) pairs.push(pair);
    }
  }
  yield* pairs.sort(dosPositionPairOrder);
}

// State a no-city pair at the native Chebyshev distance (`Range_To_Battle_Unit`, combat.c,
// 131:0x9B53F..0x9B585). The grid's coordinates are 0..20 by 0..21 (F426, battlefield grid
// writer 131:0xDB876..0xDB890); larger distances have no pair to state.
function dosOpenSquarePair(distance) {
  if (distance < COMBAT_GRID_WIDTH) return { a: [0, 0], b: [distance, 0] };
  if (distance < COMBAT_GRID_ROWS) return { a: [0, 0], b: [0, distance] };
  return null;
}

// The off-card contributions stated by each original side (CLAUDE.md, Rulings).
// Called after the native clear and before its provider scan; the native final fold follows.
function dosApplyReceivedBattlefieldBonuses(g) {
  for (const input of g.receivedBattlefieldBonuses) {
    for (const [field, value] of Object.entries(input.values)) {
      if (value > g[field].value[input.owner]) {
        putStated(g[field], 'value', value,
          `card ${input.side}:Received ${field === 'holy_bonus' ? 'holy bonus' : 'res. to all'}; ruling:off-card side maximum`,
          input.owner);
      }
    }
  }
}

function dosSupportTable(version) {
  return DOS_SUPPORT_TABLES[version] || null;
}

// The raw rows of a version's shipped `unit_types` table.
function dosShippedUnitTypeRows(version) {
  if (version === 'mom_1.31') return MOM131_UNIT_TYPES;
  throw new Error(`dosShippedUnitTypeRows: no unit_types table for ${version}.`);
}

function dosInteger(value, what) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || (typeof value === 'string' && value.trim() === '')) {
    throw new Error(`dosTranslateClick: ${what} is ${JSON.stringify(value)}, which is not an integer.`);
  }
  return n;
}

// Whether `value` fits the field of `layout` it is stated into.
function dosFitsField(layout, name, value) {
  const field = layout.fields[name];
  const span = 2 ** (8 * field.width);
  return field.sign === 's' ? value >= -span / 2 && value < span / 2 : value >= 0 && value < span;
}

// The card's ability controls that are not at their off value, as `{uiKey, key, label}`. The
// DOS special block's consumers and the gazes are left out: the block and the shared slot state
// them (`dosSpecial`, `rtbType`).
function dosMarkedControls(state) {
  const carried = new Set([...DOS_SPECIAL_CONSUMERS.map(([key]) => key), ...DOS_GAZE_KEYS]);
  const marked = [];
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!(uiKey in state.abilities)) continue;
    if (state.abilities[uiKey] === versionGatedClearedValue(def)) continue;
    if (def.source === 'ability' && carried.has(def.key) && def.key !== 'doomGaze') continue;
    marked.push({ uiKey, key: def.calcKey || def.key, label: def.label || uiKey });
  }
  return marked;
}

// The row fields a card's innate controls and DOS special block state: `{ field: bits }` over
// the fields the support table maps, and the special byte.
function dosStatedRowBits(state, table, innateKeys) {
  const bits = { Attribs_1: 0, Attribs_2: 0, Abilities: 0, attack_attributes: 0 };
  for (const key of innateKeys) {
    const [field, bit] = table.innate[key];
    bits[field] |= bit;
  }
  const special = state.dosSpecial;
  const magnitude = dosInteger(special.magnitude, 'the DOS special magnitude');
  if (magnitude < 0 || magnitude > 0xFF) {
    throw new Error(`dosTranslateClick: the DOS special magnitude ${magnitude} is not a byte.`);
  }
  // The block's magnitude is the byte; the row's field is signed (F398).
  const signed = magnitude >= 0x80 ? magnitude - 0x100 : magnitude;
  for (const [key, on] of Object.entries(special.flags || {})) {
    if (!on) continue;
    if (!table.specialFlags[key]) {
      throw new Error(`dosTranslateClick: the DOS special block states flag '${key}', which `
        + 'names no consumer the support table maps.');
    }
    if (signed <= 0 && table.specialFlagsPositiveOnly.includes(key)) continue;
    const [field, bit] = table.specialFlags[key];
    bits[field] |= bit;
  }
  return { bits, Spec_Att_Attrib: signed };
}

// The fields and bits the translation states, for comparing a roster row with its card.
function dosMappedRowMask(table) {
  const mask = { Attribs_1: 0, Attribs_2: 0, Abilities: 0, attack_attributes: 0 };
  for (const [field, bit] of [...Object.values(table.innate), ...Object.values(table.specialFlags)]) {
    mask[field] |= bit;
  }
  return mask;
}

// One card's unit: its `unit_types` row bytes, its `_UNITS` statement and its owning wizard's
// `Globals[]`, or the reasons it is unsupported.
function dosTranslateCard(state, table, version, side) {
  const reasons = [];
  const label = side === 'a' ? 'Attacker' : 'Defender';
  const unsupported = text => reasons.push(`${label}: ${text}`);
  const identity = state.identity || {};
  let hero = null;
  if (identity.isHero) {
    if (!Number.isInteger(identity.heroTypeId) || identity.heroTypeId !== identity.templateId) {
      unsupported('hero: no predefined native hero type states its initialization');
    } else {
      hero = dosHeroResolve(identity.heroTypeId, state.hero);
      if (!hero.supported) unsupported(hero.reason);
    }
  }
  if (identity.specialUnit && identity.specialUnit !== 'none') {
    unsupported(`special unit '${identity.specialUnit}'`);
  }
  if (!table.cityPosition.includes(state.cityPosition)) {
    throw new Error(`dosTranslateClick: side ${side} states city position `
      + `${JSON.stringify(state.cityPosition)}, which is none of ${table.cityPosition.join(', ')}.`);
  }
  if (!table.armor.includes(state.armor)) unsupported(`armor '${state.armor}'`);
  if (!(state.level in table.level)) {
    throw new Error(`dosTranslateClick: side ${side} states level ${JSON.stringify(state.level)}, `
      + `which is none of ${Object.keys(table.level).join(', ')}.`);
  }
  if (!(state.weapon in table.weapon)) {
    throw new Error(`dosTranslateClick: side ${side} states weapon ${JSON.stringify(state.weapon)}, `
      + `which is none of ${Object.keys(table.weapon).join(', ')}.`);
  }
  if (!(state.rtbType in table.rtbType)) {
    throw new Error(`dosTranslateClick: side ${side} states ranged type `
      + `${JSON.stringify(state.rtbType)}, which is none of ${Object.keys(table.rtbType).join(', ')}.`);
  }

  // The marked controls, by what the engine state makes of each.
  const innateKeys = [];
  let caster = false;
  let mutations = 0;
  const wizardGlobals = [];
  const wizardRetorts = [];
  const requests = [];
  const receivedBonuses = {};
  for (const [uiKey, field] of Object.entries(table.receivedBonuses)) {
    const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === uiKey);
    const value = numberControlEntry(abilityNumberRange(def), state.abilities[uiKey]);
    if (value === null) {
      throw new Error(`dosTranslateClick: side ${side} ${def.label} is outside its integer range.`);
    }
    receivedBonuses[field] = value;
  }
  for (const control of dosMarkedControls(state)) {
    if (control.uiKey in table.innate) innateKeys.push(control.uiKey);
    else if (control.uiKey in table.receivedBonuses) continue;
    else if (control.uiKey in table.requests) requests.push(control);
    else if (control.uiKey === 'caster') caster = true;
    else if (control.uiKey in table.mutations) mutations |= table.mutations[control.uiKey];
    else if (control.uiKey in table.wizardGlobals) wizardGlobals.push(table.wizardGlobals[control.uiKey]);
    else if (control.uiKey in table.wizardRetorts) wizardRetorts.push(table.wizardRetorts[control.uiKey]);
    else if (control.uiKey in table.unsupportedControls) {
      unsupported(`${control.label}: ${table.unsupportedControls[control.uiKey]}`);
    } else {
      throw new Error(`dosTranslateClick: side ${side} marks '${control.uiKey}', which the `
        + `${version} support table does not name.`);
    }
  }
  const stated = dosStatedRowBits(state, table, innateKeys);

// The DOS unit-type layout has no To Block field
// (`Reference docs/DOS reconstructed/F398.records.evidence.md`, *`unit_types`*).
// The gating pass states the modern control 0 here
  // (`applyVersionGating`, `card_state.js`).
  if (dosInteger(state.toBlkMod, `side ${side} To block`) !== 0) {
    throw new Error(`dosTranslateClick: side ${side} states To block ${state.toBlkMod}, which no `
      + 'DOS card offers.');
  }
  // A fixture input no DOS card states (`presetUnstatableDosInputs`, `card_state.js`).
  for (const input of state.unstatableInputs || []) {
    unsupported(`${input}: no DOS card states it`);
  }
  // The card's one To hit is the unit type's To_Hit, which serves every attack (UC:2308).
  const toHit = dosInteger(state.toHitMod, `side ${side} To hit`);
  if (toHit % 10 !== 0) unsupported(`To hit ${toHit}% is not a whole To_Hit step`);
  const damage = dosInteger(state.dmg, `side ${side} Damage Taken`);
  if (damage < 0) {
    throw new Error(`dosTranslateClick: side ${side} states Damage Taken ${damage}.`);
  }

  const roster = identity.templateId !== null && identity.templateId !== undefined;
  const templateId = identity.templateId;
  let row = null;
  let type;
  if (roster) {
    const shipped = dosShippedUnitTypeRows(version).find(r => r.type === templateId);
    if (!shipped) {
      throw new Error(`dosTranslateClick: side ${side} names roster template ${templateId}, which `
        + `the ${version} unit_types table does not have.`);
    }
    type = templateId;
    row = Uint8Array.from(shipped.bytes);
    const decoded = dosDecodeUnitTypeRow(row);
    // A roster card states its row; a card differing from it would be a different unit.
    if (dosRangedTypeToken(decoded.ranged_type) !== state.rtbType) {
      unsupported(`ranged type '${state.rtbType}' differs from the ${shipped.name} row's `
        + `${decoded.ranged_type}`);
    }
    const numbers = {
      Figures: dosInteger(state.figs, 'Figures'), Melee: dosInteger(state.atk, 'Melee'),
      Ranged: dosInteger(state.rtb, 'Ranged'), Defense: dosInteger(state.def, 'Defense'),
      Resist: dosInteger(state.res, 'Resistance'), Hits: dosInteger(state.hp, 'Hit Points'),
      To_Hit: toHit / 10,
    };
    for (const [field, value] of Object.entries(numbers)) {
      if (decoded[field] !== value) {
        unsupported(`${field} ${value} differs from the ${shipped.name} row's ${decoded[field]}`);
      }
    }
    const mask = dosMappedRowMask(table);
    for (const [field, bits] of Object.entries(stated.bits)) {
      const differs = ((decoded[field] & 0xFFFF) ^ bits) & mask[field];
      if (differs) {
        unsupported(`the card's ${field} 0x${bits.toString(16).toUpperCase()} differs from the `
          + `${shipped.name} row's in 0x${differs.toString(16).toUpperCase()}`);
      }
    }
    // The Caster control against the row, both ways: the roster statement marks it for a row
    // carrying either bit (`parseAbilitiesFromUnit`, the caster def's `rosterTokens`).
    if (caster && !(decoded.Attribs_1 & table.caster.bits)) {
      unsupported(`Caster is marked and the ${shipped.name} row carries neither Caster bit`);
    }
    if (!caster && (decoded.Attribs_1 & table.caster.bits)) {
      unsupported(`Caster is not marked and the ${shipped.name} row carries a Caster bit`);
    }
    // ENGINE-CLAIM[translateSpecialModifierReaders]
// PROVENANCE[translateSpecialModifierReaders]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/combat.c@span:22:ee199a1903786b19af4ced14 | Reference docs/DOS reconstructed/combat.c@span:23:2234f29ab73155b20f6f9dcf | Reference docs/DOS reconstructed/combat.c@span:21:a0b0d5d9a84bb893b2200abf | Reference docs/DOS reconstructed/combat.c@span:21:aefb67ee23d3dff6389ef494 | Reference docs/DOS reconstructed/combat.c@span:26:472a7ca2a700a9e31375faed | Reference docs/DOS reconstructed/combat.c@span:21:62d478bd475eb442f9dbc7b2 | Reference docs/DOS reconstructed/unitcalc.c@span:11:a5f993085ab58a75681a528b
// The special byte, as its readers read it. The touch riders and the gazes read
// `-abs((int8_t)Spec_Att_Attrib)` (`combat.c`, `BU_ProcessAttack`), so only its magnitude
// matters to them; Poison copies it (`unitcalc.c`, `Load_Battle_Unit`) and the side maxima
// compare it signed (`combat.c`, `Calc_Battlefield_Bonuses`).
    const signedReaders = (stated.bits.attack_attributes & ATT_POISON)
      || (stated.bits.Attribs_2 & (BU_ATTRIBS2_HOLY_BONUS | BU_ATTRIBS2_RESIST_ALL));
    const magnitudeReaders = (stated.bits.attack_attributes
      & (ATT_STONING_TOUCH | ATT_DEATH_TOUCH | ATT_LIFE_STEAL))
      || decoded.ranged_type >= RAT_STONING_GAZE;
    if ((signedReaders && stated.Spec_Att_Attrib !== decoded.Spec_Att_Attrib)
        || (magnitudeReaders
          && Math.abs(stated.Spec_Att_Attrib) !== Math.abs(decoded.Spec_Att_Attrib))) {
      unsupported(`the DOS special magnitude differs from the ${shipped.name} row's byte `
        + `${decoded.Spec_Att_Attrib}`);
    }
  } else {
    // The row index is chosen once both cards are known (`dosCustomUnitTypes`).
    type = null;
    const layout = DOS_LAYOUTS.unit_types;
    if (!(identity.baseRace in DOS_RACE_BYTES)) {
      throw new Error(`dosTranslateClick: side ${side} states base race `
        + `${JSON.stringify(identity.baseRace)}, which has no DOS race byte.`);
    }
    const values = {
      Melee: dosInteger(state.atk, 'Melee'), Ranged: dosInteger(state.rtb, 'Ranged'),
      ranged_type: table.rtbType[state.rtbType],
      To_Hit: toHit / 10, Defense: dosInteger(state.def, 'Defense'),
      Resist: dosInteger(state.res, 'Resistance'), race: DOS_RACE_BYTES[identity.baseRace],
      Hits: dosInteger(state.hp, 'Hit Points'), Figures: dosInteger(state.figs, 'Figures'),
      Abilities: (identity.baseFantastic ? UA_FANTASTIC : 0) | stated.bits.Abilities,
      Attribs_1: stated.bits.Attribs_1 | (caster ? table.caster.custom : 0),
      Attribs_2: stated.bits.Attribs_2,
      attack_attributes: stated.bits.attack_attributes,
      Spec_Att_Attrib: stated.Spec_Att_Attrib,
    };
    // The row's movement is some movement left (conventions above), as `Battle_Unit_Moves2`'s
    // store is stated (`DOS_MOVEMENT_LEFT`, `dos_combat.js`).
    values.Move_Halves = DOS_MOVEMENT_LEFT;
    // A ranged attack is `Battle_Unit_Has_Ranged_Attack`'s (`combat.c`:2802-2807); without a
    // Caster bit the row carries 4 ammunition (CLAUDE.md, *Rulings*), and otherwise none.
    values.ammo = values.ranged_type > RAT_RANGED_FLOOR && values.ranged_type < RAT_THROWN
      && !(values.Attribs_1 & USA_CASTER_MASK) ? DOS_CUSTOM_AMMO : 0;
    row = new Uint8Array(layout.stride);
    for (const [name, value] of Object.entries(values)) {
      if (!dosFitsField(layout, name, value)) {
        unsupported(`${name} ${value} does not fit the engine's ${layout.fields[name].width}-byte field`);
        continue;
      }
      const field = layout.fields[name];
      let raw = value < 0 ? value + 2 ** (8 * field.width) : value;
      for (let i = 0; i < field.width; i++) { row[field.offset + i] = raw & 0xFF; raw >>= 8; }
    }
    if (values.Hits < 1) unsupported(`Hit Points ${values.Hits}`);
    if (values.Figures < 1) unsupported(`Figures ${values.Figures}`);
  }
  // `BU_ApplyDamage` saturates the regular-damage byte at 200 and still takes the figures off the
  // whole amount (131:0x873F8, 0x8747E), and the combat readers take the unit's damage from the
  // one total.
  if (damage > BU_DAMAGE_CEILING) {
    unsupported(`Damage Taken ${damage} is more than the ${BU_DAMAGE_CEILING} a battle record's `
      + 'damage byte holds (BU_ApplyDamage, 131:0x873F8)');
  }
  // The XP the card's base experience states (conventions above).
  const level = hero && hero.supported ? hero.rank.level : table.level[state.level];
  const xp = hero && hero.supported ? hero.rank.xp : TBL_EXPERIENCE[level];
  return {
    reasons,
    roster,
    fantastic: !!identity.baseFantastic,
    type,
    row,
    hero,
    unit: {
      level,
      xp,
      mutations: table.weapon[state.weapon] | mutations,
      damage,
    },
    wizardGlobals,
    wizardRetorts,
    receivedBonuses,
    requests,
  };
}

// The click's requests, in the request list's order: a card's `{ key, side, spell, beneficial }`,
// with `draw` for a Warp Creature outcome, and a marked global's `{ key, side: null, spell,
// caster }`.
function dosOrderedRequests(version, table, cards, globalKeys) {
  const order = DOS_REQUEST_ORDER[version];
  const listed = [...order.immunities, ...order.buffs, ...order.debuffs];
  const requests = [];
  const marked = [...globalKeys, ...cards.a.requests.map(control => control.key),
    ...cards.b.requests.map(control => control.key)];
  for (const key of marked) {
    if (!listed.includes(key)) {
      throw new Error(`dosTranslateClick: the ${version} request list does not place '${key}'.`);
    }
  }
  for (const key of listed) {
    if (globalKeys.includes(key)) {
      requests.push({ key, side: null, ...table.globalRequests[key] });
    }
    for (const side of ['a', 'b']) {
      const control = cards[side].requests.find(marked => marked.key === key);
      if (control) {
        requests.push({ key, side, ...table.requests[control.uiKey] });
      }
    }
  }
  return requests;
}

// The click's translation: `{ supported: false, unsupported: [...] }`, or the engine state and
// the combat routine's arguments.
function dosTranslateClick(stateA, stateB, globals, projectionCache, preparation) {
  if (!globals || typeof globals.version !== 'string') {
    throw new Error('dosTranslateClick: globals state no version.');
  }
  const version = globals.version;
  const table = dosSupportTable(version);
  if (!table) {
    return { supported: false, unsupported: [`${version} is not ported yet`] };
  }
  if (!(globals.cityWalls in table.cityWalls)) {
    throw new Error(`dosTranslateClick: city walls ${JSON.stringify(globals.cityWalls)} is none `
      + `of ${Object.keys(table.cityWalls).join(', ')}.`);
  }
  const cards = preparation ? preparation.cards : {
    a: projectionCache ? projectionCache.card(stateA, table, version, 'a')
      : dosTranslateCard(stateA, table, version, 'a'),
    b: projectionCache ? projectionCache.card(stateB, table, version, 'b')
      : dosTranslateCard(stateB, table, version, 'b'),
  };
  const water = !preparation && Object.values(cards).some(card => card.row
    && (dosDecodeUnitTypeRow(card.row).Move_Flags & MV_SAILING));
  // Sailing states water; stale city controls do not state a city or a city effect there.
  // Keep the caller's globals intact, including for the matrix's other matchups.
  if (water) {
    globals = { ...globals, cityWalls: 'none', wallOfFire: false, wallOfDarkness: false,
      cloudOfShadow: false, heavenlyLight: false, realmWard: 'none', spellWard: 'none' };
  }
  const reasons = [];
  for (const [field, [off, why]] of Object.entries(table.offGlobals)) {
    const value = globals[field];
    const isOff = typeof off === 'number' ? dosInteger(value, field) === off : value === off;
    if (!isOff) reasons.push(`Globals: ${field}: ${why}`);
  }
  const globalKeys = Object.keys(table.globalRequests).filter(field => {
    if (typeof globals[field] !== 'boolean') {
      throw new Error(`dosTranslateClick: global ${field} is ${JSON.stringify(globals[field])}, `
        + 'not a boolean.');
    }
    return globals[field];
  });
  if (!(globals.nodeAura in table.nodeAura)) {
    throw new Error(`dosTranslateClick: node aura ${JSON.stringify(globals.nodeAura)} is none of `
      + `${Object.keys(table.nodeAura).join(', ')}.`);
  }
  for (const side of ['a', 'b']) {
    const cross = (globals.perSide || {})[side] || {};
    if (cross.eyeOfHeaven) reasons.push(`Globals: side ${side} Eye of Heaven: no 1.31 engine field`);
  }
  if (!table.strategicDefender.includes(globals.strategicDefender)) {
    throw new Error(`dosTranslateClick: strategic defender ${JSON.stringify(globals.strategicDefender)} `
      + `is none of ${table.strategicDefender.join(', ')}.`);
  }
  // The city, inferred from the controls that state one (conventions above).
  const wallsWord = table.cityWalls[globals.cityWalls];
  const inCity = !water && (preparation ? globalsStateCity(globals, 'outside', 'outside')
    : globalsStateCity(globals, stateA.cityPosition, stateB.cityPosition));
  reasons.push(...cards.a.reasons, ...cards.b.reasons);
  if (!preparation) dosCustomUnitTypes(version, cards);
  // The card's ranged tick states the click's distance, and a melee click is at distance 1. Which
  // exchange the click makes is the engine's (`Battle_Unit_Attack`, `dos_attack.js`).
  const distance = globals.rangedCheck
    ? dosInteger(globals.rangedDist, 'Ranged attack distance') : 1;
  if (distance < 1) throw new Error(`dosTranslateClick: Ranged attack distance ${distance} is below 1.`);
  const positions = inCity ? { a: stateA.cityPosition, b: stateB.cityPosition } : null;
  const openSquares = positions ? null : dosOpenSquarePair(distance);
  // No pair of squares of the stated kinds lies at the click's distance: the click is refused.
  const positionRefusal = positions
    && dosCitySquarePairs(positions.a, positions.b, distance).next().done
    ? `no square ${DOS_CITY_POSITION_NAMES[stateA.cityPosition]} lies ${distance} `
      + `square${distance === 1 ? '' : 's'} from one ${DOS_CITY_POSITION_NAMES[stateB.cityPosition]}`
    : !positions && !openSquares
      ? `no pair of combat grid squares realizes distance ${distance}: columns 0..${COMBAT_GRID_WIDTH - 1} `
        + `and rows 0..${COMBAT_GRID_ROWS - 1} allow at most distance `
        + `${Math.max(COMBAT_GRID_WIDTH - 1, COMBAT_GRID_ROWS - 1)} `
        + '(Range_To_Battle_Unit, 131:0x9B53F..0x9B585; grid bounds, 131:0xDB876..0xDB890)'
      : null;
  if (reasons.length) return { supported: false, unsupported: reasons };

  const g = dosNewEngineState(table.build, version, [cards.a, cards.b]);
  const defenderPlayer = globals.strategicDefender === 'a' ? 0 : 1;
  const attackerPlayer = 1 - defenderPlayer;
  // The combat square and the two units standing on it. The attacker's unit is the combat
// routine's list; the defender's is found by the loader on the square
// (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`, terms L and S).
  const square = { wx: 10, wy: 10, wp: 0 };
  g.combat_square = square;
  putStated(g.grid, 'square', water ? 0 : 1, 'convention:combat square');
  for (const [side, i] of Object.entries(DOS_CARD_UNIT)) {
    const unit = g._UNITS[i];
    const card = cards[side];
    if (preparation && side !== preparation.side) {
      putStated(unit, 'wx', -1, 'translation:no other unit is present during preparation');
      putStated(unit, 'owner_idx', i, 'convention:card side');
      for (const index of card.wizardGlobals) {
        putStated(g.players[i], 'Globals', 1, `fixed side ${side}:owning wizard`, index);
      }
      continue;
    }
    putStated(unit, 'wx', square.wx, 'convention:combat square');
    putStated(unit, 'wy', square.wy, 'convention:combat square');
    putStated(unit, 'wp', square.wp, 'convention:combat square');
    putStated(unit, 'owner_idx', i, 'convention:card side');
    g.receivedBattlefieldBonuses.push({ side, owner: i, values: card.receivedBonuses });
    putStated(unit, 'type', card.type, side === 'a' ? 'card a:unit' : 'card b:unit');
    // ENGINE-CLAIM[heroStartingRecords]
    // PROVENANCE[heroStartingRecords]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/hero_init.c@span:40:f0957da00c011197b3f42b75 | Reference docs/DOS reconstructed/hero_init.c@span:21:9a5863f28579719269130aac | Reference docs/DOS reconstructed/unitcalc.c@span:11:63eb8b20ff754ea52b5d541b
    putStated(unit, 'Hero_Slot', card.hero ? 0 : HERO_SLOT_NONE, `card ${side}:hero identity`);
    if (card.hero) {
      const heroRecord = dosNewRecord('s_HERO');
      putStated(heroRecord, 'abilities', card.hero.abilities,
        `card ${side}:fixed hero talents and stated random outcome`);
      putStated(heroRecord, 'CastingSkill', card.hero.CastingSkill,
        `card ${side}:fixed hero casting skill and stated random outcome`);
      g._HEROES2[i][card.type] = heroRecord;
      const slot = dosNewRecord('hero_slots');
      putStated(slot, 'unit_idx', i, `card ${side}:owned hero slot`);
      for (let item = 0; item < HERO_ITEM_SLOTS; item++) {
        putStated(slot, 'Items', ITEM_SLOT_EMPTY, 'convention:hero equipment is empty', item);
      }
      g.players[i].Heroes[0] = slot;
    }
    const experienceControl = card.hero ? 'hero rank' : 'level';
    putStated(unit, 'Level', card.unit.level, `card ${side}:${experienceControl}`);
    putStated(unit, 'XP', card.unit.xp, `card ${side}:${experienceControl}`);
    putStated(g.players[i], 'warlord', card.wizardRetorts.includes('warlord') ? 1 : 0,
      `card ${side}:owning wizard's Warlord retort`);
    putStated(unit, 'mutations', card.unit.mutations, `card ${side}:weapon and undead`);
    putStated(unit, 'Damage', 0, 'ruling:the unit enters the combat undamaged');
    // The side's wizard is the unit's owner, player `i` (convention above).
    for (const index of card.wizardGlobals) {
      putStated(g.players[i], 'Globals', 1, `card ${side}:owning wizard`, index);
    }
  }
  // Card A's side is player 0, the human player (CLAUDE.md, *Rulings*; conventions above).
  const humanUnit = g._UNITS[DOS_CARD_UNIT.a];
  if (humanUnit.owner_idx !== HUMAN_PLAYER_IDX || g.DGROUP.g_BD8C !== HUMAN_PLAYER_IDX
      || PLAYER0_CHAOS_SURGE_PLAYER !== HUMAN_PLAYER_IDX) {
    throw new Error(`dosTranslateClick: card a's unit is player ${humanUnit.owner_idx}'s, g_BD8C `
      + `is ${g.DGROUP.g_BD8C} and the human player is ${HUMAN_PLAYER_IDX}; the Ruling that card A's `
      + 'side is player 0, the human player, requires all three to be player 0.');
  }
  // 1.31 reads player 0's Chaos Surge byte for the units of both sides (UC:2519-2539).
  if (typeof globals.chaosSurgeHeld !== 'boolean') {
    throw new Error(`dosTranslateClick: chaosSurgeHeld is ${JSON.stringify(globals.chaosSurgeHeld)}, `
      + 'which is not a boolean.');
  }
  if (globals.chaosSurgeHeld) {
    putStated(g.players[PLAYER0_CHAOS_SURGE_PLAYER], 'Globals', 1,
      'globals:player 0 holds Chaos Surge', OE_CHAOS_SURGE);
  }
  const node = table.nodeAura[globals.nodeAura];
  if (node !== null) {
    const row = dosNewRecord('nodes');
    putStated(row, 'wp', square.wp, 'globals:node aura');
    putStated(row, 'count', 1, 'globals:node aura');
    putStated(row, 'wx', square.wx, 'globals:node aura', 0);
    putStated(row, 'wy', square.wy, 'globals:node aura', 0);
    putStated(row, 'node_type', node, 'globals:node aura');
    putStated(row, 'unknown_00', 0, 'convention:the node is not on the combat square');
    putStated(row, 'unknown_01', 0, 'convention:the node is not on the combat square');
    g.nodes.push(row);
  }
  if (!inCity) {
    putStated(g.DGROUP, 'g_9284', 0, 'convention:no control states a city');
    putStated(g.DGROUP, 'num_cities', 0, 'convention:no control states a city');
  } else {
    const city = dosNewRecord('_CITIES');
    putStated(city, 'wx', square.wx, 'convention:the city is on the combat square');
    putStated(city, 'wy', square.wy, 'convention:the city is on the combat square');
    putStated(city, 'wp', square.wp, 'convention:the city is on the combat square');
    putStated(city, 'unknown_14', 1, 'convention:the city record\'s byte +0x14 is 1');
    putStated(city, 'city_walls', wallsWord === null ? -1 : 1, 'globals:city walls');
    for (let k = 0; k < city.city_enchantments.length; k++) {
      if (k === CITY_ENCHANT_WALL_OF_FIRE) {
        putStated(city, 'city_enchantments', globals.wallOfFire ? 1 : 0, 'globals:wall of fire', k);
      } else if (k === CITY_ENCHANT_WALL_OF_DARKNESS) {
        putStated(city, 'city_enchantments', globals.wallOfDarkness ? 1 : 0,
          'globals:wall of darkness', k);
      } else if (k === CITY_ENCHANT_CLOUD_OF_SHADOW) {
        putStated(city, 'city_enchantments', globals.cloudOfShadow ? 1 : 0,
          'globals:cloud of shadow', k);
      } else if (k === CITY_ENCHANT_HEAVENLY_LIGHT) {
        putStated(city, 'city_enchantments', globals.heavenlyLight ? 1 : 0,
          'globals:heavenly light', k);
      } else {
        putStated(city, 'city_enchantments', 0, 'convention:the city has no other enchantment', k);
      }
    }
    g._CITIES.push(city);
    putStated(g.DGROUP, 'num_cities', 1, 'convention:the city is on the combat square');
    putStated(g.DGROUP, 'g_9284', 1, 'convention:an overland move into an enemy city');
    putStated(g.DGROUP, 'g_9286', 0, 'convention:an overland move into an enemy city');
  }
  if (preparation) g.unitPreparation = true;
  return {
    supported: true,
    cards,
    states: { a: stateA, b: stateB },
    g,
    args: { L: attackerPlayer, S: defenderPlayer,
      list: preparation && DOS_CARD_UNIT[preparation.side] !== attackerPlayer ? [] : [attackerPlayer], square },
    click: { attacker: 'a', distance, positions, openSquares, positionRefusal, wallsWord,
      // The loader places the strategic attacker's unit first (F399).
      units: { a: attackerPlayer === 0 ? 0 : 1, b: attackerPlayer === 0 ? 1 : 0 } },
    unitRecords: preparation ? { [preparation.side]: DOS_CARD_UNIT[preparation.side] } : DOS_CARD_UNIT,
    clickDamage: { a: cards.a.unit.damage, b: cards.b.unit.damage },
    requests: dosOrderedRequests(version, table, cards, globalKeys),
  };
}

// Fixed side settings carry no unit identity, innate ability, or unit-targeted request.
// Combat enchantments still execute in the shared request order: F402's store recalculates
// every active unit, even when its caster is the other side.
function dosIsCombatEnchantmentControl(table, control) {
  const request = table.requests[control.uiKey];
  if (!request) return false;
  const type = dosSpellField({ build: table.build }, request.spell, 'type');
  return type === SPELL_CLASS_UNKNOWN_0A || type === SPELL_CLASS_UNKNOWN_15;
}

function dosCreatePreparationContext(stateA, stateB, globals) {
  const table = dosSupportTable(globals.version);
  if (!table) return { supported: false, unsupported: [`${globals.version} is not ported yet`] };
  const sides = {};
  for (const [side, state] of [['a', stateA], ['b', stateB]]) {
    const controls = dosMarkedControls(state);
    sides[side] = {
      cityPosition: state.cityPosition,
      wizardGlobals: controls.filter(c => c.uiKey in table.wizardGlobals)
        .map(c => table.wizardGlobals[c.uiKey]),
      requests: controls.filter(c => dosIsCombatEnchantmentControl(table, c)),
    };
  }
  return dosFreezePrepared({ supported: true, globals: dosCopyPreparedValue(globals), sides });
}

function dosTranslatePreparation(state, side, context) {
  if (!context.supported) return context;
  if (!(side in DOS_CARD_UNIT)) throw new Error(`Preparation: unknown side ${side}.`);
  const { globals } = context;
  const table = dosSupportTable(globals.version);
  const card = dosTranslateCard(state, table, globals.version, side);
  if (!card.roster) {
    card.type = DOS_CUSTOM_UNIT_TYPES[globals.version][card.fantastic ? 'fantastic' : 'normal']
      [DOS_CARD_UNIT[side]];
  }
  const cards = {};
  const states = {};
  for (const name of ['a', 'b']) {
    const fixed = context.sides[name];
    states[name] = { cityPosition: fixed.cityPosition };
    cards[name] = name === side ? { ...card, wizardGlobals: fixed.wizardGlobals,
      requests: [...card.requests.filter(c => !dosIsCombatEnchantmentControl(table, c)),
        ...fixed.requests] }
      : { ...fixed, reasons: [], row: null, roster: true, unit: { damage: 0 } };
  }
  const translation = dosTranslateClick(states.a, states.b, globals, null, { cards, side });
  if (translation.supported) {
    translation.click.units = { [side]: 0 };
    translation.clickDamage = { [side]: card.unit.damage };
    translation.side = side;
  }
  return translation;
}

// The shipped rows a custom card's row overwrites (conventions above), per Fantastic control:
// side a's, then side b's. MoM 1.31: two Settlers rows (44, 87) below Magic Spirit's row, which
// the 1.31 roster (`units_mom.js`) does not offer; Skeletons (165) and Ghouls (166) at or above
// it, where the roster offers every row (`Unit rosters/MoM 1.31 unit data.txt`).
const DOS_CUSTOM_UNIT_TYPES = Object.freeze({
  'mom_1.31': Object.freeze({ normal: Object.freeze([44, 87]), fantastic: Object.freeze([165, 166]) }),
});

// Gives each custom card its row index (conventions above).
function dosCustomUnitTypes(version, cards) {
  const candidates = DOS_CUSTOM_UNIT_TYPES[version];
  if (!candidates) {
    throw new Error(`dosCustomUnitTypes: ${version} names no custom unit_types rows.`);
  }
  for (const [side, other] of [['a', 'b'], ['b', 'a']]) {
    const card = cards[side];
    if (card.roster) continue;
    const [own, others] = side === 'a' ? [0, 1] : [1, 0];
    const rows = candidates[card.fantastic ? 'fantastic' : 'normal'];
    // A roster card on this side's Fantastic candidate: the custom card takes the other one.
    card.type = card.fantastic && cards[other].roster && cards[other].type === rows[own]
      ? rows[others] : rows[own];
  }
}

// A fresh engine state for one click: the records the combat-entry routines allocate, zeroed,
// the `unit_types` table the click reads, and the DGROUP words the path reads before writing.
// The shipped table, as bytes and as decoded read-only rows, built once per version, with one zero
// row after it for the load's two-byte over-copy (`unitcalc.c`, `Load_Battle_Unit`,
// 131:0x8EAC1..0x8EAEA).
const DOS_UNIT_TYPE_TABLES = {};
function dosUnitTypeTable(version) {
  if (!DOS_UNIT_TYPE_TABLES[version]) {
    const stride = DOS_LAYOUTS.unit_types.stride;
    const shipped = dosShippedUnitTypeRows(version);
    const rowCount = shipped.length;
    const bytes = new Uint8Array((rowCount + 1) * stride);
    for (const r of shipped) bytes.set(r.bytes, r.type * stride);
    const rows = [];
    for (let t = 0; t < rowCount; t++) {
      rows[t] = dosDecodeUnitTypeRow(bytes.subarray(t * stride, (t + 1) * stride));
    }
    DOS_UNIT_TYPE_TABLES[version] = Object.freeze({ bytes, rows: Object.freeze(rows) });
  }
  return DOS_UNIT_TYPE_TABLES[version];
}

// The combat grid begins unstated; FUN_6D3EE overwrites every cell before the handler reads it.
function dosNewCombatGrid() {
  return Array.from({ length: COMBAT_GRID_ROWS }, () => {
    const row = dosNewRecord('combat_grid');
    row.cell.fill(null);
    return row;
  });
}

function dosNewEngineState(build, version, cards) {
  const stride = DOS_LAYOUTS.unit_types.stride;
  const table = dosUnitTypeTable(version);
  const bytes = Uint8Array.from(table.bytes);
  const rows = table.rows.slice();
  for (const card of cards) {
    if (card.roster || !card.row) continue;
    bytes.set(card.row, card.type * stride);
    rows[card.type] = dosDecodeUnitTypeRow(card.row);
  }
  const g = {
    build,
    version,
    unit_types_bytes: bytes,
    unit_types: rows,
    DGROUP: dosNewRecord('DGROUP'),
    _UNITS: [dosNewRecord('_UNITS'), dosNewRecord('_UNITS')],
    BATTLE_UNIT: Array.from({ length: DOS_BATTLE_UNIT_SLOTS }, () => dosNewRecord('BATTLE_UNIT')),
    players: Array.from({ length: 6 }, () => dosNewRecord('players')),
    _HEROES2: Array.from({ length: 6 }, () => []),
    battlefield: dosNewRecord('battlefield'),
    combat_enchantments: dosNewRecord('combat_enchantments'),
    holy_bonus: dosNewRecord('holy_bonus'),
    resistance_to_all: dosNewRecord('resistance_to_all'),
    leadership_bonus: dosNewRecord('leadership_bonus'),
    receivedBattlefieldBonuses: [],
    grid: dosNewRecord('grid'),
    combat_grid: dosNewCombatGrid(),
    move_cost_map: dosNewRecord('move_cost_map'),
    path_cost: dosNewRecord('path_cost'),
    g_D144: dosNewRecord('g_D144'),
    vortices: [],
    nodes: [],
    _CITIES: [],
    table_9CC0: [],
    table_9CC4: [],
    table_9CC8: [],
    special_type_word: 0x00BE,
  };
  for (const player of g.players) player.Heroes = [];
  putStated(g.DGROUP, 'num_players', 2, 'convention:two players');
  putStated(g.DGROUP, 'g_BD92', 2, 'convention:two units');
  putStated(g.DGROUP, 'g_709C', 0, 'convention:g_709C holds its file-image 0');
  putStated(g.DGROUP, 'g_D380', 0, 'ruling:incoming battlefield-builder word holds file-image0');
  putStated(g.DGROUP, 'g_D382', 0, 'ruling:incoming battlefield-builder word holds file-image0');
  putStated(g.battlefield, 'walled', 0, 'convention:walled is 0 before the battlefield builder');
  return g;
}
