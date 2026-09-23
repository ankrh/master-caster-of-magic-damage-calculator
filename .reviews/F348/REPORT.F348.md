# REPORT.F348

**Outcome:** partially done.
- **Defect (1) is fixed.** The modern C02 handler read Magic Immunity from the permanent record. Its admission now reads the calculated record, which is what the engine's guards read.
- **Defect (2) is kept out of the qualified domain.** This is Warlord Weakness on a Magic-Immune target. Which answer is right depends on the pending `Immunitycheck` decision (F347), so it cannot be implemented yet.
- **The row stays open.** It was not deleted from `TASKS.md`.

**Commit:** `c0c1141` on `main`, not pushed.
- The user's `CLAUDE.md` change was not staged.
- There is no `PROPOSALS.md` entry.
- The coordinator saves this report, because the harness blocks subagent writes of `REPORT.<ID>.md`.

## Re-derived claims

**The engine's refusal guards.** Source: `Reference docs/Caster binary/F250.2.combat.reconstruction.md`:288-312.
- `CombatSpellEffect` checks immunities only when the spell's group is in {4,12,13,14,16} or its slot is in {5,68,89}.
- **Illusion Immunity guard** (`$5C9C43`): fires when the group is not 4, the spell's `Illusion` byte (+$50) is set, and the calculated Illusion Immunity byte (+$C4) is set.
- **Magic Immunity guard** (`$5C9D2D`): fires when the group is not 14, the spell's `NonMagic` byte (+$5B) is 0, and the calculated Magic Immunity byte (+$C6) is set.
- **Stoning** (`$5C9BBB`) and **Death** (`$5C9CA5`) guards sit in the same block. The Death guard reads spell byte +$5A, which is the `Death` flag.

**The unit-target tail.** Source: `Reference docs/Caster binary/F347.evidence.md`.
- The tail runs only when `Immunitycheck(w)` is true (:74-83).
- It covers groups {4,13,14,16} and slots {5,68,89} (:103-110).
- Its last test, T9, refuses when the calculated Magic Immunity byte is set and the spell is not `NonMagic` (:120). No group exemption.

**The spell rows.**

| Build | Spell | `spells.ini` lines | Group | EnchantmentID | Location | Other flags |
|---|---|---|---|---|---|---|
| CoM2 | Shatter [88] | 1745-1747 | 16 | 11 | 255 | — |
| CoM2 | Weakness [162] | 2834-2836 | 13 | 13 | 255 | — |
| CoM2 | Black Sleep [165] | 2879-2883 | 13 | 46 | 255 | `Death=True` |
| Warlord | Weakness [162] | 3167-3169 | 14 | 13 | 255 | — |
| Warlord | Black Sleep [165] | 3212-3216 | 13 | 46 | 255 | `Death=True` |
| Warlord | Shatter [272] | 4881-4883 | 13 | 11 | 255 | `Custom=True` |

None of these sections has an `Illusion` or `NonMagic` key. F347's loader condition (:168-172) gives an absent key the default `'False'`. So every row now states `illusion: false, nonmagic: false`.

**What each case depends on:**
- Group 13 and group 16 rows on a target whose calculated Magic Immunity is set are refused by `$5C9D2D`, whichever way the `Immunitycheck` decision goes. They do not depend on the tail.
- Warlord Weakness is group 14, so `$5C9D2D` skips it. Only T9 can refuse it, and T9 only runs when `Immunitycheck` is true. That case depends on the pending decision.

**Order in the Warlord cast chain.** `CAST_REQUEST_CHAINS` (`Calculator/stats_manifests.js`, end of the Warlord chain) places `hierophany` before `shatter`, `weakness` and `blackSleep`.
- After the Hierophany request, `continueModernCombatCast` recalculates the unit.
- `d:hierophany:immunities` (`Calculator/stats_sequence.js`) clears calculated Magic and Illusion Immunity. That step was added in C01.M.c and comes from `UnitCalc.CAS`'s `NOEPIPHANY` block.
- The permanent record is left unchanged.

**Measured before the change** (innate-only Magic Immunity, cast mode):
- Warlord Hierophany → Black Sleep, and Hierophany → Shatter: both refused, with calculated Magic Immunity false. This confirms defect (1).
- Warlord Weakness on an innately Magic-Immune unit: ran in cast mode and was refused. This confirms defect (2).

## What was built

**The handler admission** (`Calculator/cast_execution.js`, C02 handler):
- The admission now calls `modernCombatSpellEffectImmunityRefusal(current, spell)` on the calculated record. It used to call `curseRefusedByImmunity(permanent, …)`.
- The runtime-row check now also compares `illusion` and `nonmagic`.
- A group-14, non-`NonMagic` row that meets calculated Magic Immunity makes the admission throw with a named error, rather than choose a side.

**The write routine.**
- `curseCastSteps` gains a parameter, `handlerAdmits` (default false). Only the modern C02 handler passes true.
- With it true, `modernShatterCastBody`, `modernWeaknessCastBody` and `modernBlackSleepCastBody` drop their permanent-record immunity check. The admission becomes the only answer.
- Without this, an admitted request would write nothing, because the permanent record still carries the innate Magic Immunity that Hierophany cleared on the calculated record.
- The flat path keeps the check, and F279.5 removes it.
- Shatter's group-16 normal-unit term is unchanged.

**Qualification.**
- New function `modernC02ImmunityCheckDependent(input)`. It takes the group and `NonMagic` values from the build's spell record, not from a version check.
- It returns the marked keys whose row is group 14 and not `NonMagic`, when all of these hold:
  - a Magic Immunity source is present: innate, marked, or a Sancta Basilica mark;
  - Hierophany is not marked.
- The C02 coverage clause marks such a cell unresolved, with owner `F348 (pending Immunitycheck decision)` and evidence F347.
- The only such row today is Warlord Weakness.

**Fixtures** (numeric expectations are preset data):

| Fixture | Expected | Before the change | Ablation A1 or A2 | Ablation A3 |
|---|---|---|---|---|
| `hierophanyAdmitsBlackSleepMagicImmuneWarlord` | 10.000 | 3.000 | 3.000 | unchanged |
| `hierophanyAdmitsShatterMagicImmuneWarlord` | 1.000 | 10.000 | 10.000 | unchanged |
| `hierophanyAdmitsWeaknessMagicImmuneWarlord` | 7.000 | 10.000 | 10.000 | unchanged |
| `magicImmunityRefusesWeaknessCastCoM2` | 10.000 | 10.000 | 10.000 | 7.000 |

- The ablations are: A1, the admission reads the permanent record; A2, the write body keeps its permanent-record check; A3, the helper's `$5C9D2D` guard is turned off.
- Every fixture changes under at least one ablation. All four run in cast mode.
- The preset key `magicImmunity` sets both halves of a dual-source key, so each fixture states `enchantment_magicImmunity: false` to test the innate half alone.

**Structural checks** (existing suite `tools/unit_checks/derivation_stages.js`):
- Warlord Weakness on an innately Magic-Immune card qualifies flat, with exactly one unresolved cell (`markedAbilities:weakness`) owned by F348.
- Adding Hierophany makes the same card qualify for cast mode.
- Forcing the cast program on the flat-qualified card halts with the `Immunitycheck` error.
- Warlord Black Sleep on the same card runs native and is refused with a `$5C9D2D` reason.

**Documentation** (reference tier):
- `Reference docs/Engine verification evidence.md` (D40 item 3): the "third is F348's" line now describes what was done.
- `Reference docs/F279.4.migration-plan.md` (C02.M row): a note added for F348.
- The C02 handler's header comment is updated: the tail is now F347's, and the unmodelled Stoning and Death guards are named.

**Diagram:** [F348.flow.svg](F348.flow.svg). The flat-path check and the `handlerAdmits` parameter, both removed by F279.5, are highlighted amber. The blocked cell is shown in red.

## What was measured and what remains unproven

**Measured over:** the probe cards above on both modern builds, the four fixtures under three ablations, and the full corpus. No existing fixture changed value.

**Left unproven:**
- **The Hierophany exclusion assumes Hierophany is always admitted before the C02 curses.** This follows from the chain order and from Hierophany's only refusal being an already-occupied flag. The handler halts if the assumption ever fails.
- **The Sancta Basilica condition over-reaches.** It checks only the mark, not the unit type (113) or race terms, so some Warlord Weakness cards go flat that did not need to.
- **Script writers of `EncMagicImmunity` are not counted as sources.** These are the hero wards and Power of Sorcery, both unmodelled (C01.M.c).
- **What F347's filing (a) covers is unchanged.** That is what `CombatSpellEffect` does with a tail-skipped group-14 target.

## Deferred scope

**Defect (2) is blocked on the pending `Immunitycheck` decision.**
- The blocked cell is Warlord Weakness [162], group 14, on a target whose calculated Magic Immunity is set, with no Hierophany marked.
- The only reconstructed refusal is T9 (`$0053E958..$0053E9AC`), which runs only when `Immunitycheck(w)` is true.
- **If the calculator assumes the tail runs**, the change is small. The handler refuses instead of throwing, and the coverage clause qualifies the cell.
- **If it assumes the tail is skipped**, F347's filing (a) (the `CombatSpellEffect` / caller reconstruction) is needed first.

## Filings to add (not written to `TASKS.md`)

**A. Model `CombatSpellEffect`'s Stoning and Death guards in the modern C02 admission.** Category: faithfulness. Recommended.
- The guards are `$5C9BBB` and `$5C9CA5`. The Death guard fires on the spell's `Death` flag (+$5A) and the calculated Death Immunity byte (+$C7).
- Black Sleep is `Death=True` in both builds.
- Measured: Black Sleep is admitted on a CoM2 or Warlord target with innate Death Immunity, and on a marked-Undead target. The engine refuses both cases whichever way the decision goes.
- This extends `modernCombatSpellEffectImmunityRefusal`. It needs a `death` spell field and the calculated `deathImmunity` that C01.M.c added for Undead.

## Changed files

- `Calculator/cast_execution.js`
- `Calculator/stats_identity.js`
- `Calculator/presets_warlord_effects.js`
- `Calculator/presets_immunities_and_abilities.js`
- `Calculator/test_tree.js`
- `tools/unit_checks/derivation_stages.js`
- `Reference docs/Engine verification evidence.md`
- `Reference docs/F279.4.migration-plan.md`
- `.reviews/F348/STATUS.F348.md`
- `.reviews/F348/F348.flow.svg`

## Verification (after the last calculator edit; citations and quotations re-run after the doc edits)

- `npm test`: exit 0, run in the foreground.
  - Citations PASS: 546 formulas, 462 verified and 84 UNVERIFIED. Provenance tooling: 41 assertions.
  - Quotations: 517 exact, 22 reflowed, 46 prose, 0 missing.
  - `preset_checks`: 1390/1390 pass (5528 comparisons).
  - `node_unit_checks`: 50385 pass.
- `node tools/test_list_audit.js`: every test accounted for in both directions.
- `git diff --check` and `git diff --cached --check`: clean.

## To close F348

1. Keep F348 open until the `Immunitycheck` decision is made in the sequence closing block, then implement the blocked cell for the chosen side (see Deferred scope)? **Recommendation: yes.**
2. File filing A (the Stoning and Death guards; modern Black Sleep is currently admitted on Death-Immune and Undead targets)? **Recommendation: yes.**
3. Keep the local `handlerAdmits` parameter instead of the structural rewrite? The rewrite would strip every curse body down to its write and wrap the flat placement's checks around it, on DOS and modern alike. The parameter is smaller and F279.5 deletes it along with the flat path. **Recommendation: yes, keep the parameter.**
4. Accept that the Sancta Basilica condition in `modernC02ImmunityCheckDependent` over-reaches, sending some Warlord Weakness cards flat, rather than copy the Paladin step's unit-type and race tests? **Recommendation: yes.**
