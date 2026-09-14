I found no blocking or high-severity defects in F235. The timing claims check out against the Warlord scripts, the change stays inside the flat fallback, and qualified cast execution is not widened. I only read and searched files; I ran no tests. The pass figures you gave (preset checks and unit checks) are your evidence, not mine.

## Confirmed against sources
- **Selector:** `Scripts.TXT:603-611` says `SETENCHANTMENTFLAG U,F,B,X` with `B=1` writes the base unit, and does not trigger a recalculation. So `(TU,EncUndead,1,1)` is a durable base write.
- **Citations resolve to the right lines:**
  - `OLSpell.CAS!NOTVAMPIRISM!-5` is line 834 (label at 839). The block is behind only `SP<>SVampirism`.
  - `COSpell.CAS~SRevenant+1` is line 654.
  - `UnitCalc.CAS!NOVAMPIRISM!-7` is line 1245. It is gated on `EncVampirism,0`.
- **Readers read the current unit (index 0):**
  - Eternal Night Poor Vision: `UnitCalcPre.CAS:1354`.
  - True Light: `UnitCalcPre.CAS:1523`.
  - Great Unbinding: `UnitCalcPre.CAS:1368`.
  - Death Mastery lists the three flags as separate terms: `UnitCalcPre.CAS:1594`.

  All of these run in the same pass before late `UnitCalc`. The claim "the next pass sees the cast write, not the late repeat" holds.
- **Position:** both new steps are in `buffs`, and `stats_manifests.js:393` puts them ahead of `a:baseCopy` and `a:modernEnchantmentMerge` (line 421).
- **Not widened:** the qualified first loop only selects phases `a`–`e` (`cast_execution.js:674`), so these `buffs` steps never enter qualified execution.
- **All call sites updated:** `grep` shows every former constant use now calls the function with `u` (`stats.js:293, 323, 328, 986, 1020, 1141`). No bare function reference is left behind, which would have always counted as true.
- **Great Unbinding:** `stats.js:1145-1146` already includes the `revenant` and `vampirism` marks, so routing the flag through the record changes no result, as the report says.
- **Tests actually test the flag:**
  - Eternal Night uses a magic-type ranged attack. Vampirism's own transfer only reads thrown, fire and lightning channels (`stats_sequence.js:2064-2066`), so the ranged gain can only come from the Undead flag.
  - The True Light comparison is Revenant with and without True Light. A non-Death unit without the flag would get 0, so the check depends on the flag.
  - Both are added to the existing `runCreateUndeadRecordChecks` Warlord branch, so suite cost is small. I have no requests for more tests.

## Minor findings
1. **Low – the report says the Darkness readers are in region `c`** (`Reference docs/Caster binary/F235.undead-write-timing.md`, the paragraph on `RecalculateUnits`). `stats.js:974` describes the Darkness block as region `b`, ahead of the region-`c` conversions. Only the classifier is in region `c`. The timing conclusion doesn't change, since both come before late `UnitCalc`, but the placement is inconsistent. **Fix:** write "compiled region `c` `IsDeathUnit` classifier; Darkness in region `b`", or check the Darkness location and use one wording in both places.
2. **Low – Power of Death's `EncUndead` write is not mentioned.** `COSpell.CAS:631` writes `SETENCHANTMENTFLAG(TU,EncUndead,1,1)` with the same selector, and I found no Power of Death input in `Calculator`. The report says "the two known base-record stores", which reads as if these are the only Undead writes. **Fix:** add one sentence saying that write exists and is out of F235's scope, so no later owner assumes the list is complete.
3. **Low – the report file shows mojibake.** It displays as `F235 â€" Warlord…`, which is a UTF-8 em dash decoded wrongly. **Fix:** check the file's encoding, or replace the dash with plain ASCII.

## Optional
- The provenance gap text for both steps is accurate, and keeping them UNVERIFIED is correct: the outer caller schedule (the `MG-time` gap) and admission remain unproven.
- The flow HTML matches the report. It shows the late repeat as reaching the readers only on a later pass, and it names F279.5d and C06.M as owners.

## Gaps I couldn't close
- **Runtime behaviour:** I couldn't confirm the calculated record always has an `EnchantmentFlags` object when these steps run. If it didn't, `u.EnchantmentFlags.EncUndead = true` would throw. Your reported unit-check pass, including the new "applied" trace checks, covers this for the tested fixture.
- **`Units.RecalculateUnits.pas`:** I didn't re-read it for the copy → merge → `UnitCalcPre` → region `c` → `UnitCalc` order. I relied on the existing verified provenance at `cast_execution.js:268` and the comments in `stats.js`.
