# F235 report

## Outcome

F235 is closed. Warlord Vampirism and Revenant now write permanent `EncUndead` in the bounded flat cast fallback before `a:baseCopy`. The subsequent region-c Undead normalization and all later record readers observe that write in source order. The late Vampirism repeat remains a separately documented region-d write whose result is visible on the next recalculation.

The flat fallback remains explicitly UNVERIFIED for successful outer cast admission and cast-to-recalculation scheduling. C06.M owns the complete qualified executor, G01.M consumes that timing, and F279.5d removes this migration fallback.

## Evidence and implementation

`Reference docs/Caster binary/F235.undead-write-timing.md` records the bounded source derivation: selector 1 is the permanent/base record, OLSpell writes Vampirism's flag, COSpell writes Revenant's flag, neither setter recalculates, and `RecalculateUnits` copies BaseUnits before region b/c/d readers. It also records the independent Power of Death writer and the missing outer caller extent.

The Warlord manifest positions the two assumed cast stores before `a:baseCopy`. Live `EnchantmentFlags.EncUndead` now gates region-c Undead normalization, classifier recovery, Eternal Night/Poor Vision, True Light, and Great Unbinding at each reader's own position. Great Unbinding's result is unchanged because its existing Vampirism/Revenant arms already covered these marks.

[Interactive function-call diagram](F235-flow.html) shows the store/copy/read flow and the planned migration-fallback removal.

## Numeric coverage

- `vampirismUndeadNormalizationEnablesDarknessWarlord`: source arithmetic is melee 1 + Darkness 1 + Blood Sucker 2 = 4, deterministic. Archived HEAD 54213db resolves 3.
- `revenantUndeadTakesTrueLightPenaltyWarlord`: melee 5 - True Light 1 = 4, deterministic; Death Immunity suppresses Death Touch. Archived HEAD 54213db resolves 5.

Both means are independently authored. Their generated SD values are 0. `node tools/generate_preset_stdev.js --check` reported only 543 already-stale entries in three unrelated preset files and no mismatch in `presets_warlord_effects.js`.

## Review

Method A used Claude Opus 5 at low effort, session `f4696a0d-81c8-4376-975c-4f8ee9600723`.

- Initial review: `REVIEW.F235.Claude.md`; the suggested Darkness region-b correction was rejected after checking `stats_sequence.js` and `Units.RecalculateUnits.pas`, and the resumed review acknowledged the error in `REVIEW.F235.Claude.followup.md`.
- The missing Power of Death evidence note and text encoding issue were fixed.
- Focused fixture continuation: `REVIEW.F235.Claude.fixture-followup.md`. It found the missed region-c Undead normalization reader. The live record gate was added and the fixture simplified to exercise the source path directly. No further finding remains.

## Verification

- `npm test`: passed; citations passed, preset corpus 1,252 fixtures / 4,976 comparisons / 25,040 category comparisons, and 36,552 unit assertions passed.
- Archived HEAD 54213db plus only the two new fixture definitions: both fixtures fail with the expected old values, 3 and 5.

## To close F235

None.
