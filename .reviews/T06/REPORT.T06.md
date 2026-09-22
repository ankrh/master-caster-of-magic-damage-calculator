# T06: Warlord late engineering and support grants (modern)

Method C, 2026-09-23. No reviewer was launched. Category: faithfulness.

## Outcome

**Finished within the plan's acceptance.** All six T06 cells select native execution and qualify wherever the calculator's gate agrees with the script. One named refusal keeps the single known disagreement on the flat fallback.

**Psycho Converter read the experience level one too low.** This is the one calculator change that goes beyond admission.
- The script's `GETSTAT(U,ALevel,0)` counts Recruit as 1. The step used the 0-based `levelRankOf`.
- The step now uses `levelRankOf(u.level) + 1`. That is how `soulFlayLevels` (`stats.js`) already reads the same stat.
- The fixture `psychoForceWarlord` moves from 2.850 / sd 1.107 to 3.050 / sd 1.091. At Champion the bonus becomes 21% instead of 17%.
- Four unit-check expectations pinned the old number and are updated.
- The tooltip now says "rounded toward zero" rather than "floor", which matches the script's `%I` (T04 noted this). It also says Recruit counts as Level 1.

**Corpus.** 11 fixture sides state a T06 key. Before T06 all 11 ran flat, because the key's cell was unresolved; I measured that on the stashed tree. All 11 now run native, and every fixture passes. The only expectation that changed is `psychoForceWarlord`'s. The measurement used a scratch instrument (not committed) that runs `presetToCardState` → `cardStateToDerivationInput` → `deriveUnitStats`.

## Cells and dependencies (enumerated here)

**T06 cells.** From the ownership appendix of `Reference docs/F279.4.migration-plan.md`. All are Warlord only:
`enchantment:fortification`, `enchantment:psychoConverter`, `enchantment:radio`, `enchantment:temporalEngineering`, `enchantment:xenopsychology`, `enchantment:xenoveterinary`.

**Dependencies** (execution row): T04 and T05. Both are finished in this sequence (`444ed39`, `b187181`), and `TASKS.md` has no row left for either.

**Audits that name T06:** F279.5b21, F279.5c11 (T06 → C03), F279.5c23 (T04 → T06) and F279.5c24 (T05 → T06).

**Producer rows.** All six keys are `nonRecord` inputs. Only two producers appear in origin rows that name a T06 step:

| Row | Producer | Live when |
|---|---|---|
| `haste`, `flying`, `illusionImmunity` (training) | `step:training:temporalDrive` | Outlander owner + Heat Power Engine + Temporal Engineering. The step also reads `u.powerEngine`, and Sailing for the last two rows. |
| `largeShield` regionD (with `d:rust`); `missileImmunity` regionD (with `d:hillfort`, `d:guardianWind:permanent` and the Hierophany strip) | `step:d:fortification` | Never blocks the row, as with T01's `d:hillfort`. |

The Xenoveterinary, Xenopsychology, Radio and Psycho Force steps write stats only. They have no producer rows.

## Claims re-derived from the scripts

Scripts are under `Reference docs/Script source/Warlord 1.5.12.9/`.

### Which writes are city-creation grants

`CreateUnit.CAS:1` declares `INPUT C - The city that produced the unit`.

**Temporal Engineering is a creation grant, and it has three more entrances.**

- **Creation.** `CreateUnit.CAS:686-692`:
  - `IF (SPELLSTATE(W,STMagitekAntiGravityDrive)=2)` sets `EncHaste` at `ABase`.
  - On a Sailing unit it also sets Flying and Illusion Immunity at selector 1.
  - The block is nested in the Heat Power Engine arm (`:680`) of `NOMECHUPGRADE`, which requires `SCustomAttribute(1)=1` (`:677`).
- **The Obsolescence pass.** `OverlandEndTurn.CAS:649-659`, inside the `STObsolescenceRearmament` block (`:389` to `:674`). It makes the same writes behind `GETENCHANTMENTFLAG(U,EncPowerEngine,1)>0`, with no Fantastic test.
- **The summon handlers.** `OLSpell.CAS:462-471` and `COSpell.CAS:489-498` make the same writes on `NEWU`, behind the same permanent Power Engine read.
- **The overland block does not fire.** `UnitCalcPre.CAS:917-919` exits on `IF INCOMBAT(U)`, so it writes nothing in tactical combat.

**Why the step gets no Fantastic term.**
- All four entrances make the same idempotent permanent writes behind a permanent Power Engine read.
- The calculator sets `powerEngine` only through `training:powerEngine` (T04).
- On a Fantastic card, or on a card Rebuild made Mechanical, the Power Engine can only come from the Obsolescence pass. T04 already refuses both cases.
- So wherever T04 qualifies the Power Engine, all four entrances agree. The step stands for all four, and like `training:powerEngine` it gets no `!u.fantastic` term.

**No race or type-id ruling applies.** The block tests neither. The type-id list at `UnitCalcPre.CAS:921-934` belongs to the overland-only block.

**Five effects are calculated per-pass writes, not grants.** All are selector 0, and none reads the producing city `C`.

- **Xenoveterinary:** `UnitCalcPre.CAS:1038-1048`.
  - Behind `IF FANTASTIC(U)` on the calculated record, it adds `XENOVETHP = %I(GETSTAT(U,SHP,0)/4)`, raised to at least 1, plus +10 To Hit.
  - The step's `max(1, floor(max(0,hp)/4))` gives the same value for every HP.
- **Xenopsychology and Radio:** `UnitCalcPre.CAS:1090-1100`.
  - Both sit behind the `NOTSAPIENS` gate, `BASEFANTASTIC(U)>0 %AND (GETSTAT(U,SMultiLabel,1)<>14)` (`:1062-1064`). In the calculator that gate is `outlanderSapiensAt`.
  - Xenopsychology adds +1 Resistance.
  - Radio adds +10 To Hit, +10 To Defend and +1 Resistance.
- **Psycho Converter:** `UnitCalc.CAS:1405-1409`.
  - It sits behind the soldier gate (`:1397-1399`), which is `outlanderCombatSoldierAt`.
  - The formula is `PSYCHE=%I( (GETSTAT(U,SResist,0)) * (GETSTAT(U,ALevel,0)) / 2 )`.
- **Fortification:** `UnitCalc.CAS:1062-1066`.
  - The gates are `ISBUILT(C,BMoats)`, `W=D` and the city box. Here `C` is the city being fought over, not the producing city.
  - The block reads the calculated `ALargeShield` at its own rank.

### The Psycho Converter level

Five sources show that `ALevel` counts Recruit as 1:
- `CreateUnit.CAS:729-737` writes Barracks as 2, War College as 3 and Altar of Battle as 4.
- `HELP.TXT:1486` says Barracks gives "+1 Level", and `:1506` says War College troops "start as Veterans".
- `DisAbil.CAS:818` tests the recruitment preview unit with `GETSTAT(U,ALevel,1)<>1`.
- `Levelbonus.INI` keys start at `Attack1`.
- The calculator already models the binary's `B.level := 1` (Destiny) and `U.level := 1` (Fantastic) as `'normal'`.

Soul Flay reads the same `ALevel(0)` through `THEORECTICALLEVEL` (`UnitCalcPre.CAS:1029`, `:1312`), and `soulFlayLevels` already adds 1.

### The refusal (`warlordT06Refusals`)

**Refusal 1: Xenoveterinary and Armorclad research, under an Outlander owner, on a permanently Fantastic card.**
- **The script path.** `OverlandEndTurn.CAS:400-407` (`!NOXENOVET!`) sits inside the Obsolescence block. On a `BASEFANTASTIC(U)` unit that is not yet Armorclad, when `STArmorClad=2`, it writes `EncArmorClad` at selector 1 and `SDefense +6`.
- **Why it is refused.** No control states Obsolescence Rearmament, so the card's permanent Defense can differ by 6.
- **Precedent.** This is the same gap as T04's refusals 1-3, and it uses the same `identity.fantastic` test.

**Gates that agree:**
- Xenoveterinary on its own, without an owner, or on a non-Fantastic card.
- Xenopsychology and Radio.
- Psycho Converter.
- Fortification.
- Temporal Engineering (above).

**Generic cards qualify.** The generic conversion (`CreateUnit.CAS:79-211`) writes nothing that a T06 block reads.

## Changed files

- **`Calculator/cast_execution.js`:**
  - adds `WARLORD_T06_*`, `warlordT06KeyInScope`, `warlordT06ProducerLive` and `warlordT06Refusals`;
  - selection: `warlordT06Domain`;
  - domain: a skip for T06 keys, and the refusal push;
  - coverage: the marked cells, a live/inert branch for the three `training:temporalDrive` rows, and a clause saying `d:fortification` never blocks its rows;
  - removes `training:temporalDrive` and `d:fortification` from `excludedProducer`. This is cleanup only: the mutation below shows the entry is not load-bearing.
- **`Calculator/stats_sequence.js`:** `d:psychoForce` uses `levelRankOf(u.level) + 1`, with the evidence in a comment.
- **`Calculator/combat_abilities.js`:** the `levelRankOf` comment now says the ordinal is 0-based and that the two `ALevel` reads add 1.
- **`Calculator/enchantments.js`:** the Psycho Converter tooltip.
- **`Calculator/presets_curses_and_undead.js`:** the `psychoForceWarlord` expectation, description and vacuity deltas. I recomputed the deltas by hand: 1.05 and 2.73.
- **Unit-check expectations updated for the level fix:**
  - `tools/unit_checks/warlord_abilities.js`: 0.57 → 0.61 and 0.47 → 0.51.
  - `tools/unit_checks/derive_unit_stats.js`: 0.35 → 0.37.
  - `tools/unit_checks/ability_origins.js`: 0.36 → 0.39.
- **`tools/unit_checks/derivation_stages.js`:** a T06 structural block. It checks:
  - each key qualifies alone and makes no cast request;
  - the refusal applies and names its reason;
  - six neighbouring cases qualify;
  - the three `temporalDrive` rows are live or inert as expected;
  - `temporalDrive` is written once to `BaseUnits[0]` and not replayed;
  - per-pass writes land on `Units[0]` once per pass and do not accumulate;
  - Fortification's Large Shield is on the calculated record only;
  - after a second pass the published result equals the flat result;
  - Xenoveterinary's HP is on the calculated record only and does not accumulate.
- **`Reference docs/F279.4.migration-plan.md`:** a completed-work row.
- **`TASKS.md`:** priority row 41 deleted (it had no body).

## Measured

**`psychoForceWarlord`, derived by hand.**
- Champion Resistance 7 gives %I(7×6/2) = 21.
- To Hit is 30 + 10 + 21 = 61%.
- Five dice give a mean of 3.050 and sd √(5×0.61×0.39) = 1.091.

**Mutations.** Each was applied, run and reverted.

| Mutation | Result |
|---|---|
| Drop the refusal push | Fails: "T06: Xenoveterinary with Armorclad on a permanently Fantastic unit stays flat: expected flat, got cast" |
| Drop the domain skip | Fails: "T06: temporalEngineering selects and qualifies native execution: expected cast, got flat" |
| Revert the Psycho `+ 1` | Fails: "Psycho Force adds trunc(7 * 6 / 2)=21% To-Hit (Champion is engine level 6): expected 0.61, got 0.57" |
| Restore `training:temporalDrive` in `excludedProducer` | Stays green, so the entry is not load-bearing. |

**Native-versus-flat sweep** (scratch instrument, not committed).
- **What was run:** 5,130 cards. That is 19 mark sets × 3 races (Barbarian, Orc, generic) × normal/Fantastic × 5 innate sets × 3 attack shapes × 3 levels.
- **Result:** 4,158 cards ran native, and 189 of those differ from flat.
- **None of the 189 comes from T06.** They are two known differences:
  - the Rust label with Fortification on Fantastic cards, which is T03's;
  - Rebuild's labels with Temporal Engineering + Heat Power Engine, which is T04/T05's.

## Unresolved (not filled with defaults)

- **Obsolescence Rearmament has no control** (T04 filing 1). This is the basis of the refusal.
- **The Anti-Gravity summon entrances are not modelled** (F341 filing A).
- **Heroism, Crusade and the Warlord retort have no controls.** Each would raise the `ALevel` that Psycho Converter and Soul Flay read.
- **Fortification's moat terrain (`UnitCalc.CAS:1068` onward) and strategic +4 Defense (`UnitCalcPre.CAS:1833`) remain unmodelled.**
- **The hover chain for `training:temporalDrive` was not re-probed.** It relies on T05's `modernCreationHoverTrace`.

## Possible filings (not written to TASKS.md)

1. **One home for the engine level (other).** `levelRankOf(level) + 1` is now spelled at two sites: Soul Flay (`stats.js`) and Psycho Force (`stats_sequence.js`). Move it into an `engineLevelOf` helper in `combat_abilities.js`. Recommendation: file it at low priority.

## Verification

Node v24.19.0.

**`npm test`**, run in the background under AGENT_WORKFLOW's exception:
- **First run:** exit 1. `ability_origins.js` failed with "and Psycho Force with them: expected 0.36, got 0.39". That expectation was stale after the level fix, and I updated it.
- **Second run:** exit 0.
  - Citations: PASS.
  - Provenance: 532 formulas (457 verified, 75 unverified); 41 tooling assertions.
  - Comment quotations: 489 exact, 24 reflowed, 46 prose, 0 missing.
  - Presets: 1,364 fixtures, 5,424 comparisons and 27,280 category comparisons, all passed.
  - Node unit checks: 49,710 assertions, all passed.

**Other checks:**
- `node tools/test_list_audit.js`: "Every test is accounted for in both directions."
- `node tools/generate_preset_stdev.js --check`: 0 lines would change.
- `git diff --check`: clean.
- The diagram parses as XML.

**Not run:** the paused UI suites 5-12.

## Visualization

[T06 flow](T06-late-engineering-flow.svg) shows selection, the domain and the refusal, coverage, the Temporal Drive creation write, and the per-pass writes with the Psycho Force level fix highlighted. The F279.5-owned flat fallback and the unmodelled entrances are drawn red dashed.

## To close T06

These are deferred to the sequence's `To close the sequence` block, because nothing in the later rows waits on them.

1. Accept the qualified T06 domain: the six keys run native, and the one named refusal stays flat? **Recommendation: yes.**
2. Accept the Psycho Converter level fix (`ALevel` counts Recruit as 1)? It moves `psychoForceWarlord` from 2.850 to 3.050, and four unit-check expectations with it. **Recommendation: yes.**
3. File filing 1 (one home for the engine-level conversion)? **Recommendation: yes, low priority.**