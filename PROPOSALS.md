<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Working on tasks, the paragraph beginning "**Requested sequences.**"
Change: deletion
Text:
**Requested sequences.** When the user requests several rows, the main agent runs one background
subagent per subtask, one at a time, and posts when each starts and finishes. If the platform
cannot launch subagents, the main agent does the subtasks itself. The sequence runs to completion
without pausing for input:
Change: addition (in its place)
Text:
**Requested sequences.** When the user requests several rows, the main agent runs one background
subagent per subtask and posts when each starts and finishes. It may run rows in parallel where
they do not contend for files, the MoM 1.31 attack instrument or each other's results, and keeps
`main` at one commit per finished subtask. If the platform cannot launch subagents, the main agent
does the subtasks itself. The sequence runs to completion without pausing for input:
- A decision the contract does not settle is raised with the user when it arises; the rows that
  depend on it wait, and the others continue.

Document: AGENT_WORKFLOW.md
Section: new section after "Waiting and validation"
Change: addition
Text:
## Parallel subtasks

Found when rows ran in parallel git worktrees:
- A new worktree can start from a stale commit; the agent fast-forwards it to `main` first.
- A worktree left inside the repository fails the CAS citation audit in the main checkout, so it
  is removed once its commit is on `main`.
- Agents in separate worktrees can run the same suite at once; it runs slower, not wrong.
