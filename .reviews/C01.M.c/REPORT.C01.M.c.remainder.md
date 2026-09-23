# REPORT.C01.M.c (remainder)

**Outcome: finished.** The [69] arm is now modelled, `markedAbilities:magicImmunity` is qualified on CoM2 1.05.11 and Warlord 1.5.12.9, and the TASKS row is deleted.

**Commit:** `2f6a938` on `main`, not pushed. It builds on `17df578`, the previous partial run. I did not stage or edit the user's `PROPOSALS.md` and added no proposal. The harness blocks subagent report writes, so this answer is the report. The coordinator saves it as `.reviews/C01.M.c/REPORT.C01.M.c.remainder.md`.

**Validation (after the last source edit):**
- `npm test`, one foreground run of 7 min 23 s, exit 0:
  - citations pass (548 formulas: 462 verified, 86 unverified);
  - quotations: 522 exact, 23 reflowed, 46 prose, 0 missing;
  - `preset_checks`: 1401/1401 fixtures pass (5572 comparisons);
  - `node_unit_checks`: 50593 pass.
- `node tools/test_list_audit.js`: every test accounted for in both directions.
- `git diff --check`: clean on every file I touched. The only whitespace finding is a blank line at the end of the user's uncommitted `PROPOSALS.md`, which I did not touch.

## Re-derived claims

- **The [69] check.** `.reviews/F368/packet.md`:844-858 has the disassembly:
  - `$0053E29E cmp [ebp-$C]{sp},$45`, then `jne $0053E2D9`;
  - `$0053E2C8 cmp byte ptr [edx+eax*4+$1AC185E],0`, where `edx` is `[$709188]`;
  - `$0053E2D2 mov [ebp-$10]{Result},$FFFFFFF9`, which is −7.
- **Same byte as Resist Magic's check.** The byte address is identical to the one at `$0053E12E` (packet :751), and `MODERN_SINGLE_SPELL_ABILITY_ARMS.resistMagic` already maps that check to the permanent `magicimmunity`. The merged evidence says the same: `Reference docs/Caster binary/F368.evidence.md`:111 and ledger row 20 at :182 read `if (sp = 69) and BU.magicimmunity {+$C6} then Result := SPTAlreadyHasAbility`. :221 and :243 say this check comes after the owner and occupancy tests, and the routine returns the last refusal written.
- **Spell record.** `[69]` is `SpellTypeGroup=1`, `EnchantmentID=30` in both builds. `CastingLocation` is 2 in base CoM2 (`CoM2 1.05.11 base/spells.ini`:1459-1462) and 6 in Warlord (`Warlord 1.5.12.9/spells.ini`:1766-1769). This matches `C01C_MODERN_SPELLS`.
- **No `Immunitycheck` dependence.** Group 1 is not in the tail's selected set (`F368.evidence.md`:209-212, and the "not selected" entry in row :221).
- **The row text was stale.** Its line numbers were from filing time. The three shared clauses had already been re-cut by the first run. The comment near line 7510 that still called the check unreconstructed is now replaced (see below).

## What was built

- **`Calculator/cast_execution.js`:**
  - New table entry: `magicImmunity: { slot: 69, field: 'magicimmunity', code: 'SPTAlreadyHasAbility', site: '$0053E2C8' }` in `MODERN_SINGLE_SPELL_ABILITY_ARMS`. I extended F369's table as the brief requires, not a parallel mechanism.
  - The [69] handler now returns `modernSingleSpellAbilityArm(key, permanent, admission)`, applied on top of `modernGroup1Admission`.
  - The coverage clause is now `{ implemented: true, evidence: withSingleSpellArmEvidence(..., modernC01cEvidence(version)) }`, so the evidence names F368.
  - Comments that said the check was unreconstructed are updated: the `modernC01cEvidence` header, the F348 sources note, the table header, the handler block, and the coverage clause.
- **What the check does, per build:**
  - An innate Magic Immunity (the permanent byte) refuses the [69] cast, and the template field still carries the ability.
  - A Magic Immunity byte that exists only on the calculated record does not refuse the cast.
- **Documentation:** `Reference docs/F279.4.migration-plan.md` C01.M row now reads "3 of 3 migrated" and has a "Qualified (2026-09-23b)" sentence. I also corrected the stale "No handler reads it yet (F348, C03.M)"; those handlers do call `modernCombatSpellEffectImmunityRefusal`, at `cast_execution.js`:6367 and :6447.
- **`TASKS.md`:** priority row 5 is deleted. The row had no body section.

## What was measured

**Modes across the whole corpus.** I ran a probe over all 1401 fixtures (2802 sides) before and after the change. 15 sides on 15 fixtures moved from flat to cast, and no expected value moved. The ones that moved:
- `magicImmunityGates{Weakness,BlackSleep,Shatter,Vertigo,WarpAttack}`
- `temporalTwistBypassesMagicImmunity`, `blackPrayerBypassesMagicImmunity`
- `destructionMagicImmunityCoM2`
- `hierophanyStrips{,Cast}MagicImmunityWarlord`
- `magicImmunityCast{MagicRanged,GatesWeakness}CoM2`
- `supernatural{Formula,MagicImmunityRanged}CoM2`
- `energyCannonDoomWarlord`

**Why so many moved.** A card that ticks `magicImmunity` states both the innate and the marked half. On every innate-plus-marked card, the admission log now shows `spell 69 refuses permanent magicimmunity (SPTAlreadyHasAbility, $0053E2C8)`, followed by the curse's own `$5C9D2D` refusal. I checked this for 9 of the fixtures.

**Ablations on the four fixtures with a marked-only or flat Magic Immunity:**

| Ablation | Fixture | Expected | Result under ablation |
|---|---|---|---|
| carrier term in `curseRefusedByImmunity` off | new `magicImmunityCastGatesMindStormFlatCoM2` (flat) | 10.000 | 7.000 |
| `c:magicImmunity:enchantment` body off | `magicImmunityCastMagicRangedCoM2` (cast) | 0 | 3.000 |
| same | `magicImmunityCastGatesWeaknessCoM2` (now cast) | 10.000 | 7.000 |
| [69] check off (handler returns the group-1 admission) | whole preset corpus | — | still green: the refusal cannot be seen in the numbers |

- **Structural pins.** With the check off, `derivation_stages` fails with "permanent BU.magicimmunity refuses the [69] cast with its own arm's reason". Reverting the cell to unqualified fails "a marked Magic Immunity runs on the cast path".

**Coverage moved, not lost.**
- `magicImmunityCastGatesWeaknessCoM2` used to be the only witness of the flat-path carrier term. It now runs on the cast path and witnesses the `$5C9D2D` read after region c.
- That run, group-13 Weakness, is not the F348 group-14 case, which stays flat.
- The new flat fixture `magicImmunityCastGatesMindStormFlatCoM2` carries the carrier term. It runs flat because group-14 Mind Storm on a card that may be Magic Immune stays flat.
- `identity.js`'s flat check for a marked Magic Immunity is narrowed to the DOS builds. The modern flat assertion it held is replaced by the cast-path assertions in `derivation_stages`.

## Test and fixture edits

- **`tools/unit_checks/derivation_stages.js`**, C01.M.c block:
  - it now expects cast mode and a qualified cell whose evidence names F368;
  - new cases: an innate-plus-marked card is refused with the check's reason, writes no flag and stays Magic Immune; a calculated-only byte is admitted.
- **`tools/unit_checks/identity.js`**: the marked Magic Immunity flat check now covers only `mom_cp_1.60.00`.
- **`Calculator/presets_immunities_and_abilities.js`**:
  - two fixture descriptions restated for the cast path;
  - one new fixture, `magicImmunityCastGatesMindStormFlatCoM2`, registered in `Calculator/test_tree.js`.
- **`Calculator/presets_warlord_effects.js`**: the notes on five `magicImmunityGates*` fixtures now name the native `$5C9D2D` refusal. The Shatter note's claim that the card runs flat was false after this change.

## Left unproven

- Where the binary's Magic Immunity cast stores its flag. `magicImmunity:marked` stays unverified, as the first run reported.
- The unmodelled script writers of `EncMagicImmunity` listed in the first report:
  - Warlord hero wards;
  - Power of Sorcery;
  - Mystic Surge draws, which the deliberate deviation excludes.
- Warlord `DisAbil.CAS`:68-70 reads `EncMagicImmunity`. I found it by text search and did not investigate or model it. Nothing in the calculator's modelled path reads it.

## Changed files

- `Calculator/cast_execution.js`
- `Calculator/presets_immunities_and_abilities.js`
- `Calculator/presets_warlord_effects.js`
- `Calculator/test_tree.js`
- `tools/unit_checks/derivation_stages.js`
- `tools/unit_checks/identity.js`
- `Reference docs/F279.4.migration-plan.md`
- `TASKS.md`
- `.reviews/C01.M.c/STATUS.C01.M.c.md`
- `.reviews/C01.M.c/C01.M.c.remainder.flow.svg`

**Diagram:** [C01.M.c.remainder.flow.svg](C01.M.c.remainder.flow.svg). The flat path and its carrier term, which F279.5 removes, are highlighted amber.

## Filings / notes (not written to TASKS.md)

- C13.a, C13.b and C13.c (TASKS.md priority rows 188-190 and their bodies) still say "Needs C01.M.c" / "scheduled after C01.M.c". That dependency is now met. The rule lets me delete only my own row, so I left their text alone. Category: documentation. Recommendation: remove the dependency wording when those rows are next edited.

## To close C01.M.c

1. Accept the move of the flat-path carrier witness from `magicImmunityCastGatesWeaknessCoM2`, which now runs on the cast path, to the new fixture `magicImmunityCastGatesMindStormFlatCoM2`? The new fixture adds one fixture, not a suite, and F279.5 retires it along with the flat path. Recommendation: yes.
2. Remove the now-met "Needs C01.M.c" wording from C13.a, C13.b and C13.c? Recommendation: yes.
3. The row is finished. No other decision is required.
