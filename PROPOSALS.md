<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: UI test scope and validation
Change: deletion
Text:
Entries 5–12 are active for MoM 1.31. Other versions remain paused until the user resumes
them. Runs must select 1.31 cases and shared page behavior exercised with 1.31; tests that

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
Entries 5–12 are active for MoM 1.31 and CP 1.60. Other versions remain paused until the user
resumes them. Runs must select active versions' cases and shared page behavior exercised with
them; tests that

Document: TESTS.md
Section: UI test scope and validation
Change: deletion
Text:
Set `UI_TEST_VERSION=mom_1.31` before running entries 5–12. In PowerShell:

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
Set `UI_TEST_VERSION` before running entries 5–12, to `mom_1.31` or to a comma-separated list
of active versions that includes it (`mom_1.31,mom_cp_1.60.00`). In PowerShell:

Document: TESTS.md
Section: UI test scope and validation
Change: deletion
Text:
- Executable code, calculation data, or test changes run `npm test`. Changes affecting the
  MoM 1.31 page, including its calculated output, also run the relevant active UI suites.

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
- Executable code, calculation data, or test changes run `npm test`. Changes affecting an
  active version's page, including its calculated output, also run the relevant active UI
  suites with that version selected.

Document: TOOLTIPS.md
Section: Tooltip style guide (the paragraph "MoM 1.31 has authored descriptions.")
Change: deletion
Text:
MoM 1.31 has authored descriptions. Other versions show that combat calculation is not yet
implemented.

Document: TOOLTIPS.md
Section: Tooltip style guide (the paragraph "MoM 1.31 has authored descriptions.")
Change: addition
Text:
MoM 1.31 and MoM CP 1.60 have authored descriptions. Other versions show that combat
calculation is not yet implemented.

Document: TOOLTIPS.md
Section: Control tooltips, Layout (item 4)
Change: deletion
Text:
4. Bugs, each line starting `MoM 1.31 bug:`, with as many lines as the bugs need. A bug the
   calculator does not reproduce, because a Ruling decides the value instead, reads
   `MoM 1.31 bug, not modeled: …`.

Document: TOOLTIPS.md
Section: Control tooltips, Layout (item 4)
Change: addition
Text:
4. Bugs, each line starting with the version's name and `bug:` (`MoM 1.31 bug:`,
   `MoM CP 1.60 bug:`), with as many lines as the bugs need. A bug the calculator does not
   reproduce, because a Ruling decides the value instead, reads `MoM 1.31 bug, not modeled: …`.

Document: TOOLTIPS.md
Section: Control tooltips, Vocabulary (first bullet)
Change: deletion
Text:
  Sorcery units, and non-Chaos units). The units with magical weapons are "Fantastic and Generic
  units (Trireme, Galley, Warship and Catapult)".

Document: TOOLTIPS.md
Section: Control tooltips, Vocabulary (first bullet)
Change: addition
Text:
  Sorcery units, and non-Chaos units). The units with magical weapons are, in MoM 1.31,
  "Fantastic and Generic units (Trireme, Galley, Warship and Catapult)", and in MoM CP 1.60
  "Fantastic units".
