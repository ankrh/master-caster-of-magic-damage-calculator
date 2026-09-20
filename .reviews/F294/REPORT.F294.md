# F294 — One home for DOS Specials masks

Method C: main agent implementation; no review agent.

## Change

`DOS_SPECIALS_FLAGS` now names `UNIT_ENCHANTMENT_FIELDS` carrier keys for the 14 overlapping schedule entries. `dosSpecialsFlag` obtains their DOS mask through `unitEnchantmentFieldFor`, including its version guard. Masks with no field-map entry remain local to the schedule. The rebuild loop keeps only exceptions for stat blocks not active in the relevant DOS family; scoped carrier exclusions come from the field map. Removed F294 from `TASKS.md`.

[Mask resolution flow](flow.svg)

## Evidence and validation

- Re-derived the overlap by comparing the former `DOS_SPECIALS_FLAGS` literal list with `UNIT_ENCHANTMENT_FIELDS` and its version-scoped entries. The shared carrier identities are Guardian Wind, True Sight, Endurance, Invulnerability, Animated, Black Channels, Flame Blade, Lionheart, Iron Skin, Stone Skin, Land Linking, Holy Armor and Giant Strength; Black Channels also has a `:race` schedule entry.
- `index.html` loads `stats_identity.js` before `dos_stat_schedule.js`, so the resolver is available when the schedule runs.
- `npm test` passed: citation audit, quotation check, all 1,315 presets, and 48,197 Node unit checks.
- `git diff --check` passed. Entries 5–12 in `TESTS.md` remain paused and were not run.

Method C review substitute: a reviewer would have received the F294 task text, the two source maps, the full diff, and the validation results. Each overlapping mask and the CoM 1 slot scopes were checked against the source code, not accepted from the task row. The check covers the complete 14-entry overlap and the three DOS version scopes. No independent cross-model review was performed. Unrepresented engine masks and combinations outside the preset and Node checks were not independently measured; their numeric correctness is outside this consolidation.

## To close F294

No user decision is required.
