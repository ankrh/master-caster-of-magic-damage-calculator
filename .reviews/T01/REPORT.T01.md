# T01: Lava Smelter and Hillfort grants (modern)

Method C, 2026-09-22. No reviewer was launched.

## Outcome

**Finished.** All six T01 cells now run natively when their own inputs are the only ones on the card. Hero cards are the exception (see below).

- **Lava Smelter Weapon Immunity, Missile Immunity and Fiery Blade** are new to native execution. Before this row, a card stating any of them alone was never given the cast program, and a card that also stated Fiery Fury was refused by the domain.
- **Lava Smelter Resist Elements and Elemental Armor** were already native (F272.3). They now share T01's single scope helper; their behaviour is unchanged.
- **Hillfort** was re-sourced, which is a faithfulness fix and not only a migration:
  - **Before:** the control carried `calcKey: 'missileImmunity'`. The script's only calculated grant was therefore replaced by a permanent write at the `immunities` rank (`immunities:missileImmunity:marked`, UNVERIFIED, with the gap "no supported source reconstructs Hillfort writing Missile Immunity").
  - **Now:** it is its own key. It feeds a positioned calculated write, `d:hillfort`, in `UnitCalc.CAS` file order, and runs on both paths.
- **Hero cards stay flat.** The domain still refuses them ("hero constructor and equipment"). `lavaSmelterUpgradeRetrainHeroWarlord` is that case. B01.Mh/H01 own it.

## Cells and dependencies

- **The full T01 list has six cells.** Grepping the whole plan for `T01` finds six appendix rows and no others: `Reference docs/F279.4.migration-plan.md:644-648` (the five `lavaSmelter*` controls) and `:679` (`enchantment:hillfort`). All are W only. The only other mentions are the group row (`:141`, `:283`), the audit batches (`:434`, `:473`, `:478-480`) and the two status rows (`:22`, `:26`).
- **All seven dependencies are closed.** `N02.a.M`, `N02.b.M`, `N02.c.M`, `N04.M`, `T07.M`, `C08.M` and `C11.M` have no priority row in `TASKS.md`. `T07.M` and `C11.M` appear only in the F284.2 prose at `TASKS.md:546-548`, which is not a row.
- **Native status before this row**, from a census of every fixture side stating a T01 key (15 sides):
  - 4 sides ran native: the elemental Lava pair.
  - 11 sides were flat:
    - Weapon Immunity, Missile Immunity and Fiery Blade: the program was never selected, so every cell was "No implemented coverage".
    - Fiery Blade with Fiery Fury: "Outside shared cast closure: markedAbilities:lavaSmelterFieryBlade".
    - Hillfort: "The marked record write is preserved by flat execution; native cast request construction is not migrated".
    - The hero card: the hero domain.

## Claims re-derived from source

**Lava Smelter is a one-time write to the permanent record, made at creation. It is not a cast.**
- **The writes.** `CreateUnit.CAS:475-500`, the block inside `IF (ISBUILT(C,BLavaSmelter)=0) THEN { GOTO "NOLAVASMELTER"; }`, holds the five writes in order:
  - `SETSTAT(U,AWeaponImmunity,ABase,1)`
  - `SETSTAT(U,AMissileImmunity,ABase,1)`
  - `SETENCHANTMENTFLAG(U,EncResistElements,ABase,1)`
  - `SETENCHANTMENTFLAG(U,EncElementalArmor,ABase,1)`
  - `SETENCHANTMENTFLAG(U,EncFlameBlade,ABase,1)`

  Each is gated on the pair of ore accesses. `ABase=1;` is at `MASTER.CAS:985`, so each write goes to the base (permanent) record.
- **When it runs.** The script header reads "C - The city that produced the unit / U - The unit being produced" (`CreateUnit.CAS:1-3`), so the block runs once, when the unit is built.
- **The retrain entrance.** The Upgrade & Retrain entrance (`OverlandEndTurn.CAS:525-551`) makes the same five writes, each behind a skip if the unit already has the grant. It sits under `IF (BASEFANTASTIC(U)>0) THEN { GOTO "NOOUTLANDERUPGRADE"; }` (`:446`). That is the permanent-Fantastic gate the existing `lavaSmelterGrantSteps` applies.
- **Admission.** The only test is the city/ore fact, which is the control itself, plus that Fantastic gate. There is no spell record, no handler and no request. `unitCastRequests` returns nothing for all six keys, and a structural check asserts this.
- **Persistence.** The writes land on `BaseUnits[0]` through `pilot.prepare` (the `destination: 'BaseUnits[0]'` routine that runs template and training steps). Every recalculation's `modern.recalculate.baseCopyAndMerge` copies them. Nothing replays `CreateUnit`.
  - A structural check asserts exactly one applied `lavaSmelter:*` event per grant after a further `runModernRecalculation`.
  - The same check asserts that melee stays 1 + 3 = 4 and is not re-added.
- **Rust's reader.** `COSpell.CAS:727-745`, the `SRust` arm, clears nine permanent flags with selector 1, including `SETENCHANTMENTFLAG(TU,EncFlameBlade,1,0)` and the two elemental flags. It does not touch `AWeaponImmunity` or `AMissileImmunity`.
  - On the native path, an admitted Rust therefore removes the Lava Fiery Blade.
  - `rustClearsLavaSmelterFieryBladeWarlord` checks it. Rust's own −3 is at `UnitCalc.CAS:484-487`.
  - The native path gives 1. The flat path gives 4.

**Hillfort is a calculated write, repeated on every pass, in the late hook.**
- **The write.** `UnitCalc.CAS:999-1005` reads `: tactical effect of hillfort :`, then `IF (ISBUILT(C,BHillfort)=0) THEN { GOTO "NOHILLFORT"; }`. Inside `IF (W=D) %AND (GETSTAT(U,SCoX,1)>5) ... THEN {` it does `SETSTAT(U,AMissileImmunity,0,1);`. Selector 0 means the calculated record.
- **When it runs.** The block follows `!NOTFIRSTTURN!` (`:994`), so it runs on every turn, not only the first. It follows `IF (C<1) THEN { GOTO "ENDOFTACTICALCOMBAT"; }` (`:996`), so it applies to a tactical siege only.
- **Position.** It comes after Favored Terrain's terrain-module block (`:621`) and immediately before Fortification (`: tactical effect of fortification :`, `:1061`). `d:hillfort` sits between `d:favoredTerrain` and `d:fortification` in the Warlord chain.
- **What is not modelled.**
  - The rock formation (`:1007-1058`) is terrain.
  - `UnitCalcPre.CAS:1839-1844` (`: bonus for hillfort in strategic combat :`, +3 Defense and Missile Immunity) is strategic combat. It is not modelled, for the same reason Fortification's +4 variant is not (`stats_sequence.js` fortification comment).
- **Order against Hierophany.** Hierophany (`UnitCalc.CAS:1547`, "unit lose half of defense and lose all of its immunities") comes later in the same file, so it strips the Hillfort grant. `hillfortStrippedByHierophanyWarlord` (2.000) states this.

## What changed

- **`Calculator/cast_execution.js`**
  - Adds `WARLORD_T01_KEYS`, `warlordT01KeyInScope`, `warlordT01Evidence` and `WARLORD_T01_LAVA_PRODUCERS` (`:1408-1438`).
  - Selection: `warlordT01Domain`. The Lava pair left `elemental`.
  - Domain: one T01 skip clause replaces the Lava-pair clause.
  - Coverage:
    - `markedAbilities:<T01 key>` is implemented.
    - The three single-producer Lava training rows are implemented when marked and inert otherwise.
    - `step:d:hillfort` never blocks Missile Immunity's region-d row.
    - `lavaSmelter:` and `control:hillfort` were removed from `excludedProducer`.
    - The three marked-`missileImmunity` clauses (selection, domain, coverage) were narrowed to `magicImmunity`.
- **`Calculator/stats_sequence.js`**: the new step `d:hillfort` (`PROVENANCE[hillfort]` VERIFIED, `UnitCalc.CAS@span:7:8619d280...`).
- **`Calculator/stats_identity.js`**: deletes `immunities:missileImmunity:marked`, whose only feeder was Hillfort, and updates two comments.
- **`Calculator/stats_manifests.js`**: `immunities:missileImmunity:marked` is removed from all five chains, and `d:hillfort` is inserted before `d:fortification`.
- **`Calculator/steps.js`**: scope swap to match.
- **`Calculator/enchantments.js`**: Hillfort drops `calcKey: 'missileImmunity'`. The control id and saved-state key are unchanged.
- **`Calculator/stats_origins.js`**:
  - Missile Immunity loses its `immunities` row and both `control:hillfort` producers, and gains `step:d:hillfort`.
  - A new `hillfort` nonRecord row.
- **`Calculator/presets_buildings_and_machines.js`** and **`test_tree.js`**:
  - Two fixtures.
  - The `hillfortMeleeUnaffectedWarlord` vacuity note no longer cites the removed calcKey.
- **Comment corrections** where Hillfort was the example of a shared calc key: `Calculator/ability_gating.js`, `Calculator/combat_abilities.js`, `tools/unit_checks/ability_origins.js`.
- **`tools/provenance_verified_anchors.json`**: `rebind_provenance_anchors.js --write` added one key, `hillfort`. Nothing was removed or rehashed. The deleted step's citation was UNVERIFIED, so it had no entry.
- **`tools/unit_checks/derivation_stages.js`**: the T01 structural block (`:1915`).
- **`Reference docs/Stat derivation control census.md`**: the Hillfort rows, the new WS-HF row, and the WS-LS native note.
- **`Reference docs/F279.4.migration-plan.md`**: the completed-work rows.
- **`TASKS.md`**: priority row 33 deleted. The row had no body.

## What was measured

**Corpus census**, re-run after the change over the same 15 sides:
- 14 sides run native.
- 1 stays flat: `lavaSmelterUpgradeRetrainHeroWarlord.b`, a hero.
- Every authored result is unchanged.

**New fixtures** (both native; spreads generated by `generate_preset_stdev.js`):

| Fixture | Result | Discriminates |
|---|---|---|
| `rustClearsLavaSmelterFieryBladeWarlord` | B 1.000 | The permanent EncFlameBlade clear. Flat, and keeping the grant, gives 4. |
| `hillfortStrippedByHierophanyWarlord` | B 2.000 | Order: Hillfort before the Hierophany strip. After the strip it would give 0. |

**Mutations.** Each was applied, run over the preset corpus, and reverted:
- Rust's `EncFlameBlade` clear retargeted: `rustClearsLavaSmelterFieryBladeWarlord` fails (4 vs 1).
- `d:hillfort`'s `when` forced false: `hillfortMissileWarlord` fails (1 vs 0).

**Structural checks** (`derivation_stages`):
- Each of the six keys, alone, selects and qualifies with zero requests.
- The three Lava grants are written once, to `BaseUnits[0]`.
- `d:hillfort` writes `Units[0]` and never `BaseUnits[0]`, and it runs once per pass.
- A pass after a cleared calculated flag re-derives Hillfort from the copy.
- Chain order: after Favored Terrain, immediately before Fortification. No `immunities:missileImmunity:marked` entry remains.
- Recalculation replays no Lava write and does not re-add the +3.
- A permanently Fantastic unit refuses all three Lava writes.
- Lava Fiery Blade with Rust qualifies, and the published ability is cleared.

**Combinations probed, but not claimed qualified.** Each runs native now and matches the flat number:
- Lava Fiery Blade with Warlord combat Flame Blade: melee 8.0 in both modes.
- Lava Fiery Blade with Fiery Fury: the existing fixture `fieryFuryFieryBladeNoStack` is unchanged.
- Lava Missile Immunity with Hillfort: 0 in both modes.

## Left unproven or unresolved (not filled with defaults)

- **The flat path keeps the old readings.** Hillfort is now `d:hillfort` on the flat path too, so that half improved. The flat path still does not clear a Lava Fiery Blade under Rust (4, not 1). That path is the F279.5-owned temporary fallback, and it was not patched.
- **Hero Lava / Hillfort cards** stay flat (B01.Mh/H01). The legacy `lavaSmelter` selector (`COMPATIBILITY_ABILITY_KEYS`) is not a T01 key, so a card still stating it is refused by the domain and runs flat.
- **The two immunity grants land on the logical fields, not the UnitT member names.** They write `weaponImmunity` and `missileImmunity` on `BaseUnits[0]`. The end-of-pass `modern:nativeRecordProjection` maps them to `weaponimmunity` and `missileImmunity`. No modelled reader asks for the permanent member `weaponimmunity`. C12.M's Rebuild writes carry the same representation.
- **Hillfort's gates are the control.** The calculator has no city, side or position model, so `ISBUILT(C,BHillfort)`, `W=D` and the coordinate box are what marking the control asserts. There is no refusal case for Hillfort, because its block has no unit-side test.
- **Cross-group combinations** beyond Rust x Lava Fiery Blade are not claimed. That one is proven from `COSpell.CAS:727-745`. F279.5c19 (T01 -> C08), c20 (C08/C11/N02 -> T01) and c21 (N04/T07 -> T01) remain the audits of record.

## Noticed, not fixed (possible filings, not written to TASKS.md)

1. **The vacuity sweep does not run (other).** `tools/preset_vacuity_sweep.js` fails at load with `MODULE_NOT_FOUND` (its `require` at `:29`), so the instrument cannot run. Recommendation: file.
2. **The Rust tooltip is stale on the native path (documentation).** The last line reads "Not modeled: loss of permanent enchantments." (`enchantments.js:204`), but the native path does clear the nine flags. Recommendation: file with the next tooltip pass. The flat fallback still does not clear them, so the right wording depends on F279.5.
3. **Unused producer form (other).** No `stats_origins.js` row uses the `control:<key>` form any more, but the grammar comment and `PRODUCER_ORIGINS` (`tools/unit_checks/ability_origins.js`) still allow it. Recommendation: fold its removal into the next origin-table change; do not file on its own.

## Verification

Node v24.19.0.

- **`npm test`** passes:
  - citations: 530 formulas (455 verified, 75 unverified);
  - comment quotations: 0 missing (477 exact, 22 reflowed, 46 prose);
  - presets: 1,347 fixtures, 5,356 moment and 26,940 category comparisons;
  - node unit checks: 49,183 assertions.
- **`npm run citations`**: pass.
- **`node tools/comment_quotation_check.js`**: pass.
- **`node tools/test_list_audit.js`**: pass. Every test is accounted for in both directions.
- **`node tools/generate_preset_stdev.js --check`**: 0 lines would change.
- **`git diff --check`**: clean.
- **The diagram** parses as XML.
- **Not run:** the paused UI suites 5-12. The Hillfort control losing its calcKey is therefore unvalidated on the page: matrix properties, persistence and gating display.

## Visualization

[T01 Lava Smelter / Hillfort flow](T01-lava-hillfort-flow.svg) shows selection, domain and coverage, `pilot.prepare`'s permanent writes, the Rust clear, the per-pass `d:hillfort` write and its Hierophany strip, and publication. It marks what was removed in solid red and the F279.5-owned flat fallback in dashed red.

## To close T01

1. Accept that Hillfort is re-keyed from `calcKey: 'missileImmunity'` to its own `hillfort` key, which feeds the calculated `d:hillfort` write at its `UnitCalc.CAS` position, and that the pre-cast permanent `immunities:missileImmunity:marked` step is deleted? Recommendation: yes. It is the faithful fork. The step's only feeder was Hillfort, and its own citation recorded that no source supported it.
2. Accept that on the native path an admitted Rust removes a Lava Smelter Fiery Blade (`rustClearsLavaSmelterFieryBladeWarlord`, 1.000; flat 4)? Recommendation: yes. The `SRust` arm clears `EncFlameBlade` with selector 1, the record the `CreateUnit.CAS` grant wrote with `ABase`.