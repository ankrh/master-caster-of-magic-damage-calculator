**F339 is finished.** Commit `c2a4325` on `main`, not pushed. `PROPOSALS.md` was already modified before I started; I left it unstaged.

**Validation:** `npm test` passes (390 s, one foreground run). The browser UI suites are paused, so nothing on the page side was run in a browser.

---

# REPORT F339 — Blazing Eyes / Chaos Embrace to the globals frame

Method C, 2026-09-24. No reviewer was launched.

## Outcome

**Finished.** The two per-card controls are gone:
- `blazingEyes` (CoM2) and `chaosEmbrace` (Warlord) are replaced by one number box in the globals frame, **`blazingEyes`: the number of wizards holding the global, 0 to 14**.
- The matrix offers the same count as a global setting, on CoM2 and Warlord only.
- Old saved states, share links and saved matrix settings are migrated.
- The fixtures that used the old controls moved, and three new fixtures were added.
- The F339 priority row and task body are deleted from `TASKS.md`.

## A count, not a checkbox (G08 decision 1 superseded)

G08 decision 1 was "keep a per-card checkbox".
- I found no recorded answer to it. It appears only as question 5 in the closing block of `.reviews/SEQ-2026-09-22/REPORT.SEQ-2026-09-22.md:48`. No later merge or filing commit records a ruling on it (I checked `git log` from `fc12ad0` to `2f1bd26`).
- The user then approved F339 in conversation. Its body says the engine applies the block "once per wizard holding the global, whoever owns the unit". It also added the globals-frame rule to `CLAUDE.md`.
- So no explicit user decision binds the checkbox. The contract prefers the version that matches the game, so I modelled the count. Question 1 below asks you to confirm it.

## What I re-checked in the sources

**How the engine applies it.** `Caster binary/Units.RecalculateUnits.pas:1890-1898` ($005A1E16..$005A1F12):
- `if IsChaosUnit(i) then for j := 0 to inferred_LastWizardIndex_DataBlockByte3 do if Wizards[j].GlobalEnchantments[GEBlazingEyes] then … if U.doomgaze = 0 then Inc(U.doomgaze, 3) else Inc(U.doomgaze, 1)`.
- There is no owner test. `IsChaosUnit` (`Caster binary/Q31.evidence.md:34-39`) checks only the unit's race, or Chaos Channels plus Undead.
- So with N holders, a unit with no Doom Gaze ends at N+2, and a unit with Doom Gaze d ends at d+N.

**Chaos Embrace is the same global.** This rests on the F338 census (`Globals-frame control census.md:59-62`) and `.reviews/G08/REPORT.G08.md`. I did not re-open these three files myself:
- Warlord `spells.ini` [227] "Chaos Embrace" keeps `EnchantmentID=32`.
- `MASTER.CAS` has `GEBlazingEyes = 32`.
- No Warlord unit-calculation script reads it.

**Why the ceiling is 14.**
- `Caster binary/Combat.CallClosureHelpers.pas:34` has `MaxMaxWizards = 13;`, and `:57` has `Wizards: array[0..MaxMaxWizards]`, which is 14 slots.
- `Script source/CAS reference/SharedConstants.pas:12` and `Typedec.pas:324` agree.

## What changed

**Game-rule code**
- `enchantments.js`: both old control definitions deleted.
- `ability_gating.js`: `blazingEyes` joins the version-gated globals (CoM2 and Warlord only). A new `GLOBAL_COUNT_CONTROL_OFF_VALUES` states `'0'` as its "off" value.
- `card_state.js`:
  - `blazingEyes` is now a required global;
  - the version-gating pass clears it to `'0'` where the version lacks it;
  - it is passed into the stat derivation, and fixtures state it as a top-level `blazingEyes`.
- `stats.js`: new `blazingEyesCopies`. A missing value counts as 0; a value that is not a whole number from 0 to 14 halts with the value named. `blazingEyesActive` now reads the count.
- `stats_sequence.js`: the `c:blazingEyes` step applies its write once per holder. Its provenance anchor is unchanged.
- `cast_execution.js` (native path for G08, CoM2/Warlord):
  - the count is now a context key rather than a marked key;
  - a nonzero count alone selects native execution;
  - on CoM2 and Warlord the count no longer forces the old calculation (on the DOS versions it still does);
  - it is covered as an input.
- `stats_origins.js`: the old `blazingEyes` origin row is deleted, since it is no longer a card control.

**Page code**
- `index.html`: a new number box `#blazingEyes` (0–14) with its tooltip.
- `ui_card.js`: reads the new box.
- `ui_state.js`: resets it, and migrates old saved states.
- `ui_abilities.js`: the version-visibility pass now handles a number box as well as checkboxes.
- `ui_matrix.js`: passes the count to the matrix, and writes it back when a matchup is opened on the card.
- `ui_matrix_properties.js`:
  - a new matrix global, CoM2 and Warlord only;
  - `matrixGlobalValue` returns 0 for it on the other versions;
  - the matrix-settings migration.

**Migration** (stated in code comments at both sites)
- **Saved state and share link** (`migrateRetiredBlazingEyesMarks`, called from `migrateRetiredControlIds`):
  - any old `aAbil_/bAbil_blazingEyes` or `aAbil_/bAbil_chaosEmbrace` tick becomes one holder (`'1'`); none ticked becomes `'0'`;
  - a payload that already carries `blazingEyes` keeps it;
  - the old ids are deleted.
- **Saved matrix settings** (`loadMatrixPropertyStateFromStorage`): old attacker/defender entries of either name become one global entry, value 1, switched on if any old entry was ticked. The old entries are dropped. An existing global entry wins.
- **Numbers that change after migration.** The old "one copy reaching only the ticked card" has no engine equivalent. A state that ticked one card and had a Chaos creature on the other side will now also give that creature Doom Gaze.
- **Out-of-range values.** A count above 14 in a restored state halts in the stat derivation. The existing recovery then discards the state, as the contract requires.

**Fixtures**
- Seven fixtures moved from the card to the top-level count (`blazingEyes: 1`), with their notes updated. All give the same numbers as before.
- Three new fixtures:

| Fixture | Holders | Result |
|---|---|---|
| `blazingEyesTwoHoldersConjureFourCoM2` | 2 | 4.000 |
| `chaosEmbraceThreeHoldersRaiseDoomGazeWarlord` | 3, on Doom Gaze 4 | 7.000 |
| `blazingEyesReachesDefenderCoM2` | 1, Chaos defender | 3.000 to A |

**Checks (all folded into existing suites; no new test file)**
- `version_gating.js`:
  - the count is cleared to `'0'` exactly where the version lacks it;
  - the Blazing Eyes / Chaos Embrace pair is removed from the list of CoM2/Warlord renamed controls.
- `derivation_stages.js`: the G08 count alone selects native execution, and `'0'` selects exactly what a missing value does.
- `card_state_projection.js`, new `runBlazingEyesGlobalChecks`:
  - a matrix global entry of 2 states the same derivation input as a fixture's count of 2, on Warlord Chaos Spawn;
  - the matrix reads 0 on DOS;
  - the matrix-settings migration;
  - the saved-state migration, by loading `ui_state.js` on its own.
- `preset_applier.js`: it checked that a gated global was `false`; it now accepts the count's `'0'`.
- Other checks and tools whose inputs changed: `step_traces.js`, `ability_origins.js`, `version_scope.js`, `tools/derivation_equivalence.js` (a paused measuring tool whose field plan a suite reads), `tools/preset_derivation_inputs.js`, and `tests/version-gating.spec.js` (UI suite, not run).

**Reference docs updated**
- `Stat derivation control census.md`: old rows removed, `global:blazingEyes` rows added.
- `F279.4.migration-plan.md`: the migration-plan list.
- `Globals-frame control census.md`: a "Moved by F339" note.
- `Modern realm test inventory.md`: a stale line citation fixed.

## What was measured

**Validation**

| Check | Result |
|---|---|
| `npm test` (390 s) | Pass: citations; 547 formulas; 0 missing comment quotations; 1,413 fixtures (5,620 moment and 28,260 category comparisons); 50,582 unit-check assertions |
| `node tools/test_list_audit.js` | Every test accounted for |
| `git diff --check` | Clean |
| Diagram | Parses as XML |

**Mutation probes.** Each was applied, run and reverted:

| Mutation | Caught by |
|---|---|
| Migration maps to `'2'` | Saved-state migration check |
| Matrix migration disabled | Matrix migration check |
| Gating leaves the count set | `version_gating.js` |
| Step applies only one copy | Fails the two-holder and three-holder fixtures |
| Matrix hands `'0'` to the derivation | Matrix parity check |

## Left unproven

- **Nothing on the page was run** (UI suites 5–12 are paused). That includes:
  - the new box, its hiding and clearing by version, and its tooltip;
  - the full restore (`applyState` / `applyFullState`) and the share-link import;
  - the matrix settings drawer drawing the new entry.

  Only the migration functions themselves were exercised headlessly.
- **The ceiling of 14 is the table's size, not the loop's proven bound.** The loop limit `inferred_LastWizardIndex_DataBlockByte3` has an inferred name, and whether a real game reaches 14 holders is not established.
- **The hover chain shows one entry for the whole write.** The step is one entry in the trace. Across N copies, the hover chain therefore shows one write, not one per holder.
- **The page label is fixed:** "Blazing Eyes / Chaos Embrace holders" in every version. See question 3.
- **One interaction is covered only because the migrated fixtures still pass:** a count combined with other game-rule inputs that another open row owns. The five combinations G08 kept on the old calculation (Chaos Channels / Destiny) are an example.
- **Not updated:**
  - `tools/preset_vacuity_sweep.js` (a broken measuring tool, owned by F336) does not list `blazingEyes` among its top-level fields;
  - the historical comment at `ability_gating.js:334` still names `blazingEyes` among F261's six.

## Diagram

[F339 flow](F339-flow.svg) at `.reviews/F339/F339-flow.svg`. It shows:
- the retired controls, the new box and the matrix entry;
- both migrations;
- the globals object, the projection, `blazingEyesCopies` and `c:blazingEyes`;
- the G08 selection and coverage.

The temporary fallback to the old calculation, which F279.5 removes, is marked in red.

## Changed files

All under `C:\AI projects\master-caster-of-magic-damage-calculator\`:
- `Calculator/`: `ability_gating.js`, `card_state.js`, `cast_execution.js`, `enchantments.js`, `presets_immunities_and_abilities.js`, `stats.js`, `stats_origins.js`, `stats_sequence.js`, `test_tree.js`, `ui_abilities.js`, `ui_card.js`, `ui_matrix.js`, `ui_matrix_properties.js`, `ui_state.js`
- `index.html`, `TASKS.md`
- `tests/version-gating.spec.js`
- `tools/`: `derivation_equivalence.js`, `preset_derivation_inputs.js`
- `tools/unit_checks/`: `ability_origins.js`, `card_state_projection.js`, `derivation_stages.js`, `preset_applier.js`, `step_traces.js`, `version_gating.js`, `version_scope.js`
- `Reference docs/`: `F279.4.migration-plan.md`, `Globals-frame control census.md`, `Modern realm test inventory.md`, `Stat derivation control census.md`
- `.reviews/F339/`: `STATUS.F339.md`, `F339-flow.svg`

## Filings (not written to TASKS.md)

None required. Question 3 below would become a small "other" row if you answer yes.

## To close F339

1. Confirm that the holder count (0–14) replaces G08 decision 1's per-card checkbox? No explicit ruling on that decision was found, and the count matches the engine. **Recommendation: yes.**
2. Accept the migration (any old tick on either card becomes one holder), knowing that a state with a Chaos creature on the unticked side now also gets Doom Gaze? **Recommendation: yes.** The old one-sided state has no engine equivalent.
3. Leave the page label as the fixed "Blazing Eyes / Chaos Embrace holders" rather than naming it per version? **Recommendation: yes for now.** A per-version label is a small UI change best done once the UI suites are running again.
