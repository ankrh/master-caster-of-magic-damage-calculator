**Outcome:** finished. **Commit:** `7e168ef`. **Validation:** `npm test` exited 0: preset corpus 1413/1413, node unit checks 50752 assertions, 0 failures. `test_list_audit`, `npm run citations` and `comment_quotation_check` (0 missing) pass, and `git diff --check` is clean. The page rendering is not validated because the UI suites are paused.

---

# REPORT.U02 — Matrix globals now use the card's version rule

**Category:** other. **Method:** C (no reviewer). **Diagram:** `.reviews/U02/U02-flow.svg`

## Outcome

The matrix now uses the card's own version rule for every global: in its property list, when it reads a value, and when it draws a row. That rule is `globalEnchantmentAllowedForVersion` in `Calculator/ability_gating.js`. The ten globals the matrix offered but the card does not (True Light on CoM1 and CoM2, Hurricane and Pox on 1.31, 1.60, CoM1 and CoM2) are no longer offered.

## What was checked, and against which source

- **The card's rule.** In `Calculator/ability_gating.js:95-113`, True Light is offered on the MoM versions and Warlord only. Chaos Conjunction and Blazing Eyes are modern-only. Hurricane and Pox host are Warlord-only. Darkness, Chaos Surge, Wall of Fire, Warp Reality, the two ranged controls and Node aura are offered everywhere. An unknown id halts.
- **The matrix before this change.** `ui_matrix_properties.js` (at HEAD `a8934f4`) filtered its property list on `rangedOnly` and a matrix-only `modernOnly` flag. The reader and the row drawing checked only `modernOnly`. Only Chaos Conjunction and Blazing Eyes (added by F339) carried that flag. The plan's claim about this was confirmed. The live list of mismatches was worked out again from the code, and the new check prints it: exactly the ten cells named above. Chaos Conjunction and Blazing Eyes already agreed with the card.
- **Measured: these offers changed numbers.** A scratch probe ran every roster record through the derivation with the global set to false, then true, on each affected version:
  - Hurricane and Pox changed the output for 73 of 184 records on 1.31 and on 1.60, 101 of 192 on CoM1, and 113 of 194 on CoM2.
  - True Light changed 113 of 194 on CoM2 and 0 on CoM1.

  The changes come from the whole-run execution selection. An active context key outside the covered domain sends the run to the old flat path. For example, the 1.31 Catapult's derived `weapon` changes from `magic` to `normal`. So a matrix row the card would hide could move a number, which breaks INV-2. The card never did this, because `applyGlobalVersionGating` clears these values.

## Changes

`Calculator/ui_matrix_properties.js`:
- **Removed** the `modernOnly` flag from `MATRIX_GLOBAL_DEFS`. The version comes from the card's rule instead, stated once in a comment.
- **Property list:** `matrixPropertyCandidates('global')` keeps the ranged-mode filter and then asks the card's rule.
- **Reader:** `matrixGlobalValue` returns the global's off value when the version withholds it. It now halts on a key that no global names; before, it returned `null`. All callers pass known keys. The off values were written out twice and now live in one new helper, `matrixGlobalOffValue`.
- **Drawing:** the row filter in `renderMatrixPropList` moved into a new function, `matrixPropertyRowShown(box, row, version)`, so Node can check it. Global rows use the ranged-mode filter and the card's rule. Side rows are unchanged (`abilityVersionGated` and the armor-quality check).
- F339's shape is replaced by this one shared mechanism rather than duplicated. The F339 check for Blazing Eyes on DOS still passes.

`tools/unit_checks/card_state_projection.js`: a new `runMatrixGlobalAvailabilityChecks` joins the existing matrix-reader checks. No new suite. For every version and every global, with a saved enabled row, it checks four things:
- the property list offers the global exactly where the card's rule allows it;
- the reader returns the saved value where allowed and the off value elsewhere;
- the row is drawn exactly where allowed;
- `matrixGlobalsForSide` equals what `applyGlobalVersionGating` would make of it.

It also asserts the exact list of 16 cells withheld under the card's rule (the ten above plus the six Chaos Conjunction and Blazing Eyes cells on DOS). It covers the restore policy and the halt on an unknown key.

**Mutation probes (the new checks fail when the fix is broken):**
- Removing the reader's gate is caught (the F339 check trips first).
- Changing the property-list filter to test only Blazing Eyes is caught ("offers global 'chaosConjunction' in mom_1.31").
- Making the drawing check always true is caught ("draws a saved 'chaosConjunction' row in mom_1.31").

Reference docs:
- **`Reference docs/Stat derivation control census.md`:** the matrix column for True Light, Hurricane and Pox now matches the card's. The discrepancy paragraph is rewritten, and it notes that the checkpoint pair counts predate U02.
- **`Reference docs/F279.4.migration-plan.md`:**
  - the line-80 sentence now says the matrix's global descriptors use the card's version rule;
  - the U02 row is marked done;
  - the F279.5a audit paragraph now says .5a re-checks that the ten removed cells stay unoffered;
  - the ownership rows now read `global:trueLight` 131,160,W; `global:hurricane` W; `global:poxHost` W.

`TASKS.md`: the U02 priority row is deleted. U02 had no body.

## Restoration policy (chosen and recorded)

A saved global row for a global the active version withholds is **kept unchanged**. It is not drawn, it is read as the off value, and it comes back when a version offering it is chosen. This policy is recorded in the comment on `matrixGlobalValue`.

Why this fits CLAUDE.md's rule ("ignores a control id this build no longer has, but halts on a value outside the set its control offers"):
- The id still exists in this build, and a `true` is a value the control offers in the versions that have it. So neither ignoring nor halting applies.
- Whether a global is offered depends on the version. The version belongs to the card state, and switching version never rewrites the matrix state.
- `loadMatrixPropertyStateFromStorage` runs without a version to test against, so a version-dependent drop or halt at load time would be unsound.
- Side enchantment rows are already handled the same way (`matrixEnchantmentValue`, F258.1).

The unknown-id half of the rule still holds: the drawing skips rows with no matching global.

## Left unproven or deferred

- Page rendering (the drawer drawing, the property search, opening a cell writing to the card DOM) is not validated. It goes through the same three checked functions, but the UI suite is paused.
- **Existing gap, not introduced here:** the matrix restore does not check saved *values* (for example a Node aura value not in its list, or a number outside min/max). The number field's commit path also accepts out-of-range integers, so adding a halting check at load would first need that entry path fixed. Filing this is offered below.
- **Stale counts in the census:** the checkpoint (`Stat derivation control census.md` ~line 354) was already stale before U02. It gives 12 global rows and "ten MATRIX_GLOBAL_DEFS rows", but F339 made those 13 and 11. Its 758 pair count still includes U02's ten removed pairs. I annotated rather than recounted; F279.5a re-enumerates anyway.
- **Rows that still mention U02:** F279.5a (priority row 23 and body line ~1225: "U02 availability", "including U02's matrix-only availability cells") and F279.5d (body line ~1291: "F279.5a/U02"). Per the brief, I did not edit them. Both still read correctly as audit scope, but the U02 dependency is now met.
- **Seen while probing, not investigated:** for the same 1.31 Catapult input, the native path and the flat fallback derive different `weapon` values (`magic` vs `normal`). No current page path now reaches that difference through a withheld global. It belongs to F279.5's audit of the flat path.
- `PROPOSALS.md` has an uncommitted change I did not make. It was not staged.

## Possible filings (for the closing block)

- **F-new (faithfulness/other):** make the matrix restore check its values, as CLAUDE.md requires. Saved global and side rows with a value outside their control's set should halt, and the number field's commit path should stop accepting out-of-range integers. Recommendation: file.

## To close U02

1. Keep the restoration policy: a saved row for a version-withheld global is kept, hidden and read as off, not dropped or halted on. Recommendation: **yes**.
2. File the value-checking task for matrix restore above as a new TASKS row (category: other). Recommendation: **yes**.
3. Should F279.5a and F279.5d stop listing U02 as a dependency now that it is done? This is deferred to the sequence close, because the brief bars editing other rows. Recommendation: **yes**, and keep F279.5a's check that the removed cells stay unoffered.
