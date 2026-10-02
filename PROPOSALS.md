<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: Entries 5-12 are paused
Change: deletion
Text:
## Entries 5-12 are paused

**No change runs `npm run test:ui` or `npm run test:all`, whatever it touches, until the user
says otherwise.** The calculation steps are under long-running change and the core numbers are
what that work is judged by; page behaviour is not being defended in the meantime, and the cost
of that is accepted rather than overlooked.

Paused, not retired: a retired suite loses its entry, and these keep theirs. Each still states
what only it can fail, which is the list of what goes unchecked while the pause holds and what
resuming restores. The commands stay runnable, so lifting the pause is deleting this section.
**An agent does not lift it, does not run a paused entry to "check", and does not propose
narrowing the pause. The user lifts it.**

A change whose only possible check is a paused entry is reported as unvalidated, not as passing.

Select validation from what changed:

- Executable code, calculation data, or test changes run `npm test`. The `data-scope` a source
  carries selects nothing while the pause holds: page code and core code alike run `npm test`
  and nothing else.

Document: TESTS.md
Section: new section after the introductory paragraph
Change: addition
Text:
## UI test scope and validation

Entries 5–12 are active for MoM 1.31. Other versions remain paused until the user resumes
them. Runs must select 1.31 cases and shared page behavior exercised with 1.31; tests that
iterate over versions or fixtures must scope those inputs too. A filtered run must report
its coverage and skips. Unscoped `npm run test:ui` and `npm run test:all` remain paused while
they include other versions.

Select validation from what changed:

- Executable code, calculation data, or test changes run `npm test`. Changes affecting the
  MoM 1.31 page, including its calculated output, also run the relevant active UI suites.
  Run all eight active UI suites when establishing the baseline or when the impact spans
  the page. A check left paused is reported as unvalidated, not as passing.

Document: TESTS.md
Section: before entry 5
Change: deletion
Text:
<!-- Entries 5-12 are paused. See *Entries 5-12 are paused* above. -->

Document: TESTS.md
Section: UI test scope and validation
Change: addition
Text:
Set `UI_TEST_VERSION=mom_1.31` before running entries 5–12. In PowerShell:

```powershell
$env:UI_TEST_VERSION = 'mom_1.31'
npm run test:ui
```

The selector scopes generated cases, fixture walks and internal version loops. Missing or invalid
scope halts. `UI_TEST_VERSION=all` is reserved for when all versions are authorized.

Document: CLAUDE.md
Section: Architecture, after the paragraph beginning "Results are exact distributions"
Change: addition
Text:
For matrix means, the solver may compute the required expectations directly from the same
exact native transition kernels rather than materializing full joint and marginal distributions.
State aggregation and variable elimination must preserve every distinction that can affect a
later transition or requested output, including correlations, phase order and native arithmetic.
No probability pruning or sampling approximation is permitted.
