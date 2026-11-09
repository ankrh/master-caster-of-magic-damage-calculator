<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, the Animated earlier bullet, its CoM2 Animate Dead outcome
Change: deletion
Text:
  one not a hero, not Combat Summoned and not Undead at this stage, and, unless the card's side is
  player 0, not Magic Immune.

Document: CLAUDE.md
Section: Rulings, the Animated earlier bullet, in place of the deleted text
Change: addition
Text:
  one not a hero, not Combat Summoned and not Undead at this stage, and not Magic Immune (the
  deviation on Magic Immune units below).

Document: CLAUDE.md
Section: Deliberate deviations, new bullet at the end
Change: addition
Text:
- **CoM2 Magic Immune units are not animated.** `GetReviveTargets` waives Animate Dead's Magic
  Immunity test for a unit whose owner is player 0, the human (`$005BF382`). The calculator runs
  the test for every owner, so a Magic Immune unit is refused by the Animate Dead control and by
  Animated earlier's Animate Dead outcome on either card (user, 2026-11-09): no result depends on
  which side is the human.
