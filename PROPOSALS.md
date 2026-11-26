<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture, the paragraph beginning "Damage is applied in phases"
Change: deletion
Text:
In CoM2 the record the click leaves is read after the attack's closing `RecalculateUnits` (`Combat.PerformAttacks.pas`:123, :330), run on each side's own prepared state (user, 2026-11-03).

Document: CLAUDE.md
Section: Architecture, the paragraph beginning "Damage is applied in phases"
Change: addition
Text:
In CoM2 and Warlord the record the click leaves is read after the attack's closing `RecalculateUnits` (`Combat.PerformAttacks.pas`:123, :330), run on each side's own prepared state (user, 2026-11-03).

Document: CLAUDE.md
Section: Input/output contract, the paragraph beginning "Life Steal’s source-HP histogram"
Change: deletion
Text:
In CoM2 each heal's HP is read as the closing `RecalculateUnits` would leave it (user, 2026-11-03).

Document: CLAUDE.md
Section: Input/output contract, the paragraph beginning "Life Steal’s source-HP histogram"
Change: addition
Text:
In CoM2 and Warlord each heal's HP is read as the closing `RecalculateUnits` would leave it (user, 2026-11-03).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In Warlord Goblin Pox is a fixed setting", after "is card A's side's."
Change: addition
Text:
That unit is a Goblin (`UNITS.INI` Race 25, `RCGoblin`) and one of the Goblins card A's Ally Goblins control counts: a matchup whose globals state it while card A's Ally Goblins is 0 is invalid, and the reason names both controls (user, 2026-11-25).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A city wall segment the engine marks damaged"
Change: deletion
Text:
- A city wall segment the engine marks damaged (MoM 1.31 `walls[]` value 2) was damaged by Wall
  Crusher, or in CoM 1 also by Disrupt or Cracks Call (`com1:0x82EC9`), which store the same value.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A city wall segment the engine marks damaged"
Change: addition
Text:
- A city wall segment the engine marks damaged (MoM 1.31 `walls[]` value 2) was damaged by Wall
  Crusher (`0x9B4F0`), Disrupt (`0x82EC9`) or Cracks Call (`0xAA6D0`), which store the same value
  in all three DOS builds (`Reference docs/DOS reconstructed/F949.evidence.md`).

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In CoM2 a card's Frozen control states"
Change: addition
Text:
- In CoM2 a card's Buried control states that the other side cast Cracks Call (`spells.ini` [11])
  on the unit in the combat and that it buried the unit (user, 2026-11-25). It is a combat
  request, cast as the engine casts Cracks Call: `CombatSpellEffect`'s arm for it runs
  `destroywall` at the target square, then `SpellCracksCall.CAS` (`$005CB71F..$005CB7AA`,
  `Reference docs/Caster binary/F856.3.evidence.md`). The script's `RND(100)<25` is taken as drawn
  below 25, and its `DEALCOMBATDAMAGE` as not executed: the cast's damage is part of the card's
  Damage Taken. Where the script's tests leave the unit unburied, on a merging, flying or
  Non-Corporeal unit or one neither a hero nor base Fantastic, the control is refused. A buried
  unit cannot move from the cast to the click, so the cast targets the square the unit stands on
  at the click, a square of its card's City position, on which the unit stands from the cast as
  the Warlord City-position Ruling stands a unit. On a unit whose City position is Wall, the
  control is refused under intact City walls: the cast damaged the segment under it
  (`destroywall`, `$005CB738`, `MODDING.INI` `CracksCallDestroyWall=1`), which the card states by
  City walls Damaged, and the reason names both controls.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In Warlord each card's side is a wizard or the neutral player"
Change: deletion
Text:
- In Warlord each card's side is a wizard or the neutral player, player 15, and two neutral sides
  are an invalid matchup (user, 2026-11-21). A side is neutral exactly when its card marks a
  control that states what only the neutral player has: one of the game options that act only on
  the neutral player's units and the combats it fights (Khan the Conqueror, Unstoppable Stampede,
  Nodeborne Souls, Cosmic Chessboard), whose mark also states the option is on, or an outcome of
  one of them. Otherwise the side is a wizard's, card A's player 0 and card B's player 1, as in
  CoM2. On a neutral side, a control that states what its wizard holds, a retort or a wizard's
  global enchantment, is refused: the neutral player holds none (`RETORT` and `HASGLOBAL` return 0
  for player 15, `Reference docs/Caster binary/F854.3c.evidence.md`). Any other game option
  (`SCORINGOPTION`) is on only where the globals state it (Uphill Battle, Gods Play Dices);
  Strategic Combat is off.

Document: CLAUDE.md
Section: Rulings, in place of the bullet deleted above
Change: addition
Text:
- In Warlord each card's side is a wizard's, card A's player 0 and card B's player 1, as in CoM2;
  neither is the neutral player, player 15 (user, 2026-11-26). A game option (`SCORINGOPTION`) is
  on only where the globals state it (Uphill Battle, Gods Play Dices); Strategic Combat is off.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A script statement whose error ends the game"
Change: deletion
Text:
In Warlord one is reachable: the lair Great Unbinding block's `GOTO` into an ended
  `FOR N` loop, which stops at `NEXT N` with "Next Without For"
  (`EnterCombat.CAS!NOGREATUNBINDINGLAIR!-11 "IF (FANTASTIC(U)=0) THEN { GOTO"`,
  `Reference docs/Caster binary/F924.evidence.md`), with a neutral defender, an attacker holding
  Great Unbinding and a non-Fantastic unit.

Document: CLAUDE.md
Section: Purpose and scope, the paragraph beginning "In Warlord (user, 2026-11-20)", at its end
Change: addition
Text:
The game options Khan the Conqueror, Unstoppable Stampede, Nodeborne Souls and Cosmic Chessboard
are not offered: they act only on the neutral player's units and combats, and no card's side is
the neutral player. Their effects at the click are stated by other controls: Khan the Conqueror's
by the Tactician and Warlord retorts, and the combat and unit enchantments Nodeborne Souls and
Cosmic Chessboard pick by those enchantments' controls; Unstoppable Stampede changes only
regeneration (user, 2026-11-26).
