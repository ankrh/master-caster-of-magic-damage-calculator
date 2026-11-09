<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, the bullet on the rounds before the click, after "In CoM2 a `CETProcess` phase before the click that would deal damage or heal is taken as not firing (user, 2026-10-28)."
Change: addition
Text:
  In CoM2 `CombatEndTurn`'s Dark Force damage before the click (`Dealdamage`, `$005BCBB0`) is
  part of the card's Damage Taken (user, 2026-11-04): it is taken as not dealt, and the unit's
  damage at the click is the Damage Taken the card states.

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In CoM2 the Chaos Surge and Blazing Eyes controls state how many players hold each"
Change: addition
Text:
- In CoM2 the globals' node aura states the aura of the combat tile. `RecalculateUnits` reads
  each unit's aura at its persistent tile, and every participant stands on the combat tile
  (`Reference docs/Caster binary/F897.evidence.md`); a conquered tower's garrison admitted from
  the other plane, which reads its own square, is taken to read the same aura (user, 2026-11-04).
