## F313 outcome

F313 is finished on both engine families, and the priority row and its paragraph are deleted from `TASKS.md`. The DOS half went through the full Method B round. The modern half turned out to need no new reconstruction.

**Commit:** `46587dc` on `main`, not pushed. `PROPOSALS.md` has changes from earlier rows in the sequence; I left it unstaged.

### Per family

- **DOS (F313.D), finished under Method B.**
  - **Store:** the Haste cast sets bit `0x0800` in the target battle unit's `Combat_Effects` word (offset `+0x22`). The store instruction is at `0x8266D` in MoM 1.31 and at `0x82657` in CP 1.60 and CoM 1.
  - **Spell record:** Haste is record 70 (index `0x46`) in MoM 1.31 and CP 1.60, and record 77 (`0x4D`) in CoM 1.
  - **Admission:** the player's target check only asks whether that same bit is already set (`0x86403`).
  - **CP 1.60 extra write:** it also doubles battle-unit byte `+0x07`, which the project's sources call `movement_points` (`0x8265D`).
  - **Recalculation boundary:** the continuation to the return is traced in every build.
- **Modern (F313.M), finished by joining existing reconstructions.**
  - **Store:** in both CoM2 and Warlord, slot 77 (group 1, `EncHaste` 15) reaches the generic group-1 combat store at `$5C9FD3`. It writes `BaseUnits[u].CombatEnchantmentFlags[15]`, then runs the common script bridge and `RecalculateUnits`.
  - **Evidence:** I re-read the store bytes from the binary. A scan of both spell-effect routines found no comparison against 77. Neither build's `COSpell.CAS` has a Haste branch.
  - **Why no Method B:** since no new binary code was needed, I ran no Method B package here.
- **Open on the modern side:** Warlord also allows Haste to be cast overland. The route from `SpellEffect` entry `$5C47E4` to the overland store fragment at `$5C4CF9` has not been reconstructed for slot 77. The calculator models Haste as a combat cast on both builds, so nothing it computes depends on that route.

### Agent sessions and logs

| Stage | Claude (`claude-opus-5-5`, effort medium) | GPT (`gpt-5.6-sol`, reasoning medium) |
|---|---|---|
| Initial derivation, evidence continuation, reciprocal review (resumed in the same session) | `ea37f198-fa3e-4fec-897b-2ea9730c715b` | `01a0d0a6-d096-7681-b03c-e66b5d3189e1` |
| Fresh revision | `2a39057c-9a58-4b00-bb4d-0c33ee9bc62e` | `01a0d0b8-6a06-7a10-a7ed-687458e4ad35` |

- All eight wrapper calls exited 0, and I read and checked each new answer.
- Outputs are `.derivations/F313.D.{Claude,GPT}{,.continued,.revised}.md` and `.reviews/F313.D.review-of-{GPT,Claude}.md`.
- Claude's logs sit beside each output as `*.result.json` / `*.stderr.log`; GPT's as `*.transcript.log`. The logs are not committed, following the F347 precedent.

### Validation

These are the documentation-rule checks. No test suites were run, because this is an evidence-only change.
- **`npm run citations`:** PASS. It first failed on seven line-number citations into `.CAS` scripts in `F313.M.evidence.md`; I rewrote them as text anchors and it passed.
- **`node tools/comment_quotation_check.js`, `node tools/test_list_audit.js`, `git diff --check`:** all exit 0.
- **`tools/verify_dos_derivation.py`** on `F313.D.evidence.md,combat.c`, run for all three builds:
  - 0 `Within` mismatches, after I reset 8 rows per build to `—` as the tool requires.
  - No uncited jump, call or write inside the supplied extents.
  - It still exits 1, because it scans the whole span from the lowest to the highest address and so reports the gaps between extents that were deliberately not supplied.

---

# REPORT.F313: the Haste cast's own store, both engine families

**Outcome:** finished. **Method:** B for DOS; for the modern family, a join of existing reconstructions (no binary code needed reconstructing). **Commit:** `46587dc`.

## Answers

### DOS: MoM 1.31, CP 1.60, CoM 1 (`Reference docs/DOS reconstructed/F313.D.evidence.md`)

| | MoM 1.31 | CP 1.60 | CoM 1 |
|---|---|---|---|
| Spell record / index | 70 / `0x46` | 70 / `0x46` | 77 / `0x4D` |
| Player admission | `test Combat_Effects,0x800` at `0x86403`; if set, the target is refused (`DI=0` at `0x8640B`) | same | same |
| Store | load `0x82657`, OR `0x8265B`, store **`0x8266D`** | OR in memory at **`0x82657`** | OR in memory at **`0x82657`** |
| Other write | — | `shl byte [+0x07],1` at **`0x8265D`** | — |
| After the store | three opaque calls → `Battle_Unit_Moves2` → save `+0x07` → constructor → `BU_Apply_Battlefield_Effects` → restore `+0x07` at `0x82774` → exit | same | three opaque calls → exit → `Calc_Battlefield_Bonuses` at `0x82AA0` |

Findings:

- **Nothing else is read or written.**
  - The spell record's own effect words (`+0x20/+0x22`) are never read.
  - Haste leaves the target screen at `0x86465`, so it never reaches the generic three-way enchantment collision test at `0x86468`.
  - For target type `0x14` there is no immunity, race or unit-type test.
  - A hero whose item has the Haste power gets the same bit during recalculation (`unitcalc.c`:3417-3418), so the game refuses to cast Haste on that hero.
- **Game bug in MoM 1.31 and CP 1.60 (reproduced as found).** The flag that should reload `+0x07` from `Battle_Unit_Moves2` is cleared at `0x8273D`, just before its test at `0x82742`. That reload branch can never run, and the value saved before the constructor is always written back. In CP 1.60 the saved value is the doubled one.
- **Findings off the Haste path.**
  - MoM 1.31's resolver prologue reads `[bp-4]` before anything writes it (`0x81DF0..0x81E4A`); CP 1.60 fixes this.
  - MoM 1.31's prefix routine returns early at `0xAAE73` when the resolver's argument `[bp+0x12]` is 0. That argument's value is unresolved, but both routes return to the store.

### Modern: CoM2 1.05.11, Warlord 1.5.12.9 (`Reference docs/Caster binary/F313.M.evidence.md`)

Chain from spell data to consumers, each link cited in the evidence file:
- **Spell data:** `spells.ini` [77] has group 1 and enchantment 15 in both builds. `MASTER.CAS` defines `SHaste = 77` and `EncHaste = 15`. The loader puts the group at `+0x2C` and the enchantment at `+0x90`.
- **Route to the store:** `CombatSpellEffect`'s prefix skips, for slot 77: the save modifier, the immunity-guard family, and slots 134/64.
- **Store:** the group-1 store at `$5C9FD3`, which I re-read from the bytes (`C6 84 02 68 1D AC 01 01`), writing `BaseUnits.CombatEnchantmentFlags[15]`.
- **After the store:** the dispatch heads at `$5CA369` do not include 77, so control reaches the common tail at `$5CBBCA`. That tail runs the script bridge (no `SHaste` branch in either `COSpell.CAS`), then `RecalculateUnits`.
- **Consumers:** recalculation merges the flag into `Units.EnchantmentFlags`, which the repeat gates at `$005B33E2` / `$005B3772` read.
- **Still open:** `ValidUnitSpellTarget` admission for group 1 (the census's MG-target gap); Warlord's overland route to `$5C4CF9`; and whether the live spell table actually holds the INI values.

## What a reviewer would have been given

- **Locating the code.**
  - Haste's record index differs by build (`0x46` MoM/CP, `0x4D` CoM). I found it by scanning SPELLDAT for the name.
  - Resolving the far calls (`resolve_dos_overlays.py`) gave the same targets in all three builds.
  - An existing register-level projection (F250.3) already named the `0x46`/`0x4D` branch as "UNKNOWN_0800". I withheld it from the packet.
- **Packet:** 1,059 instructions, with byte-identical extents listed once by hash.
- **Continuation:** 347 instructions, supplied identically to both agents in answer to their evidence requests. It added the MoM/CP resolver entry and the class-1 producer in every build. That makes 1,406 in total, against the 1,800 limit.
- **What each review found.**
  - Claude's review of GPT: 17 source-shape defects, all accepted in GPT's revision.
  - GPT's review of Claude: naming, struct-padding and per-build store-split defects, all accepted except one annotation Claude correctly rejected (`=` means "same address as 1.31", and 1.31 has no instruction there).
  - The revised derivations agree on every result.
- **Merge.**
  - The C body comes from Claude's revision, checked against GPT's. It is in `combat.c`, section `F313.D`, with `F313_`-prefixed local types and an analysis wrapper around the selector fragments.
  - I added a Haste note at the F250.3 `UNKNOWN_0800` define.
- **Not proven:** the selector path `0x85C70..0x862F9` (only reviewed P1.3/F272.3 quotes cover it), the CoM 1 resolver entry (only the F326 quote), the resolver's callers, the message strings, the bodies of the unnamed calls, and the AI selector.

## Changed files

- `Reference docs/DOS reconstructed/F313.D.evidence.md` (new), `Reference docs/Caster binary/F313.M.evidence.md` (new), `Reference docs/DOS reconstructed/F313.flow.svg` (new; the diagram for both families).
- `Reference docs/DOS reconstructed/combat.c`: the merged F313.D section, plus the F250.3 note.
- `Reference docs/Stat derivation control census.md`: the DOS Haste cell (was `G-C` cast), and the modern cells, which now record the located store and leave MG-target/MG-time open.
- Both READMEs: index rows.
- `TASKS.md`: F313 row and paragraph deleted.
- Committed with `-f`: `.derivations/F313.D.*`, `.reviews/F313.D.review-of-*`, and `.reviews/F313/` (status, packet, continuation, extractors, prompts).

## Filings for the closing block

1. **C10.a.D alignment (faithfulness, recommend yes, low priority).** The calculator's DOS Haste admission uses an inherited convention (the caster must control the target, plus a check for the enchantment already being present). The binary tests only `Combat_Effects & 0x0800`. The same row would refresh the now-stale "store unlocated" comments in `Calculator/cast_execution.js` (the C10.a.D and C10.a.M blocks) and `Calculator/stats_identity.js` (`PROVENANCE[haste:cast]`). Movement is out of scope, so CP 1.60's `+0x07` doubling probably moves no number; the row should confirm that.
2. **Warlord overland Haste route, `$5C47E4 → $5C4CF9` for slot 77 (binary reconstruction, recommend no for now).** Nothing the calculator models depends on it.
3. **Broken pointer in `TASKS.md` (documentation, recommend yes).** The "Filed out of the rows 1-20 sequence" paragraph points to `.reviews/SEQ-2026-09-18/LEDGER.md`, which does not exist.

## Visualization

`Reference docs/DOS reconstructed/F313.flow.svg`: both families' paths, with the stores highlighted and the MoM/CP `+0x07` bug marked. No calculator code changed, so nothing is scheduled for removal.

## To close F313

1. Accept that the modern half is closed by joining existing reconstructions, with Warlord's overland route left as a note? **Recommend yes.** Only the combat cast is modelled, and its store is located on both builds.
2. File the C10.a.D alignment row (faithfulness)? **Recommend yes, low priority.**
3. File the Warlord overland-route reconstruction (binary reconstruction)? **Recommend no** until a modelled result depends on it.
4. Fix the dead `.reviews/SEQ-2026-09-18/LEDGER.md` pointer in `TASKS.md` (documentation)? **Recommend yes.**
