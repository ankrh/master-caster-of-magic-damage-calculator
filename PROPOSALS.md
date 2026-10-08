<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: 2. node-unit-checks, family table, `resolution_steps` row
Change: deletion
Text:
| `resolution_steps` | the MoM 1.31 attack calls and refusals the native card publishes, and the native plan's deadline and sampling |

Document: TESTS.md
Section: 2. node-unit-checks, family table, `resolution_steps` row
Change: addition
Text:
| `resolution_steps` | the MoM 1.31 attack calls the native card's click decode reads, the refusals the native card publishes, and the native plan's deadline and sampling |

Document: TESTS.md
Section: 2. node-unit-checks, Command
Change: deletion
Text:
- Command: `node tools/node_unit_checks.js`; `--only <suite>` runs one hosted suite alone.

Document: TESTS.md
Section: 2. node-unit-checks, Command
Change: addition
Text:
- Command: `node tools/node_unit_checks.js`; `--only <family>` runs one family file alone.

Document: TESTS.md
Section: 2. node-unit-checks, family table, `backlog_checks` row
Change: deletion
Text:
| `backlog_checks` | the behaviour each settled backlog item fixed |

Document: TESTS.md
Section: 2. node-unit-checks, family table, new row after `hidden_control_gating`
Change: addition
Text:
| `matrix_readers` | the card states and globals the matrix's own sources (`ui_matrix_properties.js`, `ui_matrix.js`) read from its property rows under a stub DOM, held to the card's (`applyRosterUnit`, `presetToCardState`) |

Document: TESTS.md
Section: 1. preset-checks, after the "Only it can fail" paragraph
Change: addition
Text:
- It also reads each computed fixture's traced run: every site its preparations' write logs and
  its click trace name is one `tools/port_site_audit.js` collects from `native/`; both of
  `presetToCardState`'s gating passes ran; and ranged mode stands exactly where the fixture asks
  for it and side a's published record carries a conventional ranged attack.

Document: TESTS.md
Section: 3. citations, "Only it can fail"
Change: deletion
Text:
  Every engine-write site in the port stands in the routine it names, and names an address
  that routine's reconstruction annotates for that build; every site the fixture corpus's
  traced preparations write through, and every site the native card's click trace names, is one
  the check read.

Document: TESTS.md
Section: 3. citations, "Only it can fail"
Change: addition
Text:
  Every engine-write site in the port stands in the routine it names, and names an address
  that routine's reconstruction annotates for that build.

Document: TESTS.md
Section: 2. node-unit-checks, family table, `preset_applier` row
Change: deletion
Text:
| `preset_applier` | `presetToCardState` over the corpus, control-free |

Document: TESTS.md
Section: 2. node-unit-checks, family table, `preset_applier` row
Change: addition
Text:
| `preset_applier` | `presetToCardState`'s halts and its ranged-mode withdrawal asserts, control-free |

Document: TESTS.md
Section: 5. preset-equivalence-gate, "Only it can fail"
Change: deletion
Text:
- Only it can fail: **the numbers the shipped page renders.** Everything after the card states are
  collected — `readCardClick`, `recalculate`, `renderDistPanel` — is reached by no Node runner,
  and a defect there moves a number while every card-state field still matches. It
  applies and recalculates all fixtures, reads the rendered moments off the `.avg` span, and
  compares them to the same `expected` blocks. It also compares the card states and globals the
  page and Node build from each fixture, field by field, and carries the page's own preset harness
  over the derived control-path sample (`tools/preset_control_path_sample.js`, which derives the
  sample rather than listing it and halts if the vocabulary goes uncovered).

Document: TESTS.md
Section: 5. preset-equivalence-gate, "Only it can fail"
Change: addition
Text:
- Only it can fail: **the numbers the shipped page renders.** Everything after the page applies a
  fixture — `commitPageState` computing the card, `renderDistPanel` — is reached by no Node
  runner, and a defect there moves a number while every card-state field still matches. It
  applies all fixtures, reads the rendered moments off the `.avg` span, and compares them to the
  same `expected` blocks. It also compares, field by field, the card states and globals the page's
  controls hold after each fixture against the ones Node builds with `presetToCardState`. The
  page applies a fixture through that same applier, so this comparison can fail the page's
  transition around it (`pageStateApplyPreset`), its rendering of the state into the controls
  and its reading of them back, not the applier's rules. It carries the page's own preset harness
  over the derived control-path sample (`tools/preset_control_path_sample.js`, which derives the
  sample rather than listing it and halts if the vocabulary goes uncovered).
