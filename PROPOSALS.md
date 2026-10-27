<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, after the bullet "The card's Undead marker is admitted if either: …"
Change: addition
Text:
  In CoM2 the marker states a unit that `Combatend` raised as Undead after an earlier combat: one
  that died of undead damage on the losing side and was copied to the winner, the card's side, or a
  neutral lair's defender rebuilt from such a copy (`Reference docs/Caster binary/F867.evidence.md`).
  Its stage makes the raising's stores of base `EncUndead` and Death Immunity (`$005B6718`,
  `$005B6744`). It is admitted on a unit that is not a hero and not Combat Summoned, and whose
  record at the marker's stage, without the card's requests that are not conversions, is not
  Non-Corporeal, not Death Immune and not Magic Immune; the raising's Black Sleep test and, for a
  supernatural unit, its casting-skill test are taken as passed.

Document: CLAUDE.md
Section: Rulings, the bullet "Marked effects are admitted in stages", its CoM2 sentence
Change: deletion
Text:
  In CoM2 the conversions are, in this order, the Chaos Channels outcomes, the Undead marker, Blood
  Lust and Destiny in the overland stages, and Raise Dead and Animate Dead, conversions of the
  combat stage as in CoM 1 (`Reference docs/Caster binary/Units.RecalculateUnits.pas`,
  `F368.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet "Marked effects are admitted in stages", in place of the deleted CoM2 sentence
Change: addition
Text:
  In CoM2 the conversions are, in this order, the Chaos Channels outcomes, the Undead marker,
  Animated earlier, Blood Lust and Destiny in the overland stages, and Raise Dead and Animate Dead,
  conversions of the combat stage as in CoM 1 (`Reference docs/Caster binary/Units.RecalculateUnits.pas`,
  `F368.evidence.md`).

Document: CLAUDE.md
Section: Rulings, after the bullet "In CoM 1, the Animated earlier control states …"
Change: addition
Text:
  In CoM2 the Animated earlier control states a unit that Necromancy animated at the end of an
  earlier combat and that the raising then copied to the card's side
  (`Reference docs/Caster binary/F867.evidence.md`; user, 2026-10-27). Its stage makes the copy's
  stores of base `EncAnimated`, `EncUndead` and Death Immunity (`$005B5B2D`, `$005B6718`,
  `$005B6744`); the card states the copy's owner, damage and position. It is admitted on a unit
  that Necromancy's pass admits, one not a hero, and that the Undead marker's CoM2 admission
  would admit at this stage; the Necromancy budget is taken as having sufficed. On a card that
  marks both, the Undead marker is ignored: the animated unit is Undead (user, 2026-10-27).
