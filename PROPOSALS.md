<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, the bullet beginning "A melee click is made by an attacker whose shots are spent"
Change: deletion
Text:
- A melee click is made by an attacker whose shots are spent. When the Ranged attack control is
  unticked and the attacker's ranged attack is one the game spends (MoM 1.31
  `Battle_Unit_Has_Ranged_Attack`: a missile, boulder or magic ranged type), the click is made
  with the record the game's last-shot stores leave (MoM 1.31 `0x9B38C`/`0x9B3EC`): no ranged
  type, ranged strength 0, and no ammunition or mana. The engine's own choice of exchange then
  makes the melee attack the control states. Thrown, breath and gaze attacks are unaffected. A
  ranged click keeps the ammunition and mana the rulings above state.

Document: CLAUDE.md
Section: Rulings, in place of the deleted bullet
Change: addition
Text:
- A melee click is made by an attacker whose shots are spent where the engine would otherwise
  shoot. When the Ranged attack control is unticked, the attacker's ranged attack is one the game
  spends (MoM 1.31 `Battle_Unit_Has_Ranged_Attack`: a missile, boulder or magic ranged type), and
  the engine's own choice of exchange would make the click a ranged attack, the click is made
  with the record the game's last-shot stores leave (MoM 1.31 `0x9B38C`/`0x9B3EC`): no ranged
  type, ranged strength 0, and no ammunition or mana; the engine's choice then makes the melee
  attack the control states. Where the engine would melee anyway, the click is made with the
  attacker as prepared. Thrown, breath and gaze attacks are unaffected. A ranged click keeps the
  ammunition and mana the rulings above state.
