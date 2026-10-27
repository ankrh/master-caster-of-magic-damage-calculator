// The engine constants only the module's C reads, under the reconstructions' names with
// their raw values: `unitcalc.c`:26-160 and `combat.c`:52-300 unless noted. A constant JavaScript
// also reads is declared in Calculator/dos_records.js and reaches C through the generated header
// (DOS_NATIVE_FLAGS, DOS_NATIVE_VALUES, Calculator/dos_abi.js); tools/build_native.js halts on a
// name declared in both. A flag word is unsigned, as the generated header writes one.
// Part of the DOS engine module; included by native/engine.c after the generated header.

// --- Flag words ---

#define UE_IMMOLATION                    0x00000001u
#define UE_GUARDIAN_WIND                 0x00000002u
#define UE_BERSERK                       0x00000004u
#define UE_CLOAK_OF_FEAR                 0x00000008u
#define UE_WRAITH_FORM                   0x00000020u
#define UE_REGENERATION                  0x00000040u
#define UE_WATER_WALKING                 0x00000100u
#define UE_RESIST_ELEMENTS               0x00000200u
#define UE_ELEMENTAL_ARMOR               0x00000400u
#define UE_STONE_SKIN                    0x00000800u
#define UE_INVISIBILITY                  0x00008000u
#define UE_WIND_WALKING                  0x00010000u
#define UE_FLIGHT                        0x00020000u
#define UE_RESIST_MAGIC                  0x00040000u
#define UE_MAGIC_IMMUNITY                0x00080000u
#define UE_FLAME_BLADE                   0x00100000u
#define UE_ELDRITCH_WEAPON               0x00200000u
#define UE_TRUE_SIGHT                    0x00400000u
#define UE_HOLY_WEAPON                   0x00800000u
#define UE_HEROISM                       0x01000000u
#define UE_BLESS                         0x02000000u
#define UE_LION_HEART                    0x04000000u
#define UE_GIANT_STRENGTH                0x08000000u
#define UE_HOLY_ARMOR                    0x20000000u
#define UE_RIGHTEOUSNESS                 0x40000000u
#define UE_INVULNERABILITY               0x80000000u

// `combat.c`:135-136: the Attribs_1 bits that keep Create Undead's damage regular, 1.31's and
// CP 1.60's (raw 0x0060, 160:0x9A35D).
#define USA_CREATE_UNDEAD_BLOCK_131      USA_IMMUNITY_MAGIC
#define USA_CREATE_UNDEAD_BLOCK_LATER    (USA_IMMUNITY_MAGIC|USA_IMMUNITY_DEATH)

#define UA_REGENERATION                  0x2000u
// The overland target screen's Planar Travel and Wind Walking tests
// (F404.target-screen.evidence.md, *Tests per record*; the executable's Abilities table rows
// 0x2CFB0, 0x2D000).
#define UA_PLANE_SHIFT                   0x0004u
#define UA_WIND_WALKING                  0x1000u
// `combat.c`, section F544: the Abilities bit the click's grid fill's wall-cell pass tests (Wall
// Crusher, 131:0x6D5B1).
#define UA_WALL_CRUSHER                  0x0008u

#define MV_SWIMMING                      0x0004u

#define BUE_MIND_STORM                   0x0008u
// The Combat_Effects bit BU_Apply_Battlefield_Effects tests at 131:0x90860; nothing examined in
// MoM 1.31 sets it, so its writes state an inactive cause (F736.mind-twist.evidence.md).
#define BUE_UNKNOWN_0400                 0x0400u

#define UM_CHAOS_CHANNELS_ARMOR          0x04u
#define UM_CHAOS_CHANNELS_WINGS          0x08u

#define ATT_AUTOMATIC_DAMAGE             ATT_DOOM_DAMAGE
#define ATT_ELDRITCH_WEAPON              0x4000u

// --- Races and ranged types ---

#define rt_Generic                       0x0E
#define rt_Nature                        0x10
#define rt_Sorcery                       0x11
#define rt_Life                          0x13
#define RACE_REALM_BIAS                  0x10

// `combat.c`:66: the key `Battle_Unit_Attack_Magic_Realm` and `Battle_Unit_Defense_Special` take
// for a melee attack.
#define RAT_MELEE_CHANNEL                0
#define RAT_CANNON                       11
#define RAT_SLING                        21
#define RAT_UNKNOWN                      22
#define RAT_LIGHTNING                    30
#define RAT_DEATH_BOLT                   33
#define RAT_ICE_BOLT                     34
#define RAT_PRIEST_SHAMAN                35
#define RAT_DROW                         36
#define RAT_NATURE_BOLT                  38

// --- Unit and hero records ---

// Hero records: R6.1f's BU_Apply_Hero_Abilities reads owner*4 through DS:0x9232,
// type*12, abilities at +0x02/+0x04 and signed CastingSkill at +0x06
// (131:0x8FB70..0x8FB8E, 0x8FE39..0x8FE6A). Owned slots are player+0x76,
// stride 0x1C; HeroSlot_Create_Unit_AC2B6 stores unit_idx at DS:0x9F40 and
// clears the three Items at DS:0x9F50 (131:0xAC354..0xAC3B9, F505 evidence).
#define HERO_SLOT_NONE                   (-1)
#define HERO_ITEM_SLOTS                  3
#define ITEM_SLOT_EMPTY                  (-1)
// `unitcalc.c`, section F486 (`Calc_Unit_Level`, F486.calc-unit-level.evidence.md): the end of a
// normal unit's and of a hero's threshold loop over `TBL_Experience`, the level Heroism raises a
// unit to, the level cap, and the unit type the Crusade test compares below: the routine's own
// immediate in an unsigned byte compare (131:0x977EF), not the SPELLDAT word its type gate
// reads (`spell_field(SPELL_MAGIC_SPIRIT,SPELL_FIELD_EFFECT_LO)`, 131:0x97654). Only the Crusade
// test reads it.
#define UNIT_LEVEL_NORMAL_XP_END         4
#define UNIT_LEVEL_HERO_XP_END           9
#define UNIT_LEVEL_HEROISM               3
#define UNIT_LEVEL_MAX                   8
#define UT_MAGIC_SPIRIT                  0x9A
// The unit type the Zombie Mastery branch of the post-combat routine stores, its immediate
// (`combat.c`, section F778, 131:0x9C441).
#define UT_ZOMBIES                       0xAE
// The record tests of the two conversions that make a unit in place (`combat.c` and `overland.c`,
// sections F778), under the reconstructions' names: Zombie Mastery's bound on the battle record's
// signed race (131:0x9C3D0) and the raw `Hero_Slot` byte 0xFF it admits (0x9C3F5); Lycanthropy's
// unsigned bound on the unit's type (0xAD8A2), the `unit_types.Abilities` bit that refuses
// (0xAD8F4), and the `mutations` bits that refuse, raw 0x3C (0xAD939).
#define F778_BU_RACE_UNKNOWN_0F          0x0F
#define F778_UNITS_HERO_SLOT_UNKNOWN_FF  (-1)
#define F778_UNITS_TYPE_UNKNOWN_23       0x23
#define F778_UA_UNKNOWN_0001             0x0001u
#define F778_LYCANTHROPY_REFUSED_MUTATIONS 0x3Cu
// CP 1.60's additions to the Zombie Mastery branch (`combat.c`, section F778): the battle record's
// Attribs_1 low-byte bits that refuse, raw 0x60 (160:0x9C3C9), and the `_UNITS` stores of
// `Finished` (0x9C465), `moves2` (0x9C46A) and `Status` (0x9C46F).
#define F778_BU_ATTRIBS1_REFUSE_LOW_BYTE (USA_IMMUNITY_MAGIC|USA_IMMUNITY_DEATH)
#define F778_UNITS_FINISHED_SET          1
#define F778_UNITS_MOVES2_CLEAR          0
#define F778_UNITS_STATUS_UNKNOWN_0      0
// CoM 1's additions (F778, *CoM 1*; D37): Lycanthropy's AND of the enchantments' high word with
// raw 0xD66F (com1:0xADA71), and Zombie Mastery's store of `_UNITS.Sight_Range` (com1:0x9C45B).
#define COM1_LYCANTHROPY_KEPT_ENCHANTMENTS 0xD66FFFFFu
#define COM1_ZOMBIES_SIGHT_RANGE         1
#define bus_Active                       0
#define BU_TARGET_NONE                   (-1)
#define BU_PICTURE_UNASSIGNED            (-1)
#define BATTLE_UNIT_TYPE_COPY_BYTES      0x24
#define BATTLE_DAMAGE_KIND_COUNT         3

// --- Combat and city enchantments, the city and the grid ---

#define CE_TRUE_LIGHT_ATTACKER           0x00
#define CE_TRUE_LIGHT_DEFENDER           0x01
#define CE_DARKNESS_ATTACKER             0x02
#define CE_DARKNESS_DEFENDER             0x03
#define CE_WARP_REALITY_ATTACKER         0x04
#define CE_WARP_REALITY_DEFENDER         0x05
#define CE_BLACK_PRAYER_ATTACKER         0x06
#define CE_BLACK_PRAYER_DEFENDER         0x07
#define CE_METAL_FIRES_ATTACKER          0x0A
#define CE_METAL_FIRES_DEFENDER          0x0B
#define CE_PRAYER_ATTACKER               0x0C
#define CE_PRAYER_DEFENDER               0x0D
#define CE_HIGH_PRAYER_ATTACKER          0x0E
#define CE_HIGH_PRAYER_DEFENDER          0x0F
#define CE_MASS_INVISIBILITY_ATTACKER    0x16
#define CE_MASS_INVISIBILITY_DEFENDER    0x17
#define CE_PRAYER_ON                     1
#define COMBAT_ENCHANTMENT_FROM_CITY     0x02
#define COMBAT_ENCHANTMENT_FROM_GLOBAL   0x03
// `combat.c`, the F424 block: the bytes `0x7AB77` clears (131:0x7ACA5).
#define CE_CLEARED_BYTES                 0x1E

// `city_enchantments[]` index 0x00, whose byte `0xD89F0` turns into the battlefield's
// `wall_of_fire` (F398, *City record*).
#define CITY_ENCHANT_WALL_OF_FIRE        0x00
#define CITY_ENCHANT_CLOUD_OF_SHADOW     0x06
// Index 8, Flying Fortress, which CP 1.60's `BU_Can_Melee_Across_City_Wall` tests at battlefield
// +0x1586 (`combat.c`, its CP160 arm; 160:0x87D3C).
#define CITY_ENCHANT_FLYING_FORTRESS     0x08
#define CITY_ENCHANT_HEAVENLY_LIGHT      0x15
// Index 0x17, whose byte `0xD89F0` turns into the battlefield's `wall_of_darkness` (F398).
#define CITY_ENCHANT_WALL_OF_DARKNESS    0x17
#define COMBAT_STRUCTURE_CITY            0x0001
#define BATTLEFIELD_BONUS_SLOTS          7

// `combat.c`:256-259 and 276-281: the city's 4x4 of squares the in-city test
// `Battle_Unit_In_City_Wall_Box` accepts, and its inner four, which
// `Combat_Grid_Cell_Has_City_Wall` rejects (F413).
#define CITY_WALL_BOX_CGX_FIRST          5
#define CITY_WALL_BOX_CGX_LAST           8
#define CITY_WALL_BOX_CGY_FIRST          10
#define CITY_WALL_BOX_CGY_LAST           13
#define WALL_PATCH_X_FIRST               6
#define WALL_PATCH_X_LAST                7
#define WALL_PATCH_Y_FIRST               11
#define WALL_PATCH_Y_LAST                12

// `combat.c`, section F442: the click handler's wall-cell grid byte, the player whose clicks show
// the ranged-refusal messages, and the city's gate, the square `BU_Can_Melee_Across_City_Wall`
// exempts.
#define CMB_GRID_WALL_CELL               0x63
#define HUMAN_PLAYER_IDX                 0
#define CITY_GATE_CGX                    8
#define CITY_GATE_CGY                    12
// `combat.c`, section F544: the fill's background byte 0xFE (131:0x6D56C), as the handler reads
// it sign-extended.
#define CMB_GRID_BACKGROUND              (-2)
// The cell CoM 1's grid-fill fragment leaves a move target whatever its cost: its index equals
// the path grid's reachable mark 1 (F544_PATH_REACHABLE; com1:0x6C5D0..0x6C5D7). The move-target
// byte itself is CMB_GRID_MOVE_TARGET (Calculator/dos_records.js).
#define F544_PATH_REACHABLE_CELL         1

// --- Overland enchantments ---

#define OE_ETERNAL_NIGHT                 0x00
// The byte the overland cast's common exit scans, DS 0xA354 in the player stride
// (`Reference docs/DOS reconstructed/F404.target-screen.evidence.md`, *Context*), is
// `Globals[8]` of the `players` layout (Calculator/dos_records.js). The constant's Nature's Wrath
// label is inferred; that evidence does not establish the enchantment's identity.
#define OE_NATURES_WRATH                 0x08
#define OE_CHAOS_SURGE                   0x0A
// `unitcalc.c`:392 — MoM 1.31's unindexed Chaos Surge read is player 0's `Globals[0x0A]`:
// DS:0xA356 is the player table 0x9ECA + 0x48C (F398, *Player record*).
#define PLAYER0_CHAOS_SURGE_PLAYER       0

// --- The attack ---

// `combat.c`:30-31: the engine's false word (its true word is Calculator/dos_records.js's).
#define ST_FALSE                         0
// `combat.c`:50-54: `BU_ProcessAttack`'s attack mode.
#define am_Melee                         0
#define am_ThrownOrBreath                1
#define am_Ranged                        2
// `combat.c`:226-228, the MoM ranged distance divisor and the Long Range penalty.
#define MOM_RANGED_DISTANCE_DIVISOR      3
#define LONG_RANGE_DISTANCE_PENALTY      1
// `combat.c`:150, the mana 1.31's Haste ranged repeat needs more than (131:0x993AB), and CP 1.60's
// at least (160:0x993AB).
#define MOM_HASTE_MANA_FLOOR             6
// `combat.c`:71-72: the magic ranged types CP 1.60's Haste ranged repeat tests, unsigned
// (160:0x99384..0x9938A).
#define RAT_MAGIC_FIRST                  30
#define RAT_MAGIC_LAST_EXCL              40
// `combat.c`:236-237: the d10 rolls' faces and target.
#define D10_SIDES                        10
#define ROLL_TARGET_BASE                 8
// Every die of the attack is `Random(faces)` (file 0xFFA8..0x10037 in both builds). It shifts nine
// bits out of its 32-bit LFSR at DS:0x7846 into a word (0xFFCF..0x10009) and returns that word mod
// faces, plus 1 (0x10022..0x10029). CP 1.60 changes only the LFSR's feedback taps
// (`Reference docs/DOS reconstructed/F448.3.cp160-click.evidence.md`, *Random*), so the
// word-to-face map is 1.31's. The word is taken uniform over 0..511, so a face's chance is the
// number of words of its residue over 512, and a die whose face count does not divide 512 favours
// its low faces: a d10's 1 and 2 are 52/512 each, its other faces 51/512. The module weights its
// dice so (native/plan.c). CoM 1 shifts thirteen bits (com1:0xFFCF), so its words are 0..8191, a
// d10's 1 and 2 are 820/8192 each and its other faces 819/8192
// (`Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md`, *Random*).
#if BUILD == COM1
#define RANDOM_BITS                      13
#else
#define RANDOM_BITS                      9
#endif
#define RANDOM_WORDS                     (1<<RANDOM_BITS)
// `combat.c`:261-274: `Battle_Unit_Defense_Special`'s markers and MoM constants.
#define DEF_SPECIAL_NONE                 0
#define DEF_SPECIAL_WEAPON_IMMUNITY      1
#define DEF_SPECIAL_FULL                 2
#define MOM_DEFENSE_SPECIAL_VALUE        50
#define MOM_WEAPON_IMMUNITY_FLOOR        10
#define MOM_BLESS_DEFENSE                3
#define MOM_ELEMENTAL_ARMOR_DEFENSE      10
#define MOM_RESIST_ELEMENTS_DEFENSE      3
// `combat.c`:110-113, 222-229, 287: the spell-damage routine's damage-limit flag, the ranged type
// it asks `Battle_Unit_Defense_Special` with, the Invulnerability reduction, and the strength
// overrides Immolation and Wall of Fire pass it (0 keeps the record's own strength).
#define ATT_DAMAGE_LIMIT                 0x2000u
#define SPELL_DAMAGE_RANGED_TYPE_MOM     0x26
#define INVULNERABILITY_DAMAGE_REDUCTION 2
#define MOM_IMMOLATION_STRENGTH          4
#define MOM_WALL_OF_FIRE_STRENGTH        0
// `combat.c`:40-45: the battle record's damage kinds and `Battle_Unit_Heal`'s temp-hits argument.
#define DMG_REGULAR                      0
#define DMG_UNDEATH                      1
#define DMG_IRREVERSIBLE                 2
#define TEMP_HITS_DISABLED               0
// `combat.c`:60: the irreversible damage CP 1.60's `Battle_Unit_Heal` leaves at most (160:0x7FEC0).
#define CP160_IRREVERSIBLE_DAMAGE_CAP    0x00C8
// `unitcalc.c`:87-88: the Attribs_2 bits CP 1.60's `BU_Construct` copies from the type row, and
// those it keeps (160:0x8EED8).
#define USA2_TYPE_IMPORT_MASK            (USA2_IMMOLATION|USA2_CAUSE_FEAR)
#define USA2_TYPE_IMPORT_KEEP            0x00D7u

// The redraw's Image_Effect (`combat.c`, sections R6.5a and F509): every call of the redraw
// `0x767A0` near-calls the per-unit pass `0x774FB` at 131:0x767AF (F509, *The pass `0x774FB`*),
// which writes each active unit's `Image_Effect` (`+0x60`), and the click's grid fill reads it
// (`0x6D3EE`, 131:0x6D61B): a unit whose value is 5 gets no index on its square. 0x7BE3B's reveal
// range: an enemy active unit at `Range_To_Battle_Unit` below it sees the unit
// (131:0x7BF95..0x7BF99, signed). Then the values `Image_Effect` is written.
#define F509_SEEN_RANGE                  2
#define F509_IE_NONE                     0
#define F509_IE_BLACK_SLEEP              1
#define F509_IE_WARPED                   3
#define F509_IE_INVISIBLE_SEEN           4
#define F509_IE_INVISIBLE_HIDDEN         5

// --- `SPELLDAT.LBX` records and the cast routines ---

// Record indices no JavaScript reads (the others are Calculator/dos_records.js's, by the same
// convention): Planar Travel and Regeneration (F405.spell-eligibility.evidence.md,
// *Records*); Banish (F423.first-action.evidence.md); Creature Binding, Warp Wood and Healing
// (`combat.c`, section F471, the `SPL_*` record names); and 0x7A, whose name the reconstruction
// leaves unresolved (`combat.c`, section P1.3, `P1_3_SPELL_ID_UNKNOWN_7A`); and the records CP 1.60's
// target screen adds tests for, Dispel Evil (`P1_3_SPELL_ID_UNKNOWN_86`, 160:0x8603F), Life Drain
// (160:0x8613C) and Possession (160:0x85C52; F250.4.dos.evidence.md, *CP 1.60 diff pass*); and
// Entangle, whose combat enchantment CP 1.60's store reads (`F402_SPL_ENTANGLE`, 160:0x828BD).
#define SPELL_REGENERATION               0x1F
#define SPELL_BANISH                     0x40
#define SPELL_CREATURE_BINDING           0x49
#define SPELL_WARP_WOOD                  0x51
#define SPELL_UNKNOWN_7A                 0x7A
#define SPELL_HEALING                    0x7D
#define SPELL_PLANAR_TRAVEL              0x8A
#define SPELL_DISPEL_EVIL                0x86
#define SPELL_LIFE_DRAIN                 0xA7
#define SPELL_ENTANGLE                   0x21
#define SPELL_POSSESSION                 0xAC
#define SPELL_CLASS_UNKNOWN_15           0x15
// The records the class-5 bodies of the target screen and the resolver compare (`combat.c`,
// section F471, the `SPL_*` and `COM1_SPL_*` names; F449.5f.com1-target-screen.evidence.md,
// *Class bodies and target types*): Earth to Mud, Cracks Call, Disrupt, Magic Vortex, and CoM 1's
// Heroic Heart (Raise Dead, Animate Dead, Exaltation and Mystic Surge are `dos_records.js`'s);
// and the record CoM 1's target screen sends to its Death Immunity test (com1:0x8613C,
// 0x86150) beside Life Drain, Syphon Life; and Confusion, whose outcomes CoM 1's class-13/16
// island draws
// at the cast (com1:0x822F4).
#define SPELL_CONFUSION                  0x2E
#define SPELL_EARTH_TO_MUD               0x01
#define SPELL_CRACKS_CALL                0x0B
#define SPELL_DISRUPT                    0x52
#define SPELL_MAGIC_VORTEX               0x69
#define SPELL_HEROIC_HEART_COM1          0xCC
#define SPELL_SYPHON_LIFE_COM1           0xAF
// CoM 1's class-5 heal call (`combat.c`, section F471, its COM1 arms; F449.5e): Battle_Unit_Heal's
// healing for Heroic Heart, Exaltation and Healing (com1:0x82C27, 0x82C21, 0x82C9E), and
// Exaltation's third argument 1, the surplus arm (com1:0x82C1E). The target screen's refusal of
// a heal on a unit of the battle race Fantastic of no realm, of the Zombies or Skeletons type, or
// with the Undead mutation (com1:0x86368..0x863A0; MESSAGE.LBX record 0x4A).
#define COM1_HEROIC_HEART_HEALING        3
#define COM1_EXALTATION_HEALING          8
#define COM1_EXALTATION_TEMP_HITS        1
#define COM1_HEALING_HEALING             5
#define COM1_UT_SKELETONS                0xA5
// The combat target screen's no-unit arm (CP 1.60 and CoM 1, F457.4.com1-returns.evidence.md):
// the column that splits types 5 and 4 (160:0x86789, 0x86794), the bounds of the signed 16-bit
// column less row and column plus row (0x86816, 0x8681B, 0x86824, 0x86829), and the square the
// battlefield's `unknown_14F2` refuses (0x8683A, 0x8683F).
#define F457_4_SPLIT_COLUMN              11
#define F457_4_DIFF_MAX                  9
#define F457_4_DIFF_MIN                  (-9)
#define F457_4_SUM_MIN                   11
#define F457_4_SUM_MAX                   29
#define F457_4_14F2_COL                  6
#define F457_4_14F2_ROW                  11
// The returns (`combat.c`, section F468, its COM1 branches): the statuses their scans test (3, the
// last a live unit has; 6, which neither returns; com1:0xAB08A, 0xAB0A5, 0xAB4C8), the animation's
// status 4 (com1:0xAB493), the movement cache's reset byte (`Grey_Hits` 0xFF, com1:0xAB2C2), and
// the size of each routine's candidate array, which it does not bound (Raise Dead's 8 words at
// [bp-0x14], Animate Dead's 17 at [bp-0x2A]).
#define F468_BUS_LAST_LIVE               3
#define F468_BUS_UNRETURNABLE            6
#define F468_BUS_RAISE_ANIMATION         4
#define GREY_HITS_UNINITIALIZED          (-1)
// The statuses the elimination tail stores (`combat.c`, BU_ApplyDamage, R6.2f; F468, *Admission*):
// 4 for a unit killed mostly by regular damage, 5 by undeath damage, 6 by irreversible damage or
// by undeath damage on the combat-summon plane (131:0x876B0, 0x87650, 0x875B9, 0x8763C).
#define BUS_DEAD                         4
#define BUS_DRAINED                      5
#define BUS_GONE                         6
#define F468_RAISE_DEAD_CANDIDATES       8
#define F468_ANIMATE_DEAD_CANDIDATES     17
// The square a return's caster clicks, a convention (return_clicked_square, native/prepare.c):
// column 12 on the attacker's half and 9 on the other, row 10.
#define RETURN_SQUARE_ATTACKER_CGX       12
#define RETURN_SQUARE_OTHER_CGX          9
#define RETURN_SQUARE_CGY                10
// The CoM 1 class-0x0A/0x15 case (F402, its COM1 arms; F449.5e): Counter Magic, record 0x33, stores
// 0x46 (com1:0x827DE, 0x827EA), and from record 0xBB on no record is stored (com1:0x827A4; the
// prefix's tail, com1:0xAAF32).
#define SPELL_COUNTER_MAGIC_COM1         0x33
#define F402_COM1_COUNTER_MAGIC_VALUE    0x46
#define F402_COM1_NO_STORE_FIRST         0xBB
// FUN_87E1D (combat.c, section F457.3): the target that names both sides (131:0x87E3E), the mana
// a unit loses (131:0x87EA1), the ranged class whose ammunition it takes (131:0x87EFA), and 1.31's
// and CP 1.60's mana floor of the ranged strip (131:0x87F5D).
#define F4573_TARGET_BOTH_SIDES          0x29A
#define F4573_MANA_DRAIN                 5
#define F4573_RANGED_CLASS_MAGIC         3
#define F4573_STRIP_MANA_FLOOR_131       3

// `Apply_Chaos_Channels` (`unitcalc.c`:404, F6): the options `Random(3) - 1` draws, Wings, Fire
// Breath and Armor, and the row's Ranged strength above which the reroll rejects Fire Breath
// in each build (`PATCHED_CHAOS_BREATH_RANGED_MAX` in CP 1.60; 131:0xA4E4F, 160:0xA4E4F).
#define CHAOS_CHANNELS_OPTION_WINGS      0
#define CHAOS_CHANNELS_OPTION_BREATH     1
#define CHAOS_CHANNELS_OPTION_ARMOR      2
#define MOM131_CHAOS_BREATH_RANGED_MAX   3
#define CP160_CHAOS_BREATH_RANGED_MAX    0
// `ChaosChannels_A4EEE` (`overland.c`, section F404; 131:0xA4EEE): a pick is refused, and
// re-picked, when the unit's `mutations` carry a Chaos Channels outcome or Undead (0x3C).
#define DOS_CHAOS_CHANNELS_REFUSED_MUTATIONS \
  (UM_CHAOS_CHANNELS_ARMOR|UM_CHAOS_CHANNELS_WINGS|UM_CHAOS_CHANNELS_BREATH|UM_UNDEAD)

// The resolver's caster argument for a wizard's cast: player `p` is `0x14 + p` (131:0x81DCC,
// 0x81DD2); a smaller value is a battle unit casting.
#define DOS_CASTER_WIZARD_BASE           0x14
// The target types the class table's bodies store, named as at the top of `combat.c`.
#define TARGET_TYPE_ENEMY_UNIT           0x0A
#define TARGET_TYPE_ENEMY_NORMAL         0x0B
#define TARGET_TYPE_UNKNOWN_0C           0x0C
#define TARGET_TYPE_OWN_UNIT             0x14
#define TARGET_TYPE_OWN_NORMAL           0x15
#define TARGET_TYPE_OWN_HERO             0x17
#define TARGET_TYPE_UNKNOWN_01           0x01
#define TARGET_TYPE_UNKNOWN_02           0x02
#define TARGET_TYPE_UNKNOWN_03           0x03
#define TARGET_TYPE_UNKNOWN_04           0x04
#define TARGET_TYPE_UNKNOWN_05           0x05
#define TARGET_TYPE_UNKNOWN_1E           0x1E
// The resolver's `arg_12`, which it passes to the prefix as `a4`: both callers of the resolver
// push 1 (131:0x83CD8 before the call at 0x83CEA; F402, *Callers and arguments*).
#define DOS_RESOLVER_ARG_12              1
// The target argument the caster's routine passes the resolver for a combat enchantment, class
// 0x0A or 0x15, which has no target (131:0x83C01..0x83C1F, 0x83CBF).
#define DOS_NO_TARGET                    0x63
// Web's stores (`combat.c`, section F250.3): `Web_HP` 0x0C (`F250_MT_UNKNOWN_33_VALUE`) and
// `action` 4 (`F250_MT_UNKNOWN_54_VALUE`).
#define DOS_WEB_HP                       0x0C
#define DOS_WEB_ACTION                   4

// `Spell_Resistance_Modifier(spell_idx)` (`combat.c`, section F470): the per-record resistance
// modifier at 131:0x84DF8. Twenty independent tests, each storing its record's value; any other
// record returns 0. The MoM 1.31 values, as record and value pairs.
static const int32_t DOS_SPELL_ADJUSTMENTS_131[][2] = {
  {SPELL_SHATTER, 0},          // 131:0x84E00, 0x84E05
  {SPELL_WARP_CREATURE, -1},   // 131:0x84E07, 0x84E0C
  {SPELL_WEAKNESS, -2},        // 131:0x84E0F, 0x84E15
  {SPELL_BLACK_SLEEP, -2},     // 131:0x84E18, 0x84E1E
  {0xAC, -1},                  // 131:0x84E21, 0x84E27 Possession
  {0xBB, -1},                  // 131:0x84E2A, 0x84E30 Black Wind
  {0xA8, 1},                   // 131:0x84E33, Terror
  {0xB6, 1},                   // 131:0x84E3C, Wrack
  {0xC0, -5},                  // 131:0x84E45, Word of Death
  {0xC2, -2},                  // 131:0x84E4E, Death Spell
  {0xC7, 0},                   // 131:0x84E57, Death Wish
  {0x86, -4},                  // 131:0x84E5F, Dispel Evil
  {0x96, -2},                  // 131:0x84E68, Holy Word
  {0x16, 0},                   // 131:0x84E71, Petrify
  {SPELL_VERTIGO, 0},          // 131:0x84E78
  {SPELL_BANISH, -3},          // 131:0x84E7F
  {0x2E, -4},                  // 131:0x84E87, Confusion
  {0x44, -5},                  // 131:0x84E8F, Stasis
  {SPELL_CREATURE_BINDING, -2},// 131:0x84E97
  {0x4B, -3},                  // 131:0x84E9F, Great Unsummoning
};
// CoM 1's values: its routine tests the same records in the same order, each named here as CoM 1's
// SPELLDAT.LBX names it, and stores CoM 1's value (combat.c, section F470, its COM1 arms; the
// value's store address).
static const int32_t DOS_SPELL_ADJUSTMENTS_COM1[][2] = {
  {SPELL_SHATTER, -2},         // com1:0x84E00, 0x84E05
  {SPELL_WARP_CREATURE, -5},   // com1:0x84E08, 0x84E0D
  {SPELL_WEAKNESS, -7},        // com1:0x84E10, 0x84E16
  {SPELL_BLACK_SLEEP, -2},     // com1:0x84E19, 0x84E1F
  {0xAC, -3},                  // com1:0x84E22, 0x84E28 Possession
  {0xBB, -1},                  // com1:0x84E2B, 0x84E31 Wave of Despair
  {0xA8, -2},                  // com1:0x84E34, 0x84E3A Wraith Form
  {0xB6, 0},                   // com1:0x84E3D, 0x84E43 Gate of Hades
  {0xC0, -5},                  // com1:0x84E46, 0x84E4C Annihilate
  {0xC2, -2},                  // com1:0x84E4F, 0x84E55 Massacre
  {0xC7, 0},                   // com1:0x84E58, 0x84E5E Final Wave
  {0x86, -1},                  // com1:0x84E61, 0x84E67 Exorcise
  {0x96, -2},                  // com1:0x84E6A, 0x84E70 Holy Word
  {0x16, -3},                  // com1:0x84E73, 0x84E78 Petrify
  {SPELL_VERTIGO, -4},         // com1:0x84E7B, 0x84E80
  {SPELL_BANISH, -4},          // com1:0x84E83, 0x84E88
  {0x2E, -2},                  // com1:0x84E8B, 0x84E90 Confusion
  {SPELL_STASIS_COM1, -5},     // com1:0x84E93, 0x84E98
  {SPELL_CREATURE_BINDING, -4},// com1:0x84E9B, 0x84EA0
  {0x4B, -3},                  // com1:0x84EA3, 0x84EA8 Great Unsummoning
};

// The SPELLDAT eligibility of a record in no spellbook (F405.spell-eligibility.evidence.md, *The
// spellbook builder*): a request is an overland cast when its record's signed eligibility is
// non-negative and not this (CLAUDE.md, *Rulings*).
#define DOS_ELIGIBILITY_NO_BOOK          5
// The eligibility of a record only the overland spellbook lists (F405.spell-eligibility.evidence.md,
// *The spellbook builder*: the combat book admits neither 1 nor 5).
#define DOS_ELIGIBILITY_OVERLAND_ONLY    1
// `Overland_Target_Picker` (`overland.c`, section F404b): mode 0, the one both screen callers pass
// (131:0xB3074, 0xA4F56); the picker's cancel result; and the status it returns with the clicked
// unit when its `owner_idx` equals `g_BD8C` (131:0x50404..0x50430).
#define DOS_PICK_OWN_UNIT_STACK          0
#define DOS_PICK_RESULT_CANCEL           0
#define F404_STATUS_CHOSEN               1

// --- CoM 1 ---
//
// The constants CoM 1's constructor family and `Calc_Unit_Level` test (`unitcalc.c`:26-208,
// R6.1a, R6.1b, R6.1f; `Reference docs/DOS reconstructed/F449.5a.com1-constructor.evidence.md`,
// `F449.5c.com1-level-creation.evidence.md`). A bit CoM 1 reuses for another effect is the
// reconstruction's alias of 1.31's bit (README, *One source, three builds*).
#define UE_PATH_FINDING                  0x00000080u
#define UE_ENDURANCE                     0x00002000u
#define UE_BLOOD_LUST                    UE_BERSERK          /* raw 0x00000004 */
#define UE_ANIMATED                      UE_BLACK_CHANNELS   /* raw 0x00000010 */
#define UE_LAND_LINK                     UE_PATH_FINDING     /* raw 0x00000080 */
#define UE_FOCUS_MAGIC                   UE_STONE_SKIN       /* raw 0x00000800 */
#define UE_MYSTIC_SURGE                  UE_ELDRITCH_WEAPON  /* raw 0x00200000 */
#define UE_ORIHALCON                     UE_GIANT_STRENGTH   /* raw 0x08000000 */
#define UE_SHADOW_ATTACK                 UE_RIGHTEOUSNESS    /* raw 0x40000000 */
#define ATT_MYSTIC_SURGE                 ATT_ELDRITCH_WEAPON /* raw 0x4000 */
// `Attribs_1` bit 0x8000, which Mystic Surge clears (com1:0x8F7B7); its meaning is not established.
#define USA_UNKNOWN_8000                 0x8000u
// `Abilities` bit 0x0020, which the Undead block clears (com1:0x8F4CB).
#define UA_CREATEOUTPOST                 0x0020u
// The `Move_Flags` bits Land Link sets (com1:0x8F790); their meanings are not decoded.
#define MV_LAND_LINK                     0x0060u
#define UM_MAGIC_WEAPONS                 0x01u
#define rt_Fantastic_No_Realm            0x15
// The magic ranged type Focus Magic gives a unit with ammunition and no magic or special ranged
// attack (com1:0x8F840); its subtype's name in CoM 1 is not established.
#define RAT_MAGIC_TYPE_34                34
// The unit types CoM 1's constructor family names, and the bound its type tests compare with:
// every row below it is non-Fantastic, Settlers 0x97 included (F449.5c).
#define COM1_UT_CATAPULT                 0x25
#define COM1_UT_APPRENTICES              0x3E
#define COM1_UT_GOLEM                    0x51
#define COM1_UT_ZOMBIES                  UT_ZOMBIES          /* raw 0xAE */
#define COM1_UT_ANGEL                    0xB1
#define COM1_UT_DJINN                    0xC3
#define COM1_UNITTYPE_NORMAL_CEILING     0x97
// The plane a unit created during the combat is created on: the combat-summon case's
// Create_Unit argument (131:0x82F03, 160:=, com1:0x82F07; the Demon Lord's demons, 131:0x87C6B,
// 160:=, com1:=), which the slot placement tests (131:0x75C42, 160:=, com1:=). The Catapult block tests it (com1:0x8EEA8): a Catapult made
// by Construct Catapult in combat has magic weapons.
#define UNITS_WP_COMBAT_SUMMON           9
#define COM1_CATAPULT_MAGIC_WP           UNITS_WP_COMBAT_SUMMON
// The combat-summon loader's types and values (BU_UnitLoadToBattle, combat.c, R9-G1a-R1): the
// Demon, Paladins and Centaurs rows it tests (com1:0x75D1B, 0x75D51, 0x75D5B); the battle slot
// from which a Demon's grant needs no draw (com1:0x75D21); the draw's faces (com1:0x75D27); the
// grant's save modifier (com1:0x75D3D) and `Attribs_1` high byte (com1:0x75D42), whose bits are
// Weapon Immunity, 0x0200 (not established) and 0x8000 (not established). And the battle-unit
// count below which the slot placement appends (131:0x75BEC, 160:=, com1:=). The Demon is also
// the type the Demon Lord's summon creates in every build (131:0x87C88, 160:=, com1:=).
#define UT_DEMON                         0xA9
#define COM1_UT_PALADINS                 0x71
#define COM1_UT_CENTAURS                 0x36
#define COM1_DEMON_SLOT_FLOOR            0x13
#define COM1_DEMON_GRANT_DICE            4
#define COM1_DEMON_GRANT_FACE            1                   /* com1:0x75D35..0x75D36 */
#define COM1_DEMON_LOST_FACE             2                   /* any of 2..4 */
#define COM1_DEMON_SAVE_MODIFIER         (-4)                /* raw byte 0xFC */
#define USA_UNKNOWN_0200                 0x0200u
#define COM1_DEMON_ATTRIBS_1_HIGH        \
  ((USA_IMMUNITY_WEAPON|USA_UNKNOWN_0200|USA_UNKNOWN_8000)>>8)          /* raw 0x83 */
#define BATTLE_UNIT_APPEND_LIMIT         0x24
// `BU_Apply_Level_Bonus`'s table walk (com1:0x8FA80..0x8FAC8): five rows of seven columns, each
// column a battle record byte from `+0x00`.
#define COM1_LEVEL_TABLE_ROWS            5
#define COM1_LEVEL_TABLE_STRIDE          7
// Lion Heart's per-figure hit points are this over the row's figures (com1:0x8E6B3, 0x8E6B6).
#define COM1_LION_HEART_HITS_PER_UNIT    8
// The constants CoM 1's recompute, Calc_Battlefield_Bonuses, the loader, Battle_Unit_Moves2 and
// the combat start test (`unitcalc.c`, R6.1c, R6.1d, R6.1g, D41; `combat.c`, R6.5d, F399, F424,
// F425, F426; `F449.5b.com1-battlefield.evidence.md`, `F449.5h.com1-movement-walls.evidence.md`).
#define PLAYER_NONE                      (-1)
#define COM1_FOCUS_MAGIC_AMMO_FLOOR      4
// The `Move_Flags` high byte's bits: post-combat regeneration, which Supreme Light sets
// (com1:0x90A57); the item power the summons of com1:0x85546 test (com1:0x8E2E7); Terror's mark
// (com1:0x6C73D); and Battle_Unit_Moves2's halving and carry-over suppression (com1:0x9F2B5..0x9F2C3).
#define MV_COM1_REGENERATES              0x0100u
#define MV_UNKNOWN_0200                  0x0200u
#define MV_COM1_TERROR                   0x0400u
#define MV_UNKNOWN_0800                  0x0800u
#define MV_UNKNOWN_1000                  0x1000u
// CoM 1's combat-enchantment slots that reuse 1.31's (unitcalc.c:236-244), Entangle's, and those
// FUN_9E8C0's city block stores, with Counter Magic's value 50 (com1:0x9E8FD..0x9E91D).
#define CE_SUPREME_LIGHT_ATTACKER        CE_TRUE_LIGHT_ATTACKER
#define CE_SUPREME_LIGHT_DEFENDER        CE_TRUE_LIGHT_DEFENDER
#define CE_BLAZING_MARCH_ATTACKER        CE_METAL_FIRES_ATTACKER
#define CE_BLAZING_MARCH_DEFENDER        CE_METAL_FIRES_DEFENDER
#define CE_ENTANGLE_ATTACKER             0x18
#define CE_ENTANGLE_DEFENDER             0x19
#define CE_COM1_TERROR_DEFENDER          0x11
#define CE_COM1_COUNTER_MAGIC_DEFENDER   0x15
#define CE_COM1_MANA_LEAK_DEFENDER       0x1B
#define CE_COM1_COUNTER_MAGIC_CITY       0x32
// City record enchantment indices from +0x43: Uranus' Blessing's (+0x47, com1:0x9E912); the
// battlefield's first Spell Ward, Nature's, of five by realm race (com1:0x90A75..0x90A7D).
#define CITY_ENCHANT_URANUS_BLESSING     0x04
#define CITY_ENCHANT_WARD_FIRST          0x09
// The events table's status of an active event (far [0x9998], com1:0x90378, 0x90390).
#define EVENT_ACTIVE                     2
// The hero-aura groups Calc_Battlefield_Bonuses keeps at DS 0x3AAC, seven bytes each
// (DS_COM1_HERO_AURA_MAXIMA, `dos_globals.h`; F449.5b, *Hero auras*).
#define COM1_AURA_SUPPLY_COMMANDER       0
#define COM1_AURA_GUIDING_BEACON         1
#define COM1_AURA_SOUL_LINKER            2
#define COM1_AURA_DIVINE_BARRIER         3
#define COM1_AURA_LOGISTICS              4
#define COM1_AURA_GROUPS                 5
#define COM1_AURA_GROUP_BYTES            7
// The recompute's floor of To Hit (com1:0x90B00..0x90B07).
#define COM1_TOHIT_FLOOR                 (-2)
// The `players[].Globals[]` index the preparation pass's healing reads (DS 0xA355; lead: Herb
// Mastery; com1:0x6CACB).
#define OE_HERB_MASTERY                  0x09
// The battlefield location code of the builder's kind 3 (F426), which the pass tests
// (com1:0x6C598); the pass count Supply Commander's ammunition waits for (com1:0x6C83B); the end
// test's pass limit (com1:0x7B7FC).
#define COM1_BF_LOCATION_FORTRESS        3
#define COM1_PASS_COUNT_SECOND           2
#define COM1_PASS_LIMIT                  25
// The unit types whose regeneration the pass's healing gives no Herb Mastery or Regeneration
// enchantment (com1:0x6CAB4, 0x6CAB9): CoM 1's Hydra and Behemoth rows.
#define COM1_UT_HYDRA                    0xA3
#define COM1_UT_BEHEMOTH                 0xBC
// The node flag the Guardian node helper tests (+0x2E & 2, com1:0x9EDE1), and the node rows it
// scans (com1:0x9EE1B).
#define NF_GUARDIAN                      0x02u
#define COM1_NODE_ROWS                   0x1E
// Battle_Unit_Heal's cap of Extra_Hits (combat.c:61; com1:0x7FEC2).
#define COM1_EXTRA_HITS_CAP              0x5A
// The constants CoM 1's click and attack routines test (`combat.c`:150-318, R6.2a-f, R6.5b;
// `Reference docs/DOS reconstructed/F449.5d.com1-attack.evidence.md`, *Differences from CP 1.60*;
// `F449.5h.com1-movement-walls.evidence.md`, finding 8): the ranged distance divisor
// (com1:0x99BB0); Immolation's and Wall of Fire's strengths (com1:0x99D50, 0x9EE60); the dice of
// CMB_DefenseRoll that To Block lowers (com1:0x9A8CA); the defense below which Destruction floors
// the damage (com1:0x9985B); the chances, on a d100, Invisibility, Blur and both remove a hit with
// (com1:0x9A22B, 0x9A251, 0x9A262); Destruction's irreversible damage (com1:0x9A1E0); the
// automatic-damage marker's full-strength bit (com1:0x9A1ED); the defender hit points below which
// First Strike strikes first (com1:0x9969C..0x996B2); `Battle_Unit_Defense_Special`'s values
// (com1:0x9A64F, 0x9A6D9, 0x9A750, 0x9A766, 0x9A77F, 0x9A78D); the save modifiers of Dispel
// Evil (com1:0x99FA4, 0x99FBE), Cause Fear (com1:0x9BBF0), Poison (com1:0x9A30F) and the
// channel bit's Life Steal (com1:0x9A15A); and the ranged type the spell-damage routine asks
// the defense with (com1:0x871B6).
#define UE_SPELL_LOCK                    0x00004000u
#define COM1_RANGED_DISTANCE_DIVISOR     4
#define COM1_IMMOLATION_STRENGTH         10
#define COM1_WALL_OF_FIRE_STRENGTH       10
#define COM1_TOBLOCK_DIE_LIMIT           15
#define COM1_DESTRUCTION_FLOOR_GATE      80
#define COM1_DESTRUCTION_FLOOR_BASE      5
#define COM1_D100_SIDES                  100
#define COM1_INVISIBILITY_CHANCE         20
#define COM1_BLUR_CHANCE                 20
#define COM1_STACKED_BLUR_CHANCE         30
#define COM1_DESTRUCTION_DAMAGE          100
#define COM1_ATTACK_MARKER_FULL          0x0001
#define COM1_FIRST_STRIKE_HP_CEILING     25
#define COM1_DEFENSE_SPECIAL_VALUE       100
#define COM1_WEAPON_IMMUNITY_BONUS       8
#define COM1_LARGE_SHIELD_DEFENSE        3
#define COM1_BLESS_DEFENSE               5
#define COM1_BLESS_RESISTANCE            5
#define COM1_ELEMENTAL_ARMOR_DEFENSE     12
#define COM1_RESIST_ELEMENTS_DEFENSE     4
#define COM1_RESIST_ELEMENTS_RESISTANCE  4
#define COM1_DISPEL_EVIL_SAVE            (-3)
#define COM1_DISPEL_EVIL_UNDEAD_SAVE     (-3)
// FUN_85546's least `+0x1B` budget of a unit that summons, a signed byte compare (com1:0x855B6;
// F831.com1-item-summons.evidence.md).
#define COM1_ITEM_SUMMON_BUDGET_MIN      3
#define COM1_CAUSE_FEAR_SAVE             (-3)
#define COM1_POISON_SAVE                 (-1)
#define COM1_LIFE_STEAL_CHANNEL_SAVE     (-2)
#define SPELL_DAMAGE_RANGED_TYPE_COM1    0x27
// The constants CoM 1's overland cast routine tests (`overland.c`, sections F250.3 and F404;
// `Reference docs/DOS reconstructed/F404.target-screen.evidence.md`, *CoM 1*;
// `F250.3.overland.evidence.md`, *CoM 1 check*): the spell-load helper's records whose cost it
// multiplies by 3 rather than 5, and the eligibility bytes for which it multiplies
// (com1:0xB2B04..0xB2B2B); the common exit's two cost thresholds (com1:0xB481B, 0xB20C6), the
// `Globals[]` index of the byte its loop scans in each other player (DS 0xA353, com1:0xB482C),
// and the record its continuation excludes and the one it recasts (com1:0xB20D5, 0xB20DA). The
// byte the continuation tests in the caster, DS 0xA354 (com1:0xB20CE), is OE_NATURES_WRATH's.
#define COM1_COST_TRIPLE_RECORD_BF       0xBF
#define COM1_COST_TRIPLE_RECORD_B2       0xB2
#define COM1_COST_TRIPLE_RECORD_57       0x57
#define COM1_COST_MULTIPLIER             5
#define COM1_COST_MULTIPLIER_TRIPLE      3
#define COM1_COST_ELIGIBILITY_0          0
#define COM1_COST_ELIGIBILITY_2          2
#define COM1_COST_ELIGIBILITY_3          3
#define COM1_EXIT_SCAN_COST_FLOOR        0x12D
#define COM1_EXIT_RECAST_COST_FLOOR      0x172
#define OE_UNKNOWN_07                    0x07
#define COM1_EXIT_EXCLUDED_SPELL         0x22
#define COM1_EXIT_RECAST_SPELL           0x1A
