<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings — new bullet after the target-screen Ruling
Change: addition
Text:
- In the DOS versions card A's side is player 0, the human player. An engine read that tests
  whether a unit, or the strategic attacker, is the human's takes card A's side as the human's
  (MoM 1.31: the active unit and the combat-start passes on `g_BD8C`, `Battle_Unit_Attack`'s
  `0x9AD1F`); the target screen follows the target-screen Ruling instead. The Chaos Surge control
  states that player 0 has Chaos Surge, since MoM 1.31 reads player 0's flag for units of both
  sides (`0x8F11C`). The other reads of player 0 change nothing the calculator publishes and are
  not modelled beyond the ported routines (`Reference docs/DOS reconstructed/F444.player-zero.evidence.md`).
