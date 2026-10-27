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
  In CoM2 the Animated earlier control states a unit that an earlier combat animated and that
  survived it, and which of two ways (user, 2026-10-27). Its Necromancy outcome states a unit
  Necromancy animated at that combat's end and the raising then copied to the card's side
  (`Reference docs/Caster binary/F867.evidence.md`): its stage makes the copy's stores of base
  `EncAnimated`, `EncUndead` and Death Immunity (`$005B5B2D`, `$005B6718`, `$005B6744`), and it is
  admitted on a unit that Necromancy's pass admits, one not a hero, and that the Undead marker's
  CoM2 admission would admit at this stage; the Necromancy budget is taken as having sufficed. Its
  Animate Dead outcome states a unit the card's side returned with Animate Dead in that combat
  (`F856.1.evidence.md`, `F867.2.evidence.md`–`F867.8.evidence.md`): its stage makes the return's
  persistent stores, `OverlandEnchantmentFlags[EncAnimated]` and `[EncUndead]` (`$005CD41B`,
  `$005CD44B`), and it is admitted where `GetReviveTargets` admits a unit (`$005BF388..$005BF3BE`):
  one not a hero, not Combat Summoned and not Undead at this stage, and, unless the card's side is
  player 0, not Magic Immune. The card states the unit's owner, damage and position. A computer
  player's simulation of a combat (`@Castercore@SimulateCombat`, `@Ai@considerattack`) is taken to
  change no unit record (user, 2026-10-27). On a card that marks both this control and the Undead
  marker, the marker is ignored: the animated unit is Undead (user, 2026-10-27).
