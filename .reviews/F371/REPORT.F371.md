# F371 report: applying the Doom Mastery-absent ruling

**F371 is partly done, and its row stays open in `TASKS.md`.** Commit `b5bead5` is on `main` and not pushed.

- **Now running on the cast path:** Warlord Mystic Surge marked beside a Chaos Channels outcome.
- **Settled by the ruling, with nothing to change in code:** the Warlord `UnitCalcPre.CAS` and `CreateUnit.CAS` Doom Mastery blocks.
- **Still open:** the Warlord `OLSpell.CAS` `SChaosChannels` arm. The ruling does not settle it (claim 4), so Warlord Apotheosis beside a Chaos Channels mark stays on the flat path. The C04.M cell is therefore **not** settled.

Other details:
- Method C, category faithfulness.
- I did not touch `PROPOSALS.md`; your uncommitted edit is still there. I added no proposals.
- Flow diagram: `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\F371\F371.flow.svg`. It highlights the flat path that F279.5 will remove.
- The harness refuses subagent report files, so this answer is the report. Please save it as `.reviews/F371/REPORT.F371.md`.

## Claims, each checked against its source

1. **The ruling** (`CLAUDE.md`, "Damage calculator purpose and non-goals"): "Doom Mastery is assumed absent: an engine or script test of whether a wizard has Doom Mastery is taken as false." `Scripts.TXT` says `HASGLOBAL(W,G)` "Returns 1 if wizard W has global enchantment G in effect". It also says "Operator priority doesn't exist. Processing is from the left to right", and that `%AND` has "Output will be 1 if both inputs are 1".

2. **Mystic Surge's Doom Mastery completion** (`Warlord 1.5.12.9/SpellMysticSurge.CAS` :88-96).
   - The condition is `IF (HASGLOBAL( (GETSTAT(TU,SOwner,0)) ,GEDoomMastery)>0) %AND ( (…EncCCArmor…) %OR (…EncCCFlight…) %OR (…EncCCBreath…) )`.
   - Its brackets are balanced, and the only top-level operator is `%AND`, whose left operand is `(0>0)=0`.
   - So the condition is 0 whichever way the right-hand side is grouped, and whatever generic `EncCC*` flags are set.
   - This is decided without the OLSpell arm.
   - The pair had only been kept flat for this reason (`.reviews/C10.d.M/REPORT.C10.d.M.md` claim 6), so it now runs on the cast path.

3. **`UnitCalcPre.CAS` and `CreateUnit.CAS`.**
   - **`UnitCalcPre.CAS`:709.** The guard is `IF (HASGLOBAL(W,GEDoomMastery)=0) THEN { GOTO "NODOOMASTERY"; }`. Its brackets are balanced, so the hero "all 3 CC" block is always skipped.
   - **`UnitCalcPre.CAS`:1195.** The guard is `IF (HASGLOBAL(OPPONENT,GEDoomMastery)=0) THEN { GOTO "NOCHAOSEMBRACE"; }`, so the block that gives all three Warp effects is always skipped. That block's own condition (:1196-1199) also has unbalanced brackets, but the jump means it is never evaluated.
   - **`CreateUnit.CAS`:667-675.** It reads `(CB>-1) %AND (DM)`, else `(CB>-1) %OR (DM)`. With Doom Mastery 0 it reduces to "`APPLYCHAOSCHANNEL(U)` if the city has Chaos' Blessing". That test is outside the ruling, and the calculator has no Chaos' Blessing input. `OLSpell.CAS`:429 and `COSpell.CAS`:456 have the same shape but apply to newly created or summoned units, not to anything on the card.
   - The calculator had no steps and no flat cells for any of these blocks, so no code changed. Stale comments and docs were updated.

4. **The OLSpell `SChaosChannels` arm** (`OLSpell.CAS`:800-813), whose condition line is `IF (HASGLOBAL(W,GEDoomMastery) THEN {`.
   - Under the ruling the global is 0, but that still leaves the branch unknown.
   - The interpreter could auto-close the bracket and take ELSE, which copies the overland CC flags into the generic layer. That copy survives Apotheosis's overland clear.
   - It could parse the line some other way and reach THEN, which sets all three generic flags.
   - Or it could abandon the statement, and then the outcome is cleared.
   - These give three different results for Apotheosis beside a Chaos Channels mark.
   - I found no reconstruction of the interpreter:
     - `Scripts.TXT` does not cover malformed expressions.
     - `Caster.exe`'s TD32 symbols list the relevant routines: `@Scripts@Run` at `$0058A400` (length `$68F0`), `@Scripts@EvaluateExpression` at `$00583B94` (length `$554C`), `@Scripts@EvaluateBoolean` at `$0058347C`, `@Scripts@getnumexpression` / `getnumexpression2` at `$00583360` / `$005839C4`, `@Scripts@skipblock` / `skipblock2` at `$005834D0` / `$00583534`, and `@Scripts@RaiseErrorMessage` at `$00582580`.
   - This is a Method B gap (filing 1). So the Warlord branch of `modernC04Refusals` stays. Its reason now names the interpreter question instead of F371.

5. **A consequence of claim 4 for C04.M.** The claim in C04.M item 6 that the arm is "inert over the qualified domain" holds only if the line does not reach the THEN writes. If it does, every Warlord Chaos Channels cast would get all three outcomes. The flat path assumes the same single outcome, so no number differs between the paths. I did not change the existing Warlord Chaos Channels qualification. I stated the assumption in the code comment and in D39, and question 3 below asks about it.

## What changed

- **`Calculator/cast_execution.js`**
  - Deleted `modernC10dRefusals` and its call.
  - `mysticSurge.scriptTail` no longer halts when a generic `EncCC*` flag is set. It emits no Doom Mastery step, and the reason is cited in the code.
  - `modernC04Refusals`: new comment, and a new reason naming `@Scripts@Run` and the unbalanced line.
  - Updated the Chaos Channels program comment to state the THEN-branch assumption.
  - Updated the domain and coverage comments.
- **Comments only:** `Calculator/stats_identity.js` (the Mystic Surge tail); `Calculator/stats_manifests.js` (both Chaos Channels position comments; E02.a's "still awaiting the user" is superseded by the ruling).
- **`Calculator/presets_protections_and_weapons.js`**
  - New fixture `mysticSurgeBesideChaosChannelsDefenseWarlord`, registered in `Calculator/test_tree.js`. Defense 0+3+2 = 5 against 5 certain hits gives **3.500, sd 1.025**.
  - Updated the comment on the Chaos Channels fire-breather origins.
- **`tools/unit_checks/derivation_stages.js`**
  - The Mystic Surge block now checks that a set generic `EncCCArmor` does not get the other two flags added, and that Mystic Surge beside `ccDefense` selects `cast`.
  - The Warlord Apotheosis check now matches the interpreter-question reason.
- **`tools/unit_checks/step_traces.js`:** comment updated.
- **`Reference docs/`**
  - `Engine verification evidence.md`: a ruling paragraph in D39, and the OLSpell bullet rewritten.
  - `E02.b.mystic-surge-starting-input.md`, `F279.4.migration-plan.md` (C04.M row) and `Stat derivation control census.md` (the `mysticSurge` row) updated.
- **`.reviews/F371/`:** `STATUS.F371.md` and `F371.flow.svg`, force-added.
- `TASKS.md` is unchanged. F371 and C04.M both stay open.

## What was measured

- **New fixture.** Measured at 3.5 / 1.025 on the cast path, and matched by hand: 5 − 5×0.3, and √(5×0.3×0.7). Mystic Surge alone gives 4.4 (the existing fixture). Chaos Channels Defense alone would give 4.1 by the same arithmetic; I calculated that and did not run it.
- **Not measured:**
  - I ran no mutation that makes the Doom Mastery tail write the flags. The check that a set `EncCCArmor` gets nothing added is the one that would catch it; I did not run that mutation.
  - The preset harness does not check a fixture's execution mode. The unit check carries the "cast" claim, on a High Men template rather than the fixture's Barbarian card.

## Left unproven

- How the interpreter handles `IF (HASGLOBAL(W,GEDoomMastery) THEN {`, and so the whole OLSpell arm. Both the Apotheosis cell and the Warlord Chaos Channels single-outcome assumption depend on it.
- Chaos' Blessing, which the ruling does not cover.

## Verification

- **`npm test`: exit 0.**
  - Citations PASS, with 0 deprecated line citations.
  - Provenance: 548 formulas, 462 verified, 86 UNVERIFIED. Tooling checks: 41 assertions.
  - Quotations: 524 exact, 24 reflowed, 46 prose, 0 missing.
  - Presets: 1405 of 1405.
  - Node unit checks: 50,653, no failures.
- **`node tools/test_list_audit.js`:** "Every test is accounted for in both directions."
- **`git diff --check`** (excluding your `PROPOSALS.md`): clean. The SVG parses.
- **Line-ending fix.** My Python edits briefly wrote CRLF line endings. I stopped the first test run before it reported any result, converted the files back to LF (the repo is `eol=lf`), and ran the suite again; the results above are from that second run.

## Filings (not written to TASKS.md)

1. **Binary reconstruction (Method B): how the script interpreter handles unbalanced brackets in an `IF` condition.**
   - Scope: `Caster.exe` `@Scripts@Run` (`$0058A400`), its IF-statement path; `@Scripts@EvaluateBoolean` (`$0058347C`); `@Scripts@getnumexpression` / `getnumexpression2`; the part of `@Scripts@EvaluateExpression` (`$00583B94`) that handles brackets; and `skipblock` / `skipblock2`.
   - Question: for `IF (HASGLOBAL(W,GEDoomMastery) THEN {` with the global 0, does it run THEN, run ELSE, or abandon the statement (error or skip)?
   - Split it to fit the 1200-instruction budget: `@Scripts@Run` alone is about 27 KB of code.
   - Recommendation: file it, placed before a faithfulness row that models the OLSpell arm.
2. **Faithfulness, depends on filing 1: model Warlord `OLSpell.CAS` `SChaosChannels`.** It would take the branch the reconstruction establishes, then remove the Warlord branch of `modernC04Refusals`. That settles C04.M's last cell and confirms or corrects the Warlord Chaos Channels single-outcome assumption. Recommendation: file it. It takes over the remainder of F371 and C04.M.

## To close F371

1. Close F371 now, with its remaining OLSpell arm cell moved to filings 1 and 2? Recommendation: **yes**. Everything the ruling decides has been applied, and what remains is the interpreter question, which is Method B work.
2. File filing 1 (the Method B interpreter reconstruction) and filing 2 (the faithfulness row for the OLSpell arm)? Recommendation: **yes** to both, with filing 1 first.
3. Keep the existing Warlord Chaos Channels single-mark cast qualification, even though it assumes the malformed line does not reach the THEN writes (claim 5)? The flat path makes the same assumption, so no number changes. Recommendation: **yes**, until filing 1 answers it.
4. Keep C04.M open, now that its last cell is known to depend on filing 1 and not on the ruling? The alternative is to close it and let filing 2 carry the cell. Recommendation: **close C04.M and let filing 2 carry the Apotheosis cell**. It is a one-cell move with the same dependency.
