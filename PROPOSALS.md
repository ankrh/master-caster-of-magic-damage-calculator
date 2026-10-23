<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "A unit's stored level at the click"
Change: addition
Text:
  In CoM 1 a Combat Summoned unit's stored level is the 0 `Create_Unit` stores
  (`com1:0x97CF5`): no `Calc_Unit_Level` store reaches it before the click, so Crusade and the
  Warlord retort raise it only through `BU_Apply_Level_Bonus`'s Heroism floor (`com1:0x8F8EE`).
