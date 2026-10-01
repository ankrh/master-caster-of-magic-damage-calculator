<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
Wrapped nonpositive hits remain on the native record; they do not imply that its Cur_Figures is zero.

Document: CLAUDE.md
Section: Input/output contract
Change: deletion
Text:
Life Steal’s source-HP histogram shows the signed sum of each heal’s change in the source’s remaining HP, measured with pending attack damage applied and remaining HP floored at zero. Positive values are HP gained; negative values are HP lost through the engine’s byte wrap. The native record transition is retained for later calls.

Document: CLAUDE.md
Section: Input/output contract
Change: addition
Text:
Life Steal’s source-HP histogram shows the signed sum of each heal’s change in the source’s remaining HP, measured with pending attack damage applied and remaining HP floored at zero. Positive values are HP gained; negative values are HP lost. Each record transition is retained for later calls, subject to the deliberate deviations.
