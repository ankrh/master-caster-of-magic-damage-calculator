# F329 — CoM 1 Blood Lust named cast and mutation path

Method B. Category: binary reconstruction. Completed 2026-09-22.

## Outcome

F329 is complete. CoM 1 `SPELLDAT.LBX` zero-based record/index 179 (`0xB3`) is
Blood Lust: class 1, Chaos realm 4 and effect mask `0x00000004`. Its ordinary
interactive player route admits an occupied raw-controller-zero battle unit only
when low bit `0x0004` is absent from the persistent/item/battle carrier union.
Already-Undead state is not a separate rejection on that route.

The generic class-1 resolver stores the high word first and then ORs Blood Lust into
battle-record word `+0x3A`. The following all-slot recalculation runs the constructor
before battlefield effects. Constructor Specials receives `P | I`, while battlefield
effects supplies `(P ^ B) & B = B & ~P`; admission and the preceding write therefore
carry the fresh Blood Lust bit through the second call.

The consumer sets Death race, persistently adds `UM_UNDEAD`, and applies the immediate
Fantastic plus Death/Cold/Illusion immunity package while clearing Create Outpost. No
supplied instruction clears the Blood Lust backing bit; the nearby clear targets Create
Outpost.

- [Merged evidence](../../Reference%20docs/DOS%20reconstructed/F329.evidence.md)
- [Flow visualization](../../Reference%20docs/DOS%20reconstructed/F329.flow.svg)
- [Source projection](../../Reference%20docs/DOS%20reconstructed/combat.c)
- [Existing consumer](../../Reference%20docs/DOS%20reconstructed/unitcalc.c)

The C1 Blood Lust census cell now points to F329. The completed F329 priority row and
body were removed from `TASKS.md`; C06.D remains open for calculator integration.

## Method-B record

The reproducible packet contains 28 code extents and 933 + 575 + 244 = **1,752
instructions**, below Method B's 1,800 extended ceiling. Both authors received the same
initial packet and identical evidence continuations.

GPT-5.6 Sol medium and Claude Opus 5 medium derived independently, then reviewed one
another in their original sessions. Fresh revision sessions received only the author's
own derivation, the other review and the raw evidence. Both revisions agree on the record,
ordinary player admission, battle-layer write, recalculation carrier and persistent
mutation package. Claude's fresh revision succeeded after three logged provider-overload
failures; the prompt and evidence were unchanged between attempts.

| Stage | GPT session | Claude session |
|---|---|---|
| Initial, continuations and reciprocal review | `01a0c673-a801-7a10-840f-9b1d2d7bd7c9` | `df4e90bc-fbea-4469-99a6-77613ec10d90` |
| Fresh revision | `01a0c697-1cb2-7b02-be95-1ce46c5ca435` | `5165c686-75aa-4aed-b2e9-65cacc01a353` |

Artifacts follow the writer rule: immutable derivations are under `.derivations/`,
reciprocal reviews are `.reviews/F329.review-of-{GPT,Claude}.md`, and only this
coordinator-authored merge appears in the reference corpus.

## Verification

- All three packet extractors reproduced the frozen hashes and 933 + 575 + 244
  instruction totals.
- `verify_dos_derivation.py` checked all 24 nontrivial assigned CoM 1 extents with no
  unaccounted semantic branch, call or named-field write. Citation completeness remains
  a mechanical check, so the merge also reconciled both revised derivations directly.
- `node tools/test_list_audit.js` passed.
- The SVG parsed as XML, required evidence/source targets exist, the F329 task text is
  absent and `git diff --check` passed.
- This item changes reference/docs and task bookkeeping only. No calculator runtime,
  fixture or test changed, so `npm test` was not selected by `TESTS.md`. UI suites 5–12
  remained paused and were not run.

## Remaining limits

Automatic/AI selection, opaque callee bodies, generic overland mutation, dispels,
post-combat teardown and later recalculation scheduling remain outside F329. C06.D owns
calculator integration of this bounded player-cast-to-mutation path.

The shared memory path declared by the project contract remains absent; no memory
instruction was assumed.

## To close F329

No user decision is required.
