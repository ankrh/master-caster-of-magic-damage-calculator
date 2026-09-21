# C02.D.c implementation report

## Outcome

C02.D.c is complete under Method C. DOS Black Sleep now follows the named record-165 cast on MoM 1.31, CP 1.60 and CoM 1, writes `BUE_BLACK_SLEEP` `0x0040` into `BATTLE_UNIT.Combat_Effects`, publishes from that native carrier, and reaches the calculator's attack and spell-damage consumers. The finished priority row was removed from `TASKS.md`.

No review agent was launched. Method C assigns implementation and verification to this agent.

## Re-derived source binding and scope

- Cell/version scope: `enchantment:blackSleep` on `mom_1.31`, `mom_cp_1.60.00` and `com_6.08`. `F323.evidence.md` binds shipped `SPELLDAT.LBX` record 165 (`0xA5`) in all three builds: class 13, Death realm 4, effect mask `0x00000040`, enemy-effect target type 10.
- Admission stages: the interactive target path rejects an already-set `Combat_Effects & 0x0040` bit and native Death Immunity `Attribs_1 & 0x0040` on all three builds. The enemy-controller term is satisfied by the calculator's curse-target construction. The separate resistance stage remains represented by the project's stated landed-curse convention; the existing Magic-Immunity refusal is retained there.
- Carrier/write: after the resistance success, the generic class-13/16 resolver ORs `0x0040` into `BATTLE_UNIT.Combat_Effects`. The bit is not a DOS unit-enchantment word field and no scalar Black Sleep record is now used by qualified DOS cast execution.
- Immediate continuation: all three builds directly write status 4 and movement byte 0 and call three opaque routines. MoM 1.31 and CP 1.60 then run `BU_Construct` and `BU_Apply_Battlefield_Effects` with movement preservation; CoM 1 performs no local constructor/battlefield pass in F323's reconstructed extent. The implementation preserves that modeled-stat split: old builds invoke the constructor and battlefield routines, CoM 1 does not.
- Later recalculation: CP 1.60 and CoM 1 later clear a movement-flag byte when the Black Sleep bit stands (`unitcalc.c:3743-3744`, `:3879-3880`). Movement is outside the calculator's purpose, so no calculator record field was invented for it. Black Sleep's combat behavior does not depend on a later recalculation: its relevant DOS readers ask `Combat_Effects` directly.
- Out-of-chain readers: `combat.c` tests `BUE_BLACK_SLEEP` for spell damage (`:3032`), gaze/counter/attack eligibility (`:4223`, `:4326`) and conventional Doom damage (`:4812`). The calculator publishes the native bit to `abilities.blackSleep`, which is consumed by `combat.js`; `damageSpellArm` now also honors DOS Black Sleep instead of returning `rolled` before reading it. The modern-only Magic-Immunity ordering stays modern-only. The post-combat drained-unit conversion guard at `combat.c:1152` belongs to army/post-combat resolution and remains outside the calculator's one-click damage scope.

Primary sources re-read: `Reference docs/DOS reconstructed/F323.evidence.md`, `combat.c`, `unitcalc.c`, `R6.2b.evidence.md`, `R6.2f.evidence.md`, the current calculator consumers, and the C02 rows in `Reference docs/F279.4.migration-plan.md`.

## Implementation

- Added `blackSleep: 0x0040` to `DOS_COMBAT_EFFECT_FIELDS`, a native DOS cast body, all-build Death-Immunity and repeat occupancy gates, and DOS publication from the battle carrier.
- Added Black Sleep to `dosC02KeyInScope`, all three DOS `CAST_REQUEST_CHAINS`, the qualified handler set, coverage evidence, and the unconditional request-mark clear.
- Added `continueDosBlackSleepCast`: constructor/battlefield on MoM 1.31 and CP 1.60; no local rebuild on CoM 1.
- Extended the shared damage-spell dispatcher so the reconstructed DOS `BUE_BLACK_SLEEP` reader selects Doom damage.
- Added two DOS-build positive presets and one DOS spell-damage preset to the existing corpus, plus structural assertions in the existing `derivation_stages` family. No suite was added.
- Added [C02.D.c.flow.svg](C02.D.c.flow.svg), showing the request, gates, native carrier, version fork, readers, and the F279.5 temporary-fallback removal boundary.

## Verification

`npm test` completed successfully:

- citations: every in-scope citation resolved; provenance audit passed with 507 formulas (430 verified, 77 UNVERIFIED); provenance tooling passed 41 assertions;
- quotation check: 539 source files searched, 0 missing;
- preset checks: 1,335 presets, 5,308 direct comparisons and 26,700 category comparisons, 0 failures;
- node unit checks: 48,484 checks, 0 failures.

An earlier focused `node tools/node_unit_checks.js --only derivation-stages` invocation did not run because the runner accepts only its registered `--only` anchors, not family filenames; the complete Node suite subsequently passed. `git diff --check` passed. TESTS.md entries 5-12 remained paused and were not run.

## Reviewer packet Method C would have supplied

A reviewer would have received the exact implementation diff; the F323 evidence and DOS source locations above; the three-build binding/admission/store/continuation table; the explicit distinction between immediate continuation and later movement-only recalculation; the full consumer inventory and version classification; the three added fixtures and structural assertions; the visualization; and the complete `npm test` output. Each claim above was re-derived from source rather than taken from the previous blocked C02.D.c report.

## Measured domain

Structural checks cover every requested DOS build for request construction, literal `0x0040` storage, repeat refusal, Death-Immunity refusal, native publication, and the 1.31/1.60-versus-CoM-1 continuation fork. The pre-existing MoM 1.31 Black Sleep corpus now enters qualified cast execution; new presets cover positive CP 1.60 and CoM 1 combat behavior plus DOS spell-damage Doom conversion. The full corpus measures interaction with the remaining stat and combat model.

## Unproven boundaries

- F323 does not identify the three opaque post-store calls or the work beyond CoM 1's local exit. No calculator-modelled dependency on them is established, so none is inferred.
- The direct status/movement writes, old-build movement preservation, later movement-flag clears, and post-combat drained-unit conversion are outside the calculator's declared movement/army-resolution scope.
- Resistance success is not simulated; a selected curse still means the resistance roll landed, per the project contract.
- The temporary whole-run flat path remains for unfinished migration domains. F279.5 owns its removal; C02.D.c removes the DOS Black Sleep scalar only from qualified cast execution.
- The shared memory index declared by the project contract was absent at `C:\Users\ander\.claude\projects\c--CoM2-damage-calculator\memory\MEMORY.md`; no memory instructions were assumed.

## To close C02.D.c

No user decision is required.
