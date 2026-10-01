/* Raw DS slot offsets shared by the DOS reconstructions. A slot read uses the
 * then-live DS; these constants do not assert that an opaque callee preserves it. */
#ifndef DOS_GLOBALS_H
#define DOS_GLOBALS_H

#define DS_NUM_PLAYERS       0xBD9C
#define DS_BATTLE_UNITS      0x922A  /* far pointer; segment at +2 */
#define DS_SPELL_DATA_TABLE  0x912C  /* far pointer; segment at +2 */
#define DS_UNITS             0x9EC2  /* far pointer; segment at +2 */
#define DS_HOLY_BONUS_PTR     0xC89E  /* far pointer; segment at +2 */
#define DS_G_C520            0xC520  /* g_C520 word */
#define DS_G_9282            0x9282  /* g_9282 byte */

#endif
