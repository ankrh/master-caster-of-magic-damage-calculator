# F326 — CoM 1 Focus Magic named cast binding

Method B. Category: binary reconstruction. Completed 2026-09-21.

## Change

- Bound SPELLDAT record 47 (`Focus Magic`, class 1, Sorcery realm 1, effect mask
  `0x00000800`) through the live class table to player target type `0x14`.
- Reconstructed selected-unit player admission: the grid lookup must succeed, the battle-unit
  controller byte must be zero, and `0x0800` must be absent from the union of permanent, item and
  battle enchantments. A collision clears the live validity flag and returns to target selection.
- Bound the class-1 resolver to the generic battle-enchantment writer. The exact Focus Magic store
  is the low-word write at `0x826B6`; it does not write the permanent `_UNITS` carrier or
  `Combat_Effects +0x22`.
- Reconstructed the immediate post-store calls and common exit through
  `Calc_Battlefield_Bonuses`, then the all-slot constructor/battlefield-effects loop.
- Added [merged evidence](../../Reference%20docs/DOS%20reconstructed/F326.evidence.md), the named
  `combat.c` projection, DOS index/reconciliation updates, and removed the completed F326 priority
  row and body from `TASKS.md`. C10.b.D remains open and no calculator executable changed.

[F326 flow](../../Reference%20docs/DOS%20reconstructed/F326.flow.svg) visualizes the record binding,
player admission, battle-layer write and recalculation continuation.

## Method-B record

- The reproducible packet contains 30 disjoint, address-backed extents totaling exactly 1,196
  instructions, below the 1,200-instruction ceiling. Its WIZARDS and SPELLDAT hashes are recorded
  in the merged evidence and packet.
- GPT-5.6 Sol medium and Claude Opus 5 medium derived independently, received the same evidence
  continuations, and reviewed one another in their original sessions. Claude's review caught an
  unsupported GPT inference that spell `0x2F` entered a different spell's `0x4D` special arm and
  caught the wrong target-table code base. GPT's reciprocal review repeated those mistakes.
- Fresh revision sessions received only the author's derivation, the other review and the raw
  packet. GPT accepted the byte-backed correction; Claude independently rechecked and rejected the
  unsupported review. Both revised derivations agree with the merge.
- Initial/continuation/review sessions: GPT `01a0c493-5d95-7700-9ee8-e6eb9ca80335`; Claude
  `cfeca2d2-273a-46e0-86eb-3fbe9637dccb`. Fresh revisions: GPT
  `01a0c4a4-00c5-7a51-a50b-9ebd1e3da52d`; Claude
  `f0d8d7bf-f483-4324-8b1d-00b8ecd15a6f`.

## Calculator comparison and proposed follow-up

The current calculator intentionally has no CoM 1 Focus Magic cast request: its marked
`focusMagicRequested` path is limited to CoM 2 and its registered Focus Magic cast step is modern
only. Consequently it does not yet expose this CoM 1 target admission, battle-only write or exact
continuation as an executable cast path. The existing `continueDosCombatCast` has the relevant
high-level CoM order—aggregation, constructor, battlefield effects—but models one unit rather than
the engine's all-slot rebuild and does not model the earlier opaque calls. Those differences must
not be silently declared equivalent.

Proposed follow-up: complete the already-approved C10.b.D task using F326's proven interface. It
should add the CoM 1 request/admission/write path, retain permanent Focus Magic as an independent
source, compare the calculator continuation with the all-slot engine sequence, and keep opaque
calls qualified until evidence establishes modeled effects. This is not a new `TASKS.md` row.

## Verification

- The packet extractor reproduced the binary hashes and the exact 1,196-instruction total.
- `verify_dos_derivation.py` passed all 30 supplied CoM 1 extents with zero unaccounted semantic
  branches, calls or named-field writes.
- DOS derivation-tool unit tests, SVG XML parsing, rendered visual inspection, the permanent
  suite-list audit and `git diff --check` passed.
- No calculator/runtime file changed, so `npm test` was not required. UI suites 5–12 remain paused
  and were not run.

## To close F326

1. No new approval is requested: the executable follow-up is already owned by approved C10.b.D.
