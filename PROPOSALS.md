<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: C:/Users/ander/.claude/CLAUDE.md
Section: Document tiers and write authority
Change: deletion
Text:
- **TASKS** (`TASKS.md`) — deferred work. Never add an item without my explicit approval in the conversation first, and approval for one item is not approval for the next. Delete items freely at any time, including ones you did not add.

Document: C:/Users/ander/.claude/CLAUDE.md
Section: Document tiers and write authority
Change: addition
Text:
- **TASKS** (`TASKS.md`) — deferred work. Add items only with my explicit approval in conversation or under an exception explicitly granted by the project's shared contract. Approval for one item is not approval for another. Delete items freely at any time, including ones you did not add.

Document: C:/CoM2-damage-calculator/CLAUDE.md
Section: Document tiers
Change: deletion
Text:
| `TASKS.md` | TASKS | Items are added only on explicit approval in conversation. Deleted freely. |

Document: C:/CoM2-damage-calculator/CLAUDE.md
Section: Document tiers
Change: addition
Text:
| `TASKS.md` | TASKS | Follow the global TASKS rule and the exception in Recommended source tasks below. |

Document: C:/CoM2-damage-calculator/CLAUDE.md
Section: new section after Document tiers
Change: addition
Text:
## Recommended source tasks

Agents may freely scope, add and start recommended binary reconstruction, data collation or commenting tasks without asking the user, provided they do not change calculator executable code, runtime data, fixture expectations or behavior. Evidence, reference data and comments may change. A task that also changes the calculator must separate that implementation from the source task and obtain authorization for it unless the conversation already provides it. Existing subtask sizing, source authority, reconstruction, review and validation requirements still apply.

Document: C:/CoM2-damage-calculator/TESTS.md
Section: 1. preset-checks
Change: deletion
Text:
- Only it can fail: a wrong number anywhere in the 1,162-fixture corpus, headlessly. For each
  fixture it runs `presetToCardState` -> `cardStateToDerivationInput` -> `deriveUnitStats` ->
  `resolveCombat` and compares each side's total-damage mean and standard deviation, rounded as
  `renderDistPanel` publishes them, against the fixture's `expected` block at tolerance 0.002 —
  4,616 comparisons — plus the per-damage-category and healing moments where a fixture states them,
  23,240 comparisons over 163 fixtures. A fixture stating a mean without its spread halts; a corpus
  in which nothing is checked halts.

Document: C:/CoM2-damage-calculator/TESTS.md
Section: 4. preset-equivalence-gate
Change: deletion
Text:
- Only it can fail: **the numbers the shipped page renders.** Everything after the derivation input
  is built — `readUnitStats`, `recalculate`, `resolveCombat`, `renderDistPanel` — is reached by no
  Node runner, and a defect there moves a number while every input field still matches. It applies
  and recalculates all 1,162 fixtures, reads the rendered moments off the `.avg` span, and compares
  them to the same `expected` blocks. It also compares the derivation inputs the page and Node build
  from each fixture, field by field, and carries the page's own preset harness over the derived
  control-path sample (`tools/preset_control_path_sample.js`, which derives the sample rather than
  listing it and halts if the vocabulary goes uncovered).

Document: C:/CoM2-damage-calculator/TESTS.md
Section: 4. preset-equivalence-gate
Change: addition
Text:
- Only it can fail: **the numbers the shipped page renders.** Everything after the derivation input
  is built — `readUnitStats`, `recalculate`, `resolveCombat`, `renderDistPanel` — is reached by no
  Node runner, and a defect there moves a number while every input field still matches. It applies
  and recalculates all fixtures, reads the rendered moments off the `.avg` span, and compares
  them to the same `expected` blocks. It also compares the derivation inputs the page and Node build
  from each fixture, field by field, and carries the page's own preset harness over the derived
  control-path sample (`tools/preset_control_path_sample.js`, which derives the sample rather than
  listing it and halts if the vocabulary goes uncovered).

Document: C:/CoM2-damage-calculator/TESTS.md
Section: 1. preset-checks
Change: addition
Text:
- Only it can fail: a wrong number anywhere in the fixture corpus, headlessly. For each
  fixture it runs `presetToCardState` -> `cardStateToDerivationInput` -> `deriveUnitStats` ->
  `resolveCombat` and compares each side's total-damage mean and standard deviation, rounded as
  `renderDistPanel` publishes them, against the fixture's `expected` block at tolerance 0.002, plus the per-damage-category and healing moments where a fixture states them.
  A fixture stating a mean without its spread halts; a corpus in which nothing is checked halts.
