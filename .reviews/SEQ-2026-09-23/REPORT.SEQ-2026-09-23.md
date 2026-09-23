# Sequence 2026-09-23 — TASKS rows 1–10

Requested: "execute subtasks 1-10". One background agent per row, sequentially. F346 and F347 ran
Method B (Claude Opus 5.5 medium + GPT-5.6 Sol medium); the rest ran Method C. Brief:
[SEQ-2026-09-23-brief.md](../SEQ-2026-09-23-brief.md). Flow page:
[SEQ-2026-09-23-flow.html](SEQ-2026-09-23-flow.html).

| Row | Outcome | Commit | Report |
|---|---|---|---|
| F346 Chaos Channels writer, admission, hook order | finished | `a1fab91` | [REPORT.F346.md](../F346/REPORT.F346.md) |
| F347 `ValidUnitSpellTarget` tail, `Random` range | finished | `8c5edc7` | [REPORT.F347.md](../F347/REPORT.F347.md) |
| E02.a Doom Mastery starting input | finished (decision pending) | `90c35ee` | [REPORT.E02.a.md](../E02.a/REPORT.E02.a.md) |
| C04.M Chaos Channels, modern | **partial**, open | `2ac8965` | [REPORT.C04.M.md](../C04.M/REPORT.C04.M.md) |
| C01.M.b Invisibility, modern | **partial**, open | `a718c03` | [REPORT.C01.M.b.md](../C01.M.b/REPORT.C01.M.b.md) |
| C01.M.c Magic Immunity, modern | **partial**, open | `17df578` | [REPORT.C01.M.c.md](../C01.M.c/REPORT.C01.M.c.md) |
| F348 modern curse handler defects | **partial**, open | `c0c1141` | [REPORT.F348.md](../F348/REPORT.F348.md) |
| C03.M mental/Warp curses, modern | **partial**, open | `34ad2ce`, `1d04414` | [REPORT.C03.M.md](../C03.M/REPORT.C03.M.md) |
| C10.d.M Mystic Surge, modern | finished | `3504900` | [REPORT.C10.d.M.md](../C10.d.M/REPORT.C10.d.M.md) |
| F314 DOS cast-handler loops | finished | `235143f` | [REPORT.F314.md](../F314/REPORT.F314.md) |

Finished rows were deleted from `TASKS.md` in their own commits. The five partial rows stay open;
each names what remains.

## Validation

Coordinator's `npm test` at `5fdd36c` (after the last calculator commit), exit 0: quotations 522
exact / 22 reflowed / 46 prose / 0 missing; presets 1,396 fixtures, 5,552 comparisons; node unit
checks 50,516 assertions, all passed; citations and provenance passed. F346, F347 and E02.a changed
evidence only and ran the documentation checks. Paused UI suites 5–12 were not run, so the changed
tooltips (C04.M) and published abilities are unvalidated on the page.

## Process notes

- The installed default Claude Code (2.1.278) rejects `claude-opus-5-5`. The Method B rows passed
  `--launcher` pointing at the installed 2.1.280 (recorded in the brief); no model was substituted.
- The GPT derivation agents noted that the project `CLAUDE.md` was not in their evidence-only
  directory; the prompts carried the rules instead.
- Subagent report writes are refused, and background transcripts did not always contain the final
  answer, so the coordinator saved several reports from the completion notices. Those saves are the
  agents' text unchanged apart from HTML entities (`&gt;`) decoded.
- Mid-sequence rules added to the brief: the pending `Immunitycheck` decision (after F347) and the
  unreconstructed single-spell admission arms (after C01.M.b). Both keep dependent cells flat rather
  than choose a side or guess a gate.
- Uncommitted in the working tree: your `CLAUDE.md` edit (Opus 5 → 5.5), and its `PROPOSALS.md`
  entry, which you can now delete. No agent added a proposal.

## To close the sequence

**The pending ruling**

1. `Immunitycheck`: should the calculator assume `ValidUnitSpellTarget`'s unit-target tail runs (an
   AI caster, auto combat or Targeting Aid on), so that calculated Magic and Illusion Immunity refuse
   the curses that reach it? The calculator states no caster, so it has to pick one side. If yes,
   F348's Warlord Weakness cell and C03.M's Mind Storm cell each become a small change (refuse
   instead of halting, then qualify), and F347's filing (a), the caller/`CombatSpellEffect`
   reconstruction, is not needed. Recommendation: **yes**.

**Accept the finished work and its rulings**

2. Accept E02.a's decision: stated `cc*` marks carry the base CoM2 Doom Mastery creation record, with
   no Doom Mastery control and no deviation? Recommendation: yes.
3. Keep the request-order moves C04.M made: base CoM2 Chaos Channels first, ahead of Destiny;
   Warlord Chaos Channels after Spirit Link, then before Destiny; outcome rank Defense, Fire Breath,
   Flight? Recommendation: yes.
4. Refuse a marked Chaos Channels outcome the helper excludes (Breath on a fire-breather or ranged
   unit, Flight on a flyer) rather than substitute the redraw's outcome? Recommendation: yes.
5. Retire the fixture claim "the modern Breath block adds rather than assigns" as unreachable from
   the modelled origins (C04.M)? Recommendation: yes.
6. Accept E02.a question 3 as settled for the overland neighbours, with the Destiny pair excluded
   (C04.M)? Recommendation: yes.
7. Count C10.d.M as finished although Warlord Mystic Surge beside a Chaos Channels outcome stays
   flat, and keep Mystic Surge after Focus Magic and before Bless in both modern chains?
   Recommendation: yes.
8. Keep C01.M.b and C01.M.c open until their [62] and [69] arms are reconstructed, instead of
   qualifying the casts now with the arms named as gaps? Recommendation: yes.
9. Keep F348's local `handlerAdmits` parameter (also used by C03.M) instead of restructuring every
   curse body; F279.5 deletes it with the flat path? Recommendation: yes.
10. Accept the over-reach of the shared Magic Immunity source test (Sancta Basilica checked by mark
    alone, Illusion Immunity not predicted), which sends some decidable Warlord Weakness and Mind
    Storm cards flat (F348, C03.M)? Recommendation: yes.
11. Leave F314's mixed modern/DOS loops unsplit for now, and add a one-line note to C01.a.D, C01.b.D,
    C01.c.D, C07.d.D and C04.c.D to use `installDosCast(s)` when next touched? Recommendation: yes.
12. Amend F350's text: it now owns 11 of the Hierophany strip's clears, since Illusion and Magic
    Immunity moved to `d:hierophany:immunities` (C01.M.c)? Recommendation: yes.
13. Attach C03.M's note to the row that qualifies Marionette: re-expect
    `marionetteRegionBGrantDoesNotRefuseMindStormWarlord` (0.800 → 2.000 expected) when its cells
    go native? Recommendation: yes.

**New rows to file** (not written to `TASKS.md`; you add them)

14. **Binary reconstruction (Method B):** the 27 single-spell arms of `ValidUnitSpellTarget`
    (`$0053DD37..$0053E5FF`, 402 instructions, one packet), including [62] `$0053E4CC..$0053E501`,
    [69] `$0053E2A4..$0053E2D9` and [229] `$0053DF8B..$0053DFC0`. It unblocks C01.M.b, C01.M.c and
    C04.M's Destiny pair. Place before those rows. Recommendation: **yes**.
15. **Faithfulness:** after 14, re-check the eight already-qualified modern admissions whose own
    arm was never reconstructed (slots 2, 41, 44, 93, 99, 131, 164, 229). Recommendation: yes.
16. **Faithfulness:** model `CombatSpellEffect`'s Stoning (`$5C9BBB`) and Death (`$5C9CA5`) guards
    in the modern curse admission; today modern Black Sleep is admitted on Death-Immune and Undead
    targets, which the engine refuses either way (F348). Recommendation: yes.
17. **Decision:** Warlord Doom Mastery (and Chaos' Blessing): an input, or a ruling that it is
    always absent, including how OLSpell's malformed `IF` line behaves. Covers C04.M item 8 and
    C10.d.M's flat pair. Recommendation: yes, low priority.
18. **Decision:** how a base CoM2 roster template that flies is represented for the Chaos Channels
    Flight exclusion (template-only `flying` field, or keep refusing) (C04.M). Recommendation: yes.
19. **Faithfulness:** stop `applyUndeadImmunities` re-adding Illusion Immunity after the Warlord
    Hierophany strip (C01.M.c). Recommendation: yes, low priority.
20. **Faithfulness:** Warlord Midget Submarine's creation-time `EncInvisibility`
    (`CreateUnit.CAS`:233-235) is missing from roster unit 361 (C01.M.b). Recommendation: yes, low
    priority.
21. Not recommended: F346's `@Scripts@Run` after `$590B60` and combat caller `$5CB1A1`
    reconstructions (E02.a found neither affects a result), and F347's caller reconstruction unless
    question 1 is answered no. Recommendation: **no**.
