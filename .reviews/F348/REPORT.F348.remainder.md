# REPORT.F348 (remainder, sequence 2026-09-23b)

**Outcome: finished.** Defect (2) is now implemented and qualified, following the 2026-09-23 user decision that `Immunitycheck` is taken as true. The F348 row and its body are deleted from `TASKS.md`.

**Commit:** `09778b1` on `main`, not pushed. This builds on `c0c1141`, which fixed defect (1). I did not touch the user's uncommitted `PROPOSALS.md` and added no proposal. The coordinator saves this report as `.reviews/F348/REPORT.F348.remainder.md`, because the harness blocks subagent writes of the report.

## Claims re-derived from source

1. **The spell row.** Warlord `spells.ini`:3157-3170: `[162] Name=Weakness`, `SpellTypeGroup=14`, `CastingLocation=255`, `EnchantmentID=13`, `ACCurse=1`.
   - The section sets none of the keys `Illusion`, `NonMagic`, `Cold`, `Fire`, `Poison`, `Corporeal`, `Stoning`, `Death` or `Missile`.
   - An absent key reads as False under F347's loader condition ("Each loader block passes the key literal, the section string and the default `'False'`").
   - No Warlord `.CAS` script overrides targeting for `SWeakness`. I grepped all the scripts: the hits are AI priority, EnterCombat/CombatEndTurn flag writes, and the `UnitCalc.CAS`:311-317 effect.
2. **Weakness [162] reaches the tail.**
   - F347 says every elided body "sits behind `cmp [ebp-$C],imm; jne` with an immediate outside {53, 67, 89, 162}", so all four spells "reach `$0053E5FF`".
   - F368, which reconstructed those elided arms, says "Every id reaches `$0053E5FF` when no guard fires".
3. **The tail.** Source: `F347.evidence.md`.
   - It runs only if `Immunitycheck(w)`. The ladder selects groups {4, 13, 14, 16} and slots {5, 68, 89}.
   - "Every unit read in the tail is the **calculated `Units`** record."
   - T9 reads `if Units[u].magicimmunity and not SpellTable[sp].Nonmagic then Result := SPTHasImmunity` (`$0053E958..$0053E9AC`). It has no group exemption.
   - T8 skips group 4.
   - Every test overwrites `Result` and there is no early exit, so any test that fires refuses.
4. **The ruling.** CLAUDE.md says the target screen "is assumed to run … so a target's calculated Magic and Illusion Immunity refuse the spells whose target tail reaches them". So group-14 Warlord Weakness on a calculated-Magic-Immune target is refused by T9, even though `$5C9D2D` skips group 14.

## What was built

All changes are in `Calculator/cast_execution.js` unless noted.

- **New: `modernUnitTargetTailImmunityRefusal(current, spell)`.**
  - It models the ladder, T8 and T9 on the calculated record. The `Immunitycheck` gate is fixed true by the ruling, not taken as a parameter.
  - T1–T7 are not modelled. A spell record that states any of their flags (`cold`, `fire`, `poison`, `corporeal`, `stoning`, `death`, `missile`) makes it halt with a named error. `illusion` and `nonmagic` must be booleans.
- **New: `modernUnitCurseImmunityRefusal(current, spell)`.**
  - It asks the tail first, then `modernCombatSpellEffectImmunityRefusal`, and either refusal refuses.
  - This is the reusable form for C03.M: its Mind Storm handler can swap its direct `modernCombatSpellEffectImmunityRefusal` call and its group-14 throw for this call, then delete `modernC03ImmunityCheckDependent` and `modernCalculatedMagicImmunityMayStand`.
- **C02 handler.**
  - The group-14 halt is deleted. The handler now calls `modernUnitCurseImmunityRefusal`.
  - I corrected the stale header comments, including the one that said the immunity refusal reads the permanent record.
  - `modernC02Evidence` now cites F347.
- **Qualification.**
  - `modernC02ImmunityCheckDependent` is deleted.
  - The C02 coverage cell is always `implemented: true`.
  - `modernCalculatedMagicImmunityMayStand` stays because C03.M still uses it; its comment now carries the source list.
- **Fixture:** `magicImmunityRefusesWeaknessCastWarlord` (in `presets_warlord_effects.js`, registered in `test_tree.js` beside the Hierophany contrast). Warlord, innate Magic Immunity, Weakness: 10.000.
- **Structural checks** (`tools/unit_checks/derivation_stages.js`, in the existing F348 block, rewritten):
  - Warlord Weakness on an innate or a marked Magic-Immune card runs in cast mode.
  - Its admission, found by request id, is refused with reason "tail T9", and it writes no `EncWeakness`.
  - T9 refuses group 14 where `$5C9D2D` does not; `NonMagic` skips T9.
  - Group 12 is outside the tail ladder, and slot 68 is selected whatever its group.
  - T8 skips group 4 and refuses group 13.
  - A record stating `death` halts.
  - Warlord Black Sleep is refused by T9 first, and `$5C9D2D` refuses the same record.
- **Wording updates.**
  - Descriptions of `magicImmunityRefusesWeaknessCastCoM2`, `hierophanyAdmitsWeaknessMagicImmuneWarlord`, and the Weakness, Black Sleep and Shatter vacuity notes in `presets_warlord_effects.js`.
  - The comment in `stats_identity.js`.
  - Reference docs: `Engine verification evidence.md` (D40 item 3) and the F348 note in the C02.M row of `F279.4.migration-plan.md`.

## Measured

- **Ablation: T9 off.** Two fixtures fail:
  - `magicImmunityRefusesWeaknessCastWarlord`: 10.000 becomes 7.000.
  - `sanctaBasilicaMagicImmunityStripsWeaknessWarlord`: 8.400 becomes 4.800. This fixture ran flat before and now runs native, so it is a second witness from a different Magic Immunity source.
- **Ablation: T9 and `$5C9D2D` both off.** Ten fixtures fail, including `magicImmunityRefusesWeaknessCastCoM2`, the three C02 `magicImmunityGates*` vacuity fixtures, and the two C03 ones.
- **Before this change** the Warlord fixture ran flat and also gave 10.000, so the value alone does not tell the two paths apart. The cast-mode selection and the "tail T9" reason are pinned by the structural checks.
- **Coverage note.** For the C02 rows, `$5C9D2D` is now redundant with T9, since every C02 row is tail-selected. It is still carried by the C03 fixtures. No existing fixture changed value.

## Left unproven or unmodelled

- **Tail tests T1–T7 are not modelled.** In particular, T6 (Death) would refuse Black Sleep, which is `Death=True`, on a Death-Immune target. That belongs to F370, which can add the `death` field and the T5/T6 tests to this helper; until then a record carrying the field halts.
- **The order "tail before `CombatSpellEffect`"** only affects which reason is reported, not whether the cast is admitted.

## Verification (after the last edit)

- **`npm test`: exit 0.**
  - Citations PASS: 548 formulas, 462 verified and 86 UNVERIFIED.
  - Provenance tooling: 41 assertions.
  - Quotations: 523 exact, 24 reflowed, 46 prose, 0 missing.
  - `preset_checks`: 1402/1402, 5576 comparisons.
  - `node_unit_checks`: 50601 pass.
- **`node tools/test_list_audit.js`:** "Every test is accounted for in both directions."
- **`npm run citations` and `comment_quotation_check`,** re-run after the `TASKS.md` edit: both pass.
- **`git diff --check`** is clean on my files. It flags only the user's uncommitted `PROPOSALS.md` ("new blank line at EOF"), which I did not touch.

## Changed files

- `Calculator/cast_execution.js`
- `Calculator/presets_warlord_effects.js`
- `Calculator/presets_immunities_and_abilities.js`
- `Calculator/stats_identity.js`
- `Calculator/test_tree.js`
- `tools/unit_checks/derivation_stages.js`
- `Reference docs/Engine verification evidence.md`
- `Reference docs/F279.4.migration-plan.md`
- `TASKS.md` (F348 row and body deleted)
- `.reviews/F348/STATUS.F348.md`
- `.reviews/F348/F348.remainder.flow.svg`

## Diagram

[F348.remainder.flow.svg](F348.remainder.flow.svg), at `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\F348\F348.remainder.flow.svg`. It shows the new helpers in green and the deleted predicate and halt in red. The flat path (`curseRefusedByImmunity`) and the `handlerAdmits` parameter are amber, because F279.5 removes them.

## Filings

None new. F370 (row 8) is the natural owner of tail tests T5/T6, and its brief should name `modernUnitTargetTailImmunityRefusal` as the place to extend.

## To close F348

1. Accept modelling the tail's T8/T9 as a shared helper, with T1–T7 halting if a record states their flags, instead of a Weakness-only T9 special case? **Recommendation: yes.** C03.M reuses the helper directly, and F370 extends it.
2. Accept that for C02 rows the tail is asked before `CombatSpellEffect`'s guards, so modern Magic-Immune refusals now report "tail T9" rather than `$5C9D2D`? Admission does not change. **Recommendation: yes.**
