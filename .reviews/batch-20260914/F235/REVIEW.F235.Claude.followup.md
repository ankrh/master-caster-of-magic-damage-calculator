My earlier Darkness finding was wrong, and the fix you applied for it has put a new error into the report. Everything else holds up: the other two fixes are correct, and I found no arithmetic or isolation error in either fixture.

## New defect, caused by my earlier finding
**Low: the report now puts the Darkness reader in the wrong region.** `Reference docs/Caster binary/F235.undead-write-timing.md:17` says "the Darkness reader is in region `b`". Darkness is actually `c:darkness` in every chain, including Warlord (`stats_manifests.js:474`, `steps.js:418`). It also reads `isDeathUnitAt`, the region-`c` classifier helper (`stats.js:954, 990`).

My earlier citation, `stats.js:974`, is the comment for the Eternal Night Poor Vision exemption, not for Darkness. Your original wording, "classifier and Darkness readers are in region `c`", was correct.

The timing conclusion doesn't change, since both regions run before late `UnitCalc`. But the report now contradicts the manifest.
- **Fix:** put back "the compiled `IsDeathUnit` classifier and Darkness readers are in region `c`".
- **Same paragraph, line 18:** it still says "all three" but now names four readers. Say "all of these".

## The other two fixes
- **Power of Death:** resolved. `COSpell.CAS!POWEROFDEATH!-3` points to line 631 (label at 634), the `SETENCHANTMENTFLAG(TU,EncUndead,1,1)` store.
- **Title dash:** resolved. Line 1 is plain ASCII.

## Fixtures
**`vampirismUndeadSkipsEternalNightPoorVision`** (`presets_warlord_effects.js:574`): expected 7.000, and the claims are correct.
- The Poor Vision gate reads `undeadEnchantmentFlagAt(u)` (`stats.js:984-986`), which follows `UnitCalcPre.CAS:1351-1357` (Ranged −2).
- Blood Sucker adds a flat +2 damage per damaging outcome, Warlord only (`combat_fear_and_touch.js:226-227, 365-373`). So ranged 5 + 2 = 7, and with the −2 it would be 3 + 2 = 5.
- Vampirism's strength transfer only reads thrown, fire and lightning channels (`stats_sequence.js:2064-2066`), so it can't touch Magic ranged.
- Eternal Night Darkness changes attack, defense and resistance through the Death arm at `c:darkness`. The ranged volley isn't affected, and the expected 7 leaves no room for any other change.

**`revenantUndeadTakesTrueLightPenalty`** (`presets_warlord_effects.js:642`): expected 4.000, and the claims are correct.
- True Light's Death arm now reads the record flag (`stats.js:1020`), so melee 5 becomes 4 against Defense 0.
- Revenant forces Death Touch 0 onto the melee record (`combat_effects.js:246, 294-298`), and the defender's Death Immunity blocks that rider, as the description says. The attacker isn't Life, so True Light's +1 arm doesn't fire, and `res:5` doesn't enter melee damage. The one-point difference therefore comes only from the True Light reader.

**"Old code yields 5"** is plausible for both fixtures, but I only partly checked it. The `undead: true` that the two spells grant is added in `normalizeCombatUnit` (`combat_effects.js:231, 246`), and `combat.js:30-31` calls that after stats are derived. The old stat-time flag read `hasAbil(abilities,'undead'|'animated')` from `outlanderDerivation.abilities` (`stats.js:237`). I didn't trace how the preset runner passes `abilities` into that map (my grep of `tools/preset_checks.js` found no `markedAbilities`), so I haven't confirmed that the old flag was false for these marks.

**TEST_TREE:** each key sits in its spell's group (`test_tree.js:959, 1200`), and both fixtures exist.

**`derivation_stages.js:1308-1313`:** only the trace ownership checks remain, and no numeric assertions are left over.

## Optional
- **Blank line:** `derivation_stages.js:1313` has a stray blank line before the closing brace.
- **Assertion messages:** they say "before recalculation", but the checks only confirm `status === 'applied'`. The manifest order (`stats_manifests.js:393` vs `421`) is what proves the position, so the messages could just say "stores permanent Undead".
- **Fixture descriptions:** "reading the old eager flag set" and "the old eager flag set" are vague. "Before F235, the Poor Vision and True Light gates ignored the cast mark" would describe it better.
