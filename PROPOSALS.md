<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: 1. preset-checks
Change: deletion
Text:
  port does not execute (`portResolveCards` returns it unsupported: its version's support table,
  the translation or the click) is pending: listed and counted, neither passed nor failed. A fixture stating a mean without its spread halts; a corpus in which nothing

Document: TESTS.md
Section: 1. preset-checks
Change: addition
Text:
  port does not execute because preparation or matchup inputs are unsupported is pending:
  listed and counted, neither passed nor failed. A fixture stating a mean without its spread halts; a corpus in which nothing

Document: TESTS.md
Section: 5. preset-equivalence-gate
Change: deletion
Text:
  `portResolveCards` executes in Node, and compares those.

Document: TESTS.md
Section: 5. preset-equivalence-gate
Change: addition
Text:
  the preparation and matchup stages execute in Node, and compares those.


Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
Results are exact distributions computed in closed form.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
Detailed card results are exact distributions computed in closed form.

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
No probability pruning or sampling approximation is permitted.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
No probability pruning is permitted. Matrix cells first attempt exact resolution with a configurable cooperative deadline, then fall back to 100,000 complete-click samples when the deadline is reached. Sampled results are identified as estimates. The default deadline is selected by measured full-matrix completion time.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
The MoM 1.31 matrix runs a C/WebAssembly port of the click admission and attack-call routines
beside their JavaScript port, for matrix speed. This duplicate is deliberate. The JavaScript port
is the reference: a disagreement is a defect in the native port unless the JavaScript port is
shown wrong against the binary. A permanent suite in `TESTS.md` checks that the two agree.
