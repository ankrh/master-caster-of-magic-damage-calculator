<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: 2. node-unit-checks, family table, `matrix_readers` row
Change: deletion
Text:
| `matrix_readers` | the card states and globals the matrix's own sources (`ui_matrix_properties.js`, `ui_matrix.js`) read from its property rows under a stub DOM, held to the card's (`applyRosterUnit`, `presetToCardState`) |

Document: TESTS.md
Section: 2. node-unit-checks, family table, `matrix_readers` row
Change: addition
Text:
| `matrix_readers` | the card states and globals the matrix's own sources (`ui_matrix_properties.js`, `ui_matrix.js`) read from its property rows under a stub DOM, held to the card's (`applyRosterUnit`, `presetToCardState`); and the roster rows the matrix offers, the picker list without heroes |

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A melee click is made by an attacker with no shots left"
Change: deletion
Text:
- A melee click is made by an attacker with no shots left. When the Ranged attack control is
  unticked, the attacker's ammunition is stated as 0 and, for a unit with the Caster flag, its
  mana as 0, so the engine's own choice of exchange makes the melee attack the control states. A
  ranged click keeps the ammunition and mana the rulings above state.

Document: CLAUDE.md
Section: Rulings, in place of the deleted bullet
Change: addition
Text:
- A melee click is made by an attacker whose shots are spent. When the Ranged attack control is
  unticked and the attacker's ranged attack is one the game spends (MoM 1.31
  `Battle_Unit_Has_Ranged_Attack`: a missile, boulder or magic ranged type), the click is made
  with the record the game's last-shot stores leave (MoM 1.31 `0x9B38C`/`0x9B3EC`): no ranged
  type, ranged strength 0, and no ammunition or mana. The engine's own choice of exchange then
  makes the melee attack the control states. Thrown, breath and gaze attacks are unaffected. A
  ranged click keeps the ammunition and mana the rulings above state.

Document: CLAUDE.md
Section: Deliberate deviations, new bullet at the end
Change: addition
Text:
- **A melee click's spent shots are not shown on the card.** The card shows the attacker as
  preparation leaves it, with the ranged attack it has while it still has shots. The spent-shots
  record a melee click is made with (*Rulings*) is stated for the click only, so the card shows a
  ranged strength the click does not use.
