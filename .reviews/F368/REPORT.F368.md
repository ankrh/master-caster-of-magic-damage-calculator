# F368 report: the single-spell arms of modern `ValidUnitSpellTarget`

**Outcome: finished.** Commit `83d01df` on `main`. The TASKS row and its body are deleted in that commit. No calculator code changed. Method B ran completely, with no model substitution: packet, derivations, a shared continuation, reciprocal reviews, fresh revision sessions, and my merge.

## Deliverables
- Merged evidence: `C:\AI projects\master-caster-of-magic-damage-calculator\Reference docs\Caster binary\F368.evidence.md`.
- Flow diagram: `C:\AI projects\master-caster-of-magic-damage-calculator\Reference docs\Caster binary\F368.flow.svg`. It shows every arm in execution order, marks which record layer each one reads, and names the calls into `Iscombat`, `CanHealNaturally`, `SpellIDToUnitEnchantment` and `ExpToLevel`. Nothing in it is scheduled for removal.
- Packet: `.reviews/F368/packet.md`, 778 instructions, rebuilt by `extract_packet.py`.
- Continuation: `.reviews/F368/continuation.md`, 393 instructions, rebuilt by `extract_continuation.py`. The total of 1,171 is within the 1,800 limit.
- The packet's inputs:
  - **Binary:** `Caster.exe`, SHA256 `3cc24227…af8d1e`. The packet also records the hash of each extent.
  - **Extents:**
    - `ValidUnitSpellTarget` `$0053DB78..$0053E5FF`, complete with nothing elided.
    - `Iscombat` and `CanHealNaturally`, complete.
    - The `ExpToLevel` loop in `GameInitialize`.
    - The continuation: `Game.Max`, the spell-table loader blocks for `+$2C`, `+$90`, `+$50` and `+$55..+$5D`, and the `spells.ini` sections for all 21 gated spells in both builds.
  - **Context:** `F347.evidence.md` was supplied as context only. The target arms reached the agents only as disassembly.
- Index and dossier updates:
  - New F368 row in `Caster binary/README.md`.
  - `P2.1.reconstruction.md`: each gate line now points to where its body is reconstructed.
  - `Engine verification evidence.md`: the E02.a condition and the C04.M "Destiny admits a Chaos-Channelled unit is unknown" bullet are marked resolved.

## Runs
Every run used Claude `claude-opus-5-5` at medium effort or GPT `gpt-5.6-sol` at medium reasoning. Log files sit beside each output.

| Run | Session | Output | Logs |
|---|---|---|---|
| Claude derivation | `16771241-185b-48b7-8781-d00ace4872cf` | `.derivations/F368.Claude.md` | `.1lgpon4x.result.json`, `.d0cveuqu.stderr.log` |
| Claude continuation | same session | `.derivations/F368.Claude.continued.md` | `._n1bw54p.result.json`, `.11m2xhnp.stderr.log` |
| Claude review of GPT | same session | `.reviews/F368.review-of-GPT.md` | `.dojn_gze.result.json`, `.jj03k24n.stderr.log` |
| Claude revision (fresh) | `99ea11bd-f879-4261-8efb-e37c4842af91` | `.derivations/F368.Claude.revised.md` | `.xj9z4_xz.result.json`, `.21a6d07p.stderr.log` |
| GPT derivation | `01a0cf8b-59ae-7c63-be55-ae113e5675ed` | `.derivations/F368.GPT.md` | `.transcript.log` |
| GPT continuation | same session | `.derivations/F368.GPT.continued.md` | `.transcript.log` |
| GPT review of Claude | same session | `.reviews/F368.review-of-Claude.md` | `.transcript.log` |
| GPT revision (fresh) | `01a0cfa2-970a-7931-a056-2459af59dee1` | `.derivations/F368.GPT.revised.md` | `.transcript.log` |

Status file: `.reviews/F368/STATUS.F368.md`.

## What the binary shows
Both revised derivations agree on every item below. I checked the key stores against the packet myself.

**The counts from C01.M.b hold.**
- `$0053DD31..$0053E5FF` has 28 arms gated by a constant spell id, covering 21 spell ids.
- F347 elided 27 of them (every arm except spell 89's). Those 27 bodies hold 402 instructions and cover 20 slots.
- The row lists 20 slots against 27 arms because some slots have several arms:
  - 173 (Lycanthropy) has 6 arms: five adjacent, one separate.
  - 93 (Chaos Channels) has 2, separated.
  - 68 (Stasis) has 2, adjacent.
- The three named body ranges are exact: [62] `$0053E4CC..$0053E501`, [69] `$0053E2A4..$0053E2D9` and [229] `$0053DF8B..$0053DFC0`.

**One correction to the row text.** F346 had already reconstructed both spell-93 arms. F368 re-derived them independently and got the same result. So only 25 of the 27 arms had never been reconstructed.

**The three named arms.** Each refuses when one byte in `BaseUnits` is set:

| Spell | Refused when | Code |
|---|---|---|
| [62] Invisibility | `BU.invisible` (`+$D5`) | −7 `SPTAlreadyHasAbility` |
| [69] Magic Immunity | `BU.magicimmunity` (`+$C6`) | −7 `SPTAlreadyHasAbility` |
| [229] Destiny/Apotheosis | `BU.createoutpost` (`+$D4`) | −37 `SPTNoSettlers` |

- [69] reads the same byte that Resist Magic [41] reads, but [41] returns a different code (−9).
- For [229], the later general enchantment arm overwrites the −37 with −6 when base enchantment flag [57] is set. The general arms for ownership, `BU.Fantastic` and `BU.ishero` (with `NonHero=True`) also apply to it.
- Chaos Channels writes none of the bytes that Destiny's admission reads. That settles the C04.M/E02.a condition.

**How the result is decided.** Every arm writes its code and carries on; nothing returns early. The last refusal that fires is the one returned. The tail check is chosen only for spells 5, 68, 89, 73 and 172. For the other 16 ids, the value reached at `$0053E5FF` is final. The per-spell write order is tabled in the evidence file.

**Warlord.** Warlord uses the same `Caster.exe`. Every INI value these arms read is identical in both builds, so the reconstruction covers Warlord completely. [229] is named Apotheosis there but goes through the same arm with the same values. A text search found no Warlord `.CAS` script that returns an `SPT*` refusal code; that is a lead, not a proof.

**Oddities, as the bytes show them:**
- Resist Elements tests the unit *index* against 81 and reads no record field.
- For a caster with `w > 0`, Regeneration refuses every unit whose base regeneration is 0 or more.
- Possession applies the same `U.Fantastic` test twice.
- Sibling arms read `Fantastic` from different layers: base in some arms, calculated in others.
- Heroism's threshold is 180 (`ExpToLevel[4]`), under stated loader conditions.

**Disagreements.**
- Review found one defect: the GPT derivation gave −9 for spell 69, but the store writes −7.
- Review also found one over-claim: that one Stasis arm can overwrite the other. The two arms are mutually exclusive through `Iscombat`, provided `CombatPlane` does not change between the two calls.
- Both findings were adopted in revision.
- One difference survives, and nothing depends on it: the implied range of `maxmaxitempowers`. I decided it from anchored offsets.

**Left unproven:**
- The loader conditions: how the opaque INI readers behave, and whether a cached `Spells.dat` replaces the INI load.
- The conditions behind `ExpToLevel[4] = 180`, including who writes `Maxlevel` and `MaxNormalLevel`.
- Who writes `CombatPlane`.
- What each caller does with a nonzero result.

## Validation
- `npm run citations`: PASS.
- `node tools/comment_quotation_check.js`: 0 missing.
- `node tools/test_list_audit.js`: every test accounted for.
- `git diff --check`: clean on my files. The only warning is in the user's uncommitted `PROPOSALS.md`, which I did not touch.
- `tools/verify_derivation.py` on `F368.evidence.md` over `0x53DD31..0x53E5FF`: the ledger is contiguous and 0 of 72 branches and 4 calls are unaccounted for.
- `npm test` was not run, because the change is documentation and evidence only.

## Filings (not written to TASKS.md)
None. F369, C04.M, C01.M.b and C01.M.c already carry the consumers of this evidence. Their row text still says "Needs F368" or "blocked on F368", which is now satisfied.

## To close F368
1. Should F369's list of slots to re-check (2, 41, 44, 93, 99, 131, 164, 229) now point to `Caster binary/F368.evidence.md` rather than C01.M.b's measurement? Recommendation: yes. Whichever agent runs F369 can do this without a separate row.
2. Does anything else need your decision? No.
