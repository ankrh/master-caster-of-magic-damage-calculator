<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Deliberate deviations
Change: deletion
Text:
- **MoM 1.31's hero magical-ranged repeat is modelled as the common case.** 1.31's gate recognises only the Caster unit flags, so a hero falls through to the ammunition branch and gets no repeat; CP 1.60 added the missing hero test.

(F476. The 1.31 port now runs the repeat gate as written, with slot 3 decided by the Ruling on the stale read, so a hero's outcome is the engine's own and no code models a "common case". No other version reads this deviation: CP 1.60 has the hero test, and the modern versions have no such gate.)

Document: CLAUDE.md
Section: Deliberate deviations
Change: deletion
Text:
- **Some checks for whether a unit has ammo are replaced with a check for whether the unit has an ammo based ranged type.**

(F476. No calculator code applies it any more: the 1.31 port reads the records' `ammo` and `mana`, and the Ruling "A custom card's unit that has a ranged attack and no Caster flag is stated with 4 ammunition … The engine's ammunition tests then run as written" covers every version, so this deviation contradicts it. The unported versions' resolver repeats every Hasted volley without reading ammunition; their ports will run their own tests under the Ruling.)

Document: CLAUDE.md
Section: Purpose and scope
Change: deletion
Text:
Out of scope: movement, ammo (the binaries' ammo tests are treated as tests for an ammo-based ranged
type), multi-round combat, positioning, army resolution, overland play, and regeneration. Hero
equipment comes after everything else works.

Document: CLAUDE.md
Section: Purpose and scope
Change: addition
Text:
Out of scope: movement, ammunition spent across clicks (what a card carries at the click is stated
by the Rulings), multi-round combat, positioning, army resolution, overland play, and regeneration.
Hero equipment comes after everything else works.

(F476. Replaces the paragraph deleted above; only the ammunition clause changes.)

Document: AGENT_WORKFLOW.md
Section: Game evidence for a MoM 1.31 fixture
Change: addition
Text:
The instrument caches each game result outside the repository, in the directory its header
names, and writes each entry as soon as that fixture's oracle run returns. A sweep with `--all`
is resumable: an interrupted run loses at most the fixture in flight, and rerunning the same
command emulates only what the cache lacks. It is an instrument, not a suite: launch a sweep in
the background, keep its task ID, wait for its completion notification, and never start a second
sweep while one is in flight.

(F496. Appended after the section's list and its closing sentence.)
