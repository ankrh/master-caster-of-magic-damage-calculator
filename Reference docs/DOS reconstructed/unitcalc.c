/* Battle-unit construction, stat recompute and BU_Apply_Specials, reconstructed from the three
 * DOS WIZARDS.EXE builds. Conventions (language, annotation form, build keys, one-source-three-
 * builds rule) are in README.md and are not restated here. Ledgers, counts and findings live in
 * the per-item <ID>.evidence.md beside it.
 *
 * Landed so far:  R6.1a BU_Apply_Specials; R6.1b constructor and CoM mana helper;
 *                 R6.1c/R6.1d BU_Apply_Battlefield_Effects;
 *                 R6.1e hero-item application and constructor hit points;
 *                 R6.1f level bonuses and hero-template abilities;
 *                 R6.1g item powers, recompute hit points and CoM movement;
 *                 R6.1h item attack-special helper;
 *                 R6.5c overland Unit_Moves2; R9-G1a-R3 Zombies type-table Abilities binding;
 *                 B9 overland Create_Unit; F6 Apply_Chaos_Channels;
 *                 D41 Load_Battle_Unit; F486 Calc_Unit_Level;
 *                 F505 Calc_Unit_Level's Level-storing callers and the Globals clear 0xE0CC8
 */

#include "MOM_DAT.h"
#include "dos_globals.h"

/*
 * Field-scoped symbolic values used by the landed reconstruction. The raw values stay here so a
 * reviewer can expand any expression back to the executable's immediate operand. Names matching
 * ReMoM are used where the DOS binary's own name->mask tables confirm them. Semantic aliases mark
 * bits that CoM 1 repurposes. See README.md, "Symbolic constants, with raw values retained".
 */

/* _UNITS[].enchantments, item_enchantments and BATTLE_UNIT.enchantments (32-bit). */
#define UE_IMMOLATION             0x00000001UL
#define UE_GUARDIAN_WIND          0x00000002UL
#define UE_BERSERK                0x00000004UL
#define UE_BLOOD_LUST             UE_BERSERK       /* CoM 1 alias */
#define UE_CLOAK_OF_FEAR          0x00000008UL
#define UE_BLACK_CHANNELS         0x00000010UL
#define UE_ANIMATED               UE_BLACK_CHANNELS /* CoM 1 alias */
#define UE_WRAITH_FORM            0x00000020UL
#define UE_REGENERATION           0x00000040UL
#define UE_PATH_FINDING           0x00000080UL
#define UE_LAND_LINK              UE_PATH_FINDING  /* CoM 1 alias */
#define UE_WATER_WALKING          0x00000100UL
#define UE_RESIST_ELEMENTS        0x00000200UL
#define UE_ELEMENTAL_ARMOR        0x00000400UL
#define UE_STONE_SKIN             0x00000800UL
#define UE_FOCUS_MAGIC            UE_STONE_SKIN    /* CoM 1 alias */
#define UE_IRON_SKIN              0x00001000UL
#define UE_ENDURANCE              0x00002000UL
#define UE_INVISIBILITY           0x00008000UL
#define UE_FLIGHT                 0x00020000UL
#define UE_RESIST_MAGIC           0x00040000UL
#define UE_MAGIC_IMMUNITY         0x00080000UL
#define UE_FLAME_BLADE            0x00100000UL
#define UE_ELDRITCH_WEAPON        0x00200000UL
#define UE_MYSTIC_SURGE           UE_ELDRITCH_WEAPON /* CoM 1 alias */
#define UE_TRUE_SIGHT             0x00400000UL
#define UE_HOLY_WEAPON            0x00800000UL
#define UE_HEROISM                0x01000000UL
#define UE_BLESS                  0x02000000UL
#define UE_LION_HEART             0x04000000UL
#define UE_GIANT_STRENGTH         0x08000000UL
#define UE_ORIHALCON              UE_GIANT_STRENGTH /* CoM 1 alias */
#define UE_HOLY_ARMOR             0x20000000UL
#define UE_PLANAR_TRAVEL          0x10000000UL
#define UE_RIGHTEOUSNESS          0x40000000UL
#define UE_SHADOW_ATTACK          UE_RIGHTEOUSNESS  /* CoM 1 alias */
#define UE_INVULNERABILITY        0x80000000UL
#define UE_LOW_WORD(flag)         ((uint16_t)((flag) & 0xFFFFUL))
#define UE_HIGH_WORD(flag)        ((uint16_t)(((flag) >> 16) & 0xFFFFUL))

/* BATTLE_UNIT.Attribs_1 (16-bit). */
#define USA_IMMUNITY_FIRE         0x0001
#define USA_IMMUNITY_STONING      0x0002
#define USA_IMMUNITY_MISSILES     0x0004
#define USA_IMMUNITY_ILLUSION     0x0008
#define USA_IMMUNITY_COLD         0x0010
#define USA_IMMUNITY_MAGIC        0x0020
#define USA_IMMUNITY_DEATH        0x0040
#define USA_IMMUNITY_POISON       0x0080
#define USA_IMMUNITY_WEAPON       0x0100
#define USA_LUCKY                 0x0400
#define USA_CASTER_20             0x2000
#define USA_CASTER_40             0x4000
#define USA_UNKNOWN_8000          0x8000 /* meaning not established by R6.1a/R6.1b */
#define USA_HIGH_BYTE(flag)       ((uint8_t)(((flag) >> 8) & 0xFF))

/* BATTLE_UNIT.Attribs_2 (8-bit meanings, stored in the word field). */
#define USA2_IMMOLATION           0x08
#define USA2_CAUSE_FEAR           0x20
#define USA2_TYPE_IMPORT_MASK     (USA2_IMMOLATION | USA2_CAUSE_FEAR) /* raw 0x0028 */
#define USA2_TYPE_IMPORT_KEEP     0xD7   /* byte mask: `and byte es:[bx+0x1A],0xD7`; +0x1B untouched */

/* BATTLE_UNIT.Abilities (16-bit). */
#define UA_FANTASTIC              0x0001
#define UA_CREATEOUTPOST          0x0020
#define UA_INVISIBILITY           0x0040
#define UA_NONCORPOREAL           0x0800
#define UA_CREATE_UNDEAD          0x0080
/* BATTLE_UNIT.Move_Flags (16-bit). */
#define MV_SWIMMING               0x0004
#define MV_FLYING                 0x0008
#define MV_TELEPORT               0x0010
#define MV_MERGING                0x0080
#define MV_COM1_REGENERATES       0x0100 /* CoM 1: set by Supreme Light (com1:0x90A57); the
                                            post-combat pass takes it as Regeneration
                                            (com1:0x9BFFA); F449.5b */
#define MV_UNKNOWN_0200           0x0200 /* CoM 1 item-power write (com1:0x8E2E7); read at
                                            com1:0x855A2, which spends bu+0x1B on random
                                            summoning spells; ability name not established */
#define MV_LAND_LINK              0x0060 /* CoM 1 aggregate; component meanings not yet decoded */
#define MV_COM1_TERROR            0x0400 /* CoM 1: set on the enemies of a Terror holder before
                                            their cower roll (com1:0x6C73D); F449.5b */
#define MV_UNKNOWN_0800           0x0800 /* CoM 1 Moves2: halve a changed movement maximum */
#define MV_UNKNOWN_1000           0x1000 /* CoM 1 Moves2: suppress current-movement carry-over */

/* BATTLE_UNIT.Combat_Effects (16-bit). */
#define BUE_VERTIGO               0x0001
#define BUE_MIND_STORM            0x0008
#define BUE_SHATTER               0x0010
#define BUE_WEAKNESS              0x0020
#define BUE_BLACK_SLEEP           0x0040
#define BUE_WARPED_ATTACK         0x0080
#define BUE_WARPED_DEFENSE        0x0100
#define BUE_WARPED_RESIST         0x0200
#define BUE_UNKNOWN_0400          0x0400 /* exe name "Mind Twist"; no 1.31 setter found (F736) */
#define BUE_HASTE                 0x0800
#define BUE_WEB                   0x1000

/* _UNITS[].mutations (8-bit). */
#define UM_WEAPON_QUALITY_MASK    0x03
#define UM_MAGIC_WEAPONS          0x01
#define UM_CHAOS_CHANNELS_ARMOR   0x04
#define UM_CHAOS_CHANNELS_WINGS   0x08
#define UM_CHAOS_CHANNELS_BREATH  0x10
#define UM_UNDEAD                 0x20

/* unit_types[].Move_Flags (16-bit). Kept distinct from BATTLE_UNIT.Move_Flags. */
#define UT_MOVE_SAILING           0x0002
#define UT_MOVE_FLYING            0x0008

/* F6 Apply_Chaos_Channels selection state and build-specific ranged ceilings. */
#define CHAOS_CHANNELS_OPTION_INVALID    (-1) /* raw 0xFFFF */
#define CHAOS_CHANNELS_OPTION_WINGS        0
#define CHAOS_CHANNELS_OPTION_BREATH       1
#define CHAOS_CHANNELS_OPTION_ARMOR        2
#define CHAOS_CHANNELS_RANDOM_FACES        3
#define MOM131_CHAOS_BREATH_RANGED_MAX     3
#define PATCHED_CHAOS_BREATH_RANGED_MAX   0

/* BATTLE_UNIT melee/ranged attack-attribute fields (16-bit). */
#define ATT_ARMOR_PIERCING        0x0001
#define ATT_POISON                0x0004
#define ATT_LIFE_STEAL            0x0008
#define ATT_DOOM_DAMAGE           0x0010
#define ATT_DESTRUCTION           0x0020
#define ATT_ILLUSIONARY           0x0040
#define ATT_STONING_TOUCH         0x0080
#define ATT_DEATH_TOUCH           0x0200
#define ATT_POWER_DRAIN           0x0400
#define ATT_DISPEL_EVIL           0x0800
#define ATT_ELDRITCH_WEAPON       0x4000
#define ATT_MYSTIC_SURGE          ATT_ELDRITCH_WEAPON /* CoM 1 alias */

/* Race values and cutoffs. */
#define rt_Generic                0x0E
#define RACE_FIRST_FANTASTIC      0x0F
#define rt_Nature                 0x10
#define rt_Sorcery                0x11
#define rt_Chaos                  0x12
#define rt_Life                   0x13
#define rt_Death                  0x14
#define rt_Fantastic_No_Realm     0x15

/* Battle-unit ranged-type values and decade classes. */
#define RAT_NONE                  (-1) /* stored byte 0xFF; F398.records.evidence.md */
#define RAT_CLASS(value)          ((value) / 10)
#define RAT_CLASS_BOULDER         1
#define RAT_CLASS_MISSILE         2
#define RAT_CLASS_MAGIC           3
#define RAT_MAGIC_FIRST           30
#define RAT_MAGIC_TYPE_34         34 /* exact CoM 1 Focus Magic result; subtype name unknown */
#define RAT_THROWN                100
#define RAT_FIRE_BREATH           101
#define RAT_LIGHTNING_BREATH      102
#define RAT_STONING_GAZE          103
#define RAT_MULTIPLE_GAZE         104
#define RAT_DEATH_GAZE            105

/* CoM 1 unit-type IDs used by constructor patches and the mana override table. */
#define COM1_UT_CATAPULT          0x25
#define COM1_UT_APPRENTICES       0x3E
#define COM1_UT_GOLEM             0x51
#define COM1_UT_ZOMBIES           0xAE
#define COM1_UT_ZOMBIES_ABILITIES (UA_FANTASTIC | UA_CREATE_UNDEAD) /* raw 0x0081; DS:0x019C + 0xAE*0x24 + 0x1E = file com1:0x2AED2 (`81 00`) */
#define COM1_UT_ANGEL             0xB1
#define COM1_UT_DJINN             0xC3
#define COM1_UNITTYPE_NORMAL_CEILING 0x97 /* unsigned; admits every non-fantastic row except
                                        0x97 Settlers. R6.1a, Q18 */
#define COM1_LEVEL_TABLE_ROWS     5
#define COM1_LEVEL_TABLE_STRIDE   7
#define COM1_CATAPULT_MAGIC_WP    9
/* Signed slot sentinel used by _UNITS[].Hero_Slot. */
#define HERO_SLOT_NONE            (-1)

/* D41 Load_Battle_Unit constants and field-specific sentinels. */
#define BATTLE_UNIT_TYPE_COPY_BYTES       0x24
#define BATTLE_DAMAGE_KIND_COUNT          3
#define COM1_FOCUS_MAGIC_AMMO_FLOOR       4
#define PLAYER_NONE                      (-1)
#define BU_GREY_HITS_UNINITIALIZED       (-1)
#define BU_PICTURE_UNASSIGNED            (-1)
#define BU_TARGET_NONE                   (-1)

/* _combat_node_type values as paired by this routine with BATTLE_UNIT.race. */
#define CMB_NODE_SORCERY          0
#define CMB_NODE_NATURE           1
#define CMB_NODE_CHAOS            2

/* combat_enchantments[] byte indices: attacker entry, then defender entry. */
#define CE_TRUE_LIGHT_ATTACKER          0x00
#define CE_TRUE_LIGHT_DEFENDER          0x01
#define CE_DARKNESS_ATTACKER            0x02
#define CE_DARKNESS_DEFENDER            0x03
#define CE_WARP_REALITY_ATTACKER        0x04
#define CE_WARP_REALITY_DEFENDER        0x05
#define CE_BLACK_PRAYER_ATTACKER        0x06
#define CE_BLACK_PRAYER_DEFENDER        0x07
#define CE_METAL_FIRES_ATTACKER         0x0A
#define CE_METAL_FIRES_DEFENDER         0x0B
#define CE_PRAYER_ATTACKER              0x0C
#define CE_PRAYER_DEFENDER              0x0D
#define CE_HIGH_PRAYER_ATTACKER         0x0E
#define CE_HIGH_PRAYER_DEFENDER         0x0F
#define CE_MASS_INVISIBILITY_ATTACKER   0x16
#define CE_MASS_INVISIBILITY_DEFENDER   0x17
#define CE_ENTANGLE_ATTACKER            0x18
#define CE_ENTANGLE_DEFENDER            0x19
#define CE_PRAYER_ON                    1
#define CE_SUPREME_LIGHT_ATTACKER       CE_TRUE_LIGHT_ATTACKER /* CoM 1 slot reuse */
#define CE_SUPREME_LIGHT_DEFENDER       CE_TRUE_LIGHT_DEFENDER /* CoM 1 slot reuse */

/* CoM 1 renames four spells without moving them; the manual's changelog lists
   "Metal Fires -> Blazing March, Death Spell -> Massacre, Death Wish -> Final Wave,
   Word of Death -> Annihilate" (`CoM1manual.HTML:21706`), and both builds' SPELLDAT.LBX
   record 117 carries slot 0x0A either way. Same raw value, CoM 1 name. */
#define CE_BLAZING_MARCH_ATTACKER       CE_METAL_FIRES_ATTACKER /* 0x0A, CoM 1 alias */
#define CE_BLAZING_MARCH_DEFENDER       CE_METAL_FIRES_DEFENDER /* 0x0B, CoM 1 alias */

/* _ITEMS[].Powers (32-bit at +0x2E). */
#define IP_VAMPIRIC                     0x00000001UL
#define IP_GUARDIAN_WIND                0x00000002UL
#define IP_LIGHTNING                    0x00000004UL
#define IP_CLOAK_OF_FEAR                0x00000008UL
#define IP_DESTRUCTION                  0x00000010UL
#define IP_WRAITH_FORM                  0x00000020UL
#define IP_REGENERATION                 0x00000040UL
#define IP_PATHFINDING                  0x00000080UL
#define IP_COM1_LAND_LINK               IP_PATHFINDING     /* raw 0x00000080 */
#define IP_WATER_WALKING                0x00000100UL
#define IP_RESIST_ELEMENTS              0x00000200UL
#define IP_ELEMENTAL_ARMOR              0x00000400UL
#define IP_CHAOS                        0x00000800UL
#define IP_STONING                      0x00001000UL
#define IP_HASTE                        0x00004000UL
#define IP_ENDURANCE                    0x00002000UL
#define IP_INVISIBILITY                 0x00008000UL
#define IP_DEATH                        0x00010000UL
#define IP_FLIGHT                       0x00020000UL
#define IP_RESIST_MAGIC                 0x00040000UL
#define IP_MAGIC_IMMUNITY               0x00080000UL
#define IP_FLAMING                      0x00100000UL
#define IP_HOLY_AVENGER                 0x00200000UL
#define IP_TRUE_SIGHT                   0x00400000UL
#define IP_PHANTASMAL                   0x00800000UL
#define IP_POWER_DRAIN                  0x01000000UL
#define IP_BLESS                        0x02000000UL
#define IP_LION_HEART                   0x04000000UL
#define IP_GIANT_STRENGTH               0x08000000UL
#define IP_PLANAR_TRAVEL                0x10000000UL
#define IP_MERGING                      0x20000000UL
#define IP_RIGHTEOUSNESS                0x40000000UL
#define IP_COM1_SHADOW                  IP_RIGHTEOUSNESS    /* raw 0x40000000 */
#define IP_INVULNERABILITY              0x80000000UL
/* CoM1manual.HTML names these replacements; CoM helptext.txt retains the old names (Q21). */
#define IP_COM1_TELEPORTATION           IP_ENDURANCE      /* raw 0x00002000 */
#define IP_COM1_DIVINE_PROTECTION       IP_POWER_DRAIN    /* raw 0x01000000 */
#define IP_COM1_INNER_FIRE              IP_GIANT_STRENGTH /* raw 0x08000000 */
#if BUILD == COM1
#define IP_MOVEMENT_PLUS_TWO_INPUT       IP_COM1_TELEPORTATION
#else
#define IP_MOVEMENT_PLUS_TWO_INPUT       IP_ENDURANCE
#endif
#if BUILD == COM1
#define IP_ATTACK_SPECIAL_POWER_DRAIN_INPUT IP_COM1_DIVINE_PROTECTION
#else
#define IP_ATTACK_SPECIAL_POWER_DRAIN_INPUT IP_POWER_DRAIN
#endif
#define IP_LOW_WORD(flag)               ((uint16_t)((flag) & 0xFFFFUL))
#define IP_HIGH_WORD(flag)              ((uint16_t)(((flag) >> 16) & 0xFFFFUL))
#define EVENT_ACTIVE                    2
#define CITY_ENCHANT_HEAVENLY_LIGHT     0x15 /* battlefield +0x157E +0x15 = raw +0x1593 */
#define COM1_PLAYER_GUARDIAN_OFF        0x006A

/* R6.1d CoM 1 city/player/global fields. */
#define CITY_ENCHANT_FLYING_FORTRESS    0x08
#define CITY_ENCHANT_WARD_FIRST         0x09 /* Nature, Sorcery, Chaos, Life, Death */
#define COM1_PLAYER_TACTICIAN_OFF       0x0067
#define PLAYER_RETORT_UNKNOWN_006A      0x006A /* CP 1.60 dead probe; semantic name unproved */
#define OE_ETERNAL_NIGHT                0
#define OE_WIND_MASTERY                 0x04
#define OE_CRUSADE                      0x11
#define OE_CHARM_OF_LIFE                0x15
/* CoM 1 per-side hero-aura maxima that the recompute's relocated tail reads (com1:0x90B96,
   0x90BB0, 0x90BBC); Calc_Battlefield_Bonuses writes them (combat.c). */
#define COM1_AURA_MAX(group)  ((int8_t *)(DS_COM1_HERO_AURA_MAXIMA + (group) * COM1_AURA_GROUP_BYTES))
#define guiding_beacon_max              COM1_AURA_MAX(COM1_AURA_GUIDING_BEACON)  /* DS:0x3AB3 */
#define soul_linker_max                 COM1_AURA_MAX(COM1_AURA_SOUL_LINKER)     /* DS:0x3ABA */
#define divine_barrier_max              COM1_AURA_MAX(COM1_AURA_DIVINE_BARRIER)  /* DS:0x3AC1 */

/* Item weapon types at _ITEMS[].type (+0x21). */
#define it_Sword                        0
#define it_Mace                         1
#define it_Axe                          2
#define it_Bow                          3
#define it_Staff                        4
#define it_Wand                         5
#define it_Misc                         6
#define it_Shield                       7

/* Hero-template ability word at record +0x02. */
#define HSA_COM1_CAPACITY                0x00000004UL /* CoM 1; named from helptext (F449.5b) */
#define HSA_COM1_CAPACITY2               0x00000020UL /* CoM 1 Super Capacity */
#define HSA_BLADEMASTER                  0x00000040UL
#define HSA_BLADEMASTER2                 0x00000080UL
#define HSA_MIGHT                        0x00008000UL
#define HSA_MIGHT2                       0x00010000UL
#define HSA_ARCANE_POWER                 0x00040000UL
#define HSA_ARCANE_POWER2                0x00080000UL
#define HSA_AGILITY2                     0x04000000UL
#define HSA_LUCKY                        0x08000000UL
#define HSA_NOBLE                        0x20000000UL
#define HSA_AGILITY                      0x80000000UL
#define HA_CONSTITUTION                 0x1000
#define HA_SUPER_CONSTITUTION           0x2000
#define COM1_HERO_AMMO_FACTOR_CAPACITY       2
#define COM1_HERO_AMMO_FACTOR_CAPACITY2      3
#define COM1_HERO_AMMO_DIVISOR                4

#define UA_LARGESHIELD                  0x0002
#define ITEM_SLOT_EMPTY                 (-1)

/* Byte offsets used where the executable deliberately performs partial-field stores. */
#define BU_OFF_MOVE_FLAGS_LO      0x16
#define BU_OFF_MOVE_FLAGS_HI      0x17
#define BU_OFF_ATTRIBS_1_LO       0x18
#define BU_OFF_ATTRIBS_1_HI       0x19
#define BU_OFF_ATTRIBS_2_LO       0x1A
#define ITEM_EMBED_SPELL_COUNT_LOW_OFFSET 0x2C

/* MoM 1.31's unindexed Chaos Surge read: player 0's byte, repeated inside the player loop. */
#define PLAYER0_CHAOS_SURGE_ADDR  0xA356

/* R6.5c Unit_Moves2 address anchors: player stride 0x04C8, owned-hero stride 0x001C. */
#define UNIT_MOVES2_FIRST_HERO_ITEMS_ADDR   0x9F50
#define UNIT_MOVES2_FIRST_WIND_MASTERY_ADDR 0xA350

/* CoM 1 side table read by Battle_Unit_Moves2. */
#define COM1_LOGISTICS_MAX_ADDR       0x3AC8

/* B9 Create_Unit frame, sentinels and build-specific unit limits. */
#define HUMAN_PLAYER_IDX               0
#define CREATE_UNIT_NO_CITY         2000   /* raw 0x07D0 */
#define CREATE_UNIT_SEED_NONE        (-1)  /* raw 0xFFFF */
#if BUILD == MOM131
#define CREATE_UNIT_SOFT_CAP_AI      950   /* raw 0x03B6 */
#define CREATE_UNIT_SOFT_CAP_ANY     980   /* raw 0x03D4 */
#define MAX_UNIT_COUNT              1000   /* raw 0x03E8 */
#else
#define CREATE_UNIT_SOFT_CAP_AI     1950   /* raw 0x079E */
#define CREATE_UNIT_SOFT_CAP_ANY    1980   /* raw 0x07BC */
#define MAX_UNIT_COUNT              2000   /* raw 0x07D0 */
#endif

/* B9 city building/enchantment selectors and experience levels. */
#define BLDG_BARRACKS                    3
#define BLDG_FIGHTERS_GUILD              5
#define BLDG_WAR_COLLEGE                 7
#define BLDG_STATUS_ACCEPTED_A           1
#define BLDG_STATUS_ACCEPTED_B           0
#define CITY_BUILDING_PRESENT(s) \
    ((s) == BLDG_STATUS_ACCEPTED_A || (s) == BLDG_STATUS_ACCEPTED_B)
#define CITY_ENCHANT_EVIL_PRESENCE    0x03
#define CITY_ENCHANT_ALTAR_OF_BATTLE  0x18
#define CITY_DESTROYED_POP_10S            3
#define UL_REGULAR                        1
#define UL_VETERAN                        2
#define UL_ELITE                          3
#define OE_DOOM_MASTERY                0x0B

/* CoM 1 Create_Unit substitutions and partial-field stores. */
#define COM1_UT_SETTLERS_GENERIC     0x2C
#define COM1_UT_SETTLERS_RACE_01_04  0x35
#define COM1_UT_SETTLERS_RACE_03     0x49
#define COM1_UT_SETTLERS_RACE_0D     0x64
#define COM1_UT_SETTLERS_RACE_0A     0x7D
#define COM1_UNIT_OFF_RACE            0x1E
#define COM1_UNIT_OFF_UNKNOWN_13      0x13
/* _CITIES[].race (+0x0E) values; names from the DS:0x1D86 race rows' name words (CoM 1). */
#define CITY_RACE_BARBARIAN           0x00
#define CITY_RACE_BEASTMEN            0x01
#define CITY_RACE_DRACONIAN           0x03
#define CITY_RACE_DWARVEN             0x04
#define CITY_RACE_LIZARDMAN           0x0A
#define CITY_RACE_TROLL               0x0D

/* ===========================================================================================
 * Apply_Chaos_Channels(unit_idx)                                                        [F6]
 *
 * Overlay 129 entry 7, raw extent 0xA4DEF..0xA4EEE. Randomly chooses one eligible Chaos
 * Channels mutation, rerolling rejected Wings or Fire Breath choices, then preserves the
 * existing mutation byte while ORing the selected flag. Complete ledgers and edge closure are
 * in F6.evidence.md.
 * =========================================================================================== */

void __far Apply_Chaos_Channels(int16_t unit_idx)
{
    int16_t unit_type;
    int16_t option;

    option = CHAOS_CHANNELS_OPTION_INVALID;     /* 131:0xA4DFA  160:=  com1:= */
    unit_type = (uint8_t)_UNITS[unit_idx].type; /* zero-extended by `mov ah,0` at
                                                   131:0xA4DFD  160:=  com1:= */

    while (option == CHAOS_CHANNELS_OPTION_INVALID) { /* entry jmp 131:0xA4E12  160:=  com1:=;
                                                        test 131:0xA4E85  160:=  com1:= */
        option = Random(CHAOS_CHANNELS_RANDOM_FACES) - 1;
                                                /* setup 131:0xA4E14  160:=  com1:=;
                                                   call 131:0xA4E18  160:=  com1:= */

        if (option == CHAOS_CHANNELS_OPTION_WINGS) { /* 131:0xA4E21  160:=  com1:= */
            if (unit_types[unit_type].Move_Flags & UT_MOVE_FLYING) {
                                                /* 131:0xA4E25  160:=  com1:= */
                option = CHAOS_CHANNELS_OPTION_INVALID;
                                                /* 131:0xA4E47  160:=  com1:= */
            }
#if BUILD == MOM131 || BUILD == CP160
            else if (unit_types[unit_type].Move_Flags & UT_MOVE_SAILING) {
                                                /* 131:0xA4E36  160:=  com1:— */
                option = CHAOS_CHANNELS_OPTION_INVALID;
                                                /* 131:0xA4E47  160:=  com1:— */
            }
#else
            else {
                /* CoM still reads/tests Sailing, but its patched unconditional jump discards
                 * the flags and skips invalidation. */
                (void)(unit_types[unit_type].Move_Flags & UT_MOVE_SAILING);
                                                /* test 131:—  160:—  com1:0xA4E36;
                                                   jmp 131:—  160:—  com1:0xA4E45 */
            }
#endif
        }

        if (option == CHAOS_CHANNELS_OPTION_BREATH) { /* 131:0xA4E4A  160:=  com1:= */
#if BUILD == MOM131
            if (unit_types[unit_type].ranged > MOM131_CHAOS_BREATH_RANGED_MAX) {
                                                /* cmp 131:0xA4E4F  160:—  com1:—;
                                                   jg 131:0xA4E5E  160:—  com1:— */
#else
            if (unit_types[unit_type].ranged > PATCHED_CHAOS_BREATH_RANGED_MAX) {
                                                /* cmp 131:—  160:0xA4E4F  com1:0xA4E4F;
                                                   jg 131:—  160:0xA4E5E  com1:0xA4E5E */
#endif
                option = CHAOS_CHANNELS_OPTION_INVALID;
                                                /* 131:0xA4E82  160:=  com1:= */
            } else if (unit_types[unit_type].ranged_type != RAT_NONE
                                                /* 131:0xA4E60  160:=  com1:= */
                    && unit_types[unit_type].ranged_type != RAT_THROWN) {
                                                /* 131:0xA4E71  160:=  com1:= */
                option = CHAOS_CHANNELS_OPTION_INVALID;
                                                /* 131:0xA4E82  160:=  com1:= */
            }
        }
    }

    switch (option) {                           /* 131:0xA4E8A  160:=  com1:= */
    case CHAOS_CHANNELS_OPTION_WINGS:
        _UNITS[unit_idx].mutations |= UM_CHAOS_CHANNELS_WINGS;
                                                /* 131:0xA4E9C/0xA4EBA  160:=  com1:= */
        break;                                  /* 131:0xA4EBE  160:=  com1:= */

    case CHAOS_CHANNELS_OPTION_BREATH:
        _UNITS[unit_idx].mutations |= UM_CHAOS_CHANNELS_BREATH;
                                                /* 131:0xA4EC0/0xA4EBA  160:=  com1:= */
        break;                                  /* 131:0xA4ED2  160:=  com1:= */

    case CHAOS_CHANNELS_OPTION_ARMOR:
        _UNITS[unit_idx].mutations |= UM_CHAOS_CHANNELS_ARMOR;
                                                /* 131:0xA4ED4/0xA4EBA  160:=  com1:= */
        break;                                  /* 131:0xA4EE6  160:=  com1:= */

    default:
        /* Unreachable: Random(3)-1 is 0..2, and rejected choices reroll. */
        break;                                  /* compiler switch jmp 131:0xA4E9A  160:=  com1:= */
    }

    return;                                     /* 131:0xA4EE8/0xA4EED  160:=  com1:= */
}

/* ===========================================================================================
 * Calc_Unit_Level(unit_idx)                                                               [F486]
 *
 * All three builds (F486.calc-unit-level.evidence.md; CP 1.60 and CoM 1 in
 * F449.5c.com1-level-creation.evidence.md). Overlay 120 entry 22, far 03C0:008E, raw extent
 * 0x9761F..0x97822 in each build. Returns the unit's level; it writes the XP clamp and clears
 * Heroism on the persistent record, and its callers store the return's low byte in
 * `_UNITS[].Level`. CP 1.60 is byte-identical to 1.31. CoM 1 differs only in its two unit-type
 * compares, which test the immediate 0x97 (COM1_UNITTYPE_NORMAL_CEILING) instead.
 * =========================================================================================== */

/* The unit-type bound in MoM 1.31 and CP 1.60: word +0x20 of SPELLDAT record 201, Magic Spirit
 * (raw displacement 0x1C64 = 201*0x24 + 0x20 at 131:0x97654; shipped value 0x009A). */
#define SPL_MAGIC_SPIRIT                 201
#define SPELLDAT_OFF_PARAMETER_0         0x20
extern struct s_SPELL_DATA far *_SPELL_DATA;              /* DS:0x912C (segment DS:0x912E) */
#define SPELLDAT_WORD(rec, off) \
    (*(int16_t far *)(((uint8_t far *)_SPELL_DATA) + (rec) * 0x24 + (off)))
#define UT_MAGIC_SPIRIT                  0x9A      /* immediate at 131:0x977EF */
#define UL_NORMAL_XP_END                 4         /* 131:0x97689 */
#define UL_HERO_XP_END                   9         /* 131:0x976CD */
#define UL_HEROISM_FLOOR                 3         /* 131:0x97727, 0x97797, 0x9779D */
#define UL_MAX                           8         /* 131:0x9780C, 0x97812 */
/* DS:0x1D74 (file 0x2B214). MoM 1.31 and CP 1.60: 0,20,60,120,200,300,450,600,1000.
 * CoM 1: 0,30,80,180,300,550,900,1400,2000. */
extern int16_t TBL_Experience[UL_HERO_XP_END];

/* Annotation order is 131 / 160 / com1; every statement below is at the same address in all
 * three builds except the two CoM 1 type compares. */
int16_t far Calc_Unit_Level(int16_t unit_idx)      /* 131:0x9761F, retf 0x97821; arg -> DI 0x97627  160:=  com1:= */
{
    int16_t level;                                 /* [bp-2] */
    int16_t itr;                                   /* [bp-4] */

    level = _UNITS[unit_idx].Level;                /* 131:0x97636..0x9763B  160:=  com1:= */

    /* Zero-extended type, signed word compare; else `jmp 0x9780C` at 131:0x9765B  160:=  com1:=. */
#if BUILD == MOM131 || BUILD == CP160
    if ((int16_t)_UNITS[unit_idx].type
        < SPELLDAT_WORD(SPL_MAGIC_SPIRIT, SPELLDAT_OFF_PARAMETER_0)) {  /* 131:0x9764A, 0x97654, 0x97659  160:=  com1:— */
#else
    /* CoM 1 replaced the far SPELLDAT load with six `nop` (0x97650..0x97655) and `cmp ax,0x97`;
     * the branch stays `jl`. */
    if ((int16_t)_UNITS[unit_idx].type
        < COM1_UNITTYPE_NORMAL_CEILING) {                               /* 131:—  160:—  com1:0x9764A, 0x97656, 0x97659 */
#endif
        for (itr = 0; itr < UL_NORMAL_XP_END; itr++) {                  /* 131:0x9765E, 0x97663, 0x97686, 0x97689  160:=  com1:= */
            if (_UNITS[unit_idx].XP >= TBL_Experience[itr])             /* 131:0x97671, 0x9767A, 0x9767E  160:=  com1:= */
                level = itr;                                            /* 131:0x97680..0x97683  160:=  com1:= */
        }

        if (_UNITS[unit_idx].Hero_Slot > HERO_SLOT_NONE) {              /* 131:0x9769B, 0x976A0  160:=  com1:= */
            for (itr = UL_NORMAL_XP_END; itr < UL_HERO_XP_END; itr++) { /* 131:0x976A2, 0x976A7, 0x976CA, 0x976CD  160:=  com1:= */
                if (_UNITS[unit_idx].XP >= TBL_Experience[itr])         /* 131:0x976B5, 0x976BE, 0x976C2  160:=  com1:= */
                    level = itr;                                        /* 131:0x976C4..0x976C7  160:=  com1:= */
            }
            if (_UNITS[unit_idx].XP >= TBL_Experience[UL_HERO_XP_END - 1])     /* 131:0x976DF, 0x976E3, 0x976E7  160:=  com1:= */
                _UNITS[unit_idx].XP = TBL_Experience[UL_HERO_XP_END - 1];      /* 131:0x976F5, 0x976F8  160:=  com1:= */
        } else {                                                        /* 131:0x976FC  160:=  com1:= */
            if (_UNITS[unit_idx].XP >= TBL_Experience[UL_NORMAL_XP_END - 1])   /* 131:0x9770A, 0x9770E, 0x97712  160:=  com1:= */
                _UNITS[unit_idx].XP = TBL_Experience[UL_NORMAL_XP_END - 1];    /* 131:0x97720, 0x97723  160:=  com1:= */
        }

        if (level >= UL_HEROISM_FLOOR                                   /* 131:0x97727, 0x9772B  160:=  com1:= */
            && (_UNITS[unit_idx].enchantments & UE_HEROISM) != 0)       /* 131:0x97739, 0x97744, 0x97749  160:=  com1:= */
            _UNITS[unit_idx].enchantments ^= UE_HEROISM;  /* xor 0x0100 hi, 0 lo: 131:0x97762, 0x97771, 0x97775  160:=  com1:= */

        if ((_UNITS[unit_idx].enchantments & UE_HEROISM) != 0           /* 131:0x97785, 0x97790, 0x97795  160:=  com1:= */
            && level < UL_HEROISM_FLOOR)                                /* 131:0x97797, 0x9779B  160:=  com1:= */
            level = UL_HEROISM_FLOOR;                                   /* 131:0x9779D  160:=  com1:= */

        if (players[(int8_t)_UNITS[unit_idx].owner_idx].warlord > 0)    /* [bx-0x60D1]: 131:0x977AE, 0x977BA, 0x977BF  160:=  com1:= */
            level++;                                                    /* 131:0x977C1  160:=  com1:= */

        if (players[(int8_t)_UNITS[unit_idx].owner_idx].Globals[OE_CRUSADE] > 0  /* [bx-0x5CA3]: 131:0x977D0, 0x977DC, 0x977E1  160:=  com1:= */
#if BUILD == MOM131 || BUILD == CP160
            && _UNITS[unit_idx].type < UT_MAGIC_SPIRIT                  /* unsigned: 131:0x977EF, 0x977F4  160:=  com1:— */
#else
            && _UNITS[unit_idx].type < COM1_UNITTYPE_NORMAL_CEILING     /* unsigned, immediate 0x97: 131:—  160:—  com1:0x977EF, 0x977F4 */
#endif
            && (_UNITS[unit_idx].mutations & UM_UNDEAD) == 0)           /* 131:0x97802, 0x97807  160:=  com1:= */
            level++;                                                    /* 131:0x97809  160:=  com1:= */
    }

    if (level > UL_MAX)                                                 /* 131:0x9780C, 0x97810  160:=  com1:= */
        level = UL_MAX;                                                 /* 131:0x97812  160:=  com1:= */
    return level;                                                       /* 131:0x97817; epilogue 0x9781A..0x97821  160:=  com1:= */
}

/* ===========================================================================================
 * Calc_Unit_Level's callers that store _UNITS[].Level, and the Globals[0x11] writers    [F505]
 *
 * F505.stored-level.evidence.md; CP 1.60 and CoM 1 in F449.5c.com1-level-creation.evidence.md.
 * Five extents: the per-unit XP and level pass 0xBF11F; case 9 of OverlandCast_B29D4's class
 * switch (overland.c, F404); the hero-slot unit creator 0xAC2B6; two arms of the unreconstructed
 * routine 0xA9746; and the Globals clear 0xE0CC8. The first four are byte-identical in CP 1.60
 * and are at their 1.31 addresses in CoM 1 except where branched. 0xE0CC8 is MoM 1.31 only: CP
 * 1.60 and CoM 1 have other code there, and CoM 1's writes neither `_UNITS[].Level` nor
 * `Globals[0x11]`. OE_*, UM_UNDEAD, UA_FANTASTIC and HUMAN_PLAYER_IDX are this file's existing
 * names for the raw values these extents test; the derivations did not establish those meanings.
 * =========================================================================================== */

/* players[].Globals indices: the SPELLDAT +0x20 word of the class-9 record R2 stores through
 * (SPELLDAT.LBX, 1.31); the name is that record's. */
#define OE_EVIL_OMENS                    0x01      /* record 198 */
#define OE_ZOMBIE_MASTERY                0x02      /* record 188 */
#define OE_AURA_OF_MAJESTY               0x03      /* record 59 */
#define OE_SUPPRESS_MAGIC                0x05      /* record 79 */
#define OE_TIME_STOP                     0x06      /* record 80 */
#define OE_NATURE_AWARENESS              0x07      /* record 34 */
#define OE_NATURES_WRATH                 0x08      /* record 40 */
#define OE_HERB_MASTERY                  0x09      /* record 38; [bx-0x5CAB] at 131:0xBF145 */
#define OE_CHAOS_SURGE                   0x0A      /* record 116 */
#define OE_GREAT_WASTING                 0x0C      /* record 114 */
#define OE_METEOR_STORM                  0x0D      /* record 113 */
#define OE_ARMAGEDDON                    0x0E      /* record 120 */
#define OE_TRANQUILITY                   0x0F      /* record 157 */
#define OE_COM1_ENLIGHTENMENT            OE_TRANQUILITY /* raw 0x0F; CoM 1 record 157 */
#define OE_LIFE_FORCE                    0x10      /* record 156 */
#define OE_JUST_CAUSE                    0x12      /* record 127 */
#define OE_HOLY_ARMS                     0x13      /* record 154 */
#define OE_PLANAR_SEAL                   0x14      /* record 135 */
#define OE_DETECT_MAGIC                  0x16      /* record 206 */
#define OE_AWARENESS                     0x17      /* record 209 */

/* SPELLDAT record indices R2 compares `di` with (names from the 1.31 SPELLDAT.LBX; in CoM 1's,
 * record 0x22 is Seismic Mastery). */
#define SPL_NATURE_AWARENESS             0x22      /* 131:0xB3EDC */
#define SPL_TIME_STOP                    0x50      /* 131:0xB3ED0 */
#define SPL_HOLY_ARMS                    0x9A      /* 131:0xB3EEA */
#define SPL_CRUSADE                      0x9E      /* 131:0xB3EF9 */
#define SPL_AWARENESS                    0xD1      /* 131:0xB3F43 */
#define SPL_CLASS_UNKNOWN_9              9         /* +0x15; jump table 0xB48C4 index 9 -> 0xB3E87 */

#define UT_RACE_UNKNOWN_14               0x14      /* unit_types[].race, 131:0xBF165 */
#define UM_UNKNOWN_40                    0x40      /* 131:0xBF202 */
#define UM_UNKNOWN_80                    0x80      /* 131:0xBF19C */
#define UE_BIT_INDEX_HEROISM             0x18      /* bit loop index; 1UL << 0x18 == UE_HEROISM */
#define PLAYER_HERO_SLOTS                6         /* 131:0xBF343, 0xBF5A6 */
#define HERO_UNIT_NONE                   (-1)      /* Heroes[].unit_idx, tested > -1 at 131:0xBF376 */
#define HERO_REC_UNKNOWN_0200            0x00000200UL /* 131:0xBF48B */
#define HERO_REC_UNKNOWN_0400            0x00000400UL /* 131:0xBF4EC */
#define HERO_REC_LEVEL_CAP               6         /* 131:0xAC51F, 0xAC538 */
#define PLAYER_4C4_UNKNOWN_0             0         /* players[] words +0x4C4/+0x4C6, R5 */
#define PLAYER_4C4_UNKNOWN_2             2
#define PLAYER_4C4_UNKNOWN_3             3
#define PLAYER_4C4_UNKNOWN_4             4
#define ARG_98FCB_UNKNOWN_M5             (-5)      /* raw 0xFFFB, 131:0xBF1B6 */
#define ARG_98FCB_UNKNOWN_1              1         /* 131:0xBF1B2 */
#define AC2B6_MODE_UNKNOWN_1             1         /* [bp+0xC], 131:0xAC3BF */
#define LBX_68A8_ROWS_PER_PLAYER         0x23      /* player*0x23 + type, 131:0xAC442, 0xAC4DD */
#define LBX_68A8_RECORD_SIZE             0x0D      /* 131:0xAC438, 0xAC4D3 */

/* Globals and tables these extents read (DGROUP offsets; far pointers where marked). */
extern int16_t g_912A;          /* DS:0x912A: R2 stores caster+1 for record 0x50 (131:0xB3ED9) */
extern int16_t g_A208;          /* DS:0xA208: CoM 1's R2 clears it for record 0x50 (com1:0xB3ED3) */
extern int16_t g_C9F0;          /* DS:0xC9F0 */
/* _units is DS:0xBD92 and num_players DS:0xBD9C, as elsewhere in this file. */
extern struct { int8_t b0, b1, b2, b3; } far *g_9CC8;   /* far DS:0x9CC8, stride 4, by player */
extern struct { char UNKNOWN_00[0x0E]; int16_t UNKNOWN_0E; } far *g_9EC6; /* far DS:0x9EC6, stride 0x10, by type */
extern struct { int16_t level_00; uint32_t flags_02; uint8_t pad[6]; } far *hero_recs[];
                                /* far pointers at DS:0x9232 ([si*4-0x6DCE]), stride 0x0C, by type */
extern char g_68A8[];           /* DS:0x68A8, LBX_Load_Data_Static's first argument */

/* The by-value battle record: resident 0x03187 reserves cx = 0x6E stack bytes and copies the
 * record from dx:ax (131:0xBF1BA..0xBF1C3); 0xBF1CD pops 0x72. */
int16_t far Combat_Resistance_Check(struct s_BATTLE_UNIT bu, int16_t a, int16_t b);
void    far FUN_78920(int16_t unit_idx);                             /* stores Level+1 unless Level > 7 */
void    far FUN_96E87(int16_t u00, int16_t u01, int16_t u02, int16_t *count, int16_t *list);
void    far FUN_B79D0(int16_t player, int16_t spell);
void    far FUN_A8ECE(int16_t player);
void    far FUN_A8C53(int16_t player);
void    far FUN_5C048(int16_t player);
void    far FUN_A34FB(int16_t player, int16_t spell, int16_t c);
void    far FUN_A66D0(int16_t type, uint8_t *p);
void    far FUN_08211(char *dst, int16_t w, char far *src);

/* 0xBF11F, called from 0x957C0 at 0x959CB (after 0xCAB1F at 0x957ED, which runs R2 and R5).
 * The first loop increments every eligible unit's XP and stores Calc_Unit_Level; the second gives
 * the non-hero units in a hero's stack the largest hero-record XP award and stores it again. */
void far Units_XP_Level_Pass_BF11F(void)                                  /* 131:0xBF11F  160:=  com1:= */
{
    struct s_BATTLE_UNIT battle_unit;          /* [bp-0x98] */
    int16_t slot_seen[PLAYER_HERO_SLOTS];      /* [bp-0x2A] */
    int16_t stack_units[9];                    /* [bp-0x1E]; 9 is the frame gap, not a verified bound */
    int16_t calc_level;                        /* [bp-0x0C] */
    int16_t hero_unit;                         /* [bp-0x0A] */
    int16_t stack_count;                       /* [bp-0x08] */
    int16_t best_bonus;                        /* [bp-0x06] */
    int16_t bonus;                             /* [bp-0x04] */
    int16_t slot;                              /* [bp-0x02] */
    int16_t idx;                               /* SI: unit index, then player index */
    int16_t j;                                 /* DI */

    for (idx = 0; idx < _units; idx++)                                    /* 131:0xBF128 131:0xBF31C 131:0xBF31D  160:=  com1:= */
    {
        if (players[(int8_t)_UNITS[idx].owner_idx].Globals[OE_HERB_MASTERY] > 0 /* 131:0xBF145  160:=  com1:= */
#if BUILD == MOM131 || BUILD == CP160
         && unit_types[_UNITS[idx].type].race != UT_RACE_UNKNOWN_14       /* 131:0xBF165  160:=  com1:— */
         && (_UNITS[idx].mutations & UM_UNDEAD) == 0                      /* 131:0xBF178  160:=  com1:— */
#endif
            )   /* CoM 1: `nop` fill 0xBF14C..0xBF17E where both conjuncts stood */
            _UNITS[idx].Damage = 0;                                       /* 131:0xBF17F  160:=  com1:= */

        if (_UNITS[idx].mutations & UM_UNKNOWN_80)                        /* 131:0xBF19C  160:=  com1:= */
        {
            Load_Battle_Unit(idx, &battle_unit);                          /* 131:0xBF1AA  160:=  com1:= */
            if (Combat_Resistance_Check(battle_unit, ARG_98FCB_UNKNOWN_M5,
                        ARG_98FCB_UNKNOWN_1) == 0)                        /* 131:0xBF1C3 131:0xBF1C8 131:0xBF1D0  160:=  com1:= */
                _UNITS[idx].mutations ^= UM_UNKNOWN_80;                   /* 131:0xBF1D4  160:=  com1:= */
        }

        if (_UNITS[idx].mutations & UM_UNKNOWN_40)                        /* 131:0xBF202  160:=  com1:= */
        {
            _UNITS[idx].mutations |= UM_UNKNOWN_80;                       /* 131:0xBF209  160:=  com1:= */
            _UNITS[idx].mutations ^= UM_UNKNOWN_40;                       /* 131:0xBF22B  160:=  com1:= */
        }

        if (unit_types[_UNITS[idx].type].Abilities & UA_FANTASTIC)        /* 131:0xBF266  160:=  com1:= */
            continue;                                                     /* 131:0xBF26E  160:=  com1:= */
        if (_UNITS[idx].mutations & UM_UNDEAD)                            /* 131:0xBF27D  160:=  com1:= */
#if BUILD == MOM131 || BUILD == CP160
            continue;                                                     /* 131:0xBF284  160:=  com1:— */
#else
            goto hero_test;   /* ES:BX still this unit (0xBF277): 131:—  160:—  com1:0xBF284 jmp 0xBF2AC */
#endif
        if (g_912A != 0                                                   /* 131:0xBF287  160:=  com1:= */
         && (int8_t)_UNITS[idx].owner_idx != g_912A - 1)                  /* 131:0xBF29A 131:0xBF2A4  160:=  com1:= */
            continue;

        _UNITS[idx].XP++;                                                 /* 131:0xBF2A8  160:=  com1:= */
#if BUILD == MOM131 || BUILD == CP160
        calc_level = Calc_Unit_Level(idx);                                /* 131:0xBF2B9 131:0xBF2BF  160:=  com1:— */
        if (_UNITS[idx].Hero_Slot > HERO_SLOT_NONE                        /* 131:0xBF2CE  160:=  com1:— */
         && _UNITS[idx].owner_idx == HUMAN_PLAYER_IDX                     /* 131:0xBF2E1  160:=  com1:— */
         && _UNITS[idx].Level < calc_level)                               /* 131:0xBF2F9  160:=  com1:— */
            FUN_78920(idx);                                               /* 131:0xBF2FF  160:=  com1:— */
#else
hero_test:
        if (_UNITS[idx].Hero_Slot > HERO_SLOT_NONE) {                     /* 131:—  160:—  com1:0xBF2AC, 0xBF2B1 */
            /* Owner zero-extended (`mov ah,0`), not sign-extended. */
            if (players[(uint8_t)_UNITS[idx].owner_idx].Globals[OE_COM1_ENLIGHTENMENT] != 0)
                                                                          /* [bx-0x5CA5]: 131:—  160:—  com1:0xBF2B3, 0xBF2C1, 0xBF2C7 */
                _UNITS[idx].XP += 9;                                      /* 131:—  160:—  com1:0xBF2C9 */
            calc_level = Calc_Unit_Level(idx);                            /* 131:—  160:—  com1:0xBF2D1, 0xBF2D7 */
            if (_UNITS[idx].owner_idx == HUMAN_PLAYER_IDX                 /* 131:—  160:—  com1:0xBF2E6 */
             && _UNITS[idx].Level < calc_level)                           /* 131:—  160:—  com1:0xBF2F2, 0xBF2F5 */
                FUN_78920(idx);   /* dead `mov ax,[bp-0xC]` and four `nop` first:
                                     131:—  160:—  com1:0xBF2F7, call 0xBF2FF */
        }
#endif
        _UNITS[idx].Level = (int8_t)Calc_Unit_Level(idx);                 /* 131:0xBF306 131:0xBF318  160:=  com1:= */
    }

    for (idx = 0; idx < num_players; idx++)                               /* 131:0xBF326 131:0xBF5AF 131:0xBF5B0  160:=  com1:= */
    {
        for (slot = 0; slot < PLAYER_HERO_SLOTS; slot++)                  /* 131:0xBF32B 131:0xBF340 131:0xBF343  160:=  com1:= */
            slot_seen[slot] = 0;                                          /* 131:0xBF332  160:=  com1:= */

        if (g_912A != 0 && g_912A - 1 != idx)                             /* 131:0xBF349 131:0xBF354  160:=  com1:= */
            continue;                                                     /* 131:0xBF358  160:=  com1:= */

        for (slot = 0; slot < PLAYER_HERO_SLOTS; slot++)                  /* 131:0xBF35B 131:0xBF5A3 131:0xBF5A6  160:=  com1:= */
        {
            if (players[idx].Heroes[slot].unit_idx <= HERO_UNIT_NONE)     /* 131:0xBF376  160:=  com1:= */
                continue;                                                 /* 131:0xBF37D  160:=  com1:= */
            if (slot_seen[slot] != 0)                                     /* 131:0xBF38A  160:=  com1:= */
                continue;                                                 /* 131:0xBF38F  160:=  com1:= */

            hero_unit  = players[idx].Heroes[slot].unit_idx;              /* 131:0xBF392  160:=  com1:= */
            best_bonus = 0;                                               /* 131:0xBF3AC  160:=  com1:= */
            FUN_96E87(_UNITS[hero_unit].wx, _UNITS[hero_unit].wy,
                    _UNITS[hero_unit].wp, &stack_count, stack_units);     /* bytes +0x00..+0x02; 131:0xBF3B1 131:0xBF3F1  160:=  com1:= */
            slot_seen[slot] = 1;                                          /* 131:0xBF3F9  160:=  com1:= */

            for (j = 0; j < stack_count; j++)                             /* 131:0xBF407 131:0xBF528 131:0xBF529  160:=  com1:= */
            {
                bonus = 0;                                                /* 131:0xBF40C  160:=  com1:= */
                /* Unchecked index: Hero_Slot -1 writes [bp-0x2C], the last word of battle_unit. */
                slot_seen[_UNITS[stack_units[j]].Hero_Slot] = 1;          /* 131:0xBF411  160:=  com1:= */
                if (_UNITS[stack_units[j]].Hero_Slot <= HERO_SLOT_NONE)   /* 131:0xBF44D  160:=  com1:= */
                    continue;                                             /* 131:0xBF454  160:=  com1:= */

                if (hero_recs[idx][_UNITS[stack_units[j]].type].flags_02
                    & HERO_REC_UNKNOWN_0200)                              /* 131:0xBF487 131:0xBF48B  160:=  com1:= */
                    bonus = (_UNITS[stack_units[j]].Level + 1) * 2;       /* 131:0xBF496  160:=  com1:= */
                else if (hero_recs[idx][_UNITS[stack_units[j]].type].flags_02
                         & HERO_REC_UNKNOWN_0400)                         /* 131:0xBF4E8 131:0xBF4EC  160:=  com1:= */
                    bonus = (_UNITS[stack_units[j]].Level + 1) * 3;       /* 131:0xBF4F7  160:=  com1:= */

                if (bonus > best_bonus)                                   /* 131:0xBF51A  160:=  com1:= */
                    best_bonus = bonus;                                   /* 131:0xBF522  160:=  com1:= */
            }

            if (best_bonus > 0)                                           /* 131:0xBF531  160:=  com1:= */
                for (j = 0; j < stack_count; j++)                         /* 131:0xBF537 131:0xBF59D 131:0xBF59E  160:=  com1:= */
#if BUILD == MOM131 || BUILD == CP160
                    if (_UNITS[stack_units[j]].Hero_Slot == HERO_SLOT_NONE) /* 131:0xBF550  160:=  com1:— */
                    {
                        _UNITS[stack_units[j]].XP += best_bonus;          /* 131:0xBF557  160:=  com1:— */
                        _UNITS[stack_units[j]].Level =
                            (int8_t)Calc_Unit_Level(stack_units[j]);      /* 131:0xBF573 131:0xBF57E 131:0xBF599  160:=  com1:= */
                    }
#else
                    /* Every unit of the stack, heroes included; a hero's award is capped at 2. */
                    {
                        int16_t award = best_bonus;                       /* AX: 131:—  160:—  com1:0xBF550 */
                        if (_UNITS[stack_units[j]].Hero_Slot != HERO_SLOT_NONE /* 131:—  160:—  com1:0xBF553, 0xBF558 */
                         && award > 2)                                    /* signed: 131:—  160:—  com1:0xBF55A, 0xBF55D */
                            award = 2;                                    /* 131:—  160:—  com1:0xBF55F */
                        _UNITS[stack_units[j]].XP += award;               /* after `nop` fill 0xBF562..0xBF56E:
                                                                             131:—  160:—  com1:0xBF56F */
                        _UNITS[stack_units[j]].Level =
                            (int8_t)Calc_Unit_Level(stack_units[j]);      /* 131:0xBF573 131:0xBF57E 131:0xBF599  160:=  com1:= */
                    }
#endif
        }
    }
}                                                                         /* 131:0xBF5B9  160:=  com1:= */

/* Case 9 of OverlandCast_B29D4's class switch (jump table 0xB48C4, index 9 -> 0xB3E87). In the
 * enclosing routine `player` is [bp+6], `spell` is DI = players[player] word +0x52 (0xB2A03; zero
 * returns at 0xB2A0B), and `var_14` is [bp-0x14], which is 1 unless an opposing player's chance
 * test cleared it (0xB2ABB, 0xB2B7F, 0xB2C43); the switch runs only while it is 1 (0xB2C5D). */
    case SPL_CLASS_UNKNOWN_9:                                             /* 131:0xB3E87  160:=  com1:= */
        g_C9F0 = 1;                                                       /* 131:0xB3E87  160:=  com1:= */
        FUN_B79D0(player, spell);                                         /* 131:0xB3E8D 131:0xB3E91  160:=  com1:= */
        var_14 = 1;                                                       /* 131:0xB3E98  160:=  com1:= */
        players[player].Globals[SPELLDAT_WORD(spell, SPELLDAT_OFF_PARAMETER_0)]
            = (int8_t)(player + 1);                                       /* 131:0xB3E9D 131:0xB3EAE 131:0xB3EC2  160:=
                                                                             com1:0xB3E9D 0xB3EAC 0xB3EC0, store 0xB3ECB */

#if BUILD == MOM131 || BUILD == CP160
        if (spell == SPL_TIME_STOP)                                       /* 131:0xB3ED0  160:=  com1:— */
            g_912A = player + 1;                                          /* 131:0xB3ED5  160:=  com1:— */
#else
        if (spell == SPL_TIME_STOP) {                                     /* 131:—  160:—  com1:0xB3ECE */
            g_A208 = 0;                                                   /* 131:—  160:—  com1:0xB3ED3 */
            g_912A = player + 1;  /* AX is still [bp+6] with `inc al` (0xB3EC6, 0xB3EC9):
                                     131:—  160:—  com1:0xB3ED9 */
        }
#endif
        if (spell == SPL_NATURE_AWARENESS)                                /* 131:0xB3EDC  160:=  com1:= */
            FUN_A8ECE(player);                                            /* 131:0xB3EE4  160:=  com1:= */
        if (spell == SPL_HOLY_ARMS)                                       /* 131:0xB3EEA  160:=  com1:= */
            FUN_A8C53(player);                                            /* 131:0xB3EF3  160:=  com1:= */
        if (spell == SPL_CRUSADE)                                         /* 131:0xB3EF9  160:=  com1:= */
        {
            for (unit = 0; unit < _units; unit++)                         /* 131:0xB3EFF 131:0xB3F37 131:0xB3F3D  160:=  com1:= */
                if ((int8_t)_UNITS[unit].owner_idx == player)             /* 131:0xB3F06 131:0xB3F18  160:=  com1:= */
                    _UNITS[unit].Level = (int8_t)Calc_Unit_Level(unit);   /* 131:0xB3F1D 131:0xB3F20 131:0xB3F33  160:=  com1:= */
        }
#if BUILD == MOM131 || BUILD == CP160
        if (spell == SPL_AWARENESS)                                       /* 131:0xB3F43  160:=  com1:— */
#else
        if (spell == SPL_NATURE_AWARENESS)                                /* immediate 0x22: 131:—  160:—  com1:0xB3F43 */
#endif
            FUN_5C048(player);                                            /* 131:0xB3F4C  160:=  com1:= */
        FUN_A34FB(player, spell, 1);                                      /* 131:0xB3F52 131:0xB3F5A  160:=  com1:= */
        break;                                                            /* jmp 0xB480C: 131:0xB3F62  160:=  com1:= */

/* 0xAC2B6: creates a unit for a player's hero slot. Create_Unit's return is discarded, so every
 * `_units - 1` is the new unit only if Create_Unit succeeded (it returns 0 without incrementing
 * _units at 0x97B4C). Mode 1 for player 0 takes XP from the far table at DS:0x9EC6 and stores
 * Calc_Unit_Level; the other two arms store a level from hero_recs with no Calc_Unit_Level. */
int16_t far HeroSlot_Create_Unit_AC2B6(int16_t player, int16_t unit_type,
                                       int16_t slot, int16_t mode)        /* 131:0xAC2B6  160:=  com1:= */
{
    int16_t k;                                                            /* [bp-2] */

    Create_Unit(unit_type, player, g_9CC8[player].b0, g_9CC8[player].b1,
                g_9CC8[player].b2, CREATE_UNIT_SEED_NONE);                /* 131:0xAC2C4 131:0xAC2FF  160:=  com1:= */
    _UNITS[_units - 1].Finished = 0;                                      /* +0x07; 131:0xAC307  160:=  com1:= */
    _UNITS[_units - 1].moves2 = _UNITS[_units - 1].moves2_max;            /* +0x08 = +0x04; 131:0xAC31A  160:=  com1:= */
    _UNITS[_units - 1].Hero_Slot = (int8_t)slot;                          /* 131:0xAC33F  160:=  com1:= */
    players[player].Heroes[slot].unit_idx = _units - 1;                   /* 131:0xAC354  160:=  com1:= */
    FUN_A66D0(unit_type, players[player].Heroes[slot].UNKNOWN_16);        /* 131:0xAC36F 131:0xAC388  160:=  com1:= */
    for (k = 0; k < 3; k++)                                               /* 131:0xAC38F 131:0xAC3B6 131:0xAC3B9  160:=  com1:= */
        players[player].Heroes[slot].Items[k] = ITEM_SLOT_EMPTY;          /* 131:0xAC396  160:=  com1:= */

    if (mode == AC2B6_MODE_UNKNOWN_1)                                     /* 131:0xAC3BF  160:=  com1:= */
    {
        if (player == HUMAN_PLAYER_IDX)                                   /* 131:0xAC3C8  160:=  com1:= */
        {
            FUN_08211(players[HUMAN_PLAYER_IDX].Heroes[slot].UNKNOWN_02, 0,
                    g_9EC6[unit_type].UNKNOWN_00);                        /* 131:0xAC3CC 131:0xAC3EC  160:=  com1:= */
            _UNITS[_units - 1].XP = g_9EC6[unit_type].UNKNOWN_0E;         /* 131:0xAC3F4  160:=  com1:= */
            _UNITS[_units - 1].Level = (int8_t)Calc_Unit_Level(_units - 1); /* 131:0xAC417 131:0xAC41C 131:0xAC431  160:=  com1:= */
        }
        else
        {
            LBX_Load_Data_Static(g_68A8, 0, players[player].Heroes[slot].UNKNOWN_02,
                                 player * LBX_68A8_ROWS_PER_PLAYER + unit_type,
                                 1, LBX_68A8_RECORD_SIZE);                /* 131:0xAC438 131:0xAC469  160:=  com1:= */
            _UNITS[_units - 1].Level =
                (int8_t)(abs(hero_recs[player][unit_type].level_00) - 1); /* low byte, dec al: 131:0xAC471 131:0xAC487 131:0xAC49E  160:=  com1:= */
            _UNITS[_units - 1].XP = TBL_Experience[_UNITS[_units - 1].Level]; /* re-read, cbw: 131:0xAC4A2  160:=  com1:= */
        }
    }
    else
    {
        LBX_Load_Data_Static(g_68A8, 0, players[player].Heroes[slot].UNKNOWN_02,
                             player * LBX_68A8_ROWS_PER_PLAYER + unit_type,
                             1, LBX_68A8_RECORD_SIZE);                    /* 131:0xAC4D3 131:0xAC504  160:=  com1:= */
        if (hero_recs[player][unit_type].level_00 > HERO_REC_LEVEL_CAP)   /* 131:0xAC51F  160:=  com1:= */
            hero_recs[player][unit_type].level_00 = HERO_REC_LEVEL_CAP;   /* 131:0xAC525  160:=  com1:= */
        _UNITS[_units - 1].Level = (int8_t)hero_recs[player][unit_type].level_00; /* 131:0xAC53D 131:0xAC562  160:=  com1:= */
        _UNITS[_units - 1].XP = TBL_Experience[hero_recs[player][unit_type].level_00]; /* 131:0xAC566  160:=  com1:= */
    }
    return 1;                                                             /* 131:0xAC595  160:=  com1:= */
}

/* Two arms of 0xA9746 (not reconstructed; called near at 0xA9733 and far at 0x82AC1). Each runs
 * inside a `for (bit = 0; bit < 31; bit++)` loop after bit `bit` passed a chance test and was
 * XOR-cleared: the first loop over _UNITS[bu->unit_idx].enchantments (0xA9B50..0xA9DD8), the
 * second over the battle record's enchantments (0xA9DDB..0xAA095). `bu` is DI's record. */
        /* CoM 1 inserts a bit-0x0B arm before this one (com1:0xA9C6E..0xA9C90, not reconstructed)
         * and shifts the arm by 0x0F. */
        if (bit == UE_BIT_INDEX_HEROISM)                                  /* 131:0xA9C89  160:=  com1:0xA9C98 */
            _UNITS[_battle_units[bu].unit_idx].Level =
                (int8_t)Calc_Unit_Level(_battle_units[bu].unit_idx);      /* 131:0xA9C8F 131:0xA9CA0 131:0xA9CC3  160:=
                                                                             com1:0xA9C9E 0xA9CAF 0xA9CD2 */

        if (bit == UE_BIT_INDEX_HEROISM)                                  /* 131:0xA9F67  160:=  com1:= */
            _UNITS[_battle_units[bu].unit_idx].Level =
                (int8_t)Calc_Unit_Level(_battle_units[bu].unit_idx);      /* 131:0xA9F6D 131:0xA9F7E 131:0xA9FA1  160:=  com1:= */

/* 0xE0CC8, called only (directly) from 0xCAB1F at 0xCAD1D, for players 1..num_players-1. It
 * recomputes no unit level. MoM 1.31 only (section header). */
void far Player_Globals_Clear_E0CC8(int16_t player)                       /* 131:0xE0CC8 */
{
    if (players[player].Globals[OE_ETERNAL_NIGHT] != 0                    /* 131:0xE0CD7 */
     && players[player].UNKNOWN_4C4 != PLAYER_4C4_UNKNOWN_4               /* 131:0xE0CE7 */
     && players[player].UNKNOWN_4C6 != PLAYER_4C4_UNKNOWN_4)              /* 131:0xE0CF7 */
        players[player].Globals[OE_ETERNAL_NIGHT] = 0;                    /* 131:0xE0CFE */

    if (players[player].Globals[OE_EVIL_OMENS] != 0                       /* 131:0xE0D15 */
     && (players[player].UNKNOWN_4C4 == PLAYER_4C4_UNKNOWN_3              /* 131:0xE0D25 */
      || players[player].UNKNOWN_4C6 == PLAYER_4C4_UNKNOWN_3              /* 131:0xE0D35 */
      || players[player].UNKNOWN_4C4 == PLAYER_4C4_UNKNOWN_0              /* 131:0xE0D45 */
      || players[player].UNKNOWN_4C6 == PLAYER_4C4_UNKNOWN_0))            /* 131:0xE0D55 */
        players[player].Globals[OE_EVIL_OMENS] = 0;                       /* 131:0xE0D5C */

    if (players[player].Globals[OE_CHAOS_SURGE] != 0                      /* 131:0xE0D73 */
     && players[player].UNKNOWN_4C4 != PLAYER_4C4_UNKNOWN_2               /* 131:0xE0D83 */
     && players[player].UNKNOWN_4C6 != PLAYER_4C4_UNKNOWN_2)              /* 131:0xE0D93 */
        players[player].Globals[OE_CHAOS_SURGE] = 0;                      /* 131:0xE0D9A */

    if (players[player].Globals[OE_TRANQUILITY] != 0                      /* 131:0xE0DB1 */
     && (players[player].UNKNOWN_4C4 == PLAYER_4C4_UNKNOWN_2              /* 131:0xE0DC1 */
      || players[player].UNKNOWN_4C6 == PLAYER_4C4_UNKNOWN_2))            /* 131:0xE0DD1 */
        players[player].Globals[OE_TRANQUILITY] = 0;                      /* 131:0xE0DD8 */

    if (players[player].Globals[OE_LIFE_FORCE] != 0                       /* 131:0xE0DEF */
     && (players[player].UNKNOWN_4C4 == PLAYER_4C4_UNKNOWN_4              /* 131:0xE0DFF */
      || players[player].UNKNOWN_4C6 == PLAYER_4C4_UNKNOWN_4))            /* 131:0xE0E0F */
        players[player].Globals[OE_LIFE_FORCE] = 0;                       /* 131:0xE0E16 */

    if (players[player].UNKNOWN_25C != 0)                                 /* 131:0xE0E2D */
        return;                                                           /* 131:0xE0E34 */

    players[player].Globals[OE_ETERNAL_NIGHT]    = 0;                     /* 131:0xE0E37 */
    players[player].Globals[OE_EVIL_OMENS]       = 0;                     /* 131:0xE0E45 */
    players[player].Globals[OE_ZOMBIE_MASTERY]   = 0;                     /* 131:0xE0E53 */
    players[player].Globals[OE_AURA_OF_MAJESTY]  = 0;                     /* 131:0xE0E61 */
    players[player].Globals[OE_WIND_MASTERY]     = 0;                     /* 131:0xE0E6F */
    players[player].Globals[OE_SUPPRESS_MAGIC]   = 0;                     /* 131:0xE0E7D */
    players[player].Globals[OE_TIME_STOP]        = 0;                     /* 131:0xE0E8B */
    players[player].Globals[OE_NATURE_AWARENESS] = 0;                     /* 131:0xE0E99 */
    players[player].Globals[OE_NATURES_WRATH]    = 0;                     /* 131:0xE0EA7 */
    players[player].Globals[OE_HERB_MASTERY]     = 0;                     /* 131:0xE0EB5 */
    players[player].Globals[OE_CHAOS_SURGE]      = 0;                     /* 131:0xE0EC3 */
    players[player].Globals[OE_DOOM_MASTERY]     = 0;                     /* 131:0xE0ED1 */
    players[player].Globals[OE_GREAT_WASTING]    = 0;                     /* 131:0xE0EDF */
    players[player].Globals[OE_METEOR_STORM]     = 0;                     /* 131:0xE0EED */
    players[player].Globals[OE_ARMAGEDDON]       = 0;                     /* 131:0xE0EFB */
    players[player].Globals[OE_TRANQUILITY]      = 0;                     /* 131:0xE0F09 */
    players[player].Globals[OE_LIFE_FORCE]       = 0;                     /* 131:0xE0F17 */
    players[player].Globals[OE_CRUSADE]          = 0;                     /* 131:0xE0F25 */
    players[player].Globals[OE_JUST_CAUSE]       = 0;                     /* 131:0xE0F33 */
    players[player].Globals[OE_HOLY_ARMS]        = 0;                     /* 131:0xE0F41 */
    players[player].Globals[OE_PLANAR_SEAL]      = 0;                     /* 131:0xE0F4F */
    players[player].Globals[OE_CHARM_OF_LIFE]    = 0;                     /* 131:0xE0F5D */
    players[player].Globals[OE_DETECT_MAGIC]     = 0;                     /* 131:0xE0F6B */
    players[player].Globals[OE_AWARENESS]        = 0;                     /* 131:0xE0F79 */
}                                                                         /* 131:0xE0F87 */

/* ===========================================================================================
 * City_Best_Weapon(city) and its square collector City_Catchment_Squares (0xC008C)      [F290]
 *
 * Overlay 161 slot 26 (far 0x508:0xA2), raw extent 0xED297..0xED393 in every build; sole caller
 * Create_Unit 0x97DD6. Low byte: weapon quality 0..3, stored in the unit's mutations. High byte:
 * 0, or in CoM 1 1 when an examined square holds Orihalcon (Create_Unit sets UE_ORIHALCON).
 * CP 1.60's bytes differ at 0xED2B0..0xED2E3 and are not reconstructed (`160:?`); 0xC008C
 * (overlay 142 slot 0) is byte-identical in all three builds. Ledgers in
 * F290.com1-best-weapon.evidence.md.
 * =========================================================================================== */

/* _CITIES[] fields read here: wx +0x0F, wy +0x10, wp +0x11, bldg_status[] +0x1F,
   enchantments[] +0x43 (stride 0x72 at far [0x9CBC]). */
#define BLDG_ALCHEMISTS_GUILD            19     /* bldg_status +0x32 = 0x1F + 19 */
#define CITY_ENCHANT_COM1_URANUS_BLESS   0x04   /* enchantments +0x47; 1.31 index 4 is Cursed
                                                   Lands, not read here (DGROUP 0x1EE4 name table) */
#define CITY_ENCHANT_NONE                0x00   /* only the zero test is made: com1:0xED2B4, 0xED2CC */

/* Overland byte maps [plane][y][x] at far [0x9CB8] and [0x9CB4]. */
#define WORLD_WIDTH                      60     /* 0x3C */
#define WORLD_HEIGHT                     40     /* 0x28 */
#define WORLD_PLANE_SIZE                 0x960
#define CATCHMENT_RADIUS                 2      /* dy, dx -2..2 (0xFFFE..2); outer rows -1..1 */
#define MAPFLAG_CORRUPTION               0x20   /* [0x9CB4] byte; survey 131:0x7012E/0x7014F,
                                                   com1:0x7018D -> 0x705AA/0x705B6 "Corruption" */
#define MAPSPECIAL_MINERAL_MASK_131      0x0F   /* 1.31 survey 0x701A4 masks the same way */
#define MAPSPECIAL_MITHRIL               0x06   /* survey 0x7071F "Mithril Ore" */
#define MAPSPECIAL_ADAMANTIUM            0x07   /* survey 0x70738 "Adamantium Ore" */
#define MAPSPECIAL_COM1_ORIHALCON        0x10   /* com1 survey 0x701AB "Orihalcon Ore" */
extern uint8_t far *g_9CB8;             /* far DS:0x9CB8, terrain specials */
extern uint8_t far *g_9CB4;             /* far DS:0x9CB4, square flags */
#define MAP_SPECIAL(p, y, x) (g_9CB8[(p) * WORLD_PLANE_SIZE + (y) * WORLD_WIDTH + (x)])
#define MAP_FLAGS(p, y, x)   (g_9CB4[(p) * WORLD_PLANE_SIZE + (y) * WORLD_WIDTH + (x)])

/* City_Best_Weapon's word: low byte a weapon quality (UM_WEAPON_QUALITY_MASK), high byte CoM 1's
   Orihalcon flag. */
#define WQ_NORMAL                        0
#define WQ_MAGIC                         UM_MAGIC_WEAPONS
#define WQ_MITHRIL                       2
#define WQ_ADAMANTIUM                    3
#define CBW_LO_MASK                      0x00FF
#define CBW_COM1_ORIHALCON               0x0100 /* byte [bp-7] = 1: com1:0xED37A */

/* Lists the city's 21 catchment squares not flagged as corrupted. xs/ys are near (DS) arrays. */
int16_t __far City_Catchment_Squares(int16_t wx, int16_t wy, int16_t wp,
                                     int16_t near *xs, int16_t near *ys)
{
    int16_t count, dy, y, dx, dx_lo, dx_hi, x;

    count = 0;                                       /* 131:0xC0094  160:=  com1:= */
    for (dy = -CATCHMENT_RADIUS; dy <= CATCHMENT_RADIUS; dy++) {
                                                     /* 131:0xC0099  160:=  com1:=; test
                                                        131:0xC014F, increment 131:0xC014E */
        y = wy + dy;                                 /* 131:0xC009F  160:=  com1:= */
        if (y < 0)                                   /* 131:0xC00A7  160:=  com1:= */
            continue;                                /* 131:0xC00AD  160:=  com1:= */
        if (y >= WORLD_HEIGHT)                       /* 131:0xC00B0  160:=  com1:= */
            continue;                                /* 131:0xC00B6  160:=  com1:= */
        dx_lo = -CATCHMENT_RADIUS;                   /* 131:0xC00B9  160:=  com1:= */
        dx_hi = CATCHMENT_RADIUS;                    /* 131:0xC00BE  160:=  com1:= */
        if (dy == -CATCHMENT_RADIUS || dy == CATCHMENT_RADIUS) {
                                                     /* 131:0xC00C3  160:=  com1:= */
            dx_lo = -(CATCHMENT_RADIUS - 1);         /* 131:0xC00CD  160:=  com1:= */
            dx_hi = CATCHMENT_RADIUS - 1;            /* 131:0xC00D2  160:=  com1:= */
        }
        /* row pointer into g_9CB4: 131:0xC00D7  160:=  com1:= */
        for (dx = dx_lo; dx <= dx_hi; dx++) {        /* 131:0xC00FB  160:=  com1:=; test
                                                        131:0xC0146, increment 131:0xC0143 */
            x = wx + dx;                             /* 131:0xC0103  160:=  com1:= */
            if (x < 0)                               /* 131:0xC010B  160:=  com1:= */
                x += WORLD_WIDTH;                    /* 131:0xC010F  160:=  com1:= */
            if (x >= WORLD_WIDTH)                    /* 131:0xC0112  160:=  com1:= */
                x -= WORLD_WIDTH;                    /* 131:0xC0117  160:=  com1:= */
            if (MAP_FLAGS(wp, y, x) & MAPFLAG_CORRUPTION) /* 131:0xC011A  160:=  com1:= */
                continue;                            /* 131:0xC0123  160:=  com1:= */
            xs[count] = x;                           /* 131:0xC0125  160:=  com1:= */
            ys[count] = y;                           /* 131:0xC0131  160:=  com1:= */
            count++;                                 /* 131:0xC0140  160:=  com1:= */
        }
    }
    return count;                                    /* 131:0xC0157  160:=  com1:= */
}

int16_t __far City_Best_Weapon(int16_t city)
{
    int16_t result;                                  /* [bp-8]; CoM 1 writes its bytes apart */
    int16_t xs[25], ys[25], count, i, wp;
    uint8_t sq;

    result = WQ_NORMAL;                              /* 131:0xED2A2  160:?  com1:= */
#if BUILD == COM1
    if (_CITIES[city].enchantments[CITY_ENCHANT_COM1_URANUS_BLESS] == CITY_ENCHANT_NONE) {
                                                     /* 131:—  160:?  com1:0xED2A7, 0xED2B4 */
        if (!CITY_BUILDING_PRESENT(_CITIES[city].bldg_status[BLDG_ALCHEMISTS_GUILD]))
                                                     /* 131:—  160:?  com1:0xED2BB, 0xED2C2 */
            goto done;                               /* 131:—  160:?  com1:0xED2C9 */
        if (_CITIES[city].enchantments[CITY_ENCHANT_EVIL_PRESENCE] != CITY_ENCHANT_NONE)
                                                     /* 131:—  160:?  com1:0xED2CC */
            goto done;                               /* 131:—  160:?  com1:0xED2D1, via 0xED2C9 */
    }
#else
    if (!CITY_BUILDING_PRESENT(_CITIES[city].bldg_status[BLDG_ALCHEMISTS_GUILD]))
                                                     /* 131:0xED2A7, 0xED2B4, 0xED2C8  160:?
                                                        com1:— */
        goto done;                                   /* 131:0xED2CF  160:?  com1:— */
#endif
    result = WQ_MAGIC;                               /* 131:0xED2D2  160:?  com1:0xED2DF */
    wp = _CITIES[city].wp;                           /* 131:0xED2D7  160:?  com1:0xED2E4 */
    count = City_Catchment_Squares(_CITIES[city].wx, _CITIES[city].wy, wp, xs, ys);
                                                     /* call 131:0xED31D  160:?  com1:= */
    for (i = 0; i < count; i++) {                    /* 131:0xED328  160:?  com1:=; test
                                                        131:0xED383, increment 131:0xED382 */
        sq = MAP_SPECIAL(wp, ys[i], xs[i]);          /* 131:0xED32C  160:?  com1:= */
#if BUILD == COM1
        if (sq == MAPSPECIAL_ADAMANTIUM)             /* 131:—  160:?  com1:0xED360 */
            result = (result & ~CBW_LO_MASK) | WQ_ADAMANTIUM; /* 131:—  160:?  com1:0xED364 */
        if (sq == MAPSPECIAL_MITHRIL && (result & CBW_LO_MASK) != WQ_ADAMANTIUM)
                                                     /* 131:—  160:?  com1:0xED368 */
            result = (result & ~CBW_LO_MASK) | WQ_MITHRIL; /* 131:—  160:?  com1:0xED372 */
        if (sq == MAPSPECIAL_COM1_ORIHALCON)         /* 131:—  160:?  com1:0xED376 */
            result |= CBW_COM1_ORIHALCON;            /* 131:—  160:?  com1:0xED37A */
#else
        sq &= MAPSPECIAL_MINERAL_MASK_131;           /* 131:0xED360  160:?  com1:— */
        if (sq == MAPSPECIAL_ADAMANTIUM)             /* 131:0xED366  160:?  com1:— */
            result = WQ_ADAMANTIUM;                  /* 131:0xED36C  160:?  com1:— */
        if (sq == MAPSPECIAL_MITHRIL && result != WQ_ADAMANTIUM) /* 131:0xED371  160:?  com1:— */
            result = WQ_MITHRIL;                     /* 131:0xED37D  160:?  com1:— */
#endif
    }
done:
    return result;                                   /* 131:0xED388  160:?  com1:= */
}

/* ===========================================================================================
 * Create_Unit(unit_type, owner_idx, wx, wy, wp, city_or_seed)                             [B9]
 *
 * Overlay 121 entry 0, raw extent 0x97B30..0x9801A. Appends one 0x20-byte `_UNITS[]` record
 * and returns 1, or returns 0 without incrementing the count. `city_or_seed` selects a city
 * (0..1999), explicit no-city creation (2000), a seeded XP level (<= -2), or no XP seed (-1).
 * =========================================================================================== */

#if BUILD == COM1
/* Relocated overlay-121 fragments physically inside the extent but unreachable from Create_Unit.
 * Their sole callers are in other routines at 0x98133 and 0x98458. */
static uint8_t near FUN_97B88(void)
{
    if (di == 0xBF || di == 0xB2 || di == 0x57)     /* com1:0x97B88..0x97B99 */
        al = 3;
    return al;                                      /* com1:0x97B9B */
}

static const uint8_t Overlay121_Table_0x97C0B[35] = {
    0x14, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x3C, 0x0A, 0x32,
    0x23, 0x14, 0x0A, 0x00, 0x1E, 0x1E, 0x14, 0x1E, 0x50, 0x00, 0x23, 0x1E,
    0x28, 0x32, 0x96, 0x78, 0x96, 0x96, 0x64, 0x82, 0x78, 0x64, 0x00
};                                                  /* com1:0x97C0B..0x97C2E */

/* This caller-frame fragment returns its predicate in ZF, not AX; caller 0x9845C consumes it. */
static void near FUN_97BDF(void)
{
    if (si == 0x14 && *(int16_t *)dseg(0xBD90) < 0x64) /* com1:0x97BDF..0x97BEB */
        goto clear;
    if (*(uint8_t *)(bp + 8) == 2                    /* com1:0x97BEE */
        && (int16_t)Overlay121_Table_0x97C0B[si] > *(int16_t *)dseg(0xBD90))
        goto clear;                                  /* com1:0x97BF4..0x97BFF */
    goto test;
clear:
    *(int16_t *)(bp - 2) = 0;                        /* com1:0x97C01 */
test:
    ZF = (*(int16_t *)(bp - 2) == 0);                /* com1:0x97C06 */
}                                                    /* com1:0x97C0A */

static struct s_UNIT __far *near Unit_Slot_0x97D37(void)
{
    return &_UNITS[_units];                          /* com1:0x97D37..0x97D44 */
}

/* No pushed argument: one-operand `imul si` makes SI the implicit city index. */
static struct s_CITY __far *near City_Slot_0x97D45(void)
{
    return &_CITIES[si];                             /* com1:0x97D45..0x97D50 */
}
#endif

int16_t __far Create_Unit(int16_t unit_type, int16_t owner_idx,
                          int16_t wx, int16_t wy, int16_t wp, int16_t city_or_seed)
{
    int16_t city = city_or_seed;                     /* 131:0x97B35  160:=  com1:= */
    int16_t itr;
    struct s_UNIT __far *u;
    struct s_CITY __far *c;

    if (owner_idx != HUMAN_PLAYER_IDX                /* 131:0x97B38  160:=  com1:= */
        && _units > CREATE_UNIT_SOFT_CAP_AI          /* 131:0x97B3E  160:=  com1:= */
        && city != CREATE_UNIT_NO_CITY)              /* 131:0x97B46  160:=  com1:= */
        return 0;                                    /* 131:0x97B4C  160:=  com1:= */
    if (city != CREATE_UNIT_NO_CITY                  /* 131:0x97B51  160:=  com1:= */
        && _units > CREATE_UNIT_SOFT_CAP_ANY)        /* 131:0x97B57  160:=  com1:= */
        return 0;                                    /* 131:0x97B5F  160:=  com1:= */
    if (_units == MAX_UNIT_COUNT)                    /* equality, not >=; 131:0x97B61  160:=  com1:= */
        return 0;                                    /* 131:0x97B69  160:=  com1:= */

    u = &_UNITS[_units];                             /* 131:0x97B6B  160:=  com1:= */
    u->wx = (int8_t)wx;                              /* 131:0x97B7B  160:=  com1:= */
    u->wy = (int8_t)wy;                              /* 131:0x97B8E  160:=  com1:0x97B81 */
    /* com1:0x97B85 jumps over the relocated fragments to com1:0x97C2E. */
    u->wp = (int8_t)wp;                              /* 131:0x97BA2  160:=  com1:0x97C31 */
    u->owner_idx = (int8_t)owner_idx;                /* 131:0x97BB6  160:=  com1:0x97C38 */
    u->moves2_max = unit_types[unit_type].Move_Halves;
                                                     /* 131:0x97BD6  160:=  com1:0x97C58 */
    u->type = (uint8_t)unit_type;                    /* 131:0x97BEA  160:=  com1:0x97C6C */
    u->Hero_Slot = HERO_SLOT_NONE;                   /* 131:0x97BFB  160:=  com1:0x97C7D */
#if BUILD == COM1
    *((uint8_t __far *)u + COM1_UNIT_OFF_UNKNOWN_13) = 0; /* com1:0x97C8F */
    u->Rd_From_X = 0;                                /* com1:0x97C95 */
#endif
    u->in_tower = 0;                                 /* 131:0x97C0D  160:=  com1:0x97C9A */
    u->Finished = 1;                                 /* 131:0x97C20  160:=  com1:0x97CA2 */
    u->moves2 = 0;                                   /* 131:0x97C32  160:=  com1:0x97CB4 */
    u->Sight_Range = unit_types[unit_type].Sight;    /* 131:0x97C53  160:=  com1:0x97CD5 */
    u->dst_wx = 0;                                   /* 131:0x97C64  160:=  com1:0x97CE6 */
    u->dst_wy = 0;                                   /* 131:0x97C76  160:=  com1:0x97CEB */
    u->Status = 0;                                   /* 131:0x97C88  160:=  com1:0x97CF0 */
    u->Level = 0;                                    /* 131:0x97C9A  160:=  com1:0x97CF5 */
    u->XP = 0;                                       /* 131:0x97CAC  160:=  com1:0x97CFA */
    u->Damage = 0;                                   /* 131:0x97CBF  160:=  com1:0x97D00 */
    u->Draw_Priority = 0;                            /* 131:0x97CD1  160:=  com1:0x97D05 */
    u->enchantments = 0;                             /* 131:0x97CE3/0x97CE9  160:=  com1:0x97D0A/0x97D10 */
#if BUILD == MOM131 || BUILD == CP160
    u->mutations = 0;                                /* 131:0x97CFC  160:= */
    u->Move_Failed = 0;                              /* 131:0x97D0E  160:= */
#else
    u->Move_Failed = 0;                              /* com1:0x97D16 */
    u->mutations = 0;                                /* com1:0x97D1B */
#endif
    u->Rd_Constr_Left = -1;                          /* 131:0x97D20  160:=  com1:= */

    if (city < 0)                                    /* 131:0x97D25  160:=  com1:= */
        goto seeded_path;
    if (city >= CREATE_UNIT_NO_CITY)                 /* 131:0x97D2C  160:=  com1:= */
        goto seeded_path;

#if BUILD == MOM131 || BUILD == CP160
    if (CITY_BUILDING_PRESENT(_CITIES[city].bldg_status[BLDG_FIGHTERS_GUILD]))
                                                     /* 131:0x97D42/0x97D56  160:= */
        _UNITS[_units].XP = TBL_Experience[UL_REGULAR]; /* 131:0x97D6D  160:= */
    if (CITY_BUILDING_PRESENT(_CITIES[city].bldg_status[BLDG_WAR_COLLEGE]))
                                                     /* 131:0x97D7E/0x97D92  160:= */
        _UNITS[_units].XP = TBL_Experience[UL_VETERAN]; /* 131:0x97DA9  160:= */
    if (_CITIES[city].enchantments[CITY_ENCHANT_ALTAR_OF_BATTLE] > 0)
        _UNITS[_units].XP = TBL_Experience[UL_ELITE];   /* 131:0x97DD1  160:= */
#else
    {
        int16_t xp = 0;                              /* com1:0x97D51 */
        c = City_Slot_0x97D45();                     /* call com1:0x97D53 */
        if (c->enchantments[CITY_ENCHANT_EVIL_PRESENCE] == 0) {
                                                     /* com1:0x97D56 */
            if (CITY_BUILDING_PRESENT(c->bldg_status[BLDG_BARRACKS]))
                xp = TBL_Experience[UL_REGULAR];     /* com1:0x97D5D..0x97D6B */
            if (CITY_BUILDING_PRESENT(c->bldg_status[BLDG_WAR_COLLEGE]))
                xp = TBL_Experience[UL_VETERAN];     /* com1:0x97D6F..0x97D7D */
        }
        if (c->enchantments[CITY_ENCHANT_ALTAR_OF_BATTLE] > 0)
            xp = TBL_Experience[UL_ELITE];           /* com1:0x97D81..0x97D88 */
        u = Unit_Slot_0x97D37();
        u->XP = xp;                                  /* com1:0x97D8C..0x97D8F */

        {
            uint8_t race = City_Slot_0x97D45()->race; /* call com1:0x97D93; read 0x97D96 */
            uint8_t type = (uint8_t)unit_type;
            u = Unit_Slot_0x97D37();                 /* call com1:0x97D9A */
            *((uint8_t __far *)u + COM1_UNIT_OFF_RACE) = race; /* com1:0x97D9D */
            if ((uint8_t)unit_type == COM1_UT_SETTLERS_GENERIC) {
                if (race == CITY_RACE_DWARVEN || race == CITY_RACE_BEASTMEN)
                    type = COM1_UT_SETTLERS_RACE_01_04;
                if (race == CITY_RACE_DRACONIAN)
                    type = COM1_UT_SETTLERS_RACE_03;
                if (race == CITY_RACE_LIZARDMAN)
                    type = COM1_UT_SETTLERS_RACE_0A;
                if (race == CITY_RACE_TROLL)
                    type = COM1_UT_SETTLERS_RACE_0D;
            }                                       /* com1:0x97DA4..0x97DC9 */
            u->type = type;                          /* com1:0x97DCB */
        }
    }
#endif

    {
        /* Low byte 0..3 in every build; CoM 1 sets the high byte for Orihalcon (F290). */
        int16_t best_weapon = City_Best_Weapon(city); /* call 131:0x97DD6  160:=  com1:= */
        _UNITS[_units].mutations = (uint8_t)best_weapon; /* 131:0x97DEA  160:=  com1:= */
#if BUILD == COM1
        if ((best_weapon >> 8) != 0)                 /* com1:0x97DEE */
            _UNITS[_units].enchantments |= UE_ORIHALCON; /* com1:0x97DF2 */
#endif
    }

    if (unit_types[unit_type].Abilities & UA_CREATEOUTPOST) {
                                                     /* 131:0x97DF8  160:=  com1:0x97E07 */
        _CITIES[city].population -= 1;               /* 131:0x97E10..0x97E25  160:=
                                                        com1:0x97E1F..0x97E25, no push/reload/pop */
        if (_CITIES[city].population == 0) {
            _CITIES[city].Pop_10s = CITY_DESTROYED_POP_10S; /* 131:0x97E4D  160:=  com1:= */
            if ((int8_t)_CITIES[city].owner_idx < num_players) {
                                                     /* 131:0x97E60..0x97E69  160:=  com1:= */
                for (itr = 0; itr < num_players; itr++) {
                    if (_CITIES[city].wx != _FORTRESSES[itr].wx)
                        continue;
                    if (_CITIES[city].wy != _FORTRESSES[itr].wy)
                        continue;
                    if (_CITIES[city].wp != _FORTRESSES[itr].wp)
                        continue;                    /* 131:0x97E73..0x97EDC  160:=  com1:= */
                    _CITIES[city].population += 1;   /* 131:0x97EEB..0x97F00  160:=  com1:= */
                    if (itr == HUMAN_PLAYER_IDX) {
                        LBX_Load_Data_Static("message", 0, GUI_NearMsgString, 11, 1, 150);
                        Warn0(GUI_NearMsgString);     /* 131:0x97F08..0x97F2B  160:=  com1:= */
                    }
                    return 0;                        /* 131:0x97F31  160:=  com1:= */
                }
            }
            Destroy_City(city);                      /* 131:0x97F3E..0x97F3F  160:=  com1:= */
        }
    }

    if (players[owner_idx].alchemy > 0               /* 131:0x97F45..0x97F54  160:=  com1:= */
#if BUILD == COM1
        && City_Slot_0x97D45()->race != CITY_RACE_BARBARIAN /* com1:0x97F56..0x97F5E */
#endif
        && _UNITS[_units].mutations == 0)            /* 131:0x97F63  160:=  com1:0x97F60/0x97F63 */
        _UNITS[_units].mutations = UM_MAGIC_WEAPONS; /* 131:0x97F77  160:=  com1:0x97F6A */

    if (players[owner_idx].Globals[OE_DOOM_MASTERY] > 0
        && (unit_types[unit_type].Abilities & UA_FANTASTIC) == 0)
        Apply_Chaos_Channels(_units);                 /* 131:0x97F7C..0x97FA3  160:=  com1:= */

    _UNITS[_units].Level = (int8_t)Calc_Unit_Level(_units);
                                                     /* 131:0x97FA9..0x97FC1  160:=  com1:= */
    goto success;

seeded_path:
    if (city_or_seed < CREATE_UNIT_SEED_NONE) {      /* 131:0x97FC7  160:=  com1:= */
        int16_t seed = abs(city_or_seed) - 1;        /* call 131:0x97FCD  160:=  com1:= */
        _UNITS[_units].XP = TBL_Experience[seed];    /* 131:0x97FD6..0x97FEC  160:=  com1:= */
        _UNITS[_units].Level = (int8_t)Calc_Unit_Level(_units);
                                                     /* 131:0x97FF0..0x98008  160:=  com1:= */
    }

success:
    _units += 1;                                     /* 131:0x9800C  160:=  com1:= */
    return 1;                                        /* 131:0x98010; epilogue 0x98016  160:=  com1:= */
}

/* ===========================================================================================
 * BU_Apply_Specials(bu, enchantments, mutations)                                      [R6.1a]
 *
 * Called from the battle-unit constructor and from the stat recompute, and from nowhere else
 * (exhaustive near-call scan of 0x88000-0x9F000):
 *
 *     131:0x8F2A2 / 0x90A1D    160:=          com1:0x8F0E8 / 0x90743
 *
 * Frame: bu at [bp+6] (far), enchantments low word at [bp+0xa] and high word at [bp+0xc],
 * mutations at [bp+0xe] loaded into cl at 0x8F314. `push si` at 0x8F313 is scaffolding; si is
 * read once (131/160 only, 0x8F84F) and never in CoM 1.
 *
 * 1.31 ends at its own retf. CP 1.60 and CoM 1 replace the epilogue with a jump to a tail
 * relocated into space freed in the constructor; those tails carry each build's only retf.
 *
 *     build    main body            tail                 reached by      retf
 *     mom131   0x8F310-0x8F881      -                    -               0x8F880
 *     mom160   0x8F310-0x8F881      0x8F197-0x8F26E      jmp 0x8F87E     0x8F26D
 *     com1     0x8F310-0x8F881      0x8F15C-0x8F233      jmp 0x8F87E     0x8F232
 *
 * MoM 1.31 and CP 1.60 share one body (13 bytes differ across 1,393). CoM 1 executes many of
 * the same blocks in a different order, and order is load-bearing here, so it is written as its
 * own branch rather than folded in; see the evidence document's execution-order index.
 * =========================================================================================== */

void __far BU_Apply_Specials(struct s_BATTLE_UNIT __far *bu, uint32_t ench, uint8_t mut)
{
    /* 131:0x8F310  160:=  com1:0x8F310 -- push bp / mov bp,sp / push si / cl = mut */

#if BUILD == MOM131 || BUILD == CP160

    /* --- UE_WATER_WALKING 0x00000100 ---------------------- 131:0x8F31D  160:=  com1:0x8F320 */
    if (ench & UE_WATER_WALKING)
        bu->Move_Flags |= MV_SWIMMING;                /* 131:0x8F32F  160:=  com1:0x8F326 */

    /* --- UE_TRUE_SIGHT 0x00400000 ------------------------- 131:0x8F338  160:=  com1:0x8F335 */
    if (ench & UE_TRUE_SIGHT)
        bu->Attribs_1 |= USA_IMMUNITY_ILLUSION;       /* 131:0x8F34F  160:= */

    /* --- UE_INVULNERABILITY 0x80000000 -------------------- 131:0x8F359  160:=  com1:0x8F33F */
    if (ench & UE_INVULNERABILITY)
        bu->Attribs_1 |= USA_IMMUNITY_WEAPON;         /* 131:0x8F370  160:= */

    /* --- UE_FLIGHT 0x00020000 ----------------------------- 131:0x8F37A  160:=  com1:0x8F34A */
    if (ench & UE_FLIGHT)
        bu->Move_Flags |= MV_FLYING;                  /* 131:0x8F391  160:= */

    /* --- UE_WRAITH_FORM 0x00000020 ------------------------ 131:0x8F39A  160:=  com1:0x8F354 */
    if (ench & UE_WRAITH_FORM) {
        bu->Abilities  |= UA_NONCORPOREAL;            /* 131:0x8F3B1  160:= */
        bu->Attribs_1  |= USA_IMMUNITY_WEAPON;        /* 131:0x8F3C2  160:= */
        bu->Move_Flags |= MV_SWIMMING;                /* 131:0x8F3D3  160:= */
        /* no Weapon_Plus1 in either MoM build; CoM 1 adds one */
    }

    /* --- UM_UNDEAD, mutation 0x20 ------------------------- 131:0x8F3DC  160:=  com1:0x8F4B4 */
    if (mut & UM_UNDEAD) {
        bu->race       = rt_Death;                    /* 131:0x8F3E4  160:= */
        bu->Abilities |= UA_FANTASTIC;                /* 131:0x8F3F0  160:= */
    }

    /* --- UE_BLACK_CHANNELS 0x00000010 --------------------- 131:0x8F3FA  160:=  com1:0x8F4D0 */
    if (ench & UE_BLACK_CHANNELS) {
        if (bu->melee > 0) {                          /* 131:0x8F410  160:= */
            bu->melee      += 2;                      /* 131:0x8F41C  160:= */
            bu->Gold_Melee += 2;                      /* 131:0x8F42B  160:= */
        }
        if (bu->ranged_type != RAT_NONE) {            /* the -1 sentinel, not 0  131:0x8F437  160:= */
            bu->ranged      += 1;                     /* 131:0x8F445  160:= */
            bu->Gold_Ranged += 1;                     /* 131:0x8F455  160:= */
        }
        bu->defense      += 1;                        /* 131:0x8F465  160:= */
        bu->Gold_Defense += 1;                        /* 131:0x8F475  160:= */
        bu->resist       += 1;                        /* 131:0x8F485  160:= */
        bu->Gold_Resist  += 1;                        /* 131:0x8F495  160:= */
        bu->race       = rt_Death;                    /* 131:0x8F4A1  160:= */
        bu->Abilities |= UA_FANTASTIC;                /* 131:0x8F4AD  160:= */
        bu->Attribs_1 |= USA_IMMUNITY_ILLUSION | USA_IMMUNITY_COLD
                      | USA_IMMUNITY_POISON;          /* raw 0x0098; 131:0x8F4BE  160:= */
    }

    /* --- UE_IRON_SKIN 0x00001000, else UE_STONE_SKIN 0x00000800 ------------------------------
     * The else-arm is real: 131:0x8F4F9 is `jmp 0x8F52C`, so a unit holding both gets +5, never
     * +6. CoM 1 has no else-arm and repurposed the 0x00000800 slot entirely. */
    if (ench & UE_IRON_SKIN) {                        /* 131:0x8F4C8  160:=  com1:0x8F71F */
        bu->defense      += 5;                        /* 131:0x8F4E0  160:= */
        bu->Gold_Defense += 5;                        /* 131:0x8F4F0  160:= */
    } else if (ench & UE_STONE_SKIN) {                /* 131:0x8F4FB  160:=  com1:— */
        bu->defense      += 1;                        /* 131:0x8F513  160:= */
        bu->Gold_Defense += 1;                        /* 131:0x8F523  160:= */
    }

    /* --- UE_GUARDIAN_WIND 0x00000002 ---------------------- 131:0x8F52C  160:=  com1:0x8F51A */
    if (ench & UE_GUARDIAN_WIND)
        bu->Attribs_1 |= USA_IMMUNITY_MISSILES;       /* 131:0x8F543  160:= */

    /* --- UE_MAGIC_IMMUNITY 0x00080000 --------------------- 131:0x8F54D  160:=  com1:0x8F53B */
    if (ench & UE_MAGIC_IMMUNITY)
        bu->Attribs_1 |= USA_IMMUNITY_MAGIC;          /* 131:0x8F564  160:= */

    /* --- UE_FLAME_BLADE 0x00100000 ------------------------ 131:0x8F56E  160:=  com1:0x8F55C */
    if (ench & UE_FLAME_BLADE) {
        if (bu->melee > 0) {                          /* 131:0x8F581  160:= */
            bu->melee      += 2;                      /* 131:0x8F58D  160:= */
            bu->Gold_Melee += 2;                      /* 131:0x8F59C  160:= */
        }
        if (bu->ranged_type == RAT_THROWN             /* 131:0x8F5A8  160:= */
            || RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE) { /* 131:0x8F5B2  160:= */
            bu->ranged      += 2;                     /* 131:0x8F5C9  160:= */
            bu->Gold_Ranged += 2;                     /* 131:0x8F5D9  160:= */
        }
        if (bu->Weapon_Plus1 == 0)                    /* 131:0x8F5E5  160:= */
            bu->Weapon_Plus1 = 1;                     /* 131:0x8F5EF  160:= */
    }

    /* --- UE_GIANT_STRENGTH 0x08000000 --------------------- 131:0x8F5F4  160:=  com1:0x8F853 */
    if (ench & UE_GIANT_STRENGTH) {
        if (bu->melee > 0) {                          /* 131:0x8F607  160:= */
            bu->melee      += 1;                      /* 131:0x8F613  160:= */
            bu->Gold_Melee += 1;                      /* 131:0x8F622  160:= */
        }
        if (bu->ranged_type == RAT_THROWN) {          /* 131:0x8F62E  160:= */
            bu->ranged      += 1;                     /* 131:0x8F63C  160:= */
            bu->Gold_Ranged += 1;                     /* 131:0x8F64C  160:= */
        }
    }

    /* --- UE_IMMOLATION 0x00000001 ------------------------- 131:0x8F655  160:=  com1:0x8F5E7 */
    if (ench & UE_IMMOLATION)
        bu->Attribs_2 |= USA2_IMMOLATION;             /* 131:0x8F66C  160:= */

    /* --- UE_ELDRITCH_WEAPON 0x00200000 -------------------- 131:0x8F675  160:=  com1:0x8F5FF */
    if (ench & UE_ELDRITCH_WEAPON) {
        bu->melee_attack_attributes |= ATT_ELDRITCH_WEAPON; /* raw 0x4000; 131:0x8F68C  160:= */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE /* 131:0x8F699  160:= */
            || bu->ranged_type == RAT_THROWN)         /* 131:0x8F6AC  160:= */
            bu->ranged_attack_attributes |= ATT_ELDRITCH_WEAPON; /* raw 0x4000; 131:0x8F6BA  160:= */
        if (bu->Weapon_Plus1 == 0)                    /* 131:0x8F6C7  160:= */
            bu->Weapon_Plus1 = 1;                     /* 131:0x8F6D1  160:= */
    }

    /* --- UM_CHAOS_CHANNELS demon-skin armor, mutation 0x04 - 131:0x8F6D6  160:=  com1:0x8F735 */
    if (mut & UM_CHAOS_CHANNELS_ARMOR) {
        bu->defense      += 3;                        /* 131:0x8F6E2  160:= */
        bu->Gold_Defense += 3;                        /* 131:0x8F6F2  160:= */
        bu->race = rt_Chaos;                          /* 131:0x8F6FE  160:= */
    }

    /* --- UM_CHAOS_CHANNELS demon wings, mutation 0x08 ----- 131:0x8F703  160:=  com1:0x8F457 */
    if (mut & UM_CHAOS_CHANNELS_WINGS) {
        bu->Move_Flags |= MV_FLYING;                  /* 131:0x8F70F  160:= */
        bu->race = rt_Chaos;                          /* 131:0x8F71B  160:= */
    }

    /* --- UM_CHAOS_CHANNELS fire breath, mutation 0x10 ----- 131:0x8F720  160:=  com1:0x8F474 */
    if (mut & UM_CHAOS_CHANNELS_BREATH) {
        bu->ranged      = 2;                          /* assignment, not +=  131:0x8F728  160:= */
        bu->ranged_type = RAT_FIRE_BREATH;            /* 131:0x8F730  160:= */
        bu->race        = rt_Chaos;                   /* 131:0x8F738  160:= */
    }

    /* --- UE_LION_HEART 0x04000000 ------------------------- 131:0x8F73D  160:=  com1:0x8F660 */
    if (ench & UE_LION_HEART) {
        if (bu->melee > 0) {                          /* 131:0x8F753  160:= */
            bu->melee      += 3;                      /* 131:0x8F75F  160:= */
            bu->Gold_Melee += 3;                      /* 131:0x8F76E  160:= */
        }
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE /* 131:0x8F77A  160:= */
            || RAT_CLASS(bu->ranged_type) == RAT_CLASS_BOULDER /* 131:0x8F78D  160:= */
            || bu->ranged_type == RAT_THROWN) {       /* 131:0x8F7A0  160:= */
            bu->ranged      += 3;                     /* 131:0x8F7AE  160:= */
            bu->Gold_Ranged += 3;                     /* 131:0x8F7BE  160:= */
        }
        bu->resist      += 3;                         /* ungated  131:0x8F7CE  160:= */
        bu->Gold_Resist += 3;                         /* 131:0x8F7DE  160:= */
    }

    /* --- UE_HOLY_ARMOR 0x20000000 ------------------------- 131:0x8F7E7  160:=  com1:0x8F7C1 */
    if (ench & UE_HOLY_ARMOR) {
        bu->defense      += 2;                        /* 131:0x8F7FE  160:= */
        bu->Gold_Defense += 2;                        /* 131:0x8F80E  160:= */
    }

    /* --- race == rt_Death immunity gate ------------------- 131:0x8F817  160:=  com1:— ------
     * CoM 1 deleted this gate and folded the grant into the mutation and Animated blocks. */
    if (bu->race == rt_Death) {
#if BUILD == MOM131
        bu->Attribs_1 |= USA_IMMUNITY_DEATH;          /* raw 0x0040; 131:0x8F828 */
#elif BUILD == CP160
        bu->Attribs_1 |= USA_IMMUNITY_DEATH | USA_IMMUNITY_POISON
                      | USA_IMMUNITY_COLD | USA_IMMUNITY_ILLUSION; /* raw 0x00D8; 160:0x8F828 */
#endif
    }


    /* --- UE_BERSERK 0x00000004 ---------------------------- 131:0x8F832  160:=  com1:— ------
     * Last block in the routine, so the doubling takes every melee contribution above it.
     * CoM 1 removed the effect and reuses the bit; see its own branch. */
    if (ench & UE_BERSERK) {                          /* je 131:0x8F840 ->0x8F87E  160:0x8F840 ->0x8F87B */
        if (bu->melee > 0) {                          /* 131:0x8F845  160:= */
            bu->Gold_Melee += bu->melee;              /* pre-doubling value  131:0x8F856  160:= */
            bu->melee <<= 1;                          /* byte shift  131:0x8F860  160:= */
        }
        bu->Grey_Defense = bu->defense;               /* assignment, not +=  131:0x8F872  160:= */
        bu->defense      = -20;                       /* 0xEC  131:0x8F879  160:0x8F876 */
    }

#if BUILD == MOM131
    return;                                           /* 131:0x8F87E, retf 131:0x8F880 */
#elif BUILD == CP160
    goto relocated_tail;                              /* 160:0x8F87E, jmp -> 0x8F197 */

/* ---------------------------------------------------------------------------------------------
 * CP 1.60 relocated tail, 0x8F197-0x8F26E. In 1.31 this logic is inlined in the CONSTRUCTOR at
 * 0x8F1A0ff, reading the constructor's locals ([bp-7] mutations at 0x8F1BA, [bp-4]/[bp-6]
 * enchantments at 0x8F1C0). Moving it here makes it run at both call sites instead of once.
 * ------------------------------------------------------------------------------------------- */
relocated_tail:
    /* --- Holy Arms grants Holy Weapon --------------------- 160:0x8F197 */
    if (players[bu->controller_idx].holy_arms > 0     /* [bx+0xA35F], stride 0x4C8  160:0x8F1A6 */
        && !(bu->Abilities & UA_FANTASTIC)            /* 160:0x8F1B0 */
        && !(mut & UM_UNDEAD))                        /* 160:0x8F1B8 */
        bu->enchantments |= UE_HOLY_WEAPON;           /* byte write at +0x3C  160:0x8F1BE */

    /* --- UE_HOLY_WEAPON 0x00800000 ------------------------ 160:0x8F1C5 */
    if (ench & UE_HOLY_WEAPON) {
        bu->melee_tohit += 1;                         /* 160:0x8F1DD */
        if (bu->ranged_type == RAT_THROWN             /* 160:0x8F1E9 */
            || RAT_CLASS(bu->ranged_type) <= RAT_CLASS_MISSILE) /* 160:0x8F1FB */
            bu->ranged_tohit += 1;                    /* 160:0x8F203 */
        if (bu->Weapon_Plus1 == 0)                    /* 160:0x8F207 */
            bu->Weapon_Plus1 = 1;                     /* 160:0x8F20E */
    }

    /* --- fantastic or undead get the magic-weapon upgrade - 160:0x8F213 */
    if ((bu->Abilities & UA_FANTASTIC) || bu->race >= RACE_FIRST_FANTASTIC) { /* 160:0x8F216, 160:0x8F221 */
        if (bu->Weapon_Plus1 == 0)                    /* 160:0x8F22B */
            bu->Weapon_Plus1 = 1;                     /* 160:0x8F235 */
    }

    /* --- to-hit normalisation ----------------------------- 160:0x8F23A ----------------------
     * Two entry paths and only one is guarded. `je` at 160:0x8F243 lands on the shared
     * subtraction at 0x8F257, bypassing the `cmp al,0 / jle` pair at 0x8F24F/0x8F251, so on the
     * ranged_type == -1 path the last two writes execute unconditionally with al still holding
     * melee_tohit -- including when melee_tohit is negative, which lowers base tohit. */
    {
        int8_t common = bu->melee_tohit;              /* 160:0x8F23A */
        if (bu->ranged_type != RAT_NONE) {            /* 160:0x8F23E, je 160:0x8F243 -> 0x8F257 */
            if (common > bu->ranged_tohit)            /* 160:0x8F245 */
                common = bu->ranged_tohit;            /* 160:0x8F24B */
            if (common <= 0)                          /* 160:0x8F24F, jle 160:0x8F251 -> 0x8F25F */
                goto no_shift;
            bu->ranged_tohit -= common;               /* 160:0x8F253 */
        }
        bu->melee_tohit -= common;                    /* 160:0x8F257 */
        bu->tohit       += common;                    /* 160:0x8F25B */
    no_shift:
        if (bu->ranged_type == RAT_NONE)              /* 160:0x8F25F */
            bu->ranged_tohit = 0;                     /* 160:0x8F266 */
    }
    return;                                           /* retf 160:0x8F26D */
#endif

#elif BUILD == COM1
    /* Every statement in this branch is 131:— 160:—; the annotations carry the com1 address
     * alone rather than repeating two em dashes on each line. bu, ench-low (dx) and ench-high
     * (ax) are loaded once at com1:0x8F317-0x8F31D and stay live to com1:0x8F457. */

    if (ench & UE_WATER_WALKING) bu->Move_Flags |= MV_SWIMMING; /* com1:0x8F320, 0x8F326 */
    if (ench & UE_INVISIBILITY) bu->Abilities |= UA_INVISIBILITY; /* com1:0x8F32B, 0x8F330 */
    if (ench & UE_TRUE_SIGHT) bu->Attribs_1 |= USA_IMMUNITY_ILLUSION; /* com1:0x8F335, 0x8F33A */
    if (ench & UE_INVULNERABILITY) bu->Attribs_1 |= USA_IMMUNITY_WEAPON; /* com1:0x8F33F, 0x8F344 */
    if (ench & UE_FLIGHT) bu->Move_Flags |= MV_FLYING; /* com1:0x8F34A, 0x8F34F */

    /* --- UE_WRAITH_FORM 0x00000020 ------------------------------------ com1:0x8F354 */
    if (ench & UE_WRAITH_FORM) {
        bu->Abilities  |= UA_NONCORPOREAL;            /* com1:0x8F35A */
        bu->Attribs_1  |= USA_IMMUNITY_WEAPON;        /* com1:0x8F360 */
        bu->Move_Flags |= MV_SWIMMING;                /* com1:0x8F366 */
        if (bu->Weapon_Plus1 == 0)                    /* not in either MoM build  com1:0x8F36B */
            bu->Weapon_Plus1 = 1;                     /* com1:0x8F372 */
    }
    /* com1:0x8F377  jmp 0x8F3B9, over the detached helper and the nop fill */

    /* --- UE_ENDURANCE 0x00002000 --------------------------------------- com1:0x8F439 */
    if (ench & UE_ENDURANCE) {
        bu->defense      += 2;                        /* com1:0x8F43F */
        bu->Gold_Defense += 2;                        /* com1:0x8F444 */
    }

    /* --- UM_CHAOS_CHANNELS demon wings, mutation 0x08 ------------------ com1:0x8F457 */
    if (mut & UM_CHAOS_CHANNELS_WINGS) {
        bu->Move_Flags |= MV_FLYING;                  /* com1:0x8F463 */
        bu->Abilities  |= UA_FANTASTIC;               /* not in either MoM build  com1:0x8F469 */
        bu->race = rt_Chaos;                          /* com1:0x8F46F */
    }

    /* --- UM_CHAOS_CHANNELS fire breath, mutation 0x10 ------------------ com1:0x8F474 */
    if (mut & UM_CHAOS_CHANNELS_BREATH) {
        bu->ranged      = 4;                          /* 2 in both MoM builds  com1:0x8F47C */
        bu->ranged_type = RAT_FIRE_BREATH;            /* com1:0x8F481 */
        bu->Abilities  |= UA_FANTASTIC;               /* com1:0x8F486 */
        bu->race = rt_Chaos;                          /* com1:0x8F48C */
    }

    /* --- 0x00000004 "BloodL." -- the Berserk slot, repurposed ---------- com1:0x8F491 ---------
     * Writes the Undead mutation into the PERSISTENT unit record, then sets the local bit so the
     * next block runs in the same pass. */
    if (ench & UE_BLOOD_LUST) {
        bu->race = rt_Death;                          /* com1:0x8F49A */
        _UNITS[bu->unit_idx].mutations |= UM_UNDEAD;  /* stride 0x20 via [0x9EC2]  com1:0x8F4AC */
        mut |= UM_UNDEAD;                             /* com1:0x8F4B1 */
    }

    /* --- UM_UNDEAD, mutation 0x20 -------------------------------------- com1:0x8F4B4 */
    if (mut & UM_UNDEAD) {
        bu->race       = rt_Death;                    /* com1:0x8F4BC */
        bu->Abilities |= UA_FANTASTIC;                /* com1:0x8F4C1 */
        bu->Attribs_1 |= USA_IMMUNITY_DEATH | USA_IMMUNITY_COLD
                      | USA_IMMUNITY_ILLUSION;        /* raw 0x0058, no Poison; com1:0x8F4C6 */
        bu->Abilities &= ~UA_CREATEOUTPOST;           /* raw 0xFFDF; com1:0x8F4CB */
    }

    /* --- 0x00000010 "Animated" -- the Black Channels slot -------------- com1:0x8F4D0 */
    if (ench & UE_ANIMATED) {
        if (bu->melee > 0) {                          /* com1:0x8F4DE */
            bu->melee += 1;      bu->Gold_Melee   += 1;   /* +1, not +2  com1:0x8F4E4, 0x8F4E7 */
        }
        if (bu->ranged_type != RAT_NONE) {            /* com1:0x8F4EB */
            bu->ranged += 1;     bu->Gold_Ranged  += 1;   /* com1:0x8F4F2, 0x8F4F6 */
        }
        bu->defense += 1;        bu->Gold_Defense += 1;   /* com1:0x8F4FA, 0x8F4FE */
        bu->tohit   += 1;                             /* no Gold_* twin  com1:0x8F502 */
        bu->Attribs_1 |= USA_IMMUNITY_WEAPON;         /* via +0x19  com1:0x8F506 */
        bu->race       = rt_Death;                    /* com1:0x8F50B */
        bu->Abilities |= UA_FANTASTIC;                /* com1:0x8F510 */
        bu->Attribs_1 |= USA_IMMUNITY_DEATH | USA_IMMUNITY_COLD
                      | USA_IMMUNITY_ILLUSION;        /* raw 0x0058; com1:0x8F515 */
        /* no resist bonus; both MoM builds give +1 */
    }

    if (ench & UE_GUARDIAN_WIND) bu->Attribs_1 |= USA_IMMUNITY_MISSILES; /* com1:0x8F51A, 0x8F531 */
    if (ench & UE_MAGIC_IMMUNITY) bu->Attribs_1 |= USA_IMMUNITY_MAGIC; /* com1:0x8F53B, 0x8F552 */

    /* --- UE_FLAME_BLADE 0x00100000 ------------------------------------- com1:0x8F55C */
    if (ench & UE_FLAME_BLADE) {
        if (bu->melee > 0) {                          /* com1:0x8F56F */
            bu->melee += 3;      bu->Gold_Melee += 3;     /* +3, not +2  com1:0x8F57B, 0x8F58A */
        }
        /* com1:0x8F596 `cmp ranged_type,0x64` is dead: its `je` was nopped to 90 90 at
         * com1:0x8F59B, so Thrown no longer reaches the bonus. */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE) { /* com1:0x8F5A0 */
            bu->ranged += 2;     bu->Gold_Ranged += 2;    /* com1:0x8F5B7, 0x8F5C7 */
        }
        if (bu->Weapon_Plus1 == 0)                    /* com1:0x8F5D3 */
            bu->Weapon_Plus1 = 1;                     /* com1:0x8F5DD */
    }

    if (ench & UE_IMMOLATION) bu->Attribs_2 |= USA2_IMMOLATION; /* com1:0x8F5E7, 0x8F5F6 */

    /* --- 0x00200000 "Mystic Surge", attack-attribute half -------------- com1:0x8F5FF */
    if (ench & UE_MYSTIC_SURGE) {
        bu->melee_attack_attributes |= ATT_MYSTIC_SURGE; /* raw 0x4000; com1:0x8F616 */
        /* com1:0x8F62E `cmp ax,2` is dead: its `je` became `jmp 0x8F63D` at com1:0x8F631, so
         * the ranged attributes are set for every ranged type and com1:0x8F633-0x8F63C,
         * including the jne at com1:0x8F63B, is unreachable. */
        bu->ranged_attack_attributes |= ATT_MYSTIC_SURGE; /* raw 0x4000; com1:0x8F644 */
        if (bu->Weapon_Plus1 == 0)                    /* com1:0x8F651 */
            bu->Weapon_Plus1 = 1;                     /* com1:0x8F65B */
    }

    /* --- UE_LION_HEART 0x04000000 -------------------------------------- com1:0x8F660 */
    if (ench & UE_LION_HEART) {
        if (bu->melee > 0) {                          /* com1:0x8F676 */
            bu->melee += 3;      bu->Gold_Melee += 3;     /* com1:0x8F682, 0x8F691 */
        }
        /* com1:0x8F6C3 `cmp ranged_type,0x64` is dead: its `jne` became `jmp 0x8F6EA` at
         * com1:0x8F6C8, so Thrown no longer qualifies. */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE /* com1:0x8F69D */
            || RAT_CLASS(bu->ranged_type) == RAT_CLASS_BOULDER) { /* com1:0x8F6B0 */
            bu->ranged += 3;     bu->Gold_Ranged += 3;    /* com1:0x8F6D1, 0x8F6E1 */
        }
        bu->resist += 3;         bu->Gold_Resist += 3;    /* com1:0x8F6F1, 0x8F701 */
    }

    /* --- UE_IRON_SKIN 0x00001000, no longer an else-arm ---------------- com1:0x8F71F */
    if (ench & UE_IRON_SKIN) {
        bu->defense += 5;        bu->Gold_Defense += 5;   /* com1:0x8F72B, 0x8F730 */
    }

    /* --- UM_CHAOS_CHANNELS demon-skin armor, mutation 0x04 ------------- com1:0x8F735 */
    if (mut & UM_CHAOS_CHANNELS_ARMOR) {
        bu->defense += 3;        bu->Gold_Defense += 3;   /* com1:0x8F741, 0x8F74B */
        bu->Abilities |= UA_FANTASTIC;                /* not in either MoM build  com1:0x8F751 */
        bu->race = rt_Chaos;                          /* com1:0x8F757 */
    }

    /* --- 0x00000080 "Land Link" -- the Path Finding slot --------------- com1:0x8F75C */
    if (ench & UE_LAND_LINK) {
        if (bu->race >= RACE_FIRST_FANTASTIC) {       /* com1:0x8F765 */
            bu->melee   += 2;    bu->Gold_Melee   += 2;   /* com1:0x8F76C, 0x8F770 */
            bu->defense += 2;    bu->Gold_Defense += 2;   /* com1:0x8F775, 0x8F77A */
            if (bu->ranged_type > RAT_THROWN) {       /* breath/gaze only  com1:0x8F77F */
                bu->ranged += 2; bu->Gold_Ranged  += 2;   /* com1:0x8F786, 0x8F78B */
            }
        }
        bu->Move_Flags |= MV_LAND_LINK;               /* raw 0x0060, ungated; com1:0x8F790 */
    }

    /* --- 0x00200000 "Mystic Surge", stat half -------------------------- com1:0x8F795 */
    if (ench & UE_MYSTIC_SURGE) {
        bu->race = rt_Fantastic_No_Realm;             /* com1:0x8F79E */
        bu->defense += 2;        bu->Gold_Defense += 2;   /* com1:0x8F7A3, 0x8F7A8 */
        bu->resist  -= 2;        bu->Grey_Resist  += 2;   /* penalty tracker  com1:0x8F7AD, 0x8F7B2 */
        bu->Attribs_1 &= ~USA_UNKNOWN_8000;           /* raw 0x7FFF, via +0x19; com1:0x8F7B7 */
        bu->enchantments &= ~UE_SHADOW_ATTACK;        /* via +0x3D  com1:0x8F7BC */
    }

    /* --- UE_HOLY_ARMOR 0x20000000, now conditional --------------------- com1:0x8F7C1 */
    if (ench & UE_HOLY_ARMOR) {
        if (bu->defense <= 5) {                       /* reads the RUNNING defense  com1:0x8F7CC */
            bu->defense += 2;    bu->Gold_Defense += 2;   /* com1:0x8F7D3, 0x8F7D8 */
        } else {
            bu->toblock += 1;                         /* com1:0x8F7DF */
        }
    }

    /* --- 0x00000800 "FocusMagic" -- the Stone Skin slot ---------------- com1:0x8F7E6 */
    if (ench & UE_FOCUS_MAGIC) {
        if (bu->mana_max != 0)                        /* com1:0x8F7EF */
            bu->mana_max += 15;                       /* com1:0x8F7F6 */
        if (bu->ammo > 0) {                           /* com1:0x8F7FB */
            int8_t base_rt = unit_types[_UNITS[bu->unit_idx].type].ranged_type;
                                                      /* com1:0x8F804 .. com1:0x8F81F */
            /* signed: com1:0x8F827 is `7C 10` (jl), so base_rt == -1 takes the fallback */
            if (base_rt >= RAT_MAGIC_FIRST && base_rt != RAT_THROWN) { /* com1:0x8F825, com1:0x8F829 */
                bu->ranged += 3; bu->Gold_Ranged += 3;    /* com1:0x8F82D, 0x8F832 */
            } else if (bu->ranged_type > RAT_THROWN) { /* com1:0x8F839 */
                bu->ranged += 3; bu->Gold_Ranged += 3;    /* same site, via com1:0x8F83E */
            } else {
                bu->ranged_type = RAT_MAGIC_TYPE_34;  /* com1:0x8F840 */
                if (bu->ranged < 3)                   /* com1:0x8F845 */
                    bu->ranged = 3;                   /* com1:0x8F84C */
            }
        }
    }

    /* --- 0x08000000 "Orihalcon" -- the Giant Strength slot ------------- com1:0x8F853 */
    if (ench & UE_ORIHALCON) {
        bu->resist += 1;         bu->Gold_Resist += 1;    /* com1:0x8F85E, 0x8F862 */
        if (bu->ranged_type >= RAT_MAGIC_FIRST && bu->ranged_type < RAT_THROWN) { /* com1:0x8F866, com1:0x8F86D */
            bu->ranged += 2;     bu->Gold_Ranged += 2;    /* com1:0x8F874, 0x8F879 */
        }
    }
    goto relocated_tail;                              /* com1:0x8F87E, jmp -> 0x8F15C */

/* ---------------------------------------------------------------------------------------------
 * CoM 1 relocated tail, 0x8F15C-0x8F233. Same shape as CP 1.60's except for the unit-type
 * ceiling on the Holy Arms grant and the two exclusions CoM 1 drops.
 * ------------------------------------------------------------------------------------------- */
relocated_tail:
    /* unsigned: com1:0x8F172 is `73 1E` (jae), unlike the signed `jl` at com1:0x8F827 */
    if ((uint8_t)_UNITS[bu->unit_idx].type < COM1_UNITTYPE_NORMAL_CEILING) { /* com1:0x8F16C, com1:0x8F170 */
        if (players[bu->controller_idx].holy_arms > 0)/* com1:0x8F183 */
            bu->enchantments |= UE_HOLY_WEAPON;       /* com1:0x8F18D */
    }
    /* no `Abilities & 1` or `mut & 0x20` exclusion; CP 1.60 has both */

    if (ench & UE_HOLY_WEAPON) {                      /* com1:0x8F192 */
        bu->melee_tohit += 1;                         /* com1:0x8F1A2 */
        if (bu->ranged_type == RAT_THROWN             /* com1:0x8F1AE */
            || RAT_CLASS(bu->ranged_type) <= RAT_CLASS_MISSILE) /* com1:0x8F1C0 */
            bu->ranged_tohit += 1;                    /* com1:0x8F1C8 */
        if (bu->Weapon_Plus1 == 0)                    /* com1:0x8F1CC */
            bu->Weapon_Plus1 = 1;                     /* com1:0x8F1D3 */
    }

    if ((bu->Abilities & UA_FANTASTIC) || bu->race >= RACE_FIRST_FANTASTIC) { /* com1:0x8F1DB, com1:0x8F1E6 */
        if (bu->Weapon_Plus1 == 0)                    /* com1:0x8F1F0 */
            bu->Weapon_Plus1 = 1;                     /* com1:0x8F1FA */
    }

    /* to-hit normalisation, same unguarded `-1` entry as CP 1.60 */
    {
        int8_t common = bu->melee_tohit;              /* com1:0x8F1FF */
        if (bu->ranged_type != RAT_NONE) {            /* com1:0x8F203, je com1:0x8F208 -> 0x8F21C */
            if (common > bu->ranged_tohit)            /* com1:0x8F20A */
                common = bu->ranged_tohit;            /* com1:0x8F210 */
            if (common <= 0)                          /* com1:0x8F214, jle com1:0x8F216 -> 0x8F224 */
                goto no_shift;
            bu->ranged_tohit -= common;               /* com1:0x8F218 */
        }
        bu->melee_tohit -= common;                    /* com1:0x8F21C */
        bu->tohit       += common;                    /* com1:0x8F220 */
    no_shift:
        if (bu->ranged_type == RAT_NONE)              /* com1:0x8F224 */
            bu->ranged_tohit = 0;                     /* com1:0x8F22B */
    }
    return;                                           /* retf com1:0x8F232 */
#endif
}


/* ===========================================================================================
 * BU_Apply_Hero_Items(si, bu)                                                        [R6.1e]
 *
 * Applies the three equipped hero items. The adjacent helpers at 0x8E039 and 0x8E4C4 are real
 * routines outside this item's assigned extent. The returned item-enchantment dword is in
 * DX:AX and is discarded by the constructor.
 * =========================================================================================== */
uint32_t __far BU_Apply_Hero_Items(int16_t si, struct s_BATTLE_UNIT __far *bu)
{
    int16_t owner, hero_slot, item, slot;

    bu->item_enchantments = 0;                    /* 131:0x8DBDB/0x8DBE1  160:=  com1:= */
    bu->melee_attack_attributes = 0;              /* 131:0x8DBEA  160:=  com1:= */
    bu->ranged_attack_attributes = 0;             /* 131:0x8DBF3  160:=  com1:= */
    owner = (int8_t)_UNITS[si].owner_idx;         /* 131:0x8DC06..0x8DC0B  160:=  com1:= */
    hero_slot = (int8_t)_UNITS[si].Hero_Slot;     /* 131:0x8DC1B..0x8DC20  160:=  com1:= */
    if (hero_slot == HERO_SLOT_NONE)              /* 131:0x8DC23/0x8DC27 ->0x8DC30  160:=
                                                     com1:0x8DC23/0x8DC27 ->0x8DC30 */
        return 0UL;                               /* 131:0x8DC29..0x8DC2D ->0x8E033  160:=  com1:= */

    for (slot = 0; slot < 3; slot++) {            /* 131:0x8DC3A..0x8DC3F; 0x8E00E ->0x8E013  160:=  com1:= */
        item = players[owner].Heroes[hero_slot].Items[slot]; /* 131:0x8DC3F..0x8DC7D  160:=  com1:= */
        if (item == ITEM_SLOT_EMPTY)              /* 131:0x8DC59/0x8DC5E ->0x8DC63  160:=
                                                     com1:0x8DC59/0x8DC5E ->0x8DC63 */
            continue;                             /* 131:0x8DC60 ->0x8E00A  160:=  com1:= */
        BU_Apply_Item_Powers(item, bu);           /* call 131:0x8DC8A ->0x8E039  160:=
                                                     com1:0x8DC8A ->0x8E039 */

        if (_ITEMS[item].type == it_Shield)       /* 131:0x8DC9D/0x8DCA2 ->0x8DCB5  160:=
                                                     com1:0x8DC9D/0x8DCA2 ->0x8DCB5 */
            bu->Abilities |= UA_LARGESHIELD;      /* 131:0x8DCB1  160:=  com1:= */
        if ((uint8_t)bu->mana_max > 0)            /* 131:0x8DCB8/0x8DCBD ->0x8DCD7  160:=
                                                     com1:0x8DCB8/0x8DCBD ->0x8DCD7 */
            bu->mana_max += _ITEMS[item].spell_skill; /* 131:0x8DCD3  160:=  com1:= */
        bu->defense += _ITEMS[item].defense;      /* 131:0x8DCEB  160:=  com1:= */

#if BUILD == MOM131
        bu->Gold_Defense += _ITEMS[item].defense;    /* 131:0x8DD03 */
        bu->movement_points += _ITEMS[item].moves2;  /* 131:0x8DD1B */
        bu->resist += _ITEMS[item].resistance;       /* 131:0x8DD33 */
        bu->Gold_Resist += _ITEMS[item].resistance;  /* 131:0x8DD4B */
#else
        {   uint8_t move_bits = 0;                    /* 160:0x8DD00  com1:0x8DD00 */
            uint8_t resistance;
            uint16_t powers_hi;
            bu->Gold_Defense += _ITEMS[item].defense; /* 160:0x8DCEF  com1:0x8DCEF */
            if (_ITEMS[item].Powers & IP_MERGING)     /* 160:0x8DD02; je 0x8DD08 ->0x8DD0D   com1:0x8DD02,0x8DD08,0x8DD0D */
                move_bits |= MV_MERGING;              /* 160:0x8DD0A   com1:0x8DD0A */
            resistance = _ITEMS[item].resistance;     /* 160:0x8DD0D   com1:0x8DD0D */
#if BUILD == COM1
            if (_ITEMS[item].Powers & IP_COM1_TELEPORTATION)
                                                    /* com1:0x8DD11; je 0x8DD17 ->0x8DD1C */
                move_bits |= MV_TELEPORT;             /* com1:0x8DD19 */
#else
            /* 160:0x8DD11 `26 F7 47 2E 00 20`; 0x8DD17 `EB 03` makes 0x8DD19 dead. */
#endif
            powers_hi = IP_HIGH_WORD(_ITEMS[item].Powers); /* push 160:0x8DD20   com1:0x8DD20 */
#if BUILD == CP160
            bu->movement_points += _ITEMS[item].moves2; /* 160:0x8DD27 */
#else
            /* com1:0x8DD27..0x8DD2B is four NOP bytes. */
#endif
            *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) |= move_bits; /* 160:0x8DD2B   com1:0x8DD2B */
            bu->resist += resistance;                    /* 160:0x8DD2F   com1:0x8DD2F */
            bu->Gold_Resist += resistance;               /* 160:0x8DD33   com1:0x8DD33 */
#if BUILD == COM1
            if (powers_hi & IP_HIGH_WORD(IP_COM1_INNER_FIRE)) {
                                                        /* com1:0x8DD38; je 0x8DD3C ->0x8DD49 */
                *((uint8_t far *)bu + BU_OFF_ATTRIBS_1_LO) |=
                    USA_IMMUNITY_FIRE | USA_IMMUNITY_COLD; /* raw 0x11; com1:0x8DD3E */
                bu->Attribs_2 |= USA2_IMMOLATION;       /* emitted as unaligned word OR 0x0800;
                                                           Attribs_2 |= 0x08; com1:0x8DD43 */
            }
            if (powers_hi & IP_HIGH_WORD(IP_COM1_DIVINE_PROTECTION)) {
                                                        /* com1:0x8DD49; je 0x8DD4D ->0x8DD59 */
                *((uint8_t far *)bu + BU_OFF_ATTRIBS_1_LO) |= USA_IMMUNITY_DEATH; /* com1:0x8DD4F */
                bu->Attribs_1 |= USA_LUCKY;             /* emitted as unaligned word OR 0x0004;
                                                           com1:0x8DD54 */
            }
#else
            /* 160:0x8DD38 `F7 C1 00 08; EB 0B` and 0x8DD49 `F7 C1 00 01; EB 0A`:
               both candidate write blocks are unreachable. */
#endif
        }
#endif

        if (_ITEMS[item].type <= it_Axe || _ITEMS[item].type == it_Misc) {
            /* 131:0x8DD61/0x8DD75 ->0x8DD7A; 0x8DD77 ->0x8DE5A.
               160:0x8DD7A/0x8DD82 ->0x8DD87; 0x8DD84 ->0x8DE5A.
               com1:0x8DD7A/0x8DD82 ->0x8DD87; 0x8DD84 ->0x8DE5A. */
            bu->melee += _ITEMS[item].attack;           /* 131:0x8DD8E  160:=  com1:= */
            bu->Gold_Melee += _ITEMS[item].attack;      /* 131:0x8DDA5  160:=  com1:= */
            bu->melee_tohit += _ITEMS[item].tohit;      /* 131:0x8DDBD  160:=  com1:= */
            if (_ITEMS[item].Powers & IP_FLAMING) {
                /* 131:0x8DDCE/0x8DDDE `jl` dead; live 0x8DDE0 `jg` ->0x8DDE6  160:=;
                   131:0x8DDE4 ->0x8DE04  160:=;
                   com1:0x8DDCE/0x8DDDE ->0x8DE04; 0x8DDE0 ->0x8DDE6; 0x8DDE4 ->0x8DE04. */
                bu->melee += 3;                         /* 131:0x8DDE9/0x8DDF1  160:=
                                                           com1:0x8DDE9/0x8DDF1 */
                bu->Gold_Melee += 3;                    /* 131:0x8DE00  160:=  com1:= */
            }
#if BUILD == MOM131 || BUILD == CP160
            if (_ITEMS[item].Powers & IP_GIANT_STRENGTH) {
                /* 131:0x8DE21 `jl` dead; live 0x8DE23 `jg` ->0x8DE29; 0x8DE27 ->0x8DE47.  160:= */
                bu->melee++;                            /* 131:0x8DE34  160:= */
                bu->Gold_Melee++;                       /* 131:0x8DE43  160:= */
            }
#else
            /* com1:0x8DE04..0x8DE47 is 67 NOP bytes. R6.1g confirms that the adjacent
               item-power helper also does not test Inner Fire's raw 0x08000000 bit. */
#endif
            BU_Apply_Item_Attack_Specials(&bu->melee_attack_attributes, item);
                                                        /* call 131:0x8DE54 ->0x8E4C4  160:=
                                                           com1:0x8DE54 ->0x8E4C4 */
        }

        {   int16_t group = (int8_t)bu->ranged_type / 10;
            int eligible = 0;
#if BUILD == COM1
            if (_ITEMS[item].type == it_Bow && group <= RAT_CLASS_MAGIC)
                eligible = 1;                          /* com1:0x8DE6C; 0x8DE7C cmp 3; 0x8DE7F jg ->0x8DE84 */
#else
            if (_ITEMS[item].type == it_Bow && group == RAT_CLASS_MISSILE)
                eligible = 1;                          /* 131:0x8DE6C; 0x8DE7C cmp 2; 0x8DE7F jne ->0x8DE84  160:= */
#endif
            else if (_ITEMS[item].type == it_Staff && group == RAT_CLASS_MAGIC)
                eligible = 1;                          /* 131:0x8DE96 ->0x8DEAB; 0x8DEA9 ->0x8DF07  160:=  com1:= */
            else if (_ITEMS[item].type == it_Wand && group == RAT_CLASS_MAGIC)
                eligible = 1;                          /* 131:0x8DEBD ->0x8DED2; 0x8DED0 ->0x8DF07  160:=  com1:= */
            else if (_ITEMS[item].type == it_Axe && bu->ranged_type == RAT_THROWN)
                eligible = 1;                          /* 131:0x8DEE4 ->0x8DEF0; 0x8DEEE ->0x8DF07  160:=  com1:= */
            else if (_ITEMS[item].type == it_Misc)
                eligible = 1;                          /* 131:0x8DF02 ->0x8DF07; reject 0x8DF04 ->0x8E00A  160:=  com1:= */
            if (eligible) {
                bu->ranged += _ITEMS[item].attack;      /* 131:0x8DF1B  160:=  com1:= */
                bu->Gold_Ranged += _ITEMS[item].attack; /* 131:0x8DF33  160:=  com1:= */
                bu->ranged_tohit += _ITEMS[item].tohit; /* 131:0x8DF4B  160:=  com1:= */
                if (_ITEMS[item].Powers & IP_FLAMING) {
                    /* 131:0x8DF6C `jl` dead; live 0x8DF6E `jg` ->0x8DF74  160:=;
                       131:0x8DF72 ->0x8DF94  160:=;
                       com1:0x8DF6C ->0x8DF94; 0x8DF6E ->0x8DF74; 0x8DF72 ->0x8DF94. */
                    bu->ranged += 3;                    /* 131:0x8DF77/0x8DF80  160:=
                                                           com1:0x8DF77/0x8DF80 */
                    bu->Gold_Ranged += 3;               /* 131:0x8DF90  160:=  com1:= */
                }
#if BUILD == MOM131 || BUILD == CP160
                if ((_ITEMS[item].Powers & IP_GIANT_STRENGTH)
                    && _ITEMS[item].type == it_Axe && bu->ranged_type == RAT_THROWN) {
                    /* 131:0x8DFB1 `jl` dead; live 0x8DFB3 `jg` ->0x8DFB9; 0x8DFB7 ->0x8DFF7;  160:=
                       131:0x8DFCB/0x8DFD5 reject to 0x8DFF7.  160:= */
                    bu->ranged++;                       /* 131:0x8DFE3  160:= */
                    bu->Gold_Ranged++;                  /* 131:0x8DFF3  160:= */
                }
#else
                /* com1:0x8DF94..0x8DFF7 is 99 NOP bytes. */
#endif
                BU_Apply_Item_Attack_Specials(&bu->ranged_attack_attributes, item);
                                                        /* call 131:0x8E004 ->0x8E4C4  160:=
                                                           com1:0x8E004 ->0x8E4C4 */
            }
        }
    }
    return bu->item_enchantments;                       /* 131:0x8E013..0x8E030  160:=  com1:= */
}                                                       /* retf 131:0x8E038  160:=  com1:= */

/* ===========================================================================================
 * BU_Apply_Item_Powers(item, bu)                                                  [R6.1g]
 *
 * Converts twenty item-power bits into battle-unit item enchantments. MoM 1.31 and CP 1.60
 * are byte-identical. CoM 1 repurposes three inputs: Path Finding becomes Land Link, Magic
 * Immunity writes a movement flag, and Righteousness/Shadow conditionally grants Thrown.
 * =========================================================================================== */
void __far BU_Apply_Item_Powers(int16_t item, struct s_BATTLE_UNIT __far *bu)
{
    uint32_t acc = 0UL;                       /* 131:0x8E042/0x8E047  160:=  com1:= */

    if (_ITEMS[item].Powers & IP_CLOAK_OF_FEAR)      /* 131:0x8E064  160:=  com1:0x8E061 */
        acc |= UE_CLOAK_OF_FEAR;                      /* 131:0x8E077  160:=  com1:0x8E06B */
    if (_ITEMS[item].Powers & IP_WRAITH_FORM)         /* 131:0x8E098  160:=  com1:0x8E082 */
        acc |= UE_WRAITH_FORM;                        /* 131:0x8E0AE  160:=  com1:0x8E089 */
    if (_ITEMS[item].Powers & IP_REGENERATION)        /* 131:0x8E0CF  160:=  com1:0x8E0A2 */
        acc |= UE_REGENERATION;                       /* 131:0x8E0E5  160:=  com1:0x8E0B8 */

    if (_ITEMS[item].Powers & IP_PATHFINDING) {       /* 131:0x8E106  160:=  com1:0x8E0D9 */
#if BUILD == COM1
        *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) |= MV_LAND_LINK;
                                                      /* raw 0x60; com1:0x8E0ED */
        acc |= UE_LAND_LINK;                          /* com1:0x8E0F2 */
        /* com1:0x8E0F7..0x8E0FC: six NOP padding bytes. */
#else
        acc |= UE_PATH_FINDING;                       /* 131:0x8E11D  160:= */
#endif
    }

    if (_ITEMS[item].Powers & IP_WATER_WALKING)       /* 131:0x8E13F  160:=  com1:0x8E112 */
        acc |= UE_WATER_WALKING;                      /* 131:0x8E156  160:=  com1:0x8E129 */
    if (_ITEMS[item].Powers & IP_RESIST_ELEMENTS)     /* 131:0x8E178  160:=  com1:0x8E14B */
        acc |= UE_RESIST_ELEMENTS;                    /* 131:0x8E18F  160:=  com1:0x8E162 */
    if (_ITEMS[item].Powers & IP_ELEMENTAL_ARMOR)     /* 131:0x8E1B1  160:=  com1:0x8E184 */
        acc |= UE_ELEMENTAL_ARMOR;                    /* 131:0x8E1C8  160:=  com1:0x8E19B */
    if (_ITEMS[item].Powers & IP_ENDURANCE)           /* 131:0x8E1EA  160:=  com1:0x8E1BD */
        acc |= UE_ENDURANCE;                          /* 131:0x8E201  160:=  com1:0x8E1D4 */
    if (_ITEMS[item].Powers & IP_INVISIBILITY)        /* 131:0x8E223  160:=  com1:0x8E1F6 */
        acc |= UE_INVISIBILITY;                       /* 131:0x8E23A  160:=  com1:0x8E20D */
    if (_ITEMS[item].Powers & IP_FLIGHT)              /* 131:0x8E25C  160:=  com1:0x8E22F */
        acc |= UE_FLIGHT;                             /* 131:0x8E272  160:=  com1:0x8E245 */
    if (_ITEMS[item].Powers & IP_RESIST_MAGIC)        /* 131:0x8E293  160:=  com1:0x8E266 */
        acc |= UE_RESIST_MAGIC;                       /* 131:0x8E2A9  160:=  com1:0x8E27C */
    if (_ITEMS[item].Powers & IP_GUARDIAN_WIND)       /* 131:0x8E2CA  160:=  com1:0x8E29D */
        acc |= UE_GUARDIAN_WIND;                      /* 131:0x8E2E0  160:=  com1:0x8E2B3 */

    if (_ITEMS[item].Powers & IP_MAGIC_IMMUNITY) {    /* 131:0x8E301  160:=  com1:0x8E2D4 */
#if BUILD == COM1
        *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_HI) |= (uint8_t)(MV_UNKNOWN_0200 >> 8);
                                                      /* raw 0x02; com1:0x8E2E7 */
        /* com1:0x8E2EC..0x8E2F5: ten NOP padding bytes. */
#else
        acc |= UE_MAGIC_IMMUNITY;                     /* 131:0x8E317  160:= */
#endif
    }

    if (_ITEMS[item].Powers & IP_TRUE_SIGHT)          /* 131:0x8E338  160:=  com1:0x8E30B */
        acc |= UE_TRUE_SIGHT;                         /* 131:0x8E34E  160:=  com1:0x8E321 */
    if (_ITEMS[item].Powers & IP_BLESS)               /* 131:0x8E36F  160:=  com1:0x8E342 */
        acc |= UE_BLESS;                              /* 131:0x8E385  160:=  com1:0x8E358 */
    if (_ITEMS[item].Powers & IP_LION_HEART)          /* 131:0x8E3A6  160:=  com1:0x8E379 */
        acc |= UE_LION_HEART;                         /* 131:0x8E3BC  160:=  com1:0x8E38F */
    if (_ITEMS[item].Powers & IP_PLANAR_TRAVEL)       /* 131:0x8E3DD  160:=  com1:0x8E3B0 */
        acc |= UE_PLANAR_TRAVEL;                      /* 131:0x8E3F3  160:=  com1:0x8E3C6 */

#if BUILD == MOM131 || BUILD == CP160
    if (_ITEMS[item].Powers & IP_RIGHTEOUSNESS)       /* 131:0x8E414  160:= */
        acc |= UE_RIGHTEOUSNESS;                      /* 131:0x8E42A  160:= */
#else
    if (_ITEMS[item].Powers & IP_COM1_SHADOW) {       /* com1:0x8E3E7; je 0x8E431 at 0x8E3EF */
        if (bu->ranged_type == RAT_THROWN             /* com1:0x8E3F4/0x8E3F9 */
            || unit_types[(uint8_t)_UNITS[bu->unit_idx].type].ranged_type == RAT_NONE) {
                                                      /* com1:0x8E41E/0x8E421 */
            bu->ranged_type = RAT_THROWN;             /* raw 0x64; com1:0x8E423 */
            bu->ranged = (int8_t)(bu->melee >> 1);    /* bare signed sar; com1:0x8E42B/0x8E42D */
        }
    }
    /* com1:0x8E431..0x8E44D: 29 NOP padding bytes. */
#endif

    if (_ITEMS[item].Powers & IP_INVULNERABILITY)     /* 131:0x8E44B  160:=  com1:0x8E45F */
        acc |= UE_INVULNERABILITY;                    /* 131:0x8E461  160:=  com1:0x8E467 */

    /* Holy Avenger's raw 0x00200000 input deliberately writes Bless 0x02000000. */
    if (_ITEMS[item].Powers & IP_HOLY_AVENGER)        /* 131:0x8E482  160:=  com1:= */
        acc |= UE_BLESS;                              /* 131:0x8E49B  160:=  com1:= */

    bu->item_enchantments |= acc;                     /* 131:0x8E4A4..0x8E4BC  160:=  com1:= */
}                                                     /* retf 131:0x8E4C3  160:=  com1:= */

/* ===========================================================================================
 * BU_Apply_Item_Attack_Specials(attrs, item)                                        [R6.1h]
 *
 * ORs nine item-power-derived flags into the caller-selected melee (+0x28) or ranged (+0x2A)
 * attack-attribute word. All three builds are byte-identical over [0x8E4C4,0x8E668).
 *
 * The raw 0x01000000 input is Power Drain in MoM and the repurposed Divine Protection slot in
 * CoM 1. Q25 settled that a name-only build difference belongs at the alias, not the
 * statement, so the one shared executable statement remains one source statement, and the
 * `#if BUILD` directives stay an index of real divergence. See README.md, *One source,
 * three builds*.
 * =========================================================================================== */
void __far BU_Apply_Item_Attack_Specials(uint16_t __far *attrs, int16_t item)
{
    uint16_t acc = *attrs;                         /* 131:0x8E4C8..0x8E4CE  160:=  com1:= */

    /* In each low-word block `and ax,0` makes jl/jg dead; jbe skips when the bit is absent.
       The high-word blocks make jl dead, jg the present edge and jbe the absent edge. */
    if (_ITEMS[item].Powers & IP_VAMPIRIC)         /* 131:0x8E4E6; jbe 0x8E4F4 ->0x8E4FD  160:=  com1:= */
        acc |= ATT_LIFE_STEAL;                     /* 131:0x8E4F8  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_LIGHTNING)        /* 131:0x8E512; jbe 0x8E520 ->0x8E529  160:=  com1:= */
        acc |= ATT_ARMOR_PIERCING;                 /* 131:0x8E524  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_DESTRUCTION)      /* 131:0x8E53E; jbe 0x8E54C ->0x8E555  160:=  com1:= */
        acc |= ATT_DESTRUCTION;                    /* 131:0x8E550  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_CHAOS)            /* 131:0x8E56A; jbe 0x8E579 ->0x8E582  160:=  com1:= */
        acc |= ATT_DOOM_DAMAGE;                    /* 131:0x8E57D  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_DEATH)            /* 131:0x8E59A; jg 0x8E5A1 ->0x8E5A7; jbe 0x8E5A5 ->0x8E5AE  160:=  com1:= */
        acc |= ATT_DEATH_TOUCH;                    /* 131:0x8E5A9  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_ATTACK_SPECIAL_POWER_DRAIN_INPUT)
                                                    /* 131:0x8E5C6; jg 0x8E5CD ->0x8E5D3  160:=  com1:=;
                                                       jbe 131:0x8E5D1 ->0x8E5DA  160:=  com1:= */
        acc |= ATT_POWER_DRAIN;                    /* 131:0x8E5D5  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_HOLY_AVENGER)     /* 131:0x8E5F2; jg 0x8E5F9 ->0x8E5FF; jbe 0x8E5FD ->0x8E606  160:=  com1:= */
        acc |= ATT_DISPEL_EVIL;                    /* 131:0x8E601  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_PHANTASMAL)       /* 131:0x8E61E; jg 0x8E625 ->0x8E62B; jbe 0x8E629 ->0x8E632  160:=  com1:= */
        acc |= ATT_ILLUSIONARY;                    /* 131:0x8E62D  160:=  com1:= */
    if (_ITEMS[item].Powers & IP_STONING)          /* 131:0x8E647; jbe 0x8E656 ->0x8E65F  160:=  com1:= */
        acc |= ATT_STONING_TOUCH;                  /* 131:0x8E65A  160:=  com1:= */

    *attrs = acc;                                  /* 131:0x8E65F/0x8E662  160:=  com1:= */
}                                                  /* retf 131:0x8E667  160:=  com1:= */

/* CoM embeds a nine-byte table at 0x8DD5B..0x8DD64: `0A 0D 11 15 1C 24 2C 37 42`.
   Code jumps over it at 0x8DD59, but com1:0x8EC12 reads `2E 8A 85 8B 01`,
   `mov al,cs:[di+0x018B]`; overlay base 0x8DBD0 + 0x018B = 0x8DD5B. */

/* ===========================================================================================
 * BU_HitPoints(si)                                                                  [R6.1e]
 *
 * Returns hits in AX. CP 1.60 and CoM 1 also return the gold-hit contribution in DX; their
 * callers store AL and DL. CoM's two near helpers are represented inline.
 * =========================================================================================== */
#if BUILD == MOM131
int16_t __far BU_HitPoints(int16_t si)
#else
uint32_t __far BU_HitPoints(int16_t si)
#endif
{
    int16_t level, hits, gold_hits = 0;                  /* xor si,si 160:0x8E6E8 */
    int16_t hero_slot, owner, type;
#if BUILD == COM1
    level = (int8_t)_UNITS[si].Level;                    /* call com1:0x8E670 ->0x8E6C1; 0x8E673 */
#else
    level = (int8_t)_UNITS[si].Level;                    /* 131:0x8E67D  160:= */
    if ((_UNITS[si].enchantments & UE_HEROISM) && level < 3)
                                                        /* 131:0x8E6A2/0x8E6A8 ->0x8E6AF  160:= */
        level = 3;                                      /* 131:0x8E6AA  160:= */
#endif
    hits = (int8_t)unit_types[_UNITS[si].type].Hits;     /* 131:0x8E6BC..0x8E6CE; 160:=
                                                           com1:0x8E67C..0x8E68E */
#if BUILD == MOM131
    if (_UNITS[si].enchantments & UE_BLACK_CHANNELS)     /* 131:0x8E6ED ->0x8E6F0 */
        hits++;                                          /* 131:0x8E6EF */
    if (_UNITS[si].enchantments & UE_LION_HEART)         /* 131:0x8E70D ->0x8E712 */
        hits += 3;                                       /* 131:0x8E70F */
#elif BUILD == CP160
    if (_UNITS[si].enchantments & UE_BLACK_CHANNELS) {   /* 160:0x8E6EC ->0x8E6F0 */
        gold_hits++; hits++;                             /* 160:0x8E6EE/0x8E6EF */
    }
    if (_UNITS[si].enchantments & UE_LION_HEART) {      /* 160:0x8E70D ->0x8E717 */
        hits += 3; gold_hits += 3;                       /* 160:0x8E70F/0x8E712 */
    }
#else
    if (_UNITS[si].enchantments & UE_LION_HEART) {      /* com1:0x8E699 ->0x8E6CF */
        uint16_t bonus = 8u / (uint8_t)unit_types[_UNITS[si].type].Figures;
                                                        /* call com1:0x8E69B ->0x8E6A0; div 0x8E6B6 */
        hits += bonus; gold_hits += bonus;               /* com1:0x8E6BB/0x8E6BD */
    }
    /* Near helper com1:0x8E6C1..0x8E6CF computes `_UNITS + (si << 5)` and returns with `ret`. */
#endif
    hero_slot = (int8_t)_UNITS[si].Hero_Slot;
    owner = (int8_t)_UNITS[si].owner_idx;
    type = (uint8_t)_UNITS[si].type;
#if BUILD == COM1
    if (hero_slot > HERO_SLOT_NONE) {                    /* com1:0x8E6DC ->0x8E759 */
        hits += level;                                   /* com1:0x8E6DE */
        if (gold_hits == 0) {                            /* com1:0x8E6EA ->0x8E726 */
            uint16_t powers_hi = 0;
            int16_t item_slot;
            for (item_slot = 0; item_slot < 3; item_slot++) {
                int16_t equipped = players[owner].Heroes[hero_slot].Items[item_slot];
                if (equipped > ITEM_SLOT_EMPTY)          /* com1:0x8E70B ->0x8E714 */
                    powers_hi |= IP_HIGH_WORD(_ITEMS[equipped].Powers); /* com1:0x8E710 */
                                                        /* loop com1:0x8E71A ->0x8E703 */
            }
            if (powers_hi & IP_HIGH_WORD(IP_LION_HEART)) {
                                                        /* com1:0x8E721 ->0x8E726 */
                uint16_t bonus = 8u / (uint8_t)unit_types[_UNITS[si].type].Figures;
                                                        /* call com1:0x8E723 ->0x8E6A0 */
                hits += bonus; gold_hits += bonus;
            }
        }
        if (_HERO_DATA[owner][type].abilities & HA_CONSTITUTION)
                                                        /* com1:0x8E73C ->0x8E742 */
            hits += level + 1;                           /* com1:0x8E73E/0x8E741 */
        if (_HERO_DATA[owner][type].abilities & HA_SUPER_CONSTITUTION)
                                                        /* com1:0x8E745 ->0x8E757 */
            hits += ((level + 1) * 3) / 2;               /* CWD/SUB/SAR com1:0x8E747..0x8E755 */
                                                        /* com1:0x8E757 ->0x8E767 */
    } else {
        if (level > 2) hits++;                           /* com1:0x8E75D ->0x8E760 */
        if (level > 4) hits++;                           /* com1:0x8E764 ->0x8E767 */
    }
#else
    if (hero_slot > HERO_SLOT_NONE) {                    /* 131:0x8E724 ->0x8E729; else 0x8E726 ->0x8E7EA  160:= */
        if (level > 0) hits++;                           /* 131:0x8E72D ->0x8E730  160:= */
#if BUILD == CP160
        if (gold_hits <= 1) {                            /* 160:0x8E73A ->0x8E779 */
            uint16_t powers_hi = 0;
            int16_t item_slot;
            for (item_slot = 0; item_slot < 3; item_slot++) {
                int16_t equipped = players[owner].Heroes[hero_slot].Items[item_slot];
                if (equipped > ITEM_SLOT_EMPTY)          /* 160:0x8E75B ->0x8E764 */
                    powers_hi |= IP_HIGH_WORD(_ITEMS[equipped].Powers); /* 160:0x8E760 */
                                                        /* loop 160:0x8E76A ->0x8E753 */
            }
            if (powers_hi & IP_HIGH_WORD(IP_LION_HEART)) {
                                                        /* 160:0x8E771 ->0x8E779 */
                gold_hits += 3; hits += 3;               /* 160:0x8E773/0x8E776 */
            }
        }
#endif
        if (_HERO_DATA[owner][type].abilities & HA_CONSTITUTION)
                                                        /* 131:0x8E779 ->0x8E781; 160:0x8E78E ->0x8E7C7 */
            hits += level + 1;
        if (_HERO_DATA[owner][type].abilities & HA_SUPER_CONSTITUTION)
                                                        /* 131:0x8E7CA ->0x8E7DC  160:= */
            hits += ((level + 1) * 3) / 2;               /* signed /2 131:0x8E7CC..0x8E7DA  160:= */
        if (level > 1) hits++;                           /* 131:0x8E7E0 ->0x8E7E3  160:= */
        if (level > 3) hits++;                           /* 131:0x8E7E7 ->0x8E7EA  160:= */
    }
    if (level > 2) hits++;                               /* 131:0x8E7EE ->0x8E7F1  160:= */
    if (level > 4) hits++;                               /* 131:0x8E7F5 ->0x8E7F8  160:= */
    if (level > 5) hits++;                               /* 131:0x8E7FC ->0x8E7FF  160:= */
    if (level > 6) hits++;                               /* 131:0x8E803 ->0x8E806  160:= */
    if (level > 7) hits++;                               /* 131:0x8E80A ->0x8E80D  160:= */
#endif
    if (players[owner].Globals[OE_CHARM_OF_LIFE] > 0) {  /* 131:0x8E82B ->0x8E846; 160:=
                                                           com1:0x8E785 ->0x8E7A0 */
        int16_t bonus = hits / 4;                        /* signed idiv 131:0x8E82D..0x8E835;  160:=
                                                           com1:0x8E787..0x8E78F */
#if BUILD == MOM131
        if (bonus < 1) bonus = 1;                        /* 131:0x8E83C ->0x8E843; mov 0x8E83E */
        hits += bonus;                                   /* 131:0x8E843 */
#else
        if (bonus < 1) bonus++;                          /* 160:0x8E83B ->0x8E840; inc 0x8E83D;
                                                           com1:0x8E795 ->0x8E79A; inc 0x8E797 */
        gold_hits += bonus;                              /* 160:0x8E840  com1:0x8E79A */
        hits += bonus;                                   /* 160:0x8E843  com1:0x8E79D */
#endif
    }
#if BUILD == MOM131
    return hits;                                         /* AX=DI 131:0x8E846; retf 0x8E84F */
#else
    return ((uint32_t)(uint16_t)gold_hits << 16) | (uint16_t)hits;
                                                        /* AX=DI/DX=SI: 160:0x8E846..0x8E848;
                                                           com1:0x8E7A0..0x8E7A2 */
#endif
}

/* CP 1.60's 0x8E794 `EB 31` jumps to live `A9 00 20` at 0x8E7C7. The byte-identical
   1.31 lookup residue at 0x8E796..0x8E7C7 is unreachable and no longer instruction-aligned. */

/* ===========================================================================================
 * BU_Recompute_Hit_Points(bu)                                                   [R6.1g]
 *
 * Recomputes live hit points from persistent, runtime and item enchantments. Unlike the
 * constructor helper above, this routine writes Gold_Hits directly and returns only hits.
 * =========================================================================================== */
int16_t __far BU_Recompute_Hit_Points(struct s_BATTLE_UNIT __far *bu)
{
    int16_t si = bu->unit_idx;                    /* 131:0x8E858..0x8E85F  160:=  com1:= */
    int16_t level = (int8_t)_UNITS[si].Level;     /* 131:0x8E86F..0x8E874  160:=  com1:= */
    int16_t hits, charm;
    uint32_t ench = _UNITS[si].enchantments       /* 131:0x8E884/0x8E888  160:=  com1:= */
                  | bu->enchantments              /* 131:0x8E88F/0x8E893  160:=  com1:= */
                  | bu->item_enchantments;        /* 131:0x8E89A/0x8E89E  160:=  com1:= */

    if ((ench & UE_HEROISM) && level < 3)         /* 131:0x8E8AE/0x8E8B6/0x8E8BC  160:=  com1:= */
        level = 3;                                /* 131:0x8E8BE  160:=  com1:= */

#if BUILD == MOM131
    /* Controller is sign-extended by the bare 0x98 (`cbw`) at 0x8E8CA. */
    if (players[(int8_t)bu->controller_idx].Globals[OE_CRUSADE] > 0
        && !(unit_types[(uint8_t)_UNITS[si].type].Abilities & UA_FANTASTIC))
                                                  /* 131:0x8E8C3,0x8E8D7..0x8E8F9 */
        level++;                                 /* 131:0x8E8FB */
#else
    /* 160/com1:0x8E8C3..0x8E8FD: 59 NOP bytes replacing the Crusade block. */
#endif

    hits = (int8_t)unit_types[(uint8_t)_UNITS[si].type].Hits;
                                                  /* 131:0x8E8FE..0x8E91D  160:=  com1:= */

#if BUILD == MOM131
    if (ench & UE_BLACK_CHANNELS) {               /* 131:0x8E91F/0x8E92D */
        hits++;                                   /* 131:0x8E92F */
        bu->Gold_Hits++;                          /* 131:0x8E930..0x8E93F */
    }
#elif BUILD == CP160
    if (ench & UE_BLACK_CHANNELS)                 /* 160:0x8E91F/0x8E92D */
        hits++;                                   /* 160:0x8E92F */
    /* 160:0x8E930 jumps over unreachable 1.31 residue at 0x8E932..0x8E93F. */
#else
    /* com1:0x8E91F..0x8E92F: 17 NOP bytes; no Black Channels hit bonus. */
#endif

#if BUILD == MOM131
    if (ench & UE_LION_HEART) {                   /* 131:0x8E940/0x8E94E */
        hits += 3;                                /* 131:0x8E950 */
        bu->Gold_Hits += 3;                       /* 131:0x8E953..0x8E962 */
    }
#elif BUILD == CP160
    if (ench & UE_LION_HEART) {                   /* 160:0x8E940/0x8E94E */
        hits += 3;                                /* 160:0x8E950 */
        if (bu->enchantments & UE_LION_HEART)     /* 160:0x8E956/0x8E95C */
            bu->Gold_Hits += 3;                   /* 160:0x8E95E */
    }
#else
    if (ench & UE_LION_HEART) {                   /* com1:0x8E930/0x8E93E */
        uint8_t share = (uint8_t)(8u / (uint8_t)bu->Max_Figures);
                                                  /* unsigned div; com1:0x8E943..0x8E94A */
        hits += share;                            /* com1:0x8E94C */
        if (bu->enchantments & UE_LION_HEART)     /* com1:0x8E956/0x8E95C */
            bu->Gold_Hits += share;               /* com1:0x8E95E */
    }
#endif

    if ((int8_t)_UNITS[si].Hero_Slot <= HERO_SLOT_NONE)
        goto shared_hit_thresholds;               /* 131:0x8E970/0x8E975/0x8E977  160:=  com1:= */

    if (level > 0)                                /* 131:0x8E97A/0x8E97E  160:=  com1:= */
        hits++;                                   /* 131:0x8E980  160:=  com1:= */

    if (_HERO_DATA[(int8_t)_UNITS[si].owner_idx][(uint8_t)_UNITS[si].type].abilities
        & HA_CONSTITUTION)                        /* 131:0x8E981..0x8E9CA  160:=  com1:= */
        hits += level + 1;                        /* 131:0x8E9CC..0x8E9D0  160:=  com1:= */

    if (_HERO_DATA[(int8_t)_UNITS[si].owner_idx][(uint8_t)_UNITS[si].type].abilities
        & HA_SUPER_CONSTITUTION)                  /* 131:0x8E9D2..0x8EA1B  160:=  com1:= */
        hits += ((level + 1) * 3) / 2;            /* signed cwd/sub/sar; 131:0x8EA1D..0x8EA2B */

    if (level > 1) hits++;                        /* 131:0x8EA2D/0x8EA31/0x8EA33  160:=  com1:= */
    if (level > 3) hits++;                        /* 131:0x8EA34/0x8EA38/0x8EA3A  160:=  com1:= */

shared_hit_thresholds:
    if (level > 2) hits++;                        /* 131:0x8EA3B/0x8EA3F  160:=  com1:= */
    if (level > 4) hits++;                        /* 131:0x8EA42/0x8EA46  160:=  com1:= */
    if (level > 5) hits++;                        /* 131:0x8EA49/0x8EA4D  160:=  com1:= */
    if (level > 6) hits++;                        /* 131:0x8EA50/0x8EA54  160:=  com1:= */
    if (level > 7) hits++;                        /* 131:0x8EA57/0x8EA5B  160:=  com1:= */

    if (players[(int8_t)_UNITS[si].owner_idx].Globals[OE_CHARM_OF_LIFE] > 0) {
                                                  /* 131:0x8EA5E..0x8EA7C  160:=  com1:= */
        charm = hits / 4;                         /* signed idiv; 131:0x8EA7E..0x8EA86 */
        if (charm < 1)                            /* 131:0x8EA89/0x8EA8D  160:=  com1:= */
            charm = 1;                            /* 131:0x8EA8F  160:=  com1:= */
        hits += charm;                            /* 131:0x8EA94  160:=  com1:= */
    }

    hits += (int8_t)bu->Extra_Hits;               /* 131:0x8EA97..0x8EA9F  160:=  com1:= */
    bu->Gold_Hits += (uint8_t)bu->Extra_Hits;      /* 131:0x8EAA1..0x8EAAE  160:=  com1:= */
    return hits;                                  /* 131:0x8EAAF/0x8EAB1  160:=  com1:= */
}                                                 /* retf 131:0x8EAB8  160:=  com1:= */

/* ===========================================================================================
 * Unit_Moves2(unit_idx)                                                               [R6.5c]
 *
 * Overland maximum movement in half-points. Exported as 03C8:0043 and byte-identical in MoM
 * 1.31 and CP 1.60. CoM 1 retains the body at the same file address but replaces the constructor
 * call with Battle_Unit_Moves2; its 0x98669 unconditional jump makes the retained owner/balance
 * block and both later movement-scaling arms unreachable. Address anchors above preserve the
 * body reads at DS:0x9F50, DS:0xA350 and DS:0xBD9C.
 * =========================================================================================== */

int16_t __far Unit_Moves2(int16_t unit_idx)
{
    int16_t item_moves2 = 0;                      /* 131:0x9849C  160:=  com1:= */
    int16_t item_movement_bit = 0;                /* 131:0x984A1  160:=  com1:= */
    uint32_t raw_effect_union = 0;                /* 131:0x984A6/0x984AB  160:=  com1:= */
    int16_t moves2;
    int16_t item_slot;

    if ((int8_t)_UNITS[unit_idx].Hero_Slot > HERO_SLOT_NONE) {
                                                  /* 131:0x984BD..0x984C7  160:=  com1:= */
        int16_t owner = (int8_t)_UNITS[unit_idx].owner_idx;
        int16_t hero_slot = (int8_t)_UNITS[unit_idx].Hero_Slot;

        /* The executable forms DS:0x9F50 + owner*0x04C8 + hero_slot*0x001C. */
        for (item_slot = 0; item_slot < 3; item_slot++) {
            int16_t item = players[owner].Heroes[hero_slot].Items[item_slot];
                                                  /* 131:0x98505..0x98513  160:=  com1:= */
            if (item > ITEM_SLOT_EMPTY) {
                if (_ITEMS[item].Powers & IP_MOVEMENT_PLUS_TWO_INPUT)
                                                  /* 131:0x9851C,0x9853A,0x9853C,0x98540..0x98541  160:=  com1:= */
                    item_movement_bit = 1;        /* 131:0x98542  160:=  com1:= */
                raw_effect_union |= _ITEMS[item].Powers;
                                                  /* 131:0x98547..0x98570  160:=  com1:= */
                item_moves2 += (int8_t)_ITEMS[item].moves2;
                                                  /* 131:0x98571..0x9858C  160:=  com1:= */
            }
        }
    }

    moves2 = (int8_t)unit_types[(uint8_t)_UNITS[unit_idx].type].Move_Halves;
                                                  /* 131:0x98598..0x985B8  160:=  com1:= */
    raw_effect_union |= _UNITS[unit_idx].enchantments;
                                                  /* 131:0x985B9..0x985D9  160:=  com1:= */

    if (moves2 < 6 && (raw_effect_union & UE_FLIGHT))
        moves2 = 6;                              /* 131:0x985DA,0x985ED..0x985F1  160:=  com1:= */

    if ((_UNITS[unit_idx].mutations & UM_CHAOS_CHANNELS_WINGS) && moves2 < 4)
        moves2 = 4;                              /* 131:0x985F2,0x98604,0x98609..0x9860D  160:=  com1:= */

    if ((raw_effect_union & UE_ENDURANCE) || item_movement_bit == 1)
        moves2 += 2;                             /* 131:0x9860E,0x9861F,0x98623,0x98629..0x9862D  160:=  com1:= */

    moves2 += item_moves2;                       /* 131:0x9862E  160:=  com1:= */

    if ((int8_t)unit_types[(uint8_t)_UNITS[unit_idx].type].Transport > 0) {
                                                  /* 131:0x98631,0x98650..0x98651  160:=  com1:= */
        int16_t wind_mastery_balance = 0;         /* 131:0x98652  160:=  com1:= */
        int16_t player_idx;

        for (player_idx = 0; player_idx < num_players; player_idx++) {
                                                  /* DS:0xA350 + player_idx*0x04C8; count DS:0xBD9C */
#if BUILD == COM1
            /* CoM still reads and compares the signed byte, then 0x98669: EB 1E skips the
               retained owner comparison and balance writes on every iteration. */
            (void)(players[player_idx].Globals[OE_WIND_MASTERY] > 0);
                                                  /* com1:0x9865B..0x98668 */
            goto wind_mastery_next_player;       /* com1:0x98669 EB1E */
#else
            if (players[player_idx].Globals[OE_WIND_MASTERY] <= 0)
                goto wind_mastery_next_player;   /* 131:0x98669 7E1E  160:= */
#endif

            /* Retained in CoM but unreachable there because of the edge above. */
            if ((int8_t)_UNITS[unit_idx].owner_idx == player_idx) { /* 131:0x9867F  160:=  com1:= */
                wind_mastery_balance++;          /* 131:0x98681  160:=  com1:= */
                goto wind_mastery_next_player;   /* 131:0x98684 EB03  160:=  com1:= */
            }
            wind_mastery_balance--;              /* 131:0x98686  160:=  com1:= */

wind_mastery_next_player:
            ;
        }

        if (wind_mastery_balance > 0) {
#if BUILD == COM1
            moves2 = (int16_t)(moves2 + moves2); /* com1:0x98696..0x986A3; unreachable */
#else
            /* IMUL truncates to the signed low word before the corrected SAR division. */
            moves2 = (int16_t)((int16_t)(moves2 * 3) / 2);
                                                  /* 131:0x98696..0x986A3  160:= */
#endif
        }

        if (wind_mastery_balance < 0) {
#if BUILD == COM1
            moves2 = moves2;                     /* com1:0x986AA..0x986B2; unreachable */
#else
            moves2 = (int16_t)(moves2 / 2);      /* 131:0x986AA..0x986B2  160:= */
#endif
        }
    }

    return moves2;                               /* 131:0x986B3..0x986BC  160:=  com1:= */
}

#if BUILD == MOM131 || BUILD == CP160
/* ===========================================================================================
 * Battle_Unit_Moves2(bu_idx)                                                            [F662]
 *
 * MoM 1.31 and CP 1.60 far 03E0:003E, [0x9F12D,0x9F3E7). A battle unit's movement in
 * half-points. It writes nothing outside its own frame and makes no calls. Every record access
 * reloads its far pointer, except where one LES serves two field reads (noted). Ledgers:
 * F662.web.evidence.md.
 *
 * MoM 1.31: hero items are indexed by the battle record's controller_idx, not the unit's owner.
 * [bp-2] is a raw frame word: it is written (to 1) only at 0x9F263, and the test at 0x9F3B5
 * reads whatever the stack already held there on every other path. A non-hero unit without
 * Endurance therefore gains +2 or not according to stale stack contents. The Web_HP > 0 return
 * precedes that read and is fully determined.
 *
 * CP 1.60: [bp-2] is cleared at 0x9F151, so the result is determined by the records. Hero items
 * are indexed by _UNITS.owner_idx (0x9F1E3). The Flight and Wings floors and the +2 apply to bare
 * Move_Halves; item movement is added after them, and the Wind Mastery adjustment last, before
 * Haste. The binary reaches that order by jumps (0x9F2BF -> 0x9F35E, 0x9F3B5 -> 0x9F2C2,
 * 0x9F35C -> 0x9F3BE), which the gotos below follow.
 * =========================================================================================== */
#define BU_MOVES2_FRAME_WORD_BP_2    (*(int16_t _ss *)(_BP - 2)) /* raw word SS:[BP-2] */
#define BU_MOVES2_ITEM_FLAG_CLEAR    0        /* mov word [bp-2],0 160:0x9F151 */
#define BU_MOVES2_ITEM_FLAG_SET      1        /* mov word [bp-2],1 131:0x9F263  160:=; cmp 131:0x9F3B5 */
#define BU_MOVES2_WEBBED             0        /* xor ax,ax 131:0x9F14C  160:= */
#define BU_MOVES2_HERO_ITEM_SLOTS    3        /* cmp [bp-4],3 131:0x9F28A  160:= */
#define BU_MOVES2_FLIGHT_FLOOR       6        /* 131:0x9F35C, 0x9F371  160:0x9F35E, 0x9F371 */
#define BU_MOVES2_WINGS_FLOOR        4        /* 131:0x9F374, 0x9F39B  160:= */

int16_t __far Battle_Unit_Moves2(int16_t bu_idx)  /* prologue 131:0x9F12D..0x9F134  160:=; DI = bu_idx 131:0x9F135  160:= */
{
    int16_t item_moves2;                         /* [bp-6] */
    int16_t wind_mastery_balance;                /* [bp-8] */
    int16_t i;                                   /* [bp-4] */
    int16_t near *hero_items;                    /* [bp-0xA] */
    uint32_t ench;                               /* [bp-0xC] high word, [bp-0xE] low word */
    int16_t moves2;                              /* SI */
    int16_t item;

    if ((int8_t)_battle_units[bu_idx].Web_HP > 0) /* signed; 131:0x9F138..0x9F14A  160:= */
        return BU_MOVES2_WEBBED;                 /* 131:0x9F14C, jmp 0x9F14E -> 0x9F3E1  160:= */

#if BUILD == CP160
    BU_MOVES2_FRAME_WORD_BP_2 = BU_MOVES2_ITEM_FLAG_CLEAR;
                                                 /* 131:—  160:0x9F151; nop fill 0x9F156..0x9F15D;
                                                    ES:BX is still the battle record from 0x9F13F */
#endif

    /* One LES serves both _UNITS words (0x9F166), one serves +0x3A/+0x3C (0x9F17D), one
       +0x2C/+0x2E (0x9F196). The high word is stored first. */
    ench = _UNITS[_battle_units[bu_idx].unit_idx].enchantments
         | _battle_units[bu_idx].enchantments
         | _battle_units[bu_idx].item_enchantments; /* 131:0x9F151..0x9F1A2  160:0x9F15E..0x9F1A2;
                                                       stores 131:0x9F1A6 (high), 0x9F1A9 (low)  160:= */

    item_moves2 = 0;                             /* 131:0x9F1AC  160:= */
    if ((int8_t)_UNITS[_battle_units[bu_idx].unit_idx].Hero_Slot > HERO_SLOT_NONE) {
                                                 /* 131:0x9F1B1..0x9F1CA, cmp 0x9F1CC, jg 0x9F1D1 ->0x9F1D6;
                                                    160:0x9F1B1..0x9F1CC, jg 0x9F1D1 ->0x9F1E3;
                                                    else jmp 0x9F290 at 131:0x9F1D3  160:= */
#if BUILD == MOM131
        /* DS:0x9F50 + controller_idx*0x04C8 + Hero_Slot*0x001C, Hero_Slot re-read. */
        hero_items = players[(int8_t)_battle_units[bu_idx].controller_idx]
                     .Heroes[(int8_t)_UNITS[_battle_units[bu_idx].unit_idx].Hero_Slot].Items;
                                                 /* 131:0x9F1D6..0x9F21A */
#else
        /* DS:0x9F50 + owner_idx*0x04C8 + Hero_Slot*0x001C. ES:BX is still the _UNITS record
           from 0x9F1C6; 0x9F1D6..0x9F1E2, the 1.31 battle-record reload, is unreachable. */
        hero_items = players[(int8_t)_UNITS[_battle_units[bu_idx].unit_idx].owner_idx]
                     .Heroes[(int8_t)_UNITS[_battle_units[bu_idx].unit_idx].Hero_Slot].Items;
                                                 /* signed cbw; 160:0x9F1E3..0x9F21A */
#endif
        for (i = 0; i < BU_MOVES2_HERO_ITEM_SLOTS; i++) { /* 131:0x9F21D, 0x9F222, 0x9F287..0x9F28E  160:= */
            if (hero_items[i] <= ITEM_SLOT_EMPTY) /* slot read 1; 131:0x9F224..0x9F231  160:= */
                continue;
            item = hero_items[i];                /* slot read 2; 131:0x9F233..0x9F23D  160:= */
            /* One LES (0x9F244) serves +0x30 (high) and +0x2E (low); signed dword > 0. */
            if (_ITEMS[item].Powers & IP_MOVEMENT_PLUS_TWO_INPUT)
                                                 /* 131:0x9F23F..0x9F256; or ax,ax 0x9F259, jl 0x9F25B, jg 0x9F25D, jbe 0x9F261  160:= */
                BU_MOVES2_FRAME_WORD_BP_2 = BU_MOVES2_ITEM_FLAG_SET; /* 131:0x9F263  160:= */
            item = hero_items[i];                /* slot read 3; 131:0x9F268..0x9F272  160:= */
            item_moves2 += (int8_t)_ITEMS[item].moves2; /* 131:0x9F274..0x9F284  160:= */
        }
    }

    moves2 = (int8_t)unit_types[(uint8_t)_UNITS[_battle_units[bu_idx].unit_idx].type].Move_Halves;
                                                 /* DS:0x1A5 + type*0x24; 131:0x9F290..0x9F2BD  160:= */
#if BUILD == MOM131
    moves2 += item_moves2;                       /* 131:0x9F2BF */
#else
    goto cp160_floors;                           /* 160:0x9F2BF `E9 9C 00` -> 0x9F35E */
cp160_wind_mastery:
#endif

    if ((int8_t)unit_types[(uint8_t)_UNITS[_battle_units[bu_idx].unit_idx].type].Transport > 0) {
                                                 /* DS:0x1B0 + type*0x24, type re-read; 131:0x9F2C2..0x9F2EF  160:= */
        wind_mastery_balance = 0;                /* 131:0x9F2F1  160:= */
        for (i = 0; i < num_players; i++) {      /* DS:0xBD9C re-read each test; 131:0x9F2F6, 0x9F2FB, 0x9F32D..0x9F337  160:= */
            if (players[i].Globals[OE_WIND_MASTERY] <= 0) /* DS:0xA350 + i*0x04C8; 131:0x9F2FD..0x9F30C  160:= */
                continue;
            if ((int8_t)_battle_units[bu_idx].controller_idx == i) /* 131:0x9F30E..0x9F323  160:= */
                wind_mastery_balance++;          /* 131:0x9F325, jmp 0x9F32D at 0x9F328  160:= */
            else
                wind_mastery_balance--;          /* 131:0x9F32A  160:= */
        }
        if (wind_mastery_balance > 0)            /* 131:0x9F339..0x9F33D  160:= */
            moves2 = (int16_t)((int16_t)(moves2 * 3) / 2); /* IMUL word, CWD/SUB/SAR; 131:0x9F33F..0x9F34B  160:= */
        if (wind_mastery_balance < 0)            /* 131:0x9F34D..0x9F351  160:= */
            moves2 = (int16_t)(moves2 / 2);      /* 131:0x9F353..0x9F35A  160:= */
    }

#if BUILD == CP160
    goto cp160_haste;                            /* 160:0x9F35C `EB 60` -> 0x9F3BE */
cp160_floors:
#endif
    if (moves2 < BU_MOVES2_FLIGHT_FLOOR && (ench & UE_FLIGHT)) /* high word & 2; 131:0x9F35C..0x9F36F
                                                                  160:0x9F35E..0x9F36F, high word only at 0x9F364 */
        moves2 = BU_MOVES2_FLIGHT_FLOOR;         /* 131:0x9F371  160:= */

    if (moves2 < BU_MOVES2_WINGS_FLOOR           /* 131:0x9F374..0x9F377  160:= */
        && (_UNITS[_battle_units[bu_idx].unit_idx].mutations & UM_CHAOS_CHANNELS_WINGS))
                                                 /* 131:0x9F379..0x9F399  160:= */
        moves2 = BU_MOVES2_WINGS_FLOOR;          /* 131:0x9F39B  160:= */

#if BUILD == MOM131
    if ((ench & UE_ENDURANCE)                    /* low word & 0x2000, signed dword > 0; 131:0x9F39E..0x9F3A8; or ax,ax 0x9F3AB, jg 0x9F3AD, jne 0x9F3AF, ja 0x9F3B3 */
        || BU_MOVES2_FRAME_WORD_BP_2 == BU_MOVES2_ITEM_FLAG_SET) /* raw frame word; 131:0x9F3B5..0x9F3B9 */
        moves2 += 2;                             /* 131:0x9F3BB */
#else
    /* `and dx,0x2000; or dx,[bp-2]; or dx,dx; je`: the frame word is 0 or 1 here. */
    if ((ench & UE_ENDURANCE)                    /* low word only; 160:0x9F39E..0x9F3A4 */
        || BU_MOVES2_FRAME_WORD_BP_2 != BU_MOVES2_ITEM_FLAG_CLEAR) /* 160:0x9F3A8..0x9F3AB, je 0x9F3AD ->0x9F3B2 */
        moves2 += 2;                             /* 160:0x9F3AF */
    moves2 += item_moves2;                       /* 160:0x9F3B2 */
    goto cp160_wind_mastery;                     /* 160:0x9F3B5 `E9 0A FF` -> 0x9F2C2; 0x9F3B8 nop;
                                                    1.31 residue 0x9F3B9..0x9F3BD unreachable */
cp160_haste:
#endif

    if (_battle_units[bu_idx].Combat_Effects & BUE_HASTE) /* 131:0x9F3BE..0x9F3D1  160:= */
        moves2 = (int16_t)(moves2 * 2);          /* 131:0x9F3D3..0x9F3DA  160:= */

    return moves2;                               /* 131:0x9F3DC, jmp 0x9F14E -> 0x9F3E1  160:= */
}                                                /* epilogue and retf 131:0x9F3E1..0x9F3E6  160:= */
#endif

#if BUILD == COM1
/* Private register-contract helpers called only by Battle_Unit_Moves2. */
static struct s_BATTLE_UNIT __far *near BU_From_DI_0x9F2D4(int16_t di)
{
    return &_battle_units[di];                 /* com1:0x9F2D4..0x9F2E1 */
}

static struct s_UNIT __far *near Unit_From_BU_0x9F2E2(struct s_BATTLE_UNIT __far *bu)
{
    return &_UNITS[bu->unit_idx];              /* com1:0x9F2E2..0x9F2F0 */
}

/* CoM 1 maximum movement in half-points, including reconciliation of current movement when the
 * maximum changes. Reached through far target 0x03E0:0x003E from com1:0x90BE9. */
int16_t __far Battle_Unit_Moves2(int16_t bu_idx)
{
    struct s_BATTLE_UNIT __far *bu = BU_From_DI_0x9F2D4(bu_idx); /* call com1:0x9F138 */
    struct s_UNIT __far *u;
    uint32_t ench;
    int16_t item_moves = 0;                    /* com1:0x9F16C */
    uint8_t item_movement_bit = 0;             /* com1:0x9F171 */
    int16_t moves2, k;

    if (bu->Web_HP > 0)                        /* com1:0x9F13B/0x9F140 */
        return 0;                              /* com1:0x9F142 ->0x9F2CC */

    ench = bu->enchantments | bu->item_enchantments;
                                                /* com1:0x9F145..0x9F154 */
    u = Unit_From_BU_0x9F2E2(bu);               /* call com1:0x9F15B */
    ench |= u->enchantments;                    /* com1:0x9F15E..0x9F169 */

    if (ench & UE_MYSTIC_SURGE)                 /* com1:0x9F176/0x9F17A */
        item_moves += 6;                        /* +3 movement; com1:0x9F17C */

    if ((int8_t)u->Hero_Slot > HERO_SLOT_NONE) {/* com1:0x9F180/0x9F185 */
        for (k = 0; k < 3; k++) {               /* com1:0x9F1A4/0x9F1A9/0x9F1D9 */
            int16_t item = players[(int8_t)u->owner_idx].Heroes[(int8_t)u->Hero_Slot].Items[k];
                                                /* com1:0x9F187..0x9F1B2 */
            if (item <= ITEM_SLOT_EMPTY)         /* com1:0x9F1B4/0x9F1B7 */
                continue;
            /* Record indexing truncates the accepted word item index to signed byte before
               multiplying by the 50-byte stride: com1:0x9F1B9 `B8 3200`, 0x9F1BC `F6 2F`. */
            if (_ITEMS[(int8_t)item].Powers & IP_MOVEMENT_PLUS_TWO_INPUT)
                                                /* com1:0x9F1C4/0x9F1CA */
                item_movement_bit = 1;          /* com1:0x9F1CC */
            item_moves += (int8_t)_ITEMS[(int8_t)item].moves2;
                                                /* com1:0x9F1D0..0x9F1D5 */
        }
    }

    bu = BU_From_DI_0x9F2D4(bu_idx);            /* call com1:0x9F1DB */
    u = Unit_From_BU_0x9F2E2(bu);               /* call com1:0x9F1DE */
    moves2 = (int8_t)unit_types[(uint8_t)u->type].Move_Halves;
                                                /* unsigned type, signed movement; com1:0x9F1E1..0x9F1F3 */
    moves2 += item_moves;                       /* com1:0x9F1F5 */

    bu = BU_From_DI_0x9F2D4(bu_idx);            /* call com1:0x9F1F8 */
    moves2 += ((uint8_t *)COM1_LOGISTICS_MAX_ADDR)[(uint8_t)bu->controller_idx];
                                                /* Logistics table DS:0x3AC8; com1:0x9F1FB..0x9F205 */

    if (moves2 < 6 && (ench & UE_FLIGHT))        /* com1:0x9F207/0x9F20A/0x9F210 */
        moves2 = 6;                             /* com1:0x9F212 */
    if (moves2 < 4) {                           /* com1:0x9F215/0x9F218 */
        bu = BU_From_DI_0x9F2D4(bu_idx);        /* call com1:0x9F21A */
        u = Unit_From_BU_0x9F2E2(bu);           /* call com1:0x9F21D */
        if (u->mutations & UM_CHAOS_CHANNELS_WINGS) /* com1:0x9F220/0x9F225 */
            moves2 = 4;                         /* com1:0x9F227 */
    }
    if (item_movement_bit || (ench & UE_ENDURANCE))/* com1:0x9F22A/0x9F22E/0x9F235 */
        moves2 += 2;                            /* com1:0x9F237 */

    bu = BU_From_DI_0x9F2D4(bu_idx);            /* call com1:0x9F23A */
    if (bu->Combat_Effects & BUE_HASTE)          /* com1:0x9F23D/0x9F243 */
        moves2 <<= 1;                           /* com1:0x9F245 */

    {
        int entangled = 0;
        if (combat_enchantments[CE_ENTANGLE_ATTACKER] != 0) {
                                                /* com1:0x9F247/0x9F250 */
            bu = BU_From_DI_0x9F2D4(bu_idx);    /* call com1:0x9F252 */
            if ((int8_t)bu->controller_idx == _combat_defender_player)
                                                /* com1:0x9F25A/0x9F25E */
                entangled = 1;
        }
        if (!entangled && combat_enchantments[CE_ENTANGLE_DEFENDER] != 0) {
                                                /* com1:0x9F260/0x9F269 */
            bu = BU_From_DI_0x9F2D4(bu_idx);    /* call com1:0x9F26B */
            if ((int8_t)bu->controller_idx == _combat_attacker_player)
                                                /* com1:0x9F273/0x9F277 */
                entangled = 1;
        }
        if (entangled) {
            bu = BU_From_DI_0x9F2D4(bu_idx);    /* call com1:0x9F279 */
            if (!(bu->Abilities & UA_NONCORPOREAL) /* com1:0x9F27C/0x9F281 */
                && !(bu->enchantments & UE_WRAITH_FORM)) /* com1:0x9F283/0x9F288 */
                moves2 -= 4;                   /* -2 movement; com1:0x9F28A */
        }
    }

    if (moves2 < 0)                             /* com1:0x9F28D/0x9F290 */
        moves2 = 0;                             /* com1:0x9F292 */

    bu = BU_From_DI_0x9F2D4(bu_idx);            /* call com1:0x9F294 */
    if ((int8_t)bu->Grey_Hits == -1) {          /* sentinel; com1:0x9F299/0x9F29E */
        bu->movement_points = (int8_t)moves2;   /* com1:0x9F2A0 */
        bu->Grey_Hits = (int8_t)moves2;         /* com1:0x9F2A4 */
        return moves2;                          /* com1:0x9F2A8 */
    }
    if ((int8_t)bu->Grey_Hits == (int8_t)moves2)/* com1:0x9F2AA/0x9F2AE */
        return moves2;                          /* equality bypasses cache write; ->0x9F2CE */
    {
        int8_t delta = (int8_t)moves2 - (int8_t)bu->Grey_Hits;
                                                /* 8-bit subtract; com1:0x9F2B0/0x9F2B1 */
        if (!(bu->Move_Flags & MV_UNKNOWN_1000)) {/* com1:0x9F2B5/0x9F2BA */
            if (bu->Move_Flags & MV_UNKNOWN_0800)/* com1:0x9F2BC/0x9F2C1 */
                delta >>= 1;                   /* bare signed sar; com1:0x9F2C3 */
            bu->movement_points += delta;      /* com1:0x9F2C5 */
        }
    }
    bu->Grey_Hits = (int8_t)moves2;             /* re-entry com1:0x9F2CA -> store 0x9F2A4 */
    return moves2;                              /* com1:0x9F2CE */
}                                               /* retf com1:0x9F2D3 */
#endif

/* ===========================================================================================
 * Load_Battle_Unit(unit_idx, bu) — unit-type import and battle-record setup.             [D41]
 *
 * Common raw extent [0x8EAB9,0x8EDFD), ending at the retf immediately before
 * BU_Construct. The permanent unit supplies the type selector; _fmemcpy imports 0x24 bytes
 * beginning at unit_types[type].Melee, then Combat_Effects clears the two-byte over-copy.
 * Complete ledgers, dependency closure and build differences are in D41.evidence.md.
 * =========================================================================================== */

#if BUILD == COM1
/* Raw table at com1:0x8DD5B..0x8DD64, read through cs:0x018B with unchecked signed Level. */
static const uint8_t com1_unknown_1b_by_level[9] = {
    0x0A, 0x0D, 0x11, 0x15, 0x1C, 0x24, 0x2C, 0x37, 0x42
};
#endif

void __far Load_Battle_Unit(int16_t unit_idx, struct s_BATTLE_UNIT __far *bu)
{
    int16_t item_charges;
    int16_t i;

    /* Select `unit_types[_UNITS[unit_idx].type].Melee`, then copy 0x24 bytes.
       The two-byte over-copy into `Combat_Effects` is deliberately represented and immediately
       cleared below. 131:0x8EAC1,0x8EAD5,0x8EAEA 160:= com1:= */
    _fmemcpy(bu, &unit_types[_UNITS[unit_idx].type].Melee,
             BATTLE_UNIT_TYPE_COPY_BYTES);

    /* 131:0x8EAF5 160:= com1:= */
    bu->Combat_Effects = 0;
    /* 131:0x8EAFE 160:= com1:0x8EAFB */
    bu->melee_tohit = 0;
    /* 131:0x8EB06 160:= com1:0x8EB00 */
    bu->ranged_tohit = 0;
    /* 131:0x8EB0E 160:= com1:0x8EB05 */
    bu->tohit = 0;
    /* 131:0x8EB16 160:= com1:0x8EB0A */
    bu->toblock = 0;
    /* 131:0x8EB1E 160:= com1:0x8EB0F */
    bu->Weapon_Plus1 = 0;
    /* 131:0x8EB26 160:= com1:0x8EB14 */
    bu->melee_attack_attributes = 0;
    /* 131:0x8EB2F 160:= com1:0x8EB1A */
    bu->ranged_attack_attributes = 0;
    /* two word stores, high then low; 131:0x8EB38,0x8EB3E 160:=
       com1:0x8EB20,0x8EB26 */
    bu->item_enchantments = 0;
    /* 131:0x8EB47 160:= com1:0x8EB2C */
    bu->Extra_Hits = 0;
    /* 131:0x8EB4F 160:= com1:0x8EB31 */
    bu->unit_idx = unit_idx;
    /* 131:0x8EB56 160:= com1:0x8EB35 */
    bu->Web_HP = 0;

#if BUILD == COM1
    /* Word stores coalesce adjacent bytes but zero the same named fields.
       com1:0x8EB3A,0x8EB40,0x8EB46,0x8EB4C,0x8EB52 */
    bu->Gold_Melee = bu->Gold_Ranged = bu->Gold_Defense = bu->Gold_Resist = 0;
    bu->Gold_Hits = bu->Grey_Melee = bu->Grey_Ranged = bu->Grey_Defense = 0;
    bu->Grey_Resist = 0;
    /* Unlike both MoM builds, CoM initializes this byte. In CoM 1 it is Battle_Unit_Moves2's
       movement cache, which 0xFF marks unset (com1:0x9F299..0x9F2A4). com1:0x8EB57 */
    bu->Grey_Hits = BU_GREY_HITS_UNINITIALIZED;
    /* com1:0x8EB67 */
    bu->bufpi = BU_PICTURE_UNASSIGNED;
    /* com1:0x8EB6D */
    bu->status = bus_Active;

    /* AL=owner and AH=Level are preserved together across the following CoM-only block.
       com1:0x8EB72,0x8EB7E,0x8EB82,0x8EB86 */
    {
        int8_t owner = _UNITS[unit_idx].owner_idx;
        int8_t level = _UNITS[unit_idx].Level;

        /* Persistent enchantments, not the transient battle-unit enchantment field.
           `cmp ammo,4 / jg` is signed; values <=4, including 4, are stored as 4.
           com1:0x8EB87 je 0x8EBA0, com1:0x8EB94 jg 0x8EBA0,
           com1:0x8EB9B */
        if (_UNITS[unit_idx].enchantments & UE_FOCUS_MAGIC) {
            if (bu->ammo <= COM1_FOCUS_MAGIC_AMMO_FLOOR)
                bu->ammo = COM1_FOCUS_MAGIC_AMMO_FLOOR;
        }

        /* Signed Hero_Slot and owner admission. Neither indexes the owned-hero slot here: owner
           and the unit type select the immutable `_HEROES2` template.
           com1:0x8EBA2 jle 0x8EC00, com1:0x8EBAF,
           com1:0x8EBB3 jle 0x8EC00, com1:0x8EBC2 */
        if (_UNITS[unit_idx].Hero_Slot > HERO_SLOT_NONE && owner > PLAYER_NONE) {
            uint32_t abilities = _HEROES2[owner]->heroes[_UNITS[unit_idx].type].abilities;
            int16_t factor = 0;

            /* The first bit wins if both are set. Branches land at the shared arithmetic or the
               factor increment. com1:0x8EBD0 jne 0x8EBE3,
               com1:0x8EBD7 jne 0x8EBE2 */
            if (abilities & HSA_COM1_CAPACITY)
                factor = COM1_HERO_AMMO_FACTOR_CAPACITY;
            else if (abilities & HSA_COM1_CAPACITY2)
                factor = COM1_HERO_AMMO_FACTOR_CAPACITY2;

            if (factor != 0) {
                /* Full signed arithmetic idiom: `mov al,Level; cbw; inc ax; imul cx;
                   mov cx,4; idiv cx`. com1:0x8EBE5,0x8EBE9,0x8EBEA,0x8EBEB,
                   com1:0x8EBED,0x8EBF0 */
                int16_t ammo_bonus = (int16_t)((((int32_t)level + 1) * factor)
                                   / COM1_HERO_AMMO_DIVISOR);
                /* Signed `cmp bu->ammo,0 / jle 0x8EC00`; 8-bit add may wrap.
                   com1:0x8EBF5,0x8EBFA,0x8EBFC */
                if (bu->ammo > 0)
                    bu->ammo = (int8_t)(bu->ammo + ammo_bonus);
            }
        }

        /* Pop the preserved owner/Level word. com1:0x8EC00,0x8EC03,0x8EC04 */
        bu->controller_idx = owner;
        /* CoM retains the copied low Move_Flags byte but clears its high byte. com1:0x8EC08 */
        *((uint8_t __far *)bu + BU_OFF_MOVE_FLAGS_HI) = 0;
        /* Signed Level is an unchecked index into cs:0x018B; values 0..8 map to the quoted table.
           This discards the high byte of the unit type's imported Attribs_2 word. Its reader,
           com1:0x855B2, spends it on random summoning spells for a unit with MV_UNKNOWN_0200;
           the table's meaning is not established (F449.5b).
           com1:0x8EC0D,0x8EC12, com1:0x8EC17; table com1:0x8DD5B */
        bu->Unused_1Bh = com1_unknown_1b_by_level[level];
    }
#else
    /* 131:0x8EB5E,0x8EB66,0x8EB6E,0x8EB76,0x8EB7E 160:= com1:— */
    bu->Gold_Melee = bu->Gold_Ranged = bu->Gold_Defense = bu->Gold_Resist = 0;
    bu->Gold_Hits = 0;
    /* 131:0x8EB86,0x8EB8E,0x8EB96,0x8EB9E 160:= com1:— */
    bu->Grey_Melee = bu->Grey_Ranged = bu->Grey_Defense = bu->Grey_Resist = 0;
    /* Grey_Hits is not written in mom131 or mom160. */
    /* 131:0x8EBA6 160:= com1:— */
    bu->bufpi = BU_PICTURE_UNASSIGNED;
    /* 131:0x8EBAF 160:= com1:— */
    bu->status = bus_Active;
    /* 131:0x8EBB4,0x8EBC0,0x8EBC7 160:= com1:— */
    bu->controller_idx = _UNITS[unit_idx].owner_idx;
#endif

    /* Exactly three byte stores. The initial jump enters at the test; the `jl` at the end returns
       to the body. 131:0x8EBCB,0x8EBCD,0x8EBCF,0x8EBD4,0x8EBDD 160:=
       com1:0x8EC1C,0x8EC1E,0x8EC20,0x8EC25,0x8EC2E */
    for (i = 0; i < BATTLE_DAMAGE_KIND_COUNT; ++i)
        bu->damage[i] = 0;

    /* High word then low word. 131:0x8EBE2,0x8EBE8 160:=
       com1:0x8EC33,0x8EC39 */
    bu->enchantments = 0;
    /* 131:0x8EBF1 160:= com1:0x8EC3F */
    bu->Suppression = 0;
    /* 131:0x8EBF9 160:= com1:0x8EC44 */
    bu->mana_max = 0;
    /* 131:0x8EC01 160:= com1:0x8EC49 */
    bu->Item_Charges = 0;
    /* 131:0x8EC09 160:= com1:0x8EC4E */
    bu->target_battle_unit_idx = BU_TARGET_NONE;
    /* 131:0x8EC11 160:= com1:0x8EC53 */
    bu->Poison_Strength = 0;

    /* Far callee returns the signed/byte upkeep in AL. 131:0x8EC16,0x8EC17,0x8EC20 160:=
       com1:0x8EC58,0x8EC59,0x8EC62 */
    bu->upkeep = (int8_t)Unit_Upkeep_0x961F3(unit_idx);

    /* The first `je` skips the complete poison block to the constructor setup.
       131:0x8EC27 je 0x8EC4F 160:= com1:0x8EC69 je 0x8EC91 */
    if (bu->attack_attributes & ATT_POISON) {
        /* 131:0x8EC32,0x8EC39 160:= com1:0x8EC74,0x8EC7B */
        bu->Poison_Strength = bu->Spec_Att_Attrib;
        /* Multi Gaze preserves Spec_Att_Attrib; all other poison-bearing types clear it.
           131:0x8EC40 je 0x8EC4F,0x8EC4A 160:=
           com1:0x8EC82 je 0x8EC91,0x8EC8C */
        if (bu->ranged_type != RAT_MULTIPLE_GAZE)
            bu->Spec_Att_Attrib = 0;
    }

    /* Arguments are the far bu pointer; `push cs` makes the near call a far call compatible with
       the constructor's retf. 131:0x8EC4F,0x8EC52,0x8EC56,0x8EC57 160:=
       com1:0x8EC91,0x8EC94,0x8EC98,0x8EC99 */
    BU_Construct(bu);

    /* 131:0x8EC5C,0x8EC5F,0x8EC66 160:= com1:0x8EC9E,0x8ECA1,0x8ECA5 */
    bu->mana = bu->mana_max;

#if BUILD == COM1
    /* CoM snapshots both permanent bytes while `_UNITS` is live. com1:0x8ECA9,0x8ECB5,
       com1:0x8ECB9,0x8ECC0 */
    {
        int8_t damage = _UNITS[unit_idx].Damage;
        int8_t moves2_max = _UNITS[unit_idx].moves2_max;
        int8_t q, r;
        bu->damage[0] = (uint8_t)damage;

        /* Two compares form far-pointer equality; either `jne` lands at division.
           com1:0x8ECC4,0x8ECC7 jne 0x8ECDA,
           com1:0x8ECCD,0x8ECD0 jne 0x8ECDA,com1:0x8ECD6 */
        if (bu == global_battle_unit)
            bu->movement_points = moves2_max;

        /* `mov al,damage; cbw; idiv byte [bu+0x10]`: signed 16-by-signed-8 division,
           quotient AL, remainder AH. com1:0x8ECDA,0x8ECDC,0x8ECDD */
        q = (int8_t)(damage / bu->hits);
        r = (int8_t)(damage % bu->hits);
        /* com1:0x8ECE1 */
        bu->front_figure_damage = r;
        /* com1:0x8ECE5,0x8ECE9,0x8ECEB */
        bu->Cur_Figures = (int8_t)(bu->Max_Figures - q);
        /* Signed `cmp dl,0 / jg 0x8ED03`; clamp inherited from CP.
           com1:0x8ECEF,0x8ECF2,0x8ECF4,0x8ECF9,0x8ECFD,0x8ECFF */
        if (bu->Cur_Figures <= 0) {
            bu->Cur_Figures = 1;
            bu->front_figure_damage = (int8_t)(bu->hits - 1);
        }
    }
#else
    /* 131:0x8EC6A,0x8EC76,0x8EC7D 160:= com1:— */
    bu->damage[0] = (uint8_t)_UNITS[unit_idx].Damage;
    /* Two complete signed divide idioms, each `cbw / cwd / idiv bx`.
       131:0x8EC81,0x8EC8D,0x8EC91,0x8EC96,0x8EC9A,0x8EC9E,0x8EC9F 160:= com1:— */
    bu->front_figure_damage = (int8_t)(_UNITS[unit_idx].Damage % bu->hits);
    /* 131:0x8ECA8,0x8ECB4,0x8ECB8,0x8ECBD,0x8ECC1,0x8ECC5,0x8ECC6 160:= com1:—;
       131:0x8ECCB,0x8ECCF,0x8ECD4 160:= com1:— */
    bu->Cur_Figures = (int8_t)(bu->Max_Figures - (_UNITS[unit_idx].Damage / bu->hits));
#if BUILD == CP160
    /* Signed `cmp dl,0 / jg 0x8ECEC`. 131:—
       160:0x8ECD8,0x8ECDB,0x8ECDD,0x8ECE2,0x8ECE6,0x8ECE8 com1:— */
    if (bu->Cur_Figures <= 0) {
        bu->Cur_Figures = 1;
        bu->front_figure_damage = (int8_t)(bu->hits - 1);
    }
#endif
#endif

    /* 131 executes these as separate loads/stores; CP and CoM keep `es:bx=bu` and coalesce the
       zero value. Address annotations cite each actual write sequence. */
    /* 131:0x8ECDB 160:0x8ECFF com1:0x8ED30 */
    bu->Atk_FigLoss = 0;
    /* 131:0x8ECE4 160:0x8ED05 com1:0x8ED34 */
    bu->Confusion_State = 0;
    /* 131:0x8ECEC 160:0x8ED0A com1:0x8ED38 */
    bu->gibs = 0;
    /* Duplicate executable store retained. 131:0x8ECF5,0x8ECFE
       160:0x8ED10,0x8ED16 com1:0x8ED3C,0x8ED40 */
    bu->Unknown_5A = 0;
    bu->Unknown_5A = 0;
    /* 131:0x8ED07 160:0x8ED1C com1:0x8ED44 */
    bu->Melee_Anim = 0;
    /* 131:0x8ED10 160:0x8ED22 com1:0x8ED48 */
    bu->outline_magic_realm = 0;
    /* 131:0x8ED19 160:0x8ED28 com1:0x8ED4C */
    bu->move_anim_ctr = 0;
    /* 131:0x8ED22 160:0x8ED2E com1:0x8ED50 */
    bu->Moving = 0;
    /* 131:0x8ED2B 160:0x8ED34 com1:0x8ED54 */
    bu->action = 0;
    /* 131:0x8ED34 160:0x8ED3A com1:0x8ED58 */
    bu->Always_Animate = 0;
    /* 131:0x8ED3D 160:0x8ED40 com1:0x8ED5C */
    bu->Image_Effect = 0;
    /* 131:0x8ED46 160:= com1:0x8ED60 */
    bu->Move_Bob = 0;

    /* Signed Hero_Slot test. Failure goes directly to the epilogue.
       131:0x8ED4C,0x8ED58,0x8ED5D jg 0x8ED62 / jmp 0x8EDF7 160:=
       com1:0x8ED64,0x8ED70,0x8ED75 jg 0x8ED7A / jmp 0x8EDF7 */
    if (_UNITS[unit_idx].Hero_Slot > HERO_SLOT_NONE) {
        /* Signed item-index admission. 131:0x8ED62..0x8ED92,0x8ED97 jle 0x8EDE2 160:=
           com1:0x8ED7A..0x8ED92,0x8ED97 jle 0x8EDE2 */
        if (players[_UNITS[unit_idx].owner_idx]
                   .Heroes[_UNITS[unit_idx].Hero_Slot].Items[0] > ITEM_SLOT_EMPTY) {
            /* Recomputed owner/Hero_Slot/item expression, item stride 0x32, signed byte load.
               131:0x8ED99..0x8EDDD 160:= com1:= */
            item_charges = (int8_t)*(
                (uint8_t __far *)&_ITEMS[
                    players[_UNITS[unit_idx].owner_idx]
                           .Heroes[_UNITS[unit_idx].Hero_Slot].Items[0]
                ] + ITEM_EMBED_SPELL_COUNT_LOW_OFFSET
            );
        } else {
            /* 131:0x8EDE2 160:= com1:= */
            item_charges = 0;
        }
        /* Signed local comparison; nonpositive values leave the initial zero intact.
           131:0x8EDE7,0x8EDEB jle 0x8EDF7,0x8EDED,0x8EDF3 160:= com1:= */
        if (item_charges > 0)
            bu->Item_Charges = (int8_t)item_charges;
    }

    /* Far epilogue and return. 131:0x8EDF7,0x8EDFC 160:= com1:= */
    return;
}

/* ===========================================================================================
 * BU_Construct(bu) — battle-unit constructor across all three DOS builds.             [R6.1b]
 *
 * Assigned constructor extents are 0x8EDFD-0x8F310, excluding the relocated R6.1a tails at
 * mom160:0x8F197-0x8F26E and com1:0x8F15C-0x8F233. CoM 1's near helper at
 * 0x8F379-0x8F3A7 and its six-byte cs:0x17D7 table also belong to this item.
 * =========================================================================================== */

void BU_Construct(struct s_BATTLE_UNIT far *bu)
{
    int16_t si;                 /* live unit index; stack locals are called out at their writes */
    uint16_t ench_lo, ench_hi;
    uint8_t  mutations, quality, type;
    int16_t  chaos_flag;
    uint16_t di, cx;

    /* 131:0x8EE05  160:=  com1:= */
    si = bu->unit_idx;

#if BUILD == COM1
    /* 131:—  160:—  com1:0x8EE0C */
    bu->toblock = 0;            /* moved out of the zeroing run below */
#endif

    /* 131:0x8EE0C  160:=  com1:0x8EE11 */
    mutations = _UNITS[si].mutations;                    /* -> [bp-7] */

#if BUILD == COM1
    /* 131:—  160:—  com1:0x8EE28 -> 0x8EE37 when not equal */
    if (_UNITS[si].type == COM1_UT_ZOMBIES)
        /* com1:0x8EE31 */
        bu->toblock--;                                   /* == -1 here */

    /* 131:—  160:—  com1:0x8EE39 -> 0x8EE47 when not equal */
    if (_UNITS[si].type == COM1_UT_GOLEM)
        /* com1:0x8EE40 */
        bu->item_enchantments |= UE_RESIST_ELEMENTS;
#endif

    /* 131:0x8EE1F  160:=  com1:0x8EE47 */
    bu->tohit = unit_types[_UNITS[si].type].To_Hit;

    /* 131:0x8EE48  160:0x8EE48  com1:0x8EE5B */
    bu->melee_tohit = 0;
    /* 131:0x8EE53  160:0x8EE4D  com1:0x8EE60 */
    bu->ranged_tohit = 0;
#if BUILD == MOM131 || BUILD == CP160
    /* 131:0x8EE5B  160:0x8EE52  com1:— (done at 0x8EE0C) */
    bu->toblock = 0;
#endif
    /* 131:0x8EE63  160:0x8EE57  com1:0x8EE65 */
    bu->Gold_Melee = 0;
    /* 131:0x8EE6B  160:0x8EE5C  com1:0x8EE6A */
    bu->Gold_Ranged = 0;
    /* 131:0x8EE73  160:0x8EE61  com1:0x8EE6F */
    bu->Gold_Defense = 0;
    /* 131:0x8EE7B  160:0x8EE66  com1:0x8EE74 */
    bu->Gold_Resist = 0;
    /* 131:0x8EE83  160:0x8EE6B  com1:0x8EE79 */
    bu->Gold_Hits = 0;
    /* 131:0x8EE8B  160:0x8EE70  com1:0x8EE7E */
    bu->Grey_Melee = 0;
    /* 131:0x8EE93  160:0x8EE75  com1:0x8EE83 */
    bu->Grey_Ranged = 0;
    /* 131:0x8EE9B  160:0x8EE7A  com1:0x8EE88 */
    bu->Grey_Defense = 0;
    /* 131:0x8EEA3  160:0x8EE7F  com1:0x8EE8D */
    bu->Grey_Resist = 0;
    /* Grey_Hits (+0x6D) is not zeroed in any build. */

#if BUILD == COM1
    /* 131:—  160:—  com1:0x8EEA4 -> 0x8EEB4;  com1:0x8EEAD -> 0x8EEB4 */
    if (_UNITS[si].type == COM1_UT_CATAPULT && _UNITS[si].wp == COM1_CATAPULT_MAGIC_WP)
        /* com1:0x8EEAF */
        _UNITS[si].mutations = UM_MAGIC_WEAPONS; /* persistent record; [bp-7] keeps the old value,
                                          but the quality read below re-reads +0x17 */
#endif

    /* 131:0x8EEA8  160:0x8EE84  com1:0x8EED7 -- CoM 1 reads the type at com1:0x8EE9E, before the
       Catapult block, and stores resist at com1:0x8EEDE, inside the attribute push sequence. */
    bu->resist = unit_types[_UNITS[si].type].Resist;

#if BUILD == CP160 || BUILD == COM1
    /* 131:—  160:0x8EE90  com1:0x8EE9E — byte load before the 0x24-stride calculation. */
    type = _UNITS[si].type;

    /* Type-table attribute re-copy, absent from 1.31. Values are pushed at
       160:0x8EEB0/0x8EEB5/0x8EEBA/0x8EEBF/0x8EEC4, com1:0x8EEBE/0x8EEC3/0x8EEC8/0x8EECD/0x8EED2
       and popped in reverse, which is why the stores read bottom-up here. */
    /* 131:—  160:0x8EED8  com1:0x8EEE6 -- byte `and`/`or` (`26 80 67 1a d7`, `26 08 47 1a`);
       the byte at +0x1B is not written. */
    *((uint8_t far *)bu + BU_OFF_ATTRIBS_2_LO) =
        (*((uint8_t far *)bu + BU_OFF_ATTRIBS_2_LO) & USA2_TYPE_IMPORT_KEEP)
        | (unit_types[type].Attribs_2 & USA2_TYPE_IMPORT_MASK);
                                                            /* raw keep mask 0xD7 / copy mask 0x28 */
    /* 131:—  160:0x8EEE5  com1:0x8EEF3 */
    *((uint8_t far *)bu + BU_OFF_ATTRIBS_1_HI) =
        (*((uint8_t far *)bu + BU_OFF_ATTRIBS_1_HI) & (uint8_t)~USA_HIGH_BYTE(USA_IMMUNITY_WEAPON))
        | (unit_types[type].Attribs_1_hi & USA_HIGH_BYTE(USA_IMMUNITY_WEAPON));
                                                            /* raw keep mask 0xFE / copy mask 0x01 */
    /* 131:—  160:0x8EEEF  com1:0x8EEFD */
    *((uint8_t far *)bu + BU_OFF_ATTRIBS_1_LO) = unit_types[type].Attribs_1_lo;
    /* 131:—  160:0x8EEF4 (`26 88 47 1c`)  com1:0x8EF02 (`26 89 47 1c`) */
#if BUILD == CP160
    ((uint8_t far *)&bu->Abilities)[0] =
        ((uint8_t far *)&unit_types[type].Abilities)[0];   /* CP preserves the high byte */
#else
    bu->Abilities = unit_types[type].Abilities;            /* CoM full word; Zombies source COM1_UT_ZOMBIES_ABILITIES at file com1:0x2AED2 (`81 00`) */
#endif
    /* 131:—  160:0x8EEF9  com1:0x8EF07 */
    *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) = unit_types[type].Move_Flags_lo;
#endif

    /* Both builds load defense then melee and store melee first (160:0x8EF0B/0x8EF0F,
       com1:0x8EF19/0x8EF1D); the fields are disjoint. */
    /* 131:0x8EECC  160:0x8EEFF  com1:0x8EF0D */
    bu->defense = unit_types[_UNITS[si].type].Defense;
    /* 131:0x8EEF0  160:0x8EF04  com1:0x8EF12 */
    bu->melee = unit_types[_UNITS[si].type].Melee;
    /* 131:0x8EF13  160:=  com1:0x8EF21 */
    bu->ranged = unit_types[_UNITS[si].type].Ranged;

#if BUILD == MOM131 || BUILD == CP160
    /* 131:0x8EF3A -> 0x8EF4A  160:= */
    if (bu->Attribs_1 & USA_CASTER_40)
        /* 131:0x8EF45  160:= */
        bu->mana_max = 40;
    /* 131:0x8EF4D -> 0x8EF5D  160:= */
    if (bu->Attribs_1 & USA_CASTER_20)
        /* 131:0x8EF58  160:= */
        bu->mana_max = 20;
#else
    /* com1 folds both into one unconditional store, so a unit with neither bit is
       assigned 0 rather than left alone. */
    {   uint8_t mana = 0;                                  /* com1:0x8EF45 */
        /* com1:0x8EF47 -> 0x8EF51 */
        if (bu->Attribs_1 & USA_CASTER_40) mana = 40;      /* com1:0x8EF4F */
        /* com1:0x8EF51 -> 0x8EF5B */
        if (bu->Attribs_1 & USA_CASTER_20) mana = 20;      /* com1:0x8EF59 */
        bu->mana_max = mana;                               /* com1:0x8EF5B */
    }
    /* com1:0x8EF5F — near call, no arguments, si and bp live */
    Set_Mana_Max_From_Table();
#endif

    /* 131:0x8EF66  160:=  com1:0x8EF6A — far call via `push cs` + near `call` */
    BU_Apply_Level_Bonus(si, bu);

#if BUILD == COM1
    /* CoM 1 runs the hero block BEFORE the Lucky block; the two MoM builds run it after. */
    /* com1:0x8EF7C -> 0x8EFAE */
    if (_UNITS[si].Hero_Slot > HERO_SLOT_NONE) {
        /* com1:0x8EF86 -> 0x8EF92 */
        if (bu->Weapon_Plus1 == 0)
            bu->Weapon_Plus1 = 1;                          /* com1:0x8EF8D */
        BU_Apply_Hero_Abilities(si, bu);                    /* com1:0x8EF9A */
        BU_Apply_Hero_Items(si, bu);                       /* com1:0x8EFA8 */
    }
#endif

    /* 131:0x8EF6F -> 0x8EFB7   160:=   com1:0x8EFB1 -> 0x8EFE1 */
    if (bu->Attribs_1 & USA_LUCKY) {
        /* 131:0x8EF7A  160:=  com1:0x8EFB9 */
        bu->tohit++;
        /* 131:0x8EF8A  160:=  com1:0x8EFC3 */
        bu->toblock++;
        /* 131:0x8EF9A  160:=  com1:0x8EFCD */
        bu->resist++;
        /* 131:0x8EFAA  160:=  com1:0x8EFD7 */
        bu->Gold_Resist++;                                 /* no Gold twin for tohit/toblock */
    }

#if BUILD == MOM131 || BUILD == CP160
    /* 131:0x8EFC3 -> 0x8EFF9  160:= — signed byte compare against -1 */
    if (_UNITS[si].Hero_Slot > HERO_SLOT_NONE) {
        /* 131:0x8EFCD -> 0x8EFDC  160:= */
        if (bu->Weapon_Plus1 == 0)
            bu->Weapon_Plus1 = 1;                          /* 131:0x8EFD7  160:= */
        BU_Apply_Hero_Abilities(si, bu);                    /* 131:0x8EFE5  160:= */
        BU_Apply_Hero_Items(si, bu);                       /* 131:0x8EFF3  160:= */
    }
#endif

#if BUILD == COM1
    /* 131:—  160:—  com1:0x8EFFA */
    bu->item_enchantments &= ~UE_LAND_LINK;                /* raw 0xFFFFFF7F; strip Land Link */
#endif
    /* 131:0x8F005  160:0x8F007  com1:0x8EFEF */
    ench_lo = _UNITS[si].enchantments_lo | bu->item_enchantments_lo;   /* -> [bp-6] */
    ench_hi = _UNITS[si].enchantments_hi | bu->item_enchantments_hi;   /* -> [bp-4] */

#if BUILD == CP160
    /* Two CP 1.60 additions on the merged value. The first is dead: 0x8F020 sets flags
       and 0x8F023 is an unconditional `EB 04`, so the `inc` at 0x8F025 is unreachable
       residue of a `jz`-shaped original. */
    /* 160:0x8F020, jmp at 0x8F023 -> 0x8F029; 0x8F025 unreachable */
    /* if (ench_lo & UE_LOW_WORD(UE_ENDURANCE)) bu->toblock++;  -- NOT EXECUTED */
    /* 160:0x8F02D -> 0x8F039 */
    if (ench_lo & UE_LOW_WORD(UE_INVISIBILITY))
        /* 160:0x8F034 */
        bu->Abilities |= UA_INVISIBILITY;
#endif

    /* 131:0x8F02A  160:0x8F03D  com1:0x8F024 — re-read from the record, not [bp-7] */
    quality = _UNITS[si].mutations & UM_WEAPON_QUALITY_MASK; /* raw mask 0x03; -> [bp-0xA] */
    /* 131:0x8F035 jg 0x8F03E else jmp 0x8F113
       160:0x8F048 jg 0x8F050 else jmp 0x8F113
       com1:0x8F02F jg 0x8F037 else jmp 0x8F0D6 */
    if (quality > 0) {
        /* 131:0x8F041 -> 0x8F07B   160:0x8F053 -> 0x8F08D   com1:0x8F03A -> 0x8F062 */
        if (bu->melee > 0) {
            /* 131:0x8F055  160:0x8F067  com1:0x8F048 */
            bu->melee += quality - 1;
            /* 131:0x8F067  160:0x8F079  com1:0x8F054 */
            bu->Gold_Melee += quality - 1;
            /* 131:0x8F077  160:0x8F089  com1:0x8F05E */
            bu->melee_tohit++;
        }
        /* Ranged gate: three tests, any hit falls into the body.
           131:0x8F089 je 0x8F0AB / 0x8F09C je 0x8F0AB / 0x8F0A4 jne 0x8F0E1
           160:0x8F09B je 0x8F0BD / 0x8F0AE je 0x8F0BD / 0x8F0B6 jne 0x8F0F0
           com1:0x8F070 je 0x8F092 / 0x8F083 je 0x8F092 / 0x8F08B jne 0x8F0B3 */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE
            || RAT_CLASS(bu->ranged_type) == RAT_CLASS_BOULDER
            || bu->ranged_type == RAT_THROWN)
        {
#if BUILD == COM1
            /* 131:—  160:—  com1:0x8F095 -> 0x8F0B3 */
            if (!(ench_lo & UE_LOW_WORD(UE_FOCUS_MAGIC)))
#endif
            {
                /* 131:0x8F0BA  160:0x8F0CC  com1:0x8F0A1 */
                bu->ranged += quality - 1;
                /* 131:0x8F0CD  160:0x8F0DF  com1:0x8F0A5 */
                bu->Gold_Ranged += quality - 1;
                /* 131:0x8F0DD  160:0x8F0EC  com1:0x8F0AF */
                bu->ranged_tohit++;
            }
        }
        /* 131:0x8F0F0  160:0x8F0F9  com1:0x8F0BC */
        bu->defense += quality - 1;
        /* 131:0x8F103  160:0x8F106  com1:0x8F0C9 */
        bu->Gold_Defense += quality - 1;
        /* 131:0x8F10F  160:0x8F10F  com1:0x8F0D2 */
        bu->Weapon_Plus1 = quality + 1;
    }

#if BUILD == COM1
    /* CoM 1 calls BU_Apply_Specials here, BEFORE Chaos Surge. */
    /* com1:0x8F0E8 */
    BU_Apply_Specials(bu, ench_lo, ench_hi, mutations);
#endif

    /* ---- Chaos Surge ---- */
#if BUILD == MOM131
    /* 131:0x8F113 */
    chaos_flag = 0;
    /* 131:0x8F118, loop head at 0x8F129, back-edge 0x8F12D jl 0x8F11C */
    for (di = 0; di < num_players; di++)
        /* 131:0x8F11C — the address carries no `di` term */
        if (*(uint8_t far *)PLAYER0_CHAOS_SURGE_ADDR > 0)
            chaos_flag = 1;                                /* 131:0x8F123 */
    /* 131:0x8F12F -> 0x8F190 */
    if (chaos_flag == 1
        /* 131:0x8F138 -> 0x8F190 */
        && bu->race == rt_Chaos) {
        /* 131:0x8F142 -> 0x8F169 */
        if (bu->ranged > 0) {
            bu->ranged += 2;                               /* 131:0x8F155 */
            bu->Gold_Ranged += 2;                          /* 131:0x8F165 */
        }
        /* 131:0x8F16C -> 0x8F190 */
        if (bu->melee > 0) {
            bu->melee += 2;                                /* 131:0x8F17D */
            bu->Gold_Melee += 2;                           /* 131:0x8F18C */
        }
    }
#elif BUILD == CP160
    /* Same shape, but the loop body is relocated to 0x8F177 and does index by di.
       0x8F11C's `cmp byte [0xA356],0` survives as dead residue: 0x8F121 is `EB 54`,
       an unconditional jmp, so its flags are never consumed, and the `mov word
       [bp-2],1` at 0x8F123 is unreachable — the relocated body writes the byte
       form at 0x8F185 instead. */
    /* 160:0x8F113 */
    chaos_flag = 0;
    /* 160:0x8F118, head 0x8F129, back-edge 0x8F12D jl 0x8F11C, body 0x8F177, jmp back 0x8F189 */
    for (di = 0; di < num_players; di++)
        /* 160:0x8F177 computes bx = di * 0x4C8;  0x8F17E -> 0x8F189 */
        if (players[di].chaos_surge > 0)                   /* [bx-0x5CAA] */
            chaos_flag = 1;                                /* 160:0x8F185 */
    /* 160:0x8F12F -> 0x8F190 */
    if (chaos_flag == 1
        /* 160:0x8F138 -> 0x8F190 */
        && bu->race == rt_Chaos) {
        /* 160:0x8F142 -> 0x8F15D */
        if (bu->ranged > 0) {
            bu->ranged += 2;                               /* 160:0x8F14F */
            bu->Gold_Ranged += 2;                          /* 160:0x8F159 */
        }
        /* 160:0x8F15D -> 0x8F175 */
        if (bu->melee > 0) {
            bu->melee += 2;                                /* 160:0x8F168 */
            bu->Gold_Melee += 2;                           /* 160:0x8F171 */
        }
    }
    /* 160:0x8F194 — jump over R6.1a's relocated BU_Apply_Specials tail */
#else  /* COM1 — counts holders instead of testing a boolean, and adds resistance */
    /* com1:0x8F0EE */
    cx = 0;
    /* com1:0x8F0F0, head/back-edge 0x8F102 / 0x8F106 jl 0x8F0F2 */
    for (di = 0; di < num_players; di++)
        /* com1:0x8F0F9 -> 0x8F101 */
        if (players[di].chaos_surge > 0)
            cx++;                                          /* com1:0x8F100 */
    /* com1:0x8F108 -> 0x8F142 */
    if (cx != 0) {
        cx++;                                              /* com1:0x8F10C */
        /* com1:0x8F110 -> 0x8F142 */
        if (bu->race == rt_Chaos) {
            /* com1:0x8F117 -> 0x8F126 */
            if (bu->ranged > 0) {
                bu->ranged += cx;                          /* com1:0x8F11E */
                bu->Gold_Ranged += cx;                     /* com1:0x8F122 */
            }
            /* com1:0x8F126 -> 0x8F13A */
            if (bu->melee > 0) {
                bu->melee += cx;                           /* com1:0x8F12C */
                bu->Gold_Melee += cx;                      /* com1:0x8F12F */
                bu->melee++;                               /* com1:0x8F133 */
                bu->Gold_Melee++;                          /* com1:0x8F136 */
            }
            bu->resist += cx;                              /* com1:0x8F13A — ungated */
            bu->Gold_Resist += cx;                         /* com1:0x8F13E */
        }
    }
    /* com1:0x8F159 — jump over R6.1a's relocated BU_Apply_Specials tail */
#endif

#if BUILD == MOM131
    /* ---- Holy Arms / Holy Weapon, inline in 1.31 only ----
       CP 1.60 and CoM 1 moved this into BU_Apply_Specials (R6.1a). No build has a
       to-hit normalisation here: 1.31 writes +0x24/+0x25 only as increments, and
       never writes +0x04 after 0x8EF83. */
    /* 131:0x8F1A8 -> 0x8F1C0 */
    if (players[_UNITS[si].owner_idx].holy_arms > 0        /* [bx-0x5CA1] */
        /* 131:0x8F1B2 -> 0x8F1C0 */
        && !(bu->Abilities & UA_FANTASTIC)
        /* 131:0x8F1BA -> falls through to 0x8F1C0 when set, 0x8F1BE je 0x8F1D0 */
        && !(mutations & UM_UNDEAD))
        goto grant_holy_weapon;                            /* 131:0x8F1D0 */
    /* 131:0x8F1C9, je at 0x8F1CE -> 0x8F24E */
    if (!(ench_hi & UE_HIGH_WORD(UE_HOLY_WEAPON)))
        goto magic_weapon_upgrade;                         /* 131:0x8F24E */
grant_holy_weapon:
    /* 131:0x8F1DE, stores at 0x8F1E4 / 0x8F1E8 */
    bu->enchantments |= UE_HOLY_WEAPON;
    /* 131:0x8F1EF */
    bu->melee_tohit++;
    /* 131:0x8F1FF je 0x8F22C / 0x8F214 je 0x8F22C / 0x8F227 jne 0x8F23C */
    if (bu->ranged_type == RAT_THROWN
        || RAT_CLASS(bu->ranged_type) == RAT_CLASS_BOULDER
        || RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE)
        /* 131:0x8F22F */
        bu->ranged_tohit++;
    /* 131:0x8F23F -> 0x8F24E */
    if (bu->Weapon_Plus1 == 0)
        bu->Weapon_Plus1 = 1;                              /* 131:0x8F249 */
magic_weapon_upgrade:
    /* 131:0x8F251 jne 0x8F263 ; 0x8F25C jle 0x8F275 */
    if ((bu->Abilities & UA_FANTASTIC) || bu->race >= rt_Generic) {
        /* 131:0x8F266 -> 0x8F275 */
        if (bu->Weapon_Plus1 == 0)
            bu->Weapon_Plus1 = 1;                          /* 131:0x8F270 */
    }
#endif

    /* 131:0x8F278 -> 0x8F290   160:0x8F278 -> 0x8F290   com1:0x8F250 -> 0x8F268 */
    if (bu->Abilities & UA_NONCORPOREAL)
        /* 131:0x8F28C  160:=  com1:0x8F264 */
        bu->Move_Flags |= MV_SWIMMING;

#if BUILD == MOM131 || BUILD == CP160
    /* 131:0x8F2A2  160:= */
    BU_Apply_Specials(bu, ench_lo, ench_hi, mutations);
    /* 131:0x8F2A9  160:= — far call 0x03C8:0x0043, one argument (si) */
    bu->movement_points = Unit_Moves2(si);                 /* store 131:0x8F2B2  160:= */
#endif

#if BUILD == COM1
    /* 131:—  160:—  com1:0x8F277 -> 0x8F2A3 */
    if (players[bu->controller_idx].survival_instinct != 0 /* DS:0xA363; [bx-0x5C9D]; `cmp 0`/`je` */
        /* com1:0x8F27F -> 0x8F2A3 */
        && bu->race >= RACE_FIRST_FANTASTIC) {
        bu->resist += 2;                                   /* com1:0x8F286 */
        bu->Gold_Resist += 2;                              /* com1:0x8F28B */
        bu->tohit += 1;                                    /* com1:0x8F290 — no Gold twin */
        bu->defense += 1;                                  /* com1:0x8F299 */
        bu->Gold_Defense += 1;                             /* com1:0x8F29E */
    }
    /* com1:0x8F2A3 — near call, no arguments pushed; replaces MoM's 0x03C8:0x0043
       far call, and CoM 1 has no `.movement_points` store in this routine at all. */
    Eternal_Night_Penalty_0x90B11();
    /* com1:0x8F2A8 jumps over four zero bytes at 0x8F2AA..0x8F2AD */
#endif

    /* Recompute of the merged enchantments. Live in 1.31 (consumed immediately
       below) and in CoM 1 (nothing reads it afterwards). Unreachable in CP 1.60.
       131:0x8F2C2..0x8F2D8   160:0x8F2C2..0x8F2D8 (dead)   com1:0x8F2C2..0x8F2D8 */
    ench_lo = _UNITS[si].enchantments_lo | bu->item_enchantments_lo;
    ench_hi = _UNITS[si].enchantments_hi | bu->item_enchantments_hi;

#if BUILD == MOM131
    /* 131:0x8F2DE -> 0x8F2FD ; 0x8F2EE mask, je at 0x8F2F3 -> 0x8F2FD */
    if (bu->movement_points < 3 && (ench_hi & UE_HIGH_WORD(UE_FLIGHT)))
        bu->movement_points = 6;                           /* 131:0x8F2F8 */
#endif
    /* CP 1.60 keeps these bytes but cannot reach them: 0x8F2B6 is `EB 45`, an
       unconditional jmp to 0x8F2FD, and no live edge enters 0x8F2B8..0x8F2F2.
       Its surviving copy of the compare at 0x8F2DE reads `cmp ...,6`, not 3.
       CoM 1 replaced 0x8F2DB..0x8F2F8 with `nop` fill. */

    /* 131:0x8F2FF  160:0x8F2FF  com1:0x8F2FB */
#if BUILD == MOM131
    bu->hits = BU_HitPoints(si);                           /* store 131:0x8F306 */
#else
    {   uint32_t hit_result = BU_HitPoints(si);
        bu->hits = (uint8_t)hit_result;                    /* 160:0x8F2F3, via 0x8F306 jump;
                                                              com1:0x8F302 */
        bu->Gold_Hits = (uint8_t)(hit_result >> 16);       /* 160:0x8F2F7  com1:0x8F306 */
    }
#endif

    /* 131:0x8F30A  160:=  com1:= */
}


#if BUILD == COM1
/* ===========================================================================================
 * Set_Mana_Max_From_Table -- constructor-owned CoM 1 near helper.                     [R6.1b]
 *
 * A near routine (`ret`, not `retf`) lying inside CoM 1's assigned extent at 0x8F379-0x8F3A6,
 * which BU_Apply_Specials jumps over at com1:0x8F377. Its only located caller is the battle-unit
 * constructor at com1:0x8EF5F, whose `si` (unit index) and [bp+6] (battle unit) it shares.
 * Its `cs:0x17D7` table resolves to raw 0x8F3A7 in this overlay and holds three type/mana
 * pairs: Angel/24, Apprentices/14 and Djinn/35. The byte-exact segment-base derivation is in
 * R6.1b.evidence.md.
 * =========================================================================================== */
static const uint8_t mana_override_table[] = {        /* com1:0x8F3A7..0x8F3AD */
    COM1_UT_ANGEL,       24,                         /* raw B1 18 */
    COM1_UT_APPRENTICES, 14,                         /* raw 3E 0E */
    COM1_UT_DJINN,       35                          /* raw C3 23 */
};

static void Set_Mana_Max_From_Table(void)             /* com1:0x8F379 */
{
    uint8_t type = _UNITS[si].type;                   /* stride 0x20 via [0x9EC2]  com1:0x8F385 */
    for (int di = 0; di < 5; di += 2) {               /* com1:0x8F394, com1:0x8F397 */
        if (mana_override_table[di] == type) {        /* com1:0x8F38B */
            bu->mana_max = mana_override_table[di + 1]; /* com1:0x8F39A, com1:0x8F3A2 */
            return;                                   /* com1:0x8F3A6 */
        }
    }
    return;                                           /* com1:0x8F399 */
}
#endif


#if BUILD == COM1
/* 35 raw bytes read as level_table[step*7 + field] at com1:0x8FA92. Columns are BATTLE_UNIT
   byte offsets 0x00..0x06. Columns 2 (ranged_type) and 3 (ammo) are zero in every row, so the
   loop's computed-offset write never lands on them.
                                              131:—  160:—  com1:0x8FACA */
static const uint8_t com1_level_bonus_table[COM1_LEVEL_TABLE_ROWS][COM1_LEVEL_TABLE_STRIDE] = {
    /*            melee ranged rtype ammo tohit def resist  raw bytes    131:—  160:—  com1: */
    /* step 0 */ {  1,    1,     0,    0,    0,   0,   1 }, /* 01 01 00 00 00 00 01   0x8FACA */
    /* step 1 */ {  1,    1,     0,    0,    0,   1,   0 }, /* 01 01 00 00 00 01 00   0x8FAD1 */
    /* step 2 */ {  0,    0,     0,    0,    0,   1,   1 }, /* 00 00 00 00 00 01 01   0x8FAD8 */
    /* step 3 */ {  1,    1,     0,    0,    0,   1,   0 }, /* 01 01 00 00 00 01 00   0x8FADF */
    /* step 4 */ {  0,    0,     0,    0,    1,   0,   0 }, /* 00 00 00 00 01 00 00   0x8FAE6 */
};

/* 35 raw bytes jumped over by com1:0x8FB08 and read only by BU_Apply_Hero_Abilities at
   com1:0x8FE74. Indexed by _UNITS[].type; see that site for the word-versus-byte note.
                                              131:—  160:—  com1:0x8FB0A */
static const uint8_t com1_hero_mana_table[35] = {
     0,  0,  5,  0,  6, 10,  0,   /* 00 00 05 00 06 0A 00   131:—  160:—  com1:0x8FB0A */
    10,  0,  0,  5,  0,  7, 24,   /* 0A 00 00 05 00 07 18   131:—  160:—  com1:0x8FB11 */
    18,  9, 15,  0, 15, 10,  0,   /* 12 09 0F 00 0F 0A 00   131:—  160:—  com1:0x8FB18 */
     0,  0, 18,  9,  0,  5, 16,   /* 00 00 12 09 00 05 10   131:—  160:—  com1:0x8FB1F */
     0,  0,  8,  0, 10,  5, 10,   /* 00 00 08 00 0A 05 0A   131:—  160:—  com1:0x8FB26 */
};
#endif

void __far BU_Apply_Level_Bonus(int16_t unit_idx, struct s_BATTLE_UNIT __far *bu)
{
    int16_t di;                 /* unit index, kept in DI     [bp+6] */
    int16_t si;                 /* effective level, kept in SI       */
#if BUILD == COM1
    int16_t cx;                 /* Heroism floor / level step        */
    int16_t dx;                 /* BATTLE_UNIT byte-field index 0..6 */
    int16_t owner;
    uint8_t al;                 /* table cell                        */
#endif

    /* 131:0x8F886  160:=  com1:0x8F886 */
    di = unit_idx;

    /* _UNITS via far ptr [0x9EC2], stride 0x20 (`shl ax,5`), `cbw` on the byte.
       131:0x8F889, 0x8F895, 0x8F899  160:=  com1:0x8F889, 0x8F895, 0x8F899 */
    si = _UNITS[di].Level;

#if BUILD == MOM131 || BUILD == CP160
    /* The 32-bit test is emitted as `and dx,0` on the low word at +0x18 and `and ax,0x100`
       on the high word at +0x1A, i.e. mask 0x01000000.
       131:0x8F8A8, 0x8F8B0, 0x8F8B3, jump 0x8F8B8 -> 0x8F8CF  160:=  com1:— */
    if ((_UNITS[di].enchantments & UE_HEROISM)
     /* Same mask over bu->enchantments, low word +0x3A and high word +0x3C.
        131:0x8F8BA, 0x8F8C5, 0x8F8C8, jump 0x8F8CD -> 0x8F8D7  160:=  com1:— */
     || (bu->enchantments & UE_HEROISM)) {
        /* 131:0x8F8CF, jump 0x8F8D2 -> 0x8F8D7  160:=  com1:— */
        if (si < 3)
            si = 3;                     /* 131:0x8F8D4  160:=  com1:— */
    }
#endif

#if BUILD == COM1
    /* Same 0x01000000 bit, tested as one word against the high half only.
       131:—  160:—  com1:0x8F89C, jump 0x8F8A2 -> 0x8F8B3 */
    if ((_UNITS[di].enchantments & UE_HEROISM)
     /* ES:BX is stacked around the battle-unit load and restored at 0x8F8AF/0x8F8B0.
        131:—  160:—  com1:0x8F8A4, 0x8F8A9, jump 0x8F8B1 -> 0x8F8E3 */
     || (bu->enchantments & UE_HEROISM)) {
        cx = 3;                                             /* 131:—  160:—  com1:0x8F8B3 */
        /* Unsigned compare.   131:—  160:—  com1:0x8F8B6, jump 0x8F8BB -> 0x8F8DB */
        if (_UNITS[di].type < COM1_UNITTYPE_NORMAL_CEILING) {
            /* `cbw` then owner * 0x4C8.   131:—  160:—  com1:0x8F8BD, 0x8F8C1, 0x8F8C2 */
            owner = _UNITS[di].owner_idx;
            /* [bx-0x60D1].   131:—  160:—  com1:0x8F8CA, jump 0x8F8CF -> 0x8F8D2 */
            if (players[owner].warlord > 0)
                cx++;                                       /* 131:—  160:—  com1:0x8F8D1 */
            /* [bx-0x5CA3].   131:—  160:—  com1:0x8F8D2, jump 0x8F8D7 -> 0x8F8DA */
            if (players[owner].Globals[OE_CRUSADE] > 0)
                cx++;                                       /* 131:—  160:—  com1:0x8F8D9 */
        }
        /* 131:—  160:—  com1:0x8F8DB, jump 0x8F8DD -> 0x8F8E1 */
        if (si < cx)
            si = cx;                                        /* 131:—  160:—  com1:0x8F8DF */
        /* Falls into the shared write-back through `jmp 0x8F8EC`.
           131:—  160:—  com1:0x8F8E1, 0x8F8EC, 0x8F8EE */
        _UNITS[di].Level = (int8_t)si;
    /* Unsigned compare; below the ceiling the write-back is skipped entirely.
       131:—  160:—  com1:0x8F8E3, jump 0x8F8E8 -> 0x8F8F2 */
    } else if (_UNITS[di].type >= COM1_UNITTYPE_NORMAL_CEILING) {
        si = 0;                                             /* 131:—  160:—  com1:0x8F8EA */
        /* The same two instructions as the branch above, reached by fallthrough.
           131:—  160:—  com1:0x8F8EC, 0x8F8EE */
        _UNITS[di].Level = (int8_t)si;
    }
    /* Five `nop`, the fill left where removed code stood; executed.
       131:—  160:—  com1:0x8F8F2 */
#endif

    /* Heroes take the nine-step ladder, everything else the six-step one; Hero_Slot is -1
       for a non-hero. The `jg` takes the hero path, so the `jmp` is the normal one.
       131:0x8F8D7, 0x8F8E3, jump 0x8F8E8 -> 0x8F8ED  160:=  com1:0x8F8F7, jump 0x8F8FC -> 0x8F901 */
    if (_UNITS[di].Hero_Slot <= HERO_SLOT_NONE)
        goto normal_ladder;         /* 131:0x8F8EA jmp 0x8FA80  160:=  com1:0x8F8FE jmp 0x8FA80 */

    /* ---- hero ladder, steps 0..7 --------------------------------------------------- */

    /* 131:0x8F8ED, jump 0x8F8EF -> 0x8F91F  160:=  com1:0x8F901, jump 0x8F903 -> 0x8F933 */
    if (si > 0) {
        bu->resist++;                       /* 131:0x8F8F4  160:=  com1:0x8F908 */
        /* 131:0x8F8FB, jump 0x8F900 -> 0x8F909, write 0x8F905  160:=
           com1:0x8F90F, jump 0x8F914 -> 0x8F91D, write 0x8F919 */
        if (bu->ranged > 0) bu->ranged++;
        /* 131:0x8F90C, jump 0x8F910 -> 0x8F918, write 0x8F915  160:=
           com1:0x8F920, jump 0x8F924 -> 0x8F92C, write 0x8F929 */
        if (bu->melee > 0) bu->melee++;
#if BUILD == MOM131 || BUILD == CP160
        bu->defense++;                      /* 131:0x8F91B  160:=  com1:— */
#endif
        /* CoM 1 leaves a dead `les` and four `nop` where that increment stood.
           131:—  160:—  com1:0x8F92C, 0x8F92F */
    }

    /* 131:0x8F91F, jump 0x8F922 -> 0x8F952  160:=  com1:0x8F933, jump 0x8F936 -> 0x8F952 */
    if (si > 1) {
#if BUILD == MOM131 || BUILD == CP160
        bu->tohit++;                        /* 131:0x8F927  160:=  com1:— */
        bu->resist++;                       /* 131:0x8F92E  160:=  com1:— */
        /* 131:0x8F935, jump 0x8F93A -> 0x8F943, write 0x8F93F  160:=  com1:— */
        if (bu->ranged > 0) bu->ranged++;
#else
        /* Nop fill 0x8F93F..0x8F942.   131:—  160:—  com1:0x8F93B, 0x8F93F */
        bu->defense++;
#endif
        /* 131:0x8F946, jump 0x8F94A -> 0x8F952, write 0x8F94F  160:=
           com1:0x8F946, jump 0x8F94A -> 0x8F952, write 0x8F94F */
        if (bu->melee > 0) bu->melee++;
    }

    /* 131:0x8F952, jump 0x8F955 -> 0x8F985  160:=  com1:0x8F952, jump 0x8F955 -> 0x8F985 */
    if (si > 2) {
        bu->resist++;                       /* 131:0x8F95A  160:=  com1:0x8F95A */
        /* 131:0x8F961, jump 0x8F966 -> 0x8F96F, write 0x8F96B  160:=
           com1:0x8F961, jump 0x8F966 -> 0x8F96F, write 0x8F96B */
        if (bu->ranged > 0) bu->ranged++;
        /* 131:0x8F972, jump 0x8F976 -> 0x8F97E, write 0x8F97B  160:=
           com1:0x8F972, jump 0x8F976 -> 0x8F97E, write 0x8F97B */
        if (bu->melee > 0) bu->melee++;
#if BUILD == MOM131 || BUILD == CP160
        bu->defense++;                      /* 131:0x8F981  160:=  com1:— */
#endif
        /* Four `nop`.   131:—  160:—  com1:0x8F981 */
    }

    /* 131:0x8F985, jump 0x8F988 -> 0x8F9B1  160:=  com1:0x8F985, jump 0x8F988 -> 0x8F9B1 */
    if (si > 3) {
#if BUILD == MOM131 || BUILD == CP160
        bu->resist++;                       /* 131:0x8F98D  160:=  com1:— */
        /* 131:0x8F994, jump 0x8F999 -> 0x8F9A2, write 0x8F99E  160:=  com1:— */
        if (bu->ranged > 0) bu->ranged++;
#else
        /* Same three opcode bytes as 1.31's `resist++` with the displacement changed from
           0x06 to 0x04 at 0x8F990; nop fill 0x8F991..0x8F9A1.
           131:—  160:—  com1:0x8F98D, 0x8F991 */
        bu->tohit++;
#endif
        /* 131:0x8F9A5, jump 0x8F9A9 -> 0x8F9B1, write 0x8F9AE  160:=
           com1:0x8F9A5, jump 0x8F9A9 -> 0x8F9B1, write 0x8F9AE */
        if (bu->melee > 0) bu->melee++;
    }

    /* 131:0x8F9B1, jump 0x8F9B4 -> 0x8F9EB  160:=  com1:0x8F9B1, jump 0x8F9B4 -> 0x8F9EB */
    if (si > 4) {
#if BUILD == MOM131 || BUILD == CP160
        bu->tohit++;                        /* 131:0x8F9B9  160:=  com1:— */
#endif
        /* Dead `les` at 0x8F9B6 then four `nop`.   131:—  160:—  com1:0x8F9B9 */
        bu->resist++;                       /* 131:0x8F9C0  160:=  com1:0x8F9C0 */
        /* 131:0x8F9C7, jump 0x8F9CC -> 0x8F9D5, write 0x8F9D1  160:=
           com1:0x8F9C7, jump 0x8F9CC -> 0x8F9D5, write 0x8F9D1 */
        if (bu->ranged > 0) bu->ranged++;
        /* 131:0x8F9D8, jump 0x8F9DC -> 0x8F9E4, write 0x8F9E1  160:=
           com1:0x8F9D8, jump 0x8F9DC -> 0x8F9E4, write 0x8F9E1 */
        if (bu->melee > 0) bu->melee++;
#if BUILD == MOM131 || BUILD == CP160
        bu->defense++;                      /* 131:0x8F9E7  160:=  com1:— */
#endif
        /* Four `nop`.   131:—  160:—  com1:0x8F9E7 */
    }

    /* 131:0x8F9EB, jump 0x8F9EE -> 0x8FA17  160:=  com1:0x8F9EB, jump 0x8F9EE -> 0x8FA17 */
    if (si > 5) {
#if BUILD == MOM131 || BUILD == CP160
        bu->resist++;                       /* 131:0x8F9F3  160:=  com1:— */
        /* 131:0x8F9FA, jump 0x8F9FF -> 0x8FA08, write 0x8FA04  160:=  com1:— */
        if (bu->ranged > 0) bu->ranged++;
#else
        /* Displacement 0x06 -> 0x05 at 0x8F9F6; nop fill 0x8F9F7..0x8FA07.
           131:—  160:—  com1:0x8F9F3, 0x8F9F7 */
        bu->defense++;
#endif
        /* 131:0x8FA0B, jump 0x8FA0F -> 0x8FA17, write 0x8FA14  160:=
           com1:0x8FA0B, jump 0x8FA0F -> 0x8FA17, write 0x8FA14 */
        if (bu->melee > 0) bu->melee++;
    }

    /* 131:0x8FA17, jump 0x8FA1A -> 0x8FA4A  160:=  com1:0x8FA17, jump 0x8FA1A -> 0x8FA4A */
    if (si > 6) {
        bu->resist++;                       /* 131:0x8FA1F  160:=  com1:0x8FA1F */
        /* 131:0x8FA26, jump 0x8FA2B -> 0x8FA34, write 0x8FA30  160:=
           com1:0x8FA26, jump 0x8FA2B -> 0x8FA34, write 0x8FA30 */
        if (bu->ranged > 0) bu->ranged++;
        /* 131:0x8FA37, jump 0x8FA3B -> 0x8FA43, write 0x8FA40  160:=
           com1:0x8FA37, jump 0x8FA3B -> 0x8FA43, write 0x8FA40 */
        if (bu->melee > 0) bu->melee++;
#if BUILD == MOM131 || BUILD == CP160
        bu->defense++;                      /* 131:0x8FA46  160:=  com1:— */
#endif
        /* Four `nop`.   131:—  160:—  com1:0x8FA46 */
    }

    /* 131:0x8FA4A, jump 0x8FA4D -> 0x8FA7D  160:=  com1:0x8FA4A, jump 0x8FA4D -> 0x8FA7D */
    if (si > 7) {
        bu->tohit++;                        /* 131:0x8FA52  160:=  com1:0x8FA52 */
#if BUILD == MOM131 || BUILD == CP160
        bu->resist++;                       /* 131:0x8FA59  160:=  com1:— */
        /* 131:0x8FA60, jump 0x8FA65 -> 0x8FA6E, write 0x8FA6A  160:=  com1:— */
        if (bu->ranged > 0) bu->ranged++;
#endif
        /* Dead `les` at 0x8FA56 then 21 `nop`.   131:—  160:—  com1:0x8FA56, 0x8FA59 */
        /* 131:0x8FA71, jump 0x8FA75 -> 0x8FA7D, write 0x8FA7A  160:=
           com1:0x8FA71, jump 0x8FA75 -> 0x8FA7D, write 0x8FA7A */
        if (bu->melee > 0) bu->melee++;
    }
    goto done;      /* 131:0x8FA7D jmp 0x8FB3E  160:=  com1:0x8FA7D jmp 0x8FB3E */

    /* ---- normal ladder ------------------------------------------------------------- */
normal_ladder:

#if BUILD == MOM131 || BUILD == CP160
    /* 131:0x8FA80, jump 0x8FA82 -> 0x8FAAB  160:=  com1:— */
    if (si > 0) {
        bu->resist++;                       /* 131:0x8FA87  160:=  com1:— */
        /* 131:0x8FA8E, jump 0x8FA93 -> 0x8FA9C, write 0x8FA98  160:=  com1:— */
        if (bu->ranged > 0) bu->ranged++;
        /* 131:0x8FA9F, jump 0x8FAA3 -> 0x8FAAB, write 0x8FAA8  160:=  com1:— */
        if (bu->melee > 0) bu->melee++;
    }
    /* 131:0x8FAAB, jump 0x8FAAE -> 0x8FABE  160:=  com1:— */
    if (si > 1) {
        bu->resist++;                       /* 131:0x8FAB3  160:=  com1:— */
        bu->defense++;                      /* 131:0x8FABA  160:=  com1:— */
    }
    /* 131:0x8FABE, jump 0x8FAC1 -> 0x8FAF1  160:=  com1:— */
    if (si > 2) {
        bu->tohit++;                        /* 131:0x8FAC6  160:=  com1:— */
        bu->resist++;                       /* 131:0x8FACD  160:=  com1:— */
        /* 131:0x8FAD4, jump 0x8FAD9 -> 0x8FAE2, write 0x8FADE  160:=  com1:— */
        if (bu->ranged > 0) bu->ranged++;
        /* 131:0x8FAE5, jump 0x8FAE9 -> 0x8FAF1, write 0x8FAEE  160:=  com1:— */
        if (bu->melee > 0) bu->melee++;
    }
    /* 131:0x8FAF1, jump 0x8FAF4 -> 0x8FB0B  160:=  com1:— */
    if (si > 3) {
        bu->tohit++;                        /* 131:0x8FAF9  160:=  com1:— */
        bu->resist++;                       /* 131:0x8FB00  160:=  com1:— */
        bu->defense++;                      /* 131:0x8FB07  160:=  com1:— */
    }
    /* 131:0x8FB0B, jump 0x8FB0E -> 0x8FB3E  160:=  com1:— */
    if (si > 4) {
        bu->tohit++;                        /* 131:0x8FB13  160:=  com1:— */
        bu->resist++;                       /* 131:0x8FB1A  160:=  com1:— */
        /* 131:0x8FB21, jump 0x8FB26 -> 0x8FB2F, write 0x8FB2B  160:=  com1:— */
        if (bu->ranged > 0) bu->ranged++;
        /* 131:0x8FB32, jump 0x8FB36 -> 0x8FB3E, write 0x8FB3B  160:=  com1:— */
        if (bu->melee > 0) bu->melee++;
    }
#endif

#if BUILD == COM1
    /* The same six-level ladder rewritten as a table walk. `cx` is the 0-based level step,
       `dx` the BATTLE_UNIT byte-field index. The binary tests only `cx < si`; there is no
       local upper-bound check against the table's five rows.
       131:—  160:—  com1:0x8FA80, 0x8FA82, jump 0x8FA84 -> 0x8FAED, 0x8FAC7, 0x8FAC8 jmp 0x8FA82 */
    for (cx = 0; cx < si; cx++) {
        /* 131:—  160:—  com1:0x8FA86, 0x8FAC1, 0x8FAC2, jump 0x8FAC5 -> 0x8FA88 */
        for (dx = 0; dx <= 6; dx++) {
            /* cx*7 via the 8-bit `imul bl`, then + dx, then the CS-relative table read.
               131:—  160:—  com1:0x8FA88, 0x8FA8C, 0x8FA8E, 0x8FA92 */
            al = com1_level_bonus_table[cx][dx];
            /* The battle-unit far pointer is reloaded every iteration.
               131:—  160:—  com1:0x8FA97 */

            /* Ranged types at or above raw 100 take the ranged step only at cx == 1. The
               compare is signed against 100 with `jl`, so the predicate is `>= 100`: thrown,
               both breaths and all three gazes (see the ranged-type block above). The gate is
               written as the numeric predicate because it has no upper bound.
               131:—  160:—  com1:0x8FA9A, jump 0x8FA9D -> 0x8FAAB */
            if (dx == 1
             /* Signed compare against RAT_THROWN.
                131:—  160:—  com1:0x8FA9F, jump 0x8FAA4 -> 0x8FAAB */
             && bu->ranged_type >= RAT_THROWN
             /* 131:—  160:—  com1:0x8FAA6, jump 0x8FAA9 -> 0x8FAC1 */
             && cx != 1)
                continue;

            /* The write target is bu + dx, a computed byte offset.
               131:—  160:—  com1:0x8FAAB, 0x8FAAD, jump 0x8FAB0 -> 0x8FABA */
            if (dx <= 1) {
                /* 131:—  160:—  com1:0x8FAB2, jump 0x8FAB6 -> 0x8FABA */
                if (((int8_t __far *)bu)[dx] <= 0)
                    continue;               /* 131:—  160:—  com1:0x8FAB8 jmp 0x8FAC1 */
            }
            /* 131:—  160:—  com1:0x8FABA, jump 0x8FABC -> 0x8FAC1 */
            if (al == 0)
                continue;
            ((int8_t __far *)bu)[dx]++;     /* 131:—  160:—  com1:0x8FABE */
        }
    }
    /* 27 `nop` reached by com1:0x8FA84, running into the `jmp 0x8FB2D` that skips
       com1_hero_mana_table into a further 17 `nop`. All three are executed, not padding.
       131:—  160:—  com1:0x8FAED, 0x8FB08, 0x8FB2D */
#endif

done:
    return;     /* epilogue.   131:0x8FB3E, retf 0x8FB41  160:=  com1:0x8FB3E, retf 0x8FB41 */
}


/* ---------------------------------------------------------------------------------------
 * BU_Apply_Hero_Abilities(unit_idx, bu) — 0x8FB42..0x8FF09, all three builds.     [R6.1f]
 *
 * Far routine, `retf` at 0x8FF08 in all three builds. Arguments are [bp+6] = int16 unit
 * index and [bp+8] = far BATTLE_UNIT*. Called from the constructor's hero block at
 * mom131/mom160:0x8EFB7.. and com1:0x8EF70.. (R6.1b). No callees.
 *
 * Every block re-derives `_HEROES2[owner]->heroes[type]` from scratch; those eleven
 * re-derivations are the block-head addresses cited below. `owner` and `type` are read once,
 * into SI and DI, and never rewritten.
 * ------------------------------------------------------------------------------------- */

void __far BU_Apply_Hero_Abilities(int16_t unit_idx, struct s_BATTLE_UNIT __far *bu)
{
    int16_t owner;              /* SI: _UNITS[].owner_idx, sign-extended by `cbw`   */
    uint16_t type;              /* DI: _UNITS[].type, zero-extended by `mov ah,0`   */
    struct s_HERO __far *hero;  /* _HEROES2[owner]->heroes[type]                    */
    int16_t v;

    /* 131:0x8FB47, 0x8FB54, 0x8FB58  160:=  com1:0x8FB47, 0x8FB54, 0x8FB58 */
    owner = _UNITS[unit_idx].owner_idx;

    /* Zero-extended, unlike owner.
       131:0x8FB5B, 0x8FB68, 0x8FB6C  160:=  com1:0x8FB5B, 0x8FB68, 0x8FB6C */
    type = _UNITS[unit_idx].type;

    /* -- HSA_NOBLE, or the owner's Famous retort, zeroes upkeep ------------------------ */
    /* _HEROES2 at [0x9232] indexed owner*4, record stride 12 indexed by type.
       131:0x8FB70, 0x8FB76, 0x8FB7C  160:=  com1:0x8FB70, 0x8FB76, 0x8FB7C */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FB83, 0x8FB8B, 0x8FB8E, jump 0x8FB93 -> 0x8FBA5  160:=
       com1:0x8FB83, 0x8FB8B, 0x8FB8E, jump 0x8FB93 -> 0x8FBA5 */
    if ((hero->abilities & HSA_NOBLE)
     /* owner * 0x4C8, then [bx-0x60C5].
        131:0x8FB95, 0x8FB9E, jump 0x8FBA3 -> 0x8FBAD  160:=
        com1:0x8FB95, 0x8FB9E, jump 0x8FBA3 -> 0x8FBAD */
     || players[owner].famous > 0) {
        bu->upkeep = 0;     /* 131:0x8FBA5, 0x8FBA8  160:=  com1:0x8FBA5, 0x8FBA8 */
    }

    /* -- HSA_AGILITY: +1 defence per level --------------------------------------------- */
    /* 131:0x8FBAD, 0x8FBB3, 0x8FBB9  160:=  com1:0x8FBAD, 0x8FBB3, 0x8FBB9 */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FBC0, 0x8FBC8, 0x8FBCB, jump 0x8FBD0 -> 0x8FBF3  160:=
       com1:0x8FBC0, 0x8FBC8, 0x8FBCB, jump 0x8FBD0 -> 0x8FBF3 */
    if (hero->abilities & HSA_AGILITY) {
        /* Level is read as a raw byte and added without sign extension.
           131:0x8FBD2, 0x8FBDF, 0x8FBE6, 0x8FBEA, write 0x8FBEF  160:=
           com1:0x8FBD2, 0x8FBDF, 0x8FBE6, 0x8FBEA, write 0x8FBEF */
        bu->defense = (int8_t)((uint8_t)_UNITS[unit_idx].Level + bu->defense + 1);
    }

    /* -- HSA_AGILITY2: +3/2 defence per level ------------------------------------------ */
    /* 131:0x8FBF3, 0x8FBF9, 0x8FBFF  160:=  com1:0x8FBF3, 0x8FBF9, 0x8FBFF */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FC06, 0x8FC0E, 0x8FC11, jump 0x8FC16 -> 0x8FC45  160:=
       com1:0x8FC06, 0x8FC0E, 0x8FC11, jump 0x8FC16 -> 0x8FC45 */
    if (hero->abilities & HSA_AGILITY2) {
        /* `cbw` at 0x8FC29.   131:0x8FC18, 0x8FC25, 0x8FC29  160:=
           com1:0x8FC18, 0x8FC25, 0x8FC29 */
        v = _UNITS[unit_idx].Level;
        /* 131:0x8FC2A, 0x8FC2B, 0x8FC2E  160:=  com1:0x8FC2A, 0x8FC2B, 0x8FC2E */
        v = (int16_t)((v + 1) * 3);
        /* `cwd`/`sub ax,dx`/`sar ax,1` — signed, truncating toward zero.
           131:0x8FC30, 0x8FC31, 0x8FC33  160:=  com1:0x8FC30, 0x8FC31, 0x8FC33 */
        v = v / 2;
        /* 131:0x8FC35, 0x8FC38, 0x8FC3C, write 0x8FC41  160:=
           com1:0x8FC35, 0x8FC38, 0x8FC3C, write 0x8FC41 */
        bu->defense = (int8_t)(bu->defense + v);
    }

    /* -- HSA_BLADEMASTER: to-hit ------------------------------------------------------- */
    /* 131:0x8FC45, 0x8FC4B, 0x8FC51  160:=  com1:0x8FC45, 0x8FC4B, 0x8FC51 */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FC58, 0x8FC60, 0x8FC63, jump 0x8FC68 -> 0x8FC92  160:=
       com1:0x8FC58, 0x8FC60, 0x8FC63, jump 0x8FC68 -> 0x8FC92 */
    if (hero->abilities & HSA_BLADEMASTER) {
        /* `cbw` at 0x8FC7B, `inc ax` at 0x8FC7C.
           131:0x8FC6A, 0x8FC77, 0x8FC7B, 0x8FC7C  160:=
           com1:0x8FC6A, 0x8FC77, 0x8FC7B, 0x8FC7C */
        v = _UNITS[unit_idx].Level + 1;
#if BUILD == MOM131 || BUILD == CP160
        /* `cwd`/`sub ax,dx`/`sar ax,1`.   131:0x8FC7D, 0x8FC7E, 0x8FC80  160:=  com1:— */
        v = v / 2;
        /* 131:0x8FC82, 0x8FC85, 0x8FC89, write 0x8FC8E  160:=  com1:— */
        bu->tohit = (int8_t)(bu->tohit + v);
#else
        /* `div cl` takes the **full 16-bit AX** as its dividend — the `cbw`+`inc` result
           above, not AL — and returns the quotient in AL. It is unsigned, so a negative
           Level divides as a large unsigned value; from Level <= -2, `cbw` yields 0xFFFE
           and the quotient exceeds 0xFF, which raises the divide-error interrupt rather
           than truncating. For Level >= -1 the result equals the byte-wide reading.
           131:—  160:—  com1:0x8FC7D, 0x8FC7F */
        v = (uint16_t)v / 3u;
        /* `add byte es:[bx+4],al`, an add-to-memory where 1.31 loads and stores;
           nop fill 0x8FC88..0x8FC91.   131:—  160:—  com1:0x8FC81, write 0x8FC84, 0x8FC88 */
        bu->tohit += (int8_t)v;
#endif
    }

    /* -- HSA_BLADEMASTER2: to-hit ------------------------------------------------------ */
    /* 131:0x8FC92, 0x8FC98, 0x8FC9E  160:=  com1:0x8FC92, 0x8FC98, 0x8FC9E */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FCA5, 0x8FCAD, 0x8FCB1, jump 0x8FCB6 -> 0x8FCE6  160:=
       com1:0x8FCA5, 0x8FCAD, 0x8FCB1, jump 0x8FCB6 -> 0x8FCE6 */
    if (hero->abilities & HSA_BLADEMASTER2) {
        /* `cbw` at 0x8FCC9.   131:0x8FCB8, 0x8FCC5, 0x8FCC9, 0x8FCCA, 0x8FCCB  160:=
           com1:0x8FCB8, 0x8FCC5, 0x8FCC9, 0x8FCCA, 0x8FCCB */
        v = (int16_t)((_UNITS[unit_idx].Level + 1) * 3);
#if BUILD == MOM131 || BUILD == CP160
        /* `mov bx,4`/`cwd`/`idiv bx`.   131:0x8FCD0, 0x8FCD3, 0x8FCD4  160:=  com1:— */
        v = v / 4;
#else
        /* `mov bx,6`; the single changed byte is the immediate at 0x8FCD1.
           131:—  160:—  com1:0x8FCD0, 0x8FCD3, 0x8FCD4 */
        v = v / 6;
#endif
        /* 131:0x8FCD6, 0x8FCD9, 0x8FCDD, write 0x8FCE2  160:=
           com1:0x8FCD6, 0x8FCD9, 0x8FCDD, write 0x8FCE2 */
        bu->tohit = (int8_t)(bu->tohit + v);
    }

    /* -- HSA_MIGHT: +1 melee per level -------------------------------------------------- */
    /* 131:0x8FCE6, 0x8FCEC, 0x8FCF2  160:=  com1:0x8FCE6, 0x8FCEC, 0x8FCF2 */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FCF9, 0x8FD01, 0x8FD05, jump 0x8FD0A -> 0x8FD2B  160:=
       com1:0x8FCF9, 0x8FD01, 0x8FD05, jump 0x8FD0A -> 0x8FD2B */
    if (hero->abilities & HSA_MIGHT) {
        /* 131:0x8FD0C, 0x8FD19, 0x8FD20, 0x8FD23, write 0x8FD28  160:=
           com1:0x8FD0C, 0x8FD19, 0x8FD20, 0x8FD23, write 0x8FD28 */
        bu->melee = (int8_t)((uint8_t)_UNITS[unit_idx].Level + bu->melee + 1);
    }

    /* -- HSA_MIGHT2: +3/2 melee per level ----------------------------------------------- */
    /* 131:0x8FD2B, 0x8FD31, 0x8FD37  160:=  com1:0x8FD2B, 0x8FD31, 0x8FD37 */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FD3E, 0x8FD46, 0x8FD49, jump 0x8FD4E -> 0x8FD7B  160:=
       com1:0x8FD3E, 0x8FD46, 0x8FD49, jump 0x8FD4E -> 0x8FD7B */
    if (hero->abilities & HSA_MIGHT2) {
        /* `cbw` 0x8FD61, `inc ax` 0x8FD62, `imul 3` 0x8FD63, `cwd`/`sub`/`sar` 0x8FD68.
           131:0x8FD50, 0x8FD5D, 0x8FD61, 0x8FD63, 0x8FD68  160:=
           com1:0x8FD50, 0x8FD5D, 0x8FD61, 0x8FD63, 0x8FD68 */
        v = (int16_t)((_UNITS[unit_idx].Level + 1) * 3) / 2;
        /* 131:0x8FD6D, 0x8FD70, 0x8FD73, write 0x8FD78  160:=
           com1:0x8FD6D, 0x8FD70, 0x8FD73, write 0x8FD78 */
        bu->melee = (int8_t)(bu->melee + v);
    }

    /* -- HSA_ARCANE_POWER: +1 magic ranged per level ------------------------------------ */
    /* 131:0x8FD7B, 0x8FD81, 0x8FD87  160:=  com1:0x8FD7B, 0x8FD81, 0x8FD87 */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FD8E, 0x8FD96, 0x8FD99, jump 0x8FD9E -> 0x8FDD4  160:=
       com1:0x8FD8E, 0x8FD96, 0x8FD99, jump 0x8FD9E -> 0x8FDD4 */
    if (hero->abilities & HSA_ARCANE_POWER) {
        /* `cbw` 0x8FDA7, `mov bx,10`/`cwd`/`idiv bx` 0x8FDA8, `cmp ax,3` 0x8FDAE.
           131:0x8FDA0, 0x8FDA3, 0x8FDA7, 0x8FDA8, 0x8FDAE, jump 0x8FDB1 -> 0x8FDD4  160:=
           com1:0x8FDA0, 0x8FDA3, 0x8FDA7, 0x8FDA8, 0x8FDAE, jump 0x8FDB1 -> 0x8FDD4 */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MAGIC) {
            /* 131:0x8FDB3, 0x8FDC0, 0x8FDC7, 0x8FDCB, write 0x8FDD0  160:=
               com1:0x8FDB3, 0x8FDC0, 0x8FDC7, 0x8FDCB, write 0x8FDD0 */
            bu->ranged = (int8_t)((uint8_t)_UNITS[unit_idx].Level + bu->ranged + 1);
        }
    }

    /* -- HSA_ARCANE_POWER2: +3/2 magic ranged per level --------------------------------- */
    /* 131:0x8FDD4, 0x8FDDA, 0x8FDE0  160:=  com1:0x8FDD4, 0x8FDDA, 0x8FDE0 */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FDE7, 0x8FDEF, 0x8FDF2, jump 0x8FDF7 -> 0x8FE39  160:=
       com1:0x8FDE7, 0x8FDEF, 0x8FDF2, jump 0x8FDF7 -> 0x8FE39 */
    if (hero->abilities & HSA_ARCANE_POWER2) {
        /* 131:0x8FDF9, 0x8FDFC, 0x8FE00, 0x8FE01, 0x8FE07, jump 0x8FE0A -> 0x8FE39  160:=
           com1:0x8FDF9, 0x8FDFC, 0x8FE00, 0x8FE01, 0x8FE07, jump 0x8FE0A -> 0x8FE39 */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MAGIC) {
            /* `cwd` at 0x8FE24, `sub ax,dx` at 0x8FE25, `sar ax,1` at 0x8FE27.
               131:0x8FE0C, 0x8FE19, 0x8FE1D, 0x8FE1F, 0x8FE24  160:=
               com1:0x8FE0C, 0x8FE19, 0x8FE1D, 0x8FE1F, 0x8FE24 */
            v = (int16_t)((_UNITS[unit_idx].Level + 1) * 3) / 2;
            /* 131:0x8FE29, 0x8FE2C, 0x8FE30, write 0x8FE35  160:=
               com1:0x8FE29, 0x8FE2C, 0x8FE30, write 0x8FE35 */
            bu->ranged = (int8_t)(bu->ranged + v);
        }
    }

    /* -- Casting_Skill -> mana_max ------------------------------------------------------ */
    /* 131:0x8FE39, 0x8FE3F, 0x8FE45  160:=  com1:0x8FE39, 0x8FE3F, 0x8FE45 */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FE4C, jump 0x8FE51 -> 0x8FE98  160:=  com1:0x8FE4C, jump 0x8FE51 -> 0x8FE98 */
    if (hero->Casting_Skill > 0) {
#if BUILD == MOM131 || BUILD == CP160
        /* 1.31 re-derives the hero pointer a further time before the read; `cbw` 0x8FE6A,
           `inc ax` 0x8FE6B.
           131:0x8FE53, 0x8FE59, 0x8FE5F, 0x8FE66, 0x8FE6A, 0x8FE6B  160:=  com1:— */
        v = hero->Casting_Skill + 1;
        /* _UNITS is reloaded; AX is stacked across it at 0x8FE79/0x8FE82.
           131:0x8FE6C, 0x8FE79, 0x8FE7A, 0x8FE7E  160:=  com1:—;
           131:0x8FE7F, 0x8FE80, 0x8FE82, 0x8FE83  160:=  com1:— */
        v = v * (_UNITS[unit_idx].Level + 1);
        /* `imul 5` then `cwd`/`sub ax,dx`/`sar ax,1`.
           131:0x8FE85, 0x8FE88, 0x8FE8A, 0x8FE8B, 0x8FE8D  160:=  com1:— */
        v = (v * 5) / 2;
        bu->mana_max = (int8_t)v;   /* 131:0x8FE8F, write 0x8FE92  160:=  com1:— */
#else
        /* CoM 1 reads through the pointer the block head already built — the 0x13-byte
           re-derivation 1.31 emits here is gone, which is what funds the rewrite. 1.31's
           `inc ax` becomes the two `nop` at 0x8FE58.
           131:—  160:—  com1:0x8FE53, 0x8FE57, 0x8FE58 */
        v = hero->Casting_Skill;
        /* _UNITS reload, then `cbw` 0x8FE6C and two `inc ax` at 0x8FE6D/0x8FE6E.
           131:—  160:—  com1:0x8FE5A, 0x8FE67, 0x8FE68, 0x8FE6C, 0x8FE6D, 0x8FE6E, 0x8FE72 */
        v = v * (_UNITS[unit_idx].Level + 2);
        /* `add ax, word cs:[di+0x1F3A]`. The read is 16-bit at a byte index, so it also
           pulls table[type+1] into AH; only AL is stored below, so the effective addend is
           the single byte at [type]. At type 34 the high byte is the `nop` at 0x8FB2D.
           Nop fill 0x8FE79..0x8FE8E.   131:—  160:—  com1:0x8FE74, 0x8FE79 */
        v += com1_hero_mana_table[type];
        bu->mana_max = (int8_t)v;   /* 131:—  160:—  com1:0x8FE8F, write 0x8FE92 */
#endif
        /* 131:0x8FE96 jmp 0x8FEA0  160:=  com1:0x8FE96 jmp 0x8FEA0 */
    } else {
        bu->mana_max = 0;           /* 131:0x8FE98, write 0x8FE9B  160:=
                                       com1:0x8FE98, write 0x8FE9B */
    }

    /* -- HSA_LUCKY ---------------------------------------------------------------------- */
    /* 131:0x8FEA0, 0x8FEA6, 0x8FEAC  160:=  com1:0x8FEA0, 0x8FEA6, 0x8FEAC */
    hero = &_HEROES2[owner]->heroes[type];
    /* 131:0x8FEB3, 0x8FEBB, 0x8FEBE, jump 0x8FEC3 -> 0x8FF05  160:=
       com1:0x8FEB3, 0x8FEBB, 0x8FEBE, jump 0x8FEC3 -> 0x8FF05 */
    if (hero->abilities & HSA_LUCKY) {
#if BUILD == MOM131 || BUILD == CP160
        /* 131:0x8FEC5, 0x8FEC8, 0x8FECC, write 0x8FED1  160:=  com1:— */
        bu->tohit = (int8_t)(bu->tohit + 1);
        /* 131:0x8FED5, 0x8FED8, 0x8FEDC, write 0x8FEE1  160:=  com1:— */
        bu->toblock = (int8_t)(bu->toblock + 1);
        /* 131:0x8FEE5, 0x8FEE8, 0x8FEEC, write 0x8FEF1  160:=  com1:— */
        bu->resist = (int8_t)(bu->resist + 1);
        /* 131:0x8FEF5, 0x8FEF8, 0x8FEFC, write 0x8FF01  160:=  com1:— */
        bu->Gold_Resist = (int8_t)(bu->Gold_Resist + 1);
#else
        /* Word test, raw 0x0400; idempotent — an already-set bit exits.
           131:—  160:—  com1:0x8FEC5, 0x8FEC8, jump 0x8FECE -> 0x8FF05 */
        if (bu->Attribs_1 & USA_LUCKY)
            goto lucky_done;
        /* Word OR, raw 0x0400; nop fill 0x8FED6..0x8FF04.
           131:—  160:—  com1:0x8FED0, 0x8FED6 */
        bu->Attribs_1 |= USA_LUCKY;
lucky_done: ;
#endif
    }
    /* epilogue.   131:0x8FF05, retf 0x8FF08  160:=  com1:0x8FF05, retf 0x8FF08 */
}


/* ===========================================================================================
 * BU_Apply_Battlefield_Effects(bu) — complete stat recompute.                 [R6.1c/R6.1d]
 *
 * Assigned extents: R6.1c owns mom131/mom160 0x8FF09-0x90635 and com1
 * 0x8FF09-0x9064B; R6.1d owns mom131/mom160 0x90635-0x90B8E, com1
 * 0x9064B-0x90B8E and its same-frame relocated tail 0x90B8E-0x90C00 (all half-open).
 * CoM 1 reaches that tail from 0x905B8, returns to 0x905BB, and then continues through the
 * main extent, so the tail executes before Heavenly Light and the R6.1d main body.
 * =========================================================================================== */

void __far BU_Apply_Battlefield_Effects(struct s_BATTLE_UNIT __far *bu)
{
    int16_t  si;
    int16_t  node_match;
    int16_t  item_idx;
    int16_t  di;
    uint8_t  mutations;
    uint16_t ench_lo, ench_hi;
#if BUILD == COM1
    int8_t   cl;
#endif

    /* 131:0x8FF09  160:=  com1:= — prologue, 0x0C-byte frame, save si/di. */
    si = bu->unit_idx;                                  /* 131:0x8FF11  160:=  com1:= */
    node_match = 0;                                     /* 131:0x8FF1B  160:=  com1:= */

    /* The binary's pairing is 0↔Sorcery, 2↔Chaos, 1↔Nature. The inner failures enter the
       next outer test, so this is an else-if chain rather than three independent tests. */
    if (_combat_node_type == CMB_NODE_SORCERY           /* 131:0x8FF20  160:=  com1:= */
        && bu->race == rt_Sorcery)                      /* 131:0x8FF2A  160:=  com1:= */
        node_match = 1;                                 /* 131:0x8FF31  160:=  com1:= */
    else if (_combat_node_type == CMB_NODE_CHAOS        /* 131:0x8FF38  160:=  com1:= */
             && bu->race == rt_Chaos)                   /* 131:0x8FF42  160:=  com1:= */
        node_match = 1;                                 /* 131:0x8FF49  160:=  com1:= */
    else if (_combat_node_type == CMB_NODE_NATURE       /* 131:0x8FF50  160:=  com1:= */
             && bu->race == rt_Nature)                  /* 131:0x8FF5A  160:=  com1:= */
        node_match = 1;                                 /* 131:0x8FF61  160:=  com1:= */

    if (node_match != 0) {                              /* 131:0x8FF66 -> 0x8FF6F/0x8FFF7  160:=  com1:= */
        bu->melee += 2;                                 /* 131:0x8FF6F  160:=  com1:= */
        bu->Gold_Melee += 2;                            /* 131:0x8FF7D  160:=  com1:= */
        if (bu->ranged > 0) {                           /* 131:0x8FF8D -> 0x8FFB7  160:=  com1:= */
            bu->ranged += 2;                            /* 131:0x8FF97  160:=  com1:= */
            bu->Gold_Ranged += 2;                       /* 131:0x8FFA7  160:=  com1:= */
        }
        bu->resist += 2;                                /* 131:0x8FFB7  160:=  com1:= */
        bu->Gold_Resist += 2;                           /* 131:0x8FFC7  160:=  com1:= */
        bu->defense += 2;                               /* 131:0x8FFD7  160:=  com1:= */
        bu->Gold_Defense += 2;                          /* 131:0x8FFE7  160:=  com1:= */
    }

    if (bu->melee > 0 && bu->race < RACE_FIRST_FANTASTIC) {
                                                        /* 131:0x8FFF7,0x90008 -> 0x9004E  160:=  com1:= */
        bu->melee += (int8_t)leadership_bonus[bu->controller_idx];
                                                        /* 131:0x9000A  160:=  com1:= */
        bu->Gold_Melee += (int8_t)leadership_bonus[bu->controller_idx];
                                                        /* 131:0x9002B  160:=  com1:= */
    }

    if (bu->ranged > 0 && bu->race < RACE_FIRST_FANTASTIC
        && RAT_CLASS(bu->ranged_type) != RAT_CLASS_MAGIC) {
                                                        /* 131:0x9004E,0x90060,0x90073 -> 0x900C5  160:=  com1:= */
        /* Full Borland signed /2 idiom at 0x90085: `26 8B 07 / 99 / 2B C2 / D1 F8`.
           `cwd; sub ax,dx; sar ax,1` truncates toward zero. The Gold twin repeats it at
           0x900AD (`26 8B 07 / 99 / 2B C2 / D1 F8`). */
        bu->ranged += leadership_bonus[bu->controller_idx] / 2;
                                                        /* 131:0x90075  160:=  com1:= */
        bu->Gold_Ranged += leadership_bonus[bu->controller_idx] / 2;
                                                        /* 131:0x9009D  160:=  com1:= */
    }

#if BUILD == MOM131 || BUILD == CP160
    if (bu->melee > 0) {                               /* 131:0x900C5 -> 0x90112  160:=  com1:— */
        bu->melee += (int8_t)holy_bonus[bu->controller_idx];
                                                        /* 131:0x900CE  160:=  com1:— */
        bu->Gold_Melee += (int8_t)holy_bonus[bu->controller_idx];
                                                        /* 131:0x900EF  160:=  com1:— */
    }
#else
    cl = (int8_t)holy_bonus[bu->controller_idx];       /* 131:—  160:—  com1:0x900C5 */
    if (bu->melee > 0) {                               /* 131:—  160:—  com1:0x900D8 -> 0x900E8 */
        bu->melee += cl;                               /* 131:—  160:—  com1:0x900E1 */
        bu->Gold_Melee += cl;                          /* 131:—  160:—  com1:0x900E4 */
    }
    if (bu->ranged > 0) {                              /* 131:—  160:—  com1:0x900E8 -> 0x900F7 */
        bu->ranged += cl;                              /* 131:—  160:—  com1:0x900EF */
        bu->Gold_Ranged += cl;                         /* 131:—  160:—  com1:0x900F3 */
    }
    /* 131:—  160:—  com1:0x900F7..0x90112 — 27 bytes of nop fill. */
#endif

    bu->resist += (int8_t)resistance_to_all[bu->controller_idx];
                                                        /* 131:0x90112  160:=  com1:= */
    bu->Gold_Resist += (int8_t)resistance_to_all[bu->controller_idx];
                                                        /* 131:0x90135  160:=  com1:= */
    bu->defense += (int8_t)holy_bonus[bu->controller_idx];
                                                        /* 131:0x90158  160:=  com1:= */
    bu->Gold_Defense += (int8_t)holy_bonus[bu->controller_idx];
                                                        /* 131:0x9017B  160:=  com1:= */

    if ((int8_t)_UNITS[si].Hero_Slot > HERO_SLOT_NONE) {
                                                        /* 131:0x9019E,0x901B0 -> 0x901B5/0x90236  160:=  com1:= */
        for (di = 0; di < 3; di++) {                    /* 131:0x901B5/0x90230..0x90234  160:=  com1:= */
            item_idx = players[_UNITS[si].owner_idx].Heroes[_UNITS[si].Hero_Slot].Items[di];
                                                        /* 131:0x901B9  160:=  com1:= */
            if (item_idx > HERO_SLOT_NONE) {            /* 131:0x901F8 -> 0x90230  160:=  com1:= */
                /* Full split 32-bit mask: 0x9020C `26 8B 47 30`, 0x90210 `26 8B 57 2E`,
                   0x90214 `81 E2 00 40`, 0x90218 `25 00 00`, 0x9021B `0B D0`,
                   0x9021D `74 11`; this is `_ITEMS[].Powers & 0x00004000`. */
                if (_ITEMS[item_idx].Powers & IP_HASTE) /* 131:0x9020C,0x9021D -> 0x90230  160:=  com1:= */
                    bu->Combat_Effects |= BUE_HASTE;    /* 131:0x9021F  160:=  com1:= */
            }
        }
    }

    mutations = _UNITS[bu->unit_idx].mutations;        /* 131:0x90236  160:=  com1:= */

    if ((combat_enchantments[CE_HIGH_PRAYER_ATTACKER] == CE_PRAYER_ON
         && bu->controller_idx == _combat_attacker_player)
        || (combat_enchantments[CE_HIGH_PRAYER_DEFENDER] == CE_PRAYER_ON
            && bu->controller_idx == _combat_defender_player)) {
                                                        /* 131:0x9024E,0x90265,0x90270,0x90281 -> 0x90286/0x9032F  160:=  com1:= */
        bu->tohit++;                                   /* 131:0x90286  160:=  com1:= */
        bu->toblock++;                                 /* 131:0x90296  160:=  com1:= */
        bu->resist++;                                  /* 131:0x902A6  160:=  com1:= */
        bu->Gold_Resist++;                             /* 131:0x902B6  160:=  com1:= */
        if (bu->melee > 0) {                           /* 131:0x902C6 -> 0x902ED  160:=  com1:= */
            bu->melee += 2;                            /* 131:0x902CF  160:=  com1:= */
            bu->Gold_Melee += 2;                       /* 131:0x902DD  160:=  com1:= */
        }
#if BUILD == MOM131 || BUILD == CP160
        bu->resist += 2;                               /* 131:0x902ED  160:=  com1:— */
        bu->Gold_Resist += 2;                          /* 131:0x902FD  160:=  com1:— */
        bu->defense += 2;                              /* 131:0x9030D  160:=  com1:— */
        bu->Gold_Defense += 2;                         /* 131:0x9031D  160:=  com1:— */
        goto after_prayer;                             /* 131:0x9032D -> 0x903A1  160:=  com1:— */
#else
        bu->resist += 2;                               /* 131:—  160:—  com1:0x902F0 */
        bu->Gold_Resist += 2;                          /* 131:—  160:—  com1:0x902F5 */
        bu->defense += 2;                              /* 131:—  160:—  com1:0x902FA */
        bu->Gold_Defense += 2;                         /* 131:—  160:—  com1:0x902FF */
        goto after_prayer;                             /* 131:—  160:—  com1:0x90304 -> 0x90374 */
#endif
    }
    else if ((combat_enchantments[CE_PRAYER_ATTACKER] == CE_PRAYER_ON
              && bu->controller_idx == _combat_attacker_player)
             || (combat_enchantments[CE_PRAYER_DEFENDER] == CE_PRAYER_ON
                 && bu->controller_idx == _combat_defender_player)) {
                                                        /* 131:0x9032F,0x90346,0x90351,0x9035F -> 0x90361/0x903A1  160:=
                                                           com1:0x9032F,0x90346,0x90351,0x9035F -> 0x90361/0x90374 */
#if BUILD == MOM131 || BUILD == CP160
        bu->tohit++;                                   /* 131:0x90361  160:=  com1:— */
        bu->toblock++;                                 /* 131:0x90371  160:=  com1:— */
        bu->resist++;                                  /* 131:0x90381  160:=  com1:— */
        bu->Gold_Resist++;                             /* 131:0x90391  160:=  com1:— */
#else
        bu->tohit++;                                   /* 131:—  160:—  com1:0x90364 */
        bu->resist++;                                  /* 131:—  160:—  com1:0x90368 */
        bu->toblock++;                                 /* 131:—  160:—  com1:0x9036C */
        bu->Gold_Resist++;                             /* 131:—  160:—  com1:0x90370 */
#endif
    }

after_prayer:
#if BUILD == MOM131 || BUILD == CP160
    if (bu->race == rt_Life) {                         /* 131:0x903A1 -> 0x903AE/0x904EB  160:=  com1:— */
        if (combat_enchantments[CE_TRUE_LIGHT_ATTACKER] != 0
            || combat_enchantments[CE_TRUE_LIGHT_DEFENDER] != 0) {
                                                        /* 131:0x903AE,0x903C1 -> 0x903C6/0x90457  160:=  com1:— */
            if (bu->melee > 0) {                       /* 131:0x903C6 -> 0x903ED  160:=  com1:— */
                bu->melee++;                           /* 131:0x903CF  160:=  com1:— */
                bu->Gold_Melee++;                      /* 131:0x903DD  160:=  com1:— */
            }
            if (bu->ranged > 0) {                      /* 131:0x903ED -> 0x90417  160:=  com1:— */
                bu->ranged++;                          /* 131:0x903F7  160:=  com1:— */
                bu->Gold_Ranged++;                     /* 131:0x90407  160:=  com1:— */
            }
            bu->resist++;                              /* 131:0x90417  160:=  com1:— */
            bu->Gold_Resist++;                         /* 131:0x90427  160:=  com1:— */
            bu->defense++;                             /* 131:0x90437  160:=  com1:— */
            bu->Gold_Defense++;                        /* 131:0x90447  160:=  com1:— */
        }
        if (combat_enchantments[CE_DARKNESS_ATTACKER] != 0
            || combat_enchantments[CE_DARKNESS_DEFENDER] != 0) {
                                                        /* 131:0x90457,0x9046B -> 0x9046D/0x904EB  160:=  com1:— */
            bu->melee--;                               /* 131:0x9046D  160:=  com1:— */
            bu->Grey_Melee++;                          /* 131:0x9047B  160:=  com1:— */
            bu->ranged--;                              /* 131:0x9048B  160:=  com1:— */
            bu->Grey_Ranged++;                         /* 131:0x9049B  160:=  com1:— */
            bu->resist--;                              /* 131:0x904AB  160:=  com1:— */
            bu->Grey_Resist++;                         /* 131:0x904BB  160:=  com1:— */
            bu->defense--;                             /* 131:0x904CB  160:=  com1:— */
            bu->Grey_Defense++;                        /* 131:0x904DB  160:=  com1:— */
        }
    }

    if (bu->race == rt_Death) {                        /* 131:0x904EB -> 0x904F8/0x90635  160:=  com1:— */
        if (combat_enchantments[CE_DARKNESS_ATTACKER] != 0
            || combat_enchantments[CE_DARKNESS_DEFENDER] != 0) {
                                                        /* 131:0x904F8,0x9050C -> 0x90511/0x905A2  160:=  com1:— */
            if (bu->melee > 0) {                       /* 131:0x90511 -> 0x90538  160:=  com1:— */
                bu->melee++;                           /* 131:0x9051A  160:=  com1:— */
                bu->Gold_Melee++;                      /* 131:0x90528  160:=  com1:— */
            }
            if (bu->ranged > 0) {                      /* 131:0x90538 -> 0x90562  160:=  com1:— */
                bu->ranged++;                          /* 131:0x90542  160:=  com1:— */
                bu->Gold_Ranged++;                     /* 131:0x90552  160:=  com1:— */
            }
            bu->resist++;                              /* 131:0x90562  160:=  com1:— */
            bu->Gold_Resist++;                         /* 131:0x90572  160:=  com1:— */
            bu->defense++;                             /* 131:0x90582  160:=  com1:— */
            bu->Gold_Defense++;                        /* 131:0x90592  160:=  com1:— */
        }
        if (combat_enchantments[CE_TRUE_LIGHT_ATTACKER] != 0
            || combat_enchantments[CE_TRUE_LIGHT_DEFENDER] != 0) {
                                                        /* 131:0x905A2,0x905B5 -> 0x905B7/0x90635  160:=  com1:— */
            bu->melee--;                               /* 131:0x905B7  160:=  com1:— */
            bu->Grey_Melee++;                          /* 131:0x905C5  160:=  com1:— */
            bu->ranged--;                              /* 131:0x905D5  160:=  com1:— */
            bu->Grey_Ranged++;                         /* 131:0x905E5  160:=  com1:— */
            bu->resist--;                              /* 131:0x905F5  160:=  com1:— */
            bu->Grey_Resist++;                         /* 131:0x90605  160:=  com1:— */
            bu->defense--;                             /* 131:0x90615  160:=  com1:— */
            bu->Grey_Defense++;                        /* 131:0x90625  160:=  com1:— */
        }
    }
    /* 131:0x90635  160:=  com1:— — R6.1d continues. */

#else  /* COM1 */
    if (events_table->Bad_Moon.status == EVENT_ACTIVE) {
                                                        /* 131:—  160:—  com1:0x90374 -> 0x9038C */
        bu->resist -= 2;                               /* 131:—  160:—  com1:0x90382 */
        bu->Grey_Resist += 2;                          /* 131:—  160:—  com1:0x90387 */
    }
    if (events_table->Conjunction_Nature.status == EVENT_ACTIVE) {
                                                        /* 131:—  160:—  com1:0x9038C; 0x90397 -> 0x90306 */
        if (bu->race >= RACE_FIRST_FANTASTIC && bu->race != rt_Death) {
                                                        /* 131:—  160:—  com1:0x90306 -> 0x9032B */
            bu->resist += 2;                           /* 131:—  160:—  com1:0x90317 */
            bu->Gold_Resist += 2;                      /* 131:—  160:—  com1:0x9031C */
            bu->defense += 2;                          /* 131:—  160:—  com1:0x90321 */
            bu->Gold_Defense += 2;                     /* 131:—  160:—  com1:0x90326 */
        }
        /* 131:—  160:—  com1:0x9032B -> 0x9039A; 0x9032E is one nop. */
    }

    ench_hi = _UNITS[bu->unit_idx].enchantments_hi | bu->enchantments_hi;
                                                        /* 131:—  160:—  com1:0x9039A..0x903BE */
    ench_lo = _UNITS[bu->unit_idx].enchantments_lo | bu->enchantments_lo;
                                                        /* 131:—  160:—  com1:0x903B6..0x903C1 */

    /* Blazing March — CoM 1's name for Metal Fires; same slot, same spell. */
    if ((combat_enchantments[CE_BLAZING_MARCH_ATTACKER] != 0
         && bu->controller_idx == _combat_attacker_player)
        || (combat_enchantments[CE_BLAZING_MARCH_DEFENDER] != 0
            && bu->controller_idx != _combat_attacker_player)) {
                                                        /* 131:—  160:—  com1:0x903C4,0x903DB,0x903E6,0x903F7 -> 0x903FC/0x90490 */
        /* 0x903FF tests UA_FANTASTIC, but 0x90405 is unconditional `EB 03`; the old
           `E9 86 00` skip survives unreachable at 0x90407. */
        (void)(bu->Abilities & UA_FANTASTIC);           /* 131:—  160:—  com1:0x903FC..0x9040A */
        /* 0x9040A assembles UE_FLAME_BLADE, but 0x90418/0x90419 are nops where its
           conditional branch stood, so this result is also discarded. */
        (void)(((uint32_t)ench_hi << 16 | ench_lo) & UE_FLAME_BLADE);
                                                        /* 131:—  160:—  com1:0x9040A..0x9041A */
        if (bu->melee > 0) {                           /* 131:—  160:—  com1:0x9041A -> 0x90441 */
            bu->melee += 3;                            /* 131:—  160:—  com1:0x90426 */
            bu->Gold_Melee += 3;                       /* 131:—  160:—  com1:0x90434 */
        }
        /* Exact signed `/10`: `26 8A 47 02 / 98 / BB 0A 00 / 99 / F7 FB`. The raw
           Thrown compare at 0x90457 is followed by unconditional `EB 20` at 0x9045C. */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE) {
                                                        /* 131:—  160:—  com1:0x90441,0x90452 -> 0x9045E/0x9047E */
            bu->ranged += 3;                           /* 131:—  160:—  com1:0x90461 */
            bu->Gold_Ranged += 3;                      /* 131:—  160:—  com1:0x90471 */
        }
        if (bu->Weapon_Plus1 == 0)                     /* 131:—  160:—  com1:0x9047E -> 0x90490 */
            bu->Weapon_Plus1 = 1;                      /* 131:—  160:—  com1:0x9048B */
    }

    if ((combat_enchantments[CE_MASS_INVISIBILITY_ATTACKER] != 0
         && bu->controller_idx == _combat_attacker_player)
        || (combat_enchantments[CE_MASS_INVISIBILITY_DEFENDER] != 0
            && bu->controller_idx != _combat_attacker_player)) {
                                                        /* 131:—  160:—  com1:0x90490,0x904A7,0x904B2,0x904C0 -> 0x904C2/0x904DF */
        bu->Abilities |= UA_INVISIBILITY;               /* 131:—  160:—  com1:0x904C5 */
        /* 131:—  160:—  com1:0x904CA..0x904DF — 21 bytes of nop fill. */
    }

    if ((combat_enchantments[CE_WARP_REALITY_ATTACKER] != 0
         || combat_enchantments[CE_WARP_REALITY_DEFENDER] != 0)
        && bu->race != rt_Chaos) {                      /* 131:—  160:—  com1:0x904DF,0x904F3,0x904FD -> 0x904FF/0x9050F */
        bu->tohit -= 2;                                 /* 131:—  160:—  com1:0x90502 */
    }

    if ((combat_enchantments[CE_BLACK_PRAYER_ATTACKER] != 0
         && bu->controller_idx != _combat_attacker_player)
        || (combat_enchantments[CE_BLACK_PRAYER_DEFENDER] != 0
            && bu->controller_idx == _combat_attacker_player)) {
                                                        /* 131:—  160:—  com1:0x9050F,0x90526,0x90531,0x90542 -> 0x90544/0x90568 */
        bu->melee--;                                   /* 131:—  160:—  com1:0x90547 */
        bu->ranged--;                                  /* 131:—  160:—  com1:0x9054A */
        bu->defense--;                                 /* 131:—  160:—  com1:0x9054E */
        bu->resist -= 2;                               /* 131:—  160:—  com1:0x90552 */
        bu->Grey_Melee++;                              /* 131:—  160:—  com1:0x90557 */
        bu->Grey_Ranged++;                             /* 131:—  160:—  com1:0x9055B */
        bu->Grey_Defense++;                            /* 131:—  160:—  com1:0x9055F */
        bu->Grey_Resist += 2;                          /* 131:—  160:—  com1:0x90563 */
    }

    /* Terror's -1 To Hit, whether or not the unit cowered. */
    if (bu->Move_Flags & MV_COM1_TERROR)               /* 131:—  160:—  com1:0x9056B -> 0x90576 */
        bu->tohit--;                                   /* 131:—  160:—  com1:0x90572 */

    {   int16_t guardian = 1;                          /* 131:—  160:—  com1:0x9057C */
        if (*((uint8_t __far *)&players[bu->controller_idx] + COM1_PLAYER_GUARDIAN_OFF) == 0)
                                                        /* 131:—  160:—  com1:0x90582..0x9058E; DS:0x9F34 */
            guardian = 0;                              /* 131:—  160:—  com1:0x90590 */
        /* `cmp byte [0x9284],1` reads the low byte only; the controller is zero-extended
           (`xor ah,ah` at 0x9057A) before the word compare with the defender. */
        if (_combat_environ == 1
            && bu->controller_idx == _combat_defender_player
            && guardian != 0) {                        /* 131:—  160:—  com1:0x90595,0x905A6 -> 0x905A8/0x905B8 */
            bu->tohit++;                               /* 131:—  160:—  com1:0x905A8 */
            bu->resist++;                              /* 131:—  160:—  com1:0x905AC */
            bu->toblock++;                             /* 131:—  160:—  com1:0x905B0 */
            bu->Gold_Resist++;                         /* 131:—  160:—  com1:0x905B4 */
        }
    }

    /* 131:—  160:—  com1:0x905B8 `E9 D3 05` -> 0x90B8E. The R6.1d relocated tail
       ends at 0x90BFD with `E9 BB F9` -> 0x905BB, preserving this frame. */
    goto com1_relocated_tail_0x90B8E;

com1_reentry_0x905BB:
    /* No reload: 0x905BB reads +0x35 through the ES:BX Battle_Unit_Moves2 returned with, its
       BU_From_DI result &_battle_units[index] (com1:0x9F294, or 0x9F138 on its early exit).
       That is `bu` because the tail computed index from bu's offset. `cmp al,[0xC584]` compares
       the low byte of the defender word only. */
    if (bu->controller_idx == _combat_defender_player  /* 131:—  160:—  com1:0x905BB -> 0x905C8/0x9064B */
        && battlefield->city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT] != 0) {
                                                        /* raw battlefield +0x1593; 131:—  160:—  com1:0x905C8 -> 0x905D6/0x9064B */
        cl = _UNITS[si].mutations;                      /* 131:—  160:—  com1:0x905D6 */
        if (_UNITS[si].type >= COM1_UNITTYPE_NORMAL_CEILING)
                                                        /* 131:—  160:—  com1:0x905E7 -> 0x905F0 */
            cl = UM_MAGIC_WEAPONS;                      /* 131:—  160:—  com1:0x905EE */
        if (bu->melee > 0) {                           /* 131:—  160:—  com1:0x905F3 -> 0x90609 */
            bu->melee++;                               /* 131:—  160:—  com1:0x905F9 */
            bu->Gold_Melee++;                          /* 131:—  160:—  com1:0x905FC */
            if (!(cl & UM_WEAPON_QUALITY_MASK))        /* 131:—  160:—  com1:0x90600 -> 0x90609 */
                bu->melee_tohit++;                     /* 131:—  160:—  com1:0x90605 */
        }
        if (bu->ranged > 0) {                          /* 131:—  160:—  com1:0x90609 -> 0x9062F */
            bu->ranged++;                              /* 131:—  160:—  com1:0x90610 */
            bu->Gold_Ranged++;                         /* 131:—  160:—  com1:0x90614 */
            if (!(cl & UM_WEAPON_QUALITY_MASK)
                && (bu->ranged_type == RAT_THROWN || bu->ranged_type < RAT_MAGIC_FIRST))
                                                        /* 131:—  160:—  com1:0x90618,0x90629 -> 0x9062B/0x9062F */
                bu->ranged_tohit++;                    /* 131:—  160:—  com1:0x9062B */
        }
        bu->defense++;                                 /* 131:—  160:—  com1:0x9062F */
        bu->resist++;                                  /* 131:—  160:—  com1:0x90633 */
        bu->Gold_Defense++;                            /* 131:—  160:—  com1:0x90637 */
        bu->Gold_Resist++;                             /* 131:—  160:—  com1:0x9063B */
        if (bu->Weapon_Plus1 == 0)                     /* 131:—  160:—  com1:0x9063F -> 0x9064B */
            bu->Weapon_Plus1 = 1;                      /* 131:—  160:—  com1:0x90646 */
    }
    /* 131:—  160:—  com1:0x9064B — R6.1d continues. */
#endif /* R6.1c build split */

    /* =====================================================================================
     * R6.1d — second half. MoM/CP enter at 0x90635; CoM 1 enters at 0x9064B after its
     * relocated tail and Heavenly Light block. CP 1.60 first diverges from 1.31 here.
     * ===================================================================================== */

#if BUILD == MOM131 || BUILD == CP160
    ench_hi = _UNITS[bu->unit_idx].enchantments_hi | bu->enchantments_hi;
                                                        /* 131:0x90635..0x90659  160:=  com1:— */
    ench_lo = _UNITS[bu->unit_idx].enchantments_lo | bu->enchantments_lo;
                                                        /* 131:0x9064A..0x9065C  160:=  com1:— */

    if ((combat_enchantments[CE_METAL_FIRES_ATTACKER] != 0
         && bu->controller_idx == _combat_attacker_player)
        || (combat_enchantments[CE_METAL_FIRES_DEFENDER] != 0
            && bu->controller_idx != _combat_attacker_player)) {
                                                        /* 131:0x9065F,0x90676,0x90681,0x90692 -> 0x90697/0x9072B  160:= */
        if (!(bu->Abilities & UA_FANTASTIC)             /* 131:0x9069A -> 0x906A5/0x9072B  160:= */
            && !(((uint32_t)ench_hi << 16 | ench_lo) & UE_FLAME_BLADE)) {
                                                        /* 131:0x906A5 -> 0x906B5/0x9072B  160:= */
            if (bu->melee > 0) {                        /* 131:0x906B8 -> 0x906DC  160:= */
                bu->melee++;                            /* 131:0x906C1  160:= */
                bu->Gold_Melee++;                       /* 131:0x906CF  160:= */
            }
            if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE
                || bu->ranged_type == RAT_THROWN) {     /* 131:0x906DC,0x906ED,0x906F7 -> 0x906F9/0x90719  160:= */
                bu->ranged++;                           /* 131:0x906FC  160:= */
                bu->Gold_Ranged++;                      /* 131:0x9070C  160:= */
            }
            if (bu->Weapon_Plus1 == 0)                  /* 131:0x9071C -> 0x9072B  160:= */
                bu->Weapon_Plus1 = 1;                   /* 131:0x90723  160:= */
        }
    }

    if ((combat_enchantments[CE_MASS_INVISIBILITY_ATTACKER] != 0
         && bu->controller_idx == _combat_attacker_player)
        || (combat_enchantments[CE_MASS_INVISIBILITY_DEFENDER] != 0
            && bu->controller_idx != _combat_attacker_player)) {
                                                        /* 131:0x9072B,0x90742,0x9074D,0x9075B -> 0x9075D/0x9077A  160:= */
        bu->enchantments |= UE_INVISIBILITY;            /* 131:0x9075D..0x90776  160:= */
    }

    if ((combat_enchantments[CE_WARP_REALITY_ATTACKER] != 0
         || combat_enchantments[CE_WARP_REALITY_DEFENDER] != 0)
        && bu->race != rt_Chaos) {                      /* 131:0x9077A,0x9078E,0x90798 -> 0x9079D/0x907AA  160:= */
        bu->tohit -= 2;                                 /* 131:0x9079D  160:= */
    }

    if ((combat_enchantments[CE_BLACK_PRAYER_ATTACKER] != 0
         && bu->controller_idx != _combat_attacker_player)
        || (combat_enchantments[CE_BLACK_PRAYER_DEFENDER] != 0
            && bu->controller_idx == _combat_attacker_player)) {
                                                        /* 131:0x907AA,0x907C1,0x907CC,0x907DD -> 0x907DF/0x9085D  160:= */
        bu->melee--;                                    /* 131:0x907E2  160:= */
        bu->ranged--;                                   /* 131:0x907F0  160:= */
        bu->resist -= 2;                                /* 131:0x90800  160:= */
        bu->Grey_Melee++;                               /* 131:0x90810  160:= */
        bu->Grey_Ranged++;                              /* 131:0x90820  160:= */
        bu->Grey_Resist += 2;                           /* 131:0x90830  160:= */
        bu->defense--;                                  /* 131:0x90840  160:= */
        bu->Grey_Defense++;                             /* 131:0x90850  160:= */
    }
#endif

#if BUILD == MOM131
    if (bu->Combat_Effects & BUE_UNKNOWN_0400) {        /* 131:0x90860 -> 0x9086B/0x90898 */
        bu->tohit--;                                    /* 131:0x9086B */
        bu->resist--;                                   /* 131:0x9087B */
        /* The raw displacement is +0x67, the bonus accumulator, despite the reduction. */
        bu->Gold_Resist++;                              /* 131:0x9088B */
    }
#endif

#if BUILD == CP160
    if (bu->Combat_Effects & BUE_BLACK_SLEEP)           /* 160:0x90860 -> 0x90868/0x9086D */
        *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) = 0; /* 160:0x90868 */

    {   int16_t guardian = 1;                           /* 160:0x90873 */
        (void)(*((uint8_t far *)&players[bu->controller_idx]
                 + PLAYER_RETORT_UNKNOWN_006A) == 0);   /* 160:0x90876..0x9088B; DS:0x9F34 */
        goto cp160_disabled_006A;                       /* 160:0x90885 `EB 02` -> 0x90889 */
        /* dead: guardian = 0;                             160:0x90887 */
cp160_disabled_006A:
        (void)(_combat_environ == 1);                   /* 160:0x9088C */
        goto cp160_after_006A;                          /* 160:0x90891 `EB 1C` -> 0x908AF */
        /* dead 0x90893..0x908AE: controller/guardian tests and four stat increments. */
        (void)guardian;
cp160_after_006A:
        ;                                               /* 160:0x908AF..0x908BC — nop fill */
    }
#endif

#if BUILD == MOM131 || BUILD == CP160
    if (bu->Combat_Effects & BUE_VERTIGO) {             /* 131:0x9089B -> 0x908A6/0x908D3
                                                           160:0x908BC -> 0x908C4/0x908E2 */
        bu->tohit -= 2;                                 /* 131:0x908A6  160:0x908C4 */
        bu->defense--;                                  /* 131:0x908B6  160:0x908CE */
        bu->Grey_Defense++;                             /* 131:0x908C6  160:0x908D8 */
    }
#else
    /* com1:0x9064B..0x90651 — load bu, then three nops. */
    if (bu->Combat_Effects & BUE_VERTIGO) {             /* com1:0x90651 -> 0x90659/0x90662 */
        bu->tohit -= 3;                                 /* com1:0x90659 */
        bu->toblock--;                                  /* com1:0x9065E */
    }
#endif

#if BUILD == MOM131 || BUILD == CP160
    if (bu->Combat_Effects & BUE_WEAKNESS) {            /* 131:0x908D6 -> 0x908E1/0x90942
                                                           160:0x908E2 -> 0x908EA/0x90942 */
        bu->melee -= 2;                                 /* 131:0x908E1  160:0x908EA */
        bu->Grey_Melee += 2;                            /* 131:0x908EF  160:0x908F5 */
#if BUILD == MOM131
        /* The second class divide at 0x90912 makes the raw Thrown comparison unreachable. */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE
            || RAT_CLASS(bu->ranged_type) == RAT_THROWN) {
                                                        /* 131:0x908FF,0x90920 -> 0x90922/0x90942 */
#else
        /* 0x90917 replaces the second divide with six nops, restoring raw Thrown. */
        if (RAT_CLASS(bu->ranged_type) == RAT_CLASS_MISSILE
            || bu->ranged_type == RAT_THROWN) {         /* 160:0x908FF,0x90920 -> 0x90922/0x90942 */
#endif
            bu->ranged -= 2;                            /* 131:0x90925  160:= */
            bu->Grey_Ranged += 2;                       /* 131:0x90935  160:= */
        }
    }
#else
    if (bu->Combat_Effects & BUE_WEAKNESS) {            /* com1:0x90662 -> 0x9066A/0x906C2 */
        bu->melee -= 3;                                 /* com1:0x9066A */
        bu->Grey_Melee += 3;                            /* com1:0x90675 */
        if (RAT_CLASS(bu->ranged_type) <= RAT_CLASS_MAGIC
            || bu->ranged_type == RAT_THROWN) {         /* com1:0x9067F,0x906A0 -> 0x906A2/0x906C2 */
            bu->ranged -= 3;                            /* com1:0x906A5 */
            bu->Grey_Ranged += 3;                       /* com1:0x906B5 */
        }
    }
#endif

#if BUILD == MOM131 || BUILD == CP160
    if (bu->Combat_Effects & BUE_MIND_STORM) {          /* 131:0x90945 -> 0x90950/0x909CB  160:= */
        bu->melee -= 5;                                 /* 131:0x90950  160:= */
        bu->ranged -= 5;                                /* 131:0x9095E  160:= */
        bu->resist -= 5;                                /* 131:0x9096E  160:= */
        bu->defense -= 5;                               /* 131:0x9097E  160:= */
        bu->Grey_Defense += 5;                          /* 131:0x9098E  160:= */
        bu->Grey_Melee += 5;                            /* 131:0x9099E  160:= */
        bu->Grey_Ranged += 5;                           /* 131:0x909AE  160:= */
        bu->Grey_Resist += 5;                           /* 131:0x909BE  160:= */
    }
#else
    if (bu->Combat_Effects & BUE_MIND_STORM) {          /* com1:0x906C5 -> 0x906CD/0x906F4 */
        bu->melee -= 3;                                 /* com1:0x906CD */
        bu->ranged -= 5;                                /* com1:0x906D1 */
        bu->defense -= 5;                               /* com1:0x906D6 */
        bu->resist -= 5;                                /* com1:0x906DB */
        bu->Grey_Melee += 3;                            /* com1:0x906E0 */
        bu->Grey_Ranged += 5;                           /* com1:0x906E5 */
        bu->Grey_Defense += 5;                          /* com1:0x906EA */
        bu->Grey_Resist += 5;                           /* com1:0x906EF */
    }
#endif

    ench_hi = (_UNITS[bu->unit_idx].enchantments_hi ^ bu->enchantments_hi)
              & bu->enchantments_hi;                   /* 131:0x909CB..0x90A06  160:=
                                                           com1:0x906F4..0x9072C */
    ench_lo = (_UNITS[bu->unit_idx].enchantments_lo ^ bu->enchantments_lo)
              & bu->enchantments_lo;                   /* 131:0x909E0..0x90A09  160:=
                                                           com1:0x90706..0x9072F */
#if BUILD == MOM131
    BU_Apply_Specials(bu, (uint32_t)ench_hi << 16 | ench_lo, mutations);
                                                        /* call 131:0x90A1D -> 0x8F310 */
#else
    BU_Apply_Specials(bu, (uint32_t)ench_hi << 16 | ench_lo, 0);
                                                        /* call 160:0x90A1D -> 0x8F310
                                                           call com1:0x90743 -> 0x8F310 */
#endif

#if BUILD == MOM131 || BUILD == CP160
    if (bu->Combat_Effects & BUE_WARPED_ATTACK) {       /* 131:0x90A26 -> 0x90A31/0x90A66  160:= */
        bu->Grey_Melee += (bu->melee + 1) / 2;          /* 131:0x90A31..0x90A47  160:= */
        bu->melee -= (bu->melee + 1) / 2;               /* 131:0x90A4E..0x90A63  160:= */
    }
    if (bu->Combat_Effects & BUE_WARPED_DEFENSE) {      /* 131:0x90A69 -> 0x90A74/0x90AAD  160:= */
        bu->Grey_Defense += (bu->defense + 1) / 2;      /* 131:0x90A74..0x90A8B  160:= */
        bu->defense -= (bu->defense + 1) / 2;           /* 131:0x90A92..0x90AA9  160:= */
    }
#else
    if (bu->Combat_Effects & BUE_WARPED_ATTACK) {       /* com1:0x9074C -> 0x90754/0x90776 */
        int8_t old_melee = bu->melee;                   /* com1:0x90754 */
        bu->melee = old_melee >> 1;                     /* store com1:0x9075B */
        bu->Grey_Melee += old_melee - bu->melee;        /* com1:0x90760 */
        {   int8_t old_ranged = bu->ranged;             /* com1:0x90764 */
            bu->ranged = old_ranged >> 1;               /* store com1:0x9076E */
            bu->Grey_Ranged += old_ranged - bu->ranged; /* com1:0x90772 */
        }
    }
    if (bu->Combat_Effects & BUE_WARPED_DEFENSE) {      /* com1:0x90776 -> 0x9077E/0x90795 */
        int8_t old_defense = bu->defense;
        bu->defense = old_defense / 3;                  /* signed idiv; com1:0x9077E..0x90791 */
        bu->Grey_Defense += old_defense - bu->defense;  /* com1:0x90787..0x9078D */
    }
#endif

    if (bu->Combat_Effects & BUE_WARPED_RESIST) {       /* 131:0x90AB0 -> 0x90ABB/0x90ACE  160:=
                                                           com1:0x90795 -> 0x9079D/0x907AA */
        bu->Grey_Resist += bu->resist;                  /* 131:0x90ABB  160:=  com1:0x9079D */
        bu->resist = 0;                                 /* 131:0x90AC9  160:=  com1:0x907A5 */
    }

#if BUILD == COM1
    if (bu->Combat_Effects & BUE_BLACK_SLEEP)           /* com1:0x907AD -> 0x907B5/0x907BA */
        *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) = 0; /* com1:0x907B5 */

    if (bu->controller_idx == _combat_defender_player  /* com1:0x907BF -> 0x907C9/0x907D9 */
        && battlefield->city_enchantments[CITY_ENCHANT_FLYING_FORTRESS] != 0)
        *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) |= MV_FLYING; /* com1:0x907D4 */
#endif

#if BUILD == MOM131 || BUILD == COM1
    if (bu->Combat_Effects & BUE_SHATTER) {             /* 131:0x90AD1 -> 0x90ADC/0x90B1C
                                                           com1:0x907DC -> 0x907E7/0x90827 */
        if (bu->melee > 1) {
            bu->melee = 1;                              /* 131:0x90AE5  com1:0x907F0 */
            bu->Grey_Melee = bu->melee - 1;             /* 131:0x90AF0..0x90AF6  com1:0x907FB */
        }
        if (bu->ranged > 1) { /* com1:0x9080D */
            bu->ranged = 1;                             /* 131:0x90B07  com1:0x90812 */
            bu->Grey_Ranged = bu->ranged - 1;           /* 131:0x90B0F..0x90B18  com1:0x9081A */
        }
    }
#else
    if (bu->Combat_Effects & BUE_SHATTER) {             /* 160:0x90AD1 -> 0x90ADC/0x90B1C */
        if (bu->melee > 1) {
            bu->Grey_Melee += bu->melee - 1;            /* 160:0x90AE5..0x90AF0 */
            bu->melee = 1;                              /* 160:0x90AF6 */
        }
        if (bu->ranged > 1) {
            bu->Grey_Ranged += bu->ranged - 1;          /* 160:0x90B07..0x90B0F */
            bu->ranged -= bu->ranged - 1;               /* 160:0x90B18 */
        }
    }
#endif

#if BUILD == COM1
    if ((bu->Combat_Effects & BUE_WEB)
        && (*((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) & MV_FLYING)) {
                                                        /* com1:0x9082A -> 0x9083F/0x9084C */
        *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) ^= MV_FLYING; /* com1:0x9083F..0x90848 */
    }

    if (bu->race == rt_Life                             /* com1:0x9084F -> 0x9085D/0x908ED */
        && (combat_enchantments[CE_DARKNESS_ATTACKER] != 0
            || combat_enchantments[CE_DARKNESS_DEFENDER] != 0)) {
        bu->melee--;       bu->Grey_Melee++;            /* com1:0x90872/0x90880 */
        bu->ranged--;      bu->Grey_Ranged++;           /* com1:0x90890/0x908A0 */
        bu->resist--;      bu->Grey_Resist++;           /* com1:0x908B0/0x908C0 */
        bu->defense--;     bu->Grey_Defense++;          /* com1:0x908D0/0x908E0 */
    }

    if (bu->race == rt_Death                            /* com1:0x908F0 -> 0x908FE/0x9098F */
        && (combat_enchantments[CE_DARKNESS_ATTACKER] != 0
            || combat_enchantments[CE_DARKNESS_DEFENDER] != 0)) {
        if (bu->melee > 0) { /* com1:0x9091A */
            bu->melee++;       bu->Gold_Melee++;        /* com1:0x9091F/0x9092D */
        }
        if (bu->ranged > 0) { /* com1:0x90942 */
            bu->ranged++;      bu->Gold_Ranged++;       /* com1:0x90947/0x90957 */
        }
        bu->resist++;          bu->Gold_Resist++;       /* com1:0x90967/0x90971 */
        bu->defense++;         bu->Gold_Defense++;      /* com1:0x9097B/0x90985 */
    }

    if (bu->status == bus_Active                       /* com1:0x90992 -> 0x909A8/0x90A5C */
        && ((combat_enchantments[CE_SUPREME_LIGHT_ATTACKER] != 0
             && bu->controller_idx == _combat_attacker_player)
            || (combat_enchantments[CE_SUPREME_LIGHT_DEFENDER] != 0
                && bu->controller_idx != _combat_attacker_player))) {
                                                        /* com1:0x909A8,0x909BA,0x909C5..0x909D2 -> 0x909DB/0x90A5C */
        if ((bu->ranged_type > RAT_MAGIC_FIRST && bu->ranged_type < RAT_THROWN)
            || bu->race == rt_Life
            || bu->mana_max != 0
            || (_UNITS[bu->unit_idx].enchantments_lo & UE_LOW_WORD(UE_FOCUS_MAGIC))
            || (unit_types[_UNITS[bu->unit_idx].type].ranged_type >= RAT_MAGIC_FIRST
                && unit_types[_UNITS[bu->unit_idx].type].ranged_type < RAT_THROWN)) {
                                                        /* com1:0x909DB,0x909F0,0x909F7,0x90A0C,0x90A20..0x90A27 -> 0x90A29/0x90A5C */
            bu->melee += 2;                             /* com1:0x90A2C — ungated */
            bu->Gold_Melee += 2;                        /* com1:0x90A30 */
            if (bu->ranged > 0) {
                bu->ranged += 2;                        /* com1:0x90A3C */
                bu->Gold_Ranged += 2;                   /* com1:0x90A41 */
            }
            bu->defense += bu->resist / 3;              /* signed idiv; com1:0x90A46..0x90A4F */
            bu->Gold_Defense += bu->resist / 3;         /* com1:0x90A53 */
            bu->Move_Flags |= MV_COM1_REGENERATES;      /* byte OR at +0x17; com1:0x90A57 */
        }
    }

    if (bu->race != rt_Fantastic_No_Realm               /* com1:0x90A64 -> 0x90A69/0x90AA0 */
        && bu->race > RACE_FIRST_FANTASTIC
        && battlefield->city_enchantments[CITY_ENCHANT_WARD_FIRST
                                           + (bu->race - rt_Nature)] != 0) {
                                                        /* com1:0x90A7F -> 0x90A87/0x90AA0 */
        bu->tohit -= 2;                                 /* com1:0x90A87 */
        bu->defense -= 3;                               /* com1:0x90A8C */
        bu->resist -= 3;                                /* com1:0x90A91 */
        bu->Grey_Defense += 3;                          /* com1:0x90A96 */
        bu->Grey_Resist += 3;                           /* com1:0x90A9B */
    }

    if (*((uint8_t far *)&players[bu->controller_idx] + COM1_PLAYER_TACTICIAN_OFF) != 0) {
                                                        /* com1:0x90AA0..0x90AB2 */
        bu->defense++;         bu->Gold_Defense++;      /* com1:0x90AB4/0x90AB8 */
        if ((int8_t)_UNITS[si].Hero_Slot > HERO_SLOT_NONE) {
                                                        /* [bp-2] si; com1:0x90ABE..0x90AD2 */
            bu->defense++;     bu->Gold_Defense++;      /* com1:0x90AD4/0x90AD8 */
            bu->melee += 2;    bu->Gold_Melee += 2;     /* com1:0x90ADC/0x90AE0 */
            if (bu->ranged_type > RAT_NONE) {
                bu->ranged += 2; bu->Gold_Ranged += 2;  /* com1:0x90AEC/0x90AF1 */
            }
            bu->resist += 2;   bu->Gold_Resist += 2;    /* com1:0x90AF6/0x90AFB */
        }
    }

    if (bu->tohit < -2)                                /* com1:0x90B00 -> 0x90B07/0x90B0C */
        bu->tohit = -2;                                 /* com1:0x90B07 */
    /* com1:0x90B0F `EB 30` -> 0x90B41 skips the near helper at 0x90B11..0x90B40. */
#endif

    if (bu->melee < 0)                                 /* 131:0x90B1F -> 0x90B28/0x90B2C  160:=
                                                           com1:0x90B44 -> 0x90B4D/0x90B51 */
        bu->melee = 0;                                  /* 131:0x90B28  160:=  com1:0x90B4D */
    if (bu->ranged < 0)                                /* 131:0x90B2F -> 0x90B39/0x90B3E  160:=
                                                           com1:0x90B54 -> 0x90B5E/0x90B63 */
        bu->ranged = 0;                                 /* 131:0x90B39  160:=  com1:0x90B5E */
    if (bu->defense < 0)                               /* 131:0x90B41 -> 0x90B4B/0x90B50  160:=
                                                           com1:0x90B66 -> 0x90B70/0x90B75 */
        bu->defense = 0;                                /* 131:0x90B4B  160:=  com1:0x90B70 */

#if BUILD == MOM131 || BUILD == CP160
    if ((bu->Combat_Effects & BUE_WEB)
        && (*((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) & MV_FLYING)) {
                                                        /* 131:0x90B53 -> 0x90B68/0x90B75  160:= */
        *((uint8_t far *)bu + BU_OFF_MOVE_FLAGS_LO) ^= MV_FLYING;
                                                        /* 131:0x90B68..0x90B71  160:= */
    }
#endif

    bu->hits = BU_Recompute_Hit_Points(bu);             /* call 131:0x90B7C  160:=  com1:=;
                                                           store 131:0x90B81  160:=  com1:= */
    /* 131:0x90B88  160:=  com1:= — epilogue and retf. */
    return;

#if BUILD == COM1
com1_relocated_tail_0x90B8E:
    /* Entered from 0x905B8 in the same frame, before Heavenly Light. */
    /* The side-wide hero-aura maxima Calc_Battlefield_Bonuses stores (com1:0x9AB14..0x9ABB8). */
    di = (uint8_t)bu->controller_idx;                    /* com1:0x90B8E..0x90B94 */
    cl = guiding_beacon_max[di];                         /* DS:0x3AB3; com1:0x90B96 */
    if (bu->ranged_type > 0 && bu->ranged_type < RAT_THROWN) {
                                                        /* signed; not gated on bu->ranged;
                                                           com1:0x90B9A -> 0x90BA8/0x90BB0 */
        bu->ranged += cl;                                /* com1:0x90BA8 */
        bu->Gold_Ranged += cl;                           /* com1:0x90BAC */
    }
    cl = divine_barrier_max[di];                         /* DS:0x3AC1; com1:0x90BB0 */
    bu->defense += cl;                                   /* com1:0x90BB4 */
    bu->Gold_Defense += cl;                              /* com1:0x90BB8 */
    cl = soul_linker_max[di];                            /* DS:0x3ABA; com1:0x90BBC */
    if (bu->Abilities & UA_FANTASTIC) {                  /* com1:0x90BC0 -> 0x90BC9/0x90BD9 */
        /* `xor ah,ah; mov cl,2; idiv cl`: the byte is zero-extended, AL = v/2, AH = v%2. */
        bu->tohit += (uint8_t)cl / 2;                    /* com1:0x90BC9..0x90BCD */
        bu->toblock += (uint8_t)cl / 2;                  /* com1:0x90BD1 */
        bu->tohit += (uint8_t)cl % 2;                    /* com1:0x90BD5 */
    }
    /* Far 03E0:003E resolves to 0x9F12D in CoM 1. Its result in AX is discarded (pop cx at
       0x90BEE); it stores movement_points (+0x07) and the movement cache (+0x6D). */
    Battle_Unit_Moves2((int16_t)(((uint16_t)bu - (uint16_t)_battle_units) / 0x6E));
                                                        /* call com1:0x90BE9; setup 0x90BD9..0x90BEE */
    /* com1:0x90BEF..0x90BFD — fourteen nops. */
    goto com1_reentry_0x905BB;                          /* com1:0x90BFD -> 0x905BB */
#endif
}


#if BUILD == COM1
/* Near helper embedded at 0x90B11..0x90B40. It takes no pushed argument, sets up no frame and
 * reads the constructor caller's far `bu` argument at [bp+6]; `bu` below names that hidden
 * caller-frame dependency. Main recompute flow jumps over the body at 0x90B0F. */
static void near Eternal_Night_Penalty_0x90B11(void)
{
    int16_t p = 0;                                      /* com1:0x90B11 */
    do {
        if (players[p].Globals[OE_ETERNAL_NIGHT] != 0   /* com1:0x90B1A -> 0x90B21/0x90B39 */
            && bu->controller_idx != p                  /* com1:0x90B24 -> 0x90B2A/0x90B39 */
            && bu->race != rt_Death) {                  /* com1:0x90B2A -> 0x90B31/0x90B39 */
            bu->resist--;                               /* com1:0x90B31 */
            bu->Grey_Resist++;                          /* com1:0x90B35 */
        }
        p++;                                             /* com1:0x90B39 */
    } while (p < num_players);                          /* com1:0x90B3A; 0x90B3E -> 0x90B13 */
}                                                       /* near ret at com1:0x90B40 */
#endif
