<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, after the bullet beginning "A grant made when a unit is built in a city"
Change: addition
Text:
- A custom card's unit answers an engine test of its unit-type row against a range of rows
  (MoM 1.31 `Calc_Unit_Level`'s tests against Magic Spirit's row, `0x97654` and `0x977EF`) from
  its Fantastic control: a non-Fantastic custom card is below the first summoned creature's row,
  a Fantastic one at or above it.

(From the user's F504 decision, 2026-09-30, option 2.)

Document: CLAUDE.md
Section: Rulings, after the bullet beginning "The combat reaches the click."
Change: addition
Text:
- A side's turn before the click that runs without player input takes no action. In MoM 1.31
  its wizard's combat cast (`0x831CB`, which casts when the chooser `0xB9B60` returns a spell)
  is taken as choosing none, and its units' turn (`0x8972C`) as acting with none. What such a
  turn could have done is stated by the cards' controls.

(F513. F423, `Reference docs/DOS reconstructed/F423.chooser.evidence.md`: the chooser can return a spell at combat start, e.g. Entangle, Blur or Call Chaos, when the wizard's spell-list bytes and mana words the calculator does not state allow it; the engine cannot settle it for a card, so a Ruling must.)
