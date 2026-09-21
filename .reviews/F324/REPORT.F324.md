# F324 — DOS Vertigo named cast, admission and continuation

Method B. Category: binary reconstruction. Completed 2026-09-21.

## Change

- Bound shipped SPELLDAT record 53 (`Vertigo`, class 13, Sorcery realm 1, effect mask `0x00000001`) through F322's live loader, the interactive player target screen and A32's reviewed class-13 resolver/store in MoM 1.31, CP 1.60 and CoM 1.
- Closed player admission: target type 10 takes the enemy controller path; an existing Vertigo bit or calculated Illusions Immunity clears live validity. Refusal crosses opaque calls and is decided by a second live-DI test, which returns to the target loop if still zero.
- Kept automatic/AI selection separate and opaque. Magic Immunity is not a target-screen refusal: it adds 30 in the later resistance calculation, after target selection.
- Reconstructed the successful-store continuation. All builds make three common opaque calls. MoM/CP then preserve byte `+0x07` around `BU_Construct` and `BU_Apply_Battlefield_Effects`; CoM exits locally without those calls.
- Added the named source projection to `combat.c`, merged evidence to `F324.evidence.md`, updated the DOS index/reconciliation, and removed the completed F324 priority row and body from `TASKS.md`.

[F324 flow](../../Reference%20docs/DOS%20reconstructed/F324.flow.svg) visualizes record loading, player admission/refusal, resistance/store and the version-specific continuation.

## Method-B record

- GPT-5.6 Sol medium and Claude Opus 5 medium independently derived the same 931-instruction packet.
- Both requested the DI/controller boundary. The same 245-instruction addendum was supplied to each, keeping the combined evidence at 1,176 instructions, below the 1,200 limit.
- Each reviewed the other's corrected derivation. Fresh revision sessions received only the author's own derivation, the other review, and the shared binary evidence.
- The merge accepts F322/A32 facts only as marked reviewed boundaries, keeps opaque calls opaque, and incorporates the reviews' signed-condition, sibling-flow, record-offset, annotation and inventory corrections.
- Initial/continuation sessions: GPT `01a0c44c-53a3-73f1-93f3-09439bf5efdb`; Claude `519bfe7c-ac04-42c6-b79d-50404ac22c6f`. Fresh revisions: GPT `01a0c45c-8a99-7f11-beee-fb558d2dd78c`; Claude `0c4d49bd-3b9f-4633-8b77-eb1d2816ea9b`.

## Calculator comparison and proposed follow-up

`continueDosCombatCast` always invokes the DOS constructor and battlefield passes, and adds CoM aggregation. The named CoM Vertigo continuation has none of those local calls. On MoM/CP the named constructor/battlefield pair exists, but the calculator does not represent the surrounding opaque calls or byte-`+0x07` preservation; movement is outside calculator scope.

The calculator also records Magic Immunity as an admission refusal. The binary player screen admits that target and Magic Immunity instead guarantees resistance failure later. The final effect absence agrees, but the execution stage and reason do not.

Proposed **faithfulness** task: make DOS Vertigo's cast handler distinguish target-screen admission from Magic-Immunity resistance failure and follow the evidenced version-specific continuation—MoM/CP constructor plus battlefield, CoM no local rebuild—while first determining whether the three common opaque calls affect any modeled state. Do not add the task until approved.

## Verification

- `tools/verify_dos_derivation.py` passed against each frozen executable and `F324.evidence.md,combat.c`: 8 / 8 / 9 assigned extents, no ledger gaps or parent mismatches, and zero unaccounted semantic conditional jumps, calls or named-field writes.
- `python -m unittest tools.test_dos_derivation_tools`: 7 tests passed.
- `npm run citations`: CAS citation audit, provenance audit and 41 provenance-tool assertions passed.
- The standalone SVG parsed as XML; its evidence/report links exist.
- `git diff --check`: passed.
- No calculator/runtime file changed, so `npm test` was not required. UI suites 5–12 remain paused and were not run.

## To close F324

1. Deferred to the sequence close: approve the proposed faithfulness task above? **Recommend yes.**
