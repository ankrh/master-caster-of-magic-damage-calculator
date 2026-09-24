**F351 is finished.** Commit `e4e3b59` on `main`.

**Validation:** all passed.
- `npm test` exited 0.
  - Citations: pass.
  - Provenance: 548 formulas (463 verified).
  - Quotations: 528 exact, 23 reflowed, 46 prose, 0 missing.
  - Presets: 1,425 fixtures, 5,668 comparisons, all passing.
  - Node unit checks: 50,992 assertions, all passing.
- `node tools/test_list_audit.js` is clean, and `git diff --check` is clean.
- UI suites 5–12 were not run because they are paused.

---

# F351 — Lord of Storm roster ability

Method C, no reviewer. Category: faithfulness.

## Outcome

Finished. Warlord `UNITS.INI` Custom2 now reaches the roster as a Lord of Storm ability. A custom card can state it too. `d:hurricane` reads it from the unit record, on both the flat path and the native path. `WARLORD_LORD_OF_STORM_TEMPLATES` and its G07.c refusal are deleted. Hurricane results change for Storm Giant, Air Elemental and Thunderbird.

## Claims re-derived

- **The stat:** `MASTER.CAS:1098` reads "SCustom=100 , Use 100-119 to read/write custom data to the unit". `MASTER.CAS:1100` reads "SLordOfStorm=101; Custom2, also using in UNITS.INI".
- **Which units carry it:** I searched the whole Warlord `UNITS.INI` myself. It has exactly three `Custom2` lines:
  - `:5553` in [193] Storm Giant
  - `:5589` in [194] Air Elemental
  - `:8236` in [279] Thunderbird

  The CoM2 `UNITS.INI` has none.
- **The reader:** `UnitCalc.CAS:554` (`!NOAETHERSURGE!+7`) reads `IF (GETSTAT(U,SLordOfStorm,0)>0) THEN { GOTO "NOHURRICANE"; }`. That is selector 0, the calculated record, and the test is `>0`, so the generator treats any positive value as the ability.
- **Other script uses** (none modelled):
  - `DisAbil.CAS:381` prints the "Lord of Storm" label.
  - `UnitCalcPre.CAS:795`, `:807` and `:1764` are the Eye of Storm writes (item power 86, `EncEyeOfStorm`). They come from hero equipment, which has no control.
- **Tooltip wording:** `HELP.TXT:5837-5840` says the unit is "completely immune to the effects of Hurricane."

### How Custom2 reaches the engine record

- **The loader, covered:** `F273.1e.reconstruction.md:494-526`. `LoadUnitsINI` loops `j=1..20` over the key `'Custom'+j` and stores each value at `M32[P+j*4+$6D0]`. Custom2 therefore lands at template `+$6D8`.
- **The copy, covered:** the nonhero `NewUnit` copy moves template bytes `$000..$783` (`:919-973`), which includes that field.
- **The SDK declaration:** `Typedec.pas:262` declares `custom : array[1..20] of integer` on `UnitT`. `Scripts.TXT:266-270` says that `GETSTAT` with B=0 reads current stats and B=1 reads the base unit.
- **Gap, not reconstructed:** no reconstruction under `Reference docs/Caster binary/` covers either of these:
  - the script interpreter's `GETSTAT` handler turning selectors 100–119 into `custom[S-99]`. Its address is unknown.
  - the per-recalculation copy of `custom` into the calculated `Units[]` record.

  The link from stat 101 to `+$6D8` therefore rests on the `MASTER.CAS` declaration, not on the binary. This is the same standard F251.3 accepted for Custom19 / Mechanical (`F251.3.golem-protection.md:19`). The script and INI are authoritative for this, so I implemented it.

## Implementation

- **`tools/generate_warlord_units_json.py`:** emits `Lord of Storm` when Custom2 > 0. I regenerated `Calculator/units_warlord.js` and `Unit rosters/Warlord mod units.json`; each changed only on 193, 194 and 279. I also regenerated `Unit rosters/CoM2 Warlord unit comparison.md`, which had gone stale. That brings in the F343 terrain-flag changes and a Create Undead tag-list change as well as Lord of Storm.
- **`Calculator/abilities.js`:** adds the `lordOfStorm` control in the Warlord subgroup, so version gating comes from the subgroup. A roster selection locks it; a custom card can state it. Tooltip: "Versions: Warlord / Hurricane does not affect this unit."
- **`Calculator/stats_identity.js`:** adds `lordOfStorm` to `POSITIONED_GRANT_FIELDS` as a template-only seed, the same as `waterWalking`.
- **`Calculator/stats_origins.js`:** a `lordOfStorm` template/control row, Warlord scope.
- **`Calculator/stats_sequence.js`:** the `hurricane` step now has `when: u => hurricaneActive && !u.lordOfStorm`.
- **`Calculator/cast_execution.js`:**
  - Adds `lordOfStorm` to `MODERN_CUSTOM_ATTRIBUTE_KEYS` and `MODERN_CAST_CUSTOM_RECORD_FIELDS`, so a stated value selects native execution and the field is required.
  - Seeds the native record from the flat seed and adds a coverage cell.
  - Deletes `WARLORD_LORD_OF_STORM_TEMPLATES` and the refusal.
- **`index.html`:** the Hurricane tooltip now says "Does not affect Lord of Storm units." It no longer lists that under "Not modeled".
- **Docs:** updated the G07.c row in `F279.4.migration-plan.md`, the census (three `ability:lordOfStorm` rows plus the Hurricane row), `JOURNAL.md`, and deleted the F351 row and body from `TASKS.md`.

## Fixtures and structural checks

New presets in `presets_fire_and_blessings.js`, registered in `test_tree.js`:
- **`hurricaneLordOfStormRosterWarlord`:** roster Storm Giant, magical ranged 18 at 30% + 20% = 50% against defense 0, gives 9.000 (sd 2.121). Without the skip it would be 5.4.
- **`hurricaneFireGiantControlWarlord`:** Fire Giant, which has no Custom2, magical ranged 13 cut from 50% to 30%, gives 3.900 (sd 1.652).
- **`hurricaneLordOfStormCustomWarlord`:** a custom card stating Lord of Storm, same unit as `hurricanePenaltySizeBreath`. Breath 2 at 100% plus melee 1 at 30% gives 2.300 (sd 0.458), against 1.700 for the existing fixture without the ability.

In the G07.c block of `derivation_stages.js`, I replaced the three refusal assertions. The block now checks:
- The roster's Lord of Storm ids equal the `UNITS.INI` sections with `Custom2 ≥ 1`. The test parses the INI itself, so it holds no second copy of the id list.
- A card for template 193 and a custom card both run native, skip the `hurricane` step, keep Ranged To Hit 100, and match the flat path.
- The same card without the ability does get the Hurricane step.
- A stated Lord of Storm selects native execution on its own.

**Mutation check:** I removed `&& !u.lordOfStorm` and both the roster fixture and the custom fixture failed (5.4 against 9.0, 1.7 against 2.3). The Fire Giant control and the existing Hurricane fixtures stayed green, as expected.

## Unproven or out of scope

- The unreconstructed `GETSTAT` selector 100–119 dispatch and the per-recalculation `custom` copy, described in the gap above.
- Eye of Storm (hero item power 86, and `EncEyeOfStorm` spreading to allies) is not a control.
- In the census, the definition-row count ("49 ability") and the `forester` / `mountaineer` / `waterWalking` rows were already stale before F351. I added only the `lordOfStorm` rows.

## Changed files

`Calculator/{abilities,cast_execution,presets_fire_and_blessings,stats_identity,stats_origins,stats_sequence,test_tree,units_warlord}.js`, `index.html`, `tools/generate_warlord_units_json.py`, `tools/unit_checks/derivation_stages.js`, `Unit rosters/Warlord mod units.json`, `Unit rosters/CoM2 Warlord unit comparison.md`, `Reference docs/F279.4.migration-plan.md`, `Reference docs/Stat derivation control census.md`, `JOURNAL.md`, `TASKS.md`, `.reviews/F351/STATUS.F351.md`.

`PROPOSALS.md` has an uncommitted change that was already in the working tree before this row; I did not stage it. I appended no proposal.

Diagram: [F351-lord-of-storm-flow.svg](F351-lord-of-storm-flow.svg). It marks the deleted stop-gap and the temporary whole-run flat fallback that F279.5 owns.

## Proposed new tasks (not written to TASKS.md)

- **A (binary reconstruction):** reconstruct the Caster.exe script `GETSTAT`/`SETSTAT` handling of selectors 100–119 and the recalculation copy of `UnitT.custom`. This would address-back Custom2 (F351), Custom19 (F251.3), Custom13 and Custom17. Recommendation: file, low priority. No result depends on it today.
- **B (documentation):** bring the census definition rows and count up to date for the Warlord terrain flags and Flying on CoM2. Recommendation: file, low priority.

## To close F351

Deferred to the sequence's `To close the sequence` block.

1. Accept Lord of Storm as a Warlord template control read by `d:hurricane`, backed by `MASTER.CAS`/`UNITS.INI` without a reconstructed `GETSTAT` dispatch? Recommendation: yes.
2. File A? Recommendation: yes, low priority.
3. File B? Recommendation: yes, low priority.
