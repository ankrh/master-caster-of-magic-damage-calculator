<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: 4. comment-quotations
Change: deletion
Text:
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

Document: TESTS.md
Section: 4. comment-quotations
Change: addition
Text:
- Only it can fail: a quotation of at least 12 characters in the calculator sources enumerated by
  `tools/comment_citation_census.js` that is absent from the reference corpus and is not explicitly
  classified as non-source wording in `tools/comment_quotation_prose.json`. The corpus is
  `Reference docs/`, `Unit rosters/`, and the project `CLAUDE.md`; HTML, Markdown and whitespace
  reflow are accepted. An unclassified absence fails the default `npm test` path.
- The command runs before the fixture corpus and detects a falsified source quotation in that scope.
  It does not verify that a matching passage is in the *particular* file the comment cites, that the
  passage is the right evidence for the claim, or that the conclusion follows from it.
