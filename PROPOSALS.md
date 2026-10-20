<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Working on tasks — Methods
Change: deletion
Text:
implementer revises once. Binary reconstruction uses Method B, two independent derivations, except
that the CP 1.60 differences inside a routine already reconstructed for MoM 1.31 are reconciled by
a diff pass, one agent amending that reconstruction (user, 2026-10-17). Both procedures are in

Document: CLAUDE.md
Section: Working on tasks — Methods
Change: addition
Text:
implementer revises once. Binary reconstruction uses Method B, two independent derivations, except
that the CP 1.60 differences inside a routine already reconstructed for MoM 1.31 are reconciled by
a diff pass, one agent amending that reconstruction (user, 2026-10-17), and so are the CoM 1
differences inside such a routine where the main agent judges a diff pass sufficient (user,
2026-10-20). Both procedures are in

Document: AGENT_WORKFLOW.md
Section: Diff pass: CP 1.60 against a MoM 1.31 reconstruction
Change: deletion
Text:
## Diff pass: CP 1.60 against a MoM 1.31 reconstruction

CP 1.60's `WIZARDS.EXE` is a same-size, in-place patch of MoM 1.31's, so a 1.31 address reads
the same place in both builds, except inside the overlays CP 1.60 relinked
(`Reference docs/DOS reconstructed/F789.cp160-diff-map.md`), where a routine is found through
its export slot.

1. The main agent gives one Claude agent a routine's existing 1.31 reconstruction, the CP 1.60
   byte clusters that differ inside it or in the data it reads, the disassembly of each cluster
   in both builds, and both binaries' paths and hashes.
2. The agent amends the reconstruction in place, following its annotation and `BUILD` branch
   conventions (`Reference docs/DOS reconstructed/README.md`), and records each difference and
   its addresses in the routine's evidence file.
3. A cluster the agent cannot read with confidence, and a site where the CP 1.60 oracle
   contradicts the amended reading, is reconstructed under Method B.

Document: AGENT_WORKFLOW.md
Section: Diff pass: CP 1.60 against a MoM 1.31 reconstruction (replaced)
Change: addition
Text:
## Diff pass: CP 1.60 or CoM 1 against a MoM 1.31 reconstruction

CP 1.60's `WIZARDS.EXE` is a same-size, in-place patch of MoM 1.31's, so a 1.31 address reads
the same place in both builds, except inside the overlays CP 1.60 relinked
(`Reference docs/DOS reconstructed/F789.cp160-diff-map.md`), where a routine is found through
its export slot. CoM 1's differences are located by its own diff map in the same directory. For
CoM 1 the main agent chooses, per routine, between a diff pass and Method B, from how much of the
routine differs and whether its differences are moved code, in-place patches or rewritten logic.

1. The main agent gives one Claude agent a routine's existing 1.31 reconstruction, the build's
   byte clusters that differ inside it or in the data it reads, the disassembly of each cluster
   in both builds, and both binaries' paths and hashes.
2. The agent amends the reconstruction in place, following its annotation and `BUILD` branch
   conventions (`Reference docs/DOS reconstructed/README.md`), and records each difference and
   its addresses in the routine's evidence file.
3. A cluster the agent cannot read with confidence, and a site where the build's oracle
   contradicts the amended reading, is reconstructed under Method B.
