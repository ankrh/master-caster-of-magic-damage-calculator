# F303 — Pin text files to LF

Method C. Category: other. Completed 2026-09-20.

## Change

- Added `.gitattributes` with `* text=auto eol=lf`.
- Ran `git add --renormalize .`. It staged no existing tracked-file content changes: the indexed text was already LF. The expected large normalization diff was therefore unnecessary.
- Converted 665 existing tracked checkout files with CRLF or mixed line endings to LF. The conversion produced no content diff after index refresh. No untracked file was touched.
- Removed F303 from `TASKS.md` and renumbered the remaining 205 priority rows.

[Line-ending flow](F303-flow.svg) shows what the new attribute changes at checkout and during later edits.

## Verification and limits

- `git check-attr text eol -- TASKS.md Calculator/stats.js Calculator/units_com2.js` reported `text: auto` and `eol: lf` for each.
- `git ls-files --eol` reported zero tracked files with `w/crlf` or `w/mixed` after the conversion.
- `git diff --check` and `git diff --cached --check` passed.
- The priority table has 205 unique, consecutively numbered rows, and F303's row and body are absent.
- `node tools/generate_preset_stdev.js --check` stopped at the known F317 multiline `expected` parser failure. That checker cannot establish its final clean result until F317 is done.
- No permanent suite ran: this change affects Git attributes and task documentation, not executable calculator code. `TESTS.md` keeps entries 5–12 paused.

## Method C review record

A reviewer would receive the F303 item, the `.gitattributes` and task-list diff, `git config --show-origin --get core.autocrlf`, and the Git attribute, end-of-line and status measurements above. The checkout premise was re-derived from `git ls-files --eol` and the global `core.autocrlf=true` setting. The rule's scope was checked with `git check-attr`; the no-content-change claim was checked against staged and unstaged diffs. A fresh clone on another machine was not measured; Git's attribute handling and this checkout are the evidence for that expectation.

## To close F303

Nothing requires a user decision.
