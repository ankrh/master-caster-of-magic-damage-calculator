# REPORT.F346 — modern Chaos Channels writer, spell-93 admission and hook order

**Outcome:** finished. Row F346 is deleted from `TASKS.md` in the same commit. **Method:** B. **Versions:** CoM2 1.05.11 `Caster.exe`. Warlord 1.5.12.9 ships the same file (MD5 `540c22dbd701fb2caa95bd3ecccd9447`, SHA256 `3cc24227…af8d1e`).

## Answers to D39

Derived by both agents and merged in `Reference docs/Caster binary/F346.evidence.md`. The two revised derivations agree on every answer; no disagreement remains.

1. **Which layer is written.**
   - The routine writes only `BaseUnits[u].OverlandEnchantmentFlags`: EncCCArmor `+$58F` (`$005C42BE`), EncCCFlight `+$58E` (`$005C42EC`), EncCCBreath `+$58D` (`$005C431A`).
   - It writes nothing to the generic, combat, item or calculated-unit layers.
   - The offsets are exact. The layer name is inferred from the declaration order in `Typedec.pas:234-237` and agrees with the existing `Units.RecalculateUnits.pas` declaration at `+$56D`.
   - All three callers get the same write: `$58BACA` (script command), `$5C5049` (overland cast), `$5CB1A1` (combat cast).
2. **How many mutations per call.**
   - At most one. If any of the three base overland flags is already set, the routine exits with no write and no `Random` call (`$005C409D`, `$005C40CF`, `$005C4101`).
   - Otherwise `Random(3)` picks 0→Armor, 1→Flight, 2→Breath and redraws until the pick is allowed, then writes exactly one byte. This relies on Delphi's `Random(Range)` behaviour; `Random` itself is not reconstructed.
3. **What excludes an outcome.**
   - Base `flying` excludes Flight (`$005C41C7`).
   - Base `firebreath > 0` excludes Breath (`$005C4234`).
   - Base `ranged > 0` excludes Breath while `@Vars@CCRangedFBAllowed = 0` (`$005C4266` and `$005C4275`). The INI loader stores that value at `$006341D5`, and `MODDING.INI:439` sets it to 0 in both builds.
   - Armor is never excluded.
   - The routine does not read unit kind, `Fantastic`, hero status, race, material/immunity fields or the calculated record.
   - The outcome is uniform over the allowed set.
4. **Other writes.** None; the routine writes only its locals `b` and `i`. The race, `Fantastic`, movement and stat consequences all come from `RecalculateUnits` acting on `Units`.

**Admission for spell 93** (with the shipped `SpellTypeGroup=5` and no `NonHero` key):
- `SPTMustBeNormal` when the **base** `Fantastic` byte is set (`$0053DD65`).
- `SPTAlreadyHasBuff` when the **calculated** `Units.EnchantmentFlags[33|35|34]` is set (body `$0053E37E..$0053E40F`, store `$0053E408`). This one is written later, so it wins.
- The `SPTNoHeroes` arm (`$0053DF7B`) is not reached with the shipped data.
- The ownership, enemy, type-15/16, generic-duplicate and immunity arms are all switched off by `SpellTypeGroup=5`.
- So `flying`, `firebreath` and `ranged` are never tested at admission. A unit that can take neither Flight nor Breath is still admitted and always gets Armor.

**Hook order:**
1. `ChaosChannelsEffect` at `$005C5049`.
2. `RecalculateUnit` at `$005C5055`, which calls `RecalculateUnits(False, BU.+$4DC, +$4AC, +$4B0)` at `$005A8C63`.
3. Eight `SetScriptNumVar` exports. None of them carries which mutation was drawn.
4. `RunScript(@Vars@OverlandSpellEffectScript)` at `$005C856C`. That variable is loaded from `[Scripts] OverlandSpellEffect`, which is `OLSpell` in both builds (`MODDING.INI:1107`).

`SpellHadEffect` stays `True` even when the helper writes nothing.

**Base write reaching the calculated record** (relies on the existing `Units.RecalculateUnits.pas`):
- `RecalculateUnits` copies `Units[i] := BaseUnits[i]` and ORs the layers into `Units.EnchantmentFlags`. F346 adds the exact loop bound, j = 1..100 (`$599B5C`, `$599C20..$599C27`).
- So the helper's base bit reaches `U.EnchantmentFlags[33..35]` before the hook runs.
- With `Units[u]` current, an admitted target can never hit the helper's no-op exit.
- The converse does not hold: a CC bit in another base layer blocks admission even though the helper would still write.

## What a reviewer would have been given
- **Extents re-derived:**
  - TD32 bounds for all routines; `--inbound` showed no outer gate over `$5C4070..$5C4326` and located the spell-93 case entry from `$5C4D24`.
  - The VUST elisions rest on a whole-routine scan showing a single write to `sp` (`$53DB7E`), and on each elided body being reachable only through its constant-`sp` fall-through.
  - The instruction count in the row (181) was confirmed.
  - The row's "span from `$5C5049` to the hook" was corrected: the path is the `$5D` arm `$5C503C..$5C505F` plus `jmp $5C84B5` to the common tail, with the hook at `$5C856C`.
- **Instruction counts:** the packet held 1,057 instructions (limit 1,200) and the continuation 153 (1,210 total, limit 1,800). Neither contains any existing reconstruction of the target ranges.
- **Joins supplied as quoted boundaries:**
  - `Units.RecalculateUnits.pas` lines 697-746, 1377-1382 and 776-781.
  - `F250.2.loader.evidence.md:41` for `+$2C` = `SpellTypeGroup`.
- **Newly identified from TD32 global-data symbols:** `@Vars@CCRangedFBAllowed`, `@Vars@OverlandSpellEffectScript`, `@Vars@SpellHadEffect`, `@Vars@SpellTargetUnit` and related names.
- **`tools/verify_derivation.py`** on the merged ledger for `$5C4070..$5C4326`: contiguous, 0 nesting mismatches, 0 unaccounted jumps, calls or writes. It checks that addresses are cited, not that they are read correctly.
- **Left unproven:**
  - runtime writers of `SpellTable[93].+$2C` / `+$5D`;
  - the INI object's methods (the key/default bindings are inferred);
  - whether `OLSpell` can read unit flag state;
  - `@Scripts@Run` after `$590B60` (whether `APPLYCHAOSCHANNEL` recalculates) and the command-name dispatch into `$58BABF`;
  - the combat caller `$5CB1A1`;
  - the body of `@System@Random`.
  - The Flight and Armor packages are cited from the existing reconstruction, not re-derived.

## Launcher runs
| Run | Session | Output / logs |
|---|---|---|
| Claude derivation | `8f6db908-86bd-42e6-b468-849989c2d7e0` | `.derivations/F346.Claude.md`; `.derivations/F346.Claude.md.7ujbxqk7.result.json`, `.ni9w4it9.stderr.log` |
| GPT derivation | `01a0ce26-0016-7f91-b2a9-b8973d71849f` | `.derivations/F346.GPT.md`; `.derivations/F346.GPT.md.transcript.log` |
| Claude continuation (resumed) | `8f6db908-…` | `.derivations/F346.Claude.continued.md`; `.jk0kwdf8.result.json`, `.kelf50op.stderr.log` |
| GPT continuation (resumed) | `01a0ce26-…` | `.derivations/F346.GPT.continued.md`; `.transcript.log` |
| Claude review of GPT (resumed) | `8f6db908-…` | `.reviews/F346.review-of-GPT.md`; `.qi52nvjn.result.json`, `.fou1r_k7.stderr.log` |
| GPT review of Claude (resumed) | `01a0ce26-…` | `.reviews/F346.review-of-Claude.md`; `.transcript.log` |
| Claude revision (fresh) | `744bbf9a-9d41-4854-b58a-65de6d545031` | `.derivations/F346.Claude.revised.md`; `.4htvc1ks.result.json`, `.wh_8d4w6.stderr.log` |
| GPT revision (fresh) | `01a0ce36-6953-7ef2-ab67-cb11c08b17b0` | `.derivations/F346.GPT.revised.md`; `.transcript.log` |

Failed attempts:
- **Default Claude launcher:** the first Claude launch failed. The default launcher is Claude Code 2.1.278, which rejects `claude-opus-5-5` (needs 2.1.280); logs are `.o6rqcqhz.result.json` and `.5vbmcb9b.stderr.log`.
- **AppData path:** a second attempt with `--launcher` pointing at `%APPDATA%\Claude\claude-code\2.1.280\claude.exe` failed, because Python cannot see that path (packaged-app virtualization).
- **Fix:** the successful runs pass `--launcher` pointing at the real 2.1.280 path under `…\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Roaming\…`. The model was not substituted.
- **Instructions not seen by GPT:** the GPT agent noted the project `CLAUDE.md` was absent from its evidence-only directory; the prompts carried the contract rules instead.

## Evidence supplied mid-round
Both agents received the same evidence at each step. The continuation answered their requests with:
- `SpellIDToUnitEnchantment`, `RecalculateUnit` and `Immunitycheck`;
- the loader stores for `+$2C` and `+$5D`;
- a writer scan for `$709068`;
- the `Typedec.pas` declaration order and the recalculation boundary.

`revision-addendum.md` resolved two review findings:
- The spell-93 INI sections are complete (each is followed by `[94]`) and have no `NonHero` key.
- The aggregation loop bound is 1..100.

After the runs, the committed `packet.md` and `continuation.md` were regenerated with trailing whitespace stripped; `diff -w` against the copies the agents received is empty.

## Changed files
- `Reference docs/Caster binary/F346.evidence.md` (new: merged evidence and ledger)
- `Reference docs/Caster binary/F346.flow.svg` (new: flow visualization of the reconstructed code)
- `Reference docs/Engine verification evidence.md` (D39 rewritten to point at F346; what remains is named as open)
- `Reference docs/Caster binary/README.md` (F346 index row)
- `Reference docs/Caster binary/P2.1.reconstruction.md` (the "external fall-through" note now points to F346)
- `TASKS.md` (F346 priority row and body removed; the `#` column of the other rows is left as-is, not renumbered)
- `.reviews/F346/` (STATUS, packet, continuation, addendum, both extractors), plus the six derivations and two reviews under `.derivations/` and `.reviews/`

## Verification
- `npm run citations`: PASS (539 formulas; provenance tooling 41 assertions).
- `node tools/comment_quotation_check.js`: 507 exact, 24 reflowed, 46 prose, 0 missing.
- `node tools/test_list_audit.js`: every test accounted for in both directions.
- `git diff --cached --check`: clean.
- `npm test` was not run: this is a documentation/evidence-only change.

## Notes and deferred scope
- The pre-existing modification to `CLAUDE.md` in the working tree is not mine and was not staged.
- There are no proposals.
- **Candidate filings** (not written to TASKS.md), each **binary reconstruction**:
  - (a) `@Scripts@Run` from `$590B60`, and the `APPLYCHAOSCHANNEL` dispatch: whether the Doom Mastery creation path recalculates the unit. Recommended only if E02.a finds that it depends on this.
  - (b) The combat Chaos Channels caller `$5CB1A1`. Recommended only if combat casting of Chaos Channels is in scope.
- For E02.a and C04.M, which consume this row: the calculator's three independent `cc*` marks can represent any single outcome. The helper never produces two outcomes from one call, while Warlord's Doom Mastery script arms set all three generic flags. How to map those onto starting inputs belongs to those rows.

## To close F346
No decision is required from the user. The row is finished and deleted. The two candidate filings above are deferred to the sequence closing block, with the recommendation to file them only if E02.a or C04.M shows it needs them.
