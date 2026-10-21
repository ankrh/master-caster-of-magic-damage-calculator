<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In CoM 1, a card marked Raise Dead or Animate Dead"
Change: addition
Text:
- In CoM 1, the Animated earlier control states a unit that Animate Dead returned in an earlier
  combat and that survived it. It is a conversion of the overland stages, after the Undead
  marker: its stage makes the return's persistent stores, `_UNITS.enchantments` set to
  `UE_ANIMATED` alone and the Undead mutation (`com1:0xAB724`, `0xAB782`), with the unit owned by
  the card's side and not on the combat-summon plane, and none of its battle-record stores. It is
  admitted where the return admits a unit: one not Undead, not a hero and not Combat Summoned
  (`com1:0xAB52B..0xAB53F`). The unit then loads as any unit does: the overland requests of the
  stage after it are cast on the animated unit, its stored level is recomputed by the stored-level
  Ruling, and its Damage Taken is ordinary.

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "In CoM 1, a card marked Raise Dead or Animate Dead"
Change: addition
Text:
  Animate Dead does not recompute the unit's stored level, so a unit it returns keeps the level
  it had before it died (`com1:0xAB474..0xAB842`; Raise Dead stores it again, `com1:0xAB3A6`).

Document: CLAUDE.md
Section: Purpose and scope, the paragraph beginning "In CoM 1 (user, 2026-10-20 and 2026-10-21)"
Change: deletion
Text:
or the Rulings take the cast as landed. Stasis is not offered, because it only stops the unit
acting, so the attack is not made. Terror is offered, because it also lowers the unit's To Hit.

Document: CLAUDE.md
Section: Purpose and scope, the paragraph beginning "In CoM 1 (user, 2026-10-20 and 2026-10-21)", in place of the text deleted above
Change: addition
Text:
or the Rulings take the cast as landed. Stasis is not offered, because it only stops the unit
acting, so the attack is not made. Warp Wood only removes a unit's ranged attack, which the
Ranged attack control states. Confusion's outcomes only stop a unit acting or move it to the
other side, and Possession and Creature Binding only move it to the other side, which the cards
state by where the unit is placed. Terror is offered, because it also lowers the unit's To Hit.

Document: CLAUDE.md
Section: Rulings, bullet beginning "A city wall segment the engine marks damaged"
Change: deletion
Text:
- A city wall segment the engine marks damaged (MoM 1.31 `walls[]` value 2) was damaged by Wall
  Crusher. Damaged city walls are walls whose every segment is damaged.

Document: CLAUDE.md
Section: Rulings, in place of the bullet deleted above
Change: addition
Text:
- A city wall segment the engine marks damaged (MoM 1.31 `walls[]` value 2) was damaged by Wall
  Crusher, or in CoM 1 also by Disrupt or Cracks Call (`com1:0x82EC9`), which store the same value.
  Damaged city walls are walls whose every segment is damaged.

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "A card that states an already-converted unit"
Change: addition
Text:
  A card marked Combat Summoned states the unit as the combat summon's `Create_Unit` makes it;
  no in-place conversion is stated.
