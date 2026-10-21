/* Definitions shared by more than one DOS reconstruction source. Raw DS slot offsets: a slot
 * read uses the then-live DS; these constants do not assert that an opaque callee preserves it.
 * Field-scoped symbolic values keep their raw values here, so a reviewer can expand any
 * expression back to the executable's immediate operand. Names matching ReMoM are used where the
 * DOS binary's own name->mask tables confirm them; semantic aliases mark bits a build repurposes
 * (README.md, "Symbolic constants, with raw values retained"). */
#ifndef DOS_GLOBALS_H
#define DOS_GLOBALS_H

#define DS_NUM_PLAYERS       0xBD9C
#define DS_BATTLE_UNITS      0x922A  /* far pointer; segment at +2 */
#define DS_SPELL_DATA_TABLE  0x912C  /* far pointer; segment at +2 */
#define DS_UNITS             0x9EC2  /* far pointer; segment at +2 */
#define DS_HOLY_BONUS_PTR     0xC89E  /* far pointer; segment at +2 */
#define DS_G_C520            0xC520  /* g_C520 word */
#define DS_G_9282            0x9282  /* g_9282 byte */
#define DS_COM1_HERO_AURA_MAXIMA 0x3AAC /* CoM 1: five int8[7] per-side hero-aura groups,
                                           group g at 0x3AAC + 7*g (F449.5b) */
#define COM1_AURA_SUPPLY_COMMANDER  0
#define COM1_AURA_GUIDING_BEACON    1
#define COM1_AURA_SOUL_LINKER       2
#define COM1_AURA_DIVINE_BARRIER    3
#define COM1_AURA_LOGISTICS         4
#define COM1_AURA_GROUP_BYTES       7

/* _UNITS[].enchantments, item_enchantments and BATTLE_UNIT.enchantments (32-bit). Records
 * named below are rows of the executable's name->mask table at file 0x2D13E. */
#define UE_IMMOLATION             0x00000001UL
#define UE_GUARDIAN_WIND          0x00000002UL
#define UE_BERSERK                0x00000004UL
#define UE_BLOOD_LUST             UE_BERSERK        /* CoM 1 alias, raw 0x00000004 */
#define UE_CLOAK_OF_FEAR          0x00000008UL
#define UE_BLACK_CHANNELS         0x00000010UL
#define UE_ANIMATED               UE_BLACK_CHANNELS /* CoM 1 alias, raw 0x00000010 */
#define UE_WRAITH_FORM            0x00000020UL      /* record 0x2D170 */
#define UE_REGENERATION           0x00000040UL
#define UE_PATH_FINDING           0x00000080UL
#define UE_LAND_LINK              UE_PATH_FINDING   /* CoM 1 alias, raw 0x00000080 */
#define UE_WATER_WALKING          0x00000100UL
#define UE_RESIST_ELEMENTS        0x00000200UL
#define UE_ELEMENTAL_ARMOR        0x00000400UL      /* record 0x2D198 */
#define UE_STONE_SKIN             0x00000800UL
#define UE_FOCUS_MAGIC            UE_STONE_SKIN     /* CoM 1 alias, raw 0x00000800 (F326) */
#define UE_IRON_SKIN              0x00001000UL      /* record 0x2D1B6 */
#define UE_ENDURANCE              0x00002000UL
#define UE_SPELL_LOCK             0x00004000UL
#define UE_INVISIBILITY           0x00008000UL
#define UE_WIND_WALKING           0x00010000UL      /* record 0x2D1DE */
#define UE_FLIGHT                 0x00020000UL      /* record 0x2D1E8 */
#define UE_RESIST_MAGIC           0x00040000UL
#define UE_MAGIC_IMMUNITY         0x00080000UL      /* SPELLDAT record 0x45 'Magic Immunity' +0x20 mask */
#define UE_FLAME_BLADE            0x00100000UL
#define UE_ELDRITCH_WEAPON        0x00200000UL
#define UE_MYSTIC_SURGE           UE_ELDRITCH_WEAPON /* CoM 1 alias, raw 0x00200000 */
#define UE_TRUE_SIGHT             0x00400000UL
#define UE_HOLY_WEAPON            0x00800000UL
#define UE_HEROISM                0x01000000UL
#define UE_BLESS                  0x02000000UL
#define UE_LION_HEART             0x04000000UL
#define UE_GIANT_STRENGTH         0x08000000UL
#define UE_ORIHALCON              UE_GIANT_STRENGTH /* CoM 1 alias, raw 0x08000000 */
#define UE_PLANAR_TRAVEL          0x10000000UL
#define UE_HOLY_ARMOR             0x20000000UL
#define UE_RIGHTEOUSNESS          0x40000000UL
#define UE_SHADOW_ATTACK          UE_RIGHTEOUSNESS  /* CoM 1 alias, raw 0x40000000 */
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
#define USA_UNKNOWN_0200          0x0200
#define USA_LUCKY                 0x0400
#define USA_CASTER_20             0x2000
#define USA_CASTER_40             0x4000
#define USA_CASTER_MASK           (USA_CASTER_20 | USA_CASTER_40) /* raw 0x6000 */
#define USA_UNKNOWN_8000          0x8000 /* meaning not established by R6.1a/R6.1b */
#define USA_HIGH_BYTE(flag)       ((uint8_t)(((flag) >> 8) & 0xFF))

/* BATTLE_UNIT.Attribs_2 and unit_types[].Attribs_2 (8-bit meanings, stored in the word field;
   the same masks and names as the executable's table rows 0x2D088, 0x2D090, whose group it
   does not label). */
#define USA2_IMMOLATION           0x08
#define USA2_CAUSE_FEAR           0x20

/* BATTLE_UNIT.Abilities and unit_types[].Abilities (16-bit). Records named below are rows of
 * the executable's Abilities name->mask table at file 0x2CFA8, which has no 0x0001 row. */
#define UA_FANTASTIC              0x0001
#define UA_LARGE_SHIELD           0x0002
#define UA_PLANE_SHIFT            0x0004 /* record 0x2CFB0 */
#define UA_WALL_CRUSHER           0x0008 /* record 0x2CFB8 */
#define UA_CREATEOUTPOST          0x0020
#define UA_INVISIBILITY           0x0040 /* record 0x2CFD0 */
#define UA_CREATE_UNDEAD          0x0080
#define UA_LONG_RANGE             0x0100
#define UA_NONCORPOREAL           0x0800 /* record 0x2CFF8; refusal text MESSAGE.LBX 0x47 (F662) */
#define UA_WIND_WALKING           0x1000 /* record 0x2D000 */
#define UA_REGENERATION           0x2000 /* record 0x2D008 */
#define UA_NEGATE_FIRST_STRIKE    0x8000

/* BATTLE_UNIT.Move_Flags (16-bit). */
#define MV_SWIMMING               0x0004
#define MV_FLYING                 0x0008
#define MV_TELEPORT               0x0010
#define MV_LAND_LINK              0x0060 /* CoM 1 aggregate; component meanings not yet decoded */
#define MV_MERGING                0x0080
#define MV_COM1_REGENERATES       0x0100 /* CoM 1: set by Supreme Light (com1:0x90A57); the
                                            post-combat pass takes it as Regeneration
                                            (com1:0x9BFFA); F449.5b */
#define MV_UNKNOWN_0200           0x0200 /* CoM 1 item-power write (com1:0x8E2E7); read at
                                            com1:0x855A2, which spends bu+0x1B on random
                                            summoning spells; ability name not established */
#define MV_COM1_TERROR            0x0400 /* CoM 1: set on the enemies of a Terror holder before
                                            their cower roll (com1:0x6C73D); F449.5b */
#define MV_UNKNOWN_0800           0x0800 /* CoM 1 Moves2: halve a changed movement maximum */
#define MV_UNKNOWN_1000           0x1000 /* CoM 1 Moves2: suppress current-movement carry-over */

/* unit_types[].Move_Flags (16-bit, unit_types +0x18; DS 0x19C+0x18 = 0x1B4). Kept distinct
   from BATTLE_UNIT.Move_Flags. */
#define UT_MOVE_SAILING           0x0002
#define UT_MOVE_FLYING            0x0008

/* BATTLE_UNIT.Combat_Effects (16-bit). */
#define BUE_VERTIGO               0x0001
#define BUE_CONFUSION             0x0002
#define BUE_MIND_STORM            0x0008
#define BUE_SHATTER               0x0010
#define BUE_WEAKNESS              0x0020
#define BUE_BLACK_SLEEP           0x0040
#define BUE_WARPED_ATTACK         0x0080
#define BUE_WARPED_DEFENSE        0x0100
#define BUE_WARPED_RESIST         0x0200
#define BUE_UNKNOWN_0400          0x0400 /* exe name "Mind Twist"; no 1.31 setter found (F736) */
#define BUE_HASTE                 0x0800
#define BUE_WEB                   0x1000 /* exe name->mask record 0x2D2F6 */
#define BUE_CREATURE_BINDING      0x2000
#define BUE_POSSESSION            0x4000

/* _UNITS[].mutations (8-bit). */
#define UM_WEAPON_QUALITY_MASK    0x03
#define UM_MAGIC_WEAPONS          0x01
#define UM_CHAOS_CHANNELS_ARMOR   0x04
#define UM_CHAOS_CHANNELS_WINGS   0x08
#define UM_CHAOS_CHANNELS_BREATH  0x10
#define UM_UNDEAD                 0x20
#define UM_UNKNOWN_40             0x40 /* 131:0xBF202 */
#define UM_UNKNOWN_80             0x80 /* 131:0xBF19C */

/* BATTLE_UNIT melee/ranged attack-attribute fields and BU_ProcessAttack's attack flags (16-bit). */
#define ATT_ARMOR_PIERCING        0x0001
#define ATT_FIRST_STRIKE          0x0002
#define ATT_POISON                0x0004
#define ATT_LIFE_STEAL            0x0008
#define ATT_DOOM_DAMAGE           0x0010
#define ATT_AUTOMATIC_DAMAGE      ATT_DOOM_DAMAGE     /* raw 0x0010 */
#define ATT_DESTRUCTION           0x0020
#define ATT_ILLUSIONARY           0x0040
#define ATT_STONING_TOUCH         0x0080
#define ATT_DEATH_TOUCH           0x0200
#define ATT_POWER_DRAIN           0x0400
#define ATT_DISPEL_EVIL           0x0800
#define ATT_AREA                  0x1000
#define ATT_DAMAGE_LIMIT          0x2000
#define ATT_SUPERNATURAL          ATT_DAMAGE_LIMIT    /* CoM 1 alias, raw 0x2000 (D37) */
#define ATT_ELDRITCH_WEAPON       0x4000
#define ATT_MYSTIC_SURGE          ATT_ELDRITCH_WEAPON /* CoM 1 alias, raw 0x4000 */
#define ATT_WARP_LIGHTNING        0x8000

/* Battle-unit ranged-type values and decade classes. A stored ranged_type byte of 0xFF means
   no ranged attack: every non-ranged 1.31 unit_types row stores it, and the engine tests and
   writes it as 0xFF (131:0x8F437, 0x9B0D5). Layouts: F398.records.evidence.md. */
#define RAT_NONE                  (-1)
/* BU_ProcessAttack's attack_ranged_type key for its melee channel, pushed as 0 at 131:0x99C59
   and stored at 0x99C66; Battle_Unit_Attack_Magic_Realm's value table at 0x9A857 starts with it. */
#define RAT_MELEE_CHANNEL         0
/* Battle_Unit_Has_Ranged_Attack's signed lower bound (`cmp byte [bx+2],0 / jle`, 131:0x9BB19);
   RAT_NONE and RAT_MELEE_CHANNEL both fail it. */
#define RAT_RANGED_FLOOR          0
#define RAT_CLASS(value)          ((value) / 10)
#define RAT_CLASS_BOULDER         1
#define RAT_CLASS_MISSILE         2
#define RAT_CLASS_MAGIC           3
#define RAT_ROCK                  10
#define RAT_CANNON                11
#define RAT_BOW                   20
#define RAT_SLING                 21
#define RAT_UNKNOWN               22
#define RAT_MAGIC_FIRST           30
#define RAT_LIGHTNING             30
#define RAT_FIREBALL              31
#define RAT_SORCERY               32
#define RAT_DEATH_BOLT            33
#define RAT_ICE_BOLT              34 /* key 34 of the value table at 0x9A857 (F456); also
                                        CoM 1 Focus Magic's result (com1:0x8F840) */
#define RAT_PRIEST_SHAMAN         35
#define RAT_DROW                  36
#define RAT_SPRITE                37
#define RAT_NATURE_BOLT           38
#define RAT_MAGIC_LAST_EXCL       40
#define RAT_THROWN                100
#define RAT_FIRE_BREATH           101
#define RAT_LIGHTNING_BREATH      102
#define RAT_STONING_GAZE          103
#define RAT_MULTIPLE_GAZE         104
#define RAT_DEATH_GAZE            105

/* Race values and cutoffs. rt_* are ReMoM's names; RACE_* are combat.c's spellings of the
   same values. */
#define rt_Generic                0x0E
#define RACE_FIRST_FANTASTIC      0x0F
#define rt_Nature                 0x10
#define rt_Sorcery                0x11
#define rt_Chaos                  0x12
#define rt_Life                   0x13
#define rt_Death                  0x14
#define rt_Fantastic_No_Realm     0x15
#define RACE_REALM_BIAS           0x10      /* subtracted from a realm race to give the realm */
#define RACE_NATURE               rt_Nature /* raw 0x10 */
#define RACE_CHAOS                rt_Chaos  /* raw 0x12 */
#define RACE_LIFE                 rt_Life   /* raw 0x13 */
#define RACE_DEATH                rt_Death  /* raw 0x14 */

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

/* city_enchantments[] indices: _CITIES[].enchantments[] at +0x43, and the battlefield copy at
   +0x157E. */
#define CITY_ENCHANT_NONE               0x00 /* stored value; only the zero test is made:
                                                com1:0xED2B4, 0xED2CC */
#define CITY_ENCHANT_EVIL_PRESENCE      0x03
#define CITY_ENCHANT_COM1_URANUS_BLESS  0x04 /* enchantments +0x47; 1.31 index 4 is Cursed
                                                Lands (DGROUP 0x1EE4 name table), which
                                                unitcalc.c's F290 read does not test */
#define CITY_ENCHANT_CLOUD_OF_SHADOW    0x06
#define CITY_ENCHANT_FLYING_FORTRESS    0x08 /* battlefield +0x1586; F544 leaves it UNKNOWN_8 */
#define CITY_ENCHANT_WARD_FIRST         0x09 /* Nature, Sorcery, Chaos, Life, Death */
#define CITY_ENCHANT_HEAVENLY_LIGHT     0x15 /* battlefield +0x1593 */
#define CITY_ENCHANT_ALTAR_OF_BATTLE    0x18

/* Hero-template ability word at record +0x02 (32-bit). */
#define HSA_LEADERSHIP                  0x00000001UL
#define HSA_LEADERSHIP2                 0x00000002UL
#define HSA_COM1_CAPACITY               0x00000004UL /* CoM 1; named from helptext (F449.5b) */
#define HSA_COM1_CAPACITY2              0x00000020UL /* CoM 1 Super Capacity */
#define HSA_BLADEMASTER                 0x00000040UL
#define HSA_BLADEMASTER2                0x00000080UL
#define HSA_MIGHT                       0x00008000UL
#define HSA_MIGHT2                      0x00010000UL
#define HSA_ARCANE_POWER                0x00040000UL
#define HSA_ARCANE_POWER2               0x00080000UL
#define HSA_PRAYERMASTER                0x01000000UL
#define HSA_PRAYERMASTER2               0x02000000UL
#define HSA_AGILITY2                    0x04000000UL
#define HSA_LUCKY                       0x08000000UL
#define HSA_CHARMED                     0x10000000UL
#define HSA_NOBLE                       0x20000000UL
#define HSA_AGILITY                     0x80000000UL
#define HSA_LEADERSHIP_MASK_LO          0x0003 /* low word of HSA_LEADERSHIP | HSA_LEADERSHIP2 */
#define HSA_PRAYERMASTER_MASK_HI        0x0300 /* high word of HSA_PRAYERMASTER | HSA_PRAYERMASTER2 */

/* Player, hero-slot and unit-type values more than one source tests. */
#define HUMAN_PLAYER_IDX                0
#define HERO_SLOT_NONE                  (-1)   /* _UNITS[].Hero_Slot, signed */
#define COM1_UNITTYPE_NORMAL_CEILING    0x97   /* unsigned; admits every non-fantastic row except
                                                  0x97 Settlers. R6.1a, Q18 */

/* Reconstructed in combat.c. */
extern int16_t __far Random(int16_t faces);

#endif
