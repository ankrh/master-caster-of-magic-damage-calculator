<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TOOLTIPS.md
Section: Tooltip style guide (opening paragraphs)
Change: deletion
Text:
MoM 1.31, MoM CP 1.60, CoM 6.08 and CoM2 1.05.11 have authored descriptions. Other versions show that combat
calculation is not yet implemented. A control a version with authored descriptions offers but its
port does not yet execute reads

Document: TOOLTIPS.md
Section: Tooltip style guide (opening paragraphs), in place of the text deleted above
Change: addition
Text:
Every version has authored descriptions. A control a version offers but its port does not yet
execute reads

Document: CLAUDE.md
Section: Rulings, the city-build Ruling, from "A card stating a grant states that its" to "The reason names the controls."
Change: deletion
Text:
A card stating a grant states that its
  unit was built in a city, and the translation completes the creation city with buildings, city
  enchantments and ores in range that produce exactly the stated grant. The card is refused where
  no completion does: on a unit built by no city or that Built in a city refuses, under Evil
  Presence, or where its marked buildings, its required buildings and their prerequisites, its
  marked ores in range or its Artificer retort force a different grant. The reason names the controls.

Document: CLAUDE.md
Section: Rulings, the city-build Ruling, in place of the text deleted above
Change: addition
Text:
A stated grant is attempted as a request is
  (user, 2026-11-28): the translation completes the creation city with what the card leaves
  unmarked (Built in a city, buildings, city enchantments, ores in range), choosing a completion
  that produces exactly the stated grant and changes nothing else the click reads. Where none
  does (a unit no city builds, a grant the card's marked controls force otherwise, or one every
  completion would buy with another change the click reads), the control has no effect, and is
  marked so on the card and in the matrix.

Document: CLAUDE.md
Section: Rulings, after the bullet "- A click the game would not let the player make is still modelled: ..."
Change: addition
Text:
- The attack is admitted and resolved by the human's rules, whichever card's side the computer
  plays (user, 2026-11-28). Where the computer's attack path admits an attack the human's click
  refuses, or refuses one the click admits (its target chooser, its move map and path finder,
  its base-record ammunition gate), the click's tests decide. This is a Ruling under the
  player-number Ruling, not a model of the computer's choice.

Document: CLAUDE.md
Section: Purpose and scope, the "Out of scope:" sentence
Change: addition
Text:
Auto combat is out of scope (user, 2026-11-28): no side is under the engine's automatic combat
control, and its reads (CoM2 and Warlord `HandleAutoTurn`'s player-0 tests in
`@Aicombat@AiCombatUnitOrders`) are not run.
