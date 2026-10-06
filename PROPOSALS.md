<!-- Tier: channel. Agents append; only the user merges, edits or deletes. -->

Document: CLAUDE.md
Section: Architecture
Change: addition
Text:
The MoM 1.31 native engine module (`native/`) deliberately duplicates the JavaScript click,
attack-call and resolution port, and the matrix has no JavaScript fallback. The JavaScript port is
the reference: when they disagree, fix the native port unless the JavaScript port is shown wrong
against the binary. `npm test` neither rebuilds nor checks the native build products; after changing
`native/` or the declarations in `Calculator/dos_native.js`, run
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
- A change under `native/`, to `Calculator/dos_native.js` or to the matrix worker also
  runs entry 14 with `--sweep`. A change to the JavaScript click, attack-call or resolution port
  runs entry 14's default workloads.

Document: CLAUDE.md
Section: Rulings
Change: deletion
Text:
- The attacker has movement left at the click. Movement is out of scope, so an engine store of a
  unit's movement points whose routine is not reconstructed (MoM 1.31 `Battle_Unit_Moves2`,
  `0x9F12D`, stored by the preparation pass at `0x6C6C7`) is taken to leave some, and the click
  handler's test of them (MoM 1.31 `0x6D299`) passes unless a ported store leaves none, such as
  the preparation pass's store for a unit in Black Sleep (`0x6C9CF`).

Document: CLAUDE.md
Section: Rulings
Change: addition
Text:
- The attacker has movement left at the click. Movement is out of scope, so an engine movement
  computation whose result is not established (MoM 1.31 `Battle_Unit_Moves2`'s ordinary path,
  `0x9F151`, whose Endurance term reads an unwritten frame word; stored by the preparation pass
  at `0x6C6C7`) is taken to leave some, and the click handler's test of them (MoM 1.31
  `0x6D299`) passes unless a ported store leaves none, such as the preparation pass's store for a
  unit in Black Sleep (`0x6C9CF`) or `Battle_Unit_Moves2`'s return while `Web_HP` is positive.

Document: TESTS.md
Section: 5. preset-equivalence-gate
Change: deletion
Text:
- Only it can fail: **the numbers the shipped page renders.** Everything after the card states are
  collected — `readCardClick`, `recalculate`, `resolveCombat`, `renderDistPanel` — is reached by
  no Node runner, and a defect there moves a number while every card-state field still matches. It

Document: TESTS.md
Section: 5. preset-equivalence-gate
Change: addition
Text:
- Only it can fail: **the numbers the shipped page renders.** Everything after the card states are
  collected — `readCardClick`, `recalculate`, `renderDistPanel` — is reached by no Node runner,
  and a defect there moves a number while every card-state field still matches. It
