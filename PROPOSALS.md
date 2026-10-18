<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings (new bullet after "Unit curses are assumed to have succeeded their resistance roll and landed …")
Change: addition
Text:
- A marked effect states that its cast landed: a roll that would have cancelled the cast
  (Counter Magic, Suppress Magic, Tranquility) is taken as failed. The effect's own admission
  still applies, and the spell wards' counter is a deviation below.

Document: CLAUDE.md
Section: Deliberate deviations (the bullet "A spell ward's counter of combat spells is not modelled.")
Change: deletion
Text:
- **A spell ward's counter of combat spells is not modelled.** CoM 1's Realm Ward and CoM2's and
  Warlord's Spell Ward apply only their stat penalties to units of the warded realm. No cast is

Document: CLAUDE.md
Section: Deliberate deviations (the bullet "A spell ward's counter of combat spells is not modelled.")
Change: addition
Text:
- **A spell ward's counter of combat spells is not modelled.** CoM 1's Realm Ward and CoM2's and
  Warlord's Spell Ward apply only their stat penalties to units of the warded realm; MoM 1.31's
  and CP 1.60's Spell Ward has no stat effect and is not offered. No cast is

Document: CLAUDE.md
Section: Rulings (the bullet "The attacker has movement left at the click.")
Change: deletion
Text:
  `0x6D299`) passes unless a ported store leaves none, such as the preparation pass's store for a
  unit in Black Sleep (`0x6C9CF`) or `Battle_Unit_Moves2`'s return while `Web_HP` is positive.

Document: CLAUDE.md
Section: Rulings (the bullet "The attacker has movement left at the click.")
Change: addition
Text:
  `0x6D299`) passes unless a ported store leaves none, such as the preparation pass's store for a
  unit in Black Sleep (`0x6C9CF`) or `Battle_Unit_Moves2`'s return while `Web_HP` is positive.
  Entangle's loss of movement (MoM 1.31 and CP 1.60) is movement, and is not offered.

Document: CLAUDE.md
Section: Purpose and scope (after "Out of scope: movement, ammunition spent across clicks …")
Change: addition
Text:
A condition whose only effect on an attack is that a unit cannot act, or cannot use one of its
attacks, is not offered (MoM 1.31 and CP 1.60: Terror, Confusion, Warp Wood, Mana Leak): the
user states the attack made, with the Ranged attack control, instead (user, 2026-10-18). Black
Sleep is offered because it also changes the damage the unit takes.
