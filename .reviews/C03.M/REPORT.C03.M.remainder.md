# REPORT.C03.M (remainder, sequence 2026-09-23b)

**Outcome: finished.** Mind Storm now runs natively on a target with calculated Magic Immunity, on both modern builds, and all ten C03.M cells qualify. I deleted the C03.M row from `TASKS.md`; it had no separate body.

- **Commit:** `ae50a6f` on `main`, not pushed. Method C.
- **`PROPOSALS.md`:** the user's uncommitted entry is untouched, and I added no proposal.
- **This report:** the harness blocks subagent report writes, so the coordinator saves this text as `.reviews/C03.M/REPORT.C03.M.remainder.md`.
- **Diagram:** [C03.M.remainder.flow.svg](C03.M.remainder.flow.svg), at `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\C03.M\C03.M.remainder.flow.svg`. Deleted code is red, the new call is green, and the flat path F279.5 will remove is amber.

## Claims re-derived from source

1. **The Mind Storm spell row.** Base CoM2 `spells.ini`:1419-1433 and Warlord `spells.ini`:1726-1740 are both `[67] Mind Storm`: `SpellTypeGroup=14`, `CastingLocation=255`, `EnchantmentID=14`, `Illusion=True`.
   - Neither row has `NonMagic`, `Cold`, `Fire`, `Poison`, `Corporeal`, `Stoning`, `Death` or `Missile`; the next line is `[68]`.
   - No `.CAS` script outside the AI files names `SMindStorm`. The hits are `AIRes.CAS`, `AISSpell.CAS` (for example Warlord :979-983) and `MASTER.CAS` in each build.
2. **The tail reaches [67] and T9 refuses it.** `F347.evidence.md`:106-120:
   - The ladder is `g in [13, 14]`, among others, so group 14 is selected.
   - T9 reads `if Units[u].magicimmunity and not SpellTable[sp].Nonmagic then Result := SPTHasImmunity`. It has no group exemption.
   - F347:187-188 says this "holds for all four spells in both builds".
   - F368:207 says "Every id reaches `$0053E5FF` when no guard fires".
   - F368:76 lists slot 67 only in the enemy arm A2, which a curse satisfies by construction.
3. **`$5C9D2D` skips group 14.** `modernCombatSpellEffectImmunityRefusal` tests `spell.group !== 14`, quoting `F250.2.combat.reconstruction.md`:288-312. So on a Magic-Immune target, T9 is Mind Storm's only refusal.
4. **The ruling.** CLAUDE.md says the immunity screen "is assumed to run … so a target's calculated Magic and Illusion Immunity refuse the spells whose target tail reaches them".
5. **F348's claim checks out against the code.**
   - `modernUnitCurseImmunityRefusal` (`cast_execution.js`) calls the tail, then the guards.
   - Before this change, its predicates' only callers were the C03 coverage clause and the C03 handler's error text (grep over `Calculator/`, `tools/` and `Reference docs/`). The C02 callers were already gone after F348.
   - Both predicates are now deleted and nothing references them.
   - The C03 records state none of the T1–T7 flags, so the helper's halt on those flags cannot fire for them.

## What changed

- **`Calculator/cast_execution.js`:**
  - The C03 handler calls `modernUnitCurseImmunityRefusal`. The group-14 throw is deleted.
  - The C03 coverage cell is always `implemented: true`, citing F347 through `modernC03Evidence`.
  - `modernC03ImmunityCheckDependent` and `modernCalculatedMagicImmunityMayStand` are deleted.
  - The C03 header comment is corrected.
- **`Calculator/stats_identity.js`:** the `PROVENANCE[mindStorm:cast]` gap text now names T9 under the ruling instead of "pending".
- **Fixture text:**
  - Vacuity notes for `magicImmunityGatesMindStorm`, `illusionImmunityGatesMindStorm`, `magicImmunityGatesVertigo` and `magicImmunityGatesWarpAttack` (`presets_warlord_effects.js`).
  - The description of `vertigoRefusedByCalculatedUndeadCoM2` (`presets_curses_and_undead.js`).
- **`tools/unit_checks/derivation_stages.js`, C03 block.** The old flat-selection and forced-halt checks are replaced. On both builds, for Mind Storm, Vertigo and Warp Resist, on an innate and on a marked Magic-Immune card, the check asserts three things:
  - the card runs in cast mode;
  - the request's admission is refused with reason "tail T9";
  - no flag is written to either layer.
  The direct-helper assertions that `$5C9D2D` skips group 14 are kept.
- **Reference docs:**
  - `Engine verification evidence.md`, D40 item 4.
  - The C03.M row of `F279.4.migration-plan.md`, which now says all ten cells are qualified.

## Retiring a test: the flat-path carrier witness moved

- **The claim:** the `EncMagicImmunity` carrier term in `curseRefusedByImmunity` (`stats_identity.js`) refuses a curse on the flat path. C01.M.c made `magicImmunityCastGatesMindStormFlatCoM2` its only witness.
- **Why it had to move:** that card now runs natively, and would give the same 10.000 through T9.
- **The fix:** I added `charmOfLife: true` to that fixture. That cell is owned by G05 and still unqualified, so the card stays on the flat path.
  - Probe: with the mark, both sides are flat and the result is 10.000.
  - Ablation: with the carrier term off, it drops to 7.000.
  - Charm of Life only raises the attacker's HP, and the expected value is unchanged.
- **The claim is still covered by the same fixture.** It will have to move again, or be retired, when G05 qualifies Charm of Life. F279.5 retires it anyway along with the flat path.
- **The native side:** `magicImmunityGatesMindStorm` (CoM2, innate Magic Immunity) now runs natively and is the numeric witness of T9 for [67].

## Measured

- **Probe over about 110 Mind Storm, Vertigo, Warp, Magic Immunity, Marionette and Hierophany fixtures:** all match their expectations. The two Mind Storm Magic Immunity fixtures moved from flat to cast.
- **Ablation, T9 off in `modernUnitTargetTailImmunityRefusal`:**
  - `magicImmunityGatesMindStorm` goes from 10.000 to 7.000;
  - `magicImmunityRefusesWeaknessCastWarlord` goes from 10.000 to 7.000;
  - `sanctaBasilicaMagicImmunityStripsWeaknessWarlord` goes from 8.400 to 4.800.
- **Ablation, carrier term off:** `magicImmunityCastGatesMindStormFlatCoM2` goes from 10.000 to 7.000.
- **No fixture's expected value changed.**
- **A consequence to be aware of:** every modern C02/C03 curse row is selected by the tail, so in those handlers `$5C9C43` and `$5C9D2D` now refuse nothing the tail hasn't already refused. That matches the engine, which runs both. The guards themselves are still covered by the direct-helper assertions.
- **Not checked by ablation:** I did not re-run the structural block with the old helper swapped back in to confirm it goes red. The claim that it would rests on reasoning: the old helper can never produce a "tail T9" reason.

## `marionetteRegionBGrantDoesNotRefuseMindStormWarlord` (H01.b)

Not affected. It still runs flat because of its other unqualified cells, and still gives 0.800 (probed).

H01.b's re-expectation to about 2.000 rests on the region-b Illusion Immunity being on the calculated record when Mind Storm is admitted. That refusal comes from T8 or `$5C9C43`, and this change leaves both alone, so the filing and the H01.b row text stay valid as written.

## Verification (after the last code edit)

- **`npm test`: exit 0.**
  - Citations PASS: 548 formulas, 462 verified and 86 UNVERIFIED.
  - Provenance tooling: 41 assertions.
  - Quotations: 523 exact, 24 reflowed, 46 prose, 0 missing.
  - `preset_checks`: 1402/1402, 5576 comparisons.
  - `node_unit_checks`: 50623 pass.
- **After the `TASKS.md` edit:** `npm run citations` and `comment_quotation_check` were re-run, with the same results.
- **`node tools/test_list_audit.js`:** "Every test is accounted for in both directions."
- **`git diff --check`:** clean, excluding the user's `PROPOSALS.md`.

## Left unproven

- What each caller of `ValidUnitSpellTarget` does with a nonzero result (D40 question 1). The ruling covers this.
- Tail tests T1–T7 are not modelled; F370 owns them. The C03 records state none of their flags.

## Changed files

- `Calculator/cast_execution.js`
- `Calculator/stats_identity.js`
- `Calculator/presets_immunities_and_abilities.js`
- `Calculator/presets_warlord_effects.js`
- `Calculator/presets_curses_and_undead.js`
- `tools/unit_checks/derivation_stages.js`
- `Reference docs/Engine verification evidence.md`
- `Reference docs/F279.4.migration-plan.md`
- `TASKS.md` (C03.M row deleted)
- `.reviews/C03.M/STATUS.C03.M.md`
- `.reviews/C03.M/C03.M.remainder.flow.svg`

## Filings

None new. The previous run's filing 1 is already H01.b's row text and still holds.

## To close C03.M

1. Accept moving the flat-path carrier witness by adding a marked Charm of Life to `magicImmunityCastGatesMindStormFlatCoM2`, instead of retiring the claim now? It will need to move again when G05 qualifies Charm of Life, and F279.5 removes it with the flat path. **Recommendation: yes.**
2. The previous report's question 3 (accept the Magic Immunity source test's over-reach) no longer applies, because that predicate is deleted. Withdraw it? **Recommendation: yes.**
