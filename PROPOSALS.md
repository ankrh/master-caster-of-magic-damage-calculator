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
- The rounds before the click are not simulated: neither the turns that run without player
  input (in MoM 1.31 the wizard's combat cast `0x831CB`, whose chooser `0xB9B60` can return a
  spell, and the units' turn `0x8972C`) nor any other action before the click. What was cast or
  done in them, in whichever round and by whichever side, is stated by the cards' and the
  globals' controls, and a marked effect is applied as a request after the combat loads. Which
  side is the computer player is not known, so a restriction the engine places only on the
  computer's choice of spell or target is not applied; the spell's own admission is.

(F513. F423, `Reference docs/DOS reconstructed/F423.chooser.evidence.md`: the chooser can return a spell; F511, `F511.units-turn-target.evidence.md`: card B's units' turn can act before the click. Which side is the human is a convention (user, 2026-09-30).)
