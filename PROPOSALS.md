<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, the paragraph beginning "In CoM2 the click is made in card A's side's first half-turn"
Change: addition (after "before the click (user, 2026-10-28).")
Text:
  A combat summon that makes card A's unit, and a Raise Dead or Animate Dead that returns it, are
  cast in an earlier half-turn of card A's side, before the `CombatEndTurn` that starts its
  half-turn, so card B's side's requests on that unit follow them (user, 2026-11-03).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "Marked effects are admitted in stages."
Change: deletion
Text:
, curses last
(in "The combat then loads and its requests run, curses last, after every conversion.": the
order within the stage is the cast-order bullet's, which this restates in part)

Document: CLAUDE.md
Section: Rulings, the paragraph beginning "In CoM2 the click is made in card A's side's first half-turn"
Change: addition (after "before the click (user, 2026-10-28).")
Text:
  The half-turns are made by `CombatEndTurn` (user, 2026-11-03): card A's side's half-turn, in
  which its benefiting combat requests, the globals frame's combat enchantments it casts, its
  combat summon and its returns are cast; then card B's side's, in which its combat requests are
  cast; then the `CombatEndTurn` that starts the click's half-turn.

Document: CLAUDE.md
Section: Rulings, the city-build bullet, after "In CoM2 the grants are those `CreateUnit.CAS` makes for a unit a city builds (`Reference docs/Caster binary/F854.1.evidence.md`)."
Change: addition
Text:
  As CoM 1's Uranus' Blessing, a city with Philosopher's Stone grants magic weapons, and with the
  ore in range Mithril, Adamantium or Orihalcon, whatever its race and buildings (user, 2026-11-03;
  `Reference docs/Caster binary/F854.3c.evidence.md`, *Findings*): the translation states such a
  city for a card whose Weapon is one of these grants.

Document: CLAUDE.md
Section: Rulings, the city-build bullet, after the Philosopher's Stone addition above
Change: addition
Text:
  In CoM2 the Orihalcon mark states that the Philosopher's Stone city granted Orihalcon with magic
  weapons, and is refused on a card whose Weapon is Normal (user, 2026-11-03).

Document: CLAUDE.md
Section: Rulings, the paragraph beginning "In CoM2 the click is made in card A's side's first half-turn"
Change: addition (after the half-turn addition above, "then the `CombatEndTurn` that starts the click's half-turn.")
Text:
  Whichever side is the strategic attacker, the half-turns follow the engine's own order from
  combat entry, with the same casts in each (user, 2026-11-03): round 1 opens with the strategic
  defender's half-turn, and where that is card B's side, a `CombatEndTurn` first starts card A's.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In CoM2 card A's side is player 0, the human"
Change: addition (at the end of the bullet)
Text:
  The strategic attacker's wizard is hostile to the strategic defender's and holds no treaty with
  it (user, 2026-11-03), so `nonlaircombat`'s tests of hostility and treaties
  (`$005943D4`, `$00594487`) do not stop the combat.
