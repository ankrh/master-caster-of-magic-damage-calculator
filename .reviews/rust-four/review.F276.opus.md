# Method A review: F276 (Warlord Rust request-time targeting)

I found no critical defects. The main requirements are met: the call order, the spell rows and the calculated-record read at request time. There is one medium code defect, one medium reporting defect and three low ones.

**What I checked and found correct:**
- **Spirit Link order:** generic overland store, then local recalculation, then the OLSpell script (Fantastic latched once in `clearOverlandSource`), then the cleanup recalculation.
- **Apotheosis order:** the 14 `RemoveNormalUniteffects` stores, then the extra `$5C4F00` local pass, then the shared `$5C5032` pass, then script/tail and cleanup. The 12 overland fields and the experience/level stores match `F276-source.raw.md` byte for byte.
- **Spell rows:** slots 88/16/83/255, 229/15/57/1 and 344/1/95/1 match `spells.ini` (lines 2047, 4143, 6129).
- **Group 15 reads the permanent record:** this matches F264.1 (evidence line 19), so the Apotheosis refusal is correctly sourced.
- **Rust admission:** exactly one read of calculated `Units[0].fantastic`, with no recursive or filtered `deriveUnitStats`.
- **Fixture:** `apotheosis:true` maps to `calcKey: 'destiny'` (`enchantments.js:101`), so the Spirit Link + Apotheosis witness really tells the two records apart.
- **Card projection:** both new witnesses are checked to reach cast mode from card state.
- **Level encoding:** `'normal'` for ALevel 1 follows the existing convention.

## Defects

### 1. Medium: the Rust store also clears weapon material, unconditionally
- **Where:** `Calculator/cast_execution.js`, `rust.write` (patch lines 279–284).
- **Problem:** the store writes `weaponMaterial = 'normal'` next to `CombatEnchantmentFlags.EncRust`. In `COSpell.CAS:726–745` the material and flag clears come from the script, run after the store, and only happen on a resistance roll (`GetStat(TU,SResist,0)-3` against `RND(10)`, with a Fate Mastery reroll). The pointer `F250.2.combat.reconstruction.md` does not cover a material write.
- **Impact:**
  - The qualified path credits a roll-dependent script effect to the native store, earlier and deterministically.
  - It copies the flat `rust:material` approximation into the cast path, which the "no mixing flat/cast" requirement forbids.
  - It quietly takes over part of F242's permanent-clear scope.
- **Fix:** the store should write only `EncRust`. Either leave the material clear to F242, or put an explicitly UNVERIFIED approximation under `modern.cast.script` that names the missing roll and F242 ownership. If fixture equivalence depends on this write, say so in the report.

### 2. Medium: the report overstates validation and does not break down the outcome classes
- **Where:** `.reviews/rust-four/REPORT.F276.md:27–28` and lines 15–25.
- **Validation claim:** the report says `npm test` passed with 36,198 Node assertions. You say the full Node run was still pending at review launch, and `STATUS.F276.md` records no completion. Mark Node as pending until the log shows it passed.
- **Outcome classes:** the requirement asks for both historical classes and the remaining fallback to be listed. The report gives two witnesses and a list of families. It does not say how many of the 1,485 "stops landing" and 632 "starts landing" cases now run qualified, nor how many stay on the flat fallback. The deleted TASKS.md section (patch lines 759–787) was the only place those counts were kept.
- **Fix:** add a short table per class with qualified-now / flat-fallback counts or named families, or say explicitly that the census was not re-measured.

### 3. Low: new store steps are missing scope and provenance registration
- **Where:** `Calculator/steps.js:128–137`.
- **What's missing:** the patch registers the `destiny:permanent:*` and `spiritLink:script:*` steps, but not:
  - `buffs:spiritLink:overlandSource`
  - `buffs:destiny:overlandSource`
  - `debuffs:rust:combatSource`
  - the 12 `buffs:apotheosis:clear:*` steps
  - `buffs:apotheosis:experience` and `buffs:apotheosis:level`

  The equivalent existing stores are registered (`buffs:holyWeapon:combatSource` at `steps.js:156`, `buffs:sanctify:overlandSource` at `:345`).
- **Missing markers:** `apotheosis:clear:*` and both `*:overlandSource` steps also have no `STAT-FORMULA`/`PROVENANCE` markers.
- **Impact:** `stepVersionScope` throws for unregistered IDs (`steps.js:650–656`) if any trace or scope consumer resolves them, and the provenance ledger leaves these writes out. Citations passed, so today nothing seems to resolve them. I could not confirm that by running anything.
- **Fix:** register the IDs as `SCOPE_WARLORD` and add markers that point to `F276-source.evidence.md` and `F250.2.overland-store`.

### 4. Low: the Destiny permanent copies are incomplete and can fail silently
- **Where:** `Calculator/cast_execution.js:649–666`.
- **Missing write:** `Units.RecalculateUnits.pas:852–856` writes race, Fantastic, supernatural, `experience := 0` and `level := 1` in that order. The inserted copies have no experience write.
- **Silent failure:** each copy spreads `selected(...)[0]`. If that step is ever absent, the spread yields a step with no `apply` instead of an error.
- **Fix:** add `destiny:permanent:experience` in executable order, and throw when a template step is missing.

### 5. Low: the Rust caster is a hidden request parameter
- **Where:** `unitCastRequests` (patch line 18) and the admission (patch line 293).
- **Problem:** `caster: 1` is hardcoded for Rust only, while `external.caster` stays 0. Nothing traces where this "enemy caster" comes from, and the admission read log (length 2) does not show it.
- **Fix:** either read the caster through `read('external', …)` with an explicit enemy-caster field, or document the convention with provenance. Update the reads-length assertion to match.

## Optional suggestions (not defects)
- **Unmodelled script store:** `OLSpell.CAS:495` `SETSTAT(TU,SMultiLabel,1,14)` sits inside the same `BASEFANTASTIC` block. Note it as an unmodelled store beside the "six writes" comment.
- **Unused Spirit Link step:** `emitSpiritLinkStep: castMode` emits a buffs-phase `spiritLink` res+2 step that no cast routine selects (`firstLoop` takes phases a–e; `pilot.prepare` takes template/training). Drop it or explain why it is needed.
- **Unmodelled re-set:** `UnitCalcPre.CAS:33–38` sets the base overland `EncSpiritLink` flag back to 1 on overland recalculations for the active player. That would undo the script's clear before combat. It doesn't change the numbers here, but it affects the "overland source already occupied" check for any later Spirit Link request, so record it as a closure boundary.
- **Tests:** don't add a new suite. The existing `derivation_stages` checks and the fixture corpus can hold experience and scope-registration assertions.

## What I could not verify
- I only read files; I ran no tests. Node completion is unconfirmed.
- I did not re-derive `RecalculateUnits` or the F250.2/F273.1f continuation extents. I relied on the existing reconstructions.
- I did not check that the spread `stats_identity` `destiny` step writes race 19 and Fantastic.
- I did not trace `F250.2.combat.reconstruction.md` to confirm that the combat store writes `CombatEnchantmentFlags` at location 255.
