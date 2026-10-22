<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullet after the one beginning "In CoM 1 every Terror cower roll"
Change: addition
Text:
- In CoM 1 the battle records at the click are those one more all-unit rebuild
  (`Calc_Battlefield_Bonuses`, `com1:0x99874`) leaves after the last request's: the combat is
  taken to have recalculated its units once more before the click, as each round's preparation
  pass (`com1:0x6C580`) and each computer player's turn do. So a unit's race that Mystic Surge
  stores late in the rebuild (`com1:0x8F79E`) is the race every read of the rebuild sees,
  Survival Instinct's (`com1:0x8F27F`) among them. A click made in the same turn as the last
  cast, with nothing rebuilding the units in between, is not modelled.
