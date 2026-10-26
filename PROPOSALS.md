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
  state 2 of the combat wall-state array, which `destroywall` stores after a Wall Crusher's attack
  or move, Disrupt or Cracks Call (`Reference docs/Caster binary/F856.3.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In every version, city context is fixed before preparing units", after the sentence ending "takes the answer that selects none."
Change: addition
Text:
In CoM2 the combat square's `LandType` is none of 13, 14 and 15, so
  `InitializeCombatSpellcasting`'s node counters (`$5CCBC5..$5CCD21`) do not run, and a unit's
  overland tile is land unless Sailing states water (`IsNonlandTile` at `$59DBD0`, `$5F2A93`;
  `Reference docs/Caster binary/F857.4.evidence.md`).
