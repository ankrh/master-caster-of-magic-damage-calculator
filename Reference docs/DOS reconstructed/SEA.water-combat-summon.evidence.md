# SEA — can a ground combat summon be cast in a water battle (MoM 1.31, CP 1.60, CoM 1)

Question: in a battle on a water square, can a wizard summon a unit that neither flies nor is
Non-Corporeal (Earth Elemental, Fire Elemental; in CoM 1 also Wild Boars, Construct Catapult,
Call to Arms, Zombies) during the combat?

**Answer.** For the human player, no, in all three builds: the combat spellbook draws the spell
as uncastable and ignores a click on it. For the computer player: in CoM 1, no (the scorer returns
−100 and the chooser takes only a positive score). In MoM 1.31 and CP 1.60 the scorer subtracts
100, which makes the spell unchosen unless the cost-reduction term `0x98189` reaches 162. Whether
it can is not established. Flying and Non-Corporeal summons (Air Elemental, Phantom Warriors,
Phantom Beast, CoM 1 Summon Demon) and the Demon Lord's Demon are not refused. No routine on the
path tests the summoned unit's square for water.

## Binaries and method

md5 verified: MoM 1.31 `4123a5e17b7829dcb4457bd3c83cce3d`, CP 1.60
`7700b989590cd71f0535d62c5079e230`, CoM 1 `d92830af2c18fd57e82f26d6c690af82` (paths: [MoM binary
analysis](../MoM%20binary%20analysis.md), *The binaries*); `MESSAGE.LBX`, `SPELLDAT.LBX`,
`HELP.LBX` of each build's directory.

Method: single-reader disassembly (`tools/scan_mom_binary.py dis`) plus byte comparisons
between builds. No routine was reconstructed, and no Method B was run. `0x83F12` (the combat book
screen) and CoM 1's rewritten scorer are unreconstructed. The findings below are readings of
straight-line compare-and-store sequences, quoted by address.

A census of every `[0xC520]` operand (byte search for `20 C5`, decoded with capstone) finds the
readers in each build. MoM 1.31: `0x6B22F` (store), `0x6B256`, `0x6C658`, `0x8441D`, `0x84F93`,
`0x9155F`, `0x915D7`, `0x91662`, `0x916DA`, `0x91E91`, `0x91EF0`, `0xBA012`, `0xBA0A8`,
`0xBA2C7`, `0xBA83B`. CP 1.60 has the same readers, plus `0x761C8` and the store at `0x6B1F5`.
CoM 1 has the same through `0x91EF0`, plus `0x6CA8E`, `0x82A9C`, `0x85585` and `0x8753C`; its
scorer readers are `0xB9F85`, `0xBA77C`, `0xBA8DF`, `0xBA92A`, `0xBAA96`, `0xBAD41`, `0xBAFF6`,
`0xBB4A4`, `0xBB51D` and `0xBB653`.

## `g_C520 == 6` is the water square

`g_C520 = 0x9E8C0(...)` at the combat start (131:`0x6B227`; CP/CoM 1 `0x6B1F5`). Code 6 means
`0xED6A5` holds for the combat square, and the 0xA8..0xAA residue override cannot apply then,
because `0xED6A5` rejects those residues ([F424](F424.combat-entry.evidence.md), `0xED6A5`,
`0x9E8C0`). The water participation test `0x9E979` gates on the same `0xED6A5`. So the spellbook
test below fires exactly in the battles where the participation test runs. `0xED6A5` accepts the
squares labelled Ocean or Shore ([F443](F443.terrain-source.evidence.md)).

## Human player (`0x831CB`, player 0, `[0xC432] == 0`)

1. **Book built, not pruned.** `Build_Combat_Spellbook` `0x9122D` ([F405](F405.spell-eligibility.evidence.md),
   `overland.c`) skips a class-0 record whose `unit_types[SPELLDAT+0x20]` has neither
   `Move_Flags & 0x08` (DS `0x1B4` = `unit_types` `+0x18`) nor `Abilities & 0x0800` (DS `0x1BA` =
   `+0x1E`) when `g_C520 == 6` (131:`0x9153A..0x915C5`, `0x9163D..0x916C8`). That skip affects
   only the "any castable" result: if a ground summon is the only castable spell, `0x831CB` returns
   0 (`0x8331B`).
2. **Page drawn as uncastable.** The page drawer `0x91CB6` (reached from `0x83F12` through
   `0x842BE` -> `0x92548`) sets the drawn count `[bp-0xC]` to 0 for the same test
   (`0x91E8A..0x91EE5`). Bytes `[0x91E3A,0x91F07)` are identical in the three builds.
3. **Click refused.** In `0x83F12`, the click loop over the 12 slots (`0x84324..0x84533`) loads
   the clicked slot's spell into `[bp-0xA]`. For class 0 (`0x84416`), `g_C520 == 6`
   (`0x8441D`), not flying (`test [bx+0x1B4],8`, `0x84443`) and not Non-Corporeal
   (`test [bx+0x1BA],0x800`, `0x84469`), it stores `[bp-0xA] = -1` (`0x84471`). Only
   `[bp-0xA] > -1` sets the selection flag `[bp-2]` (`0x84522..0x84528`). With no selection,
   1.31 rebuilds the fields and returns to the input loop (`0x84536` -> `0x8453F` ... `0x84683`
   -> `jmp 0x84126`). CP 1.60 goes `0x84536` -> `0x8468A` `je 0x84675` -> `jmp 0x8453F` ->
   `0x8465D jmp 0x84126`. The routine returns `[bp-0xA]` only with a selection (`0x846BD`). No
   message is shown, and `MESSAGE.LBX` has no water-summon text in any build. The test is not
   conditioned on the caster, so a hero's book is refused the same way. CoM 1's `0x83F12` differs
   from 1.31 only in the item-spell owner lookup (`0x844CF..`). CP 1.60's differs in field layout,
   but the bytes `0x84416..0x84471` are 1.31's.
4. **Per-spell check `0x846C8`** (`0x8335F`): for class 0 it tests only `g_BD92 == 1000`
   (CP 1.60/CoM 1: 2000, `0x84D45`; message 0x32) and nine player-0 units with status 0
   (`0x84D7D..0x84DB8`; message 0x54). It has no `[0xC520]` read. It is reached only after
   `0x83F12` has returned a spell.
5. **Square.** For class 0 the cast part calls the target screen (`0x83C69`, human). Its no-unit
   arm (type 4/5) tests occupancy, the diamond shape, the `+0x14F2` square and wall corners, with
   no terrain read (1.31 `0x86775..0x868C9`; CP 1.60/CoM 1 in `combat.c`, F457.4). `FUN_75BE4` and
   `BU_UnitLoadToBattle` read no terrain ([F847](F847.mom-combat-summon.evidence.md)). The
   computer's square comes from `0x80330` (`0x83C82`); F423 and F831 read its class-0 arm as
   unit-count tests only.

## Computer player (`0xB9B60` -> scorer)

- **MoM 1.31 and CP 1.60.** The scorer `0xB9C1D` dispatches on `spell − 1` through the word table
  at `0xBB845` (target = word + `0xB9B60`, [F423](F423.chooser.evidence.md)). The targets are the
  same in both builds: record 30 Earth Elemental `0xBA0A8`, 45 Phantom Warriors `0xBA2C7`, 60
  Phantom Beast `0xBA41B`, 66 Air Elemental `0xBA421`, 90 Fire Elemental `0xBA83B`. The cases for
  30 and 90 do `sub [bp-2],0x64` when `g_C520 == 6`, else add a table term, and then go to the tail
  `0xBB816`. Phantom Warriors' case also subtracts 100 (`0xBA2CE`) before further terms. The tail
  adds `trunc(0x98189(p,s)/2)` and `Random(20)` (`0xBB816..0xBB835`). The chooser takes only a
  score above 0 (`0xB9BF1`). So Earth or Fire Elemental scores at most
  `-100 + trunc(r/2) + 20` and needs `r >= 162`. F423 finding 2 gives r's terms: `10·(w−7)` with
  `w` the player word at `+0x5A + 2·realm` (meaning not established), plus at most 40 of fixed
  terms for a class-0 spell of realm 0..2. That means `w >= 20`. The ranges `0xBA0A8`, `0xBA83B`,
  `0xBB816` and `0xB9DB6` are byte-identical in CP 1.60.
- **CoM 1.** The scorer is rewritten as a compare chain on the spell byte `[bp+8]`. In each of the
  following arms `cmp byte [0xC520],6` / `je` jumps to `0xBB97C`, which is `mov ax,0xFF9C`
  (−100) and `retf`:
  - 4 Wild Boars, `0xBA77C`
  - 0x0C Construct Catapult, `0xBA92A`
  - 0x1E Earth Elemental, `0xBAA96`
  - 0x5A Fire Elemental, `0xBAFF6`
  - 0x99 Call to Arms, `0xBB4A4`
  - 0xA3 Zombies, `0xBB51D`

  The computer never chooses these in water.
- **Not covered by the scorer.** First, `0x831CB`'s unit-caster branch `0x833A3..0x83416` takes a
  spell from an item (`R9136 +0x2B`) when `+0x41 > 0` and `+0x54 == 0x6B`, without scoring.
  Whether an item can carry a class-0 summon, and what `+0x54 == 0x6B` means, are not established.
  Second, CoM 1's item-power summon `FUN_85546` ([F831](F831.com1-item-summons.evidence.md))
  draws any class-0 record at random and places it with `0x80330`/`0xEFB62`, with no `[0xC520]`
  read. A hero with that item power can therefore put a ground summon into a water battle.

## Unit types (from `Calculator/unit_types_<build>.js`, `Move_Flags & 8` / `Abilities & 0x800`)

Ground (refused in water): Earth Elemental `0xBB`, Fire Elemental (1.31/CP `0x9E`, CoM 1 `0x99`);
in CoM 1 also Boars `0x98`, Catapult `0x25`, Paladins `0x71` and Zombies `0xAE`. Not refused:
Phantom Warriors `0xC0` and Phantom Beast `0xBF` (Non-Corporeal), Air Elemental `0xC2` and Demon
`0xA9` (flying). The book does not test swimming (`Move_Flags & 4`).

## Demon Lord's Demon

`0x831CB` `0x832C4..0x832E5` calls `FUN_87BAA` directly for a unit caster with `+0x18 & 0x1800`.
It skips the book. `FUN_87BAA`'s square loop tests only grid occupancy (`combat.c`, F837). The
Demon flies, so the question does not arise.

## Prose

`HELP.LBX`'s Earth Elemental entry gives only the nine-unit limit. The CoM 1 manual
(`CoM1manual.HTML`, Phantom Beast entry) says "all Sorcery summons in general, can be used in
naval combat", which agrees with the Non-Corporeal exemption.

## Not covered by the record oracle

`tools/oracle.py` step 4a calls `FUN_75BE4` directly for a `"summoned"` unit. It does not run
`0x831CB`/`0x83F12`, so it cannot test the book's refusal.

## What a Method B unit would cover

- `0x83F12` `[0x83F12,0x846C8)`, to confirm the click loop and its exits (about 800
  instructions; split at `0x84324`).
- `0x91CB6`'s count logic.
- CoM 1's scorer summon arms.
- The 1.31 bound on `0x98189` (the meaning of player `+0x5A`).
