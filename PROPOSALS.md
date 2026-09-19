<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Deliberate deviations
Change: addition
Text:
- **The DOS city-garrison defense bonus is not modelled.** `Calc_Battlefield_Bonuses` adds Defense
  to every active battle unit whose controller is the *strategic* defender of a city combat — `+3`
  on 1.31, and `+2` on CP 1.60 and CoM 1 under `walled || wall_of_fire`
  (`combat.c`, 131:0x9A98F..0x9A9CF, com1:0x9A98F..0x9A9CA). It is separate from, and additive to,
  the per-attack `+3`/`+1` the `cityWalls` control does model. Its gate asks for city membership and
  a strategic defender, which this document states the calculator does not hold, so the term has no
  input to read and is absent on all three DOS builds.
