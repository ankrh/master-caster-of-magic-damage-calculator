<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullets after "A spell that can also be cast overland is modelled as an overland cast, …"
Change: addition
Text:
- Marked effects are admitted in stages. A conversion is an effect that can change whether
  another request is admitted (MoM 1.31: Chaos Channels, Black Channels, Lycanthropy and Zombie
  Mastery); each version declares its conversions and their order. The overland requests run once
  on the unit as the card states it, and after each conversion the ones not yet admitted run once
  more. The combat then loads and its requests run, curses last, after every conversion. A request
  takes effect from the first stage that admits it; a request no stage admits is refused, with its
  last refusal.
- A roster unit the game also makes by converting a unit in place (MoM 1.31: Zombies by Zombie
  Mastery, Werewolves by Lycanthropy) is stated after that conversion, run on an unknown original
  unit. Its overland requests' first stage takes each target-screen test of the original unit's
  type as passing where some unit the conversion admits would pass it; the conversion's own stores
  then apply.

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
Requests run in the stages the Rulings state. Within a stage they run in three groups,
immunities, then buffs, then debuffs, so that a marked immunity is in place when a debuff's own
admission runs. The calculator has no cast history, so the order within each group is an assumed
cast order. It is declared once in the request list and treated as a ruling rather than a
derivation.
