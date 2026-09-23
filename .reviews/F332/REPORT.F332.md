# F332 — one home for the modern overland cast keys

Method C, no reviewer. Category: other. Commit `0100fff`. **Outcome: finished; no behaviour
change.** Saved by the coordinator from the implementation agent's returned answer (the harness
refuses subagent report writes); content is the agent's, condensed.

## What the duplication was (re-derived)

Four statements in `Calculator/cast_execution.js`, covering both modern builds:

1. `modernOverlandCastKey(version, key)` (was `:1380`): hardcoded `bloodLust` (CoM2), `vampirism`
   (W), `sanctify`/`spiritLink`/`transmuteEquipment`/`endurance` (any modern), then `location === 1`
   in C12, C09C, C10B/C10C.
2. The `overlandRequested` candidate list in native preparation (was `:3835`), feeding the
   `incombat` seed; a key in (1) but not here would throw in `program.beforeRequest` ("overland …
   request cannot enter after the combat transition").
3. `MODERN_C09B_OVERLAND_CAST_KEYS = ['endurance']` (was `:913`), restating [123]'s location.
4. Inline sanctify/spiritLink/transmuteEquipment records in `template.spells` carrying
   `location: 1`.

CoM2 had the same duplication (endurance, landLinking, focusMagic, spellLock, bloodLust, destiny).

## Change

- New `modernSpellTable(version)` (module scope): the per-build spell table moved verbatim from
  `template.spells`; fresh object per call; throws on non-modern builds.
- `modernOverlandCastKey` = `isModernVersion(version) && modernSpellTable(version)[key]?.location
  === 1`: the single home is each record's own `CastingLocation`.
- `overlandRequested` derives from marked keys through the predicate; no own list.
- `MODERN_C09B_OVERLAND_CAST_KEYS` deleted; C09B loop and life-buff filter use the predicate.

## Evidence (`spells.ini` CastingLocation)

| Record | Warlord 1.5.12.9 | CoM2 1.05.11 base |
|---|---|---|
| [16] | Nature Link `2` (`:975`) | Land Linking `1` (`:683`) |
| [47] | Focus Magic `0` (`:1440`) | Focus Magic `1` (`:1141`) |
| [54] | Spell Lock `1` (`:1543`) | Spell Lock `1` (`:1241`) |
| [123] | Endurance `1` (`:2600`) | Endurance `1` (`:2271`) |
| [138] | Sanctify `1` (`:2821`) | Sanctify `1` (`:2489`) |
| [179] | Blood Lust `1` (`:3420`) | Blood Lust `1` (`:3083`) |
| [229] | Apotheosis `1` (`:4155`) | Destiny `1` (`:3801`) |
| [237] | Bloodlust `3` (`:4277`) | — |
| [257] | Vampirism `1` (`:4629`) | — |
| [264] | Transmute Equipment `1` (`:4745`) | — |
| [338] | Rebuild `1` (`:6024`) | — |
| [344] | Spirit Link `1` (`:6140`) | — |

Legend (W `:233-243`, base `:217-226`): "1 - Overland only." and "5 - Overland only. (same as 1)";
no modelled record uses 5, so `=== 1` kept.

## Measured

Scratch probe over all five builds, every `ENCHANTMENT_DEFS` key/calcKey and `ABILITY_KEY_ORIGINS`
key: seed set and request-context set identical before and after (CoM2: bloodLust, destiny,
endurance, focusMagic, landLinking, spellLock; W: destiny, endurance, rebuild, sanctify, spellLock,
spiritLink, transmuteEquipment, vampirism; DOS: empty). Only difference: the bare predicate no
longer returns true for CoM2 sanctify/spiritLink/transmuteEquipment, which no CoM2 caller passes.

## Noticed / unproven

- Base CoM2 ships Sanctify ([138], `MASTER.CAS:158`, `:445` `EncSanctify = 42`,
  `UnitAura.INI:14`); the calculator treats it as Warlord-only (`enchantments.js:190`). The replaced
  comment wrongly said base CoM2 ships none of them.
- `CAST_REQUEST_CHAINS` still orders the overland keys first by hand (an ordering ruling, left).
- Comments near `cast_execution.js:1176` and `stats.js:946` remain accurate.

## Changed files

`Calculator/cast_execution.js`; `TASKS.md` (F332 row and body deleted);
`.reviews/F332/STATUS.F332.md`; diagram [F332.flow.svg](F332.flow.svg).

## Verification

`npm test` (background, once) exit 0: presets 1,372, node unit checks 50,107, all passed.
`test_list_audit`, `npm run citations`, `comment_quotation_check` (0 missing) exit 0;
`git diff --check` clean. No new test or fixture.

## Deferred / possible filings

- Faithfulness investigation: base CoM2 Sanctify [138]'s modelled effect. Low confidence it matters.
- Alternative not taken: one declarative per-build spell registry generating the chain's overland
  prefix and handler installs; overlaps F333/F314; much larger. Not recommended now.

## To close F332

1. Treat `CastingLocation=5` as overland-only too? Recommendation: no (prose-only, nothing depends).
2. File the base CoM2 Sanctify investigation? Recommendation: no, unless the base cast roster is to
   be audited.
