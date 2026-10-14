<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TOOLTIPS.md
Section: new section "No-effect marks", after "Calculated-value hover chains"
Change: addition
Text:
## No-effect marks

A "no effect" mark's tooltip is a headline and one plain explanation, from one of two templates:

- A spell the game refuses or that cannot take hold: `No effect: <reason>.`, then `The game does
  not let this spell be cast on this unit.` The reason says why. The game's own refusal messages
  are not quoted.
- Any other marked control: `No effect on this attack: its results are the same without
  <control>.` (`with <control> at <off value>` for a control that is not a checkbox), then `Every
  number this attack shows comes out exactly the same. Against another unit or with other
  settings, <control> may have an effect.`

Neither names an engine routine, address or record field.
