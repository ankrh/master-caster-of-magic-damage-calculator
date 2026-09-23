# Sequence 2026-09-22c — TASKS rows 36–55

Two requested batches of ten (rows 36–45, then 46–55), Method C, one background implementation
agent per row, sequentially. Brief: [SEQ-2026-09-22c-brief.md](../SEQ-2026-09-22c-brief.md).
Flow page: [SEQ-2026-09-22c-flow.html](SEQ-2026-09-22c-flow.html).

| Row | Outcome | Commit | Report |
|---|---|---|---|
| F340 T02 race/type-id rulings | finished | `c49094e` | [REPORT.F340.md](../F340/REPORT.F340.md) |
| F341 Fantastic units not city-built | finished | `a90d110` | [REPORT.F341.md](../F341/REPORT.F341.md) |
| F343 roster terrain flags | finished | `abf5708` | [REPORT.F343.md](../F343/REPORT.F343.md) |
| T04 engineering/attribute grants | finished | `444ed39` | [REPORT.T04.md](../T04/REPORT.T04.md) |
| T05 weapon/military training | finished | `b187181` | [REPORT.T05.md](../T05/REPORT.T05.md) |
| T06 late engineering/support | finished | `dbd444c` | [REPORT.T06.md](../T06/REPORT.T06.md) |
| G07.a army grants | finished | `1d0fee9` | [REPORT.G07.a.md](../G07.a/REPORT.G07.a.md) |
| G07.b temporal/strip state | finished | `92b6772` | [REPORT.G07.b.md](../G07.b/REPORT.G07.b.md) |
| G07.c disease/battlefield | finished | `946465d` | [REPORT.G07.c.md](../G07.c/REPORT.G07.c.md) |
| C14.a offensive grants | finished | `0599475` | [REPORT.C14.a.md](../C14.a/REPORT.C14.a.md) |
| C14.b late stat/venom | finished | `171e481` | [REPORT.C14.b.md](../C14.b/REPORT.C14.b.md) |
| C15 Divine Protection | finished | `f4588b9` | [REPORT.C15.md](../C15/REPORT.C15.md) |
| E02.a Doom Mastery boundary | **blocked** (evidence D39) | `f5867a7` | [REPORT.E02.a.md](../E02.a/REPORT.E02.a.md) |
| C04.M Chaos Channels, modern | **blocked** (D39 extended) | `d645394` | [REPORT.C04.M.md](../C04.M/REPORT.C04.M.md) |
| C03.M mental/Warp curses, modern | **blocked** (evidence D40) | `3d8897d` | [REPORT.C03.M.md](../C03.M/REPORT.C03.M.md) |
| E02.b Mystic Surge boundary | finished (decision pending) | `d88dd9a` | [REPORT.E02.b.md](../E02.b/REPORT.E02.b.md) |
| C10.d.M Mystic Surge | **not run**: needs the E02.b deviation ruling and C01.M | — | — |
| F314 DOS handler loops | **not run**: needs the C10 group closed | — | — |
| F332 overland cast keys | finished | `0100fff` | [REPORT.F332.md](../F332/REPORT.F332.md) |
| F333 group-1 admission helper | finished | `1eadeb2` | [REPORT.F333.md](../F333/REPORT.F333.md) |

## Validation

Last full `npm test` at `1eadeb2` (F333, exit 0): citations PASS; provenance 539 formulas (458
verified); quotations 0 missing; presets 1,372 fixtures, 5,456 comparisons; node unit checks
50,107 assertions, all passed. Commits after it are reports only. The coordinator also ran the full
suite at `0599475` (C14.a), where the agent had only re-run the unit checks: exit 0. Paused UI
suites 5–12 were not run, so the three new Warlord ability controls (F343) and the changed tooltips
are unvalidated on the page.

## Process notes

- The harness refuses subagent writes of `REPORT.<ID>.md`. From G07.a on, agents returned their
  reports and the coordinator saved them. Those saved reports are condensed, not verbatim; each says
  so in its header. A contract proposal to match this practice is in `PROPOSALS.md`.
- `npm test` now often exceeds the 600 s foreground ceiling (the unit checks); agents used
  `AGENT_WORKFLOW.md`'s background exception, one run at a time.
- `PROPOSALS.md` has two uncommitted entries: E02.b's Mystic Surge deviation and the report-writing
  proposal.

## To close the sequence

**Accept the finished work**

1. Accept the qualified native domains and named flat-path refusals of F340, F341, F343, T04, T05,
   T06, G07.a, G07.b, G07.c, C14.a, C14.b and C15, as each report states? Recommendation: yes.
2. Accept the number-moving changes towards the scripts? These are:
   - Altar of the Moon custom fixtures moved to type-id matching (F340).
   - Pillar Lucky on Fantastic 2.000 → 2.400, and Malnourished no longer hitting Fantastic units (F341).
   - Artificer refused on Fantastic; the Pneuma Reactor Life Steal fix (T04).
   - Lightning Blade's Barbarian gate (T05).
   - Psycho Converter level: `psychoForceWarlord` 2.850 → 3.050 (T06).
   - Angelic Guardians on Spirit-Linked Fantastic units (G07.a).
   - The Zeal+Blaze and Zeal+Hierophany order fixes (C14.b).
   - Divine Protection refused on Fantastic units (C15).

   Recommendation: yes.
3. Keep the three new Warlord ability controls (Forester, Mountaineer, Water Walking) and the CoM2
   generator alignment (F343)? Recommendation: yes.
4. Accept the native hover-chain fix `modernCreationHoverTrace` (T05) and the tooltip corrections
   (T04, T06, G07.b, G07.c, C14.b, C15)? Recommendation: yes.
5. Record Berserk's and Zeal's unit-charge routes, and Shadow Strike / Venom / Colossal Strength /
   Divine Protection's combat-only arm, as UNVERIFIED carrier gaps rather than Method B tasks
   (C14.a, C14.b, C15)? Recommendation: yes.
6. Keep each caller's admission-read order in F333's helper, and leave `CastingLocation=5` out of
   F332's predicate? Recommendation: yes to both.

**Rulings**

7. Model the generic unit's conversion to the training-city race (F340 Q1)? Recommendation: no; it
   needs a city-race input.
8. Extend the generic-unit ruling to Pillar of Faith (native), but not Military Workshop, whose
   ranged branch reads the converted race (F340 Q2)? Recommendation: yes.
9. Keep two unique buildings on one generic card on the flat path (F340 Q3)? Recommendation: yes.
10. Treat the own-side Great Unbinding exemption as unmodelled (G07.b)? Recommendation: yes.
11. Mystic Surge (E02.b): merge the deliberate-deviation proposal in `PROPOSALS.md` and implement
    option A in C10.d.M (mark, fixed package and deterministic tails; draw loop writes nothing)?
    Recommendation: yes.
12. Mystic Surge: effects marked beside it stay ordinary requests, never its draws (option B
    rejected)? Recommendation: yes.
13. Mystic Surge: record option C (exact mixture over draws) under "Decided against", via a
    proposal? Recommendation: yes.
14. Merge the report-writing proposal in `PROPOSALS.md` (subagents return the report; the main
    agent saves it)? Recommendation: yes.

**Priority-list order (CLAUDE.md T-3)**

15. Move C03.M and C10.d.M below C01.M.b and C01.M.c, which both depend on? Recommendation: yes.
16. Keep E02.a, C04.M and C03.M open and blocked behind the new Method B rows (items 17–18), and
    withdraw E02.a's "let C04.M proceed with its cast part", which C04.M disproved? Recommendation:
    yes.

**Proposed new rows** (category, recommendation)

17. Binary reconstruction: `@Spells@ChaosChannelsEffect` `$5C4070..$5C4326`, plus the spell-93
    admission body `$0053E37E..$0053E40F` and the `SpellEffect` → `OverlandSpellEffect` hook span.
    CoM2 1.05.11, one packet, placed before E02.a / C04.M / C03.M (E02.a, C04.M). Recommendation: yes.
18. Binary reconstruction: `ValidUnitSpellTarget` tail from `$0053E65A` for groups {13,14,16} and
    slots {5,68,89}, plus `$40495C`'s output range; placed before C03.M (C03.M). Recommendation: yes.
19. Faithfulness: modern curse admission reads Magic and Illusion Immunity from the calculated
    record, including the Undead illusion immunity and the Warlord Hierophany strip. Folded into
    C01.M.c's scope (C03.M). Recommendation: yes.
20. Faithfulness: two defects found in already-migrated modern curse handlers. Warlord Weakness
    refuses a Magic-Immune target that group 14 does not refuse in the reconstructed code, and the
    C02 handler reads Magic Immunity from the permanent record instead of the calculated one
    (C03.M). Recommendation: yes; narrow the Weakness domain until item 18 lands.
21. Faithfulness: the "Mystic Surge drew" input, split into four rows: control/saved-state design;
    arms with native carriers; new carriers; and the CC / Warp Resist / Animated arms (E02.b).
    Recommendation: yes.
22. Binary reconstruction (small): bind `$708914` to the `MysticSurgeScript` handle (E02.b).
    Recommendation: yes.
23. Faithfulness: move Temporal Twist, Tactician and the Hierophany strip into ordered chain steps.
    This fixes Tactician's First Strike under Hierophany; Zeal is already done (G07.b F-a as
    narrowed by C14.b). Recommendation: yes.
24. Faithfulness: carry Warlord `UNITS.INI` Custom2 as a Lord of Storm ability read at
    `d:hurricane`, and delete G07.c's stop-gap id list (G07.c A). Recommendation: yes.
25. Faithfulness, low: a Goblin Poxbearers card on either side implies Goblin Pox (G07.c B).
    Recommendation: yes.
26. Faithfulness, low: the Warlord heavy-unit Flying → Thrown +1 block (G07.c C). Recommendation: yes.
27. Faithfulness: the racial-building and Fantastic rulings applied to Altar of the Sun and Alumni
    of Academy. F243 is closed, so this is a new row (F340 A, F341 B). Recommendation: yes.
28. Faithfulness, small: narrow T03's "Wild game on a generic card" refusal to type 37 (F340 Q4).
    Recommendation: yes.
29. Decision: an Obsolescence Rearmament input, or a ruling that the fresh-unit convention excludes
    the end-of-turn upgrade pass. This covers T04's refusals 1–3 and T06's refusal (T04 filing 1).
    Recommendation: yes.
30. Faithfulness: Destiny on an already-Fantastic card differs between the native and flat paths
    (T04 filing 2). Recommendation: yes.
31. Faithfulness: complete the native hover chain for between-pass permanent packages and DOS
    `persistent` writes (T05 filing 3). Recommendation: yes.
32. Faithfulness, low: Explosive +2 ranged on a unit with no ranged attack; the Sapiens-label
    overwrite in T02's unique buildings (T05 filings 1–2). Recommendation: yes.
33. Other: one named "city-built" predicate replacing the three spellings of the permanent
    Fantastic read (single source of truth; T04–T06 have now added their gates) (F341 Q3).
    Recommendation: yes.
34. Other, low: one helper for the engine-level conversion `levelRankOf + 1`, now written at the
    Soul Flay and Psycho Force sites (T06). Recommendation: yes.
35. Binary reconstruction, low: the CAS `%R` tie-rounding rule (Beat of Swiftness) (G07.a).
    Recommendation: yes.
36. Faithfulness, low: the Air Support Doctrine summon, so a drone reads non-Fantastic for the
    Pillar and Lava grants (F341 A). Recommendation: yes.
37. Faithfulness, low: a Water Walking enchantment control, a Clairvoyance global and a Baray city
    control (F343 A–C). Recommendation: yes.
38. Documentation: whether both wizards can hold Great Unbinding (G07.b F-b). Recommendation: no.
39. Faithfulness: base CoM2 Sanctify [138]'s modelled effect (F332). Recommendation: no, unless the
    base cast roster is to be audited.
40. Other: a shared runtime-row assertion helper (F333). Recommendation: no for now.
41. Faithfulness: model the generic city-race conversion (F340 B). Recommendation: no; it follows
    item 7.
