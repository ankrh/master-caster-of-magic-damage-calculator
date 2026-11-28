<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, after the bullet beginning "- In Warlord no Plague random event is active"
Change: addition
Text:
- In Warlord the combat city's Dishearten Prophecy is held by a wizard who owns neither card's
  side, player 2 (user, 2026-11-28), so its block's test of its holder
  (`UnitCalcPre.CAS~"IF (CITYENCHANT(C,CEDisheartenProphesy)>0) THEN {"`) passes whichever card is
  player 0.
