# C15 — Divine Protection grants, modern (Warlord)

Method C, no reviewer. Category: faithfulness. Commit `f4588b9`. Saved by the coordinator from the
implementation agent's returned answer (the harness refuses subagent report writes); content is
the agent's, condensed. Diagram: [C15-divine-protection-flow.svg](C15-divine-protection-flow.svg).

## Outcome

**Finished.** Divine Protection on Warlord runs natively, and the engine's group-15 refusal on
permanently Fantastic units is now applied (it was not before).

## Cells

Plan C15 rows (`F279.4.migration-plan.md:172`, `:305`): "all assigned cells", dependencies N02.a.M,
N02.b.M, N02.c.M, N04.M (no TASKS rows). The appendix assigns only `enchantment:divineProtection`,
W only (`:721`). Base CoM2 offers no control and ships no `[278]`.

## Source joins

- Record: Warlord `spells.ini` [278] lines 4979–4996: `SpellTypeGroup=15`, `CastingLocation=0`,
  `EnchantmentID=86`, `Custom=True`, `ACBuff=3`. `MASTER.CAS:300` `SDivineProtection = 278`,
  `:760` `EncDivineProtection = 86`.
- No script arm (`COSpell.CAS`/`OLSpell.CAS` have no `SP=SDivineProtection`; `COSpell.CAS:620` is
  Power of Life).
- Store: `F250.2.combat.reconstruction.md:340-352`, groups 15 and 1 share
  `M8[UnitAddress(TargetIndex,$1AC1D68)+e] := 1`; slot 278 is not a special slot (134, 64, 94).
- Admission: `F264.1.evidence.md:19,22`, group-15 gate reads permanent Fantastic at
  `$0053DC9A`/`$0053DCC5`, writes `SPTMustBeNormal`; `HELP.TXT:3436` "Target: friendly regular
  unit". Handler reuses C08.M's Flame Blade group-15 shape: owner → permanent Fantastic →
  duplicate.
- Consumer: `UnitCalcPre.CAS` line 874 (`!NOKHAN!+3`), selector 0; ELSE arm (879–881) sets
  `ADeathImmunity`, sets `ALucky` if 0. Item power 52 arm (876–878) unmodelled.
- Other writers (not this control): Righteous Ward >6 (`UnitCalcPre.CAS:411-414`, H01.e), item
  power 52 (`:581-583`), Power of Life (`COSpell.CAS:620`), neutral-lair buff
  (`EnterCombat.CAS:492`), Mystic Surge R=7 (`SpellMysticSurge.CAS:16`, C10.d.M).

## Changes

- `cast_execution.js`: C15 constants, scope, evidence, domain, skip, coverage, `castMarks` clear,
  `[278]` record check, handler (owner → Fantastic → duplicate), publication from the aggregate.
- `stats_identity.js`: carrier `divineProtection:cast` writing
  `CombatEnchantmentFlags.EncDivineProtection`; `!u.fantastic` stands in for the refusal on flat;
  PROVENANCE UNVERIFIED with the gap stated.
- `stats_manifests.js`: carrier after `buffs:destiny:level` (after the permanent Fantastic writers
  Spirit Link and Destiny), request after C14.b's.
- `steps.js`: Warlord scope. `stats_sequence.js`: `b:divineProtection` gates on the record.
- `enchantments.js`: tooltip "Fantastic units cannot receive it."
- Fixtures: `divineProtectionRefusedFantasticWarlord` 5.0 (HEAD 0);
  `divineProtectionAfterSpiritLinkFantasticWarlord` 0 (order guard).
- `derivation_stages.js`: C15 block (selection, single request, Fantastic qualifies, hero flat,
  carrier/reader ranks, single store on `BaseUnits[0]`, reader before/after, duplicate refusal,
  Fantastic refusal with no store, Spirit Link then DP admitted, no replay/accumulation,
  flat equality, trace).
- Migration plan, census row, `JOURNAL.md`, TASKS row deleted.

## Measured

5 fixture sides set Divine Protection; all 5 native. No existing expectation changed. Native =
flat on Barbarian, DP + Spirit Link, DP + Zeal probes.

## Unproven / deferred

- Overland arm of `CastingLocation=0` unmodelled (as Insulation, Venom, Colossal Strength).
- On a refused Fantastic card the flat path still publishes `abilities.divineProtection` from the
  mark while withholding both grants (F279.5).
- Death Gaze fails half the time against the `fantastic_chaos` res-5 fixture card; not
  investigated; the fixture relies only on matching the unmarked card.
- Heroes, Righteous Ward, item power 52 → H01.e/B02.Mh; other producers have no control.
- Left for audits: N04's "producer C15" met for Death Immunity and Lucky; F279.5b9 and c10 (C15 →
  C03) check DP against mental/Warp curses; c25/c26 check other Lucky/Death Immunity producers
  feeding the reader.

## Verification

`npm test` exit 0 (333 s, one background run): citations PASS; provenance 539 (458 verified, 81
UNVERIFIED), tooling 41; quotations 507/24/46/0 missing; presets 1,372/1,372; node unit checks
50,107 assertions. `test_list_audit` clean; `git diff --check` clean. UI suites 5-12 not run
(paused). No filings, splits or proposals.

## To close C15

Deferred to the sequence's `To close the sequence` block.

1. Accept the group-15 permanent-Fantastic refusal (Fantastic cards lose Death Immunity and Lucky
   from Divine Protection)? Recommendation: yes.
2. Accept that only the combat arm of `CastingLocation=0` is modelled? Recommendation: yes.
