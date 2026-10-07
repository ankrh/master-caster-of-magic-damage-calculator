// --- Card state and globals into DOS engine state ---
//
// `dosTranslatePreparation` translates one card and fixed settings into its private native
// records. Matchup geometry and participation are queried separately in dos_run.js.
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
//     branches for a player other than the human, so `dosTranslatePreparation` halts rather than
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
//     `Load_Battle_Unit`'s row copy, the ported routines read no other unstated byte, and the
//     engine's beyond them only Transport (the loader, 131:0x761CF, for a sailing unit in a city
//     combat, which the Sailing deviation refuses; `Unit_Moves2`, `Battle_Unit_Moves2`) and the
//     upkeep byte +0x0C, into a battle-record field the click does not read (131:0x96264).
//     The engine's tests of a type range answer from the card's Fantastic control (CLAUDE.md,
//     *Rulings*): a non-Fantastic card's row is below Magic Spirit's, 0x9A, and a Fantastic
//     card's at or above it, which is what `Calc_Unit_Level`'s two tests read (131:0x9764A,
//     0x977EF). No candidate row is the one a ported equality test names: Floating Island's, the
//     loader's and the per-side status pass's, which the matchup's admission tests
//     (`special_type_word`, below). No candidate is a hero's or a ship's row. Each side keeps a fixed candidate in its private unit-type table;
//     matchup readers resolve that row per unit, even when native type ids coincide.
//   - the unit's XP is `TBL_Experience[level]` for the base experience the card states, Normal
//     to Elite: the least XP of that level, the value `Create_Unit` gives a unit built at it
//     (`unitcalc.c`, 131:0x97D6D..0x97DD1). `Calc_Unit_Level` is the one ported reader of XP and
//     reads only which threshold band the XP is in, so every XP of the band gives its result.
//     `_UNITS[].Level` is stated as the same level, which `Calc_Unit_Level` returns unchanged
//     for a type at or above Magic Spirit's row; `dosPrepareNativeUnit` stores its return, the stored
//     level at the click (CLAUDE.md, *Rulings*);
//   - each owner's `warlord` byte is 1 when the card marks the owning wizard's Warlord retort
//     and 0 otherwise: `Calc_Unit_Level` tests it `> 0` (131:0x977BA) and is its one located
//     reader (F505, answer 5);
//   - a custom card's Caster control is the row bit `USA_CASTER_20` (UC:78), the bit two of the
//     1.31 roster's three Caster rows carry (Efreet and Djinn; Arch Angel carries `USA_CASTER_40`).
//     The card has one control where the engine has two bits. Which bit a unit carries moves only
//     its `mana_max` (UC:2387-2392) and the `mana` copied from it, which the one ported read,
//     the Haste ranged repeat's `mana > 6` (`haste_ranged_repeat`, native/attack_calls.c),
//     passes at either;
//   - fixed city settings determine the preparation city's records (CLAUDE.md, *Rulings*).
//     Preparation uses grid word 1, selecting none of the terrain tests. Matchup admission
//     reads either roster's Sailing bit separately; its water grid word is 0, labelled Ocean
//     (`Reference docs/DOS reconstructed/F443.terrain-source.evidence.md`).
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
//     Crusher's damage (CLAUDE.md, *Rulings*), which the native click's admission states after
//     the combat start leaves them 1 (native/click_admission.c);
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
//   - two players take part (`num_players` 2); preparation loads one actual unit;
//   - the card's Damage Taken is the damage the unit has at the click, and the unit enters the
//     combat undamaged (CLAUDE.md, *Rulings*): `_UNITS[].Damage` is 0, and `dosPrepareNativeUnit`
//     (`dos_run.js`) applies the card's damage after the combat-start passes.

// Each card's `_UNITS` index, which is also its owner's player (conventions above).
const DOS_CARD_UNIT = Object.freeze({ a: 0, b: 1 });

// The ammunition a custom card's shot-using row carries (CLAUDE.md, *Rulings*).
const DOS_CUSTOM_AMMO = 4;

// Race names a custom DOS card can state, as `unit_types.race` bytes (`unitcalc.c`:157-164 for
// races 14 and up; the mundane races are the Tweaker roster's order, `Unit rosters/MoM 1.31 unit
// data.txt`). 'Fantastic, no realm' is `rt_Fantastic_No_Realm`, the race no roster unit has;
// `versionBaseRaces` (`data.js`) offers it on the DOS versions from this table.
const DOS_RACE_BYTES = Object.freeze({ Barbarian: 0, Beastmen: 1, 'Dark Elf': 2,
  Draconian: 3, Dwarven: 4, Gnoll: 5, Halfling: 6, 'High Elf': 7, 'High Men': 8,
  Klackon: 9, Lizardman: 10, Nomad: 11, Orc: 12, Troll: 13, Generic: 14,
  Arcane: 15, Nature: 16, Sorcery: 17, Chaos: 18, Life: 19, Death: 20,
  'Fantastic, no realm': 21 });

// The support table's control sections, each a view of the version's control table by control
// key: the innate row bits, the DOS special block's flags and those stated only for a positive
// byte, the mutation bits, the Caster bits, the owning wizard's globals and retorts, the received
// bonuses, and the requests and global requests the port executes.
function dosControlSections(version) {
  const rows = CONTROL_TABLES[version];
  const of = kind => rows.filter(row => row.kind === kind);
  const byKey = (kind, value) =>
    Object.freeze(Object.fromEntries(of(kind).map(row => [row.key, value(row)])));
  const casters = of('caster');
  if (casters.length !== 1) {
    throw new Error(`dosControlSections: ${version} states ${casters.length} Caster rows.`);
  }
  return {
    innate: byKey('innate', row => Object.freeze([...row.bit])),
    specialFlags: byKey('specialFlag', row => Object.freeze([...row.bit])),
    specialFlagsPositiveOnly: Object.freeze(of('specialFlag').filter(row => row.positiveOnly)
      .map(row => row.key)),
    mutations: byKey('mutation', row => row.bits),
    caster: Object.freeze({ bits: casters[0].bits, custom: casters[0].custom }),
    wizardGlobals: byKey('wizardGlobal', row => row.index),
    wizardRetorts: byKey('retort', row => row.byte),
    receivedBonuses: byKey('receivedBonus', row => row.field),
    requests: byKey('request', row => Object.freeze({ ...row.request })),
    globalRequests: byKey('globalRequest', row => Object.freeze({ ...row.request })),
  };
}

// `DOS_REQUEST_ORDER`'s entry for a version, below.
function dosRequestOrder(version) {
  const calcKeys = new Map(abilityUiDefs().map(def => [def.uiKey, def.calcKey]));
  const order = Object.fromEntries(REQUEST_GROUPS.map(group => [group, []]));
  for (const row of controlRequestRows(version)) {
    const key = row.kind === 'request' ? calcKeys.get(row.key) : row.key;
    if (!key) throw new Error(`dosRequestOrder: ${version} request '${row.key}' names no control.`);
    order[row.group].push(key);
  }
  return Object.freeze(Object.fromEntries(Object.entries(order)
    .map(([group, keys]) => [group, Object.freeze(keys)])));
}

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
    // The control sections (`dosControlSections`).
    ...dosControlSections('mom_1.31'),
  }),
});

// The request list by group, each the version's request rows in the control table's order
// (`controlRequestRows`, `control_tables.js`): a card control by its calc key, a global by its
// field. The list, its groups and why it is in that order are the control table's.
const DOS_REQUEST_ORDER = Object.freeze({ 'mom_1.31': dosRequestOrder('mom_1.31') });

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

// The City positions' kinds, as the refusal of a city combat with no pair of squares of those
// kinds at the click's distance names them (`dosNativeRefusalView`, `dos_native.js`).
const DOS_CITY_POSITION_NAMES = Object.freeze({ outside: 'outside the city',
  wall: 'on a wall square', inner: 'on an inner square' });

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

// The card's ability controls that are not at their off value, as `{uiKey, key}`.
function dosMarkedControls(state) {
  const marked = [];
  for (const def of abilityUiDefs()) {
    const uiKey = cardStateAbilityUiKey(def);
    if (!(uiKey in state.abilities)) continue;
    if (state.abilities[uiKey] === versionGatedClearedValue(def)) continue;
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
  const bits = { Attribs_1: 0, Attribs_2: 0, Abilities: 0, attack_attributes: 0 };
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
    throw new Error(`Preparation: side ${side} states city position `
      + `${JSON.stringify(state.cityPosition)}, which is none of ${table.cityPosition.join(', ')}.`);
  }
  if (!table.armor.includes(state.armor)) unsupported(`armor '${state.armor}'`);
  if (!(state.level in table.level)) {
    throw new Error(`Preparation: side ${side} states level ${JSON.stringify(state.level)}, `
      + `which is none of ${Object.keys(table.level).join(', ')}.`);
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
    unsupported(`ranged type '${state.rtbType}'`);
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
      throw new Error(`Preparation: side ${side} ${controlLabel(def, version)} is outside its `
        + 'integer range.');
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
    else {
      throw new Error(`Preparation: side ${side} marks '${control.uiKey}', which the `
        + `${version} control table does not offer.`);
    }
  }
  const stated = dosStatedRowBits(state, table, innateKeys);

// The DOS unit-type layout has no To Block field
// (`Reference docs/DOS reconstructed/F398.records.evidence.md`, *`unit_types`*).
// The gating pass states the modern control 0 here
  // (`applyVersionGating`, `card_state.js`).
  if (dosInteger(state.toBlkMod, `side ${side} To block`) !== 0) {
    throw new Error(`Preparation: side ${side} states To block ${state.toBlkMod}, which no `
      + 'DOS card offers.');
  }
  // The card's one To hit is the unit type's To_Hit, which serves every attack (UC:2308).
  const toHit = dosInteger(state.toHitMod, `side ${side} To hit`);
  if (toHit % 10 !== 0) unsupported(`To hit ${toHit}% is not a whole To_Hit step`);
  const damage = dosInteger(state.dmg, `side ${side} Damage Taken`);
  if (damage < 0) {
    throw new Error(`Preparation: side ${side} states Damage Taken ${damage}.`);
  }

  const roster = identity.templateId !== null && identity.templateId !== undefined;
  const templateId = identity.templateId;
  let row = null;
  let type;
  if (roster) {
    const shipped = dosShippedUnitTypeRows(version).find(r => r.type === templateId);
    if (!shipped) {
      throw new Error(`Preparation: side ${side} names roster template ${templateId}, which `
        + `the ${version} unit_types table does not have.`);
    }
    type = templateId;
    row = Uint8Array.from(shipped.bytes);
    const decoded = dosDecodeUnitTypeRow(row);
    // A roster card states its row; a card differing from it would be a different unit. A
    // roster selection states the row itself (`mom131RosterRowStatement`, `card_state.js`), so
    // what this comparison guards is a card state no selection made: one restored from saved
    // state or a share link, whose locked controls are restored as saved (`updateUnitLock` with
    // `applyValues` false, `ui_units.js`), or a fixture's own `dosSpecial` beside a roster unit
    // (`presetToCardState`).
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
    // carrying either bit (`mom131RosterRowStatement`).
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
    // The row index is the side's (`DOS_CUSTOM_UNIT_TYPES`, `dosTranslatePreparation`).
    type = null;
    const layout = DOS_LAYOUTS.unit_types;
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
      Attribs_1: stated.bits.Attribs_1 | (caster ? table.caster.custom : 0),
      Attribs_2: stated.bits.Attribs_2,
      attack_attributes: stated.bits.attack_attributes,
      Spec_Att_Attrib: stated.Spec_Att_Attrib,
    };
    // The row's movement is some movement left (conventions above), as `Battle_Unit_Moves2`'s
    // movement computation is taken to return (`DOS_MOVEMENT_LEFT`, `dos_combat.js`).
    values.Move_Halves = DOS_MOVEMENT_LEFT;
    // A ranged attack is `Battle_Unit_Has_Ranged_Attack`'s (`combat.c`:2802-2807); without a
    // Caster bit the row carries 4 ammunition (CLAUDE.md, *Rulings*), and otherwise none.
    values.ammo = values.ranged_type > RAT_RANGED_FLOOR && values.ranged_type < RAT_THROWN
      && !(values.Attribs_1 & USA_CASTER_MASK) ? DOS_CUSTOM_AMMO : 0;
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

// One unit's requests, in the request list's order: its card's `{ key, side, spell, beneficial }`,
// with `draw` for a Warp Creature outcome, and a marked global's `{ key, side: null, spell,
// caster }`.
function dosOrderedRequests(version, table, card, side, globalKeys) {
  const order = DOS_REQUEST_ORDER[version];
  const listed = [...order.immunities, ...order.buffs, ...order.debuffs];
  const requests = [];
  const marked = [...globalKeys, ...card.requests.map(control => control.key)];
  for (const key of marked) {
    if (!listed.includes(key)) {
      throw new Error(`Preparation: the ${version} request list does not place '${key}'.`);
    }
  }
  for (const key of listed) {
    if (globalKeys.includes(key)) {
      requests.push({ key, side: null, ...table.globalRequests[key] });
    }
    const control = card.requests.find(marked => marked.key === key);
    if (control) {
      requests.push({ key, side, ...table.requests[control.uiKey] });
    }
  }
  return requests;
}

// The checks of one translated card and the fixed settings before any record is stated: the
// globals' values, the inputs the port does not execute, and what the statements read from the
// support table. The native module states its records from the same checks
// (dosNativePreparationInput, `dos_native.js`).
function dosTranslateUnitChecks(card, side, globals) {
  const version = globals.version;
  const table = dosSupportTable(version);
  if (!(globals.cityWalls in table.cityWalls)) {
    throw new Error(`Preparation: unknown city walls ${JSON.stringify(globals.cityWalls)}.`);
  }
  // A global the version's control table has no row for is one the port does not execute: it is
  // held to the value the gating clears it to (`applyGlobalVersionGating`, `card_state.js`), and
  // another value is unsupported. A count's off value is an integer string, compared as the
  // integer it states.
  const reasons = [];
  for (const field of GLOBAL_ENCHANTMENT_CONTROL_IDS) {
    if (globalEnchantmentAllowedForVersion(field, version)) continue;
    const off = Object.hasOwn(GLOBAL_VALUE_CONTROL_OFF_VALUES, field)
      ? GLOBAL_VALUE_CONTROL_OFF_VALUES[field] : false;
    const value = globals[field];
    const isOff = typeof off === 'string' && /^\d+$/.test(off)
      ? dosInteger(value, field) === Number(off) : value === off;
    if (!isOff) reasons.push(`Globals: ${field}: not offered in this version`);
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
    if (cross.eyeOfHeaven) reasons.push(`Globals: side ${side} Eye of Heaven: no 1.31 engine field`);
  }
  if (!table.strategicDefender.includes(globals.strategicDefender)) {
    throw new Error(`Preparation: strategic defender ${JSON.stringify(globals.strategicDefender)} `
      + `is none of ${table.strategicDefender.join(', ')}.`);
  }
  // The city, inferred from the controls that state one (conventions above).
  const wallsWord = table.cityWalls[globals.cityWalls];
  const inCity = globalsStateCity(globals);
  reasons.push(...card.reasons);
  if (reasons.length) return { supported: false, unsupported: reasons };
  if (typeof globals.chaosSurgeHeld !== 'boolean') {
    throw new Error(`Preparation: chaosSurgeHeld is ${JSON.stringify(globals.chaosSurgeHeld)}, `
      + 'which is not a boolean.');
  }
  return { supported: true, table, version, globalKeys, wallsWord, inCity };
}

// Translate one unit and the fixed battlefield settings into the native loader's records.
function dosTranslateUnitState(card, side, globals) {
  const checked = dosTranslateUnitChecks(card, side, globals);
  if (!checked.supported) return checked;
  const { table, version, globalKeys, wallsWord, inCity } = checked;
  const g = dosNewEngineState(table.build, version, [card]);
  const defenderPlayer = globals.strategicDefender === 'a' ? 0 : 1;
  const attackerPlayer = 1 - defenderPlayer;
  // The combat square and the prepared unit standing on it. The attacker's unit is the combat
// routine's list; the defender's is found by the loader on the square
// (`Reference docs/DOS reconstructed/F399.combat-start.evidence.md`, terms L and S).
  const square = { wx: 10, wy: 10, wp: 0 };
  g.combat_square = square;
  putStated(g.grid, 'square', 1, 'convention:preparation has no opponent-dependent terrain');
  for (const [name, i] of Object.entries(DOS_CARD_UNIT)) {
    const unit = g._UNITS[i];
    if (name !== side) {
      putStated(unit, 'wx', -1, 'translation:no other unit is present during preparation');
      putStated(unit, 'owner_idx', i, 'convention:card side');
      continue;
    }
    putStated(unit, 'wx', square.wx, 'convention:combat square');
    putStated(unit, 'wy', square.wy, 'convention:combat square');
    putStated(unit, 'wp', square.wp, 'convention:combat square');
    putStated(unit, 'owner_idx', i, 'convention:card side');
    g.receivedBattlefieldBonuses.push({ side: name, owner: i, values: card.receivedBonuses });
    putStated(unit, 'type', card.type, name === 'a' ? 'card a:unit' : 'card b:unit');
    // ENGINE-CLAIM[heroStartingRecords]
    // PROVENANCE[heroStartingRecords]: VERIFIED versions=mom131; sources=Reference docs/DOS reconstructed/hero_init.c@span:40:f0957da00c011197b3f42b75 | Reference docs/DOS reconstructed/hero_init.c@span:21:9a5863f28579719269130aac | Reference docs/DOS reconstructed/unitcalc.c@span:11:63eb8b20ff754ea52b5d541b
    putStated(unit, 'Hero_Slot', card.hero ? 0 : HERO_SLOT_NONE, `card ${name}:hero identity`);
    if (card.hero) {
      const heroRecord = dosNewRecord('s_HERO');
      putStated(heroRecord, 'abilities', card.hero.abilities,
        `card ${name}:fixed hero talents and stated random outcome`);
      putStated(heroRecord, 'CastingSkill', card.hero.CastingSkill,
        `card ${name}:fixed hero casting skill and stated random outcome`);
      g._HEROES2[i][card.type] = heroRecord;
      const slot = dosNewRecord('hero_slots');
      putStated(slot, 'unit_idx', i, `card ${name}:owned hero slot`);
      for (let item = 0; item < HERO_ITEM_SLOTS; item++) {
        putStated(slot, 'Items', ITEM_SLOT_EMPTY, 'convention:hero equipment is empty', item);
      }
      g.players[i].Heroes[0] = slot;
    }
    const experienceControl = card.hero ? 'hero rank' : 'level';
    putStated(unit, 'Level', card.unit.level, `card ${name}:${experienceControl}`);
    putStated(unit, 'XP', card.unit.xp, `card ${name}:${experienceControl}`);
    putStated(g.players[i], 'warlord', card.wizardRetorts.includes('warlord') ? 1 : 0,
      `card ${name}:owning wizard's Warlord retort`);
    putStated(unit, 'mutations', card.unit.mutations, `card ${name}:weapon and undead`);
    putStated(unit, 'Damage', 0, 'ruling:the unit enters the combat undamaged');
    // The side's wizard is the unit's owner, player `i` (convention above).
    for (const index of card.wizardGlobals) {
      putStated(g.players[i], 'Globals', 1, `card ${name}:owning wizard`, index);
    }
  }
  // Card A's side is player 0, the human player (CLAUDE.md, *Rulings*; conventions above).
  const humanUnit = g._UNITS[DOS_CARD_UNIT.a];
  if (humanUnit.owner_idx !== HUMAN_PLAYER_IDX || g.DGROUP.g_BD8C !== HUMAN_PLAYER_IDX
      || PLAYER0_CHAOS_SURGE_PLAYER !== HUMAN_PLAYER_IDX) {
    throw new Error(`Preparation: card a's unit is player ${humanUnit.owner_idx}'s, g_BD8C `
      + `is ${g.DGROUP.g_BD8C} and the human player is ${HUMAN_PLAYER_IDX}; the Ruling that card A's `
      + 'side is player 0, the human player, requires all three to be player 0.');
  }
  // 1.31 reads player 0's Chaos Surge byte for the units of both sides (UC:2519-2539).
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
  return {
    supported: true, g, side,
    args: { L: attackerPlayer, S: defenderPlayer,
      list: DOS_CARD_UNIT[side] !== attackerPlayer ? [] : [attackerPlayer], square },
    click: { units: { [side]: 0 } },
    unitRecords: { [side]: DOS_CARD_UNIT[side] },
    clickDamage: { [side]: card.unit.damage },
    requests: dosOrderedRequests(version, table, card, side, globalKeys),
  };
}

// The fixed settings both sides' preparations and their matchup share: the globals, and each
// card's City position, which only the matchup reads (CLAUDE.md, *Rulings*: City positions).
function dosCreatePreparationContext(stateA, stateB, globals) {
  if (!globals || typeof globals.version !== 'string') {
    throw new Error('Preparation: globals state no version.');
  }
  const table = dosSupportTable(globals.version);
  if (!table) return { supported: false, unsupported: [`${globals.version} is not ported yet`] };
  return dosFreezePrepared({ supported: true, globals: dosCopyPreparedValue(globals),
    sides: { a: { cityPosition: stateA.cityPosition }, b: { cityPosition: stateB.cityPosition } } });
}

// One unit, prepared from its own card and the globals: no state of the other card enters it.
// In a version with no support table the card is unsupported with the version, and also names a
// shared-slot projectile only the modern rosters state (`MODERN_SLOT_RANGED_TYPES`, `data.js`),
// which no port executes (user, 2026-10-07).
function dosTranslatePreparation(state, side, context) {
  const prepared = dosPreparationCard(state, side, context);
  if (!prepared.supported) return prepared;
  return dosTranslateUnitState(prepared.card, side, context.globals);
}

// The translated card of `state` on `side` (dosTranslateCard) with its row index, or the
// context's reasons the card is unsupported.
function dosPreparationCard(state, side, context) {
  if (!context.supported) {
    if (!MODERN_SLOT_RANGED_TYPES.includes(state.rtbType)) return context;
    return { supported: false, unsupported: [...context.unsupported,
      `${side === 'a' ? 'Attacker' : 'Defender'}: ranged type '${state.rtbType}'`] };
  }
  if (!(side in DOS_CARD_UNIT)) throw new Error(`Preparation: unknown side ${side}.`);
  const { globals } = context;
  const table = dosSupportTable(globals.version);
  const card = dosTranslateCard(state, table, globals.version, side);
  if (!card.roster) {
    card.type = DOS_CUSTOM_UNIT_TYPES[globals.version][card.fantastic ? 'fantastic' : 'normal']
      [DOS_CARD_UNIT[side]];
  }
  return { supported: true, card };
}

// The shipped rows a custom card's row overwrites (conventions above), per Fantastic control:
// side a's, then side b's. MoM 1.31: two Settlers rows (44, 87) below Magic Spirit's row, which
// the 1.31 roster (`units_mom.js`) does not offer; Skeletons (165) and Ghouls (166) at or above
// it, where the roster offers every row (`Unit rosters/MoM 1.31 unit data.txt`).
const DOS_CUSTOM_UNIT_TYPES = Object.freeze({
  'mom_1.31': Object.freeze({ normal: Object.freeze([44, 87]), fantastic: Object.freeze([165, 166]) }),
});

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

// The players the engine state holds records for.
const DOS_PLAYERS = 6;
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
    players: Array.from({ length: DOS_PLAYERS }, () => dosNewRecord('players')),
    _HEROES2: Array.from({ length: DOS_PLAYERS }, () => []),
    battlefield: dosNewRecord('battlefield'),
    combat_enchantments: dosNewRecord('combat_enchantments'),
    holy_bonus: dosNewRecord('holy_bonus'),
    resistance_to_all: dosNewRecord('resistance_to_all'),
    leadership_bonus: dosNewRecord('leadership_bonus'),
    receivedBattlefieldBonuses: [],
    grid: dosNewRecord('grid'),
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
  putStated(g.battlefield, 'walled', 0, 'convention:walled is 0 before the battlefield builder');
  return g;
}
