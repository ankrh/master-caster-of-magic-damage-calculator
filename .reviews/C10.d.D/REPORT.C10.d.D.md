# C10.d.D — CoM 1 Mystic Surge

Method C. Category: faithfulness. Completed 2026-09-22.

## Outcome

C10.d.D is complete. CoM 1 Mystic Surge now executes as the named player cast reconstructed by
F328 rather than as a flat marked ability. The ordinary route requires controller zero and no
`0x00200000` collision across the persistent, item and battle enchantment carriers. A successful
request records the Mystic-only random-grant helper at its proved pre-store position, ORs the
fixed mask into the battle enchantment layer, then follows CoM aggregation, constructor and
battlefield effects in the bounded order F328 proves.

The calculator does not sample the helper. Its RNG range, distribution and termination remain
opaque in F328, so inventing a roll would turn an unknown into behavior. Separately selected
enchantments continue to describe deterministic current input through their own source routes.
The fixed Mystic Surge carrier drives the existing CoM 1 consumers: +2 Defense, -2 Resistance,
unaligned Fantastic identity and the combat-resolution To Defend penalty.

- [Flow visualization](C10.d.D.mystic-surge-flow.svg)
- [F328 merged evidence](../../Reference%20docs/DOS%20reconstructed/F328.evidence.md)

The completed C10.d.D priority row was removed from `TASKS.md`. The later modern boundary
E02.b/C10.d.M remains untouched.

## Re-derived implementation claims

- `SPELLDAT.LBX` record 94 is class 1 Mystic Surge with effect mask `0x00200000`; F328 binds it
  to the interactive target type and resolver rather than inferring the name from consumers.
- F328's ordinary selected-cell route tests raw controller byte zero and the union of persistent,
  item and battle enchantment words. The new handler reads those same three modeled carriers.
- The Mystic helper precedes the generic class-1 writer. Its invocation is visible in the execution
  ledger but has no invented deterministic stat step. The fixed writer targets
  `BATTLE_UNIT.enchantments`, while the persistent word remains unchanged.
- The post-store path reaches reviewed CoM aggregation followed by constructor and battlefield
  effects. The implementation reuses the existing bounded one-unit continuation and claims no
  equivalence with opaque callees or the complete all-slot machine state.
- `unitcalc.c`'s fixed Mystic Surge stat and race blocks now read the native carrier at their own
  chain positions. The final ability projection also reads that carrier, so combat resolution no
  longer depends on the cleared request mark.

## Checks and measurements

Method C uses no review agent. A reviewer would receive the F328 record/admission/helper/store and
continuation evidence, the native consumer spans in `unitcalc.c`, the execution diff, and these
measurements rather than unsupported summaries.

- Added `mysticSurgeDefenseBonusCoM1`, a positive public fixture that reaches `mode: cast` and
  distinguishes the fixed +2 Defense consumer at 4.400 mean damage / 0.648 spread.
- Extended the existing `derivation_stages` family with request selection and order, all four
  admission/refusal conditions, battle-versus-persistent placement, helper-before-store order,
  fixed consumer results, repeat refusal, and the empty local trace for the opaque helper.
- `node tools/preset_checks.js`: 1,337 presets, 5,316 moment comparisons and 26,740 category
  comparisons passed.
- `node tools/node_unit_checks.js`: 48,690 checks passed.
- Final `npm test` passed: citation audit, provenance audit (508 formulas), quotation check,
  1,337 presets and 48,690 unit checks. `node tools/test_list_audit.js` passed with all permanent
  tests and instruments accounted for. The SVG parsed as XML; its report targets exist; the task
  row is absent; and `git diff --check` passed.
- UI suites 5-12 remained paused and were not run.

## Unproven limits

F328 does not establish the random helper's return range, distribution or eventual termination;
automatic/AI targeting; opaque callee bodies; generic overland mutation; or complete all-slot
state equivalence. This task assigns none of them semantics. The modern Mystic Surge scripts and
their current-input boundary remain E02.b/C10.d.M.

## To close C10.d.D

No user decision is required.
