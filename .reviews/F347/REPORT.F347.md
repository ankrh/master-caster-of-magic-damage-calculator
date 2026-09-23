# REPORT.F347: `ValidUnitSpellTarget` unit-target tail, `Immunitycheck`, and the `Random` range

**Outcome:** finished. The F347 priority row and body are deleted from `TASKS.md` in the same commit (`8c5edc7`).
**Method:** B.
**Binary:** CoM2 1.05.11 `Caster.exe` (SHA256 `3cc24227…af8d1e`). Warlord 1.5.12.9 ships the same file, so every finding holds for both builds. The two builds differ only through their `spells.ini`.

## Answers

The merged evidence is `Reference docs/Caster binary/F347.evidence.md` and the flow diagram is `Reference docs/Caster binary/F347.flow.svg`. The two revised derivations agree on every answer.

### D40 question 1: Mind Storm and Warlord Weakness on a Magic-Immune target

**The tail refuses them, but only when the tail runs.**

- **The refusal.** The last tail test, T9 (`$0053E958..$0053E9AC`), returns `SPTHasImmunity` (−10) when:
  - the calculated `Units[u].magicimmunity` (`+$C6`) is set, and
  - the spell's `NonMagic` byte (`+$5B`) is 0.
- **Which spells.** It fires for Mind Storm, Vertigo, Warp Creature and Weakness (CoM2 group 13, Warlord group 14).
- **Illusion Immunity.** Calculated `illusionimmunity` also refuses Vertigo and Mind Storm (T8).
- **Non-corporeality** refuses none of the four.
- **Order.** Every test overwrites `Result`; nothing exits early or resets it. T9 is the last write, so it overrides every earlier code.

**The new condition.** The tail runs only if `Immunitycheck(w)` is true. That means any of:
- `w > 0` (the casting player);
- `@Vars@CD.Auto > 0` (combat auto mode);
- `@Vars@GD.options[8]` is set.

Otherwise the jump at `$0053E609` skips the whole tail, and nothing in `ValidUnitSpellTarget` refuses a Magic-Immune or Illusion-Immune target. The `SharedConstants.pas` header says player 0 is the human. On that reading:
- AI casters always run the tail;
- the human runs it only in auto mode or with option 8 set.

The manual calls option 8 "Targeting Aid"; that is a naming lead only.

### D40 question 2: Warp Creature's outcome domain

- **`$40495C` is `System.Random`.** It sets `RandSeed := RandSeed*$08088405+1`, then returns the high dword of the unsigned product `Cardinal(n)*RandSeed`. The result is in `0..n-1`, and `Random(0) = 0`.
- **All three outcomes occur.** The generator has full period 2^32, so `Random(3)` returns 0, 1 and 2 (on 1,431,655,766 / 1,431,655,765 / 1,431,655,765 seeds).
- **The effect.** `WarpCreatureEffect` sets exactly one currently clear `BaseUnits.CombatEnchantmentFlags[6..8]`. If all three are already set, it exits without drawing.
- **Admission reads a different layer.** Admission arm A8 (`$0053E36D`) reads the calculated `Units.EnchantmentFlags[6..8]`.
- **No realm test.** Neither the tail nor any supplied arm that slot 89 executes tests realm, Chaos or unit kind. No supplied instruction reads `Realm` (`+$34`).

### The group-set discrepancy

- **The tail ladder** selects groups **{4,13,14,16}** and slots **{5,68,89}** (`$0053E632..$0053E654`). D40 and `P2.1.reconstruction.md` were right.
- **The row's {13,14,16}** comes from the earlier `SPTMustBeEnemy` selector at `$0053DC21` (groups {13,14,16}, slots {5,67,68,89}).

### Pre-tail refusals for the four spells

| Arm | Code | Condition | Record layer |
|---|---|---|---|
| A2 `$0053DC74` | −14 MustBeEnemy | the target is the caster's own unit | calculated |
| A5 `$0053DF7B` | −11 NoHeroes | `NonHero` byte set and target is a hero | base; `NonHero` is 0 for all four under the loader condition below |
| A6 `$0053E09A` | −6 AlreadyHasBuff | base Overland or Combat enchantment flag `[ef]` already set; `ef` = 25 (Vertigo), 14 (Mind Storm), 13 (Weakness), −1 for Warp (skipped) | base |
| A8 `$0053E36D` | −6 AlreadyHasBuff | Warp only: all three calculated Warp flags set | calculated |

**Loader condition (LC).** The shipped spell-flag values assume three things:
- the opaque IniFile reader returns the passed default `'False'` for an absent key;
- `UStrEqual` compares as its name says;
- no cached `Spells.dat` replaces the INI load.

### Byte-level oddity

Test T7 pairs the spell's `Missile` flag with `coldimmunity` (`+$C5`), not `missileImmunity` (`+$C3`). `missileImmunity` and `weaponimmunity` are never read. This moves nothing for these four spells, because their `Missile` flag is 0.

## What a reviewer would have been given

- **Extents re-derived before the packet was frozen.**
  - TD32 bounds for every routine.
  - `--inbound` on `$53E65A..$53E9B3`: five inbound edges, all from the ladder, plus the straddling `$53E609`/`$53E654`.
  - `Randomize`'s TD32 length gives `$404959`, not the `$40495C` I first assumed; the packet used the TD32 bound.
  - A whole-routine scan found a single `sp` write (`$53DB7E`), which justifies eliding the other spells' arms.
- **Instruction counts.**
  - Packet: 946 (limit 1,200).
  - Continuation: 91 (total 1,037, limit 1,800).
  - Neither contained any reconstruction of the target range. P2.1's ladder reconstruction was withheld; only the raw bytes were supplied.
- **Evidence supplied mid-round, identically to both agents.**
  - The continuation named `[$70969C]` as `@Vars@CD` and `[$709188]` as `@Vars@GD`.
  - A byte census of every displacement `$AFB840F+k` and `$4594`.
  - `SpellIDToUnitEnchantment`, the `+$5D` `NonHero` loader block, and `SetAutoMode`/`GetAutoMode`.
  - The full `unitT`, `GameDataType`, `CombatdataT` and `SharedConstants` declarations.
  - Manual lines, labelled as a naming lead.
  - The agents derived the `CD.Auto` and `GD.options[8]` layouts themselves and anchored them on `Set`/`GetAutoMode` and on the `LastOverlandPage`/`FinalWar` census rows.
- **Disagreement settled mechanically.** The reviews disagreed on the tail size (247 vs 248). A Capstone count, given to both revision sessions in `revision-addendum.md`, settles it at 248; the block at `$53E8D7..$53E8FD` has 10 instructions.
- **Verifier.** `tools/verify_derivation.py` on the merged ledgers (`Immunitycheck`, the tail, `WarpCreatureEffect`): contiguous, 0 parent mismatches, 0 unaccounted jumps, calls or writes. It checks that addresses are cited, not that they are read correctly.
- **Coordinator reconnaissance (not derived).** A caller scan found three callers of `ValidUnitSpellTarget`:
  - `ValidCombatSpellTarget` at `$53C8A4`;
  - `Castercore.ValidUnitSpellTarget` at `$6437E8`, called from `Uispell.ValidSpellTargeting`;
  - `AIOverlandBuffTargeting` at `$55DBDC`.
- **Left unproven.**
  - The loader condition: the IniFile reader, `UStrEqual` and the cached `Spells.dat` path.
  - The meaning of `options[8]`.
  - The 4-byte gap between the `SpellTableT` header size (`$B4`) and the binary stride (`$B8`).
  - How `RecalculateUnits` forms the calculated immunity bytes.
  - What each caller does with a nonzero result.
  - What `CombatSpellEffect` does with a Magic-Immune group-14 target when the tail did not run.
  - Whether the elided arms of other spells read `Realm`; this does not affect these four spells.

## Launcher runs

| Run | Session | Output / logs |
|---|---|---|
| Claude derivation | `917fcd1a-ae6f-4211-886f-d4fabe99e41f` | `.derivations/F347.Claude.md`; `.x7kmbups.result.json`, `.p0lxl7um.stderr.log` |
| GPT derivation | `01a0ce47-a53d-7093-928c-17b3c3066d9b` | `.derivations/F347.GPT.md`; `.transcript.log` |
| Claude continuation (resumed) | `917fcd1a-…` | `.derivations/F347.Claude.continued.md`; `.d_srnvp2.result.json`, `.54nfn9_k.stderr.log` |
| GPT continuation (resumed) | `01a0ce47-…` | `.derivations/F347.GPT.continued.md`; `.transcript.log` |
| Claude review of GPT (resumed) | `917fcd1a-…` | `.reviews/F347.review-of-GPT.md`; `.nf6exhu7.result.json`, `.elpktwlx.stderr.log` |
| GPT review of Claude (resumed) | `01a0ce47-…` | `.reviews/F347.review-of-Claude.md`; `.transcript.log` |
| Claude revision (fresh) | `46e115ef-2039-4070-81cf-6aaa72f163d1` | `.derivations/F347.Claude.revised.md`; `.m2grpk3h.result.json`, `.ey5l9qh_.stderr.log` |
| GPT revision (fresh) | `01a0ce5d-5982-7312-8e09-e88e52c138f7` | `.derivations/F347.GPT.revised.md`; `.transcript.log` |

- Every run passed `claude-opus-5-5 --effort medium` or `gpt-5.6-sol --reasoning-effort medium`.
- Claude runs used the 2.1.280 `--launcher` path recorded in the brief.
- There were no failed attempts.
- GPT again noted that the project `CLAUDE.md` was absent from its evidence-only directory; the prompts carried the rules.

## Changed files

- `Reference docs/Caster binary/F347.evidence.md` (new: merged evidence and ledgers)
- `Reference docs/Caster binary/F347.flow.svg` (new: flow visualization)
- `Reference docs/Engine verification evidence.md`: D40 questions 1 and 2 now point to F347; the caller, `CombatSpellEffect` and caster-identity questions are named as open. Question 3 is unchanged.
- `Reference docs/Caster binary/README.md` (F347 index row)
- `Reference docs/Caster binary/P2.1.reconstruction.md` (the external-tail note points to F347)
- `Reference docs/Caster binary/P2.1.evidence.md` (the two raw `Immunitycheck` fields are now named via F347)
- `Reference docs/Caster binary/F250.2.combat.evidence.md` (its "no distribution inferred" note for `$40495C` now points to F347)
- `TASKS.md` (F347 priority row and body removed; the `#` column is not renumbered, as in F346)
- `.reviews/F347/`: STATUS, packet, continuation, revision addendum, both extractors and the four prompts. Also the six derivations and two reviews under `.derivations/` and `.reviews/`.

## Verification

- `npm run citations`: PASS (539 formulas; provenance tooling 41 assertions).
- `node tools/comment_quotation_check.js`: 507 exact, 24 reflowed, 46 prose, 0 missing.
- `node tools/test_list_audit.js`: every test accounted for in both directions.
- `git diff --cached --check`: clean.
- `npm test`: not run (documentation and evidence only).

## Notes and deferred scope

- **Consequence for the calculator (not changed here).** The calculator's unconditional `MAGIC_IMMUNITY_GATED_CURSES` refusal matches the engine only when the tail runs. That covers every curse the calculator refuses whose group or slot reaches the tail, not only Mind Storm. The calculator has no caster identity, auto-mode or option-8 input, so which side it models is a decision for C03.M and F348, not a binary gap.
- **Candidate filings** (not written to `TASKS.md`):
  - (a) **Binary reconstruction.** What each caller does with a nonzero `ValidUnitSpellTarget` result (`ValidCombatSpellTarget` `$53C8A4`, `Uispell.ValidSpellTargeting` → `$6437E8`), and `CombatSpellEffect`'s handling of a Magic-Immune group-14 target when the tail was skipped. Recommended only if the decision below picks the "tail skipped" side.
  - (b) **Decision.** Which `Immunitycheck` outcome the calculator's starting-state convention assumes. The options are an AI caster (or Targeting Aid on), which keeps today's refusal, or a new input. Recommended: rule it once, in C03.M/F348's closing, rather than add a control.
- The pre-existing working-tree change to `CLAUDE.md` is the user's and was not staged. There are no proposals.

## To close F347

No decision is required for this row: it is finished and deleted. The two candidate filings above go to the sequence closing block:

1. Should the calculator keep assuming the tail runs (AI caster, or Targeting Aid on), so that Magic Immunity keeps refusing these curses? **Recommendation: yes**, as a ruling recorded with C03.M/F348, since the calculator states no caster.
2. Should the caller/`CombatSpellEffect` reconstruction in filing (a) be filed? **Recommendation: no**, unless question 1 is answered no.
