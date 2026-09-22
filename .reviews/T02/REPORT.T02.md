# T02: Warlord racial building grants (modern)

Method C, 2026-09-22. No reviewer was launched.

## Outcome

**Finished within the plan's acceptance.** All nine T02 cells select native execution. Each qualifies where the calculator's stand-in for the training city is shown to agree with the script. Everywhere else the run stays on the flat fallback, and a named reason says why.

- **Corpus coverage.** Before this row, none of the 58 fixture sides that state a T02 key ran native. Now 40 of 60 do (the 60 include the two new fixtures). Of the 20 that stay flat:
  - 7 are heroes (the existing "hero constructor and equipment" refusal);
  - 1 is outside T02 (`explosive` and `outlanderWizard`, T04/T05);
  - 12 hit one of the new T02 refusals below.
- **Faithfulness fix on the native path.** Four training steps write poison, Life Steal or Exorcise. Native modern combat reads those riders from the Global attack flag record (`modernRiderRecords`), not from the scalar. Without the fix, three existing fixtures lost their poison or Exorcise once they ran native. In cast mode the steps now also write `u.attackflags`, as the script's `SETSTAT(U,AF…,1,value,1)` does.
- **No number moved.** Every authored fixture result is unchanged. The refusals only withhold qualification: the flat path runs the same positioned steps.

## Cells and dependencies (enumerated here, not taken from the brief)

- **The T02 cells.** Grepping `Reference docs/F279.4.migration-plan.md` for `T02` finds nine appendix rows, all W only:
  - `:665` `enchantment:pillarOfFaithRes`
  - `:668` `enchantment:altarOfTheMoon`
  - `:674` `enchantment:dragonMound`
  - `:682` `enchantment:ludusAgoge`
  - `:687` `enchantment:militaryWorkshop`
  - `:689` `enchantment:motherFungus`
  - `:691` `enchantment:poolOfRepentance`
  - `:695` `enchantment:sanctaBasilica`
  - `:714` `enchantment:pillarOfFaithLucky`

  The other mentions of `T02` are the group row (`:143`, `:285`), the audit batches (`:435`, `:470`, `:471`, `:480`, `:481`, `:486`), the N04 row (`:138`), the hero-closure row B02.Mh (`:382`) and the status row (`:27`).
- **The producer cells these controls open.** Ten `ABILITY_KEY_ORIGINS` training rows name T02 steps, and every one of them names only T02 steps. I enumerated them from the live table:
  - `armorPiercing[1]` and `blackpowder[0]` (Military Workshop);
  - `exorcise[1]` and `sanctify[1]` (Basilica 108/231);
  - `lifeSteal[1]`, `poisonImmunity[1]` and `rage[1]` (Altar of the Moon);
  - `lucky[1]` (Basilica 111 and Pillar Lucky);
  - `magicImmunity[2]` (Basilica 113);
  - `poison[1]` (Altar, Workshop, Fungus).

  Before this row, all ten were unconditionally "excluded" by the `excludedProducer` regex. That was sound only while the domain refused every T02 mark.
- **Dependencies are closed.** The coordinator's claim was unverified, so I re-checked it. `grep -nE "N02\.[abc]\.M|N03\.M|N04\.M|B02\.M([^h]|$)" TASKS.md` returns nothing. None of N02.a.M, N02.b.M, N02.c.M, N03.M, N04.M or B02.M has a row. B02.Mh (priority 64) remains and owns the hero terms (plan `:382`).

## Claims re-derived from source

The script files below are under `Reference docs/Script source/Warlord 1.5.12.9/`.

- **What the controls stand for.** Each is a city fact that opens a creation block, and each block writes the permanent record once. The script header (`CreateUnit.CAS:1-3`) names the inputs: "C - The city that produced the unit / U - The unit being produced". The blocks:
  - Military Workshop: `CreateUnit.CAS:248-273`, `ISBUILT(C,BMilitaryWorkshop)` or Rocketry.
  - The unique-building chain, each arm ending `GOTO "ENDOFUNIQUEBUILDING"`:
    - Pool: `:313-319`
    - Dragon Mound: `:321-335`
    - Agoge: `:337-355`
    - Altar of the Moon: `:374-395`
    - Basilica: `:414-443`
    - Mother Fungus: `:445-460`
  - Pillar of Faith: `:574-597`, the `CITYENCHANT(C,CEPillarOfFaith)` block. It holds eleven `FAITH=FAITH+1` terms (`:580-590`), `SETSTAT(U,SResist,ABase,RESIST+FAITH)` (`:592`), and the Lucky write guarded on absent Lucky (`:593-595`).
- **Write order.** The manifest order (`stats_manifests.js` training list) matches the file order: Workshop, the unique chain, then Pillar after Natural Selection. The new fixture `altarOfTheMoonAfterMilitaryWorkshopHunterPoisonWarlord` pins it.
- **Rider selector.** "When setting an attack flag, a fifth parameter is required … 1 - Global, 2 - Melee, 3 - Ranged attack flag" (`CAS reference/Scripts.TXT:641-642`). Every T02 rider write passes 1, so all of them target the Global record:
  - `SETSTAT(U,AFPoison,1,2,1)` (the Altar 210 arm)
  - `SETSTAT(U,AFPoison,1,100,1)` and `SETSTAT(U,AFLifeSteal,1,-1,1)` (the Altar 203 arm)
  - `SETSTAT(U,AFExorcise,1,-1,1)` and `SETSTAT(U,AFExorcise,1,-3,1)` (Basilica 108/231)
  - the `<>100` increments of the Workshop and Fungus blocks

  I read 100 as the absent value, following the C06.M.c precedent at `revenant:deathTouch`.
- **Persistence.** The writes land on `BaseUnits[0]` through `pilot.prepare`, and each recalculation copies them. A structural check asserts:
  - one applied event per step;
  - that event's destination is `BaseUnits[0]`;
  - there is no replay after a further `runModernRecalculation`;
  - melee stays 1+2 = 3, Resistance stays 2+3 = 5, and the global poison value stays 2.

## The qualified domain and each refusal (`warlordT02Refusals`, `cast_execution.js`)

None of these predicates is filled with a default. Each one is refused.

1. **Permanently Fantastic card.**
   - `CreateUnit.CAS` has no Fantastic test, yet the calculator's Pillar Resistance gate (`stats.js` `pillarOfFaithCountAt`, `!u.fantastic`) and its Workshop channel gate (`baseNormalTrainingUnit`) both carry one.
   - Which Fantastic units reach the hook is not shown.
   - Summoned units get a separate Pillar block from the fortress city (`OLSpell.CAS:325-348`, `COSpell.CAS:352-375`), which T02 does not model.
2. **Generic race (`Special`).**
   - `IF (GETSTAT(U,SRace,1)<>RCGeneric) %OR (GETSTAT(U,STypeID,1)=44) THEN { GOTO "NOTGENERIC"; }` (`CreateUnit.CAS:80`): a generic unit takes the city race, and that race's conversion writes, before any building block.
   - The card has no city race. D38 already records this as a concrete non-equivalence.
3. **A unique building on another race.**
   - The script tests `ISBUILT(C,...)`, not the unit's race.
   - `races.ini` leaves each of the six buildings allowed for exactly one race. By my own awk census of `DisallowedBuildingN`: 57 is allowed only for race 23, 58 for 3, 60 for 12, 62 for 5, 64 for 8 and 65 for 25. Lava Smelter (45) is allowed only for 4, and Military Workshop (54) only for 22.
   - That no other race's unit is trained where the building stands is not shown: the compiled production filter was not read. So the calculator's inert off-race result stays unqualified. The admitted direction, where the card's race is the building's race, agrees with the script given the control's premise.
4. **Name suffix against type id.**
   - `stats.js` reads Altar's Hunters and Witchdoctors arms, and Agoge's Legionary arm, off the card name. The script reads `STypeID` 210, 203 and 139.
   - On roster cards the two agree: `units_warlord.js` has 210 "Gnoll Hunters", 203 "Witchdoctors" and 139 "Orc Legionary".
   - A custom card named that way has no type id, so the two disagree and the card is refused. Three existing custom fixtures stay flat for this reason.
5. **A unique building with a Lava Smelter grant.** The chain's `GOTO "ENDOFUNIQUEBUILDING"` skips the Lava block (`CreateUnit.CAS:475-502`), but the calculator applies both.
6. **`pillarOfFaithRes` outside 0..11.** Eleven accumulator terms bound the count. `pillarOfFaithResistanceUncappedWarlord` states 12 and stays flat.
7. **Pillar with Altar of the Moon or Basilica but faith below 1.** Both buildings are counted into `FAITH` (`:589-590`). `pillarOfFaithLuckyBasilicaCompositionWarlord` stays flat for this reason.

Military Workshop has no race gate in the calculator and none in the script, so refusal 3 does not apply to it. It composes with the chain, and with Lava, because its block lies outside the chain.

## What changed

- **`Calculator/cast_execution.js`**:
  - new definitions: `WARLORD_T02_RACIAL_BUILDINGS`, `WARLORD_T02_KEYS`, `warlordT02KeyInScope`, `warlordT02ValueStated`, `WARLORD_T02_PRODUCERS`, `WARLORD_T02_TYPE_ARMS`, `WARLORD_T02_FAITH_TERMS` and `warlordT02Refusals`;
  - selection: `warlordT02Domain`;
  - domain: a skip for the T02 keys, plus the refusals;
  - coverage: the T02 control cells are implemented, and the ten producer rows are live or inert depending on the mark;
  - five T02 families removed from `excludedProducer`.
- **`Calculator/stats_sequence.js`**: new helpers `setNativeRider` and `incrementNativePoison`. They add cast-mode `attackflags` writes to `altarOfTheMoon`, `militaryWorkshop`, `motherFungus`, `sanctaBasilica:monksExorcise` and `sanctaBasilica:inquisitorsExorcise`.
- **`Calculator/presets_buildings_and_machines.js`** and **`Calculator/test_tree.js`**: two fixtures (below).
- **`tools/unit_checks/derivation_stages.js`**:
  - a new T02 structural block;
  - the existing Basilica, Pillar and Sanctify checks, which asserted "remains flat", now assert qualification and read the execution trace in cast mode.
- **Reference docs**: completed-work rows in `F279.4.migration-plan.md`, the WS-B row in the census, the closing paragraph of `F273.2.pillar-training.md`, and a D38 note in `Engine verification evidence.md`.
- **`TASKS.md`**: priority row 34 (T02) deleted. It had no body.

## What was measured

**New fixtures.** The means are derived by hand, and `generate_preset_stdev.js --check` reports 0 lines to change.

| Fixture | Result | What it discriminates |
|---|---|---|
| `altarOfTheMoonRosterWitchdoctorLifeStealWarlord` | B 8.400 (sd 4.331); bonus HP to A 1.2 | 4 figures x Life Steal -1 at res 5: 4 x 2.1. Keeping the roster Poison 2 would give 4.8. The bonus HP comes from `trunc(drain/4)` per overheal call: p 0.3 x 4. |
| `altarOfTheMoonAfterMilitaryWorkshopHunterPoisonWarlord` | B 7.200 (sd 1.697) | Order: the Workshop increment comes before the Altar's assignment, giving Poison 2. Reversed, it would be 3 and the result 10.8. |

**Mutations.** Each was applied, run and reverted:
- Remove the Witchdoctor native rider writes: only the Witchdoctor fixture fails.
- Move `training:militaryWorkshop` after `training:altarOfTheMoon` in the manifest: only the Hunter fixture fails.
- Omit the rider writes entirely: I observed this before the fix. `motherFungusPoisonWarlord`, `militaryWorkshopAndMotherFungusPoisonStackWarlord` and `sanctaBasilicaInquisitorsExorciseWarlord` fail.
- Remove the refusals: the structural check fails ("off-race building stays flat"), and every preset still passes, which confirms the refusals move no number.

**Native versus flat probe.** This was a scratch instrument, not committed. It covered 64 cards: each building on-race (melee, ranged and breath shapes), off-race and Fantastic; the Workshop against thrown, missile, innate AP, innate Doom, breath, innate poison and magic ranged; roster Hunters, Witchdoctors and Legionary; Basilica 108/231/111/113; Pillar at 0/1/3/5/11/12, with and without innate Lucky; generic, Lava, and Rust combinations. Every qualified card matched the flat result on atk, def, res, hp, strengths and the published riders and flags.

## Left unproven or unresolved (not filled with defaults)

- **The seven refusal predicates above.** Those cards run on the F279.5-owned flat fallback. They block F279.5's retirement until someone rules on them (see the filings below).
- **Alternate grant paths are not modelled.** These cover MG-context "alternate grant paths":
  - the garrison Military Workshop upgrade (`OverlandEndTurn.CAS:126-158`). Its retype range differs: it moves `SRangedType>13` to 13, where creation moves `>19`.
  - the summon-route Pillar blocks (`OLSpell.CAS:325-348`, `COSpell.CAS:352-375`);
  - the Power of Faith transfer (`COSpell.CAS:108-115`).
- **Evil Presence and the Dark Elf / High Elf / Klackon chain skip** (`CreateUnit.CAS:239`, `:289-294`). Marking a control asserts that its block ran, so neither is represented.
- **Mother Fungus doubling spell charges and Dragon Mound's flying moves** are out of scope: spell charges and movement.
- **Sanctify admission after Basilica.** Basilica plus a selected Sanctify now qualifies, because C12.M's group-1 admission reads the empty overland source layer while Basilica's write goes to the aggregate. I did not re-derive that admission; it is C12.M's.

## Possible filings (not written to TASKS.md)

1. **Off-race unique-building reachability (decision; binary reconstruction if contested).** Either rule that an off-race unit cannot be trained where a race-exclusive building stands (the evidence is `races.ini` plus roster race), or reconstruct the compiled production filter. Recommendation: file it as a decision. It closes refusal 3 for all six buildings.
2. **Generic units in racial cities (decision).** The card has no city race, and a generic unit's creation conversion is identity work (B01/G06). Recommendation: file it as a decision on how a card states the training city race. Until then refusal 2 stands.
3. **Type-id arms on custom cards (faithfulness).** Read `STypeID` for Altar and Agoge the way Basilica already does. That would change the three custom-named fixtures, whose grants would vanish. Recommendation: file it.
4. **Unique building plus Lava Smelter GOTO (faithfulness).** Recommendation: file it at low priority. Under `races.ini` the combination is unreachable.
5. **Fantastic creation reachability and the summon-route Pillar (binary reconstruction / G06).** Recommendation: file it, or fold it into G06.
6. **Pillar faith range and floor (decision / UI).** Either bound the offered range to 11, or state the Moon/Basilica floor. Recommendation: fold it into F338/U-work.
7. **Garrison Military Workshop retype range (documentation).** Recommendation: fold it into T05, which owns Rocketry on the same block.

## Verification

Node v24.19.0.

- **`npm test`** passes:
  - citations: 530 formulas (455 verified, 75 unverified);
  - comment quotations: 480 exact, 22 reflowed, 46 prose, 0 missing;
  - presets: 1,349 fixtures, 5,364 comparisons, 26,980 category comparisons, all passed;
  - node unit checks: 49,236 assertions, all passed.
- **`npm run citations`**: PASS.
- **`node tools/comment_quotation_check.js`**: 0 missing.
- **`node tools/test_list_audit.js`**: "Every test is accounted for in both directions."
- **`node tools/generate_preset_stdev.js --check`**: 0 lines would change.
- **`git diff --check`**: clean.
- **The diagram** parses as XML.
- **Not run:** the paused UI suites 5-12.

## Visualization

[T02 creation-grant flow](T02-creation-grants-flow.svg) shows selection, domain and refusals, coverage, `pilot.prepare`'s creation writes with the new native rider writes, recalculation without replay, and publication. The F279.5-owned flat fallback is drawn dashed red.

## To close T02

The questions below are deferred to the sequence's `To close the sequence` block, because nothing in T03-T06 waits on them.

1. Accept the qualified T02 domain: the nine keys run native, and the seven named refusals keep a card on the flat fallback. No authored number moves. **Recommendation: yes.** It qualifies only the combinations where the calculator's city stand-in agrees with `CreateUnit.CAS`.
2. Accept that in cast mode the Altar, Workshop, Fungus and Basilica Exorcise steps also write the native Global attack flag record (`attackflags`)? **Recommendation: yes.** It is the script's own selector (`Scripts.TXT:641-642`), and without it native combat drops the grants.
3. File filing 1 (off-race reachability, decision)? **Recommendation: yes.**
4. File filing 2 (generic units and training-city race, decision)? **Recommendation: yes.**
5. File filing 3 (type-id arms on custom cards, faithfulness)? **Recommendation: yes.**
6. File filing 4 (unique building plus Lava GOTO, faithfulness)? **Recommendation: yes, at low priority.**
7. File filing 5 (Fantastic creation reachability and summon-route Pillar)? **Recommendation: fold it into G06 rather than filing it separately.**
8. Fold filings 6 and 7 into F338 and T05 respectively, rather than filing them? **Recommendation: yes.**
