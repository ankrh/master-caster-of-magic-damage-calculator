# Sequence 2026-09-24 — the next ten TASKS rows

Requested: "start executing the next 10 tasks items". One background agent per row, sequentially.
F313 ran Method B (Claude Opus 5.5 medium + GPT-5.6 Sol medium); the rest ran Method C. Brief:
[SEQ-2026-09-24-brief.md](../SEQ-2026-09-24-brief.md). Flow page:
[SEQ-2026-09-24-flow.html](SEQ-2026-09-24-flow.html).

| Row | Outcome | Commit | Report |
|---|---|---|---|
| F374 bracket rule for unbalanced `IF` | finished (proposal) | `dd79255` | [REPORT.F374.md](../F374/REPORT.F374.md) |
| F375 Warlord `SChaosChannels` arm | **blocked**: needs the F374 proposal merged | — | — |
| F376 modelled unbalanced lines | **blocked**: needs the F374 proposal merged | — | — |
| F377 modern Mislead/Liability immunities | finished | `315db40` | [REPORT.F377.md](../F377/REPORT.F377.md) |
| F313 Haste cast's store, both families | finished | `46587dc` | [REPORT.F313.md](../F313/REPORT.F313.md) |
| F338 globals-frame census | finished | `9ad3f12` | [REPORT.F338.md](../F338/REPORT.F338.md) |
| F339 Blazing Eyes / Chaos Embrace to globals | finished | `c2a4325` | [REPORT.F339.md](../F339/REPORT.F339.md) |
| U02 matrix global availability | finished | `7e168ef` | [REPORT.U02.md](../U02/REPORT.U02.md) |
| F350 strike-flag group to ordered steps | finished | `d2e9a36` | [REPORT.F350.md](../F350/REPORT.F350.md) |
| F351 Lord of Storm roster ability | finished | `e4e3b59` | [REPORT.F351.md](../F351/REPORT.F351.md) |

Each report is saved in its own commit after the row's commit. The eight finished rows were deleted
from `TASKS.md` in their own commits; F375 and F376 stay open.

## Validation

Coordinator's `npm test` at `7b95538` (after the last row), exit 0: citations pass; provenance 548
formulas (463 verified, 85 unverified); quotations 528 exact / 23 reflowed / 46 prose / 0 missing;
presets 1,425 fixtures, 5,668 comparisons; node unit checks 50,992 assertions, all passed.
`node tools/test_list_audit.js`: every test accounted for. `git diff --check` clean apart from
`PROPOSALS.md`. The paused UI suites 5–12 were not run. So none of these has been checked on the
page: F339's new global box, its saved-state and share-link migration, U02's matrix drawer, and
the changed tooltips (F377, F339, F351).

## Process notes

- Subagent transcript files were empty, so the coordinator saved each report from the agent's
  final answer.
- Uncommitted in the working tree: `PROPOSALS.md`, holding F374's proposal (and a stray blank line
  that was there before the sequence).

## To close the sequence

**Contract**

1. Merge F374's proposal into CLAUDE.md? The rule: supply each missing `)` before `THEN`, and ignore
   an extra final `)`. It gives the evident intent on 41 of 42 lines; the misfit
   (`EndofCombat.CAS`:829) is not modelled. This unblocks F375 and F376.
   Recommendation: **yes**.

**Accept the finished work and its choices**

2. F377: one shared `MODERN_MISLEAD_SPELL` record for both builds, and the flat fallback's missing
   refusal left to F279.5? Recommendation: yes.
3. F313: close the modern half by joining existing reconstructions, and leave Warlord's overland
   Haste route (`$5C47E4 → $5C4CF9`) as a note? Recommendation: yes.
4. F338: accept the census as finishing the row, with Pillar of Faith's range (0..11) and floor
   stated but not bounded? Recommendation: yes.
5. F339: the holder count (0–14) replaces G08 decision 1's per-card checkbox? No recorded ruling on
   that decision was found. Recommendation: yes.
6. F339: old ticks on either card migrate to one holder, so a Chaos creature on the unticked side
   now also gets Doom Gaze? Recommendation: yes.
7. F339: keep the fixed label "Blazing Eyes / Chaos Embrace holders" until the UI suites resume?
   Recommendation: yes.
8. U02: a saved matrix row for a global the version withholds is kept, hidden and read as off?
   Recommendation: yes.
9. F350: Fiery Fury's First Strike and Combat Discipline's Negate First Strike moved into the chain
   too, because otherwise two faithful results regress? Recommendation: yes.
10. F350: Hierophany's five movement clears stay unwritten (no reader), and the Tactician gate keeps
    its mark-only reading until F376? Recommendation: yes.
11. F351: Lord of Storm backed by `MASTER.CAS`/`UNITS.INI` without a reconstructed `GETSTAT`
    selector-100–119 dispatch, the same standard as F251.3's Custom19? Recommendation: yes.

**TASKS.md upkeep** (not edited by the agents)

12. Change F375/F376's "Needs F374" to "Needs the F374 ruling merged", or delete the wording once
    you merge? Recommendation: yes.
13. Drop U02 from F279.5a's and F279.5d's dependency wording now that it is done, keeping .5a's check
    that the ten withdrawn cells stay unoffered? Recommendation: yes.
14. Fix the dead `.reviews/SEQ-2026-09-18/LEDGER.md` pointer in the "Filed out of the rows 1-20
    sequence" paragraph (F313)? Recommendation: yes.
15. Correct F372's text: Undead re-adds Death, Cold and Illusion Immunity after the strip (not only
    Illusion), Animated re-adds Weapon Immunity, and drop "or F350" (F350)? Recommendation: yes.

**New rows to file** (not written to `TASKS.md`; you add them)

16. **Other:** Bad Moon, Good Moon and Nature Conjunction move to the globals frame, with a migration
    (F338 filing 1; coordinate with F305). Recommendation: **yes**.
17. **Other:** Spell Ward (CoM2, Warlord) and Realm Ward (CoM1) move to the globals frame as one
    combat-city ward select, with a migration (F338 filing 2). Recommendation: **yes**.
18. **Other:** modern Blur moves to the globals frame as "the tactical defender's army has Blur";
    DOS keeps the card control (F338 filing 3). Recommendation: **yes**.
19. **Decision:** MoM 1.31/1.60 Eternal Night placement. The options are the globals frame, folding
    it into `darkness` with the True Light suppression, or keeping one control (F338 filing 4).
    Recommendation: **yes**.
20. **Faithfulness:** bound `pillarOfFaithRes` to 0..11, fix its tooltip, extend the faith floor to
    Altar of Storm and Altar of the Sun, and retire `pillarOfFaithResistanceUncappedWarlord`.
    Saved states above 11 halt, with no migration (F338 filing 5). Recommendation: **yes**.
21. **Faithfulness:** align the DOS Haste admission (C10.a.D) with the binary's single
    `Combat_Effects & 0x0800` test, and refresh the "store unlocated" comments (F313 filing 1).
    Recommendation: **yes**, low priority.
22. **Binary reconstruction:** Warlord's overland Haste route for slot 77 (F313 filing 2).
    Recommendation: **no** until a modelled result depends on it.
23. **Documentation:** verify `mislead:combatSource` provenance against `$5CA1F0` and its caller chain
    (F377 filing A). Recommendation: **yes**, low priority.
24. **Other:** make the matrix restore check saved values, halting on an out-of-set value, and stop the
    number field accepting out-of-range integers (U02). Recommendation: **yes**.
25. **Other:** retarget or delete `combatDisciplineEliteNegatesFirstStrikeCoM2`, which cannot tell
    First Strike on from off (F350 filing 2). Recommendation: **yes**, low priority.
26. **Other:** drop the unread published `abilities.baseFantastic` (F350 filing 3). Recommendation:
    optional, low priority.
27. **Binary reconstruction (Method B):** the script `GETSTAT`/`SETSTAT` handling of selectors 100–119
    and the recalculation copy of `UnitT.custom`. It would address-back Custom2, 13, 17 and 19
    (F351 filing A). Recommendation: **yes**, low priority.
28. **Documentation:** bring `Stat derivation control census.md`'s definition count and rows up to date
    (Warlord terrain flags, CoM2 Flying, the 228/52 live counts). Reported by F338, U02 and F351.
    Recommendation: **yes**, low priority.
29. **Documentation:** scan statements other than `IF` for unbalanced brackets (F374 filing).
    Recommendation: **no** unless F376 finds a modelled one.
