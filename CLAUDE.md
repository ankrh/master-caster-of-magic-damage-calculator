<!-- Tier: CONTRACT. See Document tiers below and the global CLAUDE.md. -->

# Project: Master/Caster of Magic tooling

This is the shared project contract for Claude and Codex. Before working, read the shared global
contract at `~/.claude/CLAUDE.md` if it is not already in context. `AGENTS.md` is the Codex entry
point and holds no rules of its own. `AGENT_WORKFLOW.md` holds the procedures for launching other
agents, including Method B.

## Document tiers

| Document | Tier | Write authority |
|---|---|---|
| `CLAUDE.md`, `AGENTS.md`, `AGENT_WORKFLOW.md`, `TESTS.md`, `TOOLTIPS.md` | CONTRACT | Changed as the global contract says. `TESTS.md` is the list of permanent suites; the rules for it are in the global contract. `TOOLTIPS.md` is the tooltip style guide. |
| `TASKS.md` | TASKS | The global rule, plus the source-task exception under *Working on tasks*. |
| `PROPOSALS.md` | channel | Agents append entries. Only the user merges, edits or deletes them. |
| `Reference docs/**` | reference | Written freely: evidence, source transcriptions, designs and style guides. Not binding: a claim here is re-verified against the binaries or scripts before it is relied on. |

This project keeps no journal, and task reports are not saved to files.

## Purpose and scope

The project has two parts, a combat damage calculator and an interactive manual. Only the
calculator is under active development.

The calculator lets fans of the 1994 game Master of Magic, and of its later patches and mods, see
how roster units and custom units fare against each other. It must support any combination of the
combat-relevant enchantments and conditions. It is good when casual and expert fans can easily
compare units under varying enchantments and conditions, and can learn from the tooltips why each
final stat is what it is, by stepping through the chain of modifiers.

Supported versions:
- Master of Magic (MoM) 1.31
- MoM 1.60
- Caster of Magic (CoM1) 6.08
- CoM for Windows (CoM2) 1.05.11
- Warlord 1.5.12.9

MoM 1.31, MoM 1.60 and CoM1 are the "DOS versions"; CoM2 and Warlord are the "modern versions".

An "attack" is the result of one mouse click in the game on an enemy unit: one attacker against one
defender, through a sequence of attack phases such as breath, thrown, gaze, melee and
counterattack.

Out of scope: movement points, ammunition spent across clicks (what a card carries at the click is stated
by the Rulings), multi-round combat, positioning, army resolution, overland play, and regeneration.
Auto combat is out of scope (user, 2026-11-28): no side is under the engine's automatic combat
control, and its reads (CoM2 and Warlord `HandleAutoTurn`'s player-0 tests in
`@Aicombat@AiCombatUnitOrders`) are not run.
Hero equipment comes after everything else works.
Heroes are not offered in any version until hero support is complete (user, 2026-10-24): the
roster's heroes, the custom card's Hero control and the hero rank and talent controls are hidden,
and a card that states a hero is unsupported.

Some spells are not offered because the user can already state their effect on an attack
(user, 2026-10-18). In MoM 1.31 and CP 1.60: Warp Wood and Mana Leak only remove a unit's ranged
attack, which the Ranged attack control states; Terror only stops a unit acting, so the attack is
not made; Confusion's outcomes only stop a unit acting or move it to the other side, which the
cards state by where the unit is placed. Black Sleep is offered because it also changes the
damage the unit takes.

In CoM 1 (user, 2026-10-20 and 2026-10-21), Uranus' Blessing, Alchemy, Altar of Battle,
Consecration, Herb Mastery, Gate of Hades, Mana Leak, Counter Magic, Heroic Heart, Lycanthropy
and Nightshade are not offered, because another control already states their outcome
or the Rulings take the cast as landed. Stasis is not offered, because it only stops the unit
acting, so the attack is not made. Warp Wood only removes a unit's ranged attack, which the
Ranged attack control states. Confusion's outcomes only stop a unit acting or move it to the
other side, and Possession and Creature Binding only move it to the other side, which the cards
state by where the unit is placed. Terror is offered, because it also lowers the unit's To Hit.
The Guiding Beacon, Divine Barrier and Soul Linker auras, hero abilities, are not offered until
heroes are supported (user, 2026-10-24).

In CoM2 (user, 2026-10-25), Sanctify, Clairvoyance, Ruler of Heaven, Darkest Hour, Evil Omens,
Call the Wild, Roots of Genesis, Sorcery Conjunction, Counter Magic, Mana Leak, Call Lightning,
Gate of Hades, Consecration, Fate Mastery, Alchemy and Altar of Battle are not offered, because
nothing in a click reads them, another control already states their outcome, or the Rulings take
the cast as landed. Stasis is not offered, because it only stops the unit acting, so the attack is
not made. Confusion, Possession and Creature Binding only move a unit to the other side, which the
cards state by where the unit is placed. The Guiding Beacon, Prayermaster, Divine Barrier, Soul
Linker and Leadership auras, hero abilities, are not offered until heroes are supported.

In Warlord (user, 2026-11-20), Ruler of Heaven, Darkest Hour, Evil Omens, Roots of Genesis,
Sorcery Conjunction, Call the Wild, Consecration, Alchemy, Altar of Battle, Counter Magic, Mana
Leak, Call Lightning, Gate of Hades, Fate Mastery, Egoism, Domain of Enchanter, Tabula Rasa, Death
Reckoning, Strategic Combat, the Power spells (Power of Nature to Power of Death) and the
super-global spells (Force of Nature to Night of Death) are not offered, because nothing in a
click reads them, another control already states their outcome, or the Rulings take the cast as
landed. Direct-damage spells, Tree of Life, Nursing and Surgery and Regeneration are not offered:
their damage and healing before the click are the card's Damage Taken. Entangle, Mariner Mastery
and Floating Island change only movement. Stasis and Time Stop are not offered, because they only
stop the unit acting, so the attack is not made. Confusion, Possession, Creature Binding and
Whispering Echo only move a unit to the other side, and Tactical Retreat, Tactical Recall and
Strategic Recall take it out of the combat, which the cards state by where the unit is placed.
Plague is not offered: only hero equipment grants it.
Trapped is not offered (user, 2026-11-28): the trap's damage before the click is the card's
Damage Taken, its loss of Flying is stated by the Web control, and its loss of movement only
stops the unit acting, so the attack is not made.
Lord Liberator is not offered (user, 2026-11-24): no input states the strategic attacker's
research of it, so `UnitCalcPre.CAS!NOTGOSPEL!`'s test of it always skips its block.
Archmage, Archmage's Tutition and Tattoo Magic are not offered (user, 2026-11-28): the clicks
they change are too few to need the controls. Nor is a creation city that is its owner's
fortress: on a click's path only the Archmage retort's block reads it
(`CreateUnit.CAS!ENDOFUNIQUEBUILDING!` block).
The creation city's Chaos' Blessing is not offered: the Chaos Channel it gives the unit is stated
by the Chaos Channels controls (user, 2026-11-24).
The creation city's Alchemist's Guild, Sorcerer's Stone and Magic Perimeter, and the Alchemist
retort, are not offered: on a click's path only `CreateUnit.CAS`'s weapon grants read them, which
the Weapon and Armor controls state (user, 2026-11-28). The Alchemist retort's other read is a
hero's (`UnitCalcPre.CAS~"IF RETORT(W,Alchemist) THEN {"`).
The combat city's Witches' Convent and Altar of the Moon are not offered (user, 2026-11-24): a
curse one of them lays on a unit of the strategic attacker is stated by that curse's control.
Conjuring Pact is refused on a unit that is Fantastic where its block reads it: there its effect
is Creature Binding, which only moves the unit to the other side (user, 2026-11-20).
Freezing Rain and Ice Age are not offered:
their damage before the click is the card's Damage Taken and their freeze the card's Frozen
control (user, 2026-11-21). The Guiding Beacon, Prayermaster, Divine Barrier, Soul Linker and
Leadership auras, hero abilities, are not offered until heroes are supported.
The game options Khan the Conqueror, Unstoppable Stampede, Nodeborne Souls and Cosmic Chessboard
are not offered: they act only on the neutral player's units and combats, and no card's side is
the neutral player. Their effects at the click are stated by other controls: Khan the Conqueror's
by the Tactician and Warlord retorts, and the combat and unit enchantments Nodeborne Souls and
Cosmic Chessboard pick by those enchantments' controls; Unstoppable Stampede changes only
regeneration (user, 2026-11-26).

Game bugs are reproduced faithfully, except where a deliberate deviation below says otherwise. The source of truth for formulas and sequence is the binaries, `WIZARDS.EXE` and `CASTER.EXE`. Gaps in the reconstructed source are filled as `TASKS.md` rows, by the method *Working on tasks* names.

## Sources and authority

Binaries outrank prose. For the modern versions, Warlord `.CAS` scripts outrank the compiled
behaviour they overwrite, and `UNITS.INI` is authoritative for the roster. The DOS versions have
neither scripts nor `UNITS.INI`; for those the binary is the only source. Modern sources compose:
compiled code supplies the control flow, INI files supply the runtime constants, and Warlord
scripts may add to or overwrite the result. Each modern version ships its own `MASTER.CAS`, with
version-specific numeric ids.

`C:\ReMoM`, the external MoM reconstruction, ships no licence file and is never vendored into this
repository. It never outranks the executable.

| Subject | Start here |
|---|---|
| MoM 1.31 / 1.60 / CoM1 compiled behaviour | `Reference docs/DOS reconstructed/README.md`; `Reference docs/MoM binary analysis.md` is the broader index |
| CoM2 / Warlord compiled behaviour | `Reference docs/Caster binary/CoM2 binary analysis.md`, whose subsystem index routes to the address-backed Pascal reconstructions |
| Warlord scripted behaviour | `Reference docs/Script source/Warlord 1.5.12.9/` |
| CoM2 / Warlord constants | `Reference docs/CoM2 data tables.md`; `UNITS.INI` separately owns roster data |
| DOS rosters | the versioned text sources under `Unit rosters/` |
| Manuals and helptext | the version-matched files under `Reference docs/` |
| Unresolved evidence | `Reference docs/Engine verification evidence.md` |
| Script-versus-prose conflicts | `Reference docs/Source discrepancies.md` |
| Tooltip wording | `TOOLTIPS.md` |
| Citing a CAS location | `Reference docs/CAS citation grammar.md` |

## Rulings

Where the calculator cannot know what happened before the click, these rulings decide.

- Unit curses are assumed to have succeeded their resistance roll and landed, except where an
  immunity guarantees the unit cannot have been affected. A unit with Magic Immunity and Mind Storm
  both marked is assumed to have had Magic Immunity when Mind Storm was attempted, so Mind Storm
  fails. Resistance rolls that are part of an attack (Poison Touch, Stoning, Death Gaze, Life Steal)
  are modelled exactly, and resistance granted or imposed by a landed effect still modifies the
  stat.
- A marked effect states that its cast landed: a roll that would have cancelled the cast
  (Counter Magic, Suppress Magic, Tranquility) is taken as failed. The effect's own admission
  still applies, and the spell wards' counter is a deviation below.
- A unit curse whose resistance roll no die can pass, because the target's effective resistance
  plus the spell's resistance modifier leaves no face of the die above it, fails as it does
  against an immunity: the unit cannot have been affected, and the curse is refused.
- A spell whose effect is one of several outcomes drawn at random (MoM 1.31 Warp Creature, Chaos
  Channels; CoM2 and Warlord Warp Creature, whose draw repeats until it picks a warp the unit lacks,
  `WarpCreatureEffect` `$5C8E34`, and Chaos Channels) is stated by the control for its outcome,
  which is assumed drawn. An outcome the engine's draw can never produce for the unit, such as Chaos
  Channels' Wings on a flying unit, is refused, as the engine's own reroll would refuse it. Marking
  two outcomes of one spell states two casts, each admitted against the records the earlier one
  left.
- In Warlord a card's Frozen control states that a freeze before the click left the unit Frozen,
  and it is refused on a unit that is Cold Immune, Non-Corporeal or under Immolation at the click:
  no freeze reaches such a unit (Freezing Rain,
  `CombatEndTurn.CAS~"IF (GETSTAT(U,AColdImmunity,0)>0) THEN { GOTO"`; Fairy Dust and Ice Comet,
  `COSpell.CAS!NOTRUST!` onward), as the draw's own test would refuse it (user, 2026-11-21).
  Frozen and Buried are stated in that order, among the other side's curses on the unit that
  make no resistance roll.
- In Warlord a card's Buried control states that the other side cast Cracks Call (`spells.ini`
  [11]) on the unit in the combat and that it buried the unit (user, 2026-11-20,
  `Reference docs/Warlord control set.md` D8). It is a combat request, cast as the engine casts
  Cracks Call: `CombatSpellEffect` runs `COSpell.CAS` (`$005C9A18`), and its arm for Cracks Call
  runs `destroywall` at the target square, then `SpellCracksCall.CAS` (`$005CB71F..$005CB7AA`,
  `Reference docs/Caster binary/F856.3.evidence.md`). The script's `RANDOMA` is taken as drawn
  below `BURIED`, four times the unit's calculated defense
  (`SpellCracksCall.CAS~"BURIED=(4*(GETSTAT(U,SDEFENSE,ACURR)));"`), so its store of `EncBuried`
  runs (`SpellCracksCall.CAS~"IF (RANDOMA<BURIED) THEN"`), and each `DEALCOMBATDAMAGE` is taken as
  not executed: the cast's damage is part of the card's Damage Taken. Where the script's tests
  leave the unit unburied, on a merging, flying or Non-Corporeal unit
  (`SpellCracksCall.CAS~"IF (GETSTAT(U,AMERGING,ACURR))"`) or one whose calculated defense is
  below 1, so that no `RND(101)` draw is below `BURIED`, the control is refused. A buried unit
  cannot move from the cast to the click, so the cast targets the square the unit stands on at the
  click, a square of its card's City position, on which the unit stands from the cast as the
  Warlord City-position Ruling states.
- In Warlord a Buried control on a unit whose City position is Wall is refused under intact City
  walls: the Cracks Call that buried it damaged the segment under it (`destroywall`, `$005CB738`,
  `MODDING.INI` `CracksCallDestroyWall=1`), which the card states by City walls Damaged, and the
  reason names both controls (user, 2026-11-25).
- In Warlord the Sorcery Node Combat tile beside a Node aura other than Sorcery refuses a card
  where that aura changes a number (user, 2026-11-28): with the shipped files a node land type
  stands only on a node's centre, of that node's realm (`Reference docs/Caster binary/F971.evidence.md`,
  *Verdict*), and `InitNodeAuraOn`, the only writer of `NodeAuraOn`, stores each node's `Nodetype`
  on its tiles, its centre among them, reading no owner or warp (`$005D9C23..$005D9C72`,
  `Reference docs/Caster binary/F459.11.evidence.md` T4), so the tile's aura is Sorcery. The card
  is refused where `RecalculateUnits`' node-aura test of its unit (`$005A2671`) would apply its
  bonus otherwise under the Sorcery aura. The reason names both controls.
- In CoM2 a card's Frozen control states that the other side cast Ice Bolt (`spells.ini` [13]) on
  the unit in the combat and that it left the unit Frozen. It is a combat request, cast as the
  engine casts Ice Bolt: `CombatSpellEffect`'s SpellGroup 4 arm calls
  `ApplyDamageSpell(SpellTargetUnit, 13, 0)` (`$005CA46B`,
  `Reference docs/Caster binary/F933.evidence.md`). Ice Bolt's damage is part of the card's Damage
  Taken: the call's `DamageSpell`, `AmplifiedDamage` and `Dealdamage` (`$005C1983..$005C19EA`) are
  taken as not executed, and its Frozen store runs (`$005C1B10..$005C1BD4`). Where the store's
  test leaves the unit unfrozen, the control is refused (user, 2026-11-21).
- In CoM2 a card's Buried control states that the other side cast Cracks Call (`spells.ini` [11])
  on the unit in the combat and that it buried the unit (user, 2026-11-25). It is a combat
  request, cast as the engine casts Cracks Call: `CombatSpellEffect`'s arm for it runs
  `destroywall` at the target square, then `SpellCracksCall.CAS` (`$005CB71F..$005CB7AA`,
  `Reference docs/Caster binary/F856.3.evidence.md`). The script's `RND(100)<25` is taken as drawn
  below 25, and its `DEALCOMBATDAMAGE` as not executed: the cast's damage is part of the card's
  Damage Taken. Where the script's tests leave the unit unburied, on a merging, flying or
  Non-Corporeal unit or one neither a hero nor base Fantastic, the control is refused. A buried
  unit cannot move from the cast to the click, so the cast targets the square the unit stands on
  at the click, a square of its card's City position, on which the unit stands from the cast as
  the Warlord City-position Ruling stands a unit. On a unit whose City position is Wall, the
  control is refused under intact City walls: the cast damaged the segment under it
  (`destroywall`, `$005CB738`, `MODDING.INI` `CracksCallDestroyWall=1`), which the card states by
  City walls Damaged, and the reason names both controls.
- In CoM 1, each draw of Mystic Surge's grant loop (`com1:0x80DEF`) is taken to select Mystic
  Surge's own enchantment bit, so the loop grants nothing beyond it; an enchantment a draw could
  grant is stated by its own control. A Combat Summoned Demon's draw in the combat-summon loader
  (`com1:0x75D27`) is such an outcome: the card states whether the Demon drew the grant
  (`0x75D3D..0x75D4D`: save modifier −4, Life Steal and Death Touch, no Caster 40) or kept its
  row's Caster 40; either way it is loaded, counted and active.
- A spell that can be cast in combat but not overland is modelled as a combat cast.
- A spell that can also be cast overland is modelled as an overland cast, stored on the persistent
  unit record before the combat loads. In CoM2 Discipline's card states whether it was cast overland
  or in combat (user, 2026-10-25), since its level-4 tier reads the layer it was cast in: movement
  overland, Negate First Strike in combat (`Units.RecalculateUnits.pas`:1563, 1571).
- In Warlord a request for a spell `spells.ini` marks `Disabled` (Flame Blade, Discipline [271],
  Zeal, Berserk) states its cast by a unit of the side the spell addresses whose `UNITS.INI`
  `SpellAbility` is that spell (user, 2026-11-20). Its admission is that unit's cast:
  `SpellInvalidConditions` with the unit as `@Castercore@Caster`, its mana test (C1b,
  `$00659124..$0065914A`) taken as passing, then the target screen.
  A Combat Summoned card whose unit Construct Catapult [260] creates states that summon cast, in
  the same way, by an off-card Mechaniacs unit (type 357) of its side (user, 2026-11-23).
- Marked effects are admitted in stages. A conversion is an effect that can change whether
  another request is admitted (MoM 1.31: Chaos Channels, Black Channels, Lycanthropy, Zombie
  Mastery and the game's other undead conversions; CoM 1: Chaos Channels, Lycanthropy, Zombie
  Mastery, the game's undead conversions, Animated earlier, and Raise Dead and Animate Dead); each
  version declares its conversions and their order. The overland requests run once on the unit
  before any conversion, and after each conversion they all run once more. The combat then loads
  and its requests run, after every conversion. In CoM 1 Raise Dead and Animate Dead are
  conversions of the combat stage and run before its other requests; after one of them, a request
  for a spell that can be cast in combat runs again as a combat cast, and the overland requests do
  not run again. A request's effect is the one its last admitting stage left; a request not in
  effect after the last stage is refused, with its last refusal.
  In CoM2 the conversions are, in this order, the Chaos Channels outcomes, the Undead marker or
  Animated earlier, whichever the Undead earlier control states, Blood Lust and Destiny in the
  overland stages, and Raise Dead and Animate Dead,
  conversions of the combat stage as in CoM 1 (`Reference docs/Caster binary/Units.RecalculateUnits.pas`,
  `F368.evidence.md`).
  In Warlord the conversions are, in this order, the Chaos Channels outcomes, the Undead marker or
  Animated earlier, whichever the Undead earlier control states, Spirit Link, Rebuild, Vampirism
  and Apotheosis in the overland stages, and
  Revenant, Raise Dead and Animate Dead, conversions of the combat stage as in CoM 1. Spirit Link
  clears a Fantastic unit's base Fantastic (`OLSpell.CAS!NOTAIRSUPPORT!`), Rebuild stores base Death
  and Illusion Immunity (`OLSpell.CAS!NOTMARKOFCONQUEROR!`), and Vampirism and Revenant store base
  `EncUndead` (`OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!`, `COSpell.CAS~"IF (SP=SRevenant) THEN {"`).
  Warlord's Blood Lust [237] is no conversion: it makes no unit Undead (`UnitCalc.CAS!NOTFOCUSMAGIC!`).
- In Warlord a card's Obsolescence Rearmament control states that `OverlandEndTurn.CAS`'s
  Obsolescence Rearmament pass ran on the unit at an end of its owner's turn
  (`OverlandEndTurn.CAS!SKIPCHAOSEMBRACE!+8 "IF (SPELLSTATE(W,STObsolescenceRearmamen"` to
  `OverlandEndTurn.CAS!SKIPOBSOLESCENCEUPGRADE!`), with `OVERLANDACTIVEPLAYER` the owner. It is a
  stage of its own after every overland stage and conversion and before the combat loads, so it
  reads the unit as they left it (user, 2026-11-21). The card's research controls state the
  owner's research both when the pass ran and at the combat.
- In Warlord the Outlander control (`WDMuggleWizard`) refuses no other control: the cards state
  what each wizard holds, and which spells a wizard knows is not modelled (user, 2026-11-21).
- Within a stage, the requests are assumed cast in three groups (user, 2026-11-03): first every
  request that benefits the side of the unit it lands on, and every combat enchantment of the
  globals frame; then the requests that hinder that side and make no resistance roll; then those
  that hinder it and make one. Within a group the request list's order holds. This holds in every
  version. In Warlord Hierophany is cast before every other request that hinders the unit's side
  (user, 2026-11-24).
- In CoM 1 Blood Lust is an undead conversion after the Chaos Channels outcomes and the Undead
  marker; its stage states the Undead mutation the constructor stores on the persistent record
  (`com1:0x8F4AC`), as a build of the unit after the cast leaves it.
- A card that states an already-converted unit had that conversion run as such a stage. A unit
  marked Undead gets its Undead marker as a conversion after its first stage. A roster unit the
  game also makes by converting a unit in place (MoM 1.31, CP 1.60 and CoM 1: Zombies by Zombie
  Mastery, Werewolves by Lycanthropy) was converted from a High Men Spearmen unit, which every
  such conversion admits and whose type no target-screen test refuses; the conversion's own stores
  then apply. A request whose admission before such an implicit conversion would make the
  conversion's own admission fail is taken as cast after it.
  In CoM2 and Warlord a Werewolves card's conversion, `WereWolfEffect`, is the conversion of the overland
  stages it is stated by, and the card's stated experience is the Werewolf's, stated after that
  stage (user, 2026-10-28).
  A card marked Combat Summoned states the unit as the combat summon's `Create_Unit` makes it;
  no in-place conversion is stated.
  In CoM 1 the unit of a card marked Combat Summoned is created by the summon during the combat
  and has no overland existence: a request for a spell that cannot be cast in combat is refused
  on it, as after a return, and a request for a spell that can be cast in combat runs on it as a
  combat cast, after the summon.
  In CoM2 and Warlord the unit of a card marked Combat Summoned is likewise created by the summon during the
  combat, by `NewUnit` on the combat square (`Spells.CombatSummonUnit.pas`:95–109), and has no
  overland existence: a request for a spell that cannot be cast in combat is refused on it, and a
  request for a spell that can be cast in combat runs on it as a combat cast, after the summon.
  There the Combat Summoned control offers No, Yes and Yes, by a Demon Lord (user, 2026-11-28).
  Yes, by a Demon Lord states that a Demon Lord's Summon Demon (`spells.ini` [191]) made the unit,
  so that summon's Demon Lord stores apply: no mana, and Life Steal −2
  (`Spells.CombatSummonUnit.pas`:134–146). It is refused, stating no summon, on a card that is
  not a roster Demon, unit 169, the spell's `SummonedUnit`. On a custom
  card, and on a roster card whose unit no combat summon creates, the Combat Summoned control has
  no effect. On a card whose unit the summon creates, the Level control has no effect (user,
  2026-10-28). A unit type that more than one combat summon creates is unsupported as Combat
  Summoned (user, 2026-11-03).
  In MoM 1.31 and CP 1.60 a roster card of a type that exists only as a combat summon (Fire
  Elemental, Earth Elemental, Air Elemental, Phantom Beast, Phantom Warriors and Demon: the types
  `Battle_Unit_Is_Summoned_Creature` names, `0x9F0B2`) states a unit a summon created during the
  combat, which has no overland existence: a request for a spell that cannot be cast in combat is
  refused on it, and a request for a spell that can be cast in combat runs on it as a combat cast,
  after the combat loads. Its stored level is the 0 `Create_Unit` stores (`0x97C9A`), which
  `Calc_Unit_Level` returns unchanged for its type (`0x9765B`).
  In a water battle, a combat summon whose unit neither flies nor is Non-Corporeal cannot be
  cast: the combat spellbook refuses it (`0x8441D..0x84471`, in all three DOS builds), and the
  computer's choice is taken to follow it. A card that states such a unit as summoned in the
  combat (in MoM 1.31 and CP 1.60 a combat-only summon type, in CoM 1 a card marked Combat
  Summoned) is an invalid matchup in a water battle.
  In CoM2 and Warlord the same holds for a card marked Combat Summoned whose summon the combat spellbook
  refuses on every square of its side (`Reference docs/Caster binary/F856.2.evidence.md`).
- In CoM 1, a card marked Raise Dead or Animate Dead states a unit killed by regular damage in
  this combat after the combat-start passes and returned by that spell (`com1:0xAB04D`,
  `0xAB474`). The return takes player 0's branch whichever side casts it, as an overland cast
  takes the human's (user, 2026-11-08): the computer's target words (`DS:0x4995`, `DS:0x4997`)
  are not read, and player 0's list picks the card's unit (`com1:0xAB16B`, `0xAB19E`,
  `0xAB63C`), so a unit the list's tests refuse is refused whichever side casts the return. The
  card's Damage Taken is the unit's damage at the click,
  whatever the return left (user, 2026-10-21): damage below it was healed after the return, which
  `Battle_Unit_Heal` applies, and damage above it was taken after the return.
  Animate Dead does not recompute the unit's stored level, so a unit it returns keeps the level
  it had before it died (`com1:0xAB474..0xAB842`; Raise Dead stores it again, `com1:0xAB3A6`).
  In CoM2 and Warlord such a card likewise states a unit of its own side killed by regular damage through
  `Dealdamage` in this combat after the combat-start passes, and returned by that spell cast by
  its own side (user, 2026-10-27); its Damage Taken is likewise the unit's damage at the click
  (`Reference docs/Caster binary/D36.evidence.md`, `F856.1.evidence.md`).
  Damage below what the return left was healed by one `Combatheal(u, d, False, True)`, the Herb
  Mastery and Regeneration heal (`$005BCB0A`, `$005BCB72`) (user, 2026-11-03).
- The returned unit is killed by its remaining hit points as regular damage through
  `BU_ApplyDamage`. The square its caster clicks is one the screen's no-unit arm admits on the
  caster's half, and the screen's test of whether player 0 attacks is a test of the caster's side.
  Player 0's unit list picks the card's unit, and is cancelled when it lists none. After a return,
  a stored overland unit enchantment that cannot be cast in combat is refused: the return cleared
  it (`com1:0xAB32A`, `0xAB724`).
- In CoM 1, the Animated earlier control states a unit that Animate Dead returned in an earlier
  combat and that survived it. It is a conversion of the overland stages, after the Undead
  marker: its stage makes the return's persistent stores, `_UNITS.enchantments` set to
  `UE_ANIMATED` alone and the Undead mutation (`com1:0xAB724`, `0xAB782`), with the unit owned by
  the card's side and not on the combat-summon plane, and none of its battle-record stores. It is
  admitted where the return admits a unit: one not Undead, not a hero and not Combat Summoned
  (`com1:0xAB52B..0xAB53F`). The unit then loads as any unit does: the overland requests of the
  stage after it are cast on the animated unit, its stored level is recomputed by the stored-level
  Ruling, and its Damage Taken is ordinary.
  In CoM2 and Warlord the card's Undead earlier control states either the Undead marker (its
  Raised Undead option) or Animated earlier (its Necromancy and Animate Dead options), so a card
  states at most one of them (user, 2026-11-28). There Animated earlier states a unit that an
  earlier combat animated and that survived it, and which of two ways (user, 2026-10-27). Its
  Necromancy outcome states a unit
  Necromancy animated at that combat's end and the raising then copied to the card's side
  (`Reference docs/Caster binary/F867.evidence.md`): its stage makes the copy's stores of base
  `EncAnimated`, `EncUndead` and Death Immunity (`$005B5B2D`, `$005B6718`, `$005B6744`), and it is
  admitted on a unit that Necromancy's pass admits, one not a hero, and that the Undead marker's
  CoM2 admission would admit at this stage; the Necromancy budget is taken as having sufficed. Its
  Animate Dead outcome states a unit the card's side returned with Animate Dead in that combat
  (`F856.1.evidence.md`, `F867.2.evidence.md`–`F867.8.evidence.md`): its stage makes the return's
  persistent stores, `OverlandEnchantmentFlags[EncAnimated]` and `[EncUndead]` (`$005CD41B`,
  `$005CD44B`), and it is admitted where `GetReviveTargets` admits a unit (`$005BF388..$005BF3BE`):
  one not a hero, not Combat Summoned and not Undead at this stage, and not Magic Immune (the
  deviation on Magic Immune units below). The card states the unit's owner, damage and position.
  A computer player's simulation of a combat (`@Castercore@SimulateCombat`, `@Ai@considerattack`) is taken to
  change no unit record (user, 2026-10-27).
  In CoM 1, on a card that marks both the Animated earlier control and the Undead marker, the
  marker is ignored: the animated unit is Undead (user, 2026-10-27).
- The card's Undead marker is admitted if either: the unit type isn't Fantastic and, in CP 1.60,
  the unit isn't a hero carrying a Chaos Channels outcome; or the unit isn't a hero, isn't
  Death-race, and isn't one of the six combat-summon types. Death-race is the battle race at the
  marker's stage. In CoM 1 it is admitted on every unit that is not Combat Summoned.
  In CoM2 and Warlord the marker states a unit that `Combatend` raised as Undead after an earlier combat: one
  that died of undead damage on the losing side and was copied to the winner, the card's side, or a
  neutral lair's defender rebuilt from such a copy (`Reference docs/Caster binary/F867.evidence.md`).
  Its stage makes the raising's stores of base `EncUndead` and Death Immunity (`$005B6718`,
  `$005B6744`). It is admitted on a unit that is not a hero and not Combat Summoned, and whose
  record at the marker's stage, without the card's requests that are not conversions, is not
  Non-Corporeal, not Death Immune and not Magic Immune; the raising's Black Sleep test and, for a
  supernatural unit, its casting-skill test are taken as passed.
  Its stage, and Animated earlier's, ends with `RecalculateUnit` of the unit, and the raising's
  tests read the record recalculated after the earlier conversions (user, 2026-11-03).
- The battle is tactical combat: an engine or script test of whether it is, is taken as true.
- In Warlord the master variables a script reads (`MASTER.CAS`) hold, at each recalculation, what
  their writers left in the sequence these Rulings state. `CombatInitialize`'s recalculation, which
  runs before `EnterCombat.CAS` (`Reference docs/Caster binary/F897.evidence.md`, T6), reads
  `TACTICALCOMBAT`, `COMBATTURN`, `COMBATACTIVESIDE`, `SNEAKATTACK` and the terrain flags as the
  last combat or the game's load left them, 0 (`EndofCombat.CAS~"MASTERVARSET TACTICALCOMBAT = 0;"`,
  `EnterGame.CAS~"MASTERVARSET COMBATACTIVESIDE = 0;"`); `EnterCombat.CAS` then stores them, and each
  `CombatEndTurn.CAS` run advances `COMBATTURN` and sets `COMBATACTIVESIDE`
  (`CombatEndTurn.CAS~"MASTERVARSET COMBATTURN = COMBATTURN + 1;"`). The tactical-combat Ruling
  decides `EnterCombat.CAS`'s own test (`EnterCombat.CAS~"MASTERVARSET TACTICALCOMBAT = TACTICALCOMBAT + 1;"`),
  not a read of `TACTICALCOMBAT` before that store. The combat is fought in the strategic
  attacker's overland turn: `OVERLANDACTIVEPLAYER`, which each turn's end advances to the next
  player (`OverlandEndTurn.CAS~"MASTERVARSET OVERLANDACTIVEPLAYER = OVERLANDACTIVEPLAYER + 1;"`), is
  the strategic attacker's player at every recalculation of the overland stages and from combat
  entry to the click (user, 2026-11-21). The stores a script makes only in the unit owner's turn and
  that later turns keep (`UnitCalcPre.CAS~": Content below only occur in their owner's turn :"`
  onward: Holy Mother's Wind Walking, the Squires' Caravan Logistics and the Glider's Guardian
  Wind) are taken as made in an earlier turn of the unit's owner, before the overland stages (user,
  2026-11-21). A recalculation with `COMBATTURN` 0, after `EnterCombat.CAS`, is taken to have run
  before the click (user, 2026-11-21), so `UnitCalc.CAS`'s first-turn block
  (`UnitCalc.CAS~"IF (COMBATTURN>0) THEN { GOTO"` up to `UnitCalc.CAS!NOTFIRSTTURN!`) runs once on
  every participant, and its persistent stores, such as a lifted ship's drop, stand at the click.
  The stated city is no wizard's fortress (`EnterCombat.CAS~"(ISFORTRESS(C))"`).
- In Warlord no Plague random event is active: `EVENTTURN(EvPlague)` reads 0
  (`Reference docs/Caster binary/F934.evidence.md`), so `EnterCombat.CAS`'s siege test of it is
  false. Its outcome, the combat global `CGPLAGUE`, is the one the city's Pestilence enchantment
  stores in the same test, which the globals state (user, 2026-11-23).
- In Warlord the combat city's Dishearten Prophecy is held by a wizard who owns neither card's
  side, player 2 (user, 2026-11-28), so its block's test of its holder
  (`UnitCalcPre.CAS~"IF (CITYENCHANT(C,CEDisheartenProphesy)>0) THEN {"`) passes whichever card is
  player 0.
- Doom Mastery is absent: an engine or script test of whether a wizard has it is taken as false.
- In Warlord each card's side is a wizard's, card A's player 0 and card B's player 1, as in CoM2;
  neither is the neutral player, player 15 (user, 2026-11-26). A game option (`SCORINGOPTION`) is
  on only where the globals state it (Uphill Battle), except Gods Play Dices, which the hashed-outcomes
  Ruling states; Strategic Combat is off.
- A script statement whose error ends the game (`ShowErrorText`, which calls `Halt0`,
  `Reference docs/Caster binary/F459.7.evidence.md` G12) refuses the matchup, and the reason names
  the statement.
- A `.CAS` `IF` condition whose brackets do not balance is read as its author evidently intended:
  each missing `)` is supplied at the end of the condition, immediately before `THEN`, and a
  surplus `)` at the end of the condition is ignored. The rest of the line is evaluated as written.
  This is a ruling, not a reconstruction of the script interpreter.
- A unit-targeted spell's immunity screen runs: the engine's test of whether the caster is
  computer-controlled, in auto combat or has Targeting Aid on (`Immunitycheck`) is taken as true,
  so a target's calculated Magic and Illusion Immunity refuse the spells whose target tail reaches
  them.
- A DOS request's admission uses the engine's player target screen to decide whether the target
  is valid, with the caster's side as the screen's player; the target is on the side the spell
  addresses: its caster's own side for a beneficial spell, and the enemy side for a curse. Every
  other read of a unit's controller uses the side the card states. An engine read that treats
  player 0 specially is decided case by case.
  In CoM2 and Warlord a request's admission likewise runs the human's cast: `SpellInvalidConditions`, with its
  cost test (C1a) and its test of an overland spell already being cast (O1b) taken as passing, then
  the target screen, `ValidUnitSpellTarget` or `ValidCombatSpellTarget`; each takes the caster's
  side's player in place of the 0 the human's cast passes as its caster (user, 2026-10-27;
  `Reference docs/Caster binary/F853.evidence.md`, `F853.2.evidence.md`). A curse's caster is taken
  to have been able to target it: `Cansee` is taken as true (user, 2026-10-27;
  `Reference docs/Caster binary/F856.2.evidence.md`).
- Which card's side is player 0, the human, and which player 1 is an arbitrary convention of the
  Rulings below (user, 2026-11-28). An engine or script read whose outcome would change if the
  two cards' player numbers were exchanged is flagged to the user when it is found, and is decided
  by a Ruling or a deviation; no result depends on the convention unflagged.
- In Warlord the globals' Uphill Battle control states, beside the game option, which strategic
  side is the computer's against a human (user, 2026-11-28): None, AI attacker or AI defender.
  The option is on where the control is not None. Its block gives its bonus to the units of the
  side the control names, in place of its tests of player 0 and of each unit's owner
  (`UnitCalcPre.CAS~"IF ( (A=0) %OR (D=0) )"`). The control states no other difference between
  the human and the computer: any other read that tests them is decided under the
  player-number Ruling.
- In MoM 1.31 and CoM 1 the combat-start passes the engine runs only when the human is the
  strategic attacker (`0x6B3D0`) run as if card A's side is the human (user, 2026-11-28). They
  change hover chains and no measured number; a number found to depend on them is flagged.
- In the DOS versions card A's side is player 0, the human player. An engine read that tests
  whether a unit, or the strategic attacker, is the human's takes card A's side as the human's
  (MoM 1.31: the active unit and the combat-start passes on `g_BD8C`, `Battle_Unit_Attack`'s
  `0x9AD1F`); the target screen follows the target-screen Ruling instead. In MoM 1.31 and
  CP 1.60 the Chaos Surge control states that player 0 has Chaos Surge, since MoM 1.31 reads
  player 0's flag for units of both sides (`0x8F11C`) and CP 1.60 every player's (`0x8F177`). In
  CoM 1 it states how many players hold Chaos Surge, 0 to 5, which `BU_Construct` counts
  (`com1:0x8F0F2..0x8F106`). The other reads of player 0 change nothing the calculator publishes
  and are not modelled beyond the ported routines
  (`Reference docs/DOS reconstructed/F444.player-zero.evidence.md`).
- In CoM2 card A's side is player 0, the human, and card B's side is player 1, a wizard rather
  than the neutral player 15 (`Reference docs/Caster binary/F853.evidence.md`). A count of the
  players holding an effect ranges 0 to 14, and of holders owning neither card's side 0 to 12.
  The strategic attacker's wizard is hostile to the strategic defender's and holds no treaty with
  it (user, 2026-11-03), so `nonlaircombat`'s tests of hostility and treaties
  (`$005943D4`, `$00594487`) do not stop the combat.
- In CoM 1 a card's Eternal Night control states that the wizard of the card's original side holds
  Eternal Night, and the globals' Eternal Night count, 0 to 3, states how many players who own
  neither card's side hold it (`com1:0x90B11`). In CoM2 and Warlord the same two controls state the same
  holders: each holder lowers the resistance of the non-Death units it does not own, and any holder
  applies Darkness's effect whether or not Darkness is cast, with the Death units' attack and
  defense bonus twice (`Units.RecalculateUnits.pas`:1925–1932, 2166–2176).
- In Warlord a count of global-enchantment holders that the scripts keep in a master variable
  (`ETERNALNIGHTCOUNT`, `ICEAGECOUNT`, `TIMESTOPCOUNT`) is the count `OLSpell.CAS!GLOBALCOUNT!` makes,
  over every player, of the holders the controls state: `ETERNALNIGHTCOUNT` counts the wizards of
  both cards' original sides whose Eternal Night controls are marked and the globals' other
  holders. A count of an enchantment no control states is 0.
- In CoM2 and Warlord the Chaos Surge and Blazing Eyes (Warlord's Chaos Embrace) controls state how many players hold each; the
  recalculation counts every player's flag with no owner test (`Units.RecalculateUnits.pas`:
  1821–1845, 1887–1898). A card's Ruler of Underworld control states that the wizard of the
  card's original side holds it, and the globals' Ruler of Underworld, another holder, that a
  player who owns neither card's side holds it: a holder other than a unit's owner takes the
  magic from its weapons (`Units.RecalculateUnits.pas`:612–625).
- In Warlord a card's Great Unbinding control states that the wizard of the card's original side
  holds Great Unbinding (user, 2026-09-23: both wizards can hold it). A script's read of the
  opposing wizard (`OPPONENT`, `ATTACKER() + DEFENDER()` less the unit's owner) reads the other
  card's control, as the Eternal Night Ruling reads the other card's holder: the unit's own holder
  exempts it and the opposing holder penalises it (`UnitCalcPre.CAS!NOETERNALNIGHT!`, up to
  `UnitCalcPre.CAS!NOTUNBINDING!`). State of Rot is read the same way (`UnitCalc.CAS!NOTUNSTOPPABLE!`).
- In Warlord a script's read of the other card's wizard in a preparation (its retorts and home
  race: `EnterCombat.CAS`'s sneak attack, which reads the strategic attacker's Tactician, and
  Lord Liberator, which reads its home race) is a fixed setting decided before either preparation
  from that card's controls (user, 2026-11-22).
- In Warlord Goblin Pox is a fixed setting: it is in the combat when the globals' Poxbearers
  control states an off-card Poxbearers unit (type 358) in the combat, or when either card's unit
  is Poxbearers (user, 2026-11-21). Goblin Pox [295] is cast by no one; a Poxbearers unit's
  recalculation sets its side's `CGGoblinPox` (`UnitCalc.CAS!NOTCOUNTGOBLIN!` block), and each
  `CombatEndTurn.CAS` sets each side's slot exactly when the side has a Poxbearers unit in the
  combat (`CombatEndTurn.CAS~"IF (POXBEARERA=0) THEN {"`). So from combat entry to the click a
  side's slot is set when its card's unit is Poxbearers, and the off-card unit the globals state
  is card A's side's. That unit is a Goblin (`UNITS.INI` Race 25, `RCGoblin`) and one of the
  Goblins card A's Ally Goblins control counts. Where that count can change a number, card A's
  unit being of base race Goblin with a Warboss of its side in the combat, its unit or the one its
  Ally Warboss present control states (`UnitCalc.CAS!NOWARBOSS!` block), a matchup whose globals
  state it while card A's Ally Goblins is 0 is invalid, and the reason names both controls (user,
  2026-11-25 and 2026-11-28). Its effect reads either slot, on every unit alike
  (`UnitCalcPre.CAS!NOPLAGUE!` block).
- In CoM2 and Warlord the globals' node aura states the aura of the combat tile. `RecalculateUnits` reads
  each unit's aura at its persistent tile, and every participant stands on the combat tile
  (`Reference docs/Caster binary/F897.evidence.md`); a conquered tower's garrison admitted from
  the other plane, which reads its own square, is taken to read the same aura (user, 2026-11-04).
- A DOS combat enchantment the globals frame states for the whole battlefield rather than for one
  card's side (in MoM 1.31: True Light, Darkness and Warp Reality; in CoM 1: Darkness and Warp
  Reality) is cast by player 0, the wizard of card A's side.
  In CoM2 and Warlord the globals frame's Darkness and Warp Reality are stored for card A's side (user,
  2026-10-27; `Reference docs/Caster binary/F856.3.evidence.md`).
  In Warlord True Light is a card control: it states that the card's side holds True Light
  (`HASCOMBATGLOBAL(W,CGTrueLight,1)`), so a unit's Illusion attack loses 10 To Hit where the other
  card's control is marked (`UnitCalcPre.CAS!NOUPLIFTSPEECH!` up to `UnitCalcPre.CAS!NOTRUELIGHT!`;
  `Reference docs/Caster binary/F927.evidence.md`) (user, 2026-11-21).
  Eye of Heaven is likewise a card control stating that the card's side holds it: its own-side arm
  reads the card's control (`UnitCalcPre.CAS~"IF (HASCOMBATGLOBAL(W,CGEyeOfHeaven,1)>0) THEN {"`) and
  its opposing arm the other card's (`UnitCalc.CAS~"IF (HASCOMBATGLOBAL(W,CGEyeOfHeaven,2)>0) THEN {"`)
  (user, 2026-11-22).
- A grant made when a unit is built in a city applies only if some city could have built both the
  unit and the granting building: a city of the unit's race, or of any race for a generic unit,
  where neither the unit's required buildings nor the granting building, nor any of their
  prerequisites, is forbidden to that race. The version's own race and building data decide this.
  Where a script tests a unit's type id, a custom card is matched by its type id, not its name.
  In CoM 1 a city with Uranus' Blessing grants weapon quality and Orihalcon whatever its race and
  buildings (`City_Best_Weapon`, `com1:0xED2B4`). The Orihalcon mark states that
  `City_Best_Weapon` granted Orihalcon with the unit's weapon quality (`0xED376`), and is refused
  on a unit created with none.
  In CoM2 the grants are those `CreateUnit.CAS` makes for a unit a city builds
  (`Reference docs/Caster binary/F854.1.evidence.md`).
  As CoM 1's Uranus' Blessing, a city with Philosopher's Stone grants magic weapons, and with the
  ore in range Mithril, Adamantium or Orihalcon, whatever its race and buildings (user, 2026-11-03;
  `Reference docs/Caster binary/F854.3c.evidence.md`, *Findings*): the translation states such a
  city for a card whose Weapon is one of these grants.
  In CoM2 the Orihalcon mark states that the Philosopher's Stone city granted Orihalcon with magic
  weapons, and is refused on a card whose Weapon is Normal (user, 2026-11-03).
  In Warlord a card's creation-city controls state the city that built its unit (user,
  2026-11-20, `Reference docs/Warlord control set.md` D1): the unit was built in it when Built in a
  city, or any other of those controls but Creation city race, is marked (user, 2026-11-28), and by
  no city otherwise. Where Built in a city is refused, every other marked creation-city control is
  refused with it. The city is of the unit's race, or for a generic unit of
  the race its Creation city race states, and has the unit's required buildings and those its
  controls mark, with every building each of them requires, transitively (`buildings.ini`'s
  `Requirement1` and `Requirement2`; user, 2026-11-27). Its Racial building control marks the one
  racial building `races.ini` allows that race, and is refused for a race it allows none (user,
  2026-11-28). A marked building that is, or has a prerequisite that is, forbidden to that race is
  refused, and Built in a city is refused on a unit whose required building is so forbidden, and on
  a Fantastic, Werewolves or Combat Summoned card. Its Pillar of Faith and Chaos Rift controls also
  state the outcome of the `RND` draw each makes in `CreateUnit.CAS`.
  In Warlord the card's Weapon and Armor controls state the weapons and Orihalcon that
  `CreateUnit.CAS` granted the unit when it was built (user, 2026-11-28): Magic, Mithril and
  Adamantium weapons and Orihalcon (`CreateUnit.CAS~"ORELEVEL=0;"` block, the Magic Perimeter
  block, the Alchemist retort's block and the Artificer retort's). A stated grant is attempted as a request is
  (user, 2026-11-28): the translation completes the creation city with what the card leaves
  unmarked (Built in a city, buildings, city enchantments, ores in range), choosing a completion
  that produces exactly the stated grant and changes nothing else the click reads. Where none
  does (a unit no city builds, a grant the card's marked controls force otherwise, or one every
  completion would buy with another change the click reads), the control has no effect, and is
  marked so on the card and in the matrix.
- A custom card's unit answers an engine test of its unit-type row against a range of rows
  (MoM 1.31 `Calc_Unit_Level`'s tests against Magic Spirit's row, `0x97654` and `0x977EF`) from
  its Fantastic control: a non-Fantastic custom card is below the first summoned creature's row,
  a Fantastic one at or above it. In CoM 1 these tests compare with row `0x97` (`com1:0x97656`,
  `0x977EF`), and a non-Fantastic custom card is below it.
- The `wallOfFire` global states that the city on the combat square has Wall of Fire; whether
  the click crosses the wall and burns the attacker is the engine's own test of the units'
  squares.
- A matchup that combat entry cannot construct, including one that loses the last unit on a
  side, returns zero damage to both sides and names the engine test that prevented the click.
  Once both sides have a participant, an engine test before the first action that would make a
  side retreat (MoM 1.31: `0x7B750`'s call of `0x9F7B8` at `0x7B81D`, which before the first input
  poll is reached only at `0x6B3EE`, when card A's side is the strategic attacker and no city is
  on the combat square; CP 1.60: the same call, which when no city is on the combat square is
  reached before the combat loop at `0x6B3EE`, and also at `0x7467B` when card A's side is the
  strategic attacker) is taken as not firing.
- The rounds before the click are not simulated: neither the turns that run without player
  input (in MoM 1.31 and CP 1.60 the wizard's combat cast `0x831CB`, whose chooser `0xB9B60` can
  return a spell in MoM 1.31, and the units' turn `0x8972C`; CoM 1 adds the item-power summons
  of `com1:0x85546`) nor any other action before the click. What was cast or done in them, in
  whichever round and by whichever side, is stated by the cards' and the globals' controls, and a
  marked effect is applied as a request after the combat loads. Which side is the computer player
  is not known, so a restriction the engine places only on the computer's choice of spell or
  target is not applied; the spell's own admission is. CoM 1's combat-start pass acts on the units
  before the first action (`com1:0x6C580`: Cloud of Shadow's Mana Leak and Terror, from
  `0x9E8C0`); it is a combat-start pass, not a round before the click, and runs.
  In CoM2 and Warlord the click is made in card A's side's first half-turn after one of card B's side's (user,
  2026-10-27). The half-turns before it are not simulated (user, 2026-10-26): what was cast or
  done in them is stated by the controls. The overland requests, the combat requests whose
  caster is card B's side, and card A's side's combat requests that benefit its own side, the
  globals frame's among them, run before the `CombatEndTurn` that starts card A's side's half-turn
  (user, 2026-10-27, 2026-11-03), whose reset of that side's units runs (user, 2026-10-26)
  (`Reference docs/Caster binary/F857.1.evidence.md`). Card A's side's combat requests that hinder
  card B's side are cast in that half-turn, after its `CombatEndTurn` and before the click (user,
  2026-10-28).
  The half-turns are made by `CombatEndTurn` (user, 2026-11-03): card A's side's half-turn, in
  which its benefiting combat requests, the globals frame's combat enchantments it casts, its
  combat summon and its returns are cast; then card B's side's, in which its combat requests are
  cast; then the `CombatEndTurn` that starts the click's half-turn.
  Whichever side is the strategic attacker, the half-turns follow the engine's own order from
  combat entry, with the same casts in each (user, 2026-11-03): round 1 opens with the strategic
  defender's half-turn, and where that is card B's side, a `CombatEndTurn` first starts card A's.
  In CoM2 and Warlord a `CETProcess` phase before the click that would deal damage or heal is taken as not
  firing (user, 2026-10-28).
  In CoM2 and Warlord `CombatEndTurn`'s Dark Force damage before the click (`Dealdamage`, `$005BCBB0`) is
  part of the card's Damage Taken (user, 2026-11-04): it is taken as not dealt, and the unit's
  damage at the click is the Damage Taken the card states.
  In Warlord each `CombatEndTurn` runs `CombatEndTurn.CAS` before its reset of the side whose turn
  starts (`Reference docs/Caster binary/F857.1.evidence.md`). Its `DEALCOMBATDAMAGE` and
  `COMBATHEAL` are taken as not executed, as the `CETProcess` damage and heals are, so the unit's
  damage at the click is the Damage Taken the card states. Each of its `RND` draws is taken to
  store nothing: Tabula Rasa's clears, the Fairy Maze set and clear, Freezing Rain's Frozen, the
  trap tiles' Trapped and the sorcery node's square changes (`CombatEndTurn.CAS!NOTABULARASA!`,
  `CombatEndTurn.CAS!NOTINMAZE!`, `CombatEndTurn.CAS!NOTFAIRYMAZE!`, `CombatEndTurn.CAS!NOTTRAPTILE!`,
  `CombatEndTurn.CAS!NOFREEZINGRAIN!`, `CombatEndTurn.CAS!NOTSORCERYNODE!`); a state a draw would
  have stored is stated by its control where one is offered. Its other stores run.
- In Warlord `EnterCombat.CAS`'s outcomes hashed from the turn, the combat tile and the unit's
  index (`EnterCombat.CAS~"TILESUM=COMBATP()+COMBATX()+COMBATY()+BASETURN();"`, `NODESUM`, `STORM`)
  are stated as the random-outcome Ruling states a draw. A card's Gods Play Dices control states
  which dice flag the hash stored, or none (`EnterCombat.CAS!NODEISSOULESS!`), and the game option
  Gods Play Dices is on exactly when either card states a flag (user, 2026-11-26). The storm's Hurricane is stated by the Hurricane
  holders (`EnterCombat.CAS!NOTTACTICALCOMBAT!`). Great Unbinding's Confusion and Time Stop's Stasis
  are taken as not drawn (`EnterCombat.CAS!NOTTACTICALFIRSTTURN!`, `EnterCombat.CAS!NOTSTRATEGICCOMBAT!`):
  a unit they would stop is not offered. The combat city has only the buildings and enchantments
  the globals state, so the siege and city-curse blocks draw from those alone.
- In CoM 1 every Terror cower roll before the click (`com1:0x6C763`) is taken as resisted, so Terror
  stops no unit. A marked Terror states that the opposing side holds Terror (combat enchantment
  `0x10`/`0x11`) and that the preparation pass has marked the unit (`0x6C73D`). In CoM2 and Warlord too, every
  Terror cower roll before the click is taken as resisted; a marked Terror states that the opposing
  side holds Terror (`CGTerror`, read at `Units.RecalculateUnits.pas`:2368).
- In CoM 1 the battle records at the click are those one more all-unit rebuild
  (`Calc_Battlefield_Bonuses`, `com1:0x99874`) leaves after the last request's: the combat is
  taken to have recalculated its units once more before the click, as each round's preparation
  pass (`com1:0x6C580`) and each computer player's turn do. So a unit's race that Mystic Surge
  stores late in the rebuild (`com1:0x8F79E`) is the race every read of the rebuild sees,
  Survival Instinct's (`com1:0x8F27F`) among them. A click made in the same turn as the last
  cast, with nothing rebuilding the units in between, is not modelled.
- The attacker has movement left at the click. Movement points are out of scope, so an engine movement
  computation whose result is not established (MoM 1.31 `Battle_Unit_Moves2`'s ordinary path,
  `0x9F151`, whose Endurance term reads an unwritten frame word; stored by the preparation pass
  at `0x6C6C7`) is taken to leave some, and the click handler's test of them (MoM 1.31
  `0x6D299`) passes unless a ported store leaves none, such as the preparation pass's store for a
  unit in Black Sleep (`0x6C9CF`; in CoM 1 also Stasis, `com1:0x6C9B4`) or
  `Battle_Unit_Moves2`'s return while `Web_HP` is positive. Entangle's loss of movement points (MoM 1.31,
  CP 1.60, CoM 1 and CoM2) is not offered.
- A custom card's unit that has a ranged attack and no Caster flag (in CoM 1, CoM2 and Warlord, which spend
  ammunition on every ranged click, any custom card's unit that has a ranged attack; CoM2:
  `Combat.PerformAttacks.pas`:103–113) is stated with 4 ammunition, the number the roster's
  shot-using units carry (in CoM2, the most common of the roster's 2 to 10, and in Warlord of its 3 to 15); a roster unit keeps
  its own.
  The engine's ammunition tests then run as written.
- A custom card's `unit_types` row is zero in every byte the card does not state, except
  `Move_Halves`, which is 1, so that the attacker has movement left (MoM 1.31 `Unit_Moves2`
  reads it at `0x985B2`).
- A custom card's CoM2 or Warlord unit is the record its version's `UNITS.INI` loader builds from a section stating
  only the card's keys: every other key takes the loader's default
  (`Reference docs/Caster binary/F273.1e.reconstruction.md`, the key table), except `Moves`,
  which is 1, so that the attacker has movement left.
- The MoM 1.31 Haste repeat's stale read of battle unit 3's ranged type (`131:0x9936C`) is taken
  as not magic, so the attacker's own Caster flag decides between the mana and ammunition branches.
- Damage Taken is the damage the unit has when the click is made. Healing the engine applies
  before the click, such as MoM 1.31's preparation-pass Regeneration (`Battle_Unit_Heal` at
  `0x6CB4D`), does not reduce it. The unit is taken to enter the combat undamaged and to have
  received the card's damage during the combat, after the combat-start passes and before the click.
  The combat requests are taken as cast before that damage, so CoM 1's Exaltation
  (`Battle_Unit_Heal(t, 8, 1)`, `com1:0x82B84`) heals none of it. A unit the loader sets aside
  (CP 1.60: a non-flying sailing transport in a stated city, `160:0x76233`; CoM 1: the same
  test, `com1:0x76233`) is not a participant, and its Damage Taken is not applied.
- A unit's stored level at the click is `Calc_Unit_Level` of the card's stated base experience,
  Heroism, Crusade and the owner's Warlord retort (MoM 1.31: the game recomputes it every turn
  and when Crusade or Heroism is cast), not a level left stale by an earlier state.
  In CoM 1 a Combat Summoned unit's stored level is the 0 `Create_Unit` stores
  (`com1:0x97CF5`): no `Calc_Unit_Level` store reaches it before the click, so Crusade and the
  Warlord retort raise it only through `BU_Apply_Level_Bonus`'s Heroism floor (`com1:0x8F8EE`).
  In CoM2 and Warlord it is `UnitEXPToLevel` of the card's stated experience
  (`Reference docs/Caster binary/F854.1.evidence.md`).
- A unit of a Fantastic type row is stated as the game creates it, at level 0 with no weapon
  quality (MoM 1.31 and CP 1.60 `Create_Unit`, 0x97C9A, 0x97CFC; CoM 1 0x97CF5, 0x97D1B), except
  that Zombies, and in MoM 1.31 and CP 1.60 Werewolves, keep the card's weapon quality, since the
  game also makes them from a normal unit in place (Zombie Mastery, 131:0x9C441, 160:0x9C460,
  com1:0x9C460; Lycanthropy, 0xADA5A in all three, whose CoM 1 form clears the weapon quality at
  com1:0xADA77). A unit that Chaos Channels, Black Channels or Undead makes Fantastic keeps its
  level and weapons.
  In CoM2 such a unit is the one `NewUnit` creates, with none of `CreateUnit.CAS`'s grants, and a
  Werewolf the one `WereWolfEffect` makes of a High Men Spearmen unit
  (`Reference docs/Caster binary/F854.1.evidence.md`, `F854.4.evidence.md`).
- The grid the click reads (MoM 1.31 `0x6D3EE`'s) is filled from the records at the click, and
  the `Image_Effect` it reads for each unit is the one the redraw pass (MoM 1.31 `0x774FB`)
  computes from those records, the units' squares included. The game's fill reads whichever
  redraw last ran before it (MoM 1.31: `0x774FB`, or a click's `0x7BE3B` loop at `0x6BA54`,
  which resets nothing); the rounds before the click are not simulated, so no value left stale
  by an earlier state is read.
- A click the game would not let the player make is still modelled: the engine's own targeting
  tests decide whether the attack can be made, and a refused attack deals no damage to either
  side and names the test that refused it.
- The attack is admitted and resolved by the human's rules, whichever card's side the computer
  plays (user, 2026-11-28). Where the computer's attack path admits an attack the human's click
  refuses, or refuses one the click admits (its target chooser, its move map and path finder,
  its base-record ammunition gate), the click's tests decide. This is a Ruling under the
  player-number Ruling, not a model of the computer's choice.
- The Ranged attack control states which kind of attack the player means to make: ranged when
  ticked, melee when not. Where the engine's own choice of exchange would make the click the
  other kind (MoM 1.31 `Battle_Unit_Attack`, `0x9AE5C`..`0x9AEE1`: a ranged click it resolves as
  melee, or a melee click it resolves as a ranged attack), the click is refused: both sides deal
  zero damage, and the reason names the engine test that would have changed the attack.
  In CoM2 and Warlord the control states that the player clicks without Shift when ticked and holds Shift when
  unticked (`Reference docs/Caster binary/F521.evidence.md`).
- A melee click is made by an attacker whose shots are spent. When the Ranged attack control is
  unticked and the attacker's ranged attack is one the game spends (MoM 1.31
  `Battle_Unit_Has_Ranged_Attack`: a missile, boulder or magic ranged type), the click is made
  with the record the game's last-shot stores leave (MoM 1.31 `0x9B38C`/`0x9B3EC`; CoM 1
  `com1:0x9B135`/`0x9B147` and `0x9B3EC`): no ranged type, ranged strength 0, and no ammunition
  or, outside CoM 1, mana. The engine's own choice of exchange then makes the melee attack the
  control states. Thrown, breath and gaze attacks are unaffected. A ranged click keeps the
  ammunition and mana the rulings above state.
  In CoM2 and Warlord no spent-shots record is stated (`Reference docs/Caster binary/F521.evidence.md`).
- A city wall segment the engine marks damaged (MoM 1.31 `walls[]` value 2) was damaged by Wall
  Crusher (`0x9B4F0`), Disrupt (`0x82EC9`) or Cracks Call (`0xAA6D0`), which store the same value
  in all three DOS builds (`Reference docs/DOS reconstructed/F949.evidence.md`).
  Damaged city walls are walls whose every segment is damaged. In CoM2 and Warlord a damaged segment is one in
  state 2 of the combat wall-state array, which Wall Crusher, Disrupt or Cracks Call leave
  (`Reference docs/Caster binary/F856.3.evidence.md`).
- Card A's unit makes the click and is the tactical attacker; card B's is the tactical
  defender. Which side is the strategic attacker and which the strategic defender is stated by
  the globals' Overland defender control, and a city on the combat square belongs to the
  strategic defender. In MoM 1.31 and CP 1.60, which offer no Overland defender control, card
  B's side is the strategic defender.

In MoM 1.31, CP 1.60 and CoM 1, each Received holy bonus and Received resistance to all control states the strongest contribution supplied by off-card units of that card’s original side. Received resistance to all is the resistance/Prayermaster maximum before Holy Bonus is added. At each Calc_Battlefield_Bonuses pass, these stated contributions join the native per-side maxima after their clear and before the participating units’ provider scan; the native final fold then adds Holy Bonus to resistance once. Off-card units supply no other state and are not combat participants. The receiving unit reads the side bonuses for its current battle controller as the engine does.

In CoM2 and Warlord, each Received holy bonus and Received resistance to all control states the strongest
contribution supplied by off-card units of that card's original side on its unit's overland
tile. At each `BuildAuraTable` (`Units.RecalculateUnits.pas`:2492), these stated contributions
enter the aura table as a provider's do, under the Holy Bonus and Prayermaster kinds, which keep
the largest value per tile, owner and kind (`AddtoAuraTable`, :2753–2767). They enter after the
table's clear and before the provider scan (user, 2026-11-03). Off-card units supply
no other state and are not combat participants. The receiving unit reads the entries of its
current owner as the engine does (:2512–2518).

In MoM 1.31, CP 1.60 and CoM 1, the Ally has Wind Walking control states that another unit of the card's original side holds Wind Walking. The engine's water participation test (MoM 1.31 `FUN_9E979`) reads that unit as one of the side's units; it supplies no other state and is not a combat participant.

In CoM2 and Warlord the control states the same, with that unit on the combat tile
(`Reference docs/Caster binary/F459.1.evidence.md`).

In Warlord a script's loop over the units on the combat tile (`NOFUNITSONTILE` and `UNITONTILE`
of `COMBATP()`, `COMBATX()`, `COMBATY()`) or over every unit (`MAXUNIT()`) visits the two cards'
units, which stand on the combat tile (`Reference docs/Caster binary/F897.evidence.md`), and an
off-card unit only where a card's ally control states one (Ally has Wind Walking, a Lucky Star
ally, the Goblin and Warboss count, an engineer): it is visited as an alive, in-combat unit of the
card's original side with the one property its control states, and supplies no other state.
Outside combat `COMBATP()`, `COMBATX()` and `COMBATY()` are 0, and a script's read of the units on
that tile (`UnitCalc.CAS!THEIRTURN!` onward, a mod bug) finds no unit of the reading unit's owner.

In CoM2 and Warlord a card's unit on water stands in a stack that `Checkfordrowning` finds
seaworthy (user, 2026-11-03): its test of the stack is taken as passing, so no request drowns the unit. Whether the
unit takes part in the combat is `InitIncombatStatus`'s own test.

- In every version, city context is fixed before preparing units. A city is present exactly
  when City walls is not None or a city enchantment is selected. City positions alone do not
  state a city. Fixed settings include both sides' City positions, distance, wall condition,
  city enchantments and Overland defender; changing either roster selection does not change
  them. Sailing does not remove the stated city context; the Sailing/city deviation below
  decides the matchup. With no stated city, either unit's Sailing states water. Without
  Sailing, the combat square's terrain selects no special rule: an engine test of its terrain
  class (MoM 1.31 `0xED6A5`, and `0x9E8C0`'s grid-word tests) takes the answer that selects
  none. A city combat is the strategic attacker's overland move into the city
  (MoM 1.31: `g_9284` 1, `g_9286` the city's index). The stated city has no `[0x9CC8]` record,
  so the battlefield is never of the builder's kind 3 (CoM 1: the fortress's lightning,
  `com1:0xAE3E9`, does not strike).
- In Warlord the terrain is stated (user, 2026-11-20), and the city-context Ruling's sentence on
  the combat square's terrain does not apply. The globals' Combat tile states the overland combat
  tile (user, 2026-11-28): Land, a land tile that is no node's centre; Water, a tile of a land type
  below Grassland; or the Sorcery Node, a Sorcery node's centre. Which land type, the climate and
  the tile's corruption are not stated: they change no number but the kinds the combat city's
  squares can hold. Land is stated as Grassland and Water as Ocean, under the Normal climate on an
  uncorrupted tile. Each card states the group of kinds of its unit's square on the tactical map
  that the reads tell apart (`UnitCalc.CAS~"CT=GETTERRAIN(CBX,CBY,0);"`, which reads
  `CD.Terrain[x, y]`, `Reference docs/Caster binary/F459.7.evidence.md` G2), stated by the kind of
  the group that the most squares admit, at every recalculation from combat entry to the click
  (user, 2026-11-28). The node-aura Ruling's combat tile is also the unit's overland tile the
  scripts read (`OLT`). The squares a script reads at fixed positions, (1, 11) and (1, 12), are
  sea exactly on Water, whose combat map `GenerateCombatTerrain` fills with sea (`$0053FE65`,
  `Reference docs/Caster binary/F459.3.evidence.md`), except where a deterministic store sets them
  (`UnitCalcPre.CAS!NOTSANCTIFY!`, `UnitCalcPre.CAS!NOTMARINER!`,
  `CombatEndTurn.CAS!NOTSORCERYNODE!`). The first-turn and city rewrites of the combat map
  (`UnitCalc.CAS!NOTSNEAKATTACK!` up to `UnitCalc.CAS!NOTCORRUPTTILE!`, and `UnitCalc.CAS!NOTFIRSTTURN!`
  up to `UnitCalc.CAS!NOBARAY!`) are taken to leave each card's square the stated kind, and no other
  square is read. A card whose stated kind no rewrite can leave on any square of its stated City
  position, such as a dry square inside a city whose Baray floods it, is refused with a reason.
  A stated city on Water is an invalid matchup, and the reason names the city settings. With no
  stated city, a unit's Sailing does not state water: the globals' Combat tile states the combat
  tile, and `InitIncombatStatus`'s own test decides whether the unit takes part. A card's stated
  square kind is also refused where `GenerateCombatCity`, which makes every wall and inner square
  the city tile's kind (Floating under Flying Fortress), and no later rewrite can leave it on any
  square of its City position. Under Land the city tile is any land type that is no node's centre,
  so a square of that kind can hold Grass, Ice, Rock or Desert (`CityTile` `$0053F6D4`, and the
  Frozen rewrites up to `UnitCalc.CAS!NOTWINTERFOREST!`).
- In Warlord the globals state the mineral on the combat tile's overland square, none or one ore
  (`GETTERRAIN(COMBATX(),COMBATY(),COMBATP()+2)`), and a card marked Combat Summoned whose unit
  Earth Elemental's summon creates states the group of kinds of the tactical square it was
  summoned on that its block tells apart, of those the summon's placement admits (`SpellTargetX`,
  `SpellTargetY`), which may differ from its square at the click (`COSpell.CAS!NOTBUDDING!` up to
  `COSpell.CAS!NOTEARTHELEMENTAL!`) (user, 2026-11-21, 2026-11-28).

- In every version, City positions describe placement within an independently stated city;
  they do not establish city combat. With no city, position selections are ignored, and the
  units stand at the click's distance on a pair of squares on which the engine allows the attack
  wherever such a pair exists; if none exists, both sides deal zero damage with a reason. With a
  city, each card states Outside, Wall or Inner, and each engine routine decides whether
  that position matters to its effect. The units stand at the click's distance on a pair
  of squares of those kinds on which the engine allows the attack wherever such a pair
  exists, including native gate and ability exceptions. If no compatible pair exists,
  both sides deal zero damage with a reason. In the DOS versions, Wall names the twelve
  boundary squares of the city's 4x4 and Inner its four inner squares, whether walls are present
  or not.
  CoM2 and Warlord are the same, for the 4x4 `Insidewalls` names (`Reference docs/Caster binary/F459.6.evidence.md`).
  In CoM2 and Warlord a ranged click's distance is 3 to 9, and 3 states every distance from 1 to
  3, below the range penalty's start at 4 (`RangedPenalty`, `VAR_RANGEDPENALTYSTARTS`): the units
  stand at the nearest of those distances that has a pair of squares on which the engine allows
  the attack, and with no city at 3 (user, 2026-11-28).
  In Warlord a unit stands on a square of its card's City position at every recalculation after
  `CombatUnitStartingPosition`, or a combat summon or a return, places it, as if the moves that
  brought it there were made before them.

## Deliberate deviations

At a fork between a binary-faithful implementation and one that is not, the faithful one is
preferred, even when it is the more expensive of the two. A choice made against it is a deviation,
named as one when it is proposed, and listed here.

- **MoM 1.31 HP fields do not wrap.** The calculator retains `hits`, `Extra_Hits` and `front_figure_damage` as integers, without eight-bit wrapping or signed-byte reinterpretation. Life Steal follows the native healing, figure restoration and surplus-healing calculation, but these three fields retain their integer results through subsequent recalculations and attacks. Other record fields retain their native widths. This intentionally avoids negative HP, healing-induced damage and damage-loop cycles caused by these fields overflowing in the game.
- **Only total Damage Taken is a starting-state input.** Irrecoverable/Irreversible Damage, Undeath Damage and Bonus HP/Extra Hits are exact internal state but are not exposed on the card or matrix, which start from Regular damage with zero bonus and no explicit override. A request can still write them before the click, as CoM 1's Exaltation writes Bonus HP.
- **Wall Crusher is not applied to the city-wall defense bonus.** In CoM2 and Warlord a Wall-Crusher attacker calls `CrushWall` before its own attack resolves, so an intact segment's +3 becomes +1 within the same click. The calculator does not model that transition.
- **Rust's two resistance rolls are represented as a single control despite being two independent conditions in the binary.**
- **Warlord's Rust is its compiled curse alone.** A Rust request states that the compiled curse landed
  and stored `EncRust`, which `UnitCalc.CAS`'s Rust block reads: −3 attack, no thrown attack, no Large
  Shield, and −3 ranged for a ranged type below 30. `COSpell.CAS`'s second roll, which clears magic
  weapons and armour enchantments (`COSpell.CAS!NOTHIEROPHANY!` onward), is not run; a weapon or
  enchantment it would have cleared is stated by leaving its own control unmarked (user, 2026-11-23).
- **A spell ward's counter of combat spells is not modelled.** CoM 1's, CoM2's and Warlord's Spell
  Ward apply only their stat penalties to units of the warded realm; MoM 1.31's
  and CP 1.60's Spell Ward has no stat effect and is not offered. No cast is
  refused by a ward, although the helptext of each build says the ward counters every combat spell
  of its realm cast in the city unless the caster has researched Spell of Mastery.
- **Modern Mystic Surge's random draws are not modelled.** The `mysticSurge` mark on CoM2 and
  Warlord states the cast, its compiled store and recalculation package, and each build's
  deterministic `SpellMysticSurge.CAS` tail. The script's random draw loop writes nothing, so the
  modelled outcome is the one where every draw was a no-op. Effects marked beside Mystic Surge are
  ordinary requests, not draws.
- **Sailing with a stated city refuses the matchup in every version.** If either unit's
  card states Sailing (its roster unit type's, or a custom card's Sailing control) and the
  fixed settings state a city, both sides deal zero damage, with a reason naming Sailing and
  the city settings. Sailing that a script grants only during the combat (Warlord's
  `UnitCalc.CAS!ENDOFTACTICIANEFFECT!` Sacred Ancient block and `UnitCalc.CAS!SKIPFIRSTTURN!`)
  does not refuse the matchup. The calculator does not suppress city effects or
  prepare an alternative stat state for that cell. With no stated city, the version's native
  water-participation tests decide admission. Unsupported inputs remain unsupported, with
  no calculated result; this deviation cannot turn them into supported zero results.
- **A melee click's spent shots are not shown on the card.** The card shows the attacker as
  preparation leaves it, with the ranged attack it has while it still has shots. The spent-shots
  record a melee click is made with (*Rulings*) is stated for the click only, so the card shows a
  ranged strength the click does not use.
- **CoM2 and Warlord Magic Immune units are not animated.** `GetReviveTargets` waives Animate Dead's Magic
  Immunity test for a unit whose owner is player 0, the human (`$005BF382`). The calculator runs
  the test for every owner, so a Magic Immune unit is refused by the Animate Dead control and by
  Animated earlier's Animate Dead outcome on either card (user, 2026-11-09): no result depends on
  which side is the human.

## Architecture

The calculator is a port of the engine, not a model of its effects. Its code is organised as the
reconstructed engine routines are: one function per engine routine (for example `BU_Construct`,
`BU_Apply_Battlefield_Effects`, `RecalculateUnits`, `ValidUnitSpellTarget`, `CombatSpellEffect`),
with that routine's control flow, names and call order. Its unit state is the engine's own records,
the permanent and the calculated unit record, with the engine's field names and flag words and one
field per fact. The card is translated into engine state (unit records, wizard and combat globals,
city), and a marked effect is applied by calling the engine routine that applies it. Warlord scripts
are ported by hand into the same shape, one function per script with its labels as jump targets,
and are not interpreted. Code the engine does not have exists only for a ruling or deviation in this file, for
translating the card into engine state, and for combat resolution, which computes exact
distributions over the engine's rolls and reads the engine records.

Represent repeated execution of a unit-stat routine by reusing its implementation, with a
separate position, input arguments and execution/hover trace entry for each call. Each call
uses the state present at that point, including changes made since the previous call.
The call sequence and arguments follow each game version's own engine; sharing an
implementation does not impose one version's sequence on another.

Each supported version is a first-class rule set, independently correct, and Warlord is not a
flavour of CoM2.

The three DOS builds share one port of each routine, with the reconstruction's `BUILD` branches
at the sites where the builds' code differs. CoM2 and Warlord share the routines of their one
`Caster.exe`, and each has its own script functions and INI data.

The exact-distribution solver is one engine-free core shared by both engines; each engine supplies
its own step kinds, kernels, plan and sampler, in its own wasm build, so the core holds no game
rule (user, 2026-10-25; `Reference docs/Modern solver design.md`, option (c)).

Detailed card results are exact distributions computed in closed form. The state carried through an attack is a
joint distribution over both sides' engine records, each with the damage the click holds pending
against it by category. Each read of a side's figures is the engine's own: the record's
`Cur_Figures`, which the click's pending damage has not reduced, or the figures with that pending
damage applied. Phases are not independent and must not be computed
separately and summed.

For matrix means, the solver may compute the required expectations directly from the same
exact native transition kernels rather than materializing full joint and marginal distributions.
State aggregation and variable elimination must preserve every distinction that can affect a
later transition or requested output, including correlations, phase order and native arithmetic.
A matrix cell that does not resolve exactly within the deadline is sampled, and is shown and
exported as an exact cell is (user, 2026-10-23).

Damage is applied in phases, e.g. thrown, breath, gaze, first strike, counterattack. Damage is not
truncated within a combat phase: the per-rider accumulators, the per-category accumulators and the
combat-healing state all carry the engine's uncapped figures. Each phase’s displayed damage is capped at the target’s non-negative remaining HP on entry to that phase. The published cumulative total is the target's net HP loss over the click: its remaining HP at the start of the attack less its remaining HP in the record the click leaves, each read as the engine reads a unit's HP, Extra Hits included (user, 2026-10-25). A remaining HP below zero is read as zero (user, 2026-11-03). In CoM2 and Warlord the record the click leaves is read after the attack's closing `RecalculateUnits` (`Combat.PerformAttacks.pas`:123, :330), run on each side's own prepared state (user, 2026-11-03). It is negative where the click's heals added more HP than its damage removed. A rider histogram is not capped, so in an overkill cell the riders bound their
phase total rather than summing to it.

A click's pending damage in any one damage category never reaches the 16-bit word bound
(user, 2026-10-07). Code that relies on this checks it and fails loud; it carries no wrap path.

Fail-loud on out-of-range values. This is a code-design principle, verified by
inspection; individual halt sites are not each a test. What it prevents is unjustified clamping or
defaulting of values.

An input the port does not execute yet is unsupported, not invalid. One support table per
version declares what is executed; a version without one executes nothing. The page names an
unsupported input and shows no result for it, and the matrix shows a dash with the reason. The
fixture runner lists a fixture with an unsupported input as pending.

Compatibility-only code is not kept. A second code path that exists solely so an older call shape,
input map or stored value keeps working is deleted in the change that finishes the migration that
introduced it.

Comments describe the code as it is and cite its sources. How the code came to be, what it used to
do and which task changed it belong in git history, not in comments.

A new numeric claim enters as preset fixtures. A new test file is written only where the claim
cannot be a fixture: page-layer behaviour, layout, or console errors. A reproduced game bug and a
named deliberate deviation are each carried by fixtures, not by a suite of their own.

The calculator is a single static page. No build step, no bundler, no framework, no runtime
dependencies: every source has a `<script src>` tag in `index.html`. The calculation layer holds no
DOM references and loads headlessly. `index.html`'s `<script>` tags are the single source manifest,
and each tag's scope marks whether the source is calculation, page or the page's workers (matrix
and card).

`Calculator/units_<version>.js`, `Calculator/unit_types_<build>.js`, `Calculator/ini_com2.js` and
`Calculator/caster_records.js` are build products of the
generators under `tools/`. A wrong value is fixed in the generator or in its source data, never in
the output.

An effect is applied by calling the routine the engine applies it with, followed by the
continuation that routine's caller runs in that version. A continuation that is not
reconstructed blocks the faithful effect; it is not replaced by a full recalculation pass.

Before attempted effects, the calculator states the persistent unit from the supplied template,
training, damage and external inputs. Overland requests are applied to it. The combat then
loads the battle units with the version's initial recalculation, and after that the combat
requests run. Selected cast-origin effects are requests, not preloaded record flags. This is a
starting-state convention, not an inferred cast history. Use evidenced version-specific initialization and
reset/retain rules; do not invent a default for required retained state whose source is not
established. Required state means a demonstrated dependency of a modelled result, persistent
effect or later admission claim; an out-of-scope engine read alone is not a blocker.

Stat derivation is the ported routines running on the engine records. Every record write goes
through one recorder with its site: the routine and the reconstruction's address annotation for
that build, or the script label and line. A value the translation states on a record is recorded
with the card control or convention it comes from.

A write's provenance is the stack of routines that made it, not a phase label. Requests run in
the stages the Rulings state. The calculator has no cast history, so the order of the requests
within a stage is an assumed cast order. It is declared once in the request list and treated as
a ruling rather than a derivation.

Prepare each unit from its own card and the fixed settings independently of its opponent.
A fixed setting a Ruling derives from both cards (Warlord's Goblin Pox) is decided before either
preparation (user, 2026-11-21).
Preparation retains its native request order and modifier traces even when the eventual
matchup is refused; refusal does not suppress preparation or substitute zero stats.
Source gaps remain unsupported. Matchup queries decide participation, visibility, targeting,
attack selection and wall crossing without mutating or rerunning preparation. Abstract
geometry preserves the City positions Ruling and each version's native attack modifiers.

## Input/output contract

The user specifies the version, a roster unit or a custom unit both for the attacker and defender,
and a set of enchantments and conditions for the attacker and defender. A condition includes what
the side's owning wizard supplies, such as retorts.

The calculator shows the probability mass functions for each of the damage and fear phases in the
combat sequence (e.g. thrown, breath, gaze, melee, counterattack, wall of fire).

Hovering a final modified value shows how it was produced: the base (the editable value, or the
engine's fixed starting value where the editable value enters as a change), then each change
named by its cause (the spell, ability, level, battlefield effect or rule the engine applied) with
the running value after it; the last running value is the displayed result, and is not repeated
on a line of its own. A routine that resets a value and rebuilds it to the same result is not a
change. A value that changes and returns to its base, as a floor can return it, is a modified
value (user, 2026-11-03). It follows the applicable binary/CAS execution order, not UI grouping, and each cause is stated by
the write site that makes the write. It is emitted from the same ordered transform path that
computes the value, never reconstructed independently after calculation. The write log behind it
is recorded but not shown (user, 2026-10-25).

There is also a melee and a ranged matrix view, where the user specifies filters for which units to
consider as attackers and defenders, and which enchantments and conditions are attempted applied to
the attacker, defender, and globally. The matrices then show how each matchup would fare.

Every enchantment and condition control the selected version offers can be attempted on every
unit, whether or not that unit could have received it. A version offers controls only for what
changes its calculated numbers. Eligibility is gated internally: the effect is marked, and its request writes engine state only
where the engine's own admission, read against the records as earlier requests left them, would
have admitted it. The matrix view is why the rule is this way round
rather than the other: one enchantment is attempted across a whole filter, and it must land on the
eligible units and not the rest, which a disabled control could not express. The only controls
disabled are those a roster unit selection locks.

A condition that always applies equally to both sides, or always to the tactical attacker, or always
to the tactical defender, or that is a condition of the combat itself (its city, the city's walls
and enchantments, which side is the strategic defender), is a control in the globals frame, not on
the unit card.

Every ability and enchantment control carries a tooltip describing its modelled effect.

The page keeps its full state in `localStorage` and restores it on reload; Reset returns the page to
the state a fresh load has. A share link carries the same state in the URL fragment. On load a share
link takes precedence over stored state, and it is one-shot: the fragment is dropped after import,
so the recipient's later edits save to their own storage.

The colour scheme is the viewer's preference, not calculator state. The viewer chooses it from the
schemes the page offers; it is stored apart from the calculator state, a share link does not carry
it, and Reset keeps it. A stored scheme the build no longer offers is discarded.
The card view is likewise the viewer's preference: whether each ability group hides its inactive
controls and whether the enchantments are grouped by realm, one setting for both cards. It is
stored apart from the calculator state, a share link does not carry it, Reset keeps it, and a
stored view this build cannot read is discarded.

Restoring a saved state ignores a key this build no longer has, but halts on a value outside
the set its control offers. Retiring an option therefore obliges the build either to accept that
older saved states stop, or to state a migration for the retired value. A state that fails to apply
is discarded rather than retried: a stored blob is removed so it cannot throw on every reload, and a
share link falls back to the recipient's own stored state.

Each rider that contributes damage inside a combat phase gets its own histogram in that phase's row,
plotted in HP on one shared axis. Figures killed is a derived label, not a separate quantity.
Below zero, the cumulative total's axis is HP gained and carries no figure ticks. Life
Steal's healing plots source HP; it is the only rider off the shared axis. Cause Fear is a phase of
its own, whose histograms plot figures removed. A rider whose gate is false for the matchup is
omitted; a rider that is gated on but lands with probability zero is drawn with all mass at 0.

Life Steal’s source-HP histogram shows the sum of the HP gained from each heal, measured with pending attack damage applied and remaining HP floored at zero. Each record transition is retained for later calls, subject to the deliberate deviations. In CoM2 and Warlord each heal's HP is read as the closing `RecalculateUnits` would leave it (user, 2026-11-03).

## Invariants

INV-1. **Valid PMF.** Every computed distribution has probabilities in [0,1] summing to 1 within 1e-9.
   A phase that cannot fire folds its mass in at damage 0 rather than dropping it.
INV-2. **Version gating.** A control hidden for the active version cannot move a number.
INV-3. **Swap involution.** Two swaps restore the original state; one swap exchanges sides.
INV-4. **Roster soundness.** Every unit in the roster of a version under active development selects
   without error.
INV-5. **No console errors** during normal interaction.
INV-6. **State round-trip.** Serialize → load → serialize is a fixpoint, and Reset yields the state a
   fresh page has.

## Working on tasks

**Methods.** By default the implementing agent works alone. When the user asks for cross-model
review, a Claude agent and a GPT agent split the work: one implements, the other reviews, and the
implementer revises once. Binary reconstruction uses Method B, two independent derivations, except
that the CP 1.60 differences inside a routine already reconstructed for MoM 1.31 are reconciled by
a diff pass, one agent amending that reconstruction (user, 2026-10-17), and so are the CoM 1
differences inside such a routine where the main agent judges a diff pass sufficient (user,
2026-10-20). Both procedures are in
`AGENT_WORKFLOW.md`. The preferred agents are Claude Opus 5.5 on medium
effort and GPT-6 Sol on medium reasoning.

**Requested sequences.** When the user requests several rows, the main agent runs one background
subagent per subtask and posts when each starts and finishes. It may run rows in parallel where
they do not contend for files, the MoM 1.31 attack instrument or each other's results, and keeps
`main` at one commit per finished subtask. If the platform cannot launch subagents, the main agent
does the subtasks itself. The sequence runs to completion without pausing for input:
- A decision the contract does not settle is raised with the user when it arises; the rows that
  depend on it wait, and the others continue.
- Where the contract already decides (the faithful fork wins, an unresolved source gap blocks the
  dependent implementation, suite count is a cost), apply it.
- A row that turns out blocked is reported as blocked, left open, and passed over.
- Stop only for a change to a CONTRACT document or a deliberate deviation. Both go to
  `PROPOSALS.md`, and the sequence continues wherever the remaining rows do not depend on them.

**Briefing a subtask agent.** A brief carries pointers and verified quotations, never the main
agent's summary of either. Quote the source's own words with its `file:line`. Do not brief a fact
the agent can derive, such as cell lists, occurrence counts, call sites or a fixture's version.
Label every claim the brief does make as verified by the main agent or not, and require
re-derivation either way.

**Validation.** `TESTS.md` owns test selection; follow its change-based rule. Run suites as
`AGENT_WORKFLOW.md` says. Suite count is a cost: a new check enters as a preset fixture or folds
into an existing suite. A reviewer's "add a test here" is acted on only where the claim is
genuinely uncovered and cannot enter as a fixture.

**TASKS.md.**
- New rows need the user's approval. During a requested sequence the main agent collects filings,
  splits of oversized rows and re-scopes into the closing block, each with a category and a
  recommendation, and the user adds them. Where a split would have separated work, the in-scope
  part is done, the row stays open and the report names what remains.
- Categories: binary reconstruction, decision, faithfulness (the calculator moved towards the
  binary), workaround (a change that is not binary-faithful), documentation, other. An approved
  row carries its category.
- Every subtask is sized for one agent prompt. The priority list at the top has one row per
  subtask, in execution order, and a subtask comes before any subtask that depends on it.
- A finished row is deleted in the change that finishes it.
- Exception: agents may scope, add and start binary reconstruction, data collation or commenting
  rows without asking, provided they change no calculator code, runtime data, fixture
  expectations or behaviour. A task that also changes the calculator separates that
  implementation and needs the user's authorization for it.

**Version control.** Work happens on `main`. Commit once per completed subtask.
