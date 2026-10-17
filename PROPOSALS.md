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
