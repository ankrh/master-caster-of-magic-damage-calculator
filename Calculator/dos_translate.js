// --- Card state and globals into DOS engine state ---
//
// The fixed settings are checked and translated once per context (`dosCreatePreparationContext`),
// and each card into the native module's preparation input (`dosTranslateCard`,
// `dosPreparationInput`): NativePreparation's source, from which the module states the card's
// private engine records (`native/translate.c`). Matchup geometry and participation are queried
// separately, in the native click's admission.
//
// **The support table.** Each version has one, below, and it declares every control and value
// the port executes: its control sections are views of the version's control table
// (`dosControlSections`; `control_tables.js`), and the rest states the values of the card's and
// the globals' other fields. An input outside it makes the translation return `unsupported` with
// the list of what fell outside, rather than throw: the port does not execute it yet. A value that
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
//     branches for a player other than the human, so the translation (`native/translate.c`)
//     halts rather than state such a state. Any other read that treats player 0 specially is decided case by case (CLAUDE.md,
//     *Rulings*). Card a's unit makes the click, as the tactical attacker.
//     Card b's side is the strategic defender, and card a's the strategic attacker (CLAUDE.md,
//     *Rulings*), save where CoM 1's Overland defender control (`strategicDefender`) states card
//     a's: the combat routine's arguments make `_combat_attacker_player` player 0 and
//     `_combat_defender_player` player 1, or the reverse (`native/prepare.c`). The combat
//     routine's list is the
//     strategic attacker's unit, and the loader finds the strategic defender's on the square
//     (F399, terms L and S), so the battle units are in that order;
//   - a custom card is a shipped `unit_types` row replaced by the card's row
//     (`DOS_CUSTOM_UNIT_TYPES`), so the engine's tests of the type byte read a real row index.
//     The row's bytes the card does not state are 0, save Move_Halves, which is 1 so that the
//     unit has movement left (CLAUDE.md, *Rulings*, the custom card's `unit_types` row):
//     `Unit_Moves2` reads it (131:0x985B2) for
//     `BU_Construct`'s movement store (0x8F2B2), which the click handler tests (0x6D299). Past
//     `Load_Battle_Unit`'s row copy, the ported routines read no other unstated byte save CP
//     1.60's loader's read of Transport, for a unit that is not Non-Corporeal on a square whose
//     class is not 6 (160:0x761F7), where 0 sets nothing aside. The engine's beyond them read
//     only Transport (the 1.31 loader, 131:0x761CF, for a sailing unit in a city combat, which
//     the Sailing deviation refuses; `Unit_Moves2`, `Battle_Unit_Moves2`) and the upkeep byte
//     +0x0C, into a battle-record field the click does not read (131:0x96264).
//     The engine's tests of a type range answer from the card's Fantastic control (CLAUDE.md,
//     *Rulings*): a non-Fantastic card's row is below Magic Spirit's, and a Fantastic card's at
//     or above it, which is what `Calc_Unit_Level`'s two tests read (131:0x9764A, 0x977EF): the
//     first reads the bound from SPELLDAT record 201's word +0x20 (`DOS_SPELL_DATA_131`), the
//     second compares with its own immediate. No candidate row is the one a ported equality test names: Floating Island's, the
//     loader's and the per-side status pass's, which the matchup's admission tests
//     (`special_type_word`, below). No candidate is a hero's or a ship's row. Each side keeps a fixed candidate in its private unit-type table;
//     matchup readers resolve that row per unit, even when native type ids coincide.
//   - the unit's XP is `TBL_Experience[level]` for the base experience the card states, Normal
//     to Elite: the least XP of that level, the value `Create_Unit` gives a unit built at it
//     (`unitcalc.c`, 131:0x97D6D..0x97DD1). `Calc_Unit_Level` is the one ported reader of XP and
//     reads only which threshold band the XP is in, so every XP of the band gives its result.
//     `_UNITS[].Level` is stated as the same level; preparation (`prepare_unit`,
//     `native/prepare.c`) stores `Calc_Unit_Level`'s return, the stored level at the click
//     (CLAUDE.md, *Rulings*), save on a unit summoned during the combat (below);
//   - a unit of a type at or above Magic Spirit's row (a roster unit's own row, or a
//     Fantastic custom card's), is stated as the game creates every unit of such a type, whatever
//     the card's Level and Weapon state (`native/translate.c`): `_UNITS[].Level` 0, XP 0 and
//     weapon quality 0. `Create_Unit` stores Level 0, XP 0 and mutations 0 (`unitcalc.c`,
//     131:0x97C9A, 0x97CAC, 0x97CFC). `Calc_Unit_Level` returns the stored level for such a type
//     (131:0x9765B), and every other writer of the stored level stores 0, keeps it for such a
//     type, or writes a hero's or a mercenary's (F505, answer 4), whose type draw rejects a
//     Fantastic one (131:0xC186B). Weapon quality and Alchemy's magic weapons are written only on
//     `Create_Unit`'s city path (131:0x97DEA, 0x97F77), which only city production takes
//     (131:0xBC908); a city's unit list admits only rows of the city's race or Generic
//     (131:0x422BD, 0x423FA..0x42412), never a Fantastic row's realm race. A unit that Chaos
//     Channels, Black Channels or Undead makes Fantastic keeps its type row, so this does not
//     apply to it;
//   - a roster card of a row the game also makes from a normal unit in place
//     (`UT_IN_PLACE_FANTASTIC_ROWS`, `dos_records.js`: Zombies and Werewolves) is stated as a High
//     Men Spearmen unit (`UT_HIGH_MEN_SPEARMEN`) at the card's Level and Weapon, which the row's
//     conversion then makes the card's unit (CLAUDE.md, *Rulings*: a card that states an
//     already-converted unit; `in_place_conversion`, `native/prepare.c`): its stores leave the
//     card's weapon quality at level 0 and XP 0. A card marking Combat Summoned states no in-place
//     conversion: its unit is the row itself, as the summon's `Create_Unit` makes it (below);
//   - a custom card names no special unit: no DOS version offers one on a custom card
//     (`specialUnitCustomAllowed`, `card_state.js`), and a roster card's special unit is its own
//     template's (`specialUnitForRoster`);
//   - a CoM 1 card marking Combat Summoned states a unit the resolver's class-0 case created
//     during the combat, `Create_Unit(type, owner, 0, 0, 9, 2000)` (com1:0x82F04..0x82F21): its
//     persistent record is at (0, 0) on plane 9, at level 0 with XP 0 and no weapon quality,
//     whatever the card's Level and Weapon state, as Create_Unit's no-city path leaves it
//     (F449.5c). No `Calc_Unit_Level` store reaches it before the click, so preparation keeps
//     that level 0, which only `BU_Apply_Level_Bonus`'s Heroism floor raises (com1:0x8F8EE;
//     CLAUDE.md, *Rulings*). Preparation then runs the case's placement and exit after the combat start
//     (`native/prepare.c`). The combat start therefore loads no unit; in the game the summon
//     appends the unit past every slot the combat start rebuilds, so the port makes no
//     combat-start rebuild with no unit loaded (`com1_no_battle_unit_loaded`,
//     `native/combat_start.c`; F841.com1-summon-vacant-slot.evidence.md). In MoM 1.31 and CP 1.60
//     a roster card of a type that exists only as a combat summon (`UT_COMBAT_SUMMON_ROWS`, not a
//     hero) states such a unit likewise (`card_summoned_in_combat`, `native/translate.c`), made by
//     the class-0 case or, for a Demon, the Demon Lord's summon, whose `Create_Unit` has the
//     same arguments (131:0x82EFF..0x82F21, 0x87C67..0x87C91; F847.mom-combat-summon.evidence.md);
//   - a CoM 1 card's Armor Orihalcon states that `City_Best_Weapon` granted the unit Orihalcon,
//     which `Create_Unit` stores as `UE_ORIHALCON` (com1:0xED376, 0x97DEE..0x97DF2; F290), with
//     the weapon quality the card states (CLAUDE.md, *Rulings*). The grant is made only with a
//     weapon quality, on the city path that only city production takes (com1:0xBC908; every other
//     caller passes no city), so the mark is refused on a unit stated with none: a Fantastic-type
//     unit, a combat-summoned one, a hero and one whose Weapon is Normal (`native/translate.c`).
//     A Werewolves card's unit, stated as High Men Spearmen, keeps it until Lycanthropy's own
//     stores clear it (com1:0xADA71);
//   - each owner's `warlord` byte is 1 when the card marks the owning wizard's Warlord retort
//     and 0 otherwise: `Calc_Unit_Level` tests it `> 0` (131:0x977BA) and is its one located
//     reader (F505, answer 5); CoM 1's `tactician` and `guardian` bytes likewise for its
//     Tactician and Guardian retorts, which `BU_Apply_Battlefield_Effects` tests `!= 0`
//     (com1:0x90AA0, 0x90582), and no other player holds a retort;
//   - a custom card's row carries no Caster bit (`USA_CASTER_MASK`, `dos_globals.h`) in MoM 1.31
//     and CP 1.60, whose cards have no Caster control, and in CoM 1 carries `USA_CASTER_20` where
//     the card marks Caster: its one-control row of two bits, of which the click's path reads only
//     whether the `mana_max` they give is 0 (`COM1_CONTROLS`, `control_tables.js`);
//   - fixed city settings determine the preparation city's records (CLAUDE.md, *Rulings*).
//     Preparation uses grid word 1, selecting none of the terrain tests, save that CP 1.60's,
//     with no stated city, states water, grid word 0, labelled Ocean
//     (`Reference docs/DOS reconstructed/F443.terrain-source.evidence.md`), where the card's own
//     unit sails (`translate_unit_state`, native/translate.c). Matchup admission reads either
//     roster's Sailing bit separately.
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
//     Crusher's damage (CLAUDE.md, *Rulings*), which preparation states after the combat start
//     leaves them 1 (prepare_unit, native/prepare.c);
//   - positions (CLAUDE.md, *Rulings*): with no city, the attacker stands at (0, 0) and the
//     defender `distance` squares along x where it fits, or y for distance 21, outside the city's
//     4x4 (cgx 5..8, cgy 10..13). A distance beyond the grid's extent is refused. In a
//     city each unit stands on a square of the kind its card's City position names: outside the
//     4x4, one of its twelve outer squares, or one of its inner four. The pairs of such squares
//     at the click's distance are taken in row order over the combat grid, the defender's square
//     first and then the attacker's, and the two stand on the first pair on which the engine's
//     click handler reaches its `BU_AttackTarget` call, or on the first pair when none does
//     (native/click_admission.c). The handler's wall test exempts the
//     gate (8,12) (`BU_Can_Melee_Across_City_Wall`, 131:0x87DC5), so a melee from outside on a
//     defender on a wall square is made there. Where no pair exists, the click is refused and
//     deals no damage to either side. The engine's own placement (`0x87823`,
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
//     (`F430.retreat-test.evidence.md`); matchup admission excludes that transport;
//   - two players take part (`num_players` 2), and more where the globals state more players
//     holding Chaos Surge or Eternal Night (`dosHolderPlayers`): the players below the highest
//     holder's index, which hold nothing else; preparation loads one actual unit;
//   - in CoM 1 the Bad Moon and Conjunction of Nature controls state those events active, the
//     events table's status words EVENT_ACTIVE (com1:0x90374, 0x9038C), and every other event
//     inactive;
//   - the card's Damage Taken is the damage the unit has at the click, and the unit enters the
//     combat undamaged (CLAUDE.md, *Rulings*): `_UNITS[].Damage` is 0, and preparation
//     (`apply_card_damage`, `native/prepare.c`) applies the card's damage after the combat-start
//     passes.

// The owning wizard's retorts NativePreparation packs, each a `players[]` byte a support table's
// retort row can name (`DOS_NATIVE_PREPARATION`, dos_abi.js).
const DOS_NATIVE_RETORT_MEMBERS = Object.freeze(['warlord', 'tactician', 'guardian']);

// Each card's `_UNITS` index, which is also its owner's player (conventions above).
const DOS_CARD_UNIT = Object.freeze({ a: 0, b: 1 });

// The ammunition a custom card's shot-using row carries (CLAUDE.md, *Rulings*).
const DOS_CUSTOM_AMMO = 4;

// Race names a custom DOS card can state, as `unit_types.race` bytes (`dos_globals.h` for
// races 14 and up; the mundane races are the Tweaker roster's order, `Unit rosters/MoM 1.31 unit
// data.txt`). 'Fantastic, no realm' is `rt_Fantastic_No_Realm`, the race no roster unit has;
// `versionBaseRaces` (`data.js`) offers it on the DOS versions from this table.
const DOS_RACE_BYTES = Object.freeze({ Barbarian: 0, Beastmen: 1, 'Dark Elf': 2,
  Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6, 'High Elf': 7, 'High Men': 8,
  Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13, Generic: 14,
  Arcane: 15, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20,
  'Fantastic, no realm': 21 });

// The support table's control sections, each a view of the version's control table by control
// key: the innate rows' `[field, bit, mask]` (the bit a custom card states, and the bits any one
// of which marks a roster card's control), the DOS special block's flags and those stated only for a positive
// byte, the mutation rows' bits and whether each is Animated earlier (`animated`), the owning wizard's globals and retorts, the received
// bonuses, the allies' effects, the controls stating how the unit was summoned during the combat,
// each the NativePreparation flag it is packed as (`summons`), and the requests and global requests the port executes.
function dosControlSections(version) {
  const rows = CONTROL_TABLES[version];
  const of = kind => rows.filter(row => row.kind === kind);
  const byKey = (kind, value) =>
    Object.freeze(Object.fromEntries(of(kind).map(row => [row.key, value(row)])));
  return {
    innate: byKey('innate', row => Object.freeze([...row.bit, row.mask ?? row.bit[1]])),
    specialFlags: byKey('specialFlag', row => Object.freeze([...row.bit])),
    specialFlagsPositiveOnly: Object.freeze(of('specialFlag').filter(row => row.positiveOnly)
      .map(row => row.key)),
    mutations: byKey('mutation', row => Object.freeze({ bits: row.bits, animated: !!row.animated })),
    wizardGlobals: byKey('wizardGlobal', row => row.index),
    wizardRetorts: byKey('retort', row => row.byte),
    receivedBonuses: byKey('receivedBonus', row => row.field),
    allies: byKey('ally', row => row.member),
    summons: byKey('summon', row => row.member),
    perSide: Object.freeze(of('perSide').map(row => row.key)),
    requests: byKey('request', row => Object.freeze({ ...row.request })),
    globalRequests: byKey('globalRequest', row => Object.freeze({ ...row.request })),
  };
}

// `DOS_REQUEST_ORDER`'s entry for a version, below: `keys`, the request rows that are no
// conversion in the table's order and then the conversions in theirs (`controlRequestRows`,
// `controlConversionRows`, `control_tables.js`); `conversions` and `curses`, the keys of each. A
// card control is named by its calc key, a global by its field. Every mutation row is a
// conversion, and halts otherwise.
function dosRequestOrder(version) {
  const calcKeys = new Map(abilityUiDefs().map(def => [def.uiKey, def.calcKey]));
  const keyOf = row => {
    const key = row.kind === 'globalRequest' ? row.key : calcKeys.get(row.key);
    if (!key) throw new Error(`dosRequestOrder: ${version} request '${row.key}' names no control.`);
    return key;
  };
  const conversionRows = controlConversionRows(version);
  const unordered = CONTROL_TABLES[version]
    .filter(row => row.kind === 'mutation' && !conversionRows.includes(row));
  if (unordered.length) {
    throw new Error(`dosRequestOrder: ${version} mutation '${unordered[0].key}' is no conversion.`);
  }
  const requestRows = controlRequestRows(version);
  const conversions = conversionRows.map(keyOf);
  const keys = [...requestRows.filter(row => !conversionRows.includes(row)).map(keyOf),
    ...conversions];
  return Object.freeze({ keys: Object.freeze(keys), conversions: Object.freeze(conversions),
    curses: Object.freeze(requestRows.filter(row => row.curse).map(keyOf)) });
}

// The values of the card's and the globals' other fields the DOS support tables state, which
// MoM 1.31's and CP 1.60's share: CP 1.60 keeps 1.31's records, `TBL_Experience` and ranged types
// (`DOS_VERSION_RECORD_BINARY`, `DOS_TBL_EXPERIENCE`, `dos_records.js`; `TBL_Experience`:
// `Reference docs/DOS reconstructed/F449.5c.com1-level-creation.evidence.md`).
const DOS_SUPPORT_VALUES = Object.freeze({
  // `_UNITS[].Level` and weapon quality `_UNITS[].mutations & 3` (`unitcalc.c`,
  // `Calc_Unit_Level` and `BU_Construct`), save for a Fantastic-type unit (conventions above).
  // The card's Level states the base experience (CLAUDE.md, *Rulings*: the stored level), as
  // the control does under the DOS versions (`cardLevelOptions`).
  level: Object.freeze({ normal: 0, regular: 1, veteran: 2, elite: 3 }),
  weapon: Object.freeze({ normal: 0, magic: 1, mithril: 2, adamantium: 3 }),
  // The shared slot's `ranged_type` (`dos_globals.h`). A custom card states a class and a
  // realm for a conventional attack, not a type, so each such token takes one `ranged_type` of
  // its class and of the realm `Battle_Unit_Attack_Magic_Realm`'s value table gives it.
  rtbType: Object.freeze({ none: RAT_NONE, boulder: RAT_ROCK, missile: RAT_BOW,
    magic_c: RAT_FIREBALL, magic_s: RAT_SORCERY, magic_n: RAT_SPRITE, thrown: RAT_THROWN,
    fire: RAT_FIRE_BREATH, lightning: RAT_LIGHTNING_BREATH, gaze_stoning: RAT_STONING_GAZE,
    gaze_multiple: RAT_MULTIPLE_GAZE, gaze_death: RAT_DEATH_GAZE }),
  // The globals' City walls: `null` for none, else the word every outer `walls[]` square holds
  // at the click, 1 intact or 2 damaged by Wall Crusher (conventions above;
  // `Reference docs/DOS reconstructed/F413.city-wall-tests.evidence.md`). A card's
  // City position: outside the city's 4x4, one of its twelve outer squares, one of its inner
  // four.
  cityWalls: Object.freeze({ none: null, damaged: WALLS_CELL_DAMAGED,
    intact: WALLS_CELL_UNKNOWN_1 }),
  cityPosition: Object.freeze(fieldValues(cardField('cityPosition'))),
  // The card's Armor: `orihalcon` states that `City_Best_Weapon` granted the unit Orihalcon,
  // which only CoM 1's table offers (com1:0xED376; conventions above).
  armor: Object.freeze(['normal']),
  // `_combat_node_type` 0/1/2 (`unitcalc.c`, 131:0x8FF20..0x8FF61), which combat entry reads off
  // the node table at the combat square (`combat.c`, 131:0x7A46B..0x7A506).
  nodeAura: Object.freeze({ none: null, sorcery: CMB_NODE_SORCERY, nature: CMB_NODE_NATURE,
    chaos: CMB_NODE_CHAOS }),
});

// Each table also states what the port executes beside the controls: whether the engine module
// prepares the version's units (`preparation`), resolves its click (`click`), prepares its heroes
// (`heroes`), which of the conversions a roster card of an in-place row was made by it runs, by
// cause (`inPlaceConversions`, `UT_IN_PLACE_CONVERSION_CAUSES`; CLAUDE.md, *Rulings*); and it
// carries the control sections (`dosControlSections`). No version's heroes are offered until hero
// support is complete (user, 2026-10-24); MoM 1.31's hero port is kept, and CP 1.60's and
// CoM 1's are not ported. CoM 1's
// module prepares a unit through the combat start and resolves its click, and every row of its
// control table (`COM1_CONTROLS`) is ported. Its card's Level states the base
// experience Normal to Elite, the levels `Calc_Unit_Level`'s XP loop reaches (`com1:0x97689`,
// F449.5c); Ultra Elite and Champion are reached only through the Warlord retort and Crusade,
// which the card states by their own controls.
const DOS_SUPPORT_TABLES = Object.freeze({
  'mom_1.31': Object.freeze({ ...DOS_SUPPORT_VALUES, preparation: true, click: true, heroes: false,
    inPlaceConversions: UT_IN_PLACE_CONVERSION_CAUSES,
    ...dosControlSections('mom_1.31') }),
  'mom_cp_1.60.00': Object.freeze({ ...DOS_SUPPORT_VALUES, preparation: true, click: true,
    heroes: false,
    inPlaceConversions: UT_IN_PLACE_CONVERSION_CAUSES,
    ...dosControlSections('mom_cp_1.60.00') }),
  'com_6.08': Object.freeze({ ...DOS_SUPPORT_VALUES, preparation: true, click: true,
    heroes: false, inPlaceConversions: UT_IN_PLACE_CONVERSION_CAUSES,
    armor: Object.freeze(['normal', 'orihalcon']),
    ...dosControlSections('com_6.08') }),
});

// A support table's value maps and lists name values of the fields they translate
// (`CARD_FIELDS`, `GLOBAL_FIELDS`, `fields.js`), under the table's version: a value no control
// offers is not one the port can be asked to execute. Halts when the page loads otherwise.
function assertSupportTableVocabulary(version, table) {
  const fields = { level: cardField('level'), weapon: cardField('weapon'),
    armor: cardField('armor'), rtbType: cardField('rtbType'),
    cityPosition: cardField('cityPosition'), cityWalls: globalField('cityWalls'),
    nodeAura: globalField('nodeAura') };
  for (const [name, field] of Object.entries(fields)) {
    const offered = fieldValues(field, version);
    const named = Array.isArray(table[name]) ? table[name] : Object.keys(table[name]);
    const foreign = named.filter(value => !offered.includes(value));
    if (foreign.length) {
      throw new Error(`Support table ${version}: ${name} names ${foreign.join(', ')}, which its `
        + `control does not offer (${offered.join(', ')}).`);
    }
  }
}
for (const [version, table] of Object.entries(DOS_SUPPORT_TABLES)) {
  assertSupportTableVocabulary(version, table);
}

// The request list (dosRequestOrder). The list, its conversions and why it is in that order are
// the control table's.
const DOS_REQUEST_ORDER = Object.freeze({ 'mom_1.31': dosRequestOrder('mom_1.31'),
  'mom_cp_1.60.00': dosRequestOrder('mom_cp_1.60.00'), 'com_6.08': dosRequestOrder('com_6.08') });

// The card's shared-slot token for a `ranged_type` in `version`: for a conventional attack its
// class, and for a magic attack the realm `Battle_Unit_Attack_Magic_Realm` gives it (`combat.c`
// 131:0x9A7A9..0x9A84D; CoM 1 makes Ice Bolt, 34, Sorcery, com1:0x9A82F); Thrown, the two Breaths
// and the three gazes by type (`dos_globals.h`).
const DOS_SPECIAL_RANGED_TOKENS = Object.freeze({ [RAT_THROWN]: 'thrown',
  [RAT_FIRE_BREATH]: 'fire', [RAT_LIGHTNING_BREATH]: 'lightning',
  [RAT_STONING_GAZE]: 'gaze_stoning', [RAT_MULTIPLE_GAZE]: 'gaze_multiple',
  [RAT_DEATH_GAZE]: 'gaze_death' });
function dosRangedTypeToken(rangedType, version) {
  if (!DOS_SUPPORT_TABLES[version]) throw new Error(`dosRangedTypeToken: ${version} is no DOS version.`);
  if (rangedType === RAT_NONE) return 'none';
  if (rangedType in DOS_SPECIAL_RANGED_TOKENS) return DOS_SPECIAL_RANGED_TOKENS[rangedType];
  const cls = RAT_CLASS(rangedType);
  if (cls === RAT_CLASS_BOULDER) return 'boulder';
  if (cls === RAT_CLASS_MISSILE) return 'missile';
  if (cls === RAT_CLASS_MAGIC) {
// ENGINE-CLAIM[translateRangedRealms]
// PROVENANCE[translateRangedRealms]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:35:cf4ab0cdb857e3fc2fb98537 | Reference docs/DOS reconstructed/combat.c@span:22:e75af0ad84433181ba29fac1
// `Battle_Unit_Attack_Magic_Realm` maps 1.31 types 30, 31, 33 and 36 to Chaos, 32 to Sorcery,
// and 34, 35, 37 and 38 to Nature.
    if (version === 'com_6.08' && rangedType === 34) return 'magic_s';
    if ([30, 31, 33, 36].includes(rangedType)) return 'magic_c';
    if (rangedType === 32) return 'magic_s';
    if ([34, 35, 37, 38].includes(rangedType)) return 'magic_n';
  }
  throw new Error(`dosRangedTypeToken: ranged_type ${rangedType} has no card token.`);
}

// The support table of `version`, or null where the port prepares none of its units: a version
// with no table, and one whose table is empty (`preparation`), executes no input.
function dosSupportTable(version) {
  const table = DOS_SUPPORT_TABLES[version];
  return table && table.preparation ? table : null;
}

// Whether `version` offers heroes: its support table says its port prepares them (`heroes`). The
// one switch for every hero surface: the roster picker's heroes (`rosterPickerList`,
// `ui_units.js`) and the matrix's roster rows built from it, a hero carried across a version
// switch or restored from a saved state (`carriedSelection`, `savedHeroSelectionAsCustom`,
// `page_state.js`), the card's hero rank and talents (`refreshHeroControls`, `ui_abilities.js`;
// `heroTalentControlsOffered`, `ability_gating.js`), the custom card's Hero row
// (`updateHeroIdentityVisibility`) and the matrix's hero rows (`ui_matrix_properties.js`). A card
// that states a hero where it is false is unsupported (`dosTranslateCard`).
function dosHeroesOffered(version) {
  const table = dosSupportTable(version);
  return !!(table && table.heroes);
}

// Each version's shipped `unit_types` table, the build product of tools/generate_dos_unit_types.py
// from that version's WIZARDS.EXE.
const DOS_SHIPPED_UNIT_TYPES = Object.freeze({
  'mom_1.31': MOM131_UNIT_TYPES,
  'mom_cp_1.60.00': CP160_UNIT_TYPES,
  'com_6.08': COM1_UNIT_TYPES,
});

// The raw rows of a version's shipped `unit_types` table.
function dosShippedUnitTypeRows(version) {
  if (Object.prototype.hasOwnProperty.call(DOS_SHIPPED_UNIT_TYPES, version)) {
    return DOS_SHIPPED_UNIT_TYPES[version];
  }
  throw new Error(`dosShippedUnitTypeRows: no unit_types table for ${version}.`);
}

function dosInteger(value, what) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || (typeof value === 'string' && value.trim() === '')) {
    throw new Error(`Preparation: ${what} is ${JSON.stringify(value)}, which is not an integer.`);
  }
  return n;
}

// Whether `value` fits the field of `layout` it is stated into.
function dosFitsField(layout, name, value) {
  const field = layout.fields[name];
  const span = 2 ** (8 * field.width);
  return field.sign === 's' ? value >= -span / 2 && value < span / 2 : value >= 0 && value < span;
}

// The card's ability controls that are not at their off value under `version`, as `{uiKey, key}`.
function dosMarkedControls(state, version) {
  const marked = [];
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!(uiKey in state.abilities)) continue;
    if (state.abilities[uiKey] === versionGatedClearedValue(def, version)) continue;
    marked.push({ uiKey, key: def.calcKey || def.key });
  }
  return marked;
}

// --- The DOS shared special-value byte ---

// MoM 1.31 Stoning Touch, Death Touch and Life Steal derive their save modifiers from
// -abs(Spec_Att_Attrib), the signed byte at battle-record +0x15. Holy Bonus and Resistance to
// All contribute that byte to their controller's maxima (131:0x9A9E7..0x9AA70).
// Load_Battle_Unit copies it to Poison_Strength (+0x42) when Poison is set, clearing the
// original except for Multiple Gaze (131:0x8EC27..0x8EC4A). Poison's loop reads the copy.
// PROVENANCE[specialSharedByte]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:23:9b2c29f9c80f922be6337abd | Reference docs/DOS reconstructed/combat.c@span:22:8606f1b6c8ad49544a9328a8 | Reference docs/DOS reconstructed/combat.c@span:30:7e5ed5c29daa27913922eaa2 | Reference docs/DOS reconstructed/combat.c@span:19:1cb739b785371b82c2d5d240 | Reference docs/DOS reconstructed/unitcalc.c@span:9:9ffc9a3dc2b8749dcf4a9e15 | Reference docs/DOS reconstructed/combat.c@span:22:843215602c719ec2e4553596
// ENGINE-CLAIM[specialSharedByte]
// Those consumers are the card's DOS special block flags, the special-flag rows of each DOS
// version's control table (`DOS_SPECIAL_CONSUMERS`, `control_tables.js`), beside the shared value.
// Holy Bonus and Resistance to All there are provided values; the received maxima have separate
// controls. Only the DOS versions have the shared byte: CoM2 and Warlord state each effect's
// value in its own field.

// MoM 1.31 Dispel Evil starts at -4, subtracting another 5 for the target's mutation bit
// 0x20; Destruction passes 0. Neither reads Spec_Att_Attrib, so neither joins this list.
// PROVENANCE[specialLiteralModifiers]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:30:9b5996d84f62375dd0a6337d | Reference docs/DOS reconstructed/combat.c@span:17:89b5526f261cd846ceed68ff
// ENGINE-CLAIM[specialLiteralModifiers]

// MoM 1.31 selects Stoning, Multiple and Death Gaze with ranged_type 103, 104 and 105.
// Their kill loops use Spec_Att_Attrib; Multiple Gaze also adds the automatic-damage flag.
// PROVENANCE[specialGazeTypes]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:21:3e9f31946819e33ed233f503 | Reference docs/DOS reconstructed/combat.c@span:22:efa05d08bbd825b91ac3fa5b | Reference docs/DOS reconstructed/combat.c@span:8:36444bb08a835ae8f530a9dd
// ENGINE-CLAIM[specialGazeTypes]
// These keys use the card's shared strength/type input rather than separate DOS controls.
const DOS_GAZE_KEYS = ['stoningGaze', 'deathGaze', 'doomGaze'];

// The row fields a card's innate controls and DOS special block state: `{ field: bits }` over
// the fields the support table maps, and the special byte.
function dosStatedRowBits(state, table, innateKeys) {
  const bits = { Attribs_1: 0, Attribs_2: 0, Abilities: 0, attack_attributes: 0, Move_Flags: 0 };
  for (const key of innateKeys) {
    const [field, bit] = table.innate[key];
    bits[field] |= bit;
  }
  const special = state.dosSpecial;
  const magnitude = dosInteger(special.magnitude, 'the DOS special magnitude');
  if (magnitude < 0 || magnitude > 0xFF) {
    throw new Error(`Preparation: the DOS special magnitude ${magnitude} is not a byte.`);
  }
  // The block's magnitude is the byte; the row's field is signed (F398).
  const signed = magnitude >= 0x80 ? magnitude - 0x100 : magnitude;
  for (const [key, on] of Object.entries(special.flags || {})) {
    if (!on) continue;
    if (!table.specialFlags[key]) {
      throw new Error(`Preparation: the DOS special block states flag '${key}', which `
        + 'names no consumer the support table maps.');
    }
    if (signed <= 0 && table.specialFlagsPositiveOnly.includes(key)) continue;
    const [field, bit] = table.specialFlags[key];
    bits[field] |= bit;
  }
  return { bits, Spec_Att_Attrib: signed };
}

// The fields and bits the DOS special block states, for comparing a roster row with its card.
function dosSpecialRowMask(table) {
  const mask = { Attribs_1: 0, Attribs_2: 0, Abilities: 0, attack_attributes: 0, Move_Flags: 0 };
  for (const [field, bit] of Object.values(table.specialFlags)) mask[field] |= bit;
  return mask;
}

// One card's unit as NativePreparation's members the card states (`source`, each member by its
// name, DOS_NATIVE_PREPARATION): its `unit_types` row, its `_UNITS` and `_HEROES2` statements, its
// Damage Taken, its owning wizard's retorts and `Globals[]`, and what its allies hold; the
// request controls it marks (`requests`); and the reasons it is unsupported (`reasons`), where
// the source is not packed.
function dosTranslateCard(state, table, version, side) {
  const reasons = [];
  const label = side === 'a' ? 'Attacker' : 'Defender';
  const unsupported = text => reasons.push(`${label}: ${text}`);
  const identity = state.identity || {};
  let hero = null;
  if (identity.isHero && !dosHeroesOffered(version)) {
    unsupported('Heroes are not supported for this version yet');
  } else if (identity.isHero) {
    if (!Number.isInteger(identity.heroTypeId) || identity.heroTypeId !== identity.templateId) {
      unsupported("Hero: only the game's own heroes can be calculated");
    } else {
      hero = dosHeroResolve(identity.heroTypeId, state.hero);
      if (!hero.supported) unsupported(hero.reason);
    }
  }
  // The type id the card's special unit names (`unittypeIdsForVersion`, `card_state.js`), or
  // null. Only a roster card names one, its own template's (conventions above).
  const special = identity.specialUnit && identity.specialUnit !== 'none'
    ? unittypeIdsForVersion(version)[identity.specialUnit] : null;
  if (special === undefined) {
    throw new Error(`Preparation: side ${side} names special unit `
      + `${JSON.stringify(identity.specialUnit)}, which ${version} has no type id for.`);
  }
  if (!table.cityPosition.includes(state.cityPosition)) {
    throw new Error(`Preparation: side ${side} states city position `
      + `${JSON.stringify(state.cityPosition)}, which is none of ${table.cityPosition.join(', ')}.`);
  }
  if (!table.armor.includes(state.armor)) {
    const [, armor] = cardField('armor').options.find(([value]) => value === state.armor);
    unsupported(`Armor ${armor} is not available in this version`);
  }
  if (!(state.level in table.level)) {
    if (!fieldValues(cardField('level'), version).includes(state.level)) {
      throw new Error(`Preparation: side ${side} states level ${JSON.stringify(state.level)}, `
        + `which is none of ${Object.keys(table.level).join(', ')}.`);
    }
    const [, label] = cardLevelOptions().find(([value]) => value === state.level);
    unsupported(`Level ${label} is not ported for this version yet`);
  }
  if (!(state.weapon in table.weapon)) {
    throw new Error(`Preparation: side ${side} states weapon ${JSON.stringify(state.weapon)}, `
      + `which is none of ${Object.keys(table.weapon).join(', ')}.`);
  }
  if (!(state.rtbType in table.rtbType)) {
    if (!SHARED_SLOT_ATTACK_TYPES.includes(state.rtbType)) {
      throw new Error(`Preparation: side ${side} states ranged type `
        + `${JSON.stringify(state.rtbType)}, which is none of ${SHARED_SLOT_ATTACK_TYPES.join(', ')}.`);
    }
    unsupported(`Ranged/special ${ATTACK_TYPE_LABELS[state.rtbType]} is not available in this version`);
  }

  // The marked controls, by what the engine state makes of each.
  const innateKeys = [];
  const wizardGlobals = [];
  // Each retort row names the NativePreparation flag its byte is packed as
  // (DOS_NATIVE_RETORT_MEMBERS), false where the version's table has no such row.
  const retorts = Object.fromEntries(DOS_NATIVE_RETORT_MEMBERS.map(member => [member, false]));
  for (const member of Object.values(table.wizardRetorts)) {
    if (!DOS_NATIVE_RETORT_MEMBERS.includes(member)) {
      throw new Error(`Preparation: the ${version} retort row names '${member}', which no `
        + 'NativePreparation member packs.');
    }
  }
  // Each ally row names the NativePreparation flag it is packed as, false where the version's
  // table has no such row.
  const allies = Object.fromEntries(DOS_NATIVE_ALLY_MEMBERS.map(member => [member, false]));
  // Each summon row names the NativePreparation flag it is packed as, false where the version's
  // table has no such row.
  const summons = Object.fromEntries(DOS_NATIVE_SUMMON_MEMBERS.map(member => [member, false]));
  const requests = [];
  const receivedBonuses = {};
  for (const [uiKey, field] of Object.entries(table.receivedBonuses)) {
    const def = abilityUiDefs().find(entry => cardStateAbilityUiKey(entry) === uiKey);
    const value = numberControlEntry(abilityNumberRange(def), state.abilities[uiKey]);
    if (value === null) {
      throw new Error(`Preparation: side ${side} ${controlLabel(def, version)} is outside its `
        + 'integer range.');
    }
    receivedBonuses[field] = value;
  }
  for (const control of dosMarkedControls(state, version)) {
    if (control.uiKey in table.innate) innateKeys.push(control.uiKey);
    else if (control.uiKey in table.receivedBonuses) continue;
    // A per-side effect travels in the globals' `perSide`, which the context reads.
    else if (table.perSide.includes(control.uiKey)) continue;
    else if (control.uiKey in table.requests || control.uiKey in table.mutations) {
      requests.push(control);
    }
    else if (control.uiKey in table.wizardGlobals) wizardGlobals.push(table.wizardGlobals[control.uiKey]);
    else if (control.uiKey in table.wizardRetorts) retorts[table.wizardRetorts[control.uiKey]] = true;
    else if (control.uiKey in table.allies) allies[table.allies[control.uiKey]] = true;
    else if (control.uiKey in table.summons) summons[table.summons[control.uiKey]] = true;
    else if (/^unported/.test((controlTable(version).panel.get(control.uiKey) || {}).kind)) {
      unsupported(`${controlTable(version).panel.get(control.uiKey).label} is not ported for this `
        + 'version yet');
    } else {
      throw new Error(`Preparation: side ${side} marks '${control.uiKey}', which the `
        + `${version} control table does not offer.`);
    }
  }
  // On a card marking both Animated earlier and the Undead marker, the marker is ignored: the
  // animated unit is Undead (CLAUDE.md, *Rulings*).
  const isMutation = (control, animated) => control.uiKey in table.mutations
    && table.mutations[control.uiKey].animated === animated;
  if (requests.some(control => isMutation(control, true))) {
    const marker = requests.findIndex(control => isMutation(control, false));
    if (marker !== -1) requests.splice(marker, 1);
  }
  // A DOS special block flag the version's control table offers unported is unsupported.
  const specialBlock = { ...state.dosSpecial, flags: { ...(state.dosSpecial.flags || {}) } };
  for (const [key, on] of Object.entries(specialBlock.flags)) {
    if (!on || key in table.specialFlags) continue;
    const row = controlTable(version).specialFlags.get(key);
    if (row && row.kind === 'unportedSpecialFlag') {
      unsupported(`${row.label} is not ported for this version yet`);
      specialBlock.flags[key] = false;
    }
  }
  const stated = dosStatedRowBits({ ...state, dosSpecial: specialBlock }, table, innateKeys);

// The DOS unit-type layout has no To Block field
// (`Reference docs/DOS reconstructed/F398.records.evidence.md`, *`unit_types`*).
// The gating pass states the modern control 0 here
  // (`applyVersionGating`, `card_state.js`).
  if (dosInteger(state.toBlkMod, `side ${side} To block`) !== 0) {
    throw new Error(`Preparation: side ${side} states To block ${state.toBlkMod}, which no `
      + 'DOS card offers.');
  }
  // The card's one To hit is the unit type's To_Hit, which serves every attack (`BU_Construct`
  // stores it as `tohit`, 131:0x8EE1F, beside the per-attack `melee_tohit` and `ranged_tohit` it
  // starts at 0, 0x8EE48 and 0x8EE53) and
  // counts 10% steps; its control offers only multiples of 10 (`CARD_FIELDS`, `fields.js`).
  const toHit = dosInteger(state.toHitMod, `side ${side} To hit`);
  if (toHit % 10 !== 0) {
    throw new Error(`Preparation: side ${side} states To hit ${toHit}, which no DOS card offers.`);
  }
  const damage = dosInteger(state.dmg, `side ${side} Damage Taken`);
  // A DOS card's Damage Taken control offers at most the 200 `BU_ApplyDamage` saturates the
  // regular-damage byte at (131:0x873F8; `CARD_FIELDS`, `fields.js`).
  if (damage < 0 || damage > BU_DAMAGE_CEILING) {
    throw new Error(`Preparation: side ${side} states Damage Taken ${damage}, which no DOS card `
      + 'offers.');
  }

  const roster = identity.templateId !== null && identity.templateId !== undefined;
  const templateId = identity.templateId;
  let row = null;
  let type;
  // A roster row the game also makes from a normal unit in place is stated as that unit, High
  // Men Spearmen, which the row's conversion makes the card's unit, unless the card marks Combat
  // Summoned, which states the row as the summon creates it (conventions above).
  let inPlace = -1;
  if (roster) {
    const shipped = dosShippedUnitTypeRows(version).find(r => r.type === templateId);
    if (!shipped) {
      throw new Error(`Preparation: side ${side} names roster template ${templateId}, which `
        + `the ${version} unit_types table does not have.`);
    }
    // A roster card's special unit is its own template's (`specialUnitForRoster`).
    if (special !== null && special !== templateId) {
      throw new Error(`Preparation: side ${side} names special unit `
        + `${JSON.stringify(identity.specialUnit)} (type ${special}) beside roster template `
        + `${templateId}.`);
    }
    inPlace = summons.combat_summoned ? -1 : UT_IN_PLACE_FANTASTIC_ROWS.indexOf(templateId);
    type = inPlace < 0 ? templateId : UT_HIGH_MEN_SPEARMEN;
    row = Uint8Array.from(shipped.bytes);
    const decoded = dosDecodeUnitTypeRow(row, version);
    if (inPlace >= 0 && !table.inPlaceConversions.includes(UT_IN_PLACE_CONVERSION_CAUSES[inPlace])) {
      unsupported(`${shipped.name}: the conversion that makes the unit is not ported for this `
        + 'version yet');
    }
    // A roster card states its row; a card differing from it would be a different unit. A
    // roster selection and a restore of a saved roster card both state the row itself
    // (`dosRosterRowStatement`, `card_state.js`; `savedCardWithRosterStatement`,
    // `page_state.js`), so what this comparison guards is a card state neither made: a
    // fixture's own `dosSpecial` beside a roster unit (`presetToCardState`), or a hand-built
    // state.
    if (dosRangedTypeToken(decoded.ranged_type, version) !== state.rtbType) {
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
    // Each innate control is marked exactly where the row carries one of its bits
    // (`dosRosterRowStatement`, `card_state.js`), and the special block states its bits.
    for (const [key, [field, , bits]] of Object.entries(table.innate)) {
      if (innateKeys.includes(key) !== !!(decoded[field] & bits)) {
        unsupported(`the card's ${controlTable(version).panel.get(key).label} differs from the `
          + `${shipped.name} row's ${field}`);
      }
    }
    const specialBits = dosStatedRowBits({ ...state, dosSpecial: specialBlock }, table, []).bits;
    const mask = dosSpecialRowMask(table);
    for (const [field, bits] of Object.entries(specialBits)) {
      const differs = ((decoded[field] & 0xFFFF) ^ bits) & mask[field];
      if (differs) {
        unsupported(`the card's ${field} 0x${bits.toString(16).toUpperCase()} differs from the `
          + `${shipped.name} row's in 0x${differs.toString(16).toUpperCase()}`);
      }
    }
    // ENGINE-CLAIM[translateSpecialModifierReaders]
// PROVENANCE[translateSpecialModifierReaders]: VERIFIED versions=mom_1.31; sources=Reference docs/DOS reconstructed/combat.c@span:22:ee199a1903786b19af4ced14 | Reference docs/DOS reconstructed/combat.c@span:23:2234f29ab73155b20f6f9dcf | Reference docs/DOS reconstructed/combat.c@span:21:a0b0d5d9a84bb893b2200abf | Reference docs/DOS reconstructed/combat.c@span:21:aefb67ee23d3dff6389ef494 | Reference docs/DOS reconstructed/combat.c@span:26:472a7ca2a700a9e31375faed | Reference docs/DOS reconstructed/combat.c@span:21:62d478bd475eb442f9dbc7b2 | Reference docs/DOS reconstructed/unitcalc.c@span:11:a5f993085ab58a75681a528b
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
    if (special !== null) {
      throw new Error(`Preparation: side ${side} is a custom card naming special unit `
        + `${JSON.stringify(identity.specialUnit)}, which no ${version} custom card offers.`);
    }
    // The shipped row the card's replaces is the side's (`DOS_CUSTOM_UNIT_TYPES`).
    type = DOS_CUSTOM_UNIT_TYPES[version][identity.baseFantastic ? 'fantastic' : 'normal']
      [DOS_CARD_UNIT[side]];
    const layout = dosVersionLayouts(version).unit_types;
    if (!(identity.baseRace in DOS_RACE_BYTES)) {
      throw new Error(`Preparation: side ${side} states base race `
        + `${JSON.stringify(identity.baseRace)}, which has no DOS race byte.`);
    }
    const values = {
      Melee: dosInteger(state.atk, 'Melee'), Ranged: dosInteger(state.rtb, 'Ranged'),
      ranged_type: table.rtbType[state.rtbType],
      To_Hit: toHit / 10, Defense: dosInteger(state.def, 'Defense'),
      Resist: dosInteger(state.res, 'Resistance'), race: DOS_RACE_BYTES[identity.baseRace],
      Hits: dosInteger(state.hp, 'Hit Points'), Figures: dosInteger(state.figs, 'Figures'),
      Abilities: (identity.baseFantastic ? UA_FANTASTIC : 0) | stated.bits.Abilities,
      Attribs_1: stated.bits.Attribs_1,
      Attribs_2: stated.bits.Attribs_2,
      attack_attributes: stated.bits.attack_attributes, Move_Flags: stated.bits.Move_Flags,
      Spec_Att_Attrib: stated.Spec_Att_Attrib,
    };
    // The row's movement is some movement left (conventions above), as `Battle_Unit_Moves2`'s
    // movement computation (131:0x9F12D) is taken to return (`DOS_MOVEMENT_LEFT`, `dos_records.js`).
    values.Move_Halves = DOS_MOVEMENT_LEFT;
    // A ranged attack is `Battle_Unit_Has_Ranged_Attack`'s (131:0x9BB0A..0x9BB37); the row
    // carries 4 ammunition for it (CLAUDE.md, *Rulings*): in MoM 1.31 and CP 1.60 it carries no
    // Caster bit (conventions above), and CoM 1, which spends ammunition on every ranged click,
    // gives 4 to any custom card's ranged attack.
    values.ammo = values.ranged_type > RAT_RANGED_FLOOR && values.ranged_type < RAT_THROWN
      ? DOS_CUSTOM_AMMO : 0;
    row = new Uint8Array(layout.stride);
    for (const [name, value] of Object.entries(values)) {
      // A ranged type the table does not execute is already named unsupported above.
      if (name === 'ranged_type' && !(state.rtbType in table.rtbType)) continue;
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
  // The XP the card's base experience states (conventions above).
  const level = hero && hero.supported ? hero.rank.level : table.level[state.level];
  const xp = hero && hero.supported ? hero.rank.xp : DOS_TBL_EXPERIENCE[version][level];
  return {
    reasons,
    requests,
    source: {
      card: DOS_CARD_UNIT[side],
      custom: !roster,
      row: roster ? new Array(dosVersionLayouts(version).unit_types.stride).fill(0) : Array.from(row),
      unit: { type, Level: level, XP: xp, mutations: table.weapon[state.weapon] },
      orihalcon: state.armor === 'orihalcon',
      in_place: inPlace,
      hero: !!hero,
      hero_record: hero && hero.supported
        ? { abilities: hero.abilities, CastingSkill: hero.CastingSkill }
        : { abilities: 0, CastingSkill: 0 },
      damage,
      ...retorts,
      ...allies,
      ...summons,
      wizard_global_count: wizardGlobals.length,
      wizard_globals: dosPadded(wizardGlobals, DOS_NATIVE_PREPARATION_WIZARD_GLOBALS, 0,
        'wizard globals'),
      received: DOS_NATIVE_RECEIVED_FIELDS.map(field => receivedBonuses[field] ?? 0),
    },
  };
}

// One unit's requests, in the request list's order (DOS_REQUEST_ORDER): its card's `{ key,
// control, side, conversion, spell, beneficial }` from the request controls `controls` it marks
// (dosTranslateCard), with `draw` for a Warp Creature or Chaos Channels outcome; its card's
// Undead marker, `{ key, control, side, conversion: true, undeadMarker: true }`, and CoM 1's
// Animated earlier, `{ key, control, side, conversion: true, animatedEarlier: true }`, from their
// mutation controls, each of which states the Undead bit and no other; and a marked global's
// `{ key, control, side: null, conversion, spell, caster }`. `control` is the request's row key in the version's control
// table, and `conversion` whether the request is one of its conversions.
function dosOrderedRequests(version, table, controls, side, globalKeys) {
  const order = DOS_REQUEST_ORDER[version];
  const listed = order.keys;
  const requests = [];
  const marked = [...globalKeys, ...controls.map(control => control.key)];
  for (const key of marked) {
    if (!listed.includes(key)) {
      throw new Error(`Preparation: the ${version} request list does not place '${key}'.`);
    }
  }
  for (const key of listed) {
    const conversion = order.conversions.includes(key);
    if (globalKeys.includes(key)) {
      requests.push({ key, control: key, side: null, conversion, ...table.globalRequests[key] });
    }
    const control = controls.find(marked => marked.key === key);
    if (!control) continue;
    if (control.uiKey in table.mutations) {
      const mutation = table.mutations[control.uiKey];
      if (mutation.bits !== UM_UNDEAD) {
        throw new Error(`Preparation: the ${version} mutation '${control.uiKey}' states bits `
          + 'other than the Undead marker bit.');
      }
      requests.push({ key, control: control.uiKey, side, conversion,
        ...(mutation.animated ? { animatedEarlier: true } : { undeadMarker: true }) });
    } else {
      requests.push({ key, control: control.uiKey, side, conversion,
        ...table.requests[control.uiKey] });
    }
  }
  return requests;
}

// The label of the control `key` in the place `place` of the control tables ('panel' or
// 'globals'), as the first engine version offering it states it; a control no version offers
// halts. An unsupported reason names a control the selected version does not offer by it.
function dosOfferedControlLabel(place, key) {
  for (const version of ENGINE_VERSIONS) {
    const row = controlTable(version)[place].get(key);
    if (row) return row.label;
  }
  throw new Error(`dosOfferedControlLabel: no version offers the ${place} control '${key}'.`);
}

// The fixed settings both sides' preparations and their matchup share, checked and translated
// once: the globals; each card's City position, which only the matchup reads (CLAUDE.md,
// *Rulings*: City positions); the reasons every card the context prepares is unsupported for,
// before its own: the globals the port does not execute (`globalsUnsupported`); the marked global
// requests (`globalKeys`); NativePreparation's members the fixed settings state (`preparation`,
// DOS_NATIVE_PREPARATION); and NativeContext's (`click`, DOS_NATIVE_CONTEXT). A version with no
// support table is unsupported whole.
function dosCreatePreparationContext(stateA, stateB, globals) {
  return dosContextFromFacts(dosContextFacts(stateA), dosContextFacts(stateB), globals);
}

// What the fixed settings read of the card `state`: its City position alone.
function dosContextFacts(state) {
  return { cityPosition: state.cityPosition };
}

// dosCreatePreparationContext of the cards whose facts (dosContextFacts) are `factsA` and
// `factsB`.
function dosContextFromFacts(factsA, factsB, globals) {
  if (!globals || typeof globals.version !== 'string') {
    throw new Error('Preparation: globals state no version.');
  }
  const version = globals.version;
  const table = dosSupportTable(version);
  if (!table) return { supported: false, unsupported: [`${version} is not ported yet`] };
  if (!(globals.cityWalls in table.cityWalls)) {
    throw new Error(`Preparation: unknown city walls ${JSON.stringify(globals.cityWalls)}.`);
  }
  // A global the version's control table has no row for is one the port does not execute: it is
  // held to the value the gating clears it to (`applyGlobalVersionGating`, `card_state.js`), and
  // another value is unsupported; so is one whose row is unported. A count is compared as the
  // integer its text states.
  // Every global field is checked, so that an unported row of a field every version offers is
  // named too.
  const reasons = [];
  for (const field of REQUIRED_GLOBAL_FIELDS.filter(key => key !== 'version')) {
    const offered = globalEnchantmentAllowedForVersion(field, version);
    const unported = offered && controlTable(version).globals.get(field).kind === 'unportedGlobal';
    if (offered && !unported) continue;
    const row = globalField(field);
    const off = fieldOffValue(row);
    const value = globals[field];
    const isOff = row.type === 'num' ? dosInteger(value, field) === off : value === off;
    if (!isOff) {
      reasons.push(unported
        ? `${controlTable(version).globals.get(field).label} is not ported for this version yet`
        : `${dosOfferedControlLabel('globals', field)} is not available in this version`);
    }
  }
  const globalKeys = Object.keys(table.globalRequests).filter(field => {
    if (typeof globals[field] !== 'boolean') {
      throw new Error(`Preparation: global ${field} is ${JSON.stringify(globals[field])}, `
        + 'not a boolean.');
    }
    return globals[field];
  });
  if (!(globals.nodeAura in table.nodeAura)) {
    throw new Error(`Preparation: node aura ${JSON.stringify(globals.nodeAura)} is none of `
      + `${Object.keys(table.nodeAura).join(', ')}.`);
  }
  for (const side of ['a', 'b']) {
    const cross = (globals.perSide || {})[side] || {};
    if (cross.eyeOfHeaven) {
      const def = crossSideEnchantmentDefs().find(entry => entry.key === 'eyeOfHeaven');
      reasons.push(`${side === 'a' ? 'Attacker' : 'Defender'}: `
        + `${dosOfferedControlLabel('panel', def.uiKey)} is not available in this version`);
    }
  }
  if (typeof globals.eternalNightHeld !== 'boolean') {
    throw new Error(`Preparation: eternalNightHeld is ${JSON.stringify(globals.eternalNightHeld)}, `
      + 'which is not a boolean.');
  }
  if (typeof globals.chaosSurgeHeld !== 'boolean') {
    throw new Error(`Preparation: chaosSurgeHeld is ${JSON.stringify(globals.chaosSurgeHeld)}, `
      + 'which is not a boolean.');
  }
  const node = table.nodeAura[globals.nodeAura];
  const wallsWord = table.cityWalls[globals.cityWalls];
  const holders = dosHolderPlayers(version, globals, reasons);
  return { supported: true, globals: dosCopyPreparedValue(globals),
    sides: { a: { cityPosition: factsA.cityPosition }, b: { cityPosition: factsB.cityPosition } },
    globalsUnsupported: reasons, globalKeys,
    preparation: {
      // The city, inferred from the controls that state one (conventions above).
      city: globalsStateCity(globals),
      walls_word: wallsWord ?? 0,
      wall_of_fire: !!globals.wallOfFire,
      wall_of_darkness: !!globals.wallOfDarkness,
      cloud_of_shadow: !!globals.cloudOfShadow,
      heavenly_light: !!globals.heavenlyLight,
      flying_fortress: !!globals.flyingFortress,
      chaos_surge_players: holders.chaosSurge,
      eternal_night_players: holders.eternalNight,
      spell_wards: DOS_SPELL_WARD_REALMS.reduce((bits, field, bit) =>
        bits | (globals[field] ? 1 << bit : 0), 0),
      bad_moon: !!globals.badMoon,
      nature_conjunction: !!globals.natureConjunction,
      strategic_defender_a: globals.strategicDefender === 'a',
      node: node !== null,
      node_type: node === null ? 0 : node,
    },
    click: { ranged_check: globals.rangedCheck, ranged_dist: globals.rangedDist,
      city_position: [factsA.cityPosition, factsB.cityPosition] } };
}

// The Spell Ward globals in race order, Nature to Death: CoM 1's city enchantment
// CITY_ENCHANT_WARD_FIRST + race - Nature for each (native/translate.c).
const DOS_SPELL_WARD_REALMS = Object.freeze(['spellWardNature', 'spellWardSorcery',
  'spellWardChaos', 'spellWardLife', 'spellWardDeath']);

// The players holding Chaos Surge and Eternal Night, as bit sets over the players, under the
// version's controls (CLAUDE.md, *Rulings*). MoM 1.31 and CP 1.60 state whether player 0 holds
// each (`chaosSurgeHeld`, `eternalNightHeld`). CoM 1 states Chaos Surge as the number of its
// holders, players 0 upward, which `BU_Construct` only counts (com1:0x8F0F2..0x8F106, where
// MoM 1.31 reads player 0's flag, 131:0x8F11C, and CP 1.60 every player's, 160:0x8F177); and
// Eternal Night as each card owner's own (`perSide`, the card's Eternal Night control: player 0
// for card a, 1 for card b) and the number of other players holding it, players 2 upward. A Chaos Surge count past the
// five wizards the players table holds besides the neutral player is unsupported, a reason
// appended to `reasons`.
const DOS_CHAOS_SURGE_HOLDERS_MAX = 5;
function dosHolderPlayers(version, globals, reasons) {
  const offered = field => globalEnchantmentAllowedForVersion(field, version);
  let chaosSurge = globals.chaosSurgeHeld && offered('chaosSurgeHeld') ? 1 : 0;
  let eternalNight = globals.eternalNightHeld && offered('eternalNightHeld') ? 1 : 0;
  if (offered('chaosSurge')) {
    const count = dosInteger(globals.chaosSurge, 'chaosSurge');
    if (count > DOS_CHAOS_SURGE_HOLDERS_MAX) {
      reasons.push(`${controlTable(version).globals.get('chaosSurge').label} ${count} is more `
        + `than the ${DOS_CHAOS_SURGE_HOLDERS_MAX} wizards of this version`);
    } else chaosSurge = (1 << count) - 1;
  }
  if (DOS_SUPPORT_TABLES[version].perSide.includes('eternalNight')) {
    const perSide = globals.perSide || {};
    if ((perSide.a || {}).eternalNight) eternalNight |= 1;
    if ((perSide.b || {}).eternalNight) eternalNight |= 2;
  }
  if (offered('eternalNightOthers')) {
    eternalNight |= ((1 << dosInteger(globals.eternalNightOthers, 'eternalNightOthers')) - 1) << 2;
  }
  return { chaosSurge, eternalNight };
}

// `list` padded with `filler` to `count` elements; a longer list halts.
function dosPadded(list, count, filler, what) {
  if (list.length > count) {
    throw new Error(`Preparation: ${list.length} ${what}, more than its ${count}.`);
  }
  return [...list, ...Array.from({ length: count - list.length }, () => filler)];
}

// The preparation input of the card `state` on `side` under `context`
// (dosCreatePreparationContext): `source`, NativePreparation's members by name
// (DOS_NATIVE_PREPARATION), the card's (dosTranslateCard) with the fixed settings' and the requests
// in the request list's order, each with its control's write cause (DOS_WRITE_CAUSES), which its
// cast's writes state; and `requests`, those requests (dosOrderedRequests), whose index names each
// in the module. Or the reasons it is unsupported: the context's, then the card's.
function dosPreparationInput(state, side, context) {
  if (!context.supported) {
    if (!MODERN_SLOT_RANGED_TYPES.includes(state.rtbType)) return context;
    return { supported: false, unsupported: [...context.unsupported,
      `${side === 'a' ? 'Attacker' : 'Defender'}: Ranged/special `
        + `${ATTACK_TYPE_LABELS[state.rtbType]} is not available in this version`] };
  }
  if (!(side in DOS_CARD_UNIT)) throw new Error(`Preparation: unknown side ${side}.`);
  const version = context.globals.version;
  const table = dosSupportTable(version);
  const card = dosTranslateCard(state, table, version, side);
  const unsupported = [...context.globalsUnsupported, ...card.reasons];
  if (unsupported.length) return { supported: false, unsupported };
  const requests = dosOrderedRequests(version, table, card.requests, side, context.globalKeys);
  return { supported: true, side, requests, source: { ...card.source, ...context.preparation,
    request_count: requests.length,
    requests: dosPadded(requests.map(request => ({
      spell: request.spell ?? 0,
      side: request.side === null ? -1 : DOS_CARD_UNIT[request.side],
      beneficial: request.beneficial ?? false,
      caster: request.caster ?? -1,
      draw: request.draw ?? -1,
      destroyed_web: request.destroyedWeb ?? false,
      cause: dosWriteCauseCode(request.control),
      conversion: request.conversion,
      undead_marker: request.undeadMarker ?? false,
      animated_earlier: request.animatedEarlier ?? false,
    })), DOS_NATIVE_PREPARATION_REQUESTS, { spell: 0, side: 0, beneficial: false, caster: 0,
      draw: 0, destroyed_web: false, cause: 1, conversion: false, undead_marker: false,
      animated_earlier: false },
    'requests') } };
}

// The shipped rows a custom card's row overwrites (conventions above), per Fantastic control:
// side a's, then side b's. MoM 1.31: two Settlers rows (44, 87) below Magic Spirit's row, which
// the 1.31 roster (`units_mom.js`) does not offer; Skeletons (165) and Ghouls (166) at or above
// it, where the roster offers every row (`Unit rosters/MoM 1.31 unit data.txt`). CP 1.60's table
// has the same rows at the same indices, and Magic Spirit's at 154 (`CP160_UNIT_TYPES`). CoM 1:
// two Settlers rows (44, 53) below the type bound `0x97` its routines compare with (`com1:0x97656`,
// `0x8F170`, `0x8F8B6`; F449.5a, F449.5c), which the CoM 1 roster (`units_com.js`) does not offer;
// Night Stalker (167) and Ghouls (166) at or above it (`COM1_UNIT_TYPES`). None is a row a ported
// CoM 1 routine tests for equality: the constructor family's Zombies 0xAE, Golem 0x51 and
// Catapult 0x25 (`com1:0x8EE28`, `0x8EE37`, `0x8EEA4`), the mana table's Angel 0xB1, Apprentices
// 0x3E and Djinn 0xC3 (`0x8F3A7`), the healing target screen's Zombies and Skeletons 0xA5
// (`0x86376..0x86399`), the combat-summon loader's Demon 0xA9, Paladins 0x71, Centaurs 0x36 and
// Catapult (`0x75D1B`, `0x75D51`, `0x75D5B`), and the preparation pass's Hydra 0xA3 and Behemoth
// 0xBC (`0x6CAA7..0x6CABC`). In no build is a candidate Floating Island's row (190), an in-place
// row (`UT_IN_PLACE_FANTASTIC_ROWS`) or a combat-summon row (`UT_COMBAT_SUMMON_ROWS`).
const DOS_CUSTOM_UNIT_TYPES = (() => {
  const rows = Object.freeze({ normal: Object.freeze([44, 87]), fantastic: Object.freeze([165, 166]) });
  return Object.freeze({ 'mom_1.31': rows, 'mom_cp_1.60.00': rows,
    'com_6.08': Object.freeze({ normal: Object.freeze([44, 53]),
      fantastic: Object.freeze([167, 166]) }) });
})();

// The shipped `unit_types` table, as bytes and as decoded read-only rows, built once per version,
// with one zero row after it for the load's two-byte over-copy (`unitcalc.c`, `Load_Battle_Unit`,
// 131:0x8EAC1..0x8EAEA).
const DOS_UNIT_TYPE_TABLES = {};
function dosUnitTypeTable(version) {
  if (!DOS_UNIT_TYPE_TABLES[version]) {
    const stride = dosVersionLayouts(version).unit_types.stride;
    const shipped = dosShippedUnitTypeRows(version);
    const rowCount = shipped.length;
    const bytes = new Uint8Array((rowCount + 1) * stride);
    for (const r of shipped) bytes.set(r.bytes, r.type * stride);
    const rows = [];
    for (let t = 0; t < rowCount; t++) {
      rows[t] = dosDecodeUnitTypeRow(bytes.subarray(t * stride, (t + 1) * stride), version);
    }
    DOS_UNIT_TYPE_TABLES[version] = Object.freeze({ bytes, rows: Object.freeze(rows) });
  }
  return DOS_UNIT_TYPE_TABLES[version];
}

// The players the engine state holds records for.
const DOS_PLAYERS = 6;
