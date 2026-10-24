<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, end of the bullet beginning "A card that states an already-converted unit" (after "...runs on it as a combat cast, after the summon.")
Change: addition
Text:
  In MoM 1.31 and CP 1.60 a roster card of a type that exists only as a combat summon (Fire
  Elemental, Earth Elemental, Air Elemental, Phantom Beast, Phantom Warriors and Demon: the types
  `Battle_Unit_Is_Summoned_Creature` names, `0x9F0B2`) states a unit a summon created during the
  combat, which has no overland existence: a request for a spell that cannot be cast in combat is
  refused on it, and a request for a spell that can be cast in combat runs on it as a combat cast,
  after the combat loads. Its stored level is the 0 `Create_Unit` stores (`0x97C9A`), which
  `Calc_Unit_Level` returns unchanged for its type (`0x9765B`).
