<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->


Document: TESTS.md
Section: UI test scope and validation
Change: deletion
Text:
Entries 5–12 are active for MoM 1.31, CP 1.60, CoM 1 and CoM2. Other versions remain paused until the
user resumes them.

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
Entries 5–12 are active for MoM 1.31, CP 1.60, CoM 1, CoM2 and Warlord.

Document: CLAUDE.md
Section: Purpose and scope, new paragraph after "In CoM2 (user, 2026-10-25), Sanctify, …"
Change: addition
Text:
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
Khan the Conqueror, Unstoppable Stampede and Nodeborne Souls act only for the neutral player,
which neither card's side is. Plague is not offered: only hero equipment grants it. The Guiding
Beacon, Prayermaster, Divine Barrier, Soul Linker and Leadership auras, hero abilities, are not
offered until heroes are supported.

Document: CLAUDE.md
Section: Rulings, the bullet "The `wallOfFire` global states …"
Change: deletion
Text:
Warlord's Wall of Fire has a second, separately stated effect: the per-unit
  `wallOfFireBoost` mark states that the unit is a non-Fantastic defender of a Wall of Fire city
  and carries that block's +1 melee, +1 physical ranged, +1 thrown and magic weapon.

Document: CLAUDE.md
Section: Input/output contract
Change: deletion
Text:
Warlord's per-unit `wallOfFireBoost` mark is the one exception, until Warlord is ported.

Document: CLAUDE.md
Section: Rulings, new bullet after "A spell that can also be cast overland is modelled as an overland cast, …"
Change: addition
Text:
- In Warlord a request for a spell `spells.ini` marks `Disabled` (Flame Blade, Discipline [271],
  Zeal, Berserk) states its cast by a unit of the side the spell addresses whose `UNITS.INI`
  `SpellAbility` is that spell (user, 2026-11-20). Its admission is that unit's cast:
  `SpellInvalidConditions` with the unit as `@Castercore@Caster`, its mana test (C1b,
  `$00659124..$0065914A`) taken as passing, then the target screen.
