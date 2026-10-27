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

Document: CLAUDE.md
Section: Rulings, the bullet beginning "The Ranged attack control states which kind of attack", at its end
Change: addition
Text:
In CoM2 the control states whether the player holds Shift. Ticked, Shift is up, and
  `@Ui@HumanAttackType` (`$006D20AC`) makes the click ranged when `Rangedattackvalid`
  (`$005BB5AC`) holds, which tests no distance, and melee otherwise, which is refused as above;
  unticked, Shift is held and the click is melee (`Reference docs/Caster binary/F521.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A melee click is made by an attacker whose shots are spent", at its end
Change: addition
Text:
In CoM2 no such record is stated: Shift makes the click melee whatever the attacker's
  ammunition, and nothing between the click and `PerformMeleeAttack` writes a unit field
  (`Reference docs/Caster binary/F521.evidence.md`).

Document: CLAUDE.md
Section: Deliberate deviations, the bullet beginning "A melee click's spent shots are not shown on the card", at its end
Change: addition
Text:
It has no CoM2 counterpart, since CoM2 states no spent-shots record.

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In the DOS versions card A's side is player 0"
Change: addition
Text:
- In CoM2 card A's side is player 0, the human, whose click `humancombatturn` admits
  (`$005BAF80..$005BAFB8`), and card B's side is player 1, a wizard. Every per-wizard read on the
  stat, admission and attack paths skips player 15, for which `HasGlobalEnchantment` answers True
  for every global enchantment (`$00590DB8..$00590DC2`), and no compiled read on those paths tests
  another literal player (`Reference docs/Caster binary/F853.evidence.md`). A count of the players
  holding an effect ranges 0 to 14, and of holders owning neither card's side 0 to 12: the wizards
  are `GD.Wizards[0..GD.Maxwizards]`, and a new game stores `Maxwizards` at most 13
  (`$005709ED..$00570A1E`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A unit's stored level at the click is", at its end
Change: addition
Text:
In CoM2 the stored level is `UnitEXPToLevel` of the card's stated experience
  (`$005A7F30..$005A8084`): one more than the thresholds `ExpForLevel[2..]` it reaches, at most
  9 for a hero and 4 otherwise, and 1 for a Fantastic unit
  (`Reference docs/Caster binary/F854.1.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A unit of a Fantastic type row is stated as the game creates it", at its end
Change: addition
Text:
In CoM2 such a unit is the template `NewUnit` copies, at level 1 with experience 0 and none of
  `CreateUnit.CAS`'s grants (`Reference docs/Caster binary/F854.1.evidence.md`); Lycanthropy's
  Werewolves are row 168 copied over the whole record but its overland enchantments, owner and
  position, at level 1 (`WereWolfEffect` `$5C459C..$5C47E4`; `F854.4.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A custom card's unit answers an engine test of its unit-type row", at its end
Change: addition
Text:
In CoM2 every compiled test of a unit's type is an equality (with 81, 190, 173, `ChosenUnitID`
  and 44 on the card's paths), so a custom card answers each by its type id alone
  (`Reference docs/Caster binary/F854.4.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A grant made when a unit is built in a city", at its end
Change: addition
Text:
In CoM2 the grants are `CreateUnit.CAS`'s, which `Newunitfromcity` runs for every unit a city
  builds (`$0059714F`; `Reference docs/Caster binary/F854.1.evidence.md`, `F854.2.evidence.md`):
  base `EnchantmentFlags` 1–4 (magic, Mithril, Adamantium and Orihalcon weapons) and a level
  stored with its `ExpForLevel` experience (`F854.3a.evidence.md`), on the conditions
  `F854.3c.evidence.md` lists, evaluated as `F854.3b.evidence.md` and `F854.3d.evidence.md` read
  them.

Document: CLAUDE.md
Section: Rulings, the bullet beginning "Damage Taken is the damage the unit has when the click is made", after the sentence ending "heals none of it."
Change: addition
Text:
In CoM2 Exaltation (`Combatheal(t, ExaltationHealedamount, True, False)`,
  `$005CA5EC..$005CA5FA`) cast before that damage heals none of it and adds its amount, divided by
  the living figures, to the unit's bonus HP, at most 90
  (`Reference docs/Caster binary/F856.1.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A card that states an already-converted unit", after the sentence ending "is an invalid matchup in a water battle."
Change: addition
Text:
In CoM2 the combat spellbook refuses a summon square by square: on a sea square (terrain 2)
  unless the summoned type has water walking, flying, Sailing or Non-Corporeal
  (`ValidCombatSpellTarget` `$0053C951..$0053CAB6`;
  `Reference docs/Caster binary/F856.2.evidence.md`). A water battle's squares are all sea but
  for an islanded side's (terrain 12; `F459.3.evidence.md`, `F459.5.evidence.md`), so a card
  marked Combat Summoned whose unit has none of those is an invalid matchup in a water battle
  unless its side has an island.

Document: CLAUDE.md
Section: Rulings, after the paragraph beginning "In MoM 1.31, CP 1.60 and CoM 1, the Ally has Wind Walking control"
Change: addition
Text:
In CoM2 that unit, standing on the combat tile with calculated Wind Walking, sets its side's
island flag (`$0059488D`, `$005948FB`), which admits every unit of the side to a water battle
(`$00594B7E`, `$00594BC0`; `Reference docs/Caster binary/F459.1.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In every version, City positions describe placement", at its end
Change: addition
Text:
CoM2 is the same: Wall names the twelve squares `ctws` numbers around `Insidewalls`' 4x4 (x 6..9,
  y 10..13; `$005B3ED8..$005B3EF6`, `$005BB0DC..$005BB1C5`) and Inner its four inner squares
  (`Reference docs/Caster binary/F459.6.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "In CoM 1 the battle records at the click are those", at its end
Change: addition
Text:
In CoM2 the records at the click are those `RecalculateUnits(True, −1, −1, −1)` leaves after the
  last request: combat entry recalculates the units (`$00594F9C`, `$005BE77B`), and when card A's
  side is the strategic attacker `CombatEndTurn` and `CETProcess` recalculate them again before
  the click (`Reference docs/Caster binary/F459.1.evidence.md`, `F857.1.evidence.md`,
  `F459.10.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A matchup that combat entry cannot construct", at its end
Change: addition
Text:
In CoM2 no test before the first action ends the combat while each side has a participant:
  `CheckCombatEnd` counts living participants (`$005BB800`), `CombatEndTurn` ends the combat only
  past turn 25, and flight needs the flee button
  (`Reference docs/Caster binary/F459.8.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "The rounds before the click are not simulated", at its end
Change: addition
Text:
In CoM2 the click is made in the first half-turn of card A's side after a half-turn of card B's
  side, which every request cast by card B's side states (user, 2026-10-27): in round 1 when card
  A's side is the strategic attacker, and in round 2 when it is the strategic defender, whose
  half-turn opens each round (`Normalcombat` `$005BE6F3`, `$005BE6FF`; `CombatEndTurn` `$005BBA1E`,
  `$005BBA37`; `humancombatturn` `$005BAF80..$005BAFB8`;
  `Reference docs/Caster binary/F459.8.evidence.md`, `F857.1.evidence.md`). The half-turns before
  the click are not simulated (user, 2026-10-26): what was cast or done in them is stated by the
  controls, and the requests run before the `CombatEndTurn` that starts card A's side's turn
  (user, 2026-10-27). Its reset of that side's units runs (user, 2026-10-26)
  (`$005BBF67..$005BC3DA`). Round 2's turn number changes nothing the click reads: only the
  computer's turn, flight and the end-of-turn phases' own gates read it (`F857.1.evidence.md`).
  The `CETProcess` phases after each `CombatEndTurn` change only what the Damage Taken Ruling
  states, or need a cast in a half-turn that is not simulated (Gate of Hades, Call Lightning,
  Magic Vortex, Sky Fires), or are hero-item summons (`F459.10.evidence.md`,
  `F459.10b.evidence.md`, `F459.10c.evidence.md`).

Document: CLAUDE.md
Section: Rulings, the bullet beginning "The attacker has movement left at the click", at its end
Change: addition
Text:
In CoM2 the click handler reads the persistent `combatmovesleft` (`UnitCombatMovesLeft`
  `$0064833C`), and the reset before the click (*The rounds before the click*) leaves none for a
  unit with Web left, Black Sleep, combat Stasis, Buried or Frozen (`$005BC0F0`, `$005BC178`,
  `$005BC200`, `$005BC288`, `$005BC310`; `Reference docs/Caster binary/F857.1.evidence.md`).
