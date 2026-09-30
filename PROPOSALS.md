<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings (the bullet beginning "The combat square's terrain selects no special rule")
Change: deletion
Text:
, and no unit on it is set aside by the loader's unit-type test (the word at
  far `[0x912C]+0x62C`, whose value is not established)

(From F430, `Reference docs/DOS reconstructed/F430.retreat-test.evidence.md`: the word is Floating Island's unit type, 190, which no card can be; the sentence then ends "takes the answer that selects none.")

Document: CLAUDE.md
Section: Rulings (the bullet beginning "The combat reaches the click.")
Change: deletion
Text:
(the MoM 1.31 end-of-combat test's `0x9F7B8` arm)
Change: addition (in its place)
Text:
(MoM 1.31: `0x7B750`'s call of `0x9F7B8` at `0x7B81D`, which before the first input poll is reached only at `0x6B3EE`, when card A's side is the strategic attacker and no city is on the combat square)

(From F430; optional precision. The Ruling itself stays: before the click the arm can fire when card B's unit is a hero or flagged.)

Document: TESTS.md
Section: 2. node-unit-checks (family table and the paragraph under it)
Change: deletion
Text:
| `damage_spell_f35_f37` | the Area iteration's HP cap; Magic Immunity before Black Sleep |
| `exorcise_f43` | CoM's common `0x0800` maps to the literal Exorcise consumer |
| `phase_order_f29` | modern opening-phase order, casualties recomputed between phases |

Two hosted suites have no file of their own — `modern-gaze-riders-f25` (gaze types excluded
from the touch-rider dispatcher) and `defense-cap-bless-f32-f34` (the to-block split after die 15
at an ordinary block probability, and Bless's realm gate). Each is a function inside the family its
subject belongs to, registered in `MIGRATED_SUITES` so its `--only` anchor stays runnable.

(From F501, `c548760`: those three files and both hosted suites were deleted with the pre-port code they exercised.)

Document: TESTS.md
Section: 2. node-unit-checks (family table)
Change: deletion
Text:
| `resolution_steps` | attack-specific sequences and the Weapon Immunity attack-to-weapon map |
Change: addition (in its place)
Text:
| `resolution_steps` | the MoM 1.31 attack calls the engine port publishes, and the refusal combat resolution reads off them |

(From F501: `resolution_steps` was pruned to its 1.31 port assertions.)
