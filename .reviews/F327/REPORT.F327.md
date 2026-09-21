# F327 — CoM 1 Spell Lock named cast binding

Method B. Category: binary reconstruction. Completed 2026-09-21.

## Outcome

F327 is complete. CoM 1 `SPELLDAT.LBX` record 54 / live index `0x36` is Spell Lock: class 1,
Sorcery realm 1 and effect mask `0x00004000`. Its named interactive player route selects target
type `0x14`, admits an occupied controller-zero battle unit only when the flag is absent from the
permanent/item/battle carrier union, and writes the battle carrier's low word at `0x826B6`.

The successful route makes the five evidenced opaque calls, then reaches the reviewed CoM
battlefield aggregation and all-slot constructor-before-battlefield-effects loop. Opaque call
effects, automatic/AI selection and full single-unit/full-loop equivalence remain unclaimed.

- [Merged evidence](../../Reference%20docs/DOS%20reconstructed/F327.evidence.md)
- [Flow visualization](../../Reference%20docs/DOS%20reconstructed/F327.flow.svg)
- [Source projection](../../Reference%20docs/DOS%20reconstructed/combat.c)

The C1 Spell Lock census cell now points to F327. The completed F327 priority row and body were
removed from `TASKS.md`; C10.c.D remains open for calculator integration.

## Method-B record

The initial reproducible packet contains 30 disjoint address-backed extents and 1,196
instructions. One author requested selector setup and the resolver table-alignment gap. The
coordinator extracted 141 additional instructions and supplied the same continuation to both
authors, producing a 1,337-instruction total below the 1,800 extended ceiling. The packet records
the shipped binary/data paths, hashes, extraction commands, raw record, disassembly and every
range hash.

GPT-5.6 Sol medium and Claude Opus 5 medium derived independently. They then reviewed one another
in the original sessions. Fresh revision sessions received only the author's own derivation, the
other author's review and the raw packet/continuation. Both revisions agree on the record,
selector predicate, battle-layer write and continuation. The merge retains their shared caveats
about register and memory preservation across opaque calls.

| Stage | GPT session | Claude session |
|---|---|---|
| Initial, continuation and reciprocal review | `01a0c5d0-0eea-7523-8c75-56a3d34eaded` | `a1ccaf02-cbd3-423b-b61e-f4a37662c789` |
| Fresh revision | `01a0c5e6-a3bc-7f02-b82f-2b994da0995b` | `fe42863b-80ba-4795-b372-2a9cfa9468b6` |

Artifacts follow the writer rule: immutable derivations are under `.derivations/`, reciprocal
reviews are `.reviews/F327.review-of-{GPT,Claude}.md`, and only this coordinator-authored merge
appears in the reference corpus.

## Verification

- Both packet extractors reproduced the frozen hashes and 1,196 + 141 instruction totals.
- `verify_dos_derivation.py` checked all 33 CoM 1 extents with no unaccounted semantic branch,
  call or named-field write. Its documented limitation applies: citation completeness is not a
  semantic proof, so the merge also reconciled both revised readings directly.
- `node tools/test_list_audit.js` passed.
- The SVG parsed as XML, report/evidence links were checked, and `git diff --check` passed.
- This task changes reference/docs and task bookkeeping only. No calculator executable, runtime
  data, fixture or test changed, so `npm test` was not selected by `TESTS.md`. UI suites 5–12
  remained paused and were not run.

## Remaining limits

The automatic/AI selector, opaque call bodies, the unsupplied helper route
`0xAAF27..0xAB03A`, dispel/clear routes and complete all-slot machine-state effects remain outside
F327. C10.c.D owns mechanism integration and the bounded continuation-equivalence decision.

The shared memory path declared by the project contract remains absent; no memory instruction was
assumed.

## To close F327

No user decision is required.
