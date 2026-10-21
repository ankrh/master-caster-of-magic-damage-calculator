<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, bullet beginning "Marked effects are admitted in stages"
Change: deletion
Text:
(MoM 1.31: Chaos Channels, Black Channels, Lycanthropy, Zombie
  Mastery and the game's other undead conversions)

Document: CLAUDE.md
Section: Rulings, bullet beginning "Marked effects are admitted in stages", in place of the text deleted above
Change: addition
Text:
(MoM 1.31: Chaos Channels, Black Channels, Lycanthropy, Zombie
  Mastery and the game's other undead conversions; CoM 1: Chaos Channels, Lycanthropy, Zombie
  Mastery, the game's undead conversions, and Raise Dead and Animate Dead)

Document: CLAUDE.md
Section: Rulings, bullet beginning "Marked effects are admitted in stages", after the sentence ending "curses last, after every conversion."
Change: addition
Text:
In CoM 1 Raise Dead and Animate Dead are conversions of the combat stage and run before its
  other requests; after one of them, a request for a spell that can be cast in combat runs again
  as a combat cast, and the overland requests do not run again.

Document: CLAUDE.md
Section: Rulings, bullet beginning "A card that states an already-converted unit"
Change: deletion
Text:
(MoM 1.31 and CP 1.60: Zombies by Zombie Mastery, Werewolves
  by Lycanthropy)

Document: CLAUDE.md
Section: Rulings, bullet beginning "A card that states an already-converted unit", in place of the text deleted above
Change: addition
Text:
(MoM 1.31, CP 1.60 and CoM 1: Zombies by Zombie Mastery,
  Werewolves by Lycanthropy)

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "The card's Undead marker is admitted if either"
Change: addition
Text:
In CoM 1 it is admitted on every unit that is not Combat Summoned.

Document: CLAUDE.md
Section: Rulings, bullet beginning "In the DOS versions card A's side is player 0"
Change: deletion
Text:
The Chaos Surge control
  states that player 0 has Chaos Surge, since MoM 1.31 reads player 0's flag for units of both
  sides (`0x8F11C`) and CP 1.60 every player's (`0x8F177`).

Document: CLAUDE.md
Section: Rulings, bullet beginning "In the DOS versions card A's side is player 0", in place of the text deleted above
Change: addition
Text:
In MoM 1.31 and CP 1.60 the
  Chaos Surge control states that player 0 has Chaos Surge, since MoM 1.31 reads player 0's flag
  for units of both sides (`0x8F11C`) and CP 1.60 every player's (`0x8F177`). In CoM 1 it states
  how many players hold Chaos Surge, 0 to 5, which `BU_Construct` counts
  (`com1:0x8F0F2..0x8F106`).

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In the DOS versions card A's side is player 0"
Change: addition
Text:
- In CoM 1 a card's Eternal Night control states that the wizard of the card's original side
  holds Eternal Night, and the globals' Eternal Night count, 0 to 3, states how many players who
  own neither card's side hold it (`com1:0x90B11`).

Document: CLAUDE.md
Section: Rulings, bullet beginning "A DOS combat enchantment the globals frame states"
Change: deletion
Text:
(in MoM 1.31: True Light, Darkness and Warp Reality)

Document: CLAUDE.md
Section: Rulings, bullet beginning "A DOS combat enchantment the globals frame states", in place of the text deleted above
Change: addition
Text:
(in MoM 1.31: True Light, Darkness and Warp Reality; in CoM 1: Darkness and Warp Reality)

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "A grant made when a unit is built in a city"
Change: addition
Text:
In CoM 1 a city with Uranus' Blessing grants weapon quality and Orihalcon whatever its race and
  buildings (`City_Best_Weapon`, `com1:0xED2B4`). The Orihalcon mark states that
  `City_Best_Weapon` granted Orihalcon with the unit's weapon quality (`0xED376`), and is refused
  on a unit created with none.

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "A custom card's unit answers an engine test of its unit-type row"
Change: addition
Text:
In CoM 1 these tests compare with row `0x97` (`com1:0x97656`, `0x977EF`), and a non-Fantastic
  custom card is below it.

Document: CLAUDE.md
Section: Rulings, bullet beginning "The rounds before the click are not simulated"
Change: deletion
Text:
(in MoM 1.31 and CP 1.60 the wizard's combat cast `0x831CB`, whose chooser `0xB9B60` can
  return a spell in MoM 1.31, and the units' turn `0x8972C`)

Document: CLAUDE.md
Section: Rulings, bullet beginning "The rounds before the click are not simulated", in place of the text deleted above
Change: addition
Text:
(in MoM 1.31 and CP 1.60 the wizard's combat cast `0x831CB`, whose chooser `0xB9B60` can
  return a spell in MoM 1.31, and the units' turn `0x8972C`; CoM 1 adds the item-power summons
  of `com1:0x85546`)

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "The rounds before the click are not simulated"
Change: addition
Text:
CoM 1's combat-start pass acts on the units before the first action (`com1:0x6C580`: Cloud of
  Shadow's Mana Leak and Terror, from `0x9E8C0`); it is a combat-start pass, not a round before
  the click, and runs.

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "The rounds before the click are not simulated"
Change: addition
Text:
- In CoM 1 every Terror cower roll before the click (`com1:0x6C763`) is taken as resisted, so
  Terror stops no unit. A marked Terror states that the opposing side holds Terror (combat
  enchantment `0x10`/`0x11`) and that the preparation pass has marked the unit (`0x6C73D`).

Document: CLAUDE.md
Section: Rulings, bullet beginning "The attacker has movement left at the click"
Change: deletion
Text:
unit in Black Sleep (`0x6C9CF`) or `Battle_Unit_Moves2`'s return while `Web_HP` is positive.
  Entangle's loss of movement (MoM 1.31 and CP 1.60) is movement, and is not offered.

Document: CLAUDE.md
Section: Rulings, bullet beginning "The attacker has movement left at the click", in place of the text deleted above
Change: addition
Text:
unit in Black Sleep (`0x6C9CF`; in CoM 1 also Stasis, `com1:0x6C9B4`) or
  `Battle_Unit_Moves2`'s return while `Web_HP` is positive. Entangle's loss of movement (MoM 1.31,
  CP 1.60 and CoM 1) is movement, and is not offered.

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- A custom card's unit that has a ranged attack and no Caster flag is stated with 4 ammunition, the
  number the roster's shot-using units carry; a roster unit keeps its own. The engine's ammunition
  tests then run as written.

Document: CLAUDE.md
Section: Rulings, in place of the bullet deleted above
Change: addition
Text:
- A custom card's unit that has a ranged attack and no Caster flag (in CoM 1, which spends
  ammunition on every ranged click, any custom card's unit that has a ranged attack) is stated
  with 4 ammunition, the number the roster's shot-using units carry; a roster unit keeps its own.
  The engine's ammunition tests then run as written.

Document: CLAUDE.md
Section: Rulings, bullet beginning "Damage Taken is the damage the unit has"
Change: deletion
Text:
A unit the loader sets aside (CP 1.60: a non-flying sailing transport in a stated city,
  `160:0x76233`) is not a participant, and its Damage Taken is not applied.

Document: CLAUDE.md
Section: Rulings, bullet beginning "Damage Taken is the damage the unit has", in place of the text deleted above
Change: addition
Text:
The combat requests are taken as cast before that damage, so CoM 1's Exaltation
  (`Battle_Unit_Heal(t, 8, 1)`, `com1:0x82B84`) heals none of it. A unit the loader sets aside
  (CP 1.60: a non-flying sailing transport in a stated city, `160:0x76233`; CoM 1: the same
  test, `com1:0x76233`) is not a participant, and its Damage Taken is not applied.

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- A unit of a Fantastic type row is stated as the game creates it, at level 0 with no weapon
  quality (MoM 1.31 and CP 1.60 `Create_Unit`, 0x97C9A, 0x97CFC), except that Zombies and
  Werewolves keep the card's weapon quality, since the game also makes them from a normal unit in
  place (Zombie Mastery, 131:0x9C441, 160:0x9C460; Lycanthropy, 0xADA5A in both). A unit that
  Chaos Channels, Black Channels or
  Undead makes Fantastic keeps its level and weapons.

Document: CLAUDE.md
Section: Rulings, in place of the bullet deleted above
Change: addition
Text:
- A unit of a Fantastic type row is stated as the game creates it, at level 0 with no weapon
  quality (MoM 1.31 and CP 1.60 `Create_Unit`, 0x97C9A, 0x97CFC; CoM 1 0x97CF5, 0x97D1B), except
  that Zombies, and in MoM 1.31 and CP 1.60 Werewolves, keep the card's weapon quality, since the
  game also makes them from a normal unit in place (Zombie Mastery, 131:0x9C441, 160:0x9C460,
  com1:0x9C460; Lycanthropy, 0xADA5A in all three, whose CoM 1 form clears the weapon quality at
  com1:0xADA77). A unit that Chaos Channels, Black Channels or Undead makes Fantastic keeps its
  level and weapons.

Document: CLAUDE.md
Section: Rulings, bullet beginning "A melee click is made by an attacker whose shots are spent"
Change: deletion
Text:
(MoM 1.31 `0x9B38C`/`0x9B3EC`): no ranged
  type, ranged strength 0, and no ammunition or mana.

Document: CLAUDE.md
Section: Rulings, bullet beginning "A melee click is made by an attacker whose shots are spent", in place of the text deleted above
Change: addition
Text:
(MoM 1.31 `0x9B38C`/`0x9B3EC`; CoM 1
  `com1:0x9B135`/`0x9B147` and `0x9B3EC`): no ranged type, ranged strength 0, and no ammunition
  or, outside CoM 1, mana.

Document: CLAUDE.md
Section: Rulings, paragraph beginning "In MoM 1.31 and CP 1.60, each Received holy bonus"
Change: deletion
Text:
In MoM 1.31 and CP 1.60, each Received holy bonus and Received resistance to all control states the strongest contribution supplied by off-card units of that card’s original side.

Document: CLAUDE.md
Section: Rulings, paragraph beginning "In MoM 1.31 and CP 1.60, each Received holy bonus", in place of the sentence deleted above
Change: addition
Text:
In MoM 1.31, CP 1.60 and CoM 1, each Received holy bonus and Received resistance to all control, and in CoM 1 each Guiding Beacon aura, Divine Barrier aura and Soul Linker aura control, states the strongest contribution supplied by off-card units of that card’s original side.

Document: CLAUDE.md
Section: Rulings, paragraph beginning "In MoM 1.31 and CP 1.60, the Ally has Wind Walking control"
Change: deletion
Text:
In MoM 1.31 and CP 1.60, the Ally has Wind Walking control

Document: CLAUDE.md
Section: Rulings, paragraph beginning "In MoM 1.31 and CP 1.60, the Ally has Wind Walking control", in place of the text deleted above
Change: addition
Text:
In MoM 1.31, CP 1.60 and CoM 1, the Ally has Wind Walking control

Document: CLAUDE.md
Section: Rulings, bullet beginning "In every version, city context is fixed", after the sentence ending "the city's index)."
Change: addition
Text:
The stated city has no `[0x9CC8]` record, so the battlefield is never of the builder's kind 3
  (CoM 1: the fortress's lightning, `com1:0xAE3E9`, does not strike).

Document: CLAUDE.md
Section: Rulings, bullet beginning "In every version, City positions describe placement"
Change: deletion
Text:
With no city, position selections are ignored.

Document: CLAUDE.md
Section: Rulings, bullet beginning "In every version, City positions describe placement", in place of the sentence deleted above
Change: addition
Text:
With no city, position selections are ignored, and the units stand at the click's
  distance on a pair of squares on which the engine allows the attack wherever such a pair
  exists; if none exists, both sides deal zero damage with a reason.

Document: CLAUDE.md
Section: Rulings, bullet beginning "In every version, City positions describe placement"
Change: deletion
Text:
In MoM 1.31, Wall names the twelve boundary
  squares of the city's 4x4

Document: CLAUDE.md
Section: Rulings, bullet beginning "In every version, City positions describe placement", in place of the text deleted above
Change: addition
Text:
In the DOS versions, Wall names the twelve boundary
  squares of the city's 4x4

Document: CLAUDE.md
Section: Deliberate deviations, bullet "A spell ward's counter of combat spells is not modelled"
Change: deletion
Text:
CoM 1's Realm Ward and CoM2's and
  Warlord's Spell Ward apply only their stat penalties

Document: CLAUDE.md
Section: Deliberate deviations, bullet "A spell ward's counter of combat spells is not modelled", in place of the text deleted above
Change: addition
Text:
CoM 1's, CoM2's and Warlord's Spell
  Ward apply only their stat penalties

Document: CLAUDE.md
Section: Deliberate deviations, end of the bullet "Only total Damage Taken is a starting-state input"
Change: addition
Text:
A request can still write them before the click, as CoM 1's Exaltation writes Bonus HP.

Document: TESTS.md
Section: 3. citations
Change: deletion
Text:
  (`AT(<131>, <160>)`, `native/recorder.c`). A CP 1.60 site also resolves against a comment of the

Document: TESTS.md
Section: 3. citations
Change: addition
Text:
  (`AT(<131>, <160>[, <com1>])`, `native/recorder.c`), and only for the builds whose `native/engine.c`
  includes the site's file. A CP 1.60 site also resolves against a comment of the

Document: CLAUDE.md
Section: Rulings (after F818's proposed CoM 1 conversions clause)
Change: addition
Text:
- In CoM 1 Blood Lust is an undead conversion after the Chaos Channels outcomes and the Undead
  marker; its stage states the Undead mutation the constructor stores on the persistent record
  (`com1:0x8F4AC`), as a build of the unit after the cast leaves it.

Document: CLAUDE.md
Section: Rulings (after F818's proposed Raise Dead / Animate Dead bullet)
Change: addition
Text:
- The returned unit is killed by its remaining hit points as regular damage through
  `BU_ApplyDamage`. The square its caster clicks is one the screen's no-unit arm admits on the
  caster's half, and the screen's test of whether player 0 attacks is a test of the caster's side.
  Player 0's unit list picks the card's unit, and is cancelled when it lists none. After a return,
  a stored overland unit enchantment that cannot be cast in combat is refused: the return cleared
  it (`com1:0xAB32A`, `0xAB724`).

Document: TOOLTIPS.md
Section: Tooltip style guide, second paragraph
Change: deletion
Text:
MoM 1.31 and MoM CP 1.60 have authored descriptions. Other versions show that combat

Document: TOOLTIPS.md
Section: Tooltip style guide, second paragraph
Change: addition
Text:
MoM 1.31, MoM CP 1.60 and CoM 6.08 have authored descriptions. Other versions show that combat

Document: TOOLTIPS.md
Section: Control tooltips, Layout, item 4
Change: deletion
Text:
   `MoM CP 1.60 bug:`), with as many lines as the bugs need. A bug the calculator does not

Document: TOOLTIPS.md
Section: Control tooltips, Layout, item 4
Change: addition
Text:
   `MoM CP 1.60 bug:`, `CoM 6.08 bug:`), with as many lines as the bugs need. A bug the calculator does not

Document: TOOLTIPS.md
Section: Vocabulary, first bullet
Change: deletion
Text:
  "Fantastic and Generic units (Trireme, Galley, Warship and Catapult)", and in MoM CP 1.60
  "Fantastic units".

Document: TOOLTIPS.md
Section: Vocabulary, first bullet
Change: addition
Text:
  "Fantastic and Generic units (Trireme, Galley, Warship and Catapult)", and in MoM CP 1.60 and CoM 6.08
  "Fantastic units".

Document: TESTS.md
Section: UI test scope and validation
Change: deletion
Text:
Entries 5–12 are active for MoM 1.31 and CP 1.60. Other versions remain paused until the user

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
Entries 5–12 are active for MoM 1.31, CP 1.60 and CoM 1. Other versions remain paused until the user

Document: TESTS.md
Section: UI test scope and validation
Change: deletion
Text:
of active versions that includes it (`mom_1.31,mom_cp_1.60.00`). In PowerShell:

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
of active versions that includes it (`mom_1.31,mom_cp_1.60.00,com_6.08`). In PowerShell:

Document: TOOLTIPS.md
Section: Tooltip style guide, second paragraph (after the sentence on authored descriptions)
Change: addition
Text:
A control a version with authored descriptions offers but its port does not yet execute reads
`Not yet supported on <version>: a card that marks it shows no result.`

Document: TESTS.md
Section: 3. citations (after "...or hands one through from its caller.")
Change: addition
Text:
  Every engine site the click's admission names a refusal or an exchange by (`DOS_CLICK_SITES`)
  resolves the same way, in each build the module is compiled for.

Document: CLAUDE.md
Section: Purpose and scope, new paragraph after the one beginning "Some spells are not offered"
Change: addition
Text:
In CoM 1 (user, 2026-10-20 and 2026-10-21), Uranus' Blessing, Alchemy, Altar of Battle,
Consecration, Herb Mastery, Gate of Hades, Mana Leak, Entangle, Counter Magic, Heroic Heart,
Lycanthropy and Nightshade are not offered, because another control already states their outcome
or the Rulings take the cast as landed. Stasis is not offered, because it only stops the unit
acting, so the attack is not made. Terror is offered, because it also lowers the unit's To Hit.

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "A spell whose effect is one of several outcomes drawn at random"
Change: addition
Text:
- In CoM 1, each draw of Mystic Surge's grant loop (`com1:0x80DEF`) is taken to select Mystic
  Surge's own enchantment bit, so the loop grants nothing beyond it; an enchantment a draw could
  grant is stated by its own control. A Combat Summoned Demon's draw in the combat-summon loader
  (`com1:0x75D27`) is such an outcome: the card states whether the Demon drew the grant
  (`0x75D3D..0x75D4D`: save modifier −4, Life Steal and Death Touch, no Caster 40) or kept its
  row's Caster 40; either way it is loaded, counted and active.

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "A card that states an already-converted unit"
Change: addition
Text:
- In CoM 1, a card marked Raise Dead or Animate Dead states a unit killed by regular damage in
  this combat after the combat-start passes and returned by that spell (`com1:0xAB04D`,
  `0xAB474`). The target the engine takes for a caster other than player 0 (`DS:0x4995`,
  `DS:0x4997`) is the card's unit. The card's Damage Taken counts the damage the return leaves,
  less the hit points the unit regained after it; a Damage Taken below what the engine can
  restore before the click refuses the request. Animate Dead leaves no damage (`com1:0xAB669`,
  `0xAB680`). After Raise Dead the unit can regain, in each preparation pass from the second to
  the 25th (`0x7B7FC`), 2 hit points (its controller's Herb Mastery, or a Regeneration cast after
  the return), or its Spec_Att_Attrib if it has the Regeneration ability and that is more
  (`0x6CAB4..0x6CB4D`); a unit whose attack has Life Steal (`0x9A196`), or that casts Life Drain
  or Syphon Life (`0xAE648`), can regain all of it.
