# C06.D — CoM 1 Blood Lust

Method C. Category: faithfulness. Completed 2026-09-22.

## Outcome

C06.D is complete. CoM 1 Blood Lust now executes as the literal named player cast reconstructed
by F329 instead of entering the temporary flat path as a preloaded ability. Its ordinary route
requires controller zero and no `0x0004` collision across the persistent, item and battle
enchantment carriers. An admitted request writes `0x0004` only to the battle layer, then follows
the evidenced aggregation, constructor and battlefield-effects order.

The battlefield delta reaches the existing Blood Lust consumer in the same invocation. That
consumer writes Death identity, persists `UM_UNDEAD`, and reaches the Undead package. Later
recalculation retains the mutation without replaying the cast. Publication reads Blood Lust from
the landed carrier after the request mark is cleared; combat normalization then supplies the
existing Undead state and Death/Cold/Illusion Immunity readers.

- [Flow visualization](C06.D.blood-lust-flow.svg)
- [F329 merged evidence](../../Reference%20docs/DOS%20reconstructed/F329.evidence.md)

The completed C06.D priority row was removed from `TASKS.md`. C06.M.b-d still own Warlord's
Frenzy alias, Revenant and Vampirism routes.

## Re-derived implementation claims

- `SPELLDAT.LBX` record 179 is class 1 Blood Lust with effect mask `0x00000004`; the
  implementation does not infer its name from the older Berserk alias.
- F329's player selector tests controller byte zero and the union of the persistent, item and
  battle carriers. Already-Undead state is not added as a refusal.
- F329's generic class-1 resolver writes the battle carrier. The persistent enchantment word is
  deliberately unchanged.
- The post-store path reaches CoM aggregation, constructor and battlefield effects. The fresh
  battle-only bit is consumed by the latter call's `B & ~P` argument.
- The consumer's local mutation reaches the immediate Undead block while its separate persistent
  write survives later recalculation. A repeated cast is refused by the occupied carrier and no
  request or mutation package is replayed.
- The MoM builds remain outside this handler because their same numeric bit is Berserk. Warlord
  remains outside because C06.M.b owns the distinct Frenzy UI alias and literal `EncBloodLust`.

## Method C review packet and verification

Method C launches no review agent. A reviewer would receive F329's named record, admission,
writer, continuation and mutation evidence; the `combat.c` source projection; the existing
`unitcalc.c` consumer; the executor diff; the preset result; and the structural trace checks.
Every claim above was re-derived from those sources rather than inherited from the earlier blocked
report.

The existing `bloodLustDoublesVsNormalCoM` preset now reaches `mode: cast`, providing the positive
public-number case. The `derivation_stages` family adds the admitted request, all four sourced
refusals, repeat refusal, battle-versus-persistent placement, visible call order, permanent
mutation, immediate identity package, late immunity readers and repeated-recalculation retention.
This adds no suite: suite count remains a cost and the structural claims fit the existing family.

- `npm test` passed: citation and quotation audits, 1,337 presets / 5,316 moment comparisons /
  26,740 category comparisons, and 48,722 Node unit checks.
- Provenance audit passed with 509 formulas (431 verified, 78 UNVERIFIED).
- `node tools/test_list_audit.js` passed.
- The SVG parsed as XML, report links resolved, the C06.D priority row is absent, and
  `git diff --check` passed.
- UI suites 5-12 remained paused and were not run.

## Unproven limits

F329 does not establish automatic/AI selection, opaque callee bodies, generic overland mutation,
dispels, post-combat teardown or later engine scheduling beyond the bounded continuation. This
implementation assigns none of them semantics. It qualifies only the ordinary CoM 1 player
cast-to-mutation domain and its already implemented readers.

## To close C06.D

No user decision is required.
