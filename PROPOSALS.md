<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullet after "A click the game would not let the player make is still modelled"
Change: addition
Text:
- The Ranged attack control states which kind of attack the player means to make: ranged when
  ticked, melee when not. Where the engine's own choice of exchange would make the click the
  other kind (MoM 1.31 `Battle_Unit_Attack`, `0x9AE5C`..`0x9AEE1`: a ranged click it resolves as
  melee, or a melee click it resolves as a ranged attack), the click is refused: both sides deal
  zero damage, and the reason names the engine test that would have changed the attack.
