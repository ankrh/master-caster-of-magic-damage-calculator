<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture, new paragraph after the one beginning "Damage is applied in phases"
Change: addition
Text:
A click's pending damage in any one damage category never reaches the 16-bit word bound
(user, 2026-10-07). Code that relies on this checks it and fails loud; it carries no wrap path.
