<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TOOLTIPS.md
Section: the bullet beginning "A level-bonus line names the level the log holds at the write"
Change: deletion
Text:
- A level-bonus line names the level the log holds at the write, on the hero or normal ladder,
  and, when the level's last write is a change, that write's cause in parentheses. A Hit Points
  level term names the level the routine computes it at, with the cause that raised it there
  (`Heroism`, `Crusade`); a level past the ladder's top is `Level N`.

Document: TOOLTIPS.md
Section: in place of the bullet deleted above
Change: addition
Text:
- A level-bonus line names the level the log holds at the write, on the hero or normal ladder,
  and in parentheses the causes that raised the level there, in the engine's order
  (`Champion level (Heroism, Warlord retort, Crusade)`); a level reached from experience alone
  names none. A Hit Points level term names the level the routine computes it at, with the
  causes of the stored level and those the routine adds; a level past the ladder's top is
  `Level N`.

Document: CLAUDE.md
Section: Architecture, the sentence "A matrix cell that does not resolve exactly within the deadline is sampled and marked as an estimate."
Change: deletion
Text:
A matrix cell that does not resolve exactly within the deadline is sampled and marked as an estimate.

Document: CLAUDE.md
Section: Architecture, in place of the sentence deleted above
Change: addition
Text:
A matrix cell that does not resolve exactly within the deadline is sampled, and is shown and
exported as an exact cell is (user, 2026-10-23).
