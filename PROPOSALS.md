<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Input/output contract — appended to the paragraph beginning "A condition that always applies equally to both sides"
Change: addition
Text:
Warlord's per-unit `wallOfFireBoost` mark is the one exception, until Warlord is ported.

Document: CLAUDE.md
Section: Rulings — new bullet after the one beginning "The combat reaches the click."
Change: addition
Text:
- The attacker has movement left at the click. Movement is out of scope, so an engine store of a
  unit's movement points whose routine is not reconstructed (MoM 1.31 `Battle_Unit_Moves2`,
  `0x9F12D`, stored by the preparation pass at `0x6C6C7`) is taken to leave some, and the click
  handler's test of them (MoM 1.31 `0x6D299`) passes unless a ported store leaves none, such as
  the preparation pass's store for a unit in Black Sleep (`0x6C9CF`).
