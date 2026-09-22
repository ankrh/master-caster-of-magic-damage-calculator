# Sequence 2026-09-22b — T02, T03 (stopped by the user; T04–T06 not started)

Requested T02–T06; the user asked to stop after T03. Both rows finished under Method C, one
background implementation agent each, and both rows are deleted from `TASKS.md`. T04, T05 and T06
remain open. Brief: [SEQ-2026-09-22b-brief.md](../SEQ-2026-09-22b-brief.md).

| Row | Commit | Report | Diagram |
|---|---|---|---|
| T02 Warlord racial building / Pillar of Faith grants | `08a38c8` | [REPORT.T02.md](../T02/REPORT.T02.md) | [T02-creation-grants-flow.svg](../T02/T02-creation-grants-flow.svg) |
| T03 Warlord terrain and resource modifiers | `3338a40` | [REPORT.T03.md](../T03/REPORT.T03.md) | [T03-terrain-resource-flow.svg](../T03/T03-terrain-resource-flow.svg) |

## Final validation (coordinator, after `3338a40`)

`npm test`: 0 missing quotations; presets 1,350 / 5,368 moment / 27,000 category comparisons, all
passed; node unit checks 49,303 assertions, all passed. Paused UI suites 5-12 not run, so the
Favored Terrain tooltip change is unvalidated on the page. No `PROPOSALS.md` entries were added.

## To close the sequence

1. T02: accept the qualified domain — nine keys native, seven named refusals stay flat? Recommendation: yes.
2. T02: accept that cast-mode Altar/Workshop/Fungus/Basilica steps also write the native attack-flag record (`Scripts.TXT:641-642`)? Recommendation: yes.
3. T02: file filings 1 (off-race reachability, decision), 2 (generic units and training-city race, decision) and 3 (type-id arms on custom cards, faithfulness)? Recommendation: yes.
4. T02: file filing 4 (unique building plus Lava GOTO, faithfulness)? Recommendation: yes, low priority.
5. T02/T03: fold Fantastic-unit city-build reachability (T02 filing 5, T03 question 5, including T01's Lava Smelter inconsistency) into G06? Recommendation: yes.
6. T02: fold filings 6 and 7 into F338 and T05? Recommendation: yes.
7. T03: accept the qualified domain — eight controls native, three Natural Selection refusals stay flat? Recommendation: yes.
8. T03: accept the Favored Terrain tooltip correction (Forester/Mountaineer/Waterwalking)? Recommendation: yes.
9. T03: file a faithfulness task to carry Forester, Mountaineer and Waterwalking from `UNITS.INI` into roster data? Recommendation: yes.
10. T03: file a binary reconstruction task for the city resource range bounding the count controls? Recommendation: yes, low priority.
