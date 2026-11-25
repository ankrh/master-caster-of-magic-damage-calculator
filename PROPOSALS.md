<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In Warlord a card's Frozen control states"
Change: addition
Text:
- In Warlord a card's Trapped control states that a trap the other side laid caught the unit
  before the click, and its Buried control that the other side's Cracks Call buried it (user,
  2026-11-20, `Reference docs/Warlord control set.md` D8); their damage is part of the card's
  Damage Taken. Each is refused where the draw's own tests skip the unit: the trap's
  (`CombatEndTurn.CAS!NOTFAIRYMAZE!` to `CombatEndTurn.CAS!NOTTRAPTILE!`), and for Buried Cracks
  Call's target screen and `SpellCracksCall.CAS`'s tests. Trapped, Frozen and Buried are stated in
  that order, among the other side's curses on the unit that make no resistance roll.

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
Section: Rulings, new bullet after the one beginning "In Warlord a card's Trapped control states" (proposed above)
Change: addition
Text:
- In Warlord a Buried control on a unit whose City position is Wall is refused under intact City
  walls: the Cracks Call that buried it damaged the segment under it (`destroywall`, `$005CB738`,
  `MODDING.INI` `CracksCallDestroyWall=1`), which the card states by City walls Damaged, and the
  reason names both controls (user, 2026-11-25).
