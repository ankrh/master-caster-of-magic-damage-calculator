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
