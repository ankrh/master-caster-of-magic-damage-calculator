<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- In Warlord a script's read of the other card's wizard in a preparation (its retorts, research and
  home race: `EnterCombat.CAS`'s sneak attack, which reads the strategic attacker's Tactician, and
  Lord Liberator, which reads its research 331 and home race) is a fixed setting decided before
  either preparation from that card's controls (user, 2026-11-22).

Document: CLAUDE.md
Section: Rulings, in place of the deleted Ruling above
Change: addition
Text:
- In Warlord a script's read of the other card's wizard in a preparation (its retorts, research and
  home race: `EnterCombat.CAS`'s sneak attack, which reads the strategic attacker's Tactician, and
  Lord Liberator, which reads its home race) is a fixed setting decided before either preparation
  from that card's controls (user, 2026-11-22). Lord Liberator's other inputs are the globals'
  (user, 2026-11-24): whether the strategic attacker has researched it
  (`SPELLSTATE(A,SLordLiberator)`), and whether it owns a city other than the combat city of the
  combat city's race, which `UnitCalcPre.CAS!NOTGOSPEL!`'s loop over the game's cities (`MAXCITY`,
  `CITYOWNER`, `CITYRACE`) counts; no other city of the strategic attacker's is of that race.
