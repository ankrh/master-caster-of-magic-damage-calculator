# T05: Warlord weapon and military training (modern)

Method C, 2026-09-22. No reviewer was launched. Category: faithfulness.

## Outcome

**Finished within the plan's acceptance.** All seven T05 cells select native execution and qualify wherever the calculator's gate agrees with the script. Six named refusals keep the known disagreements on the flat fallback. The garrison Military Workshop retype range is recorded.

Three calculator changes go beyond admission:

1. **Lightning Blade now takes the racial-building rulings.**
   - The Altar of Storm is Barbarian's unique building.
   - The gate was `baseNormalTrainingUnit`, with no race term. It is now `racialBuildingReaches('Barbarian') && !isHero`.
   - As a result, a unit of another race gets nothing, a generic unit takes the grant, and a Fantastic unit gets nothing.
   - The new fixture `lightningBladeOffRaceNoBreathWarlord` pins 1.000. The old gate gave 2.000.
2. **Native hover chains now show creation grants.** `program.publish` used to drop every `BaseUnits[0]` event from the trace behind the hover chains. So on the native path every `pilot.prepare` creation grant (T01-T05) was shown only as one `baseCopy` entry.
   - **How it was found.** The permanent `step_traces` check went red once Lightning Blade ran native: "Lightning Blade owns its ordered lightningBreath write: expected lightningBlade:breath, got baseCopy".
   - **The defect predates T05.** T01 to T04 shipped with it.
   - **The fix.** The new `modernCreationHoverTrace` keeps the `BaseUnits[0]` events that come before the first copy. It restates the copy's first allocation of those fields as a write of no change.
   - **Why the restatement is needed.** Simply keeping the events double-counted them in the To-Hit and To-Block projections, which move numbers. Ten fixtures failed that way: the golem Elemental set, `motherFungusToDefendWarlord`, `trueLightWarlordIllusionToHit`, `distPenaltyCoM2_6`/`_16` and others. With the restatement, every fixture is unchanged.
   - **Still folded into the copy:** a request's later permanent package, such as Rebuild's +2 melee, and the DOS `persistent` record (filing 3).
3. **T02's Military Workshop producer rows are now live under Rocketry.** Rocketry, stated under an Outlander owner, is the second control that opens that block.

**Corpus.** 34 fixture sides state a T05 key. Before T05 none ran native; now 30 do, and every fixture passes unchanged. The 4 still flat:
- `levelThrownGateHeroCalculatedWarlord.a` and `mechanicalExpertRebuildHeroNoBonusWarlord.a`: heroes;
- `blazeOfGloryCarriesNoBombsGrenadesGrantWarlord.a`: Blaze of Glory is not migrated;
- `bombsGrenadesAfterCombatConversionWarlord.a`: Raise Dead is not migrated.

## Cells and dependencies (enumerated here)

**T05 cells**, from the ownership appendix of `Reference docs/F279.4.migration-plan.md`. All are Warlord only:
`enchantment:ballisticsTraining`, `enchantment:energyBeamWeapons`, `enchantment:explosive`, `enchantment:lightningBlade`, `enchantment:mechanicalExpert`, `enchantment:militaryDrilling`, `enchantment:rocketry`.

**Dependencies** (execution row): T04, B04.M, F243. `TASKS.md` has no priority row left for any of them. The plan also names T05 in audits F279.5b21, F279.5c23 (F243 → T05, T04 → T05) and F279.5c24 (T05 → T06).

**Producer rows the keys admit.** All seven keys are `nonRecord` inputs.

| Row | Producer | Live when |
|---|---|---|
| `discipline` 1 | `step:training:militaryDrilling` | owner + Military Drilling |
| `blackpowder` 0, `armorPiercing` 1, `poison` 1 | `step:training:militaryWorkshop` (T02's) | Military Workshop, or owner + Rocketry |
| `energyCannon` 0 | `step:training:energyCannon` | owner + Heat Power Engine + Energy Beam Weapons |
| `energyWeaponry` 0 | `step:d:energyWeaponry` | owner + Energy Beam Weapons |
| `wallCrusher` 0 | `step:b:bombsGrenades` (beside H01's Marionette producer) | owner + Explosive |

The other T05 steps write no ability-origin row, so they add no producer cells:
- `training:lightningBlade:breath`
- `b:upgradedExplosive:*`
- `b:outlanderBallisticsTraining`
- `d:energyCannonThreshold`
- `d:mechanicalExpert`

## Claims re-derived from the scripts

Scripts are under `Reference docs/Script source/Warlord 1.5.12.9/`.

### Which writes are city-creation grants

`CreateUnit.CAS:1-5` takes the producing city `C`, and `W=CITYOWNER(C)`.

- **Military Drilling is a creation grant.**
  - Block: `CreateUnit.CAS:659-664`, `IF HASGLOBAL(W,GEEnlightenment) %OR (SPELLSTATE(W,STMilitaryDrilling)=2)`, which sets `EncDiscipline` at `ABase`.
  - The block is inside the Evil Presence-absent block.
  - Second entrance: the Obsolescence pass, `OverlandEndTurn.CAS:448-453`, behind `BASEFANTASTIC(U)>0 → NOOUTLANDERUPGRADE` (`:446`). That pass has no hero exit.
  - The step's `when` already carries `!u.fantastic`. Heroes are refused by the domain.
- **Rocketry is a creation grant.** It is the second opener of `CreateUnit.CAS:248-273`.
  - Second entrance: the Obsolescence Rocketry arm, `OverlandEndTurn.CAS:455-479`, which exits on base Fantastic.
  - The gate is already `baseNormalTrainingUnit`, which excludes heroes and base Fantastic.
- **The Energy Beam Weapons Beam conversion is a creation grant.**
  - Block: `CreateUnit.CAS:693-698`, nested inside the Heat Power Engine arm of `NOMECHUPGRADE` (Mechanical only). It requires `SMaxAmmo>0`, which the named ammo deviation replaces with the ranged type.
  - Second entrance: the Obsolescence `NOBEAMCANNON` block, `OverlandEndTurn.CAS:661-671`.
  - On a Fantastic card or a card Rebuild made Mechanical, it fires only when Heat Power Engine is marked, and T04 already refuses that card.
- **Lightning Blade is a creation grant.** It is the Altar of Storm arm, `CreateUnit.CAS:296-302`, the first arm of the unique-building chain.
  - `races.ini` sections `[1]`-`[13]` and `[22]`-`[25]` each list `DisallowedBuildingN=59`, and `[0]` Barbarian does not.
  - `MASTER.CAS` gives `BAltarOfStorm=59`.
  - So the three rulings apply: another race gets nothing, a generic unit benefits, and a Fantastic unit gets nothing.
  - The script tests no type id, so the type-id ruling does not come up.
- **Five effects are calculated per-pass writes, not grants.**
  - **Explosive:** `UnitCalcPre.CAS:1066-1080`.
  - **Ballistics Training:** `UnitCalcPre.CAS:1082-1088`. It gives +10 `SToRanged`, +20 `SToBreath` and +20 `SToThrown`.
  - Both sit in the `NOTSAPIENS` tail behind `WDMuggleWizard`.
  - **Energy Weaponry:** `UnitCalc.CAS:1401-1403`. It sets the melee Doom flag in the `!COMBATOVERRIDE!` soldier block.
  - **The Destruction threshold:** `UnitCalc.CAS:1424-1436`, behind permanent `EncPowerEngine` and ranged type 40.
  - **Mechanical Expert:** `UnitCalc.CAS:277-309`, the engineer block. It gives +20 To Hit and +10 To Defend when the unit is permanently Mechanical and the scan counts a source.

### The six refusals (`warlordT05Refusals`, `cast_execution.js`)

**The generic conversion.** A non-Fantastic generic unit takes the city race's arm (`CreateUnit.CAS:79-211`) before any block below it. The card states no city race.

- **Refusal 1: Rocketry on a non-Fantastic generic card, under an owner.** The Workshop block reads `SRanged`, `SRangedType<30`, `SThrown` and `SFireBreath`. The Dark Elf arm retypes ranged to 30 (`:98`). T02 already refuses the Workshop itself on the same ground.
- **Refusal 2: the Beam conversion on a non-Fantastic generic Mechanical card, under an owner, with Heat Power Engine.** The conversion reads `SMaxAmmo` and adds half of `SRanged`. Three arms change those fields first:
  - the Dark Elf arm zeroes both on type 37 (`:99-103`);
  - the Goblin arm takes a fifth of `SRanged` off;
  - the Nomad arm adds ammo.
- **Refusal 3: Explosive on a non-Fantastic generic card, under an owner.** Bombs & Grenades reads the permanent `SAttack` and `SFigures`.
  - The Beastmen, Gnoll, Halfling, Troll and Goblin arms rewrite melee.
  - The Goblin arm also adds 2 figures.
  - So both the gate and the amount can differ.
- **What still qualifies on a generic card.** Military Drilling, Ballistics Training, Mechanical Expert and Energy Weaponry read nothing the conversion writes. The Altar of Storm on a generic card is the user's ruling.
  - The Barbarian arm (`:82-88`) writes Forester, Mountaineer and +10 To Hit, but not `SThrown`.
  - As in F340, the arm's own writes stay unmodelled.

**The unique-building chain.**

- **Refusal 4: the Altar of Storm together with another reaching unique building.** Only a generic card can reach two. The Altar arm ends with the chain's GOTO, and the calculator applies both.
- **Refusal 5: the Altar of Storm together with a Lava Smelter grant.** The same GOTO skips `:475-500`.
- **Refusal 6: the Altar of Storm over a stated Sapiens label.** The arm sets `SMultiLabel` to 1, which overwrites label 14. The `NOTSAPIENS` gate reads that label once the unit is permanently Fantastic, but the calculator's `sapiens` field keeps it.

**Gates that agree.** These are the same test, or the same record read at the step's own rank:
- **Ballistics Training and Explosive:** the `outlanderSapiensAt` owner and `NOTSAPIENS` terms.
- **Energy Weaponry:** `outlanderCombatSoldierAt`, which T04 accepted for Pneuma.
- **Mechanical Expert:** permanent `u.mechanical`. A Rebuilt hero is not Mechanical here (F217.3), and heroes are out of domain.
- **The Destruction threshold:** it runs only on a unit whose creation conversion ran, and that conversion sits on the same Power Engine, research and ranged-field terms.
- **The Bombs amount:** the calculator's non-negative clamp never fires, because the card offers figures 1-9, and 11 with +2.

## Garrison Military Workshop retype range (T02 filing 7)

This is recorded in `Reference docs/Engine verification evidence.md`, in the D38 hero-terms section. That is where the Military Workshop entrance evidence already lives. The record uses label and text anchors.

**The row's claim holds**, re-derived:
- `OverlandEndTurn.CAS:126` is the garrison gate (Military Workshop or Caravanserai).
- `:132` excludes heroes and base-Fantastic units.
- `:148` retypes ranged types above 13 and below 30 to 13, where creation (`CreateUnit.CAS:262`) retypes only those above 19.

**Additional finding:** the Obsolescence Rocketry arm (`OverlandEndTurn.CAS:469`) uses the same above-13 band.

**Why it moves nothing:**
- Only id 14 lies in the added band.
- `RangedType.INI` gives `[13]` and `[14]` no `IsMissile` or `IsMagic` flag, and `tools/ranged_types.py` maps both to `boulder`.
- The only shipped unit with `RangedType=14` is `UNITS.INI [361]` Midget Submarine.

## Changed files

- **`Calculator/cast_execution.js`:**
  - adds `WARLORD_T05_EVIDENCE`, `WARLORD_T05_KEYS`, `warlordT05KeyInScope`, `WARLORD_T05_PRODUCERS`, `warlordT05ProducerLive` and `warlordT05Refusals`;
  - `warlordT05Domain` selection;
  - a domain-loop skip and the refusal push;
  - coverage for the marked cells and the producer rows;
  - T02's Workshop rows go live under Rocketry;
  - four producers leave `excludedProducer`: `training:militaryDrilling`, `training:energyCannon`, `d:energyWeaponry` and `b:bombsGrenades`;
  - new `modernCreationHoverTrace`, used by `publish`.
- **`Calculator/stats.js`:** the `lightningBladeAbil` race gate.
- **`Calculator/enchantments.js`:** the Lightning Blade tooltip now names the Barbarian building and its reach.
- **`Calculator/presets_buildings_and_machines.js`, `Calculator/test_tree.js`:** the new fixture.
- **`tools/unit_checks/derivation_stages.js`:** a T05 structural block. It checks:
  - each key selects and qualifies alone, and constructs no request;
  - the six refusals name their reasons;
  - five neighbouring cases qualify;
  - the Altar writes nothing on an Orc or Fantastic card, and does write on a generic card;
  - five producer rows are live or inert as expected;
  - creation writes land once on `BaseUnits[0]` and are not replayed;
  - per-pass writes land once per pass on `Units[0]` without accumulating;
  - after a second pass, the published values and channels equal flat;
  - Energy Weaponry is calculated only.
- **`Reference docs/Engine verification evidence.md`:** the retype-range record, and the Altar of Storm under D38.
- **`Reference docs/F279.4.migration-plan.md`:** a completed-work row.
- **`Reference docs/Stat derivation control census.md`:** the Lightning Blade S0 predicate.
- **`TASKS.md`:** priority row 40 deleted. It had no body.

## Measured

- **Fixture, derived by hand.** `lightningBladeOffRaceNoBreathWarlord`: an Orc with melee 2 at 100% against def 1 at 100% block gives 1.000.
  - With the grant, the strength-1 Lightning Breath adds 1 (Armor Piercing halves def 1 to 0), giving 2.000.
  - `generate_preset_stdev.js --check` reports 0 lines to change.
- **Mutations.** Each was applied, run and reverted:
  - **Lightning Blade race gate reverted to `baseNormalTrainingUnit`:** the fixture gives 2 against 1, and the T05 block fails with "the Altar of Storm on an Orc unit writes nothing".
  - **The refusal push dropped:** the T05 block fails with "Rocketry on a generic unit stays flat".
  - **The domain-loop skip dropped:** the T05 block fails with "militaryDrilling selects and qualifies native execution".
  - **The original publish filter** (all `BaseUnits[0]` dropped): `step_traces` fails, as above.
  - **Keeping `BaseUnits[0]` without the copy restatement:** 10 fixtures fail.
- **Native-versus-flat probe** (scratch instrument, not committed):
  - **What was run:** 3,600 cards. That is 15 mark sets × 3 races (Barbarian, Orc, generic) × normal/Fantastic × 5 attack shapes × 4 innate sets × melee 0/3.
  - **What was compared:** atk, def, res, hp, figures, the three chances, rtb, the channels, the ability set and the Destruction To Hit.
  - **Result:** 3,100 cards ran native. None differs from flat except 200 in the one mark set that includes Rebuild. There, native publishes Rebuild's Armor Piercing, Death Immunity and Illusion Immunity labels and flat does not. The T04 report already records that difference, and it occurs without any T05 key.
- **Hover spot check** (scratch): with the fix, the native hover chains read as follows.
  - `militaryWorkshop 2→6`, `lightningBlade:breath 0→3`, `motherFungus 3→5`, `naturalSelection:coal 3→4` and `energyCannon 4→6`.
  - Before the fix, each showed only `baseCopy`.
  - Rebuild still shows `baseCopy 3→5`.

## Unresolved (not filled with defaults)

- **The Obsolescence Rearmament pass** has no control (T04 filing 1). Through it, Military Drilling, Rocketry and the Beam conversion reach units built before the research. Military Drilling and Rocketry also reach heroes, but heroes are outside the domain (B02.Mh/H01).
- **Enlightenment** (`GEEnlightenment`) is a second opener of the Discipline write. No control states it.
- **Unmodelled second entrances:**
  - **The Air Support Doctrine drone summon** (`COSpell.CAS:228-258`, `OLSpell.CAS`): Discipline, Rocketry and the Beam writes on a non-Fantastic drone. This is F341 filing A.
  - **The garrison Workshop upgrade** (above).
- **Military Drilling's combat damage control** (`CombatEndTurn.CAS:59-65`): turn-start healing, which is multi-round and out of scope.
- **Mechanical Expert's presence scan** reads `UNITONTILE` over the overland combat tile (`Scripts.TXT:512-514`). Which side's units stand on that tile during combat is not established.
  - So whether a Clockwork Tinmen (type 363, Mechanical) counts itself without the mark is unknown.
  - The mark remains the presence statement.
- **The Explosive blackpowder arm** adds 2 to `SRanged` even on a unit with no ranged attack (a Thrown-only blackpowder unit). The calculator skips a `none` ranged type. What the engine does with a typeless `SRanged` is not established. Both paths share this gap.
- **The same Sapiens-label overwrite affects T02's buildings.** Every unique-building arm writes `SMultiLabel`, and T02 did not refuse it (filing 2).
- **Hover-chain gaps that remain:** a request's permanent package between passes (Rebuild, C12.M) and the DOS `persistent` record still fold into the copy (filing 3).

## Possible filings (not written to TASKS.md)

1. **The Explosive blackpowder ranged +2 on a unit with no ranged attack (binary reconstruction, then faithfulness).**
   - Establish what the modern engine does with a positive `SRanged` under ranged type 0.
   - Then fix `upgradedExplosive:ranged` or confirm it.
   - Recommendation: file it at low priority.
2. **The Sapiens label and the T02 unique buildings (faithfulness).** Apply T05's refusal 6 to the six T02 arms, or model `SMultiLabel`. Recommendation: file it at low priority.
3. **Complete the native hover chain (other, page layer).**
   - Attribute a request's permanent-record package between passes, for example Rebuild's OLSpell writes, and the DOS `persistent` writes, for example T07.D loadout and Black Channels.
   - Each needs the copy that follows to be restated the way `modernCreationHoverTrace` restates the first one. The To-Hit and To-Block projections sum deltas.
   - Recommendation: file it.

## Verification

Node v24.19.0.

- **`npm test`:** exit 0. It ran in the background, under AGENT_WORKFLOW's exception.
  - Citations: PASS.
  - Comment quotations: 487 exact, 24 reflowed, 46 prose, 0 missing.
  - Presets: 1,364 fixtures, 5,424 comparisons and 27,280 category comparisons, all passed.
  - Node unit checks: 49,650 assertions, all passed.
- **`npm run citations`:** PASS.
  - Provenance: 532 formulas (457 verified, 75 unverified).
  - Tooling: 41 assertions.
- **`node tools/comment_quotation_check.js`:** 0 missing.
- **`node tools/test_list_audit.js`:** "Every test is accounted for in both directions."
- **`node tools/generate_preset_stdev.js --check`:** 0 lines would change.
- **`git diff --check`:** clean.
- **The diagram** parses as SVG in the browser pane (no `parsererror`).
- **Not run:** the paused UI suites 5-12.

## Visualization

[T05 flow](T05-weapon-military-training-flow.svg) shows:
- selection, the domain and the six refusals;
- coverage;
- the `pilot.prepare` creation writes, including the Lightning Blade gate change;
- the per-pass writes;
- the `modernCreationHoverTrace` change.

Drawn red dashed: the F279.5-owned flat fallback, and the unmodelled routes (Obsolescence, garrison, drone summon, Enlightenment).

## To close T05

These are deferred to the sequence's `To close the sequence` block, because nothing in T06 or later rows waits on them.

1. Accept the qualified T05 domain: the seven keys run native, and the six named refusals stay flat? **Recommendation: yes.**
2. Accept that Lightning Blade follows the racial-building rulings? It is Barbarian-only, generic cards benefit, and it writes nothing on another race. The new `lightningBladeOffRaceNoBreathWarlord` fixture pins 1.000 where the old gate gave 2.000; no existing fixture moves. **Recommendation: yes.**
3. Accept the native hover-trace fix (`modernCreationHoverTrace`)? The T01-T05 creation grants now appear in their hover chains instead of as `baseCopy`, and every number is unchanged. **Recommendation: yes.**
4. File filing 3, completing the native hover chain for between-pass permanent packages and DOS `persistent` writes? **Recommendation: yes.**
5. File filings 1 and 2 at low priority? **Recommendation: yes.**
