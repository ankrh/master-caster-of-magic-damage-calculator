<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
Warlord script
blocks are ported by hand into the same shape, one function per script label, and are not
interpreted.

Document: CLAUDE.md
Section: Architecture (in place of the deleted sentence above)
Change: addition
Text:
Warlord scripts are ported by hand into the same shape, one function per script with its labels
as jump targets, and are not interpreted.

Document: CLAUDE.md
Section: Rulings (the city-build Ruling, after "In CoM2 the Orihalcon mark states ...")
Change: addition
Text:
  In Warlord a card's creation-city controls state the city that built its unit (user,
  2026-11-20, `Reference docs/Warlord control set.md` D1): the unit was built in it when Built in a
  city is marked, and by no city otherwise. The city is of the unit's race, or for a generic unit of
  the race its Creation city race states, and has the unit's required buildings and those its
  controls mark. A marked building that is, or has a prerequisite that is, forbidden to that race is
  refused, and Built in a city is refused on a unit whose required building is so forbidden, and on
  a Fantastic, Werewolves or Combat Summoned card. Its Pillar of Faith and Chaos Rift controls also
  state the outcome of the `RND` draw each makes in `CreateUnit.CAS`.

Document: CLAUDE.md
Section: Purpose and scope (the Warlord paragraph, after "Plague is not offered: only hero equipment grants it.")
Change: addition
Text:
Conjuring Pact is refused on a unit that is Fantastic where its block reads it: there its effect
is Creature Binding, which only moves the unit to the other side (user, 2026-11-20).

Document: CLAUDE.md
Section: Rulings (the cast-order Ruling, after "This holds in every version.")
Change: addition
Text:
  A curse makes a resistance roll where its compiled cast or its script rolls one: Warlord's
  Hierophany, whose `COSpell.CAS` block rolls against the unit's resistance, is of the third group.
