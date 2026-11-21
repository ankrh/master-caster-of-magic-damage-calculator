<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullet after "In Warlord a card's Frozen control states that a freeze before the click left the unit Frozen, …"
Change: addition
Text:
- In CoM2 a card's Frozen control states that the other side cast Ice Bolt (`spells.ini` [13]) on
  the unit in the combat and that it left the unit Frozen. It is a combat request, cast as the
  engine casts Ice Bolt: `CombatSpellEffect`'s SpellGroup 4 arm calls
  `ApplyDamageSpell(SpellTargetUnit, 13, 0)` (`$005CA46B`,
  `Reference docs/Caster binary/F933.evidence.md`). Ice Bolt's damage is part of the card's Damage
  Taken: the call's `DamageSpell`, `AmplifiedDamage` and `Dealdamage` (`$005C1983..$005C19EA`) are
  taken as not executed, and its Frozen store runs (`$005C1B10..$005C1BD4`). Where the store's
  test leaves the unit unfrozen, the control is refused (user, 2026-11-21).
