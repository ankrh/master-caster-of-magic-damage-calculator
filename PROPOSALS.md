<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture, after the paragraph ending "CoM2 and Warlord share the routines of their one `Caster.exe`, and each has its own script functions and INI data."
Change: addition
Text:
The exact-distribution solver is one engine-free core shared by both engines; each engine supplies
its own step kinds, kernels, plan and sampler, in its own wasm build, so the core holds no game
rule (user, 2026-10-25; `Reference docs/Modern solver design.md`, option (c)).

Document: CLAUDE.md
Section: Purpose and scope, new paragraph after the one beginning "In CoM 1 (user, 2026-10-20 and 2026-10-21)"
Change: addition
Text:
In CoM2 (user, 2026-10-25), Sanctify, Clairvoyance, Ruler of Heaven, Darkest Hour, Evil Omens,
Call the Wild, Roots of Genesis, Sorcery Conjunction, Counter Magic, Mana Leak, Call Lightning,
Gate of Hades, Consecration, Fate Mastery, Alchemy and Altar of Battle are not offered, because
nothing in a click reads them, another control already states their outcome, or the Rulings take
the cast as landed. Stasis is not offered, because it only stops the unit acting, so the attack is
not made. Confusion, Possession and Creature Binding only move a unit to the other side, which the
cards state by where the unit is placed. The Guiding Beacon, Prayermaster, Divine Barrier, Soul
Linker and Leadership auras, hero abilities, are not offered until heroes are supported.

Document: CLAUDE.md
Section: Rulings, bullet beginning "A spell whose effect is one of several outcomes drawn at random"
Change: deletion
Text:
(MoM 1.31 Warp Creature, Chaos
  Channels)

Document: CLAUDE.md
Section: Rulings, bullet beginning "A spell whose effect is one of several outcomes drawn at random", in place of the text deleted above
Change: addition
Text:
(MoM 1.31 Warp Creature, Chaos
  Channels; CoM2 Warp Creature, whose draw repeats until it picks a warp the unit lacks,
  `WarpCreatureEffect` `$5C8E34`, and Chaos Channels)

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "A spell that can also be cast overland is modelled as an overland cast"
Change: addition
Text:
In CoM2 Discipline's card states whether it was cast overland or in
  combat (user, 2026-10-25), since its level-4 tier reads the layer it was cast in: movement
  overland, Negate First Strike in combat (`Units.RecalculateUnits.pas`:1563, 1571).

Document: CLAUDE.md
Section: Rulings, after the sentence ending "runs on it as a combat cast, after the summon." in the bullet beginning "A card that states an already-converted unit"
Change: addition
Text:
  In CoM2 the unit of a card marked Combat Summoned is likewise created by the summon during the
  combat, by `NewUnit` on the combat square (`Spells.CombatSummonUnit.pas`:95–109), and has no
  overland existence: a request for a spell that cannot be cast in combat is refused on it, and a
  request for a spell that can be cast in combat runs on it as a combat cast, after the summon.
  Its Lesser Demon control states that a Demon Lord's Summon Demon (`spells.ini` [191]) made it,
  so that summon's Demon Lord stores apply: no mana, and Life Steal −2
  (`Spells.CombatSummonUnit.pas`:134–146). The control is refused on a card that is not a roster
  Demon, unit 169, the spell's `SummonedUnit`.

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "In CoM 1 a card's Eternal Night control states"
Change: addition
Text:
In CoM2 the same two controls state the same holders: each holder lowers
  the resistance of the non-Death units it does not own, and any holder applies Darkness's
  effect whether or not Darkness is cast, with the Death units' attack and defense bonus twice
  (`Units.RecalculateUnits.pas`:1925–1932, 2166–2176).

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In CoM 1 a card's Eternal Night control states"
Change: addition
Text:
- In CoM2 the Chaos Surge and Blazing Eyes controls state how many players hold each; the
  recalculation counts every player's flag with no owner test (`Units.RecalculateUnits.pas`:
  1821–1845, 1887–1898). A card's Ruler of Underworld control states that the wizard of the
  card's original side holds it, and the globals' Ruler of Underworld, another holder, that a
  player who owns neither card's side holds it: a holder other than a unit's owner takes the
  magic from its weapons (`Units.RecalculateUnits.pas`:612–625).

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "In CoM 1 every Terror cower roll before the click"
Change: addition
Text:
In CoM2 too, every Terror cower roll before the click is taken as resisted;
  a marked Terror states that the opposing side holds Terror (`CGTerror`, read at
  `Units.RecalculateUnits.pas`:2368).

Document: CLAUDE.md
Section: Rulings, bullet beginning "The attacker has movement left at the click"
Change: deletion
Text:
Entangle's loss of movement (MoM 1.31,
  CP 1.60 and CoM 1) is movement, and is not offered.

Document: CLAUDE.md
Section: Rulings, bullet beginning "The attacker has movement left at the click", in place of the text deleted above
Change: addition
Text:
Entangle's loss of movement (MoM 1.31,
  CP 1.60, CoM 1 and CoM2) is movement, and is not offered.

Document: CLAUDE.md
Section: Rulings, bullet beginning "A custom card's unit that has a ranged attack and no Caster flag"
Change: deletion
Text:
(in CoM 1, which spends
  ammunition on every ranged click, any custom card's unit that has a ranged attack) is stated
  with 4 ammunition, the number the roster's shot-using units carry; a roster unit keeps its own.

Document: CLAUDE.md
Section: Rulings, bullet beginning "A custom card's unit that has a ranged attack and no Caster flag", in place of the text deleted above
Change: addition
Text:
(in CoM 1 and CoM2, which spend
  ammunition on every ranged click, any custom card's unit that has a ranged attack; CoM2:
  `Combat.PerformAttacks.pas`:103–113) is stated with 4 ammunition, the number the roster's
  shot-using units carry (in CoM2, the most common of the roster's 2 to 10); a roster unit keeps
  its own.

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "A custom card's `unit_types` row is zero"
Change: addition
Text:
- A custom card's CoM2 unit is the record the `UNITS.INI` loader builds from a section stating
  only the card's keys: every other key takes the loader's default
  (`Reference docs/Caster binary/F273.1e.reconstruction.md`, the key table), except `Moves`,
  which is 1, so that the attacker has movement left.

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "A city wall segment the engine marks damaged"
Change: addition
Text:
In CoM2 a damaged segment is one in state 2 of the combat wall-state
  array, which `destroywall` stores after a Wall Crusher attack
  (`Combat.AttackAndWallHelpers.pas`:324–329; `Combat.PerformAttacks.pas`:92, 147).

Document: CLAUDE.md
Section: Rulings, new paragraph after the one beginning "In MoM 1.31, CP 1.60 and CoM 1, each Received holy bonus"
Change: addition
Text:
In CoM2, each Received holy bonus and Received resistance to all control states the strongest
contribution supplied by off-card units of that card's original side on its unit's overland
tile. At each `BuildAuraTable` (`Units.RecalculateUnits.pas`:2492), these stated contributions
enter the aura table as a provider's do, under the Holy Bonus and Prayermaster kinds, which keep
the largest value per tile, owner and kind (`AddtoAuraTable`, :2753–2767). Off-card units supply
no other state and are not combat participants. The receiving unit reads the entries of its
current owner as the engine does (:2512–2518).
