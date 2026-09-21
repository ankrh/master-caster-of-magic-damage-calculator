# F323 — DOS Black Sleep named cast and immediate continuation

Method B. Category: binary reconstruction. Completed 2026-09-21.

## Change

- Bound shipped SPELLDAT record `0xA5` (`Black Sleep`, class `0x0D`, Death realm `4`, mask `0x40`) through F322's live loader/player dispatch and A32's reviewed class-13 writer in all three DOS builds.
- Reconstructed player admission: the ordinary already-set and Death Immunity filters apply in every build; CoM's `SI == 0xA2` realm bypass is Weakness-only and does not apply to Black Sleep.
- Reconstructed the immediate successful-store writes: word `+0x54 = 4`, byte `+0x07 = 0`, then three common opaque calls.
- Reconstructed the local version split. 1.31/CP inspect the post-opaque movement byte, call `BU_Construct` and `BU_Apply_Battlefield_Effects`, then write either a fresh opaque movement result or the saved post-opaque byte. CoM has no local snapshot/constructor/battlefield tail.
- Kept the conclusion narrow: CoM is not locally equivalent to the old-build tail, while later/full-pass equivalence remains undetermined.
- Added the source projection to `combat.c`, merged evidence to `F323.evidence.md`, a flow diagram, and updated `F250.3.reconciliation.md`. Removed the completed F323 row from `TASKS.md`; C02.D.c remains open.

[F323 flow](../../Reference%20docs/DOS%20reconstructed/F323.flow.svg) shows the direct writes, common calls and version-specific local tails.

## Method-B record

- GPT-5.6 Sol medium and Claude Opus 5 medium independently derived the same 1,061-instruction packet plus the shared extension.
- Each reviewed the other's derivation. The review round incorporated the updated target-type store evidence and required narrower skip/reject and recalculation language.
- Fresh revisions received only their own derivation, the other agent's review, and the shared binary evidence. Both converged on the direct writes, post-opaque movement choice, reviewed constructor/battlefield calls, and CoM local omission.
- Exact artifacts are committed under `.derivations/F323.*`, `.reviews/F323.review-of-*`, and `.reviews/F323/`; the shared target-store addendum is retained with F322.

## Verification

- `tools/verify_dos_derivation.py` passed against the frozen MoM 1.31, CP 1.60 and CoM 1 executables. With the reused F322 dependency ledgers present it checked 22 / 22 / 24 assigned extents, all contiguous, with zero parent mismatches and zero unaccounted semantic conditional jumps, calls or named-field writes.
- `python -m unittest tools.test_dos_derivation_tools`: 7 tests passed.
- `git diff --check`: passed.
- No calculator/runtime file changed, so calculator and paused UI suites were not run.

## To close F323

Nothing requires a user decision.
