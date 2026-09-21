# F325 — DOS Mind Storm named cast, admission and continuation

Method B. Category: binary reconstruction. Completed 2026-09-21.

## Change

- Bound shipped SPELLDAT record 67 (`Mind Storm`, class 14, Sorcery realm 1, effect mask
  `0x00000008`) through F322's live loader, interactive player target screen and reviewed
  class-14 resolver/store in MoM 1.31, CP 1.60 and CoM 1.
- Closed player admission. Controller nonzero reaches target type 10; controller zero remains
  refused through P1.3's class-1/15 continuation. An existing Mind Storm bit or target-screen
  Illusions Immunity clears live validity, which is retested after opaque calls.
- Kept automatic/AI selection separate and opaque. Magic Immunity and a second Illusions
  Immunity check are resolver-local guards; no resistance roll or tested resistance result is
  established for this class-14 store.
- Reconstructed successful continuation. Old builds preserve byte `+0x07` around local
  constructor/battlefield calls. CoM skips that local tail, but its common exit reaches
  `Calc_Battlefield_Bonuses` and the existing all-slot constructor/battlefield loop.
- Added [merged evidence](../../Reference%20docs/DOS%20reconstructed/F325.evidence.md), the named
  `combat.c` projection, DOS index/reconciliation updates, and removed the completed F325 priority
  row and body from `TASKS.md`.

[F325 flow](../../Reference%20docs/DOS%20reconstructed/F325.flow.svg) visualizes the record binding,
two admission layers, effect store and version-specific continuation.

## Method-B record

- GPT-5.6 Sol medium and Claude Opus 5 medium independently derived the same 1,005-instruction
  packet. The shared 40-instruction table correction kept combined evidence at 1,045 instructions,
  below the 1,200 limit.
- Each reviewed the other's corrected derivation. Fresh revision sessions received only the
  author's own derivation, the other review and shared binary/reviewed-boundary evidence.
- The merge keeps opaque calls opaque, incorporates both reviews, and closes the revisions'
  controller-zero packet boundary from the independently reviewed P1.3 continuation.
- Initial/continuation sessions: GPT `01a0c46c-fbc5-7742-b70a-318506fd7de9`; Claude
  `4d029b07-ee16-496f-815a-2554d1123fb8`. Fresh revisions: GPT
  `01a0c47e-e53c-7962-bd95-04bcc08575c4`; Claude
  `afe5d178-7149-4bd2-9aaf-21b6187d0067`.

## Calculator comparison and proposed follow-up

`continueDosCombatCast` has the same relevant high-level recalculation order: local
constructor/battlefield for old builds, and CoM aggregation before its modeled-unit
constructor/battlefield projection of the engine's broader all-slot rebuild. It does not model
the surrounding opaque calls or old-build byte-`+0x07` preservation, which is outside calculator
movement scope.

The calculator collapses target-screen Illusions refusal and resolver-local Magic/Illusions
guards into one admission helper, and does not represent existing-effect recast refusal as its own
target-screen stage. Fresh-state numeric output agrees, but the execution ledger's stage and reason
do not. No calculator executable file changed.

Proposed **faithfulness** task: preserve Mind Storm's two-stage admission ledger—target-screen
existing-effect/Illusions refusal followed by resolver-local Magic/Illusions guards—while retaining
the evidenced per-version continuation, and first determine whether the opaque calls affect any
modeled state. Do not add the task until approved.

## Verification

- The raw extractor totals and per-build evidence verification were rerun.
- DOS derivation-tool unit tests, citation/provenance audits, SVG XML parsing and
  `git diff --check` passed.
- No calculator/runtime file changed, so `npm test` was not required. UI suites 5–12 remain paused
  and were not run.

## To close F325

1. Deferred to the sequence close: approve the proposed faithfulness task above? **Recommend yes.**
