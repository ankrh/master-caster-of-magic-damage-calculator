<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- In Warlord a Combat tile terrain of a node (Chaos, Nature or Sorcery Node) is refused unless the
  Node aura is of that node's realm: with the shipped files a node land type stands only on a
  node's centre, of that node's realm (`Reference docs/Caster binary/F971.evidence.md`,
  *Verdict*), and `InitNodeAuraOn`, the only writer of `NodeAuraOn`, stores each node's `Nodetype`
  on its tiles, its centre among them, reading no owner or warp (`$005D9C23..$005D9C72`,
  `Reference docs/Caster binary/F459.11.evidence.md` T4). The reason names both controls (user,
  2026-11-28).

Document: CLAUDE.md
Section: Rulings (in place of the deleted node-terrain Ruling)
Change: addition
Text:
- In Warlord the Sorcery Node Combat tile beside a Node aura other than Sorcery refuses a card
  where that aura changes a number (user, 2026-11-28): with the shipped files a node land type
  stands only on a node's centre, of that node's realm (`Reference docs/Caster binary/F971.evidence.md`,
  *Verdict*), and `InitNodeAuraOn`, the only writer of `NodeAuraOn`, stores each node's `Nodetype`
  on its tiles, its centre among them, reading no owner or warp (`$005D9C23..$005D9C72`,
  `Reference docs/Caster binary/F459.11.evidence.md` T4), so the tile's aura is Sorcery. The card
  is refused where `RecalculateUnits`' node-aura test of its unit (`$005A2671`) would apply its
  bonus otherwise under the Sorcery aura. The reason names both controls.

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- In Warlord the terrain is stated (user, 2026-11-20), and the city-context Ruling's sentence on
  the combat square's terrain does not apply. The globals state the overland combat tile's terrain
  class, whether it is corrupted, the climate, and whether the combat map is a sea map; each card
  states the kind of its unit's square on the tactical map (`UnitCalc.CAS~"CT=GETTERRAIN(CBX,CBY,0);"`,
  which reads `CD.Terrain[x, y]`, `Reference docs/Caster binary/F459.7.evidence.md` G2) at every
  recalculation from combat entry to the click. The node-aura Ruling's combat tile is also the
  unit's overland tile the scripts read (`OLT`). The squares a script reads at fixed positions,
  (1, 11) and (1, 12), are sea exactly on a stated sea map, except where a deterministic store sets
  them (`UnitCalcPre.CAS!NOTSANCTIFY!`, `UnitCalcPre.CAS!NOTMARINER!`,
  `CombatEndTurn.CAS!NOTSORCERYNODE!`). The first-turn and city rewrites of the combat map
  (`UnitCalc.CAS!NOTSNEAKATTACK!` up to `UnitCalc.CAS!NOTCORRUPTTILE!`, and `UnitCalc.CAS!NOTFIRSTTURN!`
  up to `UnitCalc.CAS!NOBARAY!`) are taken to leave each card's square the stated kind, and no other
  square is read. A card whose stated kind no rewrite can leave on any square of its stated City
  position, such as a dry square inside a city whose Baray floods it, is refused with a reason.
  A stated city on a combat tile whose terrain class is water is an invalid matchup, and the
  reason names the city settings. With no stated city, a unit's Sailing does not state water: the
  globals' terrain states the combat tile, and `InitIncombatStatus`'s own test decides whether the
  unit takes part. A card's stated square kind is also refused where `GenerateCombatCity`, which
  makes every wall and inner square the city tile's kind (Floating under Flying Fortress), and no
  later rewrite can leave it on any square of its City position.

Document: CLAUDE.md
Section: Rulings (in place of the deleted Warlord terrain Ruling)
Change: addition
Text:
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

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- In Warlord the globals state the mineral on the combat tile's overland square, none or one ore
  (`GETTERRAIN(COMBATX(),COMBATY(),COMBATP()+2)`), and a card marked Combat Summoned whose unit
  Earth Elemental's summon creates states the kind of the tactical square it was summoned on
  (`SpellTargetX`, `SpellTargetY`), which may differ from its square at the click
  (`COSpell.CAS!NOTBUDDING!` up to `COSpell.CAS!NOTEARTHELEMENTAL!`) (user, 2026-11-21).

Document: CLAUDE.md
Section: Rulings (in place of the deleted Warlord mineral Ruling)
Change: addition
Text:
- In Warlord the globals state the mineral on the combat tile's overland square, none or one ore
  (`GETTERRAIN(COMBATX(),COMBATY(),COMBATP()+2)`), and a card marked Combat Summoned whose unit
  Earth Elemental's summon creates states the group of kinds of the tactical square it was
  summoned on that its block tells apart, of those the summon's placement admits (`SpellTargetX`,
  `SpellTargetY`), which may differ from its square at the click (`COSpell.CAS!NOTBUDDING!` up to
  `COSpell.CAS!NOTEARTHELEMENTAL!`) (user, 2026-11-21, 2026-11-28).

Document: CLAUDE.md
Section: Rulings (the City positions Ruling, "In every version, City positions describe placement")
Change: deletion
Text:
  CoM2 and Warlord are the same, for the 4x4 `Insidewalls` names (`Reference docs/Caster binary/F459.6.evidence.md`).

Document: CLAUDE.md
Section: Rulings (the City positions Ruling, in place of the deleted line)
Change: addition
Text:
  CoM2 and Warlord are the same, for the 4x4 `Insidewalls` names (`Reference docs/Caster binary/F459.6.evidence.md`).
  In CoM2 and Warlord a ranged click's distance is 3 to 9, and 3 states every distance from 1 to
  3, below the range penalty's start at 4 (`RangedPenalty`, `VAR_RANGEDPENALTYSTARTS`): the units
  stand at the nearest of those distances that has a pair of squares on which the engine allows
  the attack, and with no city at 3 (user, 2026-11-28).

Document: CLAUDE.md
Section: Rulings ("In Warlord the Moats control is refused where City walls is None")
Change: deletion
Text:
- In Warlord the Moats control is refused where City walls is None: Fortification requires City
  Walls and replaces it (`buildings.ini` [41] `Requirement1=37`, `Replaces=37`), and each refresh
  of the city's replaced buildings marks City Walls present while Fortification stands
  (`@City@refreshreplacedbuildings` `$005350D1`, `Reference docs/Caster binary/F938.evidence.md`),
  so no city with Moats lacks walls. The reason names both controls.

Document: CLAUDE.md
Section: Rulings (the staged-admission Ruling, "In CoM2 the conversions are, in this order")
Change: deletion
Text:
  In CoM2 the conversions are, in this order, the Chaos Channels outcomes, the Undead marker,
  Animated earlier, Blood Lust and Destiny in the overland stages, and Raise Dead and Animate Dead,

Document: CLAUDE.md
Section: Rulings (the staged-admission Ruling, in place of the deleted lines)
Change: addition
Text:
  In CoM2 the conversions are, in this order, the Chaos Channels outcomes, the Undead marker or
  Animated earlier, whichever the Undead earlier control states, Blood Lust and Destiny in the
  overland stages, and Raise Dead and Animate Dead,

Document: CLAUDE.md
Section: Rulings (the staged-admission Ruling, "In Warlord the conversions are, in this order")
Change: deletion
Text:
  In Warlord the conversions are, in this order, the Chaos Channels outcomes, the Undead marker,
  Animated earlier, Spirit Link, Rebuild, Vampirism and Apotheosis in the overland stages, and

Document: CLAUDE.md
Section: Rulings (the staged-admission Ruling, in place of the deleted lines)
Change: addition
Text:
  In Warlord the conversions are, in this order, the Chaos Channels outcomes, the Undead marker or
  Animated earlier, whichever the Undead earlier control states, Spirit Link, Rebuild, Vampirism
  and Apotheosis in the overland stages, and

Document: CLAUDE.md
Section: Rulings (the Animated earlier Ruling, "In CoM2 and Warlord the Animated earlier control states")
Change: deletion
Text:
  In CoM2 and Warlord the Animated earlier control states a unit that an earlier combat animated and that
  survived it, and which of two ways (user, 2026-10-27). Its Necromancy outcome states a unit

Document: CLAUDE.md
Section: Rulings (the Animated earlier Ruling, in place of the deleted lines)
Change: addition
Text:
  In CoM2 and Warlord the card's Undead earlier control states either the Undead marker (its
  Raised Undead option) or Animated earlier (its Necromancy and Animate Dead options), so a card
  states at most one of them (user, 2026-11-28). There Animated earlier states a unit that an
  earlier combat animated and that survived it, and which of two ways (user, 2026-10-27). Its
  Necromancy outcome states a unit

Document: CLAUDE.md
Section: Rulings (the Animated earlier Ruling, "In CoM 1, CoM2 and Warlord, on a card that marks both")
Change: deletion
Text:
  In CoM 1, CoM2 and Warlord, on a card that marks both the Animated earlier control and the Undead marker,
  the marker is ignored: the animated unit is Undead (user, 2026-10-27).

Document: CLAUDE.md
Section: Rulings (the Animated earlier Ruling, in place of the deleted lines)
Change: addition
Text:
  In CoM 1, on a card that marks both the Animated earlier control and the Undead marker, the
  marker is ignored: the animated unit is Undead (user, 2026-10-27).

Document: CLAUDE.md
Section: Rulings (the Combat Summoned Ruling, "Its Lesser Demon control states that a Demon Lord's Summon Demon")
Change: deletion
Text:
  Its Lesser Demon control states that a Demon Lord's Summon Demon (`spells.ini` [191]) made it,
  so that summon's Demon Lord stores apply: no mana, and Life Steal −2
  (`Spells.CombatSummonUnit.pas`:134–146). The control is refused on a card that is not a roster
  Demon, unit 169, the spell's `SummonedUnit`.
  A marked Lesser Demon states the summon whether or not Combat Summoned is marked. On a custom

Document: CLAUDE.md
Section: Rulings (the Combat Summoned Ruling, in place of the deleted lines)
Change: addition
Text:
  There the Combat Summoned control offers No, Yes and Yes, by a Demon Lord (user, 2026-11-28).
  Yes, by a Demon Lord states that a Demon Lord's Summon Demon (`spells.ini` [191]) made the unit,
  so that summon's Demon Lord stores apply: no mana, and Life Steal −2
  (`Spells.CombatSummonUnit.pas`:134–146). It is refused, stating no summon, on a card that is
  not a roster Demon, unit 169, the spell's `SummonedUnit`. On a custom

Document: CLAUDE.md
Section: Rulings (the city-build Ruling, "In Warlord a card's creation-city controls state the city that built its unit")
Change: deletion
Text:
  the race its Creation city race states, and has the unit's required buildings and those its
  controls mark, with every building each of them requires, transitively (`buildings.ini`'s
  `Requirement1` and `Requirement2`; user, 2026-11-27). A marked building that is, or has a prerequisite that is, forbidden to that race is
  refused, and Built in a city is refused on a unit whose required building is so forbidden, and on

Document: CLAUDE.md
Section: Rulings (the city-build Ruling, in place of the deleted lines)
Change: addition
Text:
  the race its Creation city race states, and has the unit's required buildings and those its
  controls mark, with every building each of them requires, transitively (`buildings.ini`'s
  `Requirement1` and `Requirement2`; user, 2026-11-27). Its Racial building control marks the one
  racial building `races.ini` allows that race, and is refused for a race it allows none (user,
  2026-11-28). A marked building that is, or has a prerequisite that is, forbidden to that race is
  refused, and Built in a city is refused on a unit whose required building is so forbidden, and on

Document: CLAUDE.md
Section: Rulings (the city-build Ruling, "In Warlord a card's creation-city controls state the city that built its unit")
Change: deletion
Text:
  In Warlord a card's creation-city controls state the city that built its unit (user,
  2026-11-20, `Reference docs/Warlord control set.md` D1): the unit was built in it when Built in a
  city is marked, and by no city otherwise. The city is of the unit's race, or for a generic unit of

Document: CLAUDE.md
Section: Rulings (the city-build Ruling, in place of the deleted lines)
Change: addition
Text:
  In Warlord a card's creation-city controls state the city that built its unit (user,
  2026-11-20, `Reference docs/Warlord control set.md` D1): the unit was built in it when Built in a
  city, or any other of those controls but Creation city race, is marked (user, 2026-11-28), and by
  no city otherwise. Where Built in a city is refused, every other marked creation-city control is
  refused with it. The city is of the unit's race, or for a generic unit of
