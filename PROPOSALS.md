<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullets after "A spell that can also be cast overland is modelled as an overland cast, …"
Change: addition
Text:
- Marked effects are admitted in stages. A conversion is an effect that can change whether
  another request is admitted (MoM 1.31: Chaos Channels, Black Channels, Lycanthropy, Zombie
  Mastery and the game's other undead conversions); each version declares its conversions and
  their order. The overland requests run once on the unit before any conversion, and after each
  conversion the ones not in effect, never admitted or cleared by the conversion, run once more.
  The combat then loads and its requests run, curses last, after every conversion. A request's
  effect is the one its last admitting stage left; a request not in effect after the last stage
  is refused, with its last refusal.
- A card that states an already-converted unit had that conversion run as such a stage. A unit
  marked Undead gets its Undead marker as a conversion after its first stage. A roster unit the
  game also makes by converting a unit in place (MoM 1.31: Zombies by Zombie Mastery, Werewolves
  by Lycanthropy) was converted from a High Men Spearmen unit, which every such conversion admits
  and whose type no target-screen test refuses; the conversion's own stores then apply.

Document: CLAUDE.md
Section: Architecture, the paragraph beginning "A write's provenance is the stack of routines"
Change: deletion
Text:
Requests run in three groups: immunities, then buffs, then debuffs. That way a marked immunity or an
identity-changing buff is in place when a debuff's own admission runs. The calculator has no
cast history, so the order within each group is an assumed cast order. It is declared once in
the request list and treated as a ruling rather than a derivation.

Document: CLAUDE.md
Section: Architecture, the same paragraph, in place of the deleted sentences
Change: addition
Text:
Requests run in the stages the Rulings state. The calculator has no cast history, so the order of
the requests within a stage is an assumed cast order. It is declared once in the request list and
treated as a ruling rather than a derivation.
