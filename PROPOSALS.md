<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Rulings, new bullet after "A unit's stored level at the click is `Calc_Unit_Level` ..."
Change: addition
Text:
- The grid the click reads (MoM 1.31 `0x6D3EE`'s) is filled from the records at the click, and
  the `Image_Effect` it reads for each unit is the one the redraw pass (MoM 1.31 `0x774FB`)
  computes from those records, the units' squares included. The game's fill reads whichever
  redraw last ran before it (MoM 1.31: `0x774FB`, or a click's `0x7BE3B` loop at `0x6BA54`,
  which resets nothing); the rounds before the click are not simulated, so no value left stale
  by an earlier state is read.
