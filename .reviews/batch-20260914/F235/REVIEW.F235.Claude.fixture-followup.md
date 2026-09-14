The fixture's numbers are right, but its explanation isn't. Current code gives 4.000 with SD 0, and code before F235 gives 3.000, both matching your runs. The number comes from a code path the engine doesn't take, and that path exists because F235 left one compiled reader of `EncUndead` unchanged. I checked this by reading source only; I ran nothing.

## Arithmetic under current code
1. `c:chaosChannels:flight` sets the race to Chaos (`stats_identity.js:637-640`). It runs before `c:undead` in the Warlord chain (`stats_manifests.js:465-466`).
2. `c:undead` only checks the `undead`/`animated` abilities (`stats_identity.js:663`), so a Vampirism mark leaves the race as Chaos.
3. At `c:darkness` (`stats_manifests.js:474`), `isDeathUnitAt` finds the unit through the Chaos Channels recovery arm. That arm needs Warlord (`isCoM2` includes it, `stats.js:130`), a Chaos Channel flag, and the new record `EncUndead` (`stats.js:299-300, 323, 954`).
4. Without Eternal Night the Darkness bonus is 1 (`stats.js:959-961`). The branch adds it because `atk > 0` (`stats_sequence.js:1873`), so melee goes 1 → 2.
5. Blood Sucker adds a flat +2 (`combat_fear_and_touch.js:226-227, 372`), giving **4.000**. A fixed 100% hit against Defense 0 means **SD 0**.
6. Before F235 the flag was false, and Chaos isn't Life, so Darkness added 0: 1 + 2 = **3.000**. That matches your archived run.

## Defects

**1. Medium: `c:undead` still ignores the record `EncUndead`** (`Calculator/stats_identity.js:663`)
- **Source:** the engine's Undead normalization is `if U.EnchantmentFlags[EncUndead] then U.race := 20; U.Fantastic := True; …` (`Units.RecalculateUnits.pas:1647-1660`, $0059FBD0). It runs in region `c` before Darkness and the classifier. `stats.js:938-939` already says `EncUndead` "implies the Undead normalization's own `RCDeath` write".
- **What the engine does:** the Vampirism store makes the race Death, which overwrites Chaos Channels' Chaos. The Death arm of Darkness then fires through the ordinary race check, not the recovery arm.
- **What the calculator does:** without Chaos Channels, a Warlord unit with a Vampirism or Revenant mark stays unaligned. It gets no Darkness bonus (and no Eternal Night doubling), and it still takes the Eternal Night enemy-resistance −1 (`stats.js:963-964`).
- **Why F235 owns it:** its brief is to find which compiled readers see the store. This reader was missed, and the report's claim that "each reader reads the resulting record flag at its own position" isn't true for it.
- **Fix:** gate `c:undead` on `u => !!u.EnchantmentFlags?.EncUndead || hasAbil(abilities,'undead') || hasAbil(abilities,'animated')`, or on `undeadEnchantmentFlagAt`. Then check that the race and Fantastic flag it writes don't double up with `applyVampirismEffects`/`applyRevenantEffects` at combat time. The report should also list this reader.

**2. Low: the fixture explains the result by the wrong mechanism** (`Calculator/presets_warlord_effects.js:575-577`)
- The description says "the classifier therefore recovers Death realm". Under the source, the Death race comes from the Undead normalization, so `ccFlight` isn't needed.
- The test only depends on the Chaos Channels recovery arm because of defect 1. Once `c:undead` is fixed, the 4.000 still passes, but through a different path than the description states.
- **Fix:** after fixing defect 1, drop `ccFlight` and describe the result as "Undead normalization sets Death race; Darkness raises melee 1 → 2; Blood Sucker +2 = 4.0". The before/after still holds, because code before F235 left that unit unaligned and gave 3.0.
- If you want to keep a recovery-arm case, it needs a later race overwrite, such as `c:noHealConversion`. That is a separate claim.

The fixture key name, `…SkipsEternalNightPoorVision…`, also no longer describes what it tests. The fixture uses `darkness`, not Eternal Night.

## Optional
- Once defect 1 is fixed, check whether any existing Vampirism or Revenant fixtures with Darkness, Eternal Night or death-realm effects change. The grep found none using Darkness in `presets_warlord_effects.js` other than lines 424 and 579.
