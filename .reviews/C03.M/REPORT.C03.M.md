# REPORT.C03.M (second attempt)

Category: faithfulness. Method C. Commits `34ad2ce` (implementation) and `1d04414` (two fixture notes updated), on `main`, not pushed. The first, blocked attempt's report is in git history at commit `52e0bae`.

**Outcome:** partially done, and the row stays open.
- All five keys (`vertigo`, `mindStorm`, `warpAttack`, `warpDefense`, `warpResist`) now run natively on both modern builds.
- One cell is not qualified: Mind Storm on a target that may have calculated Magic Immunity. It stays on the flat path, blocked on the pending `Immunitycheck` decision (F347), the same way F348 handled Warlord Weakness.
- The harness blocks subagents from writing this file, so this text is the whole report for the coordinator to save. The user's `CLAUDE.md` change was not staged. Nothing was added to `PROPOSALS.md`.

Validation after the last code edit: `npm test` exit 0 (citations PASS with 546 formulas, 462 verified and 84 UNVERIFIED; quotations 517 exact / 22 reflowed / 46 prose / 0 missing; `preset_checks` 1394/1394; `node_unit_checks` 50467 pass). `test_list_audit` clean and `git diff --check` clean. After the note-only commit, `preset_checks`, the quotation check and `test_list_audit` were re-run, all clean.

Diagram: [C03.M.run2.flow.svg](C03.M.run2.flow.svg). The first attempt's `C03.M.flow.svg` is kept.

## Cells and dependencies (re-read)

- **Cells:** from the ownership appendix of `Reference docs/F279.4.migration-plan.md`:605-607 and :615-616. They are `enchantment:warpAttack`, `warpDefense`, `warpResist`, `vertigo` and `mindStorm`, each on `131,160,C1,C2,W`. C03.M owns the C2 and W halves: 10 cells.
- **Dependencies:** :278 lists F272.2c, C01.M and C04.M. U1 is done (plan :501, F311) and is DOS only.
- **The two unfinished dependencies do not touch these cells:**
  - C01.M.c leaves a marked Magic Immunity unresolved, which forces the whole run flat anyway.
  - C04.M's open parts (Destiny/Apotheosis, base-CoM2 flyer templates) have no realm or Chaos test on any path slot 89 runs (F347).
- **The launch prompt's claim about slots 5, 68 and 89 was only partly right.** The brief lists 5 and 68 among the unreconstructed arms, but not 89. None of the three is one of these spells (53, 67, 89). F347 says of the elided arms: "Every elided body sits behind `cmp [ebp-$C],imm; jne` with an immediate outside {53, 67, 89, 162}". Slot 89's own arm (A8, `$0053E2D9..$0053E36D`) is reconstructed in F347.

## Claims re-derived

1. **Spell rows.** Both builds' `spells.ini` carry these rows (base :1214-1229, :1419-1433, :1749-1762; Warlord :1516-1531, :1726-1740, :2062-2075):

   | Slot | Spell | Group | EnchantmentID | Location | Other |
   |---|---|---|---|---|---|
   | [53] | Vertigo | 13 | 25 | 255 | `Illusion=True` |
   | [67] | Mind Storm | 14 | 14 | 255 | `Illusion=True` |
   | [89] | Warp Creature | 5 | none | 255 | — |

   - None of the three has a `NonMagic`, `Stoning`, `Death`, `Fire`, `Cold`, `Poison` or `Corporeal` key. Under F347's loader condition, the only `CombatSpellEffect` guards that can fire are Illusion (`$5C9C43`) and Magic Immunity (`$5C9D2D`).
   - `MASTER.CAS` (both builds) names the flags `EncWarpAttack = 6`, `EncWarpDefense = 7`, `EncWarpResist = 8`, `EncMindStorm = 14`, `EncVertigo = 25`.
2. **Writers** (`F250.2.combat.reconstruction.md`):
   - Vertigo and Mind Storm go through the generic store `$5CA1F0` into `BaseUnits[].CombatEnchantmentFlags[e]`.
   - Warp goes through `WarpCreatureEffect`. It exits if all three flags are set; otherwise it repeats `Random(3)` (0→6, 1→7, else 8) until the drawn flag is clear, then sets it.
   - F347 shows every clear flag is reachable.
3. **Admission** (F347 `ValidUnitSpellTarget`):
   - A6 (`$0053DFFB..$0053E09A`) refuses when the permanent overland or combat flag is already set at the row's `EnchantmentID`. This covers Vertigo and Mind Storm; Warp's index is −1 there.
   - A8 refuses Warp when calculated flags 6, 7 and 8 are all set.
   - The tail runs only under `Immunitycheck`. When it runs, T8 refuses on calculated Illusion Immunity and T9 on calculated Magic Immunity.
4. **Whether the pending decision matters:**
   - **Vertigo (group 13):** `$5C9C43` and `$5C9D2D` refuse exactly the targets T8 and T9 refuse. The decision moves nothing.
   - **Warp (slot 89, not Illusion):** `$5C9D2D` fires, since slot 89 is inside its gate and the group is not 14. It refuses the same targets as T9. The decision moves nothing.
   - **Mind Storm (group 14):** `$5C9C43` still refuses an Illusion-Immune target either way. But `$5C9D2D` skips group 14, so only T9 refuses a Magic-Immune target. That cell depends on the decision.
   - The resistance call (`$5CA0E5`, skipped for group 14) is assumed passed, which is the calculator's curse convention.
5. **Consumers.** `Units.RecalculateUnits.pas`:2265, :2284, :2301, :2315 and :2322 test the aggregate `U.EnchantmentFlags[...]` for each flag.
6. **Script arms I left unmodelled:**
   - Warlord `UnitCalcPre.CAS`'s Doom Mastery "all 3 warps" block and its Domain of the Enchanter mirror. Both are gated on an opponent global the calculator has no input for, the same as the C02 and C04 precedents.
   - `EnterCombat.CAS`'s city curses and `CreateUnit.CAS`'s random Warp. These are not casts.
   - No base-CoM2 or Warlord `COSpell.CAS` arm is keyed on 53, 67 or 89.

## What was built

- **Carriers** (`stats_identity.js`): `vertigo`, `mindStorm`, `warpAttack`, `warpDefense`, `warpResist` map to `EncVertigo` / `EncMindStorm` / `EncWarp*`, scoped to the modern builds.
- **Writer:** new `modernC03CurseCastBody`, which writes `CombatEnchantmentFlags`.
  - On the cast path it takes the same `handlerAdmits` switch F348 added, so the handler's admission is the only immunity test.
  - The flat path keeps the `curseRefusedByImmunity` gate.
- **Provenance gap texts** for the five `:cast` steps are updated.
- **Consumers:**
  - `c:vertigo` and `c:warp*` (`stats_sequence.js`) and `c:mindStorm` (`combat_abilities.js`) read `unitEnchantmentPresent` on the modern builds.
  - `c:mindStorm` is now emitted whenever the request was attempted (`mindStormRequested`), following C04.M's pattern.
  - `stats.js` publishes `abilities.*` from the aggregate on modern builds and from the battle word on DOS. Only Warlord's `nausea` still uses the placeholder scalar.
- **Native program** (`cast_execution.js`):
  - `C03M_MODERN_SPELLS`, one table shared by both builds and added to `modernSpellTable`.
  - `modernC03KeyInScope` and `modernC03Domain`.
  - The source-classification clause, and `castMarks` now clears all five keys on every build.
  - One handler per key. It checks the runtime row, then A8 (Warp) or A6 (the others), then `modernCombatSpellEffectImmunityRefusal` on the calculated record. It halts if a group-14 request meets calculated Magic Immunity, and halts if a Warp request names an outcome that is already set. Then it writes and runs `continueModernCombatCast`.
  - Coverage: `modernC03ImmunityCheckDependent` marks `markedAbilities:mindStorm` unresolved, with owner "C03.M (pending Immunitycheck decision)".
  - F348's Magic Immunity source test moved into the shared helper `modernCalculatedMagicImmunityMayStand`. Its behaviour is unchanged.
- **Chains:** the five keys are added after the C02 curses in both `CAST_REQUEST_CHAINS`. The order among them is a stated ruling and changes no result: none of them writes an immunity or another's flag.
- **Docs:** a D40 item 4 in `Engine verification evidence.md`, the C03.M row note in the migration plan, and the stale comments on the `stats_origins.js` warp rows.

## Measured

New fixtures. Every one fails under at least one ablation:
- A1: the admission reads the permanent record.
- A2: the write keeps its own immunity gate.
- A3: the Illusion guard is turned off.
- A4: `c:warpDefense` reads the scalar.

| Fixture | Expected | Before (flat) | Fails under |
|---|---|---|---|
| `vertigoRefusedByCalculatedUndeadCoM2` | 3.000 | 1.000 | A1, A3 (both give 1.000) |
| `warpDefenseCastAdmittedCoM2` | 9.400 | 9.400 | A4 (8.200) |
| `hierophanyAdmitsWarpAttackMagicImmuneWarlord` | 1.500 | 3.000 | A1, A2 (3.000) |
| `hierophanyAdmitsMindStormIllusionImmuneWarlord` | 2.100 | 3.000 | A1, A2 (3.000) |

- **No existing fixture changed value.** `illusionImmunityGatesMindStorm`, `illusionImmunityGatesVertigo` and `cityWallsAfterWarpDefenseCoM2` now run on the native path and fail under A3 or A4. I updated the two Illusion fixtures' notes (commit `1d04414`).
- **New structural block in `derivation_stages.js`**, run on both builds:
  - the five marks qualify together;
  - the requests come out in chain order and all five are admitted;
  - a repeated Vertigo or Mind Storm is refused by A6, and a fourth Warp by A8;
  - the flags are written to the combat layer only and merged into the aggregate;
  - a repeated Warp outcome halts;
  - Mind Storm on an innately Magic-Immune unit goes flat with exactly one unresolved cell, and forcing the native path on it halts;
  - Vertigo and Warp Resist on that same unit run natively and are refused by `$5C9D2D`.
- I confirmed the block is live: removing A6 makes it fail.
- **Two existing checks now read the final recalculation pass.** The claims are unchanged. The native path now puts one recalculation per request into the trace, so these two checks were comparing entries from different passes:
  - `derive_unit_stats.js`: the Flame Blade after Warp order;
  - `derivation_stages.js`: the terminal clamp before Misfortune.

## Left unproven

- What each caller does with a nonzero `ValidUnitSpellTarget` result (D40 question 1). For Vertigo and Warp the guard gives the same answer either way.
- The Magic Immunity source test over-reaches. It checks the Sancta Basilica mark without the unit-type test, and it doesn't know about Illusion Immunity, so some Mind Storm cards go flat when they didn't need to. Script writers of `EncMagicImmunity` (hero wards, Power of Sorcery) are not counted as sources. If one were missed, the handler halts rather than answering wrongly.
- The Warlord Doom Mastery and Domain of the Enchanter blocks (no input exists for them).

## Changed files

- `Calculator/`: `cast_execution.js`, `stats_identity.js`, `stats_sequence.js`, `combat_abilities.js`, `stats.js`, `stats_manifests.js`, `stats_origins.js`, `presets_curses_and_undead.js`, `presets_warlord_effects.js`, `test_tree.js`.
- `tools/unit_checks/`: `derivation_stages.js`, `derive_unit_stats.js`.
- `Reference docs/`: `Engine verification evidence.md`, `F279.4.migration-plan.md`.
- `.reviews/C03.M/`: `STATUS.C03.M.md`, `C03.M.run2.flow.svg`.
- `TASKS.md` is unchanged, and the row is not deleted.

## Filings (not written to TASKS.md)

1. **Faithfulness, a note rather than a new row. Recommended.** `marionetteRegionBGrantDoesNotRefuseMindStormWarlord` expects 0.800 on the flat path, where the region-b Illusion Immunity arrives too late to block the curse. It runs flat today because of other cells. Once those qualify, the native admission reads the calculated record and refuses Mind Storm, which should give 2.000. That fixture should be re-expected by whichever row qualifies Marionette.

## To close C03.M

1. Keep C03.M open until the `Immunitycheck` decision is made in the sequence closing block, then qualify `markedAbilities:mindStorm` on Magic-Immune targets for whichever side is chosen (tail runs: refuse; tail skipped: admit, after F347's filing (a))? Recommendation: yes.
2. Attach filing 1 (re-expect the Marionette Mind Storm fixture when its cells qualify) to the row that qualifies Marionette? Recommendation: yes.
3. Accept the shared Magic Immunity source test's over-reach (Sancta Basilica checked by mark alone, Illusion Immunity not predicted), which sends some decidable Mind Storm cards flat? Recommendation: yes.
