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

Document: CLAUDE.md
Section: Deliberate deviations
Change: deletion
Text:
- **MoM 1.31 per-figure HP does not wrap.** The calculator retains the calculated `hits` and accumulated `Extra_Hits` fields as integers, without eight-bit wrapping or signed-byte reinterpretation. Life Steal follows the native healing, figure restoration and surplus-healing calculation, but these two fields retain their integer results through subsequent recalculations and attacks. Other record fields retain their native widths. This intentionally avoids negative HP and damage-loop cycles caused by these fields overflowing in the game.

Document: CLAUDE.md
Section: Deliberate deviations
Change: addition
Text:
- **MoM 1.31 HP fields do not wrap.** The calculator retains `hits`, `Extra_Hits` and `front_figure_damage` as integers, without eight-bit wrapping or signed-byte reinterpretation. Life Steal follows the native healing, figure restoration and surplus-healing calculation, but these three fields retain their integer results through subsequent recalculations and attacks. Other record fields retain their native widths. This intentionally avoids negative HP, healing-induced damage and damage-loop cycles caused by these fields overflowing in the game.
