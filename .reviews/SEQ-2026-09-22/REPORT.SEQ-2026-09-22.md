# Sequence 2026-09-22 — C06.M.c, C06.M.d, G08, C12.M, T01

All five rows finished under Method C, one background implementation agent each, and all five
rows have been deleted from `TASKS.md`. Brief: [SEQ-2026-09-22-brief.md](../SEQ-2026-09-22-brief.md).

| Row | Commit | Report |
|---|---|---|
| C06.M.c Warlord Revenant | `8fe8c44` (report `14b22ab`) | [REPORT.C06.M.c.md](../C06.M.c/REPORT.C06.M.c.md) |
| C06.M.d Warlord Vampirism | `3435343` | [REPORT.C06.M.d.md](../C06.M.d/REPORT.C06.M.d.md) |
| G08 modern scripted grants | `fc12ad0` | [REPORT.G08.md](../G08/REPORT.G08.md) |
| C12.M modern identity/conversion casts | `287e871` | [REPORT.C12.M.md](../C12.M/REPORT.C12.M.md) |
| T01 Lava Smelter and Hillfort | `d5aade4` | [REPORT.T01.md](../T01/REPORT.T01.md) |

Visualization: [sequence-flow.html](sequence-flow.html) (the five per-row diagrams with the
F279.5-owned flat path highlighted).

## Final validation (coordinator, after `d5aade4`)

`npm test`: 0 missing quotations; presets 1,347 / 5,356 moment / 26,940 category comparisons, all
passed; node unit checks 49,183 assertions, all passed. `node tools/test_list_audit.js` passed.
Paused UI suites 5-12 not run, so page-side changes (Inner Power and Rebuild tooltips, Hillfort's
new key, newly published abilities) are unvalidated. No `PROPOSALS.md` entries were added.

## Candidate filings (not written to TASKS.md)

1. **Other** — factor the modern group-1 admission check (owner + occupied overland/combat source),
   now inline in more than ten handlers, into one helper. Recommend: file.
2. **Other** — `cast_execution.js` states the Warlord overland keys twice (`overlandRequested` and
   `modernOverlandCastKey`); adding a key to one only makes fixtures throw. Recommend: file (single
   source of truth).
3. **Faithfulness** — the combat-only (`if not B.incombat`) skip G08 found for Breakthrough also
   covers Prayer, High Prayer, Blazing March and Mass Invisibility; no published number moves today.
   Recommend: file, low priority.
4. **Other** — Breakthrough's `melee` and `meleeDef` options are the same engine state; make it a
   checkbox with a stated migration of the retired value. Recommend: file.
5. **Documentation** — Warlord per-recalculation steps say "Destiny" while the slot-229 clears say
   "Apotheosis"; and the Rust tooltip's "Not modeled: loss of permanent enchantments" is stale on the
   native path. Recommend: file together as one tooltip/label pass.
6. **Other** — `tools/preset_vacuity_sweep.js` fails to load (`MODULE_NOT_FOUND`); the
   `control:<key>` origin producer form is now unused. Recommend: file as one cleanup.

## To close the sequence

1. C06.M.c: accept Revenant's Regeneration writes left unmodelled (Regeneration is a non-goal, no roster input)? Recommendation: yes.
2. C06.M.c: keep the ruling that Undead is attempted before Revenant? Recommendation: yes.
3. C06.M.d: accept the `UnitCalcPre.CAS:68-78` overland-flag toggle left unmodelled (`OVERLANDACTIVEPLAYER` unsourced; only a recast reads it)? Recommendation: yes.
4. C06.M.d: keep overland Vampirism ahead of the combat Undead request in the chain? Recommendation: yes.
5. G08: keep Blazing Eyes/Chaos Embrace as a per-card "one copy reaches this unit" checkbox? Recommendation: yes.
6. G08: accept tactical combat taken as given for Inner Power's Mountaineer arm? Recommendation: yes.
7. C12.M: accept reversing F23's Rebuild assertion (a rebuilt non-hero is immune to Cause Fear)? Recommendation: yes.
8. C12.M: accept that Rebuild removes Clergy on the native path? Recommendation: yes.
9. T01: accept Hillfort's re-key to a calculated `d:hillfort` write and deletion of the unsourced permanent `immunities:missileImmunity:marked` step? Recommendation: yes.
10. T01: accept that an admitted Rust removes a Lava Smelter Fiery Blade on the native path? Recommendation: yes.
11. File candidate filings 1-6 above into `TASKS.md` with their categories? Recommendation: yes for 1, 2, 5 and 6; yes at low priority for 3; yes for 4.
