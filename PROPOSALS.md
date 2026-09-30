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
**Requested sequences.** When the user requests a package, it is the next 20 rows of the priority
list, passing over rows that are blocked or wait for the user, unless the user names the rows.
The main agent runs the package in lanes, one background subagent per subtask, and posts when each
starts and finishes: rows that share files, the MoM 1.31 attack instrument, or a dependency run in
order in one lane, and lanes run at the same time. The procedure is `AGENT_WORKFLOW.md`,
*Running a package*. If the platform cannot launch subagents, the main agent does the subtasks
itself, one at a time. The package runs to completion without pausing for input:

Document: CLAUDE.md
Section: Working on tasks, the bullet list under "**Requested sequences.**", after the bullet beginning "A row that turns out blocked"
Change: addition
Text:
- A decision the contract does not settle is raised with the user when it arises; the rows that
  depend on it wait, and the others continue.

Document: AGENT_WORKFLOW.md
Section: new section after "Waiting and validation"
Change: addition
Text:
## Running a package

1. Plan the lanes. Read each row's body. A row that edits the same files as another, runs the MoM
   1.31 attack instrument, or depends on another joins that row's lane, in priority order. Binary
   reconstruction rows form their own lane, at most two running at once. Name the rows left out
   and why.
2. Launch. Each subtask agent works in its own git worktree. Its first action is
   `git merge --ff-only main` and a check that the merge base is `main`: a worktree can be created
   from a stale commit. The brief names the other running lanes and the files and tools they hold.
   The agent does not edit `TASKS.md` or `PROPOSALS.md`, and commits once on its branch.
3. Merge. When an agent reports, bring its commit onto `main` with the row's deletion in the same
   commit; a row with work left stays, and the report names what remains. Where two lanes appended
   to one reconstruction file, keep both sections, and file one home for any routine both
   reconstruct. After a merge that combined code, run `npm test`; after one that touched a
   reconstruction, run the verifier on the derivations involved. Then remove the worktree and its
   branch: a worktree inside the repository fails the CAS citation audit in the main checkout.
4. Refill. When a lane's row lands, start that lane's next row.
5. Close. Filings, re-scopes and proposals the agents raised go to the user in one closing block,
   each with its category and a recommendation.

Document: AGENT_WORKFLOW.md
Section: Waiting and validation, the paragraph beginning "A suite that does not fit inside that ceiling"
Change: addition (at the end of the paragraph)
Text:
In a package, the rule holds per checkout: agents in separate worktrees may run the same suite at
once, and each expects it to run slower.
