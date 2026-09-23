# REPORT.F370

**Outcome: finished.** Modern Black Sleep is now refused on a target whose calculated record has Death Immunity, in both modern builds. That covers innate Death Immunity and innate Undead. The F370 priority row and its body are deleted from `TASKS.md`.

**Commit:** `842c12f` on `main`, not pushed. I did not touch the user's uncommitted `PROPOSALS.md` and added no proposal. The harness blocks subagent report writes, so the coordinator should save this text unchanged as `.reviews/F370/REPORT.F370.md`.

## Claims re-derived from source

1. **The two engine checks are separate, and both read the calculated record.**
   - **The target tail.** `Reference docs/Caster binary/F347.evidence.md`:115-116 gives the two tests.
     - T5: `if SpellTable[sp].Stoning and Units[u].stoningimmunity then Result := SPTHasImmunity`, at `$0053E7C6..$0053E821`.
     - T6: `if SpellTable[sp].Death and Units[u].deathimmunity ...`, at `$0053E821..$0053E87C`. The ranges come from the F347 table at :136-137.
     - F347 says "Every unit read in the tail is the **calculated `Units`** record". The tail's group ladder is {4, 13, 14, 16}, plus slots {5, 68, 89}.
   - **`CombatSpellEffect`.** `F250.2.combat.reconstruction.md`:288-312 has the Stoning guard `(SF8(sp, $59) <> 0) and then (M8[UnitAddress(TargetIndex, $642695A)] <> 0)` → `RejectAt($5C9BBB)` and the Death guard `(SF8(sp, $5A) <> 0) and then (M8[UnitAddress(TargetIndex, $642695F)] <> 0)` → `RejectAt($5C9CA5)`.
     - Neither guard has a group exemption.
     - Both sit inside the gate `[4,12,13,14,16]` / `[5,68,89]`, with order Stoning, Illusion, Death, Magic.
     - Under F347's layouts (`U.` = `GD+$6426898`), `$642695A` is calculated `+$C2 stoningimmunity` and `$642695F` is calculated `+$C7 deathimmunity`.
   - I modelled each check in its own helper, not merged.
2. **Which modern spells state the tail's flags (T1–T7) in `spells.ini`.** I scanned every section of both builds.
   - `Stoning=True`: only Petrify [22], group 12, in both builds.
   - `Death=True`: Black Sleep [165], group 13 (CoM2 :2883, Warlord :3216); Possession [172], group 16; Mislead/Liability [230], group 16, which also has `Illusion=True`.
   - The Cold, Fire, Poison, Corporeal and Missile rows are damage spells, Web [5] (`Corporeal`), Wall of Fire and so on.
   - Of all these, only Black Sleep is in the C02/C03 curse tables. Petrify and Possession are not modelled as curse requests.
   - Mislead is modelled as a curse request, but through its own admission. See Filings.
3. **Where calculated Death Immunity comes from.** `Units.RecalculateUnits.pas`:1650-1655: `if U.EnchantmentFlags[EncUndead] then … U.deathimmunity := True` (the `$0059FBD0` block, which is `c:undead:immunities` in the calculator). Innate Death Immunity is the template field.

## What was built

All changes are in `Calculator/cast_execution.js` unless noted.

- **`modernCombatSpellEffectImmunityRefusal`** now models `$5C9BBB` and `$5C9CA5` in engine order: Stoning, Illusion, Death, Magic.
  - A record that states `fire`, `cold`, `poison` or `corporeal` makes it halt. Those guards are `$5C9D8F..$5C9EB5` and are not modelled.
- **`modernUnitTargetTailImmunityRefusal`** now models T5 and T6. The halt list shrinks to the T1–T4 and T7 flags.
- **New shared check `modernSpellImmunityFlagsStated`.** Both helpers use it to require `illusion`, `nonmagic`, `stoning` and `death` as stated booleans; a record without one halts.
- **Spell records.**
  - `C02_MODERN_SPELLS` and `C03M_MODERN_SPELLS` state `stoning`/`death` on every row. Black Sleep has `death: true` in both builds.
  - Both handlers' runtime re-assertions compare the two new fields.
  - I updated the stale header comments.
- **Fixtures** (`presets_curses_and_undead.js`, registered in `test_tree.js`):
  - `blackSleepRefusedDeathImmuneCoM2` (innate Death Immunity)
  - `blackSleepRefusedByCalculatedUndeadWarlord` (innate Undead, not the marked control that F337 retires)
- **Structural checks** (`tools/unit_checks/derivation_stages.js`, new F370 block, both builds):
  - Black Sleep on each card runs in cast mode.
  - The admission, found by request id, is refused with reason "tail T6", `$5C9CA5` refuses the same calculated record, and no `EncBlackSleep` is written.
  - T5 and `$5C9BBB` refuse a Stoning row.
  - An immunity does nothing to a row without its flag.
  - The Death tests have no group exemption.
  - Each check keeps its own group gate: group 12 is in `CombatSpellEffect`'s gate but not the tail's.
  - `$5C9BBB` runs before `$5C9C43`.
  - A record halts if it states an unmodelled flag or omits `death`.
  - I updated the existing literals and the old "a record stating `death` halts" check, which now uses `cold`.
- **Tooltips.**
  - Death Immunity (`abilities.js`) gains "CoM 2 & Warlord: A Black Sleep cast on this unit fails."
  - Black Sleep (`enchantments.js`) notes that on CoM 2 and Warlord, Death Immunity, including Undead, prevents it.
- **Docs.** The F348 note in the C02.M row of `Reference docs/F279.4.migration-plan.md` is updated.

## Measured

- **Before the fix,** in cast mode in both builds, Black Sleep was admitted on innate Death Immunity and on innate Undead: damage to the defender 5.000, damage to the attacker 0.
- **After the fix,** both are refused: 0.558 (sd 0.860) to the defender and 1.500 (sd 1.025) to the attacker. That is the same as the card without Black Sleep.
- **Ablation** (four Black Sleep fixtures):
  - T6 off alone, or `$5C9CA5` off alone: no number moves. Both read the same byte, and both gates select group 13.
  - Both off: both new fixtures return to 5.000.
  - The admitted fixtures do not move.
  - So the numbers witness the Death refusal, and the structural checks pin which test answers.
- **The Undead fixture shows the refusal reads the calculated record.** The permanent record carries only `EncUndead`, not Death Immunity.

## Left unproven or unmodelled

- **T5 and `$5C9BBB` are dormant for every modelled curse.** No C02/C03 record states `Stoning`. Only the structural checks exercise them.
- **The flat fallback does not refuse on Death Immunity.** `curseRefusedByImmunity` (`stats_identity.js`) has no Death term. A modern Black Sleep run that falls to flat for some other unqualified input still admits on a Death-Immune target. That path is owned by F279.5 for removal, so I did not change it.
- **Death Immunity from Divine Protection** (`RecalculateUnits`:1074-1077) comes from hero equipment, which is out of scope.

## Verification (after the last edit)

- **`npm test`: exit 0.**
  - Citations PASS: 548 formulas, 462 verified and 86 UNVERIFIED.
  - Provenance tooling: 41 assertions.
  - Quotations: 523 exact, 24 reflowed, 46 prose, 0 missing.
  - `preset_checks`: 1404/1404, 5584 comparisons.
  - `node_unit_checks`: 50654 pass, up from 50601.
- **`node tools/test_list_audit.js`:** "Every test is accounted for in both directions."
- **`git diff --check`** is clean. I excluded the user's `PROPOSALS.md`.

## Changed files

- `Calculator/cast_execution.js`
- `Calculator/presets_curses_and_undead.js`
- `Calculator/test_tree.js`
- `Calculator/abilities.js`
- `Calculator/enchantments.js`
- `tools/unit_checks/derivation_stages.js`
- `Reference docs/F279.4.migration-plan.md`
- `TASKS.md` (F370 row and body deleted)
- `.reviews/F370/STATUS.F370.md`
- `.reviews/F370/F370.flow.svg`

## Diagram

[F370.flow.svg](F370.flow.svg), at `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\F370\F370.flow.svg`. It shows the changes in green. The flat fallback `curseRefusedByImmunity`, which F279.5 removes, is shown in amber dashes.

## Filings (not written to TASKS.md)

- **A. Mislead / Liability [230] admission lacks the immunity checks.** Category: **faithfulness**. **Recommendation: file.**
  - The record is group 16, `Death=True` and `Illusion=True` in both builds (CoM2 `spells.ini`:3816-3821).
  - Its separate handler, in the F272.6 native-curse loop of `cast_execution.js`, already models `ValidUnitSpellTarget`'s group-16 Fantastic arm. It asks none of the tail tests T6/T8/T9 and none of `CombatSpellEffect`'s `$5C9C43`/`$5C9CA5`/`$5C9D2D`.
  - So it is admitted on Death-, Illusion- or Magic-Immune targets.
  - The fix is to give it a record and call `modernUnitCurseImmunityRefusal`. I left it out because it is a separate cell (`enchantment:mislead`, F272.6), and its provenance still records the direct caller as unresolved.

## To close F370

1. Accept that the C02/C03 spell records now state `stoning`/`death`, and halt when a flag is missing, instead of treating a missing key as false? **Recommendation: yes.** It follows the fail-loud rule.
2. Accept that `CombatSpellEffect`'s Fire/Cold/Poison/Corporeal guards and tail tests T1–T4/T7 stay unmodelled, halting on a record that states their flags, since no modelled curse states them? **Recommendation: yes.**
3. File Filing A (Mislead/Liability admission lacks the tail and `CombatSpellEffect` immunity checks) as a faithfulness row? **Recommendation: yes.**
