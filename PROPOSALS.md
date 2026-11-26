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
Section: Rulings, the bullet beginning "In Warlord each card's side is a wizard's"
Change: deletion
Text:
A game option (`SCORINGOPTION`) is
  on only where the globals state it (Uphill Battle, Gods Play Dices); Strategic Combat is off.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In Warlord each card's side is a wizard's"
Change: addition
Text:
A game option (`SCORINGOPTION`) is
  on only where the globals state it (Uphill Battle), except Gods Play Dices, which the hashed-outcomes
  Ruling states; Strategic Combat is off.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In Warlord `EnterCombat.CAS`'s outcomes hashed from the turn"
Change: deletion
Text:
A card's Gods Play Dices control states
  which dice flag the hash stored, or none (`EnterCombat.CAS!NODEISSOULESS!`), and a flag is refused
  when the globals do not state the option.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In Warlord `EnterCombat.CAS`'s outcomes hashed from the turn"
Change: addition
Text:
A card's Gods Play Dices control states
  which dice flag the hash stored, or none (`EnterCombat.CAS!NODEISSOULESS!`), and the game option
  Gods Play Dices is on exactly when either card states a flag (user, 2026-11-26).
