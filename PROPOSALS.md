<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->



Document: CLAUDE.md
Section: Deliberate deviations
Change: addition
Text:
- **Warlord's single Wall of Fire city enchantment is offered as two controls.** `City.Enchantments[CEWallOfFire]` is one fact: it both damages units crossing the wall and, through `UnitCalcPre.CAS`'s `!NOWALLOFFIRE!` block, gives the city's defending non-Fantastic units +1 melee, +1 physical ranged, +1 thrown and a magic weapon. The calculator splits it into the `wallOfFire` global and the per-unit `wallOfFireBoost` mark, because the block's own `C<1` and `W=A` guards are a city-membership and a defender predicate the calculator has no other input for. The split lets a card state combinations the engine cannot hold, including the boost without the global.
