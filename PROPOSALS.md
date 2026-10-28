<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: 3. citations
Change: deletion
Text:
  (`AT(<131>, <160>[, <com1>])`, `native/recorder.c`), and only for the builds whose

Document: TESTS.md
Section: 3. citations
Change: addition
Text:
  (`AT(<131>, <160>[, <com1>])`, `native/engine.c`), and only for the builds whose

Document: TESTS.md
Section: 3. citations
Change: addition
Text:
  A Caster site (`<routine>@com2:<address>`, in the files `native/caster/engine.c` includes)
  resolves when a document under `Reference docs/Caster binary/` names an extent holding the
  address on a line where every `_`-separated part of the routine's name stands as a word, and
  annotates that address; its causes are the Caster header's.

Document: CLAUDE.md
Section: Rulings (the bullet beginning "A unit of a Fantastic type row is stated as the game creates it")
Change: deletion
Text:
  Werewolf the one `WereWolfEffect` makes of the unit it converts
  (`Reference docs/Caster binary/F854.1.evidence.md`, `F854.4.evidence.md`).

Document: CLAUDE.md
Section: Rulings (the bullet beginning "A unit of a Fantastic type row is stated as the game creates it")
Change: addition
Text:
  Werewolf the one `SpellEffect`'s Lycanthropy arm makes, through `WereWolfEffect`, of a High Men
  Spearmen unit, which Lycanthropy's admission admits
  (`Reference docs/Caster binary/F854.1.evidence.md`, `F854.4.evidence.md`).

Document: TESTS.md
Section: 2. node-unit-checks (the family table's `resolution_steps` row)
Change: deletion
Text:
| `resolution_steps` | the MoM 1.31 attack calls the native card's click decode reads, the refusals the native card publishes, and the native plan's deadline and sampling |

Document: TESTS.md
Section: 2. node-unit-checks (the family table's `resolution_steps` row)
Change: addition
Text:
| `resolution_steps` | the MoM 1.31 attack calls the native card's click decode reads, the refusals the native card publishes, the native plan's deadline and sampling, and the CoM2 click's deadline and sampling |

Document: CLAUDE.md
Section: Rulings (the bullet beginning "In CoM 1, a card marked Raise Dead or Animate Dead states"; after its CoM2 sentence, which ends "`F856.1.evidence.md`).")
Change: addition
Text:
  The return's unit list (`GetReviveTargets`) waives Animate Dead's Magic Immunity test for a unit
  whose owner is player 0 (`$005BF382`), so a Magic Immune unit on card A's side can be returned
  and one on card B's side cannot (`Reference docs/Caster binary/F868.evidence.md`).

Document: TESTS.md
Section: UI test scope and validation
Change: deletion
Text:
Entries 5–12 are active for MoM 1.31, CP 1.60 and CoM 1. Other versions remain paused until the

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
Entries 5–12 are active for MoM 1.31, CP 1.60, CoM 1 and CoM2. Other versions remain paused until the

Document: CLAUDE.md
Section: Rulings (the bullet beginning "The rounds before the click are not simulated")
Change: deletion
Text:
  done in them is stated by the controls, and the requests run before the `CombatEndTurn` that
  starts card A's side's half-turn (user, 2026-10-27), whose reset of that side's units runs
  (user, 2026-10-26) (`Reference docs/Caster binary/F857.1.evidence.md`).

Document: CLAUDE.md
Section: Rulings (the bullet beginning "The rounds before the click are not simulated")
Change: addition
Text:
  done in them is stated by the controls. The overland requests, and the combat requests whose
  caster is card B's side, run before the `CombatEndTurn` that starts card A's side's half-turn
  (user, 2026-10-27), whose reset of that side's units runs (user, 2026-10-26)
  (`Reference docs/Caster binary/F857.1.evidence.md`). The combat requests whose caster is card
  A's side are cast in that half-turn, after its `CombatEndTurn` and before the click (user,
  2026-10-28).

Document: CLAUDE.md
Section: Rulings (the bullet beginning "A card that states an already-converted unit"), after the sentence ending "the spell's `SummonedUnit`."
Change: addition
Text:
  A marked Lesser Demon states the summon whether or not Combat Summoned is marked (user,
  2026-10-28). On a custom card, and on a roster card whose unit no combat summon creates, the
  Combat Summoned control has no effect, since the summon that made such a unit, and so its
  realm, is not known (user, 2026-10-28). On a card whose unit the summon creates, the Level
  control has no effect: `CombatSummonUnit` creates the unit with no experience, so its stored
  level before Heroism, Crusade and the Warlord retort is Normal (user, 2026-10-28).

Document: CLAUDE.md
Section: Rulings (the bullet beginning "A card that states an already-converted unit"), after its sentence ending "is taken as cast after it."
Change: addition
Text:
  In CoM2 a Werewolves card's conversion, `WereWolfEffect`, is the conversion of the overland
  stages it is stated by, and the card's stated experience is the Werewolf's, stated after that
  stage (user, 2026-10-28).

Document: CLAUDE.md
Section: Rulings (the bullet beginning "The rounds before the click are not simulated"), at its end
Change: addition
Text:
  In CoM2 a `CETProcess` phase before the click that would deal damage or heal (the fortress's
  lightning, Call Lightning, Sky Fires, the healing aura, a vortex, Gate of Hades) is taken as not
  firing: spells are out of scope, and Damage Taken states the damage the unit has at the click
  (user, 2026-10-28).
