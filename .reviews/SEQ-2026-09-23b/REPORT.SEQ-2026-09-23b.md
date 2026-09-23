# Sequence 2026-09-23b — TASKS rows 1–10

Requested: "now execute tasks 1-10". One background agent per row, sequentially. F368 ran Method B
(Claude Opus 5.5 medium + GPT-5.6 Sol medium); the rest ran Method C. Brief:
[SEQ-2026-09-23b-brief.md](../SEQ-2026-09-23b-brief.md). Flow page:
[SEQ-2026-09-23b-flow.html](SEQ-2026-09-23b-flow.html).

| Row | Outcome | Commit | Report |
|---|---|---|---|
| F368 `ValidUnitSpellTarget` single-spell arms | finished | `83d01df` | [REPORT.F368.md](../F368/REPORT.F368.md) |
| F369 re-check qualified admissions | finished | `8ac3bd0` | [REPORT.F369.md](../F369/REPORT.F369.md) |
| C04.M Chaos Channels, modern | **partial**, open (1 cell) | `9e2c3dd` | [REPORT.C04.M.remainder.md](../C04.M/REPORT.C04.M.remainder.md) |
| C01.M.b Invisibility, modern | finished | `5ec9fb6` | [REPORT.C01.M.b.remainder.md](../C01.M.b/REPORT.C01.M.b.remainder.md) |
| C01.M.c Magic Immunity, modern | finished | `2f6a938` | [REPORT.C01.M.c.remainder.md](../C01.M.c/REPORT.C01.M.c.remainder.md) |
| F348 Warlord Weakness on Magic Immunity | finished | `09778b1` | [REPORT.F348.remainder.md](../F348/REPORT.F348.remainder.md) |
| C03.M Mind Storm on Magic Immunity | finished | `ae50a6f` | [REPORT.C03.M.remainder.md](../C03.M/REPORT.C03.M.remainder.md) |
| F370 Stoning/Death guards | finished | `842c12f` | [REPORT.F370.md](../F370/REPORT.F370.md) |
| F371 Doom Mastery-absent ruling | **partial**, open | `b5bead5` | [REPORT.F371.md](../F371/REPORT.F371.md) |
| F337 retire marked Undead | finished | `fdd7768` | [REPORT.F337.md](../F337/REPORT.F337.md) |

Each report is saved in its own commit after the row's commit. Rows that had a report from the
previous partial run keep it; this run's report is the `.remainder.md` beside it. Eight rows were
deleted from `TASKS.md` in their own commits; C04.M and F371 stay open.

## Validation

Coordinator's `npm test` at `6854340` (after the last commit), exit 0: citations pass; provenance
547 formulas (462 verified, 85 unverified); quotations 524 exact / 24 reflowed / 46 prose / 0
missing; presets 1,405 fixtures, 5,588 comparisons; node unit checks 50,558 assertions, all passed.
`node tools/test_list_audit.js`: every test accounted for. `git diff --check` clean apart from
`PROPOSALS.md`. Paused UI suites 5–12 were not run, so F337's saved-state and share-link migration
and the changed tooltips (C04.M, F370) are unvalidated on the page.

## Process notes

- The Claude Code CLI was updated to 2.1.281 before the run, so Method B used `claude-opus-5-5`
  without a `--launcher` override. The launcher's default model is now `claude-opus-5-5`.
- `.reviews/` is gitignored; reports, status files and diagrams were force-added.
- Uncommitted in the working tree: the Immunitycheck entry in `PROPOSALS.md`, which you already
  merged into `CLAUDE.md` in `481d374`. No agent added a proposal.

## To close the sequence

**Open rows**

1. Close C04.M and F371 now and let new rows B and C below carry what remains? That is one cell:
   Warlord Apotheosis beside a Chaos Channels mark, plus the Warlord `OLSpell.CAS` `SChaosChannels`
   arm, which depends on how the script interpreter reads `IF (HASGLOBAL(W,GEDoomMastery) THEN {`.
   Recommendation: **yes**.

**Accept the finished work and its choices**

2. Keep the single-spell arms as a table (`MODERN_SINGLE_SPELL_ABILITY_ARMS`) applied on top of each
   handler's group admission, rather than now rewriting the whole modern `ValidUnitSpellTarget`
   pre-tail as one table-driven model shared by every handler (about 30 handler admissions, with
   exact refusal codes)? Recommendation: yes for now. The rewrite is a candidate once more arms are
   in, and you can file it separately if you want it (F369).
3. Treat Resist Elements' `u = 81` refusal as unreachable under the target-slot-1 convention
   (F369)? Recommendation: yes.
4. Keep base CoM2 flying as a template read (`unitsIniFlying`), not a new Flying control on CoM2
   (C04.M)? Recommendation: yes.
5. Retire the base CoM2 claim "the Chaos Channels write lands after Destiny's" now that the three
   `cc*ClearedByDestinyCoM2` fixtures show Destiny clearing it (C04.M)? Recommendation: yes.
6. Accept that the [62] and [69] admissions are checked structurally only, since a refused cast on
   a unit that already has the ability cannot move a number (C01.M.b, C01.M.c)? Recommendation: yes.
7. Accept how the flat path's Magic Immunity carrier term is now witnessed: C03.M added a marked
   Charm of Life to `magicImmunityCastGatesMindStormFlatCoM2`, only so the card stays on the flat
   path. It has to move again when G05 qualifies Charm of Life. The alternative is to retire the
   claim now and name it, since F279.5 deletes the flat path anyway. Recommendation: yes, keep it,
   but note it is a contrivance: it depends on an unrelated unqualified cell.
8. Accept the shared tail helper and that modern C02 Magic-Immune refusals now report "tail T9"
   rather than `$5C9D2D`, with no change in admission (F348)? Recommendation: yes.
9. Require every C02/C03 spell record to state `stoning` and `death`, halting when one is missing,
   and leave the Fire/Cold/Poison/Corporeal guards and tail T1–T4/T7 unmodelled, halting on a record
   that states them (F370)? Recommendation: yes.
10. Keep the Warlord Chaos Channels single-outcome qualification, which assumes the malformed
    `OLSpell.CAS` line does not reach its THEN writes? The flat path assumes the same, so no number
    changes (F371). Recommendation: yes, until row A answers it.
11. F337's saved-state migration: an old ticked marked Undead becomes innate Undead on a custom
    card and is dropped on a roster card; `mergeAbilitySourceHalves` now halts on any marked key no
    enchantment definition names. Recommendation: yes to all three.
12. Remove the dependency wording ("Needs C01.M.c" / "scheduled after C01.M.c") from C13.a, C13.b
    and C13.c now that C01.M.c is finished? Recommendation: yes.

**New rows to file** (not written to `TASKS.md`; you add them)

13. **A. Binary reconstruction (Method B):** how `Caster.exe`'s script interpreter handles an
    unbalanced bracket in an `IF` condition: `@Scripts@Run` (`$0058A400`) IF path,
    `@Scripts@EvaluateBoolean` (`$0058347C`), `getnumexpression`/`getnumexpression2`, the bracket
    handling in `@Scripts@EvaluateExpression` (`$00583B94`), and `skipblock`/`skipblock2`. Question:
    with the global 0, does `IF (HASGLOBAL(W,GEDoomMastery) THEN {` run THEN, run ELSE, or abandon
    the statement? Needs splitting to fit 1,200 instructions (F371). Recommendation: **yes**.
14. **B. Faithfulness:** model Warlord `OLSpell.CAS` `SChaosChannels` on the branch row A
    establishes, then remove the Warlord branch of `modernC04Refusals`. It takes over the rest of
    C04.M and F371. Needs A. Recommendation: **yes**.
15. **C. Faithfulness:** the modern Mislead/Liability [230] admission (F272.6 loop) runs none of the
    tail tests or `CombatSpellEffect` immunity guards, so it is admitted on Death-, Illusion- and
    Magic-Immune targets. Give it a spell record and call `modernUnitCurseImmunityRefusal` (F370).
    Recommendation: **yes**.
