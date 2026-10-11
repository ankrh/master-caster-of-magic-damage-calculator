<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
The state carried through an attack is a joint distribution over (damage to attacker, damage to defender), with living figure counts recomputed per cell before each phase.

Document: CLAUDE.md
Section: Architecture (in place of the sentence deleted above, before "Phases are not independent")
Change: addition
Text:
The state carried through an attack is a joint distribution over both sides' engine records, each with the damage the click holds pending against it by category. Each read of a side's figures is the engine's own: the record's `Cur_Figures`, which the click's pending damage has not reduced, or the figures with that pending damage applied.
