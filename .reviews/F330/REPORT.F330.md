# F330 — DOS Vertigo admission, resistance and continuation fidelity

Method C. Category: faithfulness. Completed 2026-09-21.

## Outcome

DOS Vertigo now records target-screen admission and later resistance as distinct cast-execution
events. An existing Vertigo bit or calculated Illusions Immunity refuses selection. Magic
Immunity does not refuse selection: it produces a failed `resolution` event at stage
`resistance`, so no store or successful-store continuation runs.

On successful resistance, the handler writes `BATTLE_UNIT.Combat_Effects |= 0x0001`. MoM 1.31
and CP 1.60 then run the existing DOS constructor and battlefield routines. CoM 1 makes neither
call and does not run the unrelated CoM aggregation routine. Its stored bit remains available to
a later recalculation, but it does not change the current calculated combat stats during this
local continuation.

[F330 flow](F330.flow.svg) visualizes the event stages, both failure exits, the version split and
the temporary flat fallback that F279.5 still schedules for removal.

## Evidence re-derived

- F324's reviewed player path tests `Combat_Effects & 0x0001` and calculated `Attribs_1 & 0x0008`
  at the target screen. The screen never tests Magic Immunity bit `0x0020` for Vertigo.
- The later resistance fragment tests bit `0x0020` and adds 30 when its signed next argument is
  nonnegative. F324 establishes Vertigo's realm argument as 1, so Magic Immunity guarantees this
  cast's resistance failure after selection.
- Every build makes calls `00E0:001A`, `0318:0020` and `0008:0503` after the successful store.
  Their bodies and semantics are not supplied. The reviewed artifacts explicitly retain them as
  opaque, and the assigned extents show no direct modeled-record write by those call sites.
  Therefore F330 assigns them no calculator effect rather than treating them as aggregation or
  recalculation.
- MoM 1.31 and CP 1.60 then call the reviewed constructor and battlefield routines with byte
  `+0x07` preservation around them. CoM 1 jumps to the local exit without a constructor,
  battlefield call, snapshot or restore. Byte `+0x07` is movement state and is outside the
  calculator's stated domain.

The existing `executeCastRequests` abstraction was extended with an optional `resolve` stage
instead of encoding Magic Immunity as a Vertigo-specific admission reason. Its ledger event has
`kind: 'resolution'`, an explicit stage, result, reason and an independent read snapshot. Existing
handlers without a resolution stage are unchanged. The published full event list remains under
the existing `castExecution.admissions` property; event `kind` distinguishes admission,
resolution and application.

## Observable changes and coverage

- Re-aimed the existing Magic-Immunity preset from target refusal to resistance failure; its
  numerical expectation remains 24.000 damage.
- Re-aimed two existing CoM 1 fixtures to the evidenced no-local-rebuild result. Their means move
  from 0.240 to 0.210 melee damage and from 0.200 to 0.500 ranged damage, with spreads 0.407 and
  0.500 respectively.
- Folded structural coverage into `derivation_stages`, the existing suite that owns cast records.
  Across all three DOS builds it measures ordinary success, repeat refusal, Illusions-Immunity
  refusal, Magic-Immunity resistance failure, store/application suppression, stage-specific read
  snapshots, the MoM/CP constructor and battlefield calls, and their absence together with
  aggregation on CoM 1.

Measured domain: one marked player-cast Vertigo request over MoM 1.31, CP 1.60 and CoM 1, with an
ordinary High Men target and innate Magic- or Illusions-Immunity variants; a repeated request on
the already-written battle record; all 1,335 presets; and all 48,532 Node structural assertions.

## Reviewer packet

Method C launches no review agent. A reviewer would receive:

1. `Reference docs/DOS reconstructed/F324.evidence.md`, the two revised derivations and reciprocal
   reviews under `.derivations/` and `.reviews/F324/`, with every claim above re-derived rather
   than accepted from the F324 report.
2. The diff for `cast_execution.js`, `stats_identity.js`, `combat.js`, the three fixture/index
   edits and the added `derivation_stages` assertions.
3. The successful validation results below and [the flow artifact](F330.flow.svg).

Unproven boundaries remain the three common opaque callees, automatic/AI selection, target-screen
DI preservation inside opaque refusal callees, code after CoM's common resolver exit, and the
ordinary resistance-roll distribution that the calculator's landed-curse convention intentionally
does not simulate. No semantics were assigned to those boundaries. Modern Vertigo and unqualified
temporary-flat domains are unchanged; F279.5 still owns removal of that fallback.

## Validation

- `npm test`: passed — citations, quotation audit, 1,335 presets / 5,308 moment comparisons /
  26,700 category comparisons, and 48,532 Node assertions.
- Standalone `node tools/node_unit_checks.js`: passed, 48,532 assertions.
- Standalone `node tools/preset_checks.js`: passed, 1,335 presets.
- `node tools/test_list_audit.js`: passed; every permanent test, scaffolding file and instrument
  was accounted for in both directions.
- `F330.flow.svg` parsed as XML, its report link exists, and `git diff --check` passed.
- UI suites 5–12 were not run; `TESTS.md` pauses them.

## To close F330

No user decisions are required.
