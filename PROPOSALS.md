<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Purpose and scope
Change: deletion
Text:
Gaps in the reconstructed source are filled as `TASKS.md` rows under Method B.

Document: CLAUDE.md
Section: Purpose and scope
Change: addition
Text:
Gaps in the reconstructed source are filled as `TASKS.md` rows, by the method *Working on tasks* names.

Document: CLAUDE.md
Section: Working on tasks
Change: deletion
Text:
Binary reconstruction always uses Method B, two independent derivations,
whose procedure is in `AGENT_WORKFLOW.md`.

Document: CLAUDE.md
Section: Working on tasks
Change: addition
Text:
Binary reconstruction uses Method B, two independent derivations, except that the CP 1.60
differences inside a routine already reconstructed for MoM 1.31 are reconciled by a diff pass,
one agent amending that reconstruction (user, 2026-10-17). Both procedures are in
`AGENT_WORKFLOW.md`.

Document: AGENT_WORKFLOW.md
Section: new section after "Method B: binary reconstruction"
Change: addition
Text:
## Diff pass: CP 1.60 against a MoM 1.31 reconstruction

CP 1.60's `WIZARDS.EXE` is a same-size, in-place patch of MoM 1.31's, so a 1.31 address reads
the same place in both builds.

1. The main agent gives one Claude agent a routine's existing 1.31 reconstruction, the CP 1.60
   byte clusters that differ inside it or in the data it reads, the disassembly of each cluster
   in both builds, and both binaries' paths and hashes.
2. The agent amends the reconstruction in place, following its annotation and `BUILD` branch
   conventions (`Reference docs/DOS reconstructed/README.md`), and records each difference and
   its addresses in the routine's evidence file.
3. A cluster the agent cannot read with confidence, and a site where the CP 1.60 oracle
   contradicts the amended reading, is reconstructed under Method B.
