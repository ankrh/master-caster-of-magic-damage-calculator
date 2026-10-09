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
Section: Rulings, new bullet after "The Ranged attack control states which kind of attack the player means to make"
Change: addition
Text:
- A melee click is made by an attacker with no shots left. When the Ranged attack control is
  unticked, the attacker's ammunition is stated as 0 and, for a unit with the Caster flag, its
  mana as 0, so the engine's own choice of exchange makes the melee attack the control states. A
  ranged click keeps the ammunition and mana the rulings above state.
