You are the independent Method A reviewer for F242 in C:\CoM2-damage-calculator. Review only;
do not edit files or launch agents. Project customizations are disabled. Use Read/Glob/Grep.

Task requirements:

- Warlord `COSpell.CAS`, the `SRust` block after `!NOTHIEROPHANY!`, is authoritative.
- Reuse F276's single calculated request-time admission and F272.7's native admitted `EncRust`.
- After `rust.write` and before combat recalculation, `modern.cast.script` must clear, in order, the
  permanent `BaseUnits[0].EnchantmentFlags` entries EncMagic, EncMithril, EncAdamant,
  EncOrihalcon, EncTransmuteEquipment, EncResistElements, EncElementalArmor, EncFlameBlade and
  EncGuardianWind.
- `rust.write` itself must write EncRust only. Do not add another Fantastic gate, a prepass or a
  recursive derivation.
- Keep weaponMaterial/armorMaterial synchronized at the corresponding native material clear;
  Adamant must not clear early at EncMagic. Preserve combat, item and overland carriers. Clearing
  Guardian Wind must not clear innate Missile Immunity. Creation/retraining producers must not
  replay per recalculation.
- The authorized deviation remains: one Rust control represents both native independent
  resistance successes. The explicit incomplete-closure flat fallback remains, including its old
  weapon-only approximation. Do not broaden qualification to materials, Guardian Wind, Flame
  Blade, Glider or heroes. Zero-strength Flame Blade channel allocation remains F279.5.
- Numeric claims belong in preset fixtures; structural call/record/order claims belong in the
  existing derivation_stages family. Suite count is a cost: request another test only when a claim
  is genuinely uncovered and cannot enter as a preset fixture.
- Finish the F242 TASKS row, JOURNAL/report/status, and include the standalone interactive flow.

Review base is HEAD f37482d. The exact intended tracked diff plus the new flow artifact is in
`.reviews/rust-four/diff.F242.patch`. Inspect the live files as needed. Primary implementation and
checks: `Calculator/cast_execution.js`, `Calculator/stats_sequence.js`,
`tools/unit_checks/derivation_stages.js`, `Calculator/presets_buildings_and_machines.js`,
`Calculator/presets_curses_and_undead.js`, `Calculator/test_tree.js`. Supporting source:
`Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS` lines 724-746,
`Reference docs/F272.2a.rust-presence.md`, and the relevant calculator source readers/merger.
Artifact: `Reference docs/Rust execution flow.html`.

Validation supplied:

- Focused current `runDerivationStageChecks` passed.
- `node tools/preset_checks.js` passed all 1,250 fixtures and 4,968 moment comparisons.
- An earlier full node-unit run passed 36,423 assertions but began before the last structural test
  refinements; final `npm test` is deliberately deferred until after review/revisions.
- `generate_preset_stdev.js --check` reports 543 existing generated-line differences across three
  fixture files; both new expected blocks equal their evaluated means/spreads.
- Diagram desktop and 390px mobile visual QA passed with no horizontal overflow; its four relative
  links resolve.

Report concrete defects only, each with severity, file/line, impact and correction. Separate
optional suggestions. Check source fidelity, invocation placement and ownership, scalar timing,
carrier survival, qualification/fallback boundaries, non-vacuous structural assertions, numeric
fixture discrimination, documentation/TASKS closure, and diagram accuracy. If no defects remain,
say so explicitly.
