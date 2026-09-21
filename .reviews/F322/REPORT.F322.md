# F322 — DOS Weakness named cast binding

Method B. Category: binary reconstruction. Completed 2026-09-21.

## Change

- Bound shipped SPELLDAT record `0xA2` (`Weakness`, class `0x0D`, Death realm `4`, mask `0x20`) through the live loader, player class dispatch and A32's reviewed class-13 writer in all three DOS builds.
- Reconstructed the supplied player admission fragment, already-set refusal and version split: 1.31/CP apply Death Immunity, while CoM's explicit `SI == 0xA2` branch bypasses the supplied realm blocks.
- Reconstructed the successful-store continuation. All builds execute three opaque calls; 1.31/CP then preserve movement around `BU_Construct` and `BU_Apply_Battlefield_Effects`, while CoM exits without that local tail.
- Kept the automatic selector, resistance-failure edge, controller-zero branch and in-combat clear outside the claim. The supplied clear is `Load_Battle_Unit` initialization only.
- Added the source projection to `combat.c`, the merged evidence to `F322.evidence.md`, and updated `F250.3.reconciliation.md`. Removed the completed F322 row from `TASKS.md`; C02.D.b remains open.

[F322 flow](../../Reference%20docs/DOS%20reconstructed/F322.flow.svg) visualizes the named load, player admission, writer join and build-specific tail.

## Method-B record

- GPT-5.6 Sol medium and Claude Opus 5 medium independently derived the same address-backed packet.
- Each reviewed the other's derivation. Both identified the missing CP/CoM common target-type store, so `[0x85C52,0x85C70)` was extracted for both sides.
- Fresh revision sessions received only their own derivation, the other agent's review, and the updated binary evidence. Both independently resolved CoM's extra `push cx` as caller preservation rather than a fifth logical selector argument.
- The exact derivation/review artifacts are committed under `.derivations/F322.*` and `.reviews/F322.review-of-*`; packet generation and shared addendum are retained under `.reviews/F322/`.

## Verification

- `tools/verify_dos_derivation.py` passed against the frozen MoM 1.31, CP 1.60 and CoM 1 executables: 11 / 11 / 12 assigned extents, contiguous ledgers, zero parent mismatches, and zero unaccounted semantic conditional jumps, calls or named-field writes.
- `python -m unittest tools.test_dos_derivation_tools`: 7 tests passed.
- `git diff --check`: passed.
- No calculator/runtime file changed, so calculator and paused UI suites were not run.

## To close F322

Nothing requires a user decision.
