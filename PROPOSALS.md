<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: AGENT_WORKFLOW.md
Section: Game evidence for a MoM 1.31 fixture
Change: deletion
Text:
`node tools/mom131_attack_compare.js <fixture>`. Its default mode enumerates the attack exactly,

Document: AGENT_WORKFLOW.md
Section: Game evidence for a MoM 1.31 fixture
Change: addition
Text:
`node tools/attack_compare.js --version mom_1.31 <fixture>`. Its default mode enumerates the attack exactly,

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
`Calculator/units_<version>.js` and `Calculator/unit_types_mom131.js` are build products of the

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
`Calculator/units_<version>.js` and `Calculator/unit_types_<build>.js` are build products of the

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- A matchup that combat entry cannot construct, including one that loses the last unit on a
  side, returns zero damage to both sides and names the engine test that prevented the click.
  Once both sides have a participant, an engine test before the first action that would make a
  side retreat (MoM 1.31: `0x7B750`'s call of `0x9F7B8` at `0x7B81D`, which before the first input
  poll is reached only at `0x6B3EE`, when card A's side is the strategic attacker and no city is
  on the combat square) is taken as not firing.

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
- A matchup that combat entry cannot construct, including one that loses the last unit on a
  side, returns zero damage to both sides and names the engine test that prevented the click.
  Once both sides have a participant, an engine test before the first action that would make a
  side retreat (MoM 1.31: `0x7B750`'s call of `0x9F7B8` at `0x7B81D`, which before the first input
  poll is reached only at `0x6B3EE`, when card A's side is the strategic attacker and no city is
  on the combat square; CP 1.60: the same call, which when no city is on the combat square is
  reached before the combat loop at `0x6B3EE`, and also at `0x7467B` when card A's side is the
  strategic attacker) is taken as not firing.

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
  quality (MoM 1.31 `Create_Unit`, 131:0x97C9A, 0x97CFC), except that Zombies and Werewolves keep
  the card's weapon quality, since the game also makes them from a normal unit in place (Zombie
  Mastery, 131:0x9C441; Lycanthropy, 131:0xADA5A). A unit that Chaos Channels, Black Channels or

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
  quality (MoM 1.31 and CP 1.60 `Create_Unit`, 0x97C9A, 0x97CFC), except that Zombies and
  Werewolves keep the card's weapon quality, since the game also makes them from a normal unit in
  place (Zombie Mastery, 131:0x9C441, 160:0x9C460; Lycanthropy, 0xADA5A in both). A unit that
  Chaos Channels, Black Channels or

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
  game also makes by converting a unit in place (MoM 1.31: Zombies by Zombie Mastery, Werewolves

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
  game also makes by converting a unit in place (MoM 1.31 and CP 1.60: Zombies by Zombie Mastery, Werewolves

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
  input (in MoM 1.31 the wizard's combat cast `0x831CB`, whose chooser `0xB9B60` can return a
  spell, and the units' turn `0x8972C`) nor any other action before the click. What was cast or

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
  input (in MoM 1.31 and CP 1.60 the wizard's combat cast `0x831CB`, whose chooser `0xB9B60` can
  return a spell in MoM 1.31, and the units' turn `0x8972C`) nor any other action before the
  click. What was cast or

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- The card's Undead marker is admitted if either: the unit type isn't Fantastic; or the unit isn't
  a hero, isn't Death-race, and isn't one of the six combat-summon types. Death-race is the battle
  race at the marker's stage.

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
- The card's Undead marker is admitted if either: the unit type isn't Fantastic and, in CP 1.60,
  the unit isn't a hero carrying a Chaos Channels outcome; or the unit isn't a hero, isn't
  Death-race, and isn't one of the six combat-summon types. Death-race is the battle race at the
  marker's stage.

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
In MoM 1.31, each Received holy bonus and Received resistance to all control states

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
In MoM 1.31 and CP 1.60, each Received holy bonus and Received resistance to all control states

Document: TESTS.md
Section: 3. citations
Change: addition
Text:
  A site is collected for each build whose `#if BUILD` arms compile it, with that build's address
  (`AT(<131>, <160>)`, `native/recorder.c`). A CP 1.60 site also resolves against a comment of the
  routine that carries a 131 field and no 160 field, in text CP 1.60 compiles: CP 1.60 shares 1.31's
  addresses there (the reconstruction README's `160:=`).
