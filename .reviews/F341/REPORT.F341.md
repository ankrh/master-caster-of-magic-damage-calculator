# F341: Fantastic units cannot be built in a city (T01-T03 creation grants)

Method C, 2026-09-22. No reviewer was launched. Category: faithfulness.

## Outcome

**Finished.** The user's ruling (CLAUDE.md, *Damage calculator purpose and non-goals*): "Fantastic units cannot be built in a city."

On a permanently Fantastic Warlord card, every T01-T03 creation grant now runs native and writes nothing. The two Fantastic refusals that used to keep such a card flat are gone:
- T02 refusal 1, `'T02: creation-hook reachability for a permanently Fantastic unit'`;
- T03's `'T03: Natural Selection Fantastic gate the creation block does not carry'`.

Three gates that had no Fantastic term now carry one:
- **the six unique buildings**, through `racialBuildingReaches`;
- **Pillar of Faith's Lucky step**;
- **Malnourished**.

Before this change, a Fantastic card of a building's own race, or a Fantastic card with Malnourished, would have received the write on the native path. Malnourished was already native on a Fantastic card, so it actually received the write.

## The set of city-creation grants, re-derived

All script paths are under `Reference docs/Script source/Warlord 1.5.12.9/`.

**Scope.** `CreateUnit.CAS:1-3` declares its input as `C - The city that produced the unit`. Every block that follows reads that city: `ISBUILT(C,...)`, `CITYENCHANT(C,...)`, `OREINRANGE(C,...)` and `GETCITYDATA(C,CDFOOD)`. The file contains no `BASEFANTASTIC` and no `ISHERO` (grep). So under the ruling, none of its blocks runs on a Fantastic unit.

The T01-T03 controls whose writes are `CreateUnit.CAS` blocks:

| Control(s) | Block | Fantastic term before F341 | After |
|---|---|---|---|
| 5 Lava Smelter grants (T01) | `:476-500` | `lavaSmelterGrantSteps`: `!unitType.startsWith('fantastic_')` (from the retrain entrance's `BASEFANTASTIC`, `OverlandEndTurn.CAS:446`) | unchanged; comment now cites the ruling for the CreateUnit entrance |
| Military Workshop (T02) | `:249-273` | `baseNormalTrainingUnit` (`!isHero && !isFantasticBase`) | unchanged |
| Pool, Dragon Mound, Ludus Agoge, Altar of the Moon, Sancta Basilica (and its 6 arms), Mother Fungus (T02) | `!NOBARAY!`..`!NOMOTHERFUNGUS!` | **none**, only race/hero | `racialBuildingReaches` = `!isFantasticBase && (own race or Special)` |
| Pillar of Faith Resistance (T02) | `:575-597` | `pillarOfFaithCountAt`: `!u.fantastic` | unchanged; comment now names the ruling and the summon route |
| Pillar of Faith Lucky (T02) | same block, `ALucky` write | **none** | `when: pillarOfFaithLuckySelected && !u.fantastic && !u.lucky` |
| Coal, Iron, Wild game, Nightshade, Power minerals (T03) | `:532-562` | `naturalSelectionEligibleAt`: `!u.fantastic` | unchanged; comment now names the ruling |
| Malnourished (T03) | `:615-621`, `IF (BASETURN()>0) %AND ( GETCITYDATA(C,CDFOOD) < 2*(POPUNITS(C)) )` | **none** | `training:malnourished` `when: u => !u.fantastic` |

Three controls are not creation grants and are unchanged:
- **Hillfort (T01)**: `UnitCalc.CAS`.
- **Uphill Battle (T03)**: `UnitCalcPre.CAS`.
- **Favored Terrain (T03)**: `UnitCalc.CAS`.

These are calculated writes each recalculation makes. A Fantastic card with any of them still qualifies, and a structural check asserts it.

**Row claim not reproduced: Lava Smelter.** The row said Lava Smelter "currently qualifies Fantastic cards and applies". Measured, it did not apply. The `fantastic_` gate already refused all five writes, and `lavaSmelterFantasticExcludedWarlord` pins that. The card was already native, so Lava needed only its comment changed.

**The `fantastic` read.** Three spellings are in use:
- `isFantasticBase` (`statRecord.fantastic`);
- the running `u.fantastic` at `training` rank;
- `legacyUnitTypeFromRecord(statRecord).startsWith('fantastic_')`.

All three are the permanent record's `fantastic` at `template` rank:
- `stats.js:136-139`;
- `legacyUnitTypeFor`, `stats_identity.js:357-364`;
- the invariant stated in `stats.js` ("`isFantasticBase` and the running `u.fantastic` are the same read here, in all five versions").

The combat-summoned mark writes `fantastic: true` into `statRecord` (`stats.js:106`), so a combat-summoned card is refused too. I used each gate's existing idiom rather than merging the three spellings (decision 3).

## How the Pillar controls read on a Fantastic card

This is not an analogy with the creation route. Both routes into a Pillar block leave the unit non-Fantastic when it reads:

- **Creation route.** `CreateUnit.CAS`'s Pillar block (`:575-597`) is closed to a Fantastic unit by the ruling.
- **Summon route.** The Pillar blocks at `OLSpell.CAS:325-348` and `COSpell.CAS:352-375` both sit inside the Air Support Doctrine branch:
  - it opens `IF (SP<>STAirSupportDoctrine) THEN { GOTO "NOTAIRSUPPORT"; }` (`OLSpell.CAS:181`, `COSpell.CAS:208`);
  - `MASTER.CAS:403` gives `STAirSupportDoctrine = 380`;
  - `spells.ini [380]` has `SummonedUnit=364`, which is Aerial Support Drones, `Fantastic=Yes` in `UNITS.INI [364]`;
  - before either Pillar block the branch writes `IF BASEFANTASTIC(NEWU) THEN { SETSTAT(NEWU,AFantastic,1,0); SETSTAT(NEWU,ALevel,1,1); }` (`OLSpell.CAS:184-187`, `COSpell.CAS:211-214`).

So the summon Pillar block always reads a non-Fantastic unit, and the ruling does not remove it. On a Fantastic card, both Pillar controls correctly write nothing.

**What the calculator cannot represent.** A drone that arrived through Air Support Doctrine is permanently non-Fantastic, with `EncSpiritLink`, and takes the fortress city's Pillar faith and Lucky, and possibly its Lava Smelter grants (`OLSpell.CAS:380-415`). The calculator does not model that summon. Roster card 364 stays Fantastic. Marking Spirit Link on it clears `fantastic` only in `buffs`, after the `training` Pillar step. So a summoned drone's Pillar/Lava grants are unreachable today (decision 2, filing A).

## What changed

- **`Calculator/stats.js`**:
  - `racialBuildingReaches` carries `!isFantasticBase`;
  - the Natural Selection and Pillar comments name the ruling and the summon route.
- **`Calculator/stats_sequence.js`**: the `pillarOfFaith:lucky` `when` reads `!u.fantastic`.
- **`Calculator/combat_abilities.js`**: `training:malnourished` gets `when: u => !u.fantastic`.
- **`Calculator/stats_identity.js`**: the Lava gate comment cites the ruling.
- **`Calculator/cast_execution.js`**:
  - both Fantastic refusals are removed;
  - `warlordT02Refusals` gains `cityBuilt = !identity.fantastic`, which suppresses the generic-conversion, reaching-building (two buildings, Lava GOTO) and Pillar-faith-consistency refusals on a Fantastic card, since no block is reached;
  - the faith-range refusal is kept;
  - T03's Wild-game generic refusal now requires a non-Fantastic card;
  - comments are updated.
- **Fixtures:**
  - `pillarOfFaithLuckyFantasticWarlord` moves B 2.000/1.000 -> 2.400/0.980, desc rewritten;
  - new `poolOfRepentanceFantasticRakhshasaWarlord`, B 5.000;
  - new `malnourishedFantasticRefusedWarlord`, B 2.000;
  - both new keys are registered in `Calculator/test_tree.js`.
- **`tools/unit_checks/derivation_stages.js`**:
  - the T02 "permanently Fantastic unit stays flat" and T03 "Natural Selection on a permanently Fantastic unit stays flat" checks are replaced;
  - new check: each of the nine T02 controls on a Fantastic card of the admitting race, plus a Fantastic generic card with Workshop and Pillar, runs native and derives the same stats and present abilities/riders/attacks as the unmarked card;
  - new check: each Natural Selection resource and Malnourished, on a Fantastic and a Fantastic-generic card, the same;
  - the "Fantastic qualifies" loop now covers only Uphill Battle and Favored Terrain.
- **Reference docs:** the T02 and T03 rows of `F279.4.migration-plan.md`, and the WS-B row of `Stat derivation control census.md`.
- **`TASKS.md`:** priority row 37 and the `## F341` body are deleted.

## What was measured

**Fixture means**, derived by hand:
- *Lucky on a Fantastic card.* Poison 4 (CoM -1) vs res 5 gives pFail 0.6 over 4 dice: 2.4, sd sqrt(4 x 0.6 x 0.4) = 0.980.
- *Pool on a Fantastic Rakhshasa.* def 0 stays 0: 5 hits, 5.0.
- *Malnourished on a Fantastic card.* def 3 stays 3 at 100% block: 2.0.

**Mutations.** Each was applied, run over the preset corpus and reverted. Each fails exactly one fixture:
- `racialBuildingReaches` -> `true`: `poolOfRepentanceFantasticRakhshasaWarlord` (4 vs 5).
- the Malnourished `when` -> `true`: `malnourishedFantasticRefusedWarlord` (4 vs 2).
- the Lucky `!u.fantastic` removed: `pillarOfFaithLuckyFantasticWarlord` (2 vs 2.4).

**Corpus effect.** Only `pillarOfFaithLuckyFantasticWarlord` moved. It was the one Fantastic T02 side F340 counted, and it previously ran flat on refusal 1.

## Left unproven or unresolved

- **The Air Support Doctrine summon is not modelled** (above). This is decision 2, filing A.
- **Altar of the Sun and Alumni of Academy are not changed.** They are F243's cells, not T02's. Altar of the Sun's gate (`baseUnitRace === 'Hawkmen' && !isHero`) has no Fantastic term either. F243 should apply the ruling (filing B).
- **Survival Instinct** already refuses Fantastic (`isNormalUnitType(baseUnitType)`). It was not re-audited beyond reading that gate.
- **Two identity spellings in the domain.** The domain's `identity.fantastic` (`unitIdentityRecordSeed`) may not include the combat-summoned write that `stats.js` adds. For a combat-summoned non-Fantastic card, the domain may compute a "reaching" building that `stats.js` then withholds. The consequence is only a flat-versus-native choice, not a wrong number, and I did not probe it.
- **The ruling itself** is taken as given. `UNITS.INI` gives a few Fantastic units a nonzero `Building1`: 211 Cathedral, 253 Maritime Guild, 279 and 364 Fantastic Stable. I did not establish whether the engine lets any city build a race 15-20 unit. The Warlord manual describes Ethereal Knight (211) as summoned, so I found no evidence against the ruling.

## Rule for T04-T06

Any grant whose write is a `CreateUnit.CAS` block reads the producing city `C`, and so is unreachable on a permanently Fantastic unit. This follows from the ruling and from `CreateUnit.CAS:1-3`. For such a grant:
- the card runs native;
- the step's `when` carries the permanent Fantastic term:
  - `!isFantasticBase` as a closure constant, or
  - the running `u.fantastic` at `training` rank, which is the same value;
- the control writes nothing;
- no Fantastic refusal is added to the T0x refusal list;
- any refusal that presumes the block was reached (generic conversion, chain GOTOs, cross-block counts) is suppressed on a Fantastic card.

Two kinds of write are not covered by this rule:
- **Other entrances**, such as the `OverlandEndTurn.CAS` garrison and retrain upgrades, the Air Support Doctrine summon branch and `COSpell.CAS` Budding: each is gated by its own test, and the ruling does not remove it.
- **Calculated writes that recur on every recalculation**: these are not creation grants.

## Possible filings (not written to TASKS.md)

- **A (faithfulness).** Model the Air Support Doctrine summon:
  - a mark that makes the `STAirSupportDoctrine` branch's permanent writes at template/training rank, which clears base Fantastic and resets level;
  - so that the fortress-city Pillar and Lava blocks and the Outlander research writes read a non-Fantastic unit.

  Needs a new input. Recommendation: file, low priority.
- **B (faithfulness).** Apply the Fantastic ruling to Altar of the Sun and Alumni of Academy within F243. Recommendation: fold into F243, alongside F340's filing A.

## Verification

Node v24.19.0.

- **`npm test`**: exit 0. It was run in the background because `node_unit_checks` alone exceeded the 600 s foreground ceiling on the first attempt. That is the stated exception in `AGENT_WORKFLOW.md`.
  - citations: PASS, 530 formulas (455 verified, 75 unverified), 41 tooling assertions;
  - comment quotations: 483 exact, 24 reflowed, 46 prose, 0 missing;
  - presets: 1,354 fixtures, 5,384 comparisons, 27,080 category comparisons, all passed;
  - node unit checks: 49,345 assertions, all passed.
- **`npm run citations`**: PASS.
- **`node tools/comment_quotation_check.js`**: 0 missing.
- **`node tools/test_list_audit.js`**: "Every test is accounted for in both directions."
- **`node tools/generate_preset_stdev.js --check`**: 0 lines would change.
- **`git diff --check`**: clean.
- **The diagram** parses as XML.
- **Not run:** the paused UI suites 5-12.

## Visualization

[F341 Fantastic city-grant flow](F341-fantastic-city-grants-flow.svg) shows:
- the removed refusals;
- the new `cityBuilt` guard;
- the three gates that gained a Fantastic term, and the four that already carried one;
- the F279.5-owned flat fallback (orange, dashed);
- the unmodelled Air Support Doctrine route.

## To close F341

1. Accept that the Lava Smelter half needed no behaviour change? The row assumed Fantastic cards received the grant; they did not. **Recommendation: yes.**
2. File filing A: model the Air Support Doctrine summon, so a summoned drone reads non-Fantastic for the fortress-city Pillar/Lava grants? **Recommendation: yes, low priority.** Until then a drone card cannot receive them.
3. Keep the three existing spellings of the permanent Fantastic read (`isFantasticBase`, training-rank `u.fantastic`, the `fantastic_` unit-type prefix) rather than a rewrite to one named "city-built" predicate? **Recommendation: yes for now.** They are one value by a stated invariant. The rewrite would touch about ten gates across four files, and is worth doing when T04-T06 add more.
4. Fold filing B (the ruling applied to Altar of the Sun and Alumni of Academy) into F243? **Recommendation: yes.**
