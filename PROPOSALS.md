<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: TESTS.md
Section: 1. preset-checks
Change: deletion
Text:
  port does not execute (`portResolveCards` returns it unsupported: its version's support table,
  the translation or the click) is pending: listed and counted, neither passed nor failed. A fixture stating a mean without its spread halts; a corpus in which nothing

Document: TESTS.md
Section: 1. preset-checks
Change: addition
Text:
  port does not execute because preparation or matchup inputs are unsupported is pending:
  listed and counted, neither passed nor failed. A fixture stating a mean without its spread halts; a corpus in which nothing

Document: TESTS.md
Section: 5. preset-equivalence-gate
Change: deletion
Text:
  `portResolveCards` executes in Node, and compares those.

Document: TESTS.md
Section: 5. preset-equivalence-gate
Change: addition
Text:
  the preparation and matchup stages execute in Node, and compares those.


Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
Results are exact distributions computed in closed form.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
Detailed card results are exact distributions computed in closed form.

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
No probability pruning or sampling approximation is permitted.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
No probability pruning is permitted. Matrix cells first attempt exact resolution with a configurable cooperative deadline, then fall back to 100,000 complete-click samples when the deadline is reached. Sampled results are identified as estimates. The default deadline is selected by measured full-matrix completion time.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
The MoM 1.31 matrix's native module (`native/`) deliberately duplicates the JavaScript click,
attack-call and resolution port, and the matrix has no JavaScript fallback. The JavaScript port is
the reference: when they disagree, fix the native port unless the JavaScript port is shown wrong
against the binary. `npm test` neither rebuilds nor checks the native build products; after changing
`native/` or the declarations in `Calculator/dos_matrix_native_abi.js`, run
`node tools/build_native.js` and its `--check`.

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
The calculator is a single static page. No build step, no bundler, no framework, no runtime
dependencies: every source loads through a plain `<script src>` tag in `index.html`. The
calculation layer holds no DOM references and loads headlessly. `index.html`'s `<script>` tags are
the single source manifest, and each tag's scope marks whether the source is calculation or page.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
The calculator is a single static page. No build step, no bundler, no framework, no runtime
dependencies: every source has a `<script src>` tag in `index.html`. The calculation layer holds no
DOM references and loads headlessly. `index.html`'s `<script>` tags are the single source manifest,
and each tag's scope marks whether the source is calculation, page or matrix worker.

Document: TESTS.md
Section: new section after 13. dos-derivation-tools
Change: addition
Text:
## 14. matrix-native-parity

- Command: `node tools/matrix_native_parity.js`; `--sweep` adds every value of every control the
  MoM 1.31 matrix offers (about 50 minutes).
- Only it can fail: the native MoM 1.31 matrix module disagreeing with the JavaScript port on a
  matrix cell. It cannot see cells the JavaScript port does not resolve within its per-cell
  deadline, or combinations of controls the sweep does not mark together.

Document: TESTS.md
Section: Select validation from what changed
Change: addition
Text:
- A change under `native/`, to `Calculator/dos_matrix_native_abi.js` or to the matrix worker also
  runs entry 14 with `--sweep`. A change to the JavaScript click, attack-call or resolution port
  runs entry 14's default workloads.

Document: TESTS.md
Section: 2. node-unit-checks (the `resolution_steps` row of the family table)
Change: deletion
Text:
| `resolution_steps` | the MoM 1.31 attack calls the engine port publishes, and the refusal combat resolution reads off them |

Document: TESTS.md
Section: 2. node-unit-checks (the `resolution_steps` row of the family table)
Change: addition
Text:
| `resolution_steps` | the MoM 1.31 attack calls the engine port publishes, the refusal combat resolution reads off them, and the native matrix sampler |
