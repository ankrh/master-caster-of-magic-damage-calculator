# G07.c — Warlord Plague, Hurricane and Pox host

Method C, no reviewer. Category: faithfulness. Commit `946465d`. Saved by the coordinator from the
implementation agent's returned answer (the harness refuses subagent report writes); content is
the agent's.

## Outcome

**Finished.** All three cells run on the native executor on Warlord, alone or combined; three
narrow cases are refused and stay flat. No fixture expectation changed, no number moved.

## Cells and dependencies

Plan G07.c row (`F279.4.migration-plan.md:300`; appendix `W | G07`), Warlord only:
`enchantment:plague`, `global:hurricane`, `global:poxHost`. The matrix-only 131/160/C1/C2 cells of
the two globals belong to U02/.5a and still reject as `input:<key>` (checked). Dependencies N01.a.M,
N01.b.M, N02.a.M, N02.b.M, N02.c.M, N04.M, B02.M have no TASKS row. Audits naming G07: F279.5b19,
c25, c27, c29.

G07.a's claim confirmed: `hurricane`/`poxHost` are `input:` roots in `qualifyUnitCastInputs`'
`inputRoots`; `unitCastDomain`'s `input:` loop pushed them on every version and no domain term
selected them. They now use the G01.M/G03.M context-key form (`warlordG07cContextKeyInScope`
exempted in the loop, selected in `warlordG07cDomain`). Plague is an ordinary marked key.

Globals-frame rule: Hurricane and Goblin Pox open on either side's global (equal on both sides), so
the globals frame is right; Plague opens on the unit's own side only and stays a unit mark.

## Claims re-derived (Warlord 1.5.12.9)

- Not casts: `spells.ini` [282] Plague (`EnchantmentID=22`) and [295] Goblin Pox (`EnchantmentID=25`)
  are `Disabled=True`; Hurricane [247] only sets its own side's global
  (`COSpell.CAS:521`, `SETCOMBATGLOBAL(W,CGHurricane,1,1)`). None is a city-creation grant.
- Side semantics: `Scripts.TXT:387-391`.
- Plague: `UnitCalcPre.CAS:1551-1563`, gate `HASCOMBATGLOBAL(W,CGPlague,1)`; Attack −3, Ranged −3,
  Defense −3, Resistance −6, To Hit −10. Producers `EnterCombat.CAS:132-136` (Pestilence / Plague
  event on the defending city) and `UnitCalcPre.CAS:787-791` (hero item power 85, raises the
  opponent's global).
- Goblin Pox: `UnitCalcPre.CAS:1565-1585`, either side's `CGGoblinPox`; branches on
  `GETSTAT(U,SRace,1)`: Goblin −1/−1/−1, else −3/−3/−3 and −1 Resistance. Producers: type 358
  (Goblin Poxbearers) raises its own side's global (`UnitCalc.CAS:259-264`);
  `CombatEndTurn.CAS:32-34, 610-627` recounts per turn. A generic unit's permanent race is the
  training city's (`CreateUnit.CAS:79-211`, Goblin arm `:201-208`).
- Hurricane: `UnitCalc.CAS:549-570`, either side's global; skips `GETSTAT(U,SLordOfStorm,0)>0`
  (`:554`); `HURRICANESTR` = 1 + 1 per side holding it; clears Flying, −15×STR Breath, −10×STR
  Thrown and Ranged, movement out of scope. `MASTER.CAS:1100`: "SLordOfStorm=101; Custom2, also
  using in UNITS.INI"; Warlord `UNITS.INI` sets `Custom2=1` on [193] Storm Giant, [194] Air
  Elemental, [279] Thunderbird (same evidence standard as Custom19/Mechanical in
  `F251.3.golem-protection.md:19`). Weather/node (`EnterCombat.CAS:92-106, 187`) can give STR 3.
- Order: True Light (`!NOTRUELIGHT!` :1549) → Plague → Goblin Pox matches `b:trueLight`,
  `b:plague`, `b:goblinPox`; Hurricane after Rust (`:485`) matches `d:rust` → `d:hurricane`. Both
  now checked.
- Flying clear: `b:bombsGrenades` reads permanent Flying (selector 1), unaffected; the only later
  reader of calculated Flying is the heavy-unit Thrown +1 block (`UnitCalc.CAS:1270-1282`, types
  189/260/261/331), unmodelled on both paths.

## Implementation

- `Calculator/cast_execution.js`: `WARLORD_G07C_EVIDENCE`, `warlordG07cKeyInScope`,
  `warlordG07cContextKeyInScope`, `warlordG07cDomain`, skips, coverage/evidence clauses, and
  `warlordG07cRefusals`: (1) Hurricane on type ∈ {193, 194, 279} (Lord of Storm unread);
  (2) Pox host on a non-Fantastic generic card; (3) type 358 without Pox host stated. The id lists
  `WARLORD_LORD_OF_STORM_TEMPLATES` and `WARLORD_POXBEARER_TEMPLATE` duplicate `UNITS.INI` facts and
  are stop-gaps to delete with filings A and B.
- `Calculator/stats.js`: comments (Plague producer is hero item power 85, not "Plague Lord unit
  ability"; stale "(empty on custom units)" removed).
- `index.html`: Hurricane and Pox host tooltips name the unmodelled exemptions.
- `tools/unit_checks/derivation_stages.js`: G07.c structural block (qualification, other builds
  reject, five combinations, five refusals with reasons, chain adjacency, `Units[0]` per pass
  without accumulation, native = flat after two passes, ranged To Hit 100 → 70, trace entries).
- Migration-plan row, three census rows, `JOURNAL.md`, `TASKS.md` row 44 deleted.

## Measured

Corpus: 32 fixture sides state a G07.c key; all flat at HEAD; 31 native now
(`ccFireBreathSeparatesThrownWarlord.a` flat on `ccFireBreath`); no fixture uses types
193/194/279/358. Probe: 120 hand-built Warlord cards, all flat at HEAD, 111 native now (9 generic
+ Pox refusals), zero numeric differences. Mutations (drop selection term, drop `input:` exemption,
drop refusals, remove 279) each fail the block. No numeric fixture pins a refused case (it would
pin the unmodelled value).

## Unresolved

1. Roster build drops Custom2, so both paths apply Hurricane to the three Lord of Storm units. Filing A.
2. A Poxbearer's opponent card has no cross-side projection of the global. Filing B.
3. `HURRICANESTR` 3 cannot be stated; fixed 2 matches one cast.
4. Heavy-unit Thrown +1 block unmodelled. Filing C.
5. Item powers 85/86 and `EncEyeOfStorm` are not controls (hero-only).
6. Hero cards stay flat (H01/B02.Mh).

## Proposed new tasks (not written to TASKS.md)

- A (faithfulness): carry Warlord `UNITS.INI` Custom2 as a Lord of Storm roster ability, read it at
  `d:hurricane`, delete the id list and refusal. Changes Storm Giant/Thunderbird Hurricane results.
  Recommendation: file.
- B (faithfulness): derive Goblin Pox from a Poxbearers card on either side via a cross-side
  projection like `enemyEternalNight`; delete the 358 refusal. Recommendation: file, low priority.
- C (faithfulness): model the Warlord heavy-unit Flying → Thrown +1 block. Recommendation: file,
  low priority.

## Verification

`npm test` (background, one instance) exit 0: citations PASS; provenance 532 (457 verified);
quotations 496/24/46/0 missing; presets 1,366 fixtures, 5,432 comparisons; node unit checks 49,843
assertions, all passed. `test_list_audit` clean; `git diff --check` clean. UI suites 5-12 not run
(paused). No `PROPOSALS.md` entry.

Diagram: [G07.c-disease-battlefield-flow.svg](G07.c-disease-battlefield-flow.svg).

## To close G07.c

Deferred to the sequence's `To close the sequence` block.

1. Accept the qualified domain with the three refusals? Recommendation: yes.
2. File A? Recommendation: yes.
3. File B? Recommendation: yes, low priority.
4. File C? Recommendation: yes, low priority.
