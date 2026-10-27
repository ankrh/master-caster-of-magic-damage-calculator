<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture, after the paragraph ending "CoM2 and Warlord share the routines of their one `Caster.exe`, and each has its own script functions and INI data."
Change: addition
Text:
The exact-distribution solver is one engine-free core shared by both engines; each engine supplies
its own step kinds, kernels, plan and sampler, in its own wasm build, so the core holds no game
rule (user, 2026-10-25; `Reference docs/Modern solver design.md`, option (c)).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A city wall segment the engine marks damaged"
Change: deletion
Text:
In CoM2 a damaged segment is one in
  state 2 of the combat wall-state array, which `destroywall` stores after a Wall Crusher attack
  (`Combat.AttackAndWallHelpers.pas`:324–329; `Combat.PerformAttacks.pas`:92, 147).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A city wall segment the engine marks damaged"
Change: addition
Text:
In CoM2 a damaged segment is one in
  state 2 of the combat wall-state array, which Wall Crusher, Disrupt or Cracks Call leave
  (`Reference docs/Caster binary/F856.3.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "The Ranged attack control states which kind of attack", at its end
Change: addition
Text:
In CoM2 the control states that the player clicks without Shift when ticked and holds Shift when
  unticked (`Reference docs/Caster binary/F521.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A melee click is made by an attacker whose shots are spent", at its end
Change: addition
Text:
In CoM2 no spent-shots record is stated (`Reference docs/Caster binary/F521.evidence.md`).

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In the DOS versions card A's side is player 0"
Change: addition
Text:
- In CoM2 card A's side is player 0, the human, and card B's side is player 1, a wizard rather
  than the neutral player 15 (`Reference docs/Caster binary/F853.evidence.md`). A count of the
  players holding an effect ranges 0 to 14, and of holders owning neither card's side 0 to 12.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A unit's stored level at the click is", at its end
Change: addition
Text:
In CoM2 it is `UnitEXPToLevel` of the card's stated experience
  (`Reference docs/Caster binary/F854.1.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A unit of a Fantastic type row is stated as the game creates it", at its end
Change: addition
Text:
In CoM2 such a unit is the one `NewUnit` creates, with none of `CreateUnit.CAS`'s grants, and a
  Werewolf the one `WereWolfEffect` makes of the unit it converts
  (`Reference docs/Caster binary/F854.1.evidence.md`, `F854.4.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A grant made when a unit is built in a city", at its end
Change: addition
Text:
In CoM2 the grants are those `CreateUnit.CAS` makes for a unit a city builds
  (`Reference docs/Caster binary/F854.1.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A card that states an already-converted unit", after the sentence ending "is an invalid matchup in a water battle."
Change: addition
Text:
In CoM2 the same holds for a card marked Combat Summoned whose summon the combat spellbook
  refuses on every square of its side (`Reference docs/Caster binary/F856.2.evidence.md`).

Document: CLAUDE.md
Section: Rulings, after the paragraph beginning "In MoM 1.31, CP 1.60 and CoM 1, the Ally has Wind Walking control"
Change: addition
Text:
In CoM2 the control states the same, with that unit on the combat tile
(`Reference docs/Caster binary/F459.1.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In every version, City positions describe placement", at its end
Change: addition
Text:
CoM2 is the same, for the 4x4 `Insidewalls` names (`Reference docs/Caster binary/F459.6.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "The rounds before the click are not simulated", at its end
Change: addition
Text:
In CoM2 the click is made in card A's side's first half-turn after one of card B's side's (user,
  2026-10-27). The half-turns before it are not simulated (user, 2026-10-26): what was cast or
  done in them is stated by the controls, and the requests run before the `CombatEndTurn` that
  starts card A's side's half-turn (user, 2026-10-27), whose reset of that side's units runs
  (user, 2026-10-26) (`Reference docs/Caster binary/F857.1.evidence.md`).
