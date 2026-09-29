<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: AGENT_WORKFLOW.md
Section: new section after "Waiting and validation"
Change: addition
Text:
## Game evidence for a MoM 1.31 fixture

A 1.31 fixture's numbers are checked against the game with
`node tools/mom131_attack_compare.js <fixture>`. Its default mode enumerates the attack exactly,
bounded by 600 seconds, and otherwise samples it 1,000,000 times with the game's own dice.

- Enumerated: the fixture states the instrument's values.
- Sampled: the fixture states the calculator's values, and only when the sample agrees. A
  disagreement is investigated, not re-expected.

A sampled fixture keeps the tolerance of `TESTS.md` entry 1.
