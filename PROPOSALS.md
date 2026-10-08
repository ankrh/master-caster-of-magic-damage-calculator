<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Input/output contract, the paragraph beginning "Hovering a final modified value"
Change: deletion
Text:
Hovering a final modified value shows the complete chain that produced it: the editable base, then
every applied transform with its source and running value before and after the write, and finally
the displayed result. The chain follows the applicable binary/CAS execution order, not UI grouping
or effect name. It is emitted from the same ordered transform path that computes the value, never
reconstructed independently after calculation.

Document: CLAUDE.md
Section: Input/output contract, in place of the deleted paragraph
Change: addition
Text:
Hovering a final modified value shows how it was produced: the editable base, then each change
named by its cause (the spell, ability, level, battlefield effect or rule the engine applied) with
the running value after it, and finally the displayed result. A routine that resets a value and
rebuilds it to the same result is not a change. The complete write log stays available on the same
output: every write with its site and its value before and after. Both follow the applicable
binary/CAS execution order, not UI grouping, and each cause is stated by the write site that makes
the write. Both are emitted from the same ordered transform path that computes the value, never
reconstructed independently after calculation.

Document: CLAUDE.md
Section: Input/output contract, new paragraph after the one beginning "The page keeps its full state"
Change: addition
Text:
The colour scheme is the viewer's preference, not calculator state. The viewer chooses it from the
schemes the page offers; it is stored apart from the calculator state, a share link does not carry
it, and Reset keeps it. A stored scheme the build no longer offers is discarded.
