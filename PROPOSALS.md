<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, after the bullet beginning "- In Warlord no Plague random event is active"
Change: addition
Text:
- In Warlord the combat city's Dishearten Prophecy is held by a wizard who owns neither card's
  side, player 2 (user, 2026-11-28), so its block's test of its holder
  (`UnitCalcPre.CAS~"IF (CITYENCHANT(C,CEDisheartenProphesy)>0) THEN {"`) passes whichever card is
  player 0.

Document: CLAUDE.md
Section: Purpose and scope, the Warlord paragraph, the sentence "The creation city's Alchemist's Guild, Sorcerer's Stone and Magic Perimeter are not offered: ..."
Change: deletion
Text:
The creation city's Alchemist's Guild, Sorcerer's Stone and Magic Perimeter are not offered: on a
click's path only `CreateUnit.CAS`'s weapon grants read them, which the Weapon and Armor controls
state (user, 2026-11-28).

Document: CLAUDE.md
Section: Purpose and scope, the Warlord paragraph, in place of the sentence deleted above
Change: addition
Text:
The creation city's Alchemist's Guild, Sorcerer's Stone and Magic Perimeter, and the Alchemist
retort, are not offered: on a click's path only `CreateUnit.CAS`'s weapon grants read them, which
the Weapon and Armor controls state (user, 2026-11-28). The Alchemist retort's other read is a
hero's (`UnitCalcPre.CAS~"IF RETORT(W,Alchemist) THEN {"`).

Document: CLAUDE.md
Section: Rulings, the city-build Ruling's Warlord weapon sentence, "(`CreateUnit.CAS~"ORELEVEL=0;"` block, the Magic Perimeter block, and the Alchemist and Artificer retorts' blocks)" and "its marked ores in range or its retorts force a different grant"
Change: deletion
Text:
  block, and the Alchemist and Artificer retorts' blocks). A card stating a grant states that its
...
  Presence, or where its marked buildings, its required buildings and their prerequisites, its
  marked ores in range or its retorts force a different grant. The reason names the controls.

Document: CLAUDE.md
Section: Rulings, the same places
Change: addition
Text:
  block, the Alchemist retort's block and the Artificer retort's). A card stating a grant states that its
...
  Presence, or where its marked buildings, its required buildings and their prerequisites, its
  marked ores in range or its Artificer retort force a different grant. The reason names the controls.

Document: CLAUDE.md
Section: Rulings, after the bullet beginning "- Which card's side is player 0, the human, and which player 1 is an arbitrary convention"
Change: addition
Text:
- In Warlord the globals' Uphill Battle control states, beside the game option, which strategic
  side is the computer's against a human (user, 2026-11-28): None, AI attacker or AI defender.
  The option is on where the control is not None. Its block gives its bonus to the units of the
  side the control names, in place of its tests of player 0 and of each unit's owner
  (`UnitCalcPre.CAS~"IF ( (A=0) %OR (D=0) )"`). The control states no other difference between
  the human and the computer: any other read that tests them is decided under the
  player-number Ruling.
- In MoM 1.31 and CoM 1 the combat-start passes the engine runs only when the human is the
  strategic attacker (`0x6B3D0`) run as if card A's side is the human (user, 2026-11-28). They
  change hover chains and no measured number; a number found to depend on them is flagged.
