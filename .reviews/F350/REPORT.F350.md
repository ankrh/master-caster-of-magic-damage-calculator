**F350 is finished.** Commit `d2e9a36` on `main`, not pushed. `PROPOSALS.md` was left unstaged and untouched, as it was when I started.

**Validation**
- `npm test` exit 0:
  - citations PASS: 548 formulas, 463 verified;
  - quotations: 528 exact, 23 reflowed, 46 prose, 0 missing;
  - presets: 1422/1422;
  - node unit checks: 50,938 assertions, all passed.
- `node tools/test_list_audit.js`: every test accounted for.
- `git diff --check`: clean.
- `generate_preset_stdev --check`: 0 lines. An earlier run reported 205 lines in `presets_ranged_and_haste.js`, a file this row never changed. Rewriting it produced byte-identical output and the index copy of the file checks at 0, so it was line-ending noise in the working tree.
- UI suites 5–12 were not run (paused).

---

# REPORT.F350: strike-flag group to ordered steps

Method C, no reviewer. Category: faithfulness. Commit `d2e9a36`.

## Outcome

**Finished.** Temporal Twist, Tactician's strike flags and the rest of Hierophany's strip are now steps in the chain, each at its `UnitCalc.CAS` position, and each writes a hover-chain (`statTrace`) entry. `applyTemporalTwistEffects`, `applyTacticianWarlordEffects` and `applyHierophanyAbilityStrip` are deleted, with no compatibility path.

Two more grants had to move, because the new in-chain clears would otherwise stop reaching them:
- **Fiery Fury's First Strike.** It was the post-chain `applyFieryFuryEffects` (deleted).
- **Combat Discipline's Negate First Strike.** It was a write onto the published ability set in `stats.js` (deleted).

Left where they were, both would have regressed. Fiery Fury + Temporal Twist would have gone from dmgToA 5 to 0, and Warlord combat Discipline + Hierophany from 0 to 5.

## Claims re-derived (Warlord 1.5.12.9 unless stated)

**Temporal Twist** (`UnitCalc.CAS!NOHURRICANE!+3 "IF ((HASCOMBATGLOBAL(W,CGTemporalTwist,2))=0) THEN { GOTO"`, script lines 573–577)
- It clears First Strike, Negate First Strike and Teleporting on the calculated record (selector 0).
- The rest of the block is movement. There is no immunity term.
- The TASKS line numbers were close: the three clears are at :575–577.

**Tactician** (gate at :626, `UnitCalc.CAS!NOTANGLINGROOT!+7 "IF ( (RETORT(W,Tactician)>0) %OR"`)
- The `!TACTICIANEFFECT!` branch writes First Strike and Negate First Strike on the terrain arm (:644–645).
- It sets First Strike when `GETSTAT(U,ATeleporting,0)>0` (:651–655).
- It sets Negate First Strike when `GETSTAT(U,ANoncorporeal,0)>0` (:657–661).
- The launch prompt's ":644-660" is right apart from the gate at :626.

**Hierophany** (`NOEPIPHANY` block, :1547–1572)
- 18 selector-0 clears. Illusion and Magic Immunity were already at `d:hierophany:immunities` (C01.M.c); I confirmed that.
- The new step writes the other 11 that the old post-chain strip carried:
  - Poison, Stoning, Death, Fire, Cold, Weapon and Missile Immunity;
  - Lightning Resistance, Negate First Strike, Merging and Teleporting.
- It does not write Flying, Non-Corporeal, Waterwalking, Forester or Mountaineer (:1567–1571). Nothing reads those after the block (grep of the combat readers).
- The old provenance span (1547–1569) stopped before the Teleporting clear at :1572. The new span covers 1547–1572.

**Fiery Fury** (`UnitCalcPre.CAS!NOTHERO!+7 "SETSTAT(U,AFirstStrike,0,1);"`)
- This is inside the `IF (BASEFANTASTIC(U))` arm that `b:fieryFury:race` already models.
- A test (`identity.js`) requires identity steps to write only race and Fantastic. So the First Strike write is its own step, `b:fieryFury:firstStrike`, placed just before the race write with the same gate and the same span.

**Combat Discipline** (`Units.RecalculateUnits.pas`:1569–1572, `$0059F2A8`)
- `if U.CombatEnchantmentFlags[EncDiscipline] and (U.level >= 4) then U.negatefirststrike := True`.
- This is region c, so the Hierophany clear in region d follows it.
- `U.level >= 4` is Elite (rank 3 in `LEVEL_LADDER`). This matches the existing calculator threshold, so the step keeps the calculator's `'combat'` value as the layer.

**The Tactician gate (F374)**
- The calculator's existing reading is the card's `tactician` mark alone. This is how `d:favoredTerrain` already decides its doubled bonus. The Khan-scoring neutral term has no input and is not modelled.
- I used that same reading. It matches F374's proposed rule for any non-neutral player. I did not change it; that is F376's job.

**Non-Corporeal at Tactician's position**
- No chain step writes it before :657. So I kept the existing reading, `hasNonCorporealEffect` (innate, Wraith Form or Ruler of Underworld). The engine derives that same value in region c (`Units.RecalculateUnits.pas`:1520–1523).

**Unverified claims from the launch prompt, now confirmed:**
- The three functions did run after the chain: Temporal Twist and Tactician in `normalizeCombatUnit`, the Hierophany strip in `stats.js` after the chain.
- Zeal is already `d:zeal`.
- The defect is real: at the old commit (HEAD before this change), Planewalking + Tactician + Hierophany gave dmgToA 5, meaning no First Strike.

## What changed

- **`stats_sequence.js`** gains five new steps, each with a VERIFIED `PROVENANCE`:
  - `d:temporalTwist`
  - `d:tactician:strikeFlags`
  - `d:hierophany:abilityStrip`
  - `b:fieryFury:firstStrike`
  - `c:discipline:negateFirstStrike`
- **Chain manifests** (`stats_manifests.js`):
  - `d:temporalTwist` right after `d:hurricane`;
  - `d:tactician:strikeFlags` right after `d:favoredTerrain`;
  - `d:hierophany:abilityStrip` right after `d:hierophany:immunities`;
  - `c:discipline:negateFirstStrike` right after `c:discipline`, on both CoM2 chains.
- **`steps.js`** has the version scopes for the new steps.
- **`stats_identity.js`**:
  - `teleporting` and `merging` join `POSITIONED_GRANT_WRITES`, so they are now fields on the stat record.
  - `buffs:teleporting:cast` also runs on the flat path now. The seed check requires the Planewalking mark to have a positioned write.
  - `applyHierophanyAbilityStrip` is deleted.
- **`stats.js`**: the strip call and the Discipline write onto the published ability set are gone. The published `hierophany` flag stays.
- **`combat_effects.js` / `combat_phases.js`**: the three `normalizeCombatUnit` functions are deleted.
- **`stats_origins.js`**:
  - producer rows now name the new steps instead of `postChain:`;
  - the Planewalking row now names `step:buffs:teleporting:cast`;
  - the `baseFantastic` row is removed. Its last reader was the deleted `applyFieryFuryEffects`.
- **`cast_execution.js`**: the new steps are added to `excludedProducer`, and the comments that named the deleted functions are fixed.
- **Tools**:
  - `tools/provenance_audit.js` and `tools/provenance_verified_anchors.json`: rebound. The keys that moved are listed under Changed files.
  - `tools/unit_checks/ability_origins.js`: the `baseFantastic` compatibility entry is removed. The check that a mark alone makes the seed halt now skips any version where that mark's control is hidden: base CoM2 hides Planewalking, and the seed ignores a hidden control's mark.
  - `tools/unit_checks/derivation_stages.js`: the G07.b Temporal Twist check now expects the published record already stripped. A new F350 block checks:
    - the chain order and that each step sits right after its block;
    - that none of the four deleted post-chain functions is left;
    - that native and flat produce the same trace entries and published flags on the Planewalking + Tactician + Hierophany card;
    - Temporal Twist before Tactician;
    - Fiery Fury's write;
    - Discipline on both modern builds, and not below Elite.
- **Fixture notes** in the preset files: the vacuity texts that cited the deleted functions now cite the steps.
- **Docs**: the census rows, the G07.b row of the migration plan, one bullet in `Engine verification evidence.md`, and `JOURNAL.md`.
- **`TASKS.md`**: the F350 row and body are deleted.

## Measured

New fixtures (dmgToA, before → after):

| Fixture | Before | After |
|---|---|---|
| `tacticianTeleportingFirstStrikeSurvivesHierophanyWarlord` (the requested discriminating case) | 5 | 0 |
| `tacticianTeleportingFirstStrikeClearedByBlazeOfGloryWarlord` | 0 | 5 |
| `tacticianFavoredTerrainNegateClearedByHierophanyWarlord` | 5 | 0 |
| `fieryFuryFantasticFirstStrikeStrippedByTemporalTwistWarlord` (guard) | 5 | 5 |
| `combatDisciplineNegateClearedByHierophanyWarlord` (guard) | 0 | 0 |
| `combatDisciplineNegateSavesFromLethalFirstStrikeCoM2` | 5 | 5 |
| `wallOfFireSkipsTeleportingWarlord` | 0 | 0 |
| `hierophanyStripsTeleportingWallOfFireWarlord` | 7.178 | 7.178 |
| `hierophanyStripsMergingWallOfFireWarlord` | 7.178 | 7.178 |

No existing fixture expectation moved.

Mutation checks over the whole preset corpus; each one fails a named fixture:
- Hierophany strip moved before Tactician: fails 2 new fixtures.
- Negate First Strike clear removed from the strip: fails 3 fixtures, one of them C14.b's Zeal fixture.
- Discipline write disabled: fails the new CoM2 Discipline fixture.
- Tactician's Teleporting arm removed: fails 3 fixtures.
- Temporal Twist step disabled: fails 6 fixtures, including the Fiery Fury guard.
- Teleporting or Merging clear removed: fails the matching Wall of Fire fixture.
- I could not test Fiery Fury's rank by moving its step later: the chain refuses a region-b step placed in region d. The Temporal Twist mutation above covers the same interaction.

Native versus flat: on the marked Planewalking + Tactician + (Hierophany | Blaze | Temporal Twist) cards both paths publish the same flags. Innate Teleporting still selects flat, as before (it is outside the shared cast closure).

## Left unproven or unmodelled

- Tactician gate: the Khan-scoring neutral term and the bracket reading (F374 → F376).
- Hierophany's five movement clears, which have no reader.
- Temporal Twist's movement writes (out of scope).
- **F372 interaction.** `applyUndeadImmunities` still re-adds Death, Cold and Illusion Immunity after the Hierophany strip. F372's text names only Illusion. `applyAnimatedEffects` (Weapon Immunity) and the flat path's `applyRebuildEffects` also grant after the strip. This did not fall out of F350: those grants run in `normalizeCombatUnit` and were after the strip before and after this change. No F372 work was done.

## Changed files

- `Calculator/`: `cast_execution.js`, `combat_abilities.js`, `combat_effects.js`, `combat_phases.js`, `presets_buildings_and_machines.js`, `presets_immunities_and_abilities.js`, `presets_protections_and_weapons.js`, `presets_warlord_effects.js`, `stats.js`, `stats_identity.js`, `stats_manifests.js`, `stats_origins.js`, `stats_sequence.js`, `steps.js`, `test_tree.js`
- `tools/`: `provenance_audit.js`, `provenance_verified_anchors.json`
  - Moved keys: `hierophanyAbilityStrip` → `hierophany:abilityStrip` (span extended to :1572); `tacticianAbilityDerivation` → `tactician:strikeFlags`; `temporalTwistAbilityDerivation` → `temporalTwist`; `fieryFuryAbilityDerivation` removed.
  - New keys: `fieryFury:firstStrike` and `discipline:negateFirstStrike`.
- `tools/unit_checks/`: `ability_origins.js`, `derivation_stages.js`
- `Reference docs/`: `Stat derivation control census.md`, `F279.4.migration-plan.md`, `Engine verification evidence.md`
- `JOURNAL.md`, `TASKS.md`
- `.reviews/F350/STATUS.F350.md`
- Diagram: [F350-strike-flags-flow.svg](F350-strike-flags-flow.svg). It shows the new steps, the deleted functions, and in amber the parts still due for removal or change: the flat fallback owned by F279.5 and the `normalizeCombatUnit` re-grants owned by F372.

## Proposed filings (not written to TASKS.md)

1. **F372 text correction** (documentation). Say Death, Cold and Illusion Immunity, not only Illusion. Also mention Animated's Weapon Immunity grant. Drop "or F350". Recommended.
2. **`combatDisciplineEliteNegatesFirstStrikeCoM2` does not test what it names** (other). B has 11 HP at Elite, so A's 10 never kills B and First Strike does not matter either way; the new `…SavesFromLethalFirstStrikeCoM2` fixture is the real witness. Either retarget the old fixture or delete it. Recommended, low priority.
3. **Published `abilities.baseFantastic` has no reader** (other). The copy in `effectiveAbilities` could go. Low priority.

## To close F350

Deferred to the sequence's `To close the sequence` block; nothing later in the sequence waits on them.

1. Accept moving Fiery Fury's First Strike (`b:fieryFury:firstStrike`) and Combat Discipline's Negate First Strike (`c:discipline:negateFirstStrike`) into the chain alongside the three named functions? Recommendation: yes. Without it two faithful results regress.
2. Accept that Hierophany's five movement clears (Flying, Non-Corporeal, Waterwalking, Forester, Mountaineer) stay unwritten because nothing reads them? Recommendation: yes.
3. Accept that the Tactician gate keeps the existing mark-only reading until F376 re-checks it under F374's rule? Recommendation: yes.
4. File the three filings above? Recommendation: yes to 1 and 2, optional for 3.
