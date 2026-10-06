<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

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
