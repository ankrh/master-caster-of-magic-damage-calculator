<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
What a phase publishes is capped at
the HP its target had entering it, and so is the cumulative total built from those.

Document: CLAUDE.md
Section: Architecture, in place of the deleted sentence
Change: addition
Text:
What a phase publishes is capped at
the HP its target had entering it. The cumulative total built from those is capped at the HP its
target had at the start of the attack, which a heal during the attack can leave below the sum of
the phase totals.

Document: CLAUDE.md
Section: Rulings, new bullet after "A custom card's unit that has a ranged attack and no Caster flag ..."
Change: addition
Text:
- A custom card's `unit_types` row is zero in every byte the card does not state, except
  `Move_Halves`, which is 1, so that the attacker has movement left (MoM 1.31 `Unit_Moves2`
  reads it at `0x985B2`).
