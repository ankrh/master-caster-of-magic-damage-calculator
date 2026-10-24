# SUM: MoM 1.31 and CP 1.60 unit types that exist only as combat summons

`WIZARDS.EXE` 1.31 md5 `4123a5e17b7829dcb4457bd3c83cce3d`, CP 1.60 md5
`7700b989590cd71f0535d62c5079e230`; `SPELLDAT.LBX` 1.31 md5 `16e1e3ded5074a67578ab2d6b0935725`,
CP 1.60 md5 `e1e051f736efb62c8b469a85770cfa83` (all verified). Paths: [MoM binary
analysis](../MoM%20binary%20analysis.md), *The binaries*. Single-reader disassembly with
`tools/scan_mom_binary.py dis` and `tools/resolve_dos_overlays.py`; far callers found by resolving
every `9A` operand through the overlay tables (`Overlays.resolve_from`), as F840 does. Unless a
row says otherwise, every range below is byte-identical in CP 1.60.

Methods: no routine was reconstructed under Method B. The probe bodies and the class-15 body
(below) are a diff pass of the existing CoM 1 reconstruction (`combat.c`, section F457.4) and of
F313's selector, both one-byte-cluster differences read with confidence.

## Result

In both builds six unit types exist only as combat summons, the six
`Battle_Unit_Is_Summoned_Creature` (`0x9F0B2`) names: Fire Elemental `0x9E`, Earth Elemental
`0xBB`, Phantom Beast `0xBF`, Phantom Warriors `0xC0`, Air Elemental `0xC2` and Demon `0xA9`
(`UT_COMBAT_SUMMON_ROWS`, `Calculator/dos_records.js`). A wizard owns one of them only through the
resolver's class-0 case or the Demon Lord's summon, each of which creates it on the combat-summon
plane 9 during a combat. Outside a combat they exist only as neutral (player 5) units: lair guards,
created at an encounter's combat entry, and rampaging monsters.

## The six types

`Battle_Unit_Is_Summoned_Creature` compares the type with SPELLDAT words `+0x20` of records 90, 30,
60, 45 and 66 (`0x9F0DE`, `0x9F0EE`, `0x9F0FB`, `0x9F108`, `0x9F115`: displacements `0xCC8`,
`0x458`, `0x890`, `0x674`, `0x968`) and with `0xA9` (`0x9F11E`). Those five are exactly the
SPELLDAT summon records (class `+0x15` = 0) whose eligibility `+0x18` is −1, which the overland
book excludes (F405, *The rule by `SPELLDAT +0x18`*):

| rec | name | `+0x18` | `+0x20` |
|---|---|---|---|
| 30 | Earth Elemental | −1 | `0x00BB` |
| 45 | Phantom Warriors | −1 | `0x00C0` |
| 60 | Phantom Beast | −1 | `0x00BF` |
| 66 | Air Elemental | −1 | `0x00C2` |
| 90 | Fire Elemental | −1 | `0x009E` |

Every other class-0 record has eligibility 1 (overland only). Neither build has a Summon Demon
record; the Demon comes from the Demon Lord. Each of the six rows is Fantastic (`Abilities & 1`)
with a realm race 16..20 (`Calculator/unit_types_mom131.js`, `unit_types_cp160.js`).

## Every `Create_Unit` caller

`Create_Unit` is `0x97B30` (overlay 121 entry 0). Its far callers, the same twelve in both builds:

| Call | type | owner | what |
|---|---|---|---|
| `0x73574`, `0x73640` | lair record `+5` (`0x7356D`) | 5 | lair guards, encounter combat only (F777) |
| `0x82F21` | SPELLDAT `[di]+0x20` (`0x82F1D`) | caster | resolver class-0 case, `wp` 9 (`0x82F03`) |
| `0x87C8C` | `0xA9` (`0x87C88`) | battle controller | Demon Lord's demons, `wp` 9 (`0x87C6B`) |
| `0xA2825` | `[0xC9EC]`, the routine's argument (`0xA27DE`) | 0 | mercenary offer to the human (`0xA27A1`, called from `0xBE484`) |
| `0xBE4D0` | `[bp-6]` from the mercenary picker `0xC173B` | the player | mercenary hire |
| `0xAC2FF` | the hero type | the player | hero slot (F505) |
| `0xAD711` | SPELLDAT record 43's word (`[0x912C]+0x62C`) | the caster | Floating Island |
| `0xB2D18` | SPELLDAT `[di]+0x20` (`0xB2D14`) | `[bp+6]` | overland summon at the summoning circle |
| `0xBC908` | production − 100 | city owner | city production (F840) |
| `0xF34D6` | list from `0xF086F` | 5 (`0xF34C7`) | rampaging monsters |
| `0xF3816` | list | 5 (`0xF380F`) | neutral units with a seeded XP level (`0xF377A..0xF37A5`) |

The only other byte stores of `_UNITS[].type` are the in-place conversions to Zombies and
Werewolves and `0x5F2FF`'s restore (`Calculator/dos_records.js`, `UT_IN_PLACE_FANTASTIC_ROWS`).

Why no other path gives a wizard one of the six:

- **Mercenaries.** The picker `0xC173B` draws `Random(0xC6) − 1` (`0xC1855..0xC1860`) and redraws
  a row with `Abilities & 1` (`0xC186B`), so no Fantastic row is offered. CP 1.60 differs in this
  routine only after `0xC193B`, past the test.
- **City production.** The list builder admits rows of the city's race or race 14
  (`0x423F1..0x42412`, F840; byte-identical in CP 1.60); the six have realm races.
- **Overland summon (`0xB2D18`).** The human's spell is chosen from the mode-0 book, which
  excludes eligibility −1 (F405). The computer's overland spell is chosen by `0xDCD26`
  (`0xDCDBC..0xDCE00` hands it to `0xB0F84`, the only far caller), which dispatches on a category
  (`0xDCD59`) to the choosers `0xDDDD5`, `0xDE6E2`, `0xDF758`, `0xDFD0E`, `0xDFD3D`, `0xDF35C`,
  `0xDECC8`, `0xDEE53` or a constant (`0xCB`, `0xD5`, 0). The summon chooser `0xDDDD5` tests the
  player's status byte of a fixed list of records (`cmp byte [si+k],2`; records 6, 9, 14, 17, 20,
  23, 27, 32, 36, 39, 43, 49, 65, 71, 78, 84, 92, 95, 97, 100, 103, 106, 111, 118, 129, 133, 136,
  142, 147, 159, 161, 166, 176, 180, 184, 193, 200, 201, 207, 208, 211, 212). No chooser tests the
  status byte of records 30, 45, 60, 66 or 90 (a scan of each to its first `retf`, both builds).
  This is a census of the candidates tested, not a reconstruction of the choosers.
- **Neutral units.** The rampaging-monster picker `0xF086F` draws `Random(0x2F) + 0x96`, rows
  `0x97..0xC5`, of the requested realm race, within budget and with Transport 0
  (`0xF0889..0xF08CC`), so a neutral monster can be one of the six; lair guards take their type
  from the lair record. Both are player 5's; no card's side is (cards are players 0 and 1), and
  the overland-only spells the builds offer are beneficial casts on the caster's own unit.

A plane-9 unit is set aside after combat: the post-combat sweep `0x74771` gives every such unit
status 4, and the bookkeeping skips them (`0x9CB89`, `0x9CC64`) (F777, *Combat-summon logic*).

Not examined: `MAGIC.EXE`'s new-game units and lair contents.

## Stored level

`Create_Unit` stores Level 0 and XP 0 for every unit (`0x97C9A`, `0x97CAC`). `Calc_Unit_Level`
(`0x9761F`, CP 1.60 byte-identical) compares the type with Magic Spirit's row (`0x97654`, 0x9A)
and, for a type at or above it, skips to its clamp (`0x9765B -> 0x9780C`), returning the stored
level. The six are all at or above 0x9A, so their stored level is 0 whatever Crusade, Heroism or
the Warlord retort; no turn passes between the summon and the click.

## The class-15 body

The combat target screen's class table (`0x86959`) differs at slot 15: 1.31 `0x03C0`, CP 1.60
`0x03B4`. In 1.31 it enters `0x85C70`, `mov word [0xC8A6],0x15; jmp 0x85D0E`; in CP 1.60 the AL
store `0x85C64` (F313). Both store type 0x15, `TARGET_TYPE_OWN_NORMAL`, whose admission is the
battle record's race below 0x0F (`0x86311..0x8632D`). The six's realm races fail it, so a
class-15 spell (Holy Weapon, Holy Armor, Flame Blade, Eldritch Weapon, Heroism) cast in combat on
one is refused at the screen's tail (`0x8692E`). The resolver's slot 15 is `0x8262D`, the class-1
island, in both builds (table at `0x82F71`); with the screen refusing, the port does not reach it.

## The probe bodies

`[0x864E4,0x8675C)` in 1.31 and CP 1.60 is CoM 1's probe region (F457.4) at the same addresses.
Bytes differ only in each body's message record (`b8 5a 00` in 1.31, `b8 57 00` in CP 1.60 and
CoM 1, at `0x86508`, `0x8654D`, `0x86595`, ...) and Wraith Form's record at `0x8668B` (1.31 and
CP 1.60 `0xB5`, CoM 1 `0xA8`). Each body tests `si` against its record and a battle-record bit,
and clears DI on a set bit:

| record | test | DI clear |
|---|---|---|
| `0x63` Immolation | `Attribs_2 & 0x08` | `0x864FE` |
| `0xA4` Cloak of Fear | `Attribs_2 & 0x20` | `0x86544` |
| `0x83` True Sight | `Attribs_1 & 0x08` | `0x8658B` |
| `0x45` Magic Immunity | `Attribs_1 & 0x20` | `0x865D1` |
| `0x8A` Planar Travel | `Abilities & 0x04` | `0x86618` |
| `0x3E` Invisibility | `Abilities & 0x40` | `0x8665E` |
| `0xB5` Wraith Form | `Abilities & 0x800` | `0x866A5` |
| `0x3F` Wind Walking | `Abilities & 0x1000` | `0x866EB` |
| `0x1F` Regeneration | `Abilities & 0x2000` | `0x86731` |

CP 1.60's Cloak of Fear body holds `57` at `0x8654E` where 1.31 holds `b8`: the patch's `0x57`
landed one byte before the message word, so after the DI store the body runs
`push di; pop dx; add [bx+si-0x48],dl; ...` instead of `mov ax,0x5A; push ax` (decoded in full in
[F250.4](F250.4.dos.evidence.md), *`0x8654E`*). The port halts
(`NOT_PORTED`) there; only a unit whose battle record already has Cause Fear reaches it.

## Port and oracle

- `card_summoned_in_combat` (`native/translate.c`), `run_summoned_requests` (`native/prepare.c`): a roster card of one of
  the six, not a hero, runs no overland stage; after the combat loads, each overland request that
  can also be cast in combat is a combat cast, and an overland-only one is refused
  (`RULING_REFUSAL_SUMMONED_OVERLAND_ONLY`). Its stored level is the translation's 0, with no
  `Calc_Unit_Level` store. The summon itself is ported by F847
  (`F847.mom-combat-summon.evidence.md`): the unit is created after the combat start.
- `Combat_Spell_Target_Screen` (`native/combat_casts.c`): the class-15 body in all builds; the
  probe bodies in 1.31 and CP 1.60.
- `tools/oracle_compare.js` stages such a card's requests as the oracle's `after_summon` requests
  (`combatSummonRows`, from SPELLDAT class-0 records outside the overland book and the Demon).

Oracle checks (`tools/oracle_compare.js`, records and admissions agree): the four new fixtures
(the two water fixtures end at combat entry), `undeadRefusedPhantomWarriorsMoM131`,
`predefPhantomWarriorsVsPaladins`, and scratch cards covering Holy Weapon, Heroism, Flame Blade
(screen tail `0x8692E`), Wraith Form on Phantom Warriors (`0x866A5`), Invisibility on Air
Elemental (`0x8665E`, both builds), Magic Immunity, True Sight, Lionheart, Cloak of Fear, Iron
Skin, Resist Magic, Immolation, Bless, Flight and Giant Strength (combat casts stored), and Wind
Walking, Water Walking, Chaos Channels and Black Channels (refused by the Ruling). Attack checks
(`tools/attack_compare.js`, enumerated, agree): the four new fixtures.
