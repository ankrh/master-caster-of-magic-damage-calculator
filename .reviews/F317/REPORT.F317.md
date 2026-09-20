# F317 — Parse multiline preset expectations

Method C. Category: other. Completed 2026-09-20.

## Change

- Re-derived the failure from `tools/generate_preset_stdev.js`: `EXPECTED_LINE` accepted only an opening and closing brace on one line; the `marionetteSorceryBooksResistMagicWarlord` fixture opens its `expected` block on one line and closes it on the next.
- The generator now finds the closing line before the next fixture, parses the complete block, keeps authored mean text, regenerates spreads, and retains the original line split when the rewritten fields fit. It applies textual edits in reverse order so a changed line count cannot displace later fixtures.
- The ambiguity guard still requires exactly one `expected:` candidate per fixture. Unknown fields and malformed blocks still halt.
- Removed F317 from `TASKS.md` and renumbered the remaining 204 priority rows. No fixture expectation was committed or changed.

[Generator flow](F317-flow.svg) shows the function path and the added block parsing/layout stage.

## Verification

- Before the edit, `node tools/generate_preset_stdev.js --check` halted at `Calculator/presets_protections_and_weapons.js:505` because the block was multiline.
- After the edit, `--check` parsed all 1,315 fixtures and all 1,315 expected blocks. It reported six differing lines in two files, the pre-existing F304 scope.
- A temporary one-line spread mutation inside the multiline block raised that count from six to seven. The fixture was restored byte-for-byte.
- A temporary write-mode run repaired that mutation and the six F304 lines, verified 2,614 moments and 194 category pairs, and was followed by `--check` with zero differences. All seven fixture source files were restored byte-for-byte afterward.
- The active `npm test` steps were run directly with Node because `npm` is unavailable in this shell: CAS citation audit, provenance audit, provenance audit tooling tests, comment quotation check, preset checks and node unit checks all exited 0. Presets: 1,315 passed. Node unit assertions: 48,098 passed. The quotation checker reported its existing non-gating missing/reflow counts and exited 0.
- No paused Playwright entry ran. `git diff --check` and priority-row inventory were checked before commit.

## Method C review record

A reviewer would receive the original two-line fixture, the generator diff, the before/after `--check` outputs, the temporary mutation and write-mode results, and the active Node check results. The parser claim was re-derived from the regex and fixture text rather than copied from the task body. The corpus-wide count proves the checker reaches every loaded expected block; the temporary mutation proves the multiline block is compared, and the write/recheck probe proves that text reaches the reader. This does not establish the fidelity of any generated spread to the game binary: the generator snapshots the current implementation, as its source and `TESTS.md` state.

## To close F317

Nothing requires a user decision.
