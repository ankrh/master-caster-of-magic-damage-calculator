<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->


Document: CLAUDE.md
Section: new subsection at the end of "Protocol for execution of TASK items", before "### Shape of TASKS.md"
Change: addition
Text:
### Briefing a subtask agent

A brief carries pointers and verified quotations, never the main agent's summary of either.

- **Quote, do not paraphrase.** Pass the source's own words with its `file:line`. A restatement
  loses the qualifier that made the claim true.
- **Do not brief a fact the agent can derive.** Cell lists, occurrence counts, call sites, write
  paths and a fixture's version are enumerated by the agent and printed in its report. Supplying
  them gives the agent an anchor it must disprove before it can start.
- **Label every claim the brief does make** as verified by the main agent or not, and require
  re-derivation either way.

Document: CLAUDE.md
Section: new subsection at the end of "Protocol for execution of TASK items", after "Briefing a subtask agent"
Change: addition
Text:
### Running a requested sequence

The main agent runs the requested subtasks to completion without pausing for input.

- **Apply the rules rather than asking.** Where the contract already decides — the faithful fork
  wins, an unresolved source gap blocks the dependent implementation, suite count is a cost — the
  main agent applies it and records the choice.
- **A blocked row is filed as blocked and the sequence continues.** Being blocked is not a reason
  to stop and ask.
- **Defer every decision nothing waits on** to a single `To close the sequence` block in the final
  report: filings, row splits and re-scopes, user-facing wording, and anything the user may want to
  overturn later. A per-item `To close <ID>` block names these as deferred instead of asking them.
- **Stop only for** a change to a CONTRACT document, or a deliberate deviation from the faithful
  fork. Both go to `PROPOSALS.md`, and the sequence continues past them wherever the remaining rows
  do not depend on the answer.

Document: CLAUDE.md
Section: "Recommended source tasks"
Change: addition
Text:
The main agent files, splits and re-scopes `TASKS.md` rows at its own discretion while executing a
requested sequence, and reports what it did in the closing block. This is the exception the global
TASKS rule refers to. Approval is still required for a deliberate deviation from the faithful fork,
and for any change to a CONTRACT document.
