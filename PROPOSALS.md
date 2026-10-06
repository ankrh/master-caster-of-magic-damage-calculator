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
The MoM 1.31 matrix runs a C/WebAssembly port of the click admission and attack-call routines
beside their JavaScript port, for matrix speed. This duplicate is deliberate. The JavaScript port
is the reference: a disagreement is a defect in the native port unless the JavaScript port is
shown wrong against the binary. A permanent suite in `TESTS.md` checks that the two agree.

Document: CLAUDE.md
Section: Architecture
Change: deletion
Text:
No build step, no bundler, no framework, no runtime dependencies: every source loads through a plain `<script src>` tag in `index.html`. The calculation layer holds no DOM references and loads headlessly. `index.html`'s `<script>` tags are the single source manifest, and each tag's scope marks whether the source is calculation or page.

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
No build step, no bundler, no framework, no runtime dependencies: every source has a `<script src>` tag in `index.html`. The page executes each `core` and `page` source; the matrix worker imports the `core` sources and then the `worker` source, whose tag (`type="text/plain"`) the page does not execute. The calculation layer holds no DOM references and loads headlessly. `index.html`'s `<script>` tags are the single source manifest, and each tag's scope marks whether the source is calculation (`core`), page (`page`) or the matrix worker's handler (`worker`).

Document: TESTS.md
Section: new section after 13. dos-derivation-tools
Change: addition
Text:
## 14. matrix-native-parity

- Command: `node tools/matrix_native_parity.js`; `--sweep` adds a workload for every value of every
  control the MoM 1.31 matrix offers (about 50 minutes); `--js-deadline none` compares every cell.
- Only it can fail: the matrix's native MoM 1.31 module disagreeing with the JavaScript port the
  card runs. Over the matrix workloads of `tools/matrix_node_harness.js` (the core
  `MATRIX_WORKLOADS`, and with `--sweep` the sweep derived from the page's matrix property lists),
  it runs the shipped matrix headlessly with no exact deadline and, for each cell whose prepared
  rows are supported, compares the native cell with `portResolvePrepared` and `resolveCombat` on
  the same rows: click support, refusal and its note, exchange and its note, both remaining-HP
  caps, and both mean damages within 1e-9 relative. A cell whose JavaScript resolution exceeds the
  1000 ms per-cell deadline is listed and not compared.
- Run it with `--sweep` for a change to the native module or its JavaScript boundary, and for a
  change to the JavaScript click, attack-call or resolution port that can move a matrix cell.

Document: CLAUDE.md
Section: Architecture (after the paragraph on `units_<version>.js` build products)
Change: addition
Text:
`Calculator/combat_wasm_frontier.wasm` and `native/matrix_input.h` are build products of `tools/build_native.js` (the header from the field lists and the status declaration `DOS_NATIVE_STATUS` in `Calculator/dos_matrix_native_abi.js`, the module from `native/`), compiled with the Zig version it names; `--check` verifies them. A wrong value is fixed in `native/` or those declarations, never in the output.

Document: TESTS.md
Section: 2. node-unit-checks (the `resolution_steps` row of the family table)
Change: deletion
Text:
| `resolution_steps` | the MoM 1.31 attack calls the engine port publishes, and the refusal combat resolution reads off them |

Document: TESTS.md
Section: 2. node-unit-checks (the `resolution_steps` row of the family table)
Change: addition
Text:
| `resolution_steps` | the MoM 1.31 attack calls the engine port publishes, the refusal combat resolution reads off them, and the matrix module's sampling of an admitted plan |

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
The MoM 1.31 matrix requires WebAssembly: when the native module cannot load, the matrix run fails
with an error rather than falling back to JavaScript.
