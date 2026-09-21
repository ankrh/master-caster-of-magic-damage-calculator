# F328 — CoM 1 Mystic Surge named cast binding

Method B. Category: binary reconstruction. Completed 2026-09-22.

## Outcome

F328 is complete. CoM 1 `SPELLDAT.LBX` zero-based record/index 94 (`0x5E`) is Mystic
Surge: class 1, Sorcery realm 2 and effect mask `0x00200000`. Its named interactive
player route uses target type `0x14`; on the ordinary selected-cell route it admits an
occupied raw-controller-zero battle unit only when high bit `0x0020` is absent from the
persistent/item/battle carrier union.

The class-1 resolver's `DI == 0x5E` arm first invokes a random-grant helper that writes
one of battle-record `+0x3A`, byte `+0x23`, or `+0x3C` per iteration. Opaque RNG range,
distribution and termination remain unclaimed. The generic writer then re-reads the
helper-modified carrier, stores `+0x3C | 0x0020` at `0x826B1`, and writes the low word
at `0x826B6`. The common exit reaches reviewed battlefield aggregation and the all-slot
constructor-before-battlefield-effects loop.

- [Merged evidence](../../Reference%20docs/DOS%20reconstructed/F328.evidence.md)
- [Flow visualization](../../Reference%20docs/DOS%20reconstructed/F328.flow.svg)
- [Source projection](../../Reference%20docs/DOS%20reconstructed/combat.c)

The C1 Mystic Surge census cell now points to F328. The completed F328 priority row and
body were removed from `TASKS.md`; C10.d.D remains open for calculator integration.

## Method-B record

The reproducible initial packet contains 25 code extents and 919 instructions. Both
authors requested the same three selector gaps; the coordinator supplied an identical
261-instruction continuation, producing 1,180 total instructions below the 1,800 extended
ceiling.

GPT-5.6 Sol medium and Claude Opus 5 medium derived independently, then reviewed one
another in the original sessions. Fresh revision sessions received only the author's own
derivation, the other review and the raw packet/continuation. Both revisions agree on the
record, raw target predicate, Mystic helper, exact battle-layer write order and continuation.

| Stage | GPT session | Claude session |
|---|---|---|
| Initial, continuation and reciprocal review | `01a0c621-aaa6-7670-aedf-3a86747b8f3c` | `a562d37f-8fb1-4caf-bee4-cff47c98928a` |
| Fresh revision | `01a0c63b-e39f-7ca2-8623-293faeddea9e` | `22e0f678-8769-4bae-8cde-d906aed41057` |

Artifacts follow the writer rule: immutable derivations are under `.derivations/`,
reciprocal reviews are `.reviews/F328.review-of-{GPT,Claude}.md`, and only this
coordinator-authored merge appears in the reference corpus.

## Verification

- Both packet extractors reproduced the frozen hashes and 919 + 261 instruction totals.
- `verify_dos_derivation.py` checked all assigned CoM 1 extents with no unaccounted
  semantic branch, call or named-field write. Citation completeness remains a mechanical
  check, so the merge also reconciled both revised derivations directly.
- `node tools/test_list_audit.js` passed.
- The SVG parsed as XML, report/evidence targets exist, the F328 task text is absent and
  `git diff --check` passed.
- This item changes reference/docs and task bookkeeping only. No calculator runtime,
  fixture or test changed, so `npm test` was not selected by `TESTS.md`. UI suites 5–12
  remained paused and were not run.

## Remaining limits

Automatic/AI selection, opaque callee bodies, generic overland mutation, post-combat
cleanup, and complete all-slot machine-state effects remain outside F328. C10.d.D owns
calculator integration and the bounded continuation-equivalence decision.

The shared memory path declared by the project contract remains absent; no memory
instruction was assumed.

## To close F328

No user decision is required.
