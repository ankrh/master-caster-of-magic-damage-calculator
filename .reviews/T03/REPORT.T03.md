# T03: Warlord terrain and resource statistic modifiers (modern)

Method C, 2026-09-22. No reviewer was launched.

## Outcome

**Finished within the plan's acceptance.** All eight T03 cells now select native execution. Each qualifies wherever the calculator's gate agrees with the script. Three refusals, all for Natural Selection, keep the named disagreements on the flat fallback.

- **Corpus coverage.** Before this row, no fixture side stating a T03 key ran native, because no T03 key selected a program. Now 23 of 25 such sides run native, including the new fixture. The other two stay flat because of keys owned by other rows:
  - `temporalTwist` in `temporalTwistTacticianRestoresFavoredTerrainStrikesWarlord.a`;
  - `blazeOfGlory` in `weaponMaterialMeleeGateReadsPermanentRecordWarlord.a`.
- **No authored number moved.** The step bodies are unchanged. T03 only admits them to the native path.
- **One tooltip was corrected.** The Favored Terrain tooltip listed "Amphibious, or Pathfinding". The script reads only Forester, Mountaineer and Waterwalking, each on specific tiles (see below).

## Cells and dependencies (enumerated here, not taken from the brief)

- **The T03 cells.** Grepping `Reference docs/F279.4.migration-plan.md` for `T03` finds eight appendix rows, all W only:
  - `:668` `enchantment:powerMinerals`
  - `:679` `enchantment:favoredTerrain`
  - `:687` `enchantment:malnourished`
  - `:699` `enchantment:uphillBattle`
  - `:732` `enchantment:coal`
  - `:733` `enchantment:iron`
  - `:734` `enchantment:wildGame`
  - `:735` `enchantment:nightshade`

  (Line numbers are after this change's one-row insertion at `:25`.) The other mentions are:
  - the group rows (`:146`, `:288`);
  - the B02.Mh hero-closure row (`:384`);
  - audit batch F279.5b20 (`:437`).
- **The producer cells these controls open.** In `ABILITY_KEY_ORIGINS` (`stats_origins.js`), seven of the eight keys are `nonRecord` `input:` rows, which produce no producer cell. The one training row is `malnourished` (`stats_origins.js:894-897`, `step:training:malnourished`). Before this row, `excludedProducer` excluded it unconditionally. No origin row names a `naturalSelection:*`, `b:uphillBattle` or `d:favoredTerrain` step.
- **Dependencies B02.M and B04.M are closed.** The coordinator's claim was unverified, so I re-checked it:
  - `grep -n "B02.M\|B04.M" TASKS.md` finds only `B02.Mh` (row 64) and `B04.Mh` (row 68). Neither base row exists.
  - `cast_execution.js` carries the B04.M work in place, at the comment "B04.M moves the modern native attack/chance fields into the cast record".
  - The hero terms remain with B02.Mh (plan `:384`).

## Claims re-derived from source

Script files are under `Reference docs/Script source/Warlord 1.5.12.9/`.

### Natural Selection (`CreateUnit.CAS:531-562`)

- **Gate.** `IF (HASGLOBAL(W,GENaturalSelection)=0) THEN { GOTO "NOTSURVIVALTHEFITTEST"; }` (`:532`).
- **Snapshots, taken once (`:534-537`).** `RESIST=GETSTAT(U,SResist,ABase);`, `RNG=GETSTAT(U,SRanged,ABase);`, `ATK=...`, `DEF=...`.
- **Resistance writes.** Power minerals (`:538-541`) writes `RESIST+OREPOWER`. Nightshade (`:542-545`) then writes `RESIST+(1*(OREINRANGE(C,OreNightshade))`. Both use the same snapshot, so Nightshade's write replaces the mineral bonus.
  - The calculator's `training:naturalSelection:nightshade` computes `res += n - OREPOWER`, which gives the same result.
  - This is pinned by the new fixture (below).
- **Wild game (`:546-552`).** `IF OREINRANGE(C,OreWildgame)>0 %AND (RNG>0)` -> `SRanged=RNG+1`, and then `AForester` is written unconditionally.
  - `MASTER.CAS` separates the channels: `SRanged=14` (`:1000`), `SFireBreath=36`, `SLightningBreath=37` and `SThrown=40` (`:1026-1030`).
  - So the bonus reaches only the ranged channel, which matches `naturalSelectionWildGameRangedSlot` (`stats.js`).
- **Coal and Iron (`:553-560`).** `ATK+1` and `DEF+1`.
- **Selector.** Every write passes `ABase`. `pilot.prepare` runs the positioned steps into `BaseUnits[0]` once.
- **Position.** The block sits after Survival Instinct and before Pillar of Faith. The training manifest (`stats_manifests.js:436-440`) has the same order.
- **The RNG read.** No earlier in-domain creation writer changes whether `RNG>0`. Altar of the Moon, Ludus Agoge and Mother Fungus each gate their ranged write on `c.hasPermanentRangedStat` (`stats_sequence.js`). Military Workshop retypes the channel but does not zero it.

### Malnourished (`CreateUnit.CAS:616-621`)

- **The block.** `IF (BASETURN()>0) %AND ( GETCITYDATA(C,CDFOOD) < 2*(POPUNITS(C)) ) THEN {` writes `SAttack-1`, `SDefense-2` and `SMalnourished=1`, all at `ABase`.
- **Evil Presence.** The block comes after `!HASEVILPRESENCE!` (`:612`), so the Evil Presence skip at `:239` does not cover it.
- **Gates.** It has no Fantastic or hero test, and neither does the calculator's step (`combat_abilities.js`, the `malnourished` ability step).

### Uphill Battle (`UnitCalcPre.CAS:1143-1155`)

- **The block.** `IF ( (A=0) %OR (D=0) ) %AND (GetStat(U,SOwner,0)>0)` writes, each at selector 0:
  - `SToHit+10`
  - `SToDefend+10`
  - `SResist+1`
  - `SResistBuff+1`
- **The control.** It states the premise: an AI unit in a battle against the human player.
- **Recalculation.** It is a calculated write, and every recalculation repeats it at `b:uphillBattle`.

### Favored Terrain (`UnitCalc.CAS:621-650`)

- **Terrain groups.** `TREE`, `ROCKY` and `WET` are `CTForest/CTPine`, `CTRock2/CTMountain` and `CTIce/CTSwamp`.
- **Without Tactician (`:628-635`).** It writes `SToHit+5` and `SDefense+1`, at selector 0, when `(AForester>0 AND TREE) OR (AMountaineer>0 AND ROCKY) OR (AWaterwalking>0 AND WET)`.
- **With Tactician (`:640-647`).** The doubled branch gives `+10`/`+2` plus First Strike and Negate First Strike.
- **Tactician is not a T03 key.** It is a wizard retort (`MODERN_WIZARD_RETORT_KEYS`) that an earlier row already admits. Favored Terrain with Tactician qualifies natively and matches the flat path.
- **The tooltip correction comes from these lines.** Pathfinding is never read.

## The qualified domain and each refusal (`warlordT03Refusals`, `cast_execution.js`)

1. **Natural Selection on a permanently Fantastic card.**
   - The calculator withholds all five writes (`naturalSelectionEligibleAt`, `!u.fantastic`), but the `GENaturalSelection` block has no Fantastic test.
   - Which Fantastic units reach `CreateUnit.CAS` is not established.
   - This is the same basis as T02's refusal 1.
2. **Wild game on a generic (`Special`) card.**
   - `RNG` is read after the generic conversion (`CreateUnit.CAS:80` onward), whose Dark Elf arm rewrites `SRanged`.
   - The card states no city race.
   - Coal, Iron, Nightshade and Power minerals stay qualified on generic cards. Their writes add a fixed amount to their own snapshot, whatever the conversion wrote.
3. **A resource count that is not a non-negative integer** (for example `nightshade: 2.5` or `powerMinerals: -1`).
   - `OREINRANGE` is a tile count, and `OREPOWER` is an `%I(...)` integer.
   - The calculator silently truncates such values (`parseInt`) or floors them at 0 (`Math.max(0, ...)`).

Malnourished, Uphill Battle and Favored Terrain have no refusal. Neither the calculator nor the script gates them, so they agree for every card, Fantastic and generic included.

## What changed

- **`Calculator/cast_execution.js`**:
  - new definitions: `WARLORD_T03_NATURAL_SELECTION_KEYS`, `WARLORD_T03_COUNT_KEYS`, `WARLORD_T03_EVIDENCE`, `WARLORD_T03_KEYS`, `warlordT03KeyInScope`, `warlordT03ValueStated` and `warlordT03Refusals`;
  - selection: `warlordT03Domain`;
  - domain: a skip for the T03 keys, plus the refusals;
  - coverage: the T03 marked cells are implemented, and the Malnourished producer row is live or inert depending on the mark;
  - `malnourished` removed from `excludedProducer`.
- **`Calculator/enchantments.js`**: the Favored Terrain tooltip premise now reads "Forester on forest, Mountaineer on rock or mountain, Waterwalking on ice or swamp".
- **`Calculator/presets_warlord_effects.js`** and **`Calculator/test_tree.js`**: one fixture (below).
- **`tools/unit_checks/derivation_stages.js`**: a T03 structural block covering:
  - each key alone qualifies and constructs no request;
  - the three refusals name their reasons;
  - Malnourished, Uphill Battle and Favored Terrain qualify on a Fantastic card, and Coal on a generic card;
  - the Malnourished producer row is live when marked and inert otherwise;
  - the six creation writes land once on `BaseUnits[0]` and are not replayed;
  - Uphill Battle and Favored Terrain write `Units[0]` once per pass, and the permanent record keeps none of their +15 To Hit, +10 To Defend or +1 Resistance;
  - after a second pass the published stats equal the flat derivation.
- **`Reference docs/F279.4.migration-plan.md`**: a completed-work row.
- **`TASKS.md`**: priority row 35 (T03) deleted. It had no body.

## What was measured

**New fixture.**
- `naturalSelectionNightshadeReplacesPowerMineralsWarlord`: B 6.000 (sd 4.899).
- Resistance is 3, plus Power minerals 2, then replaced by Nightshade 1 -> 4. Death Touch 0 fails at 0.6 x 10 hp.
- The alternatives: stacking would give res 6 -> 4.0, and Power minerals alone gives 5.0.
- `generate_preset_stdev.js --check` reports 0 lines to change.

**Mutations.** Each was applied, run and reverted:
- Make Nightshade stack (`res += n`): only the new fixture fails.
- Remove `reasons.push(...warlordT03Refusals(...))`: the structural check fails at "Natural Selection on a permanently Fantastic unit stays flat".

**Native versus flat probe.** This was a scratch instrument, not committed. It covered 1,760 cards: 22 mark sets x 4 races (Barbarian, Orc, Goblin, Special) x normal/Fantastic x 5 attack shapes (none, missile, magic, thrown, fire breath) x melee 0/3.
- **Mark sets:**
  - each key alone;
  - all eight together;
  - Nightshade with Pillar;
  - Wild game with Ludus;
  - Coal with Mother Fungus;
  - Malnourished with Rust;
  - Uphill with Hillfort;
  - Favored with Tactician;
  - Coal or Favored with Hierophany;
  - Wild game with Sanctify;
  - fractional and negative counts.
- **Compared fields:** atk, def, res, hp, rtb, figs, the three chances, displayDef, the ranged and thrown types, channel strengths and types, and the published ability set.
- **Result:** 980 cards qualified. Every one matched except for a pre-existing difference that is not T03's: with Rust on a permanently Fantastic card, the native path omits the `rust` ability label, while every number matches. That is C12.M's Rust admission, and it occurs without any T03 key.

## Left unproven or unresolved (not filled with defaults)

- **The Favored Terrain premise.** The script fires only for a unit with Forester, Mountaineer or Waterwalking.
  - `UNITS.INI` carries `Forester=Yes` (59 units) and `Waterwalking=Yes` (31), but `units_warlord.js` carries none of these flags.
  - So the calculator cannot refuse a card whose unit has none of them. The control is qualified on its stated premise, as T02 qualified buildings on their stated premise.
- **The upper bound of the resource counts.** `OREINRANGE`'s range, the city catchment size, is compiled behaviour that no existing reconstruction covers.
  - Every non-negative integer qualifies.
  - The UI offers Nightshade up to 99 and leaves Power minerals unbounded.
- **Script writes with no modelled reader:**
  - Wild game's `AForester` (read only by Favored Terrain, which the control states directly, and by out-of-scope healing and movement scripts);
  - the custom stats `SHunter`, `SGiantStrength`, `SToughSkin`, `SNaturalResist`, `SImmunized`, `SMalnourished` and `SResistBuff`, which are read only by `DisAbil.CAS` display and `COSpell.CAS:76-105` transfer.
- **Nightshade `true`.** `stats.js` maps `nightshade === true` to 1, which looks like a compatibility path. I left it untouched: it is F279.5a's input census to rule on.
- **The Stat derivation control census.** Rows `:1349`, `:1360` and `:1368` still describe the pre-migration capture. I did not edit them; the census is re-enumerated by F279.5a.

## Possible filings (not written to TASKS.md)

1. **Roster movement abilities (faithfulness).**
   - Carry `Forester`, `Mountaineer` and `Waterwalking` from `UNITS.INI` into `units_warlord.js` through the generator.
   - Then refuse or zero Favored Terrain on a unit with none of them, counting grants from Wild game, Inner Power and Marionette books.
   - Recommendation: file it.
2. **Resource-count extent (binary reconstruction, small).** Establish `OREINRANGE`'s catchment, then bound the two count controls. Recommendation: file it at low priority, or fold it into F338/U-work.
3. **Fantastic reachability of `CreateUnit.CAS` (binary reconstruction / G06).**
   - This is the same open question as T02's filing 5.
   - Precedent is also inconsistent: T01's Lava Smelter qualifies a Fantastic card, even though its calculator-only Fantastic gate is the same kind of disagreement that T02 and T03 refuse.
   - Recommendation: fold it into T02 filing 5 / G06, and include T01's case.

## Verification

Node v24.19.0.

- **`npm test`** passes:
  - citations;
  - comment quotations: 481 exact, 22 reflowed, 46 prose, 0 missing;
  - presets: 1,350 fixtures, 5,368 comparisons, 27,000 category comparisons, all passed;
  - node unit checks: 49,303 assertions, all passed.
- **`npm run citations`**: PASS. The provenance audit reports 530 formulas (455 verified, 75 unverified).
- **`node tools/comment_quotation_check.js`**: 0 missing.
- **`node tools/test_list_audit.js`**: "Every test is accounted for in both directions."
- **`node tools/generate_preset_stdev.js --check`**: 0 lines would change.
- **`git diff --check`**: clean.
- **The diagram** parses as XML.
- **Not run:** the paused UI suites 5-12.

## Visualization

[T03 flow](T03-terrain-resource-flow.svg) shows:
- selection, the domain and the three refusals;
- the coverage changes;
- `pilot.prepare`'s creation writes;
- the per-pass `b:uphillBattle` and `d:favoredTerrain` writes;
- publication.

The F279.5-owned flat fallback is drawn dashed red.

## To close T03

These questions are deferred to the sequence's `To close the sequence` block, because nothing in T04-T06 waits on them.

1. Accept the qualified T03 domain: the eight keys run native, and the three named refusals keep a card on the flat fallback. No authored number moves. **Recommendation: yes.**
2. Accept the Favored Terrain tooltip correction, which replaces "Amphibious, or Pathfinding" with the script's own Forester/Mountaineer/Waterwalking terrain pairs? **Recommendation: yes.**
3. File filing 1 (roster movement abilities for the Favored Terrain premise, faithfulness)? **Recommendation: yes.**
4. File filing 2 (resource-count extent)? **Recommendation: yes, at low priority.**
5. Fold filing 3 (Fantastic creation reachability, including T01's inconsistent Lava qualification) into T02's filing 5 / G06, rather than filing it separately? **Recommendation: yes.**
