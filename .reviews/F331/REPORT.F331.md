# F331 — DOS Mind Storm admission-stage and continuation fidelity

Method C. Category: faithfulness. Completed 2026-09-21.

## Outcome

DOS Mind Storm now records the target screen and the class-14 resolver as distinct cast-execution
events. The target screen refuses an existing `Combat_Effects` bit or Illusions Immunity and does
not read Magic Immunity. A screen-admitted request then records a `resolution` event at stage
`resolver`: Magic Immunity is tested first, followed by the resolver's separate Illusions
Immunity guard. Either refusal prevents the store and successful continuation.

Successful resolution writes `BATTLE_UNIT.Combat_Effects |= 0x0008`. MoM 1.31 and CP 1.60 then
run the existing constructor and battlefield routines. CoM 1 runs the existing aggregation,
constructor and battlefield projection of its later `Calc_Battlefield_Bonuses` / all-slot path.

[F331 flow](F331.flow.svg) visualizes both refusal stages, the application event, the per-build
continuation, the opaque boundaries and the temporary flat fallback that F279.5 still owns.

## Evidence re-derived

- F325 binds shipped SPELLDAT record 67 to the interactive player's class-14 Mind Storm cast in
  all three DOS builds. For a nonzero-controller target, target type 10 is provisionally admitted;
  an existing `Combat_Effects & 0x0008` or target-screen `Attribs_1 & 0x0008` clears live validity.
  There is no target-screen Magic Immunity test.
- The resolver separately tests Magic Immunity first and Sorcery Illusions Immunity second. The
  accepted path calls opaque `0418:0043`, then reaches the `0x82520` OR-store without an intervening
  conditional branch. F325 establishes neither a resistance-roll call nor a tested resistance
  result, so the new second event is named `resolver`, not `resistance`.
- The opaque call bodies around target refusal, resolver acceptance/refusal and the three common
  post-store calls are not supplied. Their call sites establish no calculator-modelled write, so
  F331 assigns them no effect and does not name their semantics.
- MoM 1.31 and CP 1.60 locally preserve byte `+0x07` around `BU_Construct` and
  `BU_Apply_Battlefield_Effects`. CoM 1 omits that local tail but later reaches
  `Calc_Battlefield_Bonuses` and its all-slot constructor/battlefield loop. The calculator's
  existing `continueDosCombatCast` matches those modeled high-level continuations; movement byte
  `+0x07` remains outside the calculator's domain.

The optional `resolve` stage introduced by F330 was reused without a second executor path. Its
arbitrary stage label supports Mind Storm's resolver guards as well as Vertigo's resistance event,
while each stage retains an independent read snapshot. Existing handlers remain unchanged.

## Observable changes and coverage

- Re-aimed the existing Magic-Immunity preset from a collapsed refusal to target-screen admission
  followed by resolver-local refusal. Its published 24.000 damage mean and 3.098 spread remain
  unchanged.
- Folded structural coverage into `derivation_stages`, the permanent family that owns cast records.
  Across all three DOS builds it measures ordinary success, repeat refusal, target-screen
  Illusions refusal, resolver-local Magic refusal, the otherwise redundant resolver-local
  Illusions guard, Magic-before-Illusions order, store/application suppression, stage-specific
  read snapshots, the old-build local continuation, and CoM's aggregation/all-slot projection.
- Updated the DOS Mind Storm coverage pointer and cast-step provenance to F325. Modern Mind Storm
  and unqualified temporary-flat domains were not changed. No new suite was added.

Measured domain: one marked player-cast Mind Storm request over MoM 1.31, CP 1.60 and CoM 1, with
an ordinary High Men target, innate Magic- or Illusions-Immunity variants, a repeated request on
the written battle record, and a structural between-stage record change that makes the resolver's
second Illusions guard independently live; all 1,335 presets; and all 48,592 Node structural
assertions.

## Reviewer packet

Method C launches no review agent. A reviewer would receive:

1. `Reference docs/DOS reconstructed/F325.evidence.md`, both revised derivations and reciprocal
   reviews under `.derivations/` and `.reviews/F325/`, with the target screen, resolver, store,
   continuation and opaque boundaries re-derived rather than accepted from the F325 report.
2. The diff for `cast_execution.js`, `stats_identity.js`, the renamed fixture/index entry and the
   added `derivation_stages` assertions.
3. The successful validation below and [the flow artifact](F331.flow.svg).

Unproven boundaries remain automatic/AI selection, opaque callees and their memory effects,
live-`DI` preservation across target-screen refusal calls, unsupplied target-screen intervals,
ordinary resolver internals outside the reviewed class-14 island, and CoM's broader all-slot work
beyond the calculator's modeled unit. The calculator also has no caster/target controller identity
with which to reproduce controller-zero selection; a marked curse request continues to represent
the calculator's selected cast-origin attempt. No semantics were assigned to opaque calls.

## Validation

- `npm test`: passed — citations, quotation audit, 1,335 presets / 5,308 moment comparisons /
  26,700 category comparisons, and 48,592 Node assertions.
- `node tools/test_list_audit.js`: passed; every permanent test, scaffolding file and instrument
  was accounted for in both directions.
- `F331.flow.svg` parsed as XML, its report link exists, and `git diff --check` passed.
- UI suites 5–12 were not run; `TESTS.md` pauses them.

## To close F331

No user decisions are required.
