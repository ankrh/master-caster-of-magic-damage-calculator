<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: AGENT_WORKFLOW.md
Section: Diff pass: CP 1.60 against a MoM 1.31 reconstruction
Change: deletion
Text:
CP 1.60's `WIZARDS.EXE` is a same-size, in-place patch of MoM 1.31's, so a 1.31 address reads
the same place in both builds.

Document: AGENT_WORKFLOW.md
Section: Diff pass: CP 1.60 against a MoM 1.31 reconstruction
Change: addition
Text:
CP 1.60's `WIZARDS.EXE` is a same-size, in-place patch of MoM 1.31's, so a 1.31 address reads
the same place in both builds, except inside the overlays CP 1.60 relinked
(`Reference docs/DOS reconstructed/F789.cp160-diff-map.md`), where a routine is found through
its export slot.

Document: CLAUDE.md
Section: Rulings (the bullet "In the DOS versions card A's side is player 0, the human player.")
Change: deletion
Text:
The Chaos Surge control
  states that player 0 has Chaos Surge, since MoM 1.31 reads player 0's flag for units of both
  sides (`0x8F11C`).

Document: CLAUDE.md
Section: Rulings (the bullet "In the DOS versions card A's side is player 0, the human player.")
Change: addition
Text:
The Chaos Surge control
  states that player 0 has Chaos Surge, since MoM 1.31 reads player 0's flag for units of both
  sides (`0x8F11C`) and CP 1.60 every player's (`0x8F177`).
