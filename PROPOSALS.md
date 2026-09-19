<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: ~/.claude/CLAUDE.md
Section: The test list
Change: addition
Text:
A **measuring instrument** is not a test and is not scaffolding. It makes a measurement and
reports it; it asserts no claim about whether the measurement is right, so there is nothing for it
to fail and nothing for `TESTS.md` to say it uniquely catches. A benchmark, a census, an ablation
sweep and a before/after digest are instruments. A check that would go red on a defect is a test,
whatever its filename.

Instruments live outside the project's test directories, and each one states in its first line
that it is an instrument and who reads it. The test-list audit lists them by that line rather than
by filename, so an instrument is visible without being mistaken for coverage.

An instrument earns no exemption from review, and rots faster than a test does because nothing runs
it: any exemption, budget or "not applicable here" note inside one is a claim about the code that
was true when written, and is rechecked before a result that depends on it is relied upon.

Document: C:\CoM2-damage-calculator\PROPOSALS.md
Section: n/a — context for the proposal above, not a change
Change: addition
Text:
Why this is being proposed, measured on 2026-09-19:

- About fifteen `tools/*.js` are check-, census- or measurement-shaped, are named by no `TESTS.md`
  entry, and carry no `scaffolding - delete when <ID> closes` header. Several declare their own
  status in their first line: `control_write_census.js` and `drift_class_sweep.js` both say
  "Diagnostic, not part of `npm test`". By the letter of "There is no third category and no tag to
  assign", all fifteen are scaffolding and are deleted on sight.
- `tools/test_list_audit.js` cannot see them. Its file->registry scan covers `tests/` and
  `tools/unit_checks/` only, and its advisory sweep of `tools/` filters on names matching
  `_(check|checks|audit).js`, which most of these do not match. The advisory list is also not
  counted toward the audit's problem total, so it never fails.
- The advisory list is wrong in the other direction too: it reports `tools/provenance_audit.js` as
  "a check nobody runs", but `npm run citations` runs it. `TESTS.md` entry 3 names the command, not
  the file, and the sweep matches only files.
- **An instrument can also be load-bearing for a named suite.** `tools/derivation_equivalence.js`
  is the case that raised this: `tools/unit_checks/backlog_checks.js`, a named family in `TESTS.md`
  entry 2, requires its `enumerateCases`, `scopeCollector`, `BOUNDARY_FIELD_PLAN` and both guards
  for the F259.1/F259.2 assertions. Deleting it as scaffolding, or moving it to an archive
  directory, breaks `npm test`. Any rule about instruments has to survive that case.

**The user paused that instrument on 2026-09-19** rather than deleting or moving it, for a reason
this section should carry because it is not re-derivable from the code: across the cast-model
migration the two execution paths legitimately disagree, so a moved case is usually the flat path's
wrong answer becoming the executor's right one. The instrument reports that a number changed, never
whether the new one is better, so during the migration its output is expensive noise. The pause is
implemented at the command line in both files, leaving the library half live for
`backlog_checks.js`.

That decision settles the one file and leaves the category question open, which is what the
proposal above is for. The alternative to it remains to apply the rule as written and delete the
other fourteen.

Document: TESTS.md
Section: new section after "## 3. citations"
Change: addition
Text:
## 4. comment-quotations

- Command: `node tools/comment_quotation_check.js`
- Only it can fail: **a quotation in a calculator comment that its cited source does not contain.**
  Every faithfulness decision in this tree rests on a binary or script excerpt quoted into a comment
  beside the code it justifies, and the briefing rule requires the source's own words rather than a
  restatement. Nothing else checks that those words are still the source's. A misquotation reads
  exactly like evidence, survives review, and is then cited by the next agent as settled.
- It is immune to the hazard the paused instruments have: correcting a wrong number cannot falsify a
  quotation, so it raises nothing during a faithfulness migration. It runs in 6s and is in
  `npm test` before the fixture corpus, so a bad quote fails before a 40s run starts.
- **What it cannot see:** whether a quotation that *is* verbatim was the right passage to quote, or
  whether the conclusion drawn beside it follows. It checks fidelity of transcription, nothing more.

Text ends. `package.json`'s `test` script already runs it, ahead of `preset_checks`; merging this
entry is the registry half. Approved by the user in conversation on 2026-09-19, proposed here rather
than written directly because `TESTS.md` is contract tier and agents do not add entries to it.

