# REPORT.C10.d.M

**Outcome: finished, and the row is deleted.** Mystic Surge on CoM2 1.05.11 and Warlord 1.5.12.9 now runs through the native cast path. It follows E02.b option A, and the random draws stay unmodelled under the named deliberate deviation. One pair is kept out of the native path: on Warlord, Mystic Surge marked together with a Chaos Channels outcome still runs on the old flat path, for reasons given in claim 6.

- **Commit:** `3504900`, on `main`, not pushed. Your working-tree change to `CLAUDE.md` was not staged. No proposals were appended.
- **Method C, category faithfulness.**
- **Flow diagram:** [C10.d.M.flow.svg](C10.d.M.flow.svg)

## Claims re-derived

1. **The spell record.** `spells.ini` [94] is the same in both builds: `SpellTypeGroup=1`, `CastingLocation=255`, `EnchantmentID=32`.
   - Sources: `CoM2 1.05.11 base/spells.ini` from :1819, `Warlord 1.5.12.9/spells.ini` from :2134.
   - Both `MASTER.CAS` files declare `EncMysticSurge = 32` (base :435, W :706) and `EncNoHeal = 62`.
   - Both `MODDING.INI` files set `MysticSurgeScript=SpellMysticSurge` at :457.
2. **Admission, and the slot-arm rule from the brief.** Mystic Surge has no spell-specific admission arm, so none is left unreconstructed.
   - I listed every `cmp [ebp-0xc],const` in `ValidUnitSpellTarget` (`.reviews/F347/packet.md`, extent A). None compares against 94 (`$5E`).
   - The head ladder's spell-id tests are also not 94. They are 125 and 148, and the sets {5, 67, 68, 89}; the rest of the ladder tests the spell group, not the id (`$53DBB9..$53DC41`).
   - So the admission is the plain group-1 test, the existing helper `modernGroup1Admission`: the caster owns the unit, and the flag is not already on the permanent record.
   - The pending `Immunitycheck` decision does not touch this row. The tail it controls only runs for groups {4, 13, 14, 16} and spells {5, 68, 89} (`F347.evidence.md`:144).
3. **Store, then script, then shared tail.**
   - The store is `M8[… $1AC1D68 + e] := 1` at `$5C9FD3`. The address is the combat layer (`CoM2 binary - unit recalculation.md`:528; `F250.2.combat.evidence.md`:31, :41).
   - Then, for spell 94 only, the store routine sets the script variable `"TU"` and calls `RunScript(ImportedI32($708914))` (`F250.2.combat.reconstruction.md`:341-361).
   - The dispatch then reaches the shared combat tail at `0x5CBBCA`. None of the 19 spell-id checks on that route (`F250.2.truesight-continuation.raw.md`) compares against 94.
4. **The script** (both `SpellMysticSurge.CAS`, read in full).
   - Base CoM2's last line is unconditional: `SETCOMBATENCHANTMENTFLAG TU,EncNoHeal,ABase,1`.
   - Warlord's tail has two blocks. The first sets Transmute Equipment if the unit has Adamantium and Orihalcon but not the flag. The second completes all three Chaos Channels flags if the owner has Doom Mastery. Warlord's No Heal line is commented out.
   - `ABase=1` means the base unit. Setting a flag does not trigger recalculation (`Scripts.TXT`:596-612).
5. **The fixed package** (`Units.RecalculateUnits.pas` ~:1700-1718). When the aggregate `EncMysticSurge` flag is set, the recalculation block does the following:
   - sets `EncMagic` and combat `EncNoHeal`;
   - adds +2 Defense and −2 Resistance;
   - sets `attackflags.mysticsurge`;
   - the block right after it then converts a combat-`EncNoHeal` unit to race 21, Fantastic.
6. **Warlord Mystic Surge plus Chaos Channels stays flat.** The Doom Mastery block reads the owner's Doom Mastery, and no input supplies that. It also reads the generic CC layer, which C04.M left unmodelled (`.reviews/C04.M/REPORT.C04.M.md` item 6).
   - Everywhere else the block is provably false: nothing the calculator models sets a generic CC flag before this point.
   - If one ever appears there, the calculation halts with an error instead of guessing.

## What was implemented

- **`stats_identity.js`**
  - The Mystic Surge carrier entry now covers CoM 1 and both modern builds, using `EncMysticSurge` on the modern ones.
  - The `mysticSurge:cast` step writes the combat flag on the modern builds.
  - New `modernMysticSurgeScriptTailSteps`, holding `mysticSurge:script:noHeal` (base) and `mysticSurge:script:transmute` (Warlord).
  - `c:noHealConversion` now reads the calculated combat `EncNoHeal` flag instead of the card mark.
  - The CoM 1 race step reads the carrier.
- **`combat_abilities.js`:** on the modern builds, `c:mysticSurge` also writes `EncMagic` and calculated combat `EncNoHeal`.
- **`stats.js`:** the Mystic Surge step and its presence check now apply to all CoM builds, and the published `mysticSurge` ability comes from the carrier on the modern builds too.
- **`cast_execution.js`**
  - New `C10D_MODERN_SPELLS` table, in-scope check, evidence helper and `modernC10dRefusals`.
  - [94] added to the modern spell table.
  - Selection, domain and coverage hooks.
  - The card mark is cleared on all CoM builds, so the admitted cast is the only writer.
  - A handler with the routines `write`, then `randomGrants` (writes nothing), then `scriptTail`, then `continueModernCombatCast`.
- **`stats_manifests.js`:** chain positions on both modern builds. Mystic Surge is requested after Focus Magic, before Bless and before every curse.
- **Scopes and origins:** `steps.js` scopes and the `stats_origins.js` origin row.
- **Fixtures:** `mysticSurgeDefenseBonusWarlord` (4.400 / 0.648) and `mysticSurgeRefusesShatterCoM2` (5.000 / 0), plus two `test_tree` entries.
- **`derivation_stages.js`:** structural checks on both builds for:
  - selection, request order and the combat context;
  - admission, refusal of the repeat, and refusal when the flag is already present;
  - which layer the store writes;
  - the order: store, draw loop, tail, combat script, recalculation;
  - that the draw loop leaves an empty trace;
  - the persistent No Heal write on base only;
  - the Transmute tail;
  - the Doom Mastery halt;
  - the Warlord Chaos Channels refusal.
- **Census rows** (`Stat derivation control census.md`) updated, and the TASKS row deleted.

## Measured

- **Existing fixtures.** All six presets that mark Mystic Surge on a modern build now run the cast path for the surged side, with unchanged numbers. Nothing else in the corpus moved.
- **Order case.** Moving `mysticSurge` after the curses in the base CoM2 request chain turns `mysticSurgeRefusesShatterCoM2` from 5 into 1. The reason: Mystic Surge's recalculation makes the unit Fantastic, and base CoM2 Shatter's group-16 test reads the calculated Fantastic.
- **Mutation checks on the structural block.** Removing `modernC10dRefusals` fails the check. Removing the `randomGrants` invocation fails the check.
- **Magic weapon.** `EncMagic` from Mystic Surge was already covered on the flat path through its Fantastic conversion (`mysticSurgeFantasticAndToDefendCoM2`). I added no separate flat-path term.

## Left unproven

- That `$708914` holds the `MysticSurgeScript` handle. This is F349's job, and its row says it does not block this one. Both tail steps are marked UNVERIFIED and say so.
- The script engine's RNG and loop behaviour. They only matter for the draws, which are not modelled.
- Warlord Doom Mastery, which has no input anywhere. Warlord Mystic Surge plus any `cc*` outcome stays flat because of it.

## Verification

- `npm test` exit 0:
  - citation audit passes, with 0 deprecated line citations;
  - provenance audit passes: 548 formulas, 462 verified, 86 UNVERIFIED;
  - quotation check: 0 missing;
  - presets: 1396/1396;
  - node unit checks: 50516, no failures.
- `node tools/test_list_audit.js`: every test is accounted for.
- `git diff --check`: clean.
- The SVG parses.
- The UI suites were not run (paused).

Outcome: finished; commit `3504900`; npm test exit 0 (1396 presets, 50516 unit checks), citations/provenance PASS, quotation 0 missing, test_list_audit clean, diff check clean.

## To close C10.d.M

1. Should C10.d.M count as finished, even though Warlord Mystic Surge plus a Chaos Channels outcome stays on the flat path? Recommendation: **yes**. The cause is outside this row: no input states Doom Mastery, and C04.M's OLSpell arm is still open.
2. File a decision row: should the calculator get a Warlord Doom Mastery input, or state explicitly that Doom Mastery is always absent? Category: decision. Recommendation: **yes**. It is the one unresolved predicate here, and C04.M item 8 depends on it too.
3. Keep the Mystic Surge position after Focus Magic and before Bless in both modern request chains? This is the manifest's own ruling; buffs-before-debuffs is the phase table's rule. Recommendation: **yes**.
