<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Input/output contract, the paragraph beginning "Hovering a final modified value"
Change: deletion
Text:
The complete write log stays available on the same output: every write with its site and
its value before and after. Both follow the applicable binary/CAS execution order, not UI grouping,
and each cause is stated by the write site that makes the write. Both are emitted from the same
ordered transform path that computes the value, never reconstructed independently after calculation.

Document: CLAUDE.md
Section: in place of the text deleted above
Change: addition
Text:
It follows the applicable binary/CAS execution order, not UI grouping, and each cause is stated by
the write site that makes the write. It is emitted from the same ordered transform path that
computes the value, never reconstructed independently after calculation. The write log behind it
is recorded but not shown (user, 2026-10-25).

Document: TOOLTIPS.md
Section: the paragraph beginning "A button in the tooltip (`Show write log`)", through "under the routine that computes it. A value the translation states is `Stated by <source>: from → to`."
Change: deletion
Text:
A button in the tooltip (`Show write log`), a click on the output, or Enter or Space while it has
focus switches to the write log; the tooltip reopens on its changes by cause. The write log opens
on an `Editable base:` line (`Base:` for a chance) and, like the changes by cause, ends on the result. Its writes stand under a heading
naming the routines that made them, from the outermost call the chain's writes do not all share,
as `Routine › Routine:`; a routine the chain calls more than once carries `(call N)`. Each write
is one indented line, `  <address> <cause>: from → to`, the address being the reconstruction's
annotation its site names. A cause not yet identified names its engine flag here and only here.
A term of a computed total is a line of the same form under the
routine that computes it. A value the translation states is `Stated by <source>: from → to`.

Document: TOOLTIPS.md
Section: the paragraph beginning "A rider chain has the same two views"
Change: deletion
Text:
A rider chain has the same two views, opening on `Stored value` rather than `Editable base` and

Document: TOOLTIPS.md
Section: in place of the line deleted above
Change: addition
Text:
A rider chain has the same form, opening on `Stored value` rather than `Editable base` and

Document: TESTS.md
Section: 9. modifier-traces, "Only it can fail"
Change: deletion
Text:
  tooltip shows its changes by cause, from the editable base to the displayed result, and
  switches by pointer and keyboard to its write log; a click the port does not execute shows
  neither; and the per-rider effective-resistance and effective-defense chains, each header

Document: TESTS.md
Section: in place of the text deleted above
Change: addition
Text:
  tooltip shows its changes by cause, from the editable base to the displayed result; a click
  the port does not execute shows none; and the per-rider effective-resistance and
  effective-defense chains, each header
