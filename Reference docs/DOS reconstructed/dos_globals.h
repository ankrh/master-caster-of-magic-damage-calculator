/* Definitions shared by more than one DOS reconstruction source. Raw DS slot offsets: a slot
 * read uses the then-live DS; these constants do not assert that an opaque callee preserves it. */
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

/* _UNITS[].enchantments, item_enchantments and BATTLE_UNIT.enchantments bit 2. */
#define UE_BERSERK           0x00000004UL
#define UE_BLOOD_LUST        UE_BERSERK      /* CoM 1 alias, raw 0x00000004 */

/* Reconstructed in combat.c. */
extern int16_t __far Random(int16_t faces);

#endif
