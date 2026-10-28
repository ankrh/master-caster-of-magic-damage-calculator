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
  The Caster engine's write sites resolve the same way, against the reconstructions under
  `Reference docs/Caster binary/`.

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
  Werewolf the one `WereWolfEffect` makes of a High Men Spearmen unit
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
  A marked Lesser Demon states the summon whether or not Combat Summoned is marked. On a custom
  card, and on a roster card whose unit no combat summon creates, the Combat Summoned control has
  no effect. On a card whose unit the summon creates, the Level control has no effect (user,
  2026-10-28).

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
  In CoM2 a `CETProcess` phase before the click that would deal damage or heal is taken as not
  firing (user, 2026-10-28).
