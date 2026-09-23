# REPORT.E02.a — Base CoM2 Doom Mastery starting-input boundary

**Outcome: finished.** Category: decision. Method: C. Commit `90c35ee`. No calculator code, controls, fixtures or `PROPOSALS.md` entries were changed. The E02.a priority row is deleted from `TASKS.md`. This run supersedes the earlier blocked attempt (`f5867a7`), whose report and diagram are kept.

## Decision

A stated `cc*` mark (`ccDefense`, `ccFlight`, `ccFireBreath`) carries the complete unit record that base CoM2 Doom Mastery creation writes. No Doom Mastery input and no deliberate deviation are needed. Two conditions apply:

- C04.M must put the mark in the layer the helper writes: `BaseUnits.OverlandEnchantmentFlags`.
- C04.M must attempt the marks ahead of every other modern cast request, including `destiny`.

The Doom Mastery global decides only where that write falls in the sequence. Chaos Channels (CC) comes before every cast. CC then Destiny is also the only cast order in which the two effects coexist, so one ordering serves both a Doom Mastery origin and a cast origin.

## Claims re-derived

1. **Creation call.**
   - `Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS`:21 reads `IF HASGLOBAL(W,GEDoomMastery) THEN { APPLYCHAOSCHANNEL U;}`, with `W=CITYOWNER(C);` at :5.
   - Before that call the script writes only `EncMagic`, `EncMithril`, `EncAdamant` and `EncOrihalcon` (:7-19). The `ALevel` block follows it (:23-32).
   - `CoM2 helptext.TXT`:982: "All newly created normal units … mutated … the same as if Chaos Channels had been cast on them."
   - Among the base scripts, `GEDoomMastery` appears elsewhere only in the AI scripts `AIRes.CAS` and `AISSpell.CAS`.
2. **The writer** (`Reference docs/Caster binary/F346.evidence.md`, re-read, not re-derived):
   - `@Spells@ChaosChannelsEffect` writes exactly one byte of `BaseUnits.OverlandEnchantmentFlags[33|34|35]` and nothing else.
   - It does nothing if any of the three base overland CC bytes is already set.
   - Otherwise `Random(3)` is redrawn until the outcome is allowed:
     - Flight is excluded when base `flying` is set.
     - Breath is excluded when base `firebreath > 0`.
     - Breath is excluded when base `ranged > 0` and `CCRangedFBAllowed = 0`; `MODDING.INI`:439 sets it to 0.
   - The script command, the overland cast and the combat cast all call this same routine.
3. **Inputs at creation.**
   - Lines :7-19 write none of the fields the helper reads.
   - A grep of `Unit rosters/CoM2 unit data/UNITS.INI` finds no enchantment-flag key.
   - So the helper reads the template's `flying`, `firebreath` and `ranged` with all CC bytes clear, and its do-nothing guard cannot fire.
4. **Admission.**
   - Creation bypasses `ValidUnitSpellTarget`, the engine's spell-target check.
   - Its two Chaos Channels (spell 93) refusals cannot fire over the creation domain:
     - base `Fantastic` (−4) is always false, because by the CLAUDE.md city-build ruling "Fantastic units cannot be built in a city";
     - no calculated CC flag (−6) is set before :21.
5. **Position.**
   - Chaos Channels is overland-only: `spells.ini` [93] `CastingLocation=1` at :1817. Its `SpellTypeGroup=5` is at :1816. So a cast of it also precedes every combat request.
   - Destiny (`spells.ini`:3800-3801, group 15, location 1) writes base `Fantastic` during recalculation (`Caster binary/Units.RecalculateUnits.pas`:852-853).
   - The group-15 check (`F347.evidence.md`, arm A3) and Chaos Channels' own −4 refusal (F346 `$0053DD65`) both read base `Fantastic`.
   - Result: CC cast after Destiny is refused; Destiny after CC is admitted, because CC writes no base `Fantastic`.
   - The existing fixtures `ccFireBreathOverridesDestinyCoM2`, `ccDefenseOverridesDestinyCoM2` and `ccFlightOverridesDestinyCoM2` (`Calculator/presets_fire_and_blessings.js`:793-815) state exactly that pair. They are C04.M's case that tells the two orders apart.
   - Group 16 (Shatter, Mislead, Possession) checks the calculated `Fantastic`, which CC changes. All three are combat casts (`CastingLocation` 255/254), so they come after an overland-only CC either way.
6. **The draw.** A mark states which allowed outcome was drawn, the same kind of statement a cast mark makes. An outcome the helper excludes cannot be reached from either origin. This is unlike Mystic Surge's unbounded draws (E02.b), so no deviation is needed.

## Dependencies F346 left open

- **`@Scripts@Run` after `$590B60`** (whether the script command recalculates the unit): the decision does not depend on it. The record is the same either way. It could matter only for a cast admitted before the next recalculation, and the calculator has no such history. No filing recommended.
- **Combat caller `$5CB1A1`**: it cannot be reached for spell 93 with the shipped `CastingLocation=1`, in both builds; Warlord's `spells.ini` [93] also gives 1. No filing recommended for E02.a.

## Measured

- A scan of `Caster.exe` (md5 `540c22db…`) for fixed-offset reads of `GlobalEnchantments[12]` (displacement `$89AF7`) found one hit, `$56AC25`, in `@Aioverlandspell@AISelectOverlandSpell`. The scan is **not exhaustive**: it also missed the known `GECrusade` read. It is supporting evidence only. The decision rests on the creation record, not on the absence of other readers.
- Scratch script: `…/scratchpad/ge_scan.py`, not committed.

## Left unproven (recorded in D39)

- Whether any `ValidUnitSpellTarget` arm specific to Destiny or the other overland spells reads state that CC changes. F346 and F347 skipped those arms.
- Whether `ValidUnitSpellTarget` is the admission check for overland casts at all. F346 found `SpellEffect` does not call it on the supplied path.
- Which engine callers run the `CreateUnit` hook. The city-build ruling covers the domain.
- Warlord's creation hook, which sets three generic flags and then calls the helper, produces a different record and is outside this row.

## Changed files

- `Reference docs/Engine verification evidence.md`: D39 gains an "E02.a decision" block.
- `Reference docs/Stat derivation control census.md`: row SC-Q (:694) and line :1504 were stale ("flag-choice body is unreconstructed") and now point to D39.
- `Reference docs/F279.4.migration-plan.md`: row C04 (:162) points to D39.
- `TASKS.md`: E02.a priority row deleted. The filing-summary sentence now reads "decision for E02.c".
- `.reviews/E02.a/STATUS.E02.a.md`: three new status lines.
- `.reviews/E02.a/E02.a.decision.svg`: new diagram, see below.

The current flat-path handling of the marks is unchanged. Today they are read directly, with no layer, no admission and no helper exclusions, and all three can be combined (`stats_identity.js` CC steps, `stats.js`:333). That path is scheduled for C04.M migration and F279.5 removal.

## Visualization

[E02.a.decision.svg](E02.a.decision.svg) shows both write paths into the one helper, the recalculation, the Destiny ordering argument, and the recommendation for C04.M. It highlights the flat path that F279.5 will remove.

## Verification

- `npm run citations`: PASS (539 formulas, 458 verified; tooling 41 assertions; 0 deprecated line citations). The first run failed on four `CreateUnit.CAS :N` line citations I had written; I rewrote them as text anchors and the rerun passed.
- `node tools/comment_quotation_check.js`: 509 exact, 22 reflowed, 46 prose, 0 missing.
- `node tools/test_list_audit.js`: every test accounted for in both directions.
- `git diff --check`: clean. The SVG parses as XML.
- `npm test` was not run. This is a documentation and evidence change only, per TESTS.md's documentation rule.
- The working-tree change to `CLAUDE.md` is the user's and was not staged.

Outcome: finished; commit `90c35ee`; citations PASS, comment_quotation 0 missing, test_list_audit clean, diff check clean, npm test not run (docs only).

## To close E02.a

1. Accept the decision: stated `cc*` marks carry the base CoM2 Doom Mastery creation record, with no Doom Mastery control and no deviation? Recommendation: **yes**.
2. Should C04.M put the modern `cc*` requests in the base overland layer, attempt them ahead of every other modern request (including `destiny`), and admit them using the helper's exclusions plus the two spell-93 refusals? Recommendation: **yes**.
3. Should C04.M check the unproven spell-specific `ValidUnitSpellTarget` arms (Destiny and the overland group) before claiming the CC-first order is inert? Recommendation: **yes** (inside C04.M, no separate row).
4. File a Method B row for `@Scripts@Run` after `$590B60`, or for the combat caller `$5CB1A1`? Recommendation: **no**. Neither affects this decision, and `$5CB1A1` cannot be reached for spell 93 with shipped data.
