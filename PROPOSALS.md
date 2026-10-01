<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- The combat reaches the click. An engine test before the first action that would end the combat
  or make a side retreat (MoM 1.31: `0x7B750`'s call of `0x9F7B8` at `0x7B81D`, which before the
  first input poll is reached only at `0x6B3EE`, when card A's side is the strategic attacker and
  no city is on the combat square) is taken as not firing.

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
- A matchup that combat entry cannot construct, including one that loses the last unit on a
  side, returns zero damage to both sides and names the engine test that prevented the click.
  Once both sides have a participant, an engine test before the first action that would make a
  side retreat (MoM 1.31: `0x7B750`'s call of `0x9F7B8` at `0x7B81D`, which before the first input
  poll is reached only at `0x6B3EE`, when card A's side is the strategic attacker and no city is
  on the combat square) is taken as not firing.

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- The combat square's terrain selects no special rule: an engine test of the square's terrain
  class (MoM 1.31 `0xED6A5`, and `0x9E8C0`'s tests of the square's grid word) takes the answer
  that selects none. The square holds a city exactly when a
  control states one: a card standing inside the city, city walls other than None, or a city
  enchantment. A city combat is the one the strategic attacker's overland move into the city
  starts (MoM 1.31: `g_9284` 1, `g_9286` the city's index).

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
- If either card's unit has Sailing, the combat square is water. No city, city enchantment or
  city condition applies to that matchup. Otherwise the combat square's terrain selects no
  special rule: an engine test of the square's terrain class (MoM 1.31 `0xED6A5`, and
  `0x9E8C0`'s tests of the square's grid word) takes the answer that selects none. The square
  then holds a city exactly when a control states one: a card standing inside the city,
  city walls other than None, or a city enchantment. A city combat is the one the strategic
  attacker's overland move into the city starts (MoM 1.31: `g_9284` 1, `g_9286` the city's index).

Document: CLAUDE.md
Section: Sources and authority
Change: deletion
Text:
| The engine port | `Reference docs/Engine port design.md` |
