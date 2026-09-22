<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Damage calculator purpose and non-goals (after the paragraph beginning "Generally, the calculator should assume that unit curses")
Change: addition
Text:
A spell that can be cast in combat but not overland is modelled as a combat cast. The calculation
always assumes tactical combat: an engine or script test of whether the battle is tactical combat is
taken as true.

Document: CLAUDE.md
Section: Input/output contract (after the paragraph beginning "Every enchantment and condition the selected version has is specifiable on every unit")
Change: addition
Text:
A condition that always applies equally to both sides, or always to the tactical attacker, or always
to the tactical defender, is a control in the globals frame, not on the unit card. Undead is an
innate property only: locked by roster data, and a template input for a custom unit.
