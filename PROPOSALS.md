<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture (the paragraph beginning "`Calculator/units_<version>.js` and `Calculator/unit_types_<build>.js` are build products")
Change: deletion
Text:
`Calculator/units_<version>.js` and `Calculator/unit_types_<build>.js` are build products of the

Document: CLAUDE.md
Section: Architecture (the same paragraph)
Change: addition
Text:
`Calculator/units_<version>.js`, `Calculator/unit_types_<build>.js`, `Calculator/ini_com2.js` and
`Calculator/caster_records.js` are build products of the

Document: CLAUDE.md
Section: Architecture (the paragraph ending "A rider histogram is not capped"), after "Extra Hits included (user, 2026-10-25)."
Change: addition
Text:
A remaining HP below zero is read as zero (user, 2026-11-03). In CoM2 the record the click leaves
is read after the attack's closing `RecalculateUnits` (`Combat.PerformAttacks.pas`:123, :330), run
on each side's own prepared state (user, 2026-11-03).

Document: CLAUDE.md
Section: Input/output contract, the paragraph beginning "Life Steal's source-HP histogram", at its end
Change: addition
Text:
In CoM2 each heal's HP is read as the closing `RecalculateUnits` would leave it (user, 2026-11-03).

Document: CLAUDE.md
Section: the paragraph beginning "In CoM2, each Received holy bonus", after "(`AddtoAuraTable`, :2753–2767)."
Change: addition
Text:
They enter after the table's clear and before the provider scan (user, 2026-11-03).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "The card's Undead marker is admitted", at the end of its CoM2 paragraph
Change: addition
Text:
  Its stage, and Animated earlier's, ends with `RecalculateUnit` of the unit, and the raising's
  tests read the record recalculated after the earlier conversions (user, 2026-11-03).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In CoM 1, a card marked Raise Dead or Animate Dead", at the end of its CoM2 paragraph
Change: addition
Text:
  Damage below what the return left was healed by one `Combatheal(u, d, False, True)`, the Herb
  Mastery and Regeneration heal (`$005BCB0A`, `$005BCB72`) (user, 2026-11-03).

Document: CLAUDE.md
Section: Rulings, the CoM2 Combat Summoned paragraph, after "the Level control has no effect (user, 2026-10-28)."
Change: addition
Text:
  A unit type that more than one combat summon creates is unsupported as Combat Summoned (user,
  2026-11-03).

Document: CLAUDE.md
Section: Input/output contract, the paragraph beginning "Hovering a final modified value", after "is not a change."
Change: addition
Text:
A value that changes and returns to its base, as a floor can return it, is a modified value (user,
2026-11-03).
