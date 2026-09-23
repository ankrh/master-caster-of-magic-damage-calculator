# REPORT F337: Undead is only an innate property

**Outcome: finished.** Commit `fdd7768` on `main`, not pushed. The priority row and the `## F337` body are deleted from `TASKS.md` in that commit. Method C: no reviewer agents were launched. The harness refuses subagent writes of `REPORT.<ID>.md`, so this report is returned as text for the coordinator to save at `.reviews/F337/REPORT.F337.md`. The status file `.reviews/F337/STATUS.F337.md` is in the commit.

Diagram: `.reviews/F337/F337.flow.html`. It is a standalone HTML/SVG flow of the Undead path before and after the change. Removed parts are struck through in red. The flat whole-run fallback, which F279.5 will remove, is shown in amber.

## What changed

**Calculator (all five builds)**
- `Calculator/enchantments.js`: the Enchantments `Undead` definition is removed.
- `Calculator/stats_identity.js`:
  - The `undead:cast` step is removed from `permanentCastFlagSteps`. It was the one used by both the flat and the native paths.
  - `undead` stays in `POSITIONED_GRANT_WRITES`, but no step writes it any more. The record gets it only from the innate seed, and the comment now says so.
- `Calculator/cast_execution.js`:
  - The Undead cast handler, its admission (modern and DOS) and its write routine `undead.write` are removed. The same block now installs only Warlord Planewalking's `teleporting` handler. Its admission and write step are unchanged.
  - Four other places no longer mention a marked Undead: `conditionCast`, the `unitCastDomain` skip, the `castMarks` clear and the ledger coverage entry.
  - The T04 Pneuma Reactor test now treats a unit as Undead when it is innately Undead or marked with Revenant or Vampirism.
- `Calculator/stats_manifests.js`: `buffs:undead:cast` is removed from all five stat chains, and `undead` from all five `CAST_REQUEST_CHAINS`. The Revenant ordering comment is rewritten.
- `Calculator/steps.js` and `Calculator/stats_origins.js`: the `buffs:undead:cast` scope entry and the `buffs` origin row are removed. The `template` row stays.
- `Calculator/ability_gating.js`, `mergeAbilitySourceHalves`: a key in the marked half now halts unless an enchantment definition names it. Before, it fell back to the innate definition, which is how a marked `undead` could merge. The comments listing keys that both lists name were rewritten to the measured set.
- `Calculator/dos_stat_schedule.js`: when rebuilding a Specials plan, `dosSpecialsSourcePlan` now drops the innate Undead declaration. It no longer creates a marked `undead` and then sets it to false. Both do the same thing.

**Page layer (saved state and share links)**
- `Calculator/ui_state.js`: new `migrateRetiredMarkedUndead`, run in `applyState`. Both localStorage restores and share links go through it. For each side:
  - If the old `<side>Abil_enchantment_undead` is `true` and the card is Custom, it becomes the innate `<side>Abil_undead = true`. Custom is decided the way `applyFullState` decides it: `'custom'`, or an id not in that version's roster.
  - On a roster card the old value is dropped, because the roster record owns the innate control.
  - The old id is removed in every case.
- `Calculator/ui_matrix_properties.js`: when the matrix loads its saved state, a row named `enchantment_undead` is dropped, since the matrix has no innate abilities. The retired-row set was renamed to `retiredSideRows`.

**Presets**
- `enchantment_undead: false` is removed from three fixtures, because the key no longer exists: `blackSleepRefusedByCalculatedUndeadWarlord`, `vertigoRefusedByCalculatedUndeadCoM2` and `trueSightAdmittedBesideCalculatedUndeadWarlord`.

**Checks**
- `tools/unit_checks/identity.js`:
  - The identity-projection probe now runs Undead as an innate probe, like Clergy.
  - The per-version marked-Undead cast test is replaced. For each version, innate Undead must choose native execution, convert the identity to Death/Fantastic, and have a `c:undead` reader but no `undead:cast` write. It must also produce no cast request and no Undead handler.
  - A marked `undead` must now halt with the merge error.
  - The ordered-realm inputs put Undead in the innate half.
- `tools/unit_checks/derivation_stages.js`:
  - The Undead immunity probe uses innate Undead.
  - "Undead + Revenant" is now innate Undead + marked Revenant, where the one request, Revenant, is admitted.
  - The "Vampirism then Undead refused" ordering block is deleted, because its subject (the Undead request) no longer exists. The Vampirism package checks just before it still show that Vampirism alone produces Undead.
- `tools/unit_checks/resolution_steps.js`: the "Undead conversion" EncMagic case uses innate Undead.

**Reference docs**
- `Reference docs/F279.4.migration-plan.md`: the `enchantment:undead` row is removed from the ownership table of live controls.
- `Reference docs/Stat derivation control census.md`: the `enchantment:undead` rows are removed, and the two combined rows now list `ability:undead` only.

## Claims re-derived
- **Which half each preset used.** Measured with a scratch census over `presetToCardState` for every fixture. Before the change, `presetAbilityValues` (`Calculator/card_state.js:1221-1236`) put a fixture's `undead: true` on both the innate uiKey `undead` and the enchantment uiKey `enchantment_undead`, unless the fixture stated `enchantment_undead`.
  - 32 sides set both halves; 3 set the innate half only (the three with `enchantment_undead: false`).
  - All 35 are custom sides; none is a roster side reached through `applyPresetEnchantmentOverlay`.
  - After the change all 35 are innate-only. So "move each to the innate control" happened without editing any fixture's ability map.
- **The retired half moved no preset.** I ran the same fixtures on a detached worktree at HEAD `bae4f96` and on the working tree.
  - Before the change, every run in cast mode shows the marked Undead request as `undead:false`, refused because the innate seed already filled the carrier.
  - After the change the request is simply gone. Execution mode, other admissions, `liveRace` and `abilities.undead` are identical for all 35 sides.
  - The flat-mode sides (the five Darkness/Eternal Night ones) also match.
- **Innate seeding covers what the cast wrote.** Modern: `EncUndead: !!seed.undead || !!value.innateAbilities?.undead` (`cast_execution.js`, `prepare`). DOS: `mutations: (dosSeed.undead || dosInnate.undead) ? 0x20 : 0`. `c:undead`'s gate (`undeadConversionGate`, `stats_identity.js:538`) reads `EncUndead`, `mutations & UM_UNDEAD`, or the merged innate `undead`.
- **The real Undead producers are unchanged.** `vampirism:undeadCast` and `revenant:undeadCast` stay in `permanentCastFlagSteps`, and their handlers still reuse them. The Blood Lust, Animated and Black Channels Undead writes were never part of this path.

## Validation
- `npm test` (one foreground run, exit 0):
  - citations: PASS
  - provenance audit: 547 formulas (462 verified, 85 UNVERIFIED), down by the removed UNVERIFIED `undead:cast`
  - comment quotation check: 0 missing
  - `preset_checks`: 1405/1405, `allPassed: true`
  - `node_unit_checks`: 50558 assertions, `allPassed: true`
- `node tools/test_list_audit.js`: every test is accounted for in both directions.
- `git diff --check` over my files: clean. The only whole-tree warning is the user's uncommitted `PROPOSALS.md`, which I did not touch.
- **Migration, headless only.** A scratch probe loaded `migrateRetiredMarkedUndead` from `ui_state.js` with a stub roster:
  - custom card with the mark ticked → innate `true`
  - roster card with the mark ticked → dropped, innate left as saved
  - an id not in the roster → treated as custom
  - mark unticked → dropped
  - no old id → unchanged
- **Not validated on the page.** The entry point `applyState`, the DOM restore in `applyFullState`, the matrix storage load and share-link import are all page code. The Playwright suites (TESTS.md entries 5-12) are paused, so none of this was exercised in a browser.

## Left unproven / notes
- **A flat versus cast difference remains, now only for innate Undead.** On the flat path, `grantedAbilities.undead` comes from the seeded record field. On the cast path it comes from the native carrier (`stats.js:3332-3338`). The two agree for every preset. The flat path belongs to F279.5.
- **`Reference docs/Engine verification evidence.md:579`** still describes a 2026-09-23 measurement on a "marked Undead (native)". That wording was already stale (C01.M.c later added `c:undead:immunities`), and the dossier's open item is not mine, so I left it.
- **Undead tooltips.** None mentions the retired control, so none was changed. The innate tooltip ("Unit becomes a fantastic Death creature…") is unchanged.
- **Pre-existing stale comments, fixed in passing.** The old `ability_gating.js` comment said nine keys are named by both lists. Measured over 228 definitions and 215 calc keys, seven are: fear, holyBonus, immolation, invisibility, magicImmunity, resistanceToAll, teleporting. `missileImmunity` had already left with T01. I rewrote those comments to the measured list, or to wording without a count. Only comments changed, no behaviour.

No new TASKS rows to file. No proposals appended.

## To close F337
1. On a **roster** card, the migration drops an old ticked marked Undead instead of turning it into innate Undead, following the ruling that the roster locks the innate control. The alternative is to carry it into the locked innate control, which would contradict the roster data. Keep the drop? **Recommendation: yes.**
2. On a **custom** card, an old ticked marked Undead becomes innate Undead, following the ruling that Undead is a template input on a custom unit. The alternative is to drop it there as well. Keep the conversion? **Recommendation: yes.**
3. `mergeAbilitySourceHalves` now halts on any marked key that no enchantment definition names; before, it fell back to the innate definition. Only `undead` is affected in the current definitions, and every suite passes. Keep the stricter halt? **Recommendation: yes** (the fail-loud rule in the project contract).
