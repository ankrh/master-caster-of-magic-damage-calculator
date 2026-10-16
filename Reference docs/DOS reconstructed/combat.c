/* DOS combat dispatch reconstructed from the three WIZARDS.EXE builds.
 *
 * Landed so far: R6.2a BU_AttackTarget, R6.2b/R6.2c BU_ProcessAttack, R6.2d's
 * shared combat-resolution helpers, R6.2e's defense-special and Wall of Fire helpers,
 * R6.2f's spell-damage/application closure, R6.5a's side-wide Illusion-sight refresh,
 * R6.5b's exported battle-unit healing/temporary-Hits routine, and R6.5d's exported
 * battlefield side-bonus aggregation routine, and R9-G1a-R1's battle-unit load-to-combat
 * routine and CoM 1 identity tail, A32's Shatter target-admission and generic
 * effect-setter path, F322/F323/F324/F325's named Weakness, Black Sleep, Vertigo and Mind Storm player-cast bindings
 * and successful-store tails, D35's CoM 1 Raise Dead routine and dispatcher case, and D37's
 * complete CoM 6.08 post-combat result-materialization routine, F399's MoM 1.31 combat start,
 * F424's MoM 1.31 combat-entry writers, F425's battlefield builder, F426's battlefield wall
 * and layout writer, F442's click handler and Battle_Unit_Attack up to BU_AttackTarget,
 * F549's MoM 1.31 Battle_Unit_Attack wall arm and F572's bounded common exit,
 * F470's routine 0x84DF8, F471's Warp Creature target-screen bodies and resolver
 * class-5 case, F402's resolver class-0x0A/0x15 case (the combat-enchantment store) and
 * its prefix tail, F468's MoM 1.31 Raise Dead, Animate Dead and their arrival animation, and
 * F423's first subunit of MoM 1.31 0x831CB, the first call of a non-input side turn, and
 * F662's MoM 1.31 target-screen bodies for Web (spell index 5), and F778's MoM 1.31
 * Zombie Mastery branch of the post-combat routine 0x9BCE0.
 *
 * Conventions (C vocabulary, fixed 131/160/com1 address order, symbolic constants and
 * per-build ledgers) are in README.md. Coverage, branch/call inventories and findings live in
 * R6.2a.evidence.md through R6.2f.evidence.md, R6.5a/b/d.evidence.md, and
 * A32.evidence.md, F322.evidence.md, F323.evidence.md, D28.evidence.md, D35.evidence.md,
 * D37.evidence.md, D39.evidence.md, F399.combat-start.evidence.md,
 * F424.combat-entry.evidence.md, F425.battlefield-builder.evidence.md,
 * F426.battlefield-walls.evidence.md, F442.click-handler.evidence.md,
 * F549.wall-arm.evidence.md, F572.wall-exit.evidence.md,
 * F470.spell-adjustment.evidence.md, F471.warp-target-type.evidence.md,
 * F402.combat-enchantment-store.evidence.md, F468.raise-animate-dead.evidence.md,
 * F423.first-action.evidence.md, F662.web.evidence.md, and
 * F778.in-place-conversions.evidence.md. Overlay operands
 * can be mapped to file offsets using byte-backed VROOMM metadata (tools/resolve_dos_overlays.py).
 * Each evidence unit records the targets it verifies; a resolved address alone does not establish
 * the callee's behavior. Older semantic overlay-entry names remain ReMoM attributions unless separately verified.
 */

#include "MOM_DAT.h"
#include "dos_globals.h"

#define NUM_DAMAGE_TYPES            3
#define ST_FALSE                    0
#define ST_TRUE                     1
#define ST_UNDEFINED               (-1)
#define BUS_ACTIVE                  0
#define BUS_UNKNOWN_3               3
#define BUS_DEAD                    4
#define BUS_DRAINED                 5
#define BUS_GONE                    6
#define CONFUSION_SWITCHED_SIDES    2

#define DMG_REGULAR                 0
#define DMG_UNDEATH                 1
#define DMG_IRREVERSIBLE            2
#define BU_DAMAGE_CEILING           200
#define UNIT_WP_GONE                9
#define TEMP_HITS_DISABLED          0
#define WORD_HIGH_BYTE_MASK         0xFF00
#define CP160_IRREVERSIBLE_DAMAGE_CAP 0x00C8
#define COM1_EXTRA_HITS_CAP         0x005A

#define am_Melee                    0
#define am_ThrownOrBreath           1
#define am_Ranged                   2
#define BU_PA_OWN_ATTACK            0
#define BU_PA_COUNTERATTACK         1

#define RAT_CLASS(value)            ((value) / 10)
#define RAT_CLASS_MAGIC             3
#define RAT_MAGIC_FIRST             30
#define RAT_MAGIC_LAST_EXCL         40
/* A stored ranged_type byte of 0xFF means no ranged attack: every non-ranged 1.31 unit_types row
   stores it, and the engine tests and writes it as 0xFF (131:0x8F437, 0x9B0D5). Layouts:
   F398.records.evidence.md. */
#define RAT_NONE                    (-1)
/* BU_ProcessAttack's attack_ranged_type key for its melee channel, pushed as 0 at 131:0x99C59
   and stored at 0x99C66; Battle_Unit_Attack_Magic_Realm's value table at 0x9A857 starts with it. */
#define RAT_MELEE_CHANNEL           0
/* Battle_Unit_Has_Ranged_Attack's signed lower bound (`cmp byte [bx+2],0 / jle`, 131:0x9BB19); RAT_NONE
   and RAT_MELEE_CHANNEL both fail it. */
#define RAT_RANGED_FLOOR            0
#define RAT_ROCK                    10
#define RAT_CANNON                  11
#define RAT_BOW                     20
#define RAT_SLING                   21
#define RAT_UNKNOWN                 22
#define RAT_LIGHTNING               30
#define RAT_FIREBALL                31
#define RAT_SORCERY                 32
#define RAT_DEATH_BOLT              33
#define RAT_ICE_BOLT                34
#define RAT_PRIEST_SHAMAN           35
#define RAT_DROW                    36
#define RAT_SPRITE                  37
#define RAT_NATURE_BOLT             38
#define RAT_THROWN                  100
#define RAT_FIRE_BREATH             101
#define RAT_LIGHTNING_BREATH        102
#define RAT_STONING_GAZE            103
#define RAT_MULTIPLE_GAZE           104
#define RAT_DEATH_GAZE              105

#define BUE_BLACK_SLEEP             0x0040
#define BUE_HASTE                   0x0800
#define ATT_ARMOR_PIERCING          0x0001
#define ATT_FIRST_STRIKE            0x0002
#define ATT_DOOM_DAMAGE             0x0010
#define ATT_AUTOMATIC_DAMAGE        ATT_DOOM_DAMAGE
#define ATT_POISON                  0x0004
#define ATT_LIFE_STEAL              0x0008
#define ATT_DESTRUCTION             0x0020
#define ATT_ILLUSIONARY             0x0040
#define ATT_STONING_TOUCH           0x0080
#define ATT_DEATH_TOUCH             0x0200
#define ATT_DISPEL_EVIL             0x0800
#define ATT_ELDRITCH_WEAPON         0x4000
#define ATT_DAMAGE_LIMIT            0x2000
#define ATT_SUPERNATURAL            0x2000
#define ATT_AREA                    0x1000
#define ATT_WARP_LIGHTNING          0x8000
#define USA_IMMUNITY_STONING        0x0002
#define USA_IMMUNITY_FIRE           0x0001
#define USA_IMMUNITY_MISSILES       0x0004
#define USA_IMMUNITY_ILLUSION       0x0008
#define USA_IMMUNITY_MAGIC          0x0020
#define USA_IMMUNITY_DEATH          0x0040
#define USA_IMMUNITY_POISON         0x0080
#define USA_IMMUNITY_WEAPON         0x0100
#define USA_UNKNOWN_0200            0x0200
#define USA_UNKNOWN_8000            0x8000
#define USA_HIGH_BYTE(value)        ((uint8_t)(((value) >> 8) & 0xFF))
#define COM1_DEMON_ATTRIBS_1_HIGH   \
    USA_HIGH_BYTE(USA_IMMUNITY_WEAPON | USA_UNKNOWN_0200 | USA_UNKNOWN_8000) /* raw 0x83 */
#define USA_CREATE_UNDEAD_BLOCK_131 USA_IMMUNITY_MAGIC       /* raw 0x0020 */
#define USA_CREATE_UNDEAD_BLOCK_LATER (USA_IMMUNITY_MAGIC | USA_IMMUNITY_DEATH) /* raw 0x0060 */
#define USA2_IMMOLATION             0x08
#define USA2_CAUSE_FEAR             0x20
#define UA_INVISIBILITY             0x0040
#define UA_FANTASTIC                0x0001
#define UA_LARGE_SHIELD             0x0002
#define UA_CREATE_UNDEAD            0x0080
#define UA_LONG_RANGE               0x0100
#define UA_NEGATE_FIRST_STRIKE      0x8000
#define USA_CASTER_20               0x2000
#define USA_CASTER_40               0x4000
#define USA_CASTER_MASK             (USA_CASTER_20 | USA_CASTER_40) /* raw 0x6000 */

#define RANGED_ATTACK_REFUSED       (-5)
#define MOM_HASTE_MANA_FLOOR        6
#define MOM_HASTE_MANA_COST         3
#define COM1_HASTE_MANA_FLOOR       10 /* unreachable arm */
#define COM1_HASTE_MANA_COST        5  /* unreachable arm */
#define COM1_FIRST_STRIKE_HP_CEILING 25
#define UE_BERSERK                  0x00000004UL
#define UE_CLOAK_OF_FEAR            0x00000008UL
#define UE_RESIST_ELEMENTS          0x00000200UL
#define UE_ELEMENTAL_ARMOR          0x00000400UL
#define UE_INVISIBILITY             0x00008000UL
#define UE_SPELL_LOCK               0x00004000UL
#define UE_RESIST_MAGIC             0x00040000UL
#define UE_BLESS                    0x02000000UL
#define UE_TRUE_SIGHT               0x00400000UL
#define UE_RIGHTEOUSNESS            0x40000000UL
#define UE_INVULNERABILITY          0x80000000UL
#define MV_FLYING                   0x0008
#define MV_TELEPORT                 0x0010
#define MV_MERGING                  0x0080
#define MV_UNKNOWN_0800             0x0800 /* CoM 1 Moves2: halve changed movement maximum */
#define MV_UNKNOWN_1000             0x1000 /* CoM 1 Moves2: suppress movement carry-over */
#define RACE_FIRST_FANTASTIC        0x0F
#define RACE_REALM_BIAS             0x10
#define RACE_CHAOS                  0x12
#define RACE_NATURE                 0x10
#define RACE_LIFE                   0x13
#define RACE_DEATH                  0x14
#define rt_Fantastic_No_Realm       0x15
#define HERO_SLOT_NONE              (-1)
#define SPELL_FIREBALL              0x60
#define SPELL_SHATTER               0x58
#define SPELL_VERTIGO               0x35
#define SPELL_WEAKNESS              0xA2
#define SPELL_BLACK_SLEEP           0xA5
#define SPELL_RAISE_DEAD            0x89
#define SPELL_CLASS_SPECIAL_CURSE   0x0D
#define SPELL_CLASS_MENTAL_CURSE    0x0E
#define SPELL_CLASS_MUNDANE_CURSE   0x10
/* g_C8A6 (DS:0xC8A6) target-type codes: the player target screen's class bodies store one
 * (0x85C20..0x85D06) and its selectors test it (0x85E82..0x86959). Sections A32, F322, F325,
 * F326..F329, P1.3, F313.D and F471 use these names. The first note on a line gives only the
 * local effect at the cited MoM 1.31 site (F471); later tests in the same pass can clear DI
 * again. */
#define TARGET_TYPE_UNKNOWN_00   0x00  /* image value of DS:0xC8A6 (file 0x35D46, F471 addendum 2);
                                          the runtime value on first entry is unresolved. No test
                                          in 0x85E82..0x86959 compares with it */
#define TARGET_TYPE_UNKNOWN_01   0x01  /* 0x8675F: no-unit arm sets DI = 1, [bp-0xC] = 0x63 (0x8676D) */
#define TARGET_TYPE_UNKNOWN_02   0x02  /* 0x85F20 / 0x86300 / 0x86766: sets DI = 1 on the
                                          controller != 0, controller == 0 and no-unit arms */
#define TARGET_TYPE_UNKNOWN_03   0x03  /* 0x85E12: DI = 1 and exit if 03E0:0057(square) != 0 */
#define TARGET_TYPE_UNKNOWN_04   0x04  /* 0x8681F: no-unit arm, *[bp+8] >= 11 -> DI = 1 before the
                                          unit scan */
#define TARGET_TYPE_UNKNOWN_05   0x05  /* 0x86775: no-unit arm, *[bp+8] < 11 -> DI = 1 before the
                                          unit scan */
#define TARGET_TYPE_ENEMY_UNIT   0x0A  /* 0x85F19: sets DI = 1 on the controller_idx != 0 arm,
                                          subject to the later SI and class tests */
#define TARGET_TYPE_ENEMY_NORMAL 0x0B  /* 0x85F31: controller_idx != 0 arm, race < 0x0F -> DI = 1 */
#define TARGET_TYPE_OWN_UNIT     0x14  /* 0x862F9: sets DI = 1 on the controller_idx == 0 arm,
                                          subject to later tests;
                                          131:0x85C67  160/com1:0x85C60; 0x862F9 */
#define TARGET_TYPE_OWN_NORMAL   0x15  /* 0x86311: controller_idx == 0 arm, race < 0x0F -> DI = 1;
                                          160/com1 0x85C64; 0x86311 / com1 0x8632D;
                                          com1: unit type < 0x97 at 0x86334 instead of race */
#define TARGET_TYPE_OWN_HERO     0x17  /* 0x86330: controller_idx == 0 arm, Hero_Slot (_UNITS +6) > -1 -> DI = 1;
                                          0x86330 / com1 0x86345 */
#define TARGET_TYPE_UNKNOWN_1E   0x1E  /* 0x85E34 square scan; 0x85F27 / 0x86307 set DI = 1 */
#define BUE_WEAKNESS                0x0020
#define BUE_VERTIGO                 0x0001
#define BUE_SHATTER                 0x0010
#define COM1_SHATTER_CONFLICT_MASK  0x0052
#define SPELL_RECORD_CLASS_OFFSET   0x15
#define SPELL_RECORD_EFFECT_OFFSET  0x20
#define COMBAT_CASTER_UNIT_MAX      19
#define COMBAT_CASTER_PLAYER_BIAS   20
#define HERO_ITEM_SLOTS             3
#define ITEM_RECORD_SIZE            0x32
#define ITEM_SPELL_SAVE_OFFSET      0x2A
#define MOM_SHATTER_RESIST_LIMIT    10
#define COM1_SHATTER_RESIST_LIMIT   8
#define COM1_SHATTER_ATTACK_FLOOR   2
#define SPELL_EARTH_ELEMENTAL       30
#define SPELL_PHANTOM_WARRIORS      45
#define SPELL_PHANTOM_BEAST         60
#define SPELL_AIR_ELEMENTAL         66
#define SPELL_FIRE_ELEMENTAL        90
#define UNIT_TYPE_DEMON             0xA9
#define UNIT_TYPE_CATAPULT          0x25
#define UNIT_TYPE_CENTAURS          0x36
#define UNIT_TYPE_PALADINS          0x71
#define BATTLE_UNIT_RECORD_SIZE     0x006E
#define COMBAT_GRID_WIDTH           0x0015
#define COMBAT_GRID_XMIN            0x0000
#define COMBAT_GRID_XMAX            0x0015
#define COMBAT_GRID_YMIN            0x0000
#define COMBAT_GRID_YMAX            0x0016
#define MOVE_COST_IMPASSABLE        0x00FF
#define MOVEMENT_POINTS_DEAD_SENTINEL (-2) /* raw byte 0xFE */
#define MOVE_ANIM_FRAME_FIRST       1
#define MOVE_ANIM_FRAME_LAST        7
#define MOVE_ANIM_FRAME_COUNT       8
/* g_C8B4 bits, set by 0x8972C from the battlefield (MoM 1.31 and CP 1.60) */
#define G_C8B4_WALLED               0x0001 /* 0x897C3..0x897C9: walled == 1 */
#define G_C8B4_WALL_OF_FIRE         0x0002 /* 0x897ED..0x897F3: wall_of_fire == 1 */
#define HUMAN_PLAYER_IDX            0
#define FIGURE_SLOT_MAP_BYTES       0x0012
#define COM1_DEMON_SLOT_FLOOR       0x0013
#define COM1_DEMON_GRANT_DICE       4
#define COM1_DEMON_SAVE_MODIFIER    (-4) /* raw byte 0xFC */
#define SPELL_DAMAGE_RANGED_TYPE_MOM  0x26
#define SPELL_DAMAGE_RANGED_TYPE_COM1 0x27
#define INVULNERABILITY_DAMAGE_REDUCTION 2
#define CHECK_RANGED_VISIBLE        0
#define CHECK_RANGED_INVISIBLE      1
#define CHECK_RANGED_DARKNESS       2
#define COM1_DEAD_SPELL_07          7
#define MOM_IMMOLATION_STRENGTH     4
#define COM1_IMMOLATION_STRENGTH    10
#define MOM_RANGED_DISTANCE_DIVISOR 3
#define COM1_RANGED_DISTANCE_DIVISOR 4
#define LONG_RANGE_DISTANCE_PENALTY 1
#define HSA_CHARMED                 0x10000000UL
#define HSA_LEADERSHIP              0x00000001UL
#define HSA_LEADERSHIP2             0x00000002UL
#define HSA_PRAYERMASTER            0x01000000UL
#define HSA_PRAYERMASTER2           0x02000000UL
#define HSA_LEADERSHIP_MASK_LO      0x0003
#define HSA_PRAYERMASTER_MASK_HI    0x0300
#define D10_SIDES                   10
#define ROLL_TARGET_BASE            8
#define COM1_TOBLOCK_DIE_LIMIT      15
#define COM1_DESTRUCTION_FLOOR_GATE 80
#define COM1_HERO_BYTE_0B_FACTOR_2  0x02
#define COM1_HERO_BYTE_0B_FACTOR_3  0x04
#define RAISE_DEAD_NO_SELECTION     (-1) /* raw 0xFFFF */
#define RAISE_DEAD_NAME_BYTES       16
#define RAISE_DEAD_CANDIDATE_SLOTS  8
#define COM1_RAISE_DEAD_NAME_BUFFER 0x83E0
#define COM1_RAISE_DEAD_PROMPT      0x686F
#define GREY_HITS_UNINITIALIZED     (-1) /* raw 0xFF movement-cache sentinel */

#define BLUR_ATTKR                  0x1C
#define BLUR_DFNDR                  0x1D
#define COM1_INVISIBILITY_CHANCE    20
#define COM1_BLUR_CHANCE            20
#define COM1_STACKED_BLUR_CHANCE    30
#define COM1_DESTRUCTION_DAMAGE     100
#define COM1_ATTACK_MARKER_FULL     0x0001
#define WALL_PATCH_X_FIRST          6
#define WALL_PATCH_X_LAST           7
#define WALL_PATCH_Y_FIRST          11
#define WALL_PATCH_Y_LAST           12

#define DEF_SPECIAL_NONE                0
#define DEF_SPECIAL_WEAPON_IMMUNITY     1
#define DEF_SPECIAL_FULL                2
#define MOM_DEFENSE_SPECIAL_VALUE       50
#define COM1_DEFENSE_SPECIAL_VALUE      100
#define MOM_WEAPON_IMMUNITY_FLOOR       10
#define COM1_WEAPON_IMMUNITY_BONUS      8
#define MOM_LARGE_SHIELD_DEFENSE        2
#define COM1_LARGE_SHIELD_DEFENSE       3
#define MOM_BLESS_DEFENSE               3
#define COM1_BLESS_DEFENSE              5
#define MOM_ELEMENTAL_ARMOR_DEFENSE     10
#define COM1_ELEMENTAL_ARMOR_DEFENSE    12
#define MOM_RESIST_ELEMENTS_DEFENSE     3
#define COM1_RESIST_ELEMENTS_DEFENSE    4
#define CITY_WALL_BOX_CGX_FIRST         5
#define CITY_WALL_BOX_CGX_LAST          8
#define CITY_WALL_BOX_CGY_FIRST         10
#define CITY_WALL_BOX_CGY_LAST          13
#define WALLS_CELL_UNKNOWN_1            1   /* walls[] raw 1, the only value 0x9F09F accepts;
                                               0, 1 and 2 are written (F413) */
#define MOM_WALL_OF_FIRE_STRENGTH       0
#define COM1_WALL_OF_FIRE_STRENGTH      10
#define NUM_NODES                       30
#define NF_GUARDIAN                     0x02
#define CITY_ENCHANT_HEAVENLY_LIGHT     0x15

/* R6.5d battlefield aggregation constants and exact DOS data-segment locations. */
#define COMBAT_STRUCTURE_CITY               0x0001
#define BATTLEFIELD_BONUS_SLOTS             7
#define PLAYER_RECORD_BYTES                 0x04C8
#define DSEG_PLAYER_GLOBALS_0                0xA34C
#define PLAYER_GLOBAL_ETERNAL_NIGHT          0x00
#define CITY_ENCHANT_CLOUD_OF_SHADOW         0x06
#define CE_TRUE_LIGHT_DEFENDER               0x01
#define CE_DARKNESS_ATTACKER                 0x02
#define CE_DARKNESS_DEFENDER                 0x03
#define COMBAT_ENCHANTMENT_FROM_CITY         0x02
#define COMBAT_ENCHANTMENT_FROM_GLOBAL       0x03
#define BU_ATTRIBS2_RESIST_ALL               0x40
#define BU_ATTRIBS2_HOLY_BONUS               0x80
#define PRAYER_SOURCE_DEFENDER_SLOT          0
#define PRAYER_SOURCE_OTHER_SLOT             1
#define COM1_SPFX_GROUP_UNKNOWN_0             0
#define COM1_SPFX_GROUP_UNKNOWN_1             1
#define COM1_SPFX_GROUP_UNKNOWN_2             2
#define COM1_SPFX_GROUP_UNKNOWN_3             3
#define COM1_SPFX_GROUP_UNKNOWN_4             4
#define COM1_SPFX_GROUP_BYTES                 7
#define COM1_SPFX_BLOCK_BYTES                 0x23
#define COM1_HERO_BYTE_03_UNKNOWN_40          0x40
#define COM1_HERO_BYTE_04_UNKNOWN_02          0x02
#define COM1_HERO_BYTE_04_UNKNOWN_10          0x10
#define COM1_HERO_BYTE_0B_UNKNOWN_08          0x08
#define COM1_HERO_BYTE_0B_UNKNOWN_10          0x10
#define COM1_HERO_BYTE_0B_UNKNOWN_20          0x20
#define COM1_HERO_BYTE_0B_UNKNOWN_40          0x40

#define DSEG_BATTLEFIELD_LEADERSHIP_PTR       0xC896
#define DSEG_BATTLEFIELD_RESIST_PRAYER_PTR    0xC89A
#define DSEG_PRAYER_SOURCE_FLAGS              0xC7B4
#define DSEG_COM1_SPFX_MAXIMA                 0x3AAC

#define R6_5D_PLAYER_GLOBAL(player, index) \
    (*(int8_t *)(DSEG_PLAYER_GLOBALS_0 + (uint16_t)(player) * PLAYER_RECORD_BYTES + (index)))
#define R6_5D_FAR_ARRAY(type, slot) (*(type __far **)(slot))
#define battlefield_leadership_max \
    R6_5D_FAR_ARRAY(int16_t, DSEG_BATTLEFIELD_LEADERSHIP_PTR)
#define battlefield_resist_prayer_max \
    R6_5D_FAR_ARRAY(int16_t, DSEG_BATTLEFIELD_RESIST_PRAYER_PTR)
#define holy_bonus \
    R6_5D_FAR_ARRAY(int16_t, DS_HOLY_BONUS_PTR)
#define prayer_source_flags ((uint8_t *)DSEG_PRAYER_SOURCE_FLAGS)
#define com1_spfx_max \
    ((int8_t (*)[BATTLEFIELD_BONUS_SLOTS])DSEG_COM1_SPFX_MAXIMA)

/* ReMoM e_SPELL_BOOK_REALM encoding (MOM_DAT.h:729). */
#define sbr_NONE                    (-1)
#define sbr_Nature                  0
#define sbr_Sorcery                 1
#define sbr_Chaos                   2
#define sbr_Life                    3
#define sbr_Death                   4
#define sbr_Arcane                  5
#define sbr_NATURE                  sbr_Nature
#define sbr_CHAOS                   sbr_Chaos
#define sbr_LIFE                    sbr_Life
#define sbr_DEATH                   sbr_Death

/* Far 0388:0043, 0388:0039, 0388:003E, 03E0:0043; semantic names attributed by ReMoM. */
extern int16_t __far Check_Attack_Ranged(int16_t attacker, int16_t defender);
extern void __far Apply_Battle_Unit_Damage_From_Spell(int16_t spell_id, int16_t target_battle_unit_idx,
                                    int16_t damage_types[NUM_DAMAGE_TYPES],
                                    int16_t strength_override);
extern void __far BU_ApplyDamage(int16_t battle_unit_idx,
                                    int16_t damage_types[NUM_DAMAGE_TYPES]);
extern void __far Check_Wall_Of_Fire_Attack(int16_t attacker);
extern int16_t __far Battle_Unit_Attack_Immunities(int16_t battle_unit_idx,
                                                   int16_t attack_mode);
extern int16_t __far Battle_Unit_Attack_Magic_Realm(int16_t ranged_type_key,
                                                    int16_t battle_unit_idx);
extern int16_t __far Battle_Unit_Has_Ranged_Attack(int16_t battle_unit_idx);
extern int16_t __far Range_To_Battle_Unit(int16_t attacker_battle_unit_idx,
                                         int16_t defender_battle_unit_idx);
extern int16_t __far Combat_Resistance_Check(struct s_BATTLE_UNIT target,
                                             int16_t resist_modifier, int16_t realm);
extern int16_t __far Combat_Effective_Resistance(struct s_BATTLE_UNIT target,
                                                  int16_t realm);
extern int16_t __far BU_CauseFear(int16_t source_battle_unit_idx,
                                  int16_t target_battle_unit_idx);
/* Far 03E0:0052 and 03E0:0057 are overlay 124's thunks 10 and 11, words 0x0B03 and 0x0B66 over
 * body base 0x9E4E0: Battle_Unit_In_City_Wall_Box 0x9EFE3 and Combat_Grid_Cell_Has_City_Wall
 * 0x9F046 (F413). */
extern int16_t __far Combat_Grid_Cell_Has_City_Wall(int16_t cgx, int16_t cgy);
extern void __far Battle_Unit_Heal(int16_t battle_unit_idx, int16_t amount,
                                   int16_t temp_hits);
extern void __far BU_Construct(struct s_BATTLE_UNIT __far *bu);
extern void __far BU_Apply_Battlefield_Effects(struct s_BATTLE_UNIT __far *bu);
extern void __far Load_Battle_Unit(int16_t unit_idx,
                                   struct s_BATTLE_UNIT __far *bu);
extern int16_t __far Battle_Unit_Pict_Open(void);
extern int16_t __far Combat_Figure_Load(int16_t unit_type, int16_t figure_slot);
extern int16_t __far Random(int16_t faces);
extern int16_t __far CMB_AttackRoll(int16_t strength, int16_t to_hit);
extern int16_t __far CMB_DefenseRoll(int16_t defense, int16_t to_block);
extern int16_t __far Battle_Unit_Defense_Special(int16_t defender_battle_unit_idx,
                                                 int16_t attack_ranged_type,
                                                 int16_t attack_immunities,
                                                 int16_t attack_flags,
                                                 int16_t attack_magic_realm);
extern int16_t __far Eliminated_Opponent(void);
extern int16_t __far Battle_Unit_Is_Summoned_Creature(int16_t battle_unit_idx);
extern void __far Update_Sees_Illusions(void);
extern int16_t g_C520;                      /* absolute word DS:0xC520 */
extern struct s_SPELL_DATA __far *_SPELL_DATA; /* far slot DS:0x912C */
extern BATTLE_UNIT __far *_battle_units;       /* far slot DS:0x922A, stride 0x6E */
extern struct s_CITY __far *_CITIES;           /* far slot DS:0x9CBC, stride 0x72 */
extern uint16_t __far *grid;                  /* far slot DS:0x9CDC */
extern int16_t __far Target_Is_Visible(int16_t battle_unit_idx);
extern int16_t __far Spell_Resistance_Modifier(int16_t spell_idx);
extern int16_t __far Effective_Battle_Unit_Strength(int16_t battle_unit_idx);
extern void __far Combat_Spell_Animation(int16_t target_cgx, int16_t target_cgy,
                                         int16_t spell_idx, int16_t player_idx,
                                         int16_t anims_on, int16_t caster_idx);
#if BUILD == COM1
extern void __far Calc_Battlefield_Bonuses(int16_t combat_structure);
extern int16_t __far Calc_Unit_Level(int16_t unit_idx); /* 03C0:008E -> 0x9761F */
extern void __far FUN_F2840(void);                     /* -> 0xF2840 */
extern uint16_t __far FUN_1278A(void);                     /* -> 0x1278A */
extern void __far Combat_Screen_Draw(void);            /* -> 0x767A0 */
extern void __far PageFlip_FX(void);                   /* -> 0x06DC3 */
extern void __far FUN_127E3(void);                     /* -> 0x127E3 */
extern char *__far strcpy(char *dst, const char *src); /* -> 0x06637 */
extern int16_t __far FUN_CF89D(int16_t arg0, int16_t *arg1,
                                       int16_t arg2, char *arg3); /* -> 0xCF89D */
extern void __far F468_Post_Raise(int16_t arg0, int16_t arg1, int16_t arg2,
                                    int16_t arg3, int16_t arg4); /* -> 0xAF380 */
extern int8_t *_combat_grid_rows[];     /* near row pointers at DS:0xC524 */
extern int16_t com1_ai_raise_dead_target; /* DS:0x4995; producer 0xBB30D */
#endif

/* ===========================================================================
 * D28 -- automatic battle-unit movement and version-specific helper at 0390:002A.
 * Complete extent ledgers, the 175-byte CP diff, and incoming Wall-of-Fire edges
 * are in D28.evidence.md.  MoM 1.31 and CP 1.60 only; CoM 1 is outside D28.
 * ======================================================================== */

#if BUILD == MOM131 || BUILD == CP160
#define ADDR_MOVEMENT_SCRATCH            0x7082
#define ADDR_MAGIC_SET_MOVE_ANIMATIONS   0xBE7E

extern int16_t g_C432, g_C8B0;   /* DS:0xC432, DS:0xC8B0; meaning open (F442) */
extern int16_t _combat_defender_player, _combat_attacker_player,
               _combat_total_unit_count;   /* DS:0xC584, DS:0xC586, DS:0xC588 */
extern int16_t _defender_sees_illusions, _attacker_sees_illusions;   /* DS:0xC41E, DS:0xC420 */
extern int16_t g_C41A, g_C8B2, g_C8B4, g_BD9E, g_9D20, g_D152;
                                 /* DS:0xC41A a sound handle, 0xC8B2 and 0xC8B4 AI city flags,
                                  * 0xBD9E the sound-effects setting, 0x9D20 the block handle,
                                  * 0xD152 the vortex-record count; vocabulary oriented by
                                  * ReMoM (D28.evidence.md) */

/* DS pointer slots consumed by Auto_Move_Unit (131/160): path_x/path_y are near
 * word arrays (0x8B1A3/0x8B1B5); path_cost/move_cost_map are near byte arrays
 * (0x8B15F..0x8B165 / 0x8A981..0x8A987). Only vortices loads ES via LES (0x8A9F4). */
struct s_D28_VORTEX {
    int16_t cgx;
    int16_t cgy;
    uint8_t opaque[8];                  /* record stride 0x0C */
};
#define path_y       (*(int16_t __near * __near *)0xD13E)
#define path_x       (*(int16_t __near * __near *)0xD140)
#define path_length  (*(int16_t __near *)0xD142)
#define path_cost    (*(uint8_t __near * __near *)0xD146)
#define move_cost_map (*(uint8_t __near * __near *)0xD148)
#define vortices     (*(struct s_D28_VORTEX __far * __near *)0xD14E)

extern void __far Set_Movement_Cost_Map(int16_t battle_unit_idx);
extern void __far Update_Move_Map_City_Area_Restrictions(int16_t battle_unit_idx);
extern void __far AI_Restrict_To_City(void);
extern void __far Combat_Move_Path_Find(int16_t src_cgx, int16_t src_cgy,
                                         int16_t dst_cgx, int16_t dst_cgy);
extern void __far Battle_Unit_Attack(int16_t attacker, int16_t defender,
                                     int16_t arg2, int16_t arg3);
extern void __far BU_Teleport(int16_t battle_unit_idx, int16_t cgx, int16_t cgy);
extern void __far BU_TunnelTo(int16_t battle_unit_idx, int16_t cgx, int16_t cgy);
extern void __far Play_Sound(int16_t sound_seg);
extern void __far Mark_Block(int16_t block);
extern int16_t __far Reload_Battle_Unit_Move_Sound(int16_t battle_unit_idx);
extern void __far Release_Block(int16_t block);
extern void __far Combat_Screen_Draw(void);
extern void __far PageFlip_FX(void);
extern int16_t __far Battle_Unit_In_City_Wall_Box(int16_t battle_unit_idx);
extern void __far Check_Wall_Of_Fire_Attack(int16_t battle_unit_idx);

int16_t __far Auto_Move_Unit(int16_t battle_unit_idx,
                             int16_t dst_cgx, int16_t dst_cgy,
                             int16_t target_battle_unit_idx,
                             int16_t max_x, int16_t max_y)
{
    /* far prologue; 131:0x8A90D..0x8A915  160:=  com1:— */
    int16_t move_anim_speed;
    int16_t first_step_index = 0;
    int16_t move_sound_seg;
    int16_t move_visible;
    int16_t delta_y, delta_x, min_y, min_x;
    int16_t origin_y_2, origin_x_2;
    int16_t first_step, attack_step;
    int16_t last_target_y, last_target_x, origin_y, origin_x;
    int16_t facing_y_offset, facing_x_offset;
    int16_t i, path_i;
#if BUILD == CP160
    int16_t charge_instant_move = ST_FALSE;
                                      /* local [bp-0x28]; 131:—  160:0x8AD0F  com1:— */
#endif

    move_anim_speed = (g_C432 == ST_TRUE) ? 2 : 1;
                                      /* CMP/JNE ->0x8A926, then JMP ->0x8A92B
                                       * 131:0x8A918..0x8A92B  160:=  com1:— */
    Set_Movement_Cost_Map(battle_unit_idx);
                                      /* lcall 02D8:002A ->0x6CB64
                                       * 131:0x8A92B..0x8A931  160:=  com1:— */

    for (i = 0; i < _combat_total_unit_count; ++i) {
                                      /* init/JMP ->0x8A98D; JL ->0x8A939
                                       * 131:0x8A932..0x8A937,0x8A98A..0x8A994  160:=  com1:— */
        if (i == target_battle_unit_idx)
                                      /* JE ->0x8A98A  131:0x8A939..0x8A93F  160:=  com1:— */
            continue;
        if (_battle_units[i].status != BUS_ACTIVE)
                                      /* JNE ->0x8A98A  131:0x8A941..0x8A954  160:=  com1:— */
            continue;
        move_cost_map[_battle_units[i].cgy * COMBAT_GRID_WIDTH +
                      _battle_units[i].cgx] = MOVE_COST_IMPASSABLE;
                                      /* C6 07 FF; 131:0x8A956..0x8A987  160:=  com1:— */
    }

    Update_Move_Map_City_Area_Restrictions(battle_unit_idx);
                                      /* lcall 03E0:006B ->0x9E544
                                       * 131:0x8A996..0x8A99C  160:=  com1:— */
    if ((int8_t)_battle_units[battle_unit_idx].controller_idx ==
            _combat_defender_player &&
        g_C8B2 == ST_TRUE &&
        (battlefield->wall_of_fire > 0 || battlefield->wall_of_darkness > 0) &&
        Battle_Unit_In_City_Wall_Box(battle_unit_idx) == ST_TRUE) {
                                      /* JNEs ->0x8A9E5; JG ->0x8A9D4; JLE ->0x8A9E5;
                                       * lcall 03E0:0052 ->0x9EFE3; JNE ->0x8A9E5
                                       * 131:0x8A99D..0x8A9DE  160:=  com1:— */
        AI_Restrict_To_City();        /* lcall 03E0:0075 ->0x9E81B
                                       * 131:0x8A9E0  160:=  com1:— */
    }

    for (i = 0; i < g_D152; ++i) {
                                      /* init/JMP ->0x8AA22; JL ->0x8A9EC
                                       * 131:0x8A9E5..0x8A9EA,0x8AA1F..0x8AA29  160:=  com1:— */
        move_cost_map[vortices[i].cgy * COMBAT_GRID_WIDTH + vortices[i].cgx] =
            MOVE_COST_IMPASSABLE;    /* C6 07 FF; 131:0x8A9EC..0x8AA1C  160:=  com1:— */
    }

    Combat_Move_Path_Find(_battle_units[battle_unit_idx].cgx,
                          _battle_units[battle_unit_idx].cgy, dst_cgx, dst_cgy);
                                      /* lcall 04D8:0020 ->0xDBC80
                                       * 131:0x8AA2B..0x8AA58  160:=  com1:— */
    if (path_length == 0)
                                      /* JNE ->0x8AA67; 131:0x8AA5B..0x8AA60  160:=  com1:— */
        return ST_FALSE;             /* AX=0; JMP ->epilogue 0x8B307
                                       * 131:0x8AA62..0x8AA64  160:=  com1:— */

    if ((int8_t)_battle_units[battle_unit_idx].controller_idx != HUMAN_PLAYER_IDX)
                                      /* JE ->0x8AA81  131:0x8AA67..0x8AA79  160:=  com1:— */
        g_C8B0 = ST_UNDEFINED;
                                      /* C7 06 B0 C8 FF FF; 131:0x8AA7B  160:=  com1:— */

    origin_x = _battle_units[battle_unit_idx].cgx;
                                      /* 131:0x8AA81..0x8AA92  160:=  com1:— */
    origin_y = _battle_units[battle_unit_idx].cgy;
                                      /* 131:0x8AA95..0x8AAA6  160:=  com1:— */
    _battle_units[battle_unit_idx].target_cgx = dst_cgx;
                                      /* 131:0x8AAA9..0x8AAB9  160:=  com1:— */
    _battle_units[battle_unit_idx].target_cgy = dst_cgy;
                                      /* 131:0x8AABD..0x8AACD  160:=  com1:— */
    *(int16_t *)ADDR_MOVEMENT_SCRATCH = 0;
                                      /* C7 06 82 70 00 00; 131:0x8AAD1  160:=  com1:— */
    _battle_units[battle_unit_idx].Moving = ST_TRUE;
                                      /* raw +0x52; 131:0x8AAD7..0x8AAE9  160:=  com1:— */
    origin_x_2 = _battle_units[battle_unit_idx].cgx;
                                      /* 131:0x8AAEA..0x8AAFB  160:=  com1:— */
    origin_y_2 = _battle_units[battle_unit_idx].cgy;
                                      /* 131:0x8AAFE..0x8AB0F  160:=  com1:— */

    if (target_battle_unit_idx > ST_UNDEFINED) {
                                      /* JLE ->0x8AB42  131:0x8AB12..0x8AB16  160:=  com1:— */
        dst_cgx = _battle_units[target_battle_unit_idx].cgx;
                                      /* 131:0x8AB18..0x8AB2A  160:=  com1:— */
        dst_cgy = _battle_units[target_battle_unit_idx].cgy;
                                      /* 131:0x8AB2D..0x8AB3F  160:=  com1:— */
    }

    if (max_x == dst_cgx && max_y == dst_cgy) {
                                      /* JNEs ->0x8AB69  131:0x8AB42..0x8AB50  160:=  com1:— */
        min_x = COMBAT_GRID_XMIN;     /* 131:0x8AB52  160:=  com1:— */
        max_x = COMBAT_GRID_XMAX;     /* 131:0x8AB57  160:=  com1:— */
        min_y = COMBAT_GRID_YMIN;     /* 131:0x8AB5C  160:=  com1:— */
        max_y = COMBAT_GRID_YMAX;     /* 131:0x8AB61; JMP ->0x8AC1D  160:=  com1:— */
    } else {
        delta_x = abs(origin_x_2 - dst_cgx);
                                      /* full idiom SUB/PUSH/lcall 0000:02C8 ->0x02CC8
                                       * 131:0x8AB69..0x8AB76  160:=  com1:— */
        delta_y = abs(origin_y_2 - dst_cgy);
                                      /* full idiom SUB/PUSH/lcall 0000:02C8 ->0x02CC8
                                       * 131:0x8AB79..0x8AB86  160:=  com1:— */
        if (delta_x < delta_y) {
                                      /* JGE ->0x8ABB5  131:0x8AB89..0x8AB8F  160:=  com1:— */
            min_x = COMBAT_GRID_XMIN; /* 131:0x8AB91  160:=  com1:— */
            max_x = COMBAT_GRID_XMAX; /* 131:0x8AB96  160:=  com1:— */
            if (origin_y_2 < dst_cgy) /* JGE ->0x8ABAA  131:0x8AB9B..0x8ABA1  160:=  com1:— */
                min_y = COMBAT_GRID_YMIN;
                                      /* 131:0x8ABA3; JMP ->0x8ABB5  160:=  com1:— */
            else {
                min_y = max_y;        /* 131:0x8ABAA  160:=  com1:— */
                max_y = COMBAT_GRID_YMAX;
                                      /* 131:0x8ABB0  160:=  com1:— */
            }
        }
        if (delta_x > delta_y) {
                                      /* JLE ->0x8ABE1  131:0x8ABB5..0x8ABBB  160:=  com1:— */
            min_y = COMBAT_GRID_YMIN; /* 131:0x8ABBD  160:=  com1:— */
            max_y = COMBAT_GRID_YMAX; /* 131:0x8ABC2  160:=  com1:— */
            if (origin_x_2 < dst_cgx) /* JGE ->0x8ABD6  131:0x8ABC7..0x8ABCD  160:=  com1:— */
                min_x = COMBAT_GRID_XMIN;
                                      /* 131:0x8ABCF; JMP ->0x8ABE1  160:=  com1:— */
            else {
                min_x = max_x;        /* 131:0x8ABD6  160:=  com1:— */
                max_x = COMBAT_GRID_XMAX;
                                      /* 131:0x8ABDC  160:=  com1:— */
            }
        }
        if (delta_x == delta_y) {
                                      /* JNE ->0x8AC1D  131:0x8ABE1..0x8ABE7  160:=  com1:— */
            if (origin_x_2 < dst_cgx) /* JGE ->0x8ABF8  131:0x8ABE9..0x8ABEF  160:=  com1:— */
                min_x = COMBAT_GRID_XMIN;
                                      /* 131:0x8ABF1; JMP ->0x8AC03  160:=  com1:— */
            else {
                min_x = max_x;        /* 131:0x8ABF8  160:=  com1:— */
                max_x = COMBAT_GRID_XMAX;
                                      /* 131:0x8ABFE  160:=  com1:— */
            }
            if (origin_y_2 < dst_cgy) /* JGE ->0x8AC12  131:0x8AC03..0x8AC09  160:=  com1:— */
                min_y = COMBAT_GRID_YMIN;
                                      /* 131:0x8AC0B; JMP ->0x8AC1D  160:=  com1:— */
            else {
                min_y = max_y;        /* 131:0x8AC12  160:=  com1:— */
                max_y = COMBAT_GRID_YMAX;
                                      /* 131:0x8AC18  160:=  com1:— */
            }
        }
    }

    first_step = ST_TRUE;             /* 131:0x8AC1D  160:=  com1:— */
    if (((_battle_units[battle_unit_idx].enchantments & UE_INVISIBILITY) ||
         (_battle_units[battle_unit_idx].item_enchantments & UE_INVISIBILITY) ||
         (_battle_units[battle_unit_idx].Abilities & UA_INVISIBILITY) ||
         (_UNITS[_battle_units[battle_unit_idx].unit_idx].enchantments &
             UE_INVISIBILITY)) &&
        (int8_t)_battle_units[battle_unit_idx].controller_idx != HUMAN_PLAYER_IDX) {
                                      /* 32-bit pair masks DX:AX: 81 E2 00 80 / 25 00 00 / OR;
                                       * JNEs ->0x8ACA5, UA TEST 0040, final JE ->0x8AD05;
                                       * controller JE ->0x8AD05
                                       * 131:0x8AC22..0x8ACB7  160:=  com1:— */
        if ((((int8_t)_battle_units[battle_unit_idx].controller_idx ==
                 _combat_attacker_player) ||
              _attacker_sees_illusions == ST_TRUE) &&
             (((int8_t)_battle_units[battle_unit_idx].controller_idx ==
                 _combat_defender_player) ||
              _defender_sees_illusions == ST_TRUE)))
                                      /* JEs ->0x8ACD8/0x8ACF7; JNEs ->0x8ACFE
                                       * 131:0x8ACB9..0x8ACF5  160:=  com1:— */
            move_visible = ST_TRUE;   /* 131:0x8ACF7; JMP ->0x8AD03  160:=  com1:— */
        else
            move_visible = ST_FALSE;  /* 131:0x8ACFE; JMP ->0x8AD0A  160:=  com1:— */
    } else {
        move_visible = ST_TRUE;       /* 131:0x8AD05  160:=  com1:— */
    }

    first_step_index = 0;             /* 131:0x8AD0A  160:=  com1:— */
#if BUILD == MOM131
    if ((_battle_units[battle_unit_idx].Move_Flags & MV_TELEPORT) ||
        (_battle_units[battle_unit_idx].Move_Flags & MV_MERGING)) {
                                      /* two TESTs, JNE ->0x8AD37 / JE ->0x8AD9E
                                       * 131:0x8AD0F..0x8AD35  160:—  com1:— */
#else
    /* 0x8AD14..0x8AD22 are fifteen NOPs left by the in-place patch. */
    if (_battle_units[battle_unit_idx].Move_Flags & (MV_TELEPORT | MV_MERGING)) {
                                      /* TEST raw 0x90; JE ->0x8AD9E
                                       * 131:—  160:0x8AD14..0x8AD35  com1:— */
#endif
        if (target_battle_unit_idx > ST_UNDEFINED &&
            path_x[path_length - 1] == _battle_units[target_battle_unit_idx].cgx &&
            path_y[path_length - 1] == _battle_units[target_battle_unit_idx].cgy) {
                                      /* JLE/JNE ->0x8AD97
                                       * 131:0x8AD37..0x8AD83  160:=  com1:— */
            if (path_length > 1)      /* JLE ->0x8AD95  131:0x8AD85..0x8AD8A  160:=  com1:— */
                first_step_index = path_length - 2;
                                      /* ADD AX,FFFE; 131:0x8AD8C..0x8AD92  160:=  com1:— */
        } else {
            first_step_index = path_length - 1;
                                      /* 131:0x8AD97..0x8AD9B  160:=  com1:— */
        }
    }

    for (path_i = first_step_index; path_i < path_length; ++path_i) {
                                      /* JMP ->0x8B11E; JGE ->0x8B171
                                       * 131:0x8AD9E..0x8ADA1,0x8B11D..0x8B122  160:=  com1:— */
        if ((path_x[path_i] <= max_x && path_x[path_i] >= min_x &&
             path_y[path_i] <= max_y && path_y[path_i] >= min_y) ||
            (path_x[path_i] == dst_cgx && path_y[path_i] == dst_cgy)) {
                                      /* four range Jccs ->0x8ADE8/0x8AE0D and destination JNE/JE
                                       * 131:0x8ADA4..0x8AE08  160:=  com1:— */
            first_step = ST_FALSE;    /* 131:0x8AE0D  160:=  com1:— */
            _battle_units[battle_unit_idx].target_cgx = path_x[path_i];
                                      /* raw +0x48; 131:0x8AE12..0x8AE2D  160:=  com1:— */
            _battle_units[battle_unit_idx].target_cgy = path_y[path_i];
                                      /* raw +0x4A; 131:0x8AE31..0x8AE4C  160:=  com1:— */
            attack_step = ST_FALSE;   /* 131:0x8AE50  160:=  com1:— */

#if BUILD == CP160
            /* The binary reads mover.target_cgx through inherited ES:BX and forms
             * &_battle_units[target_battle_unit_idx] before comparing the index
             * with -1; only the target dereference below is guarded. */
            if (target_battle_unit_idx != ST_UNDEFINED) {
                                      /* JE ->0x8AEBD  131:—  160:0x8AE55..0x8AE6D  com1:— */
                if (_battle_units[target_battle_unit_idx].status != BUS_ACTIVE)
                                      /* JE ->0x8AE79 else JMP ->0x8B171
                                       * 131:—  160:0x8AE6F..0x8AE78  com1:— */
                    break;
                /* 0x8AE79..0x8AE83: eleven NOPs. */
#endif
                if (_battle_units[battle_unit_idx].target_cgx ==
                        _battle_units[target_battle_unit_idx].cgx &&
                    _battle_units[battle_unit_idx].target_cgy ==
                        _battle_units[target_battle_unit_idx].cgy &&
                    _battle_units[target_battle_unit_idx].status == BUS_ACTIVE)
                                      /* 131: CMP/JNE at 0x8AE55..0x8AEB6;
                                       * 160: CMP/JNE at 0x8AE84..0x8AEB6; all ->0x8AEBD
                                       * 131:0x8AE55  160:0x8AE84  com1:— */
                    attack_step = ST_TRUE;
                                      /* 131:0x8AEB8  160:=  com1:— */
#if BUILD == CP160
            }
#endif

            if (attack_step == ST_TRUE) {
                                      /* JNE ->0x8AF01  131:0x8AEBD..0x8AEC1  160:=  com1:— */
                if (_battle_units[battle_unit_idx].Cur_Figures <= 0)
                                      /* JG ->0x8AEEB  131:0x8AEC3..0x8AED5  160:=  com1:— */
                    _battle_units[battle_unit_idx].movement_points =
                        MOVEMENT_POINTS_DEAD_SENTINEL;
                                      /* C6 47 07 FE; 131:0x8AED7..0x8AEE4  160:=  com1:— */
                else
                    Battle_Unit_Attack(battle_unit_idx, target_battle_unit_idx, 0, 0);
                                      /* lcall 03D0:0052 ->0x9AD04
                                       * 131:0x8AEEB..0x8AEFA  160:=  com1:— */
                --path_i;             /* 131:0x8AEFD; JMP ->0x8B11D  160:=  com1:— */
            } else {
                if ((int8_t)_battle_units[battle_unit_idx].controller_idx ==
                        _combat_defender_player &&
                    g_C8B4 ==
                        G_C8B4_WALLED &&
                    !(path_x[path_i] >= CITY_WALL_BOX_CGX_FIRST &&
                      path_x[path_i] <= CITY_WALL_BOX_CGX_LAST &&
                      path_y[path_i] >= CITY_WALL_BOX_CGY_FIRST &&
                      path_y[path_i] <= CITY_WALL_BOX_CGY_LAST) &&
                    Battle_Unit_In_City_Wall_Box(battle_unit_idx) == ST_TRUE)
                                      /* owner/wall JNE ->0x8AF6B; bounds Jcc ->0x8AF5C/0x8AF6B;
                                       * lcall 03E0:0052 ->0x9EFE3; JNE then JMP ->0x8B171
                                       * 131:0x8AF01..0x8AF68  160:=  com1:— */
                    break;

#if BUILD == CP160
                cp_wall_step_and_compare_visibility(battle_unit_idx);
                                      /* E8 DA E4 ->0x89448; 131:—  160:0x8AF6B  com1:— */
                charge_instant_move = ST_TRUE;
                                      /* MOV [bp-0x28],1 preserves helper CMP flags
                                       * 131:—  160:0x8AF6E  com1:— */
                if (move_visible != ST_TRUE)
                                      /* helper CMP; JE ->0x8AF78 else JMP ->0x8B0CC
                                       * 131:—  160:0x8AF73..0x8AF75  com1:— */
                    goto commit_step;
                if (_battle_units[battle_unit_idx].status != BUS_ACTIVE)
                                      /* JNE ->0x8AF75/commit_step
                                       * 131:—  160:0x8AF78..0x8AF8A  com1:— */
                    goto commit_step;
                /* 0x8AF8C..0x8AF97: twelve NOPs. */
                if (_battle_units[battle_unit_idx].Move_Flags & (MV_TELEPORT | MV_MERGING))
                                      /* TEST raw 0x90; JE ->0x8AFA2 else JMP ->0x8B077
                                       * 131:—  160:0x8AF8C..0x8AF9F  com1:— */
                    goto instant_move;
#else
                if (move_visible != ST_TRUE)
                                      /* CMP/JE ->0x8AF74 else JMP ->0x8B0CC
                                       * 131:0x8AF6B..0x8AF71  160:—  com1:— */
                    goto commit_step;
                if (_battle_units[battle_unit_idx].Move_Flags & MV_TELEPORT)
                                      /* TEST/JE ->0x8AF8B else JMP ->0x8B077
                                       * 131:0x8AF74..0x8AF88  160:—  com1:— */
                    goto instant_move;
                if (_battle_units[battle_unit_idx].Move_Flags & MV_MERGING)
                                      /* TEST/JE ->0x8AFA2 else JMP ->0x8B077
                                       * 131:0x8AF8B..0x8AF9F  160:—  com1:— */
                    goto instant_move;
#endif

                if (g_BD9E == ST_TRUE) {
                                      /* JNE ->0x8AFD3  131:0x8AFA2..0x8AFA7  160:=  com1:— */
                    Play_Sound(g_C41A);
                                      /* lcall 0130:076B ->0x2467B
                                       * 131:0x8AFA9..0x8AFB2  160:=  com1:— */
                    Mark_Block(g_9D20);
                                      /* lcall 0040:0222 ->0x07CC2
                                       * 131:0x8AFB3..0x8AFBC  160:=  com1:— */
                    move_sound_seg = Reload_Battle_Unit_Move_Sound(battle_unit_idx);
                                      /* lcall 03E0:002F ->0x9EC30
                                       * 131:0x8AFBD..0x8AFC4  160:=  com1:— */
                    Release_Block(g_9D20);
                                      /* lcall 0040:0250 ->0x07CF0
                                       * 131:0x8AFC7..0x8AFD1  160:=  com1:— */
                } else {
                    move_sound_seg = ST_UNDEFINED;
                                      /* 131:0x8AFD3  160:=  com1:— */
                }
                _battle_units[battle_unit_idx].move_anim_ctr = MOVE_ANIM_FRAME_FIRST;
                                      /* raw +0x4C; 131:0x8AFD8..0x8AFE5  160:=  com1:— */
                if (move_sound_seg != ST_UNDEFINED)
                                      /* JE ->0x8AFFA  131:0x8AFEB..0x8AFEF  160:=  com1:— */
                    Play_Sound(move_sound_seg);
                                      /* lcall 0130:076B ->0x2467B
                                       * 131:0x8AFF1..0x8AFF9  160:=  com1:— */

                if (*(int16_t *)ADDR_MAGIC_SET_MOVE_ANIMATIONS == ST_TRUE) {
                                      /* JNE ->0x8B047  131:0x8AFFA..0x8AFFF  160:=  com1:— */
                    for (i = 0; i < MOVE_ANIM_FRAME_COUNT; i += move_anim_speed) {
                                      /* init/JMP ->0x8B03F; JL ->0x8B008
                                       * 131:0x8B001..0x8B006,0x8B039..0x8B043  160:=  com1:— */
                        _battle_units[battle_unit_idx].move_anim_ctr += move_anim_speed;
                                      /* raw +0x4C read/add/write
                                       * 131:0x8B008..0x8B02B  160:=  com1:— */
                        Combat_Screen_Draw();
                                      /* lcall 0318:0020 ->0x767A0  131:0x8B02F  160:=  com1:— */
                        PageFlip_FX();/* lcall 0008:0503 ->0x06DC3  131:0x8B034  160:=  com1:— */
                    }
                } else {
                    _battle_units[battle_unit_idx].move_anim_ctr = MOVE_ANIM_FRAME_LAST;
                                      /* raw +0x4C; 131:0x8B047..0x8B054  160:=  com1:— */
                    Combat_Screen_Draw();
                                      /* lcall 0318:0020 ->0x767A0  131:0x8B05A  160:=  com1:— */
                    PageFlip_FX();    /* lcall 0008:0503 ->0x06DC3  131:0x8B05F  160:=  com1:— */
                }
                if (g_BD9E == ST_TRUE)
                                      /* JNE ->0x8B075  131:0x8B064..0x8B069  160:=  com1:— */
                    Play_Sound(g_C41A);
                                      /* lcall 0130:076B ->0x2467B
                                       * 131:0x8B06B..0x8B074  160:=  com1:— */
                goto commit_step;     /* 131:0x8B075  160:=  com1:— */

instant_move:
                if (_battle_units[battle_unit_idx].Move_Flags & MV_TELEPORT)
                                      /* JE ->0x8B0AB  131:0x8B077..0x8B089  160:=  com1:— */
                    BU_Teleport(battle_unit_idx, path_x[path_i], path_y[path_i]);
                                      /* lcall 0428:005C ->0xAEDF4
                                       * 131:0x8B08B..0x8B0A9  160:=  com1:— */
                else
                    BU_TunnelTo(battle_unit_idx, path_x[path_i], path_y[path_i]);
                                      /* lcall 0428:0061 ->0xAF07F
                                       * 131:0x8B0AB..0x8B0C9  160:=  com1:— */

commit_step:
                _battle_units[battle_unit_idx].move_anim_ctr = 0;
                                      /* raw +0x4C; 131:0x8B0CC..0x8B0D9  160:=  com1:— */
                _battle_units[battle_unit_idx].cgx = path_x[path_i];
                                      /* raw +0x44; 131:0x8B0DF..0x8B0FA  160:=  com1:— */
                _battle_units[battle_unit_idx].cgy = path_y[path_i];
                                      /* raw +0x46; 131:0x8B0FE..0x8B119  160:=  com1:— */
            }
        } else {
            break;                    /* JMP ->0x8B171; 131:0x8AE0A  160:=  com1:— */
        }
        if (path_i + 1 >= path_length)
                                      /* INC; CMP/JGE ->0x8B171
                                       * 131:0x8B11D..0x8B122  160:=  com1:— */
            break;
        if (first_step == ST_TRUE)    /* JNE ->0x8B12D else JMP ->0x8ADA4
                                       * 131:0x8B124..0x8B12A  160:=  com1:— */
            continue;
        if ((int16_t)(int8_t)_battle_units[battle_unit_idx].movement_points -
                (int16_t)(uint8_t)path_cost[path_i] > 0)
                                      /* full idiom: MOV AL,[+07]/CBW; index (DI-1)*2;
                                       * y*0x15+x+path_cost; MOV AL/[AH=0]; SUB DX,AX;
                                       * JLE ->0x8B171 else JMP ->0x8ADA4
                                       * 131:0x8B12D..0x8B16E  160:=  com1:— */
            continue;
        break;
    }

    _battle_units[battle_unit_idx].move_anim_ctr = 0;
                                      /* 131:0x8B171..0x8B17E  160:=  com1:— */
    _battle_units[battle_unit_idx].Moving = ST_FALSE;
                                      /* 131:0x8B184..0x8B191  160:=  com1:— */
    if (path_i > 1) {                /* JLE ->0x8B1DF  131:0x8B197..0x8B19A  160:=  com1:— */
        origin_x = path_x[path_i - 2];
                                      /* 131:0x8B19C..0x8B1AB  160:=  com1:— */
        origin_y = path_y[path_i - 2];
                                      /* 131:0x8B1AE..0x8B1BD  160:=  com1:— */
        last_target_x = path_x[path_i - 1];
                                      /* 131:0x8B1C0..0x8B1CD  160:=  com1:— */
        last_target_y = path_y[path_i - 1];
                                      /* 131:0x8B1D0..0x8B1DD; JMP ->0x8B1E8  160:=  com1:— */
    } else {
        last_target_x = dst_cgx;     /* 131:0x8B1DF..0x8B1E2  160:=  com1:— */
        last_target_y = dst_cgy;     /* 131:0x8B1E5..0x8B1E8  160:=  com1:— */
    }
    facing_x_offset = last_target_x - origin_x;
                                      /* 131:0x8B1EB..0x8B1F1  160:=  com1:— */
    facing_y_offset = last_target_y - origin_y;
                                      /* 131:0x8B1F4..0x8B1FA  160:=  com1:— */
    if (path_i != 0) {               /* JE ->0x8B26F  131:0x8B1FD..0x8B1FF  160:=  com1:— */
        _battle_units[battle_unit_idx].cgx = path_x[path_i - 1];
                                      /* 131:0x8B201..0x8B21D  160:=  com1:— */
        _battle_units[battle_unit_idx].cgy = path_y[path_i - 1];
                                      /* 131:0x8B221..0x8B23D  160:=  com1:— */
        _battle_units[battle_unit_idx].target_cgx = last_target_x + facing_x_offset;
                                      /* 131:0x8B241..0x8B254  160:=  com1:— */
        _battle_units[battle_unit_idx].target_cgy = last_target_y + facing_y_offset;
                                      /* 131:0x8B258..0x8B26B  160:=  com1:— */
    }

    if (!(_battle_units[battle_unit_idx].Move_Flags & MV_TELEPORT) &&
        !(_battle_units[battle_unit_idx].Move_Flags & MV_MERGING)) {
                                      /* JNEs ->0x8B2DB
                                       * 131:0x8B26F..0x8B295  160:=  com1:— */
        _battle_units[battle_unit_idx].movement_points -=
            path_cost[_battle_units[battle_unit_idx].cgy * COMBAT_GRID_WIDTH +
                      _battle_units[battle_unit_idx].cgx];
                                      /* byte SUB AL,[BX]; 131:0x8B297..0x8B2D9  160:=  com1:— */
    } else {
#if BUILD == MOM131
        _battle_units[battle_unit_idx].movement_points -= 2;
                                      /* ADD AL,FE (mod-256 subtract 2)
                                       * 131:0x8B2DB..0x8B2EC  160:—  com1:— */
#else
        if (charge_instant_move == ST_TRUE)
                                      /* JNE ->0x8B2EE; 131:—  160:0x8B2DB..0x8B2E3  com1:— */
            _battle_units[battle_unit_idx].movement_points -= 2;
                                      /* seven NOPs then ADD AL,FE
                                       * 131:—  160:0x8B2E5..0x8B2EC  com1:— */
#endif
    }
    /* common byte store to movement_points +0x07 */
                                      /* 131:0x8B2EE..0x8B2FD  160:=  com1:— */
    return ST_TRUE;                  /* AX=1; JMP ->0x8AA64 then epilogue
                                       * 131:0x8B301..0x8B30C  160:=  com1:— */
}

#if BUILD == MOM131
/* Exported overlay entry 0390:002A in 1.31.  It sorts the first `count`
 * 16-bit battle-unit indices into ascending signed-byte movement_points. */
void __far Sort_Battle_Unit_Indices_By_Movement_Points(int16_t *indices,
                                                        int16_t count)
{
    /* prologue, SI=indices; 131:0x89448..0x8944F  160:—  com1:— */
    int16_t i;
    int8_t j, current_idx, previous_mp, current_mp;
    for (i = 1; i < count; ++i) {
                                      /* init/JMP ->0x894F5; JGE ->0x89500;
                                       * back JMP ->0x8945A
                                       * 131:0x89452..0x89457,0x894F2..0x894FD  160:—  com1:— */
        current_idx = (int8_t)indices[i];
                                      /* low-byte load 8A 00; 131:0x8945A..0x89461  160:—  com1:— */
        j = (int8_t)(i - 1);         /* byte DEC and CL copy; 131:0x89464..0x8946B  160:—  com1:— */
        previous_mp = _battle_units[indices[j]].movement_points;
                                      /* CBW/SHL, index load, *0x6E, +_battle_units, byte load;
                                       * 131:0x8946B..0x89483  160:—  com1:— */
        current_mp = _battle_units[current_idx].movement_points;
                                      /* CBW/*0x6E/byte load; 131:0x89486..0x89499  160:—  com1:— */
        while (j > -1 && previous_mp > current_mp) {
                                      /* JLE ->0x894E2; JG ->0x8949E
                                       * 131:0x894D5..0x894E0  160:—  com1:— */
            indices[j + 1] = indices[j];
                                      /* two sign extensions/index scales and word store 89 00
                                       * 131:0x8949E..0x894B1  160:—  com1:— */
            --j;                     /* 131:0x894B3  160:—  com1:— */
            if (j > -1)              /* JLE ->0x894D5  131:0x894B5..0x894B8  160:—  com1:— */
                previous_mp = _battle_units[indices[j]].movement_points;
                                      /* 131:0x894BA..0x894D2  160:—  com1:— */
        }
        indices[j + 1] = (int16_t)current_idx;
                                      /* CBW/index scale/word store 89 00
                                       * 131:0x894E2..0x894F0  160:—  com1:— */
    }
    /* epilogue/retf; 131:0x89500..0x89504  160:—  com1:— */
}
#endif


/* D37: complete CoM 6.08 post-combat result materialization.
 * Durable control-flow, ABI, write census, and fact/inference evidence:
 * D37.evidence.md. This build-only body covers raw [0x9BCE0,0x9D535). */
#if BUILD == COM1
#define BUS_RECALLED                         0x01
#define BUS_FLEE                             0x02
#define BUS_UNINVOLVED                       0x03
#define BUS_OVERFLOW_REPROCESS               0x0C
#define BUE_CONFUSION                        0x0002
#define BUE_CREATURE_BINDING                 0x2000
#define BUE_POSSESSION                       0x4000
#define UA_CREATE_OUTPOST                    0x0020
#define UA_NONCORPOREAL                      0x0800
#define UA_REGENERATION                      0x2000
#define ATTRIB1_REJECT_MASK                  0x0060
#define ATTRIB1_UNDEAD_MARK                  0x0040
#define UM_UNDEAD                            0x20
#define UE_REGENERATION_LOW                  0x00000040UL
#define UE_MYSTIC_SURGE                      0x00200000UL
#define RACE_ARCANE_BOUND                    0x0F
#define COM1_UNITTYPE_NORMAL_CEILING         0x97 /* R6.1a, Q18 */
#define UNITTYPE_GARGOYLES                   0x9C
#define UNITTYPE_ZOMBIES                     0xAE
#define NEUTRAL_PLAYER                       5
#define HUMAN_PLAYER                         0
#define UNDEAD_DIRECT_ATTRIBUTE_SKILL_GATE   0x00F0
#define MAX_STACK_AFTER_CONVERSION           10
#define MAX_RECOVERED_ITEMS                  18
#define NUM_BUILDINGS                        36
#define NUM_HERO_ITEMS                       3
#define RARE_UNIT_COST                       500
#define FAME_XP_THRESHOLD                    12
#define COMBAT_ENV_ARMY                      0
#define COMBAT_ENV_CITY                      1
#define COMBAT_ENV_LAIR                      5
#define RESULT_MESSAGE_NORMALIZE_ALL         4
#define RESULT_MESSAGE_HIDE_UNDEAD_COUNTS    6
#define PLAYER_GLOBAL_ZOMBIE_MASTERY         2
#define RAIDERS_WON_RESULT                   0x029B
#define RAMPAGE_RUINS_RESULT                 0x029C
#define DIPLO_ACTION_COMBAT                  8
#define KILL_NORMAL                          0
#define KILL_DISAPPEARED                     2
#define MOUSE_LIST_REPLACE                   1

/* 131:—  160:—  com1:0x9BCE0 */
void far End_Of_Combat(int16_t winner, int16_t *item_count,
                       int16_t item_list[], int16_t msg_type)
{
    int16_t i, j, k, survivor_count, experience, zombies, undead;
    int16_t diplomatic_value, lair_secondary_slot_empty, rare_foe, city_loss, destroy_chance;
    int16_t first_neutral_is_fantastic; /* [bp-0x22], intentionally uninitialized */
    int16_t building_lost[NUM_BUILDINGS], hp_delta;
    int16_t human_strength, enemy_lost_strength, human_lost_strength;
    uint32_t enchantments;
    char temp_buffer[10];

    /* 131:—  160:—  com1:0x9BCE8 */ rare_foe = 0;
    /* 131:—  160:—  com1:0x9BCED */ RESULT_MESSAGE_TYPE = msg_type;
    /* 131:—  160:—  com1:0x9BCF3 */ POPULATION_LOST = 0;
    /* 131:—  160:—  com1:0x9BCF9 */ BUILDINGS_LOST_COUNT = 0;
    /* 131:—  160:—  com1:0x9BCFF */ GOLD_REWARD = 0;

    /* 131:—  160:—  com1:0x9BD05 */
    if (winner < HUMAN_PLAYER || winner > NEUTRAL_PLAYER)
        /* 131:—  160:—  com1:0x9BD11 */
        for (i = 0; i < COMBAT_UNIT_COUNT; ++i)
            /* 131:—  160:—  com1:0x9BD15 */
            if (_battle_units[i].controller_idx == winner)
                /* 131:—  160:—  com1:0x9BD2C */ _battle_units[i].status = BUS_GONE;

    /* 131:—  160:—  com1:0x9BD45 */ *item_count = 0;
    /* 131:—  160:—  com1:0x9BD4C */ experience = 0;
    /* 131:—  160:—  com1:0x9BD51 */ zombies = 0;
    /* 131:—  160:—  com1:0x9BD56 */ undead = 0;
    /* 131:—  160:—  com1:0x9BD5B */ lair_secondary_slot_empty = 0;
    /* 131:—  160:—  com1:0x9BD60 */
    if (COMBAT_ENVIRONMENT == COMBAT_ENV_LAIR) {
        /* 131:—  160:—  com1:0x9BD67 */ LAIR(COMBAT_ENV_INDEX)->guard1_count &= 0xF0;
        /* 131:—  160:—  com1:0x9BD8F */
        if ((LAIR(COMBAT_ENV_INDEX)->guard2_count & 0x0F) == 0)
            /* 131:—  160:—  com1:0x9BDA4 */ lair_secondary_slot_empty = 1;
        /* 131:—  160:—  com1:0x9BDA9 */ LAIR(COMBAT_ENV_INDEX)->guard2_count &= 0xF0;
    }

    /* 131:—  160:—  com1:0x9BDBC */ bp_helper_zero_three_strength_accumulators();
    /* 131:—  160:—  com1:0x9BDBF */ memset(DS_3AAC, 0, 35);
    /* 131:—  160:—  com1:0x9BDCB */ diplomatic_value = 0;
    /* 131:—  160:—  com1:0x9BDD1 */ survivor_count = 0;

    /* 131:—  160:—  com1:0x9BDD6 */
    for (i = 0; i < COMBAT_UNIT_COUNT; ++i) {
        /* 131:—  160:—  com1:0x9BDDB */
        if (_battle_units[i].Combat_Effects & BUE_CONFUSION)
            /* CoM patch is unconditional; no owner test remains. */
            /* 131:—  160:—  com1:0x9BDF0 */ _battle_units[i].status = BUS_GONE;

        /* 131:—  160:—  com1:0x9BE62 */
        if (msg_type == RESULT_MESSAGE_NORMALIZE_ALL || _battle_units[i].controller_idx == winner) {
            /* 131:—  160:—  com1:0x9BE72 */
            if (_battle_units[i].status == BUS_UNINVOLVED)
                /* 131:—  160:—  com1:0x9BE86 */ _battle_units[i].status = BUS_ACTIVE;
        } else {
            /* 131:—  160:—  com1:0x9BE9A */
            if (_battle_units[i].status == BUS_UNINVOLVED)
                /* 131:—  160:—  com1:0x9BEAE */ _battle_units[i].status = BUS_FLEE;
        }

        /* 131:—  160:—  com1:0x9BEC0 */
        enchantments = _battle_units[i].enchantments | _UNITS[_battle_units[i].unit_idx].enchantments
                     | _battle_units[i].item_enchantments;

        /* 131:—  160:—  com1:0x9BF1B */
        if (_battle_units[i].Combat_Effects & (BUE_POSSESSION | BUE_CREATURE_BINDING))
            /* The controller comparison at 0x9BF52 has no branch; CoM always executes this write. */
            /* 131:—  160:—  com1:0x9BF45 */ _battle_units[i].status = BUS_GONE;

        /* Retained, unreachable after the unconditional jump at 0x9BF6E. */
        /* 131:—  160:—  com1:0x9BF70 */
        if (false) {
            if (_battle_units[i].controller_idx == COMBAT_ATTACKER)
                /* 131:—  160:—  com1:0x9BF88 */ _battle_units[i].controller_idx = (int8_t)COMBAT_DEFENDER;
            else
                /* 131:—  160:—  com1:0x9BF9A */ _battle_units[i].controller_idx = (int8_t)COMBAT_ATTACKER;
        }

        /* 131:—  160:—  com1:0x9BFAE */
        if (_battle_units[i].status <= BUS_DEAD || _battle_units[i].status == BUS_FLEE ||
            _battle_units[i].status == BUS_RECALLED) {
            /* 131:—  160:—  com1:0x9BFED */
            if ((_battle_units[i].Move_Flags & 0x0100) || (_battle_units[i].Abilities & UA_REGENERATION) ||
                (enchantments & UE_REGENERATION_LOW)) {
                /* 131:—  160:—  com1:0x9C016 */
                if (_battle_units[i].controller_idx == winner && _battle_units[i].status != BUS_RECALLED)
                    /* 131:—  160:—  com1:0x9C02D */ _battle_units[i].status = BUS_ACTIVE;
                /* 131:—  160:—  com1:0x9C03F */ _battle_units[i].Cur_Figures = _battle_units[i].Max_Figures;
                /* 131:—  160:—  com1:0x9C063 */
                _battle_units[i].enchantments &= ~UE_MYSTIC_SURGE;
                /* 131:—  160:—  com1:0x9C070 */ _battle_units[i].front_figure_damage = 0;
            }
        }

        /* 131:—  160:—  com1:0x9C083 */
        if (_battle_units[i].status != BUS_UNINVOLVED) {
            if (_battle_units[i].controller_idx == HUMAN_PLAYER)
                /* 131:—  160:—  com1:0x9C098 */ human_strength += _battle_units[i].cost;
            if (_battle_units[i].status != BUS_ACTIVE) {
                /* 131:—  160:—  com1:0x9C0AC */
                int16_t lost = (_battle_units[i].status == BUS_FLEE) ? _battle_units[i].cost / 2 : _battle_units[i].cost;
                if (_battle_units[i].controller_idx != HUMAN_PLAYER)
                    /* 131:—  160:—  com1:0x9C0B2 */ enemy_lost_strength += lost;
                else
                    /* 131:—  160:—  com1:0x9C0BC */ human_lost_strength += lost;
            }
        }

        /* 131:—  160:—  com1:0x9C0FC */
        if (_battle_units[i].enchantments & UE_MYSTIC_SURGE) {
            /* 131:—  160:—  com1:0x9C103 */ _battle_units[i].Cur_Figures = 1;
            /* 131:—  160:—  com1:0x9C108 */ _battle_units[i].front_figure_damage = _battle_units[i].hits - 1;
        }

        /* 131:—  160:—  com1:0x9C163 */
        if (_battle_units[i].controller_idx == winner && _battle_units[i].status == BUS_ACTIVE)
            /* 131:—  160:—  com1:0x9C18E */ ++survivor_count;
    }

    /* 131:—  160:—  com1:0x9C19B */ human_strength /= 10;
    /* 131:—  160:—  com1:0x9C1A7 */
    { int16_t pct = human_lost_strength == 0 ? 100
                    : MIN(100, (50 * enemy_lost_strength) / human_lost_strength);
      /* 131:—  160:—  com1:0x9C1BE */ UNKNOWN_DWORD_9F0E += (int32_t)pct * human_strength;
      /* 131:—  160:—  com1:0x9C1C9 */ UNKNOWN_DWORD_A204 += (uint16_t)human_strength; }

    /* 131:—  160:—  com1:0x9C1DC */ produce_drained_candidates_from_item_bit_0x10000000__external_bp_sharing();
reprocess_overflow:
    /* 131:—  160:—  com1:0x9C1DF */ Retreat_From_Combat(winner);
    /* 131:—  160:—  com1:0x9C1E8 */ GUI_MULTIPURPOSE_INT = 0;

    /* 131:—  160:—  com1:0x9C1EE */
    for (i = 0; i < COMBAT_UNIT_COUNT; ++i) {
        /* 131:—  160:—  com1:0x9C1F3 */
        if (_battle_units[i].controller_idx != winner &&
            !(_battle_units[i].Abilities & UA_NONCORPOREAL) &&
            _battle_units[i].status == BUS_DRAINED &&
            !(_battle_units[i].Combat_Effects & BUE_BLACK_SLEEP) &&
            !(_battle_units[i].Attribs_1 & ATTRIB1_REJECT_MASK) &&
            _UNITS[_battle_units[i].unit_idx].Hero_Slot == -1 &&
            (!(_battle_units[i].attack_attributes & ATT_SUPERNATURAL) ||
             PLAYER(winner)->Nominal_Skill >= UNDEAD_DIRECT_ATTRIBUTE_SKILL_GATE)) {
            /* 131:—  160:—  com1:0x9C2B7 */ _battle_units[i].Cur_Figures = _battle_units[i].Max_Figures;
            /* 131:—  160:—  com1:0x9C2CC */ _battle_units[i].front_figure_damage = 0;
            /* 131:—  160:—  com1:0x9C2D1 */ _battle_units[i].Attribs_1 |= ATTRIB1_UNDEAD_MARK;
            /* 131:—  160:—  com1:0x9C2D6 */ _battle_units[i].race = RACE_DEATH;
            /* 131:—  160:—  com1:0x9C2EC */ _UNITS[_battle_units[i].unit_idx].wx = COMBAT_WX;
            /* 131:—  160:—  com1:0x9C2EF */ _UNITS[_battle_units[i].unit_idx].Finished = 1;
            /* 131:—  160:—  com1:0x9C2F4 */ _UNITS[_battle_units[i].unit_idx].moves2 = 0;
            /* 131:—  160:—  com1:0x9C2F9 */ _UNITS[_battle_units[i].unit_idx].Status = 0;
            /* 8-bit patched add: no carry into the high byte. */
            /* 131:—  160:—  com1:0x9C2FE */ *(uint8_t *)&diplomatic_value += 3;
            /* 131:—  160:—  com1:0x9C305 */ _UNITS[_battle_units[i].unit_idx].wy = COMBAT_WY;
            /* 131:—  160:—  com1:0x9C30C */ _UNITS[_battle_units[i].unit_idx].wp = COMBAT_WP;
            /* 131:—  160:—  com1:0x9C313 */ _UNITS[_battle_units[i].unit_idx].owner_idx = (int8_t)winner;
            /* 131:—  160:—  com1:0x9C355 */ _UNITS[_battle_units[i].unit_idx].mutations |= UM_UNDEAD;
            /* 131:—  160:—  com1:0x9C369 */ _battle_units[i].controller_idx = (int8_t)winner;
            /* 131:—  160:—  com1:0x9C36D */ ++undead;
            /* 131:—  160:—  com1:0x9C370 */ ++survivor_count;
            /* 131:—  160:—  com1:0x9C373 */ experience += 2;
            /* 131:—  160:—  com1:0x9C377 */ _battle_units[i].status = BUS_ACTIVE;
            /* 131:—  160:—  com1:0x9C37C */
            if ((int8_t)(uint8_t)survivor_count >= MAX_STACK_AFTER_CONVERSION) {
                /* 131:—  160:—  com1:0x9C382 */ _battle_units[i].status = BUS_OVERFLOW_REPROCESS;
                goto reprocess_overflow;
            }
        }

        /* 131:—  160:—  com1:0x9C398 */
        if (PLAYER(winner)->Globals[PLAYER_GLOBAL_ZOMBIE_MASTERY] > 0 && _battle_units[i].status == BUS_DEAD &&
            !(_battle_units[i].Attribs_1 & ATTRIB1_REJECT_MASK) && _battle_units[i].race < RACE_ARCANE_BOUND &&
            _UNITS[_battle_units[i].unit_idx].Hero_Slot == -1) {
            /* Raw 0x9C3FF comparison with 9 is followed by unconditional JMP 0x9C408. */
            if (_battle_units[i].controller_idx != winner) {
                /* 131:—  160:—  com1:0x9C41F */ experience += 2;
                /* 8-bit patched add: no carry into the high byte. */
                /* 131:—  160:—  com1:0x9C423 */ *(uint8_t *)&diplomatic_value += 3;
            }
            /* 131:—  160:—  com1:0x9C427 */ ++zombies;
            /* 131:—  160:—  com1:0x9C42A */ _battle_units[i].race = RACE_DEATH;
            /* 131:—  160:—  com1:0x9C43C */ _battle_units[i].hits = 3;
            /* 131:—  160:—  com1:0x9C45B */ _UNITS[_battle_units[i].unit_idx].Sight_Range = 1;
            /* 131:—  160:—  com1:0x9C460 */ _UNITS[_battle_units[i].unit_idx].type = UNITTYPE_ZOMBIES;
            /* 131:—  160:—  com1:0x9C465 */ _UNITS[_battle_units[i].unit_idx].Finished = 1;
            /* 131:—  160:—  com1:0x9C46A */ _UNITS[_battle_units[i].unit_idx].moves2 = 0;
            /* 131:—  160:—  com1:0x9C46F */ _UNITS[_battle_units[i].unit_idx].Status = 0;
            /* 131:—  160:—  com1:0x9C474 */ _UNITS[_battle_units[i].unit_idx].owner_idx = (int8_t)winner;
            /* 131:—  160:—  com1:0x9C47B */ _UNITS[_battle_units[i].unit_idx].XP = 0;
            /* 131:—  160:—  com1:0x9C49C */ _UNITS[_battle_units[i].unit_idx].Level = 0;
            /* 131:—  160:—  com1:0x9C4BC */ _UNITS[_battle_units[i].unit_idx].wx = COMBAT_WX;
            /* 131:—  160:—  com1:0x9C4DD */ _UNITS[_battle_units[i].unit_idx].wy = COMBAT_WY;
            /* 131:—  160:—  com1:0x9C4FF */ _UNITS[_battle_units[i].unit_idx].wp = COMBAT_WP;
            /* 131:—  160:—  com1:0x9C513 */ _battle_units[i].Cur_Figures = DS_BYTE_1A29;
            /* 131:—  160:—  com1:0x9C527 */ _battle_units[i].Max_Figures = DS_BYTE_1A29;
            /* 131:—  160:—  com1:0x9C52E */ _battle_units[i].controller_idx = (int8_t)winner;
            /* 131:—  160:—  com1:0x9C536 */ _battle_units[i].status = BUS_ACTIVE;
            /* 131:—  160:—  com1:0x9C53B */ _battle_units[i].front_figure_damage = 0;
            /* 131:—  160:—  com1:0x9C540 */ ++survivor_count;
            /* 131:—  160:—  com1:0x9C543 */
            if ((int8_t)(uint8_t)survivor_count >= MAX_STACK_AFTER_CONVERSION) {
                /* 131:—  160:—  com1:0x9C549 */ _battle_units[i].status = BUS_OVERFLOW_REPROCESS;
                goto reprocess_overflow;
            }
        }
    }

    /* 131:—  160:—  com1:0x9C567 */
    if (COMBAT_ENVIRONMENT == COMBAT_ENV_CITY) {
        /* 131:—  160:—  com1:0x9C571 */ POPULATION_LOST = 0;
        /* 131:—  160:—  com1:0x9C577 */ BUILDINGS_LOST_COUNT = 0;
        /* 131:—  160:—  com1:0x9C57D */
        if (winner == COMBAT_ATTACKER) {
            /* 131:—  160:—  com1:0x9C589 */
            if (COMBAT_DEFENDER != NEUTRAL_PLAYER) {
                /* 131:—  160:—  com1:0x9C590 */ PLAYER(COMBAT_DEFENDER)->fame -= CITY(COMBAT_ENV_INDEX)->size;
                /* 131:—  160:—  com1:0x9C5B3 */ PLAYER(COMBAT_DEFENDER)->fame = MAX(0, PLAYER(COMBAT_DEFENDER)->fame);
            }
            /* 131:—  160:—  com1:0x9C5D4 */
            if (COMBAT_DEFENDER == HUMAN_PLAYER)
                /* 131:—  160:—  com1:0x9C5DB */ GUI_MULTIPURPOSE_INT -= CITY(COMBAT_ENV_INDEX)->size;

            /* One call at 0x9C600; 0x9C603 tests its inherited-SI result. */
            /* 131:—  160:—  com1:0x9C600 */
            if (bp_helper_city_requires_automatic_raze()) RAZE_CITY = 1;
            else if (winner == HUMAN_PLAYER) {
                /* 131:—  160:—  com1:0x9C615 */
                if (MAGIC_SET_RAZE_CITY == 1 && Raze_City_Prompt(DS_5EA6) == 0)
                    /* 131:—  160:—  com1:0x9C62C */ RAZE_CITY = 1;
            } else if (winner < NUM_PLAYERS)
                /* 131:—  160:—  com1:0x9C634 */ RAZE_CITY = Raze_Check(winner, COMBAT_ENV_INDEX);

            /* 131:—  160:—  com1:0x9C64E */
            if (!RAZE_CITY) {
                /* 131:—  160:—  com1:0x9C658 */ GOLD_REWARD = MAX(0, CITY(COMBAT_ENV_INDEX)->size - 2);
                /* 131:—  160:—  com1:0x9C67E */ PLAYER(winner)->fame += GOLD_REWARD;
                /* 131:—  160:—  com1:0x9C694 */ if (winner == HUMAN_PLAYER) GUI_MULTIPURPOSE_INT += GOLD_REWARD;
                /* 131:—  160:—  com1:0x9C6A1 */ GOLD_REWARD = 0;
                /* 131:—  160:—  com1:0x9C6AC */
                if (UNKNOWN_WORD_912A == 0) {
                    /* 131:—  160:—  com1:0x9C6B3 */ GOLD_REWARD = City_Gold(COMBAT_ENV_INDEX);
                    /* 131:—  160:—  com1:0x9C6C0 */ if (winner < NUM_PLAYERS) Player_Add_Gold(winner, GOLD_REWARD);
                    /* 131:—  160:—  com1:0x9C6D7 */
                    if (CITY(COMBAT_ENV_INDEX)->owner_idx < NUM_PLAYERS)
                        PLAYER(COMBAT_DEFENDER)->gold_reserve -= GOLD_REWARD;
                }
            } else {
                /* CoM raw adds, rather than subtracts, both summary and fame. */
                /* 131:—  160:—  com1:0x9C705 */ GOLD_REWARD = CITY(COMBAT_ENV_INDEX)->size;
                /* 131:—  160:—  com1:0x9C71B */ if (winner == HUMAN_PLAYER) GUI_MULTIPURPOSE_INT += GOLD_REWARD;
                /* 131:—  160:—  com1:0x9C728 */ PLAYER(winner)->fame += GOLD_REWARD;
                /* 131:—  160:—  com1:0x9C73A */ PLAYER(winner)->fame = MAX(0, PLAYER(winner)->fame);
                /* 131:—  160:—  com1:0x9C747 */ GOLD_REWARD = 0;
                /* 131:—  160:—  com1:0x9C74D */
                if (UNKNOWN_WORD_912A == 0) {
                    /* 131:—  160:—  com1:0x9C75B */ GOLD_REWARD = City_Gold(COMBAT_ENV_INDEX);
                    /* 131:—  160:—  com1:0x9C768 */
                    if (CITY(COMBAT_ENV_INDEX)->owner_idx < NUM_PLAYERS)
                        PLAYER(COMBAT_DEFENDER)->gold_reserve -= GOLD_REWARD;
                    /* 131:—  160:—  com1:0x9C793 */
                    for (i = 3; i < NUM_BUILDINGS; ++i)
                        /* 131:—  160:—  com1:0x9C798 */
                        if (CITY(COMBAT_ENV_INDEX)->bldg_status[i] > -1)
                            GOLD_REWARD += BUILDING_TABLE[i].construction_cost / 10;
                    /* 131:—  160:—  com1:0x9C7D0 */
                    if (winner < NUM_PLAYERS) Player_Add_Gold(winner, GOLD_REWARD);
                }
            }
        } else {
            /* 131:—  160:—  com1:0x9C7E9 */ GOLD_REWARD = 0;
        }

        /* 131:—  160:—  com1:0x9C7EF */
        if (CITY(COMBAT_ENV_INDEX)->population != 0) {
            /* 131:—  160:—  com1:0x9C807 */ int16_t population_pct = COMBAT_CITY_DAMAGE * 2;
            /* 131:—  160:—  com1:0x9C80F */
            if (winner == COMBAT_ATTACKER) {
                if (winner == NEUTRAL_PLAYER) {
                    /* 131:—  160:—  com1:0x9C81E */
                    for (i = 0; i < COMBAT_UNIT_COUNT; ++i) {
                        /* 131:—  160:—  com1:0x9C822 */
                        if (_battle_units[i].controller_idx == NEUTRAL_PLAYER) {
                            /* 131:—  160:—  com1:0x9C836 */
                            first_neutral_is_fantastic = (_battle_units[i].Abilities & 1) != 0;
                            /* Both assignment arms jump out at 0x9C850/0x9C857. */
                            break;
                        }
                    }
                    /* 131:—  160:—  com1:0x9C860 */
                    if (first_neutral_is_fantastic == 1) {
                        /* 131:—  160:—  com1:0x9C866 */ population_pct += 50;
                        /* 131:—  160:—  com1:0x9C86A */ ACTIVE_BATTLE_UNIT = Rampage_Combat_City();
                    } else
                        /* 131:—  160:—  com1:0x9C874 */ ACTIVE_BATTLE_UNIT = RAIDERS_WON_RESULT;
                } else
                    /* 131:—  160:—  com1:0x9C87C */ population_pct += 10;
            }
            /* 131:—  160:—  com1:0x9C880 */ population_pct = MIN(population_pct, 50);
            /* 131:—  160:—  com1:0x9C88B */ city_loss = 0;
            /* 131:—  160:—  com1:0x9C88D */
            for (i = 0; i < CITY(COMBAT_ENV_INDEX)->population - 1; ++i)
                /* 131:—  160:—  com1:0x9C891 */ if (Random(100) <= population_pct) ++city_loss;
            /* 131:—  160:—  com1:0x9C8BA */
            for (i = 0; i < NUM_BUILDINGS; ++i) building_lost[i] = 0;
            /* 131:—  160:—  com1:0x9C8D1 */ destroy_chance = COMBAT_CITY_DAMAGE;
            /* 131:—  160:—  com1:0x9C8D7 */
            if (winner == COMBAT_ATTACKER) {
                if (winner == NEUTRAL_PLAYER)
                    /* 131:—  160:—  com1:0x9C8E6 */ destroy_chance += 50;
                else
                    /* 131:—  160:—  com1:0x9C8EC */ bp_helper_add_difficulty_destruction_bonus();
            }
            /* 131:—  160:—  com1:0x9C8F0 */ destroy_chance = MIN(destroy_chance, 75);
            /* 131:—  160:—  com1:0x9C8FB */
            if (ACTIVE_BATTLE_UNIT != RAMPAGE_RUINS_RESULT)
                /* 131:—  160:—  com1:0x9C903 */
                Apply_Damage_To_City(COMBAT_ENV_INDEX, city_loss, destroy_chance, building_lost);

            /* 0x9C917 performs a dead winner/defender comparison; 0x9C91E then jumps over
               the retained message-compaction island unconditionally. */
            if (false) {
                /* 131:—  160:—  com1:0x9C920 */
                for (i = 0; i < BUILDING_COMPLETION_MESSAGE_COUNT; ++i) {
                    /* 131:—  160:—  com1:0x9C924 */
                    if (BUILDING_COMPLETION_MESSAGE_CITY[i] == COMBAT_ENV_INDEX) {
                        /* 131:—  160:—  com1:0x9C935 */
                        for (j = i; j < BUILDING_COMPLETION_MESSAGE_COUNT; ++j)
                            /* Copies the next record's city byte over the current record. */
                            /* 131:—  160:—  com1:0x9C939 */
                            BUILDING_COMPLETION_MESSAGE_CITY[j] =
                                BUILDING_COMPLETION_MESSAGE_CITY[j + 1];
                        /* 131:—  160:—  com1:0x9C956 */
                        --BUILDING_COMPLETION_MESSAGE_COUNT;
                    }
                }
            }

            /* 131:—  160:—  com1:0x9C967 */ BUILDINGS_LOST_COUNT = 0;
            /* 131:—  160:—  com1:0x9C96D */
            for (i = 0; i < NUM_BUILDINGS; ++i)
                /* 131:—  160:—  com1:0x9C971 */ if (building_lost[i] > 0) ++BUILDINGS_LOST_COUNT;
            /* 131:—  160:—  com1:0x9C989 */ POPULATION_LOST = city_loss;
            /* The published near pointer expires when this far frame returns. */
            /* 131:—  160:—  com1:0x9C98D */ LOST_BUILDINGS_PTR = building_lost;
        }
    }

    /* 131:—  160:—  com1:0x9C993 */
    for (i = 0; i < COMBAT_UNIT_COUNT; ++i) {
        /* 131:—  160:—  com1:0x9C998 */
        if (COMBAT_ENVIRONMENT == COMBAT_ENV_LAIR && winner == NEUTRAL_PLAYER &&
            _battle_units[i].controller_idx == NEUTRAL_PLAYER && _battle_units[i].status == BUS_ACTIVE) {
            /* 131:—  160:—  com1:0x9C9D9 */
            if (_UNITS[_battle_units[i].unit_idx].type == LAIR(COMBAT_ENV_INDEX)->guard1_unit_type) {
                /* 131:—  160:—  com1:0x9CA14 */ ++LAIR(COMBAT_ENV_INDEX)->guard1_count;
                /* 131:—  160:—  com1:0x9CA3C */ _battle_units[i].status = BUS_DEAD;
            } else if (_UNITS[_battle_units[i].unit_idx].type == LAIR(COMBAT_ENV_INDEX)->guard2_unit_type) {
                /* 131:—  160:—  com1:0x9CA8C */ ++LAIR(COMBAT_ENV_INDEX)->guard2_count;
                /* 131:—  160:—  com1:0x9CAB4 */ _battle_units[i].status = BUS_DEAD;
            } else if (lair_secondary_slot_empty == 1) {
                /* 131:—  160:—  com1:0x9CACF */ LAIR(COMBAT_ENV_INDEX)->guard2_unit_type = _UNITS[_battle_units[i].unit_idx].type;
                /* 131:—  160:—  com1:0x9CB02 */ LAIR(COMBAT_ENV_INDEX)->guard2_count += 0x11;
                /* 131:—  160:—  com1:0x9CB2A */ _battle_units[i].status = BUS_DEAD;
                /* 131:—  160:—  com1:0x9CB3C */ lair_secondary_slot_empty = 0;
            } else
                /* 131:—  160:—  com1:0x9CB43 */ _battle_units[i].status = BUS_DEAD;
        }

        /* 131:—  160:—  com1:0x9CB55 */
        if (msg_type >= RESULT_MESSAGE_HIDE_UNDEAD_COUNTS) { zombies = 0; undead = 0; }

        /* Exact dead/removal admission, including neutral-environment exceptions. */
        /* 131:—  160:—  com1:0x9CB67 */
        bool remove = _battle_units[i].status > BUS_ACTIVE || _UNITS[_battle_units[i].unit_idx].wp == UNIT_WP_GONE;
        /* 131:—  160:—  com1:0x9CBAB */
        if (!remove && _UNITS[_battle_units[i].unit_idx].owner_idx == NEUTRAL_PLAYER) {
            if (COMBAT_ENVIRONMENT != 0) {
                if (COMBAT_ENVIRONMENT != 1) remove = true;
                else if (_battle_units[i].race >= RACE_ARCANE_BOUND && winner == NEUTRAL_PLAYER) remove = true;
            }
        }

        /* 131:—  160:—  com1:0x9CBDE */
        if (remove) {
            if (_battle_units[i].controller_idx != winner) {
                /* 131:—  160:—  com1:0x9CBF5 */
                experience += 1 + ((_battle_units[i].cost >> 5) /
                              (((uint8_t)COMBAT_ATTACKER == NEUTRAL_PLAYER ||
                                (uint8_t)COMBAT_DEFENDER == NEUTRAL_PLAYER) ? 2 : 1));
                /* 131:—  160:—  com1:0x9CC13 */
                if (UNIT_TYPE_TABLE[_UNITS[_battle_units[i].unit_idx].type].cost >= RARE_UNIT_COST) rare_foe = 1;
            }
            /* 131:—  160:—  com1:0x9CC3B */
            if (_battle_units[i].controller_idx == COMBAT_DEFENDER &&
                _UNITS[_battle_units[i].unit_idx].wp != UNIT_WP_GONE) {
                if (_UNITS[_battle_units[i].unit_idx].Hero_Slot > -1)
                    /* 131:—  160:—  com1:0x9CC8D */ diplomatic_value += 30;
                else {
                    /* 131:—  160:—  com1:0x9CC93 */ diplomatic_value += Random(5);
                    /* 131:—  160:—  com1:0x9CCA0 */
                    if (_battle_units[i].Construction > 0 || (_battle_units[i].Abilities & UA_CREATE_OUTPOST))
                        /* 131:—  160:—  com1:0x9CCC9 */ diplomatic_value += Random(20);
                }
            }

            /* 131:—  160:—  com1:0x9CCD6 */
            if (_UNITS[_battle_units[i].unit_idx].Hero_Slot > -1) {
                /* 131:—  160:—  com1:0x9CCFB */
                for (j = 0; j < NUM_HERO_ITEMS; ++j) {
                    int16_t *slot = HERO_ITEM_SLOT(_UNITS[_battle_units[i].unit_idx].owner_idx,
                                                  _UNITS[_battle_units[i].unit_idx].Hero_Slot, j);
                    /* 131:—  160:—  com1:0x9CD00 */
                    if (*slot > -1) {
                        if (_battle_units[i].status == BUS_GONE)
                            /* 131:—  160:—  com1:0x9CD72 */ Remove_Item(*slot);
                        else if (*item_count < MAX_RECOVERED_ITEMS) {
                            /* 131:—  160:—  com1:0x9CDDB */ item_list[*item_count] = *slot;
                            /* 131:—  160:—  com1:0x9CE41 */ ++*item_count;
                        } else
                            /* 131:—  160:—  com1:0x9CE4E */ Remove_Item(*slot);
                    }
                    /* 131:—  160:—  com1:0x9CEAC */ *slot = -1;
                }

                /* 131:—  160:—  com1:0x9CF0F */
                if (_battle_units[i].controller_idx != winner) {
                    int16_t fame_loss = (_UNITS[_battle_units[i].unit_idx].Level + 1) / 2;
                    /* 131:—  160:—  com1:0x9CF29 */
                    if (_battle_units[i].controller_idx == HUMAN_PLAYER) GUI_MULTIPURPOSE_INT -= fame_loss;
                    /* 131:—  160:—  com1:0x9CF67 */ PLAYER(_battle_units[i].controller_idx)->fame -= fame_loss;
                }
            }

            /* 131:—  160:—  com1:0x9CFAC */
            Kill_Unit(_battle_units[i].unit_idx,
                      (_battle_units[i].status == BUS_GONE || (_UNITS[_battle_units[i].unit_idx].mutations & UM_UNDEAD))
                      ? KILL_DISAPPEARED : KILL_NORMAL);
        } else {
            /* 131:—  160:—  com1:0x9D005 */ _battle_units[i].front_figure_damage = MAX(0, _battle_units[i].front_figure_damage);
            /* 131:—  160:—  com1:0x9D02B */ _battle_units[i].Extra_Hits = 0;
            /* 131:—  160:—  com1:0x9D03D */ _battle_units[i].enchantments = 0;
            /* 131:—  160:—  com1:0x9D056 */ hp_delta = Battle_Unit_Hit_Points((&_battle_units[i]));
            /* 131:—  160:—  com1:0x9D072 */ hp_delta -= _battle_units[i].hits;
            /* 131:—  160:—  com1:0x9D08A */ _battle_units[i].front_figure_damage -= hp_delta;
            /* 131:—  160:—  com1:0x9D0B1 */ _battle_units[i].front_figure_damage = MAX(0, _battle_units[i].front_figure_damage);
            /* 131:—  160:—  com1:0x9D0D7 */
            _UNITS[_battle_units[i].unit_idx].Damage =
                (_battle_units[i].Max_Figures - _battle_units[i].Cur_Figures) * (_battle_units[i].hits - hp_delta)
                + _battle_units[i].front_figure_damage;
            /* 131:—  160:—  com1:0x9D152 */
            if (_UNITS[_battle_units[i].unit_idx].owner_idx != winner)
                /* 131:—  160:—  com1:0x9D16D */ _UNITS[_battle_units[i].unit_idx].moves2 = 0;
        }
    }

    /* 131:—  160:—  com1:0x9D17C */
    if (COMBAT_DEFENDER != HUMAN_PLAYER && COMBAT_DEFENDER != NEUTRAL_PLAYER &&
        COMBAT_ATTACKER != NEUTRAL_PLAYER)
        /* 131:—  160:—  com1:0x9D191 */
        Change_Relations(-diplomatic_value, COMBAT_ATTACKER, COMBAT_DEFENDER,
                         DIPLO_ACTION_COMBAT, 0, 0);

    /* 131:—  160:—  com1:0x9D1B1 */
    if (COMBAT_ENVIRONMENT == COMBAT_ENV_LAIR && winner == NEUTRAL_PLAYER) {
        /* 131:—  160:—  com1:0x9D1C4 */
        if ((LAIR(COMBAT_ENV_INDEX)->guard1_count & 0x0F) == 0 &&
            (LAIR(COMBAT_ENV_INDEX)->guard2_count & 0x0F) > 0) {
            /* 131:—  160:—  com1:0x9D1F5 */ LAIR(COMBAT_ENV_INDEX)->guard1_count = LAIR(COMBAT_ENV_INDEX)->guard2_count;
            /* 131:—  160:—  com1:0x9D21B */ LAIR(COMBAT_ENV_INDEX)->guard1_unit_type = LAIR(COMBAT_ENV_INDEX)->guard2_unit_type;
            /* 131:—  160:—  com1:0x9D241 */ LAIR(COMBAT_ENV_INDEX)->guard2_count = 0;
            /* 131:—  160:—  com1:0x9D254 */ LAIR(COMBAT_ENV_INDEX)->guard2_unit_type = UNITTYPE_GARGOYLES;
        }
        /* 131:—  160:—  com1:0x9D267 */
        if (undead > 0 && LAIR(COMBAT_ENV_INDEX)->guard1_unit_type >= COM1_UNITTYPE_NORMAL_CEILING &&
            LAIR(COMBAT_ENV_INDEX)->guard2_unit_type >= COM1_UNITTYPE_NORMAL_CEILING)
            /* 131:—  160:—  com1:0x9D297 */ undead = 0;
    }

    /* 131:—  160:—  com1:0x9D29C */
    if (winner != NEUTRAL_PLAYER && experience >= FAME_XP_THRESHOLD) {
        /* 131:—  160:—  com1:0x9D2AE */ if (winner == HUMAN_PLAYER) ++GUI_MULTIPURPOSE_INT;
        /* 131:—  160:—  com1:0x9D2B8 */ ++PLAYER(winner)->fame;
        /* 131:—  160:—  com1:0x9D2D7 */
        if (winner == COMBAT_ATTACKER) {
            /* 131:—  160:—  com1:0x9D2E0 */
            if (PLAYER(COMBAT_DEFENDER)->fame > 20) {
                /* 131:—  160:—  com1:0x9D2F1 */ if (COMBAT_DEFENDER == HUMAN_PLAYER) --GUI_MULTIPURPOSE_INT;
                /* 131:—  160:—  com1:0x9D2FC */ --PLAYER(COMBAT_DEFENDER)->fame;
            }
        } else if (PLAYER(COMBAT_ATTACKER)->fame > 20) { /* com1:0x9D30C */
            /* 131:—  160:—  com1:0x9D31D */ if (COMBAT_ATTACKER == HUMAN_PLAYER) --GUI_MULTIPURPOSE_INT;
            /* 131:—  160:—  com1:0x9D328 */ --PLAYER(COMBAT_ATTACKER)->fame;
        }
    }
    /* 131:—  160:—  com1:0x9D336 */ if (winner == HUMAN_PLAYER) GUI_MULTIPURPOSE_INT += rare_foe;
    /* 131:—  160:—  com1:0x9D343 */ PLAYER(winner)->fame += rare_foe;
    /* 131:—  160:—  com1:0x9D354 */
    if (COMBAT_ATTACKER == HUMAN_PLAYER || COMBAT_DEFENDER == HUMAN_PLAYER)
        /* 131:—  160:—  com1:0x9D362 */ Combat_Results_Scroll();

    /* 131:—  160:—  com1:0x9D367 */
    for (i = 0; i < COMBAT_UNIT_COUNT; ++i)
        /* 131:—  160:—  com1:0x9D36C */
        if (_battle_units[i].status == BUS_ACTIVE && _UNITS[_battle_units[i].unit_idx].type < COM1_UNITTYPE_NORMAL_CEILING &&
            /* 0x9D385 loads BU race into CL but no later instruction consumes it. */
            !(_UNITS[_battle_units[i].unit_idx].mutations & UM_UNDEAD) &&
            _battle_units[i].controller_idx == (uint8_t)winner)
            /* 131:—  160:—  com1:0x9D3B3 */ bp_helper_add_experience_to_unit(experience);

    /* 131:—  160:—  com1:0x9D3F9 */
    if (COMBAT_ATTACKER == HUMAN_PLAYER || COMBAT_DEFENDER == HUMAN_PLAYER) {
        /* 131:—  160:—  com1:0x9D40A */
        if (zombies > 0) {
            /* 131:—  160:—  com1:0x9D410 */ itoa(zombies, temp_buffer, 10);
            /* 131:—  160:—  com1:0x9D423 */ strcpy(GUI_NEAR_MSG, temp_buffer);
            /* 131:—  160:—  com1:0x9D432 */ strcat(GUI_NEAR_MSG, zombies > 1 ? DS_5ED3 : DS_5EDF);
            /* 131:—  160:—  com1:0x9D44C */ strcat(GUI_NEAR_MSG, DS_5EE9);
            /* 131:—  160:—  com1:0x9D45B */ Undead_Animation(UNITTYPE_ZOMBIES);
        }
        /* 131:—  160:—  com1:0x9D465 */
        if (undead > 0) {
            /* 131:—  160:—  com1:0x9D46E */ itoa(undead, temp_buffer, 10);
            /* 131:—  160:—  com1:0x9D481 */ strcpy(GUI_NEAR_MSG, temp_buffer);
            /* 131:—  160:—  com1:0x9D490 */ strcat(GUI_NEAR_MSG, undead > 1 ? DS_5F09 : DS_5F2D);
            /* 131:—  160:—  com1:0x9D4AA */
            if (winner == HUMAN_PLAYER) strcat(GUI_NEAR_MSG, DS_5F51);
            else if (winner == NEUTRAL_PLAYER)
                /* 131:—  160:—  com1:0x9D4EF */ strcat(GUI_NEAR_MSG, undead > 1 ? DS_5F56 : DS_5F66);
            else {
                /* 131:—  160:—  com1:0x9D4C7 */ strcat(GUI_NEAR_MSG, PLAYER(winner)->name);
                /* 131:—  160:—  com1:0x9D4DE */ strcat(GUI_NEAR_MSG, DS_5F07);
            }
            /* 131:—  160:—  com1:0x9D509 */
            Undead_Animation(FUN_9D535(winner));
        }
    }
    /* 131:—  160:—  com1:0x9D519 */
    if (COMBAT_ATTACKER != HUMAN_PLAYER)
        /* 131:—  160:—  com1:0x9D520 */ Set_Mouse_List(MOUSE_LIST_REPLACE, DS_0106);
}

/* BP-sharing helper; live caller 0x9D3B6. */
/* 131:—  160:—  com1:0x9BE04 */
static near void bp_helper_add_experience_to_unit(int16_t amount_in_ax)
{
    /* inherited BX = current s_UNIT, BP = End_Of_Combat frame */
    /* 131:—  160:—  com1:0x9BE04 */
    if (winner != HUMAN_PLAYER && UNIT_IN_BX->Hero_Slot > -1)
        /* 131:—  160:—  com1:0x9BE11 */ amount_in_ax = (amount_in_ax * DIFFICULTY) >> 1;
    /* 131:—  160:—  com1:0x9BE1B */ UNIT_IN_BX->XP += amount_in_ax;
    /* 131:—  160:—  com1:0x9BE1F */ return;
}

/* BP-sharing helper; live caller 0x9BDBC. */
/* 131:—  160:—  com1:0x9C077 */
static near void bp_helper_zero_three_strength_accumulators(void)
{
    /* 131:—  160:—  com1:0x9C077 */ human_strength = enemy_lost_strength = human_lost_strength = 0;
    /* 131:—  160:—  com1:0x9C082 */ return;
}

/* BP-sharing helper; live caller 0x9C600, returns in inherited SI. */
/* 131:—  160:—  com1:0x9C0C1 */
static near int16_t bp_helper_city_requires_automatic_raze(void)
{
    /* 131:—  160:—  com1:0x9C0C1 */
    uint8_t unused_cl = PLAYER(COMBAT_ATTACKER)->UNKNOWN_0068; /* executed read, base+0x68 */
    /* 131:—  160:—  com1:0x9C0CA */
    uint8_t unused_ch = PLAYER(COMBAT_ATTACKER)->UNKNOWN_0015; /* executed read, base+0x15 */
    /* 131:—  160:—  com1:0x9C0D2 */ i = 0;
    /* 131:—  160:—  com1:0x9C0E1 */ if (CITY(COMBAT_ENV_INDEX)->population == 0) ++i;
    /* 0x9C0E9 executes a dead attacker comparison; 0x9C0EE jumps directly to RET. */
    (void)(COMBAT_ATTACKER != NEUTRAL_PLAYER);
    /* Retained patched-out residue at 0x9C0F0..0x9C0FA. */
    if (false && unused_cl != 0 && unused_ch != CITY(COMBAT_ENV_INDEX)->race) ++i;
    /* 131:—  160:—  com1:0x9C0FB */ return i;
}

/* BP-sharing helper; live caller 0x9C8EC. */
/* 131:—  160:—  com1:0x9C114 */
static near void bp_helper_add_difficulty_destruction_bonus(void)
{
    /* 131:—  160:—  com1:0x9C114 */ destroy_chance += CS_DIFFICULTY_BONUS[DIFFICULTY];
    /* 131:—  160:—  com1:0x9C121 */ return;
}
/* 131:—  160:—  com1:0x9C122 */
static const uint8_t CS_DIFFICULTY_BONUS[7] = {0x0A,0x14,0x14,0x1C,0x23,0x28,0x2D};
#endif


#if BUILD == CP160
/* Near BP-sharing helper called only from Auto_Move_Unit.  It has no prologue:
 * SI is the parent's battle_unit_idx and BP is the parent's frame. */
static void cp_wall_step_and_compare_visibility(int16_t implicit_si)
{
    Check_Wall_Of_Fire_Attack(implicit_si);
                                      /* PUSH SI; lcall 03E0:0043 ->0x9EDAA; POP CX
                                       * 131:—  160:0x89448..0x8944E  com1:— */
    /* Return flags are those from CMP parent [bp-0x20],1. */
                                      /* 83 7E E0 01 / C3; 131:—  160:0x8944F..0x89453  com1:— */
}
#endif
#endif /* BUILD == MOM131 || BUILD == CP160 */


/* ===========================================================================
 * A32 -- Shatter target admission and generic effect setter.
 * Complete extent ledgers and cross-build differences are in A32.evidence.md.
 * These are source-shaped excerpts of three larger overlay routines.
 * ======================================================================== */

static uint8_t A32_spell_class(int16_t spell_idx)
{
    return *((uint8_t __far *)&_SPELL_DATA[spell_idx] + SPELL_RECORD_CLASS_OFFSET);
}

static uint16_t A32_spell_effect_mask(int16_t spell_idx)
{
    return *((uint16_t __far *)((uint8_t __far *)&_SPELL_DATA[spell_idx]
                                + SPELL_RECORD_EFFECT_OFFSET));
}

#if BUILD == COM1
extern uint8_t __far *_ITEMS; /* ITEM_RECORD_SIZE records; spell_save at ITEM_SPELL_SAVE_OFFSET. */

/* Near callee shares AITP_Combat_Spell's frame; com1:0x80338 -> 0x8156A. */
static void __near A32_com1_prepare_ai_context(int16_t caster_idx,
                                               int16_t *player_idx,
                                               int16_t *item_spell_save_adjust,
                                               int16_t *picked_target)
{
    int16_t unit_idx;
    int16_t owner_idx;
    int16_t hero_slot;
    int16_t item_slot;

    *item_spell_save_adjust = 0;                   /* com1:0x8156A */
    if (caster_idx > COMBAT_CASTER_UNIT_MAX) {      /* JLE ->0x8157F at com1:0x81575 */
        *player_idx = caster_idx - COMBAT_CASTER_PLAYER_BIAS;
                                                    /* com1:0x81577..0x8157C */
        goto done;
    }

    *player_idx = _battle_units[caster_idx].controller_idx;
                                                    /* com1:0x8157F..0x81591 */
    unit_idx = _battle_units[caster_idx].unit_idx;  /* com1:0x81594..0x815A2 */
    owner_idx = (int8_t)_UNITS[unit_idx].owner_idx; /* com1:0x815A2..0x815A7 */
    hero_slot = (int8_t)_UNITS[unit_idx].Hero_Slot;
    if (hero_slot >= 0) {                           /* JLE ->0x81612 at com1:0x815AF */
        for (item_slot = 0; item_slot < HERO_ITEM_SLOTS; ++item_slot) {
                                                    /* JGE ->0x81612 at com1:0x815B6;
                                                       loop ->0x815B3 at com1:0x81610 */
            int16_t item_idx = _HEROES2[owner_idx]->heroes[hero_slot].Items[item_slot];
                                                    /* com1:0x815B8..0x815F1 */
            if (item_idx >= 0)                      /* JLE ->0x8160F at com1:0x815F6 */
                *item_spell_save_adjust -=
                    (int8_t)_ITEMS[item_idx * ITEM_RECORD_SIZE + ITEM_SPELL_SAVE_OFFSET];
                                                    /* com1:0x815F8..0x8160C */
        }
    }
done:
    *picked_target = -1;                            /* com1:0x81615..0x8161D */
}
#endif

/* AITP_Combat_Spell class dispatch is 131:0x80342..0x80366 160:= com1:=;
   class-16 table word is 131:0x81343 160:= com1:= and enters 0x80D3E. */
static int16_t A32_ai_shatter_candidate(int16_t spell_idx, int16_t battle_unit_idx,
                                        int16_t player_idx,
                                        int16_t item_spell_save_adjust)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
    struct s_SPELL_DATA __far *spell = &_SPELL_DATA[spell_idx];
    int16_t effective_resist;
    int16_t target_value;

    if (A32_spell_class(spell_idx) != SPELL_CLASS_MUNDANE_CURSE)
        return ST_FALSE;
    if (bu->Attribs_1 & USA_IMMUNITY_MAGIC)         /* 131:0x80D50..0x80D56 160:= com1:= */
        return ST_FALSE;
    if (bu->Combat_Effects & A32_spell_effect_mask(spell_idx))
                                                    /* 131:0x80D5B..0x80D89 160:= com1:= */
        return ST_FALSE;

#if BUILD == MOM131
    if (spell->magic_realm == sbr_Sorcery && (bu->Attribs_1 & USA_IMMUNITY_ILLUSION))
        return ST_FALSE;                            /* 131:0x80D8E..0x80DBB 160:-- com1:-- */
#else
    if (spell->magic_realm == sbr_Death
        && (int8_t)_UNITS[bu->unit_idx].Hero_Slot >= 0)
        return ST_FALSE;                            /* 131:-- 160:0x80D8E..0x80DBB com1:0x80D8E..0x80DBB */
#endif

#if BUILD == MOM131 || BUILD == CP160
    if (((_UNITS[bu->unit_idx].enchantments | bu->enchantments | bu->item_enchantments)
         & UE_RIGHTEOUSNESS)
        && (spell->magic_realm == sbr_Chaos || spell->magic_realm == sbr_Death))
        return ST_FALSE;                            /* 131:0x80DBB..0x80E53 160:= com1:-- */
#else
    if (bu->Combat_Effects & COM1_SHATTER_CONFLICT_MASK)
        return ST_FALSE;                            /* 131:-- 160:-- com1:0x80DBB..0x80DD2 */
#endif

    if (bu->controller_idx == player_idx || bu->status != BUS_ACTIVE)
        return ST_FALSE;                            /* 131:0x80E53..0x80E84 160:= com1:0x80E32..0x80E87 */

#if BUILD == COM1
    if (spell_idx == SPELL_SHATTER) {                /* com1:0x80E87..0x80E8D ->0x80C74 */
        if ((uint8_t)bu->race >= RACE_FIRST_FANTASTIC)
            return ST_FALSE;                        /* com1:0x80C81..0x80C95 */
        if ((uint8_t)bu->melee <= COM1_SHATTER_ATTACK_FLOOR
            && (uint8_t)bu->ranged <= COM1_SHATTER_ATTACK_FLOOR)
            return ST_FALSE;                        /* com1:0x80C88..0x80C98 */
    }
#endif

    if ((uint8_t)bu->race >= RACE_FIRST_FANTASTIC)
        return ST_FALSE;                            /* 131:0x80E84..0x80E98 160:0x80E91..0x80E98 com1:= */

    if (!Target_Is_Visible(battle_unit_idx))
        return ST_FALSE;                            /* 131:0x80E98..0x80EA5 160:= com1:= */

    effective_resist = Combat_Effective_Resistance(*bu, spell->magic_realm);
                                                    /* 131:0x80EA5..0x80EDB 160:= com1:= */
#if BUILD == COM1
    effective_resist += Spell_Resistance_Modifier(spell_idx) + item_spell_save_adjust;
                                                    /* 131:-- 160:-- com1:0x80DD2..0x80DDE,0x80EDB */
    if (effective_resist >= COM1_SHATTER_RESIST_LIMIT)
        return ST_FALSE;                            /* com1:0x80EDE..0x80EE6 */
    target_value = (Effective_Battle_Unit_Strength(battle_unit_idx)
                    * (COM1_SHATTER_RESIST_LIMIT - effective_resist)
                    + COM1_SHATTER_RESIST_LIMIT - 1) / COM1_SHATTER_RESIST_LIMIT;
                                                    /* com1:0x80EE6..0x80F01 */
#else
    if (effective_resist >= MOM_SHATTER_RESIST_LIMIT)
        return ST_FALSE;                            /* 131:0x80EDB..0x80EE6 160:= */
    target_value = (Effective_Battle_Unit_Strength(battle_unit_idx)
                    * (MOM_SHATTER_RESIST_LIMIT - effective_resist)
                    + MOM_SHATTER_RESIST_LIMIT - 1) / MOM_SHATTER_RESIST_LIMIT;
                                                    /* 131:0x80EE6..0x80F01 160:= */
#endif
    (void)target_value;                             /* comparison/pick loop 131:0x80F01..0x80F1F 160:= com1:= */
    return ST_TRUE;
}

/* Combat_Spell_Target_Screen class dispatch is 131:0x85C29..0x85C4C 160:= com1:=;
   the class-16 body (ledger row "human class-16 target type") stores type 11. */
static int16_t A32_class16_target_type(void)
{
    return TARGET_TYPE_ENEMY_NORMAL;               /* 131:0x85C55..0x85C5E 160:0x85C50..0x85C70 com1:= */
}

/* Shatter-only projection under its dispatched type 11, not a generic target
 * predicate for arbitrary target_type. P1.3's address entries below own the full
 * controller splice, including CP's signed JL at 0x85F36 and earlier AL exit. */
static int16_t A32_human_shatter_target(int16_t target_type, int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];

    if (bu->controller_idx == 0)
        return ST_FALSE;                            /* 131:0x85F0F..0x85F19 160:= com1:= */
    if (target_type != TARGET_TYPE_ENEMY_NORMAL)
        return ST_FALSE;
    return (int8_t)bu->race < RACE_FIRST_FANTASTIC;
                                                    /* 131:0x85F46..0x85F50 160:= com1:= */
}

/* Cast_Spell_On_Battle_Unit class dispatch is 131:0x81F4C..0x81F6F 160:= com1:=;
   class-16 table word 131:0x82F91 160:= com1:= enters the shared type-13/16 island. */
static int16_t A32_apply_class_16_effect(int16_t spell_idx, int16_t battle_unit_idx,
                                         int16_t resistance_modifier, int16_t target_cgx,
                                         int16_t target_cgy, int16_t player_idx,
                                         int16_t anims_on, int16_t caster_idx)
{
    struct s_BATTLE_UNIT __far *target = &_battle_units[battle_unit_idx];

    Combat_Spell_Animation(target_cgx, target_cgy, spell_idx, player_idx, anims_on, caster_idx);
                                                    /* 131:0x82256..0x8226E 160:= com1:0x82256..0x82274 */
    if (Combat_Resistance_Check(*target, resistance_modifier,
                                _SPELL_DATA[spell_idx].magic_realm) <= 0)
        return ST_FALSE;                            /* 131:0x82256..0x822B2 160:= com1:= */
    target->Combat_Effects |= A32_spell_effect_mask(spell_idx);
                                                    /* 131:0x822B2..0x822E9 160:= com1:= */
    return ST_TRUE;
}

/* ===========================================================================
 * F322 -- Weakness named loader, player admission and successful-store tail.
 * Complete byte coverage and qualifications: F322.evidence.md.
 * A32 above owns the resistance check and generic class-13/16 store. F250.4/P1.3
 * own the larger player-target predicate; this section projects spell 0xA2 only.
 * ======================================================================== */

extern int16_t __far FUN_082A0(uint16_t name_offset, int16_t arg1,
                                            int16_t arg2, int16_t record_count,
                                            int16_t record_size);
extern struct s_SPELL_DATA __far *FUN_07F20(int16_t opaque_result);
extern uint16_t __far FUN_1278A(void);
extern void __far Combat_Screen_Draw(void);
extern void __far PageFlip_FX(void);
extern int16_t __far Battle_Unit_Moves2(int16_t battle_unit_idx);

static void F322_load_spell_data(void)
{
    int16_t opaque_result;

    opaque_result = FUN_082A0(0x2A05, 0, 0, 0x00D7, 0x0024);
                                                    /* 131:0x395F2..0x39609
                                                       160:0x395F2..0x39609
                                                       com1:0x395F2..0x39609 */
    _SPELL_DATA = FUN_07F20(opaque_result);
                                                    /* 131:0x3960C..0x39617
                                                       160:0x3960C..0x39617
                                                       com1:0x3960C..0x39617 */
}                                                   /* 131:0x395EF..0x3961C
                                                       160:0x395EF..0x3961C
                                                       com1:0x395EF..0x3961C */

/* Class-13 table word 0x039C enters 0x85C4C. CP/CoM continue through the
 * byte-backed common store at 0x85C66; 1.31 stores the word directly. */
static int16_t F322_F323_class13_target_type(int16_t spell_idx)
{
    if (A32_spell_class(spell_idx) != SPELL_CLASS_SPECIAL_CURSE)
        return ST_UNDEFINED;                       /* table read/dispatch:
                                                       131:0x85C29..0x85C4C
                                                       160:0x85C29..0x85C4C
                                                       com1:0x85C29..0x85C4C */
    return TARGET_TYPE_ENEMY_UNIT;               /* 131:0x85C4C..0x85C52
                                                       160:0x85C4C..0x85C4E,0x85C66..0x85C68
                                                       com1:0x85C4C..0x85C4E,0x85C66..0x85C68 */
}

enum {
    F322_ADMISSION_OUTSIDE_FRAGMENT = -2
};

/* Projection of the supplied player-target fragments. A controller value zero
 * transfers to excluded 0x862F9, so this helper does not invent its result. */
static int16_t F322_player_weakness_admission_fragment(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];

    if (bu->controller_idx == HUMAN_PLAYER_IDX)
        return F322_ADMISSION_OUTSIDE_FRAGMENT;    /* 131:0x85F0F..0x85F16
                                                       160:0x85F0F..0x85F16
                                                       com1:0x85F0F..0x85F16 */
    if (F322_F323_class13_target_type(SPELL_WEAKNESS) != TARGET_TYPE_ENEMY_UNIT)
        return ST_FALSE;
                                                    /* type-10 sets DI=1:
                                                       131:0x85F19..0x85F2E
                                                       160:0x85F19..0x85F2E
                                                       com1:0x85F19..0x85F2E */
    if (bu->Combat_Effects & BUE_WEAKNESS)
        return ST_FALSE;                           /* 131:0x861DE..0x8620E
                                                       160:0x861DE..0x8620E
                                                       com1:0x861DE..0x8620E */

#if BUILD == MOM131 || BUILD == CP160
    if (bu->Attribs_1 & USA_IMMUNITY_DEATH)
        return ST_FALSE;                           /* 131:0x862C0..0x862F5
                                                       160:0x862C0..0x862F5
                                                       com1:-- */
#elif BUILD == COM1
    /* Spell 0xA2 jumps to the common exit before either realm test. */
                                                    /* 131:-- 160:-- com1:0x86272..0x862F6 */
#endif
    return ST_TRUE;
}

/* Called only after A32's successful Combat_Effects OR at 0x822E5. Weakness and
 * Shatter (0x58) match none of the neighboring spell-specific branches (F322). */
static void F322_F323_after_successful_class13_common_tail(int16_t battle_unit_idx)
{
#if BUILD == MOM131 || BUILD == CP160
    int16_t saved_movement;
    int16_t was_at_full_movement;
#endif
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];

    FUN_1278A();                                /* 131:0x82384 160:0x82384 com1:0x82384 */
    Combat_Screen_Draw();                       /* 131:0x82389 160:0x82389 com1:0x82389 */
    PageFlip_FX();                              /* 131:0x8238E 160:0x8238E com1:0x8238E */

#if BUILD == MOM131 || BUILD == CP160
    saved_movement = Battle_Unit_Moves2(battle_unit_idx);
                                                    /* 131:0x82393..0x8239A
                                                       160:0x82393..0x8239A com1:-- */
    was_at_full_movement = ((int8_t)bu->movement_points == saved_movement);
                                                    /* 131:0x8239D..0x823BE
                                                       160:0x8239D..0x823BE com1:-- */
    if (!was_at_full_movement)
        saved_movement = (int8_t)bu->movement_points;
                                                    /* 131:0x823C0..0x823D2
                                                       160:0x823C0..0x823D2 com1:-- */
    BU_Construct(bu);                              /* 131:0x823D5..0x823ED
                                                       160:0x823D5..0x823ED com1:-- */
    BU_Apply_Battlefield_Effects(bu);              /* 131:0x823EE..0x82406
                                                       160:0x823EE..0x82406 com1:-- */
    bu->movement_points = was_at_full_movement
        ? (int8_t)Battle_Unit_Moves2(battle_unit_idx)
        : (int8_t)saved_movement;                  /* 131:0x82407..0x8243D
                                                       160:0x82407..0x8243D com1:-- */
#endif
}                                                   /* exit: 131:0x8244E 160:0x8244E
                                                             com1:0x82393,0x8244E */

/* ===========================================================================
 * F323 -- Black Sleep named admission and immediate successful-store effects.
 * F322 above owns the shared live loader, class-13 target dispatch and common
 * tail; A32 owns resistance and the generic Combat_Effects OR. Full evidence:
 * F323.evidence.md.
 * ======================================================================== */

static int16_t F323_player_black_sleep_admission_fragment(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];

    if (bu->controller_idx == HUMAN_PLAYER_IDX)
        return F322_ADMISSION_OUTSIDE_FRAGMENT;    /* 131:0x85F0F..0x85F16
                                                       160:0x85F0F..0x85F16
                                                       com1:0x85F0F..0x85F16 */
    if (F322_F323_class13_target_type(SPELL_BLACK_SLEEP)
        != TARGET_TYPE_ENEMY_UNIT)
        return ST_FALSE;                           /* class dispatch/store:
                                                       131:0x85C29..0x85C52
                                                       160:0x85C29..0x85C4E,0x85C66..0x85C68
                                                       com1:0x85C29..0x85C4E,0x85C66..0x85C68 */
                                                    /* type-10 sets DI=1:
                                                       131:0x85F19..0x85F2E
                                                       160:0x85F19..0x85F2E
                                                       com1:0x85F19..0x85F2E */
    if (bu->Combat_Effects & BUE_BLACK_SLEEP)
        return ST_FALSE;                           /* 131:0x861DE..0x8620E
                                                       160:0x861DE..0x8620E
                                                       com1:0x861DE..0x8620E */

    /* CoM's special SI==0xA2 bypass is not taken for Black Sleep 0xA5. */
                                                    /* 131:-- 160:-- com1:0x86272..0x86276 */
    if (bu->Attribs_1 & USA_IMMUNITY_DEATH)
        return ST_FALSE;                           /* 131:0x862C0..0x862F5
                                                       160:0x862C0..0x862F5
                                                       com1:0x862C0..0x862F5 */
    return ST_TRUE;
}

/* Called only on A32's successful class-13 store fallthrough. The direct
 * Black Sleep writes precede all three opaque calls. */
static void F323_after_successful_black_sleep_store(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];

    bu->status = 4;                                /* 131:0x8235F..0x8236C
                                                       160:0x8235F..0x8236C
                                                       com1:0x8236C..0x82379 */
    bu->movement_points = 0;                       /* 131:0x82372..0x8237F
                                                       160:0x82372..0x8237F
                                                       com1:0x8237F */
    F322_F323_after_successful_class13_common_tail(battle_unit_idx);
                                                    /* 131:0x82384..0x8244E
                                                       160:0x82384..0x8244E
                                                       com1:0x82384..0x8244E */
}

/* ===========================================================================
 * F324 -- Vertigo named player admission and successful-store continuation.
 * F322 owns the shared live loader, target-type producer and resolver binding;
 * F250.4 owns the architectural target-screen splice; A32 owns resistance and
 * the generic Combat_Effects OR. Full coverage: F324.evidence.md.
 * ======================================================================== */

static int16_t F324_player_vertigo_admission(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];

    /* The class-13 target type is enemy-effect (10). The reviewed controller
     * split sets live DI for the nonzero-controller path; controller zero takes
     * the separate target-kind block and does not admit type 10. */
    if (bu->controller_idx == HUMAN_PLAYER_IDX)
        return ST_FALSE;                           /* 131:0x85F0F..0x85F2E,0x862F9..0x86337
                                                       160:0x85F0F..0x85F2E,0x862F9..0x86337
                                                       com1:0x85F0F..0x85F2E,0x862F9..0x8634C */
    if (F322_F323_class13_target_type(SPELL_VERTIGO)
        != TARGET_TYPE_ENEMY_UNIT)
        return ST_FALSE;                           /* 131:0x85C29..0x85C52
                                                       160:0x85C29..0x85C4E,0x85C66..0x85C68
                                                       com1:0x85C29..0x85C4E,0x85C66..0x85C68 */
    if (bu->Combat_Effects & BUE_VERTIGO)
        return ST_FALSE;                           /* 131:0x861DE..0x8620E
                                                       160:0x861DE..0x8620E
                                                       com1:0x861DE..0x8620E */
    if (bu->Attribs_1 & USA_IMMUNITY_ILLUSION)
        return ST_FALSE;                           /* 131:0x8626B..0x86295
                                                       160:0x8626B..0x86295
                                                       com1:0x8626D..0x86295 */

    /* Magic Immunity is not a player-screen refusal. Combat_Effective_Resistance
     * later tests raw mask 0x0020 and adds 30 for Vertigo's nonnegative realm. */
                                                    /* 131:0x990A9..0x990B9
                                                       160:0x990A9..0x990B9
                                                       com1:0x990A9..0x990B9 */
    return ST_TRUE;
}

/* Vertigo matches none of the sibling IDs between A32's store and the common
 * three calls. Old builds then run the local constructor/battlefield tail;
 * CoM exits locally after the three calls. */
static void F324_after_successful_vertigo_store(int16_t battle_unit_idx)
{
    F322_F323_after_successful_class13_common_tail(battle_unit_idx);
                                                    /* 131:0x822E9..0x8244E
                                                       160:0x822E9..0x8244E
                                                       com1:0x822E9..0x82393,0x8244E */
}

/* ===========================================================================
 * F325 -- Mind Storm named player-target admission.
 * F322 owns the loader/caller/resolver boundaries; F250.4 owns the target-screen
 * splice; F250.3 owns the class-14 writer and continuation. Full composition:
 * F325.evidence.md. This helper states the named target-screen result only.
 * ======================================================================== */
#define F325_SPELL_MIND_STORM       0x0043
#define F325_BUE_MIND_STORM         0x0008

static int16_t F325_class14_target_type(int16_t spell_class)
{
    if (spell_class != SPELL_CLASS_MENTAL_CURSE)
        return -1;                              /* 131:0x85C3D..0x85C42
                                                   160:0x85C3D..0x85C42
                                                   com1:0x85C3D..0x85C42 */
    return TARGET_TYPE_ENEMY_UNIT;            /* 131:0x85C47..0x85C52
                                                   160:0x85C47..0x85C4E,0x85C66..0x85C68
                                                   com1:0x85C47..0x85C4E,0x85C66..0x85C68 */
}

static int16_t F325_player_mind_storm_target_screen(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];

    /* The class-table word at file 0x86975 is 0x039C; relative to the
     * target-screen body base 0x858B0 it selects the target-type-10 body. */
    if (F325_class14_target_type(A32_spell_class(F325_SPELL_MIND_STORM))
        != TARGET_TYPE_ENEMY_UNIT)
        return ST_FALSE;                       /* 131:0x85C29..0x85C52
                                                   160:0x85C29..0x85C68
                                                   com1:0x85C29..0x85C68 */

    /* Incoming DI is zero. Controller zero bypasses the checks below; the
     * reviewed P1.3 continuation admits only classes 1 and 15 before its
     * unconditional common-refusal route, so class 14 remains refused. */
    if (bu->controller_idx == HUMAN_PLAYER_IDX)
        return ST_FALSE;                       /* 131:0x85F0F..0x85F16,0x862F9..0x863ED
                                                   160:0x85F0F..0x85F16,0x862F9..0x863ED
                                                   com1:0x85F0F..0x85F16,0x862F9..0x863ED */

    /* Controller nonzero and target type 10 set the live validity register. */
                                                  /* 131:0x85F19..0x85F2E
                                                     160:0x85F19..0x85F2E
                                                     com1:0x85F19..0x85F2E */
    if (bu->Combat_Effects & F325_BUE_MIND_STORM)
        return ST_FALSE;                       /* 131:0x861DE..0x8620E
                                                   160:0x861DE..0x8620E
                                                   com1:0x861DE..0x8620E */
    if (bu->Attribs_1 & USA_IMMUNITY_ILLUSION)
        return ST_FALSE;                       /* 131:0x8626B..0x86295
                                                   160:0x8626B..0x86295
                                                   com1:0x8626D..0x86295 */

    /* Magic Immunity is not tested here. The class-14 resolver tests it
     * locally before its opaque call and Combat_Effects store. */
    return ST_TRUE;
}

/* ===========================================================================
 * F326 -- CoM 1 Focus Magic named player cast.
 * Record 47 is class 1, target type 0x14 and effect mask 0x00000800. The
 * player selector tests the union of permanent, item and battle enchantments;
 * the resolver writes the battle enchantment carrier. Full composition and
 * the continuation through CoM's all-slot rebuild: F326.evidence.md.
 * ======================================================================== */
#if BUILD == COM1
#define F326_SPELL_FOCUS_MAGIC              0x002F
#define SPELL_CLASS_UNIT_ENCHANTMENT   0x01
#define F326_UE_FOCUS_MAGIC                 0x00000800UL

static int16_t F326_focus_magic_target_type(int16_t spell_class)
{
    if (spell_class != SPELL_CLASS_UNIT_ENCHANTMENT)
        return -1;                              /* 131:— 160:— com1:0x85C36..0x85C47 */
    return TARGET_TYPE_OWN_UNIT;               /* 131:— 160:— com1:0x85C60,0x85C66..0x85C68 */
}

static int16_t F326_player_focus_magic_admission(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu;
    uint32_t enchantments;

    if (battle_unit_idx < 0)
        return ST_FALSE;                       /* 131:— 160:— com1:0x85E94..0x85EA3 */
    bu = &_battle_units[battle_unit_idx];
    if (bu->controller_idx != HUMAN_PLAYER_IDX)
        return ST_FALSE;                       /* 131:— 160:— com1:0x85F0F..0x85F2E,
                                                                       com1:0x86128..0x862F6 */
    if (F326_focus_magic_target_type(
            A32_spell_class(F326_SPELL_FOCUS_MAGIC))
        != TARGET_TYPE_OWN_UNIT)
        return ST_FALSE;                       /* 131:— 160:— com1:0x85C29..0x85C68,
                                                                       com1:0x862F9..0x8630E */

    enchantments = _UNITS[bu->unit_idx].enchantments
                 | bu->item_enchantments
                 | bu->enchantments;          /* 131:— 160:— com1:0x85EB1..0x85F0C */
    if (enchantments & F326_UE_FOCUS_MAGIC)
        return ST_FALSE;                       /* 131:— 160:— com1:0x86468..0x86487 */
    return ST_TRUE;
}

/* Called after the shared 0418:0043 prefix returns with DI=0x2F and the
 * selected battle index still in SI. The machine code stores the unchanged
 * high word first, then the low word that receives Focus Magic. */
static void F326_store_focus_magic(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
    uint16_t __far *words = (uint16_t __far *)&bu->enchantments;
    uint16_t high = words[1];                  /* 131:— 160:— com1:0x82680..0x8269D */
    uint16_t low = words[0] | (uint16_t)F326_UE_FOCUS_MAGIC;
                                                /* 131:— 160:— com1:0x82684..0x82698 */

    words[1] = high;                           /* 131:— 160:— com1:0x826A1..0x826B1 */
    words[0] = low;                            /* 131:— 160:— com1:0x826B5..0x826B6 */
}
#endif

/* ===========================================================================
 * F327 -- CoM 1 Spell Lock named player cast.
 * Record 54 is class 1, target type 0x14 and effect mask 0x00004000. The
 * player selector tests the union of permanent, item and battle enchantments;
 * the resolver writes the battle enchantment carrier. Opaque-call premises
 * and the continuation through CoM's all-slot rebuild: F327.evidence.md.
 * ======================================================================== */
#if BUILD == COM1
#define F327_SPELL_LOCK                         0x0036
#define F327_UE_SPELL_LOCK                      0x00004000UL

static int16_t F327_player_spell_lock_admission(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu;
    uint32_t enchantments;

    if (battle_unit_idx < 0)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x85E94..0x85EA3 */
    bu = &_battle_units[battle_unit_idx];
    if (bu->controller_idx != HUMAN_PLAYER_IDX)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x85F0F..0x85F2E,
                                                                       com1:0x86128..0x862F6 */
    if (A32_spell_class(F327_SPELL_LOCK)
        != SPELL_CLASS_UNIT_ENCHANTMENT)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x85C29..0x85C68 */

    enchantments = _UNITS[bu->unit_idx].enchantments
                 | bu->item_enchantments
                 | bu->enchantments;          /* 131:— / 160:— / com1:0x85EB1..0x85F0C */
    if (enchantments & F327_UE_SPELL_LOCK)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x86468..0x86487 */
    return ST_TRUE;                            /* 131:— / 160:— / com1:0x862F9..0x8630E */
}

static void F327_store_spell_lock(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
    uint16_t __far *words = (uint16_t __far *)&bu->enchantments;
    uint16_t high = words[1];                  /* 131:— / 160:— / com1:0x82680..0x8269D */
    uint16_t low = words[0] | (uint16_t)F327_UE_SPELL_LOCK;
                                                /* 131:— / 160:— / com1:0x82684..0x82698 */

    words[1] = high;                           /* 131:— / 160:— / com1:0x826A1..0x826B1 */
    words[0] = low;                            /* 131:— / 160:— / com1:0x826B5..0x826B6 */
}
#endif

/* ===========================================================================
 * F328 -- CoM 1 Mystic Surge named player cast.
 * Record/index 94 is class 1, target type 0x14 and effect mask 0x00200000.
 * The packet leaves RNG and UI callees opaque; raw offsets are retained where
 * it does not establish a field identity. Full evidence: F328.evidence.md.
 * ======================================================================== */
#if BUILD == COM1
#define F328_SPELL_MYSTIC_SURGE                 0x005E
#define F328_UE_MYSTIC_SURGE                    0x00200000UL

extern int16_t __far Random(uint16_t argument);

static uint16_t F328_x86_shl16(uint16_t value, uint8_t count)
{
    count &= 0x1F;
    return count >= 16 ? 0 : (uint16_t)(value << count);
}

static int16_t F328_player_mystic_surge_admission(
    int16_t battle_unit_idx,
    uint8_t raw_35,
    uint16_t persistent_high,
    uint16_t item_high,
    uint16_t battle_high)
{
    if (battle_unit_idx < 0)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x85E94..0x85EA0 */
    if (raw_35 != 0)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x85F0F..0x85F55,
                                                                       com1:0x86128..0x862F6 */
    if ((persistent_high | item_high | battle_high) & 0x0020)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x86468..0x86487 */
    return ST_TRUE;                            /* 131:— / 160:— / com1:0x862F9..0x8630E */
}

static void F328_mystic_random_grants(uint8_t __far *battle_record)
{
    int16_t continuation;

    do {
        uint8_t selector = (uint8_t)Random(0x001F) - 1;
                                                /* 131:— / 160:— / com1:0x80DE3..0x80DF5 */
        if ((int8_t)selector < 15) {
            *(uint16_t __far *)(battle_record + 0x3A)
                |= F328_x86_shl16(1, selector); /* 131:— / 160:— / com1:0x80DF7..0x80E08 */
        } else if (selector == 15) {
            battle_record[0x23] |= 0x08;        /* 131:— / 160:— / com1:0x80E1C..0x80E24 */
        } else {
            uint8_t bit = selector - 16;        /* 131:— / 160:— / com1:0x80E0A..0x80E0F */
            if (bit == 14)
                ++bit;                         /* 131:— / 160:— / com1:0x80E11..0x80E15 */
            *(uint16_t __far *)(battle_record + 0x3C)
                |= F328_x86_shl16(1, bit);      /* 131:— / 160:— / com1:0x80E17..0x80E1B */
        }
        continuation = Random(0x0064);
                                                /* 131:— / 160:— / com1:0x80E26..0x80E2B */
    } while (continuation <= 0x0046);           /* signed 16-bit; 131:— / 160:— / com1:0x80E2E */
}

static void F328_store_mystic_surge(int16_t battle_unit_idx)
{
    uint8_t __far *raw = (uint8_t __far *)&_battle_units[battle_unit_idx];
    uint16_t __far *low = (uint16_t __far *)(raw + 0x3A);
    uint16_t __far *high = (uint16_t __far *)(raw + 0x3C);
    uint16_t new_low;
    uint16_t new_high;

    F328_mystic_random_grants(raw);             /* 131:— / 160:— / com1:0x82678..0x82680 */
    new_low = *low | 0x0000;                    /* 131:— / 160:— / com1:0x82680..0x826A1 */
    new_high = *high | 0x0020;                  /* 131:— / 160:— / com1:0x82680..0x826A8 */
    *high = new_high;                           /* 131:— / 160:— / com1:0x826AA..0x826B1 */
    *low = new_low;                             /* 131:— / 160:— / com1:0x826B5..0x826B6 */
}
#endif

/* ===========================================================================
 * F329 -- CoM 1 Blood Lust named player cast and mutation bridge.
 * Record/index 179 uses the ordinary class-1 battle writer. The following
 * battlefield-effects pass supplies B & ~P to BU_Apply_Specials, whose
 * persistent UM_UNDEAD write is reconstructed in unitcalc.c. Evidence and
 * composition premises: F329.evidence.md.
 * ======================================================================== */
#if BUILD == COM1
#define F329_SPELL_BLOOD_LUST                    0x00B3
#define F329_UE_BLOOD_LUST                       0x00000004UL

static int16_t F329_player_blood_lust_admission(
    int16_t battle_unit_idx,
    uint8_t raw_35,
    uint16_t persistent_low,
    uint16_t item_low,
    uint16_t battle_low)
{
    if (battle_unit_idx < 0)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x85E94..0x85EA0 */
    if (raw_35 != 0)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x85F0F..0x86164 */
    if ((persistent_low | item_low | battle_low) & F329_UE_BLOOD_LUST)
        return ST_FALSE;                       /* 131:— / 160:— / com1:0x86468..0x86487 */
    return ST_TRUE;                            /* 131:— / 160:— / com1:0x862F9..0x8630E */
}

static void F329_store_blood_lust(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
    uint16_t __far *words = (uint16_t __far *)&bu->enchantments;
    uint16_t high = words[1] | 0x0000;         /* 131:— / 160:— / com1:0x82680..0x826A8 */
    uint16_t low = words[0] | 0x0004;          /* 131:— / 160:— / com1:0x82680..0x826A1 */

    words[1] = high;                           /* 131:— / 160:— / com1:0x826AA..0x826B1 */
    words[0] = low;                            /* 131:— / 160:— / com1:0x826B5..0x826B6 */
}

/* Analysis bridge for the second per-slot call. P is the individual-unit
 * carrier and B is the battle carrier. This call, not constructor P|I, carries
 * a freshly stored battle-only Blood Lust bit into the unitcalc.c consumer. */
static uint32_t F329_battlefield_specials_delta(
    uint16_t persistent_low,
    uint16_t persistent_high,
    uint16_t battle_low,
    uint16_t battle_high)
{
    uint16_t delta_low = (persistent_low ^ battle_low) & battle_low;
                                                /* 131:— / 160:— / com1:0x906F4..0x9072F */
    uint16_t delta_high = (persistent_high ^ battle_high) & battle_high;
                                                /* 131:— / 160:— / com1:0x906F4..0x9072C */
    return ((uint32_t)delta_high << 16) | delta_low;
}
#endif

extern struct s_BATTLEFIELD __far *battlefield;
extern int8_t __far *combat_enchantments;
extern int16_t _combat_defender_player;
extern int16_t _combat_attacker_player;
extern int16_t _combat_total_unit_count; /* absolute word [0xC588] in all builds */
extern int16_t _defender_sees_illusions; /* absolute word [0xC41E] in all builds */
extern int16_t _attacker_sees_illusions; /* absolute word [0xC420] in all builds */
extern int16_t _combat_winner;           /* absolute word [0xC972] */
#if BUILD == COM1
extern struct s_NODE __far *_NODES;
extern int8_t OVL_Action_Plane;
extern int8_t OVL_Action_YPos;
extern int8_t OVL_Action_XPos;
#endif
#if BUILD == COM1
/* Near call sharing BU_ProcessAttack's frame. */
extern void com1_frame_helper_9AC1B(void);
extern void com1_frame_helper_9984B(void);
extern void com1_frame_helper_9985B(void);
extern void com1_apply_toblock_cap(void);
static struct s_BATTLE_UNIT __far *com1_load_battle_unit_address(int16_t index);
extern void __far BU_Construct(struct s_BATTLE_UNIT __far *bu);
extern void __far BU_Apply_Battlefield_Effects(struct s_BATTLE_UNIT __far *bu);
#endif

/* ===========================================================================
 * BU_UnitLoadToBattle -- overlay 98 thunk slot 102, [0x75C69, 0x75D93)
 * ReMoM orientation name BU_UnitLoadToBattle__SEGRAX, tag WZD o98p15.
 * ======================================================================== */

int16_t __far BU_UnitLoadToBattle(int16_t battle_unit_idx, int16_t player_idx,
                                  int16_t unit_idx, int16_t cgx, int16_t cgy)
{
    struct s_BATTLE_UNIT __far *bu;
#if BUILD == MOM131
    int16_t figure_slot;             /* [bp-2]; 131:0x75C6C  160:--  com1:-- */
    int16_t figure_load_result;
#else
    uint8_t slot_used[FIGURE_SLOT_MAP_BYTES];
                                        /* [bp-0x12]; 131:-- 160:0x75C6C com1:0x75C6C */
    int16_t slot;
    int16_t unit_type;
    int16_t result;
    int16_t figure_load_result;
#endif

    bu = &_battle_units[battle_unit_idx];
                                        /* 131:0x75C71..0x75C8A 160:= com1:= */
    Load_Battle_Unit(unit_idx, bu);      /* 131:0x75C8A 160:= com1:= */

#if BUILD == MOM131
    figure_slot = Battle_Unit_Pict_Open();
                                        /* 131:0x75C92 160:-- com1:-- */
    figure_load_result = Combat_Figure_Load((uint8_t)_UNITS[unit_idx].type,
                                             figure_slot);
                                        /* 131:0x75C9A..0x75CB5 160:-- com1:-- */
    /* The call result is preserved by push AX / pop AX around the address recomputation. */
    _battle_units[battle_unit_idx].bufpi = figure_load_result;
                                        /* 131:0x75CB7..0x75CC9 160:-- com1:-- */
    _battle_units[battle_unit_idx].controller_idx = (int8_t)player_idx;
                                        /* 131:0x75CCA..0x75CDD 160:-- com1:-- */
    _battle_units[battle_unit_idx].cgx = cgx;
                                        /* 131:0x75CDE..0x75CF1 160:-- com1:-- */
    _battle_units[battle_unit_idx].cgy = cgy;
                                        /* 131:0x75CF2..0x75D05 160:-- com1:-- */
    _battle_units[battle_unit_idx].target_cgx = cgx;
                                        /* 131:0x75D06..0x75D19 160:-- com1:-- */
    _battle_units[battle_unit_idx].target_cgy = cgy;
                                        /* 131:0x75D1A..0x75D2D 160:-- com1:-- */
    _battle_units[battle_unit_idx].move_anim_ctr = 0;
                                        /* 131:0x75D2E..0x75D40 160:-- com1:-- */
    _battle_units[battle_unit_idx].outline_magic_realm = 0;
                                        /* 131:0x75D41..0x75D53 160:-- com1:-- */
    _battle_units[battle_unit_idx].Atk_FigLoss = 0;
                                        /* 131:0x75D54..0x75D66 160:-- com1:-- */
    _battle_units[battle_unit_idx].Moving = 0;
                                        /* 131:0x75D67..0x75D79 160:-- com1:-- */
    _battle_units[battle_unit_idx].action = 0;
                                        /* 131:0x75D7A..0x75D8C 160:-- com1:-- */
    /* No battlefield-effects call. The last address product remains in AX. */
    return battle_unit_idx * BATTLE_UNIT_RECORD_SIZE;
                                        /* value from 131:0x75D7A; epilogue 0x75D8D..0x75D92 */
#else
    bu = &_battle_units[battle_unit_idx]; /* 131:-- 160:0x75C92 com1:0x75C92 */
    bu->controller_idx = (int8_t)player_idx;
                                        /* 131:-- 160:0x75C9E com1:0x75C9E */
    bu->cgx = cgx;                     /* 131:-- 160:0x75CA2..0x75CAA com1:0x75CA2..0x75CAA */
    bu->target_cgx = cgx;              /* 131:-- 160:0x75CAD com1:0x75CAD */
    bu->cgy = cgy;                     /* 131:-- 160:0x75CAE..0x75CB4 com1:0x75CAE..0x75CB4 */
    bu->target_cgy = cgy;              /* 131:-- 160:0x75CB7 com1:0x75CB7 */
    bu->move_anim_ctr = bu->Atk_FigLoss = bu->outline_magic_realm =
        bu->Moving = bu->action = 0;   /* 131:-- 160:0x75CB8..0x75CBE com1:0x75CB8..0x75CBE */

    for (slot = 0; slot < FIGURE_SLOT_MAP_BYTES; ++slot)
        slot_used[slot] = 0;           /* 131:-- 160:0x75CBF..0x75CCA com1:0x75CBF..0x75CCA */
    {
        int16_t i = 0;                 /* 131:-- 160:0x75CCB com1:0x75CCB */
        struct s_BATTLE_UNIT __far *p = _battle_units;
                                        /* 131:-- 160:0x75CCD com1:0x75CCD */
        /* This is bottom-tested: record zero is examined even when the count is nonpositive. */
        do {
            int16_t used = p->bufpi;   /* 131:-- 160:0x75CD1 com1:0x75CD1 */
            if (used >= 0 && (int8_t)p->status == BUS_ACTIVE)
                                        /* 131:-- 160:0x75CD5..0x75CDE com1:0x75CD5..0x75CDE */
                slot_used[used]++;     /* 131:-- 160:0x75CE0 com1:0x75CE0 */
            p = (struct s_BATTLE_UNIT __far *)
                ((uint8_t __far *)p + BATTLE_UNIT_RECORD_SIZE);
                                        /* 131:-- 160:0x75CE3 com1:0x75CE3 */
            ++i;                       /* 131:-- 160:0x75CE6 com1:0x75CE6 */
        } while (i < _combat_total_unit_count);
                                        /* 131:-- 160:0x75CE7..0x75CEC com1:0x75CE7..0x75CEC */

        slot = 0;                      /* 131:-- 160:0x75CED com1:0x75CED */
        while (slot_used[slot] != 0)   /* 131:-- 160:0x75CEF..0x75CF3 com1:0x75CEF..0x75CF3 */
            ++slot;                   /* 131:-- 160:0x75CF5..0x75CF7 com1:0x75CF5..0x75CF7 */
        /* Neither slot_used[used] nor this free-slot search has an upper-bound check. */
    }

    unit_type = (uint8_t)_UNITS[unit_idx].type;
                                        /* 131:-- 160:0x75CF8..0x75D0A com1:0x75CF8..0x75D0A */
    figure_load_result = Combat_Figure_Load(unit_type, slot);
                                        /* 131:-- 160:0x75D0C com1:0x75D0C */
    bu->bufpi = figure_load_result;     /* 131:-- 160:0x75D13..0x75D1A com1:0x75D13..0x75D1A */

#if BUILD == CP160
    result = unit_type;                /* 131:-- 160:0x75D1B ->0x75D84 com1:-- */
#endif

#if BUILD == COM1
    if (unit_type == UNIT_TYPE_DEMON) { /* 131:-- 160:-- com1:0x75D1B..0x75D1F */
        int16_t grant_word;

        if (battle_unit_idx >= COM1_DEMON_SLOT_FLOOR)
                                        /* 131:-- 160:-- com1:0x75D21..0x75D25 */
            grant_word = figure_load_result;
        else if (Random(COM1_DEMON_GRANT_DICE) == 1)
                                        /* 131:-- 160:-- com1:0x75D27..0x75D36 */
            grant_word = 0;            /* DEC AX leaves zero on the taken edge */
        else {
            result = -1;               /* 131:-- 160:-- com1:0x75D38 */
            goto battlefield_tail;     /* 131:-- 160:-- com1:0x75D3B */
        }

        bu->Spec_Att_Attrib = COM1_DEMON_SAVE_MODIFIER;
                                        /* 131:-- 160:-- com1:0x75D3D */
        *((uint8_t __far *)&bu->Attribs_1 + 1) = COM1_DEMON_ATTRIBS_1_HIGH;
                                        /* 131:-- 160:-- com1:0x75D42 */
        bu->attack_attributes |= ATT_LIFE_STEAL | ATT_DEATH_TOUCH;
                                        /* raw 0x0208; 131:-- 160:-- com1:0x75D47 */
        *(uint16_t __far *)&bu->mana_max = (uint16_t)grant_word;
                                        /* spans mana_max/mana; com1:0x75D4D */
    }

    if (unit_type == UNIT_TYPE_PALADINS)/* 131:-- 160:-- com1:0x75D51..0x75D54 */
        bu->race = RACE_LIFE;           /* 131:-- 160:-- com1:0x75D56 */
    if (unit_type == UNIT_TYPE_CENTAURS /* 131:-- 160:-- com1:0x75D5B..0x75D5E */
        || unit_type == UNIT_TYPE_CATAPULT)
                                        /* 131:-- 160:-- com1:0x75D60..0x75D63 */
        bu->race = RACE_NATURE;         /* 131:-- 160:-- com1:0x75D65 */

    result = 0;                         /* 131:-- 160:-- com1:0x75D6A */
    bu->Abilities |= UA_FANTASTIC;      /* 131:-- 160:-- com1:0x75D6C */
                                        /* nineteen NOPs com1:0x75D71..0x75D83 */
battlefield_tail:
#endif
    BU_Apply_Battlefield_Effects(bu);   /* 131:-- 160:0x75D84 com1:0x75D84 */
    return result;                      /* mov ax,si 160:0x75D8B com1:0x75D8B;
                                           epilogue 160:0x75D8D..0x75D92 com1:0x75D8D..0x75D92 */
#endif
}

/* R6.2d shared resolution helpers. */

int16_t __far CMB_AttackRoll(int16_t attack_strength, int16_t to_hit)
{
    int16_t successes = 0;            /* 131:0x98F68  160:=  com1:= */
    int16_t roll_index = 0;           /* 131:0x98F6A  160:=  com1:= */

    while (roll_index < attack_strength) {
                                       /* initial jump 131:0x98F6C  160:=  com1:=;
                                          JL ->0x98F6E at 131:0x98F91  160:=  com1:= */
        int16_t die_roll = Random(D10_SIDES);
                                       /* call 00B0:00D8 at 131:0x98F72  160:=  com1:=;
                                          store at 131:0x98F78  160:=  com1:= */
        if (die_roll >= ROLL_TARGET_BASE - to_hit
                                       /* JLE ->0x98F8C, bytes 7E 06, at
                                          131:0x98F84  160:=  com1:= */
            || die_roll == D10_SIDES) /* JNE ->0x98F8D, bytes 75 01, at
                                          131:0x98F8A  160:=  com1:= */
            ++successes;             /* 131:0x98F8C  160:=  com1:= */
        ++roll_index;                /* 131:0x98F8D  160:=  com1:= */
    }
    return successes;                /* 131:0x98F93  160:=  com1:= */
}

int16_t __far CMB_DefenseRoll(int16_t defense, int16_t to_block)
{
    int16_t blocks = 0;               /* 131:0x98FA2  160:=  com1:= */
    int16_t die_index = 0;            /* 131:0x98FA4  160:=  com1:= */

    while (die_index < defense) {
                                       /* initial jump 131:0x98FA6  160:=  com1:=;
                                          JL ->0x98FA8 at 131:0x98FC1  160:=  com1:= */
        int16_t die_roll = Random(D10_SIDES);
                                       /* call 00B0:00D8 at 131:0x98FAC  160:=  com1:= */
        int16_t threshold = ROLL_TARGET_BASE; /* 131:0x98FB2  160:=  com1:= */
#if BUILD == COM1
        com1_apply_toblock_cap();     /* CALL ->0x9A8CA at com1:0x98FB5; shares this frame */
#else
        threshold -= to_block;        /* bytes 2B 56 08 at 131:0x98FB5  160:=  com1:â€” */
#endif
        if (die_roll >= threshold)    /* JL ->0x98FBD, bytes 7C 01, at
                                          131:0x98FBA  160:=  com1:= */
            ++blocks;                /* 131:0x98FBC  160:=  com1:= */
        ++die_index;                 /* 131:0x98FBD  160:=  com1:= */
    }
    return blocks;                   /* 131:0x98FC3  160:=  com1:= */
}

#if BUILD == COM1
/* Near callee sharing CMB_DefenseRoll's SI, DX, BP frame and arguments. */
void __near com1_apply_toblock_cap(void)
{
    if (die_index < COM1_TOBLOCK_DIE_LIMIT)
                                       /* CMP SI,0x0F; JGE ->0x9A8D2, bytes 7D 03,
                                          at com1:0x9A8CA..0x9A8CD */
        threshold -= to_block;        /* SUB DX,[BP+8] at com1:0x9A8CF */
    return;                            /* RET at com1:0x9A8D2 */
}
#endif

int16_t __far Combat_Resistance_Check(struct s_BATTLE_UNIT target,
                                      int16_t resistance_modifier,
                                      int16_t magic_realm)
{
    int16_t resistance = Combat_Effective_Resistance(target, magic_realm);
                                       /* by-value copy call 0000:0787 at 131:0x98FDB  160:=  com1:=;
                                          near CALL ->0x9900D at 131:0x98FE2  160:=  com1:= */
    resistance += resistance_modifier; /* 131:0x98FE8  160:=  com1:= */
    int16_t roll = Random(D10_SIDES);   /* call 00B0:00D8 at 131:0x98FF1  160:=  com1:= */
    if (roll > resistance)             /* JLE ->0x99005, bytes 7E 08, at
                                          131:0x98FFB  160:=  com1:= */
        return roll - resistance;      /* 131:0x98FFD..0x99001  160:=  com1:= */
    /* 131:0x99003  160:=  com1:= is unreachable EB 04 ->0x99009. */
    return 0;                          /* 131:0x99005  160:=  com1:= */
}

int16_t __far Combat_Effective_Resistance(struct s_BATTLE_UNIT target,
                                           int16_t magic_realm)
{
    uint32_t enchantments =
          _UNITS[target.unit_idx].enchantments
                                       /* 131:0x99015..0x99026  160:=  com1:= */
        | target.item_enchantments     /* 131:0x99030..0x99033  160:=  com1:= */
        | target.enchantments;         /* 131:0x9902A..0x99039  160:=  com1:= */
    int16_t resistance = (int8_t)target.resist;
                                       /* MOV/CBW at 131:0x9903C..0x99040  160:=  com1:= */
    int16_t unit_idx = target.unit_idx; /* 131:0x99042  160:=  com1:= */

    if ((int8_t)_UNITS[unit_idx].Hero_Slot > ST_UNDEFINED
                                       /* JLE ->0x990A9, bytes 7E 4D, at
                                          131:0x9905A  160:=  com1:= */
        && (_HEROES2[(int8_t)_UNITS[unit_idx].owner_idx]
                       ->heroes[(uint8_t)_UNITS[unit_idx].type].abilities & HSA_CHARMED)) {
                                       /* owner CBW at 131:0x9906D  160:=  com1:=;
                                          type zero-extension at 131:0x9908A  160:=  com1:=;
                                          JE ->0x990A9 at 131:0x990A4  160:=  com1:= */
        resistance += 30;             /* 131:0x990A6  160:=  com1:= */
    }

    if ((target.Attribs_1 & USA_IMMUNITY_MAGIC) && magic_realm >= sbr_Nature)
                                       /* JE ->0x990B9 at 131:0x990AE  160:=  com1:=;
                                          JL ->0x990B9 at 131:0x990B4  160:=  com1:= */
        resistance += 30;             /* 131:0x990B6  160:=  com1:= */

    if ((enchantments & UE_RIGHTEOUSNESS)
                                       /* JE ->0x990D8 at 131:0x990C7  160:=  com1:= */
        && (magic_realm == sbr_Chaos || magic_realm == sbr_Death))
                                       /* JE ->0x990D5 at 131:0x990CD  160:=  com1:=;
                                          JNE ->0x990D8 at 131:0x990D3  160:=  com1:= */
        resistance += 30;             /* 131:0x990D5  160:=  com1:= */

#if BUILD == COM1
    if (magic_realm == sbr_Nature) {
                                       /* Chaos arm nopped at com1:0x990DC;
                                          JNE ->0x9910E at com1:0x990E2 */
        (void)(enchantments & UE_ELEMENTAL_ARMOR);
                                       /* unconditional EB 05 ->0x990FA at com1:0x990F3;
                                          unreachable ADD DI,10 at com1:0x990F5 */
        if (enchantments & UE_RESIST_ELEMENTS)
                                       /* JE ->0x9910E at com1:0x99109 */
            resistance += 4;          /* com1:0x9910B */
    }
#else
    if (magic_realm == sbr_Chaos || magic_realm == sbr_Nature) {
                                       /* 131:0x990D8..0x990E2  160:=  com1:â€” */
        if (enchantments & UE_ELEMENTAL_ARMOR)
                                       /* JE ->0x990FA at 131:0x990F3  160:=  com1:â€” */
            resistance += 10;         /* 131:0x990F5  160:=  com1:â€” */
        else if (enchantments & UE_RESIST_ELEMENTS)
                                       /* JE ->0x9910E at 131:0x99109  160:=  com1:â€” */
            resistance += 3;          /* 131:0x9910B  160:=  com1:â€” */
    }
#endif

    if ((enchantments & UE_BLESS)
                                       /* JE ->0x9912D at 131:0x9911C  160:=  com1:= */
        && (magic_realm == sbr_Chaos || magic_realm == sbr_Death)) {
                                       /* JE ->0x9912A at 131:0x99122  160:=  com1:=;
                                          JNE ->0x9912D at 131:0x99128  160:=  com1:= */
#if BUILD == COM1
        resistance += 5;              /* com1:0x9912A */
#else
        resistance += 3;              /* 131:0x9912A  160:=  com1:â€” */
#endif
    }
    if ((enchantments & UE_RESIST_MAGIC) && magic_realm >= sbr_Nature)
                                       /* JE ->0x99146 at 131:0x9913B  160:=  com1:=;
                                          JL ->0x99146 at 131:0x99141  160:=  com1:= */
        resistance += 5;              /* 131:0x99143  160:=  com1:= */
    return resistance;                /* 131:0x99146  160:=  com1:= */
}

int16_t __far Battle_Unit_Attack_Immunities(int16_t battle_unit_idx,
                                             int16_t attack_mode)
{
    int16_t mask = 0;                 /* 131:0x99157  160:=  com1:= */
    int8_t ranged_type = (int8_t)_battle_units[battle_unit_idx].ranged_type;

    if (_battle_units[battle_unit_idx].attack_attributes & ATT_ILLUSIONARY)
                                       /* JLE ->0x99175 at 131:0x9916C  160:=  com1:= */
        mask |= USA_IMMUNITY_ILLUSION; /* 131:0x9916E  160:=  com1:= */

    if (attack_mode > am_Melee) {     /* JG ->0x9917E at 131:0x99179  160:=  com1:= */
        if (_battle_units[battle_unit_idx].ranged_attack_attributes & ATT_ILLUSIONARY)
                                       /* JLE ->0x9919A at 131:0x99191  160:=  com1:= */
            mask |= USA_IMMUNITY_ILLUSION; /* 131:0x99193  160:=  com1:= */
        if (RAT_CLASS(ranged_type) == RAT_CLASS_MISSILE)
                                       /* signed IDIV 10; JNE ->0x991BE at
                                          131:0x9919A..0x991B5  160:=  com1:= */
            mask |= USA_IMMUNITY_MISSILES; /* 131:0x991B7  160:=  com1:= */
        if (ranged_type == RAT_FIRE_BREATH)
                                       /* JNE ->0x991D9 at 131:0x991D0  160:=  com1:= */
            mask |= USA_IMMUNITY_FIRE; /* 131:0x991D2  160:=  com1:= */
        if (RAT_CLASS(ranged_type) == RAT_CLASS_MAGIC)
                                       /* signed IDIV 10; JNE ->0x991FD at
                                          131:0x991D9..0x991F4  160:=  com1:= */
            mask |= USA_IMMUNITY_MAGIC; /* 131:0x991F6  160:=  com1:= */

        if (RAT_CLASS(ranged_type) < RAT_CLASS_MAGIC
                                       /* JL ->0x99237 at 131:0x99218  160:=  com1:= */
#if BUILD == MOM131
            || RAT_CLASS(ranged_type) == RAT_THROWN)
                                       /* second signed IDIV 10; JNE ->0x99252 at
                                          131:0x99235  160:â€”  com1:â€” */
#else
            || ranged_type == RAT_THROWN)
                                       /* six NOPs replace IDIV at 160:0x9922C  com1:0x9922C;
                                          JNE ->0x99252 at 160:0x99235  com1:0x99235 */
#endif
        {
            if (_battle_units[battle_unit_idx].Weapon_Plus1 == 0)
                                       /* JNE ->0x99252 at 131:0x99249  160:=  com1:= */
                mask |= USA_IMMUNITY_WEAPON; /* 131:0x9924B  160:=  com1:= */
        }
    } else {
        if (_battle_units[battle_unit_idx].Weapon_Plus1 == 0)
                                       /* JNE ->0x9926F at 131:0x99266  160:=  com1:= */
            mask |= USA_IMMUNITY_WEAPON; /* 131:0x99268  160:=  com1:= */
        if (_battle_units[battle_unit_idx].melee_attack_attributes & ATT_ILLUSIONARY)
                                       /* JLE ->0x9928B at 131:0x99282  160:=  com1:= */
            mask |= USA_IMMUNITY_ILLUSION; /* 131:0x99284  160:=  com1:= */
    }
    return mask;                     /* 131:0x9928B  160:=  com1:= */
}

int16_t __far Battle_Unit_Attack_Magic_Realm(int16_t ranged_type_key,
                                              int16_t battle_unit_idx)
{
    int16_t magic_realm = sbr_NONE;   /* 131:0x9A7A9  160:=  com1:= */

    /* Borland's 21-entry value-table search is at 131:0x9A7B2..0x9A7C5 160:= com1:=:
       JE ->0x9A7C8 at 0x9A7BE (74 08), LOOP ->0x9A7B8 at 0x9A7C3 (E2 F3), then
       indirect JMP cs:[bx+0x2A] at 0x9A7C8. The value and target tables are
       0x9A857..0x9A8AA, outside this code extent. */
    switch (ranged_type_key) {
    case RAT_MELEE_CHANNEL:
        if ((int8_t)_battle_units[battle_unit_idx].race < RACE_FIRST_FANTASTIC)
                                       /* JGE ->0x9A7E5 at 131:0x9A7DE  160:=  com1:= */
            magic_realm = sbr_NONE;   /* 131:0x9A7E0  160:=  com1:= */
        else if ((int8_t)_battle_units[battle_unit_idx].race == RACE_FIRST_FANTASTIC)
                                       /* JNE ->0x9A7FE at 131:0x9A7F7  160:=  com1:= */
            magic_realm = sbr_Arcane; /* 131:0x9A7F9  160:=  com1:= */
        else
            magic_realm = (int8_t)_battle_units[battle_unit_idx].race - RACE_REALM_BIAS;
                                       /* 131:0x9A7FE..0x9A813  160:=  com1:= */
        break;
    case RAT_ROCK:
    case RAT_CANNON:
    case RAT_BOW:
    case RAT_SLING:
    case RAT_UNKNOWN:
    case RAT_THROWN:
        magic_realm = sbr_NONE;       /* stubs 131:0x9A817..0x9A822,0x9A839  160:=  com1:= */
        break;
    case RAT_LIGHTNING:
    case RAT_FIREBALL:
    case RAT_DEATH_BOLT:
    case RAT_DROW:
    case RAT_FIRE_BREATH:
    case RAT_LIGHTNING_BREATH:
    case RAT_MULTIPLE_GAZE:
        magic_realm = sbr_Chaos;      /* stubs/arm 131:0x9A824..0x9A826,0x9A82D,0x9A833  160:=  com1:=;
                                         131:0x9A83B..0x9A83D,0x9A843  160:=  com1:= */
        break;
    case RAT_SORCERY:
        magic_realm = sbr_Sorcery;    /* 131:0x9A828  160:=  com1:= */
        break;
    case RAT_ICE_BOLT:
#if BUILD == COM1
        magic_realm = sbr_Sorcery;    /* EB F7 ->0x9A828, changed byte at com1:0x9A830 */
#else
        magic_realm = sbr_Nature;     /* EB 0E ->0x9A83F at 131:0x9A82F  160:=  com1:â€” */
#endif
        break;
    case RAT_PRIEST_SHAMAN:
    case RAT_SPRITE:
    case RAT_NATURE_BOLT:
    case RAT_STONING_GAZE:
        magic_realm = sbr_Nature;     /* stubs/arm 131:0x9A831,0x9A835..0x9A83F  160:=  com1:= */
        break;
    case RAT_DEATH_GAZE:
        magic_realm = sbr_Death;      /* 131:0x9A848  160:=  com1:= */
        break;
    }
    return magic_realm;               /* 131:0x9A84D  160:=  com1:= */
}

int16_t __far Range_To_Battle_Unit(int16_t first_idx, int16_t second_idx)
{
    int16_t dx = abs(_battle_units[first_idx].cgx - _battle_units[second_idx].cgx);
                                       /* call 0000:02C8 at 131:0x9B53F  160:=  com1:= */
    int16_t dy = abs(_battle_units[first_idx].cgy - _battle_units[second_idx].cgy);
                                       /* call 0000:02C8 at 131:0x9B56D  160:=  com1:= */
    if (dx > dy)                      /* JLE ->0x9B585 at 131:0x9B57C  160:=  com1:= */
        return dx;                    /* 131:0x9B57E  160:=  com1:= */
    /* 131:0x9B583 160:= com1:= is unreachable EB 05 ->0x9B58A. */
    return dy;                        /* 131:0x9B585  160:=  com1:= */
}

int16_t __far Battle_Unit_Has_Ranged_Attack(int16_t battle_unit_idx)
{
    int16_t result = ST_FALSE;        /* 131:0x9BB0A  160:=  com1:= */
    if ((int8_t)_battle_units[battle_unit_idx].ranged_type > RAT_RANGED_FLOOR
                                       /* JLE ->0x9BB37 at 131:0x9BB1E  160:=  com1:= */
        && (int8_t)_battle_units[battle_unit_idx].ranged_type < RAT_THROWN) {
                                       /* JGE ->0x9BB37 at 131:0x9BB32  160:=  com1:= */
        result = ST_TRUE;             /* 131:0x9BB34  160:=  com1:= */
    }
    return result;                    /* 131:0x9BB37  160:=  com1:= */
}

int16_t __far BU_CauseFear(int16_t fear_source_idx, int16_t target_idx)
{
    int16_t failed_figures = 0;       /* 131:0x9BB4C  160:=  com1:= */
    struct s_BATTLE_UNIT __far *source = &_battle_units[fear_source_idx];
    struct s_BATTLE_UNIT __far *target = &_battle_units[target_idx];

    if (!((source->Attribs_2 & USA2_CAUSE_FEAR)
                                       /* JNE ->0x9BBD0 at 131:0x9BB63  160:=  com1:= */
          || (source->enchantments & UE_CLOAK_OF_FEAR)
                                       /* JNE ->0x9BBD0 at 131:0x9BB82  160:=  com1:= */
          || (source->item_enchantments & UE_CLOAK_OF_FEAR)
                                       /* JNE ->0x9BBD0 at 131:0x9BBA1  160:=  com1:= */
          || (_UNITS[source->unit_idx].enchantments & UE_CLOAK_OF_FEAR)))
                                       /* JE ->0x9BC35 at 131:0x9BBCE  160:=  com1:= */
        return failed_figures;
    if (target->Attribs_1 & USA_IMMUNITY_DEATH)
                                       /* JNE ->0x9BC35 at 131:0x9BBE3  160:=  com1:= */
        return failed_figures;

    int16_t figure = 0;               /* 131:0x9BBE5  160:=  com1:= */
    while (figure < (int8_t)target->Cur_Figures) {
                                       /* JG ->0x9BBEC at 131:0x9BC33  160:=  com1:= */
#if BUILD == COM1
        if (Combat_Resistance_Check(*target, -3, sbr_Death) > 0)
                                       /* PUSH -3 at com1:0x9BBF0; copy call com1:0x9BC08;
                                          resistance call com1:0x9BC0E; JLE ->0x9BC1B at 0x9BC16 */
#else
        if (Combat_Resistance_Check(*target, 0, sbr_Death) > 0)
                                       /* PUSH 0 at 131:0x9BBF0  160:=  com1:â€”;
                                          copy call 131:0x9BC08  160:=  com1:â€”;
                                          resistance call 131:0x9BC0E  160:=  com1:â€”;
                                          JLE ->0x9BC1B at 131:0x9BC16  160:=  com1:â€” */
#endif
            ++failed_figures;         /* 131:0x9BC18  160:=  com1:= */
        ++figure;                     /* 131:0x9BC1B  160:=  com1:= */
    }
    return failed_figures;            /* 131:0x9BC35  160:=  com1:= */
}

/* R6.2e defense-special and Wall of Fire helpers. */

/* Returns the defence value the attack resolves against. The result is not
 * `defense` plus bonuses in every case: DEF_SPECIAL_FULL replaces it outright.
 *
 * Frame: sub sp,6 -> [bp-2]/[bp-4] the combined enchantment long, [bp-6] the
 * override selector. Arguments are pushed by R6.2c at 0x99ED7..0x99EE4 in the
 * order si, [bp-0xe], [bp-0x18], [bp-0x14], [bp-0x10], so [bp+6] is the
 * defender index and [bp+0xe] the attack's magic realm. */
int16_t __far Battle_Unit_Defense_Special(int16_t defender_battle_unit_idx,
                                          int16_t attack_ranged_type,
                                          int16_t attack_immunities,
                                          int16_t attack_flags,
                                          int16_t attack_magic_realm)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[defender_battle_unit_idx];
                                      /* di = [bp+6]; 131:0x9A58F  160:=  com1:= */
    int16_t defense_special = DEF_SPECIAL_NONE;
                                      /* write [bp-6]; 131:0x9A592  160:=  com1:= */
    /* Permanent unit enchantments, the battle unit's live enchantments and its
     * item enchantments, ORed into one 32-bit mask. R6.2e's reading note 2
     * governs which half each OR lands in. */
    uint32_t enchantments =
          _UNITS[bu->unit_idx].enchantments
                                      /* stride 0x20 via [0x9EC2]; +0x18 lo, +0x1A hi;
                                         131:0x9A597..0x9A5B9  160:=  com1:= */
        | bu->enchantments            /* +0x3A lo, +0x3C hi; half swap
                                         131:0x9A5BA..0x9A5D2  160:=  com1:= */
        | bu->item_enchantments;      /* +0x2C lo, +0x2E hi; half swap
                                         131:0x9A5D3..0x9A5EB  160:=  com1:=;
                                         stores [bp-2]/[bp-4] 131:0x9A5EC..0x9A5F1  160:=  com1:= */
    int16_t defense = (int8_t)bu->defense;
                                      /* into si; 131:0x9A5F2..0x9A605  160:=  com1:= */

#if BUILD == COM1
    /* com1:0x9A606..0x9A612 are thirteen NOPs. CoM 1 deletes the pointer reload
     * (`mov ax,di / mov dx,0x6E / imul dx / les bx,[0x922A] / add bx,ax`) here
     * and at 0x9A634, 0x9A652 and 0x9A670, keeping the ES:BX left by 0x9A5F9.
     * ES:BX is not written between those points, so every later field read is
     * still &_battle_units[di]. */
#endif

    /* Illusionary attack. The caller sets USA_IMMUNITY_ILLUSION in
     * attack_immunities when the attack carries ATT_ILLUSIONARY; the defender's
     * own Illusions Immunity clears it again, and anything still set here zeroes
     * the defence. */
    if (attack_immunities & bu->Attribs_1 & USA_IMMUNITY_ILLUSION) {
                                      /* JE ->0x9A628; 131:0x9A613..0x9A61D  160:=  com1:= */
        attack_immunities ^= USA_IMMUNITY_ILLUSION;
                                      /* clears: only reached with the bit set;
                                         write [bp+0x0A]; 131:0x9A61F..0x9A627  160:=  com1:= */
    }
    if (attack_immunities & USA_IMMUNITY_ILLUSION)
                                      /* JE ->0x9A634; 131:0x9A628..0x9A62D  160:=  com1:= */
        return 0;                     /* JMP ->0x9A798 (epilogue);
                                         131:0x9A62F..0x9A633  160:=  com1:= */

    /* Large Shield: non-melee attacks only. */
    if ((bu->Abilities & UA_LARGE_SHIELD) > 0
                                      /* TEST then JLE, which is JE here; ->0x9A652;
                                         131:0x9A634..0x9A647  160:=  com1:0x9A641 */
        && attack_ranged_type != RAT_MELEE_CHANNEL) {
                                      /* JE ->0x9A652; 131:0x9A649..0x9A64D  160:=  com1:= */
#if BUILD == COM1
        defense += COM1_LARGE_SHIELD_DEFENSE; /* com1:0x9A64F */
#else
        defense += MOM_LARGE_SHIELD_DEFENSE;  /* 131:0x9A64F  160:=  com1:— */
#endif
    }

#if BUILD == MOM131
    /* 1.31 tests the whole attack-immunity mask first and Weapon Immunity second,
     * so when both hold the later DEF_SPECIAL_WEAPON_IMMUNITY wins. The test is
     * word-wide, so USA_IMMUNITY_WEAPON in the mask also satisfies it. */
    if ((bu->Attribs_1 & attack_immunities) != 0
                                      /* JE ->0x9A673; 131:0x9A652..0x9A666 */
        && attack_ranged_type != RAT_MELEE_CHANNEL) {
                                      /* JE ->0x9A673; 131:0x9A668..0x9A66C */
        defense_special = DEF_SPECIAL_FULL; /* write 131:0x9A66E */
    }
    if (attack_immunities & bu->Attribs_1 & USA_IMMUNITY_WEAPON) {
                                      /* JE ->0x9A691; 131:0x9A673..0x9A68A */
        defense_special = DEF_SPECIAL_WEAPON_IMMUNITY; /* write 131:0x9A68C */
    }
#else
    /* CP 1.60 and CoM 1 swap the two blocks, Weapon Immunity first and the
     * general mask second, and narrow the general test to a byte, which puts
     * USA_IMMUNITY_WEAPON (0x0100) out of its reach. */
    if (attack_immunities & bu->Attribs_1 & USA_IMMUNITY_WEAPON) {
                                      /* JE ->0x9A670; 160:0x9A65F..0x9A669  com1:0x9A65F..0x9A669 */
        defense_special = DEF_SPECIAL_WEAPON_IMMUNITY;
                                      /* write 160:0x9A66B  com1:0x9A66B */
    }
    if (((uint8_t)bu->Attribs_1 & (uint8_t)attack_immunities) != 0
                                      /* byte TEST; JE ->0x9A691;
                                         160:0x9A67D..0x9A684  com1:0x9A67D..0x9A684 */
        && attack_ranged_type != RAT_MELEE_CHANNEL) {
                                      /* JE ->0x9A691; 160:0x9A686..0x9A68A  com1:0x9A686..0x9A68A */
        defense_special = DEF_SPECIAL_FULL; /* write 160:0x9A68C  com1:0x9A68C */
    }
#endif

    /* Magic Immunity, as a defence override rather than as an immunity bit. */
    if ((bu->Attribs_1 & USA_IMMUNITY_MAGIC)
                                      /* JE ->0x9A6B7; 131:0x9A691..0x9A6A4  160:=
                                         com1:0x9A691..0x9A697 */
        && attack_magic_realm > sbr_NONE
                                      /* JLE ->0x9A6B7; 131:0x9A6A6..0x9A6AA  160:=
                                         com1:0x9A699..0x9A69D */
        && attack_ranged_type != RAT_MELEE_CHANNEL
                                      /* JE ->0x9A6B7; 131:0x9A6AC..0x9A6B0  160:=
                                         com1:0x9A69F..0x9A6A3 */
#if BUILD == COM1
        && attack_ranged_type != RAT_LIGHTNING_BREATH
                                      /* JE ->0x9A6B7; com1:0x9A6A5..0x9A6A9 */
        && attack_ranged_type != RAT_FIRE_BREATH
                                      /* JE ->0x9A6B7; com1:0x9A6AB..0x9A6AF */
#endif
        )
        defense_special = DEF_SPECIAL_FULL; /* write 131:0x9A6B2  160:=  com1:=
                                               (com1 pads 0x9A6B1 with one NOP) */

    /* Bless. The realm gate is byte-identical in all three builds. */
    if (attack_magic_realm == sbr_Chaos || attack_magic_realm == sbr_Death) {
                                      /* JE ->0x9A6C3 / JNE ->0x9A72D (elemental gate);
                                         131:0x9A6B7..0x9A6C1  160:=  com1:= */
        if (enchantments & UE_BLESS) {
                                      /* JE ->0x9A6D6 (131/160) or ->0x9A6DC (com1);
                                         131:0x9A6C3..0x9A6D1  160:=  com1:= */
#if BUILD == COM1
            if (attack_ranged_type > RAT_MAGIC_LAST_EXCL - 1)
                                      /* raw 0x27, `> 39`; JLE ->0x9A6DC;
                                         com1:0x9A6D3..0x9A6D7 */
                defense += COM1_BLESS_DEFENSE; /* com1:0x9A6D9 */
#else
            defense += MOM_BLESS_DEFENSE;      /* 131:0x9A6D3  160:= */
#endif
        }

        /* Righteousness is inside the Chaos/Death gate: 0x9A6C1's JNE skips
         * 0x9A6C3..0x9A72C, which is Bless and the whole Righteousness block, and
         * lands on the elemental gate at 0x9A72D. */
#if BUILD == MOM131
        /* Read twice, from the permanent unit record and from the battle unit's
         * live enchantments; both test the high-word bit 0x4000, i.e. the long
         * constant 0x40000000. */
        if ((_UNITS[bu->unit_idx].enchantments & UE_RIGHTEOUSNESS)
                                      /* pointer reload 0x9A6D6..0x9A6F0;
                                         JNE ->0x9A722 (shared assignment);
                                         131:0x9A6D6..0x9A701 */
            || (bu->enchantments & UE_RIGHTEOUSNESS)) {
                                      /* JE ->0x9A72D; 131:0x9A703..0x9A720 */
            if (attack_ranged_type != RAT_MELEE_CHANNEL) {
                                      /* JE ->0x9A72D; 131:0x9A722..0x9A726 */
                defense_special = DEF_SPECIAL_FULL; /* write 131:0x9A728 */
            }
        }
#elif BUILD == CP160
        /* CP 1.60 replaces the two record reloads with one test of the combined
         * mask's high word, and reuses 1.31's tail at 0x9A722 by an explicit jump. */
        if (enchantments & UE_RIGHTEOUSNESS) {
                                      /* JE ->0x9A72D / JMP ->0x9A722;
                                         160:0x9A6D6..0x9A6DE */
            if (attack_ranged_type != RAT_MELEE_CHANNEL) {
                                      /* JE ->0x9A72D; 160:0x9A722..0x9A726 */
                defense_special = DEF_SPECIAL_FULL; /* write 160:0x9A728 */
            }
        }
        /* 160:0x9A6E0..0x9A721 is an unreachable orphan of the 1.31 block: 0x9A6E0
         * is one NOP and 0x9A6E1..0x9A6E2 the tail of 1.31's `add bx,ax`. An image
         * scan for E8/E9/EB/Jcc edges into every address in that range returns
         * nothing. Only 0x9A722 keeps predecessors: 0x9A6DE, and the dead 0x9A701
         * inside the orphan. The orphan's two dead branches are the 1.31 block's:
         * 160:0x9A701 (JNE ->0x9A722) and 160:0x9A720 (JE ->0x9A72D). */
#else
        /* com1:0x9A6DC..0x9A732 is an 87-byte NOP field: Righteousness removed.
         * 0x9A6C1's JNE ->0x9A72D and 0x9A6D1/0x9A6D7's ->0x9A6DC all land in it
         * and fall through to 0x9A733. */
#endif
    }                                 /* closes the gate opened at 131:0x9A6B7  160:=  com1:= */

    /* Elemental Armor and Resist Elements. The builds differ in structure: MoM
     * and CP make the two bonuses exclusive, CoM 1 makes them independent. The
     * difference is the two bytes at 0x9A753, `EB 14` past the Resist Elements
     * test in MoM/CP and `90 90` in CoM 1. */
#if BUILD == COM1
    if (attack_ranged_type != RAT_THROWN
                                      /* JE ->0x9A769; com1:0x9A733..0x9A737 */
        && attack_ranged_type >= RAT_MAGIC_FIRST) {
                                      /* JL ->0x9A769; com1:0x9A739..0x9A73D */
        if (enchantments & UE_ELEMENTAL_ARMOR) {
                                      /* JE ->0x9A755; com1:0x9A73F..0x9A74E */
            defense += COM1_ELEMENTAL_ARMOR_DEFENSE; /* com1:0x9A750 */
        }                             /* com1:0x9A753..0x9A754 are two NOPs, so the
                                         taken arm falls into the test below */
        if (enchantments & UE_RESIST_ELEMENTS) {
                                      /* JE ->0x9A769; com1:0x9A755..0x9A764 */
            defense += COM1_RESIST_ELEMENTS_DEFENSE; /* com1:0x9A766 */
        }
    }
#else
    if ((attack_magic_realm == sbr_Chaos || attack_magic_realm == sbr_Nature)
                                      /* JE ->0x9A739 / JNE ->0x9A769;
                                         131:0x9A72D..0x9A737  160:= */
        && attack_ranged_type != RAT_MELEE_CHANNEL) {
                                      /* JE ->0x9A769; 131:0x9A739..0x9A73D  160:= */
        if (enchantments & UE_ELEMENTAL_ARMOR) {
                                      /* JE ->0x9A755; 131:0x9A73F..0x9A74E  160:= */
            defense += MOM_ELEMENTAL_ARMOR_DEFENSE; /* 131:0x9A750  160:= */
        } else if (enchantments & UE_RESIST_ELEMENTS) {
                                      /* JMP ->0x9A769 at 131:0x9A753  160:=;
                                         JE ->0x9A769; 131:0x9A755..0x9A764  160:= */
            defense += MOM_RESIST_ELEMENTS_DEFENSE; /* 131:0x9A766  160:= */
        }
    }
#endif

    /* Armor Piercing halves what has accumulated so far. */
    if (attack_flags & ATT_ARMOR_PIERCING) {
                                      /* JE ->0x9A779; 131:0x9A769..0x9A76E  160:=  com1:= */
        defense = defense / 2;        /* cwd / sub ax,dx / sar ax,1: signed, truncating
                                         toward zero; 131:0x9A770..0x9A778  160:=  com1:= */
    }

    if (defense_special == DEF_SPECIAL_WEAPON_IMMUNITY) {
                                      /* JNE ->0x9A787; 131:0x9A779..0x9A77D  160:=  com1:= */
#if BUILD == COM1
        defense += COM1_WEAPON_IMMUNITY_BONUS;
                                      /* JMP ->0x9A787; com1:0x9A77F..0x9A783.
                                         com1:0x9A784's `BE 0A 00` survives as three
                                         dead bytes: no branch targets it */
#else
        if (defense < MOM_WEAPON_IMMUNITY_FLOOR)
                                      /* JGE ->0x9A787; 131:0x9A77F..0x9A782  160:= */
            defense = MOM_WEAPON_IMMUNITY_FLOOR; /* 131:0x9A784  160:= */
#endif
    }

    if (defense_special == DEF_SPECIAL_FULL) {
                                      /* JNE ->0x9A793; 131:0x9A787..0x9A78B  160:=  com1:= */
#if BUILD == COM1
        return COM1_DEFENSE_SPECIAL_VALUE; /* com1:0x9A78D */
#else
        return MOM_DEFENSE_SPECIAL_VALUE;  /* 131:0x9A78D  160:= */
#endif
                                      /* both arms leave via JMP ->0x9A631, which is
                                         1.31's JMP ->0x9A798: Borland merged the two
                                         returns onto the zero-return's jump;
                                         131:0x9A790  160:=  com1:= */
    }
    return defense;                  /* then JMP ->0x9A631 ->0x9A798;
                                         131:0x9A793..0x9A797  160:=  com1:= */
}                                    /* epilogue 131:0x9A798..0x9A79D  160:=  com1:= */

#if BUILD == COM1
/* Out-of-line near helper at com1:0x9EDD2..0x9EE20, not part of
 * Check_Wall_Of_Fire_Attack's control flow: that routine jumps over it. Its sole
 * caller is the near call 0x9E96F: E8 60 04; a whole-image scan for E8/E9/EB/Jcc
 * targets finds no other edge into it. It returns with a near RET, so it is not
 * a routine of this segment's far-call kind. 0x9EE21..0x9EE28 are eight NOPs. */
static void __near com1_apply_guardian_node_heavenly_light(void)
{
    int16_t node_idx = 0;            /* com1:0x9EDD2 */
    while (node_idx < NUM_NODES) {
                                      /* JL ->0x9EDD4; com1:0x9EE1A..0x9EE1F */
        struct s_NODE __far *node = &_NODES[node_idx];
                                      /* stride 0x30 via [0x9CCC]; com1:0x9EDD4..0x9EDE0 */
        if ((node->flags & NF_GUARDIAN)
                                      /* JE ->0x9EE1A; com1:0x9EDE1..0x9EDE6 */
            && node->owner_idx == (int8_t)_combat_defender_player
                                      /* [0xC584]; JNE ->0x9EE1A; com1:0x9EDE8..0x9EDF0 */
            && node->wx == OVL_Action_XPos
                                      /* [0xC480]; JNE ->0x9EE1A; com1:0x9EDF2..0x9EDF9 */
            && node->wy == OVL_Action_YPos
                                      /* [0xC47E]; JNE ->0x9EE1A; com1:0x9EDFB..0x9EE03 */
            && node->wp == OVL_Action_Plane) {
                                      /* [0xC47C]; JNE ->0x9EE1A; com1:0x9EE05..0x9EE0D */
            battlefield->city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT] =
                node->owner_idx + 1; /* sole non-frame write, raw +0x1593; CL still
                                         holds node->owner_idx, which the 0x9EDEC
                                         compare proved equal to [0xC584];
                                         com1:0x9EE0F..0x9EE19 */
        }
        ++node_idx;                  /* com1:0x9EE1A */
    }
    return;                          /* near RET com1:0x9EE20 */
}
#endif

/* Byte-identical in all three builds. The four tests are ordered cgx>=5,
 * cgy>=10, cgx<=8, cgy<=13, not as two ranges per axis; Check_Wall_Of_Fire_Attack's
 * destination test at 0x9EE10/0x9EE3A uses the axis-paired order. */
int16_t __far Battle_Unit_In_City_Wall_Box(int16_t battle_unit_idx)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
                                      /* cx = [bp+6]; 131:0x9EFE6..0x9EFF5  160:=  com1:= */
    if (bu->cgx < CITY_WALL_BOX_CGX_FIRST)
                                      /* JL ->0x9F040 (return zero);
                                         131:0x9EFF6..0x9EFFB  160:=  com1:= */
        return 0;
    if (bu->cgy < CITY_WALL_BOX_CGY_FIRST)
                                      /* JL ->0x9F040; 131:0x9EFFD..0x9F00F  160:=  com1:= */
        return 0;
    if (bu->cgx > CITY_WALL_BOX_CGX_LAST)
                                      /* JG ->0x9F040; 131:0x9F011..0x9F023  160:=  com1:= */
        return 0;
    if (bu->cgy > CITY_WALL_BOX_CGY_LAST)
                                      /* JG ->0x9F040; 131:0x9F025..0x9F037  160:=  com1:= */
        return 0;
    return 1;                         /* then JMP ->0x9F044;
                                         131:0x9F039..0x9F03D  160:=  com1:= */
                                      /* 0x9F03E: JMP ->0x9F044 is a jump-chain remnant
                                         with no predecessor; the zero arm is XOR AX,AX
                                         at 0x9F040 then JMP ->0x9F03C;
                                         131:0x9F03E..0x9F043  160:=  com1:= */
}                                     /* epilogue 131:0x9F044..0x9F045  160:=  com1:= */

/* Called when a unit is about to move; applies the defender's Wall of Fire to a
 * unit whose destination is inside the walled footprint while its current square
 * is not. */
void __far Check_Wall_Of_Fire_Attack(int16_t battle_unit_idx)
{
    int16_t damage_types[NUM_DAMAGE_TYPES]; /* deliberately uninitialized;
                                               [bp-6], sub sp,6 at 0x9EDAD */
    struct s_BATTLE_UNIT __far *bu;
                                      /* si = [bp+6]; 131:0x9EDB1  160:=  com1:= */

    if (battlefield->wall_of_fire <= 0)
                                      /* JG ->0x9EDC3; 131:0x9EDB4..0x9EDBE  160:=  com1:= */
        return;                       /* JMP ->0x9EE80 (epilogue); 131:0x9EDC0  160:=  com1:= */
    bu = &_battle_units[battle_unit_idx];
                                      /* 131:0x9EDC3..0x9EDCF  160:=  com1:= */

#if BUILD == COM1
    /* com1:0x9EDD0 jumps to 0x9EE29, over the out-of-line helper
     * com1_apply_guardian_node_heavenly_light and the 0x9EE21..0x9EE28 NOP padding. */
    if ((int8_t)bu->controller_idx == (int8_t)_combat_defender_player)
                                      /* JE ->0x9EDC0, which is the JMP ->0x9EE80 above;
                                         com1:0x9EE29..0x9EE31 */
        return;
    if (bu->Move_Flags & (MV_FLYING | MV_TELEPORT | MV_MERGING))
                                      /* byte TEST raw 0x98 (R6.2e reading note 6);
                                         JNE ->0x9EE80; com1:0x9EE33..0x9EE38 */
        return;
#else
    if (bu->Move_Flags & MV_FLYING)
                                      /* JE ->0x9EDDA; 131:0x9EDD0..0x9EDD5  160:= */
        return;                       /* JMP ->0x9EE80; 131:0x9EDD7  160:= */
    if (bu->Move_Flags & MV_TELEPORT)
                                      /* JE ->0x9EDF1; 131:0x9EDDA..0x9EDEC  160:= */
        return;                       /* JMP ->0x9EE80; 131:0x9EDEE  160:= */
    if (bu->Move_Flags & MV_MERGING)
                                      /* JNE ->0x9EE80; 131:0x9EDF1..0x9EE03  160:= */
        return;
    if (Battle_Unit_In_City_Wall_Box(battle_unit_idx) != 0)
                                      /* PUSH SI / NOP / PUSH CS / CALL ->0x9EFE3 /
                                         OR AX,AX / JNE ->0x9EE80;
                                         131:0x9EE05..0x9EE0E, call at 0x9EE08  160:= */
        return;
#endif

    if (bu->target_cgx < CITY_WALL_BOX_CGX_FIRST)
                                      /* JL ->0x9EE80; 131:0x9EE10..0x9EE22  160:=
                                         com1:0x9EE3A..0x9EE3F */
        return;
    if (bu->target_cgx > CITY_WALL_BOX_CGX_LAST)
                                      /* JG ->0x9EE80; 131:0x9EE24..0x9EE36  160:=
                                         com1:0x9EE41..0x9EE46 */
        return;
    if (bu->target_cgy < CITY_WALL_BOX_CGY_FIRST)
                                      /* JL ->0x9EE80; 131:0x9EE38..0x9EE4A  160:=
                                         com1:0x9EE48..0x9EE4D */
        return;
    if (bu->target_cgy > CITY_WALL_BOX_CGY_LAST)
                                      /* JG ->0x9EE80; 131:0x9EE4C..0x9EE5E  160:=
                                         com1:0x9EE4F..0x9EE54 */
        return;

#if BUILD == COM1
    /* CoM 1 moves the "already inside the box" test after the destination box
     * test instead of before it. */
    if (Battle_Unit_In_City_Wall_Box(battle_unit_idx) != 0)
                                      /* PUSH SI / PUSH CS / CALL ->0x9EFE3 / OR AX,AX /
                                         JNE ->0x9EE80; com1:0x9EE56..0x9EE5E, call at 0x9EE58 */
        return;
#endif

    Apply_Battle_Unit_Damage_From_Spell(SPELL_FIREBALL, battle_unit_idx, damage_types,
#if BUILD == COM1
                      COM1_WALL_OF_FIRE_STRENGTH);
                                      /* push 10, then one NOP at 0x9EE62; com1:0x9EE60 */
#else
                      MOM_WALL_OF_FIRE_STRENGTH);
                                      /* push 0; 131:0x9EE60  160:= */
#endif
                                      /* LEA AX,[bp-6] / PUSH AX / PUSH SI / MOV AX,0x60 /
                                         PUSH AX / CALL 0388:0039 / ADD SP,8;
                                         131:0x9EE63..0x9EE73, call at 0x9EE6C  160:=  com1:= */
    BU_ApplyDamage(battle_unit_idx, damage_types);
                                      /* LEA AX,[bp-6] / PUSH AX / PUSH SI / CALL 0388:003E /
                                         POP CX / POP CX;
                                         131:0x9EE74..0x9EE7F, call at 0x9EE79  160:=  com1:= */
}                                     /* epilogue 131:0x9EE80..0x9EE84  160:=  com1:= */

/* R6.2f spell damage and application closure. */

void __far Apply_Battle_Unit_Damage_From_Spell(int16_t spell_idx,
                                                int16_t battle_unit_idx,
                                                int16_t damage_types[NUM_DAMAGE_TYPES],
                                                int16_t attack_strength_override)
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
                                      /* signed IMUL; 131:0x87048..0x87053  160:=  com1:= */
    struct s_SPELL_DATA __far *spell = &_SPELL_DATA[spell_idx];
                                      /* signed IMUL at each use */
    uint32_t enchantments =
          _UNITS[bu->unit_idx].enchantments
                                      /* unit_idx load 131:0x87055  160:=  com1:=; unit record
                                         131:0x87059..0x87061  160:=  com1:= */
        | bu->enchantments
        | bu->item_enchantments;
                                      /* 131:0x87063..0x870A0  160:=  com1:= */
    int16_t figures_killed = 0;       /* 131:0x87041  160:=  com1:= */
    int16_t damage_carry = 0;         /* SI zeroed 131:0x87046  160:=  com1:= */
    int16_t total_damage = 0;         /* 131:0x870A3  160:=  com1:= */
    int16_t i;

    for (i = 0; i < NUM_DAMAGE_TYPES; ++i)
                                      /* init/test/body/inc 131:0x870A8..0x870C4  160:=  com1:=;
                                         JL ->0x870AF at 131:0x870C4  160:=  com1:= */
        damage_types[i] = 0;          /* output write 131:0x870AF..0x870B9  160:=  com1:= */

    if ((enchantments & UE_RIGHTEOUSNESS)
                                      /* raw high-word mask 0x4000; 131:0x870C6..0x870D4  160:=  com1:=;
                                         JE ->0x87100 at 131:0x870D4  160:=  com1:= */
        && (spell->magic_realm == sbr_Chaos || spell->magic_realm == sbr_Death))
                                      /* realm byte +0x17; 131:0x870D6..0x870FE  160:=  com1:=;
                                         JE ->0x87115 at 131:0x870E9/0x870FE  160:=  com1:= */
        return;                       /* shared early exit 131:0x87115..0x87117  160:=  com1:= */
    if (bu->Attribs_1 & USA_IMMUNITY_MAGIC)
                                      /* 131:0x87100..0x87113  160:=  com1:=;
                                         JE ->0x8711A at 131:0x87113  160:=  com1:= */
        return;                       /* 131:0x87115..0x87117  160:=  com1:= */

    int16_t figure_damage = (int8_t)bu->front_figure_damage;
                                      /* 131:0x8711A..0x8712C  160:=  com1:= */
    int16_t attack_flags = spell->Params2_3;
                                      /* word +0x22; 131:0x8712F..0x87141  160:=  com1:= */
    int16_t to_block = (int8_t)bu->toblock;
                                      /* 131:0x87144..0x87156  160:=  com1:= */
    if (attack_flags & ATT_ELDRITCH_WEAPON)
                                      /* 131:0x87159..0x8715E  160:=  com1:=;
                                         JE ->0x87163 at 131:0x8715E  160:=  com1:= */
        --to_block;                   /* 131:0x87160  160:=  com1:= */

    int16_t attack_immunities = (uint8_t)spell->Param1;
                                      /* byte +0x21; 131:0x87163..0x87177  160:=  com1:= */
    int16_t attack_strength;
    if (attack_strength_override > 0)
                                      /* signed; 131:0x8717A..0x8717E  160:=  com1:=;
                                         JLE ->0x87185 at 131:0x8717E  160:=  com1:= */
        attack_strength = attack_strength_override;
                                      /* 131:0x87180  160:=  com1:= */
    else
        attack_strength = (uint8_t)spell->Param0;
                                      /* byte +0x20; 131:0x87185..0x87199  160:=  com1:= */

    int16_t defense = Battle_Unit_Defense_Special(
        battle_unit_idx,
#if BUILD == COM1
        SPELL_DAMAGE_RANGED_TYPE_COM1,
                                      /* MOV AX,0x27; com1:0x871B6 */
#else
        SPELL_DAMAGE_RANGED_TYPE_MOM,
                                      /* MOV AX,0x26; 131:0x871B6  160:= */
#endif
        attack_immunities, attack_flags, (int8_t)spell->magic_realm);
                                      /* 131:0x8719C..0x871C3  160:=  com1:=;
                                         lcall 03D0:0043 at 131:0x871BB  160:=  com1:= */

    int16_t attack_count;
    if (attack_flags & ATT_AREA) {
                                      /* 131:0x871C6..0x871CB  160:=  com1:=;
                                         JE ->0x871ED at 131:0x871CB  160:=  com1:= */
        attack_count = (int8_t)bu->Cur_Figures;
                                      /* 131:0x871CD..0x871DF  160:=  com1:= */
        attack_flags |= ATT_DAMAGE_LIMIT;
                                      /* OR raw 0x2000; 131:0x871E2..0x871E8  160:=  com1:= */
    } else if (attack_flags & ATT_WARP_LIGHTNING) {
                                      /* 131:0x871ED..0x871F2  160:=  com1:=;
                                         JE ->0x871FC at 131:0x871F2  160:=  com1:= */
        attack_count = attack_strength;
                                      /* 131:0x871F4..0x871F7  160:=  com1:= */
    } else {
        attack_count = 1;             /* 131:0x871FC  160:=  com1:= */
    }

    if (bu->Combat_Effects & BUE_BLACK_SLEEP)
                                      /* 131:0x87201..0x87214  160:=  com1:=;
                                         JE ->0x8721F at 131:0x87214  160:=  com1:= */
        attack_flags |= ATT_AUTOMATIC_DAMAGE;
                                      /* OR raw 0x10; 131:0x87216..0x8721C  160:=  com1:= */

    for (i = 0; i < attack_count; ++i) {
                                      /* init/test 131:0x8721F..0x87224  160:=  com1:=, back edge
                                         131:0x87348..0x87353  160:=  com1:=; JGE ->0x87356 at
                                         131:0x87351  160:=  com1:= */
        if (attack_flags & ATT_AUTOMATIC_DAMAGE) {
                                      /* 131:0x87227..0x8722C  160:=  com1:=;
                                         JE ->0x87233 at 131:0x8722C  160:=  com1:= */
            damage_carry = attack_strength;
                                      /* 131:0x8722E  160:=  com1:= */
        } else {
            damage_carry += CMB_AttackRoll(attack_strength, 0);
                                      /* 131:0x87233..0x87240  160:=  com1:=;
                                         lcall 03D0:0020 at 131:0x87239  160:=  com1:= */
            damage_carry -= CMB_DefenseRoll(defense, to_block);
                                      /* 131:0x87242..0x8724F  160:=  com1:=;
                                         lcall 03D0:0025 at 131:0x87248  160:=  com1:= */
            if (enchantments & UE_INVULNERABILITY)
                                      /* raw high-word mask 0x8000; 131:0x87251..0x8725F  160:=  com1:=;
                                         JE ->0x87264 at 131:0x8725F  160:=  com1:= */
                damage_carry -= INVULNERABILITY_DAMAGE_REDUCTION;
                                      /* 131:0x87261  160:=  com1:= */
            if (damage_carry < 0)     /* JGE ->nonnegative join; 131:0x87264..0x87266  160:=  com1:= */
                damage_carry = 0;     /* 131:0x87268  160:=  com1:= */
        }

        if (i == 0 && figure_damage >= 0) {
                                      /* 131:0x8726A..0x87274  160:=  com1:= */
            damage_carry += figure_damage;
                                      /* 131:0x87276  160:=  com1:= */
            figure_damage = 0;        /* 131:0x87279  160:=  com1:= */
        }
        if (figure_damage < 0) {
                                      /* 131:0x8727E..0x87282  160:=  com1:=;
                                         JGE ->0x87299 at 131:0x87282  160:=  com1:= */
            figure_damage += damage_carry;
                                      /* 131:0x87284  160:=  com1:= */
            if (figure_damage > 0) {
                                      /* 131:0x87287..0x8728B  160:=  com1:=;
                                         JLE ->0x87297 at 131:0x8728B  160:=  com1:= */
                damage_carry = figure_damage;
                                      /* 131:0x8728D  160:=  com1:= */
                figure_damage = 0;    /* 131:0x87290  160:=  com1:= */
            } else {
                damage_carry = 0;     /* 131:0x87297  160:=  com1:= */
            }
        }

        if (attack_flags & ATT_DAMAGE_LIMIT) {
                                      /* 131:0x87299..0x8729E  160:=  com1:=;
                                         JE ->0x872BD at 131:0x8729E  160:=  com1:= */
            if ((int8_t)bu->hits < damage_carry) {
                                      /* signed; 131:0x872A0..0x872B4  160:=  com1:=;
                                         JGE ->0x872BB at 131:0x872B4  160:=  com1:= */
                ++figures_killed;     /* 131:0x872B6  160:=  com1:= */
                damage_carry = 0;     /* SI zeroed 131:0x872B9  160:=  com1:= */
            }
        } else {
            while ((int8_t)bu->hits < damage_carry) {
                                      /* signed test 131:0x872FF..0x87313  160:=  com1:=;
                                         JL ->0x872BF at 131:0x87313  160:=  com1:= */
                ++figures_killed;     /* 131:0x872BF  160:=  com1:= */
                damage_carry -= (int8_t)bu->hits;
                                      /* 131:0x872C2..0x872D4  160:=  com1:= */
                if (!(attack_flags & ATT_AUTOMATIC_DAMAGE)) {
                                      /* 131:0x872D6..0x872DB  160:=  com1:=;
                                         JNE ->0x872FF at 131:0x872DB  160:=  com1:= */
                    damage_carry -= CMB_DefenseRoll(defense, to_block);
                                      /* 131:0x872DD..0x872EA  160:=  com1:=;
                                         lcall 03D0:0025 at 131:0x872E3  160:=  com1:= */
                    if (enchantments & UE_INVULNERABILITY)
                                      /* raw high-word mask 0x8000; 131:0x872EC..0x872FA  160:=  com1:=;
                                         JE ->0x872FF at 131:0x872FA  160:=  com1:= */
                        damage_carry -= INVULNERABILITY_DAMAGE_REDUCTION;
                                      /* 131:0x872FC  160:=  com1:= */
                }
            }
            if (damage_carry < 0)     /* JGE ->sum; 131:0x87315..0x87317  160:=  com1:= */
                damage_carry = 0;     /* 131:0x87319  160:=  com1:= */
        }

        total_damage += damage_carry + (int8_t)bu->hits * figures_killed;
                                      /* signed IMUL low word; 131:0x8731B..0x87334  160:=  com1:= */
        damage_carry = 0;             /* SI zeroed 131:0x87337  160:=  com1:= */
        figures_killed = 0;           /* 131:0x87339  160:=  com1:= */
        if (attack_flags & ATT_WARP_LIGHTNING)
                                      /* 131:0x8733E..0x87343  160:=  com1:=;
                                         JE ->0x87348 at 131:0x87343  160:=  com1:= */
            --attack_strength;        /* 131:0x87345  160:=  com1:= */
    }

    total_damage -= (int8_t)bu->front_figure_damage;
                                      /* reloads the record, not figure_damage;
                                         131:0x87356..0x8736D  160:=  com1:= */
    if (total_damage < 0)             /* JGE ->store; 131:0x87370..0x87374  160:=  com1:= */
        total_damage = 0;             /* 131:0x87376  160:=  com1:= */
    damage_types[DMG_REGULAR] = total_damage;
                                      /* output word write 131:0x8737B..0x87381  160:=  com1:= */
}                                     /* epilogue 131:0x87383..0x87388  160:=  com1:= */

void __far BU_ApplyDamage(int16_t battle_unit_idx,
                          int16_t damage_types[NUM_DAMAGE_TYPES])
{
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
    int16_t total = 0;                /* 131:0x87394  160:=  com1:= */
    int16_t i;
    for (i = 0; i < NUM_DAMAGE_TYPES; ++i)
                                      /* 131:0x87399..0x873AF  160:=  com1:=;
                                         JL ->0x8739D at 131:0x873AF  160:=  com1:= */
        total += damage_types[i];     /* 131:0x8739D..0x873A8  160:=  com1:= */

    if (total <= 0)                   /* JG ->status test; 131:0x873B1..0x873B5  160:=  com1:= */
        return;                       /* JMP ->0x876BA at 131:0x873B7  160:=  com1:= */
    if ((int8_t)bu->status != BUS_ACTIVE)
                                      /* JE ->bucket loop; 131:0x873BA..0x873CC  160:=  com1:= */
        return;                       /* JMP ->0x876BA at 131:0x873CE  160:=  com1:= */

    for (i = 0; i < NUM_DAMAGE_TYPES; ++i) {
                                      /* 131:0x873D1..0x87447  160:=  com1:=;
                                         JL ->0x873D5 at 131:0x87447  160:=  com1:= */
        if ((uint8_t)bu->damage[i] + damage_types[i] > BU_DAMAGE_CEILING)
                                      /* word compare to raw 0x00C8; 131:0x873D5..0x873F8  160:=  com1:=;
                                         JLE ->0x87410 at 131:0x873F8  160:=  com1:= */
            bu->damage[i] = BU_DAMAGE_CEILING;
                                      /* byte state write, 26 C6 47 36 C8 at 131:0x87409  160:=  com1:=;
                                         131:0x873FA..0x87409  160:=  com1:= */
        else
            bu->damage[i] += (uint8_t)damage_types[i];
                                      /* byte state write at 131:0x8743F  160:=  com1:=;
                                         131:0x87410..0x8743F  160:=  com1:= */
    }

    total += (int8_t)bu->front_figure_damage;
                                      /* 131:0x87449..0x8745B  160:=  com1:= */
    if (total > 0) {                  /* JG ->division; 131:0x8745E..0x87462  160:=  com1:=; false jump
                                         ->0x87504 at 131:0x87464  160:=  com1:= */
        int16_t figures_lost = total / (int8_t)bu->hits;
                                      /* full CWD / IDIV idiom, IDIV at 131:0x8747E  160:=  com1:=;
                                         131:0x87467..0x87481  160:=  com1:= */
        if ((int8_t)bu->Cur_Figures < figures_lost)
                                      /* signed JGE ->subtraction; 131:0x87484..0x87499  160:=  com1:= */
            figures_lost = (int8_t)bu->Cur_Figures;
                                      /* 131:0x8749B..0x874AD  160:=  com1:= */
        bu->Cur_Figures -= (int8_t)figures_lost;
                                      /* byte state write at 131:0x874D3  160:=  com1:=;
                                         131:0x874B0..0x874D3  160:=  com1:= */
        bu->front_figure_damage = (int8_t)(total % (int8_t)bu->hits);
                                      /* second CWD / IDIV; byte state write 131:0x87500  160:=  com1:=;
                                         131:0x874D7..0x87500  160:=  com1:= */
    }

    if ((int8_t)bu->Cur_Figures > 0)  /* JLE ->death block; 131:0x87504..0x87516  160:=  com1:= */
        return;                       /* JMP ->0x876BA at 131:0x87518  160:=  com1:= */

#if BUILD == CP160 || BUILD == COM1
    /* Eight NOP bytes at 160:0x8751B..0x87522 and com1:0x8751B..0x87522, where
     * 1.31 reloads the pointer. The pre-write uses the battle-unit pointer still
     * valid in ES:BX. */
    bu->status = BUS_DEAD;            /* 26 C6 47 34 04; 160:0x87523  com1:0x87523 */
#endif
    bu->Cur_Figures = 0;              /* byte state write; 131:0x8751B..0x87528
                                         160:0x87528  com1:0x87528 */
    _combat_winner = Eliminated_Opponent();
                                      /* PUSH CS / near call 0x88470 / DS:0xC972 store;
                                         131:0x8752E..0x87532, call at 0x8752F  160:=  com1:= */

#if BUILD == MOM131 || BUILD == CP160
    if (Battle_Unit_Is_Summoned_Creature(battle_unit_idx) != ST_FALSE)
                                      /* PUSH SI / lcall 03E0:005C / POP CX;
                                         131:0x87535..0x8753B, call at 0x87536  160:=;
                                         OR AX,AX / JE ->0x87560; 131:0x8753C..0x8753E  160:= */
        _UNITS[bu->unit_idx].wp = UNIT_WP_GONE;
                                      /* persistent state write, 26 C6 47 02 09 at
                                         131:0x8755B; 131:0x87540..0x8755B  160:= */
#else
    (void)Battle_Unit_Is_Summoned_Creature(battle_unit_idx);
                                      /* PUSH SI / lcall 03E0:005C / POP CX; the AX result
                                         has no reader; com1:0x87535..0x8753B, call at 0x87536 */
    Calc_Battlefield_Bonuses(g_C520);
                                      /* FF 36 20 C5 pushes DS:0xC520 / 9A 4D 00 D0 03;
                                         com1:0x8753C..0x87545, call at 0x87540 */
    /* Twenty-six NOP bytes at com1:0x87546..0x8755F. */
#endif

    if ((uint8_t)bu->damage[DMG_IRREVERSIBLE] >= (uint8_t)bu->damage[DMG_UNDEATH]
                                      /* unsigned; 131:0x87560..0x87584  160:=  com1:=;
                                         JB ->0x875C1 at 131:0x87584  160:=  com1:= */
        && (uint8_t)bu->damage[DMG_IRREVERSIBLE] >= (uint8_t)bu->damage[DMG_REGULAR]) {
                                      /* unsigned; 131:0x87586..0x875AA  160:=  com1:=;
                                         JB ->0x875C1 at 131:0x875AA  160:=  com1:= */
        bu->status = BUS_GONE;        /* state write 131:0x875AC..0x875B9  160:=  com1:= */
    } else if ((uint8_t)bu->damage[DMG_UNDEATH] > (uint8_t)bu->damage[DMG_IRREVERSIBLE]
                                      /* unsigned; 131:0x875C1..0x875E5  160:=  com1:=;
                                         JBE ->0x87657 at 131:0x875E5  160:=  com1:= */
               && (uint8_t)bu->damage[DMG_UNDEATH] >= (uint8_t)bu->damage[DMG_REGULAR]) {
                                      /* unsigned; 131:0x875E7..0x8760B  160:=  com1:=;
                                         JB ->0x87657 at 131:0x8760B  160:=  com1:= */
        if (_UNITS[bu->unit_idx].wp == UNIT_WP_GONE)
                                      /* JNE ->drained; 131:0x8760D..0x8762D  160:=  com1:= */
            bu->status = BUS_GONE;    /* state write 131:0x8762F..0x8763C  160:=  com1:= */
        else
            bu->status = BUS_DRAINED; /* state write 131:0x87643..0x87650  160:=  com1:= */
    } else if ((uint8_t)bu->damage[DMG_REGULAR] > (uint8_t)bu->damage[DMG_IRREVERSIBLE]
                                      /* unsigned; 131:0x87657..0x8767B  160:=  com1:=;
                                         JBE ->0x876B5 at 131:0x8767B  160:=  com1:= */
               && (uint8_t)bu->damage[DMG_REGULAR] > (uint8_t)bu->damage[DMG_UNDEATH]) {
                                      /* unsigned; 131:0x8767D..0x876A1  160:=  com1:=;
                                         JBE ->0x876B5 at 131:0x876A1  160:=  com1:= */
        bu->status = BUS_DEAD;        /* state write 131:0x876A3..0x876B0  160:=  com1:= */
    }

    Update_Sees_Illusions();         /* no argument, no result read;
                                         9A 3E 00 48 03; 131:0x876B5  160:=  com1:= */
}                                     /* epilogue 131:0x876BA..0x876BF  160:=  com1:= */

/* Exported target 0348:003E, reconstructed by R6.5a. */
void __far Update_Sees_Illusions(void)
{
    int16_t battle_unit_idx;

    _attacker_sees_illusions = ST_FALSE;
                                      /* 131:0x7BDA3  160:=  com1:= */
    _defender_sees_illusions = ST_FALSE;
                                      /* 131:0x7BDA9  160:=  com1:= */

    battle_unit_idx = 0;              /* 131:0x7BDAF  160:=  com1:= */
    while (battle_unit_idx < _combat_total_unit_count) {
                                      /* initial JMP ->0x7BE30 at 131:0x7BDB1  160:=  com1:=;
                                         JGE ->0x7BE39 (epilogue) at 131:0x7BE34  160:=  com1:= */
        struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
                                      /* signed index * raw record size 0x006E;
                                         131:0x7BDB3  160:=  com1:= */

        if ((int8_t)bu->status == BUS_ACTIVE) {
                                      /* JNE ->0x7BE2F (loop increment) at
                                         131:0x7BDC0  160:=  com1:= */
            if ((int8_t)bu->controller_idx == _combat_attacker_player) {
                                      /* JNE ->0x7BDFC (defender test) at
                                         131:0x7BDD4  160:=  com1:= */
                if (bu->Attribs_1 & USA_IMMUNITY_ILLUSION) {
                                      /* JE ->0x7BDFA (JMP to increment) at
                                         131:0x7BDEC  160:=  com1:= */
                    _attacker_sees_illusions = ST_TRUE;
                                      /* 131:0x7BDF4  160:=  com1:= */
                }
                                      /* JMP ->0x7BE2F (loop increment) at
                                         131:0x7BDFA  160:=  com1:= */
            } else if ((int8_t)bu->controller_idx == _combat_defender_player) {
                                      /* JNE ->0x7BE2F (loop increment) at
                                         131:0x7BE09  160:=  com1:= */
                if (bu->Attribs_1 & USA_IMMUNITY_ILLUSION) {
                                      /* JE ->0x7BE2F (loop increment) at
                                         131:0x7BE21  160:=  com1:= */
                    _defender_sees_illusions = ST_TRUE;
                                      /* 131:0x7BE29  160:=  com1:= */
                }
            }
        }

        ++battle_unit_idx;            /* 131:0x7BE2F  160:=  com1:= */
                                      /* signed JGE ->0x7BE39 (epilogue) at
                                         131:0x7BE30  160:=  com1:= */
                                      /* loop-back JMP ->0x7BDB3 at
                                         131:0x7BE36  160:=  com1:= */
    }
}                                     /* POP BP / RETF at 131:0x7BE39  160:=  com1:= */

/* Exported target 0370:002A, reconstructed by R6.5b. */
void __far Battle_Unit_Heal(int16_t battle_unit_idx, int16_t healing, int16_t temp_hits)
{
    int16_t damages[NUM_DAMAGE_TYPES];
    int16_t saved_movement;
    int16_t healable_damage;
    int16_t top_figure_damage;
    int16_t i;
    struct s_BATTLE_UNIT __far *bu = &_battle_units[battle_unit_idx];
                                      /* signed index * raw record size 0x006E;
                                         131:0x7FCC2  160:=  com1:= */

#if BUILD == CP160
    healable_damage = (uint8_t)bu->damage[DMG_UNDEATH]
                    + (uint8_t)bu->damage[DMG_REGULAR];
                                      /* zero-extended byte sum;
                                         131:—  160:0x7FCC5..0x7FCE0  com1:— */
    uint16_t irreversible_div_ax =
        ((uint8_t)bu->damage[DMG_IRREVERSIBLE] / (uint8_t)bu->hits)
        | (((uint16_t)((uint8_t)bu->damage[DMG_IRREVERSIBLE]
                     % (uint8_t)bu->hits)) << 8);
                                      /* DIV CL: quotient AL, remainder AH, packed word stored;
                                         131:—  160:0x7FCE0..0x7FCEF  com1:— */
#else
    healable_damage = (uint8_t)bu->damage[DMG_UNDEATH]
                    + (uint8_t)bu->damage[DMG_REGULAR];
                                      /* zero-extended byte sum;
                                         131:0x7FCC5..0x7FCF2  160:—  com1:= */
#endif

    top_figure_damage = 0;            /* 131:0x7FCF2  160:=  com1:= */
    if (temp_hits == TEMP_HITS_DISABLED) {
                                      /* JNE ->0x7FD0B, damage snapshot;
                                         131:0x7FCF7  160:=  com1:= */
        if (healing > healable_damage) {
                                      /* JLE ->0x7FD0B, damage snapshot;
                                         131:0x7FCFD  160:=  com1:= */
            healing = healable_damage;
                                      /* 131:0x7FD05  160:=  com1:= */
        }
    }

    damages[DMG_REGULAR] = (uint8_t)bu->damage[DMG_REGULAR];
                                      /* 131:0x7FD0B..0x7FD21  160:=  com1:= */
    damages[DMG_UNDEATH] = (uint8_t)bu->damage[DMG_UNDEATH];
                                      /* 131:0x7FD21..0x7FD37  160:=  com1:= */
    damages[DMG_IRREVERSIBLE] = (uint8_t)bu->damage[DMG_IRREVERSIBLE];
                                      /* 131:0x7FD37..0x7FD4D  160:=  com1:= */
    damages[DMG_REGULAR] -= healing; /* 131:0x7FD4D  160:=  com1:= */
    if (damages[DMG_REGULAR] < 0) {
                                      /* JGE ->0x7FD6F, write-back loop;
                                         131:0x7FD53  160:=  com1:= */
        damages[DMG_UNDEATH] += damages[DMG_REGULAR];
                                      /* 131:0x7FD59  160:=  com1:= */
        damages[DMG_REGULAR] = 0;     /* 131:0x7FD5F  160:=  com1:= */
        if (damages[DMG_UNDEATH] < 0) {
                                      /* JGE ->0x7FD6F, write-back loop;
                                         131:0x7FD64  160:=  com1:= */
            damages[DMG_UNDEATH] = 0;/* 131:0x7FD6A  160:=  com1:= */
        }
    }

    for (i = 0; i < NUM_DAMAGE_TYPES; ++i) {
                                      /* init 131:0x7FD6F  160:=  com1:=;
                                         test/JL ->0x7FD73 at 131:0x7FD94  160:=  com1:= */
        bu->damage[i] = (uint8_t)damages[i];
                                      /* low byte of each 16-bit local, assignment not addition;
                                         131:0x7FD73..0x7FD93  160:=  com1:= */
    }

    bu->front_figure_damage =
        (int8_t)((uint8_t)bu->front_figure_damage - (uint8_t)healing);
                                      /* byte SUB, byte store, then signed test;
                                         131:0x7FD99..0x7FDC0  160:=  com1:= */
    if ((int8_t)bu->front_figure_damage < 0) {
                                      /* JL ->0x7FDD7, negative handler;
                                         131:0x7FDC0,0x7FDD2  160:=  com1:= */
        top_figure_damage = (int8_t)bu->front_figure_damage;
                                      /* CBW sign extension;
                                         131:0x7FDD7..0x7FDEC  160:=  com1:= */
        bu->front_figure_damage = 0;  /* 131:0x7FDEC..0x7FDFE  160:=  com1:= */

        for (;;) {
                                      /* entry JMP ->0x7FE26 at 131:0x7FDFE  160:=  com1:=;
                                         loop JG ->0x7FE00 at 131:0x7FE50  160:=  com1:= */
            if (top_figure_damage >= 0)
                                      /* JGE ->0x7FE52, positive-remainder test;
                                         131:0x7FE26  160:=  com1:= */
                break;

#if BUILD == CP160
            if ((int8_t)((uint8_t)bu->Max_Figures
                        - (uint8_t)irreversible_div_ax)
                <= (int8_t)bu->Cur_Figures)
                                      /* byte SUB; signed JG ->0x7FE00 otherwise;
                                         131:—  160:0x7FE2C..0x7FE52  com1:— */
                break;
            /* 160:0x7FE40 EB 0A skips 0x7FE42..0x7FE4B patch residue and lands on
               the live compare at 0x7FE4C. 131:— 160:0x7FE40..0x7FE4C com1:— */
#else
            if ((int8_t)bu->Max_Figures <= (int8_t)bu->Cur_Figures)
                                      /* signed JG ->0x7FE00 otherwise;
                                         131:0x7FE2C..0x7FE52  160:—  com1:= */
                break;
#endif

            ++bu->Cur_Figures;        /* 131:0x7FE00..0x7FE11  160:=  com1:= */
            top_figure_damage += (int8_t)bu->hits;
                                      /* CBW and 16-bit add;
                                         131:0x7FE11..0x7FE26  160:=  com1:= */
        }

        if (top_figure_damage > 0) {
                                      /* JLE ->0x7FE6C, temp-hits gate;
                                         131:0x7FE52  160:=  com1:= */
#if BUILD == MOM131
            bu->front_figure_damage = (int8_t)(uint8_t)top_figure_damage;
                                      /* 131:0x7FE58..0x7FE6C  160:—  com1:— */
#else
            uint8_t saved_remainder = (uint8_t)top_figure_damage;
                                      /* MOV AL,[BP-2]; 131:—  160:0x7FE58  com1:0x7FE58 */
            *(uint8_t *)&top_figure_damage = 0;
                                      /* low-byte clear; 131:—  160:0x7FE5B  com1:0x7FE5B */
            /* Nine NOP bytes preserve layout at 131:— 160:0x7FE5F..0x7FE68 com1:0x7FE5F..0x7FE68. */
            bu->front_figure_damage = (int8_t)saved_remainder;
                                      /* delayed AL store; 131:—  160:0x7FE68  com1:0x7FE68 */
#endif
        }
    } else {
                                      /* JMP ->0x7FE6C, temp-hits gate;
                                         131:0x7FDD4  160:=  com1:= */
    }

    if (temp_hits == TEMP_HITS_DISABLED) {
                                      /* JNE ->0x7FE7D, abs call setup;
                                         131:0x7FE6C  160:=  com1:= */
        if (top_figure_damage < 0) {
                                      /* JGE ->0x7FE7D, abs call setup;
                                         131:0x7FE72  160:=  com1:= */
            top_figure_damage = 0;    /* 131:0x7FE78  160:=  com1:= */
        }
    }
    top_figure_damage = abs(top_figure_damage);
                                      /* lcall 0000:02C8 ->0x02CC8;
                                         131:0x7FE7D, call 0x7FE80..0x7FE89  160:=  com1:= */

#if BUILD == MOM131
    if ((int16_t)(int8_t)bu->Max_Figures <= top_figure_damage) {
                                      /* signed compare; JG ->0x7FEE2;
                                         131:0x7FE89,0x7FE9E..0x7FEA0  160:—  com1:— */
        int16_t extra_per_figure =
            top_figure_damage / (int16_t)(int8_t)bu->Max_Figures;
                                      /* CWD / signed IDIV BX;
                                         131:0x7FEA0..0x7FEC8  160:—  com1:— */
        bu->Extra_Hits = (uint8_t)(bu->Extra_Hits + extra_per_figure);
                                      /* byte wrap; 131:0x7FEC8..0x7FEE2  160:—  com1:— */
    }
#elif BUILD == CP160
    uint8_t effective_max =
        (uint8_t)((uint8_t)bu->Max_Figures - (uint8_t)irreversible_div_ax);
                                      /* 131:—  160:0x7FE89..0x7FE9D  com1:— */
    if ((int8_t)effective_max <= (int8_t)(uint8_t)top_figure_damage) {
                                      /* signed low-byte compare; JG ->0x7FEE2;
                                         131:—  160:0x7FE9D  com1:— */
        if (effective_max != 0) {
                                      /* JE ->0x7FEE2, zero-divisor exit;
                                         131:—  160:0x7FEA4  com1:— */
            uint8_t extra_per_figure =
                (uint16_t)top_figure_damage / effective_max;
                                      /* unsigned DIV DL, quotient AL;
                                         131:—  160:0x7FEA8..0x7FEAE  com1:— */
            bu->Extra_Hits = (uint8_t)(bu->Extra_Hits + extra_per_figure);
                                      /* byte ADD; 131:—  160:0x7FEAA  com1:— */

            uint16_t irreversible =
                (uint16_t)extra_per_figure * (uint8_t)irreversible_div_ax
                + (uint8_t)bu->damage[DMG_IRREVERSIBLE];
                                      /* unsigned byte MUL, zero-extended old byte, word add;
                                         131:—  160:0x7FEAE..0x7FEBB  com1:— */
            if ((int16_t)irreversible > CP160_IRREVERSIBLE_DAMAGE_CAP) {
                                      /* signed JLE ->0x7FEC2 store;
                                         131:—  160:0x7FEBB  com1:— */
                irreversible = (irreversible & WORD_HIGH_BYTE_MASK)
                               | CP160_IRREVERSIBLE_DAMAGE_CAP;
                                      /* MOV AL,0xC8 preserves AH;
                                         131:—  160:0x7FEC0  com1:— */
            }
            bu->damage[DMG_IRREVERSIBLE] = (uint8_t)irreversible;
                                      /* low-byte store; 131:—  160:0x7FEC2  com1:— */
        }
    }
    /* 160:0x7FEC6 EB 1A skips stale 0x7FEC8..0x7FEE1 code ending in the old
       Extra_Hits store at 0x7FEDE. 131:— 160:0x7FEC6..0x7FEE2 com1:— */
#else /* COM1 */
    if ((int16_t)(int8_t)bu->Max_Figures <= top_figure_damage) {
                                      /* signed threshold; JG ->0x7FEE2;
                                         131:—  160:—  com1:0x7FE89,0x7FE9E..0x7FEA0 */
        int16_t extra_per_figure =
            top_figure_damage / (int16_t)(uint8_t)bu->Max_Figures;
                                      /* zero-extended divisor, CWD / signed IDIV CX;
                                         131:—  160:—  com1:0x7FEA0..0x7FEBB */
        int16_t new_extra_hits = (int16_t)(int8_t)bu->Extra_Hits + extra_per_figure;
                                      /* signed old byte plus quotient;
                                         131:—  160:—  com1:0x7FEBB..0x7FEC2 */
        if (new_extra_hits >= COM1_EXTRA_HITS_CAP) {
                                      /* signed JL ->0x7FECA otherwise;
                                         131:—  160:—  com1:0x7FEC2 */
            new_extra_hits = COM1_EXTRA_HITS_CAP;
                                      /* 131:—  160:—  com1:0x7FEC7 */
        }
        bu->Extra_Hits = (uint8_t)new_extra_hits;
                                      /* 131:—  160:—  com1:0x7FECA */
    }
    /* Twenty NOP bytes at 131:— 160:— com1:0x7FECE..0x7FEE2. */
#endif

    saved_movement = (int8_t)bu->movement_points;
                                      /* 131:0x7FEE2..0x7FEF7  160:=  com1:= */
    BU_Construct(bu);                /* lcall 03A0:003E ->0x8EDFD;
                                         131:0x7FEF7, call 0x7FF09..0x7FF10  160:=  com1:= */
    BU_Apply_Battlefield_Effects(bu);/* lcall 03A0:0052 ->0x8FF09;
                                         131:0x7FF10, call 0x7FF22..0x7FF29  160:=  com1:= */
    bu->movement_points = (int8_t)saved_movement;
                                      /* 131:0x7FF29..0x7FF3D  160:=  com1:= */
}                                     /* POP DI/SI, frame teardown, RETF;
                                         131:0x7FF3D..0x7FF43  160:=  com1:= */

/* Exported target 03D0:004D, reconstructed by R6.5d. */
void __far Calc_Battlefield_Bonuses(int16_t combat_structure)
{
    int16_t side;
    int16_t unit_i;
    int16_t controller;
    int16_t leadership_candidate;

    /* 131:0x9A8B3  160:=  com1:= */
    if (battlefield->city_enchantments[CITY_ENCHANT_CLOUD_OF_SHADOW] > 0) {
        combat_enchantments[CE_DARKNESS_DEFENDER] = COMBAT_ENCHANTMENT_FROM_CITY;
                                      /* 131:0x9A8BF  160:=  com1:= */
    }

#if BUILD == MOM131 || BUILD == CP160
    if (battlefield->city_enchantments[CITY_ENCHANT_HEAVENLY_LIGHT] > 0) {
                                      /* 131:0x9A8C8  160:=  com1:— */
        combat_enchantments[CE_TRUE_LIGHT_DEFENDER] = COMBAT_ENCHANTMENT_FROM_CITY;
                                      /* 131:0x9A8D4  160:=  com1:— */
    }
#else
    goto com1_after_toblock_helper;   /* primary flow jumps over 0x9A8CA..0x9A8D2;
                                         131:—  160:—  com1:0x9A8C8 */
com1_after_toblock_helper:
    ;                                 /* ten NOP bytes through com1:0x9A8DC */
#endif

    for (side = 0; side < num_players; ++side) {
                                      /* init/test/increment
                                         131:0x9A8DD,0x9A930,0x9A931  160:=  com1:= */
        if (R6_5D_PLAYER_GLOBAL(side, PLAYER_GLOBAL_ETERNAL_NIGHT) > 0
                                      /* 131:0x9A8E1  160:=  com1:= */
            && combat_enchantments[CE_TRUE_LIGHT_DEFENDER]
               != COMBAT_ENCHANTMENT_FROM_CITY) {
                                      /* 131:0x9A8F1  160:=  com1:= */
            if (side == _combat_attacker_player) {
                                      /* 131:0x9A8FC  160:=  com1:= */
                combat_enchantments[CE_DARKNESS_ATTACKER] =
                    COMBAT_ENCHANTMENT_FROM_GLOBAL;
                                      /* 131:0x9A902  160:=  com1:= */
            } else if (side == _combat_defender_player) {
                                      /* 131:0x9A90D  160:=  com1:= */
                combat_enchantments[CE_DARKNESS_DEFENDER] =
                    COMBAT_ENCHANTMENT_FROM_GLOBAL;
                                      /* 131:0x9A913  160:=  com1:= */
            } else {
                combat_enchantments[CE_DARKNESS_DEFENDER] =
                    COMBAT_ENCHANTMENT_FROM_GLOBAL;
                                      /* 131:0x9A91E  160:=  com1:= */
                combat_enchantments[CE_DARKNESS_ATTACKER] =
                    COMBAT_ENCHANTMENT_FROM_GLOBAL;
                                      /* 131:0x9A927  160:=  com1:= */
            }
        }
    }

    for (side = 0; side < BATTLEFIELD_BONUS_SLOTS; ++side) {
                                      /* init/test/increment
                                         131:0x9A937,0x9A968,0x9A969  160:=  com1:= */
#if BUILD == COM1
        uint16_t byte_i;
        for (byte_i = 0; byte_i < COM1_SPFX_BLOCK_BYTES; ++byte_i)
            ((uint8_t *)DSEG_COM1_SPFX_MAXIMA)[byte_i] = 0;
                                      /* MOV CX,0x23; PUSH DS/POP ES; XOR AL,AL;
                                         MOV DI,0x3AAC; REP STOSB;
                                         131:—  160:—  com1:0x9A93B..0x9A945 */
#endif
        holy_bonus[side] = 0;
                                      /* 131:0x9A93B  160:=  com1:0x9A947 */
        battlefield_resist_prayer_max[side] = 0;
                                      /* 131:0x9A94A  160:=  com1:0x9A956 */
        battlefield_leadership_max[side] = 0;
                                      /* 131:0x9A959  160:=  com1:0x9A95F */
    }

#if BUILD == CP160 || BUILD == COM1
    *(uint16_t *)DSEG_PRAYER_SOURCE_FLAGS = 0;
                                      /* 131:—  160:0x9A96E  com1:0x9A96E */
#endif

    for (unit_i = 0; unit_i < _combat_total_unit_count; ++unit_i) {
                                      /* condition/back edge 131:0x9A96E,0x9ACCF,0x9ACD0
                                         160:0x9A975,0x9ACCF,0x9ACD0  com1:0x9A975,0x9ACCF,0x9ACD0 */
        struct s_BATTLE_UNIT __far *bu = &_battle_units[unit_i];
        leadership_candidate = 0;     /* 131:0x9A973  160:0x9A975  com1:= */

        if ((int8_t)bu->status != BUS_ACTIVE)
            continue;                 /* 131:0x9A978,0x9A98A..0x9A98C  160:=  com1:= */

#if BUILD == MOM131
        if (combat_structure == COMBAT_STRUCTURE_CITY
                                      /* 131:0x9A98F  160:—  com1:— */
            && (int8_t)bu->controller_idx == _combat_defender_player) {
                                      /* 131:0x9A995,0x9A9AB  160:—  com1:— */
            bu->defense = (int8_t)(bu->defense + 3);
                                      /* byte add/store 131:0x9A9AD..0x9A9CF */
        }
#else
        if (combat_structure == COMBAT_STRUCTURE_CITY
                                      /* 131:—  160:0x9A98F  com1:0x9A98F */
            && (battlefield->walled != 0 || battlefield->wall_of_fire != 0)
                                      /* 131:—  160:0x9A995,0x9A9AC  com1:0x9A995,0x9A9AC */
            && (int8_t)bu->controller_idx == _combat_defender_player) {
                                      /* 131:—  160:0x9A9AE,0x9A9C4  com1:0x9A9AE,0x9A9C4 */
            bu->defense = (int8_t)(bu->defense + 2);
                                      /* 131:—  160:0x9A9C6  com1:0x9A9C6 */
        }
#endif

        controller = (int8_t)bu->controller_idx;
                                      /* 131:0x9A9D3  160:=  com1:0x9A9CB */

        if ((bu->Attribs_2 & BU_ATTRIBS2_HOLY_BONUS) != 0
                                      /* 131:0x9A9E7,0x9A9F9  160:=  com1:0x9A9F8,0x9AA0A */
            && (int16_t)(int8_t)bu->Spec_Att_Attrib
               > holy_bonus[controller]) { /* 131:0x9AA1A  160:=  com1:0x9AA1E */
            holy_bonus[controller] =
                (int8_t)bu->Spec_Att_Attrib;
                                      /* 131:0x9AA1C  160:=  com1:0x9AA20 */
        }

        if ((bu->Attribs_2 & BU_ATTRIBS2_RESIST_ALL) != 0
                                      /* 131:0x9AA3B,0x9AA4D  160:=  com1:0x9AA3F,0x9AA51 */
            && (int16_t)(int8_t)bu->Spec_Att_Attrib
               > battlefield_resist_prayer_max[controller]) { /* 131:0x9AA6E  160:=  com1:0x9AA72 */
            battlefield_resist_prayer_max[controller] =
                (int8_t)bu->Spec_Att_Attrib;
                                      /* 131:0x9AA70  160:=  com1:0x9AA74 */
#if BUILD == CP160 || BUILD == COM1
            prayer_source_flags[controller == _combat_defender_player
                ? PRAYER_SOURCE_DEFENDER_SLOT : PRAYER_SOURCE_OTHER_SLOT] = 1;
                                      /* 131:—  160:0x9AA73  com1:0x9AA77 */
#endif
        }

#if BUILD == CP160 || BUILD == COM1
        if (0) {
            int16_t unreachable_ax;
            battlefield_resist_prayer_max[controller] = unreachable_ax;
                                      /* retained alternate store skipped by 0x9AA80/0x9AA84;
                                         131:—  160:0x9AA82..0x9AA8C  com1:0x9AA86..0x9AA90 */
        }
#endif

        struct s_UNIT __far *unit = &_UNITS[bu->unit_idx];
                                      /* 131:0x9AA8F  160:=  com1:0x9AA93 */
        if ((int8_t)unit->Hero_Slot < 0)
            continue;                 /* 131:0x9AAAF..0x9AAB1  160:=
                                         com1:0x9AA95..0x9AA9C */

#if BUILD == COM1
        int16_t level_plus_one = (int16_t)(int8_t)unit->Level + 1;
        struct s_HERO __far *hero =
            &_HEROES2[(int8_t)unit->owner_idx]->heroes[(uint8_t)unit->type];
                                      /* signed owner saved at com1:0x9A9ED; level/type/table
                                         setup at com1:0x9AAB9..0x9AAD8 */
#elif BUILD == CP160
        struct s_HERO __far *hero = &_HEROES2[(uint8_t)unit->owner_idx]->heroes[(uint8_t)unit->type];
                                      /* owner, not controller; type 131:—  160:0x9AAB4..0x9AAD8  com1:—; MOV BL,[ES:BX+3]; XOR BH,BH 160:0x9AAE1..0x9AAEE */
#else
        struct s_HERO __far *hero =
            &_HEROES2[controller]->heroes[(uint8_t)unit->type];
                                      /* 131:0x9AAB4  160:—  com1:— */
#endif

#if BUILD == MOM131
        int16_t level_plus_one = (int16_t)(int8_t)unit->Level + 1;

        if ((hero->abilities & HSA_PRAYERMASTER) != 0) {
                                      /* 131:0x9AAF6  160:—  com1:— */
            int16_t v = level_plus_one; /* 131:0x9AAF8  160:—  com1:— */
            if (v > battlefield_resist_prayer_max[controller])
                                      /* 131:0x9AB1C  160:—  com1:— */
                battlefield_resist_prayer_max[controller] = v;
                                      /* 131:0x9AB2E  160:—  com1:— */
        }
        if ((hero->abilities & HSA_PRAYERMASTER2) != 0) {
                                      /* 131:0x9AB70  160:—  com1:— */
            int16_t v = (int16_t)(level_plus_one * 3) / 2;
                                      /* CWD/SUB/SAR signed correction;
                                         131:0x9AB82..0x9ABAD  160:—  com1:— */
            if (v > battlefield_resist_prayer_max[controller])
                                      /* 131:0x9ABB0  160:—  com1:— */
                battlefield_resist_prayer_max[controller] = v;
                                      /* 131:0x9ABC2  160:—  com1:— */
        }
        if ((hero->abilities & HSA_LEADERSHIP) != 0)
                                      /* 131:0x9AC04  160:—  com1:— */
            leadership_candidate = level_plus_one / 3;
                                      /* signed CWD/IDIV 131:0x9AC16  160:—  com1:— */
        if ((hero->abilities & HSA_LEADERSHIP2) != 0)
                                      /* 131:0x9AC72  160:—  com1:— */
            leadership_candidate = level_plus_one / 2;
                                      /* signed correction 131:0x9AC84  160:—  com1:— */

#elif BUILD == CP160
        uint16_t level_plus_one = (uint16_t)(uint8_t)unit->Level + 1;
                                      /* MOV CL,[+0x0C]; XOR CH,CH; INC CX;
                                         131:—  160:0x9AADA  com1:— */
        uint16_t prayer_bits = (hero->abilities >> 16)
                             & HSA_PRAYERMASTER_MASK_HI;
                                      /* raw mask 0x0300; 131:—  160:0x9AAF0  com1:— */
        if (prayer_bits != 0) {
            int16_t v = level_plus_one; /* 131:—  160:0x9AAFB  com1:— */
            if (prayer_bits != (HSA_PRAYERMASTER >> 16))
                                      /* XCHG AL,AH; DEC AX; JE;
                                         131:—  160:0x9AAFD  com1:— */
                v = (int16_t)(v + ((uint16_t)v >> 1));
                                      /* 131:—  160:0x9AB02  com1:— */
            if (v > battlefield_resist_prayer_max[controller]) { /* 131:0x9AA6E  160:=  com1:0x9AA72 */
                                      /* 131:—  160:0x9AB06  com1:— */
                battlefield_resist_prayer_max[controller] = v;
                                      /* 131:—  160:0x9AB4D  com1:— */
                prayer_source_flags[controller == _combat_defender_player
                    ? PRAYER_SOURCE_DEFENDER_SLOT : PRAYER_SOURCE_OTHER_SLOT] = 1;
                                      /* 131:—  160:0x9AB50  com1:— */
            }
        }

        uint16_t leadership_bits = hero->abilities & HSA_LEADERSHIP_MASK_LO;
                                      /* raw mask 0x0003; 131:—  160:0x9AB1C  com1:— */
        if (leadership_bits == 0)
            continue;                 /* 131:—  160:0x9AB25  com1:— */
        if (leadership_bits == HSA_LEADERSHIP)
            leadership_candidate = (int16_t)level_plus_one / 3;
                                      /* 131:—  160:0x9AB29..0x9AB34  com1:— */
        else
            leadership_candidate = (uint16_t)level_plus_one >> 1;
                                      /* logical SHR; 131:—  160:0x9AB36  com1:— */
        if (leadership_candidate > battlefield_leadership_max[controller])
                                      /* 131:—  160:0x9AB38  com1:— */
            battlefield_leadership_max[controller] = leadership_candidate;
                                      /* 131:—  160:0x9AB47  com1:— */
        continue;                     /* 131:—  160:0x9AB4A  com1:— */

#else /* COM1 */
        if ((hero->abilities & HSA_PRAYERMASTER) != 0) {
                                      /* 131:—  160:—  com1:0x9AADC */
            int16_t v = (int16_t)(((uint16_t)level_plus_one & 0xFF00)
                        | ((uint8_t)level_plus_one >> 1));
                                      /* INC AX then SHR AL only; 131:—  160:—
                                         com1:0x9AAE7..0x9AAED */
            if (v > battlefield_resist_prayer_max[controller]) { /* 131:0x9AA6E  160:=  com1:0x9AA72 */
                                      /* 131:—  160:—  com1:0x9AAF0 */
                battlefield_resist_prayer_max[controller] = v;
                                      /* 131:—  160:—  com1:0x9AB02 */
                prayer_source_flags[controller == _combat_defender_player
                    ? PRAYER_SOURCE_DEFENDER_SLOT : PRAYER_SOURCE_OTHER_SLOT] = 1;
                                      /* 131:—  160:—  com1:0x9AB05 */
            }
        }

        if (((uint8_t __far *)hero)[3] & COM1_HERO_BYTE_03_UNKNOWN_40) {
                                      /* 131:—  160:—  com1:0x9AB14 */
            int8_t v = (int8_t)(level_plus_one / 3);
                                      /* signed byte IDIV DL; 131:—  160:—  com1:0x9AB1B */
            if (v > com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_1][controller])
                                      /* 131:—  160:—  com1:0x9AB22 */
                com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_1][controller] = v;
                                      /* 131:—  160:—  com1:0x9AB28 */
        }
        if (((uint8_t __far *)hero)[4] & COM1_HERO_BYTE_04_UNKNOWN_02) {
                                      /* 131:—  160:—  com1:0x9AB2C */
            int8_t v = (int8_t)(level_plus_one / 2);
                                      /* signed byte IDIV DL; 131:—  160:—  com1:0x9AB33 */
            if (v > com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_2][controller])
                                      /* 131:—  160:—  com1:0x9AB3A */
                com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_2][controller] = v;
                                      /* 131:—  160:—  com1:0x9AB40 */
        }
        if (((uint8_t __far *)hero)[4] & COM1_HERO_BYTE_04_UNKNOWN_10) {
                                      /* 131:—  160:—  com1:0x9AB44 */
            int16_t product = (int16_t)(int8_t)(uint8_t)level_plus_one * 3;
            int8_t v = (int8_t)(product / 4);
                                      /* signed byte IMUL then IDIV; 131:—  160:—
                                         com1:0x9AB4B..0x9AB54 */
            if (v > com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_2][controller])
                                      /* 131:—  160:—  com1:0x9AB56 */
                com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_2][controller] = v;
                                      /* 131:—  160:—  com1:0x9AB5C */
        }
        if (((uint8_t __far *)hero)[0x0B] & COM1_HERO_BYTE_0B_UNKNOWN_08) {
                                      /* 131:—  160:—  com1:0x9AB60 */
            if (2 > com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_0][controller])
                                      /* 131:—  160:—  com1:0x9AB67 */
                com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_0][controller] = 2;
                                      /* 131:—  160:—  com1:0x9AB70 */
        }
        if (((uint8_t __far *)hero)[0x0B] & COM1_HERO_BYTE_0B_UNKNOWN_10) {
                                      /* 131:—  160:—  com1:0x9AB74 */
            int8_t v = (int8_t)(level_plus_one / 3);
                                      /* 131:—  160:—  com1:0x9AB7B */
            if (v > com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_3][controller])
                                      /* 131:—  160:—  com1:0x9AB82 */
                com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_3][controller] = v;
                                      /* 131:—  160:—  com1:0x9AB88 */
        }
        if (((uint8_t __far *)hero)[0x0B] & COM1_HERO_BYTE_0B_UNKNOWN_20) {
                                      /* 131:—  160:—  com1:0x9AB8C */
            int8_t v = (int8_t)(level_plus_one / 2);
                                      /* 131:—  160:—  com1:0x9AB93 */
            if (v > com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_3][controller])
                                      /* 131:—  160:—  com1:0x9AB9A */
                com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_3][controller] = v;
                                      /* 131:—  160:—  com1:0x9ABA0 */
        }
        if (((uint8_t __far *)hero)[0x0B] & COM1_HERO_BYTE_0B_UNKNOWN_40) {
                                      /* 131:—  160:—  com1:0x9ABA4 */
            int8_t v = (int8_t)(level_plus_one / 2);
                                      /* 131:—  160:—  com1:0x9ABAB */
            if (v > com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_4][controller])
                                      /* 131:—  160:—  com1:0x9ABB2 */
                com1_spfx_max[COM1_SPFX_GROUP_UNKNOWN_4][controller] = v;
                                      /* 131:—  160:—  com1:0x9ABB8 */
        }

        if ((hero->abilities & HSA_PRAYERMASTER2) != 0) {
                                      /* 131:—  160:—  com1:0x9ABC4 */
            uint8_t half = (uint8_t)level_plus_one >> 1;
            int16_t v = (int16_t)(((uint16_t)level_plus_one & 0xFF00)
                        | (uint8_t)(half + (half >> 1)));
                                      /* AL-only shifts/add preserve AH; 131:—  160:—
                                         com1:0x9ABD3..0x9ABDC */
            if (v > battlefield_resist_prayer_max[controller]) { /* 131:0x9AA6E  160:=  com1:0x9AA72 */
                                      /* 131:—  160:—  com1:0x9ABE3 */
                battlefield_resist_prayer_max[controller] = v;
                                      /* 131:—  160:—  com1:0x9ABF5 */
                prayer_source_flags[controller == _combat_defender_player
                    ? PRAYER_SOURCE_DEFENDER_SLOT : PRAYER_SOURCE_OTHER_SLOT] = 1;
                                      /* 131:—  160:—  com1:0x9ABF8 */
            }
        }
        if ((hero->abilities & HSA_LEADERSHIP) != 0)
                                      /* 131:—  160:—  com1:0x9AC05 */
            leadership_candidate = level_plus_one / 3;
                                      /* signed CWD/IDIV; 131:—  160:—  com1:0x9AC0C */
        goto com1_after_spfx_mana_helper;
                                      /* primary jumps over helper at 0x9AC1B..0x9AC8E;
                                         131:—  160:—  com1:0x9AC18 */
com1_after_spfx_mana_helper:
        if ((hero->abilities & HSA_LEADERSHIP2) != 0)
                                      /* 131:—  160:—  com1:0x9AC9B */
            leadership_candidate = level_plus_one / 2;
                                      /* signed correction; 131:—  160:—  com1:0x9ACA2 */
#endif

#if BUILD != CP160
        if (leadership_candidate > battlefield_leadership_max[controller])
                                      /* 131:0x9ACAD  160:—  com1:= */
            battlefield_leadership_max[controller] = leadership_candidate;
                                      /* 131:0x9ACBF  160:—  com1:= */
#endif
    }

    for (side = 0;
#if BUILD == MOM131
         side < num_players;
#else
         side < BATTLEFIELD_BONUS_SLOTS;
#endif
         ++side) {                    /* init/test/increment
                                         131:0x9ACD9,0x9ACF7,0x9ACF8  160:=  com1:= */
        battlefield_resist_prayer_max[side] += holy_bonus[side];
                                      /* 131:0x9ACDD..0x9ACF4  160:=  com1:= */
    }

#if BUILD == COM1
    goto com1_relocated_battle_unit_tail;
                                      /* near JMP outside the extent; 131:—  160:—
                                         com1:0x9ACFE */
#else
    return;                           /* far epilogue/RETF
                                         131:0x9ACFE..0x9AD03  160:=  com1:— */
#endif
}

#if BUILD == CP160
/* No live edge enters 0x9AB5F..0x9ACCF. Entry AX has no predecessor; the retained
 * body is the superseded MoM hero tail and is represented to preserve semantic bytes. */
static void r6_5d_cp_unreachable_hero_tail(int16_t unit_i,
                                           int16_t controller,
                                           uint16_t entry_ax)
{
    struct s_UNIT __far *unit = &_UNITS[_battle_units[unit_i].unit_idx];
    uint16_t hero_byte_offset = (uint16_t)(entry_ax * 0x000C);
                                      /* 131:—  160:0x9AB5F  com1:— */
    struct s_HERO __far *hero = (struct s_HERO __far *)
        ((uint8_t __far *)_HEROES2[controller] + hero_byte_offset);
                                      /* 131:—  160:0x9AB64  com1:— */
    int16_t level_plus_one = (int16_t)(int8_t)unit->Level + 1;
    int16_t leadership_candidate;

    if ((hero->abilities & HSA_PRAYERMASTER2) != 0) {
                                      /* 131:—  160:0x9AB70  com1:— */
        int16_t v = (int16_t)(level_plus_one * 3) / 2;
                                      /* 131:—  160:0x9AB82  com1:— */
        if (v > battlefield_resist_prayer_max[controller])
                                      /* 131:—  160:0x9ABB0  com1:— */
            battlefield_resist_prayer_max[controller] = v;
                                      /* 131:—  160:0x9ABC2  com1:— */
    }
    if ((hero->abilities & HSA_LEADERSHIP) != 0)
                                      /* 131:—  160:0x9AC04  com1:— */
        leadership_candidate = level_plus_one / 3;
                                      /* 131:—  160:0x9AC16  com1:— */
    if ((hero->abilities & HSA_LEADERSHIP2) != 0)
                                      /* 131:—  160:0x9AC72  com1:— */
        leadership_candidate = level_plus_one / 2;
                                      /* 131:—  160:0x9AC84  com1:— */
    if (leadership_candidate > battlefield_leadership_max[controller])
                                      /* 131:—  160:0x9ACAD  com1:— */
        battlefield_leadership_max[controller] = leadership_candidate;
                                      /* 131:—  160:0x9ACBF  com1:— */
}
#endif

int16_t __far Check_Attack_Ranged(int16_t attacker_battle_unit_idx,
                                  int16_t defender_battle_unit_idx)
{
    uint32_t defender_enchantments =
          _battle_units[defender_battle_unit_idx].enchantments
        | _battle_units[defender_battle_unit_idx].item_enchantments
        | _UNITS[_battle_units[defender_battle_unit_idx].unit_idx].enchantments;
                                      /* 131:0x876CE..0x87726  160:=  com1:= */
    uint32_t attacker_enchantments =
          _battle_units[attacker_battle_unit_idx].enchantments
        | _battle_units[attacker_battle_unit_idx].item_enchantments
        | _UNITS[_battle_units[attacker_battle_unit_idx].unit_idx].enchantments;
                                      /* 131:0x87729..0x87781  160:=  com1:= */
    int16_t result = CHECK_RANGED_VISIBLE;
                                      /* 131:0x87784  160:=  com1:= */

    if ((attacker_enchantments & UE_TRUE_SIGHT)
                                      /* high-word mask 0x0040; 131:0x87789..0x87797  160:=  com1:=;
                                         JNE ->0x877AE at 131:0x87797  160:=  com1:= */
        || (_battle_units[attacker_battle_unit_idx].Attribs_1 & USA_IMMUNITY_ILLUSION)) {
                                      /* raw 0x0008; 131:0x87799..0x877AC  160:=  com1:=;
                                         JE ->0x877B5 at 131:0x877AC  160:=  com1:= */
        result = CHECK_RANGED_VISIBLE;
                                      /* 131:0x877AE  160:=  com1:= */
    } else if ((defender_enchantments & UE_INVISIBILITY)
                                      /* low-word mask 0x8000; 131:0x877B5..0x877C4  160:=  com1:=;
                                         JNE ->0x877DB at 131:0x877C4  160:=  com1:= */
               || (_battle_units[defender_battle_unit_idx].Abilities & UA_INVISIBILITY)) {
                                      /* raw 0x0040; 131:0x877C6..0x877D9  160:=  com1:=;
                                         JE ->0x877E0 at 131:0x877D9  160:=  com1:= */
        result = CHECK_RANGED_INVISIBLE;
                                      /* 131:0x877DB  160:=  com1:= */
    }

    if (battlefield->wall_of_darkness == ST_TRUE
                                      /* field +0x157A; 131:0x877E0..0x877EA  160:=  com1:=;
                                         JNE ->return at 131:0x877EA  160:=  com1:= */
#if BUILD == MOM131
        && !(attacker_enchantments & UE_TRUE_SIGHT)
                                      /* high-word mask 0x0040; 131:0x877EC..0x877FA;
                                         JNE ->0x87818 at 131:0x877FA */
#else
        && !(_battle_units[attacker_battle_unit_idx].Attribs_1 & USA_IMMUNITY_ILLUSION)
                                      /* byte TEST raw 0x08; 160:0x877EC..0x877FC
                                         com1:0x877EC..0x877FC; 75 1C ->0x8781A at
                                         160:0x877FC  com1:0x877FC */
#endif
        && Battle_Unit_In_City_Wall_Box(defender_battle_unit_idx) == ST_TRUE
                                      /* PUSH DI / 9A 52 00 E0 03 / POP CX / CMP AX,1 / JNE;
                                         131:0x877FC..0x87806, call at 0x877FD
                                         160:0x877FE..0x87808, call at 0x877FF
                                         com1:0x877FE..0x87808, call at 0x877FF */
        && Battle_Unit_In_City_Wall_Box(attacker_battle_unit_idx) == ST_FALSE) {
                                      /* PUSH SI / 9A 52 00 E0 03 / POP CX / OR AX,AX / JNE;
                                         131:0x87808..0x87811, call at 0x87809
                                         160:0x8780A..0x87813, call at 0x8780B
                                         com1:0x8780A..0x87813, call at 0x8780B */
        result = CHECK_RANGED_DARKNESS;
                                      /* 131:0x87813  160:0x87815  com1:0x87815 */
    }
    return result;                    /* 131:0x87818..0x8781D  160:0x8781A..0x8781D
                                         com1:0x8781A..0x8781D */
}                                     /* epilogue 131:0x8781D..0x87822  160:=  com1:= */

int16_t __far Eliminated_Opponent(void)
{
    int16_t attacker_side = 0;        /* SI zeroed 131:0x88475  160:=  com1:= */
    int16_t defender_side = 0;        /* DI zeroed 131:0x88477  160:=  com1:= */
    int16_t i;

    for (i = 0; i < _combat_total_unit_count; ++i) {
                                      /* CX; init 131:0x88479  160:=  com1:=, increment/test
                                         131:0x884F3..0x884F8  160:=  com1:=; JL ->0x8847D at
                                         131:0x884F8  160:=  com1:= */
        struct s_BATTLE_UNIT __far *bu = &_battle_units[i];
        if ((int8_t)bu->status != BUS_ACTIVE)
                                      /* 131:0x8847D..0x8848F  160:=  com1:= */
            continue;                 /* JNE ->0x884F3 at 131:0x8848F  160:=  com1:= */
        if ((int8_t)bu->controller_idx == _combat_attacker_player) {
                                      /* compare DS:0xC586; 131:0x88491..0x884A7  160:=  com1:=;
                                         JNE ->0x884C3 at 131:0x884A7  160:=  com1:= */
            if ((uint8_t)bu->Confusion_State == CONFUSION_SWITCHED_SIDES)
                                      /* 131:0x884A9..0x884BB  160:=  com1:=;
                                         JNE ->0x884C0 at 131:0x884BB  160:=  com1:= */
                ++defender_side;      /* 131:0x884BD  160:=  com1:= */
            else
                ++attacker_side;      /* 131:0x884C0  160:=  com1:= */
        } else if ((int8_t)bu->controller_idx == _combat_defender_player) {
                                      /* compare DS:0xC584; 131:0x884C3..0x884D9  160:=  com1:=;
                                         JNE ->0x884F3 at 131:0x884D9  160:=  com1:= */
            if ((uint8_t)bu->Confusion_State == CONFUSION_SWITCHED_SIDES)
                                      /* 131:0x884DB..0x884ED  160:=  com1:=;
                                         JNE ->0x884F2 at 131:0x884ED  160:=  com1:= */
                ++attacker_side;      /* 131:0x884EF  160:=  com1:= */
            else
                ++defender_side;      /* 131:0x884F2  160:=  com1:= */
        }
    }

    if (attacker_side == 0)           /* JNE ->defender-count test; 131:0x884FA..0x884FC  160:=  com1:= */
        return _combat_defender_player; /* DS:0xC584 load; 131:0x884FC..0x884FE  160:=  com1:= */
    if (defender_side == 0)           /* JNE ->undefined; 131:0x88503..0x88505  160:=  com1:= */
        return _combat_attacker_player; /* DS:0xC586 load; 131:0x88505..0x88507  160:=  com1:= */
    return ST_UNDEFINED;              /* raw 0xFFFF; 131:0x8850C  160:=  com1:= */
}                                     /* shared return funnel 131:0x88501, 0x8850A..0x88514  160:=  com1:= */

int16_t __far Combat_Grid_Cell_Has_City_Wall(int16_t cgx, int16_t cgy)
{
    int16_t result = ST_FALSE;        /* DI zeroed 131:0x9F051  160:=  com1:= */
    if (battlefield->walled == ST_TRUE
                                      /* +0x1556; 131:0x9F053..0x9F05D  160:=  com1:=;
                                         JNE ->0x9F0AA at 131:0x9F05D  160:=  com1:= */
        && cgx >= CITY_WALL_BOX_CGX_FIRST
                                      /* signed; 131:0x9F05F..0x9F062  160:=  com1:=;
                                         JL ->0x9F0AA at 131:0x9F062  160:=  com1:= */
        && cgx <= CITY_WALL_BOX_CGX_LAST
                                      /* signed; 131:0x9F064..0x9F067  160:=  com1:=;
                                         JG ->0x9F0AA at 131:0x9F067  160:=  com1:= */
        && cgy >= CITY_WALL_BOX_CGY_FIRST
                                      /* signed; 131:0x9F069..0x9F06C  160:=  com1:=;
                                         JL ->0x9F0AA at 131:0x9F06C  160:=  com1:= */
        && cgy <= CITY_WALL_BOX_CGY_LAST
                                      /* signed; 131:0x9F06E..0x9F071  160:=  com1:=;
                                         JG ->0x9F0AA at 131:0x9F071  160:=  com1:= */
        && !((cgx == WALL_PATCH_X_FIRST || cgx == WALL_PATCH_X_LAST)
                                      /* 131:0x9F073..0x9F07B  160:=  com1:=; JE ->0x9F07D / JNE ->0x9F087
                                         at 131:0x9F076/0x9F07B  160:=  com1:= */
             && (cgy == WALL_PATCH_Y_FIRST || cgy == WALL_PATCH_Y_LAST))
                                      /* 131:0x9F07D..0x9F085  160:=  com1:=; JE ->0x9F0AA at
                                         131:0x9F080/0x9F085  160:=  com1:= */
        && battlefield->walls[cgy - CITY_WALL_BOX_CGY_FIRST]
                             [cgx - CITY_WALL_BOX_CGX_FIRST] == WALLS_CELL_UNKNOWN_1) {
                                      /* int16_t[4][4] at +0x1558, row stride 8, column
                                         stride 2; JNE ->0x9F0AA at
                                         131:0x9F087..0x9F0A5  160:=  com1:= */
        result = ST_TRUE;             /* 131:0x9F0A7  160:=  com1:= */
    }
    return result;                    /* 131:0x9F0AA..0x9F0AE  160:=  com1:= */
}                                     /* epilogue 131:0x9F0AE..0x9F0B1  160:=  com1:= */

int16_t __far Battle_Unit_Is_Summoned_Creature(int16_t battle_unit_idx)
{
    int16_t unit_type = (uint8_t)_UNITS[_battle_units[battle_unit_idx].unit_idx].type;
                                      /* BATTLE_UNIT +0x30, UNIT +0x05, zero-extended;
                                         131:0x9F0B6..0x9F0D8  160:=  com1:= */
    if (_SPELL_DATA[SPELL_FIRE_ELEMENTAL].unit_type == unit_type
                                      /* record +0xCC8 (= 90*0x24+0x20); 131:0x9F0DA..0x9F0E3  160:=  com1:=;
                                         JNE ->0x9F0EA at 131:0x9F0E3  160:=  com1:= */
        || _SPELL_DATA[SPELL_EARTH_ELEMENTAL].unit_type == unit_type
                                      /* +0x458 (= 30*0x24+0x20); 131:0x9F0EA..0x9F0F3  160:=  com1:=;
                                         JNE ->0x9F0F7 at 131:0x9F0F3  160:=  com1:= */
        || _SPELL_DATA[SPELL_PHANTOM_BEAST].unit_type == unit_type
                                      /* +0x890 (= 60*0x24+0x20); 131:0x9F0F7..0x9F100  160:=  com1:=;
                                         JNE ->0x9F104 at 131:0x9F100  160:=  com1:= */
        || _SPELL_DATA[SPELL_PHANTOM_WARRIORS].unit_type == unit_type
                                      /* +0x674 (= 45*0x24+0x20); 131:0x9F104..0x9F10D  160:=  com1:=;
                                         JNE ->0x9F111 at 131:0x9F10D  160:=  com1:= */
        || _SPELL_DATA[SPELL_AIR_ELEMENTAL].unit_type == unit_type
                                      /* +0x968 (= 66*0x24+0x20); 131:0x9F111..0x9F11A  160:=  com1:=;
                                         JNE ->0x9F11E at 131:0x9F11A  160:=  com1:= */
        || unit_type == UNIT_TYPE_DEMON)
                                      /* raw 0x00A9; 131:0x9F11E..0x9F122  160:=  com1:=;
                                         JNE ->0x9F126 at 131:0x9F122  160:=  com1:= */
        return ST_TRUE;               /* common true funnel 131:0x9F0E5..0x9F0E8  160:=  com1:= */
    return ST_FALSE;                  /* AX zeroed; 131:0x9F126  160:=  com1:= */
}                                     /* shared return funnel 131:0x9F0E8, 0x9F128..0x9F12C  160:=  com1:= */

void __far BU_AttackTarget(int16_t attacker_battle_unit_idx,
                           int16_t defender_battle_unit_idx,
                           int16_t defender_damage_types[NUM_DAMAGE_TYPES],
                           int16_t attacker_damage_types[NUM_DAMAGE_TYPES],
                           int16_t ranged_attack_flag,
                           int16_t SpFx)
{
    int16_t damage_types[NUM_DAMAGE_TYPES];
    int16_t Target_Damage_Sum;
    int16_t Figs;
    int16_t ranged_attack_check;
    int16_t Feared_Figures = 0;       /* 131:0x9929D  160:0x9929D  com1:0x9929D */
    int16_t Source_Unit_Damage;
    int16_t Can_Attack_Again;
    int16_t itr_damage_types;
#if BUILD == CP160
    int16_t Target_Damage_Running;    /* register CX, not a frame slot */
#endif
#if BUILD == COM1
    uint8_t first_strike_taken;
#endif

    for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
         ++itr_damage_types) {        /* 131:0x992A2  160:0x992A2  com1:0x992A2 */
        defender_damage_types[itr_damage_types] = 0;
                                      /* 131:0x992AF  160:0x992AF  com1:0x992AF */
        attacker_damage_types[itr_damage_types] = 0;
                                      /* 131:0x992BC  160:0x992BC  com1:0x992BC */
    }
    Source_Unit_Damage = 0;           /* 131:0x992C6  160:0x992C6  com1:0x992C6 */
    ranged_attack_check = Check_Attack_Ranged(attacker_battle_unit_idx,
                                             defender_battle_unit_idx);
                                      /* 131:0x992CF  160:0x992CF  com1:0x992CF */

    if (ranged_attack_flag == ST_TRUE) {
                                      /* 131:0x992D9  160:0x992D9  com1:0x992D9 */
#if BUILD == MOM131
        if ((int8_t)_battle_units[attacker_battle_unit_idx].ranged <= 0
                                      /* 131:0x992EF  160:—  com1:— */
#else
        if ((int8_t)_battle_units[attacker_battle_unit_idx].ranged_type <= 0
                                      /* 131:—  160:0x992EF  com1:0x992EF */
#endif
            || ranged_attack_check != 0) {
                                      /* 131:0x992F9  160:0x992F9  com1:0x992F9 */
            for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
                 ++itr_damage_types)  /* 131:0x99473  160:0x99473  com1:0x99473 */
                defender_damage_types[itr_damage_types] += RANGED_ATTACK_REFUSED;
                                      /* 131:0x99480  160:0x99480  com1:0x99480 */
            return;                   /* 131:0x99489  160:0x99489  com1:0x99489 */
        }

        BU_ProcessAttack(attacker_battle_unit_idx,
                         (int8_t)_battle_units[attacker_battle_unit_idx].Cur_Figures,
                         defender_battle_unit_idx, am_Ranged, damage_types,
                         BU_PA_OWN_ATTACK, SpFx);
                                      /* 131:0x99329  160:0x99329  com1:0x99329 */

#if BUILD == CP160
        Target_Damage_Running = 0;    /* CX; 131:—  160:0x99332  com1:— */
        for (itr_damage_types = NUM_DAMAGE_TYPES - 1; itr_damage_types >= 0;
             --itr_damage_types) {    /* word offsets 4,2,0; 160:0x9932F..0x99342 */
            defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:—  160:0x99334  com1:— */
            Target_Damage_Running += defender_damage_types[itr_damage_types];
                                      /* 131:—  160:0x9933E  com1:— */
        }
        Can_Attack_Again = 0;         /* 131:—  160:0x99357  com1:— */
#else
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types) {    /* 131:0x9932F  160:—  com1:0x9932F */
            defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x99347  160:—  com1:0x99347 */
        }
#endif

        if (!(_battle_units[attacker_battle_unit_idx].Combat_Effects & BUE_HASTE))
                                      /* 131:0x9935C  160:0x9935C  com1:0x9935C */
            return;                   /* 131:0x99364  160:0x99364  com1:0x99364 */

#if BUILD == MOM131
        Can_Attack_Again = 0;         /* 131:0x99367  160:—  com1:— */
        /* The preceding loop leaves itr_damage_types == 3; the binary indexes that slot. */
        if (RAT_CLASS((int8_t)_battle_units[itr_damage_types].ranged_type)
                == RAT_CLASS_MAGIC    /* 131:0x9936C..0x99387  160:—  com1:— */
            || (_battle_units[attacker_battle_unit_idx].Attribs_1 & USA_CASTER_MASK)) {
                                      /* 131:0x99389..0x9939C  160:—  com1:— */
            if ((uint8_t)_battle_units[attacker_battle_unit_idx].mana
                    > MOM_HASTE_MANA_FLOOR) {
                                      /* 131:0x993AB  160:—  com1:— */
                _battle_units[attacker_battle_unit_idx].mana -= MOM_HASTE_MANA_COST;
                                      /* 131:0x993BF..0x993D4  160:—  com1:— */
                Can_Attack_Again = 1; /* 131:0x993D8  160:—  com1:— */
            }
        } else if ((int8_t)_battle_units[attacker_battle_unit_idx].ammo > 1) { /* 131:0x993F1 */
            Can_Attack_Again = 1;     /* 131:0x993F3  160:—  com1:— */
            --_battle_units[attacker_battle_unit_idx].ammo;
                                      /* 131:0x99405..0x9941A  160:—  com1:— */
        }
#elif BUILD == CP160
        /* No predecessor reaches this semantic patch block. */
        if (0) {
            Target_Damage_Running +=
                (int8_t)_battle_units[defender_battle_unit_idx].front_figure_damage;
                                      /* 131:—  160:0x99367..0x9936F  com1:— */
            if ((int8_t)_battle_units[defender_battle_unit_idx].hits
                    * (int8_t)_battle_units[defender_battle_unit_idx].Cur_Figures
                <= Target_Damage_Running)
                return;               /* 131:—  160:0x99371..0x9937E  com1:— */
        }
        if ((uint8_t)_battle_units[attacker_battle_unit_idx].ranged_type
                >= RAT_MAGIC_FIRST
            && (uint8_t)_battle_units[attacker_battle_unit_idx].ranged_type
                < RAT_MAGIC_LAST_EXCL
            && ((int8_t)_UNITS[_battle_units[attacker_battle_unit_idx].unit_idx].Hero_Slot
                    >= 0              /* 131:—  160:0x9938C..0x993A1  com1:— */
                || (_battle_units[attacker_battle_unit_idx].Attribs_1 & USA_CASTER_MASK))) {
                                      /* 131:—  160:0x99380..0x993A9  com1:— */
            if ((uint8_t)_battle_units[attacker_battle_unit_idx].mana
                    >= MOM_HASTE_MANA_FLOOR) {
                _battle_units[attacker_battle_unit_idx].mana -= MOM_HASTE_MANA_COST;
                                      /* 131:—  160:0x993BF..0x993D4  com1:— */
                Can_Attack_Again = 1; /* 131:—  160:0x993D8  com1:— */
            }
        } else if ((int8_t)_battle_units[attacker_battle_unit_idx].ammo > 1) { /* 160:0x993F1 */
            Can_Attack_Again = 1;     /* 131:—  160:0x993F3  com1:— */
            --_battle_units[attacker_battle_unit_idx].ammo;
                                      /* 131:—  160:0x99405..0x9941A  com1:— */
        }
#elif BUILD == COM1
        Can_Attack_Again = 0;         /* 131:—  160:—  com1:0x99367 */
        (void)(RAT_CLASS((int8_t)_battle_units[itr_damage_types].ranged_type)
               == RAT_CLASS_MAGIC);  /* 131:—  160:—  com1:0x9936C..0x99388 */
        (void)(_battle_units[attacker_battle_unit_idx].Attribs_1 & USA_CASTER_MASK);
                                      /* 131:—  160:—  com1:0x99389..0x9939B */
        goto com1_ammo_path;          /* EB 41; 131:—  160:—  com1:0x9939C */
        if (0) {
            if ((uint8_t)_battle_units[attacker_battle_unit_idx].mana
                    > COM1_HASTE_MANA_FLOOR) {
                                      /* 131:—  160:—  com1:0x993AB */
                _battle_units[attacker_battle_unit_idx].mana -= COM1_HASTE_MANA_COST;
                                      /* 131:—  160:—  com1:0x993BF..0x993D4 */
                Can_Attack_Again = 1; /* 131:—  160:—  com1:0x993D8 */
            }
        }
com1_ammo_path:
        if ((int8_t)_battle_units[attacker_battle_unit_idx].ammo > 1) { /* com1:0x993F1 */
            Can_Attack_Again = 1;     /* 131:—  160:—  com1:0x993F3 */
            --_battle_units[attacker_battle_unit_idx].ammo;
                                      /* 131:—  160:—  com1:0x99405..0x9941A */
        }
#endif

        if (Can_Attack_Again != 1)    /* 131:0x9941E  160:0x9941E  com1:0x9941E */
            return;
        BU_ProcessAttack(attacker_battle_unit_idx,
                         (int8_t)_battle_units[attacker_battle_unit_idx].Cur_Figures,
                         defender_battle_unit_idx, am_Ranged, damage_types,
                         BU_PA_OWN_ATTACK, SpFx);
                                      /* 131:0x9944B  160:0x9944B  com1:0x9944B */
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types)
            defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x99455..0x99469  160:0x99455..0x99469
                                         com1:0x99455..0x99469 */
        return;
    }

    if ((int8_t)_battle_units[attacker_battle_unit_idx].ranged_type >= RAT_THROWN) {
                                      /* 131:0x99499  160:0x99499  com1:0x99499 */
        BU_ProcessAttack(attacker_battle_unit_idx,
                         (int8_t)_battle_units[attacker_battle_unit_idx].Cur_Figures,
                         defender_battle_unit_idx, am_ThrownOrBreath, damage_types,
                         BU_PA_OWN_ATTACK, SpFx);
                                      /* 131:0x994CA  160:0x994CA  com1:0x994CA */
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types)
            defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x994D4..0x994E8  160:0x994D4..0x994E8
                                         com1:0x994D4..0x994E8 */

        if ((_battle_units[attacker_battle_unit_idx].Combat_Effects & BUE_HASTE)
            && (int8_t)_battle_units[attacker_battle_unit_idx].ranged_type
                < RAT_STONING_GAZE) { /* 131:0x994FD..0x99517  160:0x994FD..0x99517
                                         com1:0x994FD..0x99517 */
            BU_ProcessAttack(attacker_battle_unit_idx,
                             (int8_t)_battle_units[attacker_battle_unit_idx].Cur_Figures,
                             defender_battle_unit_idx, am_ThrownOrBreath, damage_types,
                             BU_PA_OWN_ATTACK, SpFx);
                                      /* 131:0x99540  160:0x99540  com1:0x99540 */
            for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
                 ++itr_damage_types)
                defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x9954A..0x9955E  160:0x9954A..0x9955E
                                         com1:0x9954A..0x9955E */
        }
    }

    if (!(_battle_units[defender_battle_unit_idx].Combat_Effects & BUE_BLACK_SLEEP)
        && (int8_t)_battle_units[defender_battle_unit_idx].ranged_type
            >= RAT_STONING_GAZE) {   /* 131:0x99574..0x99592  160:0x99574..0x99592
                                         com1:0x99574..0x99592 */
        Target_Damage_Sum = 0;        /* 131:0x99597  160:0x99597  com1:0x99597 */
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types)
            Target_Damage_Sum += defender_damage_types[itr_damage_types];
                                      /* 131:0x995A0..0x995AB  160:0x995A0..0x995AB
                                         com1:0x995A0..0x995AB */
        Target_Damage_Sum +=
            (int8_t)_battle_units[defender_battle_unit_idx].front_figure_damage;
                                      /* 131:0x995B4..0x995C7  160:0x995B4..0x995C7
                                         com1:0x995B4..0x995C7 */
        if (Target_Damage_Sum > 0)
            Figs = (int8_t)_battle_units[defender_battle_unit_idx].Cur_Figures
                 - Target_Damage_Sum
                    / (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* 131:0x995CA..0x99604  160:0x995CA..0x99604
                                         com1:0x995CA..0x99604 */
        else
            Figs = (int8_t)_battle_units[defender_battle_unit_idx].Cur_Figures;
                                      /* 131:0x99607..0x9961A  160:0x99607..0x9961A
                                         com1:0x99607..0x9961A */

        BU_ProcessAttack(defender_battle_unit_idx, Figs, attacker_battle_unit_idx,
                         am_ThrownOrBreath, damage_types, BU_PA_COUNTERATTACK, SpFx);
                                      /* 131:0x99635  160:0x99635  com1:0x99635 */
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types) {
            attacker_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x9963F..0x99653  160:0x9963F..0x99653
                                         com1:0x9963F..0x99653 */
            Source_Unit_Damage += damage_types[itr_damage_types];
                                      /* 131:0x99655..0x99660  160:0x99655..0x99660
                                         com1:0x99655..0x99660 */
        }
    }

    if (SpFx != 0)                  /* 131:0x99669  160:0x99669  com1:0x99669 */
        Check_Wall_Of_Fire_Attack(attacker_battle_unit_idx);
                                      /* 131:0x99670  160:0x99670  com1:0x99670 */

#if BUILD == COM1
    first_strike_taken = 0;           /* 131:—  160:—  com1:0x99676 */
#endif
    if ((int8_t)_battle_units[attacker_battle_unit_idx].status != BUS_ACTIVE)
                                      /* 131:0x99683  160:0x99683  com1:0x99687 */
        return;

    if ((_battle_units[attacker_battle_unit_idx].attack_attributes & ATT_FIRST_STRIKE)
                                      /* 131:0x9969A  160:0x9969A  com1:0x99691 */
#if BUILD == COM1
        && (int8_t)((int8_t)_battle_units[defender_battle_unit_idx].hits
                    - (int8_t)_battle_units[defender_battle_unit_idx].front_figure_damage)
            < COM1_FIRST_STRIKE_HP_CEILING
                                      /* 131:—  160:—  com1:0x9969C..0x996B2 */
#endif
        && !(_battle_units[defender_battle_unit_idx].Abilities
             & UA_NEGATE_FIRST_STRIKE)) {
                                      /* 131:0x996B3  160:0x996B3  com1:0x996B4 */
#if BUILD == COM1
        ++first_strike_taken;         /* 131:—  160:—  com1:0x996BC */
#endif
        if (SpFx == ST_TRUE) {
#if BUILD == MOM131
            Feared_Figures = BU_CauseFear(attacker_battle_unit_idx,
                                           defender_battle_unit_idx);
                                      /* 131:0x996CA  160:—  com1:— */
#else
            Feared_Figures = BU_CauseFear(defender_battle_unit_idx,
                                           attacker_battle_unit_idx);
                                      /* 131:—  160:0x996CA  com1:0x996CA */
#endif
        }
#if BUILD == MOM131
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types)
            Feared_Figures += attacker_damage_types[itr_damage_types]
                            / (int8_t)_battle_units[attacker_battle_unit_idx].hits;
                                      /* 131:0x996D2..0x996FF  160:—  com1:— */
#else
        /* The entry jump and back edge are both NOPed, so this body runs once. */
        Feared_Figures +=
            (Source_Unit_Damage
             + (int8_t)_battle_units[attacker_battle_unit_idx].front_figure_damage)
            / (int8_t)_battle_units[attacker_battle_unit_idx].hits;
                                      /* 131:—  160:0x996D2..0x99700
                                         com1:0x996D2..0x99700 */
#endif
        BU_ProcessAttack(attacker_battle_unit_idx,
                         (int8_t)_battle_units[attacker_battle_unit_idx].Cur_Figures
                            - Feared_Figures,
                         defender_battle_unit_idx, am_Melee, damage_types,
                         BU_PA_OWN_ATTACK, SpFx);
                                      /* 131:0x9972A  160:0x9972A  com1:0x9972A */
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types)
            defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x99734..0x99748  160:0x99734..0x99748
                                         com1:0x99734..0x99748 */
    }

    if (!(_battle_units[defender_battle_unit_idx].Combat_Effects & BUE_BLACK_SLEEP)) {
                                      /* 131:0x9975E  160:0x9975E  com1:0x9975E */
        Target_Damage_Sum = 0;        /* 131:0x99769  160:0x99769  com1:0x99769 */
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types)
            Target_Damage_Sum += defender_damage_types[itr_damage_types];
                                      /* 131:0x99772..0x9977D  160:0x99772..0x9977D
                                         com1:0x99772..0x9977D */
        Target_Damage_Sum +=
            (int8_t)_battle_units[defender_battle_unit_idx].front_figure_damage;
                                      /* 131:0x99786..0x99799  160:0x99786..0x99799
                                         com1:0x99786..0x99799 */
        if (Target_Damage_Sum > 0)
            Figs = (int8_t)_battle_units[defender_battle_unit_idx].Cur_Figures
                 - Target_Damage_Sum
                    / (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* 131:0x9979C..0x997D4  160:0x9979C..0x997D4
                                         com1:0x9979C..0x997D4 */
        else
            Figs = (int8_t)_battle_units[defender_battle_unit_idx].Cur_Figures;
                                      /* 131:0x997D9..0x997EC  160:0x997D9..0x997EC
                                         com1:0x997D9..0x997EC */

        if (SpFx == ST_TRUE)
            Figs -= BU_CauseFear(attacker_battle_unit_idx, defender_battle_unit_idx);
                                      /* 131:0x997FB  160:0x997FB  com1:0x997FB */
        if (Figs > 0) {               /* 131:0x99803  160:0x99803  com1:0x99803 */
            BU_ProcessAttack(defender_battle_unit_idx, Figs, attacker_battle_unit_idx,
                             am_Melee, damage_types, BU_PA_COUNTERATTACK, SpFx);
                                      /* 131:0x99823  160:0x99823  com1:0x99823 */
            for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
                 ++itr_damage_types)
                attacker_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x9982D..0x99841  160:0x9982D..0x99841
                                         com1:0x9982D..0x99841 */
#if BUILD == MOM131 || BUILD == CP160
            if (_battle_units[defender_battle_unit_idx].Combat_Effects & BUE_HASTE) {
                                      /* 131:0x99857  160:0x99857  com1:— */
                BU_ProcessAttack(defender_battle_unit_idx, Figs,
                                 attacker_battle_unit_idx, am_Melee, damage_types,
                                 BU_PA_COUNTERATTACK, SpFx);
                                      /* 131:0x99876  160:0x99876  com1:— */
                for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
                     ++itr_damage_types)
                    attacker_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x99880..0x99894  160:0x99880..0x99894
                                         com1:— */
            }
#else
            goto com1_ordinary_dispatch; /* 131:—  160:—  com1:0x99849 ->0x998C1 */
#endif
        }
    }

#if BUILD == MOM131 || BUILD == CP160
    if ((_battle_units[attacker_battle_unit_idx].attack_attributes & ATT_FIRST_STRIKE)
        && !(_battle_units[defender_battle_unit_idx].Abilities
             & UA_NEGATE_FIRST_STRIKE))
        goto attacker_haste_repeat;   /* 131:0x998A9,0x998C5..0x998C7  160:0x998A9,0x998C5..0x998C7
                                         com1:— */
#else
com1_ordinary_dispatch:
    if (first_strike_taken != 0)
        goto attacker_haste_repeat;   /* 131:—  160:—  com1:0x998C1..0x998C7 */
#endif

    if (SpFx == ST_TRUE) {
#if BUILD == MOM131
        Feared_Figures = BU_CauseFear(attacker_battle_unit_idx,
                                       defender_battle_unit_idx);
                                      /* 131:0x998D6  160:—  com1:— */
#else
        Feared_Figures = BU_CauseFear(defender_battle_unit_idx,
                                       attacker_battle_unit_idx);
                                      /* 131:—  160:0x998D6  com1:0x998D6 */
#endif
    }
    Source_Unit_Damage +=
        (int8_t)_battle_units[attacker_battle_unit_idx].front_figure_damage;
                                      /* 131:0x998DE..0x998F0  160:0x998DE..0x998F0
                                         com1:0x998DE..0x998F0 */
    Feared_Figures += Source_Unit_Damage
                    / (int8_t)_battle_units[attacker_battle_unit_idx].hits;
                                      /* 131:0x998F3..0x9990D  160:0x998F3..0x9990D
                                         com1:0x998F3..0x9990D */
    BU_ProcessAttack(attacker_battle_unit_idx,
                     (int8_t)_battle_units[attacker_battle_unit_idx].Cur_Figures
                        - Feared_Figures,
                     defender_battle_unit_idx, am_Melee, damage_types,
                     BU_PA_OWN_ATTACK, SpFx);
                                      /* 131:0x99939  160:0x99939  com1:0x99939 */
    for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
         ++itr_damage_types)
        defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x99943..0x99957  160:0x99943..0x99957
                                         com1:0x99943..0x99957 */

attacker_haste_repeat:
    if (_battle_units[attacker_battle_unit_idx].Combat_Effects & BUE_HASTE) {
                                      /* 131:0x9996C  160:0x9996C  com1:0x9996C */
        BU_ProcessAttack(attacker_battle_unit_idx,
                         (int8_t)_battle_units[attacker_battle_unit_idx].Cur_Figures
                            - Feared_Figures,
                         defender_battle_unit_idx, am_Melee, damage_types,
                         BU_PA_OWN_ATTACK, SpFx);
                                      /* 131:0x9999D  160:0x9999D  com1:0x9999D */
        for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES;
             ++itr_damage_types)
            defender_damage_types[itr_damage_types] += damage_types[itr_damage_types];
                                      /* 131:0x999A7..0x999BB  160:0x999A7..0x999BB
                                         com1:0x999A7..0x999BB */
    }
}                                     /* 131:0x999C3..0x999C8  160:0x999C3..0x999C8
                                         com1:0x999C3..0x999C8 */

void __far BU_ProcessAttack(int16_t attacker_battle_unit_idx,
                            int16_t Figs,
                            int16_t defender_battle_unit_idx,
                            int16_t attack_mode,
                            int16_t damage_types[NUM_DAMAGE_TYPES],
                            int16_t counterattack_flag,
                            int16_t SpFx)
{
    int16_t  itr_damage_types;
    int16_t  attack_damage;
    int16_t  distance_penalty;
    int16_t  attack_ranged_type;
    int16_t  attack_magic_realm;
    int16_t  attack_strength;
    int16_t  attack_flags;
    int16_t  channel_attack_flags;
    int16_t  attack_immunities;
    int16_t  to_hit;
    int16_t  unused_1c;
    int16_t  defender_to_block;
    int16_t  defender_front_damage;
    int16_t  i;
    int16_t  blur_i;
    int16_t  defense_special;
    int16_t  save_modifier;
    int16_t  target_damage;
    int16_t  local_damage[NUM_DAMAGE_TYPES];
    uint32_t defender_all_enchantments;
#if BUILD == COM1
    int16_t  com1_attack_marker;
    int16_t  com1_attack_floor;
    int16_t  attacker_bu_offset;         /* bp-0x32; `89 5E CE` stores BX only, so this is a
                                          * 16-bit offset, not a far pointer — four bytes here
                                          * would overlap com1_attack_marker at bp-0x30 */
    struct s_BATTLE_UNIT __far *attacker_bu;  /* not a frame slot; BX paired with the ES that
                                               * the preceding statement happened to load */
#endif

    defender_front_damage =
        (int8_t)_battle_units[defender_battle_unit_idx].front_figure_damage;
                                      /* 131:0x999E4  160:=  com1:= */

#if BUILD == COM1
    com1_attack_marker = 0;           /* 131:—  160:—  com1:0x999EC */
                                      /* com1 0x999F1..0x999F4: four NOPs; com1 also drops the
                                       * battle-unit address recompute and reuses BX here */
#endif

    /* One 32-bit set: the persistent unit record's enchantments, the battle unit's own
     * enchantments, and its item enchantments. The low word is `[bp-0x2C]` and the high word
     * `[bp-0x2A]`; R6.2c's Invisibility test reads low while Invulnerability reads high. */
    defender_all_enchantments =
          _UNITS[_battle_units[defender_battle_unit_idx].unit_idx].enchantments
                                      /* 131:0x999F9..0x99A0B  160:=  com1:0x999F5..0x99A07 */
        | _battle_units[defender_battle_unit_idx].enchantments
                                      /* 131:0x99A1F, 0x99A24  160:=  com1:0x99A1B, 0x99A20 */
        | _battle_units[defender_battle_unit_idx].item_enchantments;
                                      /* 131:0x99A39, 0x99A3D  160:=  com1:0x99A35, 0x99A39 */
                                      /* stores: 131:0x99A41, 0x99A44  com1:0x99A3D, 0x99A40 */

    unused_1c       = 0;              /* 131:0x99A47  160:=  com1:0x99A43 */
    attack_strength = 0;              /* 131:0x99A4C  160:=  com1:0x99A48 */
    attack_damage   = 0;              /* 131:0x99A51  160:=  com1:0x99A4D */

#if BUILD == COM1
    attacker_bu_offset = FP_OFF(&_battle_units[attacker_battle_unit_idx]);
                                      /* `89 5E CE`; 131:—  160:—  com1:0x99A5F (0x99A62 NOP) */
#endif
    to_hit = (int8_t)_battle_units[attacker_battle_unit_idx].tohit;
                                      /* 131:0x99A63  160:=  com1:= */

    for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES; ++itr_damage_types)
                                      /* 131:0x99A6B..0x99A87  160:=  com1:= */
        damage_types[itr_damage_types] = 0;
                                      /* 131:0x99A7C  160:=  com1:= */

    if (Figs <= 0)                    /* 131:0x99A89  160:=  com1:= */
        return;                       /* 131:0x99A8F..0x99A91  160:=  com1:= */
                                      /* `33 C0` at 0x99A8F clears AX on this path alone. The
                                       * routine yields no value: the other two early exits
                                       * (`E9 4F 08` at 0x99D2F, `E9 AA 06` at 0x99ED4) and the
                                       * main fall-through at 0x9A57C all reach the epilogue with
                                       * AX holding a leftover — at 0x9A576 it is the loop
                                       * counter `[bp-2]`. No caller reads it; R6.2a's sites
                                       * clean up with `83 C4 0E` and overwrite SI immediately
                                       * (0x9932C). The AX clear is left unexplained here. */

    attack_flags = _battle_units[attacker_battle_unit_idx].attack_attributes;
                                      /* 131:0x99AA1..0x99AA5  160:=  com1:= */
    defender_to_block = (int8_t)_battle_units[defender_battle_unit_idx].toblock;
                                      /* 131:0x99AB5..0x99ABA  160:=  com1:= */
    attack_immunities = Battle_Unit_Attack_Immunities(attacker_battle_unit_idx, attack_mode);
                                      /* 131:0x99AC2, store 0x99AC7  160:=  com1:= */

    if (attack_mode > am_Melee) {     /* 131:0x99ACA..0x99AD0  160:=  com1:= */

        /* ---- ranged / thrown / breath channel ---- */
        attack_flags |= _battle_units[attacker_battle_unit_idx].ranged_attack_attributes;
                                      /* 131:0x99AE3, store 0x99AE7  160:=  com1:= */
        channel_attack_flags =
            _battle_units[attacker_battle_unit_idx].ranged_attack_attributes;
                                      /* 131:0x99AF7, store 0x99AFB  160:=  com1:0x99AEA, 0x99AEE */
        attack_strength = (int8_t)_battle_units[attacker_battle_unit_idx].ranged;
                                      /* 131:0x99B0B, store 0x99B10  160:=  com1:0x99AF1, 0x99AF6 */
        attack_magic_realm =
            Battle_Unit_Attack_Magic_Realm((int8_t)_battle_units[attacker_battle_unit_idx].ranged_type,
                      attacker_battle_unit_idx);
                                      /* 131:0x99B21, call 0x99B29, store 0x99B2E  160:=
                                         com1:0x99AFA, call 0x99B01, store 0x99B06 */
        attack_ranged_type = (int8_t)_battle_units[attacker_battle_unit_idx].ranged_type;
                                      /* 131:0x99B3E, store 0x99B43  160:=  com1:0x99B16, 0x99B1B */

        if (attack_ranged_type == RAT_LIGHTNING_BREATH)
                                      /* 131:0x99B46  160:=  com1:0x99B1E */
            attack_flags |= ATT_ARMOR_PIERCING;
                                      /* 131:0x99B4C..0x99B52  160:=  com1:0x99B24..0x99B2A */

        if (attack_ranged_type == RAT_MULTIPLE_GAZE) {
                                      /* 131:0x99B55  160:=  com1:0x99B2D */
            attack_flags |= ATT_DOOM_DAMAGE;
                                      /* 131:0x99B5B..0x99B61  160:=  com1:0x99B33 */
#if BUILD == COM1
            com1_attack_marker |= 1;  /* 131:—  160:—  com1:0x99B37 (0x99B3B NOP) */
#endif
        }

#if BUILD == MOM131
        /* 1.31 keeps the ranged To Hit bonus inside the mode-2 gate. */
        if (attack_mode == am_Ranged) {
                                      /* 131:0x99B64..0x99B68  160:—  com1:— */
            if (Battle_Unit_Has_Ranged_Attack(attacker_battle_unit_idx) == 0) {
                                      /* 131:0x99B6D, test 0x99B71..0x99B73  160:—  com1:— */
                attack_strength = 0;  /* 131:0x99BE1  160:—  com1:— */
            } else {
                to_hit += (int8_t)_battle_units[attacker_battle_unit_idx].ranged_tohit;
                                      /* 131:0x99B82..0x99B87  160:—  com1:— */
#else
        /* CP 1.60 and CoM 1 hoist the bonus out of the gate, so it applies on mode 1 as well. */
        to_hit += (int8_t)_battle_units[attacker_battle_unit_idx].ranged_tohit;
                                      /* 131:—  160:0x99B71..0x99B76  com1:0x99B49..0x99B4E */
                                      /* com1 0x99B51..0x99B63: nineteen NOPs */
#if BUILD == COM1
        if ((int8_t)_UNITS[_battle_units[attacker_battle_unit_idx].unit_idx].Hero_Slot
                > HERO_SLOT_NONE)     /* 131:—  160:—  com1:0x99B64..0x99B77 */
            goto ranged_channel_done; /* skips the mode gate and the distance block outright */
#endif
        if (attack_mode == am_Ranged) {
                                      /* 131:—  160:0x99B79..0x99B7D  com1:0x99B79..0x99B7D */
            if (Battle_Unit_Has_Ranged_Attack(attacker_battle_unit_idx) == 0) {
                                      /* 131:—  160:0x99B82, test 0x99B86..0x99B88
                                         com1:0x99B82, test 0x99B86..0x99B88 */
                attack_strength = 0;  /* 131:—  160:0x99BE1  com1:0x99BE1 */
            } else {
#endif
                if (RAT_CLASS((int8_t)_battle_units[attacker_battle_unit_idx].ranged_type)
                        != RAT_CLASS_MAGIC) {
                                      /* 131:0x99B97..0x99BA5  160:=  com1:= */
#if BUILD == COM1
                    distance_penalty =
                        Range_To_Battle_Unit(attacker_battle_unit_idx, defender_battle_unit_idx)
                        / COM1_RANGED_DISTANCE_DIVISOR;
                                      /* 131:—  160:—  com1:0x99BAB, 0x99BB0..0x99BB6 */
#else
                    distance_penalty =
                        Range_To_Battle_Unit(attacker_battle_unit_idx, defender_battle_unit_idx)
                        / MOM_RANGED_DISTANCE_DIVISOR;
                                      /* 131:0x99BAB, 0x99BB0..0x99BB6  160:=  com1:— */
#endif
                    if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_LONG_RANGE)
                        && distance_penalty > 0)
                                      /* 131:0x99BC6..0x99BD2  160:=  com1:= */
                        distance_penalty = LONG_RANGE_DISTANCE_PENALTY;
                                      /* 131:0x99BD4  160:=  com1:= */
                    to_hit -= distance_penalty;
                                      /* 131:0x99BD9..0x99BDC  160:=  com1:= */
                }
            }
        }
#if BUILD == COM1
ranged_channel_done:
#endif
        ;                             /* joins at 131:0x99BE6  160:=  com1:= */

    } else {

        /* ---- melee channel ---- */
        attack_flags |= _battle_units[attacker_battle_unit_idx].melee_attack_attributes;
                                      /* 131:0x99BF9, store 0x99BFD  160:=  com1:= */
#if BUILD == COM1
        com1_frame_helper_9AC1B();    /* 131:—  160:—  com1:0x99C00; preserves ES:BX */
#endif
        channel_attack_flags =
            _battle_units[attacker_battle_unit_idx].melee_attack_attributes;
                                      /* 131:0x99C0D, store 0x99C11  160:=  com1:0x99C03, 0x99C07 */

#if BUILD == MOM131
        to_hit += (int8_t)_battle_units[attacker_battle_unit_idx].melee_tohit
                - (int8_t)_battle_units[defender_battle_unit_idx].toblock;
                                      /* 131:0x99C21..0x99C41  160:—  com1:— */
#elif BUILD == CP160
        /* 0x99C3A..0x99C3B is `90 90` where 1.31 has `2B D0`; the defender's To Block is still
         * loaded at 0x99C34 and then discarded. */
        to_hit += (int8_t)_battle_units[attacker_battle_unit_idx].melee_tohit;
                                      /* 131:—  160:0x99C21..0x99C41  com1:— */
#else
        to_hit += (int8_t)_battle_units[attacker_battle_unit_idx].melee_tohit;
                                      /* 131:—  160:—  com1:0x99C0A..0x99C11 */
#endif

        attack_strength = (int8_t)_battle_units[attacker_battle_unit_idx].melee;
                                      /* 131:0x99C51, store 0x99C55  160:=  com1:0x99C21, 0x99C25 */

#if BUILD == COM1
        if (((_battle_units[attacker_battle_unit_idx].enchantments & UE_BERSERK)
                                      /* 131:—  160:—  com1:0x99C28..0x99C2D */
             || (_UNITS[_battle_units[attacker_battle_unit_idx].unit_idx].enchantments
                 & UE_BERSERK))       /* 131:—  160:—  com1:0x99C2F..0x99C41 */
            && (int8_t)_battle_units[defender_battle_unit_idx].race < RACE_FIRST_FANTASTIC)
                                      /* 131:—  160:—  com1:0x99C43..0x99C53 */
            attack_strength <<= 1;    /* 131:—  160:—  com1:0x99C55 */
#endif

        attack_magic_realm = Battle_Unit_Attack_Magic_Realm(RAT_MELEE_CHANNEL, attacker_battle_unit_idx);
                                      /* 131:0x99C5E, store 0x99C63  160:=  com1:= */
        attack_ranged_type = RAT_MELEE_CHANNEL; /* 131:0x99C66  160:=  com1:= */
    }

    for (itr_damage_types = 0; itr_damage_types < NUM_DAMAGE_TYPES; ++itr_damage_types)
                                      /* 131:0x99C6B..0x99C87  160:=  com1:= */
        local_damage[itr_damage_types] = 0;
                                      /* 131:0x99C7C  160:=  com1:= */

#if BUILD == MOM131 || BUILD == CP160
    if (((defender_all_enchantments & UE_INVISIBILITY)
                                      /* raw mask 0x00008000; 131:0x99C89..0x99C98  160:= */
         || (_battle_units[defender_battle_unit_idx].Abilities & UA_INVISIBILITY))
                                      /* 131:0x99CA7..0x99CAD  160:= */
        && !(_battle_units[attacker_battle_unit_idx].Attribs_1 & USA_IMMUNITY_ILLUSION))
                                      /* 131:0x99CBC..0x99CC2  160:= */
        --to_hit;                     /* 131:0x99CC4  160:= */
#else
    /* com1 0x99C89..0x99CC6: sixty-two NOPs. The Invisibility To Hit penalty, its two source
     * tests and the Illusion-immunity exemption are all replaced by padding. The merged
     * 32-bit `defender_all_enchantments` has no reader in the R6.2b extent; R6.2c later reads
     * its low word for Invisibility and high word for Invulnerability. */
#endif

    if (counterattack_flag == BU_PA_COUNTERATTACK)
                                      /* 131:0x99CC7..0x99CCB  160:=  com1:= */
        to_hit -= (int8_t)_battle_units[attacker_battle_unit_idx].Suppression / 2;
                                      /* signed /2 idiom; 131:0x99CDA..0x99CE4  160:=  com1:= */

    /* A non-flying attacker cannot reach a flying defender in melee on its own attack unless it
     * has a thrown-or-better attack type. */
    if ((_battle_units[defender_battle_unit_idx].Move_Flags & MV_FLYING)
                                      /* 131:0x99CF4..0x99CF9  160:=  com1:= */
        && attack_mode == am_Melee    /* 131:0x99CFB..0x99CFF  160:=  com1:= */
        && !(_battle_units[attacker_battle_unit_idx].Move_Flags & MV_FLYING)
                                      /* 131:0x99D0E..0x99D13  160:=  com1:= */
        && counterattack_flag != BU_PA_COUNTERATTACK
                                      /* 131:0x99D15..0x99D19  160:=  com1:= */
        && (int8_t)_battle_units[attacker_battle_unit_idx].ranged_type < RAT_THROWN)
                                      /* 131:0x99D28..0x99D2D  160:0x99D1B..0x99D20
                                         com1:0x99D1B..0x99D20 */
        return;                       /* 131:0x99D2F  160:0x99D22  com1:0x99D22 */
                                      /* 1.31 recomputes the attacker's record address at
                                       * 0x99D1B..0x99D27; CP and CoM reuse BX from 0x99D01 */

    if (!(_battle_units[defender_battle_unit_idx].Attribs_1 & USA_IMMUNITY_MAGIC)) {
                                      /* 131:0x99D3F..0x99D47  160:0x99D32..0x99D3A
                                         com1:0x99D32..0x99D3A */

#if BUILD == MOM131
        if (_battle_units[attacker_battle_unit_idx].Attribs_2 & USA2_IMMOLATION) {
                                      /* 131:0x99D57..0x99D5C  160:—  com1:— */
            Apply_Battle_Unit_Damage_From_Spell(SPELL_FIREBALL, defender_battle_unit_idx, local_damage,
                              MOM_IMMOLATION_STRENGTH);
                                      /* 131:0x99D5E, call 0x99D6B..0x99D70  160:—  com1:— */
        }
#elif BUILD == CP160
        if (attack_mode <= am_Melee)  /* 131:—  160:0x99D3D..0x99D41  com1:— */
        {                             /* 160:0x99D43..0x99D49: seven NOPs */
            if (_battle_units[attacker_battle_unit_idx].Attribs_2 & USA2_IMMOLATION) {
                                      /* 131:—  160:0x99D57..0x99D5C  com1:— */
                Apply_Battle_Unit_Damage_From_Spell(SPELL_FIREBALL, defender_battle_unit_idx, local_damage,
                                  MOM_IMMOLATION_STRENGTH);
                                      /* 131:—  160:0x99D5E, call 0x99D6B..0x99D70  com1:— */
            }
        }
#else
        /* CoM 1 reaches the attacker's record through the cached offset from 0x99A5F rather than
         * recomputing it. ES is **not** reloaded here: it still carries the battle-unit segment
         * that the Magic Immunity test's `les bx,[0x922A]` at 0x99D2C left in place. Every field
         * read in this block — 0x99D49, 0x99D58 and 0x99D5F — uses that BX. */
        attacker_bu = MK_FP(FP_SEG(_battle_units), attacker_bu_offset);
                                      /* `8B 5E CE`; 131:—  160:—  com1:0x99D3D */
                                      /* `8D 4E D8` at com1:0x99D40 loads CX with &local_damage,
                                       * which both argument pushes below reuse */
        if (attack_mode <= am_Melee) {
                                      /* 131:—  160:—  com1:0x99D43..0x99D47 */
            if (attacker_bu->Attribs_2 & USA2_IMMOLATION)
                                      /* `26 F6 47 1A 08`; 131:—  160:—  com1:0x99D49..0x99D4E */
                Apply_Battle_Unit_Damage_From_Spell(SPELL_FIREBALL, defender_battle_unit_idx, local_damage,
                                  COM1_IMMOLATION_STRENGTH);
                                      /* args pushed 131:—  160:—  com1:0x99D50..0x99D56,
                                         call com1:0x99D6B, cleanup com1:0x99D70 */
        } else {
            (void)(attacker_bu->attack_attributes & ATT_SUPERNATURAL);
                                      /* `26 F6 47 1F 20` on the high byte of +0x1E;
                                         test com1:0x99D58; the result is discarded because
                                         0x99D5D is an unconditional jmp to 0x99D73 */
            if (0) {                  /* unreachable: nothing branches to 0x99D5F */
                Apply_Battle_Unit_Damage_From_Spell(COM1_DEAD_SPELL_07, defender_battle_unit_idx, local_damage,
                                  (int8_t)attacker_bu->Cur_Figures + 2);
                                      /* `26 8A 47 0D` then `04 02`; the spell id is raw 7, not
                                         SPELL_FIREBALL, and the strength override is the
                                         attacker's own figure count plus two
                                         131:—  160:—  com1:0x99D5F..0x99D69 */
            }
        }
#endif

        /* ---- stoning gaze kill rolls ---- */
        if (attack_ranged_type == RAT_STONING_GAZE
            || attack_ranged_type == RAT_MULTIPLE_GAZE) {
                                      /* 131:0x99D73..0x99D7F  160:=  com1:= */
            if (!(_battle_units[defender_battle_unit_idx].Attribs_1 & USA_IMMUNITY_STONING)) {
                                      /* 131:0x99D8F..0x99D95  160:=  com1:= */
                for (itr_damage_types = 0;
                     itr_damage_types
                        < (int8_t)_battle_units[defender_battle_unit_idx].Cur_Figures;
                     ++itr_damage_types) {
                                      /* 131:0x99D97..0x99D9C, 0x99DF7  160:=  com1:=;
                                         131:0x99E07..0x99E0F  160:=  com1:= */
                    if (Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                  -abs((int8_t)_battle_units[attacker_battle_unit_idx]
                                           .Spec_Att_Attrib),
                                  sbr_Nature) > 0)
                                      /* 131:0x99D9E..0x99DE0; calls 0x99DB4,0x99DD2,0x99DD8  160:=  com1:= */
                        local_damage[2] +=
                            (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* 131:0x99DEF..0x99DF4  160:=  com1:= */
                }
            }
        }

        /* ---- death gaze kill rolls ---- */
        if (attack_ranged_type == RAT_MULTIPLE_GAZE
            || attack_ranged_type == RAT_DEATH_GAZE) {
                                      /* 131:0x99E11..0x99E1D  160:=  com1:= */
            if (!(_battle_units[defender_battle_unit_idx].Attribs_1 & USA_IMMUNITY_DEATH)) {
                                      /* 131:0x99E2D..0x99E33  160:=  com1:= */
                for (itr_damage_types = 0;
                     itr_damage_types
                        < (int8_t)_battle_units[defender_battle_unit_idx].Cur_Figures;
                     ++itr_damage_types) {
                                      /* 131:0x99E35..0x99E3A, 0x99E96  160:=  com1:=;
                                         131:0x99EA6..0x99EAE  160:=  com1:= */
                    if (Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                  -abs((int8_t)_battle_units[attacker_battle_unit_idx]
                                           .Spec_Att_Attrib),
                                  sbr_Death) > 0)
                                      /* 131:0x99E3C..0x99E7F; calls 0x99E53,0x99E71,0x99E77  160:=  com1:= */
                        local_damage[0] +=
                            (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* 131:0x99E8E..0x99E93  160:=  com1:= */
                }
            }
        }
    }

    if (_battle_units[defender_battle_unit_idx].Combat_Effects & BUE_BLACK_SLEEP) {
                                      /* 131:0x99EBD..0x99EC3  160:=  com1:= */
        attack_flags |= ATT_DOOM_DAMAGE;
                                      /* 131:0x99EC5..0x99ECB  160:=  com1:0x99EC5 */
#if BUILD == COM1
        com1_attack_marker |= 1;      /* 131:—  160:—  com1:0x99EC9 (0x99ECD NOP) */
#endif
    }

#if BUILD == MOM131
    if (attack_strength <= 0)         /* 131:0x99ECE..0x99ED2  160:—  com1:— */
        return;                       /* 131:0x99ED4  160:—  com1:— */
#else
    (void)(attack_strength > 0);      /* the cmp survives at 0x99ECE; 0x99ED2 is `EB 03`,
                                       * an unconditional jmp over the abort
                                       * 131:—  160:0x99ECE..0x99ED2  com1:0x99ECE..0x99ED2 */
    if (0)
        return;                       /* unreachable: no branch in [0x999C9,0x9A600) targets
                                       * 0x99ED4  131:—  160:0x99ED4  com1:0x99ED4 */
#endif

    /* ---- R6.2c begins at 0x99ED7 ---- */
defense_special = Battle_Unit_Defense_Special(
    defender_battle_unit_idx, attack_ranged_type, attack_immunities,
    attack_flags, attack_magic_realm);
/* pushes 131:0x99ED7..0x99EE4 160:= com1:=;
 * E8 9E 06 call 131:0x99EE6 160:= com1:= -> 0x9A587, the defence-special helper;
 * store 131:0x99EEC 160:= com1:= */

if (attack_flags & ATT_ELDRITCH_WEAPON) {
    /* F7 46 EC 00 40; JE ->0x99EF9, which begins the city checks:
       131:0x99EEF 160:= com1:= */
    --defender_to_block;              /* FF 4E E2; 131:0x99EF6 160:= com1:= */
}

if (Battle_Unit_In_City_Wall_Box(defender_battle_unit_idx) == 1
                                      /* lcall 03E0:0052 at 131:0x99EFA 160:= com1:=;
                                         JNE ->0x99F52, outer-loop init, at 131:0x99F03 160:= com1:= */
    && Battle_Unit_In_City_Wall_Box(attacker_battle_unit_idx) == 0
                                      /* lcall 03E0:0052 at 131:0x99F06 160:= com1:=;
                                         JNE ->0x99F52 at 131:0x99F0E 160:= com1:= */
#if BUILD == MOM131
    && battlefield->walled != 0) {    /* 83 BF 56 15 00; JE ->0x99F52 at 131:0x99F14..0x99F1A */
    if (Combat_Grid_Cell_Has_City_Wall(
            _battle_units[defender_battle_unit_idx].cgx,
            _battle_units[defender_battle_unit_idx].cgy) != 0) {
                                      /* coordinate pushes 131:0x99F1C..0x99F3A;
                                         lcall 03E0:0057 at 131:0x99F3E;
                                         JE ->0x99F4F, the +1 arm, at 131:0x99F47 */
        defense_special += 3;         /* 83 46 F4 03; 131:0x99F49 */
    } else {
        ++defense_special;            /* FF 46 F4; 131:0x99F4F */
    }
#else
    && battlefield->walled == 1) {    /* 83 BF 56 15 01; JNE ->0x99F52:
                                         131:- 160:0x99F14..0x99F1A com1:0x99F14..0x99F1A */
    int16_t wall_x = _battle_units[defender_battle_unit_idx].cgx;
    int16_t wall_y = _battle_units[defender_battle_unit_idx].cgy;
                                      /* MOV AX,[+0x46], MOV DX,[+0x44], JMP ->0x99F7C:
                                         131:- 160:0x99F1C..0x99F31 com1:0x99F1C..0x99F31 */
    if (((wall_x == WALL_PATCH_X_FIRST || wall_x == WALL_PATCH_X_LAST)
         && (wall_y == WALL_PATCH_Y_FIRST || wall_y == WALL_PATCH_Y_LAST))
                                      /* conditional island 131:- 160:0x99F7C..0x99F8E com1:0x99F7C..0x99F8E;
                                         matching coordinates jump to the +3 arm at 0x99F48 */
        || Combat_Grid_Cell_Has_City_Wall(wall_x, wall_y) != 0) {
                                      /* pushes/NOPs 131:- 160:0x99F33..0x99F3C com1:0x99F33..0x99F3C;
                                         lcall 03E0:0057 at 131:- 160:0x99F3D com1:0x99F3D;
                                         JE ->0x99F4E, the +1 arm, at 131:- 160:0x99F46 com1:0x99F46 */
        defense_special += 3;         /* 83 46 F4 03; 131:- 160:0x99F48 com1:0x99F48 */
    } else {
        defense_special += 1;         /* 83 46 F4 01; 131:- 160:0x99F4E com1:0x99F4E */
    }
#endif
}

itr_damage_types = 0;                     /* C7 46 FE 00 00; 131:0x99F52 160:= com1:= */
goto test_figures;                   /* E9 1C 06 ->0x9A576, outer-loop test;
                                       131:0x99F57 160:= com1:= */

do {
    /* The defender Magic-Immunity gate skips all five touch blocks. */
    if (!(_battle_units[defender_battle_unit_idx].Attribs_1 & USA_IMMUNITY_MAGIC)) {
                                      /* test at 131:0x99F67 160:= com1:=;
                                         JE ->0x99F72, Dispel Evil gate, at 131:0x99F6D 160:= com1:=;
                                         JMP ->0x9A1E6, automatic/rolled damage, at 131:0x99F6F 160:= com1:= */

        if (attack_flags & ATT_DISPEL_EVIL) {
#if BUILD == MOM131 || BUILD == CP160
                                      /* test 131:0x99F72 160:= com1:-;
                                         JNE ->0x99F7C (race tests) at 131:0x99F77;
                                         JNE ->0x99F96 (race tests) at 160:0x99F77;
                                         the false arm JMP ->0x9A010 (Stoning Touch) at
                                         131:0x99F79 160:= com1:- */
            if ((int8_t)_battle_units[defender_battle_unit_idx].race == RACE_CHAOS
                || (int8_t)_battle_units[defender_battle_unit_idx].race == RACE_DEATH) {
                                      /* race tests 131:0x99F7C,0x99F8E,0x99FA2;
                                         race tests 160:0x99F96..0x99FA2;
                                         final JNE ->0x9A010 at 131:0x99FA2 160:= com1:- */
                save_modifier = -4;  /* C7 46 D2 FC FF; 131:0x99FA4 160:= com1:- */
                if (_UNITS[_battle_units[defender_battle_unit_idx].unit_idx].mutations
                    & 0x20) {
                                      /* recompute/read 131:0x99FA9..0x99FC9;
                                         NOPs 160:0x99FA9..0x99FB5, then read 160:0x99FB6..0x99FC9;
                                         JE ->0x99FCF, resistance arguments, at
                                         131:0x99FC9 160:= com1:- */
                    save_modifier -= 5; /* 83 6E D2 05; 131:0x99FCB 160:= */
                }
                if (Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                            save_modifier, sbr_LIFE) > 0) {
                                      /* copy helper 131:0x99FEB 160:=;
                                         resistance call 131:0x99FF1 160:=;
                                         JLE ->0x9A010 at 131:0x99FF9 160:= */
                    local_damage[2] +=
                        (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* 01 46 DC; 131:0x9A00D 160:= com1:= */
                }
            }
#else
                                      /* ATT_DISPEL_EVIL test at com1:0x99F72;
                                         JNE ->0x99F96 (race tests) at com1:0x99F77;
                                         false JMP ->0x9A010 at com1:0x99F79 */
            if ((int8_t)_battle_units[defender_battle_unit_idx].race
                    >= RACE_FIRST_FANTASTIC
                || (int8_t)_battle_units[defender_battle_unit_idx].race == RACE_DEATH) {
                                      /* CMP race,0x0F / JGE ->0x99FA4 at com1:0x99F96..0x99F9B;
                                         the residual CMP race,0x14 / JNE ->0x9A010 at
                                         com1:0x99F9D..0x99FA2 is unreachable: this arm is
                                         reached only for signed race < 0x0F, so it cannot
                                         equal RACE_DEATH (0x14). It remains rendered because
                                         both instructions survive in the executable. */
                save_modifier = -3;  /* C7 46 D2 FD FF; com1:0x99FA4 */
                if (_UNITS[_battle_units[defender_battle_unit_idx].unit_idx].mutations
                    & 0x20) {
                                      /* test com1:0x99FB7; JE ->0x99FC2, Spell Lock test,
                                         at com1:0x99FBC */
                    save_modifier -= 3; /* 83 6E D2 03; com1:0x99FBE */
                }
                if (!(_UNITS[_battle_units[defender_battle_unit_idx].unit_idx].enchantments
                      & UE_SPELL_LOCK)) {
                                      /* F6 47 19 40; JNE ->0x9A010 at com1:0x99FC2..0x99FC7;
                                         com1:0x99FC9..0x99FCE are six NOPs */
                    if (Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                                save_modifier, sbr_LIFE) > 0) {
                                      /* copy helper com1:0x99FEB; resistance call com1:0x99FF1;
                                         JLE ->0x9A010 at com1:0x99FF9 */
                        local_damage[2] +=
                            (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* com1:0x9A00D */
                    }
                }
            }
#endif
        }

        if ((attack_flags & ATT_STONING_TOUCH)
                                      /* JE ->0x9A094, Death Touch, at 131:0x9A010..0x9A015 160:= com1:= */
            && !(_battle_units[defender_battle_unit_idx].Attribs_1
                 & USA_IMMUNITY_STONING)) {
                                      /* JNE ->0x9A094 at 131:0x9A024..0x9A02A 160:= com1:= */
            save_modifier = -abs((int8_t)_battle_units[attacker_battle_unit_idx]
                                     .Spec_Att_Attrib);
                                      /* abs lcall 0000:02C8 at 131:0x9A03F 160:= com1:=;
                                         NEG/store 131:0x9A045..0x9A047 160:= com1:= */
            if (channel_attack_flags & ATT_STONING_TOUCH) {
                                      /* JE ->0x9A054, resistance args, at
                                         131:0x9A04A..0x9A04F 160:= com1:= */
                --save_modifier;      /* FF 4E D2; 131:0x9A051 160:= com1:= */
            }
            if (Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                        save_modifier, sbr_NATURE) > 0) {
                                      /* copy helper 131:0x9A06F 160:= com1:=;
                                         resistance call 131:0x9A075 160:= com1:=;
                                         JLE ->0x9A094 at 131:0x9A07D 160:= com1:= */
                local_damage[2] +=
                    (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* 131:0x9A091 160:= com1:= */
            }
        }

        if ((attack_flags & ATT_DEATH_TOUCH)
                                      /* JNE ->0x9A09E, body, or JMP ->0x9A11D, Life Steal:
                                         131:0x9A094..0x9A09B 160:= com1:= */
            && !(_battle_units[defender_battle_unit_idx].Attribs_1
                 & USA_IMMUNITY_DEATH)) {
                                      /* JNE ->0x9A11D at 131:0x9A0AB..0x9A0B1 160:= com1:= */
            save_modifier = -abs((int8_t)_battle_units[attacker_battle_unit_idx]
                                     .Spec_Att_Attrib);
                                      /* abs call/store 131:0x9A0C6..0x9A0CE 160:= com1:= */
            if (channel_attack_flags & ATT_DEATH_TOUCH) {
                                      /* JE ->0x9A0DC, resistance args, at 131:0x9A0D1..0x9A0D6 160:= com1:= */
                save_modifier -= 3;  /* 83 6E D2 03; 131:0x9A0D8 160:= com1:= */
            }
            if (Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                        save_modifier, sbr_DEATH) > 0) {
                                      /* copy helper 131:0x9A0F8 160:= com1:=;
                                         resistance call 131:0x9A0FE 160:= com1:=;
                                         JLE ->0x9A11D at 131:0x9A106 160:= com1:= */
                local_damage[0] +=
                    (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* 01 46 D8; 131:0x9A11A 160:= com1:= */
            }
        }

        if ((attack_flags & ATT_LIFE_STEAL)
                                      /* JE ->0x9A19E, Destruction, at 131:0x9A11D..0x9A122 160:= com1:= */
            && !(_battle_units[defender_battle_unit_idx].Attribs_1
                 & USA_IMMUNITY_DEATH)) {
                                      /* JNE ->0x9A19E at 131:0x9A131..0x9A137 160:= com1:= */
            save_modifier = -abs((int8_t)_battle_units[attacker_battle_unit_idx]
                                     .Spec_Att_Attrib);
                                      /* abs call/NEG at 131:0x9A14C..0x9A154 160:=;
                                         com1:0x9A14C..0x9A15B keeps AX live and stores no frame copy */
#if BUILD == COM1
            if (channel_attack_flags & ATT_ILLUSIONARY) {
                                      /* F6 46 EA 40; JE ->0x9A15C, argument pushes,
                                         at com1:0x9A154..0x9A158 */
                save_modifier -= 2;  /* two DEC AX instructions before the push;
                                         com1:0x9A15A..0x9A15B. AX, rather than [bp-0x2E],
                                         carries the adjusted modifier into the call. */
            }
#else
            /* MOV [bp-0x2E],AX at 131:0x9A154 160:=; no extra modifier test. */
#endif
            i = Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                        save_modifier, sbr_DEATH);
                                      /* copy helper 131:0x9A173 160:= com1:=;
                                         resistance call 131:0x9A179 160:= com1:=;
                                         store i 131:0x9A17F 160:= com1:= */
            local_damage[1] += i;    /* 8B 46 FC / 01 46 DA; 131:0x9A182..0x9A185 160:= com1:= */
            if (SpFx != 0) {         /* JE ->0x9A19E at 131:0x9A188..0x9A18C 160:= com1:= */
                Battle_Unit_Heal(attacker_battle_unit_idx, i, 1);
                                      /* lcall 0370:002A at 131:0x9A196 160:= com1:= */
            }
        }

        if (attack_flags & ATT_DESTRUCTION) {
                                      /* JE ->0x9A1E6, damage generation, at 131:0x9A19E..0x9A1A3 160:= com1:= */
            if (Combat_Resistance_Check(_battle_units[defender_battle_unit_idx],
                                        0, sbr_CHAOS) > 0) {
                                      /* copy helper 131:0x9A1C1 160:= com1:=;
                                         resistance call 131:0x9A1C7 160:= com1:=;
                                         JLE ->0x9A1E6 at 131:0x9A1CF 160:= com1:= */
#if BUILD == COM1
                local_damage[2] += COM1_DESTRUCTION_DAMAGE;
                                      /* fifteen NOPs com1:0x9A1D1..0x9A1DF;
                                         B0 64 / CBW / ADD [bp-0x24],AX at com1:0x9A1E0..0x9A1E3 */
#else
                local_damage[2] +=
                    (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* record read/add 131:0x9A1D1..0x9A1E3 160:= com1:- */
#endif
            }
        }
    }

    if (attack_flags & ATT_AUTOMATIC_DAMAGE) {
                                      /* JE ->0x9A207, rolled damage, at 131:0x9A1E6..0x9A1EB 160:= com1:= */
#if BUILD == COM1
        if (com1_attack_marker & COM1_ATTACK_MARKER_FULL) {
                                      /* F7 46 D0 01 00; JNE ->0x9A1FE, full-strength arm,
                                         at com1:0x9A1ED..0x9A1F2 */
            attack_damage = attack_strength; /* load com1:0x9A1FE; store com1:0x9A201 */
        } else {
            attack_damage = attack_strength / 2;
                                      /* signed CWD/SUB/SAR correction com1:0x9A1F4..0x9A1FA;
                                         JMP ->0x9A201, store, at com1:0x9A1FC */
        }
#else
        if (channel_attack_flags & ATT_AUTOMATIC_DAMAGE) {
                                      /* TEST is followed by JE ->0x9A1FE, the full-strength arm;
                                         the set-bit fall-through is the half-strength arm:
                                         131:0x9A1ED..0x9A1F2 160:= */
            attack_damage = attack_strength / 2;
                                      /* signed CWD/SUB/SAR correction 131:0x9A1F4..0x9A1FA 160:=;
                                         JMP ->0x9A201 at 0x9A1FC */
        } else {
            attack_damage = attack_strength; /* load 131:0x9A1FE 160:=; store 0x9A201 */
        }
#endif
        goto conventional_damage_ready; /* E9 D1 00 ->0x9A2D8, poison gate;
                                           131:0x9A204 160:= com1:= */
    }

#if BUILD == COM1
    int16_t attack_roll = CMB_AttackRoll(attack_strength, to_hit);
                                      /* call 0x98F60 at com1:0x9A20E; return remains in AX */
    com1_frame_helper_9984B();        /* E8 35 F6 ->0x9984B; com1:0x9A213; AX is attack_roll.
                                       * Real near callee, outside this assigned extent and assigned
                                       * separately under R6.2d; it shares this frame. Its effect
                                       * needed here is `attack_damage += attack_roll` at
                                       * 0x9984B (`01 46 F8`). It then stores
                                       * `com1_attack_floor = sar16(attack_roll - 5, 1)` through
                                       * 0x9984E..0x99853 (`2D 05 00 D1 F8 89 46 CC`). */

    /* com1:0x9A256..0x9A261 is an in-extent compiler address helper:
       AX=index; DX=0x6E; IMUL; LES BX,[0x922A]; ADD BX,AX; RET. It has a complete body here and
       corresponds to `&_battle_units[index]`, not a synthetic semantic helper. Calls are at
       com1:0x9A218 (defender SI) and com1:0x9A267 (attacker DI). */
    struct s_BATTLE_UNIT __far *blur_defender =
        com1_load_battle_unit_address(defender_battle_unit_idx);
                                      /* E8 3B 00 ->0x9A256; com1:0x9A218 */
    int16_t blur_chance = 0;          /* XOR CX,CX; com1:0x9A21B */
    if ((defender_all_enchantments & UE_INVISIBILITY)
                                      /* test [bp-0x2C],0x8000; JNE ->0x9A22B (add 20),
                                         com1:0x9A21D..0x9A222 */
        || (blur_defender->Abilities & UA_INVISIBILITY)) {
                                      /* test +0x1C,0x40; JE ->0x9A22E (controller read),
                                         com1:0x9A224..0x9A229 */
        blur_chance += COM1_INVISIBILITY_CHANCE;
                                      /* ADD CX,0x14; com1:0x9A22B */
    }

    int blur_present;
    if (blur_defender->controller_idx == _combat_attacker_player) {
                                      /* JNE ->0x9A246, defender-side Blur lookup,
                                         com1:0x9A22E..0x9A23B */
        blur_present = combat_enchantments[BLUR_ATTKR] > 0;
                                      /* JG ->0x9A24D, combine chance, at com1:0x9A23D..0x9A242;
                                         otherwise JMP ->0x9A265, attacker pointer, at com1:0x9A244 */
    } else {
        blur_present = combat_enchantments[BLUR_DFNDR] > 0;
                                      /* JLE ->0x9A265 at com1:0x9A246..0x9A24B */
    }
    if (blur_present) {
        if (blur_chance != 0) {       /* JNE ->0x9A262, set 30, at com1:0x9A24D..0x9A24F */
            blur_chance = COM1_STACKED_BLUR_CHANCE; /* MOV CX,0x1E; com1:0x9A262 */
        } else {
            blur_chance += COM1_BLUR_CHANCE;
                                      /* ADD CX,0x14; com1:0x9A251;
                                         JMP ->0x9A265 at com1:0x9A254 */
        }
    }

    struct s_BATTLE_UNIT __far *blur_attacker =
        com1_load_battle_unit_address(attacker_battle_unit_idx);
                                      /* E8 EC FF ->0x9A256; com1:0x9A267 */
    if (!(blur_attacker->Attribs_1 & USA_IMMUNITY_ILLUSION)
                                      /* JNE ->0x9A293, padding after Blur, at com1:0x9A26A..0x9A270 */
        && blur_chance != 0) {        /* JE ->0x9A293 at com1:0x9A272..0x9A274 */
        int16_t original_hits = attack_damage;
                                      /* PUSH DI / MOV DI,[bp-8]; com1:0x9A276..0x9A277 */
        while (original_hits != 0) {  /* OR DI,DI; JE ->0x9A292, restore DI, at com1:0x9A27A..0x9A27C */
            if (Random(100) <= blur_chance) {
                                      /* lcall 00B0:00D8 at com1:0x9A282;
                                         CMP AX,CX / JG ->0x9A28F, counter decrement,
                                         at com1:0x9A288..0x9A28A */
                --attack_damage;      /* FF 4E F8; com1:0x9A28C */
            }
            --original_hits;          /* DEC DI; com1:0x9A28F;
                                         JNE ->0x9A27A, loop test, at com1:0x9A290 */
        }
                                      /* POP DI com1:0x9A292; NOP padding com1:0x9A293..0x9A2A9 */
    }
#else
    attack_damage += CMB_AttackRoll(attack_strength, to_hit);
                                      /* call 0x98F60 at 131:0x9A20E 160:=;
                                         ADD [bp-8],AX 131:0x9A213 160:= */
    int blur_applies = 0;
    if ((int8_t)_battle_units[defender_battle_unit_idx].controller_idx
            == _combat_attacker_player
                                      /* JNE ->0x9A24E, second side test, at 131:0x9A223..0x9A22C 160:= */
        && combat_enchantments[BLUR_ATTKR] > 0
                                      /* JLE ->0x9A24E at 131:0x9A22E..0x9A237 160:= */
#if BUILD == MOM131
        && !(_battle_units[defender_battle_unit_idx].Attribs_1
             & USA_IMMUNITY_ILLUSION)) {
                                      /* 1.31 uses SI; JE ->0x9A286, Blur loop init,
                                         at 131:0x9A239..0x9A24C */
#else
        && !(_battle_units[attacker_battle_unit_idx].Attribs_1
             & USA_IMMUNITY_ILLUSION)) {
                                      /* CP uses DI; JE ->0x9A286 at 160:0x9A239..0x9A24C */
#endif
        blur_applies = 1;
    } else if ((int8_t)_battle_units[defender_battle_unit_idx].controller_idx
                   == _combat_defender_player
                                      /* JNE ->0x9A2AA, defense roll, at 131:0x9A25B..0x9A264 160:= */
               && combat_enchantments[BLUR_DFNDR] > 0
                                      /* JLE ->0x9A2AA at 131:0x9A266..0x9A26F 160:= */
#if BUILD == MOM131
               && !(_battle_units[defender_battle_unit_idx].Attribs_1
                    & USA_IMMUNITY_ILLUSION)) {
                                      /* 1.31 uses SI; JNE ->0x9A2AA at 131:0x9A271..0x9A284 */
#else
               && !(_battle_units[attacker_battle_unit_idx].Attribs_1
                    & USA_IMMUNITY_ILLUSION)) {
                                      /* CP uses DI; JNE ->0x9A2AA at 160:0x9A271..0x9A284 */
#endif
        blur_applies = 1;
    }
    if (blur_applies) {
        blur_i = 0;                   /* C7 46 FA 00 00; 131:0x9A286 160:= */
#if BUILD == MOM131
        while (blur_i < attack_damage) {
                                      /* initial JMP ->0x9A2A2 at 131:0x9A28B;
                                         JL ->0x9A28D, Random call, at 131:0x9A2A8 */
            if (Random(10) == 10) {   /* lcall 00B0:00D8 at 131:0x9A291;
                                         JNE ->0x9A29F, increment, at 131:0x9A29A */
                --attack_damage;      /* FF 4E F8; 131:0x9A29C */
            }
            ++blur_i;                 /* FF 46 FA; 131:0x9A29F */
        }
#else
        while (blur_i < attack_damage) {
                                      /* initial JMP ->0x9A2A2 at 160:0x9A28B;
                                         JL ->0x9A28D at 160:0x9A2A8 */
            if (Random(10) == 1) {    /* lcall 00B0:00D8 at 160:0x9A291;
                                         DEC AX / JNE ->0x9A29F, failure increment,
                                         at 160:0x9A297..0x9A298 */
                --attack_damage;      /* FF 4E F8; 160:0x9A29A */
                continue;             /* EB 03 ->0x9A2A2, loop test; 160:0x9A29D */
            }
            ++blur_i;                 /* FF 46 FA; 160:0x9A29F */
        }
#endif
    }
#endif

    attack_damage -= CMB_DefenseRoll(defense_special, defender_to_block);
                                      /* call 0x98F9D at 131:0x9A2B1 160:= com1:=;
                                         SUB [bp-8],AX at 131:0x9A2B6 160:= com1:= */
    if (defender_all_enchantments & UE_INVULNERABILITY) {
                                      /* high-word mask sequence 131:0x9A2B9..0x9A2C7 160:=;
                                         JE ->0x9A2CD, floor test, at 131:0x9A2C7 160:=;
                                         CoM shortened sequence com1:0x9A2B9..0x9A2BF,
                                         JE ->0x9A2C5, NOP/helper area, at com1:0x9A2BF */
        attack_damage -= 2;           /* 83 6E F8 02; 131:0x9A2C9 160:= com1:0x9A2C1 */
    }
#if BUILD == COM1
    /* com1:0x9A2C5..0x9A2C9 are five NOPs. */
    com1_frame_helper_9985B();        /* E8 8E F5 ->0x9985B; com1:0x9A2CA.
                                       * Real near callee outside this assigned extent and assigned
                                       * separately under R6.2d; it shares this frame. If
                                       * `defense_special < 80`, `attack_flags & ATT_DESTRUCTION`,
                                       * and `attack_damage < com1_attack_floor`, it overwrites
                                       * `attack_damage = com1_attack_floor` at 0x99870
                                       * (`89 46 F8`); all exits join at 0x99873. */
#endif
    if (attack_damage < 0) {          /* JGE ->0x9A2D8, poison gate, at 131:0x9A2CD..0x9A2D1 160:= com1:= */
        attack_damage = 0;            /* C7 46 F8 00 00; 131:0x9A2D3 160:= com1:= */
    }

conventional_damage_ready:
    if ((_battle_units[attacker_battle_unit_idx].attack_attributes & ATT_POISON)
                                      /* JNE ->0x9A2F0, immunity test, at 131:0x9A2D8..0x9A2EB 160:= com1:=;
                                         false JMP ->0x9A387, rider sum, at 131:0x9A2ED 160:= com1:= */
        && !(_battle_units[defender_battle_unit_idx].Attribs_1
             & USA_IMMUNITY_POISON)) {
                                      /* JE ->0x9A308, poison loop init, at 131:0x9A2F0..0x9A303 160:= com1:=;
                                         true JMP ->0x9A387 at 131:0x9A305 160:= com1:= */
        i = 0;                        /* C7 46 FC 00 00; 131:0x9A308 160:= com1:= */
        goto poison_test;             /* EB 61 ->0x9A370; 131:0x9A30D 160:= com1:= */
        do {
#if BUILD == COM1
            /* AX=-1 is pushed once as realm and, because 0x9A313..0x9A314 are NOPs, again as
               modifier. Realm and modifier are both -1. */
            int16_t poison_margin = Combat_Resistance_Check(
                _battle_units[defender_battle_unit_idx], -1, sbr_NONE);
                                      /* MOV AX,-1/PUSH at com1:0x9A30F..0x9A312;
                                         NOP,NOP/PUSH at com1:0x9A313..0x9A315 */
#else
            int16_t poison_margin = Combat_Resistance_Check(
                _battle_units[defender_battle_unit_idx], 0, sbr_NONE);
                                      /* MOV AX,-1/PUSH, XOR AX,AX/PUSH at
                                         131:0x9A30F..0x9A315 160:= */
#endif
                                      /* copy helper 131:0x9A32B 160:= com1:=;
                                         resistance call 131:0x9A331 160:= com1:=;
                                         JLE ->0x9A36D, increment, at 131:0x9A339 160:= com1:= */
            if (poison_margin > 0) {
#if BUILD == MOM131
                if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A36A, regular bucket, at 131:0x9A348..0x9A34E */
                    && !(_battle_units[defender_battle_unit_idx].Attribs_1
                         & USA_CREATE_UNDEAD_BLOCK_131)) {
                                      /* test raw 0x0020; JNE ->0x9A36A at 131:0x9A35D..0x9A363 */
#else
                if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A36A at 131:- 160:0x9A348..0x9A34E
                                         com1:0x9A348..0x9A34E */
                    && !(_battle_units[defender_battle_unit_idx].Attribs_1
                         & USA_CREATE_UNDEAD_BLOCK_LATER)) {
                                      /* raw mask 0x0060; JNE ->0x9A36A at
                                         131:- 160:0x9A35D..0x9A363 com1:0x9A35D..0x9A363 */
#endif
                    ++local_damage[1]; /* FF 46 DA; 131:0x9A365 160:= com1:= */
                } else {
                    ++local_damage[0]; /* FF 46 D8; 131:0x9A36A 160:= com1:= */
                }
            }
            ++i;                     /* FF 46 FC; 131:0x9A36D 160:= com1:= */
poison_test:
            ;                         /* attacker Poison_Strength read at 131:0x9A370..0x9A381 160:= com1:= */
        } while ((int8_t)_battle_units[attacker_battle_unit_idx].Poison_Strength > i);
                                      /* JG ->0x9A30F, poison body, at 131:0x9A385 160:= com1:= */
    }

    target_damage = 0;               /* C7 46 E0 00 00; 131:0x9A387 160:= com1:= */
    i = 0;                           /* C7 46 FC 00 00; 131:0x9A38C 160:= com1:= */
    goto sum_riders_test;             /* EB 12 ->0x9A3A5; 131:0x9A391 160:= com1:= */
    do {
        target_damage += local_damage[i];
                                      /* indexed load/add 131:0x9A393..0x9A39F 160:= com1:= */
        ++i;                          /* FF 46 FC; 131:0x9A3A2 160:= com1:= */
sum_riders_test:
        ;
    } while (i < NUM_DAMAGE_TYPES);  /* JL ->0x9A393, sum body, at 131:0x9A3A9 160:= com1:= */
    target_damage += defender_front_damage;
                                      /* 8B 46 DE / 01 46 E0; 131:0x9A3AB..0x9A3AE 160:= com1:= */
    goto figure_coverage_test;        /* E9 1A 01 ->0x9A4CE; 131:0x9A3B1 160:= com1:= */

    /* The binary enters this body when defender hits <= attack_damage + target_damage.
       At 0x9A4E6 it compares hits against that sum; JG exits to 0x9A4ED, while the other arm
       jumps back here. */
    do {
        attack_damage -= (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* SUB [bp-8],AX; 131:0x9A3B4..0x9A3C6 160:= com1:= */
        if (attack_damage < 0) {      /* JGE ->0x9A43E, whole-figure arm, at 131:0x9A3C9..0x9A3CD 160:= com1:= */
#if BUILD == MOM131
            if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A416, regular bucket, at 131:0x9A3DC..0x9A3E2 */
                && !(_battle_units[defender_battle_unit_idx].Attribs_1
                     & USA_CREATE_UNDEAD_BLOCK_131)) {
                                      /* raw 0x0020; JNE ->0x9A416 at 131:0x9A3F1..0x9A3F7 */
#else
            if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A416 at 160:0x9A3DC..0x9A3E2
                                         com1:0x9A3DC..0x9A3E2 */
                && !(_battle_units[defender_battle_unit_idx].Attribs_1
                     & USA_CREATE_UNDEAD_BLOCK_LATER)) {
                                      /* raw 0x0060; JNE ->0x9A416 at 160:0x9A3F1..0x9A3F7
                                         com1:0x9A3F1..0x9A3F7 */
#endif
                damage_types[1] +=
                    (int8_t)_battle_units[defender_battle_unit_idx].hits + attack_damage;
                                      /* pointer bucket +2 write 131:0x9A3F9..0x9A411 160:= com1:=;
                                         JMP ->0x9A430, accounting join, at 131:0x9A414 160:= com1:= */
            } else {
                damage_types[0] +=
                    (int8_t)_battle_units[defender_battle_unit_idx].hits + attack_damage;
                                      /* pointer bucket +0 write 131:0x9A416..0x9A42E 160:= com1:= */
            }
            target_damage += attack_damage; /* 8B 46 F8 / 01 46 E0; 131:0x9A430..0x9A433 160:= com1:= */
            attack_damage = 0;       /* C7 46 F8 00 00; 131:0x9A436 160:= com1:= */
            goto figure_coverage_test; /* E9 90 00 ->0x9A4CE; 131:0x9A43B 160:= com1:= */
        }

#if BUILD == MOM131
        if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A482 at 131:0x9A44B..0x9A451 */
            && !(_battle_units[defender_battle_unit_idx].Attribs_1
                 & USA_CREATE_UNDEAD_BLOCK_131)) {
                                      /* raw 0x0020; JNE ->0x9A482 at 131:0x9A460..0x9A466 */
#else
        if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A482 at 160:0x9A44B..0x9A451
                                         com1:0x9A44B..0x9A451 */
            && !(_battle_units[defender_battle_unit_idx].Attribs_1
                 & USA_CREATE_UNDEAD_BLOCK_LATER)) {
                                      /* raw 0x0060; JNE ->0x9A482 at 160:0x9A460..0x9A466
                                         com1:0x9A460..0x9A466 */
#endif
            damage_types[1] +=
                (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* pointer bucket +2 write 131:0x9A468..0x9A47D 160:= com1:=;
                                         JMP ->0x9A499, defense gate, at 131:0x9A480 160:= com1:= */
        } else {
            damage_types[0] +=
                (int8_t)_battle_units[defender_battle_unit_idx].hits;
                                      /* pointer bucket +0 write 131:0x9A482..0x9A497 160:= com1:= */
        }

        if (!(attack_flags & ATT_AUTOMATIC_DAMAGE)) {
                                      /* JNE ->0x9A4C3, floor test, at 131:0x9A499..0x9A49E 160:= com1:= */
            attack_damage -= CMB_DefenseRoll(defense_special, defender_to_block);
                                      /* call 0x98F9D at 131:0x9A4A7 160:= com1:=;
                                         SUB [bp-8],AX at 131:0x9A4AC 160:= com1:= */
            if (defender_all_enchantments & UE_INVULNERABILITY) {
                                      /* high-word test; JE ->0x9A4C3 at 131:0x9A4AF..0x9A4BD 160:= com1:= */
                attack_damage -= 2;  /* 83 6E F8 02; 131:0x9A4BF 160:= com1:= */
            }
        }
        if (attack_damage < 0) {      /* JGE ->0x9A4CE, coverage test, at 131:0x9A4C3..0x9A4C7 160:= com1:= */
            attack_damage = 0;       /* C7 46 F8 00 00; 131:0x9A4C9 160:= com1:= */
        }

figure_coverage_test:
        ;                             /* compare hits with attack_damage+target_damage
                                         131:0x9A4CE..0x9A4E6 160:= com1:= */
    } while ((int8_t)_battle_units[defender_battle_unit_idx].hits
             <= attack_damage + target_damage);
                                      /* JG ->0x9A4ED, remaining-damage routing, at 131:0x9A4E8 160:= com1:=;
                                         otherwise JMP ->0x9A3B4, body, at 131:0x9A4EA 160:= com1:= */

#if BUILD == MOM131
    if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A522, regular bucket, at 131:0x9A4FA..0x9A500 */
        && !(_battle_units[defender_battle_unit_idx].Attribs_1
             & USA_CREATE_UNDEAD_BLOCK_131)) {
                                      /* raw 0x0020; JNE ->0x9A522 at 131:0x9A50F..0x9A515 */
#else
    if ((_battle_units[attacker_battle_unit_idx].Abilities & UA_CREATE_UNDEAD)
                                      /* JE ->0x9A522 at 160:0x9A4FA..0x9A500
                                         com1:0x9A4FA..0x9A500 */
        && !(_battle_units[defender_battle_unit_idx].Attribs_1
             & USA_CREATE_UNDEAD_BLOCK_LATER)) {
                                      /* raw 0x0060; JNE ->0x9A522 at 160:0x9A50F..0x9A515
                                         com1:0x9A50F..0x9A515 */
#endif
        damage_types[1] += attack_damage;
                                      /* pointer bucket +2 write 131:0x9A517..0x9A51D 160:= com1:=;
                                         JMP ->0x9A52A, running-front update, at 131:0x9A520 160:= com1:= */
    } else {
        damage_types[0] += attack_damage;
                                      /* pointer bucket +0 write 131:0x9A522..0x9A528 160:= com1:= */
    }

    defender_front_damage = target_damage + attack_damage;
                                      /* load/add/store 131:0x9A52A..0x9A530 160:= com1:= */
    attack_damage = 0;               /* C7 46 F8 00 00; 131:0x9A533 160:= com1:= */
    unused_1c = 0;                   /* C7 46 E4 00 00; 131:0x9A538 160:= com1:= */
    i = 0;                           /* C7 46 FC 00 00; 131:0x9A53D 160:= com1:= */
    goto flush_riders_test;           /* EB 29 ->0x9A56D; 131:0x9A542 160:= com1:= */
    do {
        damage_types[i] += local_damage[i];
                                      /* indexed pointer/local loads and pointer write
                                         131:0x9A544..0x9A55A 160:= com1:= */
        local_damage[i] = 0;         /* C7 07 00 00; 131:0x9A55C..0x9A566 160:= com1:= */
        ++i;                          /* FF 46 FC; 131:0x9A56A 160:= com1:= */
flush_riders_test:
        ;
    } while (i < NUM_DAMAGE_TYPES);  /* JL ->0x9A544, flush body, at 131:0x9A571 160:= com1:= */

    ++itr_damage_types;                   /* FF 46 FE; 131:0x9A573 160:= com1:= */
test_figures:
    ;
} while (itr_damage_types < Figs);        /* CMP at 131:0x9A576..0x9A579 160:= com1:=;
                                       JGE ->0x9A581, epilogue, at 131:0x9A57C 160:= com1:=;
                                       JMP ->0x99F5A, figure body, at 131:0x9A57E 160:= com1:= */

/* POP DI, POP SI, MOV SP,BP, POP BP, RETF:
   131:0x9A581..0x9A586 160:= com1:= */
}
#if BUILD == COM1
/* Complete in-extent compiler helper called at 0x9A218 and 0x9A267. */
static struct s_BATTLE_UNIT __far *com1_load_battle_unit_address(int16_t index)
{
    return &_battle_units[index];    /* com1:0x9A256..0x9A261 */
}

/* Near callee at 0x9AC1B sharing BU_ProcessAttack's BP frame and live ES:BX attacker. */
void __near com1_frame_helper_9AC1B(void)
{
    if (SpFx == 0)                    /* CMP [BP+12],0; JE ->0x9AC8E at
                                          com1:0x9AC1B..0x9AC1F */
        return;

    /* PUSH ES; PUSH BX at com1:0x9AC21..0x9AC22 preserve the attacker record. */
    struct s_UNIT __far *unit = &_UNITS[attacker_bu->unit_idx];
                                       /* com1:0x9AC23..0x9AC2F */
    if ((int8_t)unit->Hero_Slot <= ST_UNDEFINED)
                                       /* JLE ->0x9AC8C at com1:0x9AC37 */
        goto restore_and_return;
    if ((int8_t)unit->owner_idx <= ST_UNDEFINED)
                                       /* JLE ->0x9AC8C at com1:0x9AC3F */
        goto restore_and_return;

    uint8_t level_plus_one = (uint8_t)unit->Level;
                                       /* zero-extended into CX at com1:0x9AC41..0x9AC48 */
    struct s_HERO __far *hero =
        &_HEROES2[(uint8_t)unit->owner_idx]->heroes[(uint8_t)unit->type];
                                       /* owner/type indexing at com1:0x9AC43..0x9AC5C */
    uint8_t flags_0B = *((uint8_t __far *)hero + 0x0B);
    uint8_t factor = 2;               /* com1:0x9AC5E */
    if (!(flags_0B & COM1_HERO_BYTE_0B_FACTOR_2))
                                       /* JNE ->0x9AC70 at com1:0x9AC65 */
    {
        if (!(flags_0B & COM1_HERO_BYTE_0B_FACTOR_3))
                                       /* JE ->0x9AC8C at com1:0x9AC6C */
            goto restore_and_return;
        ++factor;                     /* com1:0x9AC6E */
    }

    /* POP BX; POP ES at com1:0x9AC70..0x9AC71 restore the attacker record. */
    ++level_plus_one;                 /* INC CL at com1:0x9AC72; wraps modulo 256 */
    uint16_t product = (uint16_t)((int16_t)(int8_t)factor
                                * (int16_t)(int8_t)level_plus_one);
                                       /* signed byte IMUL CL at com1:0x9AC74 */
    uint8_t mana = (uint8_t)(attacker_bu->mana + (product >> 1));
                                       /* logical SHR AX,1 at com1:0x9AC76;
                                          ADD AL,[+40] at com1:0x9AC78 */
    if (mana > (uint8_t)attacker_bu->mana_max)
                                       /* JBE ->0x9AC86 at com1:0x9AC80 */
        mana = (uint8_t)attacker_bu->mana_max; /* com1:0x9AC82 */
    attacker_bu->mana = mana;         /* non-frame write at com1:0x9AC86 */
    return;                           /* JMP ->0x9AC8E at com1:0x9AC8A; RET at 0x9AC8E */

restore_and_return:
    /* POP BX; POP ES at com1:0x9AC8C..0x9AC8D; RET at 0x9AC8E. */
    return;
}

/* Two near callees sharing BU_ProcessAttack's frame. */
void __near com1_frame_helper_9984B(void)
{
    attack_damage += attack_roll_ax;  /* ADD [BP-8],AX at com1:0x9984B */
    attack_roll_ax -= 5;              /* SUB AX,5 at com1:0x9984E */
    attack_roll_ax = sar16(attack_roll_ax, 1);
                                       /* bare SAR AX,1 at com1:0x99851 */
    com1_attack_floor = attack_roll_ax; /* MOV [BP-34],AX at com1:0x99853 */
    return;                            /* RET at com1:0x99856 */
}

/* Four NOP bytes at com1:0x99857..0x9985A. */

void __near com1_frame_helper_9985B(void)
{
    if (defense_special >= COM1_DESTRUCTION_FLOOR_GATE)
                                       /* JGE ->0x99873 at com1:0x9985F */
        return;
    if (!(attack_flags & ATT_DESTRUCTION))
                                       /* JE ->0x99873 at com1:0x99866 */
        return;
    if (attack_damage >= com1_attack_floor)
                                       /* JGE ->0x99873 at com1:0x9986E */
        return;
    attack_damage = com1_attack_floor; /* com1:0x99870 */
    return;                            /* RET at com1:0x99873 */
}

/* Relocated tail entered only by com1:0x9ACFE (E9 73 EB, JMP ->0x99874). */
void com1_relocated_battle_unit_tail(void)
{
    int16_t index = 0;                /* XOR SI,SI at com1:0x99874 */
    do {
        struct s_BATTLE_UNIT __far *bu = &_battle_units[index];
                                       /* com1:0x99876..0x9987F */
        BU_Construct(bu);             /* com1:0x9988B */
        BU_Apply_Battlefield_Effects(bu); /* com1:0x99892 */
        ++index;                      /* com1:0x99899 */
    } while (index < _combat_total_unit_count);
                                       /* CMP SI,[C588]; JL ->0x99876 at
                                          com1:0x9989A..0x9989E */

    /* POP DI, POP SI, MOV SP,BP, POP BP, RETF at com1:0x998A0..0x998A5. */
}

/* Twenty-seven NOP bytes at com1:0x998A6..0x998C0. */
#endif

/* ===========================================================================
 * D35 -- CoM 1 Raise Dead combat routine and dispatcher case.
 * Complete coverage, call/branch/write inventories, patched-byte accounting,
 * and the SPELLDAT binding are in D35.evidence.md.
 * ======================================================================== */
#if BUILD == COM1
void __far CMB_Raise_Dead(int16_t player_idx, int16_t caster_idx,
                          int16_t cgx, int16_t cgy)
{
    int16_t candidate_names[RAISE_DEAD_CANDIDATE_SLOTS];
    int16_t candidate_units[RAISE_DEAD_CANDIDATE_SLOTS];
    int16_t candidate_count = 0;
    int16_t selected = RAISE_DEAD_NO_SELECTION;
    int16_t candidate_scan_idx;
    int16_t raised_battle_unit_idx;

    FUN_F2840();                                 /* 131:—  160:—  com1:0xAB055 */
    FUN_1278A();                                 /* 131:—  160:—  com1:0xAB05A */
    Combat_Screen_Draw();                        /* 131:—  160:—  com1:0xAB05F */
    PageFlip_FX();                               /* 131:—  160:—  com1:0xAB064 */
    FUN_127E3();                                 /* 131:—  160:—  com1:0xAB069 */
    /* JMP ->0xAB073 at 131:—  160:—  com1:0xAB06E; jump-skipped [0xAB070,0xAB073). */

    for (candidate_scan_idx = 0;
         candidate_scan_idx < _combat_total_unit_count;
         ++candidate_scan_idx) {                 /* init 131:—  160:—  com1:0xAB073; test 131:—  160:—  com1:0xAB14A */
        struct s_BATTLE_UNIT __far *bu = &_battle_units[candidate_scan_idx];
        struct s_UNIT __far *u;

        if ((int8_t)bu->status <= BUS_UNKNOWN_3) /* JG ->0xAB094 at 131:—  160:—  com1:0xAB08F */
            continue;                            /* JMP ->0xAB149 at 131:—  160:—  com1:0xAB091 */
        if ((int8_t)bu->controller_idx != player_idx)
            continue;                            /* JNE ->0xAB091 at 131:—  160:—  com1:0xAB09C */
        if ((int8_t)bu->race >= RACE_FIRST_FANTASTIC)
            continue;                            /* JGE ->0xAB091 at 131:—  160:—  com1:0xAB0A3 */
        if ((int8_t)bu->status == BUS_GONE)
            continue;                            /* JE ->0xAB091 at 131:—  160:—  com1:0xAB0AA */
        if ((int8_t)bu->status == BUS_UNKNOWN_3)
            continue;                            /* redundant JE ->0xAB091 at 131:—  160:—  com1:0xAB0B1 */
        u = &_UNITS[bu->unit_idx];               /* 131:—  160:—  com1:0xAB0B3 */
        if ((uint8_t)u->wp == UNIT_WP_GONE)
            continue;                            /* JE ->0xAB091 at 131:—  160:—  com1:0xAB0C6 */

        candidate_names[candidate_count] =
            COM1_RAISE_DEAD_NAME_BUFFER
            + candidate_count * RAISE_DEAD_NAME_BYTES;
                                                 /* 131:—  160:—  com1:0xAB0C8..0xAB0DD */
        /* CoM patch NOP at [0xAB0D7,0xAB0D8); 28 NOPs at [0xAB0DF,0xAB0FB)
         * occupy the exact space between the two local-array stores. */
        candidate_units[candidate_count] = candidate_scan_idx;
                                                 /* 131:—  160:—  com1:0xAB0FB..0xAB105 */
        strcpy((char *)candidate_names[candidate_count],
                          unit_types[(uint8_t)u->type].name);
                                                 /* call 131:—  160:—  com1:0xAB13F */
        ++candidate_count;                       /* 131:—  160:—  com1:0xAB146 */
        /* No eight-slot bound check precedes either local-array write. */
    }                                            /* JGE ->0xAB153 at 131:—  160:—  com1:0xAB14E;
                                                   JMP ->0xAB07D at 131:—  160:—  com1:0xAB150 */

    if (candidate_count > 0) {                   /* JLE ->0xAB1A9 at 131:—  160:—  com1:0xAB15C */
        if (player_idx != 0) {
            selected = 0;                        /* 131:—  160:—  com1:0xAB15E..0xAB164 */
        } else if (candidate_count == 1) {
            selected = 0;                        /* 131:—  160:—  com1:0xAB16B..0xAB171 */
        } else {
            /* CMP candidate_count,7 at 0xAB178 is followed by two NOPs, not a branch.
             * Live pushes are count, names, 0, and the 0x686F prompt. */
            selected = FUN_CF89D(candidate_count, candidate_names, 0,
                                         (char *)COM1_RAISE_DEAD_PROMPT);
                                                 /* JMP ->0xAB19E at 131:—  160:—  com1:0xAB18C;
                                                    call 131:—  160:—  com1:0xAB19E */
        }
    }

    /* Dormant [0xAB18E,0xAB19E) pushes 6, names, 1, and the same prompt, then
     * falls into the call. No direct branch/call enters that argument builder. */
    FUN_1278A();                                 /* 131:—  160:—  com1:0xAB1A9 */
    Combat_Screen_Draw();                        /* 131:—  160:—  com1:0xAB1AE */
    PageFlip_FX();                               /* 131:—  160:—  com1:0xAB1B3 */
    if (selected == RAISE_DEAD_NO_SELECTION)
        goto cleanup;                            /* JNE ->0xAB1C1 at 131:—  160:—  com1:0xAB1BC;
                                                   JMP ->0xAB45F at 131:—  160:—  com1:0xAB1BE */

    if (player_idx != 0) {                       /* JE ->0xAB222 at 131:—  160:—  com1:0xAB1C5 */
        do {
            if (player_idx == _combat_attacker_player)
                cgx = 14 - Random(3);            /* JNE ->0xAB1E4 at 131:—  160:—  com1:0xAB1CE;
                                                   call/write 131:—  160:—  com1:0xAB1D4/0xAB1DF */
            else
                cgx = 8 + Random(2);             /* call/write 131:—  160:—  com1:0xAB1E8/0xAB1F1 */
            cgy = 8 + Random(3);                 /* call/write 131:—  160:—  com1:0xAB1F8/0xAB201 */
        } while ((int8_t)_combat_grid_rows[cgy][cgx] >= 0);
                                                 /* JGE ->0xAB1C7 at 131:—  160:—  com1:0xAB213 */
        raised_battle_unit_idx = com1_ai_raise_dead_target;
                                                 /* 131:—  160:—  com1:0xAB215 */
        /* CoM patch NOPs occupy [0xAB219,0xAB220). */
    } else {
        raised_battle_unit_idx = candidate_units[selected];
                                                 /* 131:—  160:—  com1:0xAB222..0xAB22C */
    }

    {
        struct s_BATTLE_UNIT __far *bu = &_battle_units[raised_battle_unit_idx];
        struct s_UNIT __far *u;
        int8_t max_figures = (int8_t)bu->Max_Figures;

        if ((max_figures & 1) == 0) {             /* JNE ->0xAB250 at 131:—  160:—  com1:0xAB241 */
            bu->Cur_Figures = max_figures >> 1;   /* byte SAR at 131:—  160:—  com1:0xAB243/0xAB245 */
            bu->front_figure_damage = 0;          /* 131:—  160:—  com1:0xAB249 */
        } else {
            max_figures = (int8_t)(max_figures + 1); /* byte INC wraps; 131:—  160:—  com1:0xAB250 */
            bu->Cur_Figures = max_figures >> 1;   /* byte SAR/store 131:—  160:—  com1:0xAB252/0xAB254 */
            bu->front_figure_damage = (int8_t)bu->hits >> 1;
                                                 /* byte SAR/store 131:—  160:—  com1:0xAB258..0xAB25E */
        }

        bu->Combat_Effects = 0;                  /* 131:—  160:—  com1:0xAB26F */
        bu->Move_Flags &= (uint16_t)~(MV_UNKNOWN_0800 | MV_UNKNOWN_1000);
                                                 /* raw byte AND 0xE7 at +0x17; 131:—  160:—  com1:0xAB275 */
        bu->enchantments = 0;                    /* high/low words 131:—  160:—  com1:0xAB27A/0xAB280 */
        bu->cgx = bu->target_cgx = cgx;           /* 131:—  160:—  com1:0xAB286..0xAB297 */
        bu->cgy = bu->target_cgy = cgy;           /* 131:—  160:—  com1:0xAB28D..0xAB29E */
        bu->move_anim_ctr = 0;                    /* 131:—  160:—  com1:0xAB2A2 */
        bu->Web_HP = 0;                           /* 131:—  160:—  com1:0xAB2A8 */
        bu->Confusion_State = 0;                  /* 131:—  160:—  com1:0xAB2AD */
        bu->outline_magic_realm = 0;              /* 131:—  160:—  com1:0xAB2B2 */
        bu->race = rt_Fantastic_No_Realm;         /* raw 0x15; 131:—  160:—  com1:0xAB2B8 */
        bu->Attribs_1 &= (uint16_t)~USA_UNKNOWN_8000;
                                                 /* raw high-byte AND 0x7F; 131:—  160:—  com1:0xAB2BD */
        bu->Grey_Hits = GREY_HITS_UNINITIALIZED;  /* raw 0xFF sentinel; 131:—  160:—  com1:0xAB2C2 */
        bu->Atk_FigLoss = 0;                      /* 131:—  160:—  com1:0xAB2C7 */
        bu->Moving = 0;                           /* 131:—  160:—  com1:0xAB2CD */
        bu->action = 0;                           /* 131:—  160:—  com1:0xAB2D3 */

        /* CoM patch NOPs occupy [0xAB2D9,0xAB314). */
        u = &_UNITS[bu->unit_idx];               /* 131:—  160:—  com1:0xAB314 */
        u->enchantments = 0;                     /* high/low words 131:—  160:—  com1:0xAB324/0xAB32A */
        /* CoM patch NOPs occupy [0xAB330,0xAB393). */
        u->Level = (int8_t)Calc_Unit_Level(bu->unit_idx);
                                                 /* call/store 131:—  160:—  com1:0xAB393/0xAB3A6 */
        /* CoM patch NOPs occupy [0xAB3AA,0xAB3C3). */
        bu->bufpi = Combat_Figure_Load((uint8_t)u->type,
                                       Battle_Unit_Pict_Open());
                                                 /* calls/store 131:—  160:—  com1:0xAB3C3/0xAB3EB/0xAB401 */
        bu->status = BUS_ACTIVE;                 /* 131:—  160:—  com1:0xAB412 */
        BU_Construct(bu);                        /* 131:—  160:—  com1:0xAB429 */
        BU_Apply_Battlefield_Effects(bu);        /* 131:—  160:—  com1:0xAB442 */
        F468_Post_Raise(raised_battle_unit_idx, cgx, cgy,
                          SPELL_RAISE_DEAD, caster_idx);
                                                 /* five words; call 131:—  160:—  com1:0xAB457 */
    }

cleanup:
    FUN_1278A();                                 /* 131:—  160:—  com1:0xAB45F */
    Combat_Screen_Draw();                        /* 131:—  160:—  com1:0xAB464 */
    PageFlip_FX();                               /* 131:—  160:—  com1:0xAB469 */
    return;                                      /* sole RETF at 131:—  160:—  com1:0xAB473 */
}

/* Source-shaped fragment of Cast_Spell_On_Battle_Unit. The enclosing routine derives
 * player_idx in [bp-6]; JNE at 0x82ED4 and normal fallthrough both reach the next
 * spell comparison at 0x82EEA. */
void com1_raise_dead_dispatch_fragment(int16_t spell_idx, int16_t player_idx,
                                        int16_t caster_idx, int16_t target_cgx,
                                        int16_t target_cgy)
{
    if (spell_idx == SPELL_RAISE_DEAD) {          /* 131:—  160:—  com1:0x82ED0; JNE ->0x82EEA at 0x82ED4 */
        CMB_Raise_Dead(player_idx, caster_idx, target_cgx, target_cgy);
                                                 /* 0418:0048; call 131:—  160:—  com1:0x82EE2 */
    }                                            /* caller cleanup 131:—  160:—  com1:0x82EE7 */
}
#endif

/* =====================================================================================
 * F250.3 Mind Storm / True Sight combat writer fragments.
 * Source-shaped C instruction notation, not a recovered callable signature or emulator.
 * F250.3.mind-truesight.evidence.md owns scope, machine notation and semantic field mapping.
 * Initial/review/revision artifacts remain immutable. Calls are opaque whole-state transitions.
 * Register names denote live machine values; L/LB denote current SS:BP memory, not C locals.
 * W/B denote current segmented memory with 16-bit offset wrap. push16/pop16 use actual stack.
 * BADDR/SADDR/BARG/CALL6 below are notation expansions, not invented game callees.
 * BUILD and TAIL select a source fragment at presentation time, never game runtime tests.
 * Every unqualified address below is shared by 131/160/com1 except explicitly versioned arms
 * and the tails, which are 131/160 only. The evidence ledger fixes per-build coverage.
 * ===================================================================================== */

#define F250_MT_BATTLE_STRIDE               0x006E
#define F250_MT_SPELL_STRIDE                0x0024
#define F250_MT_BU_ATTRIBS1                 0x18
#define F250_MT_BU_COMBAT_EFFECTS           0x22
#define F250_MT_BU_ENCHANTMENTS_LO          0x3A
#define F250_MT_BU_ENCHANTMENTS_HI          0x3C
#define F250_MT_BU_UNKNOWN_07               0x07
#define F250_MT_BU_UNKNOWN_33               0x33
#define F250_MT_BU_UNKNOWN_54               0x54
#define F250_MT_SPELL_REALM                 0x17
#define F250_MT_REALM_SORCERY               1
#define F250_MT_REALM_CHAOS                 2
#define F250_MT_REALM_DEATH                 4
#define F250_MT_SPELL_EFFECT_WORD           0x20
#define F250_MT_SPELL_EFFECT_HI             0x22
#define F250_MT_FRAME_AGGREGATE_UNKNOWN_BIT 0x4000
#define F250_MT_SPECIAL_INDEX_5             0x0005
#define F250_MT_SPECIAL_INDEX_131_160       0x0046
#define F250_MT_SPECIAL_INDEX_COM1          0x004D
#define F250_MT_NEARCALL_INDEX_COM1         0x005E
#define F250_MT_COMBAT_EFFECT_UNKNOWN_0800  0x0800 /* F313.D: BUE_HASTE; special indices 0x46/0x4D are Haste */
#define F250_MT_UNKNOWN_33_VALUE            0x0C
#define F250_MT_UNKNOWN_54_VALUE            0x0004

/* The following four macros define instruction notation only. Their registers, segmented
 * memory lvalues and push/pop/call primitives are abstract machine aliases, not library/game
 * functions. FLAGS effects are implicit. Macro invocations carry the relevant site annotations.
 */
/* BADDR(): actual MOV / MOV / IMUL / LES / ADD sequence */
#define BADDR() do { \
    AX = SI; \
    DX = F250_MT_BATTLE_STRIDE; \
    DX_AX = s16(AX) * s16(DX); \
    ES_BX = far_pointer_at_current_DS(DS_BATTLE_UNITS); \
    BX = u16(BX + AX); \
} while (0)

/* SADDR(): actual MOV / MOV / IMUL / LES / ADD sequence */
#define SADDR() do { \
    AX = DI; \
    DX = F250_MT_SPELL_STRIDE; \
    DX_AX = s16(AX) * s16(DX); \
    ES_BX = far_pointer_at_current_DS(DS_SPELL_DATA_TABLE); \
    BX = u16(BX + AX); \
} while (0)

/* BARG(): separate offset and segment reads, not LES */
#define BARG() do { \
    AX = SI; \
    DX = F250_MT_BATTLE_STRIDE; \
    DX_AX = s16(AX) * s16(DX); \
    DX = DS_word(DS_BATTLE_UNITS); \
    DX = u16(DX + AX); \
    push16(DS_word((DS_BATTLE_UNITS + 2))); \
    push16(DX); \
} while (0)

/* CALL6(): pushes occur in this chronological order */
#define CALL6() do { \
    push16(L(+0x0A)); \
    push16(L(+0x12)); \
    push16(L(-0x06)); \
    push16(DI); \
    push16(L(+0x0E)); \
    push16(L(+0x0C)); \
    opaque_far_call(0x0418, 0x0043); \
    SP = u16(SP + 0x000C); \
} while (0)

/* P1.1 encoded operands for the shared cast-exit fragment below. Address-derived names
 * preserve opaque call semantics. DS_word uses the DS live at the instruction; the existing
 * g_C520 label at DS:C520 is an integration identity, not a DS-preservation claim. */
#define P1_EXIT_FAR_767A0_SELECTOR        0x0318
#define P1_EXIT_FAR_767A0_OFFSET          0x0020
#define P1_EXIT_FAR_6DC3_SELECTOR         0x0008
#define P1_EXIT_FAR_6DC3_OFFSET           0x0503
#define P1_EXIT_FAR_9A8AB_SELECTOR        0x03D0
#define P1_EXIT_FAR_9A8AB_OFFSET          0x004D

/* Analysis wrapper around the two alternative entries, NOT a recovered game function/ABI.
 * Select class14_82451 or class1_15_8262D as the entry; TAIL selects the corresponding old-build
 * expansion. P1.1 supplies the shared exit from 0x82F61 through the actual far-return
 * instructions; its evidence owns that separate extent. The wrapper adds no game call.
 * This C-shaped notation is not a standalone compilable translation: machine aliases are explicit
 * unresolved notation rather than fabricated C ABI contracts for the opaque game calls.
 */
static void F250_MT_fragment_notation(void)
{
class14_82451:
    BADDR();                                  /* 131:0x82451,0x8245C 160:= com1:=; 0x82451–0x8245C */
    if ((W(ES_BX, F250_MT_BU_ATTRIBS1) & USA_IMMUNITY_MAGIC) == 0)       /* 131:0x8245E,0x82464 160:= com1:=; 0x8245E, 0x82464 */
        goto guard_8246E;
    if (DI == F250_MT_SPECIAL_INDEX_5)                         /* 131:0x82466,0x82469 160:= com1:=; 0x82466, 0x82469 */
        goto guard_8246E;
    goto rejected_8261B;                      /* 131:0x8246B 160:= com1:=; 0x8246B */

guard_8246E:
    SADDR();                                  /* 131:0x8246E,0x82479 160:= com1:=; 0x8246E–0x82479 */
    if (B(ES_BX, F250_MT_SPELL_REALM) == F250_MT_REALM_CHAOS)                  /* 131:0x8247B,0x82480 160:= com1:=; 0x8247B, 0x82480 */
        goto aggregate_82496;

    SADDR();                                  /* 131:0x82482,0x8248D 160:= com1:=; 0x82482–0x8248D: reload */
    if (B(ES_BX, F250_MT_SPELL_REALM) != F250_MT_REALM_DEATH)                  /* 131:0x8248F,0x82494 160:= com1:=; 0x8248F, 0x82494 */
        goto guard_824A9;

aggregate_82496:
    AX = L(-0x0C);                           /* 131:0x82496 160:= com1:=; 0x82496 */
    DX = L(-0x0E);                           /* 131:0x82499 160:= com1:=; 0x82499 */
    DX &= 0;                                  /* 131:0x8249C 160:= com1:=; 0x8249C */
    AX &= F250_MT_FRAME_AGGREGATE_UNKNOWN_BIT;                             /* 131:0x8249F 160:= com1:=; 0x8249F */
    DX |= AX;                                 /* 131:0x824A2 160:= com1:=; 0x824A2 */
    if (DX == 0)                             /* 131:0x824A4 160:= com1:=; 0x824A4 */
        goto guard_824A9;
    goto rejected_8261B;                      /* 131:0x824A6 160:= com1:=; 0x824A6 */

guard_824A9:
    SADDR();                                  /* 131:0x824A9,0x824B4 160:= com1:=; 0x824A9–0x824B4: reload */
    if (B(ES_BX, F250_MT_SPELL_REALM) != F250_MT_REALM_SORCERY)                  /* 131:0x824B6,0x824BB 160:= com1:=; 0x824B6, 0x824BB */
        goto accepted_824D5;

    BADDR();                                  /* 131:0x824BD,0x824C8 160:= com1:=; 0x824BD–0x824C8 */
    if ((W(ES_BX, F250_MT_BU_ATTRIBS1) & USA_IMMUNITY_ILLUSION) == 0)       /* 131:0x824CA,0x824D0 160:= com1:=; 0x824CA, 0x824D0 */
        goto accepted_824D5;
    goto rejected_8261B;                      /* 131:0x824D2 160:= com1:=; 0x824D2 */

accepted_824D5:
    CALL6();                                  /* 131:0x824D5..0x824EA 160:= com1:=; pushes 0x824D5–0x824E2;
                                                 call 0x824E5;
                                                 cleanup 0x824EA */

    /* All subsequent state is the opaque call's returned state. */
    BADDR();                                  /* 131:0x824ED,0x824F8 160:= com1:=; 0x824ED–0x824F8 */
    AX = W(ES_BX, F250_MT_BU_COMBAT_EFFECTS);                       /* 131:0x824FA 160:= com1:=; 0x824FA */
    push16(AX);                               /* 131:0x824FE 160:= com1:=; 0x824FE */

    SADDR();                                  /* 131:0x824FF,0x8250A 160:= com1:=; 0x824FF–0x8250A */
    AX = pop16();                             /* 131:0x8250C 160:= com1:=; 0x8250C */
    AX |= W(ES_BX, F250_MT_SPELL_EFFECT_WORD);                      /* 131:0x8250D 160:= com1:=; 0x8250D */
    push16(AX);                               /* 131:0x82511 160:= com1:=; 0x82511 */

    BADDR();                                  /* 131:0x82512,0x8251D 160:= com1:=; 0x82512–0x8251D: reload */
    AX = pop16();                             /* 131:0x8251F 160:= com1:=; 0x8251F */
    W(ES_BX, F250_MT_BU_COMBAT_EFFECTS) = AX;                       /* 131:0x82520 160:= com1:=; 0x82520 */

    if (DI != F250_MT_SPECIAL_INDEX_5)                         /* 131:0x82524,0x82527 160:= com1:=; 0x82524, 0x82527 */
        goto accepted_calls_82560;

    BADDR();                                  /* 131:0x82529,0x82534 160:= com1:=; 0x82529–0x82534 */
    B(ES_BX, F250_MT_BU_UNKNOWN_33) = F250_MT_UNKNOWN_33_VALUE;                    /* 131:0x82536 160:= com1:=; 0x82536 */

    BADDR();                                  /* 131:0x8253B,0x82546 160:= com1:=; 0x8253B–0x82546: reload */
    W(ES_BX, F250_MT_BU_UNKNOWN_54) = F250_MT_UNKNOWN_54_VALUE;                  /* 131:0x82548 160:= com1:=; 0x82548 */

    BADDR();                                  /* 131:0x8254E,0x82559 160:= com1:=; 0x8254E–0x82559: reload */
    B(ES_BX, F250_MT_BU_UNKNOWN_07) = 0;                       /* 131:0x8255B 160:= com1:=; 0x8255B */

accepted_calls_82560:
    opaque_far_call(0x00E0, 0x001A);           /* 131:0x82560 160:= com1:=; 0x82560 */
    opaque_far_call(0x0318, 0x0020);           /* 131:0x82565 160:= com1:=; 0x82565 */
    opaque_far_call(0x0008, 0x0503);           /* 131:0x8256A 160:= com1:=; 0x8256A */

    if (BUILD == COM1)
        goto exit_8262A;                      /* 131:— 160:— com1:0x8256F; 0x8256F: E9 B8 00 */

    goto tail14_8256F;                        /* 131/160 fall-through */

rejected_8261B:
    opaque_far_call(0x00E0, 0x001A);           /* 131:0x8261B 160:= com1:=; 0x8261B */
    opaque_far_call(0x0318, 0x0020);           /* 131:0x82620 160:= com1:=; 0x82620 */
    opaque_far_call(0x0008, 0x0503);           /* 131:0x82625 160:= com1:=; 0x82625 */

exit_8262A:
    goto Resolve_Exit;                      /* 131:0x8262A 160:= com1:=; 0x8262A */

class1_15_8262D:
    CALL6();                                  /* 131:0x8262D..0x82642 160:= com1:=; pushes 0x8262D–0x8263A;
                                                 call 0x8263D;
                                                 cleanup 0x82642 */

    /* DI and all addressing state below are post-call values. */
    if (BUILD == COM1) {
        if (DI != F250_MT_SPECIAL_INDEX_COM1)                     /* 131:— 160:— com1:0x82645,0x82648; 0x82645, 0x82648 */
            goto ordinary_com1_8266B;

        BADDR();                              /* 131:— 160:— com1:0x8264A,0x82655; 0x8264A–0x82655 */
        W(ES_BX, F250_MT_BU_COMBAT_EFFECTS) |= F250_MT_COMBAT_EFFECT_UNKNOWN_0800;             /* 131:— 160:— com1:0x82657; 0x82657 */
        /* 131:— 160:— com1:0x8265D,0x82669; Twelve NOPs: [0x8265D,0x82669). */
        goto calls_826BA;                     /* 131:— 160:— com1:0x82669; 0x82669 */

ordinary_com1_8266B:
        BADDR();                              /* 131:— 160:— com1:0x8266B,0x82676; 0x8266B–0x82676 */
        if (DI != F250_MT_NEARCALL_INDEX_COM1)                     /* 131:— 160:— com1:0x82678,0x8267B; 0x82678, 0x8267B */
            goto ordinary_read_82680;

        opaque_near_call(0x80DEF);            /* 131:— 160:— com1:0x8267D; 0x8267D: E8 6F E7 */

        /* No source-pointer reload follows this call.
           ES:BX, DI, SI, DS, SS, BP, SP, and memory below
           are the returned state, with no preservation assumed. */
        goto ordinary_read_82680;            /* fall-through */
    }

    /* 131 and 160 */
    if (DI != F250_MT_SPECIAL_INDEX_131_160)                         /* 131:0x82645,0x82648 160:= com1:—; 0x82645, 0x82648 */
        goto ordinary_old_82673;

    BADDR();                                  /* 131:0x8264A,0x82655 160:= com1:—; 0x8264A–0x82655 */

    if (BUILD == V131) {
        AX = W(ES_BX, F250_MT_BU_COMBAT_EFFECTS);                  /* 131:0x82657 160:— com1:—; 0x82657 */
        AX |= F250_MT_COMBAT_EFFECT_UNKNOWN_0800;                        /* 131:0x8265B 160:— com1:—; 0x8265B */
        push16(AX);                          /* 131:0x8265E 160:— com1:—; 0x8265E */

        BADDR();                              /* 131:0x8265F,0x8266A 160:— com1:—; 0x8265F–0x8266A: reload */
        AX = pop16();                        /* 131:0x8266C 160:— com1:—; 0x8266C */
        W(ES_BX, F250_MT_BU_COMBAT_EFFECTS) = AX;                  /* 131:0x8266D 160:— com1:—; 0x8266D */
    } else { /* V160 */
        W(ES_BX, F250_MT_BU_COMBAT_EFFECTS) |= F250_MT_COMBAT_EFFECT_UNKNOWN_0800;             /* 131:— 160:0x82657 com1:—; 0x82657 */
        B(ES_BX, F250_MT_BU_UNKNOWN_07) =
            u8(B(ES_BX, F250_MT_BU_UNKNOWN_07) << 1);          /* 131:— 160:0x8265D com1:—; 0x8265D */
        /* Same ES:BX for OR and SHL; no intervening reload.
           Sixteen NOPs: [0x82661,0x82671). */
    }
    goto calls_826BA;                         /* 131:0x82671 160:= com1:—; 0x82671 */

ordinary_old_82673:
    BADDR();                                  /* 131:0x82673,0x8267E 160:= com1:—; 0x82673–0x8267E */

ordinary_read_82680:
    AX = W(ES_BX, F250_MT_BU_ENCHANTMENTS_HI);                       /* 131:0x82680 160:= com1:=; 0x82680 */
    DX = W(ES_BX, F250_MT_BU_ENCHANTMENTS_LO);                       /* 131:0x82684 160:= com1:=; 0x82684 */
    push16(AX);                               /* 131:0x82688 160:= com1:=; 0x82688: source +3C */

    AX = DI;                                  /* 131:0x82689 160:= com1:=; 0x82689 */
    BX = F250_MT_SPELL_STRIDE;                              /* 131:0x8268B 160:= com1:=; 0x8268B */
    push16(DX);                               /* 131:0x8268E 160:= com1:=; 0x8268E: source +3A */
    DX_AX = s16(AX) * s16(BX);                /* 131:0x8268F 160:= com1:=; 0x8268F */
    ES_BX = far_pointer_at_current_DS(DS_SPELL_DATA_TABLE); /* 131:0x82691 160:= com1:=; 0x82691 */
    BX = u16(BX + AX);                        /* 131:0x82695 160:= com1:=; 0x82695 */

    AX = pop16();                             /* 131:0x82697 160:= com1:=; 0x82697: source +3A */
    AX |= W(ES_BX, F250_MT_SPELL_EFFECT_WORD);                      /* 131:0x82698 160:= com1:=; 0x82698 */
    DX = pop16();                             /* 131:0x8269C 160:= com1:=; 0x8269C: source +3C */
    DX |= W(ES_BX, F250_MT_SPELL_EFFECT_HI);                      /* 131:0x8269D 160:= com1:=; 0x8269D */

    push16(AX);                               /* 131:0x826A1 160:= com1:=; 0x826A1: result for +3A */
    AX = SI;                                  /* 131:0x826A2 160:= com1:=; 0x826A2 */
    BX = F250_MT_BATTLE_STRIDE;                              /* 131:0x826A4 160:= com1:=; 0x826A4 */
    push16(DX);                               /* 131:0x826A7 160:= com1:=; 0x826A7: result for +3C */
    DX_AX = s16(AX) * s16(BX);                /* 131:0x826A8 160:= com1:=; 0x826A8 */
    ES_BX = far_pointer_at_current_DS(DS_BATTLE_UNITS); /* 131:0x826AA 160:= com1:=; 0x826AA */
    BX = u16(BX + AX);                        /* 131:0x826AE 160:= com1:=; 0x826AE */

    AX = pop16();                             /* 131:0x826B0 160:= com1:=; 0x826B0: result for +3C */
    W(ES_BX, F250_MT_BU_ENCHANTMENTS_HI) = AX;                       /* 131:0x826B1 160:= com1:=; 0x826B1: FIRST store */
    AX = pop16();                             /* 131:0x826B5 160:= com1:=; 0x826B5: result for +3A */
    W(ES_BX, F250_MT_BU_ENCHANTMENTS_LO) = AX;                       /* 131:0x826B6 160:= com1:=; 0x826B6: SECOND store */

calls_826BA:
    opaque_far_call(0x00E0, 0x001A);           /* 131:0x826BA 160:= com1:=; 0x826BA */
    opaque_far_call(0x0318, 0x0020);           /* 131:0x826BF 160:= com1:=; 0x826BF */
    opaque_far_call(0x0008, 0x0503);           /* 131:0x826C4 160:= com1:=; 0x826C4 */

    if (BUILD == COM1)
        goto Resolve_Exit;                 /* 131:— 160:— com1:0x826C9; 0x826C9: E9 95 08 */

    goto tail1_15_826C9;                      /* 131/160 fall-through */

tail14_8256F:
tail1_15_826C9:
    push16(SI);                               /* 131:0x8256F,0x826C9 160:= com1:—; 0x8256F / 0x826C9 */
    opaque_far_call(0x03E0, 0x003E);           /* 131:0x82570,0x826CA 160:= com1:—; 0x82570 / 0x826CA */
    CX = pop16();                             /* 131:0x82575,0x826CF 160:= com1:—; 0x82575 / 0x826CF */
    L(-0x16) = AX;                            /* 131:0x82576,0x826D0 160:= com1:—; 0x82576 / 0x826D0 */
    L(-0x18) = 0;                             /* 131:0x82579,0x826D3 160:= com1:—; 0x82579 / 0x826D3 */

    BADDR();                                  /* 131:0x8257E,0x82589,0x826D8,0x826E3 160:= com1:—; 0x8257E–0x82589 / 0x826D8–0x826E3 */
    AL = B(ES_BX, F250_MT_BU_UNKNOWN_07);                      /* 131:0x8258B,0x826E5 160:= com1:—; 0x8258B / 0x826E5 */
    AX = sx8(AL);                             /* 131:0x8258F,0x826E9 160:= com1:—; 0x8258F / 0x826E9 */
    if (AX != L(-0x16))                       /* 131:0x82590,0x82593,0x826EA,0x826ED 160:= com1:—; 0x82590,0x82593 / 0x826EA,0x826ED */
        goto unequal;

    L(-0x18) = 1;                             /* 131:0x82595,0x826EF 160:= com1:—; 0x82595 / 0x826EF */
    goto pointer_calls;                       /* 131:0x8259A,0x826F4 160:= com1:—; 0x8259A / 0x826F4 */

unequal:
    BADDR();                                  /* 131:0x8259C,0x825A7,0x826F6,0x82701 160:= com1:—; 0x8259C–0x825A7 / 0x826F6–0x82701 */
    AL = B(ES_BX, F250_MT_BU_UNKNOWN_07);                      /* 131:0x825A9,0x82703 160:= com1:—; 0x825A9 / 0x82703: fresh read */
    AX = sx8(AL);                             /* 131:0x825AD,0x82707 160:= com1:—; 0x825AD / 0x82707 */
    L(-0x16) = AX;                            /* 131:0x825AE,0x82708 160:= com1:—; 0x825AE / 0x82708 */

pointer_calls:
    BARG();                                   /* 131:0x825B1,0x825C2,0x8270B,0x8271C 160:= com1:—; 0x825B1–0x825C2 / 0x8270B–0x8271C */
    opaque_far_call(0x03A0, 0x003E);           /* 131:0x825C3,0x8271D 160:= com1:—; 0x825C3 / 0x8271D */
    CX = pop16();                             /* 131:0x825C8,0x82722 160:= com1:—; 0x825C8 / 0x82722 */
    CX = pop16();                             /* 131:0x825C9,0x82723 160:= com1:—; 0x825C9 / 0x82723 */

    BARG();                                   /* 131:0x825CA..0x825DB,0x82724..0x82735 160:= com1:—;
                                                 fresh post-call addressing */
    opaque_far_call(0x03A0, 0x0052);           /* 131:0x825DC,0x82736 160:= com1:—; 0x825DC / 0x82736 */
    CX = pop16();                             /* 131:0x825E1,0x8273B 160:= com1:—; 0x825E1 / 0x8273B */
    CX = pop16();                             /* 131:0x825E2,0x8273C 160:= com1:—; 0x825E2 / 0x8273C */

    if (TAIL == CLASS1_15)
        L(-0x18) = 0;                         /* 131:0x8273D 160:= com1:—; 0x8273D only */

    if (L(-0x18) != 1)                        /* 131:0x825E3,0x825E7,0x82742,0x82746 160:= com1:—; 0x825E3,0x825E7 / 0x82742,0x82746 */
        goto frame_byte;

    push16(SI);                               /* 131:0x825E9,0x82748 160:= com1:—; 0x825E9 / 0x82748 */
    opaque_far_call(0x03E0, 0x003E);           /* 131:0x825EA,0x82749 160:= com1:—; 0x825EA / 0x82749 */
    CX = pop16();                             /* 131:0x825EF,0x8274E 160:= com1:—; 0x825EF / 0x8274E */
    push16(AX);                               /* 131:0x825F0,0x8274F 160:= com1:—; 0x825F0 / 0x8274F */

    BADDR();                                  /* 131:0x825F1,0x825FC,0x82750,0x8275B 160:= com1:—; 0x825F1–0x825FC / 0x82750–0x8275B */
    AX = pop16();                             /* 131:0x825FE,0x8275D 160:= com1:—; 0x825FE / 0x8275D */
    B(ES_BX, F250_MT_BU_UNKNOWN_07) = u8(AX);                  /* 131:0x825FF,0x8275E 160:= com1:—; 0x825FF / 0x8275E */
    goto tail_done;                           /* 131:0x82603,0x82762 160:= com1:—; 0x82603 / 0x82762 */

frame_byte:
    BADDR();                                  /* 131:0x82605,0x82610,0x82764,0x8276F 160:= com1:—; 0x82605–0x82610 / 0x82764–0x8276F */
    AL = LB(-0x16);                           /* 131:0x82612,0x82771 160:= com1:—; 0x82612 / 0x82771 */
    B(ES_BX, F250_MT_BU_UNKNOWN_07) = AL;                      /* 131:0x82615,0x82774 160:= com1:—; 0x82615 / 0x82774 */

tail_done:
    if (TAIL == CLASS14)
        goto exit_8262A;                      /* 131:0x82619,0x8262A 160:= com1:—; 0x82619, then 0x8262A */
    goto Resolve_Exit;                      /* 131:0x82778 160:= com1:—; class1/15: 0x82778 */

Resolve_Exit:
    /* P1.1 cast-exit bridge. Each opaque far call includes the architectural CS/IP stack
     * pushes and the opaque callee/overlay transition. Following instructions require a
     * return there; no register, segment, stack or memory preservation is promised. */
    opaque_far_call(P1_EXIT_FAR_767A0_SELECTOR, P1_EXIT_FAR_767A0_OFFSET);
                                             /* 131:0x82F61 160:= com1:=; 0318:0020 ->0x767A0 */
    opaque_far_call(P1_EXIT_FAR_6DC3_SELECTOR, P1_EXIT_FAR_6DC3_OFFSET);
                                             /* 131:0x82F66 160:= com1:=; 0008:0503 ->0x6DC3 */
#if BUILD == COM1
    goto p1_exit_82A9C;                       /* 131:— 160:— com1:0x82F6B */
p1_exit_82A9C:
    push16(DS_word(DS_G_C520));
                                             /* 131:— 160:— com1:0x82A9C; live DS word, stack write */
    opaque_far_call(P1_EXIT_FAR_9A8AB_SELECTOR, P1_EXIT_FAR_9A8AB_OFFSET);
                                             /* 131:— 160:— com1:0x82AA0; known Calc_Battlefield_Bonuses */
    CX = pop16();                            /* 131:— 160:— com1:0x82AA5; live stack top, not assumed argument */
#endif
    DI = pop16();                            /* 131:0x82F6B 160:= com1:0x82AA6 */
    SI = pop16();                            /* 131:0x82F6C 160:= com1:0x82AA7 */
    SP = BP;                                 /* 131:0x82F6D 160:= com1:0x82AA8; current BP */
    BP = pop16();                            /* 131:0x82F6F 160:= com1:0x82AAA */
    machine_retf16();                        /* 131:0x82F70 160:= com1:0x82AAB; pop IP then CS, transfer */
}
#undef BADDR
#undef SADDR
#undef BARG
#undef CALL6

/* F325 named composition of the class-14 island above.
 * Record 67 has class 14, Sorcery realm 1 and low effect mask 0x0008. DI is
 * the selected spell index on resolver entry, so it is not the island's
 * special index 5. Magic Immunity refuses at 0x8246B; otherwise Sorcery plus
 * Illusions Immunity refuses at 0x824D2. Record 67 skips the Chaos/Death saved-
 * aggregate guard. Acceptance calls opaque 0418:0043 at 0x824E5 and, with no
 * intervening conditional branch, ORs 0x0008 into Combat_Effects at 0x82520.
 * No resistance roll or resistance-result branch is established here.
 *
 * Success then takes 0x82527 -> 0x82560 and the common calls at 0x82560,
 * 0x82565 and 0x8256A. MoM/CP continue through the byte-+0x07 preservation,
 * BU_Construct (0x825C3) and BU_Apply_Battlefield_Effects (0x825DC), then
 * 0x8262A -> 0x82F61. CoM takes 0x8256F -> 0x8262A -> 0x82F61 instead; P1.1
 * establishes its later 0x82AA0 Calc_Battlefield_Bonuses call and the existing
 * all-slot constructor/battlefield loop at 0x9988B/0x99892. Refusal uses the
 * separate three-call block at 0x8261B/0x82620/0x82625 before the same exit.
 */

/* =====================================================================================
 * F250.3 Warp Creature writer 0428:002A (VROOMM entry 133 slot 2 -> 0xAE020 in every build),
 * called from the resolver's class-5 case (F471_Resolve_Class5, section F471).
 * F250.3.warp.evidence.md owns scope, raw-byte provenance and existing-callee joins.
 * Not standalone compilable C. BUE names match unitcalc.c.
 * ===================================================================================== */
#define BUE_WARPED_ATTACK   0x0080
#define BUE_WARPED_DEFENSE  0x0100
#define BUE_WARPED_RESIST   0x0200
#define F250_W_RETRY_ATTACK  (-1)   /* raw 0xFFFF */
#define F250_W_RETRY_DEFENSE (-2)   /* raw 0xFFFE; also 1.31's initial marker (0xAE028) */
#define F250_W_RETRY_RESIST  (-3)   /* raw 0xFFFD */
#define F250_W_DRAW_FIRST   1
#define F250_W_DRAW_SECOND  2
#define F250_W_DRAW_THIRD   3
#define F250_W_FACES_3      3       /* Random's argument: 131:0xAE02E; 160 and com1: 0xAE048 */
#define F250_W_FACES_2      2       /* Random's argument: 160 and com1: 0xAE063, 0xAE08E */

/* Random is far 00B0:00D8 -> 0x0FFA8 (F6). Combat_Effects is battle-unit +0x22
 * (F250_MT_BU_COMBAT_EFFECTS); _battle_units is DS:0x922A, stride 0x6E. */
void far Warp_Creature_Writer(int16_t target_idx)
{
                                              /* push bp/si/di 131:0xAE020..0xAE024 160:= com1:= */
#if BUILD == MOM131
    int16_t retry;                            /* DI */

    /* SI = target_idx 131:0xAE025 */
    retry = F250_W_RETRY_DEFENSE;             /* 131:0xAE028; jmp to the test at 0xAE02B */
    while (retry < 0) {                       /* signed test 131:0xAE11B,0xAE11D,0xAE11F */
        retry = Random(F250_W_FACES_3);       /* 131:0xAE02E..0xAE03A; call 00B0:00D8 at 0xAE032 */
        if (retry == F250_W_DRAW_FIRST) {     /* 131:0xAE03C,0xAE03F */
            if (_battle_units[target_idx].Combat_Effects & BUE_WARPED_ATTACK)
                                              /* 131:0xAE051..0xAE064 */
                retry = F250_W_RETRY_ATTACK;  /* 131:0xAE066; jmp 0xAE11B at 0xAE069 */
            else
                _battle_units[target_idx].Combat_Effects |= BUE_WARPED_ATTACK;
                                              /* 131:0xAE06B..0xAE08E; jmp 0xAE11B at 0xAE092 */
        } else if (retry == F250_W_DRAW_SECOND) { /* 131:0xAE041,0xAE044 */
            if (_battle_units[target_idx].Combat_Effects & BUE_WARPED_DEFENSE)
                                              /* 131:0xAE095..0xAE0A8 */
                retry = F250_W_RETRY_DEFENSE; /* 131:0xAE0AA; jmp 0xAE11B at 0xAE0AD */
            else
                _battle_units[target_idx].Combat_Effects |= BUE_WARPED_DEFENSE;
                                              /* 131:0xAE0AF..0xAE0D2; jmp 0xAE11B at 0xAE0D6 */
        } else if (retry == F250_W_DRAW_THIRD) {  /* 131:0xAE046,0xAE049,0xAE04B */
            if (_battle_units[target_idx].Combat_Effects & BUE_WARPED_RESIST)
                                              /* 131:0xAE0D8..0xAE0EB */
                retry = F250_W_RETRY_RESIST;  /* 131:0xAE0ED */
            else
                _battle_units[target_idx].Combat_Effects |= BUE_WARPED_RESIST;
                                              /* 131:0xAE0F2..0xAE115 */
        }
        /* Any other result reaches the test without a store (131:0xAE04E): a negative one
         * draws again, a nonnegative one leaves the loop. There is no retry limit. */
    }
#else
    /* CP 1.60 and CoM 1 read the caller's SI, not the pushed argument; eight executed NOPs
     * stand where 1.31 loads it (131:— 160:0xAE025..0xAE02D com1:0xAE025..0xAE02D), and a jump skips the
     * near draw wrapper. Each Random call below goes through that wrapper, which saves ES:BX
     * around far 00B0:00D8 (131:— 160:0xAE02F..0xAE03A, call 0xAE032 com1:0xAE02F..0xAE03A, call 0xAE032). The
     * record's address is computed once (131:— 160:0xAE03B com1:0xAE03B). */
    if (Random(F250_W_FACES_3) == F250_W_DRAW_FIRST
                                              /* 131:— 160:0xAE048,0xAE04B,0xAE04E com1:0xAE048,0xAE04B,0xAE04E */
        && !(_battle_units[target_idx].Combat_Effects & BUE_WARPED_ATTACK))
                                              /* 131:— 160:0xAE053 com1:0xAE053 */
        _battle_units[target_idx].Combat_Effects |= BUE_WARPED_ATTACK;
                                              /* 131:— 160:0xAE05B, jmp 0xAE061 com1:0xAE05B, jmp 0xAE061 */
    else if (Random(F250_W_FACES_2) == F250_W_DRAW_FIRST
                                              /* 131:— 160:0xAE063,0xAE066,0xAE069 com1:0xAE063,0xAE066,0xAE069 */
        && !(_battle_units[target_idx].Combat_Effects & BUE_WARPED_DEFENSE))
                                              /* 131:— 160:0xAE06E com1:0xAE06E */
        _battle_units[target_idx].Combat_Effects |= BUE_WARPED_DEFENSE;
                                              /* 131:— 160:0xAE076, jmp 0xAE07C com1:0xAE076, jmp 0xAE07C */
    else if (!(_battle_units[target_idx].Combat_Effects & BUE_WARPED_RESIST))
                                              /* 131:— 160:0xAE07E com1:0xAE07E */
        _battle_units[target_idx].Combat_Effects |= BUE_WARPED_RESIST;
                                              /* 131:— 160:0xAE086, jmp 0xAE08C com1:0xAE086, jmp 0xAE08C */
    else if ((Random(F250_W_FACES_2) == F250_W_DRAW_FIRST
                                              /* 131:— 160:0xAE08E,0xAE091,0xAE094 com1:0xAE08E,0xAE091,0xAE094 */
              && !(_battle_units[target_idx].Combat_Effects & BUE_WARPED_DEFENSE))
                                              /* 131:— 160:0xAE099, jmp 0xAE0A1 at 0xAE09F com1:0xAE099, jmp 0xAE0A1 at 0xAE09F */
             || (_battle_units[target_idx].Combat_Effects & BUE_WARPED_ATTACK))
                                              /* 131:— 160:0xAE0A9, jmp 0xAE0A1 at 0xAE0AF com1:0xAE0A9, jmp 0xAE0A1 at 0xAE0AF */
        _battle_units[target_idx].Combat_Effects |= BUE_WARPED_DEFENSE;
                                              /* possibly already set; 131:— 160:0xAE0A1, jmp 0xAE0A7 com1:0xAE0A1, jmp 0xAE0A7 */
    else
        _battle_units[target_idx].Combat_Effects |= BUE_WARPED_ATTACK;
                                              /* 131:— 160:0xAE0B1, falls through 0xAE0B7 com1:0xAE0B1, falls through 0xAE0B7 */
    /* CP 1.60 executes 107 NOPs before its epilogue; CoM 1 returns at once.
     * 131:— 160:0xAE0B7..0xAE122 com1:— */
#endif
}                                             /* pop di/si/bp, retf
                                               * 131:0xAE122..0xAE125 160:= com1:0xAE0B7..0xAE0BA */

/* ===========================================================================
 * F250.4 / P1.3 DOS player-target predicates: shared bounded source splice.
 * Canonical evidence: F250.4.dos.evidence.md and P1.3.evidence.md.
 * Existing layout join: DS:922A -> BATTLE_UNIT[], stride6E; +22 Combat_Effects;
 * +18 Attribs_1; mask0008 Illusion Immunity; mask0040 Death Immunity.
 * DS:912C -> spell records, stride24; +17 magic_realm (1 Sorcery,4 Death).
 * These names are existing-source joins, not raw packet inputs.
 * Separate from A32 AI selection, resistance and cast-store routines above.
 * This reference notation is intentionally not standalone compilable C.
 * =========================================================================== */
/* Architectural notation for this source splice:
 * This is source-shaped C over live architectural state, using semantic primitives without implementing an emulator or inventing a game ABI.
 *
 * `AX`, `BX`, `CX`, `DX`, `SI`, `DI`, `BP`, `SP`, and segment registers denote live 16-bit registers. Ordinary assignments change only their destinations. C conditionals, notation macros, labels, and `goto` statements do not themselves change architectural flags.
 *
 * - `U16(x)` reduces an effective offset or value modulo 65536.
 * - `R8`, `R16`, and `W8` access segmented memory, with little-endian words and 16-bit effective offsets. BP-based reads use live `SS`; absolute data reads use live `DS`.
 * - `LES_BX(p)` loads `BX` and `ES` from the far pointer at live `DS:p`, without changing flags.
 * - `ADD16(a,b)` returns the truncated sum and sets `CF,PF,AF,ZF,SF,OF` as 16-bit `ADD`.
 * - `CMP8/16(a,b)` sets those flags as subtraction without storing its result.
 * - `AND16`, `OR16`, and `XOR16` return the truncated result, set `SF,ZF,PF`, clear `CF,OF`, and leave `AF` architecturally undefined.
 * - `TEST16(a,b)` supplies the flag effects of `AND16` without storing a result.
 * - `IMUL_AX(x)` performs signed 16×16 multiplication of pre-instruction `AX` and `x`, writing the full result to `DX:AX`. `CF=OF` indicate failure to fit signed 16 bits; `SF,ZF,AF,PF` are undefined.
 * - `CWD_AX()` sets `DX` to `FFFF` or `0000` according to bit 15 of `AX`, without changing flags.
 * - `PUSH16(v)` evaluates its operand, decrements live `SP` by two, and writes at `SS:SP`. `POP16()` reads there and increments live `SP` by two. Neither changes flags. These are actual memory operations.
 * - `ZF` denotes the current architectural zero flag.
 *
 * `FCALL_AT(site)` performs the far-call entry action: pushes current `CS`, pushes the runtime return offset, and transfers to the encoded target through its applicable runtime mechanism. `NCALL_AT(site,target)` pushes only the runtime return offset and performs the near transfer.
 *
 * Code following an opaque call describes execution **only if its indicated continuation is reached**. No return, preservation, cleanup convention, unchanged memory, or stack restoration is assumed. Every subsequent instruction uses the actual returned state.
 *
 * `EXIT_TO(address)` terminates this partial transcription by transferring into excluded code. It preserves general and segment registers, flags, memory, and stack at the boundary; only control position changes. `FALLTHROUGH_TO(address)` marks the same scope boundary without inventing an executed jump. Internal jumps likewise preserve non-control state.
 *
 * `RETF16()` pops runtime `IP`, then `CS`, and transfers there, with no immediate stack adjustment. File-offset labels are never used as pushed runtime return words.
 */
/* Encoded/resolved FCALL_AT mapping (all builds); every route remains opaque.
 * P1.3 sites 0x864A2/0x864B2/0x864C1/0x864D0/0x864DB use respectively
 * 0048:00E1 / 0000:3C37 / 0000:3BFE / 0000:3BFE / 04A8:002A,
 * the same resolved targets as the corresponding F250.4 calls below.
 * Their continuations are 0x864A7/0x864B7/0x864C6/0x864D5/0x864E0.
 * Runtime return IP = continuation file offset - 0x858B0 in this overlay.
 * FCALL_AT(0x086229): 0048:00E1 -> file0x8211; continuation0x8622E.
 * FCALL_AT(0x086239): 0000:3C37 -> file0x6637; continuation0x8623E.
 * FCALL_AT(0x086248): 0000:3BFE -> file0x65FE; continuation0x8624D.
 * FCALL_AT(0x086257): 0000:3BFE -> file0x65FE; continuation0x8625C.
 * FCALL_AT(0x086262): 04A8:002A -> file0xCF622; continuation0x86267.
 * FCALL_AT(0x0862AE): 0050:09FF -> file0x8C3F; continuation0x862B3.
 * FCALL_AT(0x0862BA): 04A8:002A -> file0xCF622; continuation0x862BF.
 * FCALL_AT(0x0862F0): 04A8:002A -> file0xCF622; continuation0x862F5.
 * FCALL_AT(0x0868D5): 0000:3C37 -> file0x6637; continuation0x868DA.
 * FCALL_AT(0x0868F5): 0048:00E1 -> file0x8211; continuation0x868FA.
 * FCALL_AT(0x086905): 0000:3BFE -> file0x65FE; continuation0x8690A.
 * FCALL_AT(0x086914): 0000:3BFE -> file0x65FE; continuation0x86919.
 * FCALL_AT(0x08691F): 0008:0503 -> file0x6DC3; continuation0x86924.
 * FCALL_AT(0x086928): 0010:002C -> file0x726C; continuation0x8692D.
 * FCALL_AT(0x086935): 0120:5973 -> file0x1E9D3; continuation0x8693A.
 * FCALL_AT(0x086946): 0120:9459 -> file0x224B9; continuation0x8694B.
 * NCALL_AT(0x8691C,0x85B59): near target body+02A9; return maps from0x8691F,
 * body+106F. Explicit preceding PUSH CS remains separate. No callee return inferred.
 */
enum F250_4_Build {
    F250_4_MOM_131,
    F250_4_MOM_160,
    F250_4_COM1
};

enum {
    F250_4_SPELL_STRIDE = 0x24,
    F250_4_TARGET_STRIDE = 0x6E,

    F250_4_SPELL_CLASS_OFFSET = 0x15,
    F250_4_SPELL_REALM_OR_ATTRIBUTE_CLASS_OFFSET = 0x17,
    F250_4_SPELL_MASK_LOW_OFFSET = 0x20,
    F250_4_SPELL_MASK_HIGH_OFFSET = 0x22,

    F250_4_TARGET_ATTRIBUTE_OFFSET = 0x18,
    F250_4_TARGET_ALREADY_FIELD_OFFSET = 0x22,

    F250_4_CLASS_0D = 0x0D,
    F250_4_CLASS_10 = 0x10,
    F250_4_CLASS_0E = 0x0E,

    F250_4_CATEGORY_01 = 0x01,
    F250_4_CATEGORY_04 = 0x04,

    F250_4_ATTRIBUTE_0008 = 0x0008,
    F250_4_ATTRIBUTE_0040 = 0x0040,

    F250_4_SPELL_ID5_EXTERNAL = 0x0005,
    F250_4_SPELL_VERTIGO = SPELL_VERTIGO,/* decimal 53; named binding: F324 */
    F250_4_SPELL_MIND_STORM = 0x0043,    /* decimal 67; conditional binding */
    F250_4_SPELL_SPECIAL_49 = 0x0049,
    F250_4_SPELL_SPECIAL_A2 = 0x00A2,
    F250_4_SPELL_SPECIAL_A7 = 0x00A7,
    /* CoM1-only compare (the patch arm below). SPELLDAT.LBX record 0xAF in CoM1 6.08 is
     * `Syphon Life`, mask 0x00086000 -- dumped in F250.3.overland.evidence.md, "Spell record
     * 0xAF, read directly". The MoM/CP table puts Black Channels at the same index, which is
     * what overland.c:27 names; that constant is read only from the MoM/CP branch, so the two
     * names do not conflict. Left unidentified here because this compare's role in the CoM1
     * patch arm is not reconstructed, not because the index is unknown. */
    F250_4_SPELL_SPECIAL_AF = 0x00AF,

    F250_4_ALREADY_MASK_VERTIGO = 0x0001,
    F250_4_ALREADY_MASK_MIND_STORM = 0x0008,

    F250_4_BUFFER_C7FC = 0xC7FC,
    F250_4_DATA_5B21 = 0x5B21,
    F250_4_DATA_5B38 = 0x5B38,
    F250_4_DATA_5B40 = 0x5B40,
    F250_4_DATA_5B48 = 0x5B48,
    F250_4_DATA_5B5F = 0x5B5F,
    F250_4_DATA_5B6B = 0x5B6B,
};

/* MOV AX,SI; MOV DX,24h; IMUL DX; LES BX,[912Ch]; ADD BX,AX */
#define F250_4_SPELL_VIA_DX() do {                  \
    AX = SI;                                \
    DX = F250_4_SPELL_STRIDE;                      \
    IMUL_AX(DX);                            \
    LES_BX(DS_SPELL_DATA_TABLE);                  \
    BX = ADD16(BX, AX);                      \
} while (0)

/* Each invocation reloads the frame word and the target far pointer. */
#define F250_4_TARGET_VIA_DX() do {                         \
    AX = R16(SS, U16(BP - 0x0C));                    \
    DX = F250_4_TARGET_STRIDE;                             \
    IMUL_AX(DX);                                    \
    LES_BX(DS_BATTLE_UNITS);                         \
    BX = ADD16(BX, AX);                              \
} while (0)

/* MOV/LEA then PUSH: neither instruction changes flags. */
#define F250_4_PAX(value) do { AX = (value); PUSH16(AX); } while (0)
#define F250_4_PFRAME() F250_4_PAX(U16(BP - 0x28))

/* Preserve both actual memory reads and the final CX assignment. */
#define F250_4_POP_CX_TWICE() do { CX = POP16(); CX = POP16(); } while (0)

/*
 * 0x086210–0x086228 and 0x0868DC–0x0868F4. 131:0x086210,0x086228,0x0868DC,0x0868F4 160:= com1:=
 * Pointer offset and segment are separate live memory reads.
 */
#define F250_4_SPELL_RECORD_ARGUMENTS() do {               \
    AX = SI;                                        \
    DX = F250_4_SPELL_STRIDE;                              \
    IMUL_AX(DX);                                    \
    DX = R16(DS, DS_SPELL_DATA_TABLE);                    \
    DX = ADD16(DX, AX);                              \
    PUSH16(R16(DS, DS_SPELL_DATA_TABLE + 2));             \
    PUSH16(DX);                                     \
    AX = XOR16(AX, AX);                              \
    PUSH16(AX);                                     \
    F250_4_PFRAME();                                       \
} while (0)


/* P1.3 uses the same live architectural notation. Additional primitives:
 * W16 writes a word with the same segmented/wrapping rules as R16.
 * AL/CL are low-byte register aliases; CBW_AX sign-extends AL to AX without flags.
 * SHL16 is x86 SHL including flags; XCHG16 exchanges two words without flags;
 * NOP_BYTES(n) represents n literal one-byte NOPs. SF/OF/CF are live flags.
 * New entries are labels, not recovered function boundaries. Existing L86128,
 * L8675C, L868C9 and L8692E remain the sole common class/return bodies.
 * DS:9EC2 is _UNITS (stride20); the battle +30 word selects it. Source naming
 * joins: unitcalc.c constructor/enchantment reads; F250.3 writer field layout.
 * Frame P1_3_FRAME_MASK_FROM_S22 is the assembled HIGH word despite its address;
 * P1_3_FRAME_MASK_FROM_S20 is LOW. All three builds have the same composition.
 */
enum {
    P1_3_UNIT_RECORD_SHIFT      = 0x05,
    P1_3_G_C8A6               = 0xC8A6,   /* g_C8A6 */
    P1_3_COMBAT_GRID_ROWS     = 0xC524,   /* _combat_grid_rows */

    P1_3_FRAME_COORD_ROW_UNKNOWN_0A   = 0x0A,
    P1_3_FRAME_COORD_ADD_UNKNOWN_08   = 0x08,
    P1_3_FRAME_SELECTED              = -0x0C,
    P1_3_FRAME_MASK_FROM_S22          = -0x10,
    P1_3_FRAME_MASK_FROM_S20          = -0x12,
    P1_3_FRAME_UNKNOWN_MINUS_28      = -0x28,
    P1_3_FRAME_T_WORD_UNKNOWN_05      = -0x2A,

    P1_3_BU_RACE                 = 0x0B,
    P1_3_BU_ITEM_ENCHANTMENTS_LO                 = 0x2C,
    P1_3_BU_ITEM_ENCHANTMENTS_HI                 = 0x2E,
    P1_3_BU_UNIT_IDX      = 0x30,
    P1_3_BU_CONTROLLER_IDX                 = 0x35,
    P1_3_UNIT_TYPE                 = 0x05,
    P1_3_UNIT_ENCHANTMENTS_LO                 = 0x18,
    P1_3_UNIT_ENCHANTMENTS_HI                 = 0x1A,
    P1_3_SPELL_CLASS_UNKNOWN_01       = 0x01,
    P1_3_SPELL_CLASS_UNKNOWN_0F       = 0x0F,
    P1_3_SPELL_HOLY_WEAPON_ID         = 0x007C,
    P1_3_HOLY_WEAPON_MASK_WORD_20     = 0x0000,
    P1_3_HOLY_WEAPON_MASK_WORD_22     = 0x0080,

    /* g_C8A6 values: TARGET_TYPE_* (top of file) */
    P1_3_SELECTED_REPLACEMENT_UNKNOWN_63 = 0x0063,
    P1_3_SPELL_ID_UNKNOWN_1F = 0x1F,
    P1_3_SPELL_ID_UNKNOWN_3E = 0x3E,
    P1_3_SPELL_ID_UNKNOWN_3F = 0x3F,
    P1_3_SPELL_ID_UNKNOWN_40 = 0x40,
    P1_3_SPELL_ID_UNKNOWN_45 = 0x45,
    P1_3_SPELL_ID_UNKNOWN_49 = 0x49,
    P1_3_SPELL_ID_UNKNOWN_51 = 0x51,
    P1_3_SPELL_ID_UNKNOWN_63 = 0x63,
    P1_3_SPELL_ID_UNKNOWN_7A = 0x7A,
    P1_3_SPELL_ID_UNKNOWN_7D = 0x7D,
    P1_3_SPELL_ID_UNKNOWN_83 = 0x83,
    P1_3_SPELL_ID_UNKNOWN_86 = 0x86,
    P1_3_SPELL_ID_UNKNOWN_8A = 0x8A,
    P1_3_SPELL_ID_UNKNOWN_94 = 0x94,
    P1_3_SPELL_ID_UNKNOWN_A4 = 0xA4,
    P1_3_SPELL_ID_UNKNOWN_A8 = 0xA8,
    P1_3_SPELL_ID_UNKNOWN_AC = 0xAC,
    P1_3_SPELL_ID_UNKNOWN_B5 = 0xB5,
    P1_3_SPELL_ID_UNKNOWN_CC = 0xCC
};

#define P1_3_FRAME(d) R16(SS, U16(BP + (d)))
#define P1_3_WRITE_FRAME(d,v) W16(SS, U16(BP + (d)), (v))
#define P1_3_LOAD_BU_PLUS_AX() do { \
    LES_BX(DS_BATTLE_UNITS); \
    BX = ADD16(BX, AX); \
} while (0)
#define P1_3_SELECT_UNIT() do { \
    AX = R16(ES, U16(BX + P1_3_BU_UNIT_IDX)); \
    CL = P1_3_UNIT_RECORD_SHIFT; \
    AX = SHL16(AX, CL); \
    LES_BX(DS_UNITS); \
    BX = ADD16(BX, AX); \
} while (0)

/* Analysis wrapper only. Each build shares the same address-entry splice. */
void F250_4_supplied_player_target_slices(void)
{
#if BUILD == MOM131
    const enum F250_4_Build build = F250_4_MOM_131;
#elif BUILD == CP160
    const enum F250_4_Build build = F250_4_MOM_160;
#else
    const enum F250_4_Build build = F250_4_COM1;
#endif
L86128:
    /* 0x086128–0x08613A: first class probe, all builds. */ /* 131:0x086128,0x08613A 160:= com1:= */
    F250_4_SPELL_VIA_DX();
    CMP8(R8(ES, U16(BX + F250_4_SPELL_CLASS_OFFSET)), F250_4_CLASS_0D);
    if (ZF)
        goto L86167;

    if (build == F250_4_MOM_131) {
        /* 0x08613C–0x086147: second multiply and pointer reload. */ /* 131:0x08613C,0x086147 160:— com1:— */
        F250_4_SPELL_VIA_DX();
    } else {
        /* 0x08613C–0x086142: MoM 1.60 and CoM1. */ /* 131:— 160:0x08613C,0x086142 com1:0x08613C,0x086142 */
        CMP16(SI, F250_4_SPELL_SPECIAL_A7);
        if (ZF)
            goto L86142;

        /* Executed NOPs: 0x086145, 0x086146, 0x086147, 0x086148. */ /* 131:— 160:0x086145,0x086146,0x086147,0x086148 com1:0x086145,0x086146,0x086147,0x086148 */
        /* ES:BX remains the first probe's pointer. */
    }

    /* 0x086149–0x08614E */ /* 131:0x086149,0x08614E 160:= com1:= */
    CMP8(R8(ES, U16(BX + F250_4_SPELL_CLASS_OFFSET)), F250_4_CLASS_10);
    if (ZF)
        goto L86167;

    if (build != F250_4_COM1) {
        /* 0x086150–0x08615B: MoM 1.31 and MoM 1.60 reload. */ /* 131:0x086150,0x08615B 160:= com1:— */
        F250_4_SPELL_VIA_DX();
    } else {
        /* 0x086150–0x086154: CoM1 patch. */ /* 131:— 160:— com1:0x086150,0x086154 */
        CMP16(SI, F250_4_SPELL_SPECIAL_AF);
        if (ZF)
            goto L86142;

        /* Executed NOPs: every byte 0x086156–0x08615C inclusive. */ /* 131:— 160:— com1:0x086156,0x08615C */
        /* ES:BX still comes from the first probe. */
    }

    /* 0x08615D–0x086164 */ /* 131:0x08615D,0x086164 160:= com1:= */
    CMP8(R8(ES, U16(BX + F250_4_SPELL_CLASS_OFFSET)), F250_4_CLASS_0E);
    if (ZF)
        goto L86167;
    goto L862F6;                         /* JMP at 0x086164 */ /* 131:0x086164 160:= com1:= */

L86142:
    /*
     * JMP 0x086142 -> 0x0862D4, present only in MoM 1.60/CoM1. 131:— 160:0x086142,0x0862D4 com1:0x086142,0x0862D4
     * CoM1's JE at 0x086154 reaches this same jump. 131:— 160:— com1:0x086154
     */
    goto L862D4;

L86167:
    /* 0x086167–0x08616A */ /* 131:0x086167,0x08616A 160:= com1:= */
    CMP16(SI, F250_4_SPELL_ID5_EXTERNAL);
    if (!ZF)
        goto L861DE;

    /*
     * Boundary at 0x08616C is fallthrough, not an executed jump. 131:0x08616C 160:= com1:=
     * The spell-5 body [0x08616C,0x0861DE) is section F662 below; it always leaves through 0x0862F6.
     */
    FALLTHROUGH_TO(0x08616C); /* 131:0x08616C 160:= com1:= */

L861DE:
    /* 0x0861DE–0x0861EA */ /* 131:0x0861DE,0x0861EA 160:= com1:= */
    F250_4_TARGET_VIA_DX();

    /* 0x0861EC–0x086201 */ /* 131:0x0861EC,0x086201 160:= com1:= */
    AX = R16(ES, U16(BX + F250_4_TARGET_ALREADY_FIELD_OFFSET));
    CWD_AX();
    PUSH16(AX);                         /* original target word */
    AX = SI;
    BX = F250_4_SPELL_STRIDE;
    PUSH16(DX);                         /* its sign extension */
    IMUL_AX(BX);
    LES_BX(DS_SPELL_DATA_TABLE);
    BX = ADD16(BX, AX);
    AX = POP16();                       /* sign-extension word */
    DX = POP16();                       /* original target word */

    /* 0x086202–0x08620C */ /* 131:0x086202,0x08620C 160:= com1:= */
    DX = AND16(DX, R16(ES, U16(BX + F250_4_SPELL_MASK_LOW_OFFSET)));
    AX = AND16(AX, R16(ES, U16(BX + F250_4_SPELL_MASK_HIGH_OFFSET)));
    DX = OR16(DX, AX);
    if (ZF)
        goto L8626B;

    /* 0x08620E: local clear before any opaque call. */ /* 131:0x08620E 160:= com1:= */
    DI = XOR16(DI, DI);

    /* 0x086210–0x08622E */ /* 131:0x086210,0x08622E 160:= com1:= */
    F250_4_SPELL_RECORD_ARGUMENTS();
    FCALL_AT(0x086229); /* 131:0x086229 160:= com1:= */
    SP = ADD16(SP, 0x0008);

    /* 0x086231–0x08623F */ /* 131:0x086231,0x08623F 160:= com1:= */
    F250_4_PAX(F250_4_DATA_5B48);
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x086239); /* 131:0x086239 160:= com1:= */
    F250_4_POP_CX_TWICE();

    /* 0x086240–0x08624E */ /* 131:0x086240,0x08624E 160:= com1:= */
    F250_4_PFRAME();
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x086248); /* 131:0x086248 160:= com1:= */
    F250_4_POP_CX_TWICE();

    /* 0x08624F–0x08625D */ /* 131:0x08624F,0x08625D 160:= com1:= */
    F250_4_PAX(F250_4_DATA_5B5F);
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x086257); /* 131:0x086257 160:= com1:= */
    F250_4_POP_CX_TWICE();

    /* 0x08625E–0x086268 */ /* 131:0x08625E,0x086268 160:= com1:= */
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x086262); /* 131:0x086262 160:= com1:= */
    CX = POP16();
    goto L862F6;

L8626B:
    if (build == F250_4_COM1) {
        /* Executed NOPs: 0x08626B, 0x08626C. */ /* 131:— 160:— com1:0x08626B,0x08626C */
        CMP16(SI, F250_4_SPELL_SPECIAL_49);     /* 0x08626D */ /* 131:— 160:— com1:0x08626D */
        if (ZF)
            goto L862C0;                /* JE at 0x086270 */ /* 131:— 160:— com1:0x086270 */

        CMP16(SI, F250_4_SPELL_SPECIAL_A2);     /* 0x086272 */ /* 131:— 160:— com1:0x086272 */
        if (ZF)
            goto L862F6;                /* JE at 0x086276 */ /* 131:— 160:— com1:0x086276 */

        /*
         * No spell-pointer reload here.
         * ES:BX remains from 0x0861FA–0x0861FE. 131:— 160:— com1:0x0861FA,0x0861FE
         * The incoming zero-overlap path contains no opaque call.
         */
    } else {
        /* 0x08626B–0x086276: MoM 1.31 and MoM 1.60. */ /* 131:0x08626B,0x086276 160:= com1:— */
        F250_4_SPELL_VIA_DX();
    }

    /* 0x086278–0x08627D */ /* 131:0x086278,0x08627D 160:= com1:= */
    CMP8(R8(ES, U16(BX + F250_4_SPELL_REALM_OR_ATTRIBUTE_CLASS_OFFSET)),
         F250_4_CATEGORY_01);
    if (!ZF)
        goto L862C0;

    /* 0x08627F–0x086293 */ /* 131:0x08627F,0x086293 160:= com1:= */
    F250_4_TARGET_VIA_DX();
    TEST16(R16(ES, U16(BX + F250_4_TARGET_ATTRIBUTE_OFFSET)),
           F250_4_ATTRIBUTE_0008);
    if (ZF)
        goto L862C0;

    /* 0x086295–0x0862AD */ /* 131:0x086295,0x0862AD 160:= com1:= */
    DI = XOR16(DI, DI);
    F250_4_PAX(0x0096);
    F250_4_PAX(0x0001);
    F250_4_PAX(0x0049);
    F250_4_PAX(F250_4_BUFFER_C7FC);
    AX = XOR16(AX, AX);
    PUSH16(AX);
    F250_4_PAX(F250_4_DATA_5B40);

    /* 0x0862AE–0x0862BF */ /* 131:0x0862AE,0x0862BF 160:= com1:= */
    FCALL_AT(0x0862AE); /* 131:0x0862AE 160:= com1:= */
    SP = ADD16(SP, 0x000C);
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x0862BA); /* 131:0x0862BA 160:= com1:= */
    CX = POP16();

    /*
     * Fallthrough after opaque calls.
     * Do not cache SI, DS, BP, DI, segments, or pointer/data memory.
     */

L862C0:
    /* 0x0862C0–0x0862D2 */ /* 131:0x0862C0,0x0862D2 160:= com1:= */
    F250_4_SPELL_VIA_DX();
    CMP8(R8(ES, U16(BX + F250_4_SPELL_REALM_OR_ATTRIBUTE_CLASS_OFFSET)),
         F250_4_CATEGORY_04);
    if (!ZF)
        goto L862F6;

L862D4:
    /*
     * 0x0862D4–0x0862E8. 131:0x0862D4,0x0862E8 160:= com1:=
     * Also reached directly by the patched A7/AF routes.
     */
    F250_4_TARGET_VIA_DX();
    TEST16(R16(ES, U16(BX + F250_4_TARGET_ATTRIBUTE_OFFSET)),
           F250_4_ATTRIBUTE_0040);
    if (ZF)
        goto L862F6;

    /* 0x0862EA–0x0862F5 */ /* 131:0x0862EA,0x0862F5 160:= com1:= */
    DI = XOR16(DI, DI);
    F250_4_PAX(F250_4_DATA_5B6B);
    FCALL_AT(0x0862F0); /* 131:0x0862F0 160:= com1:= */
    CX = POP16();

L862F6:
    /* JMP at 0x0862F6; skipped interval is not executed. */ /* 131:0x0862F6 160:= com1:= */
    goto L8675C;

L8675C:
    /* JMP at 0x08675C; skipped interval is not executed. */ /* 131:0x08675C 160:= com1:= */
    goto L868C9;

L868C9:
    /* 0x0868C9–0x0868CB: test current DI. */ /* 131:0x0868C9,0x0868CB 160:= com1:= */
    DI = OR16(DI, DI);
    if (!ZF)
        goto L8692E;

    /* 0x0868CD–0x0868DB */ /* 131:0x0868CD,0x0868DB 160:= com1:= */
    F250_4_PAX(F250_4_DATA_5B21);
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x0868D5); /* 131:0x0868D5 160:= com1:= */
    F250_4_POP_CX_TWICE();

    /* 0x0868DC–0x0868FA: use actual state after the preceding call. */ /* 131:0x0868DC,0x0868FA 160:= com1:= */
    F250_4_SPELL_RECORD_ARGUMENTS();
    FCALL_AT(0x0868F5); /* 131:0x0868F5 160:= com1:= */
    SP = ADD16(SP, 0x0008);

    /* 0x0868FD–0x08690B */ /* 131:0x0868FD,0x08690B 160:= com1:= */
    F250_4_PFRAME();
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x086905); /* 131:0x086905 160:= com1:= */
    F250_4_POP_CX_TWICE();

    /* 0x08690C–0x08691A */ /* 131:0x08690C,0x08691A 160:= com1:= */
    F250_4_PAX(F250_4_DATA_5B38);
    F250_4_PAX(F250_4_BUFFER_C7FC);
    FCALL_AT(0x086914); /* 131:0x086914 160:= com1:= */
    F250_4_POP_CX_TWICE();

    /* 0x08691B and 0x08691C are two distinct instructions. */ /* 131:0x08691B,0x08691C 160:= com1:= */
    PUSH16(CS);
    NCALL_AT(0x08691C, 0x085B59); /* 131:0x08691C 160:= com1:= */

    /* Only if control reaches 0x08691F, with actual live state. */ /* 131:0x08691F 160:= com1:= */
    FCALL_AT(0x08691F); /* 131:0x08691F 160:= com1:= */

    /* 0x086924–0x08692D */ /* 131:0x086924,0x08692D 160:= com1:= */
    F250_4_PAX(build == F250_4_MOM_131 ? 0x0002 : 0x0001);
    FCALL_AT(0x086928); /* 131:0x086928 160:= com1:= */
    CX = POP16();

L8692E:
    /* 0x08692E–0x086932: independently retest current DI. */ /* 131:0x08692E,0x086932 160:= com1:= */
    DI = OR16(DI, DI);
    if (!ZF)
        goto L86935;

    EXIT_TO(0x085D68);                   /* JMP at 0x086932 */ /* 131:0x086932 160:= com1:= */

L86935:
    /* 0x086935 */ /* 131:0x086935 160:= com1:= */
    FCALL_AT(0x086935); /* 131:0x086935 160:= com1:= */

    if (build == F250_4_MOM_131) {
        /* 0x08693A–0x086945: three MOV AX / PUSH AX pairs. */ /* 131:0x08693A,0x086945 160:— com1:— */
        F250_4_PAX(0x0002);
        F250_4_PAX(0x0318);
        F250_4_PAX(0x0020);
    } else {
        /* 0x08693A–0x086944: MoM 1.60 and CoM1. */ /* 131:— 160:0x08693A,0x086944 com1:0x08693A,0x086944 */
        W8(DS, DS_G_9282, 0x00);
        PUSH16(0x0002);
        PUSH16(0x0318);
        PUSH16(0x0020);

        /*
         * DS is live after call 0x086935. 131:— 160:0x086935 com1:0x086935
         * Immediate pushes leave AX and flags unchanged.
         */
    }

    /* 0x086946–0x08694E */ /* 131:0x086946,0x08694E 160:= com1:= */
    FCALL_AT(0x086946); /* 131:0x086946 160:= com1:= */
    SP = ADD16(SP, 0x0006);
    AX = R16(SS, U16(BP - 0x0C));

    /* 0x086951: explicit jump to the next instruction. */ /* 131:0x086951 160:= com1:= */
    goto L86953;

L86953:
    /* 0x086953–0x086958: preserve exact epilogue order. */ /* 131:0x086953,0x086958 160:= com1:= */
    DI = POP16();
    SI = POP16();
    SP = BP;
    BP = POP16();
    RETF16(); /* terminal machine transfer; no fallthrough to P1.3 */

    /* P1.3 Holy Weapon target-admission entries; evidence: P1.3.evidence.md.
     * Live SI=124/class15/mask and DI=0 at L85E82 are bounded entry premises.
     * Excluded arms export the actual state; returning opaque calls are conditional.
     */

#if (BUILD == MOM131)
L85C70:
    W16(DS, P1_3_G_C8A6, TARGET_TYPE_OWN_NORMAL); /*131:0x85C70 160:— com1:—*/
    EXIT_TO(0x85D0E);  /*131:0x85C76 160:— com1:—*/
#endif

#if (BUILD == MOM131) || (BUILD == COM1)
L85D63:
    DI = XOR16(DI, DI);  /*131:0x85D63 160:— com1:0x85D63*/
    goto L8692E;  /*131:0x85D65 160:— com1:0x85D65*/
#endif

#if (BUILD == CP160)
L85D9E:
    DI = XOR16(DI, DI);  /*131:— 160:0x85D9E com1:—*/
    FALLTHROUGH_TO(0x85DA0); /* extent-end fallthrough, not an added instruction */
#endif

L85E82:
    BX = P1_3_FRAME(P1_3_FRAME_COORD_ROW_UNKNOWN_0A);  /*131:0x85E82 160:= com1:=*/
    BX = R16(DS, BX);  /*131:0x85E85 160:= com1:=*/
    BX = SHL16(BX, 1);  /*131:0x85E87 160:= com1:=*/
    AX = R16(DS, BX + P1_3_COMBAT_GRID_ROWS);  /*131:0x85E89 160:= com1:=*/
    BX = P1_3_FRAME(P1_3_FRAME_COORD_ADD_UNKNOWN_08);  /*131:0x85E8D 160:= com1:=*/
    AX = ADD16(AX, R16(DS, BX));  /*131:0x85E90 160:= com1:=*/
    BX = AX;  /*131:0x85E92 160:= com1:=*/
    AL = R8(DS, BX);  /*131:0x85E94 160:= com1:=*/
    CBW_AX();  /*131:0x85E96 160:= com1:=*/
    P1_3_WRITE_FRAME(P1_3_FRAME_SELECTED, AX);  /*131:0x85E97 160:= com1:=*/
    CMP16(P1_3_FRAME(P1_3_FRAME_SELECTED), 0);  /*131:0x85E9A 160:= com1:=*/
    if ((SF == OF)) goto L85EA3;  /*131:0x85E9E 160:= com1:=*/
    goto L8675F;  /*131:0x85EA0 160:= com1:=*/

L85EA3:
    F250_4_TARGET_VIA_DX();  /*131:[0x85EA3,0x85EB1) 160:= com1:=*/
    P1_3_SELECT_UNIT();  /*131:[0x85EB1,0x85EBF) 160:= com1:=*/
    AX = R16(ES, BX + P1_3_UNIT_ENCHANTMENTS_HI);  /*131:0x85EBF 160:= com1:=*/
    DX = R16(ES, BX + P1_3_UNIT_ENCHANTMENTS_LO);  /*131:0x85EC3 160:= com1:=*/
    PUSH16(AX);  /*131:0x85EC7 160:= com1:=*/

#if (BUILD == COM1)
    AX = R16(ES, BX + P1_3_UNIT_TYPE); /* word from T */  /*131:— 160:— com1:0x85EC8*/
    P1_3_WRITE_FRAME(P1_3_FRAME_T_WORD_UNKNOWN_05, AX);  /*131:— 160:— com1:0x85ECC*/
    NOP_BYTES(24);  /*131:— 160:— com1:[0x85ECF,0x85EE7)*/
#endif

    AX = P1_3_FRAME(P1_3_FRAME_SELECTED);  /*131:0x85EC8 160:= com1:0x85EE7*/
    BX = F250_4_TARGET_STRIDE;  /*131:0x85ECB 160:= com1:0x85EEA*/
    PUSH16(DX);  /*131:0x85ECE 160:= com1:0x85EED*/
    IMUL_AX(BX);  /*131:0x85ECF 160:= com1:0x85EEE*/
    P1_3_LOAD_BU_PLUS_AX();  /*131:[0x85ED1,0x85ED7) 160:= com1:[0x85EF0,0x85EF6)*/
    AX = POP16(); /* saved T.word[18] */  /*131:0x85ED7 160:= com1:0x85EF6*/
    AX = OR16(AX, R16(ES, BX + P1_3_BU_ITEM_ENCHANTMENTS_LO));  /*131:0x85ED8 160:= com1:0x85EF7*/
    DX = POP16(); /* saved T.word[1A] */  /*131:0x85EDC 160:= com1:0x85EFB*/
    DX = OR16(DX, R16(ES, BX + P1_3_BU_ITEM_ENCHANTMENTS_HI));  /*131:0x85EDD 160:= com1:0x85EFC*/

#if (BUILD == COM1)
    XCHG16(DX, AX); /* flags unchanged */  /*131:— 160:— com1:0x85F00*/
#else
    PUSH16(AX);  /*131:0x85EE1 160:= com1:—*/
    AX = P1_3_FRAME(P1_3_FRAME_SELECTED);  /*131:0x85EE2 160:= com1:—*/
    BX = F250_4_TARGET_STRIDE;  /*131:0x85EE5 160:= com1:—*/
    PUSH16(DX);  /*131:0x85EE8 160:= com1:—*/
    IMUL_AX(BX);  /*131:0x85EE9 160:= com1:—*/
    P1_3_LOAD_BU_PLUS_AX();  /*131:[0x85EEB,0x85EF1) 160:= com1:—*/
    AX = POP16(); /* saved accumulated DX */  /*131:0x85EF1 160:= com1:—*/
    DX = POP16(); /* saved accumulated AX */  /*131:0x85EF2 160:= com1:—*/
#endif

    DX = OR16(DX, R16(ES, BX + F250_MT_BU_ENCHANTMENTS_LO));  /*131:0x85EF3 160:= com1:0x85F01*/
    AX = OR16(AX, R16(ES, BX + F250_MT_BU_ENCHANTMENTS_HI));  /*131:0x85EF7 160:= com1:0x85F05*/
    P1_3_WRITE_FRAME(P1_3_FRAME_MASK_FROM_S22, AX);  /*131:0x85EFB 160:= com1:0x85F09*/
    P1_3_WRITE_FRAME(P1_3_FRAME_MASK_FROM_S20, DX);  /*131:0x85EFE 160:= com1:0x85F0C*/

#if (BUILD == MOM131) || (BUILD == CP160)
    F250_4_TARGET_VIA_DX();  /*131:[0x85F01,0x85F0F) 160:= com1:—*/
#endif
    /* Existing controller context, joined on the actual ES:BX from above. */
L85F0F:
    CMP8(R8(ES, BX + P1_3_BU_CONTROLLER_IDX), HUMAN_PLAYER);  /*131:0x85F0F 160:= com1:=*/
    if (!ZF) goto L85F19;  /*131:0x85F14 160:= com1:=*/
    goto L862F9;  /*131:0x85F16 160:= com1:=*/

L85F19:
#if (BUILD == CP160)
    AX = R16(DS, P1_3_G_C8A6);  /*131:— 160:0x85F19 com1:—*/
    CMP8(AL, TARGET_TYPE_UNKNOWN_1E); /*131:— 160:0x85F1C com1:—*/
    if (ZF) goto L85F2E;  /*131:— 160:0x85F1E com1:—*/
    CMP8(AL, TARGET_TYPE_UNKNOWN_02); /*131:— 160:0x85F20 com1:—*/
    if (ZF) goto L85F2E;  /*131:— 160:0x85F22 com1:—*/
    CMP8(AL, TARGET_TYPE_OWN_UNIT);  /*131:— 160:0x85F24 com1:—*/
    if ((SF == OF)) goto L868C9; /* signed AL */  /*131:— 160:0x85F26 com1:—*/
    CMP8(AL, TARGET_TYPE_ENEMY_UNIT); /*131:— 160:0x85F2A com1:—*/
#else
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_ENEMY_UNIT); /*131:0x85F19 160:— com1:0x85F19*/
    if (ZF) goto L85F2E;  /*131:0x85F1E 160:— com1:0x85F1E*/
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_02); /*131:0x85F20 160:— com1:0x85F20*/
    if (ZF) goto L85F2E;  /*131:0x85F25 160:— com1:0x85F25*/
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_1E); /*131:0x85F27 160:— com1:0x85F27*/
#endif
    if (!ZF) goto L85F31;  /*131:0x85F2C 160:= com1:=*/
L85F2E:
    DI = 1;  /*131:0x85F2E 160:= com1:=*/

L85F31:
    /* A32 context supplies the old-build equality gate; CP's JL is P1.3. */
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_ENEMY_NORMAL); /*131:0x85F31 160:= com1:=*/
#if (BUILD == CP160)
    if ((SF != OF)) goto L85F50; /* signed word */  /*131:— 160:0x85F36 com1:—*/
#else
    if (!ZF) goto L85F50;  /*131:0x85F36 160:— com1:0x85F36*/
#endif
    F250_4_TARGET_VIA_DX();  /*131:[0x85F38,0x85F46) 160:= com1:=*/
    CMP8(R8(ES, BX + P1_3_BU_RACE), RACE_FIRST_FANTASTIC);  /*131:0x85F46 160:= com1:=*/
    if ((SF == OF)) goto L85F50;  /*131:0x85F4B 160:= com1:=*/
    DI = 1;  /*131:0x85F4D 160:= com1:=*/

L85F50:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_49);  /*131:0x85F50 160:= com1:=*/
    if (!ZF) goto L85FC5;  /*131:0x85F53 160:= com1:=*/
    EXIT_TO(0x85F55); /* excluded fallthrough */

L85FC5:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_40);  /*131:0x85FC5 160:= com1:=*/
    if (!ZF) goto L8603A;  /*131:0x85FC8 160:= com1:=*/
    EXIT_TO(0x85FCA); /* excluded fallthrough */

L8603A:
#if (BUILD == COM1)
    goto L8689A;  /*131:— 160:— com1:0x8603A*/
L8603D:
#endif
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_7A);  /*131:0x8603A 160:= com1:0x8603D*/

#if (BUILD == MOM131)
    if (!ZF) goto L86094;  /*131:0x8603D 160:— com1:—*/
    EXIT_TO(0x8603F);
#elif (BUILD == CP160)
    if (ZF) EXIT_TO(0x8604D);  /*131:— 160:0x8603D com1:—*/
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_86);  /*131:— 160:0x8603F com1:—*/
    if (!ZF) goto L86094;  /*131:— 160:0x86043 com1:—*/
    EXIT_TO(0x86045);
#else
    if (ZF) EXIT_TO(0x86048);  /*131:— 160:— com1:0x86040*/
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_86);  /*131:— 160:— com1:0x86042*/
    if (!ZF) goto L86094;  /*131:— 160:— com1:0x86046*/
    EXIT_TO(0x86048);
#endif

L86094:
    CMP16(SI, F250_4_SPELL_ID5_EXTERNAL);  /*131:0x86094 160:= com1:=*/
    if (!ZF) goto L860DA;  /*131:0x86097 160:= com1:=*/
    EXIT_TO(0x86099); /* spell-5 body [0x86099,0x860DA): section F662; falls through to 0x860DA */

L860DA:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_51);  /*131:0x860DA 160:= com1:=*/
    if (!ZF) goto L86128; /* supplied class context */  /*131:0x860DD 160:= com1:=*/
    EXIT_TO(0x860DF);

L862F9:
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_OWN_UNIT);  /*131:0x862F9 160:= com1:=*/
    if (ZF) goto L8630E;  /*131:0x862FE 160:= com1:=*/
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_02); /*131:0x86300 160:= com1:=*/
    if (ZF) goto L8630E;  /*131:0x86305 160:= com1:=*/
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_1E); /*131:0x86307 160:= com1:=*/
    if (!ZF) goto L86311;  /*131:0x8630C 160:= com1:=*/
L8630E:
    DI = 1;  /*131:0x8630E 160:= com1:=*/

L86311:
#if (BUILD == COM1)
    F250_4_TARGET_VIA_DX();  /*131:— 160:— com1:[0x86311,0x8631F)*/
    P1_3_SELECT_UNIT();  /*131:— 160:— com1:[0x8631F,0x8632D)*/
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_OWN_NORMAL); /*131:— 160:— com1:0x8632D*/
    if (!ZF) goto L8633E;  /*131:— 160:— com1:0x86332*/
    CMP8(R8(ES, BX + P1_3_UNIT_TYPE), COM1_UNITTYPE_NORMAL_CEILING);  /*131:— 160:— com1:0x86334*/
    if (!CF) goto L8633E; /* unsigned byte */  /*131:— 160:— com1:0x86339*/
    DI = 1;  /*131:— 160:— com1:0x8633B*/
L8633E:
    NOP_BYTES(7);  /*131:— 160:— com1:[0x8633E,0x86345)*/
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_OWN_HERO); /*131:— 160:— com1:0x86345*/
    if (!ZF) goto L86356;  /*131:— 160:— com1:0x8634A*/
    EXIT_TO(0x8634C);
#else
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_OWN_NORMAL); /*131:0x86311 160:= com1:—*/
    if (!ZF) goto L86330;  /*131:0x86316 160:= com1:—*/
    F250_4_TARGET_VIA_DX();  /*131:[0x86318,0x86326) 160:= com1:—*/
    CMP8(R8(ES, BX + P1_3_BU_RACE), RACE_FIRST_FANTASTIC);  /*131:0x86326 160:= com1:—*/
    if ((SF == OF)) goto L86330; /* signed byte */  /*131:0x8632B 160:= com1:—*/
    DI = 1;  /*131:0x8632D 160:= com1:—*/
L86330:
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_OWN_HERO); /*131:0x86330 160:= com1:—*/
    if (!ZF) goto L8635D;  /*131:0x86335 160:= com1:—*/
    EXIT_TO(0x86337);
#endif

#if (BUILD == COM1)
L86356:
    NOP_BYTES(1);  /*131:— 160:— com1:0x86356*/
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_CC);  /*131:— 160:— com1:0x86357*/
    if (ZF) EXIT_TO(0x86368);  /*131:— 160:— com1:0x8635B*/
#endif

L8635D:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_7D);  /*131:0x8635D 160:= com1:=*/
#if (BUILD == COM1)
    if (ZF) EXIT_TO(0x86368);  /*131:— 160:— com1:0x86360*/
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_94);  /*131:— 160:— com1:0x86362*/
    if (!ZF) goto L863C5;  /*131:— 160:— com1:0x86366*/
    EXIT_TO(0x86368);
#else
    if (!ZF) goto L863C5;  /*131:0x86360 160:= com1:—*/
    EXIT_TO(0x86362);
#endif

L863C5:
    F250_4_SPELL_VIA_DX();  /*131:[0x863C5,0x863D2) 160:= com1:=*/
    CMP8(R8(ES, BX + F250_4_SPELL_CLASS_OFFSET), P1_3_SPELL_CLASS_UNKNOWN_01);  /*131:0x863D2 160:= com1:=*/
    if (ZF) goto L863F0;  /*131:0x863D7 160:= com1:=*/
    F250_4_SPELL_VIA_DX();  /*131:[0x863D9,0x863E6) 160:= com1:=*/
    CMP8(R8(ES, BX + F250_4_SPELL_CLASS_OFFSET), P1_3_SPELL_CLASS_UNKNOWN_0F);  /*131:0x863E6 160:= com1:=*/
    if (ZF) goto L863F0;  /*131:0x863EB 160:= com1:=*/
    goto L8675C;  /*131:0x863ED 160:= com1:=*/

L863F0:
#if (BUILD == COM1)
    CMP16(SI, F250_MT_SPECIAL_INDEX_COM1);  /*131:— 160:— com1:0x863F0*/
#else
    CMP16(SI, F250_MT_SPECIAL_INDEX_131_160);  /*131:0x863F0 160:= com1:—*/
#endif
    if (!ZF) goto L86468;  /*131:0x863F3 160:= com1:=*/
    EXIT_TO(0x863F5);

L86468:
    F250_4_SPELL_VIA_DX();  /*131:[0x86468,0x86475) 160:= com1:=*/
    AX = P1_3_FRAME(P1_3_FRAME_MASK_FROM_S22);  /*131:0x86475 160:= com1:=*/
    DX = P1_3_FRAME(P1_3_FRAME_MASK_FROM_S20);  /*131:0x86478 160:= com1:=*/
    DX = AND16(DX, R16(ES, BX + F250_4_SPELL_MASK_LOW_OFFSET));  /*131:0x8647B 160:= com1:=*/
    AX = AND16(AX, R16(ES, BX + F250_4_SPELL_MASK_HIGH_OFFSET));  /*131:0x8647F 160:= com1:=*/
    DX = OR16(DX, AX);  /*131:0x86483 160:= com1:=*/
    if (ZF) goto L864E4;  /*131:0x86485 160:= com1:=*/

    DI = XOR16(DI, DI);  /*131:0x86487 160:= com1:=*/
    AX = SI;  /*131:0x86489 160:= com1:=*/
    DX = F250_4_SPELL_STRIDE;  /*131:0x8648B 160:= com1:=*/
    IMUL_AX(DX);  /*131:0x8648E 160:= com1:=*/
    DX = R16(DS, DS_SPELL_DATA_TABLE);  /*131:0x86490 160:= com1:=*/
    DX = ADD16(DX, AX);  /*131:0x86494 160:= com1:=*/
    PUSH16(R16(DS, (DS_SPELL_DATA_TABLE + 2)));  /*131:0x86496 160:= com1:=*/
    PUSH16(DX);  /*131:0x8649A 160:= com1:=*/
    AX = XOR16(AX, AX);  /*131:0x8649B 160:= com1:=*/
    PUSH16(AX);  /*131:0x8649D 160:= com1:=*/
    AX = U16(BP + P1_3_FRAME_UNKNOWN_MINUS_28); /* LEA: flags unchanged */  /*131:0x8649E 160:= com1:=*/
    PUSH16(AX);  /*131:0x864A1 160:= com1:=*/
    FCALL_AT(0x864A2);  /*131:0x864A2 160:= com1:=*/

L864A7: /* only actual arrival here establishes this continuation */
    SP = ADD16(SP, 8);  /*131:0x864A7 160:= com1:=*/
    AX = F250_4_DATA_5B48;  /*131:0x864AA 160:= com1:=*/
    PUSH16(AX);  /*131:0x864AD 160:= com1:=*/
    AX = F250_4_BUFFER_C7FC;  /*131:0x864AE 160:= com1:=*/
    PUSH16(AX);  /*131:0x864B1 160:= com1:=*/
    FCALL_AT(0x864B2);  /*131:0x864B2 160:= com1:=*/

L864B7:
    CX = POP16();  /*131:0x864B7 160:= com1:=*/
    CX = POP16();  /*131:0x864B8 160:= com1:=*/
    AX = U16(BP + P1_3_FRAME_UNKNOWN_MINUS_28); /* actual current BP */  /*131:0x864B9 160:= com1:=*/
    PUSH16(AX);  /*131:0x864BC 160:= com1:=*/
    AX = F250_4_BUFFER_C7FC;  /*131:0x864BD 160:= com1:=*/
    PUSH16(AX);  /*131:0x864C0 160:= com1:=*/
    FCALL_AT(0x864C1);  /*131:0x864C1 160:= com1:=*/

L864C6:
    CX = POP16();  /*131:0x864C6 160:= com1:=*/
    CX = POP16();  /*131:0x864C7 160:= com1:=*/
    AX = F250_4_DATA_5B5F;  /*131:0x864C8 160:= com1:=*/
    PUSH16(AX);  /*131:0x864CB 160:= com1:=*/
    AX = F250_4_BUFFER_C7FC;  /*131:0x864CC 160:= com1:=*/
    PUSH16(AX);  /*131:0x864CF 160:= com1:=*/
    FCALL_AT(0x864D0);  /*131:0x864D0 160:= com1:=*/

L864D5:
    CX = POP16();  /*131:0x864D5 160:= com1:=*/
    CX = POP16();  /*131:0x864D6 160:= com1:=*/
    AX = F250_4_BUFFER_C7FC;  /*131:0x864D7 160:= com1:=*/
    PUSH16(AX);  /*131:0x864DA 160:= com1:=*/
    FCALL_AT(0x864DB);  /*131:0x864DB 160:= com1:=*/

L864E0:
    CX = POP16();  /*131:0x864E0 160:= com1:=*/
    goto L8675C; /* actual state, including unconstrained DI */  /*131:0x864E1 160:= com1:=*/

L864E4:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_63);  /*131:0x864E4 160:= com1:=*/
    if (!ZF) goto L86529;  /*131:0x864E7 160:= com1:=*/
    EXIT_TO(0x864E9);

L86529:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_A4);  /*131:0x86529 160:= com1:=*/
    if (!ZF) goto L8656F;  /*131:0x8652D 160:= com1:=*/
    EXIT_TO(0x8652F);

L8656F:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_83);  /*131:0x8656F 160:= com1:=*/
    if (!ZF) goto L865B6;  /*131:0x86573 160:= com1:=*/
    EXIT_TO(0x86575);

L865B6:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_45);  /*131:0x865B6 160:= com1:=*/
    if (!ZF) goto L865FC;  /*131:0x865B9 160:= com1:=*/
    EXIT_TO(0x865BB);

L865FC:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_8A);  /*131:0x865FC 160:= com1:=*/
    if (!ZF) goto L86643;  /*131:0x86600 160:= com1:=*/
    EXIT_TO(0x86602);

L86643:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_3E);  /*131:0x86643 160:= com1:=*/
    if (!ZF) goto L86689;  /*131:0x86646 160:= com1:=*/
    EXIT_TO(0x86648);

L86689:
#if (BUILD == COM1)
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_A8);  /*131:— 160:— com1:0x86689*/
#else
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_B5);  /*131:0x86689 160:= com1:—*/
#endif
    if (!ZF) goto L866D0;  /*131:0x8668D 160:= com1:=*/
    EXIT_TO(0x8668F);

L866D0:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_3F);  /*131:0x866D0 160:= com1:=*/
    if (!ZF) goto L86716;  /*131:0x866D3 160:= com1:=*/
    EXIT_TO(0x866D5);

L86716:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_1F);  /*131:0x86716 160:= com1:=*/
    if (!ZF) goto L8675C;  /*131:0x86719 160:= com1:=*/
    EXIT_TO(0x8671B);

L8675F:
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_01); /*131:0x8675F 160:= com1:=*/
    if (ZF) goto L8676D;  /*131:0x86764 160:= com1:=*/
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_02); /*131:0x86766 160:= com1:=*/
    if (!ZF) goto L86775;  /*131:0x8676B 160:= com1:=*/
L8676D:
    DI = 1;  /*131:0x8676D 160:= com1:=*/
    P1_3_WRITE_FRAME(P1_3_FRAME_SELECTED, P1_3_SELECTED_REPLACEMENT_UNKNOWN_63);  /*131:0x86770 160:= com1:=*/

L86775:
#if (BUILD == MOM131)
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_05); /*131:0x86775 160:— com1:—*/
    if (ZF) EXIT_TO(0x8677F);  /*131:0x8677A 160:— com1:—*/
    goto L8681F;  /*131:0x8677C 160:— com1:—*/
#else
    CMP8(R8(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_05); /*131:— 160:0x86775 com1:0x86775*/
    if (ZF) EXIT_TO(0x86786);  /*131:— 160:0x8677A com1:0x8677A*/
    CMP8(R8(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_04); /*131:— 160:0x8677C com1:0x8677C*/
    if (ZF) EXIT_TO(0x86791);  /*131:— 160:0x86781 com1:0x86781*/
    goto L86898;  /*131:— 160:0x86783 com1:0x86783*/
#endif

#if (BUILD == MOM131)
L8681F:
    CMP16(R16(DS, P1_3_G_C8A6), TARGET_TYPE_UNKNOWN_04); /*131:0x8681F 160:— com1:—*/
    if (ZF) EXIT_TO(0x86829);  /*131:0x86824 160:— com1:—*/
    goto L868C9;  /*131:0x86826 160:— com1:—*/
#endif

#if (BUILD == CP160)
L86898:
    NOP_BYTES(45);  /*131:— 160:[0x86898,0x868C5) com1:—*/
    goto L868C9;  /*131:— 160:0x868C5 com1:—*/
#endif

#if (BUILD == COM1)
L86898:
    goto L868BB;  /*131:— 160:— com1:0x86898*/

L8689A:
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_AC);  /*131:— 160:— com1:0x8689A*/
    if (ZF) EXIT_TO(0x868A5);  /*131:— 160:— com1:0x8689E*/
    CMP16(SI, P1_3_SPELL_ID_UNKNOWN_49);  /*131:— 160:— com1:0x868A0*/
    goto L868B8; /* EB 13: unconditional, not guarded by that CMP */  /*131:— 160:— com1:0x868A3*/

L868B8:
    goto L8603D;  /*131:— 160:— com1:0x868B8*/
    /* The flags from 0x868A0 are unused on this route;
       0x8603D overwrites them with CMP SI,0x7A. */

L868BB:
    NOP_BYTES(10);  /*131:— 160:— com1:[0x868BB,0x868C5)*/
    goto L868C9;  /*131:— 160:— com1:0x868C5*/
#endif


}

#undef P1_3_FRAME
#undef P1_3_WRITE_FRAME
#undef P1_3_LOAD_BU_PLUS_AX
#undef P1_3_SELECT_UNIT
#undef F250_4_SPELL_VIA_DX
#undef F250_4_TARGET_VIA_DX
#undef F250_4_PAX
#undef F250_4_PFRAME
#undef F250_4_POP_CX_TWICE
#undef F250_4_SPELL_RECORD_ARGUMENTS

/* Analysis wrapper only; shares the machine-state primitives and constants above. */
void F272_3_supplied_class1_producer(void)
{
    /* F272.3-source class-1 producer entry; table/data binding and reused
     * dispatcher/shared-tail context: F272.3-source.evidence.md. This is a
     * local type write, not a preservation or final-admission claim.
     */
#if (BUILD == MOM131)
L85C67:
    W16(DS, P1_3_G_C8A6, TARGET_TYPE_OWN_UNIT); /*131:0x85C67 160:— com1:—*/
    EXIT_TO(0x85D0E); /*131:0x85C6D 160:— com1:—*/
#else
L85C60:
    AL = TARGET_TYPE_OWN_UNIT; /*131:— 160:0x85C60 com1:0x85C60; AH/flags unchanged*/
    EXIT_TO(0x85C66); /*131:— 160:0x85C62 com1:0x85C62; existing shared store tail*/
#endif

}

/* ===========================================================================
 * F662 -- MoM 1.31 player target screen, the two spell-index-5 (Web) bodies that the
 * F250.4/P1.3 splice above leaves at EXIT_TO(0x86099) and FALLTHROUGH_TO(0x08616C).
 * Method B merge; ledgers, trace and conditions: F662.web.evidence.md.
 * SI is the live spell index, DI the live admission flag tested at 0x868C9, and
 * [bp-0x0C] the selected battle-unit index. The far calls are opaque whole-state
 * transitions; their operands are listed in push order. A refusal is the DI = 0 store;
 * that DI is still 0 at 0x868C9 assumes the opaque calls between preserve it.
 * ======================================================================== */
#if (BUILD == MOM131)
#define F662_UA_NONCORPOREAL        0x0800  /* BATTLE_UNIT.Abilities; unitcalc.c UA_NONCORPOREAL; refusal text MESSAGE.LBX 0x47; test 131:0x860A7 */
#define F662_SPELL_WEB              0x0005  /* SPELLDAT record 5 "Web"; cmp si,5 131:0x86094, 0x86167 */
#define F662_MESSAGE_LBX_NAME       0x5B40  /* DS string "message" 131:0x860C4 */
#define F662_MESSAGE_ENTRY_0        0x0000  /* push 0 131:0x860C1 */
#define F662_MESSAGE_REC_NONCORP_WEB 0x0047 /* MESSAGE.LBX record 0x47 "Non-Corporeal creatures are not affected by Web" 131:0x860B9 */
#define F662_MESSAGE_ARG_UNKNOWN_1  0x0001  /* push 1 131:0x860B5 */
#define F662_MESSAGE_REC_SIZE       0x0096  /* push 0x96; MESSAGE.LBX record size 150 131:0x860B1 */
#define F662_ARG_UNKNOWN_0          0x0000  /* push 0 131:0x86195 */
#define F662_NAME_BUFFER_BP         (-0x28) /* lea ax,[bp-0x28] 131:0x86198 */
/* Frame notation: the word at SS:[BP+d] of the target screen's activation, and its offset. */
#define F662_FRAME_WORD(d)          (*(int16_t _ss *)(_BP + (d)))
#define F662_FRAME_ADDR(d)          ((uint16_t)(_BP + (d)))
#define F662_DS_WORD(a)             (*(uint16_t near *)(a))

void F662_target_screen_web_bodies(void)
{
L86094:
    if (SI != F662_SPELL_WEB)                                       /* 131:0x86094..0x86097 */
        goto L860DA;
    if ((_battle_units[(int16_t)F662_FRAME_WORD(-0x0C)].Abilities & F662_UA_NONCORPOREAL) == 0)
        goto L860DA;                                                /* 131:0x86099..0x860AD */
    DI = 0;                                                         /* 131:0x860AF */
    opaque_far_call(0x0050, 0x09FF, F662_MESSAGE_REC_SIZE, F662_MESSAGE_ARG_UNKNOWN_1,
                    F662_MESSAGE_REC_NONCORP_WEB, F250_4_BUFFER_C7FC,
                    F662_MESSAGE_ENTRY_0, F662_MESSAGE_LBX_NAME);   /* 131:0x860B1..0x860CD, call 0x860C8 */
    opaque_far_call(0x04A8, 0x002A, F250_4_BUFFER_C7FC);           /* 131:0x860D0..0x860D9, call 0x860D4 */
    /* falls through to the spell-0x51 probe at 0x860DA (P1.3 splice above) */
L860DA:
    ;

L86167:
    /* Reached from the class filter for SPELLDAT +0x15 = 0x0D, 0x10 or 0x0E. */
    if (SI != F662_SPELL_WEB)                                       /* 131:0x86167..0x8616A */
        goto L861DE;
    if ((int8_t)_battle_units[(int16_t)F662_FRAME_WORD(-0x0C)].Web_HP > 0) { /* 131:0x8616C..0x8617F */
        DI = 0;                                                     /* 131:0x86181 */
        opaque_far_call(0x0048, 0x00E1,
                        F662_DS_WORD(DS_SPELL_DATA_TABLE + 2),
                        (uint16_t)(F662_DS_WORD(DS_SPELL_DATA_TABLE) + SI * F250_4_SPELL_STRIDE),
                        F662_ARG_UNKNOWN_0,
                        F662_FRAME_ADDR(F662_NAME_BUFFER_BP));          /* 131:0x86183..0x861A1, call 0x8619C */
        opaque_far_call(0x0000, 0x3C37, F250_4_DATA_5B48,
                        F250_4_BUFFER_C7FC);                        /* 131:0x861A4..0x861B2, call 0x861AC */
        opaque_far_call(0x0000, 0x3BFE, F662_FRAME_ADDR(F662_NAME_BUFFER_BP),
                        F250_4_BUFFER_C7FC);                        /* 131:0x861B3..0x861C1, call 0x861BB */
        opaque_far_call(0x0000, 0x3BFE, F250_4_DATA_5B5F,
                        F250_4_BUFFER_C7FC);                        /* 131:0x861C2..0x861D0, call 0x861CA */
        opaque_far_call(0x04A8, 0x002A, F250_4_BUFFER_C7FC);       /* 131:0x861D1..0x861DA, call 0x861D5 */
    }
    /* Both outcomes skip the existing-effect test and the realm tests at 0x861DE..0x862F6. */
    goto L862F6;                                                    /* 131:0x861DB; 0x862F6 -> 0x8675C -> 0x868C9 */
L861DE:     /* C3 in the splice above */
L862F6:     /* the join, 0x862F6 -> 0x8675C */
    ;
}
#endif

/* ===========================================================================
 * F313.D -- DOS Haste named player cast (MoM 1.31, CP 1.60, CoM 1).
 * Method B merge: body adopted from the revised Claude derivation and checked
 * against the revised GPT derivation; both agree on every result below. This is a
 * self-contained analysis unit over byte-packed local views (F313_ prefix), not
 * the shared s_BATTLE_UNIT declarations. Haste is record/live index 0x46 in MoM/CP
 * and 0x4D in CoM 1. Player admission tests only Combat_Effects & 0x0800 on the
 * selected battle unit; the resolver ORs that immediate into Combat_Effects
 * (131:0x8266D  160:0x82657  com1:0x82657); CP 1.60 also doubles byte +0x07
 * (160:0x8265D). Ledgers, provenance and limits: F313.D.evidence.md.
 * ======================================================================== */
/* ===================================================================== */
/*  F313.D — DOS Haste named player cast                                  */
/*  (1) Player selection: class-1 producer; admission 0x862F9..0x86959.   */
/*  (2) Automatic/AI selection 0378:0020: OPAQUE, not reconstructed.      */
/*  (3) Resolver 0x81DBE: 131/160 entry, class-1 case, exits;             */
/*      resolver prefix 0418:0043 (0xAAE11).                              */
/* ===================================================================== */



#define F313_OFFSET_ASSERT(T, f, off) \
    typedef char assert_##T##_##f[(offsetof(T, f) == (off)) ? 1 : -1]
#define F313_SIZE_ASSERT(T, sz) \
    typedef char assert_size_##T[(sizeof(T) == (sz)) ? 1 : -1]


/* ---- fixed DS offsets ---- */
#define DS_TABLE_9136        0x9136   /* far ptr (0x81F14) */
#define DS_TABLE_9F50        0x9F50   /* near words; raw disp bytes 50 9F (= -0x60B0) */
#define DS_UNKNOWN_C7FC      0xC7FC   /* buffer passed to the message helpers */
#define STR_UNKNOWN_5B21     0x5B21
#define STR_UNKNOWN_5B38     0x5B38
#define STR_UNKNOWN_5B40     0x5B40
#define STR_UNKNOWN_5B48     0x5B48
#define STR_UNKNOWN_5B5F     0x5B5F

/* ---- strides (raw multiply immediates) ---- */
#define SPELL_DATA_SIZE      0x24     /* 0x81F4E, 0x863C7, 0xAAE1E */
#define BATTLE_UNIT_SIZE     0x6E     /* 0x81DDD, 0x8264C, 0x863F8 */
#define UNIT_ROW_SHIFT       5        /* 0x20-byte rows: mov cl,5; shl (0x81E01) */
#define TABLE_9136_ROW_SIZE  0x32     /* 131:0x81F0F  160:0x81EAA */
#define TBL9F50_ROW_BYTES    0x4C8    /* 131:0x81EB8  160:0x81E95 */
#define TBL9F50_SUB_BYTES    0x1C     /* 131:0x81EAF  160:0x81E8C */
#define TBL9F50_WORD(byte_off) (*(int16_t near *)(DS_TABLE_9F50 + (byte_off)))

/* ---- resolver argument 2 ([bp+0xA]) and loop values ---- */
#define ARG0A_CONTROLLER_BASE    0x14   /* cmp ..,0x14 0x81DCC; add ax,0xFFEC 0x81DD5 */
#define ARG0A_TABLE_LOOP_LIMIT   0x13   /* cmp ..,0x13 0x81E57 */
#define SLOT_LOOP_COUNT          3      /* 0x81F25, 0x81F46 */
#define TBL9F50_LIMIT_NEG1       (-1)   /* raw 0xFFFF: cmp ..,-1; jle 131:0x81EC9 */
#define UNIT_UNKNOWN_06_LIMIT_FF (-1)   /* raw byte 0xFF signed: 0x81E7C, 0x86353, com1 0x8634C */
#define SPELLDAT_CLASS_TABLE_MAX 0x17   /* cmp bx,0x17; jbe 0x81F60 */

/* ---- F313_SPELL_DATA class byte (+0x15) ---- */
#define SPELLDAT_CLASS_UNKNOWN_01 0x01  /* Haste; 0x863D2; table word 0x82F73 */
#define SPELLDAT_CLASS_UNKNOWN_0A 0x0A  /* 0xAAE29 */
#define SPELLDAT_CLASS_UNKNOWN_0F 0x0F  /* 0x863E6 */
#define SPELLDAT_CLASS_UNKNOWN_13 0x13  /* 0xAAE57 */
#define SPELLDAT_CLASS_UNKNOWN_15 0x15  /* 131:0xAAE40  com1:0xAAE4D */

/* ---- spell indices (zero-based SPELLDAT record index) ---- */
#define SPELL_IDX_HASTE_131_160 0x46    /* record 70: 0x863F0, 0x82645 */
#define SPELL_IDX_HASTE_COM1    0x4D    /* record 77: 0x863F0, 0x82645 */
#if BUILD == COM1
#define spl_Haste SPELL_IDX_HASTE_COM1
#else
#define spl_Haste SPELL_IDX_HASTE_131_160
#endif
#define SPELL_IDX_UNKNOWN_0B 0x0B       /* 0xAAEED */
#define SPELL_IDX_UNKNOWN_0D 0x0D       /* 0xAAE8F */
#define SPELL_IDX_UNKNOWN_44 0x44       /* com1 0xAAE35 */
#define SPELL_IDX_UNKNOWN_45 0x45       /* com1 0xAAE3A (substitute) */
#define SPELL_IDX_UNKNOWN_53 0x53       /* 0xAAE8A */
#define SPELL_IDX_UNKNOWN_5B 0x5B       /* 0xAAEAD */
#define SPELL_IDX_UNKNOWN_5E 0x5E       /* com1 0x82678 */
#define SPELL_IDX_UNKNOWN_60 0x60       /* 0xAAE85 */
#define SPELL_IDX_UNKNOWN_68 0x68       /* 0xAAE94 */
#define SPELL_IDX_UNKNOWN_7D 0x7D       /* 0x8635D */
#define SPELL_IDX_UNKNOWN_89 0x89       /* 0xAAE61 */
#define SPELL_IDX_UNKNOWN_94 0x94       /* com1 0x86362 */
#define SPELL_IDX_UNKNOWN_C3 0xC3       /* 0xAAE6A */
#define SPELL_IDX_UNKNOWN_CC 0xCC       /* com1 0x86357 */
#define ARG_0430_004D_UNKNOWN_23 0x23   /* mov ax,0x23 0xAAEB2 */

/* ---- DS:C8A6 target-type codes: TARGET_TYPE_* (top of file) ---- */

/* ---- F313_BATTLE_UNIT.Combat_Effects (+0x22) ---- */
#define CE_HASTE 0x0800   /* 131:0x8265B  160/com1:0x82657; test 0x86403 */

/* ---- non-Haste selector values ---- */
#define BU_UNKNOWN_0B_LIMIT_0F       0x0F   /* 0x86326 */
#define BU_UNKNOWN_0B_PROBE_131_160  0x14   /* 0x86370 */
#define BU_UNKNOWN_0B_PROBE_COM1     0x15   /* com1 0x86376 */
#define UNIT_UNKNOWN_05_LIMIT_97     0x97   /* com1 0x86334 */
#define UNIT_UNKNOWN_05_AE           0xAE   /* com1 0x8638B */
#define UNIT_UNKNOWN_05_A5           0xA5   /* com1 0x86392 */
#define UNIT_UNKNOWN_17_BIT_20       0x20   /* 0x86393; com1 0x86399 */

/* ---- opaque-call immediates ---- */
#define ARG_0010_002C_131 2             /* 131 mov ax,2 at 0x86924 */
#define ARG_0010_002C_160 1             /* 160/com1 mov ax,1 at 0x86924 */
#if BUILD == MOM131
#define ARG_0010_002C ARG_0010_002C_131
#else
#define ARG_0010_002C ARG_0010_002C_160
#endif
#define ARG_9459_0 0x20
#define ARG_9459_1 0x318
#define ARG_9459_2 2
#define ARG_09FF_3 0x4A
#define ARG_09FF_4 1
#define ARG_09FF_5 0x96

/* ---- layouts: byte-packed, padded, offsets asserted ---- */
#pragma pack(1)
typedef struct {                        /* SPELLDAT record, 0x24 */
    char     name[0x13];                /* +0x00  "Haste" + NULs (data bytes) */
    uint8_t  UNKNOWN_13;                /* +0x13 */
    uint8_t  UNKNOWN_14;                /* +0x14 */
    int8_t   spell_class;               /* +0x15  packet: class byte */
    uint8_t  UNKNOWN_16;                /* +0x16 */
    uint8_t  UNKNOWN_17;                /* +0x17  packet: realm; unread here */
    uint8_t  UNKNOWN_18;                /* +0x18 */
    uint8_t  UNKNOWN_19;                /* +0x19 */
    uint16_t UNKNOWN_1A;                /* +0x1A */
    uint16_t UNKNOWN_1C;                /* +0x1C */
    uint16_t UNKNOWN_1E;                /* +0x1E */
    uint16_t effect_lo;                 /* +0x20  OR-ed into BU +0x3A (0x82698) */
    uint16_t effect_hi;                 /* +0x22  OR-ed into BU +0x3C (0x8269D) */
} F313_SPELL_DATA;

typedef struct {                        /* 0x6E */
    uint8_t  pad_00[0x07];
    int8_t   move_byte_07;              /* +0x07  packet: unnamed movement byte */
    uint8_t  pad_08[0x03];
    int8_t   UNKNOWN_0B;                /* +0x0B */
    uint8_t  pad_0C[0x16];
    uint16_t Combat_Effects;            /* +0x22 */
    uint8_t  pad_24[0x08];
    uint16_t UNKNOWN_2C;                /* +0x2C  low word of prologue union */
    uint16_t UNKNOWN_2E;                /* +0x2E  high word of prologue union */
    int16_t  UNKNOWN_30;                /* +0x30  used as ((F313_UNIT far *)_UNITS) row index (shl 5) */
    uint8_t  pad_32[0x03];
    int8_t   controller_idx;            /* +0x35 */
    uint8_t  pad_36[0x04];
    uint16_t enchantments_lo;           /* +0x3A */
    uint16_t enchantments_hi;           /* +0x3C */
    uint8_t  pad_3E[0x30];
} F313_BATTLE_UNIT;

typedef struct {                        /* ((F313_UNIT far *)_UNITS) row, 0x20 */
    uint8_t  pad_00[0x03];
    uint8_t  UNKNOWN_03;                /* +0x03  CP 1.60 0x9F50 row selector (0x81E8F) */
    uint8_t  pad_04;
    uint8_t  UNKNOWN_05;                /* +0x05  com1 selector tests only */
    int8_t   UNKNOWN_06;                /* +0x06  signed; x0x1C sub-row of 0x9F50 */
    uint8_t  pad_07[0x10];
    uint8_t  UNKNOWN_17;                /* +0x17  bit 0x20 tested (non-Haste) */
    uint16_t UNKNOWN_18;                /* +0x18  low word of prologue union */
    uint16_t UNKNOWN_1A;                /* +0x1A  high word of prologue union */
    uint8_t  pad_1C[0x04];
} F313_UNIT;

typedef struct {                        /* DS:9136 row, 0x32 */
    uint8_t  pad_00[0x2A];
    int8_t   UNKNOWN_2A;                /* +0x2A  subtracted from [bp-0xA] */
    uint8_t  pad_2B[0x07];
} F313_TABLE_9136_ROW;
#pragma pack()

F313_SIZE_ASSERT(F313_SPELL_DATA, SPELL_DATA_SIZE);
F313_OFFSET_ASSERT(F313_SPELL_DATA, spell_class, 0x15);
F313_OFFSET_ASSERT(F313_SPELL_DATA, effect_lo, 0x20);
F313_OFFSET_ASSERT(F313_SPELL_DATA, effect_hi, 0x22);
F313_SIZE_ASSERT(F313_BATTLE_UNIT, BATTLE_UNIT_SIZE);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, move_byte_07, 0x07);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, UNKNOWN_0B, 0x0B);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, Combat_Effects, 0x22);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, UNKNOWN_2C, 0x2C);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, UNKNOWN_30, 0x30);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, controller_idx, 0x35);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, enchantments_lo, 0x3A);
F313_OFFSET_ASSERT(F313_BATTLE_UNIT, enchantments_hi, 0x3C);
F313_SIZE_ASSERT(F313_UNIT, 1 << UNIT_ROW_SHIFT);
F313_OFFSET_ASSERT(F313_UNIT, UNKNOWN_03, 0x03);
F313_OFFSET_ASSERT(F313_UNIT, UNKNOWN_05, 0x05);
F313_OFFSET_ASSERT(F313_UNIT, UNKNOWN_06, 0x06);
F313_OFFSET_ASSERT(F313_UNIT, UNKNOWN_17, 0x17);
F313_OFFSET_ASSERT(F313_UNIT, UNKNOWN_18, 0x18);
F313_SIZE_ASSERT(F313_TABLE_9136_ROW, TABLE_9136_ROW_SIZE);
F313_OFFSET_ASSERT(F313_TABLE_9136_ROW, UNKNOWN_2A, 0x2A);

extern F313_TABLE_9136_ROW far *F313_table_9136;         /* DS:9136 */
extern int16_t  g_C8A6;                        /* DS:C8A6 */
extern char     buf_C7FC[];                    /* DS:C7FC */
extern int16_t  g_998E;
extern uint8_t  g_9282;

/* ---- opaque callees: parameters are the pushed words only ---- */
int  far Spell_Resistance_Modifier(int w0);             /* AX -> [bp-0xA] */
void far FUN_08211(int w0, int w1, void far *p2);      /* 0x08211 */
char *far strcpy(char *dst, const char *src);         /* 0000:3C37 -> 0x06637; AX not read */
void far FUN_065FE(int w0, int w1);
void far Message_Box_CF622(int w0);                    /* 0xCF622 */
void far LBX_Load_Data_Static(int w0, int w1, int w2, int w3, int w4, int w5);
void far FUN_85B59(void);                              /* push cs; call near 0x85B59 */
void far PageFlip_FX(void);                            /* 0x06DC3 */
void far FUN_0726C(int w0);
void far FUN_1E9D3(void);
void far FUN_224B9(int w0, int w1, int w2);
void far FUN_9ED16(int w0);
void far FUN_AEB40(int w0, int w1, int w2, int w3);
void far FUN_AF5D2(int w0, int w1, int w2);
void far FUN_AEAD6(int w0, int w1, int w2);
void far FUN_AED48(int w0, int w1, int w2, int w3, int w4);
int  far FUN_B1A03(int w0);                            /* AX -> [bp-2] at 0xAAEE0 */
void far Mark_Block(int w0);
int  far Release_Block(int w0);
extern uint16_t __far FUN_1278A(void);                              /* 0x1278A */
void far Combat_Screen_Draw(void);                     /* 0x767A0 */
int  far Battle_Unit_Moves2(int w0);                   /* 03E0:003E -> 0x9F12D */
void far BU_Construct(F313_BATTLE_UNIT far *bu);            /* 03A0:003E -> 0x8EDFD */
void far BU_Apply_Battlefield_Effects(F313_BATTLE_UNIT far *bu); /* 03A0:0052 -> 0x8FF09 */
void far Calc_Battlefield_Bonuses(int w0);                  /* 03D0:004D -> 0x9A8AB */
void near FUN_80DEF(void);                             /* com1 call 0x8267D */
int  far F402_Prefix_Tail(void);   /* stands for [0xAAF27,0xAB03A), this frame's tail: section F402 */
int  far Spell_Resolve_Prefix(int a0, int a1, int spell_idx, int a3, int a4, int a5);

/* ===================================================================== */
/* (3) Spell resolver, entry 0x81DBE.                                      */
/* [bp+6] spell_idx (DI), [bp+8] target_idx (SI), [bp+0xA] arg_0A,         */
/* [bp+0xC] arg_0C, [bp+0xE] arg_0E, [bp+0x10] arg_10 (unread here),       */
/* [bp+0x12] arg_12 (callers not supplied).                                */
/* ===================================================================== */
void far Spell_Resolve(int spell_idx, int target_idx, int arg_0A,
                       int arg_0C, int arg_0E, int arg_10, int arg_12)
{
    int16_t  local_18;          /* [bp-0x18] flag */
    int16_t  local_16;          /* [bp-0x16] */
    int16_t  local_14[3];       /* [bp-0x14..-0x10] */
    uint16_t union_hi;          /* [bp-0xC] */
    uint16_t union_lo;          /* [bp-0xE] */
    int16_t  local_0A;          /* [bp-0xA] */
    int16_t  ctrl_idx;          /* [bp-6] */
    int16_t  local_4;           /* [bp-4] */
#if BUILD == MOM131
    uint16_t ce_ax;             /* AX, 0x82657..0x8266D */
#endif
#if BUILD == CP160
    int16_t  row_9F50;          /* DX, hoisted at 0x81E8B..0x81E99 */
    int16_t  item_idx;          /* AX at 0x81EA2 */
#endif

#if BUILD == MOM131 || BUILD == CP160
    /* DI = [bp+6] at 0x81DC6; SI = [bp+8] at 0x81DC9 (131 and 160) */
    /* 131:0x81DCC  160:=  com1:— */
    if (arg_0A >= ARG0A_CONTROLLER_BASE)
    {
        ctrl_idx = arg_0A - ARG0A_CONTROLLER_BASE;              /* 131:0x81DD2  160:=  com1:— */
    }
    else
    {
        ctrl_idx = ((F313_BATTLE_UNIT far *)_battle_units)[arg_0A].controller_idx;         /* 131:0x81DDA  160:=  com1:— */
    }

#if BUILD == MOM131
    /* BUG: battle-unit index is local_4, first written at 0x81E86 */
    union_lo = ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[target_idx].UNKNOWN_30].UNKNOWN_18
             | ((F313_BATTLE_UNIT far *)_battle_units)[local_4].enchantments_lo
             | ((F313_BATTLE_UNIT far *)_battle_units)[local_4].UNKNOWN_2C;                /* 131:0x81DF0  160:—  com1:— */
    union_hi = ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[target_idx].UNKNOWN_30].UNKNOWN_1A
             | ((F313_BATTLE_UNIT far *)_battle_units)[local_4].enchantments_hi
             | ((F313_BATTLE_UNIT far *)_battle_units)[local_4].UNKNOWN_2E;                /* 131:0x81E47  160:—  com1:— */
#else
    union_lo = ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[target_idx].UNKNOWN_30].UNKNOWN_18
             | ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].enchantments_lo
             | ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].UNKNOWN_2C;             /* 131:—  160:0x81DF0  com1:— */
    union_hi = ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[target_idx].UNKNOWN_30].UNKNOWN_1A
             | ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].enchantments_hi
             | ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].UNKNOWN_2E;             /* 131:—  160:0x81E47  com1:— */
#endif

    local_0A = Spell_Resistance_Modifier(spell_idx);            /* 131:0x81E4D,0x81E4E  160:=  com1:— */

    /* 131:0x81E57  160:=  com1:— */
    if (arg_0A < ARG0A_TABLE_LOOP_LIMIT)
    {
#if BUILD == MOM131
        /* 131:0x81E7C  160:—  com1:— */
        if (((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[arg_0A].UNKNOWN_30].UNKNOWN_06 > UNIT_UNKNOWN_06_LIMIT_FF)
        {
            /* 131:0x81E86  160:—  com1:—   (inc 0x81F22; test 0x81F25) */
            for (local_4 = 0; local_4 < SLOT_LOOP_COUNT; local_4++)
            {
                /* 131:0x81EC9  160:—  com1:— */
                if (TBL9F50_WORD(ctrl_idx * TBL9F50_ROW_BYTES
                        + ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[arg_0A].UNKNOWN_30].UNKNOWN_06 * TBL9F50_SUB_BYTES
                        + local_4 * 2) > TBL9F50_LIMIT_NEG1)
                {
                    local_0A -= F313_table_9136[TBL9F50_WORD(ctrl_idx * TBL9F50_ROW_BYTES
                        + ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[arg_0A].UNKNOWN_30].UNKNOWN_06 * TBL9F50_SUB_BYTES
                        + local_4 * 2)].UNKNOWN_2A;             /* 131:0x81ED0  160:—  com1:— */
                }
            }
        }
#else
        /* 131:—  160:0x81E7C  com1:— */
        if (((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[arg_0A].UNKNOWN_30].UNKNOWN_06 >= 0)
        {
            local_4 = 0;                                        /* 131:—  160:0x81E86  com1:— */
            /* row player taken from ((F313_UNIT far *)_UNITS) +0x03, not ctrl_idx */
            row_9F50 = ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[arg_0A].UNKNOWN_30].UNKNOWN_03 * TBL9F50_ROW_BYTES
                     + ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[arg_0A].UNKNOWN_30].UNKNOWN_06 * TBL9F50_SUB_BYTES;
                                                                /* 131:—  160:0x81E8B  com1:— */
            do
            {
                item_idx = TBL9F50_WORD(row_9F50 + local_4 * 2);   /* 131:—  160:0x81E9B  com1:— */
                /* 131:—  160:0x81EA6  com1:— */
                if (item_idx >= 0)
                {
                    local_0A -= F313_table_9136[item_idx].UNKNOWN_2A;   /* 131:—  160:0x81EAA  com1:— */
                                                                   /* jmp 0x81EAD -> 0x81F14..0x81F1F */
                }
                local_4++;                                      /* 131:—  160:0x81F22  com1:— */
            } while (local_4 < SLOT_LOOP_COUNT);                /* 131:—  160:0x81F25  com1:— */
            /* [0x81EAF,0x81F14): 1.31 loop residue, unreachable in CP 1.60; residue jle 160:0x81ECE */
        }
#endif
    }

    /* 131:0x81F2E,0x81F46  160:=  com1:—   (body 0x81F35; jl at 0x81F4A) */
    for (local_4 = 0; local_4 < SLOT_LOOP_COUNT; local_4++)
    {
        local_14[local_4] = 0;                                  /* 131:0x81F35  160:=  com1:— */
    }

    /* 131:0x81F59  160:=  com1:— */
    if ((unsigned)(int)((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class > SPELLDAT_CLASS_TABLE_MAX)
    {
        goto Resolve_Exit;                                      /* 131:0x81F65  160:=  com1:— */
    }
    switch (((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class)            /* 131:0x81F68  160:=  com1:— */
#elif BUILD == COM1
    /* CoM 1 entry NOT SUPPLIED.  F326 quote: DI load 0x81DC6, SI load
       0x82039, negative-target exit, table word 0x82F73 = 0x22FD.
       com1's [bp-6] provenance is unverified.  Placeholder only.     */
    switch (((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class)
#endif
    {
    case SPELLDAT_CLASS_UNKNOWN_01:        /* CS:0x2C43 = file 0x82F73 = 0x22FD -> 0x8262D */
        Spell_Resolve_Prefix(arg_0C, arg_0E, spell_idx, ctrl_idx,
                             arg_12, arg_0A);                   /* 131:0x8262D,0x8263D  160:=  com1:= */

        /* 131:0x82645  160:=  com1:= */
        if (spell_idx == spl_Haste)
        {
#if BUILD == MOM131
            ce_ax = ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].Combat_Effects;    /* 131:0x82657  160:—  com1:— */
            ce_ax |= CE_HASTE;                                  /* 131:0x8265B  160:—  com1:— */
            ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].Combat_Effects = ce_ax;    /* 131:0x8266D  160:—  com1:— */
#else
            ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].Combat_Effects |= CE_HASTE; /* 131:—  160:0x82657  com1:0x82657 */
#if BUILD == CP160
            ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].move_byte_07 <<= 1;        /* 131:—  160:0x8265D  com1:— */
#endif
#endif
            goto Class1_Join;                                   /* 131:0x82671  160:=  com1:0x82669 */
        }
#if BUILD == COM1
        /* 131:—  160:—  com1:0x82678 */
        if (spell_idx == SPELL_IDX_UNKNOWN_5E)
        {
            FUN_80DEF();                                        /* 131:—  160:—  com1:0x8267D */
        }
#endif
        ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].enchantments_lo |= ((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].effect_lo;
        ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].enchantments_hi |= ((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].effect_hi;
                                                                /* 131:0x82673  160:=  com1:0x82680 */
Class1_Join:
        FUN_1278A();                                            /* 131:0x826BA  160:=  com1:= */
        Combat_Screen_Draw();                                   /* 131:0x826BF  160:=  com1:= */
        PageFlip_FX();                                          /* 131:0x826C4  160:=  com1:= */

#if BUILD == MOM131 || BUILD == CP160
        local_16 = Battle_Unit_Moves2(target_idx);              /* 131:0x826C9  160:=  com1:— */
        local_18 = ST_FALSE;                                    /* 131:0x826D3  160:=  com1:— */
        /* 131:0x826E5  160:=  com1:— */
        if (((F313_BATTLE_UNIT far *)_battle_units)[target_idx].move_byte_07 == local_16)
        {
            local_18 = ST_TRUE;                                 /* 131:0x826EF  160:=  com1:— */
        }
        else
        {
            local_16 = ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].move_byte_07;   /* 131:0x826F6  160:=  com1:— */
        }
        BU_Construct(&((F313_BATTLE_UNIT far *)_battle_units)[target_idx]);                /* 131:0x8270B  160:=  com1:— */
        BU_Apply_Battlefield_Effects(&((F313_BATTLE_UNIT far *)_battle_units)[target_idx]); /* 131:0x82724  160:=  com1:— */
        local_18 = ST_FALSE;         /* BUG: flag cleared before its test; 131:0x8273D  160:=  com1:— */
        /* 131:0x82742  160:=  com1:— */
        if (local_18 == ST_TRUE)
        {
            /* never executed */
            ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].move_byte_07 =
                (int8_t)Battle_Unit_Moves2(target_idx);         /* 131:0x82748  160:=  com1:— */
        }
        else
        {
            ((F313_BATTLE_UNIT far *)_battle_units)[target_idx].move_byte_07 = (int8_t)local_16; /* 131:0x82764  160:=  com1:— */
        }
#endif
        goto Resolve_Exit;                                      /* 131:0x82778  160:=  com1:0x826C9 */

    /* other classes: not supplied */
    }

Resolve_Exit:
    Combat_Screen_Draw();                                       /* 131:0x82F61  160:=  com1:= */
    PageFlip_FX();                                              /* 131:0x82F66  160:=  com1:= */
#if BUILD == COM1
    /* jmp 0x82A9C at com1:0x82F6B */
    Calc_Battlefield_Bonuses(g_C520);                          /* 131:—  160:—  com1:0x82A9C */
#endif
    return;                                                     /* 131:0x82F6B  160:=  com1:0x82AA6 */
}

/* ===================================================================== */
/* Resolver prefix 0418:0043 (0xAAE11).                                    */
/* a0 = resolver arg_0C, a1 = arg_0E, a3 = [bp-6] (unread here),           */
/* a4 = resolver arg_12 (unresolved), a5 = resolver arg_0A.                */
/* ===================================================================== */
int far Spell_Resolve_Prefix(int a0, int a1, int spell_idx, int a3, int a4, int a5)
{
    int16_t local_2;                                  /* [bp-2] */
#if BUILD == COM1
    int16_t arg_0430;                                 /* word pushed at 0xAAE3A / 0xAAE3E */
#endif

    /* 131:0xAAE29  160:=  com1:= */
    if (((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class == SPELLDAT_CLASS_UNKNOWN_0A)
    {
        goto L_AAF27;                                 /* 131:0xAAE30  160:=  com1:= */
    }
#if BUILD == COM1
    goto L_AAE46;                                     /* 131:—  160:—  com1:0xAAE33 */
L_AAE35:  /* island, entered only by jmp 0xAAE35 at 0xAAECF */
    /* 131:—  160:—  com1:0xAAE35 */
    arg_0430 = (spell_idx == SPELL_IDX_UNKNOWN_44) ? SPELL_IDX_UNKNOWN_45 : spell_idx;
    Mark_Block(g_998E);                         /* 131:—  160:—  com1:0xAAE3F */
                                                      /* push 0xAAE3F; jmp 0xAAE43 -> call 0xAAED3 */
    local_2 = FUN_B1A03(arg_0430);                    /* 131:—  160:—  com1:0xAAEDA */
    goto L_AAEE3;
L_AAE46:  /* NOP filler 0xAAE46..0xAAE4C; ES:BX still the record */
#endif
    /* 131:0xAAE40  160:=  com1:0xAAE4D */
    if (((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class == SPELLDAT_CLASS_UNKNOWN_15)
    {
        goto L_AAF27;                                 /* 131:0xAAE47  160:=  com1:0xAAE54 */
    }
    /* 131:0xAAE57  160:=  com1:= */
    if (((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class == SPELLDAT_CLASS_UNKNOWN_13)
    {
        goto L_AAF27;                                 /* 131:0xAAE5E  160:=  com1:= */
    }
    /* 131:0xAAE61  160:=  com1:= */
    if (spell_idx == SPELL_IDX_UNKNOWN_89)
    {
        goto L_AAF27;                                 /* 131:0xAAE67  160:=  com1:= */
    }
    /* 131:0xAAE6A  160:=  com1:= */
    if (spell_idx == SPELL_IDX_UNKNOWN_C3)
    {
        goto L_AAF27;                                 /* 131:0xAAE70  160:=  com1:= */
    }
#if BUILD == MOM131
    /* 131:0xAAE73  160:—  com1:— */
    if (a4 == 0)
    {
        return 0;                                     /* 131:0xAAE79  160:—  com1:— */
    }
#else
    /* 131:—  160:0xAAE73  com1:0xAAE73   jmp 0xAAE7E; 0xAAE79 unreachable */
#endif
    FUN_9ED16(spell_idx);                             /* 131:0xAAE7E,0xAAE7F  160:=  com1:= */
    if (spell_idx == SPELL_IDX_UNKNOWN_60             /* 131:0xAAE85  160:=  com1:= */
     || spell_idx == SPELL_IDX_UNKNOWN_53             /* 131:0xAAE8A  160:=  com1:= */
     || spell_idx == SPELL_IDX_UNKNOWN_0D             /* 131:0xAAE8F  160:=  com1:= */
     || spell_idx == SPELL_IDX_UNKNOWN_68)            /* 131:0xAAE94  160:=  com1:= */
    {
        FUN_AEB40(a0, a1, spell_idx, a5);             /* 131:0xAAE99,0xAAEA3  160:=  com1:= */
    }
    else if (spell_idx == SPELL_IDX_UNKNOWN_5B)       /* 131:0xAAEAD  160:=  com1:= */
    {
        FUN_B1A03(ARG_0430_004D_UNKNOWN_23);          /* 131:0xAAEB2,0xAAEB6  160:=  com1:= */
        FUN_AF5D2(a0, a1, a5);                        /* 131:0xAAEBC,0xAAEC5  160:=  com1:= */
    }
    else
    {
#if BUILD == COM1
        goto L_AAE35;                                 /* 131:—  160:—  com1:0xAAECF */
#else
        Mark_Block(g_998E);                     /* 131:0xAAECF,0xAAED3  160:=  com1:— */
        local_2 = FUN_B1A03(spell_idx);               /* 131:0xAAED9,0xAAEDA  160:=  com1:— */
#endif
L_AAEE3:
        Release_Block(g_998E);                  /* 131:0xAAEE3,0xAAEE7  160:=  com1:= */
        /* 131:0xAAEED  160:=  com1:= */
        if (spell_idx == SPELL_IDX_UNKNOWN_0B)
        {
            FUN_AEAD6(a0, a1, a5);                    /* 131:0xAAEF2,0xAAEFB  160:=  com1:= */
        }
        else
        {
            FUN_AED48(a0, a1, local_2, a5, spell_idx); /* 131:0xAAF05,0xAAF12  160:=  com1:= */
        }
    }
    /* AX as left by the opaque callee; the resolver discards it */
    return Release_Block(g_998E);               /* 131:0xAAF1A,0xAAF1E  160:=  com1:= */

L_AAF27:
    /* [0xAAF27,0xAB03A), reconstructed in section F402; it joins the epilogue at 0xAB03A */
    return F402_Prefix_Tail();
}

/* ===================================================================== */
/* (1) Player selector.  Entry and [0x85C70,0x862F9) NOT SUPPLIED.         */
/* SI = spell_idx, DI = sel_ok, [bp-0xC] = sel_target_idx,                 */
/* [bp-0x28] = name_buf.                                                   */
/* ===================================================================== */

/* Analysis wrapper (merge notation, not a recovered game ABI): the producer and the
 * admission fragment are two supplied pieces of the selector; the locals below are
 * aliases of the frame slots and registers named in the banner above. */
static int16_t F313_player_selector_fragments(int16_t spell_idx /* SI */)
{
    int16_t sel_ok;                 /* DI */
    int16_t sel_target_idx;         /* [bp-0xC] */
    char    name_buf[0x14];         /* [bp-0x28]; size not established */
    uint8_t al;                     /* AL, CP/CoM producer */

/* ---- class-1 target-type producer (selector table word CS:10AB) ---- */
#if BUILD == MOM131
    g_C8A6 = TARGET_TYPE_OWN_UNIT;                            /* 131:0x85C67  160:—  com1:— */
#else
    al = TARGET_TYPE_OWN_UNIT;                                /* 131:—  160:0x85C60  com1:0x85C60 */
    goto Producer_Store;                                      /* 131:—  160:0x85C62  com1:0x85C62 */
Producer_Entry_85C64:   /* not Haste; which table word targets it is unresolved */
    al = TARGET_TYPE_OWN_NORMAL;                              /* 131:—  160:0x85C64  com1:0x85C64 */
Producer_Store:
    g_C8A6 = (uint8_t)al;                                     /* 131:—  160:0x85C66  com1:0x85C66 */
                                                              /* word store 0x85C68; NOPs 0x85C6B */
#endif
    goto Selector_85D0E;                                      /* 131:0x85C6D  160:=  com1:= */

/* ---- admission fragment from 0x862F9 ---- */
    if (g_C8A6 == TARGET_TYPE_OWN_UNIT                        /* 131:0x862F9  160:=  com1:= */
     || g_C8A6 == TARGET_TYPE_UNKNOWN_02                      /* 131:0x86300  160:=  com1:= */
     || g_C8A6 == TARGET_TYPE_UNKNOWN_1E)                     /* 131:0x86307  160:=  com1:= */
    {
        sel_ok = ST_TRUE;                                     /* 131:0x8630E  160:=  com1:= */
    }

#if BUILD == MOM131 || BUILD == CP160
    if (g_C8A6 == TARGET_TYPE_OWN_NORMAL                                    /* 131:0x86311  160:=  com1:— */
     && ((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_0B < BU_UNKNOWN_0B_LIMIT_0F)   /* 131:0x86326  160:=  com1:— */
    {
        sel_ok = ST_TRUE;                                     /* 131:0x8632D  160:=  com1:— */
    }
    if (g_C8A6 == TARGET_TYPE_OWN_HERO                      /* 131:0x86330  160:=  com1:— */
     && ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_30].UNKNOWN_06
            > UNIT_UNKNOWN_06_LIMIT_FF)                       /* 131:0x86353  160:=  com1:— */
    {
        sel_ok = ST_TRUE;                                     /* 131:0x8635A  160:=  com1:— */
    }
    /* 131:0x8635D  160:=  com1:— */
    if (spell_idx == SPELL_IDX_UNKNOWN_7D)
    {
        if (((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_0B == BU_UNKNOWN_0B_PROBE_131_160  /* 131:0x86370  160:=  com1:— */
         || (((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_30].UNKNOWN_17
                & UNIT_UNKNOWN_17_BIT_20) != 0)               /* 131:0x86393  160:=  com1:— */
        {
            sel_ok = ST_FALSE;                                /* 131:0x8639A  160:=  com1:— */
            LBX_Load_Data_Static(STR_UNKNOWN_5B40, 0, DS_UNKNOWN_C7FC,
                          ARG_09FF_3, ARG_09FF_4, ARG_09FF_5); /* 131:0x8639C,0x863B3  160:=  com1:— */
            Message_Box_CF622(DS_UNKNOWN_C7FC);               /* 131:0x863BB,0x863BF  160:=  com1:— */
        }
    }
#endif
#if BUILD == COM1
    unit = &((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_30];  /* 131:—  160:—  com1:0x86311 */
    if (g_C8A6 == TARGET_TYPE_OWN_NORMAL                      /* 131:—  160:—  com1:0x8632D */
     && unit->UNKNOWN_05 < UNIT_UNKNOWN_05_LIMIT_97)          /* 131:—  160:—  com1:0x86334 */
    {
        sel_ok = ST_TRUE;                                     /* 131:—  160:—  com1:0x8633B */
    }
    if (g_C8A6 == TARGET_TYPE_OWN_HERO                      /* 131:—  160:—  com1:0x86345 */
     && unit->UNKNOWN_06 > UNIT_UNKNOWN_06_LIMIT_FF)          /* 131:—  160:—  com1:0x8634C */
    {
        sel_ok = ST_TRUE;                                     /* 131:—  160:—  com1:0x86353 */
    }
    if (spell_idx == SPELL_IDX_UNKNOWN_CC                     /* 131:—  160:—  com1:0x86357 */
     || spell_idx == SPELL_IDX_UNKNOWN_7D                     /* 131:—  160:—  com1:0x8635D */
     || spell_idx == SPELL_IDX_UNKNOWN_94)                    /* 131:—  160:—  com1:0x86362 */
    {
        if (((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_0B == BU_UNKNOWN_0B_PROBE_COM1        /* 131:—  160:—  com1:0x86376 */
         || ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_30].UNKNOWN_05 == UNIT_UNKNOWN_05_AE /* 131:—  160:—  com1:0x8638B */
         || ((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_30].UNKNOWN_05 == UNIT_UNKNOWN_05_A5 /* 131:—  160:—  com1:0x86392 */
         || (((F313_UNIT far *)_UNITS)[((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].UNKNOWN_30].UNKNOWN_17
                & UNIT_UNKNOWN_17_BIT_20) != 0)               /* 131:—  160:—  com1:0x86399 */
        {
            sel_ok = ST_FALSE;                                /* 131:—  160:—  com1:0x863A0 */
            LBX_Load_Data_Static(STR_UNKNOWN_5B40, 0, DS_UNKNOWN_C7FC,
                          ARG_09FF_3, ARG_09FF_4, ARG_09FF_5); /* 131:—  160:—  com1:0x863A2,0x863B3 */
            Message_Box_CF622(DS_UNKNOWN_C7FC);               /* 131:—  160:—  com1:0x863BB,0x863BF */
        }
    }
#endif

    if (((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class != SPELLDAT_CLASS_UNKNOWN_01    /* 131:0x863D2  160:=  com1:= */
     && ((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx].spell_class != SPELLDAT_CLASS_UNKNOWN_0F)   /* 131:0x863E6  160:=  com1:= */
    {
        goto Target_Validity;                                 /* 131:0x863ED  160:=  com1:= */
    }

    /* 131:0x863F0  160:=  com1:= */
    if (spell_idx == spl_Haste)
    {
        /* 131:0x86403  160:=  com1:= */
        if ((((F313_BATTLE_UNIT far *)_battle_units)[sel_target_idx].Combat_Effects & CE_HASTE) != 0)
        {
            sel_ok = ST_FALSE;                                /* 131:0x8640B  160:=  com1:= */
            FUN_08211((int)name_buf, 0,
                          &((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx]);      /* 131:0x8640D,0x86426  160:=  com1:= */
            strcpy(DS_UNKNOWN_C7FC, STR_UNKNOWN_5B48);        /* 131:0x8642E,0x86436  160:=  com1:= */
            FUN_065FE(DS_UNKNOWN_C7FC, (int)name_buf);        /* 131:0x8643D,0x86445  160:=  com1:= */
            FUN_065FE(DS_UNKNOWN_C7FC, STR_UNKNOWN_5B5F); /* 131:0x8644C,0x86454  160:=  com1:= */
            Message_Box_CF622(DS_UNKNOWN_C7FC);               /* 131:0x8645B,0x8645F  160:=  com1:= */
        }
        goto Target_Validity;                                 /* 131:0x86465  160:=  com1:= */
    }
    /* 0x86468..0x8675B: other spells, NOT SUPPLIED */

Target_Validity:
    goto L_868C9;                                             /* 131:0x8675C  160:=  com1:= */
    /* (0x8675F..0x868C8 not supplied) */
L_868C9:
    /* 131:0x868C9  160:=  com1:= */
    if (sel_ok == ST_FALSE)
    {
        strcpy(DS_UNKNOWN_C7FC, STR_UNKNOWN_5B21);            /* 131:0x868CD  160:=  com1:= */
        FUN_08211((int)name_buf, 0,
                      &((F313_SPELL_DATA far *)_SPELL_DATA)[spell_idx]);          /* 131:0x868DC  160:=  com1:= */
        FUN_065FE(DS_UNKNOWN_C7FC, (int)name_buf);            /* 131:0x868FD  160:=  com1:= */
        FUN_065FE(DS_UNKNOWN_C7FC, STR_UNKNOWN_5B38);         /* 131:0x8690C  160:=  com1:= */
        FUN_85B59();                                          /* 131:0x8691B  160:=  com1:= */
        PageFlip_FX();                                        /* 131:0x8691F  160:=  com1:= */
        FUN_0726C(ARG_0010_002C);                             /* 131:0x86924  160:=  com1:= */
    }
    /* 131:0x8692E  160:=  com1:= */
    if (sel_ok == ST_FALSE)
    {
        goto Selector_85D68;                                  /* 131:0x86932  160:=  com1:= */
    }
    FUN_1E9D3();                                              /* 131:0x86935  160:=  com1:= */
#if BUILD == CP160 || BUILD == COM1
    g_9282 = 0;                                         /* 131:—  160:0x8693A  com1:0x8693A */
#endif
    FUN_224B9(ARG_9459_0, ARG_9459_1, ARG_9459_2);            /* 131:0x8693A  160:0x8693F  com1:0x8693F */
    return sel_target_idx;                                    /* 131:0x8694E  160:=  com1:= */
}

/* ===========================================================================
 * F399 -- MoM 1.31 combat start: the combat routine's entry to its loop, the all-unit
 * preparation pass, each side's first turn, the unit loader and the end-of-combat test.
 * Only MoM 1.31 was derived, so each annotation carries only its 131 field. F448.2a diffed
 * FUN_6B110 (to the loop), FUN_6C5C7, FUN_744A0, FUN_75D93, FUN_7B750 and FUN_7A80A against
 * CP 1.60: there a 131-only statement reads the same bytes at the same address in CP 1.60, and
 * each CP 1.60 difference is a BUILD branch with its 160 addresses. Notation:
 * _battle_units[] is the battle-unit array and g_XXXX the DGROUP word at 0xXXXX (ReMoM's names
 * _combat_defender_player, _combat_attacker_player and _combat_total_unit_count for 0xC584,
 * 0xC586 and 0xC588), with the F398 layouts' field names as labels; FUN_ADDR names an unnamed
 * routine by file offset. Not standalone compilable C. Schedule, terms, census, open questions and
 * ledgers: F399.combat-start.evidence.md.
 * ======================================================================== */
/* ovl90 slot 0; far-called from 0x73154 */
int FUN_6B110(int p6, int p8, int *pA, int pC, int pE, int p10, int p12, int p14, int p16)      /* 131:0x6B110 */
{
    int l_2, l_4, l_6, l_2E, l_30, l_32, a;
    int si;

    g_C8B0 = 0;                                                  /* 131:0x6B118 */
    g_C408 = 0;                                                  /* 131:0x6B11E */
    if (g_9284 == 1                                              /* 131:0x6B124..0x6B129 */
     && p8 != 5)                                                 /* 131:0x6B12B..0x6B12F */
        g_C408 = 1;                                              /* 131:0x6B131 */
    g_924A = 0;                                                  /* 131:0x6B137 */
    l_30 = 0;                                                    /* 131:0x6B13D */
    FUN_22515();                                                 /* 131:0x6B142 */
    FUN_1E9D3();                                                 /* 131:0x6B147 */
    FUN_06E38();                                                 /* 131:0x6B14C */
    FUN_1278A();                                                 /* 131:0x6B151 */
    FUN_0B9E0(0, 0, 0x13F, 0xC7, 0);                             /* 131:0x6B156..0x6B167 */
    FUN_225C1();                                                 /* 131:0x6B16F */
    g_9C8E = 0;                                                  /* 131:0x6B174 */
    if (g_9284 == 1)                                             /* 131:0x6B17A..0x6B17F */
        FUN_08211(0xC40A, 0, FP_OFF(_CITIES) + g_9286 * 0x72, FP_SEG(_CITIES));    /* 131:0x6B181..0x6B19B */
    FUN_F2B08();                                                 /* 131:0x6B1A3 */
    FUN_7AB77();                                                 /* 131:0x6B1A8 */
    g_C480 = pE;                                                 /* 131:0x6B1AD..0x6B1B0 */
    g_C47E = p10;                                                /* 131:0x6B1B3..0x6B1B6 */
    g_C47C = p12;                                                /* 131:0x6B1B9..0x6B1BC */
    _combat_attacker_player = p6;                                /* 131:0x6B1BF..0x6B1C2 */
    _combat_defender_player = p8;                                /* 131:0x6B1C5..0x6B1C8 */
    FUN_3A681();                                                 /* 131:0x6B1CB */
    FUN_D89F0(pE, p10, p12);                                     /* 131:0x6B1D0..0x6B1D9 */
#if BUILD == CP160
    /* the classifier moves before the loader, which reads g_C520 (160:0x761C8) */
    g_C520 = FUN_9E8C0(pE, p10, p12, 0);                         /* 131:—  160:0x6B1E1..0x6B1ED, 160:0x6B1F5 */
    l_32 = FUN_75D93(pC, pA);                                    /* 131:—  160:0x6B1F8..0x6B1FE, 160:0x6B205 */
    FUN_1E9D3();                                                 /* 131:—  160:0x6B208 */
    FUN_22515();                                                 /* 131:—  160:0x6B20D */
    FUN_224B9(0x20, 0x318, 1);                                   /* 131:—  160:0x6B212..0x6B21E */
    g_C43C = 0;                                                  /* 131:—  160:0x6B226 */
    g_C43A = 0;                                                  /* 131:—  160:0x6B22C */
#else
    l_32 = FUN_75D93(pC, pA);                                    /* 131:0x6B1E1..0x6B1E7, 131:0x6B1EE */
    FUN_1E9D3();                                                 /* 131:0x6B1F1 */
    FUN_22515();                                                 /* 131:0x6B1F6 */
    FUN_224B9(0x20, 0x318, 1);                                   /* 131:0x6B1FB..0x6B207 */
    g_C43C = 0;                                                  /* 131:0x6B20F */
    g_C43A = 0;                                                  /* 131:0x6B215 */
    g_C520 = FUN_9E8C0(pE, p10, p12, 0);                         /* 131:0x6B21B..0x6B227, 131:0x6B22F */
#endif
    FUN_744A0();                                                 /* 131:0x6B232 */
    FUN_7A46B();                                                 /* 131:0x6B237 */
    g_C51E = 0;                                                  /* 131:0x6B23C */
    g_C51C = 0;                                                  /* 131:0x6B242 */
    g_C438 = 1;                                                  /* 131:0x6B248 */
    g_C7C6 = FUN_7A36B();                                        /* 131:0x6B24E, 131:0x6B253 */
    Calc_Battlefield_Bonuses(g_C520);                            /* 131:0x6B256..0x6B25A */
    FUN_DBB1E();                                                 /* 131:0x6B260 */
    g_C41A = FUN_08266(0x50E8, 0x6A, g_9D20);                    /* 131:0x6B265..0x6B271, 131:0x6B279 */
    if (g_C43E != 5)                                             /* 131:0x6B27C..0x6B281 */
        a = Random(2)                                            /* 131:0x6B299..0x6B29D */
            + *(signed char *)(0x9ECA + g_C43E * 0x4C8) * 2 + 0x46;  /* 131:0x6B283..0x6B298, 131:0x6B2A2..0x6B2AA */
    else
        a = si = Random(2) + 0x65;                               /* 131:0x6B2AC..0x6B2B0, 131:0x6B2B5..0x6B2BF */
    g_C41C = FUN_08283(0x50F0, a, g_9D20);                       /* 131:0x6B2C0..0x6B2C4, 131:0x6B2CC */
    if (g_BDA0 == 1)                                             /* 131:0x6B2CF..0x6B2D4 */
        Play_Sound(g_C41C);                                      /* 131:0x6B2D6..0x6B2DA */
#if BUILD == CP160
    g_C406 = 1;                                                  /* 131:—  160:0x6B2E0 */
#else
    g_C406 = 0;                                                  /* 131:0x6B2E0 */
#endif
    g_C8B2 = 1;                                                  /* 131:0x6B2E6 */
    g_C58A = -1;                                                 /* 131:0x6B2EC */
    FUN_0F4C8();                                                 /* 131:0x6B2F2 */
    FUN_138DC(g_973C);                                           /* 131:0x6B2F7..0x6B2FB */
    FUN_0F818();                                                 /* 131:0x6B301 */
    FUN_0F4D3(0xC6, 0, 0, 0, 0x37, 0, 0, 8);                     /* 131:0x6B306..0x6B321 */
    FUN_0F3BB(0, 0xF3);                                          /* 131:0x6B329..0x6B330 */
    FUN_0F29D();                                                 /* 131:0x6B337 */
    FUN_6D18C((_combat_attacker_player == g_BD8C)                /* 131:0x6B33C..0x6B343 */
                  ? 0                                            /* 131:0x6B345..0x6B347 */
                  : _combat_total_unit_count - l_32);            /* 131:0x6B349..0x6B34C, 131:0x6B34F..0x6B350 */
    g_927C = 0;                                                  /* 131:0x6B356 */
    g_9282 = 0;                                                  /* 131:0x6B35C */
    g_C79C = 1;                                                  /* 131:0x6B362 */
    Combat_Screen_Draw();                                        /* 131:0x6B368 */
    PageFlip_FX();                                               /* 131:0x6B36D */
    g_C418 = 0;                                                  /* 131:0x6B372 */
    l_4 = 0;                                                     /* 131:0x6B378 */
#if BUILD == CP160
    g_C79A = 0;                                                  /* 131:—  160:0x6B37D; set to 1 by FUN_6B7D5 at 0x6B401 */
#else
    g_C79A = 1;                                                  /* 131:0x6B37D */
#endif
    g_C432 = 0;                                                  /* 131:0x6B383 */
    FUN_6C5C7();                                                 /* 131:0x6B389 */
#if BUILD == CP160
    g_C406 = 1;                                                  /* 131:—  160:0x6B38E */
#else
    g_C406 = 0;                                                  /* 131:0x6B38E */
#endif
    FUN_6D18C((_combat_attacker_player == g_BD8C)                /* 131:0x6B394..0x6B39B */
                  ? 0                                            /* 131:0x6B39D..0x6B39F */
                  : _combat_total_unit_count - l_32);            /* 131:0x6B3A1..0x6B3A4, 131:0x6B3A7..0x6B3A8 */
    g_927C = 0;                                                  /* 131:0x6B3AE */
    g_9282 = 0;                                                  /* 131:0x6B3B4 */
    g_C79C = 1;                                                  /* 131:0x6B3BA */
    Combat_Screen_Draw();                                        /* 131:0x6B3C0 */
    PageFlip_FX();                                               /* 131:0x6B3C5 */
    g_C430 = 0;                                                  /* 131:0x6B3CA */
    if (_combat_defender_player == g_C434) {                     /* 131:0x6B3D0..0x6B3D7 */
        FUN_7464F(_combat_defender_player);                      /* 131:0x6B3D9..0x6B3DD */
#if BUILD == CP160
        /* no second preparation pass: nop; jmp 0x6B3E8  131:—  160:0x6B3E3..0x6B3E7 */
#else
        FUN_6C5C7();                                             /* 131:0x6B3E3 */
#endif
        g_C430 = 1;                                              /* 131:0x6B3E8 */
    }
    l_2E = FUN_7B750();                                          /* 131:0x6B3EE, 131:0x6B3F3 */
    if (l_2E != -1)                                              /* 131:0x6B3F6..0x6B3FA */
        l_4 = -1;                                                /* 131:0x6B3FC */
#if BUILD == CP160
    FUN_6B7D5();                                                 /* 131:—  160:0x6B401; nops 160:0x6B404..0x6B406 */
    /* the compare 0x6B407..0x6B40D stands and its jne is nopped (160:0x6B40E..0x6B40F),
     * so the else arm 0x6B41B..0x6B422 is unreachable from here */
    FUN_7A80A(g_BD8C);                                           /* 131:—  160:0x6B410..0x6B414, 160:0x6B419 */
#else
    g_C51E = 0;                                                  /* 131:0x6B401 */
    if (_combat_attacker_player == g_BD8C)                       /* 131:0x6B407..0x6B40E */
        FUN_7A80A(g_BD8C);                                       /* 131:0x6B410..0x6B414, 131:0x6B419 */
    else
        FUN_6D18C(_combat_total_unit_count - l_32);              /* 131:0x6B41B..0x6B422 */
#endif
    /* shared argument pop */                                    /* 131:0x6B427 */
    Combat_Screen_Draw();                                        /* 131:0x6B428 */
    PageFlip_FX();                                               /* 131:0x6B42D */
    FUN_6D3EE();                                                 /* 131:0x6B432 */
    FUN_1FC82(3);                                                /* 131:0x6B437..0x6B43B */
    FUN_744A0();                                                 /* 131:0x6B441 */
    FUN_1A147();                                                 /* 131:0x6B446 */
    FUN_7B617();                                                 /* 131:0x6B44B */
    g_C79C = 1;                                                  /* 131:0x6B450 */
    goto loop_test;                                              /* 131:0x6B456 */
    do {
        /* loop body [0x6B459,0x6C2F6): read-only evidence, see section 1.4 */
loop_test: ;
    } while (l_4 == 0);                                          /* 131:0x6C2F6..0x6C2FA, 131:0x6C2FC */
    /* teardown from 0x6C2FF (outside the extent) returns (l_2E == _combat_attacker_player) */
}

#if BUILD == CP160
/* CP 1.60 near helper written over the loop body's confusion swap-back [0x6B7D5,0x6B816), whose
 * guard at 0x6B7D3 now jumps over it; its only caller is 0x6B401 */
static void FUN_6B7D5(void)                                      /* 131:—  160:0x6B7D5 */
{
    g_C79A = 1;                                                  /* 131:—  160:0x6B7D5 */
    g_C51E = 0;                                                  /* 131:—  160:0x6B7DB */
}                                                                /* 131:—  160:0x6B7E1 */
#endif

/* ovl91 slot 1: preparation pass over all units */
void FUN_6C5C7(void)                                             /* 131:0x6C5C7 */
{
    int saved;  /* [bp-4] */
    int r;      /* [bp-2] */
    int si;

    g_C406 = 1;                                                  /* 131:0x6C5CE */
    g_C8B0++;                                                    /* 131:0x6C5D4 */
    g_C51C++;                                                    /* 131:0x6C5D8 */
    g_C438 = 1;                                                  /* 131:0x6C5DC */
    g_C58A = -1;                                                 /* 131:0x6C5E2 */
#if BUILD == CP160
    /* the g_C430 store is nopped  131:—  160:0x6C5E8..0x6C5ED */
#else
    g_C430 = 0;                                                  /* 131:0x6C5E8 */
#endif
    FUN_87E1D();                                                 /* 131:0x6C5EE */
    if (combat_enchantments[0x12] != 0)                                           /* 131:0x6C5F3..0x6C5FC */
        FUN_AE3E9(_combat_attacker_player);                      /* 131:0x6C5FE..0x6C602 */
    if (combat_enchantments[0x13] != 0)                                           /* 131:0x6C608..0x6C611 */
        FUN_AE3E9(_combat_defender_player);                      /* 131:0x6C613..0x6C617 */
    if (combat_enchantments[0x08] != 0)                                           /* 131:0x6C61D..0x6C626 */
        FUN_AE126(_combat_attacker_player);                      /* 131:0x6C628..0x6C62C */
    if (combat_enchantments[0x09] != 0)                                           /* 131:0x6C632..0x6C63B */
        FUN_AE126(_combat_defender_player);                      /* 131:0x6C63D..0x6C641 */
    saved = g_C582;                                              /* 131:0x6C647..0x6C64A */
    FUN_AFA31();                                                 /* 131:0x6C64D */
    g_C582 = saved;                                              /* 131:0x6C652..0x6C655 */
    Calc_Battlefield_Bonuses(g_C520);                            /* 131:0x6C658..0x6C65C */
    FUN_6D85B();                                                 /* 131:0x6C662..0x6C664 */
    for (si = 0; si < _combat_total_unit_count; si++) {          /* 131:0x6C667..0x6C669, 131:0x6CB55..0x6CB5A, 131:0x6CB5C */
        _battle_units[si].Suppression /*+3E*/ = 0;                          /* 131:0x6C66C..0x6C679 */
        if (_battle_units[si].status /*+34*/ != 0)                          /* 131:0x6C67E..0x6C690 */
            continue;                                            /* 131:0x6C692 */
        BU_Construct(&_battle_units[si]);                                   /* 131:0x6C695..0x6C6A7 */
        BU_Apply_Battlefield_Effects(&_battle_units[si]);                   /* 131:0x6C6AE..0x6C6C0 */
        _battle_units[si].movement_points /*+07*/ = Battle_Unit_Moves2(si); /* 131:0x6C6C7..0x6C6C8, 131:0x6C6CD..0x6C6DD */
        _battle_units[si].action /*+54*/ = 0;                               /* 131:0x6C6E1..0x6C6EE */
        if ((combat_enchantments[0x10] != 0                                       /* 131:0x6C6F4..0x6C6FD */
             && _battle_units[si].controller_idx /*+35*/ == _combat_defender_player)  /* 131:0x6C6FF..0x6C715 */
         || (combat_enchantments[0x11] != 0                                       /* 131:0x6C717..0x6C720, 131:0x6C722 */
             && _battle_units[si].controller_idx == _combat_attacker_player)) {  /* 131:0x6C725..0x6C73B */
#if BUILD == CP160
            r = Combat_Resistance_Check(_battle_units[si],                  /* 131:—  160:0x6C767..0x6C77C, 160:0x6C781 */
                    1,                                                      /* nops 160:0x6C748..0x6C762; mov ax,1 131:—  160:0x6C763 */
                    ((signed char far *)((uint8_t far *)_SPELL_DATA))[0x17B7]);        /* 131:—  160:0x6C73D..0x6C747 */
            /* result stored */                                  /* 131:—  160:0x6C786..0x6C789 */
            if (r > 0                                            /* 131:—  160:0x6C78C..0x6C790 */
             && !(_battle_units[si].Attribs_1 & USA_IMMUNITY_DEATH)) {      /* test byte +0x18, 0x40: 131:—  160:0x6C792..0x6C7A4 */
                _battle_units[si].action = 4;                               /* 131:—  160:0x6C7AC */
                _battle_units[si].movement_points = 0;                      /* 131:—  160:0x6C7B2 */
            }
#else
            r = Combat_Resistance_Check(_battle_units[si],                  /* 131:0x6C767..0x6C77C, 131:0x6C781 */
                    ((int far *)g_C89A)[_battle_units[si].controller_idx] + 1,     /* 131:0x6C748..0x6C766 */
                    ((signed char far *)((uint8_t far *)_SPELL_DATA))[0x17B7]);        /* 131:0x6C73D..0x6C747 */
            /* result stored */                                  /* 131:0x6C786..0x6C789 */
            if (r > 0) {                                         /* 131:0x6C78C..0x6C790 */
                _battle_units[si].action = 4;                               /* 131:0x6C792..0x6C79F */
                _battle_units[si].movement_points = 0;                      /* 131:0x6C7A5..0x6C7B2 */
            }
#endif
        }
        if ((combat_enchantments[0x18] != 0                                       /* 131:0x6C7B7..0x6C7C0 */
             && _battle_units[si].controller_idx == _combat_defender_player)  /* 131:0x6C7C2..0x6C7D8 */
         || (combat_enchantments[0x19] != 0                                       /* 131:0x6C7DA..0x6C7E3 */
             && _battle_units[si].controller_idx == _combat_attacker_player)) {  /* 131:0x6C7E5..0x6C7FB */
            if (_battle_units[si].movement_points > 0)                      /* 131:0x6C7FD..0x6C80F */
                _battle_units[si].movement_points -= 2;                     /* 131:0x6C811..0x6C833 */
            if (_battle_units[si].movement_points < 1)                      /* 131:0x6C837..0x6C849 */
                _battle_units[si].movement_points = 0;                      /* 131:0x6C84B..0x6C858 */
        }
        if (_battle_units[si].Web_HP /*+33*/ > 0) {                         /* 131:0x6C85D..0x6C86F, 131:0x6C871 */
#if BUILD == CP160
            if (_battle_units[si].ranged_type /*+02*/ / 10 == 3) {          /* 131:—  160:0x6C874..0x6C88F (cmp ax,3 at 0x6C88C) */
#else
            if (_battle_units[si].ranged_type /*+02*/ / 10 == 2) {          /* 131:0x6C874..0x6C88F */
#endif
                if (_battle_units[si].melee /*+00*/ > _battle_units[si].ranged /*+01*/) /* 131:0x6C891..0x6C8B4 */
                    r = _battle_units[si].melee;                            /* 131:0x6C8B6..0x6C8C6, 131:0x6C8D9..0x6C8DA */
                else
                    r = _battle_units[si].ranged;                           /* 131:0x6C8C8..0x6C8D5, 131:0x6C8D9..0x6C8DD */
            } else if (_battle_units[si].ranged_type > 100)                 /* 131:0x6C8DF..0x6C8F1 */
                r = _battle_units[si].melee + _battle_units[si].ranged;                /* 131:0x6C8F3..0x6C91A, 131:0x6C91D */
            else
                r = _battle_units[si].melee;                                /* 131:0x6C91F..0x6C930 */
            _battle_units[si].Web_HP -= (char)r;                            /* 131:0x6C933..0x6C956 */
            if (_battle_units[si].Web_HP <= 0)                              /* 131:0x6C95A..0x6C96C */
                _battle_units[si].Web_HP = 0;                               /* 131:0x6C96E..0x6C97B, 131:0x6C980 */
            else {
                _battle_units[si].action = 4;                               /* 131:0x6C982..0x6C98F */
                _battle_units[si].movement_points = 0;                      /* 131:0x6C995..0x6C9A2 */
            }
        }
        if (_battle_units[si].Combat_Effects /*+22*/ & 0x40) {              /* 131:0x6C9A7..0x6C9BA */
            _battle_units[si].action = 4;                                   /* 131:0x6C9BC..0x6C9C9 */
            _battle_units[si].movement_points = 0;                          /* 131:0x6C9CF..0x6C9DC */
        }
#if BUILD == CP160
        /* es:bx still addresses _battle_units[si] on both paths into 0x6C9E1 */
        if (_battle_units[si].Confusion_State == 2)                         /* 131:—  160:0x6C9E1..0x6C9E6 */
            _battle_units[si].controller_idx = (char)(_combat_attacker_player
                + _combat_defender_player
                - _battle_units[si].controller_idx);                       /* 131:—  160:0x6C9E8..0x6C9F7 */
        _battle_units[si].Confusion_State /*+56*/ = 0;                      /* 131:—  160:0x6C9FB */
#else
        _battle_units[si].Confusion_State /*+56*/ = 0;                      /* 131:0x6C9E1..0x6C9EE */
#endif
        if (_battle_units[si].Combat_Effects & 0x02) {                      /* 131:0x6C9F3..0x6CA06, 131:0x6CA08 */
            r = Random(4);                                       /* 131:0x6CA0B..0x6CA0F, 131:0x6CA15 */
            if (r == 1) {                                        /* 131:0x6CA18..0x6CA1C */
                _battle_units[si].action = 4;                               /* 131:0x6CA1E..0x6CA2B */
                _battle_units[si].movement_points = 0;                      /* 131:0x6CA31..0x6CA3E */
            }
            if (r == 2)                                          /* 131:0x6CA43..0x6CA47 */
                _battle_units[si].Confusion_State = 1;                      /* 131:0x6CA49..0x6CA56 */
            if (r == 3) {                                        /* 131:0x6CA5B..0x6CA5F */
                _battle_units[si].Confusion_State = 2;                      /* 131:0x6CA61..0x6CA6E */
                _battle_units[si].controller_idx =
                    (_battle_units[si].controller_idx == _combat_attacker_player)  /* 131:0x6CA73..0x6CA89 */
                    ? (char)_combat_defender_player              /* 131:0x6CA8B..0x6CA98, 131:0x6CA9B */
                    : (char)_combat_attacker_player;             /* 131:0x6CA9D..0x6CAAA */
                /* store */                                      /* 131:0x6CAAD */
            }
        }
        if ((_battle_units[si].enchantments /*+3A*/ & 0x40L)                /* 131:0x6CAB1..0x6CACE */
         || (_battle_units[si].item_enchantments /*+2C*/ & 0x40L)           /* 131:0x6CAD0..0x6CAED */
         || (_UNITS[_battle_units[si].unit_idx /*+30*/].dw_18 & 0x40L)      /* 131:0x6CAEF..0x6CB1A */
         || (_battle_units[si].Abilities /*+1C*/ & 0x2000)) {               /* 131:0x6CB1C..0x6CB2F */
            if (_battle_units[si].status == 0)                              /* 131:0x6CB31..0x6CB43 */
                Battle_Unit_Heal(si, 1, 0);                      /* 131:0x6CB45..0x6CB4D */
        }
    }
}                                                                /* 131:0x6CB5F..0x6CB63 */

/* ovl98 slot 0 */
void FUN_744A0(void)                                             /* 131:0x744A0 */
{
    int flag;  /* [bp-2] */
    int si, di;

    g_C482 = 0;                                                  /* 131:0x744A8 */
    g_C484 = 0;                                                  /* 131:0x744AE */
    for (si = 0; si < 30; si++) {                                /* 131:0x744B4..0x744B6, 131:0x7457D..0x74581, 131:0x74583 */
        flag = 0;                                                /* 131:0x744B9 */
#if BUILD == CP160
        if (combat_enchantments[si] != 0)                                         /* 131:—  160:0x744BE..0x744C8 */
#else
        if (combat_enchantments[si] == 1)                                         /* 131:0x744BE..0x744C8 */
#endif
            flag = 1;                                            /* 131:0x744CA */
        if (si == 20                                             /* 131:0x744CF..0x744D2 */
         || si == 21) {                                          /* 131:0x744D4..0x744D7 */
            if (combat_enchantments[si] > 0)                                      /* 131:0x744D9..0x744E3 */
                flag = 1;                                        /* 131:0x744E5, 131:0x744EA */
            else
                flag = 0;                                        /* 131:0x744EC */
        }
        if (flag != 1)                                           /* 131:0x744F1..0x744F5 */
            continue;                                            /* 131:0x744F7 */
        di = si / 2;                                             /* 131:0x744FA..0x74501 */
        if (si % 2 == 0) {                                       /* 131:0x74503..0x7450D */
            W(0xC4C2 + g_C482 * 4) = W(0xC4FE + W(0x50AC + di * 4) * 2);  /* 131:0x7450F..0x74527 */
            W(0xC4C4 + g_C482 * 4) = W(0x50AE + di * 4);         /* 131:0x7452B..0x7453D */
            g_C482++;                                            /* 131:0x74541, 131:0x74545 */
        } else {
            W(0xC486 + g_C484 * 4) = W(0xC4FE + W(0x50AC + di * 4) * 2);  /* 131:0x74547..0x7455F */
            W(0xC488 + g_C484 * 4) = W(0x50AE + di * 4);         /* 131:0x74563..0x74575 */
            g_C484++;                                            /* 131:0x74579 */
        }
    }
}                                                                /* 131:0x74586..0x7458B */

/* ovl98 slot 3: one side's non-input turn */
void FUN_7464F(int side)                                         /* 131:0x7464F */
{
    int r;  /* [bp-2] */

    if (side != g_C436)                                          /* 131:0x74656..0x7465D, 131:0x7465F */
        FUN_831CB(side + 0x14, g_C480, g_C47E, g_C47C);          /* 131:0x74661..0x74673, 131:0x74678 */
    r = FUN_7B750();                                             /* 131:0x7467B, 131:0x74680 */
    if (r == -1) {                                               /* 131:0x74683..0x74687 */
        FUN_744A0();                                             /* 131:0x74689..0x7468A */
        FUN_8972C(side);                                         /* 131:0x7468D..0x7468E, 131:0x74693 */
    }
}                                                                /* 131:0x74694..0x74698 */

/* ovl98 slot 4 */
void FUN_74699(void)                                             /* 131:0x74699 */
{
    int r;  /* [bp-2] */

    g_C58A = -1;                                                 /* 131:0x7469F */
    g_927C = 0;                                                  /* 131:0x746A5 */
    g_9282 = 0;                                                  /* 131:0x746AB */
    FUN_181FC(1, 0xEE);                                          /* 131:0x746B1..0x746B9 */
    g_C79A = 0;                                                  /* 131:0x746C0 */
    if (g_C430 == 0) {                                           /* 131:0x746C6..0x746CB */
        g_927C = 0;                                              /* 131:0x746CD */
        g_9282 = 0;                                              /* 131:0x746D3 */
        FUN_7464F(g_C434);                                       /* 131:0x746D9..0x746DE */
    }
    r = FUN_7B750();                                             /* 131:0x746E2, 131:0x746E7 */
    if (r == -1) {                                               /* 131:0x746EA..0x746EE */
        FUN_6C5C7();                                             /* 131:0x746F0 */
        if (_combat_defender_player == g_C434) {                 /* 131:0x746F5..0x746FC */
            FUN_7464F(_combat_defender_player);                  /* 131:0x746FE..0x74703 */
            g_C430 = 1;                                          /* 131:0x74707 */
        }
        g_C79A = 1;                                              /* 131:0x7470D */
        if (g_C432 == 1)                                         /* 131:0x74713..0x74718 */
            FUN_7464F(g_C436);                                   /* 131:0x7471A..0x7471F */
    }
}                                                                /* 131:0x74723..0x74726 */

/* ovl91 slot 4 */
void FUN_6D18C(int idx)                                          /* 131:0x6D18C */
{
    _battle_units[g_C582].Moving /*+52*/ = 0;                               /* 131:0x6D18F..0x6D19D */
    g_C582 = idx;                                                /* 131:0x6D1A3..0x6D1A6 */
}                                                                /* 131:0x6D1A9..0x6D1AA */

/* ovl91 slot 8 */
int FUN_6D85B(void)                                              /* 131:0x6D85B */
{
    int si;

    if (g_9284 != 1)                                             /* 131:0x6D85F..0x6D864 */
        return 0;                                                /* 131:0x6D866..0x6D868 */
    for (si = 0; si < _combat_total_unit_count; si++)            /* 131:0x6D86A..0x6D86C, 131:0x6D8AA..0x6D8AF */
        if (_battle_units[si].status == 0                                   /* 131:0x6D86E..0x6D880 */
         && _battle_units[si].controller_idx == _combat_attacker_player     /* 131:0x6D882..0x6D898 */
         && Battle_Unit_In_City_Wall_Box(si) == 1)               /* 131:0x6D89A..0x6D89B, 131:0x6D8A0..0x6D8A4 */
            g_C418++;                                            /* 131:0x6D8A6 */
    /* falls off with ax undefined */
}                                                                /* 131:0x6D8B1..0x6D8B3 */

#if BUILD == CP160
#define F448_UA_UNKNOWN_0800          0x0800        /* Abilities +0x1C, test byte +0x1D with 8: 160:0x761C1 */
#endif
/* ovl98 slot 15: combat unit loader */
int FUN_75D93(int count, int *list)                              /* 131:0x75D93 */
{
    int si, di;

    for (si = 0; si < 36; si++) {                                /* 131:0x75D98..0x75D9A, 131:0x75DC1..0x75DC5 */
        _battle_units[si].status = 6;                                       /* 131:0x75D9C..0x75DA9 */
#if BUILD == CP160
        g_D380 = 0;                                                         /* 131:—  160:0x75DAE */
        g_D382 = 0;                                                         /* 131:—  160:0x75DB4 */
        _battle_units[si].bufpi /*+0E*/ = -1;                               /* 131:—  160:0x75DBB */
#else
        _battle_units[si].bufpi /*+0E*/ = -1;                               /* 131:0x75DAE..0x75DBB */
#endif
    }
    _combat_total_unit_count = 0;                                /* 131:0x75DC7 */
    for (si = 0; si < count; si++) {                             /* 131:0x75DCD..0x75DCF, 131:0x75EEA..0x75EEE, 131:0x75EF0 */
        Load_Battle_Unit(list[si], &_battle_units[_combat_total_unit_count]);  /* 131:0x75DD2..0x75DF0 */
        if (_UNITS[_battle_units[_combat_total_unit_count].unit_idx].type == FAR_W(((uint8_t far *)_SPELL_DATA), 0x62C)) {  /* 131:0x75DF8..0x75E23 */
            g_D382 = 1;                                          /* 131:0x75E25 */
            _battle_units[_combat_total_unit_count].status = 3;             /* 131:0x75E2B..0x75E39 */
        }
        _battle_units[_combat_total_unit_count].bufpi = Combat_Figure_Load(_UNITS[list[si]].type, si); /* 131:0x75E3E..0x75E5B, 131:0x75E60..0x75E72 */
        _battle_units[_combat_total_unit_count].controller_idx = (char)_combat_attacker_player;  /* 131:0x75E76..0x75E87 */
        if (_battle_units[_combat_total_unit_count].controller_idx != g_BD8C) {  /* 131:0x75E8B..0x75EA2 */
            _UNITS[_battle_units[_combat_total_unit_count].unit_idx].b_0B = 0;  /* 131:0x75EA4..0x75EC0 */
            _UNITS[_battle_units[_combat_total_unit_count].unit_idx].Rd_Constr_Left = -1;  /* 131:0x75EC5..0x75EE1 */
        }
        _combat_total_unit_count++;                              /* 131:0x75EE6 */
    }
    if (_combat_attacker_player != g_BD8C)                       /* 131:0x75EF3..0x75EFA */
        g_C43E = _combat_attacker_player;                        /* 131:0x75EFC..0x75EFF */
    di = 0;                                                      /* 131:0x75F02 */
    for (si = 0; si < g_BD92; si++) {                            /* 131:0x75F04..0x75F06, 131:0x76046..0x7604B, 131:0x7604D */
        if (_UNITS[si].wx != g_C480) continue;                   /* 131:0x75F09..0x75F1D, 131:0x75F1F */
        if (_UNITS[si].wy != g_C47E) continue;                   /* 131:0x75F22..0x75F37, 131:0x75F39 */
#if BUILD == CP160
        if (_UNITS[si].in_tower /*+14, byte*/ != 1                /* 131:—  160:0x75F3C..0x75F41 */
         && _UNITS[si].wp != g_C47C) continue;                   /* 131:—  160:0x75F48..0x75F51, 160:0x75F53 */
#else
        if (_UNITS[si].wp != g_C47C) continue;                   /* 131:0x75F3C..0x75F51, 131:0x75F53 */
#endif
        if (_UNITS[si].owner_idx != _combat_defender_player) continue;  /* 131:0x75F56..0x75F6B, 131:0x75F6D */
        if (_UNITS[si].owner_idx != g_BD8C)                      /* 131:0x75F70..0x75F85 */
            _UNITS[si].b_0B = 0;                                 /* 131:0x75F87..0x75F93 */
        Load_Battle_Unit(si, &_battle_units[_combat_total_unit_count]);     /* 131:0x75F98..0x75FAC */
        if (_UNITS[_battle_units[_combat_total_unit_count].unit_idx].type == FAR_W(((uint8_t far *)_SPELL_DATA), 0x62C)) {  /* 131:0x75FB4..0x75FDF */
            g_D380 = 1;                                          /* 131:0x75FE1 */
            _battle_units[_combat_total_unit_count].status = 3;             /* 131:0x75FE7..0x75FF5 */
        }
        _battle_units[_combat_total_unit_count].bufpi = Combat_Figure_Load(_UNITS[si].type, _combat_total_unit_count); /* 131:0x75FFA..0x76011, 131:0x76016..0x76028 */
        _battle_units[_combat_total_unit_count].controller_idx = (char)_combat_defender_player;  /* 131:0x7602C..0x7603D */
        di++;                                                    /* 131:0x76041 */
        _combat_total_unit_count++;                              /* 131:0x76042 */
    }
    if (_combat_defender_player == -1)                           /* 131:0x76050..0x76055 */
        _combat_defender_player = 6;                             /* 131:0x76057 */
    if (_combat_attacker_player == -1)                           /* 131:0x7605D..0x76062 */
        _combat_attacker_player = 6;                             /* 131:0x76064 */
    if (_combat_defender_player != g_BD8C)                       /* 131:0x7606A..0x76071 */
        g_C43E = _combat_defender_player;                        /* 131:0x76073..0x76076 */
    if (g_C43E == -1)                                            /* 131:0x76079..0x7607E */
        g_C43E = 6;                                              /* 131:0x76080 */
    if (_combat_attacker_player == g_BD8C) {                     /* 131:0x76086..0x7608D */
        g_C436 = _combat_attacker_player;                        /* 131:0x7608F..0x76092 */
        g_C434 = _combat_defender_player;                        /* 131:0x76095..0x76098, 131:0x760A3 */
    } else {
        g_C436 = _combat_defender_player;                        /* 131:0x7609A..0x7609D */
        g_C434 = _combat_attacker_player;                        /* 131:0x760A0..0x760A3 */
    }
    for (si = 0; si < _combat_total_unit_count; si++) {          /* 131:0x760A6..0x760A8, 131:0x76238..0x7623D, 131:0x7623F */
        _battle_units[si].cgx /*+44*/ = 0;                                  /* 131:0x760AB..0x760B8 */
#if BUILD == CP160
        /* jmp 0x760EA over FUN_760C0 and nops to 0x7616D; es:bx still addresses
         * _battle_units[si], and the same fields are cleared in the same order */
        _battle_units[si].cgy = 0;                                          /* 131:—  160:0x760BE, 160:0x7616D */
        _battle_units[si].target_cgx = 0;                                   /* 131:—  160:0x76173 */
        _battle_units[si].target_cgy = 0;                                   /* 131:—  160:0x76179 */
        _battle_units[si].move_anim_ctr = 0;                                /* 131:—  160:0x7617F */
        _battle_units[si].outline_magic_realm = 0;                          /* 131:—  160:0x76185 */
        _battle_units[si].Atk_FigLoss = 0;                                  /* 131:—  160:0x7618B */
        _battle_units[si].Moving = 0;                                       /* 131:—  160:0x76191 */
        _battle_units[si].action = 0;                                       /* 131:—  160:0x76197 */
        _battle_units[si].gibs = 0;                                         /* 131:—  160:0x7619D */
        _battle_units[si].Unknown_5A = 0;                                   /* 131:—  160:0x761A3 */
        _battle_units[si].Always_Animate = 0;                               /* 131:—  160:0x761A9 */
        _battle_units[si].Melee_Anim = 0;                                   /* 131:—  160:0x761AF */
        _battle_units[si].Image_Effect = 0;                                 /* 131:—  160:0x761B5 */
        _battle_units[si].Move_Bob = 0;                                     /* 131:—  160:0x761BB */
        if (!(_battle_units[si].Abilities & F448_UA_UNKNOWN_0800)           /* test byte +0x1D, 8: 131:—  160:0x761C1..0x761C6 */
         && (char)g_C520 != E8C0_RET_UNKNOWN_6                              /* cmp byte [0xC520],6: 131:—  160:0x761C8..0x761CD */
         && *(signed char *)(0x1B0 + _UNITS[_battle_units[si].unit_idx].type * 0x24) > 0  /* 131:—  160:0x761CF..0x761FC */
         && (_battle_units[si].b_16 & 2)                                    /* 131:—  160:0x761FE..0x76210 */
         && !(_battle_units[si].b_16 & 8))                                  /* 131:—  160:0x76212..0x76224 */
            _battle_units[si].status = 3;                                   /* 131:—  160:0x76226..0x76233 */
#else
        _battle_units[si].cgy /*+46*/ = 0;                                  /* 131:0x760BE..0x760CB */
        _battle_units[si].target_cgx /*+48*/ = 0;                           /* 131:0x760D1..0x760DE */
        _battle_units[si].target_cgy /*+4A*/ = 0;                           /* 131:0x760E4..0x760F1 */
        _battle_units[si].move_anim_ctr /*+4C*/ = 0;                        /* 131:0x760F7..0x76104 */
        _battle_units[si].outline_magic_realm /*+50*/ = 0;                  /* 131:0x7610A..0x76117 */
        _battle_units[si].Atk_FigLoss /*+4E*/ = 0;                          /* 131:0x7611D..0x7612A */
        _battle_units[si].Moving /*+52*/ = 0;                               /* 131:0x76130..0x7613D */
        _battle_units[si].action /*+54*/ = 0;                               /* 131:0x76143..0x76150 */
        _battle_units[si].gibs /*+58*/ = 0;                                 /* 131:0x76156..0x76163 */
        _battle_units[si].Unknown_5A = 0;                                   /* 131:0x76169..0x76176 */
        _battle_units[si].Always_Animate /*+5C*/ = 0;                       /* 131:0x7617C..0x76189 */
        _battle_units[si].Melee_Anim /*+5E*/ = 0;                           /* 131:0x7618F..0x7619C */
        _battle_units[si].Image_Effect /*+60*/ = 0;                         /* 131:0x761A2..0x761AF */
        _battle_units[si].Move_Bob /*+62*/ = 0;                             /* 131:0x761B5..0x761C2 */
        if (g_9284 == 1                                          /* 131:0x761C8..0x761CD */
         && *(signed char *)(0x1B0 + _UNITS[_battle_units[si].unit_idx].type * 0x24) > 0  /* 131:0x761CF..0x761FC */
         && (_battle_units[si].b_16 & 2)                                    /* 131:0x761FE..0x76210 */
         && !(_battle_units[si].b_16 & 8))                                  /* 131:0x76212..0x76224 */
            _battle_units[si].status = 3;                                   /* 131:0x76226..0x76233 */
#endif
    }
    FUN_87823(_combat_attacker_player);                          /* 131:0x76242..0x76246 */
    FUN_87823(_combat_defender_player);                          /* 131:0x7624B..0x76250 */
    if (W(0x9F1C + _combat_attacker_player * 0x4C8) == 0xD6)     /* 131:0x76256..0x76266 */
        W(0x9F16 + _combat_attacker_player * 0x4C8) = 0;         /* 131:0x76268..0x76272, 131:0x76278 */
    else
        W(0x9F16 + _combat_attacker_player * 0x4C8) = W(0x9F20 + _combat_attacker_player * 0x4C8); /* 131:0x7627A..0x76294 */
    if (_combat_defender_player != 6) {                          /* 131:0x76298..0x7629D */
        if (W(0x9F1C + _combat_defender_player * 0x4C8) == 0xD6)  /* 131:0x7629F..0x762AF */
            W(0x9F16 + _combat_defender_player * 0x4C8) = 0;     /* 131:0x762B1..0x762BB, 131:0x762C1 */
        else
            W(0x9F16 + _combat_defender_player * 0x4C8) = W(0x9F20 + _combat_defender_player * 0x4C8);  /* 131:0x762C3..0x762DD */
        /* join */                                               /* 131:0x762E1 */
    } else
        W(0x9F16 + _combat_defender_player * 0x4C8) = 0;         /* 131:0x762E3..0x762ED */
    return di;                                                   /* 131:0x762F3..0x762F5 */
}                                                                /* 131:0x762F7..0x762FA */

#if BUILD == CP160
/* CP 1.60 near helper inside FUN_75D93's freed stores [0x760C0,0x760EA), outside that routine's
 * flow; its only caller is 0x75C49 (outside this section), which reaches it with si live.
 * Removes battle unit si by moving the last one into its slot. */
static void FUN_760C0(int si /* the caller's SI */)              /* 131:—  160:0x760C0 */
{
    uint8_t far *dst, far *src;
    int n;

    _combat_total_unit_count--;                                  /* 131:—  160:0x760C0 */
    dst = (uint8_t far *)&_battle_units[si];                     /* 131:—  160:0x760C4..0x760CF */
    src = (uint8_t far *)&_battle_units[_combat_total_unit_count];  /* 131:—  160:0x760D1..0x760D8 */
    /* 0x6E word moves advancing one byte (xchg/mov/xchg/mov, inc, inc, loop): the net effect is
     * dst[0..0x6E] = src[0..0x6E], so byte 0 of _battle_units[si + 1] receives byte 0 of
     * _battle_units[_combat_total_unit_count + 1] */
    for (n = 0; n < BATTLE_UNIT_SIZE; n++)                           /* 131:—  160:0x760DA, 160:0x760E5..0x760E7 */
        *(uint16_t far *)(dst + n) = *(uint16_t far *)(src + n); /* 131:—  160:0x760DD..0x760E2 */
}                                                                /* 131:—  160:0x760E9 */
#endif

/* ovl105 slot 0 */
int FUN_7B750(void)                                              /* 131:0x7B750 */
{
    int l_2;  /* [bp-2] */
    int si, di;

    di = 0;                                                      /* 131:0x7B758 */
    l_2 = 0;                                                     /* 131:0x7B75A */
    for (si = 0; si < _combat_total_unit_count; si++) {          /* 131:0x7B75F..0x7B761, 131:0x7B7DD..0x7B7E2, 131:0x7B7E4 */
        if (_battle_units[si].status != 0)                                  /* 131:0x7B763..0x7B775 */
            continue;
        if (_battle_units[si].controller_idx == _combat_attacker_player) {  /* 131:0x7B777..0x7B78D */
            if (_battle_units[si].Confusion_State == 2)                     /* 131:0x7B78F..0x7B7A1 */
                l_2++;                                           /* 131:0x7B7A3, 131:0x7B7A6 */
            else
                di++;                                            /* 131:0x7B7A8 */
            /* 131:0x7B7A9 */
        } else if (_battle_units[si].controller_idx == _combat_defender_player) {  /* 131:0x7B7AB..0x7B7C1 */
            if (_battle_units[si].Confusion_State == 2)                     /* 131:0x7B7C3..0x7B7D5 */
                di++;                                            /* 131:0x7B7D7, 131:0x7B7D8 */
            else
                l_2++;                                           /* 131:0x7B7DA */
        }
    }
    if (di == 0)                                                 /* 131:0x7B7E7..0x7B7E9 */
        return _combat_defender_player;                          /* 131:0x7B7EB..0x7B7EE */
    if (l_2 == 0)                                                /* 131:0x7B7F1..0x7B7F5 */
        return _combat_attacker_player;                          /* 131:0x7B7F7..0x7B7FA */
    if (g_C51C > 50)                                             /* 131:0x7B7FC..0x7B801 */
        return _combat_defender_player;                          /* 131:0x7B803 */
    if (g_C434 == 5)                                             /* 131:0x7B805..0x7B80A */
        return -1;                                               /* 131:0x7B80C */
    if (g_C408 != 0)                                             /* 131:0x7B80F..0x7B814 */
        return -1;
#if BUILD == CP160
    if (g_C51C <= 0)                                             /* 131:—  160:0x7B816..0x7B81B */
        return -1;
#else
    if (g_C51C <= 1)                                             /* 131:0x7B816..0x7B81B */
        return -1;
#endif
    if (FUN_9F7B8(g_C434) != 1)                                  /* 131:0x7B81D..0x7B821, 131:0x7B826..0x7B82A */
        return -1;
    for (si = 0; si < _combat_total_unit_count; si++) {          /* 131:0x7B82C..0x7B82E, 131:0x7B881..0x7B886 */
        if (_battle_units[si].controller_idx == g_C434) {                   /* 131:0x7B830..0x7B846 */
            _battle_units[si].action = 0x96;                                /* 131:0x7B848..0x7B855 */
            if (_battle_units[si].status == 0)                              /* 131:0x7B85B..0x7B86D */
                _battle_units[si].status = 2;                               /* 131:0x7B86F..0x7B87C */
        }
    }
    g_924A = 1;                                                  /* 131:0x7B888 */
    return g_C436;                                               /* 131:0x7B88E..0x7B891 */
    /* shared "return -1" */                                     /* 131:0x7B894..0x7B897 */
}                                                                /* 131:0x7B89A..0x7B89F */

/* ovl103 slot 7 */
void FUN_7A80A(int side)                                         /* 131:0x7A80A */
{
    int r;  /* [bp-2] */
    int si, di;

    r = 0;                                                       /* 131:0x7A812 */
#if BUILD == CP160
    di = 0;                                                      /* 131:—  160:0x7A817; nops 160:0x7A819..0x7A81A */
    if (FUN_7A8C7(side) == 1)                                    /* 131:—  160:0x7A81B..0x7A820, 160:0x7A824..0x7A827 */
        g_C51E = 1;                                              /* 131:—  160:0x7A829, 160:0x7A82F */
    else
        g_C406 = 0;                                              /* 131:—  160:0x7A831; nops 160:0x7A837..0x7A848 */
    if (_battle_units[g_C582].movement_points > 0                           /* 131:—  160:0x7A849..0x7A85C */
     && _battle_units[g_C582].controller_idx == g_C436)                     /* 131:—  160:0x7A85E..0x7A875 */
        g_C406 = 0;                                              /* 131:—  160:0x7A877 */
#else
    for (di = 0; di == 0; ) {                                    /* 131:0x7A817..0x7A819, 131:0x7A83E..0x7A840 */
        r = FUN_7A8C7(side);                                     /* 131:0x7A81B..0x7A820, 131:0x7A824 */
        if (r == 1)                                              /* 131:0x7A827..0x7A82B */
            g_C51E = 1;                                          /* 131:0x7A82D, 131:0x7A833 */
        else
            g_C406 = 0;                                          /* 131:0x7A835 */
        di = 1;                                                  /* 131:0x7A83B */
    }
    if (g_9444 == 0) {                                           /* 131:0x7A842..0x7A847 */
        if (_battle_units[g_C582].movement_points > 0                       /* 131:0x7A849..0x7A85C */
         && _battle_units[g_C582].controller_idx == g_C436)                 /* 131:0x7A85E..0x7A875 */
            g_C406 = 0;                                          /* 131:0x7A877 */
    }                                                            /* 131:0x7A87D */
#endif
    if (_battle_units[g_C582].controller_idx != g_C436) {                   /* 131:0x7A87F..0x7A896 */
        for (si = 0; si < _combat_total_unit_count; si++) {      /* 131:0x7A898..0x7A89A, 131:0x7A8BA..0x7A8BF */
#if BUILD == CP160
            if (_battle_units[si].controller_idx == g_C436) {    /* 131:—  160:0x7A89C..0x7A8B2 */
#else
            if (_battle_units[si].controller_idx == _combat_attacker_player) {  /* 131:0x7A89C..0x7A8B2 */
#endif
                g_C582 = si;                                     /* 131:0x7A8B4 */
                break;                                           /* 131:0x7A8B8 */
            }
        }
    }
}                                                                /* 131:0x7A8C1..0x7A8C6 */

/* ===========================================================================
 * F424 -- MoM 1.31 combat-entry writers: the battle-memory setup 0x7AB77, the square
 * classifier 0xED6A5, the combat-start classifier 0x9E8C0, the per-side status pass
 * 0x9E979 and the lookup 0x7A46B. Only MoM 1.31 was examined, so each annotation
 * carries only its 131 field. Notation as in F399: _battle_units[] is the battle-unit array (far
 * [0x922A]), _UNITS[] the unit array (far [0x9EC2]), combat_enchantments[] the byte block at far
 * [0x922E], g_XXXX the DGROUP word at 0xXXXX (_combat_node_type for 0xC7C2); F398 field
 * names are labels. These routines read grid, _CITIES, _NODES and _SPELL_DATA
 * through byte views, retaining the binary's raw offsets. f_0xADDR names a resident routine by
 * file offset. Not standalone compilable C. Findings, callee evidence, open questions and
 * ledgers: F424.combat-entry.evidence.md.
 * ======================================================================== */
#define F424_GRID_PLANE_STRIDE        0x12C0  /* imul 0x12C0 on the third argument: 131:0x9E92E, 0xED6AB */
#define F424_GRID_ROW_STRIDE          0x78    /* imul 0x78 on the second: 131:0x9E93C, 0xED6B9 */
#define F424_GRID_MODULUS_UNKNOWN_2FA 0x2FA   /* mov bx,0x2FA; xor dx,dx; div bx (unsigned) */
/* the word at far [0x9CDC] + c*0x12C0 + b*0x78 + a*2; no index is bounds-checked */
#define F424_GRID_WORD(a, b, c) \
    (*(unsigned far *)((char far *)grid + (c) * F424_GRID_PLANE_STRIDE \
                       + (b) * F424_GRID_ROW_STRIDE + (a) * 2))

#define ED6A5_LIM_UNKNOWN_25A         0x25A
#define ED6A5_LIM_UNKNOWN_1D8         0x1D8
#define ED6A5_LIM_UNKNOWN_1D3         0x1D3
#define ED6A5_LIM_UNKNOWN_1C3         0x1C3
#define ED6A5_LIM_UNKNOWN_E8          0xE8
#define ED6A5_LIM_UNKNOWN_C4          0xC4
#define ED6A5_LIM_UNKNOWN_A1          0xA1
#define ED6A5_RESIDUE_UNKNOWN_1       1

#define G9284_UNKNOWN_1               1       /* cmp word [0x9284],1: 131:0x9E8DF */
#define T9CBC_STRIDE                  0x72    /* imul 0x72 on g_9286: 131:0x9E8E9, 0x9E907 */
#define T9CBC_OFF_UNKNOWN_58          0x58    /* signed byte > 0: 131:0x9E8F4 */
#define T9CBC_OFF_UNKNOWN_49          0x49    /* signed byte > 0: 131:0x9E912 */
#define CE_IDX_UNKNOWN_1              1       /* es:[bx+1]: 131:0x9E8FF */
#define CE_IDX_UNKNOWN_3              3       /* es:[bx+3]: 131:0x9E91D */
#define CE_VAL_UNKNOWN_2              2       /* byte immediate: 131:0x9E8FF, 0x9E91D */
#define CE_CLEARED_BYTES              0x1E    /* cmp si,0x1E: 131:0x7ACA5 */
#define E8C0_ARG_D_UNKNOWN_1          1       /* cmp word [bp+0xC],1: 131:0x9E922 */
#define E8C0_RET_UNKNOWN_1            1
#define E8C0_RET_UNKNOWN_2            2
#define E8C0_RET_UNKNOWN_3            3
#define E8C0_RET_UNKNOWN_4            4
#define E8C0_RET_UNKNOWN_6            6
#define E8C0_RESIDUE_UNKNOWN_A8       0xA8
#define E8C0_RESIDUE_UNKNOWN_A9       0xA9
#define E8C0_RESIDUE_UNKNOWN_AA       0xAA

#define BU_ABILITIES_UNKNOWN_1000     0x1000        /* test word +0x1C: 131:0x9E9C5 */
#define UNITS_ENCH_UNKNOWN_00010000   0x00010000UL  /* and dx,0 / and ax,1 on +0x18/+0x1A: 131:0x9E9F0..0x9E9F3 */
#define T912C_OFF_UNKNOWN_62C         0x62C         /* word compared with _UNITS +0x05: 131:0x9EA1F */
#define BU_MOVE_FLAGS_UNKNOWN_08      0x08          /* test byte +0x16: 131:0x9EA71 */
#define BU_MOVE_FLAGS_UNKNOWN_04      0x04          /* test byte +0x16: 131:0x9EA85 */

#define T9CCC_STRIDE                  0x30    /* imul 0x30: 131:0x7A47A */
#define T9CCC_LOOP_BOUND_UNKNOWN_1E   0x1E    /* cmp cx,0x1E: 131:0x7A4F9; not established as the table size */
#define T9CCC_OFF_UNKNOWN_02          0x02
#define T9CCC_OFF_UNKNOWN_04          0x04    /* signed inner-loop bound */
#define T9CCC_OFF_UNKNOWN_05          0x05    /* read at row + k + 5 */
#define T9CCC_OFF_UNKNOWN_19          0x19    /* read at row + k + 0x19 */
#define T9CCC_OFF_UNKNOWN_2D          0x2D
#define CMB_NODE_NONE                 (-1)    /* mov di,0xFFFF: 131:0x7A470; cmp di,-1: 0x7A4F3, 0x7A4FE */

#define AB77_PARAS_BU                 0xF9    /* 131:0x7AB7B; 0xF90 bytes; 36 * 0x6E = 0xF78 */
#define AB77_PARAS_SIDE_ARRAY         6       /* 131:0x7AB98, 0x7ABB5, 0x7ABD2 */
#define AB77_PARAS_CE                 3       /* 131:0x7AC79 */
#define AB77_PARAS_C550               0x37    /* 131:0x7AF41 */
#define DS_5852_COMPIX                0x5852  /* DS:0x5852 = "COMPIX\0" (file 0x2ECF2) */
/* second argument of FUN_08283; meaning not established */
#define F8283_ID_UNKNOWN_01 0x01
#define F8283_ID_UNKNOWN_02 0x02
#define F8283_ID_UNKNOWN_03 0x03
#define F8283_ID_UNKNOWN_04 0x04
#define F8283_ID_UNKNOWN_05 0x05
#define F8283_ID_UNKNOWN_06 0x06
#define F8283_ID_UNKNOWN_07 0x07
#define F8283_ID_UNKNOWN_08 0x08
#define F8283_ID_UNKNOWN_09 0x09
#define F8283_ID_UNKNOWN_0A 0x0A
#define F8283_ID_UNKNOWN_0B 0x0B
#define F8283_ID_UNKNOWN_0C 0x0C
#define F8283_ID_UNKNOWN_0D 0x0D
#define F8283_ID_UNKNOWN_0E 0x0E
#define F8283_ID_UNKNOWN_0F 0x0F
#define F8283_ID_UNKNOWN_12 0x12
#define F8283_ID_UNKNOWN_14 0x14
#define F8283_ID_UNKNOWN_15 0x15
#define F8283_ID_UNKNOWN_16 0x16
#define F8283_ID_UNKNOWN_17 0x17
#define F8283_ID_UNKNOWN_18 0x18
#define F8283_ID_UNKNOWN_19 0x19
#define F8283_ID_UNKNOWN_1A 0x1A
#define F8283_ID_UNKNOWN_1B 0x1B
#define F8283_ID_UNKNOWN_1C 0x1C
#define F8283_ID_UNKNOWN_29 0x29
#define F8283_ID_UNKNOWN_3C 0x3C
#define F8283_ID_UNKNOWN_4F 0x4F
#define F8283_ID_UNKNOWN_50 0x50
#define F8283_ID_BASE_UNKNOWN_1D      0x1D    /* add ax,0x1D: 131:0x7AEAE */
#define F8283_ID_BASE_UNKNOWN_26      0x26    /* add ax,0x26: 131:0x7AED6 */
#define F8283_ID_BASE_UNKNOWN_3D      0x3D    /* add ax,0x3D: 131:0x7AEFE */
#define AB77_COUNT_C5A8               9       /* cmp si,9: 131:0x7AEC7 */
#define AB77_COUNT_C7AA               3       /* cmp si,3: 131:0x7AEEF */
#define AB77_COUNT_924C               0x12    /* cmp si,0x12: 131:0x7AF17 */
#define AB77_COUNT_C550               0x12    /* cmp si,0x12: 131:0x7AF59 */
/* word arrays addressed as [bx+disp] with a negative 16-bit disp, 0x10000 - disp */
#define g_C5A8  ((unsigned near *)0xC5A8)     /* [bx-0x3A58] */
#define g_C7AA  ((unsigned near *)0xC7AA)     /* [bx-0x3856] */
#define g_924C  ((unsigned near *)0x924C)     /* [bx-0x6DB4] */
#define g_C550  ((unsigned near *)0xC550)     /* [bx-0x3AB0] */

/* ovl161 slot 0: classifies the grid word of square (a, b, c); returns 0 or 1 */
int FUN_ED6A5(int a, int b, int c)                               /* 131:0xED6A5 */
{
    int t;  /* cx */

    t = F424_GRID_WORD(a, b, c) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xED6A8..0xED6D1 */
    if (t >= ED6A5_LIM_UNKNOWN_25A)                              /* 131:0xED6D3..0xED6D7 */
        return 0;                                                /* 131:0xED6D9, 131:0xED6DB */
    if (t > ED6A5_LIM_UNKNOWN_1D8)                               /* 131:0xED6DD..0xED6E1 */
        return 1;                                                /* 131:0xED6E3 */
    if (t > ED6A5_LIM_UNKNOWN_1D3)                               /* 131:0xED6E5..0xED6E9 */
        return 0;                                                /* 131:0xED6EB */
    if (t > ED6A5_LIM_UNKNOWN_1C3)                               /* 131:0xED6ED..0xED6F1 */
        return 1;                                                /* 131:0xED6F3 */
    if (t > ED6A5_LIM_UNKNOWN_E8)                                /* 131:0xED6F5..0xED6F9 */
        return 0;                                                /* 131:0xED6FB */
    if (t > ED6A5_LIM_UNKNOWN_C4)                                /* 131:0xED6FD..0xED701 */
        return 1;                                                /* 131:0xED703 */
    if (t > ED6A5_LIM_UNKNOWN_A1)                                /* 131:0xED705..0xED709 */
        return 0;                                                /* 131:0xED70B */
    if (t == ED6A5_RESIDUE_UNKNOWN_1)                            /* 131:0xED70D..0xED710 */
        return 0;                                                /* 131:0xED712 */
    return 1;                                                    /* 131:0xED714, 131:0xED717 */
}                                                                /* 131:0xED719..0xED71A */

/* ovl124 slot 0: far-called from 0x6B227 with d = 0 and from 0x7EA52 with d = 1 */
int FUN_9E8C0(int a, int b, int c, int d)                        /* 131:0x9E8C0 */
{
    int r;  /* si */
    int t;  /* di */

    r = 0;                                                       /* 131:0x9E8C5 */
    if (FUN_ED6A5(a, b, c) != 0)                                 /* 131:0x9E8C7..0x9E8DA, 131:0x9E8D0 */
        r = E8C0_RET_UNKNOWN_6;                                  /* 131:0x9E8DC */
    if (g_9284 == G9284_UNKNOWN_1) {                             /* 131:0x9E8DF..0x9E8E4 */
        if (((signed char far *)_CITIES)[g_9286 * T9CBC_STRIDE + T9CBC_OFF_UNKNOWN_58] > 0)  /* 131:0x9E8E6..0x9E8F9 */
            combat_enchantments[CE_IDX_UNKNOWN_1] = CE_VAL_UNKNOWN_2;             /* 131:0x9E8FB..0x9E8FF */
        if (((signed char far *)_CITIES)[g_9286 * T9CBC_STRIDE + T9CBC_OFF_UNKNOWN_49] > 0)  /* 131:0x9E904..0x9E917 */
            combat_enchantments[CE_IDX_UNKNOWN_3] = CE_VAL_UNKNOWN_2;             /* 131:0x9E919..0x9E91D */
        if (d == E8C0_ARG_D_UNKNOWN_1)                           /* 131:0x9E922..0x9E926 */
            r = E8C0_RET_UNKNOWN_1;                              /* 131:0x9E928 */
    }
    t = F424_GRID_WORD(a, b, c) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0x9E92B..0x9E954 */
    if (t == E8C0_RESIDUE_UNKNOWN_A8)                            /* 131:0x9E956..0x9E95A */
        r = E8C0_RET_UNKNOWN_2;                                  /* 131:0x9E95C */
    if (t == E8C0_RESIDUE_UNKNOWN_A9)                            /* 131:0x9E95F..0x9E963 */
        r = E8C0_RET_UNKNOWN_3;                                  /* 131:0x9E965 */
    if (t == E8C0_RESIDUE_UNKNOWN_AA)                            /* 131:0x9E968..0x9E96C */
        r = E8C0_RET_UNKNOWN_4;                                  /* 131:0x9E96E */
    return r;                                                    /* 131:0x9E971, 131:0x9E973 */
}                                                                /* 131:0x9E975..0x9E978 */

/* ovl124 slot 1: far-called from 0x87823 (at 0x8782E), 0x7EBC2 and 0x7EBCF */
int FUN_9E979(int p)                                             /* 131:0x9E979 */
{
    int si;
    int n;  /* di */

    n = 0;                                                       /* 131:0x9E97E */
    if (FUN_ED6A5(g_C480, g_C47E, g_C47C) == 1) {                /* 131:0x9E980..0x9E997, 131:0x9E999, 131:0x9E98C */
        for (si = 0; si < _combat_total_unit_count; si++) {      /* 131:0x9E99C, 131:0x9E99E, 131:0x9EA2B..0x9EA30, 131:0x9EA32 */
            if (_battle_units[si].controller_idx /*+35*/ != p)              /* 131:0x9E9A1..0x9E9B6 */
                continue;
            if ((_battle_units[si].Abilities /*+1C*/ & BU_ABILITIES_UNKNOWN_1000)                      /* 131:0x9E9B8..0x9E9CB */
             || (_UNITS[_battle_units[si].unit_idx /*+30*/].enchantments /*+18*/
                    & UNITS_ENCH_UNKNOWN_00010000)                                          /* 131:0x9E9CD..0x9E9F8 */
             || _UNITS[_battle_units[si].unit_idx].type /*+05*/
                    == *(int far *)((char far *)((uint8_t far *)_SPELL_DATA) + T912C_OFF_UNKNOWN_62C))            /* 131:0x9E9FA..0x9EA24 */
                return 0;                                        /* 131:0x9EA26, 131:0x9EA28 */
        }
        for (si = 0; si < _combat_total_unit_count; si++) {      /* 131:0x9EA35, 131:0x9EA37, 131:0x9EA9F..0x9EAA4 */
            if (_battle_units[si].controller_idx == p                       /* 131:0x9EA39..0x9EA4E */
             && _battle_units[si].UNKNOWN_12 /*+12*/ == 0                   /* 131:0x9EA50..0x9EA62 */
             && !(_battle_units[si].Move_Flags /*+16*/ & BU_MOVE_FLAGS_UNKNOWN_08)  /* 131:0x9EA64..0x9EA76 */
             && !(_battle_units[si].Move_Flags & BU_MOVE_FLAGS_UNKNOWN_04)) {        /* 131:0x9EA78..0x9EA8A */
                _battle_units[si].status /*+34*/ = BUS_UNKNOWN_3;           /* 131:0x9EA8C..0x9EA99 */
                n++;                                             /* 131:0x9EA9E */
            }
        }
    }
    return n;                                                    /* 131:0x9EAA6, 131:0x9EAA8 */
}                                                                /* 131:0x9EAAB..0x9EAAE */

/* ovl103 entry 0x7A46B: far-called from 0x6B237 */
void FUN_7A46B(void)                                             /* 131:0x7A46B */
{
    int cx, si;
    int found;  /* di */
    signed char far *row;

    found = CMB_NODE_NONE;                                       /* 131:0x7A470 */
    for (cx = 0;                                                 /* 131:0x7A473, 131:0x7A475 */
         cx < T9CCC_LOOP_BOUND_UNKNOWN_1E && found == CMB_NODE_NONE; /* 131:0x7A4F9..0x7A501, 131:0x7A503 */
         cx++) {                                                 /* 131:0x7A4F8 */
        row = (signed char far *)_NODES + cx * T9CCC_STRIDE;     /* 131:0x7A478..0x7A483 */
        if (row[T9CCC_OFF_UNKNOWN_02] != g_C47C)                 /* 131:0x7A485..0x7A48E */
            continue;
        for (si = 0;                                             /* 131:0x7A490, 131:0x7A492 */
             si < row[T9CCC_OFF_UNKNOWN_04]                      /* 131:0x7A4DD..0x7A4F1 */
             && found == CMB_NODE_NONE;                          /* 131:0x7A4F3..0x7A4F6 */
             si++) {                                             /* 131:0x7A4DC */
            if (row[si + T9CCC_OFF_UNKNOWN_05] == g_C480         /* 131:0x7A494..0x7A4AC */
             && row[si + T9CCC_OFF_UNKNOWN_19] == g_C47E)        /* 131:0x7A4AE..0x7A4C6 */
                found = row[T9CCC_OFF_UNKNOWN_2D];               /* 131:0x7A4C8..0x7A4DA */
        }
    }
    _combat_node_type = found;                                   /* 131:0x7A506 */
}                                                                /* 131:0x7A50A..0x7A50D */

/* ovl103 entry 0x7AB77: far-called from 0x6B1A8 */
void FUN_7AB77(void)                                             /* 131:0x7AB77 */
{
    int si;

    _battle_units = FUN_07F20(FUN_07E1C(g_998E, AB77_PARAS_BU));         /* 131:0x7AB7B..0x7AB95, 131:0x7AB83, 131:0x7AB8B */
    holy_bonus = FUN_07F20(FUN_07E1C(g_998E, AB77_PARAS_SIDE_ARRAY)); /* 131:0x7AB98..0x7ABB2, 131:0x7ABA0, 131:0x7ABA8 */
    g_C89A = FUN_07F20(FUN_07E1C(g_998E, AB77_PARAS_SIDE_ARRAY)); /* 131:0x7ABB5..0x7ABCF, 131:0x7ABBD, 131:0x7ABC5 */
    g_C896 = FUN_07F20(FUN_07E1C(g_998E, AB77_PARAS_SIDE_ARRAY)); /* 131:0x7ABD2..0x7ABEC, 131:0x7ABDA, 131:0x7ABE2 */
    g_C580 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_01, g_998E);  /* 131:0x7ABEF..0x7AC03, 131:0x7ABFB */
    g_C57E = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_02, g_998E);  /* 131:0x7AC06..0x7AC1A, 131:0x7AC12 */
    g_C57C = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_03, g_998E);  /* 131:0x7AC1D..0x7AC31, 131:0x7AC29 */
    g_C57A = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_04, g_998E);  /* 131:0x7AC34..0x7AC48, 131:0x7AC40 */
    g_C576 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_14, g_998E);  /* 131:0x7AC4B..0x7AC5F, 131:0x7AC57 */
    g_C578 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_15, g_998E);  /* 131:0x7AC62..0x7AC76, 131:0x7AC6E */
    combat_enchantments     = FUN_07F20(FUN_07E1C(g_998E, AB77_PARAS_CE));         /* 131:0x7AC79..0x7AC93, 131:0x7AC81, 131:0x7AC89 */
    for (si = 0; si < CE_CLEARED_BYTES; si++)                    /* 131:0x7AC96, 131:0x7AC98, 131:0x7ACA4..0x7ACA8 */
        combat_enchantments[si] = 0;                                              /* 131:0x7AC9A..0x7ACA0 */
    g_C4FE = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_05, g_998E);  /* 131:0x7ACAA..0x7ACBE, 131:0x7ACB6 */
    g_C500 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_06, g_998E);  /* 131:0x7ACC1..0x7ACD5, 131:0x7ACCD */
    g_C502 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_07, g_998E);  /* 131:0x7ACD8..0x7ACEC, 131:0x7ACE4 */
    g_C504 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_08, g_998E);  /* 131:0x7ACEF..0x7AD03, 131:0x7ACFB */
    g_C506 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_09, g_998E);  /* 131:0x7AD06..0x7AD1A, 131:0x7AD12 */
    g_C508 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_0A, g_998E);  /* 131:0x7AD1D..0x7AD31, 131:0x7AD29 */
    g_C50A = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_0B, g_998E);  /* 131:0x7AD34..0x7AD48, 131:0x7AD40 */
    g_C50C = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_0C, g_998E);  /* 131:0x7AD4B..0x7AD5F, 131:0x7AD57 */
    g_C50E = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_0D, g_998E);  /* 131:0x7AD62..0x7AD76, 131:0x7AD6E */
    g_C510 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_0E, g_998E);  /* 131:0x7AD79..0x7AD8D, 131:0x7AD85 */
    g_C512 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_0F, g_998E);  /* 131:0x7AD90..0x7ADA4, 131:0x7AD9C */
    g_C514 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_29, g_998E);  /* 131:0x7ADA7..0x7ADBB, 131:0x7ADB3 */
    g_C516 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_3C, g_998E);  /* 131:0x7ADBE..0x7ADD2, 131:0x7ADCA */
    g_C518 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_4F, g_998E);  /* 131:0x7ADD5..0x7ADE9, 131:0x7ADE1 */
    g_C51A = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_50, g_998E);  /* 131:0x7ADEC..0x7AE00, 131:0x7ADF8 */
    g_C422 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_16, g_998E);  /* 131:0x7AE03..0x7AE17, 131:0x7AE0F */
    g_C42E = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_17, g_998E);  /* 131:0x7AE1A..0x7AE2E, 131:0x7AE26 */
    g_C42C = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_18, g_998E);  /* 131:0x7AE31..0x7AE45, 131:0x7AE3D */
    g_C42A = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_1C, g_998E);  /* 131:0x7AE48..0x7AE5C, 131:0x7AE54 */
    g_C428 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_1A, g_998E);  /* 131:0x7AE5F..0x7AE73, 131:0x7AE6B */
    g_C424 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_19, g_998E);  /* 131:0x7AE76..0x7AE8A, 131:0x7AE82 */
    g_C426 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_1B, g_998E);  /* 131:0x7AE8D..0x7AEA1, 131:0x7AE99 */
    for (si = 0; si < AB77_COUNT_C5A8; si++)                     /* 131:0x7AEA4, 131:0x7AEA6, 131:0x7AEC6..0x7AECA */
        g_C5A8[si] = FUN_08283(DS_5852_COMPIX,
                               si + F8283_ID_BASE_UNKNOWN_1D, g_998E);  /* 131:0x7AEA8..0x7AEC2, 131:0x7AEB6 */
    for (si = 0; si < AB77_COUNT_C7AA; si++)                     /* 131:0x7AECC, 131:0x7AECE, 131:0x7AEEE..0x7AEF2 */
        g_C7AA[si] = FUN_08283(DS_5852_COMPIX,
                               si + F8283_ID_BASE_UNKNOWN_26, g_998E);  /* 131:0x7AED0..0x7AEEA, 131:0x7AEDE */
    for (si = 0; si < AB77_COUNT_924C; si++)                     /* 131:0x7AEF4, 131:0x7AEF6, 131:0x7AF16..0x7AF1A */
        g_924C[si] = FUN_08283(DS_5852_COMPIX,
                               si + F8283_ID_BASE_UNKNOWN_3D, g_998E);  /* 131:0x7AEF8..0x7AF12, 131:0x7AF06 */
    g_C7B0 = FUN_08283(DS_5852_COMPIX, F8283_ID_UNKNOWN_12, g_998E);  /* 131:0x7AF1C..0x7AF30, 131:0x7AF28 */
    Mark_Block(g_998E);                                          /* 131:0x7AF33..0x7AF37 */
    for (si = 0; si < AB77_COUNT_C550; si++)                     /* 131:0x7AF3D, 131:0x7AF3F, 131:0x7AF58..0x7AF5C */
        g_C550[si] = FUN_07E1C(g_998E, AB77_PARAS_C550);         /* 131:0x7AF41..0x7AF54, 131:0x7AF49 */
    Release_Block(g_998E);                                       /* 131:0x7AF5E..0x7AF62 */
    FUN_7AF70();                                                 /* 131:0x7AF69..0x7AF6A */
}                                                                /* 131:0x7AF6D..0x7AF6F */

/* ===========================================================================
 * F425 -- MoM 1.31 battlefield builder 0xD89F0 (overlay 154 slot 0) and the eight
 * overlay-161 square predicates it calls. Only MoM 1.31 was examined, so each
 * annotation carries only its 131 field. Notation as in F424; the far tables at
 * [0x9CB0], [0x9CB4], [0x9CBC], [0x9CC0], [0x9CC4], [0x9CC8], [0x9CCC] and [0x9CDC]
 * have no established layout and are read by raw offset, and BF is the battlefield
 * at far [0x9274]. The parameter names x, y, layer are use-derived only: the bounds
 * 60/40 and the strides 0x960/0x3C/0x12C0/0x78. 0xD8FC8, the callee that consumes
 * the twelve words, is reconstructed in section F426. Not standalone compilable C.
 * Findings, callee evidence, open questions and ledgers:
 * F425.battlefield-builder.evidence.md.
 * ======================================================================== */
#define F425_GRID_COLS                0x3C    /* cmp 0x3C: 131:0xD8D9F, 0xECCA6 */
#define F425_GRID_ROWS                0x28    /* cmp 0x28: 131:0xD8D93, 0xECCB6 */
#define F425_GRID_CELLS               0x960   /* imul 0x960: 131:0xD8DA8; 0x3C * 0x28 */
/* byte grids at far [0x9CB4] and [0x9CB0]: l*0x960 + y*0x3C + x (131:0xD8DA8, 0xD8DB6, 0xED662) */
#define M9CB4(l, y, x) (((unsigned char far *)g_9CB4)[(l) * F425_GRID_CELLS + (y) * F425_GRID_COLS + (x)])
#define M9CB0(l, y, x) (((unsigned char far *)g_9CB0)[(l) * F425_GRID_CELLS + (y) * F425_GRID_COLS + (x)])
#define M9CB4_UNKNOWN_08              0x08    /* test byte,8: 131:0xD8DC0 */
#define M9CB4_UNKNOWN_10              0x10    /* test byte,0x10: 131:0xD8E19 */
#define M9CB0_UNKNOWN_0               0       /* cmp byte,0: 131:0xED678 */

/* residues of F424_GRID_WORD % 0x2FA tested by the overlay-161 predicates */
#define T9CDC_UNKNOWN_0A2             0x0A2
#define T9CDC_UNKNOWN_0A3             0x0A3
#define T9CDC_UNKNOWN_0A4             0x0A4
#define T9CDC_UNKNOWN_0A5             0x0A5
#define T9CDC_UNKNOWN_0A6             0x0A6
#define T9CDC_UNKNOWN_0A7             0x0A7
#define T9CDC_UNKNOWN_0A8             0x0A8
#define T9CDC_UNKNOWN_0A9             0x0A9
#define T9CDC_UNKNOWN_0AA             0x0AA
#define T9CDC_UNKNOWN_0AB             0x0AB
#define T9CDC_UNKNOWN_0AC             0x0AC
#define T9CDC_UNKNOWN_0AD             0x0AD
#define T9CDC_UNKNOWN_0AE             0x0AE
#define T9CDC_UNKNOWN_0AF             0x0AF
#define T9CDC_UNKNOWN_0B0             0x0B0
#define T9CDC_UNKNOWN_0B1             0x0B1
#define T9CDC_UNKNOWN_0B2             0x0B2
#define T9CDC_UNKNOWN_0B3             0x0B3
#define T9CDC_UNKNOWN_0B4             0x0B4
#define T9CDC_UNKNOWN_0B5             0x0B5
#define T9CDC_UNKNOWN_0B6             0x0B6
#define T9CDC_UNKNOWN_0B7             0x0B7
#define T9CDC_UNKNOWN_0B8             0x0B8
#define T9CDC_UNKNOWN_0C4             0x0C4
#define T9CDC_UNKNOWN_0E8             0x0E8
#define T9CDC_UNKNOWN_102             0x102
#define T9CDC_UNKNOWN_112             0x112
#define T9CDC_UNKNOWN_113             0x113
#define T9CDC_UNKNOWN_123             0x123
#define T9CDC_UNKNOWN_124             0x124
#define T9CDC_UNKNOWN_1C4             0x1C4
#define T9CDC_UNKNOWN_1D3             0x1D3
#define T9CDC_UNKNOWN_1D8             0x1D8
#define T9CDC_UNKNOWN_25A             0x25A

/* [0x9CBC] records, stride T9CBC_STRIDE (imul 0x72: 131:0xD8A36) */
#define T9CBC_OFF_UNKNOWN_0E          0x0E    /* 131:0xD8B2A; indexes the DS:0x1D9C words */
#define T9CBC_OFF_UNKNOWN_0F          0x0F    /* 131:0xD8A41 */
#define T9CBC_OFF_UNKNOWN_10          0x10    /* 131:0xD8A5A */
#define T9CBC_OFF_UNKNOWN_11          0x11    /* 131:0xD8A74 */
#define T9CBC_OFF_UNKNOWN_14          0x14    /* 131:0xD8A8E */
#define T9CBC_OFF_UNKNOWN_42          0x42    /* 131:0xD8BB8 */
#define T9CBC_OFF_UNKNOWN_43          0x43    /* 131:0xD8B87, 0xD8BDC; first byte copied */
#define T9CBC_OFF_UNKNOWN_4B          0x4B    /* 131:0xD8B62 */
#define T9CBC_OFF_UNKNOWN_5A          0x5A    /* 131:0xD8BA0 */
#define T9CBC_OFF_UNKNOWN_5C          0x5C    /* 131:0xD8C17; last byte copied */
#define T9CBC_REC(i)                  ((signed char far *)_CITIES + (i) * T9CBC_STRIDE)

/* [0x9CC8] records, stride 4 (shl 2: 131:0xD8AB5), num_players of them */
#define T9CC8_STRIDE                  4
#define T9CC8_OFF_UNKNOWN_00          0       /* 131:0xD8AD1 */
#define T9CC8_OFF_UNKNOWN_01          1       /* 131:0xD8AE6 */
#define T9CC8_OFF_UNKNOWN_02          2       /* 131:0xD8AFD */
#define T9CC8_OFF_UNKNOWN_03          3       /* 131:0xD8ABD */
#define T9CC8_03_UNKNOWN_1            1       /* cmp byte,1: 131:0xD8ABD */
#define T9CC8_REC(i)                  ((signed char far *)g_9CC8 + (i) * T9CC8_STRIDE)

/* [0x9CC4] records, stride 4 (131:0xD8C3D), 6 scanned (131:0xD8C69) */
#define T9CC4_STRIDE                  4
#define T9CC4_COUNT                   6
#define T9CC4_OFF_UNKNOWN_00          0       /* 131:0xD8C45 */
#define T9CC4_OFF_UNKNOWN_01          1       /* 131:0xD8C59 */
#define T9CC4_REC(i)                  ((signed char far *)g_9CC4 + (i) * T9CC4_STRIDE)

/* [0x9CCC] records, stride T9CCC_STRIDE (imul 0x30: 131:0xD8C74), 0x1E scanned (131:0xD8CD0) */
#define T9CCC_OFF_UNKNOWN_00          0       /* 131:0xD8C7F */
#define T9CCC_OFF_UNKNOWN_01          1       /* 131:0xD8C94 */
#define T9CCC_REC(i)                  ((signed char far *)_NODES + (i) * T9CCC_STRIDE)

/* [0x9CC0] records, stride 0x18 (131:0xD8CDB), 0x66 scanned (131:0xD8D49) */
#define T9CC0_STRIDE                  0x18
#define T9CC0_COUNT                   0x66
#define T9CC0_OFF_UNKNOWN_00          0       /* 131:0xD8CE6 */
#define T9CC0_OFF_UNKNOWN_01          1       /* 131:0xD8CFB */
#define T9CC0_OFF_UNKNOWN_02          2       /* 131:0xD8D12 */
#define T9CC0_OFF_UNKNOWN_03          3       /* 131:0xD8D29 */
#define T9CC0_OFF_UNKNOWN_04          4       /* 131:0xD8D3D */
#define T9CC0_03_UNKNOWN_1            1       /* cmp byte,1: 131:0xD8D29 */
#define T9CC0_REC(i)                  ((signed char far *)g_9CC0 + (i) * T9CC0_STRIDE)

/* DGROUP words at DS:0x1D9C + 0x18*k: +0x16 of 0x18-byte records at DS:0x1D86 whose +0
 * words point to "Barbarian".."Troll" in the file image */
#define DS_1D9C_BASE                  0x1D9C  /* [bx+0x1D9C]: 131:0xD8B36 */
#define DS_1D9C_STRIDE                0x18    /* imul 0x18: 131:0xD8B2F */
#define DS_1D9C_UNKNOWN_1             1       /* 131:0xD8B3D, 0xD8B50 */
#define DS_1D9C_UNKNOWN_2             2       /* 131:0xD8B43, 0xD8B4A */

#define BF_UNKNOWN_157C               0x157C  /* word: 131:0xD8C30 */
#define BF_157E                       0x157E  /* F398 label city_enchantments[]: 131:0xD8A0D, 0xD8BEC */
#define BF_157E_CLEAR_LEN             0x1E    /* cmp si,0x1E: 131:0xD8A25 */

#define D89F0_NEIGHBOUR_CELLS         9       /* cmp si,9: 131:0xD8D60, 0xD8D77 */
#define L36_UNKNOWN_1                 1       /* 131:0xD8DE0 */
#define L18_UNKNOWN_1                 1       /* 131:0xD8B0C; l_18 is never read */
/* l_1C bits: 0xD8FC8 tests bit 0 for BF+0x1578 and bit 1 for BF+0x157A (131:0xD960A,
 * 131:0xD9629); F398 labels those words wall_of_fire and wall_of_darkness */
#define L1C_BIT_BF_1578               0x0001  /* mov word,1: 131:0xD8B8E */
#define L1C_BIT_BF_157A               0x0002  /* add word,2: 131:0xD8BA7 */
/* l_0C: 0xD8FC8's unsigned switch index (0..14; above 14 skips the switch) */
#define L0C_UNKNOWN_0                 0
#define L0C_UNKNOWN_1                 1
#define L0C_UNKNOWN_2                 2
#define L0C_UNKNOWN_3                 3
#define L0C_UNKNOWN_4                 4
#define L0C_UNKNOWN_6                 6       /* cmp word,6: 131:0xD8F15 */
#define L0C_9CCC_MINUEND              7       /* mov dx,7: 131:0xD8CC7 */
#define L0C_9CC0_ADDEND               4       /* add ax,4: 131:0xD8D42 */
/* l_14: 0xF2710 picks a DS string pair by it: 1, 2, 6 CMBGRASS/CMBGRASC, 3 CMBDESRT/
 * CMBDESRC, 4 CMBMOUNT/CMBMOUNC, 5 CMBTUNDR/CMBTUNDC; 0 loads none */
#define L14_UNKNOWN_0                 0
#define L14_UNKNOWN_1                 1
#define L14_UNKNOWN_2                 2
#define L14_UNKNOWN_3                 3
#define L14_UNKNOWN_4                 4
#define L14_UNKNOWN_5                 5
#define L14_UNKNOWN_6                 6
#define LAYER_UNKNOWN_1               1       /* cmp word [bp+0xA],1: 131:0xD8F20 */
#define G706E_UNKNOWN_0               0
#define G706E_UNKNOWN_1               1
#define G9272_UNKNOWN_0               0
#define GD152_UNKNOWN_0               0
#define G709C_UNKNOWN_0               0
#define F425_PRED_TRUE                1       /* cmp ax,1 after each predicate call */
#define F425_FALSE                    0
#define F425_TRUE                     1
/* the long g_7846:g_7848 is the whole state of the generator at 0x0FFA8 */
#define SQUARE_SEED_LAYER_ADDEND      5       /* add ax,5: 131:0xD8F4B */
#define SQUARE_SEED_ADDEND            0x2737L /* add ax,0x2737; adc dx,0: 131:0xD8F57 */

/* ovl154 slot 0: far-called from 0x6B1D9 (combat start) and 0xD5A11 */
void FUN_D89F0(int x, int y, int layer)                          /* 131:0xD89F0 */
{
    int  si;                          /* SI */
    int  l_02, l_04, l_06;            /* [bp-2], [bp-4], [bp-6] */
    long l_0A;                        /* [bp-0xA] lo, [bp-8] hi */
    int  l_0C, l_0E, l_10, l_12, l_14, l_16, l_18, l_1A, l_1C;
    signed char far *l_20;            /* [bp-0x20] off / [bp-0x1E] seg */
    signed char far *l_24;            /* [bp-0x24] off / [bp-0x22] seg */
    int  l_36[D89F0_NEIGHBOUR_CELLS]; /* [bp-0x36] */
    int  l_48[D89F0_NEIGHBOUR_CELLS]; /* [bp-0x48] */

    g_9272 = G9272_UNKNOWN_0;                                  /* 131:0xD89FB */
    l_1C = 0;                                                  /* 131:0xD8A01 */

    l_20 = (signed char far *)battlefield + BF_157E;           /* 131:0xD8A06 */
    for (si = 0; si < BF_157E_CLEAR_LEN; si++)                 /* 131:0xD8A17  131:0xD8A24  131:0xD8A28 */
        l_20[si] = 0;                                          /* 131:0xD8A1B */

    l_0C = L0C_UNKNOWN_0;                                      /* 131:0xD8A2A */
    for (si = 0; si < num_cities; si++) {                          /* 131:0xD8A2F  131:0xD8C1F  131:0xD8C24 */
        if (T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_0F] != x) continue;     /* 131:0xD8A34  131:0xD8A48 */
        if (T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_10] != y) continue;     /* 131:0xD8A4D  131:0xD8A62 */
        if (T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_11] != layer) continue; /* 131:0xD8A67  131:0xD8A7C */

        l_0E = T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_14];            /* 131:0xD8A81 */
        if (l_0E == 0) {                                       /* 131:0xD8A96 */
            l_0C = L0C_UNKNOWN_1;                              /* 131:0xD8A9C */
        } else {
            l_0C = L0C_UNKNOWN_2;                              /* 131:0xD8AA4 */
            for (l_02 = 0; l_02 < num_players; l_02++) {            /* 131:0xD8AA9  131:0xD8B11  131:0xD8B14 */
                if (T9CC8_REC(l_02)[T9CC8_OFF_UNKNOWN_03] == T9CC8_03_UNKNOWN_1 /* 131:0xD8AB0  131:0xD8AC2 */
                    && T9CC8_REC(l_02)[T9CC8_OFF_UNKNOWN_00] == x     /* 131:0xD8AC4  131:0xD8AD7 */
                    && T9CC8_REC(l_02)[T9CC8_OFF_UNKNOWN_01] == y     /* 131:0xD8AD9  131:0xD8AEE */
                    && T9CC8_REC(l_02)[T9CC8_OFF_UNKNOWN_02] == layer) { /* 131:0xD8AF0  131:0xD8B05 */
                    l_0C = L0C_UNKNOWN_3;                      /* 131:0xD8B07 */
                    l_18 = L18_UNKNOWN_1;                      /* 131:0xD8B0C (never read) */
                }
            }

            l_10 = *(int near *)(DS_1D9C_BASE                  /* 131:0xD8B1D */
                   + T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_0E] * DS_1D9C_STRIDE);
            if (l_10 == DS_1D9C_UNKNOWN_1)                     /* 131:0xD8B3D */
                l_10 = DS_1D9C_UNKNOWN_2;                      /* 131:0xD8B43 */
            else if (l_10 == DS_1D9C_UNKNOWN_2)                /* 131:0xD8B4A */
                l_10 = DS_1D9C_UNKNOWN_1;                      /* 131:0xD8B50 */

            if (T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_4B] != 0)      /* 131:0xD8B55  131:0xD8B67 */
                l_16 = F425_TRUE;                              /* 131:0xD8B69 */
            else
                l_16 = F425_FALSE;                             /* 131:0xD8B70 */

            l_1C = 0;                                          /* 131:0xD8B75 */
            if (T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_43] != 0)      /* 131:0xD8B7A  131:0xD8B8C */
                l_1C = L1C_BIT_BF_1578;                        /* 131:0xD8B8E (mov) */
            if (T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_5A] != 0)      /* 131:0xD8B93  131:0xD8BA5 */
                l_1C += L1C_BIT_BF_157A;                       /* 131:0xD8BA7 (add) */

            if (T9CBC_REC(si)[T9CBC_OFF_UNKNOWN_42] >= 0)      /* 131:0xD8BAB  131:0xD8BBD (signed) */
                l_1A = F425_TRUE;                              /* 131:0xD8BBF */
            else
                l_1A = F425_FALSE;                             /* 131:0xD8BC6 */
        }

        /* both arms (0xD8AA1 jumps here): copy rec+0x43..+0x5C to BF+0x157E..; the test
         * runs first (jmp 0xD8C0A at 0xD8BF6) and compares 16-bit offsets only, unsigned */
        l_20 = T9CBC_REC(si) + T9CBC_OFF_UNKNOWN_43;           /* 131:0xD8BCB */
        l_24 = (signed char far *)battlefield + BF_157E;       /* 131:0xD8BE5 */
        while ((unsigned)(FP_OFF(_CITIES) + si * T9CBC_STRIDE + T9CBC_OFF_UNKNOWN_5C)
               >= FP_OFF(l_20)) {                              /* 131:0xD8C0A  131:0xD8C1D */
            *l_24 = *l_20;                                     /* 131:0xD8BF8 */
            l_20++;                                            /* 131:0xD8C04 (offset word only) */
            l_24++;                                            /* 131:0xD8C07 (offset word only) */
        }
    }

    *(int far *)((char far *)battlefield + BF_UNKNOWN_157C) = layer; /* 131:0xD8C29 */

    for (si = 0; si < T9CC4_COUNT; si++)                       /* 131:0xD8C35  131:0xD8C68  131:0xD8C6C */
        if (T9CC4_REC(si)[T9CC4_OFF_UNKNOWN_00] == x           /* 131:0xD8C39  131:0xD8C4B */
            && T9CC4_REC(si)[T9CC4_OFF_UNKNOWN_01] == y)       /* 131:0xD8C4D  131:0xD8C61 */
            l_0C = L0C_UNKNOWN_4;                              /* 131:0xD8C63 */

    for (si = 0; si < T9CCC_LOOP_BOUND_UNKNOWN_1E; si++)       /* 131:0xD8C6E  131:0xD8CCF  131:0xD8CD3 */
        if (T9CCC_REC(si)[T9CCC_OFF_UNKNOWN_00] == x           /* 131:0xD8C72  131:0xD8C85 */
            && T9CCC_REC(si)[T9CCC_OFF_UNKNOWN_01] == y        /* 131:0xD8C87  131:0xD8C9C */
            && T9CCC_REC(si)[T9CCC_OFF_UNKNOWN_02] == layer)   /* 131:0xD8C9E  131:0xD8CB3 */
            l_0C = L0C_9CCC_MINUEND - T9CCC_REC(si)[T9CCC_OFF_UNKNOWN_2D]; /* 131:0xD8CB5 */

    for (si = 0; si < T9CC0_COUNT; si++)                       /* 131:0xD8CD5  131:0xD8D48  131:0xD8D4C */
        if (T9CC0_REC(si)[T9CC0_OFF_UNKNOWN_00] == x           /* 131:0xD8CD9  131:0xD8CEC */
            && T9CC0_REC(si)[T9CC0_OFF_UNKNOWN_01] == y        /* 131:0xD8CEE  131:0xD8D03 */
            && T9CC0_REC(si)[T9CC0_OFF_UNKNOWN_02] == layer    /* 131:0xD8D05  131:0xD8D1A */
            && T9CC0_REC(si)[T9CC0_OFF_UNKNOWN_03] == T9CC0_03_UNKNOWN_1) /* 131:0xD8D1C  131:0xD8D2E */
            l_0C = T9CC0_REC(si)[T9CC0_OFF_UNKNOWN_04] + L0C_9CC0_ADDEND; /* 131:0xD8D30 */

    for (si = 0; si < D89F0_NEIGHBOUR_CELLS; si++)             /* 131:0xD8D4E  131:0xD8D5F  131:0xD8D63 */
        l_36[si] = 0;                                          /* 131:0xD8D52 */
    for (si = 0; si < D89F0_NEIGHBOUR_CELLS; si++)             /* 131:0xD8D65  131:0xD8D76  131:0xD8D7A */
        l_48[si] = 0;                                          /* 131:0xD8D69 */

    for (l_06 = y - 1; l_06 < y + 2; l_06++)                   /* 131:0xD8D7C  131:0xD8DF1  131:0xD8DF4  131:0xD8DFD */
        for (l_04 = x - 1; l_04 < x + 2; l_04++)               /* 131:0xD8D85  131:0xD8DE4  131:0xD8DE7  131:0xD8DEF */
            if (l_06 >= 0                                      /* 131:0xD8D8D */
                && l_06 < F425_GRID_ROWS                       /* 131:0xD8D93 */
                && l_04 >= 0                                   /* 131:0xD8D99 */
                && l_04 < F425_GRID_COLS                       /* 131:0xD8D9F */
                && (M9CB4(layer, l_06, l_04) & M9CB4_UNKNOWN_08)) /* 131:0xD8DA5  131:0xD8DC4 */
                l_36[1 + (l_06 - y + 1) * 3 + (l_04 - x)]      /* 131:0xD8DC6 (base bp-0x34 = &l_36[1]) */
                    = L36_UNKNOWN_1;

    if (M9CB4(layer, y, x) & M9CB4_UNKNOWN_10)                 /* 131:0xD8DFF  131:0xD8E1D */
        l_12 = F425_TRUE;                                      /* 131:0xD8E1F */
    else
        l_12 = F425_FALSE;                                     /* 131:0xD8E26 */

    l_14 = L14_UNKNOWN_0;                                      /* 131:0xD8E2B */
    if (FUN_ED62B(x, y, layer) == F425_PRED_TRUE) {            /* 131:0xD8E30  131:0xD8E37  131:0xD8E42 */
        l_14 = L14_UNKNOWN_6;                                  /* 131:0xD8E44 */
    } else if (FUN_ED8B7(x, y, layer) == F425_PRED_TRUE) { /* 131:0xD8E4C  131:0xD8E53  131:0xD8E5E */
        l_14 = L14_UNKNOWN_2;                                  /* 131:0xD8E60 */
    } else if (FUN_ED904(x, y, layer) == F425_PRED_TRUE) { /* 131:0xD8E68  131:0xD8E6F  131:0xD8E7A */
        l_14 = L14_UNKNOWN_4;                                  /* 131:0xD8E7C */
        g_706E = G706E_UNKNOWN_0;                              /* 131:0xD8E81 */
    } else if (FUN_ED95D(x, y, layer) == F425_PRED_TRUE) { /* 131:0xD8E8A  131:0xD8E91  131:0xD8E9C */
        l_14 = L14_UNKNOWN_3;                                  /* 131:0xD8E9E */
        g_706E = G706E_UNKNOWN_0;                              /* 131:0xD8EA3 */
    } else if (FUN_EDA0F(x, y, layer) == F425_PRED_TRUE        /* 131:0xD8EAB  131:0xD8EB2  131:0xD8EBD */
               || FUN_EDA5A(x, y, layer) == F425_PRED_TRUE) { /* 131:0xD8EBF  131:0xD8EC6  131:0xD8ED1 */
        l_14 = L14_UNKNOWN_1;                                  /* 131:0xD8ED3 */
    } else if (FUN_ECC94(x, y, layer) == F425_PRED_TRUE) { /* 131:0xD8EDA  131:0xD8EE1  131:0xD8EEC */
        l_14 = L14_UNKNOWN_1;                                  /* 131:0xD8EEE */
    } else if (FUN_ED9BC(x, y, layer) == F425_PRED_TRUE) { /* 131:0xD8EF5  131:0xD8EFC  131:0xD8F07 */
        l_14 = L14_UNKNOWN_5;                                  /* 131:0xD8F09 */
    } else {
        l_14 = L14_UNKNOWN_0;                                  /* 131:0xD8F10 */
    }

    if (l_0C == L0C_UNKNOWN_6)                                 /* 131:0xD8F15 */
        l_14 = L14_UNKNOWN_6;                                  /* 131:0xD8F1B */

    if (layer == LAYER_UNKNOWN_1)                              /* 131:0xD8F20 */
        g_706E = G706E_UNKNOWN_1;                              /* 131:0xD8F26 */

    /* save the generator state g_7846:g_7848 and install a square-derived one */
    l_0A = FUN_0FF59();                                        /* 131:0xD8F2C */
    FUN_0FF48((long)x * y * (layer + SQUARE_SEED_LAYER_ADDEND) /* 131:0xD8F37  131:0xD8F42  131:0xD8F52 */
              + SQUARE_SEED_ADDEND);                           /* 131:0xD8F57  131:0xD8F5F */

    FUN_F2710(l_14, layer);                                    /* 131:0xD8F66  131:0xD8F6C */

    if (g_709C == G709C_UNKNOWN_0)                             /* 131:0xD8F73  131:0xD8F78 */
        FUN_D8FC8(l_0C, l_10, l_36, l_12, l_14, l_48,          /* 131:0xD8F7A  131:0xD8FA4 */
                       l_16, g_D382, g_D380, l_1A, l_0E, l_1C); /* l_36/l_48: near SS offsets */

    g_D152 = GD152_UNKNOWN_0;                                  /* 131:0xD8FAA */
    FUN_0FF48(l_0A);                                           /* 131:0xD8FB0  131:0xD8FB6 (restore) */
    FUN_F2840();                                               /* 131:0xD8FBD */
}

/* ovl161 slot 2 */
int FUN_ECC94(int x, int y, int layer)                           /* 131:0xECC94 */
{
    int t;                                                     /* SI; x in CX, y in DI */

    if (x < 0)                                                 /* 131:0xECC9F */
        x += F425_GRID_COLS;                                   /* 131:0xECCA3 */
    if (x >= F425_GRID_COLS)                                   /* 131:0xECCA6 */
        x -= F425_GRID_COLS;                                   /* 131:0xECCAB */
    if (y < 0)                                                 /* 131:0xECCAE */
        return F425_FALSE;                                     /* 131:0xECCB2 */
    if (y >= F425_GRID_ROWS)                                   /* 131:0xECCB6 */
        return F425_FALSE;                                     /*   (jmp 0xECCB2) */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xECCBD */
    if (t > T9CDC_UNKNOWN_1D8) return F425_FALSE;              /* 131:0xECCE6 */
    if (t > T9CDC_UNKNOWN_1D3) return F425_TRUE;               /* 131:0xECCEE */
    if (t > T9CDC_UNKNOWN_102) return F425_FALSE;              /* 131:0xECCF6 */
    if (t > T9CDC_UNKNOWN_0E8) return F425_TRUE;               /* 131:0xECCFE */
    if (t > T9CDC_UNKNOWN_0C4) return F425_FALSE;              /* 131:0xECD06 */
    if (t > T9CDC_UNKNOWN_0B8)                                 /* 131:0xECD0E */
        return F425_TRUE;                                      /* 131:0xECD14 (shared TRUE exit) */
    return F425_FALSE;                                         /* 131:0xECD19 */
}

/* ovl161 slot 9 */
int FUN_ED62B(int x, int y, int layer)                           /* 131:0xED62B */
{
    int t;                                                     /* CX; x in SI, y in DI */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xED636 */
    if (M9CB0(layer, y, x) == M9CB0_UNKNOWN_0)                 /* 131:0xED65F  131:0xED678  131:0xED67C */
        return F425_FALSE;                                     /* 131:0xED67E */
    if (t == T9CDC_UNKNOWN_0A3                                 /* 131:0xED682 */
        || t == T9CDC_UNKNOWN_0B7                              /* 131:0xED688 */
        || t == T9CDC_UNKNOWN_0B8                              /* 131:0xED68E */
        || t == T9CDC_UNKNOWN_0A9)                             /* 131:0xED694 */
        return F425_TRUE;                                      /* 131:0xED69A */
    return F425_FALSE;                                         /* 131:0xED69F */
}

/* ovl161 slot 4 */
int FUN_ED8B7(int x, int y, int layer)                           /* 131:0xED8B7 */
{
    int t;                                                     /* CX */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xED8BA */
    if (t == T9CDC_UNKNOWN_0AB)                                /* 131:0xED8E5 */
        return F425_TRUE;                                      /* 131:0xED8EB */
    if (t > T9CDC_UNKNOWN_112                                  /* 131:0xED8F0 */
        && t < T9CDC_UNKNOWN_124)                              /* 131:0xED8F6 */
        return F425_TRUE;                                      /* 131:0xED8FC */
    return F425_FALSE;                                         /* 131:0xED8FE */
}

/* ovl161 slot 32 */
int FUN_ED904(int x, int y, int layer)                           /* 131:0xED904 */
{
    int t;                                                     /* CX */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xED907 */
    if (t == T9CDC_UNKNOWN_0A4                                 /* 131:0xED932 */
        || t == T9CDC_UNKNOWN_0AA                              /* 131:0xED938 */
        || t == T9CDC_UNKNOWN_0B3)                             /* 131:0xED93E */
        return F425_TRUE;                                      /* 131:0xED944 */
    if (t > T9CDC_UNKNOWN_102                                  /* 131:0xED949 */
        && t < T9CDC_UNKNOWN_113)                              /* 131:0xED94F */
        return F425_TRUE;                                      /* 131:0xED955 */
    return F425_FALSE;                                         /* 131:0xED957 */
}

/* ovl161 slot 6 */
int FUN_ED95D(int x, int y, int layer)                           /* 131:0xED95D */
{
    int t;                                                     /* CX */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xED960 */
    if (t > T9CDC_UNKNOWN_123                                  /* 131:0xED98B */
        && t < T9CDC_UNKNOWN_1C4)                              /* 131:0xED991 */
        return F425_TRUE;                                      /* 131:0xED997 */
    if (t == T9CDC_UNKNOWN_0A5                                 /* 131:0xED99C */
        || t == T9CDC_UNKNOWN_0AE                              /* 131:0xED9A2 */
        || t == T9CDC_UNKNOWN_0AF                              /* 131:0xED9A8 */
        || t == T9CDC_UNKNOWN_0B0)                             /* 131:0xED9AE */
        return F425_TRUE;                                      /* 131:0xED9B4 */
    return F425_FALSE;                                         /* 131:0xED9B6 */
}

/* ovl161 slot 33 */
int FUN_ED9BC(int x, int y, int layer)                           /* 131:0xED9BC */
{
    int t;                                                     /* CX */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xED9BF */
    if (t == T9CDC_UNKNOWN_0A7                                 /* 131:0xED9EA */
        || t == T9CDC_UNKNOWN_0B5                              /* 131:0xED9F0 */
        || t == T9CDC_UNKNOWN_0B6)                             /* 131:0xED9F6 */
        return F425_TRUE;                                      /* 131:0xED9FC */
    if (t > T9CDC_UNKNOWN_25A)                                 /* 131:0xEDA01 */
        return F425_TRUE;                                      /* 131:0xEDA07 */
    return F425_FALSE;                                         /* 131:0xEDA09 */
}

/* ovl161 slot 5 */
int FUN_EDA0F(int x, int y, int layer)                           /* 131:0xEDA0F */
{
    int t;                                                     /* CX */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xEDA12 */
    if (t == T9CDC_UNKNOWN_0A6                                 /* 131:0xEDA3D */
        || t == T9CDC_UNKNOWN_0B1                              /* 131:0xEDA43 */
        || t == T9CDC_UNKNOWN_0B2)                             /* 131:0xEDA49 */
        return F425_TRUE;                                      /* 131:0xEDA4F */
    return F425_FALSE;                                         /* 131:0xEDA54 */
}

/* ovl161 slot 7 */
int FUN_EDA5A(int x, int y, int layer)                           /* 131:0xEDA5A */
{
    int t;                                                     /* CX */

    t = F424_GRID_WORD(x, y, layer) % F424_GRID_MODULUS_UNKNOWN_2FA; /* 131:0xEDA5D */
    if (t == T9CDC_UNKNOWN_0A2                                 /* 131:0xEDA88 */
        || t == T9CDC_UNKNOWN_0AC                              /* 131:0xEDA8E */
        || t == T9CDC_UNKNOWN_0AD                              /* 131:0xEDA94 */
        || t == T9CDC_UNKNOWN_0B4                              /* 131:0xEDA9A */
        || t == T9CDC_UNKNOWN_0A8)                             /* 131:0xEDAA0 */
        return F425_TRUE;                                      /* 131:0xEDAA6 */
    return F425_FALSE;                                         /* 131:0xEDAAB */
}

/* ===========================================================================
 * F426 -- MoM 1.31 0xD8FC8 (overlay 154 slot 1, far 0x4D0:0x25; its one call site is
 * the near call at 131:0xD8FA4 in FUN_D89F0). It writes battlefield (far [0x9274])
 * +0x14F2..+0x157A and three 22x21 byte grids, and calls nine overlay-154 routines that
 * are read here only for their battlefield writes. Only MoM 1.31 was examined, so each
 * annotation carries only its 131 field. Parameters are named by frame offset; the
 * record tables behind them are described in F426.battlefield-walls.evidence.md, with
 * the findings, callee check, open questions and ledger. Not standalone compilable C.
 * ======================================================================== */

/* ---- DS globals; battlefield is the far pointer at [0x9274] ---- */
extern int  g_CFA0;                      /* DS:0xCFA0 */
extern int  UNKNOWN_CMBTCITY_RETURN[];   /* DS:0xD11A; [i], i=1..15 = return word of
                                            0x50:0x43("CMBTCITY" DS:0x2A36, i+1, [0x9D1E])
                                            per 0x397A2..0x397BC; meaning unknown */

/* ---- battlefield offsets (raw) ---- */
#define BF_UNKNOWN_039C        0x039C    /* byte grid [22][21] */
#define BF_UNKNOWN_056A        0x056A    /* byte grid [22][21] */
#define BF_UNKNOWN_0E70        0x0E70    /* word; entry count used by 0xD994E */
#define BF_UNKNOWN_10CA        0x10CA    /* word; entry count used by 0xD9D83 */
#define BF_UNKNOWN_1324        0x1324    /* byte grid [22][21] */
#define BF_UNKNOWN_14F2        0x14F2    /* word; code set per location kind */
#define BF_UNKNOWN_14F4        0x14F4    /* word; slot count */
#define BF_UNKNOWN_14F6        0x14F6    /* word[16]; slot column 5..8 */
#define BF_UNKNOWN_1516        0x1516    /* word[16]; slot row 10..13 */
#define BF_UNKNOWN_1536        0x1536    /* word[16]; an UNKNOWN_CMBTCITY_RETURN value */
#define BF_WALLED              0x1556    /* F398 identifier `walled` */
#define BF_WALLS               0x1558    /* word[4][4], F398 identifier `walls` */
#define BF_WALL_OF_FIRE        0x1578    /* F398 identifier */
#define BF_WALL_OF_DARKNESS    0x157A    /* F398 identifier */

#define BF_GRID_ROWS           22        /* raw 0x16 */
#define BF_GRID_COLS           21        /* raw 0x15; also the row stride */
#define BF_WALLS_ROW_STRIDE    8         /* shl ax,3 */
#define BF_SLOT_COL_ORIGIN     5
#define BF_SLOT_ROW_ORIGIN     10        /* raw 0xA */
#define CMBTCITY_ROW_LEN       5

#define BF_W(off)            (*(int far *)((char far *)battlefield + (off)))
#define BF_B(off)            (*(unsigned char far *)((char far *)battlefield + (off)))
#define BF_WARR(off, i)      BF_W((off) + (i) * 2)
#define BF_GRID(off, r, c)   BF_B((off) + (r) * BF_GRID_COLS + (c))
#define BF_WALL(r, c)        BF_W(BF_WALLS + (r) * BF_WALLS_ROW_STRIDE + (c) * 2)

/* ---- arg06: location kind (caller [bp-0xC]) ---- */
#define LOC_KIND_UNKNOWN_0     0
#define LOC_KIND_UNKNOWN_1     1         /* caller: rec72 match, byte +0x14 == 0 */
#define LOC_KIND_UNKNOWN_2     2         /* caller: rec72 match, byte +0x14 != 0 */
#define LOC_KIND_UNKNOWN_3     3         /* caller: kind 2 plus a [0x9CC8] record match */
#define LOC_KIND_UNKNOWN_4     4
#define LOC_KIND_UNKNOWN_5     5
#define LOC_KIND_UNKNOWN_6     6
#define LOC_KIND_UNKNOWN_7     7
#define LOC_KIND_UNKNOWN_8     8
#define LOC_KIND_UNKNOWN_9     9
#define LOC_KIND_UNKNOWN_10    10        /* raw 0xA */
#define LOC_KIND_UNKNOWN_11    11        /* raw 0xB */
#define LOC_KIND_UNKNOWN_12    12        /* raw 0xC */
#define LOC_KIND_UNKNOWN_13    13        /* raw 0xD */
#define LOC_KIND_UNKNOWN_14    14        /* raw 0xE; table limit at 0xD9016 */

/* ---- values stored to +0x14F2 ---- */
#define BF14F2_UNKNOWN_0   0
#define BF14F2_UNKNOWN_1   1
#define BF14F2_UNKNOWN_2   2
#define BF14F2_UNKNOWN_3   3
#define BF14F2_UNKNOWN_4   4
#define BF14F2_UNKNOWN_5   5
#define BF14F2_UNKNOWN_6   6
#define BF14F2_UNKNOWN_7   7
#define BF14F2_UNKNOWN_8   8
#define BF14F2_UNKNOWN_9   9
#define BF14F2_UNKNOWN_10  10            /* raw 0xA */
#define BF14F2_UNKNOWN_11  11            /* raw 0xB */
#define BF14F2_UNKNOWN_12  12            /* raw 0xC */

#define KIND2_FIXED_COUNT  12            /* raw 0xC: threshold and stored count */
#define KIND3_FIXED_COUNT  11            /* raw 0xB */

/* ---- arg0E: square class from the overlay-161 predicates ---- */
#define SQCLASS_UNKNOWN_0  0
#define SQCLASS_UNKNOWN_1  1
#define SQCLASS_UNKNOWN_2  2
#define SQCLASS_UNKNOWN_3  3
#define SQCLASS_UNKNOWN_4  4
#define SQCLASS_UNKNOWN_5  5
#define SQCLASS_UNKNOWN_6  6

/* ---- arg1C bits (caller: rec72 +0x43 != 0, +0x5A != 0) ---- */
#define ARG1C_UNKNOWN_0001 0x0001
#define ARG1C_UNKNOWN_0002 0x0002

/* ---- cell values ---- */
#define WALL_CELL_UNKNOWN_0    0
#define WALL_CELL_UNKNOWN_1    1
#define GRID039C_UNKNOWN_0     0
#define GRID039C_UNKNOWN_1     1         /* written by 0xDB7D5 call 1 */
#define GRID039C_UNKNOWN_2     2         /* written by 0xDB7D5 call 2 */
#define GRID039C_UNKNOWN_4     4
#define GRID056A_UNKNOWN_0     0
#define GRID056A_UNKNOWN_80    0x80
#define GRID056A_UNKNOWN_81    0x81
#define GRID1324_UNKNOWN_0     0


void FUN_D8FC8(int arg06, int arg08, int *arg0A, int arg0C, int arg0E,
                    int *arg10, int arg12, int arg14, int arg16, int arg18,
                    int arg1A, int arg1C)
{
    int  col, row;                        /* si, di */
    int  n;                               /* [bp-6] */
    int  taken;                           /* [bp-8] */
    int  r_col, r_row;                    /* [bp-0xA], [bp-0xC] */
    long seed;                            /* [bp-0x10] lo, [bp-0xE] hi */
    int  clusters_1, clusters_2;          /* [bp-2], [bp-4] */

    BF_W(BF_UNKNOWN_14F4) = 0;                                    /* 131:0xD8FD0 */
    for (row = 0; row <= 3; row++)                                /* 131:0xD8FDB */ /* 131:0xD9003 */
        for (col = 0; col <= 3; col++)                            /* 131:0xD8FDF */ /* 131:0xD8FFD */
            BF_WALL(row, col) = WALL_CELL_UNKNOWN_0;              /* 131:0xD8FE3 */

    seed = FUN_0FF59();                                     /* 131:0xD9008 */

    switch (arg06) {                                              /* 131:0xD9013 */
    default:                                                      /* 131:0xD901B: unsigned > 14, no store */
        break;
    case LOC_KIND_UNKNOWN_0:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_0;                 /* 131:0xD9025 */
        break;
    case LOC_KIND_UNKNOWN_1:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_1;                 /* 131:0xD9033 */
        break;

    case LOC_KIND_UNKNOWN_2:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_2;                 /* 131:0xD9041 */
        if (arg1A >= KIND2_FIXED_COUNT) {                         /* 131:0xD904C */
            n = 0;                                                /* 131:0xD9055 */
            for (row = 0; row <= 3; row++) {                      /* 131:0xD905A */ /* 131:0xD90F3 */
                for (col = 0; col <= 3; col++) {                  /* 131:0xD905F */ /* 131:0xD90EA */
                    if (((col == 0 && row == 0)                   /* 131:0xD9064 */
                         || (col == 3 && row == 0)                /* 131:0xD9071 */
                         || (col == 0 && row == 3)
                         || (col == 3 && row == 3))               /* 131:0xD907E */
                        && arg18 != 0)                            /* 131:0xD9088 */
                        continue;
                    BF_WARR(BF_UNKNOWN_14F6, n) = col + BF_SLOT_COL_ORIGIN;   /* 131:0xD908E */
                    BF_WARR(BF_UNKNOWN_1516, n) = row + BF_SLOT_ROW_ORIGIN;   /* 131:0xD90A3 */
                    /* bytes call Random first (0xD90BC), then read arg08 (0xD90C3) */
                    BF_WARR(BF_UNKNOWN_1536, n) =
                        UNKNOWN_CMBTCITY_RETURN[arg08 * CMBTCITY_ROW_LEN
                                                + Random(CMBTCITY_ROW_LEN)];    /* 131:0xD90B8 */ /* 131:0xD90BC */
                    n++;                                          /* 131:0xD90E6 */
                }
            }
            BF_W(BF_UNKNOWN_14F4) = KIND2_FIXED_COUNT;            /* 131:0xD90FB */
        } else {
            BF_W(BF_UNKNOWN_14F4) = 0;                            /* 131:0xD9109 */
            while (BF_W(BF_UNKNOWN_14F4) < arg1A) {               /* 131:0xD9242 */
                r_col = Random(4) - 1;                              /* 131:0xD9117 */ /* 131:0xD911B */
                r_row = Random(4) - 1;                              /* 131:0xD9125 */ /* 131:0xD9129 */
                col = r_col + BF_SLOT_COL_ORIGIN;                 /* 131:0xD9133 */
                row = r_row + BF_SLOT_ROW_ORIGIN;                 /* 131:0xD913B */
                taken = 0;                                        /* 131:0xD9143 */
                if (arg18 == 1) {                                 /* 131:0xD9148 */
                    if (r_col == 0 && r_row == 0) taken = 1;      /* 131:0xD914E */
                    if (r_col == 0 && r_row == 3) taken = 1;      /* 131:0xD915F */
                    if (r_col == 3 && r_row == 0) taken = 1;      /* 131:0xD9170 */
                    if (r_col == 3 && r_row == 3) taken = 1;      /* 131:0xD9181 */
                }
                for (n = 0; n < BF_W(BF_UNKNOWN_14F4); n++)       /* 131:0xD9192 */ /* 131:0xD91C5 */
                    if (BF_WARR(BF_UNKNOWN_14F6, n) == col        /* 131:0xD91A4 */
                        && BF_WARR(BF_UNKNOWN_1516, n) == row)    /* 131:0xD91B6 */
                        taken = 1;                                /* 131:0xD91BD */
                if (taken == 0) {                                 /* 131:0xD91D3 */
                    BF_WARR(BF_UNKNOWN_14F6, BF_W(BF_UNKNOWN_14F4)) = col;    /* 131:0xD91D9 */
                    BF_WARR(BF_UNKNOWN_1516, BF_W(BF_UNKNOWN_14F4)) = row;    /* 131:0xD91EF */
                    BF_WARR(BF_UNKNOWN_1536, BF_W(BF_UNKNOWN_14F4)) =
                        UNKNOWN_CMBTCITY_RETURN[arg08 * CMBTCITY_ROW_LEN
                                                + Random(CMBTCITY_ROW_LEN)];    /* 131:0xD9205 */ /* 131:0xD9209 */
                    BF_W(BF_UNKNOWN_14F4)++;                      /* 131:0xD9239 */
                }
            }
        }
        BF_W(BF_WALLED) = arg18;                                  /* 131:0xD9253 */
        if (arg18 == 1) {                                         /* 131:0xD925F */
            for (row = 0; row <= 3; row++)                        /* 131:0xD9265 */ /* 131:0xD928D */
                for (col = 0; col <= 3; col++)                    /* 131:0xD9269 */ /* 131:0xD9287 */
                    BF_WALL(row, col) = WALL_CELL_UNKNOWN_1;      /* 131:0xD926D */
            BF_WALL(1, 1) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD9292 */
            BF_WALL(2, 1) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD929D */
            BF_WALL(1, 2) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD92A8 */
            BF_WALL(2, 2) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD92B3 */
        }
        break;                                                    /* 131:0xD92BE */

    case LOC_KIND_UNKNOWN_3:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_3;                 /* 131:0xD92C1 */
        if (arg1A >= KIND3_FIXED_COUNT) {                         /* 131:0xD92CC */
            n = 0;                                                /* 131:0xD92D5 */
            for (row = 0; row <= 3; row++) {                      /* 131:0xD92DA */ /* 131:0xD937D */
                for (col = 0; col <= 3; col++) {                  /* 131:0xD92DF */ /* 131:0xD9374 */
                    if ((((col == 0 && row == 0)                  /* 131:0xD92E4 */
                          || (col == 3 && row == 0)               /* 131:0xD92F1 */
                          || (col == 0 && row == 3)
                          || (col == 3 && row == 3))              /* 131:0xD92FE */
                         && arg18 != 0)                           /* 131:0xD9308 */
                        || (col == 1 && row == 1))                /* 131:0xD930E */
                        continue;
                    BF_WARR(BF_UNKNOWN_14F6, n) = col + BF_SLOT_COL_ORIGIN;   /* 131:0xD9318 */
                    BF_WARR(BF_UNKNOWN_1516, n) = row + BF_SLOT_ROW_ORIGIN;   /* 131:0xD932D */
                    BF_WARR(BF_UNKNOWN_1536, n) =
                        UNKNOWN_CMBTCITY_RETURN[arg08 * CMBTCITY_ROW_LEN
                                                + Random(CMBTCITY_ROW_LEN)];    /* 131:0xD9342 */ /* 131:0xD9346 */
                    n++;                                          /* 131:0xD9370 */
                }
            }
            BF_W(BF_UNKNOWN_14F4) = KIND3_FIXED_COUNT;            /* 131:0xD9385 */
        } else {
            BF_W(BF_UNKNOWN_14F4) = 0;                            /* 131:0xD9393 */
            while (BF_W(BF_UNKNOWN_14F4) < arg1A) {               /* 131:0xD94DD */
                r_col = Random(4) - 1;                              /* 131:0xD93A1 */ /* 131:0xD93A5 */
                r_row = Random(4) - 1;                              /* 131:0xD93AF */ /* 131:0xD93B3 */
                col = r_col + BF_SLOT_COL_ORIGIN;                 /* 131:0xD93BD */
                row = r_row + BF_SLOT_ROW_ORIGIN;                 /* 131:0xD93C5 */
                taken = 0;                                        /* 131:0xD93CD */
                if (r_col == 1 && r_row == 1) taken = 1;          /* 131:0xD93D2 */
                if (arg18 == 1) {                                 /* 131:0xD93E3 */
                    if (r_col == 0 && r_row == 0) taken = 1;      /* 131:0xD93E9 */
                    if (r_col == 0 && r_row == 3) taken = 1;      /* 131:0xD93FA */
                    if (r_col == 3 && r_row == 0) taken = 1;      /* 131:0xD940B */
                    if (r_col == 3 && r_row == 3) taken = 1;      /* 131:0xD941C */
                }
                for (n = 0; n < BF_W(BF_UNKNOWN_14F4); n++)       /* 131:0xD942D */ /* 131:0xD9460 */
                    if (BF_WARR(BF_UNKNOWN_14F6, n) == col        /* 131:0xD943F */
                        && BF_WARR(BF_UNKNOWN_1516, n) == row)    /* 131:0xD9451 */
                        taken = 1;                                /* 131:0xD9458 */
                if (taken == 0) {                                 /* 131:0xD946E */
                    BF_WARR(BF_UNKNOWN_14F6, BF_W(BF_UNKNOWN_14F4)) = col;    /* 131:0xD9474 */
                    BF_WARR(BF_UNKNOWN_1516, BF_W(BF_UNKNOWN_14F4)) = row;    /* 131:0xD948A */
                    BF_WARR(BF_UNKNOWN_1536, BF_W(BF_UNKNOWN_14F4)) =
                        UNKNOWN_CMBTCITY_RETURN[arg08 * CMBTCITY_ROW_LEN
                                                + Random(CMBTCITY_ROW_LEN)];    /* 131:0xD94A0 */ /* 131:0xD94A4 */
                    BF_W(BF_UNKNOWN_14F4)++;                      /* 131:0xD94D4 */
                }
            }
        }
        BF_W(BF_WALLED) = arg18;                                  /* 131:0xD94EE */
        if (arg18 == 1) {                                         /* 131:0xD94FA */
            for (row = 0; row <= 3; row++)                        /* 131:0xD9500 */ /* 131:0xD9528 */
                for (col = 0; col <= 3; col++)                    /* 131:0xD9504 */ /* 131:0xD9522 */
                    BF_WALL(row, col) = WALL_CELL_UNKNOWN_1;      /* 131:0xD9508 */
            BF_WALL(1, 1) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD952D */
            BF_WALL(2, 1) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD9538 */
            BF_WALL(1, 2) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD9543 */
            BF_WALL(2, 2) = WALL_CELL_UNKNOWN_0;                  /* 131:0xD954E */
        }
        break;                                                    /* 131:0xD9559 */

    case LOC_KIND_UNKNOWN_4:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_5;                 /* 131:0xD955B */
        break;
    case LOC_KIND_UNKNOWN_5:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_10;                /* 131:0xD9568 */
        break;
    case LOC_KIND_UNKNOWN_6:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_11;                /* 131:0xD9575 */
        break;
    case LOC_KIND_UNKNOWN_7:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_9;                 /* 131:0xD9582 */
        break;
    case LOC_KIND_UNKNOWN_8:                                      /* 131:0xD958F (jmp to case 12's store) */
    case LOC_KIND_UNKNOWN_12:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_6;                 /* 131:0xD95AD */
        break;
    case LOC_KIND_UNKNOWN_9:                                      /* 131:0xD9591 (jmp to case 13's store) */
    case LOC_KIND_UNKNOWN_13:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_4;                 /* 131:0xD95BA */
        break;
    case LOC_KIND_UNKNOWN_10:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_7;                 /* 131:0xD9593 */
        break;
    case LOC_KIND_UNKNOWN_11:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_8;                 /* 131:0xD95A0 */
        break;
    case LOC_KIND_UNKNOWN_14:
        BF_W(BF_UNKNOWN_14F2) = BF14F2_UNKNOWN_12;                /* 131:0xD95C7 */
        break;
    }

    FUN_0FF48(seed);                                        /* 131:0xD95D4 */ /* 131:0xD95DA */

    for (row = 0; row < BF_GRID_ROWS; row++)                      /* 131:0xD95E1 */ /* 131:0xD9605 */
        for (col = 0; col < BF_GRID_COLS; col++)                  /* 131:0xD95E5 */ /* 131:0xD95FF */
            BF_GRID(BF_UNKNOWN_1324, row, col) = GRID1324_UNKNOWN_0;  /* 131:0xD95E9 */

    if (arg1C & ARG1C_UNKNOWN_0001)                               /* 131:0xD960A */
        BF_W(BF_WALL_OF_FIRE) = 1;                                /* 131:0xD9611 */
    else
        BF_W(BF_WALL_OF_FIRE) = 0;                                /* 131:0xD961E */
    if (arg1C & ARG1C_UNKNOWN_0002)                               /* 131:0xD9629 */
        BF_W(BF_WALL_OF_DARKNESS) = 1;                            /* 131:0xD9630 */
    else
        BF_W(BF_WALL_OF_DARKNESS) = 0;                            /* 131:0xD963D */

    g_CFA0 = arg0C;                                               /* 131:0xD9648 */

    for (row = 0; row < BF_GRID_ROWS; row++)                      /* 131:0xD964E */ /* 131:0xD9672 */
        for (col = 0; col < BF_GRID_COLS; col++)                  /* 131:0xD9652 */ /* 131:0xD966C */
            BF_GRID(BF_UNKNOWN_056A, row, col) = GRID056A_UNKNOWN_0;  /* 131:0xD9656 131:0xD9665 */

    if (arg0E == SQCLASS_UNKNOWN_0) {                             /* 131:0xD9677 */
        for (row = 0; row < BF_GRID_ROWS; row++)                  /* 131:0xD9680 */ /* 131:0xD96A4 */
            for (col = 0; col < BF_GRID_COLS; col++)              /* 131:0xD9684 */ /* 131:0xD969E */
                BF_GRID(BF_UNKNOWN_039C, row, col) = GRID039C_UNKNOWN_4;  /* 131:0xD9688 131:0xD9697 */

        if (arg16 == 1) {                                         /* 131:0xD96A9 */
            BF_GRID(BF_UNKNOWN_056A, 12, 5)  = GRID056A_UNKNOWN_80;   /* 131:0xD96AF 131:0xD96B3  +0x66B */
            BF_GRID(BF_UNKNOWN_056A, 12, 6)  = GRID056A_UNKNOWN_80;   /* 131:0xD96B9 131:0xD96BD  +0x66C */
            BF_GRID(BF_UNKNOWN_056A, 12, 7)  = GRID056A_UNKNOWN_80;   /* 131:0xD96C3 131:0xD96C7  +0x66D */
            BF_GRID(BF_UNKNOWN_056A, 11, 5)  = GRID056A_UNKNOWN_80;   /* 131:0xD96CD 131:0xD96D1  +0x656 */
            BF_GRID(BF_UNKNOWN_056A, 11, 6)  = GRID056A_UNKNOWN_80;   /* 131:0xD96D7 131:0xD96DB  +0x657 */
            BF_GRID(BF_UNKNOWN_056A, 11, 7)  = GRID056A_UNKNOWN_80;   /* 131:0xD96E1 131:0xD96E5  +0x658 */
            BF_GRID(BF_UNKNOWN_056A, 13, 5)  = GRID056A_UNKNOWN_80;   /* 131:0xD96EB 131:0xD96EF  +0x680 */
            BF_GRID(BF_UNKNOWN_056A, 13, 6)  = GRID056A_UNKNOWN_80;   /* 131:0xD96F5 131:0xD96F9  +0x681 */
            BF_GRID(BF_UNKNOWN_056A, 13, 7)  = GRID056A_UNKNOWN_80;   /* 131:0xD96FF 131:0xD9703  +0x682 */
            BF_GRID(BF_UNKNOWN_056A, 13, 8)  = GRID056A_UNKNOWN_81;   /* 131:0xD9709 131:0xD970D  +0x683 */
        }
        if (arg14 == 1) {                                         /* 131:0xD9713 */
            if (arg16 == 1) {                                     /* 131:0xD971C */
                BF_GRID(BF_UNKNOWN_056A, 12, 8)  = GRID056A_UNKNOWN_80;   /* 131:0xD9722 131:0xD9726  +0x66E */
                BF_GRID(BF_UNKNOWN_056A, 12, 9)  = GRID056A_UNKNOWN_80;   /* 131:0xD972C 131:0xD9730  +0x66F */
                BF_GRID(BF_UNKNOWN_056A, 12, 10) = GRID056A_UNKNOWN_80;   /* 131:0xD9736 131:0xD973A  +0x670 */
                BF_GRID(BF_UNKNOWN_056A, 12, 11) = GRID056A_UNKNOWN_80;   /* 131:0xD9740 131:0xD9744  +0x671 */
                BF_GRID(BF_UNKNOWN_056A, 11, 9)  = GRID056A_UNKNOWN_80;   /* 131:0xD974A 131:0xD974E  +0x65A */
                BF_GRID(BF_UNKNOWN_056A, 11, 10) = GRID056A_UNKNOWN_80;   /* 131:0xD9754 131:0xD9758  +0x65B */
                BF_GRID(BF_UNKNOWN_056A, 11, 11) = GRID056A_UNKNOWN_80;   /* 131:0xD975E 131:0xD9762  +0x65C */
                BF_GRID(BF_UNKNOWN_056A, 13, 9)  = GRID056A_UNKNOWN_80;   /* 131:0xD9768 131:0xD976C  +0x684 */
                BF_GRID(BF_UNKNOWN_056A, 13, 10) = GRID056A_UNKNOWN_80;   /* 131:0xD9772 131:0xD9776  +0x685 */
                BF_GRID(BF_UNKNOWN_056A, 13, 11) = GRID056A_UNKNOWN_80;   /* 131:0xD977C 131:0xD9780  +0x686 */
                BF_GRID(BF_UNKNOWN_056A, 13, 12) = GRID056A_UNKNOWN_81;   /* 131:0xD9786 131:0xD978A  +0x687 */
            } else {
                BF_GRID(BF_UNKNOWN_056A, 11, 16) = GRID056A_UNKNOWN_80;   /* 131:0xD9792 131:0xD9796  +0x661 */
                BF_GRID(BF_UNKNOWN_056A, 11, 17) = GRID056A_UNKNOWN_80;   /* 131:0xD979C 131:0xD97A0  +0x662 */
                BF_GRID(BF_UNKNOWN_056A, 11, 18) = GRID056A_UNKNOWN_80;   /* 131:0xD97A6 131:0xD97AA  +0x663 */
                BF_GRID(BF_UNKNOWN_056A, 10, 16) = GRID056A_UNKNOWN_80;   /* 131:0xD97B0 131:0xD97B4  +0x64C */
                BF_GRID(BF_UNKNOWN_056A, 10, 17) = GRID056A_UNKNOWN_80;   /* 131:0xD97BA 131:0xD97BE  +0x64D */
                BF_GRID(BF_UNKNOWN_056A, 10, 18) = GRID056A_UNKNOWN_80;   /* 131:0xD97C4 131:0xD97C8  +0x64E */
                BF_GRID(BF_UNKNOWN_056A, 12, 16) = GRID056A_UNKNOWN_80;   /* 131:0xD97CE 131:0xD97D2  +0x676 */
                BF_GRID(BF_UNKNOWN_056A, 12, 17) = GRID056A_UNKNOWN_80;   /* 131:0xD97D8 131:0xD97DC  +0x677 */
                BF_GRID(BF_UNKNOWN_056A, 12, 18) = GRID056A_UNKNOWN_80;   /* 131:0xD97E2 131:0xD97E6  +0x678 */
                BF_GRID(BF_UNKNOWN_056A, 12, 19) = GRID056A_UNKNOWN_81;   /* 131:0xD97EC 131:0xD97F0  +0x679 */
            }
        }
    } else {
        for (row = 0; row < BF_GRID_ROWS; row++)                  /* 131:0xD97F9 */ /* 131:0xD981D */
            for (col = 0; col < BF_GRID_COLS; col++)              /* 131:0xD97FD */ /* 131:0xD9817 */
                BF_GRID(BF_UNKNOWN_039C, row, col) = GRID039C_UNKNOWN_0;  /* 131:0xD9801 */

        clusters_1 = 0;                                           /* 131:0xD9822 */
        clusters_2 = 8;                                           /* 131:0xD9827 */
        if (arg0E == SQCLASS_UNKNOWN_1) clusters_1 = 5;           /* 131:0xD982C */
        if (arg0E == SQCLASS_UNKNOWN_2) clusters_1 = 20;          /* 131:0xD9837  raw 0x14 */
        if (arg0E == SQCLASS_UNKNOWN_3) clusters_1 = 10;          /* 131:0xD9842  raw 0xA */
        if (arg0E == SQCLASS_UNKNOWN_4) clusters_1 = 30;          /* 131:0xD984D  raw 0x1E */
        if (arg0E == SQCLASS_UNKNOWN_5) clusters_1 = 10;          /* 131:0xD9858  raw 0xA */
        if (arg0E == SQCLASS_UNKNOWN_6) clusters_1 = 5;           /* 131:0xD9863 */

        /* (cell value, clusters, Random bound for cells per cluster, cells added) */
        FUN_DB7D5(GRID039C_UNKNOWN_1, clusters_1, 8, 3);           /* 131:0xD986E */ /* 131:0xD987F */
        FUN_DB7D5(GRID039C_UNKNOWN_2, clusters_2, 4, 0);           /* 131:0xD9885 */ /* 131:0xD9895 */
        if (arg0E == SQCLASS_UNKNOWN_1)                           /* 131:0xD989B */
            FUN_DA7F3(arg10);                                      /* 131:0xD98A6 */
        FUN_DA0AE(arg06, arg0A);                                   /* 131:0xD98B2 */
        FUN_DAAB6(arg06);                                          /* 131:0xD98BC */
        FUN_DA9E1();                                               /* 131:0xD98C2 */
    }

    FUN_DAC50(arg0E);                                              /* 131:0xD98CA */
    FUN_DB3C8(arg06, arg18);                                       /* 131:0xD98D6 */

    if (arg0E == SQCLASS_UNKNOWN_0) {                             /* 131:0xD98DB */
        BF_W(BF_UNKNOWN_0E70) = 0;                                /* 131:0xD98E1 */
        BF_W(BF_UNKNOWN_10CA) = 0;                                /* 131:0xD98EC */
    } else {
        BF_W(BF_UNKNOWN_0E70) = 0;                                /* 131:0xD98F9 */
        BF_W(BF_UNKNOWN_10CA) = 0;                                /* 131:0xD9904 */
        FUN_D994E(arg0E, arg06);                                   /* 131:0xD990F */ /* 131:0xD9917 */
        FUN_D9D83(arg0E, arg06);                                   /* 131:0xD991C */ /* 131:0xD9924 */
    }
}

/* ===========================================================================
 * F442 -- MoM 1.31 click on a combat square: the handler 0x6D1AB (overlay 91 slot 5,
 * far 02D8:0039, called at 0x6BA4C with g_C582, g_9280, g_927E), its flying test 0x76350
 * and the tests 0x7645F (far 0310:007A) and 0x87D2D (far 0388:0052), and
 * Battle_Unit_Attack 0x9AD04 (far 03D0:0052) from its entry to its BU_AttackTarget call
 * (0x9AF40, cleanup 0x9AF43) plus its epilogue [0x9B506,0x9B50C). [0x9AF46,0x9B506),
 * excluding F549's wall arm [0x9B1F4,0x9B506), is not reconstructed. Only MoM 1.31 was examined, so
 * each annotation carries only its 131 field. Not standalone compilable C. Findings, the
 * callee evidence, open questions and ledgers: F442.click-handler.evidence.md.
 * ======================================================================== */
#define CMB_GRID_WALL_CELL          0x63   /* 0x6D3EE writes it where 0x9F046 = 1 for a Wall
                                              Crusher of side _combat_attacker_player (0x6D57E..0x6D5DF);
                                              0x9AD04 sends it to its wall arm 0x9B1F4 */
#define CMB_GRID_MOVE_TARGET        (-1)   /* byte 0xFF, written by 0x6D3EE at 0x6D6FD where
                                              0xDC12F's word grid [0xD144] is 1; a click on it
                                              calls the move routine 0x6CC78 */
#define BU_STATUS_UNKNOWN_0         0      /* status +0x34 compared with 0 at 0x6D209 */
#define CLICK_LOCAL_UNKNOWN_FFFE    (-2)   /* raw 0xFFFE; dead store at 0x6D287 */
#define UE_WIND_WALKING             0x00010000UL /* exe name->mask record 0x2D1DE */
#define UE_FLIGHT                   0x00020000UL /* exe name->mask record 0x2D1E8 */
#define UT_MOVE_FLYING              0x0008 /* unit_types[].Move_Flags (+0x18; DS 0x19C+0x18 = 0x1B4) */
#define BUE_WEB                     0x1000 /* exe name->mask record 0x2D2F6 */
#define RAT_CLASS_BOULDER           1
#define RAT_CLASS_MISSILE           2
#define BF_WALLED_TRUE              1      /* battlefield->walled holds 0 or 1 (evidence, Writers) */
#define CITY_GATE_CGX               8      /* 0x87DC5; (8,12) is the city's gate, as the user identified it (2026-09-28) */
#define CITY_GATE_CGY               12     /* raw 0x0C; 0x87DD9 */
#define G_C432_UNKNOWN_0            0
#define FLY_TEST_ARG2_UNKNOWN_1     1      /* pushed at 0x7646C, 0x7647A; 0x76350 never reads it */
#define ATTACK_TARGET_ARG6_UNKNOWN_1 1     /* pushed at 0x9AF2E (evidence, open question 6) */
#define MESSAGE_LBX_NAME            0x5E9E /* DS string "message" */
#define MESSAGE_LBX_ENTRY           0
#define MESSAGE_REC_INVISIBLE       3      /* "Units that are invisible may not be targeted at range" */
#define MESSAGE_REC_WALL_OF_DARKNESS 4     /* "Units may not fire through a Wall of Darkness" */
#define MESSAGE_REC_COUNT           1
#define MESSAGE_REC_SIZE            0x96
#define MESSAGE_BUFFER              0xC7FC

extern int8_t *_combat_grid_rows[];        /* near row pointers at DS:0xC524, 22 rows of 21 bytes */
extern int16_t g_C432, g_C8B0;
extern void __far LBX_Load_Data_Static(int16_t name, int16_t entry, int16_t buffer,
                                        int16_t first_rec, int16_t num_recs,
                                        int16_t rec_size);          /* 0050:09FF -> 0x08C3F */
extern void __far Message_Box_CF622(int16_t text);                   /* 04A8:002A -> 0xCF622 */
extern void Battle_Unit_Move_6CC78(int16_t battle_unit_idx, int16_t cgx, int16_t cgy);
                                                                     /* near, overlay 91 */
/* F549: F572 now supplies the three common entry bodies. Visual descendants retain
   explicit source boundaries; their effects are not assumed to be no-ops.
   F549_SS_WORD(d) denotes the live SS:[BP+d] word in Battle_Unit_Attack's existing
   engine frame, not a new helper frame, zero, or a freshly chosen arbitrary value. */
extern int16_t F549_SS_WORD(int16_t displacement); /* machine-frame notation, not C ABI */
extern void __far FUN_86989(int16_t attacker, int16_t defender, int16_t payload,
                            int16_t cgx, int16_t cgy); /* 0388:002F */
extern void __far FUN_86E69(int16_t attacker, int16_t defender,
                            int16_t source_payload, int16_t target_payload,
                            int16_t cgx, int16_t cgy); /* 0388:0034 */
extern uint16_t __far FUN_1278A(void);                    /* 00E0:001A; F572, MoM 1.31 */
extern uint16_t __far FUN_767A0(void);                /* 0318:0020; F572, MoM 1.31 */
extern uint16_t __far FUN_06DC3(void);               /* 0008:0503; F572, MoM 1.31 AX bits */
extern int16_t Battle_Unit_Attack_Tail_9AF46();      /* named continuation, not reconstructed */

/* near-called from 0x76472 and 0x76482 */
int16_t __far Battle_Unit_Is_Flying(int16_t battle_unit_idx, int16_t unused_arg)
{
    uint32_t enchantments;                                        /* [bp-4] low, [bp-2] high */
    int16_t flying = ST_FALSE;                                    /* 131:0x7635B */

    enchantments = _battle_units[battle_unit_idx].enchantments    /* 131:0x7636A */
        | _UNITS[_battle_units[battle_unit_idx].unit_idx].enchantments      /* 131:0x76390 */
        | _battle_units[battle_unit_idx].item_enchantments;       /* 131:0x763AA..0x763B5 */
#if BUILD == CP160
    /* A JMP replaces the JE over the store, so Wind Walking does not make the unit flying. The
       mask at 160:0x763BE..0x763C5 still executes; its flags are discarded. */
    (void)(enchantments & UE_WIND_WALKING);      /* 160:0x763BE; EB 03 at 160:0x763C6 */
#else
    if (enchantments & UE_WIND_WALKING)          /* high word & 1; 131:0x763BE, JE 0x763C6 */
        flying = ST_TRUE;                                         /* 131:0x763C8 */
#endif
    /* Apart from 0x763C6 the CP 1.60 routine is byte-identical to 1.31's. */
    if (enchantments & UE_FLIGHT)                /* high word & 2; 131:0x763D1, JE 0x763D9 */
        flying = ST_TRUE;                                         /* 131:0x763DB */
    if (unit_types[(uint8_t)_UNITS[_battle_units[battle_unit_idx].unit_idx].type].Move_Flags
        & UT_MOVE_FLYING)                        /* test byte [bx+0x1B4],8; 131:0x76406 */
        flying = ST_TRUE;                                         /* 131:0x7640D */
    if (_battle_units[battle_unit_idx].Move_Flags & MV_FLYING)    /* 131:0x7641D */
        flying = ST_TRUE;                                         /* 131:0x76424 */
    if (_battle_units[battle_unit_idx].Combat_Effects & BUE_WEB)  /* 131:0x76434 */
        flying = ST_FALSE;                                        /* 131:0x7643C */
    if (_battle_units[battle_unit_idx].Combat_Effects & BUE_BLACK_SLEEP) /* 131:0x7644B */
        flying = ST_FALSE;                                        /* 131:0x76453 */
    return flying;                                                /* 131:0x76455 */
}

/* far 0310:007A; called at 0x6D308 */
int16_t __far BU_Can_Reach_Target(int16_t attacker_idx, int16_t defender_idx)
{
    int16_t attacker_flying, defender_flying;
    int16_t result = ST_FALSE;                                    /* 131:0x7646A */

    attacker_flying = Battle_Unit_Is_Flying(attacker_idx, FLY_TEST_ARG2_UNKNOWN_1); /* 131:0x76472 */
    defender_flying = Battle_Unit_Is_Flying(defender_idx, FLY_TEST_ARG2_UNKNOWN_1); /* 131:0x76482 */
    if (attacker_flying == ST_TRUE)                               /* 131:0x7648A */
        result = ST_TRUE;                                         /* 131:0x76490 */
    else if (defender_flying == ST_TRUE) {                        /* 131:0x76495 */
        if ((int8_t)_battle_units[attacker_idx].ranged_type > 0)  /* signed, JLE; 131:0x764A8 */
            result = ST_TRUE;                                     /* 131:0x764AF */
        else
            result = ST_FALSE;                                    /* 131:0x764B4 */
    } else
        result = ST_TRUE;                                         /* 131:0x764B8 */
    return result;                                                /* 131:0x764BB */
}

/* far 0388:0052; called at 0x6D325. Returns ST_FALSE for exactly one conjunction; CP 1.60
   adds a second. */
#if BUILD == CP160
/* city_enchantments[] index: battlefield +0x157E + 8 = raw +0x1586. The name is unitcalc.c's
   CITY_ENCHANT_FLYING_FORTRESS (R6.1d); F544 leaves the same index UNKNOWN_8. */
#define CITY_ENCHANT_FLYING_FORTRESS    0x08
#define UA_WALL_CRUSHER                 0x0008 /* Abilities; exe name->mask record 0x2CFB8 */
#endif
int16_t __far BU_Can_Melee_Across_City_Wall(int16_t attacker_idx, int16_t defender_idx)
{
#if BUILD == CP160
    if (battlefield->city_enchantments[CITY_ENCHANT_FLYING_FORTRESS] != 0
                                      /* byte CMP 0, JE ->0x87D6D; 160:0x87D3C..0x87D42 */
        && !(_battle_units[attacker_idx].Move_Flags & (MV_FLYING | MV_TELEPORT))
                                      /* raw 0x18, JNE ->0x87D6D; 160:0x87D4F..0x87D54 */
        && Battle_Unit_In_City_Wall_Box(attacker_idx)
           != Battle_Unit_In_City_Wall_Box(defender_idx))
                                      /* attacker's call 160:0x87D57, defender's 160:0x87D60;
                                         CMP, JE ->0x87D6D at 160:0x87D66..0x87D68 */
        return ST_FALSE;              /* JMP ->0x87E0E; 160:0x87D6A */
    /* 160:0x87D6D reloads SI from the argument; 160:0x87D70..0x87D72 are NOPs. */
    if (battlefield->walled != BF_WALLED_TRUE)                    /* 160:0x87D77..0x87D7D */
        return ST_TRUE;                                           /* 160:0x87D7F */
    if (_battle_units[attacker_idx].Move_Flags
        & (MV_FLYING | MV_TELEPORT | MV_MERGING))                 /* raw 0x98; 160:0x87D8F..0x87D94 */
        return ST_TRUE;                                           /* 160:0x87D96 */
    if (_battle_units[attacker_idx].Abilities
        & (UA_NONCORPOREAL | UA_WALL_CRUSHER))                    /* raw 0x0808; 160:0x87D99 */
        return ST_TRUE;                                           /* JNE at 160:0x87D9F */
    /* From 0x87DA1 to the end the CP 1.60 bytes are 1.31's. */
#else
    if (battlefield->walled != BF_WALLED_TRUE)                    /* 131:0x87D3C */
        return ST_TRUE;                                           /* 131:0x87D44 */
    if (_battle_units[attacker_idx].Move_Flags & MV_FLYING)       /* 131:0x87D54 */
        return ST_TRUE;                                           /* 131:0x87D5B */
    if (_battle_units[attacker_idx].Move_Flags & MV_TELEPORT)     /* 131:0x87D6B */
        return ST_TRUE;                                           /* 131:0x87D72 */
    if (_battle_units[attacker_idx].Move_Flags & MV_MERGING)      /* 131:0x87D82 */
        return ST_TRUE;                                           /* 131:0x87D89 */
    if (_battle_units[attacker_idx].Abilities & UA_NONCORPOREAL)  /* 131:0x87D99 */
        return ST_TRUE;                                           /* 131:0x87D9F */
#endif
    if (Battle_Unit_In_City_Wall_Box(defender_idx) != ST_TRUE)    /* 131:0x87DA2, cmp 0x87DA8 */
        return ST_TRUE;
    if (Battle_Unit_In_City_Wall_Box(attacker_idx) != ST_FALSE)   /* 131:0x87DAE, 0x87DB4 */
        return ST_TRUE;
    if (_battle_units[defender_idx].cgx == CITY_GATE_CGX          /* 131:0x87DC5 */
        && _battle_units[defender_idx].cgy == CITY_GATE_CGY)      /* 131:0x87DD9 */
        return ST_TRUE;                                           /* 131:0x87DDE */
    if (Combat_Grid_Cell_Has_City_Wall(_battle_units[defender_idx].cgx,
                                       _battle_units[defender_idx].cgy) != ST_TRUE)
                                                                  /* 131:0x87E02, cmp 0x87E09 */
        return ST_TRUE;                          /* every ST_TRUE: mov ax,1 at 131:0x87E14 */
    return ST_FALSE;                                              /* 131:0x87E0E */
    /* 131:0x87E12 (jmp 0x87E19) is unreachable: 0x87E10 jumps to the same target. */
}

/* far 02D8:0039; called at 0x6BA4C as (g_C582, g_9280, g_927E). Callers ignore AX. */
void __far Combat_Click_Grid_Square(int16_t battle_unit_idx, int16_t cgx, int16_t cgy)
{
    int16_t target_idx;                                           /* di */
    int16_t target_cgx, target_cgy;                               /* [bp-0xA], [bp-0xC] */
    int16_t dist_x, dist_y;                                       /* [bp-2], [bp-4] */
    int16_t unused_06;                                            /* [bp-6], never read */
    int16_t ranged_class;                                         /* [bp-8] */

    target_idx = (int8_t)_combat_grid_rows[cgy][cgx];             /* byte, cbw; 131:0x6D1B6 */

    if (target_idx == CMB_GRID_WALL_CELL                          /* 131:0x6D1C7 */
        || (target_idx >= 0                                       /* signed JGE; 131:0x6D1CC */
            && _battle_units[target_idx].controller_idx
               != _battle_units[battle_unit_idx].controller_idx   /* 131:0x6D1F3 */
            && _battle_units[target_idx].status == BU_STATUS_UNKNOWN_0)) { /* 131:0x6D209 */
        if (target_idx == CMB_GRID_WALL_CELL) {                   /* 131:0x6D213 */
            target_cgx = cgx;                                     /* 131:0x6D218 */
            target_cgy = cgy;                                     /* 131:0x6D21E */
        } else {
            target_cgx = _battle_units[target_idx].cgx;           /* 131:0x6D230 */
            target_cgy = _battle_units[target_idx].cgy;           /* 131:0x6D244 */
        }
        dist_x = abs(target_cgx - _battle_units[battle_unit_idx].cgx); /* 0000:02C8; 131:0x6D260 */
        dist_y = abs(target_cgy - _battle_units[battle_unit_idx].cgy); /* 131:0x6D27E */
        unused_06 = CLICK_LOCAL_UNKNOWN_FFFE;                     /* 131:0x6D287 */

        if ((int8_t)_battle_units[battle_unit_idx].movement_points > 0) { /* JG; 131:0x6D299 */
            if (target_idx == CMB_GRID_WALL_CELL) {               /* 131:0x6D2A3 */
                if (dist_x <= 1 && dist_y <= 1)                   /* signed; 131:0x6D2A8 */
                    Battle_Unit_Attack(battle_unit_idx, target_idx, target_cgx, target_cgy);
                                                                  /* 131:0x6D2BC */
                else {
                    ranged_class = RAT_CLASS((int8_t)_battle_units[battle_unit_idx].ranged_type);
                                                                  /* idiv 10; 131:0x6D2DE */
                    if (ranged_class == RAT_CLASS_BOULDER         /* 131:0x6D2E1 */
                        || ranged_class == RAT_CLASS_MISSILE      /* 131:0x6D2E7 */
                        || ranged_class == RAT_CLASS_MAGIC)       /* 131:0x6D2ED */
                        Battle_Unit_Attack(battle_unit_idx, target_idx, target_cgx, target_cgy);
                                                                  /* 131:0x6D2FB */
                }
            } else if (BU_Can_Reach_Target(battle_unit_idx, target_idx) /* 131:0x6D308 */
                       == ST_TRUE) {                              /* cmp ax,1; 131:0x6D30F */
                if (dist_x <= 1 && dist_y <= 1) {                 /* 131:0x6D317 */
                    if (BU_Can_Melee_Across_City_Wall(battle_unit_idx, target_idx) /* 131:0x6D325 */
                        == ST_TRUE)                               /* 131:0x6D32C */
                        Battle_Unit_Attack(battle_unit_idx, target_idx, target_cgx, target_cgy);
                                                                  /* 131:0x6D339 */
                    else {
                        ranged_class = RAT_CLASS((int8_t)_battle_units[battle_unit_idx].ranged_type);
                                                                  /* 131:0x6D35B */
                        if (ranged_class == RAT_CLASS_BOULDER     /* 131:0x6D35E */
                            || ranged_class == RAT_CLASS_MISSILE  /* 131:0x6D364 */
                            || ranged_class == RAT_CLASS_MAGIC)   /* 131:0x6D36A */
                            Battle_Unit_Attack(battle_unit_idx, target_idx,
                                               target_cgx, target_cgy); /* 131:0x6D378 */
                    }
                } else {
                    ranged_class = RAT_CLASS((int8_t)_battle_units[battle_unit_idx].ranged_type);
                                                                  /* 131:0x6D39A */
                    if (ranged_class == RAT_CLASS_BOULDER         /* 131:0x6D39D */
                        || ranged_class == RAT_CLASS_MISSILE      /* 131:0x6D3A3 */
                        || ranged_class == RAT_CLASS_MAGIC)       /* 131:0x6D3A9 */
                        Battle_Unit_Attack(battle_unit_idx, target_idx, target_cgx, target_cgy);
                                                                  /* 131:0x6D3B7 */
                }
            }
        }
        /* 0x6D303 and 0x6D380 jmp 0x6D3BF; 0x6D3BF jmp 0x6D3E8. */
    } else if (target_idx == CMB_GRID_MOVE_TARGET                 /* 131:0x6D3C1 */
               && (int8_t)_battle_units[battle_unit_idx].movement_points > 0) /* JLE; 131:0x6D3D3 */
        Battle_Unit_Move_6CC78(battle_unit_idx, cgx, cgy);        /* push cs; call; 131:0x6D3E2 */
}

/* far 03D0:0052. Entry through BU_AttackTarget plus F549's wall arm; the ordinary
   post-attack continuation remains opaque. AX is zero on the two targeting refusals;
   the wall arm preserves the final opaque call's AX. The click handler ignores it. */
int16_t __far Battle_Unit_Attack(int16_t attacker_idx, int16_t defender_idx,
                                 int16_t cgx, int16_t cgy)
{
    int16_t ranged_block;                                         /* [bp-0x16] */
    int16_t ranged_attack;          /* [bp-0x14]: the distance, then BU_AttackTarget's arg 5 */
    int16_t from_defender[NUM_DAMAGE_TYPES];                      /* [bp-0x12] */
    int16_t from_attacker[NUM_DAMAGE_TYPES];                      /* [bp-0x0C] */

    if (_battle_units[attacker_idx].controller_idx != HUMAN_PLAYER_IDX) /* 131:0x9AD1F */
        g_C8B0 = ST_UNDEFINED;                             /* 131:0x9AD26 */

    if (defender_idx == CMB_GRID_WALL_CELL)                       /* 131:0x9AD2C */
        goto wall_arm;              /* jmp 131:0x9AD31 -> 0x9B1F4; bypasses 0x99292 */

    cgx = _battle_units[defender_idx].cgx;                        /* 131:0x9AD41 */
    cgy = _battle_units[defender_idx].cgy;                        /* 131:0x9AD55 */
    ranged_block = Check_Attack_Ranged(attacker_idx, defender_idx);  /* 0388:0043; 131:0x9AD5E */
    ranged_attack = Range_To_Battle_Unit(attacker_idx, defender_idx); /* 131:0x9AD6C */

    if (ranged_attack > 1) {                                      /* signed JG; 131:0x9AD74 */
        if (ranged_block == CHECK_RANGED_VISIBLE)                 /* 131:0x9AD7D */
            ranged_attack = ST_TRUE;                              /* 131:0x9AE23 */
        else if (ranged_block == CHECK_RANGED_INVISIBLE) {        /* 131:0x9AD86 */
            if (_battle_units[attacker_idx].controller_idx == HUMAN_PLAYER_IDX /* 131:0x9AD99 */
                && g_C432 == G_C432_UNKNOWN_0) {                  /* 131:0x9ADA0 */
                LBX_Load_Data_Static(MESSAGE_LBX_NAME, MESSAGE_LBX_ENTRY, MESSAGE_BUFFER,
                                     MESSAGE_REC_INVISIBLE, MESSAGE_REC_COUNT,
                                     MESSAGE_REC_SIZE);           /* 131:0x9ADBE */
                Message_Box_CF622(MESSAGE_BUFFER);                /* 131:0x9ADCA */
            }
            return 0;                                             /* 131:0x9ADD0, jmp 0x9B506 */
        } else if (ranged_block == CHECK_RANGED_DARKNESS) {       /* 131:0x9ADD5 */
            if (_battle_units[attacker_idx].controller_idx == HUMAN_PLAYER_IDX /* 131:0x9ADE8 */
                && g_C432 == G_C432_UNKNOWN_0) {                  /* 131:0x9ADEF */
                LBX_Load_Data_Static(MESSAGE_LBX_NAME, MESSAGE_LBX_ENTRY, MESSAGE_BUFFER,
                                     MESSAGE_REC_WALL_OF_DARKNESS, MESSAGE_REC_COUNT,
                                     MESSAGE_REC_SIZE);           /* 131:0x9AE0D */
                Message_Box_CF622(MESSAGE_BUFFER);                /* 131:0x9AE19 */
            }
            return 0;                                             /* jmp 0x9ADD0 at 131:0x9AE1F */
        }
        /* 131:0x9AE21 jmp 0x9AE28 -> 0x9AEDB leaves the distance in ranged_attack. Unreachable:
           Check_Attack_Ranged returns only 0, 1 or 2. */
    } else if ((int8_t)_battle_units[attacker_idx].ranged
               > (int8_t)_battle_units[attacker_idx].melee / 2    /* signed; 131:0x9AE55 */
               && Battle_Unit_Has_Ranged_Attack(attacker_idx)     /* 131:0x9AE5C */
                  != ST_FALSE) {                                  /* or ax,ax; 131:0x9AE60 */
        if ((RAT_CLASS((int8_t)_battle_units[attacker_idx].ranged_type) == RAT_CLASS_MISSILE /* 131:0x9AE7C */
             && (_battle_units[defender_idx].Attribs_1 & USA_IMMUNITY_MISSILES))  /* 131:0x9AE8E */
            || (RAT_CLASS((int8_t)_battle_units[attacker_idx].ranged_type) == RAT_CLASS_MAGIC /* 131:0x9AEAE */
                && (_battle_units[defender_idx].Attribs_1 & USA_IMMUNITY_MAGIC)))  /* 131:0x9AEC0 */
            ranged_attack = ST_FALSE;                             /* 131:0x9AEC8 */
        else
            ranged_attack = ST_TRUE;                              /* 131:0x9AECF */
    } else
        ranged_attack = ST_FALSE;                                 /* 131:0x9AED6 */

    if (ranged_block > CHECK_RANGED_VISIBLE)                      /* signed JLE; 131:0x9AEDB */
        ranged_attack = ST_FALSE;                                 /* 131:0x9AEE1 */

    _battle_units[attacker_idx].target_cgx = _battle_units[defender_idx].cgx; /* 131:0x9AF06 */
    _battle_units[attacker_idx].target_cgy = _battle_units[defender_idx].cgy; /* 131:0x9AF2A */
    BU_AttackTarget(attacker_idx, defender_idx, from_attacker, from_defender,
                    ranged_attack, ATTACK_TARGET_ARG6_UNKNOWN_1); /* 131:0x9AF40; add sp,0xC */

    return Battle_Unit_Attack_Tail_9AF46(attacker_idx, defender_idx, cgx, cgy,
                                         from_attacker, from_defender, ranged_attack);
                                     /* [0x9AF46,0x9B1F4) remains an opaque continuation;
                                        its machine path falls through to the shared wall arm. */

wall_arm:
    /* F549 -- continuation [0x9B1F4,0x9B50C), not a separate engine function.
       Direct wall entry leaves frame words [BP-4] and [BP-6] uninitialized.
       cgx/cgy denote the live argument slots. SI/DI retain attacker/defender indices
       through the supplied callees; overlay linkage and opaque descendants remain
       explicit evidence boundaries. See F549.wall-arm.evidence.md. */
    {
        int16_t wall_success = 0;                              /* [BP-0x18]; 131:0x9B1F4 */
        int16_t movement_word, movement_cost;

        if (!(_battle_units[attacker_idx].Abilities & 0x0008)) /* 131:0x9B206,0x9B20C,0x9B20E */
            goto wall_common;
        if ((int8_t)_battle_units[attacker_idx].controller_idx
            == _combat_defender_player)                      /* 131:0x9B21E,0x9B223,0x9B227 */
            goto wall_common;                                /* 131:0x9B229 */
        if (Combat_Grid_Cell_Has_City_Wall(cgx, cgy) == 0)    /* 131:0x9B232,0x9B239,0x9B23B */
            goto wall_common;

        if (defender_idx == CMB_GRID_WALL_CELL) {              /* 131:0x9B240,0x9B243 */
            if (abs((int16_t)(_battle_units[attacker_idx].cgx - cgx)) > 1
                                                               /* 131:0x9B25D,0x9B263,0x9B266 */
                || abs((int16_t)(_battle_units[attacker_idx].cgy - cgy)) > 1) {
                                                               /* 131:0x9B27D,0x9B283,0x9B286 */
                if (Random(100) <= 25)                        /* signed; 131:0x9B28F,0x9B295,0x9B298 */
                    wall_success = 1;                        /* 131:0x9B29A */
                FUN_86989(attacker_idx, defender_idx, F549_SS_WORD(-6), cgx, cgy);
                                                               /* 131:0x9B2A5,0x9B2AA; payload unread in wall mode */
#if BUILD == CP160
                /* 33 C0 replaces ADD AL,0xEC; the byte read at 0x9B2BF is dead. */
                _battle_units[attacker_idx].movement_points = 0;
                                                               /* 160:0x9B2C3,0x9B2D4 */
#else
                _battle_units[attacker_idx].movement_points =
                    (int8_t)(uint8_t)(_battle_units[attacker_idx].movement_points - 20);
                                                               /* 131:0x9B2C3,0x9B2D4; byte wrap, no clamp */
#endif
                if ((int8_t)_UNITS[_battle_units[attacker_idx].unit_idx].Hero_Slot > -1
                                                               /* 131:0x9B2F3,0x9B2F8 */
                    && (int8_t)_battle_units[attacker_idx].ranged_type / 10 == 3) {
                                                               /* 131:0x9B315,0x9B318 */
                    if ((uint8_t)_battle_units[attacker_idx].mana > 3)
                                                               /* unsigned; 131:0x9B32A,0x9B32F */
                        _battle_units[attacker_idx].mana =
                            (uint8_t)(_battle_units[attacker_idx].mana - 3);
                                                               /* 131:0x9B342,0x9B353 */
                    else
                        _battle_units[attacker_idx].mana = 0; /* 131:0x9B366 */
                    if ((uint8_t)_battle_units[attacker_idx].mana < 5) {
                                                               /* unsigned; 131:0x9B378,0x9B37D */
                        _battle_units[attacker_idx].ranged_type = -1; /* 131:0x9B38C */
                        _battle_units[attacker_idx].ranged = 0; /* 131:0x9B39E */
                    }
                } else {
                    _battle_units[attacker_idx].ammo =
                        (int8_t)(uint8_t)(_battle_units[attacker_idx].ammo - 1);
                                                               /* 131:0x9B3B6,0x9B3C7 */
                    if ((int8_t)_battle_units[attacker_idx].ammo <= 0) {
                                                               /* signed; 131:0x9B3D8,0x9B3DD */
                        _battle_units[attacker_idx].ranged_type = -1; /* 131:0x9B3EC */
                        _battle_units[attacker_idx].ranged = 0; /* 131:0x9B3FE */
                    }
                }
            } else {
                if (Random(100) <= 50)                        /* 131:0x9B409,0x9B40F,0x9B412 */
                    wall_success = 1;                        /* 131:0x9B414 */
#if BUILD == CP160
                /* 6A 00 / 6A 00 / NOP NOP replace the two frame-word pushes. */
                FUN_86E69(attacker_idx, defender_idx, 0, 0, cgx, cgy);
                                                               /* 160:0x9B41F,0x9B421,0x9B427 */
#else
                FUN_86E69(attacker_idx, defender_idx, F549_SS_WORD(-4),
                            F549_SS_WORD(-6), cgx, cgy);       /* 131:0x9B41F,0x9B422,0x9B427 */
#endif
                movement_word = (int16_t)(Battle_Unit_Moves2(attacker_idx) + 1);
                                                               /* 131:0x9B430,0x9B436; 16-bit INC wraps first */
                movement_cost = movement_word / 2;           /* signed truncation; 131:0x9B437,0x9B438,0x9B43A */
                _battle_units[attacker_idx].movement_points =
                    (int8_t)(uint8_t)(_battle_units[attacker_idx].movement_points
                                      - (uint8_t)movement_cost);
                                                               /* 131:0x9B44F,0x9B460; no clamp */
            }
        } else {
            /* The non-wall predecessor reaches this branch by falling through 0x9B1F3. */
            if (abs((int16_t)(_battle_units[attacker_idx].cgx - cgx)) > 1
                                                               /* 131:0x9B47B,0x9B481,0x9B484 */
                || abs((int16_t)(_battle_units[attacker_idx].cgy - cgy)) > 1) {
                                                               /* 131:0x9B49B,0x9B4A1,0x9B4A4 */
                if (Random(100) <= 25)                        /* 131:0x9B4AA,0x9B4B0,0x9B4B3 */
                    wall_success = 1;                        /* 131:0x9B4B5 */
            } else {
                if (Random(100) <= 50)                        /* 131:0x9B4C0,0x9B4C6,0x9B4C9 */
                    wall_success = 1;                        /* 131:0x9B4CB */
            }
        }
        if (wall_success != 0)                               /* 131:0x9B4D0,0x9B4D4 */
            battlefield->walls[cgy - 10][cgx - 5] = 2;        /* 131:0x9B4D6..0x9B4F0; reload far pointer;
                                                                offset arithmetic wraps, no second admission */
wall_common:
        FUN_1278A();                                         /* 131:0x9B4F7 */
        FUN_767A0();                                         /* 131:0x9B4FC */
        return FUN_06DC3();                                  /* 131:0x9B501; live AX survives
                                                                131:0x9B506..0x9B50B epilogue */
    }
}

/* ===========================================================================
 * F470 -- the routine at file 0x84DF8 (far 0380:0020: VROOMM entry 112, overlay body
 * 0x83180, thunk slot 0) in all three builds, [0x84DF8,0x84EAD). One int argument at
 * [bp+6], a SPELLDAT record index at every direct call site; returns a signed per-record
 * value, 0 for every index it does not test. Every test is an independent if, and the 20
 * tested indices are distinct. Callers: 0x8071D and 0x80CB5 (function 0x80330, far
 * 0378:0020), the resolver 0x81E4E (result to [bp-0xA]), and in CoM 1 also 0x80DD5 and
 * 0xB9C83. What the callers use the value for is not established here; the name follows
 * the resolver, which passes it to the resistance check as its modifier (A32, F471), and
 * CoM 1's Shatter admission, which adds it to the effective resistance (A32). Findings,
 * call-site evidence, open questions and ledgers: F470.spell-adjustment.evidence.md.
 * ======================================================================== */
/* SPELLDAT record indices tested at 0x84E00..0x84EA3 (raw = cmp immediate). CoM 1
 * renames seven of these records; the selectors below carry that naming-only difference. */
#define SPELL_WARP_CREATURE         0x59   /* 89 */
#define SPELL_POSSESSION            0xAC   /* 172 */
#define SPELL_BLACK_WIND            0xBB   /* 187 */
#define SPELL_TERROR                0xA8   /* 168 */
#define SPELL_WRACK                 0xB6   /* 182 */
#define SPELL_WORD_OF_DEATH         0xC0   /* 192 */
#define SPELL_DEATH_SPELL           0xC2   /* 194 */
#define SPELL_DEATH_WISH            0xC7   /* 199 */
#define SPELL_DISPEL_EVIL           0x86   /* 134 */
#define SPELL_HOLY_WORD             0x96   /* 150 */
#define SPELL_PETRIFY               0x16   /* 22 */
#define SPELL_BANISH                0x40   /* 64 */
#define SPELL_CONFUSION             0x2E   /* 46 */
#define SPELL_STASIS                0x44   /* 68 */
#define SPELL_CREATURE_BINDING      0x49   /* 73 */
#define SPELL_GREAT_UNSUMMONING     0x4B   /* 75 */
#define SPELL_COM1_WAVE_OF_DESPAIR  SPELL_BLACK_WIND      /* raw 0xBB */
#define SPELL_COM1_WRAITH_FORM      SPELL_TERROR          /* raw 0xA8 */
#define SPELL_COM1_GATE_OF_HADES    SPELL_WRACK           /* raw 0xB6 */
#define SPELL_COM1_ANNIHILATE       SPELL_WORD_OF_DEATH   /* raw 0xC0 */
#define SPELL_COM1_MASSACRE         SPELL_DEATH_SPELL     /* raw 0xC2 */
#define SPELL_COM1_FINAL_WAVE       SPELL_DEATH_WISH      /* raw 0xC7 */
#define SPELL_COM1_EXORCISE         SPELL_DISPEL_EVIL     /* raw 0x86 */
#if BUILD == COM1
#define SPELL_REC_187  SPELL_COM1_WAVE_OF_DESPAIR
#define SPELL_REC_168  SPELL_COM1_WRAITH_FORM
#define SPELL_REC_182  SPELL_COM1_GATE_OF_HADES
#define SPELL_REC_192  SPELL_COM1_ANNIHILATE
#define SPELL_REC_194  SPELL_COM1_MASSACRE
#define SPELL_REC_199  SPELL_COM1_FINAL_WAVE
#define SPELL_REC_134  SPELL_COM1_EXORCISE
#else
#define SPELL_REC_187  SPELL_BLACK_WIND
#define SPELL_REC_168  SPELL_TERROR
#define SPELL_REC_182  SPELL_WRACK
#define SPELL_REC_192  SPELL_WORD_OF_DEATH
#define SPELL_REC_194  SPELL_DEATH_SPELL
#define SPELL_REC_199  SPELL_DEATH_WISH
#define SPELL_REC_134  SPELL_DISPEL_EVIL
#endif

/* mom131 keeps the value in DX (zeroes as xor dx,dx) and ends mov ax,dx; jmp; mom160 and
 * com1 keep it in AX (zeroes as mov ax,0). The routine ends at 0x84EAD in all three. */
int far Spell_Resistance_Modifier(int spell_idx)
{
    int adjustment;

    adjustment = 0;                                   /* 131:0x84DFE  160:=  com1:= */

    /* 131:0x84E00  160:=  com1:= */
    if (spell_idx == SPELL_SHATTER)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = 0;                               /* 131:0x84E05  160:=  com1:— */
#elif BUILD == COM1
        adjustment = -2;                              /* 131:—  160:—  com1:0x84E05 */
#endif

    /* 131:0x84E07  160:0x84E08  com1:0x84E08 */
    if (spell_idx == SPELL_WARP_CREATURE)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = -1;                              /* 131:0x84E0C  160:0x84E0D  com1:— */
#elif BUILD == COM1
        adjustment = -5;                              /* 131:—  160:—  com1:0x84E0D */
#endif

    /* 131:0x84E0F  160:0x84E10  com1:0x84E10 */
    if (spell_idx == SPELL_WEAKNESS)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = -2;                              /* 131:0x84E15  160:0x84E16  com1:— */
#elif BUILD == COM1
        adjustment = -7;                              /* 131:—  160:—  com1:0x84E16 */
#endif

    /* 131:0x84E18  160:0x84E19  com1:0x84E19 */
    if (spell_idx == SPELL_BLACK_SLEEP)
        adjustment = -2;                              /* 131:0x84E1E  160:0x84E1F  com1:0x84E1F */

    /* 131:0x84E21  160:0x84E22  com1:0x84E22 */
    if (spell_idx == SPELL_POSSESSION)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = -1;                              /* 131:0x84E27  160:0x84E28  com1:— */
#elif BUILD == COM1
        adjustment = -3;                              /* 131:—  160:—  com1:0x84E28 */
#endif

    /* 131:0x84E2A  160:0x84E2B  com1:0x84E2B */
    if (spell_idx == SPELL_REC_187)
        adjustment = -1;                              /* 131:0x84E30  160:0x84E31  com1:0x84E31 */

    /* 131:0x84E33  160:0x84E34  com1:0x84E34 */
    if (spell_idx == SPELL_REC_168)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = 1;                               /* 131:0x84E39  160:0x84E3A  com1:— */
#elif BUILD == COM1
        adjustment = -2;                              /* 131:—  160:—  com1:0x84E3A */
#endif

    /* 131:0x84E3C  160:0x84E3D  com1:0x84E3D */
    if (spell_idx == SPELL_REC_182)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = 1;                               /* 131:0x84E42  160:0x84E43  com1:— */
#elif BUILD == COM1
        adjustment = 0;                               /* 131:—  160:—  com1:0x84E43 */
#endif

    /* 131:0x84E45  160:0x84E46  com1:0x84E46 */
    if (spell_idx == SPELL_REC_192)
        adjustment = -5;                              /* 131:0x84E4B  160:0x84E4C  com1:0x84E4C */

    /* 131:0x84E4E  160:0x84E4F  com1:0x84E4F */
    if (spell_idx == SPELL_REC_194)
        adjustment = -2;                              /* 131:0x84E54  160:0x84E55  com1:0x84E55 */

    /* 131:0x84E57  160:0x84E58  com1:0x84E58 */
    if (spell_idx == SPELL_REC_199)
        adjustment = 0;                               /* 131:0x84E5D  160:0x84E5E  com1:0x84E5E */

    /* 131:0x84E5F  160:0x84E61  com1:0x84E61 */
    if (spell_idx == SPELL_REC_134)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = -4;                              /* 131:0x84E65  160:0x84E67  com1:— */
#elif BUILD == COM1
        adjustment = -1;                              /* 131:—  160:—  com1:0x84E67 */
#endif

    /* 131:0x84E68  160:0x84E6A  com1:0x84E6A */
    if (spell_idx == SPELL_HOLY_WORD)
        adjustment = -2;                              /* 131:0x84E6E  160:0x84E70  com1:0x84E70 */

    /* 131:0x84E71  160:0x84E73  com1:0x84E73 */
    if (spell_idx == SPELL_PETRIFY)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = 0;                               /* 131:0x84E76  160:0x84E78  com1:— */
#elif BUILD == COM1
        adjustment = -3;                              /* 131:—  160:—  com1:0x84E78 */
#endif

    /* 131:0x84E78  160:0x84E7B  com1:0x84E7B */
    if (spell_idx == SPELL_VERTIGO)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = 0;                               /* 131:0x84E7D  160:0x84E80  com1:— */
#elif BUILD == COM1
        adjustment = -4;                              /* 131:—  160:—  com1:0x84E80 */
#endif

    /* 131:0x84E7F  160:0x84E83  com1:0x84E83 */
    if (spell_idx == SPELL_BANISH)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = -3;                              /* 131:0x84E84  160:0x84E88  com1:— */
#elif BUILD == COM1
        adjustment = -4;                              /* 131:—  160:—  com1:0x84E88 */
#endif

    /* 131:0x84E87  160:0x84E8B  com1:0x84E8B */
    if (spell_idx == SPELL_CONFUSION)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = -4;                              /* 131:0x84E8C  160:0x84E90  com1:— */
#elif BUILD == COM1
        adjustment = -2;                              /* 131:—  160:—  com1:0x84E90 */
#endif

    /* 131:0x84E8F  160:0x84E93  com1:0x84E93 */
    if (spell_idx == SPELL_STASIS)
        adjustment = -5;                              /* 131:0x84E94  160:0x84E98  com1:0x84E98 */

    /* 131:0x84E97  160:0x84E9B  com1:0x84E9B */
    if (spell_idx == SPELL_CREATURE_BINDING)
#if BUILD == MOM131 || BUILD == CP160
        adjustment = -2;                              /* 131:0x84E9C  160:0x84EA0  com1:— */
#elif BUILD == COM1
        adjustment = -4;                              /* 131:—  160:—  com1:0x84EA0 */
#endif

    /* 131:0x84E9F  160:0x84EA3  com1:0x84EA3 */
    if (spell_idx == SPELL_GREAT_UNSUMMONING)
        adjustment = -3;                              /* 131:0x84EA4  160:0x84EA8  com1:0x84EA8 */

    /* mom131 moves DX to AX; mom160/com1 hold the result in AX already, so their
     * citation is the exit (pop bp; retf). */
    return adjustment;                                /* 131:0x84EA7  160:0x84EAB  com1:0x84EAB */
}

/* ===========================================================================
 * F471 -- MoM 1.31 Warp Creature (record 89, class 5): the player target screen's class-0
 * and class-5 bodies [0x85C79,0x85D0E) (screen 0x85BF7, overlay body 0x858B0, word table
 * 0x86959 slots 0 and 5), the two statements of its validity region [0x85E82,0x86959) that
 * a record-89 click executes outside the F250.4/P1.3 splice ([0x85F0F,0x85F19) and
 * [0x85F31,0x85F50)), and the resolver's class-5 case [0x82B84,0x82EFF) (resolver 0x81DBE,
 * table word slot 5 at 0x82F7B). Fragments of the two routines, as switch cases; F471
 * examined only MoM 1.31, so an annotation carries only its 131 field except in the slices
 * F250.3 examined in all three builds: [0x82B84,0x82BB2), the sibling heads, and the Warp
 * Creature arm [0x82D59,0x82E53) (F250.3.warp.evidence.md, which also owns the writer
 * Warp_Creature_Writer). Not standalone compilable C. Findings, paths, open questions and
 * ledger: F471.warp-target-type.evidence.md.
 * ======================================================================== */
/* ---- DGROUP globals (g_XXXX names are address-derived; the _combat_ names are ReMoM's) ---- */
int16_t g_C8A6 = TARGET_TYPE_UNKNOWN_00; /* DS:0xC8A6; every direct [0xC8A6] write found by the A4 lower-bound
                                       sweep is in 0x85BF7 (0x85C20..0x85D06); indirect writes not excluded */
extern int16_t  _combat_attacker_player; /* DS:0xC586; word-compared with controller_idx (0x82D2D) and
                                            with 0 (0x85C79, 0x85CA5); its low byte is stored to
                                            controller_idx (0x82D52) */
extern int16_t  _combat_defender_player; /* DS:0xC584; only its low byte is read here (0x82D40) */
extern struct s_UNIT far *_UNITS;                 /* DS:0x9EC2, stride 0x20 (F398) */

/* ---- SPELLDAT +0x15 class byte (dispatch index at 0x85C36 and 0x81F59); meaning unresolved ---- */
#define SPELL_CLASS_UNKNOWN_00  0x00  /* table slot 0: screen word 0x03C9 -> 0x85C79 */
#define SPELL_CLASS_UNKNOWN_05  0x05  /* table slot 5: screen word 0x03DE -> 0x85C8E; resolver 0x2854 -> 0x82B84 */

/* ---- g_C8A6 values: TARGET_TYPE_* (top of file) ---- */

#define COMBAT_ATTACKER_PLAYER_UNKNOWN_0000 0x0000 /* compared at 0x85C79 and 0x85CA5 */

/* ---- SPELLDAT record indices. Names are the record name bytes as tabulated in packet §4;
        record n lies at file 0x224 + 0x24*n. Only record 89's raw bytes were supplied. ---- */
#define SPL_EARTH_TO_MUD       0x01  /* rec 1 @0x248;   cmp 0x85CCF, 0x82E86 */
#define SPL_WALL_OF_STONE      0x03  /* rec 3 @0x290;   cmp 0x82B84, 0x82BAD */
#define SPL_CRACKS_CALL        0x0B  /* rec 11 @0x3B0;  cmp 0x85CD4, 0x82E98 */
#define SPL_WORD_OF_RECALL     0x2F  /* rec 47 @0x8C0;  cmp 0x85D01, 0x82E59 */
#define SPL_CREATURE_BINDING   0x49  /* rec 73 @0xC68;  cmp 0x85CBF, 0x82CAB; class 13 (A3) */
#define SPL_WARP_WOOD          0x51  /* rec 81 @0xD88;  cmp 0x85CC4, 0x82BC0 */
#define SPL_DISRUPT            0x52  /* rec 82 @0xDAC;  cmp 0x85CEA, 0x82EAA */
#define SPL_WARP_CREATURE      0x59  /* rec 89 @0xEA8 (raw bytes supplied); cmp 0x85CBA, 0x82D59 */
#define SPL_MAGIC_VORTEX       0x69  /* rec 105 @0x10E8; cmp 0x85CDF, 0x82E70 */
#define SPL_HEALING            0x7D  /* rec 125 @0x13B8; cmp 0x85C8E, 0x82C96 */
#define SPL_RAISE_DEAD         0x89  /* rec 137 @0x1568; cmp 0x85C99, 0x82B89, 0x82ED0 */
#define SPL_ANIMATE_DEAD       0xC3  /* rec 195 @0x1D90; cmp 0x85C9F, 0x82B8F, 0x82EEA */
#define SPL_RECALL_HERO        0xCD  /* rec 205 @0x1EF8; cmp 0x85CF5, 0x82E53 */

/* ---- field values ---- */
#define CONTROLLER_IDX_PLAYER_0      0x00   /* 0x85F0F cmp byte +0x35, 0; the index value 0 only */
#define BU_RACE_UNKNOWN_0F           0x0F   /* 0x85F46 cmp byte +0x0B, 0x0F / jge */
#define BU_STATUS_UNKNOWN_01         0x01   /* status (+0x34) store at 0x82E6B */
#define COMBAT_EFFECTS_UNKNOWN_2000  0x2000 /* or ax, 0x2000 at 0x82D05 */
#define BF_WALLS_UNKNOWN_02          0x02   /* word store at battlefield +0x1558 + ..., 0x82EC9 */
#define BF_WALLS_CGX_BASE            5      /* 0x82EC2 add 0xFFFB; F398 walls[cgy-10][cgx-5] */
#define BF_WALLS_CGY_BASE            10     /* 0x82EB2 add 0xFFF6 */
/* CoM 1's class-5 case tests these records where MoM tests SPL_WALL_OF_STONE (0x44) and
 * before SPL_WARP_WOOD (0xCC, 0x94); F250.3. Their CoM 1 names are not established. */
#define COM1_SPL_UNKNOWN_44          0x44   /* com1:0x82B84, 0x82BAD */
#define COM1_SPL_UNKNOWN_CC          0xCC   /* com1:0x82BB5 */
#define COM1_SPL_UNKNOWN_94          0x94   /* com1:0x82BC0 */
#define SPELL_OFF_UNKNOWN_17         0x17   /* record byte +0x17 (0x82CC0, 0x82D6E); record 89 holds 0x02 */
#define UNKNOWN_0428_003E_ARG1       0x03   /* 0x82BB5 mov ax, 3; equals SPL_WALL_OF_STONE, relation unresolved */
#define UNKNOWN_0370_002A_ARG2       0x05   /* 0x82C9E mov ax, 5 */
#define UNKNOWN_0370_002A_ARG3       0x00   /* 0x82C9B xor ax, ax */

/* Target screen 0x85BF7, class dispatch (context 0x85C29..0x85C47), cases 0 and 5. The
 * function name is notation, naming the fragment; the screen is one routine. */
static void F471_screen_class_bodies(int16_t spell_idx)
{
    switch (_SPELL_DATA[spell_idx].class_id /* +0x15 */) {    /* context: 131:0x85C29 */
    /* other slots: read-only context; slots 2,3,6-11,17,19-21 store nothing */

    case SPELL_CLASS_UNKNOWN_00:                                   /* table slot 0 -> 0x85C79 */
        if (_combat_attacker_player == COMBAT_ATTACKER_PLAYER_UNKNOWN_0000)  /* 131:0x85C79 */
            g_C8A6 = TARGET_TYPE_UNKNOWN_04;                       /* 131:0x85C80 (jmp 0x85C8E at 0x85C86) */
        else
            g_C8A6 = TARGET_TYPE_UNKNOWN_05;                       /* 131:0x85C88 */
        /* falls through into the class-5 tests */

    case SPELL_CLASS_UNKNOWN_05:                                   /* table slot 5 -> 0x85C8E */
        /* An untested record leaves g_C8A6 at its runtime value on entry
           (the image value is TARGET_TYPE_UNKNOWN_00; the first-run value is unresolved). */
        if (spell_idx == SPL_HEALING)                              /* 131:0x85C8E */
            g_C8A6 = TARGET_TYPE_OWN_UNIT;                         /* 131:0x85C93 */

        if (spell_idx == SPL_RAISE_DEAD                            /* 131:0x85C99 */
         || spell_idx == SPL_ANIMATE_DEAD)                         /* 131:0x85C9F */
        {
            if (_combat_attacker_player == COMBAT_ATTACKER_PLAYER_UNKNOWN_0000)  /* 131:0x85CA5 */
                g_C8A6 = TARGET_TYPE_UNKNOWN_04;                   /* 131:0x85CAC */
            else
                g_C8A6 = TARGET_TYPE_UNKNOWN_05;                   /* 131:0x85CB4 */
        }

        if (spell_idx == SPL_WARP_CREATURE                         /* 131:0x85CBA */
         || spell_idx == SPL_CREATURE_BINDING                      /* 131:0x85CBF  (record is class 13) */
         || spell_idx == SPL_WARP_WOOD)                            /* 131:0x85CC4 */
            g_C8A6 = TARGET_TYPE_ENEMY_UNIT;                     /* 131:0x85CC9 */

        if (spell_idx == SPL_EARTH_TO_MUD                          /* 131:0x85CCF */
         || spell_idx == SPL_CRACKS_CALL)                          /* 131:0x85CD4 */
            g_C8A6 = TARGET_TYPE_UNKNOWN_02;                       /* 131:0x85CD9 */

        if (spell_idx == SPL_MAGIC_VORTEX)                         /* 131:0x85CDF */
            g_C8A6 = TARGET_TYPE_UNKNOWN_01;                       /* 131:0x85CE4 */

        if (spell_idx == SPL_DISRUPT)                              /* 131:0x85CEA */
            g_C8A6 = TARGET_TYPE_UNKNOWN_03;                       /* 131:0x85CEF */

        if (spell_idx == SPL_RECALL_HERO)                          /* 131:0x85CF5 */
            g_C8A6 = TARGET_TYPE_OWN_HERO;                       /* 131:0x85CFB */

        if (spell_idx == SPL_WORD_OF_RECALL)                       /* 131:0x85D01 */
            g_C8A6 = TARGET_TYPE_OWN_UNIT;                         /* 131:0x85D06 */
        break;                                                     /* 131:0x85D0C (jmp 0x85D0E) */
    }
}

/* Target screen 0x85BF7, validity region: statements outside the F250.4/P1.3 splice. */
    /* ... [0x85E82,0x85F0F): set S ... */

    if (_battle_units[unit].controller_idx != CONTROLLER_IDX_PLAYER_0)   /* 131:0x85F0F */
    {
        /* ... [0x85F19,0x85F31): set S (0x0A / 0x02 / 0x1E -> done = 1) ... */

        if (g_C8A6 == TARGET_TYPE_ENEMY_NORMAL                          /* 131:0x85F31 */
         && _battle_units[unit].race < BU_RACE_UNKNOWN_0F)               /* 131:0x85F46 */
            done = 1;                                                   /* 131:0x85F4D */

        /* ... [0x85F50,0x862F9): set S ... */
    }
    else                                                                /* 131:0x85F16 (jmp 0x862F9) */
    {
        /* ... [0x862F9,0x8675C): set S ... */
    }

/* Resolver 0x81DBE, class dispatch (context 0x81F4C..0x81F6A), case 5: DI = spell_idx,
 * SI = target_idx; the resolver's [bp+0xC], [bp+0xE] are cgx, cgy; locals r [bp-2],
 * moves [bp-0x16], full [bp-0x18]. The wrapper function and its switch are not code of the
 * binary: they give the case a name the engine port's write sites can cite. */
static void F471_Resolve_Class5(int16_t spell_idx, int16_t target_idx, int16_t arg_0A,
                                int16_t cgx, int16_t cgy, int16_t arg_12,
                                int16_t l_06, int16_t l_0A)
{
    int16_t r, moves, full;

    switch (_SPELL_DATA[spell_idx].class_id /* +0x15 */) {
    case SPELL_CLASS_UNKNOWN_05:                                        /* table slot 5 -> 0x82B84 */
#if BUILD == COM1
        if (spell_idx != COM1_SPL_UNKNOWN_44                            /* 131:— 160:— com1:0x82B84 */
#else
        if (spell_idx != SPL_WALL_OF_STONE                              /* 131:0x82B84 160:= com1:— */
#endif
         && spell_idx != SPL_RAISE_DEAD                                 /* 131:0x82B89 160:= com1:= */
         && spell_idx != SPL_ANIMATE_DEAD)                              /* 131:0x82B8F 160:= com1:= */
            Spell_Resolve_Prefix(cgx, cgy, spell_idx, l_06, arg_12, arg_0A);
                /* pushes, call 0418:0043, cleanup 131:0x82B95..0x82BA2,0x82BA5,0x82BAA 160:= com1:= */

#if BUILD == COM1
        if (spell_idx == COM1_SPL_UNKNOWN_44)                           /* 131:— 160:— com1:0x82BAD */
            { /* com1 body at 0x82BB2 not reconstructed */ }
        if (spell_idx == COM1_SPL_UNKNOWN_CC)                           /* 131:— 160:— com1:0x82BB5 */
            { /* com1 body at 0x82BBB not reconstructed */ }
        if (spell_idx == COM1_SPL_UNKNOWN_94)                           /* 131:— 160:— com1:0x82BC0 */
            { /* com1 body at 0x82BC6 not reconstructed */ }
        if (spell_idx == SPL_WARP_WOOD)                                 /* 131:— 160:— com1:0x82BCD */
            { /* com1 body at 0x82BD5 not reconstructed */ }
#else
        if (spell_idx == SPL_WALL_OF_STONE)                             /* 131:0x82BAD 160:= com1:— */
            FUN_AE656(UNKNOWN_0428_003E_ARG1, arg_0A);                  /* 131:0x82BB2,0x82BB9 */

        if (spell_idx == SPL_WARP_WOOD)                                 /* 131:0x82BC0 160:= com1:— */
        {
            _battle_units[target_idx].ammo = 0;                          /* 131:0x82BC8 */
            _battle_units[target_idx].ranged_type = RAT_NONE;            /* 131:0x82BDA */
            moves = Battle_Unit_Moves2(target_idx);                     /* 131:0x82BEC,0x82BED */
            full = 0;                                                   /* 131:0x82BF6 */
            if (_battle_units[target_idx].movement_points == moves)      /* 131:0x82BFB,0x82C10 */
                full = 1;                                               /* 131:0x82C12 */
            else
                moves = _battle_units[target_idx].movement_points;       /* 131:0x82C19 */
            BU_Construct(&_battle_units[target_idx]);                    /* 131:0x82C2E,0x82C40 */
            BU_Apply_Battlefield_Effects(&_battle_units[target_idx]);    /* 131:0x82C47,0x82C59 */
            if (full == 1)                                              /* 131:0x82C60 */
                _battle_units[target_idx].movement_points =
                    (int8_t)Battle_Unit_Moves2(target_idx);             /* 131:0x82C66,0x82C67 */
            else
                _battle_units[target_idx].movement_points = (int8_t)moves; /* 131:0x82C82 */
        }
#endif

        if (spell_idx == SPL_HEALING)                                   /* 131:0x82C96 160:= com1:= */
            Battle_Unit_Heal(target_idx, UNKNOWN_0370_002A_ARG2,
                         UNKNOWN_0370_002A_ARG3);                       /* 131:0x82C9B,0x82CA3 */

        if (spell_idx == SPL_CREATURE_BINDING)                          /* 131:0x82CAB 160:= com1:=  (record is class 13) */
        {
            r = Combat_Resistance_Check(_battle_units[target_idx] /* by value, 0x6E bytes via 0000:0787 */,
                  l_0A,
                  (int8_t)_SPELL_DATA[spell_idx].bytes[SPELL_OFF_UNKNOWN_17]); /* 131:0x82CB3,0x82CDE,0x82CE3 */
            if (r > 0)                                                  /* 131:0x82CEE */
            {
                _battle_units[target_idx].Combat_Effects |=
                    COMBAT_EFFECTS_UNKNOWN_2000;                        /* 131:0x82CF4 */
                if (_battle_units[target_idx].controller_idx == _combat_attacker_player)  /* 131:0x82D1B,0x82D31 */
                    _battle_units[target_idx].controller_idx = (int8_t)_combat_defender_player; /* 131:0x82D33  low byte */
                else
                    _battle_units[target_idx].controller_idx = (int8_t)_combat_attacker_player; /* 131:0x82D45  low byte */
                                                                        /* store: 131:0x82D55 */
            }
        }

        if (spell_idx == SPL_WARP_CREATURE)                             /* 131:0x82D59,0x82D5E 160:= com1:= */
        {
            /* Arguments pushed last to first: the record's byte +0x17 sign-extended, l_0A, then
             * the battle unit copied onto the stack by 0000:0787 with CX = 0x6E; caller cleanup
             * 0x72. Realm byte, l_0A: 131:0x82D61,0x82D72,0x82D73,0x82D74 160:= com1:=
             * Copy setup, call 0000:0787: 131:0x82D77,0x82D89,0x82D8C 160:= com1:= */
            r = Combat_Resistance_Check(_battle_units[target_idx] /* by value */,
                  l_0A,
                  (int8_t)_SPELL_DATA[spell_idx].bytes[SPELL_OFF_UNKNOWN_17]);
                /* call 03D0:002A, cleanup, store r: 131:0x82D91,0x82D96,0x82D99 160:= com1:= */
            if (r > 0)                                                  /* signed 131:0x82D9C,0x82DA0 160:= com1:= */
                Warp_Creature_Writer(target_idx);
                /* push SI, call 0428:002A, pop: 131:0x82DA2,0x82DA3,0x82DA8 160:= com1:= */
#if BUILD == COM1
            /* CoM 1 jumps to 0x82E53: no movement save or rebuild. 131:— 160:— com1:0x82DA9 */
#else
            moves = Battle_Unit_Moves2(target_idx);
                /* push SI, call 03E0:003E, store: 131:0x82DA9,0x82DAA,0x82DB0 160:= com1:— */
            full = 0;                                                   /* 131:0x82DB3 160:= com1:— */
            if (_battle_units[target_idx].movement_points == moves)      /* 131:0x82DB8..0x82DCD 160:= com1:— */
                full = 1;                                               /* 131:0x82DCF 160:= com1:— */
            else
                moves = _battle_units[target_idx].movement_points;       /* 131:0x82DD6..0x82DE8 160:= com1:— */
            BU_Construct(&_battle_units[target_idx]);
                /* args, call 03A0:003E, pops: 131:0x82DEB,0x82DFD,0x82E02,0x82E03 160:= com1:— */
            BU_Apply_Battlefield_Effects(&_battle_units[target_idx]);
                /* args, call 03A0:0052, pops: 131:0x82E04,0x82E16,0x82E1B,0x82E1C 160:= com1:— */
            if (full == 1)                                              /* 131:0x82E1D,0x82E21 160:= com1:— */
                _battle_units[target_idx].movement_points =
                    (int8_t)Battle_Unit_Moves2(target_idx);
                /* push SI, call 03E0:003E, store, jmp 0x82E53: 131:0x82E23,0x82E24,0x82E39,0x82E3D 160:= com1:— */
            else
                _battle_units[target_idx].movement_points = (int8_t)moves; /* 131:0x82E3F, store 0x82E4F 160:= com1:— */
#endif
        }

        if (spell_idx == SPL_RECALL_HERO                                /* 131:0x82E53 */
         || spell_idx == SPL_WORD_OF_RECALL)                            /* 131:0x82E59 */
            _battle_units[target_idx].status = BU_STATUS_UNKNOWN_01;     /* 131:0x82E5E */

        if (spell_idx == SPL_MAGIC_VORTEX)                              /* 131:0x82E70 */
            FUN_AF6CA(l_06, cgx, cgy);                                  /* 131:0x82E75,0x82E7E */

        if (spell_idx == SPL_EARTH_TO_MUD)                              /* 131:0x82E86 */
            FUN_DB912(cgx, cgy);                                        /* 131:0x82E8B,0x82E91 */

        if (spell_idx == SPL_CRACKS_CALL)                               /* 131:0x82E98 */
            FUN_AA5F3(cgx, cgy);                                        /* 131:0x82E9D,0x82EA3 */

        if (spell_idx == SPL_DISRUPT)                                   /* 131:0x82EAA */
            battlefield->walls[cgy - BF_WALLS_CGY_BASE]
                              [cgx - BF_WALLS_CGX_BASE] = BF_WALLS_UNKNOWN_02; /* 131:0x82EAF */

        if (spell_idx == SPL_RAISE_DEAD)                                /* 131:0x82ED0 */
            F468_Raise_Dead(l_06, arg_0A, cgx, cgy);                    /* 131:0x82ED6,0x82EE2 */

        if (spell_idx == SPL_ANIMATE_DEAD)                              /* 131:0x82EEA */
            F468_Animate_Dead(l_06, arg_0A);                            /* 131:0x82EF0,0x82EF6 */
        break;                                                          /* 131:0x82EFD (jmp 0x82F61, common exit) */
    }
}

/* ===========================================================================
 * F402 -- MoM 1.31 combat-enchantment store: the resolver's case for SPELLDAT class bytes
 * 0x0A and 0x15 [0x8277B,0x828E3) (resolver 0x81DBE, far 0378:0048; table words for slots
 * 10 and 21 at 0x82F85 and 0x82F9B, both 0x244B -> 0x8277B), and the resolver prefix's tail
 * [0xAAF27,0xAB03A) (prefix 0xAAE11, far 0418:0043; entered from 0xAAE30 for class 0x0A and
 * 0xAAE47 for class 0x15). Fragments: a switch case in a named wrapper, and a function tail;
 * only MoM 1.31 was examined, so each annotation carries only its 131 field. Not standalone
 * compilable C.
 * Findings, callers, open questions and ledger: F402.combat-enchantment-store.evidence.md.
 * ======================================================================== */
/* ---- SPELLDAT record indices tested here (record n at file 0x224 + 0x24*n) ---- */
#define F402_SPL_COUNTER_MAGIC   0x30  /* rec 48;  cmp 0x827DE */
#define F402_SPL_FLAME_STRIKE    0x6D  /* rec 109; cmp 0x82793, 0xAAF27 */
#define F402_SPL_CALL_CHAOS      0x73  /* rec 115; cmp 0x827AD, 0xAAF38 */
#define F402_SPL_MASS_HEALING    0x95  /* rec 149; cmp 0x827B5, 0xAAF3D */
#define F402_SPL_HOLY_WORD       0x96  /* rec 150; cmp 0x8279B, 0xAAF2C */
#define F402_SPL_DEATH_SPELL     0xC2  /* rec 194; cmp 0x827A4, 0xAAF32 */

/* ---- SPELLDAT +0x15 class byte; meaning unresolved ---- */
#define F402_SPELL_CLASS_UNKNOWN_0A  0x0A  /* resolver table slot 10; prefix test 0xAAE29 */
#define F402_SPELL_CLASS_UNKNOWN_15  0x15  /* resolver table slot 21; prefix test 0xAAE40 */

/* ---- SPELLDAT +0x17 byte, the prefix's jump-table index (table file 0xAB041); meaning
        unresolved. Class-0x0A/0x15 records carry 0..4; none carries 5 ---- */
#define F402_REALM_UNKNOWN_0     0
#define F402_REALM_UNKNOWN_1     1
#define F402_REALM_UNKNOWN_2     2
#define F402_REALM_UNKNOWN_3     3
#define F402_REALM_UNKNOWN_4     4
#define F402_REALM_UNKNOWN_5     5
#define F402_REALM_TABLE_MAX     5     /* cmp bx,5 / ja 0xAAFC3 at 0xAAF74 */

/* ---- combat_enchantments[] (far byte array: offset DS:0x922E, segment DS:0x9230; 3
        paragraphs = 0x30 bytes allocated, [0,0x1E) cleared, F424 0x7AB77) ---- */
#define F402_CE_SIDE_NOT_ATTACKER 1     /* inc [bp-2] at 0x827DB */
#define F402_CE_UNKNOWN_1        1     /* byte store at 0x827F9; other writers store 2 and 3 */

/* ---- resolver locals and prefix values ---- */
#define F402_MOVES_MATCHED_NO    0     /* [bp-0x18] at 0x8281D */
#define F402_MOVES_MATCHED_YES   1     /* 0x82846; cmp 0x82897 */
#define F402_PREFIX_ARG_UNKNOWN_0    0 /* cmp [bp+0xE],0 at 0xAAF57 */
#define F402_PREFIX_RESULT_UNKNOWN_0 0 /* xor ax,ax at 0xAAE79 */
#define F402_COMPONENT_UNKNOWN_00    0x00
#define F402_COMPONENT_UNKNOWN_3F    0x3F
#define F402_STEP_COUNT              0x14  /* cmp di,0x14 at 0xAB006; mov di,0x14 at 0xAB00B */
#define F402_DOWN_LOOP_END           (-1)  /* cmp di,-1 at 0xAB035 */
#define F402_0F3BB_ARG0_UNKNOWN_00   0x00  /* pushed at 0xAAFE5 / 0xAB014 */
#define F402_0F3BB_ARG1_UNKNOWN_FF   0xFF  /* pushed at 0xAAFE1 / 0xAB010 */

/* _SPELL_DATA[].+0x20 is read as a signed word only here, as the combat_enchantments index
   (es:[bx+0x20] at 0x827CB); written below as .ce_base. BUS_ACTIVE (0) is this file's
   existing status symbol; the store's test is the raw cmp byte +0x34, 0 at 0x82813. */
extern int16_t _combat_total_unit_count;        /* DS:0xC588, battle-unit count (F399) */
int16_t far Battle_Unit_Moves2(int16_t bu_idx); /* 03E0:003E; summarised in the evidence */
void    far BU_Construct(BATTLE_UNIT far *bu);               /* 03A0:003E */
void    far BU_Apply_Battlefield_Effects(BATTLE_UNIT far *bu); /* 03A0:0052 */
int16_t     FUN_AA6DD(int16_t caster_player, int16_t spell_idx,
                      int16_t arg_0E, int16_t caster_idx);   /* near, push cs */
extern uint16_t __far FUN_1278A(void);                    /* 00E0:001A */
void    far Combat_Screen_Draw(void);           /* 0318:0020 */
void    far FUN_88174(int16_t caster_idx, int16_t spell_idx); /* 0388:005C */
int16_t far PageFlip_FX(void);                  /* 0008:0503 */
void    far FUN_0F3BB(int16_t a0, int16_t a1);  /* 00A0:022B */
int16_t far FUN_0F95C(int16_t step2, int16_t c4, int16_t c6, int16_t c8); /* 00A8:017C */

/* Resolver 0x81DBE frame (prologue 0x81DBE..0x81DED, context): spell_idx = DI = [bp+6];
 * arg_08 [bp+8]; caster_idx [bp+0xA]; arg_0C, arg_0E, arg_10, arg_12 [bp+0xC..0x12];
 * caster_player [bp-6] = caster_idx >= 0x14 ? caster_idx - 0x14
 *                                           : _battle_units[caster_idx].controller_idx.
 * Locals of this case: slot [bp-2], i [bp-4], saved_moves [bp-0x16], moves_matched [bp-0x18].
 * The wrapper function and its switch are not code of the binary: they give the case a name the
 * engine port's write sites can cite. Resolve_Exit is the resolver's common exit 0x82F61. */
static void F402_Resolve_Combat_Enchantment(int16_t spell_idx, int16_t caster_idx,
                                            int16_t caster_player, int16_t arg_0C,
                                            int16_t arg_0E, int16_t arg_10, int16_t arg_12)
{
    int16_t slot, i, saved_moves, moves_matched;

    switch (_SPELL_DATA[spell_idx].spell_class) {
    case F402_SPELL_CLASS_UNKNOWN_0A:                           /* table slot 10, word at 0x82F85 */
    case F402_SPELL_CLASS_UNKNOWN_15:                           /* table slot 21, word at 0x82F9B */
        F402_Prefix_Tail(arg_0C, arg_0E, spell_idx, caster_player, arg_12, caster_idx);
                                                                /* 131:0x8277B (lcall 0418:0043 at 0x8278B; AX ignored) */
        if (spell_idx == F402_SPL_FLAME_STRIKE) goto Resolve_Exit;  /* 131:0x82793 */
        if (spell_idx == F402_SPL_HOLY_WORD)    goto Resolve_Exit;  /* 131:0x8279B */
        if (spell_idx == F402_SPL_DEATH_SPELL)  goto Resolve_Exit;  /* 131:0x827A4 */
        if (spell_idx == F402_SPL_CALL_CHAOS)   goto Resolve_Exit;  /* 131:0x827AD */
        if (spell_idx == F402_SPL_MASS_HEALING) goto Resolve_Exit;  /* 131:0x827B5 */

        slot = _SPELL_DATA[spell_idx].ce_base;             /* 131:0x827BE */
        if (caster_player != _combat_attacker_player)           /* 131:0x827D2 */
            slot += F402_CE_SIDE_NOT_ATTACKER;                  /* 131:0x827DB */

        if (spell_idx == F402_SPL_COUNTER_MAGIC)                /* 131:0x827DE */
            combat_enchantments[slot] = (int8_t)arg_10;         /* 131:0x827E3, store 0x827ED */
        else
            combat_enchantments[slot] = F402_CE_UNKNOWN_1;      /* 131:0x827F2, store 0x827F9 */

        for (i = 0; i < _combat_total_unit_count; i++) {        /* 131:0x827FD init; 0x828D1 inc; 0x828D4 test */
            if (_battle_units[i].status != BUS_ACTIVE)           /* 131:0x82805, 0x82813 */
                continue;                                       /* 131:0x8281A */
            moves_matched = F402_MOVES_MATCHED_NO;              /* 131:0x8281D */
            saved_moves = Battle_Unit_Moves2(i);                /* 131:0x82822, call 0x82825 */
            if (_battle_units[i].movement_points == saved_moves) /* 131:0x8282E, 0x82841 */
                moves_matched = F402_MOVES_MATCHED_YES;         /* 131:0x82846 */
            else
                saved_moves = _battle_units[i].movement_points;  /* 131:0x8284D */
            BU_Construct(&_battle_units[i]);                     /* 131:0x82863, call 0x82876 */
            BU_Apply_Battlefield_Effects(&_battle_units[i]); /* 131:0x8287D, call 0x82890 */
            if (moves_matched == F402_MOVES_MATCHED_YES)        /* 131:0x82897 */
                _battle_units[i].movement_points = (int8_t)Battle_Unit_Moves2(i); /* 131:0x8289D, call 0x828A0, store 0x828B6 */
            else
                _battle_units[i].movement_points = (int8_t)saved_moves;  /* 131:0x828BC, store 0x828CD */
        }
        goto Resolve_Exit;                                      /* 131:0x828E0 (jmp 0x82F61, common exit) */
    }
Resolve_Exit:
    return;
}

/* Prefix 0xAAE11 frame: arg_06 [bp+6] = resolver arg_0C; arg_08 [bp+8] = resolver arg_0E;
 * spell_idx = SI = [bp+0xA]; caster_player [bp+0xC]; arg_0E [bp+0xE] = resolver arg_12;
 * caster_idx [bp+0x10]; c4 [bp-4], c6 [bp-6], c8 [bp-8]; step = DI. Returns AX. */
int16_t F402_Prefix_Tail(int16_t arg_06, int16_t arg_08, int16_t spell_idx,
                         int16_t caster_player, int16_t arg_0E, int16_t caster_idx)
{
    int16_t c4, c6, c8, step, result;

    if (spell_idx == F402_SPL_FLAME_STRIKE                     /* 131:0xAAF27 */
     || spell_idx == F402_SPL_HOLY_WORD                        /* 131:0xAAF2C */
     || spell_idx == F402_SPL_DEATH_SPELL                      /* 131:0xAAF32 */
     || spell_idx == F402_SPL_CALL_CHAOS                       /* 131:0xAAF38 */
     || spell_idx == F402_SPL_MASS_HEALING)                    /* 131:0xAAF3D */
        return FUN_AA6DD(caster_player, spell_idx, arg_0E, caster_idx);
                                                               /* 131:0xAAF43 (call 0xAAF4E; jmp 0xAB03A) */
    if (arg_0E == F402_PREFIX_ARG_UNKNOWN_0)                   /* 131:0xAAF57 */
        return F402_PREFIX_RESULT_UNKNOWN_0;                   /* 131:0xAAF5D (jmp 0xAAE79) */

    switch (_SPELL_DATA[spell_idx].magic_realm) {         /* 131:0xAAF60; bound 0xAAF74; jmp 0xAAF7B */
    case F402_REALM_UNKNOWN_0:
        c4 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAF80 */
        c6 = F402_COMPONENT_UNKNOWN_3F;                        /* 131:0xAAF85 */
        c8 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAF8A */
        break;                                                 /* 131:0xAAF8F */
    case F402_REALM_UNKNOWN_2:                                 /* shares 0xAAFAB, 0xAAF8A by jmp 0xAAF96, 0xAAFB0 */
        c4 = F402_COMPONENT_UNKNOWN_3F;                        /* 131:0xAAF91 */
        c6 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAFAB */
        c8 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAF8A */
        break;                                                 /* 131:0xAAF8F */
    case F402_REALM_UNKNOWN_1:                                 /* shares 0xAAFBC by jmp 0xAAFA2 */
        c4 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAF98 */
        c6 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAF9D */
        c8 = F402_COMPONENT_UNKNOWN_3F;                        /* 131:0xAAFBC */
        break;                                                 /* 131:0xAAFC1 */
    case F402_REALM_UNKNOWN_4:                                 /* shares 0xAAF8A by jmp 0xAAFB0 */
        c4 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAFA6 */
        c6 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAFAB */
        c8 = F402_COMPONENT_UNKNOWN_00;                        /* 131:0xAAF8A */
        break;                                                 /* 131:0xAAF8F */
    case F402_REALM_UNKNOWN_3:                                 /* 131:0xAAFA4 (jmp 0xAAFB2) */
    case F402_REALM_UNKNOWN_5:
        c4 = F402_COMPONENT_UNKNOWN_3F;                        /* 131:0xAAFB2 */
        c6 = F402_COMPONENT_UNKNOWN_3F;                        /* 131:0xAAFB7 */
        c8 = F402_COMPONENT_UNKNOWN_3F;                        /* 131:0xAAFBC */
        break;                                                 /* 131:0xAAFC1 */
    /* above F402_REALM_TABLE_MAX: ja 0xAAFC3 at 0xAAF77, c4/c6/c8 left uninitialised */
    }

    FUN_1278A();                                               /* 131:0xAAFC3 */
    Combat_Screen_Draw();                                      /* 131:0xAAFC8 */
    FUN_88174(caster_idx, spell_idx);                          /* 131:0xAAFCD, call 0xAAFD1 */
    PageFlip_FX();                                             /* 131:0xAAFD8 */
    for (step = 0; step < F402_STEP_COUNT; step++) {           /* 131:0xAAFDD init; 0xAB005 inc; 0xAB006 test */
        FUN_0F3BB(F402_0F3BB_ARG0_UNKNOWN_00, F402_0F3BB_ARG1_UNKNOWN_FF); /* 131:0xAAFE1, call 0xAAFE8 */
        result = FUN_0F95C(step * 2, c4, c6, c8);              /* 131:0xAAFEF, call 0xAAFFD */
    }
    for (step = F402_STEP_COUNT; step > F402_DOWN_LOOP_END; step--) {
                                                               /* 131:0xAB00B init; 0xAB034 dec; 0xAB035 test */
        FUN_0F3BB(F402_0F3BB_ARG0_UNKNOWN_00, F402_0F3BB_ARG1_UNKNOWN_FF); /* 131:0xAB010, call 0xAB017 */
        result = FUN_0F95C(step * 2, c4, c6, c8);              /* 131:0xAB01E, call 0xAB02C */
    }
    return result;                                             /* 131:0xAB038 (falls into the epilogue 0xAB03A) */
}

/* ===========================================================================
 * F468 -- MoM 1.31 Raise Dead (record 137) and Animate Dead (record 195): the two combat
 * routines the resolver's class-5 case calls (0x82EE2 lcall 0418:0048 -> 0xAB04D;
 * 0x82EF6 lcall 0418:004D -> 0xAB474; that case is F471's) and their shared continuation
 * 0xAF380 (lcall 0428:0066). Only MoM 1.31 was derived, so each annotation carries only its
 * 131 field. CoM 1's Raise Dead occupies the same entry, com1:0xAB04D (D35, CMB_Raise_Dead
 * above), with a different body. Callees keep their file-offset names except where a
 * supplied reconstruction names them. Not standalone compilable C.
 * Findings, what the click reads, open questions and ledgers: F468.raise-animate-dead.evidence.md.
 * ======================================================================== */
#define F468_SPELL_RAISE_DEAD          0x89   /* cmp di 131:0x82ED0; push 131:0xAB44C */
#define F468_SPELL_ANIMATE_DEAD        0xC3   /* cmp di 131:0x82EEA; push 131:0xAB837 */
#define F468_BUS_ACTIVE                0      /* status +0x34 */
#define F468_BUS_DEAD_REGULAR          4      /* elimination tail, damage[0] strictly largest: 131:0x876B0 */
#define F468_BUS_RAISE_ANIMATION       4      /* same raw value, stored only for the animation: 131:0xAF4AC */
#define F468_BUS_DEAD_UNDEATH          5      /* damage[1] > damage[2] && damage[1] >= damage[0], wp != 9: 131:0x87650 */
#define F468_BUS_UNRETURNABLE          6      /* 131:0x875B9, 0x8763C; both spells refuse it */
#define F468_RACE_FIRST_FANTASTIC      0x0F   /* cmp byte +0x0B, 0x0F / jge 131:0xAB0BB */
#define F468_RT_DEATH                  0x14   /* cmp byte +0x0B, 0x14 131:0xAB4DF */
#define F468_USA_IMMUNITY_MAGIC        0x0020 /* test word +0x18, 0x20 131:0xAB4F6 */
#define F468_HERO_SLOT_NONE            (-1)   /* cmp byte _UNITS +6, 0xFF 131:0xAB533 */
#define F468_UNITS_WP_UNKNOWN_09       9      /* _UNITS +2; written 131:0x8755B when Battle_Unit_Is_Summoned_Creature(si) != 0;
                                                 meaning not established */
#define F468_UM_UNDEAD                 0x20   /* or al, 0x20 131:0xAB763 */
#define F468_PICK_NONE                 (-1)   /* 131:0xAB153, 0xAB1B8, 0xAB5E5 */
#define F468_PICK_LIST_ROW_LIMIT       7      /* cmp count, 7 / jge 131:0xAB178, 0xAB5B4 */
#define F468_PICK_LIST_ROWS            6      /* 131:0xAB19A, 0xAB5D6 */
#define F468_PICK_ARG3_UNKNOWN_0       0      /* 131:0xAB182, 0xAB5BE */
#define F468_PICK_ARG3_UNKNOWN_1       1      /* 131:0xAB192, 0xAB5CE */
#define F468_DS_UNKNOWN_686F           0x686F /* near DS pointer, Raise Dead's list argument 131:0xAB17E */
#define F468_DS_UNKNOWN_6886           0x6886 /* near DS pointer, Animate Dead's 131:0xAB5BA */
#define F468_SQUARE_SPAN               3      /* argument to Random; its range is not established */
#define F468_CGX_IF_ATTACKER_BASE      14     /* mov dx, 0xE; sub dx, ax 131:0xAB1DA */
#define F468_CGX_OTHER_BASE            7      /* add ax, 7 131:0xAB1EE */
#define F468_CGY_BASE                  8      /* add ax, 8 131:0xAB1FE */
#define F468_GRID_FIRST_OCCUPANT       0      /* cmp byte [bx], 0 / jge 131:0xAB210 */
#define F468_POST_TARGET_CGX_IF_ATTACKER 8      /* 131:0xAF46A */
#define F468_POST_TARGET_CGX_OTHER     14     /* 131:0xAF47F */
#define F468_POST_TARGET_CGY           12     /* 131:0xAF492 */
#define F468_POST_FRAMES               16     /* cmp di, 0x10 131:0xAF59B */
#define F468_POST_ACTIVE_FRAME         14     /* cmp di, 0xE 131:0xAF4D0, 0xAF526 */
#define F468_POST_FADE_AFTER           6      /* cmp di, 6 131:0xAF521 */
#define F468_DB8CE_ARG_UNKNOWN_4       4      /* 131:0xAF3BB, 0xAF3BF */
#define F468_B1A03_ARG_UNKNOWN_5A      0x5A   /* 131:0xAF3F5 */
#define F468_G708E_UNKNOWN_1           1      /* 131:0xAF405 */
#define F468_G708E_UNKNOWN_0           0      /* 131:0xAF5B2 */
#define F468_DS_UNKNOWN_6975           0x6975 /* 131:0xAF42E */
#define F468_LBX_ENTRY_UNKNOWN_6B      0x6B   /* 131:0xAF42A */
#define F468_G9132_NONE                (-1)   /* graphics-handle sentinel 131:0xAF43F, 0xAF4B1 */
#define F468_DISPLAY_UNKNOWN_2D        0x2D   /* 131:0xAF506 */
#define F468_DISPLAY_UNKNOWN_2A        0x2A   /* 131:0xAF502 */
#define F468_DISPLAY_UNKNOWN_13F       0x13F  /* 131:0xAF548 */
#define F468_DISPLAY_UNKNOWN_2         2      /* 131:0xAF590 */

/* Raise Dead, far 0418:0048, [0xAB04D,0xAB474). player is the resolver's caster player [bp-6],
 * caster its [bp+0x0A]; cgx/cgy its [bp+0x0C]/[bp+0x0E] (pushes 131:0x82ED6..0x82EDF). */
void __far F468_Raise_Dead(int16_t player, int16_t caster, int16_t cgx, int16_t cgy)
{
    int16_t count;               /* [bp-2] */
    int16_t pick;                /* [bp-4] */
    int16_t candidates[8];       /* [bp-0x14]; no bound check: a 9th store hits pick, a 10th count */
    char   *names[8];            /* [bp-0x24]; copy destinations, never written here */
    int16_t di, si;
    /* prologue, sub sp, 0x24: 131:0xAB04D..0xAB054 */
    FUN_F2840();                                                    /* 131:0xAB055 */
    FUN_1278A();                                                    /* 131:0xAB05A */
    Combat_Screen_Draw();                                           /* 131:0xAB05F */
    PageFlip_FX();                                                  /* 131:0xAB064 */
    FUN_127E3();                                                    /* 131:0xAB069 */
    FUN_1291A();                                                    /* 131:0xAB06E */
    count = 0;                                                      /* 131:0xAB073 */
    for (di = 0; di < _combat_total_unit_count; di++) {             /* 131:0xAB078; 0xAB149..0xAB150 */
        if (!((int8_t)_battle_units[di].status > F468_BUS_ACTIVE)) continue;       /* signed, 131:0xAB08A..0xAB091 */
        if ((int8_t)_battle_units[di].controller_idx != player) continue;          /* 131:0xAB0A1..0xAB0AB */
        if ((int8_t)_battle_units[di].race >= F468_RACE_FIRST_FANTASTIC) continue; /* signed, 131:0xAB0BB..0xAB0C2 */
        if (_battle_units[di].status == F468_BUS_UNRETURNABLE) continue;           /* 131:0xAB0D2..0xAB0D7 */
        if (_UNITS[_battle_units[di].unit_idx].wp == F468_UNITS_WP_UNKNOWN_09) continue; /* 131:0xAB0E6..0xAB0F9 */
        candidates[count] = di;                                     /* 131:0xAB0FB..0xAB105 */
        strcpy(names[count],
                  unit_types[_UNITS[_battle_units[di].unit_idx].type].name); /* 131:0xAB107..0xAB145, call 0xAB13F */
        count++;                                                    /* 131:0xAB146 */
    }
    pick = F468_PICK_NONE;                                          /* 131:0xAB153 */
    if (count > 0) {                                                /* 131:0xAB158..0xAB15C */
        if (player != HUMAN_PLAYER_IDX)                        /* 131:0xAB15E..0xAB162 */
            pick = 0;                                               /* 131:0xAB164 */
        else if (count == 1)                                        /* 131:0xAB16B..0xAB16F */
            pick = 0;                                               /* 131:0xAB171 */
        else if (count < F468_PICK_LIST_ROW_LIMIT)                  /* 131:0xAB178..0xAB17C */
            pick = FUN_CF89D(count, names, F468_PICK_ARG3_UNKNOWN_0, F468_DS_UNKNOWN_686F);
                                                                    /* 131:0xAB17E..0xAB18C, 0xAB19E..0xAB1A6 */
        else
            pick = FUN_CF89D(F468_PICK_LIST_ROWS, names, F468_PICK_ARG3_UNKNOWN_1, F468_DS_UNKNOWN_686F);
                                                                    /* 131:0xAB18E..0xAB1A6 */
    }
    FUN_1278A();                                                    /* 131:0xAB1A9 */
    Combat_Screen_Draw();                                           /* 131:0xAB1AE */
    PageFlip_FX();                                                  /* 131:0xAB1B3 */
    if (pick == F468_PICK_NONE) goto done;                          /* 131:0xAB1B8..0xAB1BE */
    if (player != HUMAN_PLAYER_IDX) {                          /* 131:0xAB1C1..0xAB1C5 */
        do {
            if (player == _combat_attacker_player)                  /* 131:0xAB1C7..0xAB1CE */
                cgx = F468_CGX_IF_ATTACKER_BASE - Random(F468_SQUARE_SPAN); /* 131:0xAB1D0..0xAB1E2, call 0xAB1D4 */
            else
                cgx = Random(F468_SQUARE_SPAN) + F468_CGX_OTHER_BASE;      /* 131:0xAB1E4..0xAB1F1, call 0xAB1E8 */
            cgy = Random(F468_SQUARE_SPAN) + F468_CGY_BASE;         /* 131:0xAB1F4..0xAB201, call 0xAB1F8 */
        } while (combat_grid[cgy][cgx] >= F468_GRID_FIRST_OCCUPANT);/* grid rows DS:0xC524; 131:0xAB204..0xAB213 */
    }
    si = candidates[pick];                                          /* 131:0xAB215..0xAB21F */
    if (_battle_units[si].Max_Figures > 1) {                         /* jle 131:0xAB221..0xAB233 */
        _battle_units[si].Cur_Figures = _battle_units[si].Max_Figures / 2;  /* signed, 131:0xAB235..0xAB25B */
        _battle_units[si].front_figure_damage = 0;                   /* 131:0xAB25F..0xAB271 */
    } else {
        _battle_units[si].Cur_Figures = _battle_units[si].Max_Figures;      /* 131:0xAB273..0xAB293 */
        _battle_units[si].front_figure_damage = _battle_units[si].hits / 2; /* signed; hits before the
                                                                             rebuild; 131:0xAB297..0xAB2BD */
    }
    _battle_units[si].Combat_Effects = 0;                            /* 131:0xAB2C1..0xAB2CE */
    _battle_units[si].enchantments = 0;                              /* hi 0xAB2E1, lo 0xAB2E7; 131:0xAB2D4..0xAB2E7 */
    _UNITS[_battle_units[si].unit_idx].enchantments = 0;             /* hi 0xAB308, lo 0xAB30E; 131:0xAB2ED..0xAB30E */
    _battle_units[si].cgx = cgx;                                     /* 131:0xAB314..0xAB324 */
    _battle_units[si].cgy = cgy;                                     /* 131:0xAB328..0xAB338 */
    _battle_units[si].target_cgx = cgx;                              /* 131:0xAB33C..0xAB34C */
    _battle_units[si].target_cgy = cgy;                              /* 131:0xAB350..0xAB360 */
    _battle_units[si].move_anim_ctr = 0;                             /* 131:0xAB364..0xAB371 */
    _battle_units[si].outline_magic_realm = 0;                       /* 131:0xAB377..0xAB384 */
    _battle_units[si].Atk_FigLoss = 0;                               /* 131:0xAB38A..0xAB397 */
    _battle_units[si].Moving = 0;                                    /* 131:0xAB39D..0xAB3AA */
    _battle_units[si].action = 0;                                    /* 131:0xAB3B0..0xAB3BD */
    _battle_units[si].bufpi = Combat_Figure_Load(_UNITS[_battle_units[si].unit_idx].type,
                                       Battle_Unit_Pict_Open());    /* 131:0xAB3C3..0xAB401, calls 0xAB3C3, 0xAB3EB */
    _battle_units[si].status = F468_BUS_ACTIVE;                      /* 131:0xAB405..0xAB412 */
    BU_Construct(&_battle_units[si]);                                /* 03A0:003E, 131:0xAB417..0xAB42F, call 0xAB429 */
    BU_Apply_Battlefield_Effects(&_battle_units[si]);                /* 03A0:0052, 131:0xAB430..0xAB448, call 0xAB442 */
    F468_Post_Raise(si, cgx, cgy, F468_SPELL_RAISE_DEAD, caster);   /* 0428:0066, 131:0xAB449..0xAB45C, call 0xAB457 */
done:
    FUN_1278A();                                                    /* 131:0xAB45F */
    Combat_Screen_Draw();                                           /* 131:0xAB464 */
    PageFlip_FX();                                                  /* 131:0xAB469 */
    /* epilogue 131:0xAB46E..0xAB473 */
}

/* Animate Dead, far 0418:004D, [0xAB474,0xAB850). Arguments: the resolver's [bp-6], [bp+0x0A]
 * (pushes 131:0x82EF0..0x82EF3). */
void __far F468_Animate_Dead(int16_t player, int16_t caster)
{
    int16_t count, pick, cgx, cgy;   /* [bp-2] [bp-4] [bp-6] [bp-8] */
    int16_t candidates[17];          /* [bp-0x2A]; no bound check: an 18th store hits cgy */
    char   *names[17];               /* [bp-0x4C]; copy destinations, never written here */
    int16_t di, si;
    /* prologue, sub sp, 0x4C: 131:0xAB474..0xAB47B */
    count = 0;                                                      /* 131:0xAB47C */
    FUN_F2840();                                                    /* 131:0xAB481 */
    FUN_1278A();                                                    /* 131:0xAB486 */
    Combat_Screen_Draw();                                           /* 131:0xAB48B */
    PageFlip_FX();                                                  /* 131:0xAB490 */
    FUN_127E3();                                                    /* 131:0xAB495 */
    FUN_1291A();                                                    /* 131:0xAB49A */
    for (di = 0; di < _combat_total_unit_count; di++) {             /* 131:0xAB49F; 0xAB5AA..0xAB5B1 */
        if (!((int8_t)_battle_units[di].status > F468_BUS_ACTIVE)) continue;       /* 131:0xAB4B1..0xAB4B8 */
        if (_battle_units[di].status == F468_BUS_UNRETURNABLE) continue;           /* 131:0xAB4C8..0xAB4CF */
        if (_battle_units[di].race == F468_RT_DEATH) continue;                     /* 131:0xAB4DF..0xAB4E6 */
        if ((_battle_units[di].Attribs_1 & F468_USA_IMMUNITY_MAGIC)                /* 131:0xAB4F6..0xAB4FC */
            && (int8_t)_battle_units[di].controller_idx != player) continue;       /* 131:0xAB50B..0xAB515 */
        if (_UNITS[_battle_units[di].unit_idx].Hero_Slot != F468_HERO_SLOT_NONE) continue; /* 131:0xAB518..0xAB538 */
        if (_UNITS[_battle_units[di].unit_idx].wp == F468_UNITS_WP_UNKNOWN_09) continue;   /* 131:0xAB53A..0xAB55A */
        candidates[count] = di;                                     /* 131:0xAB55C..0xAB566 */
        strcpy(names[count],
                  unit_types[_UNITS[_battle_units[di].unit_idx].type].name); /* 131:0xAB568..0xAB5A6, call 0xAB5A0 */
        count++;                                                    /* 131:0xAB5A7 */
    }
    /* The list is opened whatever the count and whoever casts. */
    if (count < F468_PICK_LIST_ROW_LIMIT)                           /* 131:0xAB5B4..0xAB5B8 */
        pick = FUN_CF89D(count, names, F468_PICK_ARG3_UNKNOWN_0, F468_DS_UNKNOWN_6886);
                                                                    /* 131:0xAB5BA..0xAB5C8, 0xAB5DA..0xAB5E2 */
    else
        pick = FUN_CF89D(F468_PICK_LIST_ROWS, names, F468_PICK_ARG3_UNKNOWN_1, F468_DS_UNKNOWN_6886);
                                                                    /* 131:0xAB5CA..0xAB5E2 */
    if (pick == F468_PICK_NONE) return;                             /* 131:0xAB5E5..0xAB5EB -> 0xAB84A */
    do {
        if (player == _combat_attacker_player)                      /* 131:0xAB5EE..0xAB5F5 */
            cgx = F468_CGX_IF_ATTACKER_BASE - Random(F468_SQUARE_SPAN); /* 131:0xAB5F7..0xAB609, call 0xAB5FB */
        else
            cgx = Random(F468_SQUARE_SPAN) + F468_CGX_OTHER_BASE;      /* 131:0xAB60B..0xAB618, call 0xAB60F */
        cgy = Random(F468_SQUARE_SPAN) + F468_CGY_BASE;             /* 131:0xAB61B..0xAB628, call 0xAB61F */
    } while (combat_grid[cgy][cgx] >= F468_GRID_FIRST_OCCUPANT);    /* 131:0xAB62B..0xAB63A */
    si = candidates[pick];                                          /* 131:0xAB63C..0xAB646 */
    _battle_units[si].controller_idx = (int8_t)player;               /* low byte; 131:0xAB648..0xAB658 */
    _battle_units[si].Cur_Figures = _battle_units[si].Max_Figures;    /* 131:0xAB65C..0xAB67C */
    _battle_units[si].front_figure_damage = 0;                       /* 131:0xAB680..0xAB68D */
    _battle_units[si].Combat_Effects = 0;                            /* 131:0xAB692..0xAB69F */
    _battle_units[si].enchantments = 0;                              /* hi 0xAB6B2, lo 0xAB6B8; 131:0xAB6A5..0xAB6B8 */
    _battle_units[si].move_anim_ctr = 0;                             /* 131:0xAB6BE..0xAB6CB */
    _battle_units[si].outline_magic_realm = 0;                       /* 131:0xAB6D1..0xAB6DE */
    _battle_units[si].Atk_FigLoss = 0;                               /* 131:0xAB6E4..0xAB6F1 */
    _battle_units[si].Moving = 0;                                    /* 131:0xAB6F7..0xAB704 */
    _battle_units[si].action = 0;                                    /* 131:0xAB70A..0xAB717 */
    _UNITS[_battle_units[si].unit_idx].enchantments = 0;             /* hi 0xAB738, lo 0xAB73E; 131:0xAB71D..0xAB73E */
    _UNITS[_battle_units[si].unit_idx].mutations |= F468_UM_UNDEAD;  /* byte; 131:0xAB744..0xAB782 */
    /* _UNITS.owner_idx is not written. */
    _battle_units[si].cgx = cgx;                                     /* 131:0xAB786..0xAB796 */
    _battle_units[si].cgy = cgy;                                     /* 131:0xAB79A..0xAB7AA */
    _battle_units[si].bufpi = Combat_Figure_Load(_UNITS[_battle_units[si].unit_idx].type,
                                       Battle_Unit_Pict_Open());    /* 131:0xAB7AE..0xAB7EC, calls 0xAB7AE, 0xAB7D6 */
    _battle_units[si].status = F468_BUS_ACTIVE;                      /* 131:0xAB7F0..0xAB7FD */
    BU_Construct(&_battle_units[si]);                                /* 131:0xAB802..0xAB81A, call 0xAB814 */
    BU_Apply_Battlefield_Effects(&_battle_units[si]);                /* 131:0xAB81B..0xAB833, call 0xAB82D */
    F468_Post_Raise(si, cgx, cgy, F468_SPELL_ANIMATE_DEAD, caster); /* 131:0xAB834..0xAB847, call 0xAB842 */
    /* no trailing redraw; epilogue 131:0xAB84A..0xAB84F */
}

/* The arrival animation both spells call, far 0428:0066, [0xAF380,0xAF5D2). */
void __far F468_Post_Raise(int16_t bu_idx, int16_t cgx, int16_t cgy, int16_t spell_idx, int16_t caster)
{
    int16_t l_2, l_4, l_6, l_8, frame;   /* [bp-2] [bp-4] [bp-6] [bp-8]; frame is DI */
    /* prologue 131:0xAF380..0xAF387; SI = bu_idx */
    g_D14C = _battle_units[bu_idx].cgx;                              /* 131:0xAF388..0xAF39C */
    g_D14A = _battle_units[bu_idx].cgy;                              /* 131:0xAF39F..0xAF3B0 */
    FUN_DB8CE(cgx, cgy, F468_DB8CE_ARG_UNKNOWN_4, F468_DB8CE_ARG_UNKNOWN_4, &l_2, &l_4); /* 131:0xAF3B3..0xAF3CE, call 0xAF3C9 */
    l_6 = l_2 - 14;                                                 /* dead store; 131:0xAF3D1..0xAF3D7 */
    l_8 = l_4 - 25;                                                 /* dead store; 131:0xAF3DA..0xAF3E0 */
    l_2 -= 13;                                                      /* 131:0xAF3E3 */
    l_4 -= 27;                                                      /* 131:0xAF3E7 */
    Mark_Block(g_998E);                                             /* 131:0xAF3EB..0xAF3F4, call 0xAF3EF */
    FUN_B1A03(F468_B1A03_ARG_UNKNOWN_5A);                           /* 131:0xAF3F5..0xAF3FE, call 0xAF3F9 */
    g_D13A = g_9130;                                                /* 131:0xAF3FF..0xAF402 */
    g_708E = F468_G708E_UNKNOWN_1;                                  /* 131:0xAF405 */
    Mark_Block(g_9D20);                                             /* 131:0xAF40B..0xAF414, call 0xAF40F */
    if (g_BD9E == ST_TRUE) {                                        /* 131:0xAF415..0xAF41A */
        Play_Sound(g_C41A);                                         /* 131:0xAF41C..0xAF425, call 0xAF420 */
        g_9132 = FUN_08283(F468_DS_UNKNOWN_6975, F468_LBX_ENTRY_UNKNOWN_6B, g_9D20); /* 131:0xAF426..0xAF43D, call 0xAF432 */
    } else
        g_9132 = F468_G9132_NONE;                                   /* 131:0xAF43F */
    if ((int8_t)_battle_units[bu_idx].controller_idx == _combat_attacker_player)  /* 131:0xAF445..0xAF45B */
        _battle_units[bu_idx].target_cgx = F468_POST_TARGET_CGX_IF_ATTACKER; /* 131:0xAF45D..0xAF470 */
    else
        _battle_units[bu_idx].target_cgx = F468_POST_TARGET_CGX_OTHER;   /* 131:0xAF472..0xAF47F */
    _battle_units[bu_idx].target_cgy = F468_POST_TARGET_CGY;         /* 131:0xAF485..0xAF492 */
    FUN_7A50E(bu_idx);                                              /* 0338:003E, 131:0xAF498..0xAF49E, call 0xAF499 */
    _battle_units[bu_idx].status = F468_BUS_RAISE_ANIMATION;         /* 131:0xAF49F..0xAF4AC */
    if (g_9132 != F468_G9132_NONE)                                  /* 131:0xAF4B1..0xAF4B6 */
        Play_Sound(g_9132);                                         /* 131:0xAF4B8..0xAF4C1, call 0xAF4BC */
    for (frame = 0; frame < F468_POST_FRAMES; frame++) {            /* 131:0xAF4C2; 0xAF59A..0xAF5A0 */
        g_708A = frame;                                             /* 131:0xAF4C7 */
        FUN_07246();                                                /* 131:0xAF4CB */
        if (frame == F468_POST_ACTIVE_FRAME)                        /* 131:0xAF4D0..0xAF4D3 */
            _battle_units[bu_idx].status = F468_BUS_ACTIVE;          /* 131:0xAF4D5..0xAF4E2 */
        FUN_1278A();                                                /* 131:0xAF4E7 */
        Combat_Screen_Draw();                                       /* 131:0xAF4EC */
        FUN_88174(caster, spell_idx);                               /* 131:0xAF4F1..0xAF4FD, call 0xAF4F7 */
        FUN_13176(F468_DISPLAY_UNKNOWN_2D, F468_DISPLAY_UNKNOWN_2A, g_998C); /* 131:0xAF4FE..0xAF50F, call 0xAF50A */
        FUN_1312F(g_998C, g_C7B2);                                  /* 131:0xAF512..0xAF520, call 0xAF51A */
        if (frame > F468_POST_FADE_AFTER && frame < F468_POST_ACTIVE_FRAME) { /* 131:0xAF521..0xAF529 */
            FUN_17775(g_998C, (frame - F468_POST_FADE_AFTER) * 14); /* 131:0xAF52B..0xAF540, call 0xAF53A */
            FUN_0B250(0, 0, F468_DISPLAY_UNKNOWN_13F, l_4 + 0x1E);  /* 131:0xAF541..0xAF557, call 0xAF552 */
            FUN_15FD4(g_998C);                                      /* 131:0xAF55A..0xAF563, call 0xAF55E */
            FUN_1530B(l_2, l_4 + 0x15 - (frame - F468_POST_FADE_AFTER) * 3, g_998C); /* 131:0xAF564..0xAF583, call 0xAF57E */
            FUN_0B2A7();                                            /* 131:0xAF586 */
        }
        PageFlip_FX();                                              /* 131:0xAF58B */
        FUN_0726C(F468_DISPLAY_UNKNOWN_2);                          /* 131:0xAF590..0xAF599, call 0xAF594 */
    }
    FUN_1278A();                                                    /* 131:0xAF5A3 */
    Combat_Screen_Draw();                                           /* 131:0xAF5A8 */
    PageFlip_FX();                                                  /* 131:0xAF5AD */
    g_708E = F468_G708E_UNKNOWN_0;                                  /* 131:0xAF5B2 */
    Release_Block(g_998E);                                          /* 131:0xAF5B8..0xAF5C1, call 0xAF5BC */
    Release_Block(g_9D20);                                          /* 131:0xAF5C2..0xAF5CB, call 0xAF5C6 */
    /* epilogue 131:0xAF5CC..0xAF5D1 */
}

/* ===========================================================================
 * F423 -- MoM 1.31 0x831CB (overlay 112, far 0380:004D), the routine the non-input side
 * turn 0x7464F calls first (131:0x74673, argument side + 0x14), subunit 1: its entry up to
 * the part that runs once a spell is chosen, [0x831CB,0x8373C), the test [0x83BED,0x83BF4)
 * and the common tail [0x83EAD,0x83F12); and the two overlay-139 routines it calls on the
 * branch a nonzero player index takes, 0xB9B60 (far 0458:0020) and 0xBBB4E (far 0458:002F).
 * [0x8373C,0x83BED) and [0x83BF4,0x83EAD) are not reconstructed. Only MoM 1.31 was derived,
 * so each annotation carries only its 131 field. No meaning is attached to a field the
 * derivations did not establish; names are field-and-value scoped. Not standalone
 * compilable C. Findings, open questions and ledgers: F423.first-action.evidence.md.
 * ======================================================================== */

/* ---- argument encoding / return codes ---- */
#define F423_ARG_LAST_UNIT_13        0x13
#define F423_ARG_PLAYER_BASE_14      0x14
#define F423_ARG_UNKNOWN_19          0x19
#define F423_RET_UNKNOWN_0           0
#define F423_RET_UNKNOWN_1           1
#define F423_L1A_UNKNOWN_1           1
/* ---- fixed DS addresses ---- */
#define F423_DSADDR_UNKNOWN_9136     0x9136   /* far ptr; stride 0x32            */
#define F423_DSADDR_UNKNOWN_C8AC     0xC8AC
#define F423_DSADDR_UNKNOWN_BD92     0xBD92
#define F423_DSADDR_UNKNOWN_9C8E     0x9C8E
#define F423_DSADDR_UNKNOWN_9F18     0x9F18
#define F423_DSADDR_UNKNOWN_9F1C     0x9F1C
#define F423_DSADDR_PW_UNKNOWN_9F16  0x9F16   /* + p*0x4C8 */
#define F423_DSADDR_PW_UNKNOWN_A126  0xA126   /* + p*0x4C8 */
#define F423_DSADDR_PW_UNKNOWN_9F50  0x9F50   /* + p*0x4C8 + k*0x1C */
#define F423_DSADDR_COMBAT_ATTACKER_PLAYER 0xC586 /* _combat_attacker_player */
#define F423_DSADDR_COMBAT_DEFENDER_PLAYER 0xC584 /* _combat_defender_player */
#define F423_DSADDR_UNKNOWN_C926     0xC926
#define F423_DSADDR_UNKNOWN_92AE     0x92AE
#define F423_DSADDR_UNKNOWN_92AC     0x92AC
#define F423_DSADDR_UNKNOWN_92A2     0x92A2
#define F423_DSADDR_UNKNOWN_9298     0x9298
/* ---- strides ---- */
#define F423_BU_STRIDE_6E            0x6E
#define F423_SP_STRIDE_24            0x24
#define F423_UN_STRIDE_20            0x20
#define F423_R9136_STRIDE_32         0x32
#define F423_PLAYER_STRIDE_4C8       0x4C8
#define F423_PW9F50_STRIDE_1C        0x1C
/* ---- record offsets ---- */
#define F423_BU_UNKNOWN_01           0x01
#define F423_BU_UNKNOWN_02           0x02
#define F423_BU_UNKNOWN_03           0x03
#define F423_BU_UNKNOWN_07           0x07
#define F423_BU_WORD_UNKNOWN_18      0x18
#define F423_BU_UNKNOWN_1A           0x1A
#define F423_BU_UNIT_IDX_30          0x30     /* used as index into F423_UN table (0x833DB) */
#define F423_BU_PLAYER_IDX_35        0x35     /* used as player-record index (0x833F4) */
#define F423_BU_UNKNOWN_40           0x40
#define F423_BU_UNKNOWN_41           0x41
#define F423_BU_UNKNOWN_43           0x43
#define F423_BU_WORD_UNKNOWN_54      0x54
#define F423_UN_UNKNOWN_06           0x06
#define F423_R9136_UNKNOWN_2B        0x2B
#define F423_SP_UNKNOWN_15           0x15
#define F423_SP_UNKNOWN_17           0x17
#define F423_SP_WORD_UNKNOWN_1A      0x1A
/* ---- field values ---- */
#define F511_ATTRIBS_1_UNKNOWN_1800    0x1800
#define F511_ATTRIBS_2_UNKNOWN_01      0x01
#define F511_ATTRIBS_2_UNKNOWN_02      0x02
#define F511_ATTRIBS_2_UNKNOWN_04      0x04
#define F511_ATTRIBS_2_UNKNOWN_10      0x10
#define F511_BD92_LIMIT                0x3E8     /* 1000 */
#define F423_BU54_UNKNOWN_6B         0x6B
#define F423_BU02_UNKNOWN_FF         0xFF
#define F423_V9C8E_UNKNOWN_3         3
#define F423_SP15_UNKNOWN_04         0x04
#define F423_SP15_UNKNOWN_0C         0x0C
#define F423_SP15_UNKNOWN_0D         0x0D
#define F423_SP15_UNKNOWN_10         0x10
#define F423_SP15_UNKNOWN_11         0x11
#define F423_SP15_UNKNOWN_16         0x16
#define F423_A9807C_UNKNOWN_0        0
#define F423_A9807C_UNKNOWN_1        1
#define F423_ABC1C9_UNKNOWN_1        1
/* spell-record indices; names quoted from spelldat_records.md name bytes */
#define F423_SPELL_ID_05  0x05  /* "Web"              */
#define F423_SPELL_ID_30  0x30  /* "Counter Magic"    */
#define F423_SPELL_ID_40  0x40  /* "Banish"           */
#define F423_SPELL_ID_49  0x49  /* "Creature Binding" */
#define F423_SPELL_ID_5D  0x5D  /* "Chaos Channels"   */
#define F423_SPELL_ID_60  0x60  /* "Fireball"         */
#define F423_SPELL_ID_68  0x68  /* "Doom Bolt"        */
#define F423_SPELL_ID_7D  0x7D  /* "Healing"          */
#define F423_SPELL_ID_A7  0xA7  /* "Life Drain"       */

#define F423_G(addr)    (*(int near *)(addr))
#define F423_FARP(addr) (*(unsigned char far * near *)(addr))
#define F423_BU(i)      (F423_FARP(DS_BATTLE_UNITS) + (i) * F423_BU_STRIDE_6E)
#define F423_SP(s)      (F423_FARP(DS_SPELL_DATA_TABLE) + (s) * F423_SP_STRIDE_24)
#define F423_UN(u)      (F423_FARP(DS_UNITS) + (u) * F423_UN_STRIDE_20)
#define F423_R9136(r)   (F423_FARP(F423_DSADDR_UNKNOWN_9136) + (r) * F423_R9136_STRIDE_32)
#define F423_PW(p, off) F423_G((off) + (p) * F423_PLAYER_STRIDE_4C8)
#define F423_W(ptr)     (*(int far *)(ptr))

/* 131:0x831CB  overlay 112, far 0380:004D. Args 2..4 are never read in [0x831CB,0x83F12). */
int far FUN_831CB(int a, int arg2, int arg3, int arg4)
{
    int si, di;
    int l_2, l_4, l_6, l_8, l_10, l_12, l_14, l_18, l_1A, l_1C;              /* 131:0x831CB..0x831D2 */

    l_18 = F423_RET_UNKNOWN_1;                                                    /* 131:0x831D3 */
    l_1A = 0;                                                                /* 131:0x831D8 */
    F423_G(F423_DSADDR_UNKNOWN_C8AC) = a;                                              /* 131:0x831DD..0x831E0 */
    if (a > F423_ARG_LAST_UNIT_13) {                                              /* 131:0x831E3..0x831E7 */
        l_10 = a - F423_ARG_PLAYER_BASE_14;                                       /* 131:0x831E9..0x831F2 */
    } else {
        l_10 = (signed char)F423_BU(a)[F423_BU_PLAYER_IDX_35];                         /* 131:0x831F4..0x83207 */
        l_1C = (unsigned char)F423_BU(a)[F423_BU_UNKNOWN_40];                          /* 131:0x8320A..0x8321E */
    }
    if (a == F423_ARG_UNKNOWN_19)                                                 /* 131:0x83221..0x83225 */
        return l_18;                                                         /* 131:0x83227..0x8322A */

    if (l_10 != 0 || g_C432 != 0)                            /* 131:0x8322D..0x8323D */
        goto L_83398;

    si = 0;                                                                  /* 131:0x83240 */
    l_1A = 0;                                                                /* 131:0x83242 */
    if (a < F423_ARG_PLAYER_BASE_14) {                                            /* 131:0x83247..0x8324D */
        if (F423_BU(a)[F423_BU_UNKNOWN_1A] & F511_ATTRIBS_2_UNKNOWN_04) { si = F423_SPELL_ID_68; l_1A = F423_L1A_UNKNOWN_1; } /* 131:0x83250..0x83268, je 0x83263 */
        if (F423_BU(a)[F423_BU_UNKNOWN_1A] & F511_ATTRIBS_2_UNKNOWN_02) { si = F423_SPELL_ID_60; l_1A = F423_L1A_UNKNOWN_1; } /* 131:0x8326D..0x83285, je 0x83280 */
        if (F423_BU(a)[F423_BU_UNKNOWN_1A] & F511_ATTRIBS_2_UNKNOWN_10) { si = F423_SPELL_ID_05; l_1A = F423_L1A_UNKNOWN_1; } /* 131:0x8328A..0x832A2, je 0x8329D */
        if (F423_BU(a)[F423_BU_UNKNOWN_1A] & F511_ATTRIBS_2_UNKNOWN_01) { si = F423_SPELL_ID_7D; l_1A = F423_L1A_UNKNOWN_1; } /* 131:0x832A7..0x832BF, je 0x832BA */
        if (F423_W(F423_BU(a) + F423_BU_WORD_UNKNOWN_18) & F511_ATTRIBS_1_UNKNOWN_1800) {             /* 131:0x832C4..0x832D8 */
            if (F423_G(F423_DSADDR_UNKNOWN_BD92) >= F511_BD92_LIMIT)                  /* 131:0x832DA..0x832E0 */
                return F423_RET_UNKNOWN_0;                                        /* 131:0x83306, 0x83321..0x83323 */
            FUN_87BAA(a);                                                    /* 131:0x832E2..0x832EA, call 0x832E5 */
            F423_BU(a)[F423_BU_UNKNOWN_07] = 0;                                        /* 131:0x832EB..0x832F9 */
            return F423_RET_UNKNOWN_1;                                            /* 131:0x832FE..0x83301 */
            /* 131:0x83304 jmp 0x83308: unreachable */
        }
    }
    if (si == 0) {                                                           /* 131:0x83308..0x8330C */
        l_2 = Build_Combat_Spellbook(a);                                     /* 131:0x8330F..0x83318, call 0x83312 */
        if (l_2 == 0)                                                        /* 131:0x8331B..0x8331F */
            return F423_RET_UNKNOWN_0;                                            /* 131:0x83321..0x83323 */
        do {
            FUN_83180();                                                     /* 131:0x83326..0x83327 */
            si = FUN_83F12(a, &l_8);                                         /* 131:0x8332A..0x83338, call 0x83333 */
            if (si <= 0 || (signed char)F423_SP(si)[F423_SP_UNKNOWN_15] < F423_SP15_UNKNOWN_11) { /* 131:0x8333A..0x83350 */
                F423_G(F423_DSADDR_UNKNOWN_9C8E) = F423_V9C8E_UNKNOWN_3;                    /* 131:0x83352 */
                FUN_83180();                                                 /* 131:0x83358..0x83359 */
            }
        } while (FUN_846C8(si) != 0);                                        /* 131:0x8335C..0x83365, call 0x8335F */
        if ((signed char)F423_SP(si)[F423_SP_UNKNOWN_15] < F423_SP15_UNKNOWN_11             /* 131:0x83367..0x83379 */
         || l_1A == F423_L1A_UNKNOWN_1) {                                         /* 131:0x8337B..0x8337F */
            FUN_F2840();                                                     /* 131:0x83381 */
            FUN_1278A();                                                     /* 131:0x83386 */
            Combat_Screen_Draw();                                            /* 131:0x8338B */
            PageFlip_FX();                                                   /* 131:0x83390 */
        }
    }
    goto L_8345D;                                                            /* 131:0x8330C, 0x83395 */

L_83398:
    FUN_BBB4E();                                                             /* 131:0x83398 */
    if (a < F423_ARG_PLAYER_BASE_14                                               /* 131:0x8339D..0x833A1 */
     && (signed char)F423_BU(a)[F423_BU_UNKNOWN_41] > 0                                /* 131:0x833A3..0x833B6 */
     && F423_W(F423_BU(a) + F423_BU_WORD_UNKNOWN_54) == F423_BU54_UNKNOWN_6B) {                  /* 131:0x833B8..0x833CB */
        si = (unsigned char)F423_R9136(F423_G(F423_DSADDR_PW_UNKNOWN_9F50 + l_10 * F423_PLAYER_STRIDE_4C8
                 + F423_PW9F50_STRIDE_1C * (signed char)F423_UN(F423_W(F423_BU(a) + F423_BU_UNIT_IDX_30))[F423_UN_UNKNOWN_06]))
                 [F423_R9136_UNKNOWN_2B];                                         /* 131:0x833CD..0x83416, 0x83421 */
    } else {
        si = FUN_B9B60(a);                                                   /* 131:0x83418..0x83421, call 0x8341B */
    }
    if (si > 0 && a < F423_ARG_PLAYER_BASE_14) {                                  /* 131:0x83423..0x8342B */
        F423_BU(a)[F423_BU_UNKNOWN_43] = (char)a;                                      /* 131:0x8342D..0x8343E */
        if (F423_BU(a)[F423_BU_PLAYER_IDX_35] != 0)                                    /* 131:0x83442..0x83455 */
            g_C8B0 = ST_UNDEFINED;                     /* 131:0x83457 */
    }

L_8345D:
    if (si == 0)                                                             /* 131:0x8345D..0x8345F */
        goto L_83BED;                                                        /* 131:0x83461 */
    if ((signed char)F423_SP(si)[F423_SP_UNKNOWN_15] < F423_SP15_UNKNOWN_11 || l_1A != 0)   /* 131:0x83464..0x83481, jge 0x83476 */
        goto L_83700;

    if (l_10 == 0 && g_C432 == 0) {                          /* 131:0x83484..0x83494 */
        l_2 = F423_G(F423_DSADDR_UNKNOWN_9F18);                                        /* 131:0x83497..0x8349A */
        l_4 = F423_G(F423_DSADDR_UNKNOWN_9F1C);                                        /* 131:0x8349D..0x834A0 */
        F423_G(F423_DSADDR_UNKNOWN_9F1C) = si;                                         /* 131:0x834A3 */
        if (a > F423_ARG_LAST_UNIT_13)                                            /* 131:0x834A7..0x834AB */
            F423_G(F423_DSADDR_UNKNOWN_9F18) = FUN_9807C(F423_A9807C_UNKNOWN_0, si, F423_A9807C_UNKNOWN_1); /* 131:0x834AD..0x834BD, 0x834D0, call 0x834B5 */
        else
            F423_G(F423_DSADDR_UNKNOWN_9F18) = F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A);         /* 131:0x834BF..0x834D0 */
        di = FUN_B54BD(si, l_8, a);                                          /* 131:0x834D3..0x834E2, call 0x834DA */
        if (a > F423_ARG_LAST_UNIT_13)                                            /* 131:0x834E4..0x834E8 */
            l_6 = di - (int)((long)FUN_98189(l_10, si) * (long)di / 100L);
                          /* 131:0x834EA..0x83514; call 0x834FA; res_0x02FFE_lmul at 0x83504, res_0x03034_ldiv at 0x8350B */
        else
            l_6 = di;                                                        /* 131:0x83519 */
        F423_G(F423_DSADDR_UNKNOWN_9F18) = l_2;                                        /* 131:0x8351C..0x8351F */
        F423_G(F423_DSADDR_UNKNOWN_9F1C) = l_4;                                        /* 131:0x83522..0x83525 */
        FUN_F2840();                                                         /* 131:0x83528 */
        FUN_1278A();                                                         /* 131:0x8352D */
        Combat_Screen_Draw();                                                /* 131:0x83532 */
        PageFlip_FX();                                                       /* 131:0x83537 */
        goto L_8372E;                                                        /* 131:0x8353C, 0x836FE */
    }

    if (a > F423_ARG_LAST_UNIT_13) {                                              /* 131:0x8353F..0x83545 */
        di = F423_PW(l_10, F423_DSADDR_PW_UNKNOWN_9F16);                               /* 131:0x83548..0x83552 */
        if ((F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A) << 2) < di)                      /* 131:0x83556..0x8356D */
            di = F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A) << 2;                        /* 131:0x8356F..0x83584 */
        l_12 = FUN_84EAD(l_10);                                              /* 131:0x83586..0x8358F, call 0x8358B */
        if ((int)(10L * (long)F423_PW(l_10, F423_DSADDR_PW_UNKNOWN_A126) / (long)l_12)
                < di + F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A))
                          /* 131:0x83592..0x835D3; res_0x02FFE_lmul at 0x835B0, res_0x03034_ldiv at 0x835B7 */
            di = (int)(10L * (long)F423_PW(l_10, F423_DSADDR_PW_UNKNOWN_A126) / (long)l_12)
                 - F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A);
                          /* 131:0x835D5..0x83612; res_0x02FFE_lmul at 0x835F3, res_0x03034_ldiv at 0x835FA */
    } else {                                                                 /* 131:0x83614 jmp 0x8365C */
        di = l_1C - F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A);                          /* 131:0x83616..0x8362A */
        if ((F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A) << 2) < di)                      /* 131:0x8362C..0x83643 */
            di = F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A) << 2;                        /* 131:0x83645..0x8365A */
    }
    l_14 = F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A);                                   /* 131:0x8365C..0x8366D */
    l_12 = 0;                                                                /* 131:0x83670 */
    if (si == F423_SPELL_ID_A7 || si == F423_SPELL_ID_40)                              /* 131:0x83675..0x8367E */
        l_12 = (Random(di / 5 + 1) - 1) * 5;                                 /* 131:0x83680..0x83699, call 0x8368A */
    else if (si == F423_SPELL_ID_30)                                              /* 131:0x8369B..0x8369E */
        l_12 = (Random(di / 5 + 1) - 1) * 5;                                 /* 131:0x836A0..0x836B9, call 0x836AA */
    else
        l_12 = di;                                                           /* 131:0x836BB */
    di = l_14 + l_12;                                                        /* 131:0x836BE..0x836C4 */
    if (a > F423_ARG_LAST_UNIT_13)                                                /* 131:0x836C6..0x836CA */
        l_6 = di - (int)((long)FUN_98189(l_10, si) * (long)di / 100L);
                          /* 131:0x836CC..0x836F6; call 0x836DC; res_0x02FFE_lmul at 0x836E6, res_0x03034_ldiv at 0x836ED */
    else
        l_6 = di;                                                            /* 131:0x836FB */
    goto L_8372E;                                                            /* 131:0x836F9, 0x836FE */

L_83700:
    if (a > F423_ARG_LAST_UNIT_13)                                                /* 131:0x83700..0x83704 */
        di = FUN_9807C(l_10, si, F423_A9807C_UNKNOWN_1);                          /* 131:0x83706..0x83718, call 0x8370E */
    else
        di = F423_W(F423_SP(si) + F423_SP_WORD_UNKNOWN_1A);                                 /* 131:0x8371A..0x83727 */
    l_6 = di;                                                                /* 131:0x8372B */

L_8372E:
    if (si == F423_SPELL_ID_05 && l_1A == F423_L1A_UNKNOWN_1)                          /* 131:0x8372E..0x83737 */
        goto L_83BED;                                                        /* 131:0x83739 */
    /* 131:0x8373C..0x83BEB  C1: not reconstructed; falls into 0x83BED */

L_83BED:
    if (si > 0) {                                                            /* 131:0x83BED..0x83BEF */
        /* 131:0x83BF4..0x83EA8  C2: not reconstructed; falls into 0x83EAD */
    }                                                                        /* 131:0x83BF1 */
    if (a < F423_ARG_PLAYER_BASE_14) {                                            /* 131:0x83EAD..0x83EB1 */
        F423_BU(a)[F423_BU_UNKNOWN_40] = (char)l_1C;                                   /* 131:0x83EB3..0x83EC4 */
        if (l_1C < 3 && F423_BU(a)[F423_BU_UNKNOWN_03] == 0) {                         /* 131:0x83EC8..0x83EE1 */
            F423_BU(a)[F423_BU_UNKNOWN_01] = 0;                                        /* 131:0x83EE3..0x83EF1 */
            F423_BU(a)[F423_BU_UNKNOWN_02] = F423_BU02_UNKNOWN_FF;                          /* 131:0x83EF6..0x83F04 */
        }
    }
    return l_18;                                                             /* 131:0x83F09, 0x83227..0x8322A, 0x83F0C..0x83F11 */
}

/* 131:0xB9B60  overlay 139 slot 0, far 0458:0020 */
int far FUN_B9B60(int a)
{
    int si, di, l_2, l_4, l_6, l_8, l_A;
    int list[92];                                /* bp-0xC2..bp-0xB */         /* 131:0xB9B60..0xB9B68 */

    si = a;                                                                  /* 131:0xB9B69 */
    if (si > F423_ARG_LAST_UNIT_13) l_8 = si - F423_ARG_PLAYER_BASE_14;                /* 131:0xB9B6C..0xB9B76, 0xB9B8A */
    else l_8 = (signed char)F423_BU(si)[F423_BU_PLAYER_IDX_35];                        /* 131:0xB9B78..0xB9B8A */
    l_2 = 0;                                                                 /* 131:0xB9B8D */
    l_4 = 0;                                                                 /* 131:0xB9B92 */
    if (si > F423_ARG_LAST_UNIT_13) di = FUN_84EAD(si - F423_ARG_PLAYER_BASE_14); /* 131:0xB9B97..0xB9BAA, call 0xB9BA2 */
    else di = F423_ABC1C9_UNKNOWN_1;                                              /* 131:0xB9BAC */
    FUN_BC1C9(si, list, di);                                                 /* 131:0xB9BAF..0xB9BBB, call 0xB9BB8 */
    l_A = FUN_9EAAF(l_8);                                                    /* 131:0xB9BBE..0xB9BC7, call 0xB9BC1 */
    for (l_6 = 0; l_6 < F423_G(F423_DSADDR_UNKNOWN_C926); l_6++) {                     /* 131:0xB9BCA..0xB9BCF, 0xB9C06..0xB9C10 */
        di = FUN_B9C1D(l_8, list[l_6], l_A);                                 /* 131:0xB9BD1..0xB9BEC, call 0xB9BE6 */
        if (di > l_2) {                                                      /* 131:0xB9BEE..0xB9BF1 */
            l_2 = di;                                                        /* 131:0xB9BF3 */
            l_4 = list[l_6];                                                 /* 131:0xB9BF6..0xB9C03 */
        }
    }
    return l_4;                                                              /* 131:0xB9C12..0xB9C15, 0xB9C17..0xB9C1C */
}

/* 131:0xBBB4E  overlay 139 slot 3, far 0458:002F */
void far FUN_BBB4E(void)
{
    int si, di, l_2;
    int list[92];                                /* bp-0xBA..bp-0x3 */         /* 131:0xBBB4E..0xBBB56 */

    l_2 = FUN_84EAD(F423_G(F423_DSADDR_COMBAT_ATTACKER_PLAYER));                       /* 131:0xBBB57..0xBBB61, call 0xBBB5B */
    FUN_BC1C9(F423_G(F423_DSADDR_COMBAT_ATTACKER_PLAYER) + F423_ARG_PLAYER_BASE_14, list, l_2);       /* 131:0xBBB64..0xBBB78, call 0xBBB75 */
    for (si = 0; si < F423_G(F423_DSADDR_UNKNOWN_C926); si++) {                        /* 131:0xBBB7B..0xBBB7D, 0xBBBEF, 0xBBBF0..0xBBBF4 */
        di = (signed char)F423_SP(list[si])[F423_SP_UNKNOWN_15];                       /* 131:0xBBB7F..0xBBB9B */
        if (di == F423_SP15_UNKNOWN_04 || di == F423_SP15_UNKNOWN_16 || di == F423_SP15_UNKNOWN_0C
         || di == F423_SP15_UNKNOWN_0D || di == F423_SP15_UNKNOWN_10
         || list[si] == F423_SPELL_ID_49)                                         /* 131:0xBBB9D..0xBBBC3 */
            F423_G(F423_DSADDR_UNKNOWN_92AE) |= 1U << F423_SP(list[si])[F423_SP_UNKNOWN_17];     /* 131:0xBBBC5..0xBBBEB */
    }
    l_2 = FUN_84EAD(F423_G(F423_DSADDR_COMBAT_DEFENDER_PLAYER));                       /* 131:0xBBBF6..0xBBC00, call 0xBBBFA */
    FUN_BC1C9(F423_G(F423_DSADDR_COMBAT_DEFENDER_PLAYER) + F423_ARG_PLAYER_BASE_14, list, l_2);       /* 131:0xBBC03..0xBBC17, call 0xBBC14 */
    for (si = 0; si < F423_G(F423_DSADDR_UNKNOWN_C926); si++) {                        /* 131:0xBBC1A..0xBBC1C, 0xBBC9E, 0xBBC9F..0xBBCA5 */
        di = (signed char)F423_SP(list[si])[F423_SP_UNKNOWN_15];                       /* 131:0xBBC1F..0xBBC3B */
        if (di == F423_SP15_UNKNOWN_04 || di == F423_SP15_UNKNOWN_0C || di == F423_SP15_UNKNOWN_16
         || di == F423_SP15_UNKNOWN_0D || di == F423_SP15_UNKNOWN_10
         || list[si] == F423_SPELL_ID_49 || list[si] == F423_SPELL_ID_5D)              /* 131:0xBBC3D..0xBBC72 */
            F423_G(F423_DSADDR_UNKNOWN_92AC) |= 1U << F423_SP(list[si])[F423_SP_UNKNOWN_17];     /* 131:0xBBC74..0xBBC9A */
    }
    FUN_BBCCC(F423_G(F423_DSADDR_COMBAT_ATTACKER_PLAYER), (int near *)F423_DSADDR_UNKNOWN_92A2); /* 131:0xBBCA8..0xBBCB6, call 0xBBCB2 */
    FUN_BBCCC(F423_G(F423_DSADDR_COMBAT_DEFENDER_PLAYER), (int near *)F423_DSADDR_UNKNOWN_9298); /* 131:0xBBCB7..0xBBCC5, call 0xBBCC1 */
}                                                                            /* 131:0xBBCC6..0xBBCCB */

/* ===========================================================================
 * F430 -- MoM 1.31 the end-of-combat test's retreat decision: 0x9F7B8 (overlay 124,
 * far 03E0:0084), called only from 0x7B750 at 0x7B81D (lcall at 0x7B821, argument g_C434;
 * F399 section above), and its callees 0x9EAAF (far 03E0:002A), 0xBB9DF (overlay 139
 * slot 2, far 0458:002A), 0x800CA/0x7FF43/0x7FFC2 (overlay 110 slots 5/3/4, far
 * 0370:0039/002F/0034) and 0x9BB03 (overlay 122 slot 13, far 03D0:0061). Only MoM 1.31
 * was derived, so each annotation carries only its 131 field. _battle_units[] is far
 * [0x922A] (stride 0x6E), _UNITS[] far [0x9EC2] (stride 0x20); g_XXXX is the DGROUP word
 * at 0xXXXX. Field names are F398's; BATTLE_UNIT +0x14 has none. All arithmetic is
 * signed 16-bit with wrap, and every division is a truncating signed idiv. Not
 * standalone compilable C. Findings, reachability, the word at [0x912C]+0x62C, open
 * questions and ledgers: F430.retreat-test.evidence.md.
 * ======================================================================== */
#define F430_BUS_UNKNOWN_0              0x00   /* status +0x34: 131:0x9F7F2, 0x9EADA */
#define F430_BUS_UNKNOWN_3              0x03   /* 131:0x9F806; stored 131:0x75E39, 0x75FF5, 0x9EA99 */
#define F430_CONTROLLER_IDX_UNKNOWN_0   0x00   /* controller_idx +0x35: 131:0x9EB0C */
#define F430_TARGET_BU_UNKNOWN_FF       (-1)   /* target_battle_unit_idx +0x43, raw byte 0xFF: 131:0x9EAF8;
                                                  stored by Load_Battle_Unit 131:0x8EC09 */
#define F430_ABL_UNKNOWN_0020           0x0020 /* Abilities +0x1C: 131:0x9F857 */
#define F430_BU14_UNKNOWN_0             0x00   /* BATTLE_UNIT +0x14, signed "> 0": 131:0x9F86C */
#define F430_HERO_SLOT_UNKNOWN_FF       (-1)   /* _UNITS +0x06 Hero_Slot, raw byte 0xFF, signed: 131:0x9F842 */
#define F430_RAT_NONE                   (-1)   /* F398 RAT_NONE; pushed as 0xFFFF 131:0xBBA2C */
#define F430_RANGED_TYPE_UNKNOWN_0      0x00   /* ranged_type +0x02: 131:0x9BB19 */
#define F430_RANGED_TYPE_UNKNOWN_100    0x64   /* 131:0xBB9F7, 0x9BB2D */
#define F430_RANGED_TYPE_UNKNOWN_103    0x67   /* 131:0x80238 */
#define F430_RANGED_TYPE_UNKNOWN_104    0x68   /* 131:0x80242 */
#define F430_ATTR_UNKNOWN_0001          0x0001 /* the attack-attribute word argument of 0x7FFC2/0x800CA */
#define F430_ATTR_UNKNOWN_0002          0x0002 /* 0x800CA only */
#define F430_ATTR_UNKNOWN_0004          0x0004
#define F430_ATTR_UNKNOWN_0008          0x0008
#define F430_ATTR_UNKNOWN_0010          0x0010
#define F430_ATTR_UNKNOWN_0020          0x0020
#define F430_ATTR_UNKNOWN_0040          0x0040
#define F430_ATTR_UNKNOWN_0080          0x0080
#define F430_ATTR_UNKNOWN_0200          0x0200
#define F430_ATTR_UNKNOWN_4000          0x4000
#define F430_C51C_TARGET_TEST_FROM      2      /* cmp [0xC51C], 2 / jl 131:0x9EAE4 */
#define F430_9EAAF_RET_UNKNOWN_0        0      /* 0x9EAAF results; meanings not established */
#define F430_9EAAF_RET_UNKNOWN_1        1
#define F430_9EAAF_RET_UNKNOWN_2        2
#define F430_9EAAF_RET_UNKNOWN_3        3
#define F430_9EAAF_RET_UNKNOWN_4        4
#define F430_9EAAF_RET_UNKNOWN_5        5

/* 0x9F7B8(side): 1 when 0x9EAAF(side) == 0 and side has a hero or only flagged units */
int16_t FUN_9F7B8(int16_t side)                                       /* 131:0x9F7B8 */
{
    int16_t ratio_class;                        /* [bp-2] */
    int16_t hero_count = 0;                     /* di      131:0x9F7C0 */
    int16_t flagged    = 0;                     /* [bp-4]  131:0x9F7C2 */
    int16_t count      = 0;                     /* [bp-6]  131:0x9F7C7 */
    int16_t i;                                  /* si */

#if BUILD == CP160
    /* the result stays in ax; [bp-2] is not written */
    ratio_class = FUN_9EAAF(side);                                    /* 131:—  160:0x9F7CC..0x9F7D3, jmp 0x9F7FB at 160:0x9F7D4 */
    if ((uint8_t)g_C79A != 0)                                         /* cmp byte [0xC79A],0: 131:—  160:0x9F7FB..0x9F800 */
        return 0;                                                     /* 131:—  160:0x9F800 -> 0x9F7DD -> 0x9F891 */
    if (ratio_class != F430_9EAAF_RET_UNKNOWN_0)                      /* jmp 0x9F7D7, or ax,ax: 131:—  160:0x9F802, 160:0x9F7D9..0x9F7DB */
        return 0;                                                     /* 131:—  160:0x9F7DD -> 0x9F891 */
#else
    ratio_class = FUN_9EAAF(side);                                    /* 131:0x9F7CC..0x9F7D4, push cs; call 0x9F7D0 */
    if (ratio_class != F430_9EAAF_RET_UNKNOWN_0)                      /* 131:0x9F7D7 */
        return 0;                                                     /* 131:0x9F7DD -> 0x9F891 */
#endif
    for (i = 0; i < _combat_total_unit_count; i++) {                  /* 131:0x9F7E0, 0x9F876, 0x9F877 */
        if ((_battle_units[i].status == F430_BUS_UNKNOWN_0             /* 131:0x9F7F2 */
          || _battle_units[i].status == F430_BUS_UNKNOWN_3)            /* 131:0x9F806 */
         && _battle_units[i].controller_idx == side) {                 /* 131:0x9F81A..0x9F822 */
            count++;                                                  /* 131:0x9F824 */
            if (_UNITS[_battle_units[i].unit_idx].Hero_Slot
                    > F430_HERO_SLOT_UNKNOWN_FF)                      /* 131:0x9F834..0x9F847 */
                hero_count++;                                         /* 131:0x9F849 */
            if ((_battle_units[i].Abilities & F430_ABL_UNKNOWN_0020)   /* 131:0x9F857 */
             || _battle_units[i].UNKNOWN_14 > F430_BU14_UNKNOWN_0)     /* 131:0x9F86C */
                flagged++;                                            /* 131:0x9F873 */
        }
    }
    if (hero_count > 0                                                /* 131:0x9F880 */
     || count == flagged)                                             /* 131:0x9F884..0x9F88A */
        return 1;                                                     /* 131:0x9F88C */
    return 0;                                                         /* 131:0x9F891 */
}

/* 0x9EAAF(side): compares side's counted strength with every other controller's */
int16_t FUN_9EAAF(int16_t side)                                       /* 131:0x9EAAF */
{
    int16_t own_strength   = 0;                 /* di      131:0x9EAB7 */
    int16_t enemy_strength = 0;                 /* [bp-2]  131:0x9EAB9 */
    int16_t result;                             /* [bp-4] */
    int16_t strength;                           /* [bp-6] */
    int16_t own_attack     = 0;                 /* [bp-8]  131:0x9EABE */
    int16_t enemy_attack   = 0;                 /* [bp-0A] 131:0x9EAC3 */
    int16_t i;                                  /* si */

    for (i = 0; i < _combat_total_unit_count; i++) {                  /* 131:0x9EAC8, 0x9EB96, 0x9EB97 */
        if (_battle_units[i].status != F430_BUS_UNKNOWN_0)             /* 131:0x9EADA */
            continue;                                                 /* 131:0x9EAE1 */
        if (g_C51C >= F430_C51C_TARGET_TEST_FROM                      /* 131:0x9EAE4 */
         && _battle_units[i].target_battle_unit_idx == F430_TARGET_BU_UNKNOWN_FF   /* 131:0x9EAF8 */
         && _battle_units[i].controller_idx != F430_CONTROLLER_IDX_UNKNOWN_0)      /* 131:0x9EB0C */
            continue;                                                 /* 131:0x9EB13 */
        strength = FUN_BB9DF(i);                                      /* 131:0x9EB16..0x9EB1D, lcall 0x9EB17 */
        if (_battle_units[i].controller_idx == side) {                 /* 131:0x9EB2D..0x9EB35 */
            own_strength += strength;                                 /* 131:0x9EB37 */
            own_attack += _battle_units[i].melee + _battle_units[i].ranged;     /* 131:0x9EB47..0x9EB61 */
        } else {
            enemy_strength += strength;                               /* 131:0x9EB66 */
            enemy_attack += _battle_units[i].melee + _battle_units[i].ranged;   /* 131:0x9EB79..0x9EB93 */
        }
    }
    if (own_strength == 0 || own_attack == 0)                         /* 131:0x9EBA0, 0x9EBA4 */
        return F430_9EAAF_RET_UNKNOWN_0;                              /* 131:0x9EBAA */
    if (enemy_strength == 0 || enemy_attack == 0)                     /* 131:0x9EBAE, 0x9EBB4 */
        return F430_9EAAF_RET_UNKNOWN_5;                              /* 131:0x9EBBA */
    if (enemy_strength / own_strength > 3)                            /* 131:0x9EBBF..0x9EBC8 */
        result = F430_9EAAF_RET_UNKNOWN_0;                            /* 131:0x9EBCA */
    else if (enemy_strength / own_strength > 2)                       /* 131:0x9EBD1..0x9EBDA */
        result = F430_9EAAF_RET_UNKNOWN_1;                            /* 131:0x9EBDC */
    else if (enemy_strength * 2 >= own_strength * 3)                  /* 131:0x9EBE3..0x9EBF3 */
        result = F430_9EAAF_RET_UNKNOWN_2;                            /* 131:0x9EBF5 */
    else if (own_strength / enemy_strength > 3)                       /* 131:0x9EBFC..0x9EC05 */
        result = F430_9EAAF_RET_UNKNOWN_5;                            /* 131:0x9EC07 */
    else if (own_strength / enemy_strength > 2)                       /* 131:0x9EC0E..0x9EC17 */
        result = F430_9EAAF_RET_UNKNOWN_4;                            /* 131:0x9EC19 */
    else
        result = F430_9EAAF_RET_UNKNOWN_3;                            /* 131:0x9EC20 */
    return result;                                                    /* 131:0x9EC25 */
}

/* 0xBB9DF(bu_idx): a battle unit's strength score */
int16_t FUN_BB9DF(int16_t bu_idx)                                     /* 131:0xBB9DF */
{
    int16_t magic_ranged;                       /* [bp-2] */
    int16_t rt_arg;                             /* ax at 131:0xBBA2F */
    int16_t strength;                           /* di */

    if (_battle_units[bu_idx].ranged_type >= F430_RANGED_TYPE_UNKNOWN_100) {   /* 131:0xBB9F7 (signed jl) */
        magic_ranged = _battle_units[bu_idx].ranged;                   /* 131:0xBBA0B..0xBBA10 */
        rt_arg = _battle_units[bu_idx].ranged_type;                    /* 131:0xBBA20 */
    } else {
        magic_ranged = 0;                                             /* 131:0xBBA27 */
        rt_arg = F430_RAT_NONE;                                       /* 131:0xBBA2C */
    }
    strength = FUN_800CA(_battle_units[bu_idx].melee,                  /* 131:0xBBA78 */
                         magic_ranged,                                /* 131:0xBBA68 */
                         _battle_units[bu_idx].Cur_Figures,            /* 131:0xBBA62 */
                         _battle_units[bu_idx].attack_attributes
                       | _battle_units[bu_idx].melee_attack_attributes,          /* 131:0xBBA3D..0xBBA50 */
                         rt_arg);                                     /* 131:0xBBA2F; lcall 0xBBA7D; di=ax 0xBBA85 */
    strength += FUN_7FF43(_battle_units[bu_idx].hits * _battle_units[bu_idx].Cur_Figures
                          - _battle_units[bu_idx].front_figure_damage,           /* 131:0xBBAA7..0xBBAD8 */
                          _battle_units[bu_idx].defense);              /* 131:0xBBA94; lcall 0xBBADB; add 0xBBAE2 */
    if (Battle_Unit_Has_Ranged_Attack(bu_idx) != 0)                   /* 131:0xBBAE4..0xBBAED, lcall 0xBBAE5 */
        strength += FUN_7FFC2(_battle_units[bu_idx].ranged,            /* 131:0xBBB34 */
                              _battle_units[bu_idx].Cur_Figures,       /* 131:0xBBB21 */
                              _battle_units[bu_idx].attack_attributes
                            | _battle_units[bu_idx].ranged_attack_attributes);   /* 131:0xBBAFC..0xBBB0F; lcall 0xBBB3A; add 0xBBB42 */
    return strength;                                                  /* 131:0xBBB44 */
}

/* 0x7FF43(hp_total, defense): the hit-point term; switch table at 0x7FFBA (evidence) */
int16_t FUN_7FF43(int16_t hp_total, int16_t defense)                  /* 131:0x7FF43 */
{
    int16_t v = hp_total * 3;                                         /* 131:0x7FF4B..0x7FF53 */
    if (defense > 3)                                                  /* 131:0x7FF55 */
        v = v * (((defense - 2) * (defense - 2)) / 2);                /* 131:0x7FF5A..0x7FF71 */
    else switch (defense) {                                           /* 131:0x7FF75..0x7FF7E; negative: ja 0x7FF7A, no case */
    case 0: v = v / 2;      break;                                    /* 131:0x7FF83..0x7FF8A */
    case 1: v = v * 3 / 5;  break;                                    /* 131:0x7FF8E, 0x7FFA9..0x7FFAF */
    case 2: v = v * 7 / 10; break;                                    /* 131:0x7FF97..0x7FFAF */
    case 3: v = v * 4 / 5;  break;                                    /* 131:0x7FFA3..0x7FFAF */
    }
    return v;                                                         /* 131:0x7FFB1 */
}

/* 0x7FFC2(ranged, figures, attack_flags): the conventional-ranged term */
int16_t FUN_7FFC2(int16_t ranged, int16_t figures, int16_t attack_flags)   /* 131:0x7FFC2 */
{
    int16_t total = 0;                                                /* cx 131:0x7FFCD */
    if (ranged == 0)                                                  /* 131:0x7FFCF */
        return 0;                                                     /* 131:0x7FFD5 */
    if (ranged > 3)                                                   /* 131:0x7FFDA */
        total = (ranged - 2) * figures * 20;                          /* 131:0x7FFE0..0x7FFED */
    else {
        total = figures * 40;                                         /* 131:0x7FFF1..0x7FFF8 */
        if (ranged == 1)      total = total / 7;                      /* 131:0x7FFFD, 0x8000E..0x80016 */
        else if (ranged == 2) total = total / 3;                      /* 131:0x80002, 0x8001A */
        else if (ranged == 3) total = total * 2 / 3;                  /* 131:0x80007, 0x8001F..0x80023 */
    }
    if (attack_flags > 0) {                                           /* 131:0x80028 (signed jg) */
        if (attack_flags & F430_ATTR_UNKNOWN_0010)                    /* 131:0x8002F */
            total = total * 2;                                        /* 131:0x80035 */
        else if (attack_flags & F430_ATTR_UNKNOWN_0001)               /* 131:0x8003D */
            total = total * 5 / 4;                                    /* 131:0x80043..0x80050 */
        if (attack_flags & F430_ATTR_UNKNOWN_0004) total += figures * 60;     /* 131:0x80052, 0x80058 */
        if (attack_flags & F430_ATTR_UNKNOWN_0008) total += figures * 60;     /* 131:0x80061, 0x80067 */
        if (attack_flags & F430_ATTR_UNKNOWN_0020) total += figures * 60;     /* 131:0x80070, 0x80076 */
        if (attack_flags & F430_ATTR_UNKNOWN_0080) total += figures * 60;     /* 131:0x8007F, 0x80085 */
        if (attack_flags & F430_ATTR_UNKNOWN_0200) total += figures * 60;     /* 131:0x8008E, 0x80094 */
        if (attack_flags & F430_ATTR_UNKNOWN_0040) total = total * 5;         /* 131:0x8009D, 0x800A3 */
        if (attack_flags & F430_ATTR_UNKNOWN_4000) total = total * 5 / 4;     /* 131:0x800AC, 0x800B2 */
    }
    return total;                                                     /* 131:0x800C1 */
}

/* 0x800CA(melee, magic_ranged, figures, attack_flags, rt): the attack term;
 * switch tables at 0x8025D (melee) and 0x80255 (magic_ranged) (evidence) */
int16_t FUN_800CA(int16_t melee, int16_t magic_ranged, int16_t figures,
                  int16_t attack_flags, int16_t rt)                   /* 131:0x800CA */
{
    int16_t total;                              /* cx */
    int16_t rng;                                /* di */
    if (melee == 0)                                                   /* 131:0x800D2 */
        return 0;                                                     /* 131:0x800D8 */
    if (melee > 3)                                                    /* 131:0x800DD */
        total = (melee - 2) * figures * 20;                           /* 131:0x800E3..0x800F1 */
    else {
        total = figures * 40;                                         /* 131:0x800F5..0x800FD */
        switch (melee) {                                              /* 131:0x800FF..0x80109; negative: ja 0x80105, no case */
        case 0: total = 0;             break;                         /* 131:0x8010E, unreachable: melee == 0 returned */
        case 1: total = total / 7;     break;                         /* 131:0x80112, 0x80125..0x80128 */
        case 2: total = total / 3;     break;                         /* 131:0x80119 */
        case 3: total = total * 2 / 3; break;                         /* 131:0x8011E..0x80128 */
        }
    }
    rng = 0;                                                          /* 131:0x8012C */
    if (magic_ranged > 0) {                                           /* 131:0x8012E */
        if (magic_ranged > 3)                                         /* 131:0x80134 */
            rng = (magic_ranged - 2) * figures * 30;                  /* 131:0x8013A..0x80148 */
        else {
            rng = figures * 60;                                       /* 131:0x8014C..0x80154 */
            switch (magic_ranged) {                                   /* 131:0x80156..0x80160 */
            case 0: rng = 0;           break;                         /* 131:0x80165, unreachable */
            case 1: rng = rng / 7;     break;                         /* 131:0x80169, 0x8017C..0x8017F */
            case 2: rng = rng / 3;     break;                         /* 131:0x80170 */
            case 3: rng = rng * 2 / 3; break;                         /* 131:0x80175..0x8017F */
            }
        }
    }
    total += rng;                                                     /* 131:0x80183 */
    if (attack_flags > 0) {                                           /* 131:0x80185 (signed jg) */
        if (attack_flags & F430_ATTR_UNKNOWN_0010)                    /* 131:0x8018C */
            total = total * 2;                                        /* 131:0x80192 */
        else if (attack_flags & F430_ATTR_UNKNOWN_0001)               /* 131:0x8019A */
            total = total * 5 / 4;                                    /* 131:0x801A0..0x801AD */
        if (attack_flags & F430_ATTR_UNKNOWN_0004) total += figures * 60;     /* 131:0x801AF, 0x801B5 */
        if (attack_flags & F430_ATTR_UNKNOWN_0008) total += figures * 60;     /* 131:0x801BF, 0x801C5 */
        if (attack_flags & F430_ATTR_UNKNOWN_0020) total += figures * 60;     /* 131:0x801CF, 0x801D5 */
        if (attack_flags & F430_ATTR_UNKNOWN_0080) total += figures * 60;     /* 131:0x801DF, 0x801E5 */
        if (attack_flags & F430_ATTR_UNKNOWN_0200) total += figures * 60;     /* 131:0x801EF, 0x801F5 */
        if (attack_flags & F430_ATTR_UNKNOWN_0040) total = total * 5;         /* 131:0x801FF, 0x80205 */
        if (attack_flags & F430_ATTR_UNKNOWN_0002) total = total * 5 / 4;     /* 131:0x8020E, 0x80214 */
        if (attack_flags & F430_ATTR_UNKNOWN_4000) total = total * 5 / 4;     /* 131:0x80223, 0x80229 */
    }
    if (rt >= F430_RANGED_TYPE_UNKNOWN_103) {                         /* 131:0x80238 (signed jl) */
        total += 300;                                                 /* 131:0x8023E (0x12C) */
        if (rt == F430_RANGED_TYPE_UNKNOWN_104)                       /* 131:0x80242 */
            total += 900;                                             /* 131:0x80248 (0x384) */
    }
    return total;                                                     /* 131:0x8024C */
}

/* 0x9BB03(bu_idx): 1 when 0 < ranged_type < 100 */
int16_t Battle_Unit_Has_Ranged_Attack(int16_t bu_idx)                 /* 131:0x9BB03 */
{
    int16_t result = 0;                                               /* 131:0x9BB0A */
    if (_battle_units[bu_idx].ranged_type > F430_RANGED_TYPE_UNKNOWN_0         /* 131:0x9BB19 (signed) */
     && _battle_units[bu_idx].ranged_type < F430_RANGED_TYPE_UNKNOWN_100)      /* 131:0x9BB2D (signed) */
        result = 1;                                                   /* 131:0x9BB34 */
    return result;                                                    /* 131:0x9BB37 */
}

/* ===========================================================================
 * F423 subunit 2 -- MoM 1.31 the callees of the spell chooser 0xB9B60 (F423 section above):
 * the list builder 0xBC1C9 (overlay 139), its cost routines 0x9807C and 0x98189 (overlay 121
 * slots 2 and 3, far 03C8:002A/002F), the divisor 0x84EAD (overlay 112 slot 1, far 0380:0025),
 * the scorer 0xB9C1D (overlay 139) up to its switch and from its default target 0xBB816, and
 * the target picker 0x80330 (overlay 111 slot 0, far 0378:0020): its dispatch, its class
 * 0x0A/0x15 and 0x13 arms and its default arm. The chooser's third callee 0x9EAAF is the F430
 * section's. The scorer's cases [0xB9DCF,0xBB816) and 0x80330's other arms are not
 * reconstructed; each path into them goes to a named placeholder. Only MoM 1.31 was derived,
 * so each annotation carries only its 131 field. Borland C++ 1991, 16-bit: int is 16 bits,
 * long 32; (int16_t) casts mark 16-bit wrap points. No meaning is attached to a field or value
 * the derivations did not establish; "SPELLDAT" for far [0x912C] and the 0x4C8 player stride
 * are prior findings (F322, F324, F430; F398). Not standalone compilable C. Findings, open
 * questions and ledgers: F423.chooser.evidence.md.
 * ======================================================================== */
/* ---- DGROUP scalars (g_XXXX = DGROUP word at 0xXXXX; the _combat_ names are ReMoM's) ---- */
extern int16_t g_C926;                 /* entry count written by 0xBC1C9                  */
extern int16_t _combat_attacker_player, _combat_total_unit_count, num_players;
extern int16_t g_C47C, g_C47E, g_C480;
extern int16_t g_92AC, g_92AE, g_9294, g_9296;
extern int16_t g_9298, g_92A2;         /* only their addresses are taken here             */
extern uint8_t far *combat_enchantments;            /* far ptr: offset word 0x922E, segment word 0x9230;
                                          Borland far arithmetic wraps the 16-bit offset  */
extern uint8_t far *g_9232[];          /* far ptrs at 0x9232 + 4*p                         */
extern uint8_t far *g_9CC8;            /* far ptr; 4-byte records                          */

/* ---- DGROUP near access ---- */
#define F423B_DS_S8(a)            (*(int8_t  near *)(a))
#define F423B_DS_S16(a)           (*(int16_t near *)(a))

/* ---- player-stride DGROUP data, stride 0x4C8 ---- */
#define F423B_PLR_STRIDE          0x4C8
#define F423B_PLR(a, p)           ((a) + (p) * F423B_PLR_STRIDE)
#define F423B_PLR_W9F16(p)        F423B_DS_S16(F423B_PLR(0x9F16, p))
#define F423B_PLR_W9F24(p, g)     F423B_DS_S16(F423B_PLR(0x9F24, p) + (g) * 2)
#define F423B_PLR_B9F30(p)        F423B_DS_S8 (F423B_PLR(0x9F30, p))
#define F423B_PLR_B9F31(p)        F423B_DS_S8 (F423B_PLR(0x9F31, p))
#define F423B_PLR_B9F32(p)        F423B_DS_S8 (F423B_PLR(0x9F32, p))
#define F423B_PLR_B9F36(p)        F423B_DS_S8 (F423B_PLR(0x9F36, p))
#define F423B_PLR_B9F3C(p)        F423B_DS_S8 (F423B_PLR(0x9F3C, p))
#define F423B_PLR_B9F3D(p)        F423B_DS_S8 (F423B_PLR(0x9F3D, p))
#define F423B_PLR_B9F3F(p)        F423B_DS_S8 (F423B_PLR(0x9F3F, p))
#define F423B_PLR_WA126(p)        F423B_DS_S16(F423B_PLR(0xA126, p))
#define F423B_PLR_BA12E(p, k)     F423B_DS_S8 (F423B_PLR(0xA12E, p) + (k))
#define F423B_PLR_BA34D(p)        F423B_DS_S8 (F423B_PLR(0xA34D, p))
#define F423B_A12E_UNKNOWN_2      2

/* ---- SPELLDAT records via far [0x912C], stride 0x24 ---- */
#define F423B_SPL_STRIDE          0x24
#define F423B_SPL(s)              (((uint8_t far *)_SPELL_DATA) + (s) * F423B_SPL_STRIDE)
#define F423B_SPL_B15(s)          (*(int8_t  far *)(F423B_SPL(s) + 0x15))
#define F423B_SPL_B17(s)          (*(int8_t  far *)(F423B_SPL(s) + 0x17))
#define F423B_SPL_B18(s)          (*(uint8_t far *)(F423B_SPL(s) + 0x18))
#define F423B_SPL_W1A(s)          (*(int16_t far *)(F423B_SPL(s) + 0x1A))
#define F423B_SPL_W20(s)          (*(uint16_t far *)(F423B_SPL(s) + 0x20))
#define F423B_SPL15_UNKNOWN_00    0x00
#define F423B_SPL15_UNKNOWN_0B    0x0B
#define F423B_SPL15_MAX_INDEX     0x17       /* unsigned bound of 0x80330's table */
#define F423B_SPL17_UNKNOWN_0     0
#define F423B_SPL17_UNKNOWN_1     1
#define F423B_SPL17_UNKNOWN_2     2
#define F423B_SPL17_UNKNOWN_3     3
#define F423B_SPL17_UNKNOWN_5     5
#define F423B_SPL18_UNKNOWN_0     0
#define F423B_SPL18_UNKNOWN_1     1          /* excluded from every 0xBC1C9 list */
#define F423B_SPL18_UNKNOWN_2     2
#define F423B_SPL18_UNKNOWN_3     3
/* record ids, named from their SPELLDAT.LBX name bytes */
#define F423B_SPELLDAT_80_TRUE_LIGHT   0x80
#define F423B_SPELLDAT_96_HOLY_WORD    0x96
#define F423B_SPELLDAT_A9_DARKNESS     0xA9

/* ---- records at far [0x922A], stride 0x6E ---- */
#define F423B_R922A_STRIDE        0x6E
#define F423B_R922A(i)            (((uint8_t far *)_battle_units) + (i) * F423B_R922A_STRIDE)
#define F423B_R922A_B0B(i)        (*(int8_t   far *)(F423B_R922A(i) + 0x0B))
#define F423B_R922A_W18(i)        (*(uint16_t far *)(F423B_R922A(i) + 0x18))
#define F423B_R922A_W30(i)        (*(uint16_t far *)(F423B_R922A(i) + 0x30))
#define F423B_R922A_B34(i)        (*(uint8_t  far *)(F423B_R922A(i) + 0x34))
#define F423B_R922A_B35(i)        (*(int8_t   far *)(F423B_R922A(i) + 0x35))
#define F423B_R922A_B40(i)        (*(uint8_t  far *)(F423B_R922A(i) + 0x40))
#define F423B_R922A18_UNKNOWN_6000 0x6000
#define F423B_R922A0B_BIAS_UNKNOWN_10 0x10
#define F423B_R922A34_UNKNOWN_0   0

/* ---- other far tables ---- */
#define F423B_9EC2_SHIFT          5          /* record stride 0x20 */
#define F423B_9EC2_B05(u)         (*(uint8_t far *)(((uint8_t far *)_UNITS) + (uint16_t)((u) << F423B_9EC2_SHIFT) + 5))
#define F423B_9232_REC_STRIDE     0x0C
#define F423B_9232_B07            7
#define F423B_9232_SLOTS_UNKNOWN_4 4
#define F423B_9CC8_B(p, k)        (*(int8_t far *)(g_9CC8 + ((p) << 2) + (k)))

/* ---- 0xBC1C9 ---- */
#define F423B_BC1C9_WHO_SPLIT_13  0x13       /* who <= 0x13: index at [0x922A]; else player  */
#define F423B_BC1C9_WHO_PLR_BASE_14 0x14     /* p = who - 0x14; also the "who < 0x14" test   */
#define F423B_BC1C9_SLOT_WHO_EXCL_MAX_13 0x13 /* slot loop only for who < 0x13 (0xBC3BC)     */
#define F423B_BC1C9_A126_MUL_0A   10L
#define F423B_GROUP_SPAN          0x28
#define F423B_GROUP_COUNT         6
#define F423B_9807C_MODE_UNKNOWN_1 1

/* ---- 0x9807C / 0x98189 ---- */
#define F423B_9807C_MUL_3         3
#define F423B_9807C_MUL_5         5
#define F423B_9807C_DIV_64        100L
#define F423B_98189_W_BIAS_7      7
#define F423B_98189_W_MUL_0A      10
#define F423B_98189_ADD_0F        15
#define F423B_98189_ADD_32        50
#define F423B_98189_ADD_19        25

/* ---- 0x84EAD ---- */
#define F423B_84EAD_ARG_UNKNOWN_5 5
#define F423B_84EAD_RET_UNKNOWN_1 1
#define F423B_84EAD_RET_UNKNOWN_5 5
#define F423B_84EAD_D_MISMATCH_1E 0x1E
#define F423B_84EAD_WRAP_HALF_1E  0x1E
#define F423B_84EAD_WRAP_FULL_3C  0x3C
#define F423B_84EAD_D_OVERRIDE_2  2
#define F423B_84EAD_BASE_0A       0x0A
#define F423B_84EAD_STEP_05       5
#define F423B_84EAD_T1_05         0x05
#define F423B_84EAD_T2_0A         0x0A
#define F423B_84EAD_T3_0F         0x0F
#define F423B_84EAD_T4_14         0x14

/* ---- scorer 0xB9C1D ---- */
#define F423B_B9C1D_RET_UNKNOWN_M100  (-100)  /* raw 0xFF9C */
#define F423B_B9C1D_RET_UNKNOWN_M1    (-1)    /* raw 0xFFFF */
#define F423B_B9C1D_L10_UNKNOWN_1F4   0x1F4
#define F423B_B9C1D_SWITCH_MAX_INDEX  0xCC
#define F423B_B9C1D_RAND_RANGE        0x14
#define F423B_B9C1D_JT_WORD_DEFAULT_1CB6 0x1CB6 /* + 0xB9B60 = 0xBB816 */
/* jump table at cs:0x1CE5 = file 0xBB845, 205 raw words, index = s - 1 (03-data.md) */
static const uint16_t F423B_B9C1D_JT[0xCD] = {
 /*   0 */ 0x03D9,0x026F,0x02D1,0x1CB6,0x036D,0x1CB6,0x02B5,0x1CB6,0x1CB6,0x1CB6,0x04B2,0x1CB6,0x02CB,0x1CB6,0x1CB6,0x1CB6,
 /*  16 */ 0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x04EB,0x02CE,0x1CB6,0x0532,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x0548,0x0567,0x1CB6,
 /*  32 */ 0x1CB6,0x1CB6,0x049F,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x0572,0x05BE,0x1CB6,0x07CF,0x0767,0x08BE,0x06AD,0x07A0,
 /*  48 */ 0x1CB6,0x06AA,0x1CB6,0x198C,0x07CC,0x1CB6,0x1CB6,0x0851,0x1CB6,0x1CB6,0x1CB6,0x08BB,0x1CB6,0x0A37,0x1CB6,0x08B8,
 /*  64 */ 0x1CB6,0x08C1,0x095C,0x1CB6,0x095F,0x0959,0x1CB6,0x1CB6,0x09AF,0x08C4,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,
 /*  80 */ 0x0DB3,0x0B8C,0x0AD0,0x1CB6,0x1CB6,0x0CFD,0x0C37,0x0BAE,0x0CFA,0x0CDB,0x0B89,0x1CB6,0x1CB6,0x0AD3,0x1CB6,0x0BB1,
 /*  96 */ 0x1CB6,0x1CB6,0x0DB6,0x1CB6,0x0E37,0x0DC1,0x1CB6,0x0E50,0x0E34,0x1CB6,0x1CB6,0x0E68,0x0E53,0x1CB6,0x1CB6,0x0E3A,
 /* 112 */ 0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x0F94,0x0FDB,0x1CB6,0x0EDE,0x0FDE,0x0FF0,0x1CB6,0x0FF3,
 /* 128 */ 0x1CB6,0x1083,0x108E,0x1CB6,0x1CB6,0x125C,0x1CB6,0x1CB6,0x11BD,0x1CB6,0x1CB6,0x10C9,0x1317,0x1CB6,0x1118,0x135E,
 /* 144 */ 0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x112E,0x125F,0x131A,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,
 /* 160 */ 0x1CB6,0x139B,0x1CB6,0x13A6,0x13A9,0x1CB6,0x149F,0x1567,0x13BB,0x14B5,0x1CB6,0x154D,0x1CB6,0x144B,0x1CB6,0x1CB6,
 /* 176 */ 0x1CB6,0x1607,0x149C,0x1CB6,0x1686,0x1689,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1740,
 /* 192 */ 0x1CB6,0x1752,0x180B,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x1CB6,0x18A0,0x1CB6,0x198C,0x1BEE
};

/* ---- 0x80330 ---- */
#define F423B_80330_RET_UNKNOWN_M1    (-1)    /* raw 0xFFFF */
#define F423B_80330_RET_UNKNOWN_63    0x63
#define F423B_80330_JT_WORD_810EF     0x0DBF  /* + 0x80330 = 0x810EF (classes 0x0A, 0x15) */
#define F423B_80330_JT_WORD_8130D     0x0FDD  /* + 0x80330 = 0x8130D (class 0x13)        */
#define F423B_80330_JT_WORD_DEFAULT_81314 0x0FE4 /* + 0x80330 = 0x81314                  */
/* jump table at cs:0xFF3 = file 0x81323, 24 raw words, index = cls (03-data.md) */
static const uint16_t F423B_80330_JT[0x18] = {
 0x0F17,0x0485,0x0FE4,0x0FE4,0x0036,0x0E36,0x0FE4,0x0FE4,0x0FE4,0x0FE4,0x0DBF,0x0FE4,
 0x0289,0x07BD,0x0BEF,0x067B,0x0A0E,0x0FE4,0x0F08,0x0FDD,0x0FE4,0x0DBF,0x0036,0x0289
};

/* ---- external routines (not reconstructed) ---- */
int16_t far abs(int16_t v);                          /* |v|; |-32768| = -32768 (0x2CC8..0x2CD5)   */
long    far res_0x02FFE_lmul(long a, long b);        /* low 32 bits of a*b (far 0000:05FE)       */
long    far res_0x03034_ldiv(long a, long b);        /* signed a/b (far 0000:0634); b==0 faults
                                                        at 0x30D2                                 */
int16_t far Random(int16_t range);                   /* 1..range for range 20                     */
void    far FUN_6D3EE(void);
int16_t far FUN_81353(int16_t s);
int16_t far FUN_82FA1(int16_t p);
int16_t far FUN_98189(int16_t p, int16_t s);
int16_t far FUN_9807C(int16_t p, int16_t s, int16_t mode);
/* placeholders for unreconstructed code: each returns what the routine returns on that path */
int16_t far unreconstructed_B9C1D_cases_0xB9DCF_0xBB816(int16_t p, int16_t s, int16_t x,
            int16_t *score, uint16_t jt_word);       /* may add to *score and re-enter 0xBB816   */
int16_t far unreconstructed_80330_arm(int16_t s, int16_t p, int16_t *out1, int16_t *out2,
            int16_t *l02, int16_t *ret, uint16_t jt_word);

/* ================= 0xBC1C9 (overlay 139), whole ================= */
void far FUN_BC1C9(int16_t who, int16_t *list, int16_t n)
{
    int16_t p, g, i, c, k, limit, s;    /* bp-2, bp-4, bp-6, bp-8, bp-0xA, bp-0xC, si */

    g_C926 = 0;                                                        /* 131:0xBC1D4 */
    if (who > F423B_BC1C9_WHO_SPLIT_13) {                              /* 131:0xBC1DA 131:0xBC1DD */
        p = who - F423B_BC1C9_WHO_PLR_BASE_14;                         /* 131:0xBC1DF */
        limit = F423B_PLR_W9F16(p);                                    /* 131:0xBC1E7 */
        if ((int16_t)res_0x03034_ldiv(                                 /* 131:0xBC21D */
                res_0x02FFE_lmul(F423B_BC1C9_A126_MUL_0A,
                                 (long)F423B_PLR_WA126(p)),            /* 131:0xBC216 */
                (long)n)                                               /* 131:0xBC1F8 */
            < limit)                                                   /* 131:0xBC222 131:0xBC225 */
            limit = (int16_t)res_0x03034_ldiv(                         /* 131:0xBC24C 131:0xBC251 */
                res_0x02FFE_lmul(F423B_BC1C9_A126_MUL_0A,
                                 (long)F423B_PLR_WA126(p)),            /* 131:0xBC245 */
                (long)n);                                              /* 131:0xBC227 */
    } else {
        p = F423B_R922A_B35(who);                                      /* 131:0xBC256 131:0xBC263 */
        limit = F423B_R922A_B40(who);                                  /* 131:0xBC26B 131:0xBC278 */
    }

    if (who < F423B_BC1C9_WHO_PLR_BASE_14                              /* 131:0xBC281 131:0xBC284 */
        && (F423B_R922A_W18(who) & F423B_R922A18_UNKNOWN_6000)) {      /* 131:0xBC296 131:0xBC29C */
        for (i = 0; i < F423B_GROUP_SPAN; i++) {                       /* 131:0xBC29E 131:0xBC305 131:0xBC308 131:0xBC30C */
            s = (F423B_R922A_B0B(who) - F423B_R922A0B_BIAS_UNKNOWN_10)
                * F423B_GROUP_SPAN + i + 1;                            /* 131:0xBC2A5 131:0xBC2C3 */
            if (F423B_SPL_B18(s) == F423B_SPL18_UNKNOWN_1)             /* 131:0xBC2D2 131:0xBC2D7 */
                continue;
            c = F423B_SPL_W1A(s);                                      /* 131:0xBC2E6 131:0xBC2EA */
            if (c > limit)                                             /* 131:0xBC2F0 131:0xBC2F3 */
                continue;
            list[g_C926] = s;                                          /* 131:0xBC2F5 131:0xBC2FF */
            g_C926++;                                                  /* 131:0xBC301 */
        }
        return;                                                        /* 131:0xBC30E */
    }

    for (g = 0; g < F423B_GROUP_COUNT; g++)                            /* 131:0xBC311 131:0xBC3B0 131:0xBC3B3 131:0xBC3B7 */
        for (i = 0; i < F423B_GROUP_SPAN; i++) {                       /* 131:0xBC319 131:0xBC3A4 131:0xBC3A7 131:0xBC3AB */
            s = g * F423B_GROUP_SPAN + i + 1;                          /* 131:0xBC321 131:0xBC32D */
            if (F423B_PLR_BA12E(p, g * F423B_GROUP_SPAN + i)
                != F423B_A12E_UNKNOWN_2)                               /* 131:0xBC346 131:0xBC34B */
                continue;
            if (F423B_SPL_B18(s) == F423B_SPL18_UNKNOWN_1)             /* 131:0xBC35A 131:0xBC35F */
                continue;
            if (who > F423B_BC1C9_WHO_SPLIT_13)                        /* 131:0xBC361 131:0xBC364 */
                c = FUN_9807C(p, s, F423B_9807C_MODE_UNKNOWN_1);       /* 131:0xBC366 131:0xBC36E */
            else
                c = F423B_SPL_W1A(s);                                  /* 131:0xBC378 131:0xBC385 */
                                                                       /* c stored: 131:0xBC389 */
            if (c > limit)                                             /* 131:0xBC38F 131:0xBC392 */
                continue;
            list[g_C926] = s;                                          /* 131:0xBC394 131:0xBC39E */
            g_C926++;                                                  /* 131:0xBC3A0 */
        }

    if (who >= F423B_BC1C9_SLOT_WHO_EXCL_MAX_13)                       /* 131:0xBC3BC 131:0xBC3BF */
        return;                                                        /* 131:0xBC3C1 */

    for (k = 0; k < F423B_9232_SLOTS_UNKNOWN_4; k++) {                 /* 131:0xBC3C4 131:0xBC446 131:0xBC449 131:0xBC44D */
        s = *(int8_t far *)(g_9232[p]
              + F423B_9EC2_B05(F423B_R922A_W30(who)) * F423B_9232_REC_STRIDE
              + k + F423B_9232_B07);                                   /* 131:0xBC3CB 131:0xBC401 */
        if (s <= 0)                                                    /* 131:0xBC408 131:0xBC40A */
            continue;
        if (F423B_SPL_B18(s) == F423B_SPL18_UNKNOWN_1)                 /* 131:0xBC419 131:0xBC41E */
            continue;
        if (F423B_SPL_W1A(s) > limit)                                  /* 131:0xBC431 131:0xBC434 */
            continue;
        list[g_C926] = s;                                              /* 131:0xBC436 131:0xBC440 */
        g_C926++;                                                      /* 131:0xBC442 */
    }
}

/* ================= 0x9807C (overlay 121 slot 2, far 03C8:002A), whole ================= */
int16_t far FUN_9807C(int16_t p, int16_t s, int16_t mode)
{
    int16_t r, any, q, c;               /* bp-6, bp-4, bp-2, si */

    r = FUN_98189(p, s);                                               /* 131:0x98084 131:0x9808D 131:0x98092 */
    c = F423B_SPL_W1A(s);                                              /* 131:0x980A2 */
    if (F423B_SPL_B17(s) == F423B_SPL17_UNKNOWN_0                      /* 131:0x980B3 131:0x980B8 */
        || F423B_SPL_B17(s) == F423B_SPL17_UNKNOWN_3) {                /* 131:0x980C7 131:0x980CC */
        any = 0;                                                       /* 131:0x980CE */
        for (q = 0; q < num_players; q++)                                   /* 131:0x980D3 131:0x980F0 131:0x980F6 131:0x980FA */
            if (F423B_PLR_BA34D(q) > 0)                                /* 131:0x980E4 131:0x980E9 */
                any = 1;                                               /* 131:0x980EB */
        if (any == 1)                                                  /* 131:0x980FC 131:0x98100 */
            c = (int16_t)(c * F423B_9807C_MUL_3) / 2;  /* toward zero */ /* 131:0x98102 131:0x9810E */
    }
    if ((F423B_SPL_B18(s) == F423B_SPL18_UNKNOWN_0                     /* 131:0x9811D 131:0x98122 */
         || F423B_SPL_B18(s) == F423B_SPL18_UNKNOWN_2                  /* 131:0x98131 131:0x98136 */
         || F423B_SPL_B18(s) == F423B_SPL18_UNKNOWN_3)                 /* 131:0x98145 131:0x9814A */
        && mode == 0)                                                  /* 131:0x9814C 131:0x98150 */
        c = (int16_t)(c * F423B_9807C_MUL_5);                          /* 131:0x98152 131:0x98159 */
    c = (int16_t)(c - (int16_t)res_0x03034_ldiv(                       /* 131:0x98174 */
            res_0x02FFE_lmul((long)r, (long)c),                        /* 131:0x9816D */
            F423B_9807C_DIV_64));                                      /* 131:0x9815B 131:0x9817B */
    return c;                                                          /* 131:0x9817F */
}

/* ================= 0x98189 (overlay 121 slot 3, far 03C8:002F), whole ================= */
int16_t far FUN_98189(int16_t p, int16_t s)
{
    int16_t w, d, acc;                  /* bp-4, bp-2, cx */

    acc = 0;                                                           /* 131:0x98197 */
    if (F423B_SPL_B17(s) != F423B_SPL17_UNKNOWN_5)                     /* 131:0x981A6 131:0x981AB */
        w = F423B_PLR_W9F24(p, F423B_SPL_B17(s));                      /* 131:0x981AD 131:0x981CE */
    else
        w = 0;                                                         /* 131:0x981D7 */
    if (w > F423B_98189_W_BIAS_7) {                                    /* 131:0x981DC 131:0x981E0 */
        d = w - F423B_98189_W_BIAS_7;                                  /* 131:0x981E2 */
        acc = (int16_t)(acc + d * F423B_98189_W_MUL_0A);               /* 131:0x981EB 131:0x981F3 */
    }
    if (F423B_SPL_B17(s) == F423B_SPL17_UNKNOWN_0                      /* 131:0x98202 131:0x98207 */
        && F423B_PLR_B9F31(p) > 0)                                     /* 131:0x98212 131:0x98217 */
        acc = (int16_t)(acc + F423B_98189_ADD_0F);                     /* 131:0x98219 */
    if (F423B_SPL_B17(s) == F423B_SPL17_UNKNOWN_1                      /* 131:0x98229 131:0x9822E */
        && F423B_PLR_B9F32(p) > 0)                                     /* 131:0x98239 131:0x9823E */
        acc = (int16_t)(acc + F423B_98189_ADD_0F);                     /* 131:0x98240 */
    if (F423B_SPL_B17(s) == F423B_SPL17_UNKNOWN_2                      /* 131:0x98250 131:0x98255 */
        && F423B_PLR_B9F30(p) > 0)                                     /* 131:0x98260 131:0x98265 */
        acc = (int16_t)(acc + F423B_98189_ADD_0F);                     /* 131:0x98267 */
    if (F423B_PLR_B9F3F(p) > 0                                         /* 131:0x98273 131:0x98278 */
        && F423B_SPL_B15(s) == F423B_SPL15_UNKNOWN_0B)                 /* 131:0x98287 131:0x9828C */
        acc = (int16_t)(acc + F423B_98189_ADD_32);                     /* 131:0x9828E */
    if (F423B_PLR_B9F3D(p) > 0                                         /* 131:0x9829A 131:0x9829F */
        && F423B_SPL_B15(s) == F423B_SPL15_UNKNOWN_00)                 /* 131:0x982AE 131:0x982B3 */
        acc = (int16_t)(acc + F423B_98189_ADD_19);                     /* 131:0x982B5 */
    if (F423B_SPL_B17(s) == F423B_SPL17_UNKNOWN_5                      /* 131:0x982C5 131:0x982CA */
        && F423B_PLR_B9F3C(p) > 0)                                     /* 131:0x982D5 131:0x982DA */
        acc = (int16_t)(acc + F423B_98189_ADD_19);                     /* 131:0x982DC */
    return acc;                                                        /* 131:0x982DF */
}

/* ================= 0x84EAD (overlay 112 slot 1, far 0380:0025), whole ================= */
int16_t far FUN_84EAD(int16_t p)
{
    int16_t a1, a0, d;                  /* bp-2, si, di */

    if (p == F423B_84EAD_ARG_UNKNOWN_5)                                /* 131:0x84EB5 131:0x84EB9 */
        return F423B_84EAD_RET_UNKNOWN_1;                              /* 131:0x84EBB */
    if (F423B_9CC8_B(p, 2) != g_C47C)                                  /* 131:0x84ECE 131:0x84ED3 131:0x84ED7 */
        d = F423B_84EAD_D_MISMATCH_1E;                                 /* 131:0x84ED9 */
    else {
        a1 = abs(F423B_9CC8_B(p, 1) - g_C47E);                         /* 131:0x84EEB 131:0x84EF5 131:0x84EFB */
        a0 = abs(F423B_9CC8_B(p, 0) - g_C480);                         /* 131:0x84F0B 131:0x84F14 131:0x84F1A */
        if (a0 > F423B_84EAD_WRAP_HALF_1E)                             /* 131:0x84F1C 131:0x84F1F */
            a0 = F423B_84EAD_WRAP_FULL_3C - a0;                        /* 131:0x84F21 */
        if (a0 < a1)                                                   /* 131:0x84F28 131:0x84F2B */
            d = a1;                                                    /* 131:0x84F2D */
        else
            d = a0;                                                    /* 131:0x84F32 */
    }
    if (d == 0)                                                        /* 131:0x84F34 131:0x84F36 */
        return F423B_84EAD_RET_UNKNOWN_5;                              /* 131:0x84F38 */
    if (F423B_PLR_B9F36(p) > 0)                                        /* 131:0x84F49 131:0x84F4E */
        d = F423B_84EAD_D_OVERRIDE_2;                                  /* 131:0x84F50 */
    a0 = F423B_84EAD_BASE_0A;                                          /* 131:0x84F53 */
    if (d > F423B_84EAD_T1_05) a0 += F423B_84EAD_STEP_05;              /* 131:0x84F56 131:0x84F59 131:0x84F5B */
    if (d > F423B_84EAD_T2_0A) a0 += F423B_84EAD_STEP_05;              /* 131:0x84F5E 131:0x84F61 131:0x84F63 */
    if (d > F423B_84EAD_T3_0F) a0 += F423B_84EAD_STEP_05;              /* 131:0x84F66 131:0x84F69 131:0x84F6B */
    if (d > F423B_84EAD_T4_14) a0 += F423B_84EAD_STEP_05;              /* 131:0x84F6E 131:0x84F71 131:0x84F73 */
    return a0;                                                         /* 131:0x84F76 */
}

/* ===== 0xB9C1D (overlay 139) scorer — PARTIAL: [0xB9C1D,0xB9DCF) and [0xBB816,0xBB844).
 * Table words other than 0x1CB6 go to the unreconstructed cases [0xB9DCF,0xBB816) via the
 * placeholder; its return stands for the scorer's return on that path, including any of the
 * 46 "jmp 0xBB816" re-entries into the tail (addendum §3). ===== */
int16_t far FUN_B9C1D(int16_t p, int16_t s, int16_t x /* [bp+0xA]: not read in the extent */)
{
    int16_t t[5][6];                    /* bp-0x4C .. bp-0x12; t[j][c] at bp-0x4C+0xC*j+2*c */
    int16_t l10, r, n_35ne_34z, l0A, l08, l06, score, i; /* bp-0x10,-0xE,-0xC,-0xA,-8,-6,-2, si */

    FUN_6D3EE();                                                       /* 131:0xB9C25 */
    n_35ne_34z = 0;                                                    /* 131:0xB9C2A */
    for (i = 0; i < _combat_total_unit_count; i++)                     /* 131:0xB9C2F 131:0xB9C61 131:0xB9C62 131:0xB9C66 */
        if (F423B_R922A_B35(i) != p                                    /* 131:0xB9C45 131:0xB9C48 */
            && F423B_R922A_B34(i) == F423B_R922A34_UNKNOWN_0)          /* 131:0xB9C57 131:0xB9C5C */
            n_35ne_34z++;                                              /* 131:0xB9C5E */
    if (n_35ne_34z == 0)                                               /* 131:0xB9C68 131:0xB9C6C */
        return F423B_B9C1D_RET_UNKNOWN_M100;                           /* 131:0xB9C6E */

    /* local table: raw values; nothing in the extent reads it */
    t[4][0] = 500;   /* 131:0xB9C74 */  t[3][0] = -900; /* 131:0xB9C79 */
    t[2][0] = -900;  /* 131:0xB9C7E */  t[1][0] = -900; /* 131:0xB9C83 */
    t[0][0] = 0;     /* 131:0xB9C88 */  t[4][1] = 0;    /* 131:0xB9C8D */
    t[3][1] = 30;    /* 131:0xB9C92 */  t[2][1] = 10;   /* 131:0xB9C97 */
    t[1][1] = 30;    /* 131:0xB9C9C */  t[0][1] = 10;   /* 131:0xB9CA1 */
    t[4][2] = 10;    /* 131:0xB9CA6 */  t[3][2] = 20;   /* 131:0xB9CAB */
    t[2][2] = 20;    /* 131:0xB9CB0 */  t[1][2] = 35;   /* 131:0xB9CB5 */
    t[0][2] = 20;    /* 131:0xB9CBA */  t[4][3] = 20;   /* 131:0xB9CBF */
    t[3][3] = 15;    /* 131:0xB9CC4 */  t[2][3] = 20;   /* 131:0xB9CC9 */
    t[1][3] = 15;    /* 131:0xB9CCE */  t[0][3] = 25;   /* 131:0xB9CD3 */
    t[4][4] = 30;    /* 131:0xB9CD8 */  t[3][4] = 10;   /* 131:0xB9CDD */
    t[2][4] = 20;    /* 131:0xB9CE2 */  t[1][4] = 0;    /* 131:0xB9CE7 */
    t[0][4] = 10;    /* 131:0xB9CEC */  t[4][5] = 40;   /* 131:0xB9CF1 */
    t[3][5] = 0;     /* 131:0xB9CF6 */  t[2][5] = 10;   /* 131:0xB9CFB */
    t[1][5] = 0;     /* 131:0xB9D00 */  t[0][5] = -10;  /* 131:0xB9D05 */

    if (p == _combat_attacker_player) {                                /* 131:0xB9D0A 131:0xB9D11 */
        l08 = g_92AC;                                                  /* 131:0xB9D13 */
        l06 = (int16_t)&g_9298;                                        /* 131:0xB9D19 */
        l0A = g_9294;                                                  /* 131:0xB9D1E */
        if ((int8_t)combat_enchantments[0x09] > 0                                   /* 131:0xB9D28 131:0xB9D2D */
            || (int8_t)combat_enchantments[0x1B] > 0                                /* 131:0xB9D33 131:0xB9D38 */
            || (int8_t)combat_enchantments[0x13] > 0)                               /* 131:0xB9D3E 131:0xB9D43 */
            l10 = F423B_B9C1D_L10_UNKNOWN_1F4;                         /* 131:0xB9D45 */
        else
            l10 = 0;                                                   /* 131:0xB9D4C */
    } else {
        l08 = g_92AE;                                                  /* 131:0xB9D53 */
        l06 = (int16_t)&g_92A2;                                        /* 131:0xB9D59 */
        l0A = g_9296;                                                  /* 131:0xB9D5E */
        if ((int8_t)combat_enchantments[0x08] > 0                                   /* 131:0xB9D68 131:0xB9D6D */
            || (int8_t)combat_enchantments[0x1A] > 0                                /* 131:0xB9D73 131:0xB9D78 */
            || (int8_t)combat_enchantments[0x12] > 0)                               /* 131:0xB9D7E 131:0xB9D83 */
            l10 = F423B_B9C1D_L10_UNKNOWN_1F4;                         /* 131:0xB9D85 */
        else
            l10 = 0;                                                   /* 131:0xB9D8C */
    }

    r = FUN_80330(s, p, &score, &score);                               /* 131:0xB9D91 131:0xB9D9F 131:0xB9DA7 */
    if (r < 0)                                                         /* 131:0xB9DAA 131:0xB9DAE */
        return F423B_B9C1D_RET_UNKNOWN_M1;                             /* 131:0xB9DB0 */
    score = 0;                                                         /* 131:0xB9DB6 */
    if ((uint16_t)(s - 1) > F423B_B9C1D_SWITCH_MAX_INDEX)              /* 131:0xB9DBB 131:0xB9DBF 131:0xB9DC3 */
        goto tail;                                                     /* 131:0xB9DC5 */
    /* indirect jmp cs:[2*(s-1) + 0x1CE5]; only word 0x1CB6 lands on 0xBB816 */
    if (F423B_B9C1D_JT[s - 1] != F423B_B9C1D_JT_WORD_DEFAULT_1CB6)     /* 131:0xB9DC8 131:0xB9DCA */
        return unreconstructed_B9C1D_cases_0xB9DCF_0xBB816(
                   p, s, x, &score, F423B_B9C1D_JT[s - 1]);            /* 131:0xB9DCA */
tail:                                  /* default target and common tail */
    score = (int16_t)(score + FUN_98189(p, s) / 2);       /* toward zero */ /* 131:0xBB816 131:0xBB81C 131:0xBB828 */
    score = (int16_t)(score + Random(F423B_B9C1D_RAND_RANGE));         /* 131:0xBB82B 131:0xBB82F 131:0xBB835 */
    return score;                                                      /* 131:0xBB838 */
}

/* ===== 0x80330 (overlay 111 slot 0, far 0378:0020) — PARTIAL: entry, dispatch, arms 0x0A/0x15
 * (0x810EF), 0x13 (0x8130D) and default (0x81314). Every other table word (arms 0x81247,
 * 0x807B5, 0x80366, 0x81166, 0x805B9, 0x80AED, 0x80F1F, 0x809AB, 0x80D3E, 0x81238) goes to
 * the placeholder. ===== */
int16_t far FUN_80330(int16_t s, int16_t p, int16_t *out1, int16_t *out2)
{
    int16_t l02, ret, side, cls;        /* bp-2, bp-6, bp-8, bx */

    l02 = -1;                                                          /* 131:0x80338 */
    ret = F423B_80330_RET_UNKNOWN_M1;                                  /* 131:0x8033D */
    cls = (int16_t)F423B_SPL_B15(s);   /* cbw */                       /* 131:0x80342 131:0x80350 131:0x80354 */
    if ((uint16_t)cls > F423B_SPL15_MAX_INDEX)                         /* 131:0x80357 131:0x8035A */
        goto default_arm;                                              /* 131:0x8035C */
    switch (F423B_80330_JT[cls]) {     /* jmp cs:[2*cls + 0xFF3] */    /* 131:0x8035F 131:0x80361 */
    case F423B_80330_JT_WORD_810EF:
        if (p == _combat_attacker_player)                              /* 131:0x810EF 131:0x810F2 131:0x810F6 */
            side = 0;                                                  /* 131:0x810F8 */
        else
            side = 1;                                                  /* 131:0x810FF */
        if ((int8_t)combat_enchantments[(uint16_t)(F423B_SPL_W20(s) + side)] > 0)   /* 131:0x81104 131:0x81121 131:0x81125 */
            return F423B_80330_RET_UNKNOWN_M1;                         /* 131:0x81127 */
        if (s == F423B_SPELLDAT_80_TRUE_LIGHT                          /* 131:0x8112D 131:0x81132 */
            || s == F423B_SPELLDAT_A9_DARKNESS)                        /* 131:0x81134 131:0x81139 */
            ret = FUN_81353(s);                                        /* 131:0x8113B 131:0x81140 131:0x81144 */
        else if (s == F423B_SPELLDAT_96_HOLY_WORD)                     /* 131:0x81149 131:0x8114E */
            ret = FUN_82FA1(p);                                        /* 131:0x81150 131:0x81155 131:0x81159 */
        else
            ret = F423B_80330_RET_UNKNOWN_63;                          /* 131:0x8115E */
        break;                                                         /* 131:0x81163 */
    case F423B_80330_JT_WORD_8130D:
        ret = F423B_80330_RET_UNKNOWN_63;                              /* 131:0x8130D */
        break;                                                         /* 131:0x81312 */
    case F423B_80330_JT_WORD_DEFAULT_81314:
        goto default_arm;
    default:                           /* unreconstructed arms */
        return unreconstructed_80330_arm(s, p, out1, out2, &l02, &ret,
                                         F423B_80330_JT[cls]);         /* 131:0x80361 */
    }
    goto exit;
default_arm:
    ;                                  /* ret stays -1 */              /* 131:0x81314 */
exit:
    return ret;                                                        /* 131:0x81316 */
}

/* ===========================================================================
 * F511 -- MoM 1.31 0x89AED (overlay 114, far 0390:0039) and its target chooser 0x89ED6
 * (overlay 114, far 0390:003E), the first calls of the units' turn 0x8972C on a unit, and
 * the candidate test 0x6D74C (overlay 91, far 02D8:0043). 0x89AED is near-called at
 * 131:0x899CD and 0x89AC1 (0x8972C) and at six sites inside 0x889E4; 0x89ED6 only from
 * 0x89AED. 0x89ED6 stands whole in section F507, after the target score 0x9B590 it calls,
 * and uses the F511_ symbols below with F507's; 0x89AED uses F507's mode-word names, and
 * 0x6D74C this file's UE_, UA_ and ST_ names. Only MoM 1.31 was derived, so each
 * annotation carries only its 131 field. _battle_units[] is far [0x922A] (stride 0x6E),
 * _UNITS[] far [0x9EC2] (stride 0x20); g_XXXX is the DGROUP word at 0xXXXX, except
 * that 0xC584..0xC588 and 0xC41E/0xC420 keep sections F399's and R6.5a's names. Field names are
 * F398's and are names only: no action code, bit, score or return value an F511_ symbol
 * names has an established meaning. All arithmetic is signed 16-bit with wrap; divisions are
 * truncating signed idiv. Not standalone compilable C. Findings, card B's +0x43 on the
 * modelled path, open questions and ledgers, 0x89ED6's included:
 * F511.units-turn-target.evidence.md.
 * ======================================================================== */
extern int16_t _combat_defender_player, _combat_attacker_player, _combat_total_unit_count, g_C8B4,
               _defender_sees_illusions, _attacker_sees_illusions;
#define F511_FAR_BYTE(p, off)   (*(unsigned char far *)((char far *)(p) + (off)))
#define F511_DS_WORD(a)         (*(int16_t near *)(a))
#define F511_TARGET_UNSET              (-1)      /* raw 0xFFFF, initial value of t/pick */
#define F511_TARGET_UNKNOWN_63         0x63
#define F511_MODE_UNKNOWN_1            1
#define F511_DONE_NO                   0
#define F511_DONE_YES                  1
#define F511_9EFE3_RESULT_0            0
#define F511_9EFE3_RESULT_1            1
#define F511_6D74C_RESULT_0            0
#define F511_6D74C_RESULT_1            1
#define F511_ACTION_UNKNOWN_0          0x0000
#define F511_ACTION_UNKNOWN_14D        0x014D
#define F511_ACTION_UNKNOWN_64         0x64
#define F511_ACTION_UNKNOWN_65         0x65
#define F511_ACTION_UNKNOWN_66         0x66
#define F511_ACTION_UNKNOWN_68         0x68
#define F511_ACTION_UNKNOWN_69         0x69
#define F511_ACTION_UNKNOWN_6A         0x6A
#define F511_ACTION_UNKNOWN_6B         0x6B
#define F511_ACTION_UNKNOWN_6C         0x6C
#define F511_ACTION_UNKNOWN_6D         0x6D
#define F511_ACTION_UNKNOWN_6E         0x6E
#define F511_SPELLDAT_05_WEB           0x05
#define F511_SPELLDAT_68_DOOM_BOLT     0x68
#define F511_SPELLDAT_7D_HEALING       0x7D
#define F511_UNIT_SLOTS                0x24      /* 36 */
#define F511_SIDE_COUNT_LIMIT          9
#define F511_SCORE_UNKNOWN_1E          0x1E
#define F511_SCORE_BASE_10             0x10
#define F511_DEFARG_1F                 0x1F
#define F511_DEFARG_21                 0x21
#define F511_DEFARG_0                  0
#define F511_DEFARG_2                  2
#define F511_RANGED_TYPE_DECADE_DIV    10
#define F511_RANGED_TYPE_DECADE_2      2
#define F511_MANA_UNKNOWN_2            2
#define F511_RANGED_OFFSET_5           5         /* raw add 0xFFFB */
#define F511_RANDOM_RANGE_15           0x0F
#define F511_DIST_UNKNOWN_1            1
#define F511_DIST_UNKNOWN_2            2
#define F511_PLAYER_STRIDE             0x4C8
#define F511_PLAYER_HERO_WORD          0x9F50    /* raw disp -0x60B0; F398 Heroes[slot].Items[0] */
#define F511_HERO_SLOT_STRIDE          0x1C
#define F511_ITEM_STRIDE               0x32      /* far [0x9136] */
#define F511_ITEM_OFF_UNKNOWN_2B       0x2B
#define F511_BU_STRIDE                 0x6E

/* ---------------------------------------------------------------- 0x89AED */
int16_t FUN_89AED(int16_t i, int16_t mode)
{
    int16_t t, a, r, l_8, j;

    if (_battle_units[i].status != BUS_ACTIVE)                       /* 131:0x89B05 */
        return F511_TARGET_UNSET;                                    /* 131:0x89B0C */
    if (mode == F511_MODE_UNKNOWN_1)                                 /* 131:0x89B12 */
        a = F511_ACTION_UNKNOWN_14D;                                 /* 131:0x89B18 */
    else
        a = F511_ACTION_UNKNOWN_0;                                   /* 131:0x89B1F */
    l_8 = _battle_units[i].controller_idx;            /* never read */          /* 131:0x89B36 */
    t = F511_TARGET_UNSET;                                           /* 131:0x89B39 */
    r = Battle_Unit_Has_Ranged_Attack(i);                          /* 131:0x89B3F 131:0x89B45 */
    t = FUN_89ED6(i, &a, r);                                         /* 131:0x89B52 131:0x89B58 */

    if (t > F511_TARGET_UNSET && r == F507_MODE_RANGED               /* 131:0x89B5B 131:0x89B61 */
        && _battle_units[i].ranged_type / F511_RANGED_TYPE_DECADE_DIV == F511_RANGED_TYPE_DECADE_2 /* 131:0x89B7F */
        && (_battle_units[t].Attribs_1 & USA_IMMUNITY_MISSILES)           /* 131:0x89B92 */
        && _battle_units[i].melee * 3 >= _battle_units[i].ranged * 2)                      /* 131:0x89BC6 */
        t = F511_TARGET_UNSET;                                       /* 131:0x89BCA */

    if (r == F507_MODE_RANGED && t == F511_TARGET_UNSET              /* 131:0x89BCF 131:0x89BD5 */
        && (a == F511_ACTION_UNKNOWN_0 || a == F511_ACTION_UNKNOWN_14D   /* 131:0x89BDB 131:0x89BE1 */
            || a == F511_ACTION_UNKNOWN_65 || a == F511_ACTION_UNKNOWN_66)) { /* 131:0x89BE8 131:0x89BEE */
        r = F507_MODE_MELEE;                                         /* 131:0x89BF4 */
        t = FUN_89ED6(i, &a, r);                                     /* 131:0x89C03 131:0x89C09 */
        if (a == F511_ACTION_UNKNOWN_65 || a == F511_ACTION_UNKNOWN_66) /* 131:0x89C0C 131:0x89C12 */
            a = F511_ACTION_UNKNOWN_64;                              /* 131:0x89C18 */
    }

    if (a == F511_ACTION_UNKNOWN_0 || a == F511_ACTION_UNKNOWN_14D) {    /* 131:0x89C1D 131:0x89C23 */
        if (r == F507_MODE_RANGED)                                   /* 131:0x89C2A */
            _battle_units[i].action = F511_ACTION_UNKNOWN_65;                   /* 131:0x89C3D */
        else
            _battle_units[i].action = F511_ACTION_UNKNOWN_64;                   /* 131:0x89C52 */
    } else
        _battle_units[i].action = a;                                            /* 131:0x89C6A */

    if ((_battle_units[i].action == F511_ACTION_UNKNOWN_65                      /* 131:0x89C7B */
         || _battle_units[i].action == F511_ACTION_UNKNOWN_64)                  /* 131:0x89C8F */
        && (_battle_units[i].controller_idx == _combat_defender_player || g_C8B4 == 0)) { /* 131:0x89CAB 131:0x89CB1 */
        if (t > F511_TARGET_UNSET && t < F511_UNIT_SLOTS) {          /* 131:0x89CBB 131:0x89CC4 */
            for (j = 0; j < _combat_total_unit_count; j++) {         /* 131:0x89CCD 131:0x89D9A 131:0x89D99 */
                if (_battle_units[j].status != BUS_ACTIVE) continue; /* 131:0x89CDF */
                if (_battle_units[j].controller_idx == _battle_units[i].controller_idx) continue; /* 131:0x89D09 */
                if (_UNITS[_battle_units[t].unit_idx].type != _UNITS[_battle_units[j].unit_idx].type) continue; /* 131:0x89D4F */
                if (_battle_units[t].defense != _battle_units[j].defense) continue;        /* 131:0x89D76 */
                if (Range_To_Battle_Unit(i, j) < Range_To_Battle_Unit(i, t)) /* 131:0x89D7E 131:0x89D8A 131:0x89D92 */
                    t = j;                                           /* 131:0x89D96 */
            }
        }
        if (r == F507_MODE_MELEE) {                                  /* 131:0x89DA3 */
            for (j = 0; j < i; j++) {                                /* 131:0x89DAC 131:0x89EB5 131:0x89EB4 */
                if (_battle_units[j].status != BUS_ACTIVE) continue; /* 131:0x89DBE */
                if (_battle_units[j].controller_idx != _battle_units[i].controller_idx) continue; /* 131:0x89DE8 */
                if (_UNITS[_battle_units[(int8_t)_battle_units[j].target_battle_unit_idx].unit_idx].type
                    != _UNITS[_battle_units[t].unit_idx].type) continue;         /* 131:0x89DFE 131:0x89E3E */
                if (_battle_units[(int8_t)_battle_units[j].target_battle_unit_idx].status != BUS_ACTIVE) continue; /* 131:0x89E61 */
                if (_battle_units[(int8_t)_battle_units[j].target_battle_unit_idx].defense
                    != _battle_units[t].defense) continue;                      /* 131:0x89E99 */
                t = (int8_t)_battle_units[j].target_battle_unit_idx;            /* 131:0x89EAC 131:0x89EB1 */
            }
        }
    }
    _battle_units[i].target_battle_unit_idx = (uint8_t)t;                       /* 131:0x89EC9 131:0x89ECC */
    /* AX left as (low16(i*0x6E) & 0xFF00) | low byte of t; neither 0x8972C caller reads it */
    return (int16_t)(((uint16_t)(i * F511_BU_STRIDE) & 0xFF00) | (uint8_t)t); /* 131:0x89EBC */
}

/* ---------------------------------------------------------------- 0x89ED6: section F507, after
 * 0x9B590, which it calls. */

/* ---------------------------------------------------------------- 0x6D74C */
int16_t FUN_6D74C(int16_t u)
{
    int16_t ctrl, res, k, d;
    uint32_t ench;

    ctrl = _battle_units[u].controller_idx;                                     /* 131:0x6D762 131:0x6D767 */
#if BUILD == CP160
    /* the record pointer is not reloaded (nops 160:0x6D76A..0x6D773); the item word ORs into
     * the low word only */
    ench = (_battle_units[u].enchantments                                       /* 131:—  160:0x6D774..0x6D778 */
            | (uint16_t)_battle_units[u].item_enchantments)                     /* or dx,[bx+0x2C]: 131:—  160:0x6D77C */
         | _UNITS[_battle_units[u].unit_idx].enchantments;                      /* 131:—  160:0x6D79F 160:0x6D7AB */
#else
    ench = _battle_units[u].enchantments | _UNITS[_battle_units[u].unit_idx].enchantments;  /* 131:0x6D79F 131:0x6D7AB */
#endif
    res = F511_6D74C_RESULT_1;                                       /* 131:0x6D7AE */
    if ((ench & UE_INVISIBILITY) == 0                                /* 131:0x6D7B7 */
        && !(_battle_units[u].Abilities & UA_INVISIBILITY))                     /* 131:0x6D7D0 */
        return res;                                                  /* 131:0x6D851 */
    res = F511_6D74C_RESULT_0;                                       /* 131:0x6D7D8 */
    if (ctrl == _combat_defender_player && _attacker_sees_illusions == ST_TRUE) /* 131:0x6D7DD 131:0x6D7E3 */
        res = F511_6D74C_RESULT_1;                                   /* 131:0x6D7EA */
    if (ctrl == _combat_attacker_player && _defender_sees_illusions == ST_TRUE) /* 131:0x6D7F0 131:0x6D7F6 */
        res = F511_6D74C_RESULT_1;                                   /* 131:0x6D7FD */
    if (res == F511_6D74C_RESULT_0) {                                /* 131:0x6D800 */
        for (k = 0; k < _combat_total_unit_count; k++) {             /* 131:0x6D804 131:0x6D84B 131:0x6D84A */
            if (_battle_units[k].status != BUS_ACTIVE) continue;     /* 131:0x6D815 */
            if (_battle_units[k].controller_idx == ctrl) continue;              /* 131:0x6D82E */
            d = Range_To_Battle_Unit(u, k);                             /* 131:0x6D837 131:0x6D83E */
            if (d < F511_DIST_UNKNOWN_2)                             /* 131:0x6D841 */
                res = F511_6D74C_RESULT_1;                           /* 131:0x6D847 */
        }
    }
    return res;                                                      /* 131:0x6D851 */
}

/* ===========================================================================
 * F507 -- MoM 1.31 0x9B590 (overlay 122 slot 12, far 03D0:005C), a target score, and its only
 * direct caller 0x89ED6 (overlay 114 slot 6, far 0390:003E), a target chooser, whole: F507
 * derived its entry [0x89ED6,0x89EFD) and candidate loop [0x8A26B,0x8A6F6), F511 the whole
 * routine. Only MoM 1.31 was derived, so each annotation carries only its 131 field. Notation
 * as in section F399: _battle_units[] is the battle-unit array (far [0x922A], stride 0x6E), _UNITS the
 * unit array (far [0x9EC2], stride 0x20), battlefield the far pointer [0x9274], and
 * _combat_defender_player / _combat_total_unit_count the words at 0xC584 / 0xC588; field names
 * are F398's; routines are named by overlay and file offset. The shared RAT_, MV_, UA_, USA_,
 * UE_, BUE_BLACK_SLEEP, HERO_SLOT_NONE and SPELL_FIREBALL symbols are this file's (top of
 * file), and the F511_ symbols section F511's. Not standalone compilable C. Findings, open
 * questions and ledgers: F507.target-score.evidence.md for 0x9B590, and
 * F511.units-turn-target.evidence.md for 0x89ED6.
 * ======================================================================== */

/* The mode word both routines receive. Its only direct producer is 0x89AED: 0x9BB03(unit)
 * at 0x89B3F..0x89B48, or 0 at 0x89BF4. 0x9BB03 returns 1 exactly when the signed byte
 * ranged_type is > 0 (0x9BB19, jle) and < 0x64 (0x9BB2D, jge). */
#define F507_MODE_MELEE                 0
#define F507_MODE_RANGED                1
#define F507_RAT_CLASS_DIVISOR          10       /* signed idiv, 0x9B6F5..0x9B6F9 */
#define F507_RAT_CLASS_MAGIC            3        /* 0x9B6FB */
#define F507_UA_UNKNOWN_0400            0x0400   /* Abilities, 0x9B861 */
#define F507_UA_UNKNOWN_0800            0x0800   /* Abilities, 0x9B907 (this file names 0x0800
                                                    only inside a CoM 1 block) */
#define F507_BUE_UNKNOWN_0002           0x0002   /* Combat_Effects, 0x9B819 (likewise) */

#define F507_SCORE_INITIAL              (-100)   /* raw 0xFF9C, 0x9B59E and 0x89EE1 */
#define F507_SCORE_UNKNOWN_M200         (-200)   /* raw 0xFF38, 0x9B5DF */
#define F507_SCORE_UNKNOWN_M20          (-20)    /* raw 0xFFEC, 0x9B995, 0x9B9F0, 0x9BA8E */
#define F507_RANGE_DIVISOR              3        /* idiv 3, 0x9B708 */
#define F507_LONG_RANGE_PENALTY         1        /* 0x9B72C */
#define F507_BU_IDX_UNKNOWN_40          40       /* raw 0x28, 0x9B837, 0x9B875 */
#define F507_TIE_BAND                   3        /* add ax,0xFFFD, 0x8A52F and 0x8A53D */

#define F507_CGX_UNKNOWN_8              8        /* 0x9B97A, 0x8A3A1, 0x8A4E2 */
#define F507_CGY_UNKNOWN_12             12       /* raw 0x0C */
#define F507_CGX_UNKNOWN_6              6        /* 0x9B9AD */
#define F507_CGX_UNKNOWN_7              7        /* 0x9B9C1 */
#define F507_CGY_UNKNOWN_11             11       /* raw 0x0B, 0x9B9D5 */

#define F507_BF_UNKNOWN_14F2            0x14F2   /* battlefield word, 0x9B829 */
#define F507_BF14F2_UNKNOWN_9           9
#define F507_BF_BYTE_1595               0x1595   /* battlefield signed byte, 0x8A352 */

extern int16_t g_C8AE;                 /* compared with 1, 0x8A3ED; 0x8972C stores 0 at 0x89957
                                          and 1 at 0x89A2C */
extern int16_t g_C8B4;                 /* bits G_C8B4_* (top of file) */
#define F507_C972_NONE                  (-1)
#define F507_C8AE_UNKNOWN_1             1

#define F507_BF_W(off)   (*(int16_t far *)((char far *)battlefield + (off)))
#define F507_BF_SB(off)  (*(int8_t  far *)((char far *)battlefield + (off)))

int16_t Battle_Unit_Attack_Immunities(int16_t bu, int16_t mode);  /* 0x99150 */
int16_t Battle_Unit_Attack_Magic_Realm(int16_t rt_key, int16_t bu); /* 0x9A79E */
int16_t Battle_Unit_Defense_Special(int16_t def, int16_t rt, int16_t imm,
                       int16_t flags, int16_t realm);    /* 0x9A587 */
int16_t Range_To_Battle_Unit(int16_t a, int16_t b);      /* 0x9B50C */
int16_t Battle_Unit_Has_Ranged_Attack(int16_t bu);       /* 0x9BB03 */
int16_t Battle_Unit_In_City_Wall_Box(int16_t bu);        /* 03E0:0052, 0x9EFE3 */
int16_t Combat_Grid_Cell_Has_City_Wall(int16_t cgx, int16_t cgy); /* 03E0:0057, 0x9F046 */
void    Apply_Battle_Unit_Damage_From_Spell(int16_t spell, int16_t bu, int16_t *dmg /* near, 3 words */,
                       int16_t strength);                /* 0388:0039,
                                                            0x87036 */

/* ---- 0x9B590(attacker, defender, mode): a score for attacking defender ---- */
int16_t __far Target_Unit_Value(int16_t attacker_idx, /* [bp+6] -> si, 0x9B598 */
                             int16_t defender_idx,   /* [bp+8] -> di, 0x9B59B */
                             int16_t mode)           /* [bp+0xA] */
{
    int16_t attack_strength;        /* [bp-0x02] */
    int16_t defense;                /* [bp-0x04] */
    int16_t score;                  /* [bp-0x06] */
    int16_t defender_best_attack;   /* [bp-0x08] */
    int16_t distance_penalty;       /* [bp-0x0A] */
    int16_t attack_ranged_type;     /* [bp-0x0C] */
    int16_t attack_magic_realm;     /* [bp-0x0E] */
    int16_t melee_flags_unread;     /* [bp-0x10]: written at 0x9B76F, never read */
    int16_t attack_flags;           /* [bp-0x12] */
    int16_t attack_immunities;      /* [bp-0x14] */
    int16_t to_hit;                 /* [bp-0x16]: written, never read */
    int16_t fire_damage[NUM_DAMAGE_TYPES]; /* [bp-0x1C] */

    score = F507_SCORE_INITIAL;                                         /* 131:0x9B59E */
    if ((_battle_units[defender_idx].Move_Flags & MV_FLYING)                       /* 131:0x9B5A3..0x9B5B5 */
     && !(_battle_units[attacker_idx].Move_Flags & MV_FLYING)                      /* 131:0x9B5B7..0x9B5C9 */
     && (int8_t)_battle_units[attacker_idx].ranged_type == RAT_NONE)               /* 131:0x9B5CB..0x9B5DD */
        return F507_SCORE_UNKNOWN_M200;                                 /* 131:0x9B5DF, JMP 0x9BAFD at 0x9B5E2 */

    defender_best_attack =
        ((int8_t)_battle_units[defender_idx].ranged > (int8_t)_battle_units[defender_idx].melee) /* 131:0x9B5E5..0x9B608 (signed jle) */
        ? (int8_t)_battle_units[defender_idx].ranged                               /* 131:0x9B60A..0x9B61B */
        : (int8_t)_battle_units[defender_idx].melee;                               /* 131:0x9B61D..0x9B62A, store 0x9B62E */
    attack_flags = _battle_units[attacker_idx].attack_attributes;                  /* 131:0x9B631..0x9B642 */
    to_hit = (int8_t)_battle_units[attacker_idx].tohit;                            /* 131:0x9B645..0x9B657 */

    if (mode != F507_MODE_MELEE) {                                      /* 131:0x9B65A..0x9B660 */
        attack_immunities = Battle_Unit_Attack_Immunities(attacker_idx, mode); /* 131:0x9B663..0x9B66D, call 0x9B668 */
        attack_flags |= _battle_units[attacker_idx].ranged_attack_attributes;      /* 131:0x9B670..0x9B684 */
        /* No ranged_type 102 or 104 flag is added here, unlike BU_ProcessAttack
           (131:0x99B46..0x99B61); see the evidence, answer 2. */
        attack_strength = (int8_t)_battle_units[attacker_idx].ranged;              /* 131:0x9B687..0x9B699 */
        attack_magic_realm = Battle_Unit_Attack_Magic_Realm(
            (int8_t)_battle_units[attacker_idx].ranged_type, attacker_idx);        /* 131:0x9B69C..0x9B6B6, call 0x9B6B1 */
        attack_ranged_type = (int8_t)_battle_units[attacker_idx].ranged_type;      /* 131:0x9B6B9..0x9B6CB */
        to_hit += (int8_t)_battle_units[attacker_idx].ranged_tohit;                /* 131:0x9B6CE..0x9B6E0 */
        if ((int8_t)_battle_units[attacker_idx].ranged_type / F507_RAT_CLASS_DIVISOR
                != F507_RAT_CLASS_MAGIC) {                              /* 131:0x9B6E3..0x9B6FE */
            distance_penalty = Range_To_Battle_Unit(attacker_idx, defender_idx)
                               / F507_RANGE_DIVISOR;                    /* 131:0x9B700..0x9B70E, call 0x9B703 */
            if ((_battle_units[attacker_idx].Abilities & UA_LONG_RANGE)            /* 131:0x9B711..0x9B724 */
             && distance_penalty > 0)                                   /* 131:0x9B726..0x9B72A */
                distance_penalty = F507_LONG_RANGE_PENALTY;             /* 131:0x9B72C */
            to_hit -= distance_penalty;                                 /* 131:0x9B731..0x9B734 */
        }
    } else {                                                            /* JMP 0x9B7C3 at 131:0x9B737 */
        attack_immunities = Battle_Unit_Attack_Immunities(attacker_idx, mode); /* 131:0x9B73A..0x9B744, call 0x9B73F */
        attack_flags |= _battle_units[attacker_idx].melee_attack_attributes;       /* 131:0x9B747..0x9B75B */
        melee_flags_unread = _battle_units[attacker_idx].melee_attack_attributes;  /* 131:0x9B75E..0x9B76F */
        to_hit += (int8_t)_battle_units[attacker_idx].melee_tohit
                - (int8_t)_battle_units[defender_idx].toblock;                     /* 131:0x9B772..0x9B79A */
        attack_strength = (int8_t)_battle_units[attacker_idx].melee;               /* 131:0x9B79D..0x9B7AE */
        attack_magic_realm = Battle_Unit_Attack_Magic_Realm(RAT_MELEE_CHANNEL, attacker_idx); /* 131:0x9B7B1..0x9B7BB, call 0x9B7B6 */
        attack_ranged_type = RAT_MELEE_CHANNEL;                         /* 131:0x9B7BE */
    }

    defense = Battle_Unit_Defense_Special(defender_idx, attack_ranged_type,
                             attack_immunities, attack_flags, attack_magic_realm);
                                      /* pushes 131:0x9B7C3..0x9B7CF, call 0x9B7D1, store 0x9B7D7 */
    score = attack_strength - defense;                                  /* 131:0x9B7DA..0x9B7E0 */

    if (Battle_Unit_Has_Ranged_Attack(defender_idx) != 0)               /* 131:0x9B7E3..0x9B7EC, call 0x9B7E6 */
        score += (int8_t)_battle_units[defender_idx].ranged / 3 + 2;               /* 131:0x9B7EE..0x9B809 */
    if (_battle_units[defender_idx].Combat_Effects & F507_BUE_UNKNOWN_0002)        /* 131:0x9B80C..0x9B81F (TEST/JLE = JE) */
        score -= 10;                                                    /* 131:0x9B821 */

    if (F507_BF_W(F507_BF_UNKNOWN_14F2) >= F507_BF14F2_UNKNOWN_9        /* 131:0x9B825..0x9B82F */
     && score > 0                                                       /* 131:0x9B831..0x9B835 */
     && attacker_idx < F507_BU_IDX_UNKNOWN_40                           /* 131:0x9B837..0x9B83A */
     && (int8_t)_battle_units[attacker_idx].controller_idx == _combat_defender_player /* 131:0x9B83C..0x9B852 */
     && (_battle_units[defender_idx].Abilities & F507_UA_UNKNOWN_0400))            /* 131:0x9B854..0x9B867 */
        score += 3;                                                     /* 131:0x9B869, JMP 0x9B89A at 0x9B86D */
    else if (score > 0                                                  /* 131:0x9B86F..0x9B873 */
          && attacker_idx < F507_BU_IDX_UNKNOWN_40                      /* 131:0x9B875..0x9B878 */
          && (int8_t)_battle_units[attacker_idx].defense / 2 > defender_best_attack) /* 131:0x9B87A..0x9B894 */
        score -= 10;                                                    /* 131:0x9B896 */

    if ((int8_t)_battle_units[attacker_idx].target_battle_unit_idx == defender_idx) /* 131:0x9B89A..0x9B8AE */
        score += 10;                                                    /* 131:0x9B8B0 */

    if ((g_C8B4 & G_C8B4_WALLED)                                        /* 131:0x9B8B4..0x9B8BC */
     && mode == F507_MODE_MELEE                                         /* 131:0x9B8BF..0x9B8C5 */
     && (int8_t)_battle_units[attacker_idx].controller_idx == _combat_attacker_player /* 131:0x9B8C8..0x9B8E0, je 0x9B8DE */
     && !(_battle_units[attacker_idx].Move_Flags & MV_FLYING)                      /* 131:0x9B8E3..0x9B8F7, je 0x9B8F5 */
     && !(_battle_units[attacker_idx].Abilities & F507_UA_UNKNOWN_0800)            /* 131:0x9B8FA..0x9B90F, je 0x9B90D */
     && !(_battle_units[attacker_idx].Move_Flags & MV_TELEPORT)                    /* 131:0x9B912..0x9B926, je 0x9B924 */
     && !(_battle_units[attacker_idx].Move_Flags & MV_MERGING)) {                  /* 131:0x9B929..0x9B93D, je 0x9B93B */
        if (Combat_Grid_Cell_Has_City_Wall(_battle_units[defender_idx].cgx, _battle_units[defender_idx].cgy) > 0) { /* 131:0x9B940..0x9B96B, lcall 0x9B962 */
            if (_battle_units[defender_idx].cgx == F507_CGX_UNKNOWN_8              /* 131:0x9B96D..0x9B97F */
             && _battle_units[defender_idx].cgy == F507_CGY_UNKNOWN_12)            /* 131:0x9B981..0x9B993 */
                score += 5;                                             /* 131:0x9B99C */
            else
                score = F507_SCORE_UNKNOWN_M20;                         /* 131:0x9B995, JMP 0x9B9A0 at 0x9B99A */
        }
        if ((_battle_units[defender_idx].cgx == F507_CGX_UNKNOWN_6                 /* 131:0x9B9A0..0x9B9B2 */
          || _battle_units[defender_idx].cgx == F507_CGX_UNKNOWN_7)                /* 131:0x9B9B4..0x9B9C6 */
         && (_battle_units[defender_idx].cgy == F507_CGY_UNKNOWN_11                /* 131:0x9B9C8..0x9B9DA */
          || _battle_units[defender_idx].cgy == F507_CGY_UNKNOWN_12))              /* 131:0x9B9DC..0x9B9EE */
            score = F507_SCORE_UNKNOWN_M20;                             /* 131:0x9B9F0 */
    }

    if ((g_C8B4 & G_C8B4_WALL_OF_FIRE)                                  /* 131:0x9B9F5..0x9B9FD */
     && mode == F507_MODE_MELEE                                         /* 131:0x9BA00..0x9BA06 */
     && (int8_t)_battle_units[attacker_idx].controller_idx == _combat_attacker_player /* 131:0x9BA09..0x9BA1F */
     && !(_battle_units[attacker_idx].Move_Flags & MV_FLYING)                      /* 131:0x9BA21..0x9BA33 */
     && !(_battle_units[attacker_idx].Move_Flags & MV_TELEPORT)                    /* 131:0x9BA35..0x9BA47 */
     && !(_battle_units[attacker_idx].Move_Flags & MV_MERGING)                     /* 131:0x9BA49..0x9BA5B */
     && Battle_Unit_In_City_Wall_Box(defender_idx) == 1                 /* 131:0x9BA5D..0x9BA67, lcall 0x9BA5E */
     && Battle_Unit_In_City_Wall_Box(attacker_idx) == 0) {              /* 131:0x9BA69..0x9BA72, lcall 0x9BA6A */
        /* Fireball damage estimate against the attacker; may advance the random generator. */
        Apply_Battle_Unit_Damage_From_Spell(SPELL_FIREBALL, attacker_idx, fire_damage, 0);
                                      /* pushes 131:0x9BA74..0x9BA7F, lcall 0x9BA80, add sp 0x9BA85 */
        if (fire_damage[0] > 1)                                         /* 131:0x9BA88..0x9BA8C */
            score = F507_SCORE_UNKNOWN_M20;                             /* 131:0x9BA8E */
    }

    if (mode == F507_MODE_RANGED                                        /* 131:0x9BA93..0x9BA97 */
     && (_battle_units[defender_idx].Combat_Effects & BUE_BLACK_SLEEP))            /* 131:0x9BA99..0x9BAAC */
        score += 20;                                                    /* 131:0x9BAAE */

    if (mode == F507_MODE_MELEE                                         /* 131:0x9BAB2..0x9BAB6 */
     && Range_To_Battle_Unit(attacker_idx, defender_idx) * 2
          <= (int8_t)_battle_units[attacker_idx].movement_points) {                /* 131:0x9BAB8..0x9BAD8, call 0x9BABB */
        if (_battle_units[defender_idx].Combat_Effects & BUE_BLACK_SLEEP)          /* 131:0x9BADA..0x9BAED */
            score += 20;                                                /* 131:0x9BAEF */
        score += 25;                                                    /* 131:0x9BAF3 */
    }
    return score;                     /* 131:0x9BAF7, JMP 0x9B5E2 at 0x9BAFA -> JMP 0x9BAFD */
}

extern int16_t g_BD92;                 /* compared with 1000, 0x89F19 */
extern void far *g_9136;               /* far ptr; 0x32-byte records, byte +0x2B read at 0x8A1B3 */

/* ---- 0x89ED6(i, pa, mode): the target a unit's turn picks ---- */
int16_t __far FUN_89ED6(int16_t i,                    /* [bp+6] -> di, 0x89EDE */
                             int16_t *pa,             /* [bp+8], near: the caller's action word */
                             int16_t mode)            /* [bp+0xA] */
{
    int16_t slot;             /* [bp-0x02], pre-loop */
    int16_t h_k;              /* [bp-0x02], candidate loop */
    int16_t h_pick;           /* [bp-0x04] */
    int16_t best;             /* [bp-0x06] */
    int16_t pick;             /* [bp-0x08] */
    int16_t count;            /* [bp-0x0A], pre-loop */
    int16_t item_spell;       /* [bp-0x0A], pre-loop */
    int16_t sc;               /* [bp-0x0A], candidate loop */
    int16_t done;             /* [bp-0x0C] */
    int16_t spell;            /* [bp-0x0E] */
    int16_t out_10, out_12;   /* [bp-0x10], [bp-0x12]: 0x80330's two out words, never read here */
    int16_t k;                /* si */

    best = F507_SCORE_INITIAL;                                          /* 131:0x89EE1 */
    pick = F511_TARGET_UNSET;                                           /* 131:0x89EE6 */
    done = F511_DONE_NO;                                                /* 131:0x89EEB */
    if (_combat_winner != F507_C972_NONE)                                       /* 131:0x89EF0..0x89EF5 */
        return F511_TARGET_UNSET;                                       /* 131:0x89EF7, JMP 0x8A6F0 at 0x89EFA */

    if ((_battle_units[i].Attribs_1 & F511_ATTRIBS_1_UNKNOWN_1800)                 /* 131:0x89F0A */
     && _combat_total_unit_count < F511_UNIT_SLOTS                      /* 131:0x89F12 */
     && g_BD92 < F511_BD92_LIMIT) {                                     /* 131:0x89F19 */
        count = 0;                                                      /* 131:0x89F21 */
        for (k = 0; k < _combat_total_unit_count; k++)                  /* 131:0x89F26 131:0x89F68 131:0x89F67 */
            if (_battle_units[k].controller_idx == _battle_units[i].controller_idx            /* 131:0x89F4A */
             && _battle_units[k].status == BUS_ACTIVE)                  /* 131:0x89F5D */
                count++;                                                /* 131:0x89F64 */
        if (count < F511_SIDE_COUNT_LIMIT) {                            /* 131:0x89F6E */
            *pa = F511_ACTION_UNKNOWN_6D;                               /* 131:0x89F77 */
            done = F511_DONE_YES;                                       /* 131:0x89F7B */
            pick = F511_TARGET_UNKNOWN_63;                              /* 131:0x89F80 */
        }
    }
    /* Each 0x80330 block stores the call's result in pick before testing it, so a later failed
       call overwrites an earlier success while *pa and best keep the earlier values. */
    if ((_battle_units[i].Attribs_2 & F511_ATTRIBS_2_UNKNOWN_04) && done == F511_DONE_NO) { /* 131:0x89F92 131:0x89F99 */
        spell = F511_SPELLDAT_68_DOOM_BOLT;                             /* 131:0x89F9F */
        pick = FUN_80330(spell, (int8_t)_battle_units[i].controller_idx, &out_10, &out_12); /* 131:0x89FC2 131:0x89FCA */
        if (pick > F511_TARGET_UNSET) {                                 /* 131:0x89FCD */
            best = F511_SCORE_UNKNOWN_1E;                               /* 131:0x89FD3 */
            *pa = F511_ACTION_UNKNOWN_68;                               /* 131:0x89FDB */
        }
    }
    if ((_battle_units[i].Attribs_2 & F511_ATTRIBS_2_UNKNOWN_02) && done == F511_DONE_NO) { /* 131:0x89FEC 131:0x89FF3 */
        spell = SPELL_FIREBALL;                                         /* 131:0x89FF9 */
        pick = FUN_80330(spell, (int8_t)_battle_units[i].controller_idx, &out_10, &out_12); /* 131:0x8A01C 131:0x8A024 */
        if (pick > F511_TARGET_UNSET) {                                 /* 131:0x8A027 */
            best = F511_SCORE_BASE_10 - Battle_Unit_Defense_Special(pick, F511_DEFARG_1F, F511_DEFARG_21,
                                                       F511_DEFARG_0, F511_DEFARG_2); /* 131:0x8A03F 131:0x8A04C */
            *pa = F511_ACTION_UNKNOWN_69;                               /* 131:0x8A052 */
        }
    }
    if ((_battle_units[i].Attribs_2 & F511_ATTRIBS_2_UNKNOWN_01) && done == F511_DONE_NO) { /* 131:0x8A063 131:0x8A06A */
        spell = F511_SPELLDAT_7D_HEALING;                               /* 131:0x8A070 */
        pick = FUN_80330(spell, (int8_t)_battle_units[i].controller_idx, &out_10, &out_12); /* 131:0x8A093 131:0x8A09B */
        if (pick > F511_TARGET_UNSET) {                                 /* 131:0x8A09E */
            done = F511_DONE_YES;                                       /* 131:0x8A0A4 */
            _battle_units[i].Attribs_2 = _battle_units[i].Attribs_2 ^ F511_ATTRIBS_2_UNKNOWN_01; /* 131:0x8A0B6 131:0x8A0CB */
            *pa = F511_ACTION_UNKNOWN_6A;                               /* 131:0x8A0D2 */
        }
    }
    if ((_battle_units[i].Attribs_2 & F511_ATTRIBS_2_UNKNOWN_10) && done == F511_DONE_NO) { /* 131:0x8A0E3 131:0x8A0EA */
        spell = F511_SPELLDAT_05_WEB;                                   /* 131:0x8A0F0 */
        pick = FUN_80330(spell, (int8_t)_battle_units[i].controller_idx, &out_10, &out_12); /* 131:0x8A113 131:0x8A11B */
        if (pick > F511_TARGET_UNSET) {                                 /* 131:0x8A11E */
            done = F511_DONE_YES;                                       /* 131:0x8A124 */
            *pa = F511_ACTION_UNKNOWN_6E;                               /* 131:0x8A12C */
        }
    }
    if ((int8_t)_UNITS[_battle_units[i].unit_idx].Hero_Slot > HERO_SLOT_NONE) {    /* 131:0x8A14B */
        if (done == F511_DONE_NO) {                                     /* 131:0x8A155 */
            slot = (int8_t)_UNITS[_battle_units[i].unit_idx].Hero_Slot;            /* 131:0x8A179 131:0x8A17E */
            item_spell = (uint8_t)F511_FAR_BYTE(g_9136, F511_ITEM_STRIDE *
                    F511_DS_WORD(F511_PLAYER_HERO_WORD
                                 + (int8_t)_battle_units[i].controller_idx * F511_PLAYER_STRIDE
                                 + slot * F511_HERO_SLOT_STRIDE)
                    + F511_ITEM_OFF_UNKNOWN_2B);                        /* 131:0x8A1A4 131:0x8A1B9 */
            if (item_spell > 0 && (int8_t)_battle_units[i].Item_Charges > 0) {     /* 131:0x8A1BC 131:0x8A1CF */
                spell = item_spell;                                     /* 131:0x8A1D9 */
                pick = FUN_80330(spell, (int8_t)_battle_units[i].controller_idx, &out_10, &out_12); /* 131:0x8A1FA 131:0x8A202 */
                if (pick > F511_TARGET_UNSET) {                         /* 131:0x8A205 */
                    done = F511_DONE_YES;                               /* 131:0x8A20B */
                    *pa = F511_ACTION_UNKNOWN_6B;                       /* 131:0x8A213 */
                }
            }
        }
    }
    if ((uint8_t)_battle_units[i].mana > F511_MANA_UNKNOWN_2 && done == F511_DONE_NO /* 131:0x8A224 131:0x8A22B */
     && *pa != F511_ACTION_UNKNOWN_14D) {                               /* 131:0x8A234 */
        if ((int8_t)_battle_units[i].ranged - F511_RANGED_OFFSET_5                 /* 131:0x8A247 131:0x8A24C */
                <= Random(F511_RANDOM_RANGE_15)) {                      /* 131:0x8A254 131:0x8A25B */
            *pa = F511_ACTION_UNKNOWN_6C;                               /* 131:0x8A262 */
            done = F511_DONE_YES;                                       /* 131:0x8A266 */
        }
    }
    if (done != F511_DONE_NO)                                           /* 131:0x8A26B..0x8A26F */
        return pick;                                                    /* JMP 0x8A6EA at 131:0x8A271 */

    for (k = 0; k < _combat_total_unit_count; ++k) {                    /* 131:0x8A274..0x8A276, 0x8A6E0..0x8A6E7 */
        if (_battle_units[i].controller_idx == _battle_units[k].controller_idx)               /* 131:0x8A279..0x8A29D */
            continue;                                                   /* 131:0x8A29F */
        if (_battle_units[k].status != BUS_ACTIVE)                      /* 131:0x8A2A2..0x8A2B4 */
            continue;                                                   /* 131:0x8A2B6 */

        if (mode == F507_MODE_RANGED) {                                 /* 131:0x8A2B9..0x8A2BF */
            if ((_battle_units[k].enchantments & UE_INVISIBILITY)                  /* 131:0x8A2C2..0x8A2E0 */
             || (_battle_units[k].item_enchantments & UE_INVISIBILITY)             /* 131:0x8A2E2..0x8A300 */
             || (_UNITS[_battle_units[k].unit_idx].enchantments & UE_INVISIBILITY) /* 131:0x8A302..0x8A32E */
             || (_battle_units[k].Abilities & UA_INVISIBILITY))                    /* 131:0x8A330..0x8A343 */
                continue;                                               /* 131:0x8A345 */
        }
        if (mode == F507_MODE_RANGED                                    /* 131:0x8A348..0x8A34C */
         && F507_BF_SB(F507_BF_BYTE_1595) > 0                           /* 131:0x8A34E..0x8A358 */
         && !(_battle_units[i].Attribs_1 & USA_IMMUNITY_ILLUSION)                  /* 131:0x8A35A..0x8A36D */
         && Battle_Unit_In_City_Wall_Box(i) == F511_9EFE3_RESULT_0      /* 131:0x8A36F..0x8A378, lcall 0x8A370 */
         && Battle_Unit_In_City_Wall_Box(k) == F511_9EFE3_RESULT_1)     /* 131:0x8A37A..0x8A384, lcall 0x8A37B */
            continue;                                                   /* 131:0x8A386 */
        if (FUN_6D74C(k) == F511_6D74C_RESULT_0                         /* 131:0x8A389..0x8A392, lcall 0x8A38A */
         && !(_battle_units[k].cgx == F507_CGX_UNKNOWN_8                           /* 131:0x8A394..0x8A3A6 */
              && _battle_units[k].cgy == F507_CGY_UNKNOWN_12))                     /* 131:0x8A3A8..0x8A3BA */
            continue;                                                   /* 131:0x8A3BC */

        if ((int8_t)_UNITS[_battle_units[i].unit_idx].Hero_Slot > HERO_SLOT_NONE   /* 131:0x8A3BF..0x8A3DF */
         && mode == F507_MODE_MELEE                                     /* 131:0x8A3E4..0x8A3E8 */
         && g_C8AE != F507_C8AE_UNKNOWN_1) {                            /* 131:0x8A3ED..0x8A3F2 */
            if ((int8_t)_battle_units[i].melee < (int8_t)_battle_units[k].defense)            /* 131:0x8A3F7..0x8A41A */
                continue;                                               /* 131:0x8A493 */
            if ((int8_t)_battle_units[i].defense < (int8_t)_battle_units[k].melee * 2 / 3)    /* 131:0x8A41C..0x8A44B */
                continue;                                               /* 131:0x8A493 */
            if ((int8_t)_battle_units[k].ranged_type >= RAT_THROWN                 /* 131:0x8A44D..0x8A45F */
             && (int8_t)_battle_units[i].defense < (int8_t)_battle_units[k].ranged * 2 / 3)   /* 131:0x8A461..0x8A491 */
                continue;                                               /* 131:0x8A493 */
        }

        if (g_C8B4 > 0                                                  /* 131:0x8A496..0x8A49B */
         && mode == F507_MODE_MELEE                                     /* 131:0x8A49D..0x8A4A1 */
         && Range_To_Battle_Unit(i, k) != F511_DIST_UNKNOWN_1           /* 131:0x8A4A3..0x8A4AF, lcall 0x8A4A5 */
         && (int8_t)_battle_units[i].controller_idx == _combat_defender_player     /* 131:0x8A4B1..0x8A4C7 */
         && Battle_Unit_In_City_Wall_Box(i) == F511_9EFE3_RESULT_1) {   /* 131:0x8A4C9..0x8A4D3, lcall 0x8A4CA */
            if ((_battle_units[i].cgx == F507_CGX_UNKNOWN_8                        /* 131:0x8A4D5..0x8A4E7 */
                 && _battle_units[i].cgy == F507_CGY_UNKNOWN_12                    /* 131:0x8A4E9..0x8A4FB */
                 && (g_C8B4 & G_C8B4_WALLED))                           /* 131:0x8A4FD..0x8A503 */
             || Battle_Unit_In_City_Wall_Box(k) == F511_9EFE3_RESULT_0) /* 131:0x8A505..0x8A50E, lcall 0x8A506 */
                continue;                                               /* 131:0x8A510 */
        }

        sc = Target_Unit_Value(i, k, mode);                             /* 131:0x8A513..0x8A520, lcall 0x8A518 */

        if (mode == F507_MODE_RANGED) {                                 /* 131:0x8A523..0x8A529 */
            if (best - F507_TIE_BAND <= sc                              /* 131:0x8A52C..0x8A537 */
             && sc - F507_TIE_BAND <= best                              /* 131:0x8A53A..0x8A545 */
             && pick > F511_TARGET_UNSET) {                             /* 131:0x8A548..0x8A54E */
                h_k = (int8_t)_battle_units[k].Cur_Figures * (int8_t)_battle_units[k].hits
                    - (int8_t)_battle_units[k].front_figure_damage;                /* 131:0x8A551..0x8A591 */
                h_pick = (int8_t)_battle_units[pick].Cur_Figures * (int8_t)_battle_units[pick].hits
                       - (int8_t)_battle_units[pick].front_figure_damage;          /* 131:0x8A594..0x8A5D7 */
                if (h_k < h_pick) {                                     /* 131:0x8A5DA..0x8A5E0 */
                    if (best < sc)                                      /* 131:0x8A5E2..0x8A5E8 */
                        best = sc;                                      /* 131:0x8A5EA..0x8A5ED */
                    pick = k;                                           /* 131:0x8A5F0 */
                    *pa = F511_ACTION_UNKNOWN_0;                        /* 131:0x8A5F3..0x8A5F6 */
                }                                                       /* JMP 0x8A614 at 131:0x8A5FA */
            } else if (best < sc) {                                     /* 131:0x8A5FC..0x8A602 */
                best = sc;                                              /* 131:0x8A604..0x8A607 */
                pick = k;                                               /* 131:0x8A60A */
                *pa = F511_ACTION_UNKNOWN_0;                            /* 131:0x8A60D..0x8A610 */
            }
        } else {                                                        /* JMP 0x8A617 at 131:0x8A529 */
            if (sc < best)                                              /* 131:0x8A617..0x8A61D */
                continue;                                               /* 131:0x8A61F */
            if (sc == best) {                                           /* 131:0x8A622..0x8A62A */
                h_k = (int8_t)_battle_units[k].Cur_Figures * (int8_t)_battle_units[k].hits
                    - (int8_t)_battle_units[k].front_figure_damage;                /* 131:0x8A62D..0x8A66D */
                h_pick = (int8_t)_battle_units[pick].Cur_Figures * (int8_t)_battle_units[pick].hits
                       - (int8_t)_battle_units[pick].front_figure_damage;          /* 131:0x8A670..0x8A6B3; pick
                                                                           may be -1 here */
                if (h_k > h_pick) {                                     /* 131:0x8A6B6..0x8A6BC */
                    best = sc;                                          /* 131:0x8A6BE..0x8A6C1 */
                    pick = k;                                           /* 131:0x8A6C4 */
                    *pa = F511_ACTION_UNKNOWN_0;                        /* 131:0x8A6C7..0x8A6CA */
                }
            } else {
                best = sc;                                              /* 131:0x8A6D0..0x8A6D3 */
                pick = k;                                               /* 131:0x8A6D6 */
                *pa = F511_ACTION_UNKNOWN_0;                            /* 131:0x8A6D9..0x8A6DC */
            }
        }
    }
    return pick;                      /* 131:0x8A6EA, JMP 0x89EFA at 0x8A6ED -> JMP 0x8A6F0 */
}

/* ===========================================================================
 * F509 -- MoM 1.31 Image_Effect (BATTLE_UNIT +0x60) and the redraw that writes it: the
 * per-unit redraw pass 0x774FB (near-called from 0x767A0 at 0x767AF), its unit callees
 * 0x7BE3B (far 0348:0043), 0x7BFC0 (far 0348:0048) and 0x7C12F (far 0348:004D), the six
 * resident routines of the redraw callback at DS:0xE8A8, [0x224B9,0x2253B), and two fragments
 * of the combat loop: the click and the pass after it, [0x6B9FF,0x6BA89), and the idle redraw,
 * [0x6C2CC,0x6C2F6). Only MoM 1.31 was derived, so each annotation carries only its 131 field.
 * Notation as in section F399: ReMoM's names _combat_defender_player, _combat_attacker_player
 * and _combat_total_unit_count are the words at 0xC584, 0xC586 and 0xC588, and
 * _attacker_sees_illusions / _defender_sees_illusions the words at 0xC420 / 0xC41E (section
 * R6.5a). Reused, not repeated: Update_Sees_Illusions 0x7BDA0 (R6.5a), Range_To_Battle_Unit
 * 0x9B50C (R6.2), Combat_Click_Grid_Square 0x6D1AB (F442), abs (|v|, F423) and the
 * combat routine's code before its loop (F399). Not standalone compilable C. Findings, open
 * questions and ledgers: F509.image-effect.evidence.md.
 * ======================================================================== */

/* Image_Effect values, named by the condition under which each is written. What each draws as
 * (0x7B90E switches on 1..5 through a table at cs:0x290) is not established. */
#define F509_IE_NONE                    0        /* 131:0x775A0 */
#define F509_IE_BLACK_SLEEP             1        /* 131:0x7BFE8 */
#define F509_IE_WARPED                  3        /* 131:0x7C03A */
#define F509_IE_INVISIBLE_SEEN          4        /* 131:0x7BEF2, 0x7BF1A, 0x7BF3B, 0x7BFAD */
#define F509_IE_INVISIBLE_HIDDEN        5        /* 131:0x7BF54; the grid fill 0x6D3EE writes no
                                                    index for a unit with this value (131:0x6D61B) */
#define F509_BUE_WHIRLWIND              0x0004   /* exe name->mask record 0x2D292 */
#define F509_BUE_MIND_TWIST             0x0400   /* exe name->mask record 0x2D2E2 */
#define F509_SEEN_RANGE                 2        /* cmp [bp-8],2 / jge, 131:0x7BF95..0x7BF99 */
#define F509_FX_NONE                    (-1)     /* 0x7BFC0 with no effect overlay: 131:0x7C127 */
#if BUILD == CP160
/* CP 1.60 0x7BFC0 returns a mask in which bit i is 1.31's overlay index i. */
#define F509_FX_WEB                     7        /* the Web overlay: 131:0x7C121, 160:0x776BD */
#define F509_CP_FX_FIRST_SIX            0x003F   /* Combat_Effects Vertigo..Weakness: 160:0x7C044 */
#define F509_CP_FX_MIND_TWIST_BIT       0x0040   /* 160:0x7C0F2 */
#define F509_CP_FX_WEB_BIT              0x0080   /* 160:0x7C121, 0x776B7 */
#endif
#define F509_CALLBACK_RATE_DEFAULT      2        /* 131:0x224E1 */
#define F509_CALLBACK_RATE_LIMIT        10       /* cmp bx,0xA / jge, 131:0x224D6 */

extern int16_t g_C436;      /* _combat_attacker_player if it equals g_BD8C, otherwise
                               _combat_defender_player (131:0x76086..0x7609D, section F399) */
extern int16_t g_C582;      /* the unit the click is made for (131:0x6BA48) */
extern int16_t g_9280, g_927E, g_C406, g_C79C;
extern uint16_t g_E8A8, g_E8AA;             /* the redraw callback: offset, segment */
extern uint16_t g_E8A4, g_E8A6;             /* its saved copy: offset, segment */
extern int16_t g_824A;                      /* nonzero: 0x2252B calls the callback */
extern int16_t g_825A;                      /* the setter's third argument, 1..9, else 2; its
                                               reader is not read */

void __far FUN_7BE3B(int16_t bu_idx);
int16_t __far FUN_7BFC0(int16_t bu_idx);
void __far FUN_7C12F(int16_t bu_idx);

/* Machine lvalue vocabulary: WORD_REF(object) reads/writes the native word
 * bits of that canonical global VALUE object. It is not a DS offset constant.
 * TABLE_BYTE/WORD(object,byte_offset) takes the native DS address of an object,
 * adds a wrapped byte offset and dereferences it; it never adds the object's value.
 * FAR_BYTE/WORD(pointer,byte_offset) reloads the canonical far POINTER value and
 * wraps its offset without carrying into its segment. This differs from TABLE.
 * g_76EC is the draw-page segment WORD written at131:0x1279C; g_76EE is the page
 * selector WORD read at131:0x1278D. Their roles are derived, not unknown constants.
 * UT_WORD(type,field) takes the unit_types DS base0x019C, wraps type*0x24,
 * then adds the engine field offset (name0x00, Abilities0x1E). It reads a word.
 * Existing g_XXXX scalars retain the F399 canonical DGROUP identity convention.
 */
#define F572_ACTIVE_UNIT_NONE 0xFFFF
#define F572_ICON_LINK_NONE 0xFFFF
#define F572_HERO_SLOT_NONE (-1)
#define F572_STAT_ICON_NONE (-1)
#define F572_VIDEO_SEGMENT_BASE 0xA000
#define F572_STRUCTURE_UNKNOWN_5 5
#define F572_C7C2_UNKNOWN_0 0
#define F572_C7C2_UNKNOWN_1 1
#define F572_C7C2_UNKNOWN_2 2
#define F572_TEXT_COLOR_UNKNOWN_F1 0xF1
#define F572_TEXT_COLOR_UNKNOWN_E3 0xE3
#define F572_TEXT_COLOR_UNKNOWN_F3 0xF3
#define F572_NEUTRAL_CLASS_NONE 0
#define F572_NEUTRAL_CLASS_FANTASTIC 1
#define F572_NEUTRAL_CLASS_OTHER 2
#define F572_PAGE_FX_UNKNOWN_1 1
#define F572_PAGE_FX_UNKNOWN_2 2
#define F572_PAGE_FX_UNKNOWN_3 3
#define F572_PAGE_FX_UNKNOWN_4 4
#define F572_PAGE_FX_UNKNOWN_5 5
#define F572_PLAYER_GLOBALS_Crusade 0x11
#define F572_PLAYER_GLOBALS_Holy_Arms 0x13
#define F572_PLAYER_GLOBALS_Charm_of_Life 0x15
#define F572_PLAYER_GLOBALS_UNKNOWN_02 0x02
#define F572_PLAYER_GLOBALS_Chaos_Surge 0x0A
#define F572_9284_UNKNOWN_0 0
#define F572_BDB4_UNKNOWN_1 1
#define F572_C406_UNKNOWN_1 1
#define F572_C432_UNKNOWN_0 0
#define F572_C432_UNKNOWN_1 1
#define F572_C438_UNKNOWN_1 1
#define F572_C79A_UNKNOWN_1 1
extern uint16_t g_4AB4[]; /* DS:0x4AB4; native table extent unresolved. */
extern uint8_t g_56E7[]; /* DS:0x56E7; native table extent unresolved. */
extern uint8_t g_9EE0[]; /* DS:0x9EE0; native table extent unresolved. */
extern uint16_t g_9F16[]; /* DS:0x9F16; native table extent unresolved. */
extern uint16_t g_A126[]; /* DS:0xA126; native table extent unresolved. */
extern uint16_t g_BB7A[]; /* DS:0xBB7A; native table extent unresolved. */
extern uint16_t g_C486[]; /* DS:0xC486; native table extent unresolved. */
extern uint16_t g_C488[]; /* DS:0xC488; native table extent unresolved. */
extern uint16_t g_C4C2[]; /* DS:0xC4C2; native table extent unresolved. */
extern uint16_t g_C4C4[]; /* DS:0xC4C4; native table extent unresolved. */
extern uint16_t g_C5A8[]; /* DS:0xC5A8; native table extent unresolved. */
extern uint16_t g_C7AA[]; /* DS:0xC7AA; native table extent unresolved. */

#define F572_BU_FIELD_controller_idx             0x35
#define F572_BU_FIELD_status                     0x34
#define F572_BU_FIELD_Cur_Figures                0x0D
#define F572_BU_FIELD_Max_Figures                0x13
#define F572_BU_FIELD_movement_points            0x07
#define F572_BU_FIELD_mana                       0x40
#define F572_BU_FIELD_Item_Charges               0x41
#define F572_BU_FIELD_melee                      0x00
#define F572_BU_FIELD_ranged                     0x01
#define F572_BU_FIELD_unit_idx                   0x30
#define F572_BU_FIELD_Image_Effect               0x60
#define F572_BU_FIELD_bufpi                      0x0E
#define F572_BU_FIELD_cgx                        0x44
#define F572_BU_FIELD_cgy                        0x46
#define F572_BU_FIELD_target_cgx                 0x48
#define F572_BU_FIELD_target_cgy                 0x4A
#define F572_BU_FIELD_move_anim_ctr              0x4C
#define F572_BU_FIELD_outline_magic_realm        0x50
#define F572_BU_FIELD_gibs                       0x58
#define F572_BU_FIELD_Moving                     0x52
#define F572_BU_FIELD_Atk_FigLoss                0x4E
#define F572_UNIT_FIELD_type                     0x05
#define F572_UNIT_FIELD_owner_idx                0x03
#define F572_UNIT_FIELD_Hero_Slot                0x06

/* F572 -- MoM1.31 common Battle_Unit_Attack exit, bounded partial reconstruction.
 * The source below retains explicit machine memory, right-to-left pushes and AX.
 * This is reconstruction notation, as F549_SS_WORD is; not compilable host C.
 * Frame aliases remain SS memory after their offsets escape. Far pointers reload
 * at each accessor; effective offsets wrap without carry to the retained segment.
 * Opaque descendants retain UNKNOWN effects; CALL_AT does not mean a no-op.
 * Only131 was supplied. No160/com1 identity or behavior is inferred.
 * See F572.wall-exit.evidence.md for scopes and composition boundaries.
 */

#define F572_WORD(x) ((uint16_t)(x))
#define F572_SIGNED_WORD(x) ((int16_t)F572_WORD(x))
#define F572_BYTE(x) ((uint8_t)(x))
#define F572_SIGNED_BYTE(x) ((int8_t)F572_BYTE(x))
#define SX8(x) F572_WORD(F572_SIGNED_BYTE(x))
#define ZX8(x) F572_WORD(F572_BYTE(x))
#define F572_HALF(x) F572_WORD(F572_SIGNED_WORD(x) / 2)
/* B/W = DS byte/word lvalues at wrapped offset; L8/L16 = actual SS:[BP+d].
 * E8/E16(p,d) = far lvalue segment DS:[p+2], offset WORD(DS:[p]+d).
 * BU8/BU16 index the DS:922A far pointer with WORD(i*6E).
 * UR8 indexes DS:9EC2 with WORD(i<<5). P(d)=WORD(BP+d).
 * CALL_AT(site,target,args...) reads/pushes args right-to-left, executes target,
 * preserves its actual register/memory effects, returns AX, and cleans arguments.
 * No absent callee body or unspecified register preservation is supplied here.
 */

uint16_t __far FUN_1278A(void)
{
    AX=1;                                    /*  131:0x1278A */
    AX=F572_WORD(AX-WORD_REF(g_76EE));                     /*  131:0x1278D */
    AX=F572_WORD(ZX8(F572_BYTE(AX))<<8);                   /*  131:0x12791,131:0x12793: AH=AL, AL=0 */
    AX=F572_WORD(AX<<1);                           /*  131:0x12795 */
    AX=F572_WORD(AX<<1);                           /*  131:0x12797 */
    AX=F572_WORD(AX+F572_VIDEO_SEGMENT_BASE);                       /*  131:0x12799 */
    WORD_REF(g_76EC)=AX;                            /*  131:0x1279C */
    return AX;                               /*  131:0x1279F RETF */
}


#define table_base L16(-0x0E)
#define classification L16(-0x0C)
#define found_space L16(-0x0A)
#define x_base L16(-0x08)
#define scratch(i) L8(-6+(i))
uint16_t __far FUN_767A0(void)
{
    /*  131:0x767A0-131:0x767A7: frame, 14 local bytes, save SI/DI. */
    uint16_t si,di,t;

    CALL_AT(0x767A8,FUN_1278A); /* 131:0x767A8 */
    CALL_AT(0x767AF,FUN_774FB); /* 131:0x767AF */
    CALL_AT(0x767B2,FUN_D5A1B); /* 131:0x767B2 */
    CALL_AT(0x767B7,FUN_B2A7); /* 131:0x767B7 */
    CALL_AT(0x767BC,FUN_7A36B); /* 131:0x767BC */
    WORD_REF(g_C7C6)=AX;                            /*  131:0x767C1 */
    CALL_AT(0x767C6,FUN_77093); /* 131:0x767C6 */

    if (WORD_REF(_combat_attacker_player)==WORD_REF(g_BD8C)) { /* 131:0x767C9, 131:0x767CC, 131:0x767D0 */ /*  131:0x767C9-131:0x767E7 */
        x_base=0xF7; /* 131:0x767D2 */
        table_base=9; /* 131:0x767D7 */
    } else {
        x_base=8; /* 131:0x767DE */
        table_base=13; /* 131:0x767E3 */
    }

    WORD_REF(g_BBD4)=F572_ICON_LINK_NONE;                        /*  131:0x767E8 */
    WORD_REF(g_BBDE)=F572_ICON_LINK_NONE;                        /*  131:0x767EE */
    WORD_REF(g_BBE8)=F572_ICON_LINK_NONE;                        /*  131:0x767F4 */
    WORD_REF(g_BBF2)=F572_ICON_LINK_NONE;                        /*  131:0x767FA */
    WORD_REF(g_BBFC)=F572_ICON_LINK_NONE;                        /*  131:0x76800 */
    WORD_REF(g_BC06)=F572_ICON_LINK_NONE;                        /*  131:0x76806 */
    WORD_REF(g_BC10)=F572_ICON_LINK_NONE;                        /*  131:0x7680C */
    WORD_REF(g_BC1A)=F572_ICON_LINK_NONE;                        /*  131:0x76812 */

    si=0; /* 131:0x76818 */
    while (F572_SIGNED_WORD(F572_WORD(si+WORD_REF(g_C43C))) < F572_SIGNED_WORD(WORD_REF(g_C482)) /* 131:0x76864, 131:0x76866, 131:0x7686A, 131:0x7686E, 131:0x76870, 131:0x76873 */
           && F572_SIGNED_WORD(si)<4) {                  /*  131:0x76818-131:0x76874 */
        t=TABLE_WORD(g_C4C2,F572_WORD(F572_WORD(si+WORD_REF(g_C43C))<<2)); /* 131:0x7681C, 131:0x76826 */
        CALL_AT(0x7683B,FUN_13913, /* 131:0x7683B */
          F572_WORD(x_base+F572_WORD(si*0x11)),0xB3,t);

        /*  Reload index and source after the call. */
        t=TABLE_WORD(g_C4C4,F572_WORD(F572_WORD(si+WORD_REF(g_C43C))<<2)); /* 131:0x76843, 131:0x7684D */
        TABLE_WORD(g_BB7A,F572_WORD(F572_WORD(table_base+si)*10))=t; /*  131:0x7685F */
        si=F572_WORD(si+1); /* 131:0x76863 */
    }

    if (WORD_REF(_combat_defender_player)==WORD_REF(g_BD8C)) { /* 131:0x76875, 131:0x76878, 131:0x7687C */ /*  131:0x76875-131:0x76893 */
        x_base=0xF7; /* 131:0x7687E */
        table_base=9; /* 131:0x76883 */
    } else {
        x_base=8; /* 131:0x7688A */
        table_base=13; /* 131:0x7688F */
    }

    si=0; /* 131:0x76894 */
    while (F572_SIGNED_WORD(F572_WORD(si+WORD_REF(g_C43A))) < F572_SIGNED_WORD(WORD_REF(g_C484)) /* 131:0x768E0, 131:0x768E2, 131:0x768E6, 131:0x768EA, 131:0x768EC, 131:0x768EF */
           && F572_SIGNED_WORD(si)<4) {                  /*  131:0x76894-131:0x768F0 */
        t=TABLE_WORD(g_C486,F572_WORD(F572_WORD(si+WORD_REF(g_C43A))<<2)); /* 131:0x76898, 131:0x768A2 */
        CALL_AT(0x768B7,FUN_13913, /* 131:0x768B7 */
          F572_WORD(x_base+F572_WORD(si*0x11)),0xB3,t);

        t=TABLE_WORD(g_C488,F572_WORD(F572_WORD(si+WORD_REF(g_C43A))<<2)); /* 131:0x768BF, 131:0x768C9 */
        TABLE_WORD(g_BB7A,F572_WORD(F572_WORD(table_base+si)*10))=t; /*  131:0x768DB */
        si=F572_WORD(si+1); /* 131:0x768DF */
    }

    scratch(0)=F572_TEXT_COLOR_UNKNOWN_F1;                         /*  131:0x768F1 */
    classification=F572_NEUTRAL_CLASS_NONE;                       /*  131:0x768F5 */

    if (WORD_REF(g_C43E)==NEUTRAL_PLAYER) {                     /*  131:0x768FA */
        si=0; /* 131:0x76901 */
        while (F572_SIGNED_WORD(si)<F572_SIGNED_WORD(WORD_REF(_combat_total_unit_count))) { /* 131:0x7695E, 131:0x76962 */
            if (SX8(BU8(si,F572_BU_FIELD_controller_idx))==WORD_REF(g_C43E)) { /* 131:0x76912, 131:0x76916, 131:0x76917, 131:0x7691B */
                t=BU16(si,F572_BU_FIELD_unit_idx); /* 131:0x7692A */
                t=ZX8(UR8(t,F572_UNIT_FIELD_type)); /* 131:0x76938, 131:0x7693C */
                if ((UT_WORD(t,Abilities) & UA_FANTASTIC)!=0) /* 131:0x76945, 131:0x7694B */
                    classification=F572_NEUTRAL_CLASS_FANTASTIC;       /*  131:0x7694D */
                else
                    classification=F572_NEUTRAL_CLASS_OTHER;       /*  131:0x76956 */
                goto L76964; /* 131:0x76952, 131:0x7695B */
            }
            si=F572_WORD(si+1); /* 131:0x7695D */
        }
    }
    /*  131:0x76954 JMP has no reachable predecessor from this entry. */

L76964:
    if (WORD_REF(g_9284)!=F572_9284_UNKNOWN_0) goto L76A0D; /* 131:0x76964, 131:0x76969, 131:0x7696B */

    for (si=1; F572_SIGNED_WORD(si)<5; si=F572_WORD(si+1)) { /* 131:0x7696E, 131:0x76992, 131:0x76995, 131:0x76991 */ /*  131:0x7696E-131:0x76995 */
        t=SX8(TABLE_BYTE(g_9EE0,F572_WORD(WORD_REF(g_C43E)*PLAYER_RECORD_BYTES))); /* 131:0x7697D, 131:0x76981 */
        scratch(si)=TABLE_BYTE(g_56E7,F572_WORD(t<<2)+si); /* 131:0x7698A, 131:0x7698E */
    }
    CALL_AT(0x7699F,FUN_C6BD,4,P(-6)); /* 131:0x7699F */
    CALL_AT(0x769B4,FUN_C54E,4,15,0,0); /* 131:0x769B4 */
    CALL_AT(0x769C0,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_F1); /* 131:0x769C0 */

    if (WORD_REF(g_C43E)!=NEUTRAL_PLAYER) { /* 131:0x769C6, 131:0x769CB */
        CALL_AT(0x769E1,FUN_CA11,0x28,0xA8, /* 131:0x769E1 */
          F572_WORD(0x9ECB+F572_WORD(WORD_REF(g_C43E)*PLAYER_RECORD_BYTES)));
    } else {
        t=classification==F572_NEUTRAL_CLASS_FANTASTIC ? 0x5700 : 0x5709; /* 131:0x769EB, 131:0x769EF, 131:0x769F1, 131:0x769F6 */
        CALL_AT(0x76A02,FUN_CA11,0x28,0xA8,t); /* 131:0x76A02 */
    }
    goto COMMON;                            /*  131:0x76A0A */

L76A0D:
    t=WORD_REF(g_9284); /* 131:0x76A0D */ /*  reread */
    if (t==COMBAT_STRUCTURE_CITY) goto MODE1; /* 131:0x76A10, 131:0x76A13 */
    if (t==F572_STRUCTURE_UNKNOWN_5) goto MODE5; /* 131:0x76A15, 131:0x76A18, 131:0x76A1A */
    goto COMMON; /* 131:0x76A1D */

MODE1:
    for (si=1; F572_SIGNED_WORD(si)<5; si=F572_WORD(si+1)) { /* 131:0x76A20, 131:0x76A44, 131:0x76A47, 131:0x76A43 */ /*  131:0x76A20-131:0x76A47 */
        t=SX8(TABLE_BYTE(g_9EE0,F572_WORD(WORD_REF(g_C43E)*PLAYER_RECORD_BYTES))); /* 131:0x76A2F, 131:0x76A33 */
        scratch(si)=TABLE_BYTE(g_56E7,F572_WORD(t<<2)+si); /* 131:0x76A3C, 131:0x76A40 */
    }
    CALL_AT(0x76A51,FUN_C6BD,4,P(-6)); /* 131:0x76A51 */
    CALL_AT(0x76A66,FUN_C54E,4,15,0,0); /* 131:0x76A66 */
    CALL_AT(0x76A72,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_F1); /* 131:0x76A72 */

    if (WORD_REF(g_C43E)!=NEUTRAL_PLAYER) { /* 131:0x76A78, 131:0x76A7D */
        CALL_AT(0x76A93,FUN_CA11,0x28,0xA8, /* 131:0x76A93 */
          F572_WORD(0x9ECB+F572_WORD(WORD_REF(g_C43E)*PLAYER_RECORD_BYTES)));
    } else if (classification!=F572_NEUTRAL_CLASS_NONE && WORD_REF(_combat_attacker_player)==NEUTRAL_PLAYER) { /* 131:0x76A9D, 131:0x76AA1, 131:0x76AA3, 131:0x76AA8 */
        t=classification==F572_NEUTRAL_CLASS_FANTASTIC ? 0x5700 : 0x5709; /* 131:0x76AAA, 131:0x76AAE, 131:0x76AB0, 131:0x76AB5 */
        CALL_AT(0x76AC1,FUN_CA11,0x28,0xA8,t); /* 131:0x76AC1 */
    } else {
        CALL_AT(0x76AD7,FUN_CA11,0x28,0xA8,0xC40A); /* 131:0x76AD7 */
    }
    goto COMMON;                            /*  131:0x76ADF */

MODE5:
    t=SX8(FAR_BYTE(g_9CC0,F572_WORD(WORD_REF(g_9286)*0x18)+4)); /* 131:0x76AE2, 131:0x76AEA, 131:0x76AF0, 131:0x76AF4 */
    t=TABLE_WORD(g_4AB4,F572_WORD(t<<1)); /* 131:0x76AF9 */
    CALL_AT(0x76B01,FUN_6637,WORD_REF(g_BFBC),t); /* 131:0x76B01 */

    di=0;                                   /*  131:0x76B08 */
    found_space=0;                          /*  131:0x76B0A */
    si=0; /* 131:0x76B0F */
    for (;;) { /* 131:0x76B11 */
        CALL_AT(0x76B2B,FUN_6699,WORD_REF(g_BFBC)); /* 131:0x76B2B */
        if (!(F572_SIGNED_WORD(AX)>F572_SIGNED_WORD(si))) break; /* 131:0x76B31, 131:0x76B33 */
        if (B(WORD_REF(g_BFBC)+di)==0x20) { /* 131:0x76B19, 131:0x76B1C */
            found_space=1;                  /*  131:0x76B1E */
            break; /* 131:0x76B23 */
        }
        di=F572_WORD(di+1); /* 131:0x76B25 */
        si=F572_WORD(si+1); /* 131:0x76B26 */
    }
    di=F572_WORD(di+1);                           /*  131:0x76B35 */
    if (found_space==0) di=0;              /*  131:0x76B36-131:0x76B3C */
    t=F572_BYTE(B(WORD_REF(g_BFBC)+di)+0xE0); /* 131:0x76B44, 131:0x76B46 */
    B(WORD_REF(g_BFBC)+di)=F572_BYTE(t);                  /*  131:0x76B4E */

    /*  C43E itself, unlike the other fills. */
    for (si=1; F572_SIGNED_WORD(si)<5; si=F572_WORD(si+1)) /* 131:0x76B50, 131:0x76B67, 131:0x76B6A, 131:0x76B66 */ /*  131:0x76B50-131:0x76B6A */
        scratch(si)=TABLE_BYTE(g_56E7,F572_WORD(WORD_REF(g_C43E)<<2)+si); /* 131:0x76B5F, 131:0x76B63 */

    CALL_AT(0x76B74,FUN_C6BD,4,P(-6)); /* 131:0x76B74 */
    CALL_AT(0x76B89,FUN_C54E,4,15,0,0); /* 131:0x76B89 */
    CALL_AT(0x76B95,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_F1); /* 131:0x76B95 */
    CALL_AT(0x76BA9,FUN_CA11,0x28,0xA7,F572_WORD(WORD_REF(g_BFBC)+di)); /* 131:0x76BA9 */
    /*  131:0x76BB1 jumps to the immediately following block. */

COMMON:
    for (si=1; F572_SIGNED_WORD(si)<5; si=F572_WORD(si+1)) { /* 131:0x76BB3, 131:0x76BD7, 131:0x76BDA, 131:0x76BD6 */ /*  131:0x76BB3-131:0x76BDA */
        t=SX8(TABLE_BYTE(g_9EE0,F572_WORD(WORD_REF(g_BD8C)*PLAYER_RECORD_BYTES))); /* 131:0x76BC2, 131:0x76BC6 */
        scratch(si)=TABLE_BYTE(g_56E7,F572_WORD(t<<2)+si); /* 131:0x76BCF, 131:0x76BD3 */
    }
    CALL_AT(0x76BE4,FUN_C6BD,4,P(-6)); /* 131:0x76BE4 */
    CALL_AT(0x76BF9,FUN_C54E,4,15,0,0); /* 131:0x76BF9 */
    CALL_AT(0x76C05,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_F1); /* 131:0x76C05 */
    CALL_AT(0x76C1F,FUN_CA11,0x116,0xA7, /* 131:0x76C1F */
      F572_WORD(0x9ECB+F572_WORD(WORD_REF(g_BD8C)*PLAYER_RECORD_BYTES)));

    CALL_AT(0x76C29,FUN_7724C); /* 131:0x76C29 */
    if (WORD_REF(g_BDB4)==F572_BDB4_UNKNOWN_1) /* 131:0x76C2C, 131:0x76C31 */
        CALL_AT(0x76C33,FUN_7C326); /* 131:0x76C33 */

    CALL_AT(0x76C53,FUN_F4D3,0xC6,0,0,0,0x37,0,0,0x0B); /* 131:0x76C53 */

    if (WORD_REF(g_C406)!=F572_C406_UNKNOWN_1) goto FALLBACK;         /*  131:0x76C5B */
    if (WORD_REF(g_C432)!=F572_C432_UNKNOWN_0) goto FALLBACK;         /*  131:0x76C65 */
    if (WORD_REF(g_C582)==F572_ACTIVE_UNIT_NONE) goto FALLBACK;    /*  131:0x76C6F */

    if (SX8(BU8(WORD_REF(g_C582),F572_BU_FIELD_controller_idx))!=WORD_REF(g_C436)) { /* 131:0x76C87, 131:0x76C8B, 131:0x76C8C, 131:0x76C90 */
        CALL_AT(0x76C94,FUN_76D57); /* 131:0x76C94 */
        goto COUNTERS;                      /*  131:0x76C97 via 131:0x76CFA */
    }
    if (WORD_REF(g_C79A)!=F572_C79A_UNKNOWN_1) goto COUNTERS; /* 131:0x76C99, 131:0x76C9E */

    scratch(0)=F572_TEXT_COLOR_UNKNOWN_E3;                         /*  131:0x76CA0 */
    scratch(1)=F572_TEXT_COLOR_UNKNOWN_F3;                         /*  131:0x76CA4 */
    CALL_AT(0x76CAF,FUN_C6BD,0,P(-6)); /* 131:0x76CAF */
    CALL_AT(0x76CBA,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_E3); /* 131:0x76CBA */
    CALL_AT(0x76CCD,FUN_C54E,0,15,0,0); /* 131:0x76CCD */
    CALL_AT(0x76CD9,FUN_C63A,1); /* 131:0x76CD9 */
    CALL_AT(0x76CF2,FUN_E3D1,0x54,0xA7,0x3A,0x5711,0); /* 131:0x76CF2 */
    goto COUNTERS;                          /*  131:0x76CFA */

FALLBACK:
    CALL_AT(0x76CFE,FUN_76D57); /* 131:0x76CFE */

COUNTERS:
    AX=F572_WORD(WORD_REF(g_7088)+1); /* 131:0x76D01, 131:0x76D04 */
    WORD_REF(g_7088)=AX;                           /*  131:0x76D05 */
    if (F572_SIGNED_WORD(WORD_REF(g_7088))>5) WORD_REF(g_7088)=0; /* 131:0x76D08, 131:0x76D0D, 131:0x76D0F */ /*  131:0x76D0F */

    AX=F572_WORD(WORD_REF(g_708A)+1); /* 131:0x76D15, 131:0x76D18 */
    WORD_REF(g_708A)=AX;                           /*  131:0x76D19 */
    if (F572_SIGNED_WORD(WORD_REF(g_708A))>7) WORD_REF(g_708A)=0; /* 131:0x76D1C, 131:0x76D21, 131:0x76D23 */ /*  131:0x76D23 */

    AX=F572_WORD(WORD_REF(g_7080)+1); /* 131:0x76D29, 131:0x76D2C */
    WORD_REF(g_7080)=AX;                           /*  131:0x76D2D */
    if (F572_SIGNED_WORD(WORD_REF(g_7080))>2) WORD_REF(g_7080)=0; /* 131:0x76D30, 131:0x76D35, 131:0x76D37 */ /*  131:0x76D37 */

    AX=F572_WORD(WORD_REF(g_707A)+1); /* 131:0x76D3D, 131:0x76D40 */
    WORD_REF(g_707A)=AX;                           /*  131:0x76D41 */
    if (F572_SIGNED_WORD(WORD_REF(g_707A))>4) WORD_REF(g_707A)=0; /* 131:0x76D44, 131:0x76D49, 131:0x76D4B */ /*  131:0x76D4B */

    /*  131:0x76D51-131:0x76D56: restore DI/SI/frame/BP, RETF. */
    return AX; /* 131:0x76D56 */
}
#undef table_base
#undef classification
#undef found_space
#undef x_base
#undef scratch


uint16_t __far FUN_06DC3(void)
{
    /*  131:0x6DC3-131:0x6DD2: BP frame, wrapping DEC, unsigned JA, CS jump table. */
    uint16_t selector=WORD_REF(g_9C8E); /* 131:0x6DC6 */
    uint16_t k=F572_WORD(selector-1); /* 131:0x6DCA */
    if (k>4) goto DEFAULT; /* 131:0x6DCB, 131:0x6DCE */

    switch (selector) { /* 131:0x6DD0, 131:0x6DD2 */
    case F572_PAGE_FX_UNKNOWN_1: /* 131:0x6DD7 */
        CALL_AT(0x6DD7,FUN_11C93); /* 131:0x6DD7 */
        break; /* 131:0x6DDC */

    case F572_PAGE_FX_UNKNOWN_2: /* 131:0x6DDE */
        CALL_AT(0x6DDE,FUN_225C1); /* 131:0x6DDE */
        CALL_AT(0x6DE5,FUN_06E70); /* 131:0x6DE5 */
        break; /* 131:0x6DE8 */

    case F572_PAGE_FX_UNKNOWN_3: /* 131:0x6DEA */
        CALL_AT(0x6DEA,FUN_F818); /* 131:0x6DEA */
        CALL_AT(0x6DEF,FUN_11964); /* 131:0x6DEF */
        break; /* 131:0x6DF4 */

    case F572_PAGE_FX_UNKNOWN_4: /* 131:0x6DFD */
        CALL_AT(0x6E10,FUN_10731, /* 131:0x6E10 */
          WORD_REF(g_9996),WORD_REF(g_9994),WORD_REF(g_9992),F572_WORD(WORD_REF(g_998E)+0x190));
        break; /* 131:0x6E18 */

    case F572_PAGE_FX_UNKNOWN_5: /* 131:0x6DF6 */
        CALL_AT(0x6DF6,FUN_F818); /* 131:0x6DF6 */
        break; /* 131:0x6DFB */
    }
    goto EXIT; /* 131:0x6DDC, 131:0x6DE8, 131:0x6DF4, 131:0x6E18, 131:0x6DFB */

DEFAULT:
    CALL_AT(0x6E1A,FUN_F818); /* 131:0x6E1A */
    CALL_AT(0x6E1F,FUN_225C1); /* 131:0x6E1F */

EXIT:
    WORD_REF(g_9C8E)=0;                            /*  131:0x6E26 */
    /*  131:0x6E2C-131:0x6E2D: restore BP, RETF. */
    return AX; /* 131:0x6E2D */
}


#define cur L16(-2)
#define max L16(-4)
#define extra L16(-6)
uint16_t __far FUN_774FB(void)
{
    /*  131:0x774FB-131:0x77502: six local bytes, save SI/DI. */
    uint16_t si,di,t;

    CALL_AT(0x77503,FUN_D7E27); /* 131:0x77503 */
    CALL_AT(0x77508,FUN_D65CA); /* 131:0x77508 */
    CALL_AT(0x7750D,FUN_D663D); /* 131:0x7750D */
    CALL_AT(0x77512,Update_Sees_Illusions); /* 131:0x77512 */

    si=0; /* 131:0x77517 */
    while (F572_SIGNED_WORD(si)<F572_SIGNED_WORD(WORD_REF(_combat_total_unit_count))) { /* 131:0x77706, 131:0x7770A, 131:0x7770C */
        if (BU8(si,F572_BU_FIELD_status)!=BUS_ACTIVE) goto NEXT;      /*  status, 131:0x77529 */

        cur=SX8(BU8(si,F572_BU_FIELD_Cur_Figures));               /*  131:0x77540-131:0x77545 */
        max=SX8(BU8(si,F572_BU_FIELD_Max_Figures));               /*  131:0x77555-131:0x7755A */

        t=BU16(si,F572_BU_FIELD_unit_idx); /* 131:0x7756A */
        t=ZX8(UR8(t,F572_UNIT_FIELD_type)); /* 131:0x77578, 131:0x7757C */
        if (t==FAR_WORD(((uint8_t far *)_SPELL_DATA),0x0FBC)) {         /*  131:0x77582 */
            cur=1;                          /*  131:0x77589, local */
            max=1;                          /*  131:0x7758E, local */
        }

        BU16(si,F572_BU_FIELD_Image_Effect)=F509_IE_NONE;                     /*  131:0x775A0: Image_Effect */
        CALL_AT(0x775A7,FUN_7B9EA,si); /* 131:0x775A7 */
        CALL_AT(0x775AE,FUN_7C12F,si); /* 131:0x775AE */
        extra=CALL_AT(0x775B5,FUN_7BFC0,si); /* 131:0x775B5 */ /*  frame store 131:0x775BB */
        CALL_AT(0x775BF,FUN_7BE3B,si); /* 131:0x775BF */

        di=0; /* 131:0x775C5 */
        while (F572_SIGNED_WORD(di)<F572_SIGNED_WORD(cur)) { /* 131:0x77697, 131:0x7769A, 131:0x7769C */
            CALL_AT(0x7768E,FUN_D79CA, /* 131:0x7768E */
              BU16(si,F572_BU_FIELD_bufpi),
              BU16(si,F572_BU_FIELD_cgx),BU16(si,F572_BU_FIELD_cgy),
              BU16(si,F572_BU_FIELD_target_cgx),BU16(si,F572_BU_FIELD_target_cgy),
              BU16(si,F572_BU_FIELD_move_anim_ctr),
              di,max,SX8(BU8(si,F572_BU_FIELD_controller_idx)),
              BU16(si,F572_BU_FIELD_outline_magic_realm),BU16(si,F572_BU_FIELD_gibs),
              BU16(si,F572_BU_FIELD_Moving),BU16(si,F572_BU_FIELD_Atk_FigLoss),0);
            di=F572_WORD(di+1);                   /*  131:0x77696 */
        }

        if (extra!=F572_WORD(F509_FX_NONE)) {                 /*  131:0x7769F  160:= */
#if BUILD == CP160
            /* extra is 0x7BFC0's overlay mask; each set bit draws its overlay. A hidden
               invisible unit draws only Web. Nothing in [0x776A5,0x77705) writes a record. */
            if (BU16(si,F572_BU_FIELD_Image_Effect)==F509_IE_INVISIBLE_HIDDEN) { /* 160:0x776B0..0x776B5 */
                if (!(extra & F509_CP_FX_WEB_BIT)) goto NEXT; /* 160:0x776B7..0x776BB */
                di=F509_FX_WEB;                              /* 160:0x776BD */
            } else
                di=0;                                        /* 160:0x776C2 */
            /* One argument block, 160:0x776C4..0x776D7: cgx, cgy, target_cgx, target_cgy,
               move_anim_ctr and a sixth word rewritten before each call; ADD SP,0xC at 160:0x776E0. */
            while (F572_SIGNED_WORD(di)<=F509_FX_WEB) {      /* 160:0x776DB..0x776DE */
                if (extra & (1u<<di))                        /* 160:0x776EC..0x776F6 */
                    CALL_AT(0x776FD,FUN_D7D7F,               /* sixth word 160:0x776FA; call 160:0x776FD */
                      BU16(si,F572_BU_FIELD_cgx),BU16(si,F572_BU_FIELD_cgy),
                      BU16(si,F572_BU_FIELD_target_cgx),BU16(si,F572_BU_FIELD_target_cgy),
                      BU16(si,F572_BU_FIELD_move_anim_ctr),di);
                di=F572_WORD(di+1);                          /* 160:0x77702..0x77703 */
            }
#else
            CALL_AT(0x776FD,FUN_D7D7F, /* 131:0x776FD */
              BU16(si,F572_BU_FIELD_cgx),BU16(si,F572_BU_FIELD_cgy),
              BU16(si,F572_BU_FIELD_target_cgx),BU16(si,F572_BU_FIELD_target_cgy),
              BU16(si,F572_BU_FIELD_move_anim_ctr),extra);
#endif
        }

NEXT:
        si=F572_WORD(si+1);                       /*  131:0x77705 */
    }

    CALL_AT(0x7770F,FUN_D7ED5); /* 131:0x7770F */
    CALL_AT(0x77714,FUN_D78AA); /* 131:0x77714 */
    CALL_AT(0x77719,FUN_D66B0); /* 131:0x77719 */
    CALL_AT(0x7771E,FUN_49897); /* 131:0x7771E */

    /*  131:0x77723-131:0x77728: restore DI/SI/frame/BP, RETF. */
    return AX; /* 131:0x77728 */
}
#undef cur
#undef max
#undef extra


uint16_t __far FUN_76D57(void)
{
    /*  131:0x76D57-131:0x76D5E: twenty local bytes, save SI/DI. */
    uint16_t si,di,t;

    if (WORD_REF(g_C582)==F572_ACTIVE_UNIT_NONE) goto NO_ACTIVE;   /*  131:0x76D5F */

    CALL_AT(0x76DA8,FUN_D7E43, /* 131:0x76DA8 */
      BU16(WORD_REF(g_C582),F572_BU_FIELD_bufpi),2,
      SX8(BU8(WORD_REF(g_C582),F572_BU_FIELD_controller_idx)),
      BU16(WORD_REF(g_C582),F572_BU_FIELD_outline_magic_realm),0);

    CALL_AT(0x76DC2,FUN_7B90E,BU16(WORD_REF(g_C582),F572_BU_FIELD_Image_Effect)); /* 131:0x76DC2 */

    t=BU16(WORD_REF(g_C582),F572_BU_FIELD_unit_idx); /* 131:0x76DD6 */
    t=ZX8(UR8(t,F572_UNIT_FIELD_type)); /* 131:0x76DE4, 131:0x76DE8 */
    if ((UT_WORD(t,Abilities) & UA_INVISIBILITY)!=0) /* 131:0x76DF1, 131:0x76DF7 */
        CALL_AT(0x76E01,FUN_15FEC,WORD_REF(g_998C),1); /* 131:0x76E01 */

    L16(-0x0C)=BU16(WORD_REF(g_C582),F572_BU_FIELD_unit_idx);         /*  131:0x76E1A */
    L16(-0x0E)=ZX8(UR8(L16(-0x0C),F572_UNIT_FIELD_type));      /*  131:0x76E30 */

    si=0x54; /* 131:0x76E33 */
    di=0xAD; /* 131:0x76E36 */
    CALL_AT(0x76E4D,FUN_16368, /* 131:0x76E4D */
      WORD_REF(g_998C),P(-4),P(-6),P(-8),P(-0x0A));

    si=F572_WORD(si+F572_WORD(F572_HALF(F572_WORD(0x20-L16(-8)))-L16(-4))); /* 131:0x76E55, 131:0x76E58, 131:0x76E5B, 131:0x76E5C, 131:0x76E5E, 131:0x76E60, 131:0x76E67 */
    di=F572_WORD(di+F572_WORD(F572_HALF(F572_WORD(0x19-L16(-0x0A)))-L16(-6))); /* 131:0x76E69, 131:0x76E6C, 131:0x76E6F, 131:0x76E70, 131:0x76E72, 131:0x76E74, 131:0x76E7B */
                                            /*  131:0x76E55-131:0x76E7B */
    CALL_AT(0x76E81,FUN_15FD4,WORD_REF(g_998C)); /* 131:0x76E81 */
    CALL_AT(0x76E8D,FUN_152D2,si,di,WORD_REF(g_998C)); /* 131:0x76E8D */
    CALL_AT(0x76E97,FUN_77379); /* 131:0x76E97 */

    L8(-0x14)=F572_TEXT_COLOR_UNKNOWN_E3;                         /*  131:0x76E9A */
    L8(-0x13)=F572_TEXT_COLOR_UNKNOWN_F3;                         /*  131:0x76E9E */
    CALL_AT(0x76EA9,FUN_C6BD,0,P(-0x14)); /* 131:0x76EA9 */
    CALL_AT(0x76EB4,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_E3); /* 131:0x76EB4 */
    CALL_AT(0x76EC7,FUN_C54E,0,15,0,0); /* 131:0x76EC7 */
    CALL_AT(0x76ED3,FUN_C662,1); /* 131:0x76ED3 */

    L16(-0x10)=SX8(UR8(L16(-0x0C),F572_UNIT_FIELD_owner_idx));      /*  131:0x76EEB */
    L16(-2)=SX8(UR8(L16(-0x0C),F572_UNIT_FIELD_Hero_Slot));         /*  131:0x76F00 */

    if (L16(-2)!=F572_WORD(F572_HERO_SLOT_NONE)) { /* 131:0x76F03, 131:0x76F07 */
        t=F572_WORD(0x9F42 /* 131:0x76F09, 131:0x76F0F, 131:0x76F18, 131:0x76F1B, 131:0x76F1D, 131:0x76F21 */
              +F572_WORD(L16(-0x10)*PLAYER_RECORD_BYTES)
              +F572_WORD(L16(-2)*0x1C));
    } else {
        t=UT_WORD(L16(-0x0E),name); /* 131:0x76F24, 131:0x76F2E */
    }

    CALL_AT(0x76F36,FUN_6637,WORD_REF(g_BFBC),t); /* 131:0x76F36 */
    CALL_AT(0x76F49,FUN_CA11,0x70,0xA7,WORD_REF(g_BFBC)); /* 131:0x76F49 */
    CALL_AT(0x76F5D,FUN_13913,0x75,0xC2,WORD_REF(g_C7B0)); /* 131:0x76F5D */
    CALL_AT(0x76F73,FUN_77729,WORD_REF(g_C582),0x76,0xC3); /* 131:0x76F73 */
    goto RETURN;                            /*  131:0x76F76 */

NO_ACTIVE:
    CALL_AT(0x76F81,FUN_13D2C,WORD_REF(g_D13C),1); /* 131:0x76F81 */
    CALL_AT(0x76F90,FUN_13BBB,WORD_REF(g_D13C),WORD_REF(g_998C)); /* 131:0x76F90 */
    CALL_AT(0x76F9F,FUN_13D2C,WORD_REF(g_D13C),WORD_REF(g_7088)); /* 131:0x76F9F */

    si=0x52; /* 131:0x76FA6 */
    di=0xAA; /* 131:0x76FA9 */
    CALL_AT(0x76FC0,FUN_16368, /* 131:0x76FC0 */
      WORD_REF(g_998C),P(-4),P(-6),P(-8),P(-0x0A));

    si=F572_WORD(si+F572_WORD(F572_HALF(F572_WORD(0x20-L16(-8)))-L16(-4))); /* 131:0x76FC8, 131:0x76FD1, 131:0x76FDA */
    di=F572_WORD(di+F572_WORD(F572_HALF(F572_WORD(0x19-L16(-0x0A)))-L16(-6))); /* 131:0x76FDC, 131:0x76FE5, 131:0x76FEE */
                                            /*  131:0x76FC8-131:0x76FEE */
    CALL_AT(0x76FF6,FUN_1530B,si,di,WORD_REF(g_998C)); /* 131:0x76FF6 */

    L8(-0x14)=F572_TEXT_COLOR_UNKNOWN_E3;                         /*  131:0x76FFE */
    L8(-0x13)=F572_TEXT_COLOR_UNKNOWN_F3;                         /*  131:0x77002 */
    CALL_AT(0x7700D,FUN_C6BD,0,P(-0x14)); /* 131:0x7700D */
    CALL_AT(0x77018,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_E3); /* 131:0x77018 */
    CALL_AT(0x7702B,FUN_C54E,0,15,0,0); /* 131:0x7702B */
    CALL_AT(0x77037,FUN_C662,1); /* 131:0x77037 */

    CALL_AT(0x77049,FUN_CC63,0x73,0xAC,0x573E); /* 131:0x77049 */
    CALL_AT(0x7705D,FUN_CC63,0x73,0xB2,0x5743); /* 131:0x7705D */
    CALL_AT(0x77071,FUN_CC63,0x73,0xB8,0x5749); /* 131:0x77071 */
    CALL_AT(0x77085,FUN_CC63,0x73,0xBE,0x5750); /* 131:0x77085 */

RETURN:
    /*  131:0x7708A ADD SP,6 is the final call's cleanup on either arm, */
    /*  already represented by CALL_AT(). */
    /*  131:0x7708D-131:0x77092: restore DI/SI/frame/BP, RETF. */
    return AX; /* 131:0x77092 */
}


uint16_t __far FUN_77093(void)
{
    /*  BP frame; no allocated local bytes. */
    uint16_t t;

    if (WORD_REF(g_C432)==F572_C432_UNKNOWN_1) {                     /*  131:0x77096 */
        CALL_AT(0x770A4,FUN_13D2C,WORD_REF(g_C57A),0); /* 131:0x770A4 */
        CALL_AT(0x770B7,FUN_13913,0xAA,0xB2,WORD_REF(g_C57A)); /* 131:0x770B7 */
        CALL_AT(0x770CB,FUN_13913,0x90,0xA8,WORD_REF(g_C42E)); /* 131:0x770CB */
        CALL_AT(0x770DF,FUN_13913,0xAA,0xA8,WORD_REF(g_C42C)); /* 131:0x770DF */
        CALL_AT(0x770F3,FUN_13913,0xAA,0xBC,WORD_REF(g_C42A)); /* 131:0x770F3 */
        CALL_AT(0x77107,FUN_13913,0x90,0xB2,WORD_REF(g_C424)); /* 131:0x77107 */
        t=WORD_REF(g_C426); /* 131:0x7710F */
        goto LAST;                          /*  131:0x77113 -> 131:0x7723A */
    }

    if (F572_SIGNED_BYTE(BU8(WORD_REF(g_C582),F572_BU_FIELD_movement_points))<=0) goto CHECK_C438; /*  131:0x77124 */
    if (BU8(WORD_REF(g_C582),F572_BU_FIELD_mana)>=3) goto FIRST_ENABLED; /*  131:0x77139 unsigned */

    CALL_AT(0x77144,FUN_7458C,WORD_REF(g_C582)); /* 131:0x77144 */
    if (AX==1) goto FIRST_ENABLED; /* 131:0x7714A, 131:0x7714D */
    if (F572_SIGNED_BYTE(BU8(WORD_REF(g_C582),F572_BU_FIELD_Item_Charges))>0) goto FIRST_ENABLED; /* 131:0x7715D, 131:0x77162 */

CHECK_C438:
    if (WORD_REF(g_C438)!=F572_C438_UNKNOWN_1) { /* 131:0x77164, 131:0x77169 */
        t=WORD_REF(g_C42E); /* 131:0x7717F */
        goto FIRST_OUTPUT; /* Native fallthrough7717F to77183 expressed as structured routing; 131:0x7717F, 131:0x77183. */
    }

FIRST_ENABLED:
    CALL_AT(0x77172,FUN_13D2C,WORD_REF(g_C580),0); /* 131:0x77172 */
    t=WORD_REF(g_C580); /* 131:0x77179 */ /*  postcall reload */

FIRST_OUTPUT:
    CALL_AT(0x7718B,FUN_13913,0x90,0xA8,t); /* 131:0x7718B */
    CALL_AT(0x7719A,FUN_13D2C,WORD_REF(g_C57E),0); /* 131:0x7719A */
    CALL_AT(0x771AD,FUN_13913,0xAA,0xA8,WORD_REF(g_C57E)); /* 131:0x771AD */
    CALL_AT(0x771BC,FUN_13D2C,WORD_REF(g_C57C),0); /* 131:0x771BC */
    CALL_AT(0x771CF,FUN_13913,0xAA,0xBC,WORD_REF(g_C57C)); /* 131:0x771CF */

    if (F572_SIGNED_WORD(WORD_REF(g_C7C6))>0) {                /*  131:0x771D7 */
        CALL_AT(0x771E5,FUN_13D2C,WORD_REF(g_C576),0); /* 131:0x771E5 */
        t=WORD_REF(g_C576); /* 131:0x771EC */
    } else {
        t=WORD_REF(g_C424); /* 131:0x771F2 */
    }
    CALL_AT(0x771FE,FUN_13913,0x90,0xB2,t); /* 131:0x771FE */

    CALL_AT(0x7720D,FUN_13D2C,WORD_REF(g_C57A),0); /* 131:0x7720D */
    CALL_AT(0x77220,FUN_13913,0xAA,0xB2,WORD_REF(g_C57A)); /* 131:0x77220 */
    CALL_AT(0x7722F,FUN_13D2C,WORD_REF(g_C578),0); /* 131:0x7722F */
    t=WORD_REF(g_C578); /* 131:0x77236 */

LAST:
    CALL_AT(0x77242,FUN_13913,0x90,0xBC,t); /* 131:0x77242 */
    /*  131:0x7724A-131:0x7724B: restore BP, RETF. */
    return AX; /* 131:0x7724B */
}


uint16_t __far FUN_7724C(void)
{
    /*  Sixteen local bytes; save SI. */
    uint16_t si;

    L8(-0x10)=F572_TEXT_COLOR_UNKNOWN_E3;                         /*  131:0x77253 */
    L8(-0x0F)=F572_TEXT_COLOR_UNKNOWN_F3;                         /*  131:0x77257 */
    CALL_AT(0x77262,FUN_C6BD,0,P(-0x10)); /* 131:0x77262 */
    CALL_AT(0x7726D,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_E3); /* 131:0x7726D */
    CALL_AT(0x77280,FUN_C54E,0,15,0,0); /* 131:0x77280 */

    CALL_AT(0x7729E,FUN_CA4C,0xEC,0xAC, /* 131:0x7729E */
      TABLE_WORD(g_9F16,F572_WORD(WORD_REF(g_BD8C)*PLAYER_RECORD_BYTES)));
    CALL_AT(0x772B2,FUN_CC63,0xC8,0xAC,0x5758); /* 131:0x772B2 */

    CALL_AT(0x772D0,FUN_CA4C,0xEC,0xB5, /* 131:0x772D0 */
      TABLE_WORD(g_A126,F572_WORD(WORD_REF(g_BD8C)*PLAYER_RECORD_BYTES)));
    CALL_AT(0x772E4,FUN_CC63,0xC8,0xB5,0x575F); /* 131:0x772E4 */

    si=CALL_AT(0x772F0,FUN_84EAD,WORD_REF(g_BD8C)); /* 131:0x772F0 */
    CALL_AT(0x77301,FUN_5CD0,si,P(-6),10); /* 131:0x77301 */
    CALL_AT(0x77315,FUN_CC63,0xC8,0xBE,0x5765); /* 131:0x77315 */

    if (F572_SIGNED_WORD(si)<10) {                       /*  131:0x7731D */
        L8(-0x0C)=0x30;                     /*  131:0x77322 */
        L8(-0x0B)=0x2E;                     /*  131:0x77326 */
        L8(-0x0A)=L8(-6);                   /*  131:0x7732D */
        L8(-9)=0x78;                        /*  131:0x77330 */
        L8(-8)=0;                           /*  131:0x77334 */
    } else {
        L8(-0x0C)=L8(-6);                   /*  131:0x7733D */
        L8(-0x0B)=0x78;                     /*  131:0x77340 */
        L8(-0x0A)=0;                        /*  131:0x77344 */
        if (L8(-5)!=0x30) { /* 131:0x77348, 131:0x7734C */
            L8(-0x0B)=0x2E;                 /*  131:0x7734E */
            L8(-0x0A)=L8(-5);               /*  131:0x77355 */
            L8(-9)=0x78;                    /*  131:0x77358 */
            L8(-8)=0;                       /*  131:0x7735C */
        }
    }

    CALL_AT(0x7736C,FUN_C9DC,0xEC,0xBE,P(-0x0C)); /* 131:0x7736C */
    /*  131:0x77374-131:0x77378: restore SI/frame/BP, RETF. */
    return AX; /* 131:0x77378 */
}


uint16_t __far FUN_77379(void)
{
    /*  Six local bytes; save SI/DI. */
    uint16_t si,di;

    L8(-6)=F572_TEXT_COLOR_UNKNOWN_E3;                            /*  131:0x77381 */
    L8(-5)=F572_TEXT_COLOR_UNKNOWN_F3;                            /*  131:0x77385 */
    CALL_AT(0x77390,FUN_C6BD,0,P(-6)); /* 131:0x77390 */
    CALL_AT(0x7739B,FUN_C62F,F572_TEXT_COLOR_UNKNOWN_E3); /* 131:0x7739B */
    CALL_AT(0x773AE,FUN_C54E,0,15,0,0); /* 131:0x773AE */

    si=CALL_AT(0x773BA,FUN_7C1EE,WORD_REF(g_C582)); /* 131:0x773BA */
    if (si!=F572_WORD(F572_STAT_ICON_NONE)) { /* 131:0x773C2, 131:0x773C5 */
        di=SX8(BU8(WORD_REF(g_C582),F572_BU_FIELD_melee)); /* 131:0x773D5, 131:0x773D8, 131:0x773D9 */
        CALL_AT(0x773E4,FUN_CA4C,0x7E,0xAE,di); /* 131:0x773E4 */
        CALL_AT(0x773FC,FUN_13913,0x80,0xAC,TABLE_WORD(g_C5A8,F572_WORD(si<<1))); /* 131:0x773FC */
    }

    si=CALL_AT(0x77408,FUN_7C256,WORD_REF(g_C582)); /* 131:0x77408 */
    if (si!=F572_WORD(F572_STAT_ICON_NONE)) { /* 131:0x77410, 131:0x77413 */
        di=SX8(BU8(WORD_REF(g_C582),F572_BU_FIELD_ranged)); /* 131:0x77423, 131:0x77427, 131:0x77428 */
        CALL_AT(0x77433,FUN_CA4C,0x7E,0xB5,di); /* 131:0x77433 */
        CALL_AT(0x7744B,FUN_13913,0x80,0xB3,TABLE_WORD(g_C5A8,F572_WORD(si<<1))); /* 131:0x7744B */
    }

    if (BU8(WORD_REF(g_C582),F572_BU_FIELD_movement_points)!=0) {              /*  131:0x77461 */
        CALL_AT(0x77488,FUN_743C3,0x7E,0xBC, /* 131:0x77488 */
          SX8(BU8(WORD_REF(g_C582),F572_BU_FIELD_movement_points)),1);
    } else {
        CALL_AT(0x774AE,FUN_CA4C,0x7E,0xBC, /* 131:0x774AE */
          SX8(BU8(WORD_REF(g_C582),F572_BU_FIELD_movement_points)));
    }

    L16(-2)=CALL_AT(0x774BA,FUN_75B58,WORD_REF(g_C582)); /* 131:0x774BA */ /*  store 131:0x774C0 */
    si=0; /* 131:0x774C3 */
    if (L16(-2)==F544_MOVE_KIND_UNKNOWN_2) si=1; /* 131:0x774C5, 131:0x774C9, 131:0x774CB */
    if (L16(-2)==F544_MOVE_KIND_UNKNOWN_4 || L16(-2)==F544_MOVE_KIND_UNKNOWN_5) si=2; /* 131:0x774CE, 131:0x774D2, 131:0x774D4, 131:0x774D8, 131:0x774DA */

    CALL_AT(0x774ED,FUN_13913,0x80,0xBA,TABLE_WORD(g_C7AA,F572_WORD(si<<1))); /* 131:0x774ED */
    /*  131:0x774F5-131:0x774FA: restore DI/SI/frame/BP, RETF. */
    return AX; /* 131:0x774FA */
}


uint16_t __far FUN_06E70(void)
{
    /*  BP frame; save SI. */
    uint16_t si=0x4B;                            /*  131:0x6E74 */

    while (F572_SIGNED_WORD(si)>=0) { /* 131:0x6EA0, 131:0x6EA2 */
        CALL_AT(0x6E79,FUN_7246); /* 131:0x6E79 */
        CALL_AT(0x6E85,FUN_F3BB,0,0xFF); /* 131:0x6E85 */
        CALL_AT(0x6E8D,FUN_F878,si); /* 131:0x6E8D */
        CALL_AT(0x6E97,FUN_726C,1); /* 131:0x6E97 */
        si=F572_WORD(si-0x19);                    /*  131:0x6E9D */
    }

    /*  Native loop values, with the expected preserved SI: */
    /*  75,50,25,0; next value FFE7 fails the signed test. */
    /*  131:0x6EA4-131:0x6EA6: restore SI/BP, RETF. */
    return AX; /* 131:0x6EA6 */
}


uint16_t __far FUN_7A36B(void)
{
    /*  BP frame; save SI/DI. */
    uint16_t cx=0; /* 131:0x7A370 */
    uint16_t di=WORD_REF(g_C43E); /* 131:0x7A372 */
    uint16_t si=0; /* 131:0x7A376 */
    uint16_t t;

    while (F572_SIGNED_WORD(si)<2) { /* 131:0x7A3C8, 131:0x7A3CB */
        if (F572_SIGNED_WORD(di)<5) {                    /*  131:0x7A37A: no lower bound */
            if (F572_SIGNED_BYTE(B(DSEG_PLAYER_GLOBALS_0+F572_PLAYER_GLOBALS_Crusade+F572_WORD(di*PLAYER_RECORD_BYTES)))>0) /* 131:0x7A388, 131:0x7A38D */
                cx=F572_WORD(cx+1);               /*  131:0x7A38F */
            if (F572_SIGNED_BYTE(B(DSEG_PLAYER_GLOBALS_0+F572_PLAYER_GLOBALS_Holy_Arms+F572_WORD(di*PLAYER_RECORD_BYTES)))>0) /* 131:0x7A399, 131:0x7A39E */
                cx=F572_WORD(cx+1);               /*  131:0x7A3A0 */
            if (F572_SIGNED_BYTE(B(DSEG_PLAYER_GLOBALS_0+F572_PLAYER_GLOBALS_Charm_of_Life+F572_WORD(di*PLAYER_RECORD_BYTES)))>0) /* 131:0x7A3AA, 131:0x7A3AF */
                cx=F572_WORD(cx+1);               /*  131:0x7A3B1 */
            if (F572_SIGNED_BYTE(B(DSEG_PLAYER_GLOBALS_0+F572_PLAYER_GLOBALS_UNKNOWN_02+F572_WORD(di*PLAYER_RECORD_BYTES)))>0) /* 131:0x7A3BB, 131:0x7A3C0 */
                cx=F572_WORD(cx+1);               /*  131:0x7A3C2 */
        }
        di=WORD_REF(g_BD8C);                       /*  131:0x7A3C3, on both passes */
        si=F572_WORD(si+1); /* 131:0x7A3C7 */
    }

    t=FAR_WORD(battlefield,0x14F2); /* 131:0x7A3D1 */
    if (t==BF14F2_UNKNOWN_9 || t==BF14F2_UNKNOWN_10 || t==BF14F2_UNKNOWN_11) /* 131:0x7A3D6, 131:0x7A3D9, 131:0x7A3DB, 131:0x7A3DE, 131:0x7A3E0, 131:0x7A3E3 */
        cx=F572_WORD(cx+1);                       /*  131:0x7A3E7 */

    t=WORD_REF(g_C7C2); /* 131:0x7A3EE */
    if (t==F572_C7C2_UNKNOWN_0 || t==F572_C7C2_UNKNOWN_1 || t==F572_C7C2_UNKNOWN_2) /* 131:0x7A3F1, 131:0x7A3F3, 131:0x7A3F5, 131:0x7A3F8, 131:0x7A3FA, 131:0x7A3FD */
        cx=F572_WORD(cx+1);                       /*  131:0x7A401 */

    if (WORD_REF(g_9284)==COMBAT_STRUCTURE_CITY) { /* 131:0x7A408, 131:0x7A40D */
        if (F572_SIGNED_BYTE(FAR_BYTE(battlefield,0x1584))>0) /* 131:0x7A413, 131:0x7A419 */
            cx=F572_WORD(cx+1);                   /*  131:0x7A41B */
        if (F572_SIGNED_BYTE(FAR_BYTE(battlefield,0x1593))>0) /* 131:0x7A420, 131:0x7A426 */
            cx=F572_WORD(cx+1);                   /*  131:0x7A428 */
    }

    si=0; /* 131:0x7A429 */
    while (F572_SIGNED_WORD(si)<6) { /* 131:0x7A441, 131:0x7A444 */
        if (F572_SIGNED_BYTE(B(DSEG_PLAYER_GLOBALS_0+F572_PLAYER_GLOBALS_Chaos_Surge+F572_WORD(si*PLAYER_RECORD_BYTES)))>0) { /* 131:0x7A436, 131:0x7A43B */
            cx=F572_WORD(cx+1);                   /*  131:0x7A43D */
            break; /* 131:0x7A43E */
        }
        si=F572_WORD(si+1); /* 131:0x7A440 */
    }

    si=0; /* 131:0x7A446 */
    while (F572_SIGNED_WORD(si)<6) { /* 131:0x7A45E, 131:0x7A461 */
        if (F572_SIGNED_BYTE(B(DSEG_PLAYER_GLOBALS_0+PLAYER_GLOBAL_ETERNAL_NIGHT+F572_WORD(si*PLAYER_RECORD_BYTES)))>0) { /* 131:0x7A453, 131:0x7A458 */
            cx=F572_WORD(cx+1);                   /*  131:0x7A45A */
            break; /* 131:0x7A45B */
        }
        si=F572_WORD(si+1); /* 131:0x7A45D */
    }

    AX=cx;                                  /*  131:0x7A463 */
    /*  131:0x7A465 jumps to immediate epilogue. */
    /*  131:0x7A467-131:0x7A46A: restore DI/SI/BP, RETF. */
    return AX; /* 131:0x7A46A */
}


/* ---------------------------------------------------------------- 0x7BE3B (overlay 105 slot 7) */
/* AX is not set on any path. */
void __far FUN_7BE3B(int16_t bu_idx)                              /* si = [bp+6], 131:0x7BE43 */
{
    int16_t ctrl, seen, dist, di;  /* bp-6, bp-0xA, bp-8 */
    uint32_t ench;                 /* bp-4 low, bp-2 high */

    ctrl = (int8_t)_battle_units[bu_idx].controller_idx;                     /* 131:0x7BE46..0x7BE58 */
    ench = _battle_units[bu_idx].enchantments
         | _UNITS[_battle_units[bu_idx].unit_idx].enchantments;              /* 131:0x7BE5B..0x7BE9A */
    seen = 1;                                     /* dead store */ /* 131:0x7BE9D */
    if ((ench & UE_INVISIBILITY) == 0                             /* 131:0x7BEA2..0x7BEB1 */
     && (_battle_units[bu_idx].Abilities & UA_INVISIBILITY) == 0)            /* 131:0x7BEB3..0x7BEC6 */
        return;                                                   /* 131:0x7BEC8 */
    seen = 0;                                                     /* 131:0x7BECB */
    if (ctrl == _combat_defender_player                           /* 131:0x7BED0..0x7BED7 */
     && _attacker_sees_illusions == 1) {                          /* 131:0x7BED9..0x7BEDE */
        seen = 1;                                                 /* 131:0x7BEE0 */
        _battle_units[bu_idx].Image_Effect = F509_IE_INVISIBLE_SEEN;         /* 131:0x7BEE5..0x7BEF2 */
    }
    if (ctrl == _combat_attacker_player                           /* 131:0x7BEF8..0x7BEFF */
     && _defender_sees_illusions == 1) {                          /* 131:0x7BF01..0x7BF06 */
        seen = 1;                                                 /* 131:0x7BF08 */
        _battle_units[bu_idx].Image_Effect = F509_IE_INVISIBLE_SEEN;         /* 131:0x7BF0D..0x7BF1A */
    }
    if (ctrl == g_C436) {                                         /* 131:0x7BF20..0x7BF27 */
        seen = 1;                                                 /* 131:0x7BF29 */
        _battle_units[bu_idx].Image_Effect = F509_IE_INVISIBLE_SEEN;         /* 131:0x7BF2E..0x7BF3B */
    }
    if (seen != 0)                                                /* 131:0x7BF41 */
        return;                                                   /* 131:0x7BF45 */
    _battle_units[bu_idx].Image_Effect = F509_IE_INVISIBLE_HIDDEN;           /* 131:0x7BF47..0x7BF54 */
    for (di = 0; di < _combat_total_unit_count; di++) {           /* 131:0x7BF5A, 0x7BFB3..0x7BFB8 */
        if (_battle_units[di].status != BUS_ACTIVE)                          /* 131:0x7BF5E..0x7BF6B */
            continue;                                             /* 131:0x7BF70 */
        if ((int8_t)_battle_units[di].controller_idx == ctrl)                /* 131:0x7BF72..0x7BF84 */
            continue;                                             /* 131:0x7BF87 */
        dist = Range_To_Battle_Unit(bu_idx, di);                  /* 131:0x7BF89, call 0x7BF8B lcall 03D0:0057, 0x7BF92 */
        if (dist < F509_SEEN_RANGE) {                             /* 131:0x7BF95..0x7BF99, signed */
            seen = 1;                                             /* 131:0x7BF9B */
            _battle_units[bu_idx].Image_Effect = F509_IE_INVISIBLE_SEEN;     /* 131:0x7BFA0..0x7BFAD */
        }
    }
}

/* ---------------------------------------------------------------- 0x7BFC0 (overlay 105 slot 8) */
/* The result is the effect overlay 0x774FB passes to 0xD7D7F; it is never stored in +0x60. */
int16_t __far FUN_7BFC0(int16_t bu_idx)                           /* cx = [bp+6], 131:0x7BFC3 */
{
    if (_battle_units[bu_idx].Combat_Effects & BUE_BLACK_SLEEP)              /* 131:0x7BFC6..0x7BFD9 */
        _battle_units[bu_idx].Image_Effect = F509_IE_BLACK_SLEEP;            /* 131:0x7BFDB..0x7BFE8 */
    if ((_battle_units[bu_idx].Combat_Effects & BUE_WARPED_ATTACK)           /* 131:0x7BFEE..0x7C001 */
     || (_battle_units[bu_idx].Combat_Effects & BUE_WARPED_DEFENSE)          /* 131:0x7C003..0x7C016 */
     || (_battle_units[bu_idx].Combat_Effects & BUE_WARPED_RESIST))          /* 131:0x7C018..0x7C02B */
        _battle_units[bu_idx].Image_Effect = F509_IE_WARPED;                 /* 131:0x7C02D..0x7C03A */
#if BUILD == CP160
    /* Up to here CP 1.60's bytes are 1.31's. 160:0x7C04B..0x7C0E9, 0x7C0F8..0x7C104 and
       0x7C10F..0x7C119 are 1.31's first-match tests, left unreachable. */
    {
        int16_t fx = _battle_units[bu_idx].Combat_Effects & F509_CP_FX_FIRST_SIX;
                                                                  /* 160:0x7C040..0x7C044; JMP 0x7C047 */
        if (_battle_units[bu_idx].Combat_Effects & F509_BUE_MIND_TWIST)      /* 160:0x7C0EA..0x7C0F0 */
            fx |= F509_CP_FX_MIND_TWIST_BIT;                      /* 160:0x7C0F2 */
        if ((_battle_units[bu_idx].Combat_Effects & BUE_WEB)                 /* 160:0x7C105..0x7C10B */
         && (int8_t)_battle_units[bu_idx].Web_HP > 0)                        /* 160:0x7C11A..0x7C11F */
            fx |= F509_CP_FX_WEB_BIT;                             /* 160:0x7C121 */
        if (fx == 0)                                              /* 160:0x7C124..0x7C126 */
            fx = F509_FX_NONE;                                    /* DEC AX; 160:0x7C128 */
        return fx;                                                /* 160:0x7C12D */
    }
#endif
    if (_battle_units[bu_idx].Combat_Effects & BUE_VERTIGO)                  /* 131:0x7C040..0x7C053 */
        return 0;                                                 /* 131:0x7C055..0x7C057 */
    if (_battle_units[bu_idx].Combat_Effects & BUE_CONFUSION)                /* 131:0x7C05A..0x7C06D */
        return 1;                                                 /* 131:0x7C06F..0x7C072 */
    if (_battle_units[bu_idx].Combat_Effects & F509_BUE_WHIRLWIND)           /* 131:0x7C074..0x7C087 */
        return 2;                                                 /* 131:0x7C089..0x7C08C */
    if (_battle_units[bu_idx].Combat_Effects & F325_BUE_MIND_STORM)          /* 131:0x7C08E..0x7C0A1 */
        return 3;                                                 /* 131:0x7C0A3..0x7C0A6 */
    if (_battle_units[bu_idx].Combat_Effects & BUE_SHATTER)                  /* 131:0x7C0A8..0x7C0BB */
        return 4;                                                 /* 131:0x7C0BD..0x7C0C0 */
    if (_battle_units[bu_idx].Combat_Effects & BUE_WEAKNESS)                 /* 131:0x7C0C2..0x7C0D5 */
        return 5;                                                 /* 131:0x7C0D7..0x7C0DA */
    if (_battle_units[bu_idx].Combat_Effects & F509_BUE_MIND_TWIST)          /* 131:0x7C0DD..0x7C0F0 */
        return 6;                                                 /* 131:0x7C0F2..0x7C0F5 */
    if ((_battle_units[bu_idx].Combat_Effects & BUE_WEB)                     /* 131:0x7C0F8..0x7C10B */
     && (int8_t)_battle_units[bu_idx].Web_HP > 0)                            /* 131:0x7C10D..0x7C11F */
        return 7;                                                 /* 131:0x7C121..0x7C124 */
    return F509_FX_NONE;                                          /* 131:0x7C127..0x7C12A */
}

/* ---------------------------------------------------------------- 0x7C12F (overlay 105 slot 9) */
void __far FUN_7C12F(int16_t bu_idx)                              /* si = [bp+6], 131:0x7C137 */
{
    int16_t bob, anim;             /* bp-2, di */

    bob = 0;                                                      /* 131:0x7C13A */
    anim = 0;                                                     /* 131:0x7C13F */
    if (_battle_units[bu_idx].Attribs_1 & USA_UNKNOWN_0200) {                /* 131:0x7C141..0x7C154 */
        bob = 1;                                                  /* 131:0x7C156 */
        anim = FUN_762FB(bu_idx, 0);                              /* 131:0x7C15B, call 0x7C15F lcall 0310:0070, 0x7C166 */
    }
    if ((uint8_t)_UNITS[_battle_units[bu_idx].unit_idx].type
            == *(int16_t __far *)(((uint8_t far *)_SPELL_DATA) + 0x59C)                 /* 131:0x7C168..0x7C192 */
     || (uint8_t)_UNITS[_battle_units[bu_idx].unit_idx].type
            == *(int16_t __far *)(((uint8_t far *)_SPELL_DATA) + 0xCC8))                /* 131:0x7C194..0x7C1BE */
        anim = 1;                                                 /* 131:0x7C1C0 */
    _battle_units[bu_idx].Always_Animate /*+5C*/ = anim;                     /* 131:0x7C1C3..0x7C1D0 */
    _battle_units[bu_idx].Move_Bob /*+62*/ = bob;                            /* 131:0x7C1D4..0x7C1E4 */
}

/* ---------------------------------------------------------------- [0x224B9,0x2253B), resident */
/* The redraw callback. The combat routine installs 0318:0020 (0x767A0) at 0x6B207, 0x6B465 (loop
 * head), 0x6BC9B, 0x6BE50, 0x6BF57, 0x6C000 and 0x6C22F; 0xEBDF8 installs 04F8:0025, the empty
 * routine 0xEBE7B, between FUN_224E9 (0xEBDE7) and FUN_224FC (0xEBE05). */
void __far FUN_224B9(uint16_t cb_off, uint16_t cb_seg, int16_t rate)   /* 0120:9459 */
{
    g_E8AA = cb_seg;                                              /* 131:0x224BC..0x224C5 */
    g_E8A8 = cb_off;                                              /* 131:0x224C8 */
    g_824A = 1;                                                   /* 131:0x224CC */
    if (rate > 0 && rate < F509_CALLBACK_RATE_LIMIT)              /* 131:0x224D2..0x224D9, signed */
        g_825A = rate;                                            /* 131:0x224DB */
    else
        g_825A = F509_CALLBACK_RATE_DEFAULT;                      /* 131:0x224E1 */
}

void __far FUN_224E9(void)                                        /* 0120:9489 */
{
    g_E8A6 = g_E8AA;                                              /* 131:0x224EC..0x224F3 */
    g_E8A4 = g_E8A8;                                              /* 131:0x224EF..0x224F6 */
}

void __far FUN_224FC(void)                                        /* 0120:949C */
{
    g_E8AA = g_E8A6;                                              /* 131:0x224FF..0x22506 */
    g_E8A8 = g_E8A4;                                              /* 131:0x22502..0x22509 */
    g_824A = 1;                                                   /* 131:0x2250D */
}

void __far FUN_22515(void)                                        /* 0120:94B5 */
{
    g_824A = 0;                                                   /* 131:0x22518 */
}

void __far FUN_22520(void)                                        /* 0120:94C0; no far caller */
{
    g_824A = 1;                                                   /* 131:0x22523 */
}

void __far FUN_2252B(void)                                        /* 0120:94CB; no far caller */
{
    if (g_824A != 0)                                              /* 131:0x2252E..0x22533 */
        ((void (__far *)(void))MK_FP(g_E8AA, g_E8A8))();          /* 131:0x22535 lcall [0xE8A8] */
}

/* ---------------------------------------------------------------- combat loop fragments */
/* Two stretches of the loop body of FUN_6B110 (section F399), shown as functions for
 * readability. Locals as in the loop: l_2 [bp-2] the poll result, l_4 [bp-4] the exit flag,
 * l_6 [bp-6] the event flag, l_A / l_C [bp-0xA] / [bp-0xC] the pointer position, l_E [bp-0xE]
 * the grid field (from 0x1E187 at 0x6B6A9), l_2E [bp-0x2E]. */
void FUN_6B110_click(void)
{
    int16_t si;

    if (l_2 != l_E)                                               /* 131:0x6B9FF..0x6BA05 */
        return;                                                   /* 131:0x6BA07 jmp 0x6BA89 */
    g_C406 = 0;                                                   /* 131:0x6BA0A */
    g_9280 = FUN_DB9DC(l_A + 4, l_C + 4);                         /* 131:0x6BA10, call 0x6BA1E lcall 04D0:005C, 0x6BA25 */
    g_927E = FUN_DBA05(l_A + 4, l_C + 4);                         /* 131:0x6BA28, call 0x6BA36 lcall 04D0:0061, 0x6BA3D */
    Combat_Click_Grid_Square(g_C582, g_9280, g_927E);             /* 131:0x6BA40, call 0x6BA4C lcall 02D8:0039, 0x6BA51 */
    for (si = 0; si < _combat_total_unit_count; si++)             /* 131:0x6BA54..0x6BA56, 0x6BA5F..0x6BA64 */
        FUN_7BE3B(si);             /* every index: no status test, no reset, no
                                      Update_Sees_Illusions */    /* 131:0x6BA58, call 0x6BA59 lcall 0348:0043, 0x6BA5E */
    FUN_6D3EE();                                                  /* 131:0x6BA66 */
    g_C79C = 1;                                                   /* 131:0x6BA6B */
    l_2E = FUN_7B750();                                           /* 131:0x6BA71..0x6BA76 */
    if (l_2E != -1) {                                             /* 131:0x6BA79..0x6BA7D */
        l_4 = -1;                                                 /* 131:0x6BA7F */
        l_2 = 0;                                                  /* 131:0x6BA84 */
    }
}

void FUN_6B110_idle(void)
{
    if (l_4 == 0 && l_6 == 0) {                                   /* 131:0x6C2CC..0x6C2D6 */
        Combat_Screen_Draw();                                     /* 131:0x6C2D8 lcall 0318:0020 */
        FUN_755BB();                                              /* 131:0x6C2DD lcall 0310:004D */
        PageFlip_FX();                                            /* 131:0x6C2E2 lcall 0008:0503 */
        FUN_0726C(1);                                             /* 131:0x6C2E7, call 0x6C2EB lcall 0010:002C, 0x6C2F0 */
    }
    l_6 = 0;                                                      /* 131:0x6C2F1 */
    /* 0x6C2F6: the loop test, section F399 */
}

/* ===========================================================================
 * F544 -- MoM 1.31 the combat grid fill FUN_6D3EE (overlay 91 slot 6, far 02D8:003E) and the
 * routines it calls before writing the move targets: Set_Movement_Cost_Map 0x6CB64 (near; D28's
 * name) with its callee FUN_75B58 (far 0310:005C), FUN_6D8B4 (near),
 * Update_Move_Map_City_Area_Restrictions 0x9E544 (far 03E0:006B; D28's name), and the path grid
 * FUN_DC12F (far 04D8:0025). Read as evidence and not re-derived: Unit_Moves2 0x98494 (R6.5c,
 * unitcalc.c), Battle_Unit_In_City_Wall_Box 0x9EFE3 and Combat_Grid_Cell_Has_City_Wall 0x9F046
 * (F413), _fmemcpy 0x10336 (D41). Only MoM 1.31 was derived, so each annotation carries only its
 * 131 field. Globals keep the names D28 and F535 gave them: move_cost_map (near pointer at
 * DS:0xD148), path_cost (DS:0xD146), path_length (DS:0xD142), vortices (far pointer at
 * DS:0xD14E, struct s_D28_VORTEX), g_D152; g_D144 is the near pointer at DS:0xD144. Not
 * standalone compilable C. Findings, premises, open questions and ledgers:
 * F544.grid-fill.evidence.md.
 * ======================================================================== */

/* ---- grid geometry ---- */
#define F544_GRID_W                 21      /* 0x15: 131:0x6D42D, 0xDC17C */
#define F544_GRID_H                 22      /* 0x16: 131:0x6D579, 0xDC421 */
#define F544_GRID_CELLS             462     /* 0x1CE: 131:0x6CB9C, 0xDC157, 0xDC172, 0xDC1E5 */
#define F544_CELL(x, y)             ((y) * F544_GRID_W + (x))

/* ---- the city wall box, cgx 5..8 by cgy 10..13 (F413) ---- */
#define F544_BOX_LEFT               5       /* raw +5 at 131:0x9E784 */
#define F544_BOX_TOP                10      /* raw add 0xA at 131:0x9E69C, 0x9E774 */
#define F544_BOX_SIZE               4       /* 131:0x9E719, 0x9E722, 0x9E789, 0x9E78F */
#define F544_BOX_LAST               3       /* 131:0x9E654, 0x9E6BB, 0x9E6D6, 0x9E70A */
#define F544_BOX_SKIP_ROW           2       /* 131:0x9E659, 0x9E739 */

/* ---- byte values ---- */
#define F544_COST_BLOCKED           0xFF    /* move_cost_map; D28's MOVE_COST_IMPASSABLE */
#define F544_PATH_COST_UNREACHED    0xFF    /* path_cost: 131:0xDC16C; tested 0xDC1F8, 0xDC3DB */
#define F544_PATH_COST_START        0x00    /* 131:0xDC18A */
#define F544_PATH_NOT_REACHABLE     0       /* g_D144 after 0xDC3AC: 131:0xDC3D1 */
#define F544_PATH_REACHABLE         1       /* 131:0xDC411; read by the fill at 0x6D6ED */
#define F544_PATH_LENGTH_NONE       0       /* 131:0xDC137; path_length is counted by 0xDBC80 */
#define F544_CG_UNKNOWN_FE          0xFE    /* _combat_grid_rows background, 131:0x6D56C; meaning open */
#define F544_CG_WALL_CELL           0x63    /* 131:0x6D5DF; F442's CMB_GRID_WALL_CELL */
#define F544_CG_MOVE_TARGET         0xFF    /* 131:0x6D6FD; F442's CMB_GRID_MOVE_TARGET (-1) */

/* ---- 0xDC12F's sweep ---- */
#define F544_NEIGHBOURS             8       /* 131:0xDC243, 0xDC2E6, 0xDC38F */
#define F544_SWEEP_ROWS             20      /* 0x14 at 131:0xDC19F: rows 0..19 only */
#define F544_SWEEP_INNER_COLS       19      /* 0x13 at 131:0xDC19A */
#define F544_PATH_CHANGED           1       /* 131:0xDC18D, 0xDC23D */
#define F544_PATH_UNCHANGED         0       /* 131:0xDC195 */
extern const int16_t g_70C8[8];  /* DS:0x70C8 {-20,20,22,-22,-21,21,-1,1}: columns 1..19 */
extern const int16_t g_70D8[8];  /* DS:0x70D8 {-20,-1000,22,-1000,-21,21,-1000,1}: column 0 */
extern const int16_t g_70E8[8];  /* DS:0x70E8 {-1000,20,-1000,-22,-21,21,-1,-1000}: column 20 */

/* ---- BATTLE_UNIT ---- */
#define F544_IMAGE_EFFECT_UNKNOWN_5 5       /* +0x60; F509: written only at 0x7BF54 */
#define F544_MV_UNKNOWN_02          0x02    /* Move_Flags +0x16; 131:0x75BD1 */
#define F544_MV_UNKNOWN_04          0x04    /* 131:0x75B86; unitcalc.c names it MV_SWIMMING */
#define F544_MV_UNKNOWN_08          0x08    /* 131:0x75B6B, 0x9E5CC; unitcalc.c MV_FLYING */
#define F544_MV_UNKNOWN_10          0x10    /* 131:0x6D8C7, 0x9E5E4; unitcalc.c MV_TELEPORT */
#define F544_MV_UNKNOWN_20          0x20    /* 131:0x75BA1 */
#define F544_MV_UNKNOWN_40          0x40    /* 131:0x75BB9 */
#define F544_MV_UNKNOWN_80          0x80    /* 131:0x6D8E0, 0x9E5FC; unitcalc.c MV_MERGING */
#define F544_UA_WALL_CRUSHER        0x0008  /* Abilities; exe name->mask record 0x2CFB8 */
#define F544_UA_NON_CORPOREAL       0x0800  /* Abilities; exe name->mask record 0x2CFF8 */
#define F544_UA_MASK_0              0x0000  /* test word ...,0 at 131:0x9E7A2: always zero */

/* ---- move kinds: FUN_75B58 / FUN_6D8B4 returns, Set_Movement_Cost_Map's switch ---- */
#define F544_MOVE_KIND_NONE         0       /* 131:0x6D8EC; "no override" at 0x6CB85 */
#define F544_MOVE_KIND_DEFAULT      1       /* 131:0x75BDD */
#define F544_MOVE_KIND_UNKNOWN_2    2       /* 131:0x75B72 */
#define F544_MOVE_KIND_UNKNOWN_3    3       /* table case only; no producer */
#define F544_MOVE_KIND_UNKNOWN_4    4       /* 131:0x75BD8 */
#define F544_MOVE_KIND_UNKNOWN_5    5       /* 131:0x75B8D */
#define F544_MOVE_KIND_UNKNOWN_6    6       /* 131:0x6D8CE */
#define F544_MOVE_KIND_UNKNOWN_7    7       /* 131:0x6D8E7 */
#define F544_MOVE_BUDGET_KIND_6_7   20      /* 0x14 at 131:0x6D695 */

/* ---- battlefield (far [0x9274]) ---- */
#define F544_BF_GRID_0738           0x0738  /* byte grid [22][21]: kinds 0, 1 */
#define F544_BF_GRID_0906           0x0906  /* kinds 2, 6, 7 */
#define F544_BF_GRID_0AD4           0x0AD4  /* kind 3 */
#define F544_BF_GRID_0CA2           0x0CA2  /* kind 4; kind 5 takes min(+0xCA2, +0x738) */
#define F544_BF_UNKNOWN_14F2        0x14F2  /* word; F426's BF_UNKNOWN_14F2 */
#define F544_BF14F2_UNKNOWN_0       0       /* 131:0x6D4A5 */
#define F544_BF14F2_UNKNOWN_2       2       /* 131:0x9E5AD */
#define F544_CITY_ENCH_IDX_UNKNOWN_8 8      /* +0x1586 = city_enchantments (+0x157E) + 8 */
#define F544_WALL_UNKNOWN_1         1       /* walls[] == 1; meaning open */
#define F544_WALL_CELL_TEST_TRUE    1       /* 131:0x6D5CF */
#define F544_BF_B(off)              (*(uint8_t far *)((char far *)battlefield + (off)))
#define F544_BF_W(off)              (*(int16_t far *)((char far *)battlefield + (off)))
#define F544_BF_GRID(off, r, c)     F544_BF_B((off) + (r) * F544_GRID_W + (c))
#define F544_CE8                    ((int8_t)battlefield->city_enchantments[F544_CITY_ENCH_IDX_UNKNOWN_8])

extern int16_t g_C582;            /* the unit the fill is made for (F509, 131:0x6BA48) */
extern int16_t *g_D144;           /* near pointer at DS:0xD144 -> 0xD98A (0x7AF70, 0xF2B08) */
/* move_cost_map -> DS 0xD59A, path_cost -> 0xD792, _combat_grid_rows[i] -> 0xDDFE + 21*i;
   the blocks are disjoint (evidence, Premises) */

extern void far *_fmemcpy(void far *dst, const void far *src, uint16_t n);   /* 0x10336 (D41) */
extern int16_t __far Unit_Moves2(int16_t unit_idx);                          /* 0x98494 (R6.5c) */

/* far 0310:005C */
int16_t __far FUN_75B58(int16_t battle_unit_idx)
{
    if (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_08)    /* 131:0x75B6B 131:0x75B70 */
        return F544_MOVE_KIND_UNKNOWN_2;                                    /* 131:0x75B72 */
    else if (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_04) /* 131:0x75B86 131:0x75B8B */
        return F544_MOVE_KIND_UNKNOWN_5;                                    /* 131:0x75B8D */
    else if (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_20) /* 131:0x75BA1 131:0x75BA6 */
        ;                                       /* empty: 131:0x75BA8 jumps to the default return */
    else if (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_40) /* 131:0x75BB9 131:0x75BBE */
        ;                                                                   /* empty: 131:0x75BC0 */
    else if (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_02) /* 131:0x75BD1 131:0x75BD6 */
        return F544_MOVE_KIND_UNKNOWN_4;                                    /* 131:0x75BD8 */
    return F544_MOVE_KIND_DEFAULT;                                          /* 131:0x75BDD */
}

/* near; called at 0x6CB7D, 0x6CD66, 0x6D4E3 */
int16_t FUN_6D8B4(int16_t battle_unit_idx)
{
    if (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_10)    /* 131:0x6D8C7 131:0x6D8CC */
        return F544_MOVE_KIND_UNKNOWN_6;                                    /* 131:0x6D8CE */
    if (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_80)    /* 131:0x6D8E0 131:0x6D8E5 */
        return F544_MOVE_KIND_UNKNOWN_7;                                    /* 131:0x6D8E7 */
    return F544_MOVE_KIND_NONE;                                             /* 131:0x6D8EC */
}

/* near (far 02D8:002A from D28's 0x8A92C); called at 0x6CC99, 0x6D3FB */
void Set_Movement_Cost_Map(int16_t battle_unit_idx)
{
    int16_t move_kind;   /* [bp-2] */
    int16_t row;         /* si; first holds FUN_6D8B4's result */
    int16_t col;         /* di */

    move_kind = FUN_75B58(battle_unit_idx);                                 /* 131:0x6CB6F 131:0x6CB75 */
    row = FUN_6D8B4(battle_unit_idx);                                       /* 131:0x6CB7D 131:0x6CB81 */
    if (row > F544_MOVE_KIND_NONE)                                          /* 131:0x6CB83 131:0x6CB85 */
        move_kind = row;                                                    /* 131:0x6CB87 */

    switch (move_kind) {   /* unsigned > 7 -> 0x6CC62; table cs:0x6E8 = file 0x6CC68;
                              131:0x6CB8D 131:0x6CB90 131:0x6CB92 131:0x6CB97 */
    case F544_MOVE_KIND_NONE:
    case F544_MOVE_KIND_DEFAULT:
        _fmemcpy(move_cost_map, &F544_BF_B(F544_BF_GRID_0738), F544_GRID_CELLS); /* 131:0x6CB9C 131:0x6CBB0 */
        break;                                                              /* 131:0x6CBB8 */
    case F544_MOVE_KIND_UNKNOWN_2:          /* stub jump to the case-6/7 body */
        _fmemcpy(move_cost_map, &F544_BF_B(F544_BF_GRID_0906), F544_GRID_CELLS); /* 131:0x6CBBB 131:0x6CC55 131:0x6CBB0 */
        break;                                                              /* 131:0x6CBB8 */
    case F544_MOVE_KIND_UNKNOWN_3:
        _fmemcpy(move_cost_map, &F544_BF_B(F544_BF_GRID_0AD4), F544_GRID_CELLS); /* 131:0x6CBBE 131:0x6CBC8 131:0x6CBB0 */
        break;                                                              /* 131:0x6CBB8 */
    case F544_MOVE_KIND_UNKNOWN_4:
        _fmemcpy(move_cost_map, &F544_BF_B(F544_BF_GRID_0CA2), F544_GRID_CELLS); /* 131:0x6CBCA 131:0x6CBD4 131:0x6CBB0 */
        break;                                                              /* 131:0x6CBB8 */
    case F544_MOVE_KIND_UNKNOWN_5:
        for (row = 0; row < F544_GRID_H; row++)                             /* 131:0x6CBD6 131:0x6CC4E 131:0x6CC51 */
            for (col = 0; col < F544_GRID_W; col++)                         /* 131:0x6CBDA 131:0x6CC48 131:0x6CC4B */
                move_cost_map[row * F544_GRID_W + col] =                    /* 131:0x6CC34 131:0x6CC45 */
                    (F544_BF_GRID(F544_BF_GRID_0CA2, row, col)
                     > F544_BF_GRID(F544_BF_GRID_0738, row, col))           /* unsigned; 131:0x6CC03 131:0x6CC08 */
                    ? F544_BF_GRID(F544_BF_GRID_0738, row, col)             /* 131:0x6CC19 */
                    : F544_BF_GRID(F544_BF_GRID_0CA2, row, col);            /* 131:0x6CC2F */
        break;                                                              /* 131:0x6CC53 */
    case F544_MOVE_KIND_UNKNOWN_6:
    case F544_MOVE_KIND_UNKNOWN_7:
        _fmemcpy(move_cost_map, &F544_BF_B(F544_BF_GRID_0906), F544_GRID_CELLS); /* 131:0x6CC55 131:0x6CC5F 131:0x6CBB0 */
        break;                                                              /* 131:0x6CBB8 */
    }
}

/* far 03E0:006B; called at 0x6CD58, 0x6D4D2, 0x8A75F, 0x8A997 */
void __far Update_Move_Map_City_Area_Restrictions(int16_t battle_unit_idx)
{
    int16_t x;   /* di */
    int16_t y;   /* si */

    if (battlefield->walled == BF_WALLED_TRUE) {                                       /* 131:0x9E54D 131:0x9E553 */
        if (battlefield->walls[0] == F544_WALL_UNKNOWN_1)                              /* 131:0x9E559 131:0x9E55F */
            move_cost_map[F544_CELL(5, 10)] = F544_COST_BLOCKED;      /* raw +0xD7 */  /* 131:0x9E565 */
        if (battlefield->walls[3] == F544_WALL_UNKNOWN_1)                              /* 131:0x9E56E 131:0x9E574 */
            move_cost_map[F544_CELL(8, 10)] = F544_COST_BLOCKED;      /* raw +0xDA */  /* 131:0x9E57A */
        if (battlefield->walls[12] == F544_WALL_UNKNOWN_1)                             /* 131:0x9E583 131:0x9E589 */
            move_cost_map[F544_CELL(5, 13)] = F544_COST_BLOCKED;      /* raw +0x116 */ /* 131:0x9E58F */
        if (battlefield->walls[15] == F544_WALL_UNKNOWN_1)                             /* 131:0x9E598 131:0x9E59E */
            move_cost_map[F544_CELL(8, 13)] = F544_COST_BLOCKED;      /* raw +0x119 */ /* 131:0x9E5A4 */
    }
    if (F544_BF_W(F544_BF_UNKNOWN_14F2) != F544_BF14F2_UNKNOWN_2)                     /* 131:0x9E5AD 131:0x9E5B3 */
        move_cost_map[F544_CELL(6, 11)] = F544_COST_BLOCKED;          /* raw +0xED */  /* 131:0x9E5B9 */

    if ((_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_08)              /* 131:0x9E5CC 131:0x9E5D1 131:0x9E5D3 */
        || (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_10)           /* 131:0x9E5E4 131:0x9E5E9 131:0x9E5EB */
        || (_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_80)           /* 131:0x9E5FC 131:0x9E601 131:0x9E603 */
        || (_battle_units[battle_unit_idx].Abilities & F544_UA_NON_CORPOREAL)         /* 131:0x9E614 131:0x9E61A 131:0x9E61C */
        || (battlefield->walled != BF_WALLED_TRUE                                     /* 131:0x9E623 131:0x9E629 */
            && F544_CE8 == 0)) {                                                      /* 131:0x9E62F 131:0x9E635 131:0x9E637 */
        /* nothing: every exit jumps to the tail at 0x9E794 */
    } else if (Battle_Unit_In_City_Wall_Box(battle_unit_idx)) {                       /* 131:0x9E63F 131:0x9E643 131:0x9E645 */
        for (x = 0; x < F544_BOX_SIZE; x++) {                                         /* 131:0x9E64A 131:0x9E722 131:0x9E725 */
            for (y = 0; y < F544_BOX_SIZE; y++) {                                     /* 131:0x9E64F 131:0x9E719 131:0x9E71C */
                if (x == F544_BOX_LAST && y == F544_BOX_SKIP_ROW                      /* 131:0x9E654 131:0x9E657 131:0x9E659 131:0x9E65C */
                    && F544_CE8 == 0)                                                 /* 131:0x9E662 131:0x9E668 */
                    continue;                                                         /* 131:0x9E66A */
                if (battlefield->walls[y * F544_BOX_SIZE + x] != F544_WALL_UNKNOWN_1  /* 131:0x9E67F 131:0x9E685 */
                    && F544_CE8 <= 0)                                                 /* 131:0x9E68B 131:0x9E691 */
                    continue;                                                         /* 131:0x9E693 */
                if (x == 0) {                                                         /* 131:0x9E696 131:0x9E698 */
                    move_cost_map[F544_CELL(F544_BOX_LEFT - 1, F544_BOX_TOP + y)] = F544_COST_BLOCKED; /* 131:0x9E6AA */
                    if (y == 0)                                                       /* 131:0x9E6AE 131:0x9E6B0 */
                        move_cost_map[F544_CELL(4, 9)] = F544_COST_BLOCKED;   /* raw +0xC1 */  /* 131:0x9E6B6 */
                    if (y == F544_BOX_LAST)                                           /* 131:0x9E6BB 131:0x9E6BE */
                        move_cost_map[F544_CELL(4, 14)] = F544_COST_BLOCKED;  /* raw +0x12A */ /* 131:0x9E6C4 */
                }
                if (y == 0)                                                           /* 131:0x9E6C9 131:0x9E6CB */
                    move_cost_map[F544_CELL(F544_BOX_LEFT, 9) + x] = F544_COST_BLOCKED; /* raw +0xC2+x */ /* 131:0x9E6D1 */
                if (x == F544_BOX_LAST) {                                             /* 131:0x9E6D6 131:0x9E6D9 */
                    move_cost_map[F544_CELL(F544_BOX_LEFT + 4, F544_BOX_TOP + y)] = F544_COST_BLOCKED; /* 131:0x9E6EB */
                    if (y == 0)                                                       /* 131:0x9E6EF 131:0x9E6F1 */
                        move_cost_map[F544_CELL(9, 9)] = F544_COST_BLOCKED;   /* raw +0xC6 */  /* 131:0x9E6F7 */
                    if (y == F544_BOX_LAST)                                           /* 131:0x9E6FC 131:0x9E6FF */
                        move_cost_map[F544_CELL(9, 14)] = F544_COST_BLOCKED;  /* raw +0x12F */ /* 131:0x9E705 */
                }
                if (y == F544_BOX_LAST)                                               /* 131:0x9E70A 131:0x9E70D */
                    move_cost_map[F544_CELL(F544_BOX_LEFT, 14) + x] = F544_COST_BLOCKED; /* raw +0x12B+x */ /* 131:0x9E713 */
            }
        }
    } else {                                                                          /* 131:0x9E647 */
        for (x = 0; x < F544_BOX_SIZE; x++) {                                         /* 131:0x9E72C 131:0x9E78F 131:0x9E792 */
            for (y = 0; y < F544_BOX_SIZE; y++) {                                     /* 131:0x9E730 131:0x9E789 131:0x9E78C */
                if (x == F544_BOX_LAST && y == F544_BOX_SKIP_ROW                      /* 131:0x9E734 131:0x9E737 131:0x9E739 131:0x9E73C */
                    && F544_CE8 == 0)                                                 /* 131:0x9E742 131:0x9E748 */
                    continue;                                                         /* 131:0x9E74A */
                if (battlefield->walls[y * F544_BOX_SIZE + x] == F544_WALL_UNKNOWN_1  /* 131:0x9E75E 131:0x9E764 */
                    || F544_CE8 > 0)                                                  /* 131:0x9E76A 131:0x9E770 */
                    move_cost_map[F544_CELL(F544_BOX_LEFT + x, F544_BOX_TOP + y)] = F544_COST_BLOCKED; /* 131:0x9E772 131:0x9E784 */
            }
        }
    }

    /* Unreachable: the test immediate is 0, so ZF is always set (131:0x9E7A2, je 0x9E817). */
    if ((_battle_units[battle_unit_idx].Abilities & F544_UA_MASK_0)                   /* 131:0x9E7A2 131:0x9E7A8 */
        && F544_CE8 != 0                                                              /* 131:0x9E7AE 131:0x9E7B4 */
        && !(_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_08)          /* 131:0x9E7C4 131:0x9E7C9 */
        && !(_battle_units[battle_unit_idx].Move_Flags & F544_MV_UNKNOWN_10)          /* 131:0x9E7D9 131:0x9E7DE */
        && !Battle_Unit_In_City_Wall_Box(battle_unit_idx)) {                          /* 131:0x9E7E5 131:0x9E7E9 131:0x9E7EB */
        for (x = 0; x < F544_BOX_SIZE; x++)                                           /* 131:0x9E7ED 131:0x9E812 131:0x9E815 */
            for (y = 0; y < F544_BOX_SIZE; y++)                                       /* 131:0x9E7F1 131:0x9E80C 131:0x9E80F */
                move_cost_map[F544_CELL(F544_BOX_LEFT + x, F544_BOX_TOP + y)] = F544_COST_BLOCKED; /* 131:0x9E7F5 131:0x9E807 */
    }
}

/* far 04D8:0025; called by the fill at 0x6D6C2. The relaxation body appears three times in the
 * binary, once per neighbour table; each copy is written out. */
void __far FUN_DC12F(int16_t start_cgx, int16_t start_cgy, int16_t budget)
{
    uint8_t cell_cost;      /* [bp-0x18] */
    uint8_t new_cost;       /* [bp-0x17] */
    int16_t cost_before;    /* [bp-0x16] */
    int16_t sweep_rows;     /* [bp-0x14] */
    int16_t nbr_cost;       /* [bp-0x12] */
    int16_t inner_cols;     /* [bp-0x10] */
    int16_t col;            /* [bp-0x0E] */
    int16_t row;            /* [bp-0x0C] */
    int16_t prev_parent;    /* [bp-0x0A] */
    int16_t changed;        /* [bp-0x08] */
    int16_t k;              /* [bp-0x06] */
    int16_t y;              /* [bp-0x04] */
    int16_t x;              /* [bp-0x02] */
    int16_t cell;           /* cx */
    int16_t n;              /* si */
    int16_t d;              /* di */

    path_length = F544_PATH_LENGTH_NONE;                                    /* 131:0xDC137 */
    for (k = 0; k < F544_GRID_CELLS; k++)                                   /* 131:0xDC13D 131:0xDC157 131:0xDC15C */
        g_D144[k] = k;                                                      /* 131:0xDC144 131:0xDC152 */
    for (k = 0; k < F544_GRID_CELLS; k++)                                   /* 131:0xDC15E 131:0xDC172 131:0xDC177 */
        path_cost[k] = F544_PATH_COST_UNREACHED;                            /* 131:0xDC165 131:0xDC16C */
    path_cost[start_cgy * F544_GRID_W + start_cgx] = F544_PATH_COST_START;  /* 131:0xDC179 131:0xDC18A */

    changed = F544_PATH_CHANGED;                                            /* 131:0xDC18D */
    while (changed == F544_PATH_CHANGED) {                                  /* 131:0xDC3A3 131:0xDC3A7 */
        changed = F544_PATH_UNCHANGED;                                      /* 131:0xDC195 */
        inner_cols = F544_SWEEP_INNER_COLS;                                 /* 131:0xDC19A */
        sweep_rows = F544_SWEEP_ROWS;                                       /* 131:0xDC19F */
        for (cell = 0, row = 0; row < sweep_rows; cell++, row++) {          /* 131:0xDC1A4 131:0xDC394 131:0xDC39E */
            /* column 0: table 0x70D8 */
            cell_cost = move_cost_map[cell];                                /* 131:0xDC1AE */
            if (cell_cost != F544_COST_BLOCKED) {                           /* 131:0xDC1B9 131:0xDC1BD */
                prev_parent = g_D144[cell];                                 /* 131:0xDC1C2 */
                for (d = 0; d < F544_NEIGHBOURS; d++) {                     /* 131:0xDC1D1 131:0xDC243 131:0xDC246 */
                    n = cell + g_70D8[d];                                   /* 131:0xDC1D5 */
                    if (n >= 0 && n < F544_GRID_CELLS) {                    /* 131:0xDC1E1 131:0xDC1E3 131:0xDC1E5 131:0xDC1E9 */
                        nbr_cost = path_cost[n];                            /* 131:0xDC1EB */
                        if (nbr_cost != F544_PATH_COST_UNREACHED) {         /* 131:0xDC1F8 131:0xDC1FD */
                            new_cost = (uint8_t)nbr_cost + cell_cost;       /* 8-bit, carry dropped; 131:0xDC202 */
                            if (path_cost[cell] > new_cost) {               /* unsigned; 131:0xDC210 131:0xDC213 */
                                g_D144[cell] = n;                           /* 131:0xDC21F */
                                path_cost[cell] = new_cost;                 /* 131:0xDC22A */
                                if (g_D144[cell] != prev_parent)            /* 131:0xDC238 131:0xDC23B */
                                    changed = F544_PATH_CHANGED;            /* 131:0xDC23D */
                            }
                        }
                    }
                }
            }
            cell++;                                                         /* 131:0xDC248 */
            /* columns 1..19: table 0x70C8 */
            for (col = 0; col < inner_cols; cell++, col++) {                /* 131:0xDC249 131:0xDC2EB 131:0xDC2F5 */
                cell_cost = move_cost_map[cell];                            /* 131:0xDC251 */
                if (cell_cost != F544_COST_BLOCKED) {                       /* 131:0xDC25C 131:0xDC260 */
                    prev_parent = g_D144[cell];                             /* 131:0xDC265 */
                    for (d = 0; d < F544_NEIGHBOURS; d++) {                 /* 131:0xDC274 131:0xDC2E6 131:0xDC2E9 */
                        n = cell + g_70C8[d];                               /* 131:0xDC278 */
                        if (n >= 0 && n < F544_GRID_CELLS) {                /* 131:0xDC284 131:0xDC286 131:0xDC288 131:0xDC28C */
                            nbr_cost = path_cost[n];                        /* 131:0xDC28E */
                            if (nbr_cost != F544_PATH_COST_UNREACHED) {     /* 131:0xDC29B 131:0xDC2A0 */
                                new_cost = (uint8_t)nbr_cost + cell_cost;   /* 131:0xDC2A5 */
                                if (path_cost[cell] > new_cost) {           /* 131:0xDC2B3 131:0xDC2B6 */
                                    g_D144[cell] = n;                       /* 131:0xDC2C2 */
                                    path_cost[cell] = new_cost;             /* 131:0xDC2CD */
                                    if (g_D144[cell] != prev_parent)        /* 131:0xDC2DB 131:0xDC2DE */
                                        changed = F544_PATH_CHANGED;        /* 131:0xDC2E0 */
                                }
                            }
                        }
                    }
                }
            }
            /* column 20: table 0x70E8 */
            cell_cost = move_cost_map[cell];                                /* 131:0xDC2FA */
            if (cell_cost != F544_COST_BLOCKED) {                           /* 131:0xDC305 131:0xDC309 */
                prev_parent = g_D144[cell];                                 /* 131:0xDC30E */
                for (d = 0; d < F544_NEIGHBOURS; d++) {                     /* 131:0xDC31D 131:0xDC38F 131:0xDC392 */
                    n = cell + g_70E8[d];                                   /* 131:0xDC321 */
                    if (n >= 0 && n < F544_GRID_CELLS) {                    /* 131:0xDC32D 131:0xDC32F 131:0xDC331 131:0xDC335 */
                        nbr_cost = path_cost[n];                            /* 131:0xDC337 */
                        if (nbr_cost != F544_PATH_COST_UNREACHED) {         /* 131:0xDC344 131:0xDC349 */
                            new_cost = (uint8_t)nbr_cost + cell_cost;       /* 131:0xDC34E */
                            if (path_cost[cell] > new_cost) {               /* 131:0xDC35C 131:0xDC35F */
                                g_D144[cell] = n;                           /* 131:0xDC36B */
                                path_cost[cell] = new_cost;                 /* 131:0xDC376 */
                                if (g_D144[cell] != prev_parent)            /* 131:0xDC384 131:0xDC387 */
                                    changed = F544_PATH_CHANGED;            /* 131:0xDC389 */
                            }
                        }
                    }
                }
            }
        }
    }

    for (y = 0; y < F544_GRID_H; y++) {                                     /* 131:0xDC3AC 131:0xDC421 131:0xDC425 */
        for (x = 0; x < F544_GRID_W; x++) {                                 /* 131:0xDC3B3 131:0xDC418 131:0xDC41C */
            cell = y * F544_GRID_W + x;                                     /* 131:0xDC3BA 131:0xDC3C5 */
            g_D144[cell] = F544_PATH_NOT_REACHABLE;                         /* 131:0xDC3D1 */
            if (path_cost[cell] != F544_PATH_COST_UNREACHED) {              /* 131:0xDC3DB 131:0xDC3DE */
                cell_cost = move_cost_map[cell];                            /* 131:0xDC3E0 */
                cost_before = (int16_t)path_cost[cell] - (int16_t)cell_cost; /* word; 131:0xDC3FA 131:0xDC3FC */
                if (budget > cost_before)                                   /* signed; 131:0xDC402 131:0xDC405 */
                    g_D144[cell] = F544_PATH_REACHABLE;                     /* 131:0xDC411 */
            }
        }
    }
}

/* overlay 91 slot 6, far 02D8:003E; 18 far call sites (evidence) */
void __far FUN_6D3EE(void)
{
    int16_t i;              /* [bp-0x02] */
    int16_t row_base;       /* [bp-0x04] */
    int16_t start_cgx;      /* [bp-0x06] dead store */
    int16_t start_cgy;      /* [bp-0x08] dead store */
    int16_t target_count;   /* [bp-0x0A] dead counter */
    int16_t moves2;         /* [bp-0x0C] dead store */
    int16_t movement;       /* [bp-0x0E] dead store */
    int16_t move_kind;      /* [bp-0x10] */
    int16_t budget_fixed;   /* [bp-0x12] */
    int16_t row;            /* si */
    int16_t budget;         /* di */

    Set_Movement_Cost_Map(g_C582);                                          /* 131:0x6D3F6 131:0x6D3FB */

    for (i = 0; i < _combat_total_unit_count; i++)                          /* 131:0x6D3FF 131:0x6D455 131:0x6D459 */
        if (_battle_units[i].status == BUS_ACTIVE)                          /* 131:0x6D414 131:0x6D419 */
            move_cost_map[_battle_units[i].cgy * F544_GRID_W
                          + _battle_units[i].cgx] = F544_COST_BLOCKED;      /* 131:0x6D41B 131:0x6D44C */

    for (i = 0; i < g_D152; i++)                                            /* 131:0x6D45B 131:0x6D49B 131:0x6D49F */
        move_cost_map[vortices[i].cgy * F544_GRID_W
                      + vortices[i].cgx] = F544_COST_BLOCKED;               /* 131:0x6D462 131:0x6D492 */

    if (F544_BF_W(F544_BF_UNKNOWN_14F2) != F544_BF14F2_UNKNOWN_0)           /* 131:0x6D4A5 131:0x6D4AB */
        move_cost_map[F544_CELL(6, 11)] = F544_COST_BLOCKED;    /* raw +0xED */ /* 131:0x6D4B1 */

    if (battlefield->walled == BF_WALLED_TRUE                               /* 131:0x6D4BA 131:0x6D4C0 */
        || F544_CE8 > 0)                                                    /* 131:0x6D4C6 131:0x6D4CC */
        Update_Move_Map_City_Area_Restrictions(g_C582);                     /* 131:0x6D4CE 131:0x6D4D2 */

    budget_fixed = ST_FALSE;                                                /* 131:0x6D4D8 */
    move_kind = FUN_6D8B4(g_C582);                                          /* 131:0x6D4E3 131:0x6D4E7 */
    if (move_kind == F544_MOVE_KIND_UNKNOWN_6                               /* 131:0x6D4EA 131:0x6D4EE */
        || move_kind == F544_MOVE_KIND_UNKNOWN_7)                           /* 131:0x6D4F0 131:0x6D4F4 */
        budget_fixed = ST_TRUE;                                             /* 131:0x6D4F6 */
    movement  = _battle_units[g_C582].movement_points;                      /* 131:0x6D509 131:0x6D50E  dead */
    moves2    = Unit_Moves2(_battle_units[g_C582].unit_idx);                /* 131:0x6D523 131:0x6D529  dead */
    start_cgx = _battle_units[g_C582].cgx;                                  /* 131:0x6D53A 131:0x6D53E  dead */
    start_cgy = _battle_units[g_C582].cgy;                                  /* 131:0x6D54F 131:0x6D553  dead */

    for (row = 0; row < F544_GRID_H; row++)                                 /* 131:0x6D556 131:0x6D579 131:0x6D57C */
        for (i = 0; i < F544_GRID_W; i++)                                   /* 131:0x6D55A 131:0x6D572 131:0x6D576 */
            _combat_grid_rows[row][i] = F544_CG_UNKNOWN_FE;                 /* 131:0x6D561 131:0x6D56C */

    if (battlefield->walled == BF_WALLED_TRUE                                       /* 131:0x6D582 131:0x6D588 */
        && _battle_units[g_C582].controller_idx == _combat_attacker_player          /* 131:0x6D59D 131:0x6D5A1 */
        && (_battle_units[g_C582].Abilities & F544_UA_WALL_CRUSHER)) {              /* 131:0x6D5B1 131:0x6D5B7 */
        for (row = 0; row < F544_GRID_H; row++)                             /* 131:0x6D5B9 131:0x6D5EC 131:0x6D5EF */
            for (i = 0; i < F544_GRID_W; i++)                               /* 131:0x6D5BD 131:0x6D5E5 131:0x6D5E9 */
                if (Combat_Grid_Cell_Has_City_Wall(i, row)
                        == F544_WALL_CELL_TEST_TRUE)                        /* 131:0x6D5C8 131:0x6D5CF 131:0x6D5D2 */
                    _combat_grid_rows[row][i] = F544_CG_WALL_CELL;          /* 131:0x6D5D4 131:0x6D5DF */
    }

    for (i = 0; i < _combat_total_unit_count; i++)                          /* 131:0x6D5F1 131:0x6D65B 131:0x6D65F */
        if (_battle_units[i].status == BUS_ACTIVE                           /* 131:0x6D606 131:0x6D60B */
            && _battle_units[i].Image_Effect != F544_IMAGE_EFFECT_UNKNOWN_5) /* 131:0x6D61B 131:0x6D620 */
            _combat_grid_rows[_battle_units[i].cgy][_battle_units[i].cgx]
                = (int8_t)i;                                 /* low byte */ /* 131:0x6D64E 131:0x6D653 */

    budget = 0;                                                             /* 131:0x6D661 */
    if (budget_fixed == ST_FALSE)                                           /* 131:0x6D663 131:0x6D667 */
        budget = _battle_units[g_C582].movement_points;     /* int8, cbw */ /* 131:0x6D677 131:0x6D67C */
    else if (_battle_units[g_C582].movement_points > 0)                     /* 131:0x6D68E 131:0x6D693 */
        budget = F544_MOVE_BUDGET_KIND_6_7;                                 /* 131:0x6D695 */

    target_count = 0;                                                       /* 131:0x6D698  dead */
    FUN_DC12F(_battle_units[g_C582].cgx,
              _battle_units[g_C582].cgy, budget);                           /* 131:0x6D69D 131:0x6D6C2 */

    for (row = 0; row < F544_GRID_H; row++) {                               /* 131:0x6D6CA 131:0x6D70D 131:0x6D710 */
        row_base = row * F544_GRID_W;                                       /* 131:0x6D6CE 131:0x6D6D5 */
        for (i = 0; i < F544_GRID_W; i++) {                                 /* 131:0x6D6D8 131:0x6D706 131:0x6D70A */
            if (g_D144[row_base + i] == F544_PATH_REACHABLE) {              /* 131:0x6D6ED 131:0x6D6F0 */
                _combat_grid_rows[row][i] = F544_CG_MOVE_TARGET;            /* 131:0x6D6F2 131:0x6D6FD */
                target_count++;                                             /* 131:0x6D700  dead */
            }
        }
    }

    _combat_grid_rows[_battle_units[g_C582].cgy][_battle_units[g_C582].cgx]
        = (int8_t)g_C582;                                    /* low byte */ /* 131:0x6D73E 131:0x6D744 */
}

/* ===========================================================================
 * F516 -- MoM 1.31 the two writers of _SPELL_DATA (DS 0x912C/0x912E) and the loader
 * behind the live one. main (0x68C7) calls overlay 152's single entry 0xD5540 (resident
 * lcall 263E:0020 at 131:0x6B98), which stores an arena block at 0xD58D3/0xD58D7, then
 * 0x38388, then overlay 52's entry 0x38AB0 (lcall 23E2:0020 at 131:0x6BA8), whose near
 * call at 131:0x38B87 reaches F322_load_spell_data (0x395EF, section F322). That routine
 * calls 0x82A0 and 0x7F20 (FUN_082A0 and FUN_07F20 there too),
 * reconstructed below with the LBX loader 0x8777. Only MoM 1.31 was derived. Annotation
 * ranges are 131:0xSTART..0xEND with END exclusive; "call" lists the call instructions
 * inside. g_XXXX is the DGROUP object at 0xXXXX. Medium memory model (near data, far
 * code). Not standalone compilable C. Findings, scope, open questions and ledgers:
 * F516.spell-data-writer.evidence.md.
 * ======================================================================== */
#define F516_SPELL_DATA_OFF_1C64      0x1C64  /* SPELLDAT record 201 +0x20 under the 0x8777 layout: 131:0x38BE5 */
#define F516_LBX_SIGNATURE            0xFEAD  /* LBX header word +2: 131:0x8914 */
#define F516_LBX_RECORDS_HEADER_SIZE  4       /* record-count and record-size words before an entry's records: 131:0x8A2F */
#define F516_LBX_MODE_0               0       /* allocate with 0x7C78: 131:0x8A90 */
#define F516_LBX_MODE_1               1       /* into dest's arena from its start: 131:0x8A94 */
#define F516_LBX_MODE_2               2       /* into dest's arena after its used paragraphs: 131:0x8A99 */
/* Codes 0x8777 passes to 0x919A, named after the check that passes each. */
#define F516_LBX_ERR_OPEN             1       /* negative entry, or open failed: 131:0x878B, 0x885F, 0x88A2, 0x88B7 */
#define F516_LBX_ERR_IO               2       /* seek or read failed, or dest is not an arena: 131:0x88E5 */
#define F516_LBX_ERR_ALLOC            3       /* 131:0x8AB7 */
#define F516_LBX_ERR_ARENA_ROOM_1     4       /* 131:0x8B0C */
#define F516_LBX_ERR_ARENA_ROOM_2     5       /* 131:0x8B6F */
#define F516_LBX_ERR_SIGNATURE        7       /* 131:0x891A */
#define F516_LBX_ERR_ENTRY_RANGE      8       /* 131:0x893F */
#define F516_LBX_ERR_RECORD_SIZE      9       /* 131:0x89F4 */
#define F516_LBX_ERR_RECORD_RANGE     10      /* 131:0x8A10 */

/* externs: signatures as the call sites show */
extern unsigned FUN_0AA8A(int pages, char *name, int mode); /* EMS alloc + register */
extern unsigned FUN_07B8F(unsigned paras);           /* block alloc, returns header seg */
extern unsigned FUN_07D1E(unsigned blk, unsigned n);
extern unsigned FUN_07E1C(unsigned blk, unsigned n);
extern unsigned FUN_07EED(unsigned blk);             /* word[8] - word[0xA] */
extern unsigned FUN_0AD74(unsigned n);
extern unsigned FUN_0AE1E(unsigned n);
extern void FUN_A06B7(void);
extern void FUN_0991C(char *s);                      /* load LBX into EMS */
extern void FUN_38BEE(void), FUN_38F16(void), FUN_38F1B(void), FUN_395A4(void),
            FUN_395AE(void), FUN_3959F(void), FUN_395B3(void), FUN_3964E(void),
            FUN_395B8(void), FUN_395E5(void), FUN_395EA(void), FUN_3961C(void),
            FUN_39649(void), FUN_395BD(void);
void far FUN_38BA0(void);
unsigned far FUN_08777(char *name, int entry, unsigned dest, int mode,
                      unsigned first, unsigned count, unsigned recsize);
void far *far FUN_07F20(unsigned seg);
extern void FUN_0919A(char *name, int code, int entry, ...);
extern void FUN_09359(char *name);                   /* uppercase, cut at '.' */
extern unsigned FUN_0A46A(char *name, int entry, unsigned dest, int mode,
                         unsigned first, unsigned count, unsigned recsize);
extern unsigned FUN_07C2E(unsigned paras);
extern unsigned FUN_07C78(unsigned paras);
extern int  FUN_06659(char *a, char *b);             /* case-insensitive compare */
extern void FUN_06637(char *dst, char *src);
extern void FUN_065FE(char *dst, char *src);
extern int  FUN_08136(char *path);                   /* DOS open, 0 = fail */
extern void FUN_08156(int h);                        /* DOS close */
extern int  FUN_0816A(long off, int h);              /* DOS seek, 0 = fail */
extern int  FUN_081BC(unsigned seg, unsigned n, int h); /* read to seg:0, 0 = fail */
extern int  FUN_081E9(void *buf, unsigned n, int h);
extern unsigned FUN_07A3D(unsigned seg, unsigned off);
extern long FUN_07A4F(unsigned seg, unsigned off);
extern void FUN_07A7D(unsigned seg, unsigned off, unsigned val);
extern int  FUN_07A02(unsigned seg);                 /* -1 if 12FA/4ECF header */
extern void FUN_07795(void);

extern unsigned g_CF9C, g_CF9A, g_9D1A, g_998E, g_998C, g_9D1E, g_9D20, g_9D1C,
                g_9648, g_9390, g_9EC0;
extern void far *g_9CD8, *g_9CD4, *g_9CD0, *g_9CB8, *g_9CB4,
                *g_9CB0, *g_9396, *g_9392, *g_9CA4, *g_9CAC, *g_9CA0, *g_9C9C,
                *g_9C90, *g_9232, *g_9236, *g_923A, *g_923E, *g_9242, *g_9246,
                *g_9226, *g_9CC8, *g_9CC4, *g_9CC0, *g_9998,
                *g_9EC6, *g_9136, *g_913A;
extern unsigned g_8F98, g_8F9A, g_8F9C, g_8F9E, g_8FA0, g_8FA2, g_8FA4, g_8FA6,
                g_8FA8, g_8FAA, g_8FAC, g_8FAE, g_8FB0, g_8FB2;
extern char g_7056[], g_705E[], g_7066[];           /* "FIGUREX", "TILEXXX", "CONTXXX" */
extern char g_291E[], g_2927[], g_2934[], g_293F[], g_294A[], g_2957[], g_2963[],
            g_2970[], g_297A[], g_2986[], g_2992[], g_299F[], g_29AB[], g_29B8[],
            g_29C5[];                               /* "MAIN.LBX" .. "CITYWALL.LBX" */
extern char g_2A05[];                               /* "SPELLDAT.LBX" */
extern struct s_01A6 { int w0; unsigned char b2; char pad[0x21]; } g_01A6[]; /* DS 0x1A6, stride 0x24 */
extern int g_738E, g_7390;
extern char g_7394[], g_73C6[], g_E5D6[];           /* g_73C6 = ".LBX" */
extern int g_E5D0, g_E5D2;
extern unsigned g_E5D4;

/* ---- overlay 152 body ---- */
void far FUN_D5540(int extra)
{
    unsigned si;
    g_CF9C = FUN_0AA8A(0x1C, g_7056, 1);                       /* 131:0xD5544..0xD555B call 0xD5550 */
    g_CF9A = FUN_0AA8A(3, g_705E, 1);                          /* 131:0xD555B..0xD5572 call 0xD5567 */
    g_9D1A = 0xDBF;                                           /* 131:0xD5572..0xD5578 */
    g_998E = FUN_07B8F(extra + 0x203);                         /* 131:0xD5578..0xD5588 call 0xD557F */
    g_998C = FUN_07B8F(0x96);                                  /* 131:0xD5588..0xD5595 call 0xD558C */
    g_9D1E = FUN_07B8F(0x27B);                                 /* 131:0xD5595..0xD55A2 call 0xD5599 */
    g_9D20 = si = FUN_07B8F(g_9D1A);                           /* 131:0xD55A2..0xD55B2 call 0xD55A6 */
    _CITIES = FUN_07F20(FUN_07D1E(si, 0x2CA));                   /* 131:0xD55B2..0xD55CC call 0xD55B7 0xD55BF */
    grid = FUN_07F20(FUN_07E1C(si, 0x25A));                   /* 131:0xD55CC..0xD55E6 call 0xD55D1 0xD55D9 */
    g_9CD8 = FUN_07F20(FUN_07E1C(si, 0x0E));                    /* 131:0xD55E6..0xD5600 call 0xD55EB 0xD55F3 */
    g_9CD4 = FUN_07F20(FUN_07E1C(si, 0x0E));                    /* 131:0xD5600..0xD561A call 0xD5605 0xD560D */
    g_9CD0 = FUN_07F20(FUN_07E1C(si, 0x12E));                   /* 131:0xD561A..0xD5634 call 0xD561F 0xD5627 */
    g_9CB8 = FUN_07F20(FUN_07E1C(si, 0x12E));                   /* 131:0xD5634..0xD564E call 0xD5639 0xD5641 */
    g_9CB4 = FUN_07F20(FUN_07E1C(si, 0x12E));                   /* 131:0xD564E..0xD5668 call 0xD5653 0xD565B */
    g_9CB0 = FUN_07F20(FUN_07E1C(si, 0x12E));                   /* 131:0xD5668..0xD5682 call 0xD566D 0xD5675 */
    g_9396 = FUN_07F20(FUN_07E1C(si, 0x13));                    /* 131:0xD5682..0xD569C call 0xD5687 0xD568F */
    g_9392 = FUN_07F20(FUN_07E1C(si, 0x13));                    /* 131:0xD569C..0xD56B6 call 0xD56A1 0xD56A9 */
    g_9D1C = FUN_07E1C(si, FUN_07EED(si) - 1);                  /* 131:0xD56B6..0xD56CA call 0xD56B7 0xD56C0 */
    g_9CA4 = FUN_07F20(FUN_0AD74(0x278));                       /* 131:0xD56CA..0xD56E2 call 0xD56CE 0xD56D5 */
    g_9CAC = FUN_07F20(FUN_0AE1E(0x70A));                       /* 131:0xD56E2..0xD56FA call 0xD56E6 0xD56ED */
    g_9CA0 = FUN_07F20(FUN_0AE1E(0x12D));                       /* 131:0xD56FA..0xD5712 call 0xD56FE 0xD5705 */
    g_9C9C = FUN_07F20(FUN_0AE1E(0x12D));                       /* 131:0xD5712..0xD572A call 0xD5716 0xD571D */
    g_9C90 = FUN_07F20(FUN_0AE1E(0x409));                       /* 131:0xD572A..0xD5742 call 0xD572E 0xD5735 */
    g_9232 = FUN_07F20(FUN_07B8F(0x1C));                        /* 131:0xD5742..0xD575A call 0xD5746 0xD574D */
    g_9236 = FUN_07F20(FUN_07B8F(0x1B));                        /* 131:0xD575A..0xD5772 call 0xD575E 0xD5765 */
    g_923A = FUN_07F20(FUN_07B8F(0x1B));                        /* 131:0xD5772..0xD578A call 0xD5776 0xD577D */
    g_923E = FUN_07F20(FUN_07B8F(0x1B));                        /* 131:0xD578A..0xD57A2 call 0xD578E 0xD5795 */
    g_9242 = FUN_07F20(FUN_07B8F(0x1B));                        /* 131:0xD57A2..0xD57BA call 0xD57A6 0xD57AD */
    g_9246 = FUN_07F20(FUN_07B8F(0x1B));                        /* 131:0xD57BA..0xD57D2 call 0xD57BE 0xD57C5 */
    _UNITS = FUN_07F20(FUN_07B8F(0x7EC));                       /* 131:0xD57D2..0xD57EA call 0xD57D6 0xD57DD */
    g_9226 = FUN_07F20(FUN_07B8F(8));                           /* 131:0xD57EA..0xD5802 call 0xD57EE 0xD57F5 */
    _NODES = FUN_07F20(FUN_07B8F(0x5C));                        /* 131:0xD5802..0xD581A call 0xD5806 0xD580D */
    g_9CC8 = FUN_07F20(FUN_07B8F(3));                           /* 131:0xD581A..0xD5832 call 0xD581E 0xD5825 */
    g_9CC4 = FUN_07F20(FUN_07B8F(3));                           /* 131:0xD5832..0xD584A call 0xD5836 0xD583D */
    g_9CC0 = FUN_07F20(FUN_07B8F(0x15F));                       /* 131:0xD584A..0xD5862 call 0xD584E 0xD5855 */
    g_9998 = FUN_07F20(FUN_07B8F(7));                           /* 131:0xD5862..0xD587A call 0xD5866 0xD586D */
    g_9EC6 = FUN_07F20(FUN_07B8F(0x25));                        /* 131:0xD587A..0xD5892 call 0xD587E 0xD5885 */
    g_9136 = FUN_07F20(FUN_07B8F(0x1B1));                       /* 131:0xD5892..0xD58AA call 0xD5896 0xD589D */
    g_913A = FUN_07F20(FUN_07B8F(0x11));                        /* 131:0xD58AA..0xD58C2 call 0xD58AE 0xD58B5 */
    _SPELL_DATA = FUN_07F20(FUN_07B8F(0x1E5));                  /* 131:0xD58C2..0xD58DA call 0xD58C6 0xD58CD */
    g_9648 = FUN_07B8F(0x3C);                                  /* 131:0xD58DA..0xD58E7 call 0xD58DE */
    g_9390 = FUN_07B8F(0x15E);                                 /* 131:0xD58E7..0xD58F4 call 0xD58EB */
    g_8FB0 = 0xB916;                                          /* 131:0xD58F4..0xD58FA */
    g_8FB2 = 0xB922;                                          /* 131:0xD58FA..0xD5900 */
    g_8FAA = 0xB92E;                                          /* 131:0xD5900..0xD5906 */
    g_8FA6 = 0xB93E;                                          /* 131:0xD5906..0xD590C */
    g_8FA8 = 0xB952;                                          /* 131:0xD590C..0xD5912 */
    g_8FA2 = 0xB966;                                          /* 131:0xD5912..0xD5918 */
    g_8FA4 = 0xB97A;                                          /* 131:0xD5918..0xD591E */
    g_8FAC = 0xB98E;                                          /* 131:0xD591E..0xD5924 */
    g_8FAE = 0xB9A2;                                          /* 131:0xD5924..0xD592A */
    g_8F9E = 0xB9B6;                                          /* 131:0xD592A..0xD5930 */
    g_8FA0 = 0xB9CA;                                          /* 131:0xD5930..0xD5936 */
    g_8F9A = 0xB9DE;                                          /* 131:0xD5936..0xD593C */
    g_8F9C = 0xB9EA;                                          /* 131:0xD593C..0xD5942 */
    g_8F98 = 0xB9F6;                                          /* 131:0xD5942..0xD5948 */
    g_9EC0 = FUN_0AA8A(4, g_7066, 1);                          /* 131:0xD5948..0xD595F call 0xD5954 */
}

/* ---- overlay 52 body +0x0000 ---- */
void far FUN_38AB0(void)
{
    FUN_A06B7();                                              /* 131:0x38AB3..0x38AB8 call 0x38AB3 */
    FUN_0991C(g_291E);                                         /* 131:0x38AB8..0x38AC2 call 0x38ABC */
    FUN_0991C(g_2927);                                         /* 131:0x38AC2..0x38ACC call 0x38AC6 */
    FUN_0991C(g_2934);                                         /* 131:0x38ACC..0x38AD6 call 0x38AD0 */
    FUN_0991C(g_293F);                                         /* 131:0x38AD6..0x38AE0 call 0x38ADA */
    FUN_0991C(g_294A);                                         /* 131:0x38AE0..0x38AEA call 0x38AE4 */
    FUN_0991C(g_2957);                                         /* 131:0x38AEA..0x38AF4 call 0x38AEE */
    FUN_0991C(g_2963);                                         /* 131:0x38AF4..0x38AFE call 0x38AF8 */
    FUN_0991C(g_2970);                                         /* 131:0x38AFE..0x38B08 call 0x38B02 */
    FUN_0991C(g_297A);                                         /* 131:0x38B08..0x38B12 call 0x38B0C */
    FUN_0991C(g_2986);                                         /* 131:0x38B12..0x38B1C call 0x38B16 */
    FUN_0991C(g_2992);                                         /* 131:0x38B1C..0x38B26 call 0x38B20 */
    FUN_0991C(g_299F);                                         /* 131:0x38B26..0x38B30 call 0x38B2A */
    FUN_0991C(g_29AB);                                         /* 131:0x38B30..0x38B3A call 0x38B34 */
    FUN_0991C(g_29B8);                                         /* 131:0x38B3A..0x38B44 call 0x38B3E */
    FUN_0991C(g_29C5);                                         /* 131:0x38B44..0x38B4E call 0x38B48 */
    FUN_38BEE();                                              /* 131:0x38B4E..0x38B53 call 0x38B50 */
    FUN_38F16();                                              /* 131:0x38B53..0x38B58 call 0x38B55 */
    FUN_38F1B();                                              /* 131:0x38B58..0x38B5D call 0x38B5A */
    FUN_395A4();                                              /* 131:0x38B5D..0x38B62 call 0x38B5F */
    FUN_395AE();                                              /* 131:0x38B62..0x38B67 call 0x38B64 */
    FUN_3959F();                                              /* 131:0x38B67..0x38B6C call 0x38B69 */
    FUN_395B3();                                              /* 131:0x38B6C..0x38B71 call 0x38B6E */
    FUN_3964E();                                              /* 131:0x38B71..0x38B76 call 0x38B73 */
    FUN_395B8();                                              /* 131:0x38B76..0x38B7B call 0x38B78 */
    FUN_395E5();                                              /* 131:0x38B7B..0x38B80 call 0x38B7D */
    FUN_395EA();                                              /* 131:0x38B80..0x38B85 call 0x38B82 */
    F322_load_spell_data();      /* FUN_395EF, section F322 */  /* 131:0x38B85..0x38B8A call 0x38B87 */
    FUN_3961C();                                              /* 131:0x38B8A..0x38B8F call 0x38B8C */
    FUN_39649();                                              /* 131:0x38B8F..0x38B94 call 0x38B91 */
    FUN_395BD();                                              /* 131:0x38B94..0x38B99 call 0x38B96 */
    FUN_38BA0();                                              /* 131:0x38B99..0x38B9E call 0x38B9B */
}

void far FUN_38BA0(void)
{
    int i;
    for (i = 0;                                               /* 131:0x38BA3..0x38BA7 */
         i < *(int16_t __far *)((uint8_t __far *)_SPELL_DATA + F516_SPELL_DATA_OFF_1C64);           /* 131:0x38BE1..0x38BEC */
         i++)                                                 /* 131:0x38BE0..0x38BE1 */
        g_01A6[i].b2 = g_01A6[i].w0 / (i < 0x23 ? 100 : 50);  /* 131:0x38BA7..0x38BE0 */
}

unsigned far FUN_082A0(char *name, int entry, unsigned first,
                      unsigned count, unsigned recsize)
{
    return FUN_08777(name, entry, 0, 0, first, count, recsize); /* 131:0x82A3..0x82C0 call 0x82BA */
}

void far *far FUN_07F20(unsigned seg)
{
    unsigned s;
    void far *p;
    s = seg;                                                  /* 131:0x7F26..0x7F2C */
    p = MK_FP(s, 0);                                          /* 131:0x7F2C..0x7F37 */
    return p;                                                 /* 131:0x7F37..0x7F3D */
}

unsigned far FUN_08777(char *name, int entry, unsigned dest, int mode,
                      unsigned first, unsigned count, unsigned recsize)
{
    char alt[0x50];                 /* bp-0x84 */
    char path[0x14];                /* bp-0x34 */
    long remaining, end, start, origin;
    unsigned rsize, chunk, seg, paras, nrecs, hdroff, result;
    int zero;

    if (entry < 0)                                            /* 131:0x8780..0x878A */
        FUN_0919A(name, F516_LBX_ERR_OPEN, entry);                             /* 131:0x878A..0x8798 call 0x8792 */
    if (g_738E == 0) {                                        /* 131:0x8798..0x879F */
        g_738E = 1;                                           /* 131:0x879F..0x87A5 */
        g_E5D4 = FUN_07C2E(0x20);                              /* 131:0x87A5..0x87B2 call 0x87A9 */
    }
    FUN_09359(name);                                           /* 131:0x87B2..0x87B9 call 0x87B5 */
    result = FUN_0A46A(name, entry, dest, mode, first, count, recsize); /* 131:0x87B9..0x87D5 call 0x87CA */
    zero = 0;                                                 /* 131:0x87D5..0x87DA */
    if (result != 0)                                          /* 131:0x87DA..0x87E0 */
        goto done;                                            /* 131:0x87E0..0x87E3 */
    if (g_7390 != -1 && FUN_06659(name, g_E5D6) == 0
        && g_E5D2 == zero)                                    /* 131:0x87E3..0x8802 call 0x87EF */
        goto have_header;                                     /* 131:0x8802..0x8805 */
    g_E5D2 = zero;                                            /* 131:0x8805..0x880B */
    if (g_7390 != -1)                                         /* 131:0x880B..0x8812 */
        FUN_08156(g_7390);                                     /* 131:0x8812..0x881C call 0x8816 */
    FUN_06637(g_E5D6, name);                                   /* 131:0x881C..0x8828 call 0x8821 */
    FUN_06637(path, name);                                     /* 131:0x8828..0x8834 call 0x882D */
    FUN_065FE(path, g_73C6);                                   /* 131:0x8834..0x8843 call 0x883C */
    g_7390 = FUN_08136(path);                                  /* 131:0x8843..0x8850 call 0x8847 */
    if (g_7390 == 0) {                                        /* 131:0x8850..0x8857 */
        if (g_7394[0] == 0)                                   /* 131:0x8857..0x885E */
            FUN_0919A(name, F516_LBX_ERR_OPEN, entry);                         /* 131:0x885E..0x886C call 0x8866 */
        FUN_06637(alt, g_7394);                                /* 131:0x886C..0x887C call 0x8875 */
        FUN_065FE(alt, path);                                  /* 131:0x887C..0x888C call 0x8885 */
        g_7390 = FUN_08136(alt);                               /* 131:0x888C..0x889A call 0x8891 */
        if (g_7390 == 0)                                      /* 131:0x889A..0x88A1 */
            FUN_0919A(name, F516_LBX_ERR_OPEN, entry);                         /* 131:0x88A1..0x88AF call 0x88A9 */
    }
    if (g_7390 == 0)                                          /* 131:0x88AF..0x88B6 */
        FUN_0919A(name, F516_LBX_ERR_OPEN, entry);                             /* 131:0x88B6..0x88C4 call 0x88BE */
    origin = 0;                                               /* 131:0x88C4..0x88CE */
    if (FUN_0816A(origin, g_7390) == 0)                        /* 131:0x88CE..0x88E4 call 0x88D8 */
        FUN_0919A(name, F516_LBX_ERR_IO, entry);                             /* 131:0x88E4..0x88F1 call 0x88EC */
    else
        FUN_081BC(g_E5D4, 0x200, g_7390);                      /* 131:0x88F1..0x8902 call 0x88FD */
    if (FUN_07A3D(g_E5D4, 2) != F516_LBX_SIGNATURE)                        /* 131:0x8902..0x8919 call 0x890D */
        FUN_0919A(name, F516_LBX_ERR_SIGNATURE, entry);                             /* 131:0x8919..0x8927 call 0x8921 */
    g_E5D0 = FUN_07A3D(g_E5D4, 0);                             /* 131:0x8927..0x8938 call 0x892E */
have_header:
    if (entry >= g_E5D0)                                      /* 131:0x8938..0x893E */
        FUN_0919A(name, F516_LBX_ERR_ENTRY_RANGE, entry);                             /* 131:0x893E..0x894C call 0x8946 */
    hdroff = (entry << 2) + 8;                                /* 131:0x894C..0x8958 */
    start = FUN_07A4F(g_E5D4, hdroff);                         /* 131:0x8958..0x896C call 0x895F */
    end = FUN_07A4F(g_E5D4, hdroff + 4);                       /* 131:0x896C..0x8984 call 0x8977 */
    remaining = end - start;                                  /* 131:0x8984..0x8996 */
    if (FUN_0816A(start, g_7390) == 0)                         /* 131:0x8996..0x89AC call 0x89A0 */
        FUN_0919A(g_E5D6, F516_LBX_ERR_IO, entry);                           /* 131:0x89AC..0x89BD call 0x89B7 */
    FUN_081E9(&nrecs, 2, g_7390);                              /* 131:0x89BD..0x89D1 call 0x89C9 */
    FUN_081E9(&rsize, 2, g_7390);                              /* 131:0x89D1..0x89E5 call 0x89DD */
    if (rsize == 0 || recsize != rsize)                       /* 131:0x89E5..0x89F3 */
        FUN_0919A(g_E5D6, F516_LBX_ERR_RECORD_SIZE, entry);                           /* 131:0x89F3..0x8A04 call 0x89FE */
    if (first + count > nrecs)                                /* 131:0x8A04..0x8A0F */
        FUN_0919A(g_E5D6, F516_LBX_ERR_RECORD_RANGE, entry);                          /* 131:0x8A0F..0x8A20 call 0x8A1A */
    start += (unsigned long)first * rsize + F516_LBX_RECORDS_HEADER_SIZE;                /* 131:0x8A20..0x8A3B call 0x8A2A */
    if (FUN_0816A(start, g_7390) == 0)                         /* 131:0x8A3B..0x8A51 call 0x8A45 */
        FUN_0919A(g_E5D6, F516_LBX_ERR_IO, entry);                           /* 131:0x8A51..0x8A62 call 0x8A5C */
    remaining = (unsigned long)count * rsize;                 /* 131:0x8A62..0x8A77 call 0x8A6C */
    paras = (unsigned)(remaining / 16) + 1;                   /* 131:0x8A77..0x8A8D call 0x8A84 */
    switch (mode) {                                           /* 131:0x8A8D..0x8AA4 */
    case F516_LBX_MODE_0:
        result = FUN_07C78(paras);                             /* 131:0x8AA4..0x8AB0 call 0x8AA7 */
        if (result == 0)                                      /* 131:0x8AB0..0x8AB6 */
            FUN_0919A(name, F516_LBX_ERR_ALLOC, entry);                         /* 131:0x8AB6..0x8AC4 call 0x8ABE */
        break;                                                /* 131:0x8AC4..0x8AC7 */
    case F516_LBX_MODE_1:
        if (FUN_07A02(dest) == 0)                              /* 131:0x8AC7..0x8AD4 call 0x8ACA */
            FUN_0919A(name, F516_LBX_ERR_IO, entry);                         /* 131:0x8AD4..0x8AE2 call 0x8ADC */
        if (FUN_07A3D(dest, 8) - 1 < paras)                    /* 131:0x8AE2..0x8AF6 call 0x8AE9 */
            FUN_0919A(name, F516_LBX_ERR_ARENA_ROOM_1, entry, paras - FUN_07A3D(dest, 8) + 1); /* 131:0x8AF6..0x8B19 call 0x8AFD 0x8B13 */
        result = dest + 1;                                    /* 131:0x8B19..0x8B20 */
        FUN_07A7D(dest, 10, paras + 1);                        /* 131:0x8B20..0x8B25, 0x8B25..0x8B36 call 0x8B2C */
        break;
    case F516_LBX_MODE_2:
        if (FUN_07A02(dest) == 0)                              /* 131:0x8B36..0x8B43 call 0x8B39 */
            FUN_0919A(name, F516_LBX_ERR_IO, entry);                         /* 131:0x8B43..0x8B51 call 0x8B4B */
        if (FUN_07EED(dest) < paras)                           /* 131:0x8B51..0x8B5F call 0x8B54 */
            FUN_0919A(name, F516_LBX_ERR_ARENA_ROOM_2, entry, paras - FUN_07EED(dest)); /* 131:0x8B5F..0x8B7C call 0x8B62 0x8B76 */
        result = dest + FUN_07A3D(dest, 10);                   /* 131:0x8B7C..0x8B92 call 0x8B83 */
        FUN_07A7D(dest, 10, paras + FUN_07A3D(dest, 10));       /* 131:0x8B92..0x8BA9, 0x8B25..0x8B36 call 0x8B2C 0x8B99 */
        break;
    }
    seg = result;                                             /* 131:0x8BA9..0x8BAF */
    chunk = 0x8000;                                           /* 131:0x8BAF..0x8BB6 */
    while (remaining >= 0x8000L) {                            /* 131:0x8BE8..0x8BF7 */
        remaining -= 0x8000;                                  /* 131:0x8BB6..0x8BBF */
        if (FUN_081BC(seg, chunk, g_7390) == 0)                /* 131:0x8BBF..0x8BD5 call 0x8BC9 */
            FUN_0919A(name, F516_LBX_ERR_IO, entry);                         /* 131:0x8BD5..0x8BE3 call 0x8BDD */
        seg += 0x800;                                         /* 131:0x8BE3..0x8BE8 */
    }
    if (remaining > 0) {                                      /* 131:0x8BF7..0x8C05 */
        chunk = (unsigned)remaining;                          /* 131:0x8C05..0x8C0B */
        if (FUN_081BC(seg, chunk, g_7390) == 0)                /* 131:0x8C0B..0x8C21 call 0x8C15 */
            FUN_0919A(name, F516_LBX_ERR_IO, entry);                         /* 131:0x8C21..0x8C2F call 0x8C29 */
    }
done:
    FUN_07795();                                               /* 131:0x8C2F..0x8C34 call 0x8C2F */
    return result;                                            /* 131:0x8C34..0x8C39 */
}

/* ========================================================================
 * F571 -- MoM 1.31 FUN_DB3C8, producer of four battlefield cost grids.
 * Code [0xDB3C8,0xDB7CA), overlay 154; switch data [0xDB7CB,0xDB7D5).
 * F571.cost-grid-producer.evidence.md owns the ledger and binary provenance.
 *
 * Uses F544's raw battlefield/grid notation. Each access independently reloads
 * far DS:0x9274, with 16-bit effective-offset wrapping; no cached pointer or
 * flat-object allocation size is implied. These are memory-access notation,
 * not additional engine calls. All row/column arithmetic is in signed range.
 *
 * Caller-shaped signature: 0xD98CE..0xD98DA supplies and removes two word
 * arguments, neither read here. Their signedness/meaning and original C return
 * type are unknown. Displayed void is memory-effect pseudocode: machine AX
 * retains 441, DX 0 and CX 22, not an inferred return-value contract.
 * ======================================================================== */
void __far FUN_DB3C8(uint16_t unused_0, uint16_t unused_1)
{
    int16_t r;       /* CX */
    int16_t c;       /* SI; incoming SI saved/restored */
    uint16_t v;      /* zero-extended byte; DI saved/restored */

    /*
     * Pass 1: complete 22 x 21 traversal.
     * Signed row test: 131:0xDB53F JGE exits at r >= 22.
     * Signed column test: 131:0xDB536 JGE exits at c >= 21.
     */
    for (r = 0; r < (int16_t)22; ++r) {
        for (c = 0; c < (int16_t)21; ++c) {
            v = (uint16_t)F544_BF_GRID(0x039C, r, c);
            /* 131:0xDB3E6 byte load; 131:0xDB3EB clears AH. */

            /*
             * 131:0xDB3F4 unsigned JBE admits 0..4.
             * 131:0xDB3F6 otherwise jumps to 131:0xDB532.
             * Values 5..255 perform no store in this pass.
             */
            if ((uint32_t)v > UINT32_C(4))
                goto pass1_next;

            switch (v) { /* 131:0xDB3FB indirect dispatch */
            case 0:      /* destination 131:0xDB400 */
case0_body:
                F544_BF_GRID(0x0738, r, c) = 0x02; /* 131:0xDB40F */
                F544_BF_GRID(0x0906, r, c) = 0x02; /* 131:0xDB424 */
                F544_BF_GRID(0x0AD4, r, c) = 0x02; /* 131:0xDB439 */
tail_ff:
                F544_BF_GRID(0x0CA2, r, c) = 0xFF; /* 131:0xDB44E */
                goto pass1_next;         /* 131:0xDB454 */

            case 1:      /* destination 131:0xDB457 */
                F544_BF_GRID(0x0738, r, c) = 0x04; /* 131:0xDB466 */
                F544_BF_GRID(0x0906, r, c) = 0x02; /* 131:0xDB47B */
                F544_BF_GRID(0x0AD4, r, c) = 0x04; /* 131:0xDB490 */
                goto tail_ff;
                /* 131:0xDB496 -> 131:0xDB43F */

            case 2:      /* destination 131:0xDB498 */
                goto case0_body;
                /* 131:0xDB498 -> 131:0xDB400 */

            case 3:      /* destination 131:0xDB49B */
                F544_BF_GRID(0x0738, r, c) = 0x04; /* 131:0xDB4AA */
                F544_BF_GRID(0x0906, r, c) = 0x02; /* 131:0xDB4BF */
                F544_BF_GRID(0x0AD4, r, c) = 0x04; /* 131:0xDB4D4 */
                goto tail_02;
                /* 131:0xDB4DA -> 131:0xDB51B */

            case 4:      /* destination 131:0xDB4DC */
                F544_BF_GRID(0x0738, r, c) = 0xFF; /* 131:0xDB4EB */
                F544_BF_GRID(0x0906, r, c) = 0x02; /* 131:0xDB500 */
                F544_BF_GRID(0x0AD4, r, c) = 0xFF; /* 131:0xDB515 */
tail_02:
                F544_BF_GRID(0x0CA2, r, c) = 0x02; /* 131:0xDB52A */
                goto pass1_next;         /* 131:0xDB530 */
            }

pass1_next:
            ; /* 131:0xDB532 increments c before its signed test. */
        }
        /* 131:0xDB53B increments r before its signed test. */
    }

    /*
     * Pass 2: begins only after all of pass 1.
     * Signed column JL: 131:0xDB5C7, c < 21.
     * Signed row JGE: 131:0xDB5CD, exit at r >= 22.
     */
    for (r = 0; r < (int16_t)22; ++r) {
        for (c = 0; c < (int16_t)21; ++c) {
            v = (uint16_t)F544_BF_GRID(0x056A, r, c);
            /* 131:0xDB55C byte load; 131:0xDB561 clears AH. */

            /*
             * 131:0xDB567 skips on v == 0.
             * 131:0xDB56D skips on v == 0x0081.
             * Equality comparisons have no signed-order distinction.
             */
            if (v != (uint16_t)0 && v != (uint16_t)0x0081) {
                F544_BF_GRID(0x0738, r, c) = 0x01; /* 131:0xDB57E */
                F544_BF_GRID(0x0906, r, c) = 0x02; /* 131:0xDB593 */
                F544_BF_GRID(0x0AD4, r, c) = 0x01; /* 131:0xDB5A8 */
                F544_BF_GRID(0x0CA2, r, c) = 0xFF; /* 131:0xDB5BD */
            }
            /* 131:0xDB5C3 increments c. */
        }
        /* 131:0xDB5C9 increments r. */
    }

    /*
     * Pass 3.
     * 131:0xDB636 JG tests signed (int16_t)(11-r) > c.
     * 131:0xDB63C JL tests signed r < 11.
     * SUB is 16-bit; these actual values do not overflow.
     */
    for (r = 0; r < (int16_t)11; ++r) {
        for (c = 0; (int16_t)(11 - r) > c; ++c) {
            F544_BF_GRID(0x0738, r, c) = 0xFF; /* 131:0xDB5E9 */
            F544_BF_GRID(0x0906, r, c) = 0xFF; /* 131:0xDB5FE */
            F544_BF_GRID(0x0AD4, r, c) = 0xFF; /* 131:0xDB613 */
            F544_BF_GRID(0x0CA2, r, c) = 0xFF; /* 131:0xDB628 */
        }
    }

    /*
     * Pass 4.
     * 131:0xDB69E adds 0xFFF7 modulo 65536: low-word r-9.
     * 131:0xDB6A3 JG tests signed (int16_t)(r-9) > c.
     * 131:0xDB6A9 JL tests signed r < 22.
     */
    for (r = 10; r < (int16_t)22; ++r) {
        for (c = 0; (int16_t)(r - 9) > c; ++c) {
            F544_BF_GRID(0x0738, r, c) = 0xFF; /* 131:0xDB656 */
            F544_BF_GRID(0x0906, r, c) = 0xFF; /* 131:0xDB66B */
            F544_BF_GRID(0x0AD4, r, c) = 0xFF; /* 131:0xDB680 */
            F544_BF_GRID(0x0CA2, r, c) = 0xFF; /* 131:0xDB695 */
        }
    }

    /*
     * Pass 5.
     * 131:0xDB6B1 forms low-word r+10.
     * 131:0xDB710 JL tests signed c < 21.
     * 131:0xDB716 JL tests signed r < 12.
     * r == 11 starts at c == 21 and performs no stores.
     */
    for (r = 0; r < (int16_t)12; ++r) {
        for (c = (int16_t)(r + 10); c < (int16_t)21; ++c) {
            F544_BF_GRID(0x0738, r, c) = 0xFF; /* 131:0xDB6C7 */
            F544_BF_GRID(0x0906, r, c) = 0xFF; /* 131:0xDB6DC */
            F544_BF_GRID(0x0AD4, r, c) = 0xFF; /* 131:0xDB6F1 */
            F544_BF_GRID(0x0CA2, r, c) = 0xFF; /* 131:0xDB706 */
        }
    }

    /*
     * Pass 6.
     * 131:0xDB720 forms low-word 32-r.
     * 131:0xDB77E JL tests signed c < 21.
     * 131:0xDB784 JL tests signed r < 22.
     * r == 10 starts at c == 22; r == 11 starts at c == 21.
     * Both iterations perform no stores.
     */
    for (r = 10; r < (int16_t)22; ++r) {
        for (c = (int16_t)(32 - r); c < (int16_t)21; ++c) {
            F544_BF_GRID(0x0738, r, c) = 0xFF; /* 131:0xDB735 */
            F544_BF_GRID(0x0906, r, c) = 0xFF; /* 131:0xDB74A */
            F544_BF_GRID(0x0AD4, r, c) = 0xFF; /* 131:0xDB75F */
            F544_BF_GRID(0x0CA2, r, c) = 0xFF; /* 131:0xDB774 */
        }
    }

    /*
     * Separate pointer reloads and 16-bit word reads.
     * The second read occurs only if the first is nonzero.
     * 131:0xDB790 and 131:0xDB79C are equality exits.
     */
    if (F544_BF_W(0x14F2) != (uint16_t)0) {
        if (F544_BF_W(0x14F2) != (uint16_t)2) {
            F544_BF_B(0x0825) = 0xFF; /* 131:0xDB7A2 */
            F544_BF_B(0x09F3) = 0xFF; /* 131:0xDB7AC */
            F544_BF_B(0x0BC1) = 0xFF; /* 131:0xDB7B6 */
            F544_BF_B(0x0D8F) = 0xFF; /* 131:0xDB7C0 */
        }
    }

    /* 131:0xDB7C6..0xDB7C8 restore DI, SI, BP. */
    return; /* 131:0xDB7C9 RETF; no inferred C return-value contract. */
}

/* ========================================================================
 * F576: MoM 1.31 redraw per-unit outline selector, [0x7B9EA,0x7BD5E).
 * Evidence: F576.redraw-unit.evidence.md. Other builds are not derived here.
 * Machine-state C notation: W16(seg,off) is a little-endian word lvalue;
 * its effective offset wraps to 16 bits. PUSH16/POP16 use SS:SP and wrap SP.
 * LOAD_FAR_ES_BX reads offset then segment from the named DS slot.
 * IMUL16_AX(x) assigns signed AX*x to DX:AX. These are notation primitives,
 * not executable callees. AX/BX/CX/DX/SI/DI/BP/SP/DS/ES/SS are registers.
 * The memory-resident locals and pointer reloads deliberately retain aliases.
 * Field names join the existing record layout; category meanings are not
 * derived here. No allocation separation or downstream noninterference claim.
 * ======================================================================== */
#define F576_BU_STRIDE 0x6E
#define F576_BU_enchantments_lo 0x3A
#define F576_BU_enchantments_hi 0x3C
#define F576_BU_Combat_Effects 0x22
#define F576_BU_Abilities 0x1C
#define F576_UNIT_enchantments_lo 0x18
#define F576_UNIT_enchantments_hi 0x1A
#define F576_OUTLINE_UNKNOWN_FFFF 0xFFFF
#define F576_OUTLINE_UNKNOWN_0 0x0000
#define F576_OUTLINE_UNKNOWN_1 0x0001
#define F576_OUTLINE_UNKNOWN_2 0x0002
#define F576_OUTLINE_UNKNOWN_3 0x0003
#define F576_OUTLINE_UNKNOWN_4 0x0004
#define F576_COMBAT_EFFECTS_UNKNOWN_0800 0x0800
#define F576_ENCHANTMENTS_LO_UNKNOWN_8000 0x8000
#define F576_ENCHANTMENTS_LO_UNKNOWN_0001 0x0001
#define F576_ENCHANTMENTS_LO_UNKNOWN_0002 0x0002
#define F576_ENCHANTMENTS_LO_UNKNOWN_0004 0x0004
#define F576_ENCHANTMENTS_LO_UNKNOWN_0008 0x0008
#define F576_ENCHANTMENTS_LO_UNKNOWN_0010 0x0010
#define F576_ENCHANTMENTS_LO_UNKNOWN_0020 0x0020
#define F576_ENCHANTMENTS_LO_UNKNOWN_0040 0x0040
#define F576_ENCHANTMENTS_LO_UNKNOWN_0080 0x0080
#define F576_ENCHANTMENTS_LO_UNKNOWN_0100 0x0100
#define F576_ENCHANTMENTS_LO_UNKNOWN_0200 0x0200
#define F576_ENCHANTMENTS_LO_UNKNOWN_0400 0x0400
#define F576_ENCHANTMENTS_LO_UNKNOWN_0800 0x0800
#define F576_ENCHANTMENTS_LO_UNKNOWN_1000 0x1000
#define F576_ENCHANTMENTS_LO_UNKNOWN_2000 0x2000
#define F576_ENCHANTMENTS_LO_UNKNOWN_4000 0x4000
#define F576_ENCHANTMENTS_HI_UNKNOWN_0001 0x0001
#define F576_ENCHANTMENTS_HI_UNKNOWN_0002 0x0002
#define F576_ENCHANTMENTS_HI_UNKNOWN_0004 0x0004
#define F576_ENCHANTMENTS_HI_UNKNOWN_0008 0x0008
#define F576_ENCHANTMENTS_HI_UNKNOWN_0010 0x0010
#define F576_ENCHANTMENTS_HI_UNKNOWN_0020 0x0020
#define F576_ENCHANTMENTS_HI_UNKNOWN_0040 0x0040
#define F576_ENCHANTMENTS_HI_UNKNOWN_0080 0x0080
#define F576_ENCHANTMENTS_HI_UNKNOWN_0100 0x0100
#define F576_ENCHANTMENTS_HI_UNKNOWN_0200 0x0200
#define F576_ENCHANTMENTS_HI_UNKNOWN_0400 0x0400
#define F576_ENCHANTMENTS_HI_UNKNOWN_0800 0x0800
#define F576_ENCHANTMENTS_HI_UNKNOWN_1000 0x1000
#define F576_ENCHANTMENTS_HI_UNKNOWN_2000 0x2000
#define F576_ENCHANTMENTS_HI_UNKNOWN_4000 0x4000
#define F576_ENCHANTMENTS_HI_UNKNOWN_8000 0x8000
#define F576_HI W16(SS,(uint16_t)(BP-2))
#define F576_LO W16(SS,(uint16_t)(BP-4))
#define F576_FX W16(SS,(uint16_t)(BP-6))
/* Preserve both local reads and register masks even for a one-half test. */
#define F576_TEST(h,l) (AX=F576_HI, DX=F576_LO, DX&=(l), AX&=(h), DX|=AX)

void __far FUN_7B9EA(uint16_t battle_unit_idx)
{
    PUSH16(BP); BP=SP; SP=(uint16_t)(SP-6); /* 131:0x7B9EA, 131:0x7B9EB, 131:0x7B9ED */
    PUSH16(SI); PUSH16(DI); /* 131:0x7B9F0, 131:0x7B9F1 */
    DI=W16(SS,(uint16_t)(BP+6)); /* 131:0x7B9F2: battle_unit_idx */
    SI=F576_OUTLINE_UNKNOWN_FFFF; /* 131:0x7B9F5 */
    AX=DI; DX=F576_BU_STRIDE; IMUL16_AX(DX); /* 131:0x7B9F8, 131:0x7B9FA, 131:0x7B9FD */
    LOAD_FAR_ES_BX(DS_BATTLE_UNITS); BX=(uint16_t)(BX+AX); /* 131:0x7B9FF, 131:0x7BA03 */
    AX=W16(ES,(uint16_t)(BX+F576_BU_enchantments_hi)); /* 131:0x7BA05 */
    DX=W16(ES,(uint16_t)(BX+F576_BU_enchantments_lo)); /* 131:0x7BA09 */
    PUSH16(AX); AX=DI; BX=F576_BU_STRIDE; PUSH16(DX); /* 131:0x7BA0D, 131:0x7BA0E, 131:0x7BA10, 131:0x7BA13 */
    IMUL16_AX(BX); LOAD_FAR_ES_BX(DS_BATTLE_UNITS); BX=(uint16_t)(BX+AX); /* 131:0x7BA14, 131:0x7BA16, 131:0x7BA1A */
    AX=W16(ES,(uint16_t)(BX+F572_BU_FIELD_unit_idx)); /* 131:0x7BA1C */
    CL=5; AX=(uint16_t)(AX<<CL); /* 131:0x7BA20, 131:0x7BA22: _UNITS stride 0x20 */
    LOAD_FAR_ES_BX(DS_UNITS); BX=(uint16_t)(BX+AX); /* 131:0x7BA24, 131:0x7BA28 */
    AX=POP16(); AX|=W16(ES,(uint16_t)(BX+F576_UNIT_enchantments_lo)); /* 131:0x7BA2A, 131:0x7BA2B */
    DX=POP16(); DX|=W16(ES,(uint16_t)(BX+F576_UNIT_enchantments_hi)); /* 131:0x7BA2F, 131:0x7BA30 */
    F576_HI=DX; F576_LO=AX; /* 131:0x7BA34, 131:0x7BA37 */
    AX=DI; DX=F576_BU_STRIDE; IMUL16_AX(DX); /* 131:0x7BA3A, 131:0x7BA3C, 131:0x7BA3F */
    LOAD_FAR_ES_BX(DS_BATTLE_UNITS); BX=(uint16_t)(BX+AX); /* 131:0x7BA41, 131:0x7BA45 */
    AX=W16(ES,(uint16_t)(BX+F576_BU_Combat_Effects)); F576_FX=AX; /* 131:0x7BA47, 131:0x7BA4B */
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_8000)!=0) goto SUPPRESS; /* 131:0x7BA4E, 131:0x7BA54, 131:0x7BA5D */
    AX=DI; DX=F576_BU_STRIDE; IMUL16_AX(DX); /* 131:0x7BA5F, 131:0x7BA61, 131:0x7BA64 */
    LOAD_FAR_ES_BX(DS_BATTLE_UNITS); BX=(uint16_t)(BX+AX); /* 131:0x7BA66, 131:0x7BA6A */
    if ((W16(ES,(uint16_t)(BX+F576_BU_Abilities))&UA_INVISIBILITY)==0) goto TEST_ANY; /* 131:0x7BA6C, 131:0x7BA72 */
SUPPRESS:
    F576_HI=0; F576_LO=0; F576_FX=0; /* 131:0x7BA74, 131:0x7BA79, 131:0x7BA7E */
TEST_ANY:
    AX=F576_LO; AX|=F576_HI; /* 131:0x7BA83, 131:0x7BA86 */
    if (AX!=0) goto SELECT; /* 131:0x7BA89 */
    if (F576_FX!=0) goto SELECT; /* 131:0x7BA8B, 131:0x7BA8F */
    goto STORE; /* 131:0x7BA91 */
SELECT:
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0040)!=0) { /* 131:0x7BAA2 */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BAA4 */
        goto STORE; /* 131:0x7BAA7 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0004,0)!=0) { /* 131:0x7BAB8 */
        SI=F576_OUTLINE_UNKNOWN_4; /* 131:0x7BABA */
        goto STORE; /* 131:0x7BABD */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_4000,0)!=0) { /* 131:0x7BACE */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BAD0 */
        goto STORE; /* 131:0x7BAD3 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_1000,0)!=0) { /* 131:0x7BAE4 */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BAE6 */
        goto STORE; /* 131:0x7BAE9 */
    }
    if ((F576_FX&F576_COMBAT_EFFECTS_UNKNOWN_0800)!=0) { /* 131:0x7BAF1 */
        SI=F576_OUTLINE_UNKNOWN_4; /* 131:0x7BAF3 */
        goto STORE; /* 131:0x7BAF6 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0010)!=0) { /* 131:0x7BB07 */
        SI=F576_OUTLINE_UNKNOWN_1; /* 131:0x7BB09 */
        goto STORE; /* 131:0x7BB0C */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0400,0)!=0) { /* 131:0x7BB1D */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BB1F */
        goto STORE; /* 131:0x7BB22 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_1000)!=0) { /* 131:0x7BB34 */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BB36 */
        goto STORE; /* 131:0x7BB39 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0008,0)!=0) { /* 131:0x7BB4A */
        SI=F576_OUTLINE_UNKNOWN_4; /* 131:0x7BB4C */
        goto STORE; /* 131:0x7BB4F */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0001,0)!=0) { /* 131:0x7BB60 */
        SI=F576_OUTLINE_UNKNOWN_4; /* 131:0x7BB62 */
        goto STORE; /* 131:0x7BB65 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0400)!=0) { /* 131:0x7BB77 */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BB79 */
        goto STORE; /* 131:0x7BB7C */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0040,0)!=0) { /* 131:0x7BB8D */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BB8F */
        goto STORE; /* 131:0x7BB92 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_8000,0)!=0) { /* 131:0x7BBA3 */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BBA5 */
        goto STORE; /* 131:0x7BBA8 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0080)!=0) { /* 131:0x7BBBA */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BBBC */
        goto STORE; /* 131:0x7BBBF */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0002,0)!=0) { /* 131:0x7BBD0 */
        SI=F576_OUTLINE_UNKNOWN_4; /* 131:0x7BBD2 */
        goto STORE; /* 131:0x7BBD5 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0020,0)!=0) { /* 131:0x7BBE6 */
        SI=F576_OUTLINE_UNKNOWN_0; /* 131:0x7BBE8 */
        goto STORE; /* 131:0x7BBEA */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0020)!=0) { /* 131:0x7BBFB */
        SI=F576_OUTLINE_UNKNOWN_1; /* 131:0x7BBFD */
        goto STORE; /* 131:0x7BC00 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0800,0)!=0) { /* 131:0x7BC11 */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BC13 */
        goto STORE; /* 131:0x7BC16 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0001)!=0) { /* 131:0x7BC27 */
        SI=F576_OUTLINE_UNKNOWN_0; /* 131:0x7BC29 */
        goto STORE; /* 131:0x7BC2B */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0002)!=0) { /* 131:0x7BC3C */
        SI=F576_OUTLINE_UNKNOWN_4; /* 131:0x7BC3E */
        goto STORE; /* 131:0x7BC41 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_4000)!=0) { /* 131:0x7BC53 */
        SI=F576_OUTLINE_UNKNOWN_4; /* 131:0x7BC55 */
        goto STORE; /* 131:0x7BC58 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0100,0)!=0) { /* 131:0x7BC69 */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BC6B */
        goto STORE; /* 131:0x7BC6E */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0004)!=0) { /* 131:0x7BC7F */
        SI=F576_OUTLINE_UNKNOWN_1; /* 131:0x7BC81 */
        goto STORE; /* 131:0x7BC84 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_2000,0)!=0) { /* 131:0x7BC95 */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BC97 */
        goto STORE; /* 131:0x7BC9A */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0100)!=0) { /* 131:0x7BCAC */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BCAE */
        goto STORE; /* 131:0x7BCB1 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_2000)!=0) { /* 131:0x7BCC3 */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BCC5 */
        goto STORE; /* 131:0x7BCC8 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0008)!=0) { /* 131:0x7BCD8 */
        SI=F576_OUTLINE_UNKNOWN_1; /* 131:0x7BCDA */
        goto STORE; /* 131:0x7BCDD */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0800)!=0) { /* 131:0x7BCEE */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BCF0 */
        goto STORE; /* 131:0x7BCF3 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0010,0)!=0) { /* 131:0x7BD03 */
        SI=F576_OUTLINE_UNKNOWN_0; /* 131:0x7BD05 */
        goto STORE; /* 131:0x7BD07 */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0200,0)!=0) { /* 131:0x7BD17 */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BD19 */
        goto STORE; /* 131:0x7BD1C */
    }
    if (F576_TEST(F576_ENCHANTMENTS_HI_UNKNOWN_0080,0)!=0) { /* 131:0x7BD2C */
        SI=F576_OUTLINE_UNKNOWN_2; /* 131:0x7BD2E */
        goto STORE; /* 131:0x7BD31 */
    }
    if (F576_TEST(0,F576_ENCHANTMENTS_LO_UNKNOWN_0200)!=0) { /* 131:0x7BD42 */
        SI=F576_OUTLINE_UNKNOWN_3; /* 131:0x7BD44 */
    }
STORE:
    AX=DI; DX=F576_BU_STRIDE; IMUL16_AX(DX); /* 131:0x7BD47, 131:0x7BD49, 131:0x7BD4C */
    LOAD_FAR_ES_BX(DS_BATTLE_UNITS); BX=(uint16_t)(BX+AX); /* 131:0x7BD4E, 131:0x7BD52 */
    W16(ES,(uint16_t)(BX+F572_BU_FIELD_outline_magic_realm))=SI; /* 131:0x7BD54 */
    DI=POP16(); SI=POP16(); SP=BP; BP=POP16(); /* 131:0x7BD58, 131:0x7BD59, 131:0x7BD5A, 131:0x7BD5C */
    RETF(); /* 131:0x7BD5D: consumes IP/CS, leaves argument. AX/DX retain product,
               ES/BX retain final pointer, CL=5, CH unchanged; arithmetic flags from
               131:0x7BD52. Saved-register restoration requires an intact frame. */
}
#undef F576_TEST
#undef F576_HI
#undef F576_LO
#undef F576_FX


/* F577: complete MoM 1.31 record-facing redraw bodies. See
 * F577.redraw-records.evidence.md for binary hashes and conditional composition.
 * This is architectural C-shaped reference source, not host-executable C.
 * F577_B/W are byte/word lvalues at segment:wrap16(offset), with real aliases.
 * Arithmetic macros set native flags and return their native-width result;
 * CMP/TEST only set flags, INC/DEC preserve CF. Plain MOV assignments preserve
 * flags. Byte registers alias word halves. IMUL uses signed AX*operand -> DX:AX;
 * DIV/IDIV use DX:AX -> AX quotient, DX remainder, with native divide errors.
 * CBW/CWD sign-extend without changing flags. LES reloads both pointer words.
 * PUSH writes SS:SP after decrement; POP reads then advances SP. No abstract
 * local is substituted for memory, including saved words and outgoing arguments.
 * OUT is an inline port operation. CALL_FAR alone emits the displayed native
 * call and its CS/IP return-frame writes; RETF consumes that frame. Other macros
 * are inline semantics. The raw return-site argument identifies the continuation,
 * not the numeric IP pushed. Native IP is relative to the actual caller CS.
 * There are no hidden calls. Input values and saved-register
 * restoration remain subject to the actual memory accesses, not assumed aliasing.
 */
#define F577_BU_Movement_Flags 0x16
#define F577_BU_Combat_Effects 0x22
#define F577_BU_hits 0x10
#define F577_BU_Max_Figures 0x13
#define F577_BU_Cur_Figures 0x0D
#define F577_BU_front_figure_damage 0x39
#define F577_DS_DRAW_SEGMENT 0x76EC
#define F577_X_LOW_BITS 0x0003
#define F577_MASK_WRAP_THRESHOLD 0x09

/* F577 whole-body coverage ledger: MoM 1.31.
| N | build | Start | End | Within | Disposition | Title |
|---|---|---|---|---|---|---|
| 0 | mom131 | `0x762FB` | `0x76350` | — | reconstructed | F577 complete body |
| 0 | mom131 | `0x77729` | `0x7782A` | — | reconstructed | F577 complete body |
| 0 | mom131 | `0xBB1E` | `0xBC27` | — | reconstructed | F577 complete body |
*/
enum {
    F577_BU_STRIDE       = 0x006E,

    F577_EXTENT_SCALE       = 0x0014,
    F577_EXTENT_HIGH_THRESHOLD   = 0x000D,
    F577_EXTENT_MIDDLE_THRESHOLD   = 0x0006,
    F577_OUTPUT_UNKNOWN_HIGH       = 0x00D9,
    F577_OUTPUT_UNKNOWN_MIDDLE     = 0x00D3,
    F577_OUTPUT_UNKNOWN_LOW        = 0x00CA,

    F577_SEGMENT_STEP_FORWARD    = 0x0005,
    F577_SEGMENT_STEP_REVERSE    = 0xFFFB,
    F577_ACCUMULATOR_UNIT        = 0x0100,
    F577_ACCUMULATOR_INITIAL     = 0x0080,

    F577_PORT_INDEX            = 0x03C4,
    F577_PORT_DATA             = 0x03C5,
    F577_PORT_INDEX_VALUE        = 0x02
};

void FUN_762FB(void)
{
    F577_PUSH16(BP);                              /* 131:0x762FB */
    BP = SP;                                /* 131:0x762FC */
    F577_PUSH16(SI);                              /* 131:0x762FE */
    SI = F577_W(SS, BP + 6);                      /* 131:0x762FF */
    CX = F577_XOR16(CX, CX);                      /* 131:0x76302 */

    AX = SI;                                /* 131:0x76304 */
    DX = F577_BU_STRIDE;                            /* 131:0x76306 */
    F577_IMUL16(DX);                             /* 131:0x76309 */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x7630B */
    BX = F577_ADD16(BX, AX);                      /* 131:0x7630F */
    F577_TEST8(F577_B(ES, BX + F577_BU_Movement_Flags), MV_FLYING);           /* 131:0x76311 */
    if (ZF) goto L7631B;                     /* 131:0x76316: JE */
    CX = 1;                                 /* 131:0x76318 */

L7631B:
    AX = SI;                                /* 131:0x7631B */
    DX = F577_BU_STRIDE;                            /* 131:0x7631D */
    F577_IMUL16(DX);                             /* 131:0x76320 */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x76322 */
    BX = F577_ADD16(BX, AX);                      /* 131:0x76326 */
    F577_TEST16(F577_W(ES, BX + F577_BU_Combat_Effects), BUE_WEB);        /* 131:0x76328 */
    if (ZF) goto L76332;                     /* 131:0x7632E: JE */
    CX = F577_XOR16(CX, CX);                      /* 131:0x76330 */

L76332:
    AX = SI;                                /* 131:0x76332 */
    DX = F577_BU_STRIDE;                            /* 131:0x76334 */
    F577_IMUL16(DX);                             /* 131:0x76337 */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x76339 */
    BX = F577_ADD16(BX, AX);                      /* 131:0x7633D */
    F577_TEST16(F577_W(ES, BX + F577_BU_Combat_Effects), BUE_BLACK_SLEEP);        /* 131:0x7633F */
    if (ZF) goto L76349;                     /* 131:0x76345: JE */
    CX = F577_XOR16(CX, CX);                      /* 131:0x76347 */

L76349:
    AX = CX;                                /* 131:0x76349 */
    goto L7634D;                            /* 131:0x7634B */

L7634D:
    F577_POP16(SI);                              /* 131:0x7634D */
    F577_POP16(BP);                              /* 131:0x7634E */
    F577_RETF();                                   /* 131:0x7634F */
}

void FUN_77729(void)
{
    F577_PUSH16(BP);                              /* 131:0x77729 */
    BP = SP;                                /* 131:0x7772A */
    SP = F577_SUB16(SP, 8);                       /* 131:0x7772C */
    F577_PUSH16(SI);                              /* 131:0x7772F */
    F577_PUSH16(DI);                              /* 131:0x77730 */
    SI = F577_W(SS, BP + 6);                      /* 131:0x77731 */

    AX = SI;                                /* 131:0x77734 */
    DX = F577_BU_STRIDE;                            /* 131:0x77736 */
    F577_IMUL16(DX);                             /* 131:0x77739 */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x7773B */
    BX = F577_ADD16(BX, AX);                      /* 131:0x7773F */
    AL = F577_B(ES, BX + F577_BU_hits);                   /* 131:0x77741 */
    F577_CBW();                                    /* 131:0x77745 */
    F577_PUSH16(AX);                              /* 131:0x77746 */

    AX = SI;                                /* 131:0x77747 */
    DX = F577_BU_STRIDE;                            /* 131:0x77749 */
    F577_IMUL16(DX);                             /* 131:0x7774C */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x7774E */
    BX = F577_ADD16(BX, AX);                      /* 131:0x77752 */
    AL = F577_B(ES, BX + F577_BU_Max_Figures);                   /* 131:0x77754 */
    F577_CBW();                                    /* 131:0x77758 */
    DX = AX;                                /* 131:0x77759 */
    F577_POP16(AX);                              /* 131:0x7775B */
    F577_IMUL16(DX);                             /* 131:0x7775C */
    F577_W(SS, BP - 2) = AX;                      /* 131:0x7775E */

    AX = SI;                                /* 131:0x77761 */
    DX = F577_BU_STRIDE;                            /* 131:0x77763 */
    F577_IMUL16(DX);                             /* 131:0x77766 */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x77768 */
    BX = F577_ADD16(BX, AX);                      /* 131:0x7776C */
    AL = F577_B(ES, BX + F577_BU_Max_Figures);                   /* 131:0x7776E */
    F577_CBW();                                    /* 131:0x77772 */
    F577_PUSH16(AX);                              /* 131:0x77773 */

    AX = SI;                                /* 131:0x77774 */
    DX = F577_BU_STRIDE;                            /* 131:0x77776 */
    F577_IMUL16(DX);                             /* 131:0x77779 */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x7777B */
    BX = F577_ADD16(BX, AX);                      /* 131:0x7777F */
    AL = F577_B(ES, BX + F577_BU_Cur_Figures);                   /* 131:0x77781 */
    F577_CBW();                                    /* 131:0x77785 */
    DX = AX;                                /* 131:0x77786 */
    F577_POP16(AX);                              /* 131:0x77788 */
    AX = F577_SUB16(AX, DX);                      /* 131:0x77789 */
    F577_PUSH16(AX);                              /* 131:0x7778B */

    AX = SI;                                /* 131:0x7778C */
    DX = F577_BU_STRIDE;                            /* 131:0x7778E */
    F577_IMUL16(DX);                             /* 131:0x77791 */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x77793 */
    BX = F577_ADD16(BX, AX);                      /* 131:0x77797 */
    AL = F577_B(ES, BX + F577_BU_hits);                   /* 131:0x77799 */
    F577_CBW();                                    /* 131:0x7779D */
    DX = AX;                                /* 131:0x7779E */
    F577_POP16(AX);                              /* 131:0x777A0 */
    F577_IMUL16(DX);                             /* 131:0x777A1 */
    F577_W(SS, BP - 6) = AX;                      /* 131:0x777A3 */

    AX = SI;                                /* 131:0x777A6 */
    DX = F577_BU_STRIDE;                            /* 131:0x777A8 */
    F577_IMUL16(DX);                             /* 131:0x777AB */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x777AD */
    BX = F577_ADD16(BX, AX);                      /* 131:0x777B1 */
    F577_CMP8(F577_B(ES, BX + F577_BU_front_figure_damage), 0);               /* 131:0x777B3 */
    if (ZF || (SF != OF)) goto L777CF;       /* 131:0x777B8: JLE */

    AX = SI;                                /* 131:0x777BA */
    DX = F577_BU_STRIDE;                            /* 131:0x777BC */
    F577_IMUL16(DX);                             /* 131:0x777BF */
    F577_LES_BX(DS_BATTLE_UNITS);                          /* 131:0x777C1 */
    BX = F577_ADD16(BX, AX);                      /* 131:0x777C5 */
    AL = F577_B(ES, BX + F577_BU_front_figure_damage);                   /* 131:0x777C7 */
    F577_CBW();                                    /* 131:0x777CB */
    F577_W(SS, BP - 6) =
        F577_ADD16(F577_W(SS, BP - 6), AX);            /* 131:0x777CC */

L777CF:
    AX = F577_W(SS, BP - 2);                      /* 131:0x777CF */
    AX = F577_SUB16(AX, F577_W(SS, BP - 6));            /* 131:0x777D2 */
    F577_W(SS, BP - 4) = AX;                      /* 131:0x777D5 */
    F577_CMP16(F577_W(SS, BP - 4), 0);                 /* 131:0x777D8 */
    if (ZF || (SF != OF)) goto L77824;       /* 131:0x777DC: JLE */

    AX = F577_W(SS, BP - 4);                      /* 131:0x777DE */
    DX = F577_EXTENT_SCALE;                            /* 131:0x777E1 */
    F577_IMUL16(DX);                             /* 131:0x777E4 */
    F577_CWD();                                    /* 131:0x777E6 */
    F577_IDIV16(F577_W(SS, BP - 2));                   /* 131:0x777E7 */
    AX = F577_DEC16(AX);                         /* 131:0x777EA */
    DI = AX;                                /* 131:0x777EB */
    F577_CMP16(DI, F577_EXTENT_HIGH_THRESHOLD);                      /* 131:0x777ED */
    if (SF != OF) goto L777F9;               /* 131:0x777F0: JL */
    F577_W(SS, BP - 8) = F577_OUTPUT_UNKNOWN_HIGH;                  /* 131:0x777F2 */
    goto L7780A;                            /* 131:0x777F7 */

L777F9:
    F577_CMP16(DI, F577_EXTENT_MIDDLE_THRESHOLD);                           /* 131:0x777F9 */
    if (SF != OF) goto L77805;               /* 131:0x777FC: JL */
    F577_W(SS, BP - 8) = F577_OUTPUT_UNKNOWN_MIDDLE;                  /* 131:0x777FE */
    goto L7780A;                            /* 131:0x77803 */

L77805:
    F577_W(SS, BP - 8) = F577_OUTPUT_UNKNOWN_LOW;                  /* 131:0x77805 */

L7780A:
    F577_PUSH16(F577_W(SS, BP - 8));                   /* 131:0x7780A */
    F577_PUSH16(F577_W(SS, BP + 0x0A));                /* 131:0x7780D */
    AX = F577_W(SS, BP + 8);                      /* 131:0x77810 */
    AX = F577_ADD16(AX, DI);                      /* 131:0x77813 */
    F577_PUSH16(AX);                              /* 131:0x77815 */
    F577_PUSH16(F577_W(SS, BP + 0x0A));                /* 131:0x77816 */
    F577_PUSH16(F577_W(SS, BP + 8));                   /* 131:0x77819 */

    F577_CALL_FAR(0x0080, 0x015E,
             /* resolved body */ FUN_BB1E,
             /* return site */ 0x77821);    /* 131:0x7781C */

    SP = F577_ADD16(SP, 0x000A);                  /* 131:0x77821 */

L77824:
    F577_POP16(DI);                              /* 131:0x77824 */
    F577_POP16(SI);                              /* 131:0x77825 */
    SP = BP;                                /* 131:0x77826 */
    F577_POP16(BP);                              /* 131:0x77828 */
    F577_RETF();                                   /* 131:0x77829 */
}

void FUN_BB1E(void)
{
    F577_PUSH16(BP);                              /* 131:0xBB1E */
    BP = SP;                                /* 131:0xBB1F */
    SP = F577_SUB16(SP, 0x000A);                  /* 131:0xBB21 */
    F577_PUSH16(ES);                              /* 131:0xBB24 */
    F577_PUSH16(DS);                              /* 131:0xBB25 */
    F577_PUSH16(SI);                              /* 131:0xBB26 */
    F577_PUSH16(DI);                              /* 131:0xBB27 */

    DX = F577_PORT_INDEX;                            /* 131:0xBB28 */
    AL = F577_PORT_INDEX_VALUE;                                 /* 131:0xBB2B */
    F577_OUT8(DX, AL);                            /* 131:0xBB2D */

    AX = F577_W(SS, BP + 0x0A);                   /* 131:0xBB2E */
    F577_CMP16(AX, F577_W(SS, BP + 6));                /* 131:0xBB31 */
    if (!SF) goto LBB4D;                     /* 131:0xBB34: JNS */
    SI = AX;                                /* 131:0xBB36 */
    AX = F577_W(SS, BP + 6);                      /* 131:0xBB38 */
    F577_W(SS, BP + 0x0A) = AX;                   /* 131:0xBB3B */
    F577_W(SS, BP + 6) = SI;                      /* 131:0xBB3E */
    SI = F577_W(SS, BP + 0x0C);                   /* 131:0xBB41 */
    AX = F577_W(SS, BP + 8);                      /* 131:0xBB44 */
    F577_W(SS, BP + 0x0C) = AX;                   /* 131:0xBB47 */
    F577_W(SS, BP + 8) = SI;                      /* 131:0xBB4A */

LBB4D:
    AX = F577_W(SS, BP + 6);                      /* 131:0xBB4D */
    BX = F577_W(SS, BP + 8);                      /* 131:0xBB50 */
    CX = F577_W(SS, BP + 0x0A);                   /* 131:0xBB53 */
    DX = F577_W(SS, BP + 0x0C);                   /* 131:0xBB56 */
    CX = F577_SUB16(CX, AX);                      /* 131:0xBB59 */
    DX = F577_SUB16(DX, BX);                      /* 131:0xBB5B */
    F577_W(SS, BP - 8) = F577_SEGMENT_STEP_FORWARD;                  /* 131:0xBB5D */
    if (!SF) goto LBB6B;                     /* 131:0xBB62: SF from BB5B */
    DX = F577_NEG16(DX);                         /* 131:0xBB64 */
    F577_W(SS, BP - 8) = F577_SEGMENT_STEP_REVERSE;                  /* 131:0xBB66 */

LBB6B:
    F577_CMP16(CX, DX);                           /* 131:0xBB6B */
    if (!SF) goto LBB8F;                     /* 131:0xBB6D: JNS */

    DX = F577_INC16(DX);                         /* 131:0xBB6F */
    F577_W(SS, BP - 4) = DX;                      /* 131:0xBB70 */
    F577_W(SS, BP - 2) = F577_ACCUMULATOR_UNIT;                  /* 131:0xBB73 */
    DX = F577_DEC16(DX);                         /* 131:0xBB78 */
    if (ZF) goto LBBA8;                      /* 131:0xBB79: JE */
    BX = DX;                                /* 131:0xBB7B */
    AH = CL;                                /* 131:0xBB7D */
    AL = F577_XOR8(AL, AL);                       /* 131:0xBB7F */
    DL = CH;                                /* 131:0xBB81 */
    DH = F577_XOR8(DH, DH);                       /* 131:0xBB83 */
    CX = BX;                                /* 131:0xBB85 */
    F577_DIV16(CX);                              /* 131:0xBB87 */
    F577_W(SS, BP - 6) = AX;                      /* 131:0xBB89 */
    goto LBBA8;                            /* 131:0xBB8C */
    /* NOP at BB8E; not reached by displayed flow. */

LBB8F:
    CX = F577_INC16(CX);                         /* 131:0xBB8F */
    F577_W(SS, BP - 4) = CX;                      /* 131:0xBB90 */
    CX = F577_DEC16(CX);                         /* 131:0xBB93 */
    if (ZF) goto LBBA8;                      /* 131:0xBB94: JE */
    F577_W(SS, BP - 6) = F577_ACCUMULATOR_UNIT;                  /* 131:0xBB96 */
    AH = DL;                                /* 131:0xBB9B */
    AL = F577_XOR8(AL, AL);                       /* 131:0xBB9D */
    DL = DH;                                /* 131:0xBB9F */
    DH = F577_XOR8(DH, DH);                       /* 131:0xBBA1 */
    F577_DIV16(CX);                              /* 131:0xBBA3 */
    F577_W(SS, BP - 2) = AX;                      /* 131:0xBBA5 */

LBBA8:
    BX = F577_W(SS, BP + 8);                      /* 131:0xBBA8 */
    AX = BX;                                /* 131:0xBBAB */
    AX = F577_SHL16(AX, 1);                      /* 131:0xBBAD */
    AX = F577_SHL16(AX, 1);                      /* 131:0xBBAF */
    AX = F577_ADD16(AX, BX);                      /* 131:0xBBB1 */
    AX = F577_ADD16(AX, F577_W(DS, F577_DS_DRAW_SEGMENT));            /* 131:0xBBB3 */
    ES = AX;                                /* 131:0xBBB7 */

    CX = F577_W(SS, BP + 6);                      /* 131:0xBBB9 */
    AX = CX;                                /* 131:0xBBBC */
    AX = F577_SHR16(AX, 1);                      /* 131:0xBBBE */
    AX = F577_SHR16(AX, 1);                      /* 131:0xBBC0 */
    DI = AX;                                /* 131:0xBBC2 */
    CX = F577_AND16(CX, F577_X_LOW_BITS);                       /* 131:0xBBC4 */
    AX = 1;                                 /* 131:0xBBC7 */
    AX = F577_SHL16(AX, CL);                     /* 131:0xBBCA */
    AH = AL;                                /* 131:0xBBCC */
    AL = F577_B(SS, BP + 0x0E);                   /* 131:0xBBCE */

    BX = F577_ACCUMULATOR_INITIAL;                            /* 131:0xBBD1 */
    CX = F577_ACCUMULATOR_INITIAL;                            /* 131:0xBBD4 */
    SI = AX;                                /* 131:0xBBD7 */
    DX = F577_PORT_INDEX;                            /* 131:0xBBD9 */
    AL = F577_PORT_INDEX_VALUE;                                 /* 131:0xBBDC */
    F577_OUT8(DX, AL);                            /* 131:0xBBDE */
    DX = F577_INC16(DX);                         /* 131:0xBBDF */
    AL = AH;                                /* 131:0xBBE0 */
    F577_OUT8(DX, AL);                            /* 131:0xBBE2 */
    AX = SI;                                /* 131:0xBBE3 */
    goto LBC17;                            /* 131:0xBBE5 */
    /* NOP at BBE7; not reached by displayed flow. */

LBBE8:
    BX = F577_ADD16(BX, F577_W(SS, BP - 6));            /* 131:0xBBE8 */
    F577_CMP8(BH, 0);                             /* 131:0xBBEB */
    if (ZF) goto LBC06;                      /* 131:0xBBEE: JE */
    BH = F577_XOR8(BH, BH);                       /* 131:0xBBF0 */
    AH = F577_SHL8(AH, 1);                       /* 131:0xBBF2 */
    F577_CMP8(AH, F577_MASK_WRAP_THRESHOLD);                             /* 131:0xBBF4 */
    if (SF) goto LBBFC;                      /* 131:0xBBF7: JS */
    AH = 1;                                 /* 131:0xBBF9 */
    DI = F577_INC16(DI);                         /* 131:0xBBFB */

LBBFC:
    SI = AX;                                /* 131:0xBBFC */
    DX = F577_PORT_DATA;                            /* 131:0xBBFE */
    AL = AH;                                /* 131:0xBC01 */
    F577_OUT8(DX, AL);                            /* 131:0xBC03 */
    AX = SI;                                /* 131:0xBC04 */

LBC06:
    CX = F577_ADD16(CX, F577_W(SS, BP - 2));            /* 131:0xBC06 */
    F577_CMP8(CH, 0);                             /* 131:0xBC09 */
    if (ZF) goto LBC17;                      /* 131:0xBC0C: JE */
    CH = F577_XOR8(CH, CH);                       /* 131:0xBC0E */
    DX = ES;                                /* 131:0xBC10 */
    DX = F577_ADD16(DX, F577_W(SS, BP - 8));            /* 131:0xBC12 */
    ES = DX;                                /* 131:0xBC15 */

LBC17:
    F577_B(ES, DI) = AL;                          /* 131:0xBC17 */
    F577_W(SS, BP - 4) =
        F577_DEC16(F577_W(SS, BP - 4));                /* 131:0xBC1A */
    if (!ZF) goto LBBE8;                     /* 131:0xBC1D: JNE */

    F577_POP16(DI);                              /* 131:0xBC1F */
    F577_POP16(SI);                              /* 131:0xBC20 */
    F577_POP16(DS);                              /* 131:0xBC21 */
    F577_POP16(ES);                              /* 131:0xBC22 */
    SP = BP;                                /* 131:0xBC23 */
    F577_POP16(BP);                              /* 131:0xBC25 */
    F577_RETF();                                   /* 131:0xBC26 */
}


/* MoM 1.31 helper 0x9EE85. Architectural C-shaped reference source.
 * F579.wall-payload.evidence.md gives the complete effect and caller boundaries.
 * Registers/offsets are native 16-bit values; byte halves alias word registers.
 * F579_B/W access actual segment:offset memory; F579_S(o) is F579_W(SS,o).
 * Arithmetic macros update native flags and their destination; CMP updates flags
 * only. LE/LT/GE mean ZF||(SF!=OF), SF!=OF, and SF==OF respectively.
 * PUSH/POP retain their actual stack writes/reads; IDIV uses signed DX:AX and
 * traps for zero divisor or quotient overflow. RETF consumes the actual far
 * return frame, leaving arguments for the caller. All operators are inline;
 * F579_LCALL alone is the native call, with its CS/IP return-frame writes.
 * No host local substitutes for frame storage or repeated pointer samples.
 */
#define F579_BU_Cur_Figures 0x0D
#define F579_BU_hits 0x10
#define F579_BU_Atk_FigLoss 0x4E
#define F579_BU_gibs 0x58
#define F579_DS_draw_slots 0xD160

/* Inline five-instruction abbreviation. Each use below has its own native
 * sites: AX=SI; DX=0x006E; signed IMUL DX -> DX:AX;
 * LES BX,[DS_BATTLE_UNITS]; ADD BX,AX with wrapped offset and native flags.
 */
#define F579_REBASE() do { AX=SI; DX=0x006E; F579_IMUL16(DX); \
    F579_LES_BX(DS_BATTLE_UNITS); F579_ADD16(BX,AX); } while (0)

/* Whole-body coverage ledger, MoM 1.31.
| N | build | Start | End | Within | Disposition | Title |
|---|---|---|---|---|---|---|
| 0 | mom131 | `0x9EE85` | `0x9EFB5` | — | reconstructed | complete helper body |
*/
void FUN_9EE85(void)
{
F579_PUSH(BP); /* 131:0x9EE85 */
BP = SP; /* 131:0x9EE86 */
F579_SUB16(SP, 4); /* 131:0x9EE88 */
F579_PUSH(SI); /* 131:0x9EE8B */
F579_PUSH(DI); /* 131:0x9EE8C */
SI = F579_S(BP + 6); /* 131:0x9EE8D */
F579_S(BP - 2) = 0; /* 131:0x9EE90 */

F579_REBASE(); /* 131:0x9EE95, 131:0x9EE97, 131:0x9EE9A, 131:0x9EE9C, 131:0x9EEA0 */
F579_CMP8(F579_B(ES, BX + F579_BU_Cur_Figures), 0); /* 131:0x9EEA2 */
if (!ZF) goto L_EEAE; /* 131:0x9EEA7 */
DI = 3; /* 131:0x9EEA9 */
goto L_EEE9; /* 131:0x9EEAC */

L_EEAE:
F579_REBASE(); /* 131:0x9EEAE, 131:0x9EEB0, 131:0x9EEB3, 131:0x9EEB5, 131:0x9EEB9 */
AL = F579_B(ES, BX + F579_BU_Cur_Figures); /* 131:0x9EEBB */
F579_CBW(); /* 131:0x9EEBF */
F579_CWD(); /* 131:0x9EEC0 */
F579_SUB16(AX, DX); /* 131:0x9EEC1 */
F579_SAR16(AX, 1); /* 131:0x9EEC3 */
F579_PUSH(AX); /* 131:0x9EEC5 */
AX = F579_S(BP + 8); /* 131:0x9EEC6 */
F579_POP(DX); /* 131:0x9EEC9 */
F579_ADD16(AX, DX); /* 131:0x9EECA */
F579_PUSH(AX); /* 131:0x9EECC */
F579_REBASE(); /* 131:0x9EECD, 131:0x9EECF, 131:0x9EED2, 131:0x9EED4, 131:0x9EED8 */
AL = F579_B(ES, BX + F579_BU_Cur_Figures); /* 131:0x9EEDA */
F579_CBW(); /* 131:0x9EEDE */
F579_SHL16(AX, 1); /* 131:0x9EEDF */
BX = AX; /* 131:0x9EEE1 */
F579_POP(AX); /* 131:0x9EEE3 */
F579_CWD(); /* 131:0x9EEE4 */
F579_IDIV16(BX); /* 131:0x9EEE5 */
DI = AX; /* 131:0x9EEE7 */

L_EEE9:
F579_CMP16(DI, 5); /* 131:0x9EEE9 */
if (F579_LE) goto L_EEF1; /* 131:0x9EEEC */
DI = 5; /* 131:0x9EEEE */
L_EEF1:
F579_CMP16(F579_S(BP + 8), 0); /* 131:0x9EEF1 */
if (F579_LE) goto L_EEFE; /* 131:0x9EEF5 */
F579_OR16(DI, DI); /* 131:0x9EEF7 */
if (!ZF) goto L_EEFE; /* 131:0x9EEF9 */
DI = 1; /* 131:0x9EEFB */

L_EEFE:
F579_CMP16(F579_S(BP + 8), 0); /* 131:0x9EEFE */
if (F579_LE) goto L_EF66; /* 131:0x9EF02 */
F579_REBASE(); /* 131:0x9EF04, 131:0x9EF06, 131:0x9EF09, 131:0x9EF0B, 131:0x9EF0F */
AL = F579_B(ES, BX + F579_BU_hits); /* 131:0x9EF11 */
F579_CBW(); /* 131:0x9EF15 */
F579_PUSH(AX); /* 131:0x9EF16 */
AX = F579_S(BP + 8); /* 131:0x9EF17 */
F579_POP(DX); /* 131:0x9EF1A */
F579_ADD16(AX, DX); /* 131:0x9EF1B */
F579_DEC16(AX); /* 131:0x9EF1D */
F579_PUSH(AX); /* 131:0x9EF1E */
F579_REBASE(); /* 131:0x9EF1F, 131:0x9EF21, 131:0x9EF24, 131:0x9EF26, 131:0x9EF2A */
AL = F579_B(ES, BX + F579_BU_hits); /* 131:0x9EF2C */
F579_CBW(); /* 131:0x9EF30 */
BX = AX; /* 131:0x9EF31 */
F579_POP(AX); /* 131:0x9EF33 */
F579_CWD(); /* 131:0x9EF34 */
F579_IDIV16(BX); /* 131:0x9EF35 */
F579_S(BP - 2) = AX; /* 131:0x9EF37 */
F579_REBASE(); /* 131:0x9EF3A, 131:0x9EF3C, 131:0x9EF3F, 131:0x9EF41, 131:0x9EF45 */
AL = F579_B(ES, BX + F579_BU_Cur_Figures); /* 131:0x9EF47 */
F579_CBW(); /* 131:0x9EF4B */
F579_CMP16(AX, F579_S(BP - 2)); /* 131:0x9EF4C */
if (F579_GE) goto L_EF66; /* 131:0x9EF4F */
F579_REBASE(); /* 131:0x9EF51, 131:0x9EF53, 131:0x9EF56, 131:0x9EF58, 131:0x9EF5C */
AL = F579_B(ES, BX + F579_BU_Cur_Figures); /* 131:0x9EF5E */
F579_CBW(); /* 131:0x9EF62 */
F579_S(BP - 2) = AX; /* 131:0x9EF63 */

L_EF66:
F579_S(BP - 4) = 0; /* 131:0x9EF66 */
goto L_EF84; /* 131:0x9EF6B */
L_EF6D:
AX = 4; /* 131:0x9EF6D */
F579_PUSH(AX); /* 131:0x9EF70 */
F579_LCALL(0x00b0, 0x00d8, 0x9EF76); /* resolved Random, raw 0xFFA8; continuation is a raw site, not numeric return IP */ /* 131:0x9EF71 */
F579_POP(CX); /* 131:0x9EF76 */
F579_DEC16(AX); /* 131:0x9EF77 */
BX = F579_S(BP - 4); /* 131:0x9EF78 */
F579_SHL16(BX, 1); /* 131:0x9EF7B */
F579_W(DS, BX + F579_DS_draw_slots) = AX; /* 131:0x9EF7D */
F579_INC16(F579_S(BP - 4)); /* 131:0x9EF81 */
L_EF84:
F579_CMP16(F579_S(BP - 4), 0x0014); /* 131:0x9EF84 */
if (F579_LT) goto L_EF6D; /* 131:0x9EF88 */

F579_REBASE(); /* 131:0x9EF8A, 131:0x9EF8C, 131:0x9EF8F, 131:0x9EF91, 131:0x9EF95 */
AX = F579_S(BP - 2); /* 131:0x9EF97 */
F579_W(ES, BX + F579_BU_Atk_FigLoss) = AX; /* 131:0x9EF9A */
F579_REBASE(); /* 131:0x9EF9E, 131:0x9EFA0, 131:0x9EFA3, 131:0x9EFA5, 131:0x9EFA9 */
F579_W(ES, BX + F579_BU_gibs) = DI; /* 131:0x9EFAB */
F579_POP(DI); /* 131:0x9EFAF */
F579_POP(SI); /* 131:0x9EFB0 */
SP = BP; /* 131:0x9EFB1 */
F579_POP(BP); /* 131:0x9EFB3 */
F579_RETF(); /* 131:0x9EFB4 */
}

/* ========================================================================
 * F580 — MoM 1.31 combat-grid setup and near-pool helpers.
 * Source-only; evidence/ledgers: F580.grid-setup.evidence.md.
 * WORD_REF and TABLE_WORD retain F572's native-word lvalue vocabulary:
 * TABLE_WORD(pointer,2) addresses the segment WORD of the pointer object,
 * not its pointee. Calls and DS accesses occur in written order. Ordinary
 * far/caller-cleanup ABI is assumed; the two overflow continuations use live
 * SI after FUN_07B45, so their source local size assumes that callee preserves
 * SI. Its body remains opaque. Neither constant setup reaches that call.
 * Only mom131 was derived. The void entries retain architectural AX/DX
 * residue described in the evidence; no original source return type is claimed.
 * ======================================================================== */

#define F580_POOL_BASE             0xD49A /* DS offset: 131:0x07AFE, 131:0x07B38 */
#define F580_POOL_RESERVED_BYTES   0x0100 /* 131:0x07AE4, 131:0x07AF0 */
#define F580_POOL_LIMIT            0x1130 /* unsigned wrapped room: 131:0x07B13 */
#define F580_RESET_LIMIT           0x1030 /* unsigned maximum reset size: 131:0x07AD9 */
#define F580_MOVE_COST_BYTES       0x01F8 /* 131:0x7AF74, 131:0xF2B7F */
#define F580_PATH_COST_BYTES       0x01F8 /* 131:0x7AF81, 131:0xF2B8C */
#define F580_PARENT_GRID_BYTES     0x03F0 /* 131:0x7AF8E, 131:0xF2B99 */
#define F580_PATH_COORD_BYTES      0x003C /* each coordinate array: 131:0x7AF9B, 131:0x7AFA8 */
#define F580_C522_BYTES            0x000C /* role unknown: 131:0x7AFB5 */
#define F580_GRID_ROWS             0x0016 /* signed loop bound: 131:0x7AFD9 */
#define F580_GRID_ROW_BYTES        0x0015 /* 131:0x7AFC6 */
#define F580_BFBC_BYTES            0x0014 /* 131:0x7AFDE */
#define F580_FAR_SEGMENT_WORD_OFF  2      /* high word of each far pointer: 131:0xF2B21 */
#define F580_BATTLEFIELD_REQUEST   0x015C /* payload paragraphs; F559: 131:0xF2B0B */
#define F580_D15A_REQUEST          0x01E2 /* 131:0xF2B28 */
#define F580_D154_REQUEST          0x000A /* 131:0xF2B45 */
#define F580_VORTICES_REQUEST      0x0009 /* 131:0xF2B62 */

extern uint16_t g_727C;             /* DS:0x727C, cursor relative to F580_POOL_BASE */
extern uint16_t g_D498;             /* DS:0xD498, reset cursor copy; use unproved here */
extern uint16_t g_C522;             /* DS:0xC522, near offset; pointee role unknown */
extern uint16_t g_BFBC;             /* DS:0xBFBC, existing F572 near-buffer offset */
extern void __far *g_D15A;          /* far pair at DS:0xD15A/0xD15C; role unknown */
extern void __far *g_D154;          /* far pair at DS:0xD154/0xD156; role unknown */
extern void __far FUN_07B45(uint16_t excess); /* expected interface only */

uint16_t __far FUN_07AD2(uint16_t size)       /* 131:0x07AD2..0x07AD9: BP/SI saved; size in SI */
{
    if (size > F580_RESET_LIMIT)             /* 131:0x07AD9, 131:0x07ADD: unsigned JBE skip */
        FUN_07B45((uint16_t)(size - F580_POOL_LIMIT + F580_POOL_RESERVED_BYTES));
                                            /* 131:0x07ADF..0x07AEE, 131:0x07AEA: PUSH CS/CALL; POP CX */
    g_727C = (uint16_t)(size + F580_POOL_RESERVED_BYTES); /* 131:0x07AEE, 131:0x07AF0, 131:0x07AF3 */
    g_D498 = (uint16_t)(size + F580_POOL_RESERVED_BYTES); /* 131:0x07AF6, 131:0x07AF8, 131:0x07AFB */
    return (uint16_t)(F580_POOL_BASE + F580_POOL_RESERVED_BYTES); /* 131:0x07AFE, 131:0x07B01 */
}                                           /* 131:0x07B04..0x07B09: next-instruction jump, restore SI/BP, RETF */

uint16_t __far FUN_07B09(uint16_t size)       /* 131:0x07B09..0x07B13: BP/SI saved; size in SI */
{
    uint16_t old;                            /* native local [BP-2] */
    if ((uint16_t)(F580_POOL_LIMIT - g_727C) < size) /* 131:0x07B13, 131:0x07B16, 131:0x07B1A, 131:0x07B1C */
        FUN_07B45((uint16_t)(size - F580_POOL_LIMIT + g_727C));
                                            /* 131:0x07B1E, 131:0x07B23, 131:0x07B2A: fresh cursor read, far-compatible call */
    old = g_727C;                           /* 131:0x07B2E, 131:0x07B31: reload AFTER helper */
    g_727C = (uint16_t)(g_727C + size);       /* 131:0x07B34: word RMW, post-call SI */
    return (uint16_t)(F580_POOL_BASE + old); /* 131:0x07B38, 131:0x07B3B */
}                                           /* 131:0x07B3E..0x07B45: next-instruction jump, restore SI/SP/BP, RETF */

void __far FUN_7AF70(void)                  /* 131:0x7AF70..0x7AF74: BP/SI saved */
{
    int16_t i;                              /* SI */
    WORD_REF(move_cost_map) = FUN_07AD2(F580_MOVE_COST_BYTES); /* 131:0x7AF78, 131:0x7AF7E */
    WORD_REF(path_cost) = FUN_07B09(F580_PATH_COST_BYTES);     /* 131:0x7AF85, 131:0x7AF8B */
    WORD_REF(g_D144) = FUN_07B09(F580_PARENT_GRID_BYTES);     /* 131:0x7AF92, 131:0x7AF98 */
    WORD_REF(path_x) = FUN_07B09(F580_PATH_COORD_BYTES);      /* 131:0x7AF9F, 131:0x7AFA5 */
    WORD_REF(path_y) = FUN_07B09(F580_PATH_COORD_BYTES);      /* 131:0x7AFAC, 131:0x7AFB2 */
    g_C522 = FUN_07B09(F580_C522_BYTES);                      /* 131:0x7AFB9, 131:0x7AFBF */
    for (i = 0; i < F580_GRID_ROWS; i++)      /* 131:0x7AFC2, 131:0x7AFC4, 131:0x7AFD8, 131:0x7AFD9, 131:0x7AFDC: signed JL */
        WORD_REF(_combat_grid_rows[i]) = FUN_07B09(F580_GRID_ROW_BYTES);
                                            /* 131:0x7AFCA, 131:0x7AFD0, 131:0x7AFD2, 131:0x7AFD4: native word stride 2 */
    g_BFBC = FUN_07B09(F580_BFBC_BYTES);     /* 131:0x7AFE2, 131:0x7AFE8 */
}                                           /* 131:0x7AFEB..0x7AFEE: restore SI/BP, RETF; AX=DFCC, CX=14, BX=2A */

void __far FUN_F2B08(void)                  /* 131:0xF2B08..0xF2B0B: BP frame */
{
    void __far *p;                          /* notation for returned DX:AX, not an extra native local */
    p = FUN_07F20(FUN_07D1E(g_998E, F580_BATTLEFIELD_REQUEST)); /* 131:0xF2B13, 131:0xF2B1B */
    TABLE_WORD(battlefield, F580_FAR_SEGMENT_WORD_OFF) = FP_SEG(p); /* 131:0xF2B21: segment before offset */
    WORD_REF(battlefield) = FP_OFF(p);      /* 131:0xF2B25 */
    p = FUN_07F20(FUN_07E1C(g_998E, F580_D15A_REQUEST));       /* 131:0xF2B30, 131:0xF2B38: g_998E reread */
    TABLE_WORD(g_D15A, F580_FAR_SEGMENT_WORD_OFF) = FP_SEG(p);      /* 131:0xF2B3E */
    WORD_REF(g_D15A) = FP_OFF(p);           /* 131:0xF2B42 */
    p = FUN_07F20(FUN_07E1C(g_998E, F580_D154_REQUEST));       /* 131:0xF2B4D, 131:0xF2B55 */
    TABLE_WORD(g_D154, F580_FAR_SEGMENT_WORD_OFF) = FP_SEG(p);      /* 131:0xF2B5B */
    WORD_REF(g_D154) = FP_OFF(p);           /* 131:0xF2B5F */
    p = FUN_07F20(FUN_07E1C(g_998E, F580_VORTICES_REQUEST));   /* 131:0xF2B6A, 131:0xF2B72 */
    TABLE_WORD(vortices, F580_FAR_SEGMENT_WORD_OFF) = FP_SEG(p);    /* 131:0xF2B78 */
    WORD_REF(vortices) = FP_OFF(p);         /* 131:0xF2B7C */
    WORD_REF(move_cost_map) = FUN_07AD2(F580_MOVE_COST_BYTES); /* 131:0xF2B83, 131:0xF2B89 */
    WORD_REF(path_cost) = FUN_07B09(F580_PATH_COST_BYTES);     /* 131:0xF2B90, 131:0xF2B96 */
    WORD_REF(g_D144) = FUN_07B09(F580_PARENT_GRID_BYTES);     /* 131:0xF2B9D, 131:0xF2BA3 */
    WORD_REF(path_x) = FUN_07B09(F580_PATH_COORD_BYTES);      /* 131:0xF2BAA, 131:0xF2BB0 */
    WORD_REF(path_y) = FUN_07B09(F580_PATH_COORD_BYTES);      /* 131:0xF2BB7, 131:0xF2BBD */
}                                           /* 131:0xF2BC0..0xF2BC2: restore BP, RETF; AX=DDB6, CX=3C */

void __far FUN_D5A00(uint16_t a, uint16_t b, uint16_t c) /* 131:0xD5A00..0xD5A03: BP frame */
{
    FUN_F2B08();                            /* 131:0xD5A03 */
    FUN_D89F0(a, b, c);                     /* 131:0xD5A08, 131:0xD5A0B, 131:0xD5A0E, 131:0xD5A11 */
    /* a/b/c denote the incoming frame words, fetched after setup in c,b,a order.
     * 131:0xD5A16 removes forwarded six bytes and changes flags; 131:0xD5A19
     * restores BP; 131:0xD5A1A RETF leaves AX/DX from FUN_D89F0 untouched. */
}

/* ========================================================================
 * F559 — MoM 1.31 paragraph-block helpers; F559.far-blocks.evidence.md.
 * Reference reconstruction only, not calculator runtime. unsigned is native
 * 16-bit. F559_WORD reads/writes a native little-endian word at seg:offset.
 * The signature checker uses the live direction flag. Single-word accessors
 * restore their address registers; their memory operation is DF-independent.
 * Source-shaped allocator locals assume the ordinary callee-save ABI if the
 * opaque FUN_07F93 returns. Its behavior is not established by this extent.
 * ======================================================================== */
#define F559_WORD(seg, off) (*(volatile uint16_t __far *)MK_FP((seg), (off)))
/* DF denotes the live x86 direction flag, not a synthesized game global.
 * FUN_07D1E uses its blk parameter as live [BP+6] on each read. The other
 * allocator caches blk in SI. Far-memory aliasing with stack is not proved
 * absent; these source locals require their recorded frame/register values. */
#define F559_SIGNATURE_FIRST_OFF  0x0004
#define F559_SIGNATURE_SECOND_OFF 0x0006
#define F559_SIGNATURE_BACK_OFF   0x0002
#define F559_SIGNATURE_FIRST      0x12FA
#define F559_SIGNATURE_SECOND     0x4ECF
#define F559_CAPACITY_OFF         0x0008
#define F559_CURSOR_OFF           0x000A
#define F559_UNKNOWN_HEADER_0E    0x000E
#define F559_UNKNOWN_HEADER_0E_INITIAL 1
#define F559_CHILD_INITIAL_CURSOR 1
#define F559_ERROR_CAPACITY       2
#define F559_ERROR_SIGNATURE      3
#define F559_SIGNATURE_OK         0xFFFF
#define F559_SIGNATURE_BAD        0
extern void FUN_07F93(unsigned code, unsigned amount); /* opaque */

int FUN_07A02(unsigned seg)
{
    if (F559_WORD(seg, F559_SIGNATURE_FIRST_OFF) != F559_SIGNATURE_FIRST) /* 131:0x07A0F, 131:0x07A10, 131:0x07A13 160:— com1:— */
        return F559_SIGNATURE_BAD; /* 131:0x07A22 160:— com1:— */
    if (F559_WORD(seg, DF ? F559_SIGNATURE_BACK_OFF : F559_SIGNATURE_SECOND_OFF) != F559_SIGNATURE_SECOND) /* 131:0x07A15, 131:0x07A16, 131:0x07A19 160:— com1:— */
        return F559_SIGNATURE_BAD; /* 131:0x07A22 160:— com1:— */
    return (int16_t)F559_SIGNATURE_OK; /* 131:0x07A1B 160:— com1:— */
}

unsigned FUN_07A3D(unsigned seg, unsigned off)
{
    return F559_WORD(seg, off); /* 131:0x07A4A 160:— com1:— */
}

void FUN_07A7D(unsigned seg, unsigned off, unsigned val)
{
    F559_WORD(seg, off) = val; /* 131:0x07A8D 160:— com1:— */
}

unsigned FUN_07D1E(unsigned blk, unsigned n)
{
    unsigned extent = (uint16_t)(n + 1); /* 131:0x07D26, 131:0x07D2B 160:— com1:— */
    unsigned header = (uint16_t)(blk + 1); /* 131:0x07D2E, 131:0x07D31 160:— com1:— */
    unsigned capacity = FUN_07A3D(blk, F559_CAPACITY_OFF); /* 131:0x07D3B, 131:0x07D42 160:— com1:— */
    if (FUN_07A02(blk) == F559_SIGNATURE_BAD) /* 131:0x07D48, 131:0x07D4E, 131:0x07D50 160:— com1:— */
        FUN_07F93(F559_ERROR_SIGNATURE, extent); /* 131:0x07D59 160:— com1:— */
    if (capacity < extent) /* 131:0x07D5E, 131:0x07D61 160:— com1:— */
        FUN_07F93(F559_ERROR_CAPACITY, (uint16_t)(extent - capacity)); /* 131:0x07D6F 160:— com1:— */
    FUN_07A7D(blk, F559_CURSOR_OFF, (uint16_t)(extent + 1)); /* 131:0x07D7F 160:— com1:— */
    FUN_07A7D(header, F559_SIGNATURE_FIRST_OFF, F559_SIGNATURE_FIRST); /* 131:0x07D90 160:— com1:— */
    FUN_07A7D(header, F559_SIGNATURE_SECOND_OFF, F559_SIGNATURE_SECOND); /* 131:0x07DA1 160:— com1:— */
    FUN_07A7D(header, F559_CAPACITY_OFF, (uint16_t)(extent - 1)); /* 131:0x07DB2 160:— com1:— */
    FUN_07A7D(header, F559_CURSOR_OFF, F559_CHILD_INITIAL_CURSOR); /* 131:0x07DC3 160:— com1:— */
    FUN_07A7D(header, F559_UNKNOWN_HEADER_0E, F559_UNKNOWN_HEADER_0E_INITIAL); /* 131:0x07DD4 160:— com1:— */
    return (uint16_t)(header + 1); /* 131:0x07DDC, 131:0x07DDE 160:— com1:— */
}

unsigned FUN_07EED(unsigned blk)
{
    unsigned capacity = FUN_07A3D(blk, F559_CAPACITY_OFF); /* 131:0x07EFC 160:— com1:— */
    unsigned cursor = FUN_07A3D(blk, F559_CURSOR_OFF); /* 131:0x07F09 160:— com1:— */
    return (uint16_t)(capacity - cursor); /* 131:0x07F11, 131:0x07F16 160:— com1:— */
}

unsigned FUN_07E1C(unsigned blk, unsigned n)
{
    unsigned extent = (uint16_t)(n + 1); /* 131:0x07E27, 131:0x07E2C 160:— com1:— */
    if (FUN_07A02(blk) == F559_SIGNATURE_BAD) /* 131:0x07E30, 131:0x07E36, 131:0x07E38 160:— com1:— */
        FUN_07F93(F559_ERROR_SIGNATURE, extent); /* 131:0x07E41 160:— com1:— */
    if (FUN_07EED(blk) < extent) /* 131:0x07E49, 131:0x07E4D, 131:0x07E4F 160:— com1:— */
    {
        unsigned again = FUN_07EED(blk); /* 131:0x07E54 160:— com1:— */
        FUN_07F93(F559_ERROR_CAPACITY, (uint16_t)(extent - again)); /* 131:0x07E63 160:— com1:— */
    }
    unsigned header = (uint16_t)(blk + FUN_07A3D(blk, F559_CURSOR_OFF)); /* 131:0x07E6D, 131:0x07E74, 131:0x07E76 160:— com1:— */
    unsigned cursor = FUN_07A3D(blk, F559_CURSOR_OFF); /* 131:0x07E7E 160:— com1:— */
    FUN_07A7D(blk, F559_CURSOR_OFF, (uint16_t)(cursor + extent)); /* 131:0x07E8D 160:— com1:— */
    FUN_07A7D(header, F559_SIGNATURE_FIRST_OFF, F559_SIGNATURE_FIRST); /* 131:0x07EA0 160:— com1:— */
    FUN_07A7D(header, F559_SIGNATURE_SECOND_OFF, F559_SIGNATURE_SECOND); /* 131:0x07EB3 160:— com1:— */
    FUN_07A7D(header, F559_CAPACITY_OFF, (uint16_t)(extent - 1)); /* 131:0x07EC6 160:— com1:— */
    FUN_07A7D(header, F559_CURSOR_OFF, F559_CHILD_INITIAL_CURSOR); /* 131:0x07ED9 160:— com1:— */
    return (uint16_t)(header + 1); /* 131:0x07EE1, 131:0x07EE4 160:— com1:— */
}

/* ===========================================================================
 * F778 -- MoM 1.31 post-combat routine 0x9BCE0 (far 03D8:0020, overlay 123 slot 0), the
 * Zombie Mastery branch [0x9C3A2,0x9C55D) of its second battle-unit loop.
 * Method B merge: body adopted from the revised Claude derivation and checked against the
 * revised GPT derivation, which agree on every test and store; ledgers, provenance and
 * conditions: F778.in-place-conversions.evidence.md. The branch is inline code in the
 * binary (no call or return in [0x9C1F3,0x9C567)); the function boundary is a
 * reconstruction device. Its parameters are 0x9BCE0's live state: player_idx = [bp+6],
 * bu_idx = SI, *player_units = [bp-8], *converted_enemy_xp = [bp-0xA],
 * *zombies_raised = [bp-0xC]. Every 'return' is the 'jmp 0x9C55D' to the loop increment.
 * The CoM 1 routine is section D37 above (End_Of_Combat), a separate body.
 * ======================================================================== */
#if (BUILD == MOM131)
#define F778_PLAYER_GLOBAL_ZOMBIE_MASTERY  2     /* _players[].Globals index: SPELLDAT[188 'Zombie Mastery'].+0x20;
                                                    class-9 writer 131:0xB3ECD stores caster+1;
                                                    disp -0x5CB2 = 0x9ECA + 0x482 + 2 = 0xA34E */
#define F778_BU_STATUS_UNKNOWN_0           0x00  /* BATTLE_UNIT.status counted in [bp-8] (0x9C1CB); stored by both conversions */
#define F778_BU_STATUS_UNKNOWN_4           0x04  /* BATTLE_UNIT.status the branch converts from (0x9C3B9) */
#define F778_BU_RACE_UNKNOWN_0F            0x0F  /* BATTLE_UNIT.race bound, signed byte (0x9C3D0) */
#define F778_UNITS_HERO_SLOT_UNKNOWN_FF    (-1)  /* _UNITS.Hero_Slot, raw byte 0xFF (0x9C3F5) */
#define F778_PLAYER_STATUS0_UNIT_CAP       9     /* bound on [bp-8], signed word (0x9C3FF; also 0x9C260) */
#define F778_UT_ZOMBIES                    0xAE  /* immediate at 0x9C441; unit_types row DS:0x1A14, name DS:0x257A 'Zombies' */
#define F778_CONVERTED_ENEMY_XP            2     /* increment of [bp-0xA], later added to _UNITS.XP (0x9D3EB) */

extern struct s_PLAYER    _players[];            /* DS:0x9ECA, stride 0x4C8; Globals[] at +0x482 are int8_t */
extern struct s_UNIT_TYPE unit_types[];          /* DS:0x019C, stride 0x24 */
/* g_C47C, g_C47E, g_C480 (DS:0xC47C/0xC47E/0xC480; declared in section F423 above) are read here as bytes;
   what they hold at this point is unresolved. */
#define F778_DS_BYTE(w)                    (*(int8_t *)&(w))

static void Post_Combat_Zombie_Mastery_Branch(int16_t player_idx, int16_t bu_idx,
                                              int16_t *player_units,
                                              int16_t *converted_enemy_xp,
                                              int16_t *zombies_raised)
{
    /* head 0x9C398 (context): bx = player_idx * 0x4C8; player_idx == -1 reads DS:0x9E86 */
    if (!((int8_t)_players[player_idx].Globals[F778_PLAYER_GLOBAL_ZOMBIE_MASTERY] > 0)) /* 131:0x9C3A2 signed byte, jg */
        return;
    if (_battle_units[bu_idx].status != F778_BU_STATUS_UNKNOWN_4)                 /* 131:0x9C3B9 */
        return;
    if (!((int8_t)_battle_units[bu_idx].race < F778_BU_RACE_UNKNOWN_0F))          /* 131:0x9C3D0 signed byte, jl */
        return;
    if ((int8_t)_UNITS[_battle_units[bu_idx].unit_idx].Hero_Slot
            != F778_UNITS_HERO_SLOT_UNKNOWN_FF)                                    /* 131:0x9C3F5 raw 0xFF */
        return;
    if (!(*player_units < F778_PLAYER_STATUS0_UNIT_CAP))                           /* 131:0x9C3FF signed word, jl */
        return;

    if ((int16_t)(int8_t)_battle_units[bu_idx].controller_idx != player_idx)      /* 131:0x9C415 131:0x9C41A cbw */
    {
        *converted_enemy_xp += F778_CONVERTED_ENEMY_XP;                            /* 131:0x9C41F */
    }
    *zombies_raised += 1;                                                          /* 131:0x9C423 */
    _UNITS[_battle_units[bu_idx].unit_idx].type      = F778_UT_ZOMBIES;            /* 131:0x9C441 */
    _UNITS[_battle_units[bu_idx].unit_idx].owner_idx = (int8_t)player_idx;         /* 131:0x9C461 131:0x9C464 low byte */
    _UNITS[_battle_units[bu_idx].unit_idx].XP        = 0;                          /* 131:0x9C483 */
    _UNITS[_battle_units[bu_idx].unit_idx].Level     = 0;                          /* 131:0x9C4A4 */
    _UNITS[_battle_units[bu_idx].unit_idx].wx        = F778_DS_BYTE(g_C480);                   /* 131:0x9C4C4 131:0x9C4C7 */
    _UNITS[_battle_units[bu_idx].unit_idx].wy        = F778_DS_BYTE(g_C47E);                   /* 131:0x9C4E5 131:0x9C4E8 */
    _UNITS[_battle_units[bu_idx].unit_idx].wp        = F778_DS_BYTE(g_C47C);                   /* 131:0x9C507 131:0x9C50A */
    _battle_units[bu_idx].Cur_Figures = unit_types[F778_UT_ZOMBIES].Figures;      /* 131:0x9C51B 131:0x9C51E DS:0x1A29 */
    _battle_units[bu_idx].Max_Figures = unit_types[F778_UT_ZOMBIES].Figures;      /* 131:0x9C52F 131:0x9C532 DS:0x1A29 */
    _battle_units[bu_idx].front_figure_damage = 0;                                 /* 131:0x9C543 */
    _battle_units[bu_idx].status = F778_BU_STATUS_UNKNOWN_0;                       /* 131:0x9C555 */
    *player_units += 1;                                                            /* 131:0x9C55A */
    /* not written here: _UNITS.mutations, .enchantments, .Hero_Slot, .Damage;
       BATTLE_UNIT.controller_idx, .race, stats */
}

/* context only (0x9BCE0's second loop, not derived): where the branch sits.
   for (bu_idx = 0; bu_idx < _combat_total_unit_count; bu_idx++)     -- 0x9C1EE, 0x9C55D, 0x9C55E (jge, signed)
   {
       ... status-5 branch [0x9C1F3,0x9C398) ...
       Post_Combat_Zombie_Mastery_Branch(player_idx, bu_idx,
           &player_units, &converted_enemy_xp, &zombies_raised);     -- inline at 0x9C398..0x9C55D
   }                                                                                   */
#endif
