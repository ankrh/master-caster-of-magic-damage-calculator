<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Protocol for execution of TASK items
Change: deletion
Text:
By default, task items should be executed in a collaboration between a Claude agent and a GPT agent. The preferred agents are Claude Opus 5 on low effort and GPT-5.6 Sol on low reasoning, while potentially using a more advanced model such as Fable 5.1 or GPT-6 Astra for the main coordinating agent.

Document: CLAUDE.md
Section: Protocol for execution of TASK items
Change: addition
Text:
Method A uses a Claude agent and a GPT agent for implementation and review. The preferred agents are Claude Opus 5 on low effort and GPT-5.6 Sol on low reasoning, while potentially using a more advanced model such as Fable 5.1 or GPT-6 Astra for the main coordinating agent.

Document: CLAUDE.md
Section: Protocol for execution of TASK items
Change: deletion
Text:
By default, tasks should be executed according to method A. Tasks that involve source code reconstruction from the game binaries must be performed with method B. Method C runs only where the user asks for it. The methods run per subtask, not per item.

Document: CLAUDE.md
Section: Protocol for execution of TASK items
Change: addition
Text:
By default, tasks that do not involve source code reconstruction from the game binaries use Method C. Binary source code reconstruction must use Method B. Method A runs where the user asks for cross-model review. The methods run per subtask, not per item.

Document: CLAUDE.md
Section: Protocol for execution of TASK items
Change: deletion
Text:
Each keeps `STATUS.<ID>.md` in a task scratch directory under `.reviews/`, with one timestamped
line per stage: implementing, reviewer launched, review received, revising, verifying, done.
The main agent checks progress through the active platform's agent/session tools, reads the
status file when useful, and posts when each subtask starts and finishes. If the platform cannot
launch implementation subagents, the main agent executes those subtasks sequentially itself;
the required cross-model review still applies.

Document: CLAUDE.md
Section: Protocol for execution of TASK items
Change: addition
Text:
Each keeps `STATUS.<ID>.md` in a task scratch directory under `.reviews/`, with one timestamped
line per stage actually run: implementing, reviewer launched, review received, revising,
verifying, done. The main agent checks progress through the active platform's agent/session
tools, reads the status file when useful, and posts when each subtask starts and finishes. If
the platform cannot launch implementation subagents, the main agent executes those subtasks
sequentially itself. Review obligations follow the method selected for each subtask.

Document: CLAUDE.md
Section: Method C
Change: deletion
Text:
Method C runs where the user asks for it on a named item or sequence. It is not a default, and it
is not the platform fallback above: a platform that cannot launch implementation subagents still
owes the cross-model review, and Method C is the case where the user has removed it.

Document: CLAUDE.md
Section: Method C
Change: addition
Text:
Method C is the default for every subtask that does not reconstruct source code from a game
binary, unless the user requests Method A. The platform fallback above changes who implements a
subtask, not its selected method.

Document: CLAUDE.md
Section: Method C
Change: deletion
Text:
The main agent performs the implementation itself and launches no review agent. Every other
obligation a subtask carries is unchanged — the source-routing and evidence rules, the briefing
rule's standard of quoting rather than summarising a source, `REPORT.<ID>.md` and its
`To close <ID>` block, validation selected per `TESTS.md`, the visualization artifact, the commit,
and the deletion of the finished row.

Document: CLAUDE.md
Section: Method C
Change: addition
Text:
The implementing agent performs the work and launches no review agent. For a requested sequence,
the main agent may use the sequential implementation subagents described above; if unavailable,
it performs each subtask itself. Every other obligation a subtask carries is unchanged — the
source-routing and evidence rules, the briefing rule's standard of quoting rather than
summarising a source, `REPORT.<ID>.md` and its `To close <ID>` block, validation selected per
`TESTS.md`, the visualization artifact, the commit, and the deletion of the finished row.

Document: CLAUDE.md
Section: Method C
Change: deletion
Text:
Two obligations Method A places on the reviewer have no carrier here, and the main agent takes
both. Suite count is a cost: a new check enters as a preset fixture, or folds into an existing
suite, rather than becoming a suite of its own. And the report states what a reviewer would have
been given — each claim re-derived from its source rather than asserted, what was measured and
over what, and what was left unproven.

Document: CLAUDE.md
Section: Method C
Change: addition
Text:
Two obligations Method A places on the reviewer have no carrier here, and the implementing agent
takes both. Suite count is a cost: a new check enters as a preset fixture, or folds into an
existing suite, rather than becoming a suite of its own. And the report states what a reviewer
would have been given — each claim re-derived from its source rather than asserted, what was
measured and over what, and what was left unproven.
