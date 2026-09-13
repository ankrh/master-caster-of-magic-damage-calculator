# F242 report

Rust's admitted Warlord handler now executes the nine `COSpell.CAS` permanent aggregate clears in
source order under `modern.cast.script`, then enters the existing combat recalculation. The shared
clear body leaves `rust.write` responsible only for the combat `EncRust` carrier. Magic, Mithril,
Adamant and Orihalcon clear their scalar projections at their matching native occurrences.

The structural checks pin one script invocation, nine ordered `BaseUnits[0]` stores, scalar trace
transitions, and the carrier boundaries: combat Flame Blade and Guardian Wind survive, item Resist
Elements and Elemental Armor survive, innate Missile Immunity is untouched, and a permanent-only
Transmute Equipment flag stays absent. Numeric fixtures publish 20.000 damage after Rust removes
both Lava Smelter protections and 15.600 ± 1.625 when a Spirit-Linked Golem's item Resist Elements
carrier reasserts.

The existing single-control deviation still represents both successful native Rust resistance
conditions. No second Fantastic predicate, prepass or recursive derivation was added. The explicit
whole-run fallback keeps its old marked-input and weapon-only Rust approximation. Broader material,
Guardian Wind, Flame Blade, Glider and hero closures, plus Flame Blade's zero-strength channel
allocation, remain F279.5 dependencies.

Source: `Reference docs/Script source/Warlord 1.5.12.9/COSpell.CAS`, `SRust` after
`!NOTHIEROPHANY!`. Updated presence notes: `Reference docs/F272.2a.rust-presence.md`.
Interactive flow: [Rust execution flow](../../Reference%20docs/Rust%20execution%20flow.html).

Validation before review:

- `node -e "...runDerivationStageChecks(ctx)..."` — passed.
- `node tools/preset_checks.js` — passed, 1,250 fixtures / 4,968 moment comparisons.
- `node tools/generate_preset_stdev.js --check` — reported 543 generated-line differences across
  three fixture files. Their origin was not established, so they were left untouched; both new
  expected blocks match the evaluator's published moments.
- Final `npm test` — passed: citation/provenance audits (459 formulas, 41 tooling assertions),
  1,250 fixtures / 4,968 moment comparisons, and 36,425 Node assertions.

Claude Opus 5 low Method A review completed in session
`ca45592d-18b6-4808-a724-e0d8cd90859c`. It found no code, fixture, test or diagram defects. Its two
low-severity stale-document findings were applied to the control census and TASKS. There were no
permission denials. Review artifact: `review.F242.opus.md`; raw result:
`review.F242.opus.md.ox9gqu_8.result.json`.

## To close F242

No decisions are required.
