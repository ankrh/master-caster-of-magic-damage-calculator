**Outcome: finished.** On CoM2 and Warlord, a Mislead / Liability cast is now refused on a target whose calculated record has Death, Illusion or Magic Immunity. The F377 priority row and its body are deleted from `TASKS.md`.

**Commit:** `315db40` on `main`, not pushed. I did not touch `PROPOSALS.md`: its uncommitted change came from earlier in the sequence, and I added no proposal.

---

# REPORT.F377

**Outcome: finished.** On CoM2 and Warlord, Mislead / Liability [230] is now refused on a target whose calculated record has Death, Illusion or Magic Immunity. The check runs the target tail's T6/T8/T9, then `CombatSpellEffect`'s `$5C9C43`/`$5C9CA5`/`$5C9D2D`. Commit `315db40`.

## Claims re-derived from source

1. **The [230] record is the same in both builds on every field the admission reads.**
   - Base CoM2 `spells.ini`:3805-3821 (Mislead) and Warlord :4159-4175 (Liability) differ only in `Name` and `ResearchCost`.
   - Both have `SpellTypeGroup=16`, `CastingLocation=255`, `EnchantmentID=58`, `Death=True` (:3820 / :4174) and `Illusion=True` (:3821 / :4175).
   - Neither has a `NonMagic`, `Stoning`, `Fire`, `Cold`, `Poison`, `Corporeal` or `Missile` key.
   - So one record serves both builds, like `C03M_MODERN_SPELLS`. It is not per build like `C02_MODERN_SPELLS`.
2. **`CombatSpellEffect` casts [230].**
   - `F250.2.combat.reconstruction.md`:203 shows `GetSpellSaveModifier` special-casing `sp = 230` at `$5C9731`.
   - Its group gate `[4,12,13,14,16]` (:288-312) selects group 16.
   - Its generic conversion stores `SpellIDToUnitEnchantment(sp)` into the combat layer at `$5CA1F0`.
   - So the guards `$5C9C43` (Illusion; group 16 is not the exempt group 4), `$5C9CA5` (Death) and `$5C9D2D` (Magic; only group 14 skips it) all apply.
3. **The target tail selects group 16.** `modernUnitTargetTailImmunityRefusal`'s ladder {4, 13, 14, 16} follows F347 `$0053E60F..$0053E65A`. T6, T8 and T9 therefore apply, under CLAUDE.md's ruling that the `Immunitycheck` screen runs.
4. **No Warlord script handles the Mislead cast.** A grep of both builds' `.CAS` files finds `SMislead` only in AI/research scripts, `EnterGame.CAS`:93 and `MASTER.CAS`. Warlord `EnterCombat.CAS`:386 writes `EncMisfortune` on a separate path, not the unit-targeted cast.
5. **Before this change the handler asked none of these checks.** It asked only the calculated-Fantastic group-16 arm and occupancy (`cast_execution.js`, F272.6 loop). That matches F370's filing A.

## What was built

- **`Calculator/cast_execution.js`**
  - New `MODERN_MISLEAD_SPELL`: `{slot 230, group 16, enchantment 58, location 255, illusion true, nonmagic false, stoning false, death true}`, with a source comment.
  - Added as `mislead` to both arms of `modernSpellTable`.
  - The F272.6 handler for `mislead` now does four things in order:
    1. Keeps the Fantastic refusal and the occupancy refusal as before (occupancy now returns early).
    2. Checks the runtime `template.spells.mislead` against the record, and halts if they differ.
    3. Calls `modernUnitCurseImmunityRefusal` on the calculated unit.
    4. Refuses with reason `mislead is refused by <reason>`.
- **Fixtures** (`presets_protections_and_weapons.js`, registered in `test_tree.js` under Mislead/Misfortune):
  - `misleadRefusedDeathImmuneCoM2`
  - `misleadRefusedIllusionImmuneCoM2`
  - `misleadRefusedMagicImmuneCoM2`
  - `liabilityCastAdmittedWarlord` (the admitted control)
  - `liabilityRefusedIllusionImmuneWarlord`
- **Structural checks** (`tools/unit_checks/derivation_stages.js`, new F377 block, both builds):
  - Mislead runs in cast mode.
  - On a card with no immunity it is admitted and writes combat `EncMisfortune`.
  - On a Death-, Illusion- or Magic-Immune card it is refused with reason tail T6, T8 or T9 respectively.
  - A refused cast writes no `EncMisfortune` on the persistent combat layer or the calculated aggregate.
  - `modernCombatSpellEffectImmunityRefusal` refuses the same calculated record.
- **Tooltips:**
  - Mislead and Liability (`enchantments.js`) gain "Units with Death, Illusion, or Magic Immunity are unaffected."
  - Death Immunity (`abilities.js`) now says Black Sleep and Mislead/Liability casts fail.
  - Illusion Immunity (`abilities.js`) gains "CoM 2 & Warlord: Also blocks Mislead/Liability."
  - Magic Immunity (`abilities.js` and `enchantments.js`) gains "CoM 2 & Warlord: Also negates Mislead/Liability."

## Measured

The probe ran the attacker card atk 1 at certain hit against a Barbarian, in both builds.

| Card | Before (HEAD) | After |
|---|---|---|
| No immunity | 0.000 | 0.000 |
| Death Immunity | 0.000 (admitted) | 1.000 (refused) |
| Illusion Immunity | 0.000 (admitted) | 1.000 (refused) |
| Magic Immunity | 0.000 (admitted) | 1.000 (refused) |

- All standard deviations are 0, and every run is in cast mode.
- An innate Undead card gave 1.000 both before and after, because the calculated-Fantastic arm already refuses it. It does not tell the new checks apart, so it is not a fixture.
- **Ablation:** removing the `modernUnitCurseImmunityRefusal` call returns each refused fixture to 0.000; the "before" column above is that measurement. Removing only the tail test or only the `CombatSpellEffect` guard moves no number: both read the same calculated byte, and both gates select group 16 (as F370 found for Black Sleep). The structural checks pin which test answers.
- **Fixture key:** on Warlord the fixture must use the `liability` key. The preset key `mislead` is hidden on Warlord, so the mark never reaches the run.
- **Card halves:** the preset `magicImmunity` key sets both the innate and the marked half of the card. The fixture therefore does not separate the two; the structural block uses innate Magic Immunity only.

## Left unproven or unmodelled

- **The flat fallback still admits Mislead on immune targets.** `curseRefusedByImmunity` does not list `mislead` in either of its gated-curse lists. A modern Mislead run that goes flat because of some other unqualified input is unaffected by this change. F279.5 owns removing that path, so I left it alone.
- **The `mislead:combatSource` provenance is still UNVERIFIED** ("the direct Mislead/Liability caller and native combat store are bounded by F272.6"). Claim 2 points at the store (`$5CA1F0`). I did not change the provenance tag: that needs its own anchor work, and the combat-cast caller chain into `CombatSpellEffect` was not re-derived here.
- **The occupancy test also reads the permanent aggregate `EnchantmentFlags`.** F264.1's A6 arm reads only the overland and combat layers. This is outside F377's scope, and nothing moves on any modelled card.
- **Order of reasons:** Fantastic, then occupancy, then immunity, which is the engine's address order. Every refusal refuses, so the order affects only which reason is reported.

## Changed files

- `Calculator/cast_execution.js`
- `Calculator/presets_protections_and_weapons.js`
- `Calculator/test_tree.js`
- `Calculator/abilities.js`
- `Calculator/enchantments.js`
- `tools/unit_checks/derivation_stages.js`
- `TASKS.md` (F377 row and body deleted)
- `.reviews/F377/STATUS.F377.md`
- `.reviews/F377/F377.flow.svg`

## Verification (after the last edit)

- **`npm test`: exit 0.**
  - Citations: PASS, 547 formulas (462 verified, 85 UNVERIFIED); provenance tooling 41 assertions.
  - Quotations: 524 exact, 23 reflowed, 46 prose, 0 missing.
  - `preset_checks`: 1410/1410, 5608 comparisons.
  - `node_unit_checks`: 50595 pass.
- **`node tools/test_list_audit.js`:** "Every test is accounted for in both directions."
- **`git diff --check`:** clean (excluding `PROPOSALS.md`).
- The first run failed one tooltip-length check (Death Immunity line over 75 characters). I split the line and reran.

## Diagram

[F377.flow.svg](F377.flow.svg), at `C:\AI projects\master-caster-of-magic-damage-calculator\.reviews\F377\F377.flow.svg`. The changes are in green. The flat fallback that F279.5 removes is in amber dashes.

## Filings (not written to TASKS.md)

- **A. Verify the `mislead:combatSource` provenance against `CombatSpellEffect`'s generic store `$5CA1F0`,** and against the combat-cast caller chain into it. Category: **documentation**. **Recommendation: file, low priority.**

## To close F377

1. Accept one shared `MODERN_MISLEAD_SPELL` record for both builds, since the two `spells.ini` rows match on every admission field? **Recommendation: yes.**
2. Accept leaving the flat fallback's missing Mislead immunity refusal to F279.5, as F370 did for Black Sleep? **Recommendation: yes.**
3. File Filing A (verify the `mislead:combatSource` provenance against `$5CA1F0`) as a documentation row? **Recommendation: yes, low priority.**
