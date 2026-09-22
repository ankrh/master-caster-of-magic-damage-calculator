# T04: Warlord engineering and attribute grants (modern)

Method C, 2026-09-22. No reviewer was launched. Category: faithfulness.

## Outcome

**Finished within the plan's acceptance.** All seven T04 cells select native execution and qualify wherever the calculator's gate agrees with the script. Four refusals keep the named disagreements on the flat fallback.

Two calculator changes go beyond admission. Each has a new fixture:

1. **Artificer on a permanently Fantastic card now writes nothing.** This applies the F341 rule. `artificerFantasticRefusedWarlord` pins it at 1.000. Before, the card received the whole retort package (2.000).
2. **A native-path Pneuma Reactor bug is fixed.**
   - **The bug.** `d:pneumaField` wrote only the scalar `lifeSteal`, but the modern publication reads Life Steal from the native global `attackflags`. So on a card that already carried Life Steal, the native path published the old value: -1 where -3 is correct.
   - **The fix.** The step now reads and writes `attackflags` in cast mode.
   - **The fixture.** `pneumaFieldStacksLifeStealWarlord` pins 3.600. The unfixed native path gives 2.100.
   - The flat path was already right.

**Corpus coverage.** 51 fixture sides state a T04 key. None ran native before; 16 do now. The other 35 stay flat for reasons outside T04:
- **A T05/T06 key:** `explosive`, `rocketry`, `energyBeamWeapons`, `psychoConverter`, `radio`, `ballisticsTraining`, `militaryDrilling`, `xenoveterinary`, `temporalEngineering` or `fortification`.
- **A hero.**
- **The roster special-unit refusal:** `armorcladArmorWarlord.b`.

## Cells and dependencies (enumerated here)

**T04 cells.** From the ownership appendix of `Reference docs/F279.4.migration-plan.md`, all Warlord only:
- `enchantment:armorcladReform`
- `enchantment:artificer`
- `enchantment:heatPowerEngine`
- `enchantment:magitekEngineering`
- `enchantment:magitekScience`
- `enchantment:pneumaReactor`
- `enchantment:outlanderWizard`

The plan's other T04 mentions are:
- the group and execution rows, which name the dependencies N06.a, N06.b, N06.c, T07.M and C12.M;
- B02.Mh;
- audits F279.5b21, F279.5c14, F279.5c23 and F279.5c24.

**Producer rows the keys admit.** All seven keys are `nonRecord` inputs. The rows are:

| Row | Producer | Note |
|---|---|---|
| `armorclad` | `step:training:armorclad` | |
| `powerEngine` | `step:training:powerEngine` | |
| `resistMagic` row 1 | `step:training:magitekScience` | |
| `largeShield` regionB | `step:b:magitekEngine` | shared with the H01 Marionette producer |
| `lifeSteal` regionD | `step:d:pneumaField` | |

`excludedProducer` previously excluded all five unconditionally.

Some rows admit a T04 key but belong to other groups. They stay inert because their own keys still refuse:
- `training:energyCannon`
- `d:energyWeaponry`
- `training:temporalDrive`
- Military Workshop via Rocketry
- `b:bombsGrenades`

**Dependencies.** No priority row for N06.a/b/c, T07.M or C12.M remains in `TASKS.md`. I read the machinery they left, which is in the code:
- `MODERN_CUSTOM_ATTRIBUTE_KEYS`;
- the modern loadout keys;
- the C12.M Rebuild, Spirit Link, Destiny, Sanctify and Rust admissions.

## Claims re-derived from the scripts

Scripts are under `Reference docs/Script source/Warlord 1.5.12.9/`.

### Which writes are city-creation grants

`CreateUnit.CAS:1-5` takes the producing city and sets `W=CITYOWNER(C)`.

- **Artificer is a city-creation grant.**
  - Its block is `IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1)` (`:38-48`).
  - Its one other entrance is the Air Support Doctrine summon (`OLSpell.CAS:181-230`, `COSpell.CAS:208-257`). That entrance clears the drone's Fantastic flag first. It is not modelled (F341 filing A).
- **Heat Power Engine, Armorclad and Magitek Science are creation grants with a second entrance.**
  - Their arms sit in `NOMECHUPGRADE` (`:677-711`). That block is inside the Evil Presence-absent block at `:626`.
  - The second entrance is the `OverlandEndTurn.CAS` upgrade pass. It sits behind `STObsolescenceRearmament` (`:389`).
  - Within that pass, `NOMECHANICALUPGRADE` (`:411-433`) has no Fantastic test.
  - `NOMAGITEKSCI` (`:436-444`) writes Resist Magic on any Armorclad unit.
- **Three effects are calculated per-pass writes, not grants.** All three sit behind `GETWIZARDDATA(W,WDMuggleWizard)`.
  - **Battle Armor:** `UnitCalcPre.CAS:1104-1116`.
  - **Magitek Engineering:** `UnitCalcPre.CAS:1051-1060`. It reads the calculated `EncPowerEngine` and `STMagitekPowerEngine`.
  - **Pneuma Reactor:** `UnitCalc.CAS:1392-1420`.
- **`outlanderWizard` is that `WDMuggleWizard` term.** It writes nothing alone. `deriveOutlanderReformRecord` ANDs it into every research read.

### Artificer

- **The problem:** the retort runs before the generic conversion (`CreateUnit.CAS:79-211`), and two arms of that conversion read the retort's writes:
  - the Goblin arm scales `SAttack` and `SRanged` by `%I(.../5)`;
  - the Dark Elf arm tests `SRanged>0`.
- **Why it can't qualify:** the card states no city race, so the conversion's result is unknown.
- **Consequence:** a non-Fantastic generic Mechanical card is refused. In the roster that is units 35, 36, 37, 38, 218 and 257.
- **No other ruling applies:** the block has no race or type-id test, so the off-race and type-id rulings do not come up.

### Armorclad, Power Engine and Magic Science

- **Where both entrances agree:** a template-Mechanical, non-Fantastic card. Such a card qualifies.
- **Cards the creation entrance cannot reach:**
  - a permanently Fantastic Mechanical card: roster 363 Clockwork Tinmen and 364 Aerial Support Drones;
  - a card that Rebuild made Mechanical after it was built.
- **Why those two are refused:**
  - For both, the grant exists only under Obsolescence Rearmament, and no control states that research.
  - The calculator's `permanentMechanical` applies the grant anyway.
- **Generic cards qualify.** The generic conversion writes no `SCustomAttribute` or `EncPowerEngine`, and its Defense changes are only additive.

### Battle Armor

- **The script's gate:** `BASEFANTASTIC=0`, and no permanent `EncArmorClad`, and `SCustomAttribute(1)<>1`.
- **The calculator's gate:** `battleArmorEligible && !base.fantastic`.
- **Why they agree:** the permanent-Armorclad term cannot be true on a modelled non-Mechanical, non-Fantastic card.

### Magitek Engineering

No modelled step clears `EncPowerEngine`. So the pre-sequence `reform.magitekEngine` equals the record read.

### Pneuma Reactor

- **What the script reads and writes:** `AFLifeSteal` at selector 0, flag index 1.
  - That is the global record, the same one T02's `AFPoison,1,1` uses.
  - An absent rider is the `>0` arm.
- **The soldier gate** is unchanged (`outlanderCombatSoldierAt`).
- **The refusal:**
  - The overland pass also writes a permanent `EncFrenzy` on a permanently Undead unit under Pneuma Reactor (`OverlandEndTurn.CAS:391-398`). It is behind the same Obsolescence gate.
  - The calculator writes no Frenzy.
  - So the card is refused when an Undead source is stated: innate `undead`, or marked `undead`, `revenant` or `vampirism`.

## The four refusals (`warlordT04Refusals`, `cast_execution.js`)

1. Armorclad or Heat Power Engine, under an Outlander owner, on a permanently Fantastic card with innate Mechanical.
2. The same, on a card that is Mechanical only through marked Rebuild.
3. Pneuma Reactor, under an owner, with a stated Undead source.
4. Artificer on a non-Fantastic generic card with innate Mechanical.

Heroes are refused earlier ("hero constructor and equipment").

## Changed files

- **`Calculator/cast_execution.js`:**
  - adds `WARLORD_T04_*`, `warlordT04KeyInScope`, `warlordT04ProducerLive` and `warlordT04Refusals`;
  - selection: `warlordT04Domain`;
  - domain: a skip for T04 keys, plus the refusals;
  - coverage: the marked cells, and a live/inert branch for the five producer rows;
  - removes the five producers from `excludedProducer`;
  - updates the Military Workshop coverage comment.
- **`Calculator/combat_abilities.js`:** the `training:artificer` `when` gains `!u.fantastic`.
- **`Calculator/stats_sequence.js`:** cast-mode `d:pneumaField` reads and writes `attackflags.lifesteal` and its value.
- **`Calculator/enchantments.js`:** two tooltip fixes.
  - Artificer now says "non-Fantastic Mechanical".
  - Pneuma Reactor now says "rounded toward zero", matching the script's `%I` and the step's `Math.trunc`.
- **`Calculator/presets_buildings_and_machines.js`, `Calculator/presets_curses_and_undead.js`, `Calculator/test_tree.js`:** the two fixtures.
- **`tools/unit_checks/derivation_stages.js`:** a T04 structural block of 73 assertions.
  - **Qualification:** each key selects and qualifies alone and constructs no request. The four refusals name their reasons. Four neighbouring cases qualify.
  - **The Fantastic rule:** Artificer on a Fantastic card writes nothing.
  - **Producer rows:** the five rows are live or inert as expected.
  - **Creation writes:** they land once on `BaseUnits[0]` and are not replayed.
  - **Per-pass writes:** they land once per pass on `Units[0]` and do not accumulate. A second pass gives Life Steal -4, not -7.
  - **Battle Armor:** calculated only.
  - **Agreement with flat:** after a second pass, the published values equal the flat derivation.
- **`Reference docs/F279.4.migration-plan.md`:** a completed-work row.
- **`TASKS.md`:** priority row 39 deleted. It had no body.

## Measured

- **Fixtures, derived by hand:**
  - **Artificer on a Fantastic card:** atk 1 at 100% against def 0 gives 1.000. The non-Fantastic twin gives 2.000.
  - **Pneuma stacking on Life Steal -1:**
    - The new Life Steal is -1 - %I(5/2) = -3.
    - Against Resistance 5 the effective resistance is 2, so a d10 steals 1 to 8.
    - Mean 3.6; sd = √(20.4 − 12.96) = 2.728.
- **Mutations.** Each was applied, run and reverted:
  - Drop Artificer's `!u.fantastic`: the T04 block fails, and the fixture gives 2.000.
  - Drop the cast-mode `attackflags` branch: the T04 block fails, and the fixture gives 2.100.
  - Drop the push of the refusals: the T04 block fails at the first refusal.
- **Native-versus-flat probe** (scratch instrument, not committed):
  - **What was run:** 4,032 cards. That is 28 mark sets × 3 races × normal/Fantastic × 3 attack shapes × 4 innate sets × melee 0/3.
  - **Result:** 3,546 cards ran native. Every one matched flat except three differences.
  - **None of the three is T04's.** Each also occurs without any T04 key:
    - the `rust` label on Fantastic cards, already in T03's report;
    - Rebuild's Armor Piercing, Death Immunity, Illusion Immunity and Clergy labels;
    - **Destiny on an already-Fantastic card.** Native writes nothing, while flat applies Apotheosis (def 2 against 6). C12.M's report does not state this; see filing 2.

## Unresolved (not filled with defaults)

- **Obsolescence Rearmament** (`MASTER.CAS:407`) has no control. It is the whole basis of refusals 1-3.
- **Two unstated city facts are taken as absent,** following the T02/T03 convention:
  - the Necropolis creation Frenzy (`CreateUnit.CAS:743-748`);
  - Evil Presence (`:239`, `:626`).
- **Research prerequisites are not refused** (`OverlandEndTurn.CAS:1097-1205`). Each block reads only its own `SPELLSTATE`, and the calculator agrees with the script for every stated combination, including unreachable ones.
- **Research without `outlanderWizard` writes nothing.**
  - The tooltip states that premise.
  - Whether a non-Outlander wizard can reach research state 2 by some other route, for example trading, is not established.
- **The Psycho Converter tooltip** still says "floor". That is T06's cell, so I left it.

## Possible filings (not written to TASKS.md)

1. **An Obsolescence Rearmament input (decision, then faithfulness).** Two options:
   - add a control stating the research, so refusals 1-3 can qualify both ways; or
   - rule that the fresh-unit starting-state convention excludes the end-of-turn upgrade pass. Armorclad and Power Engine would then write nothing on Fantastic or Rebuilt Mechanical cards, which is not what today's flat path does.

   Recommendation: file it as a decision.
2. **Destiny on an already-Fantastic card, native against flat (faithfulness, a C12.M follow-up).** Establish which path is faithful and fix the other. Recommendation: file it.

## Verification

Node v24.19.0.

- **`npm test`:** exit 0. It ran in the background, under AGENT_WORKFLOW's exception.
  - Citations: PASS.
  - Comment quotations: 485 exact, 24 reflowed, 46 prose, 0 missing.
  - Presets: 1,363 fixtures, 5,420 comparisons and 27,260 category comparisons, all passed.
  - Node unit checks: 49,560 assertions, all passed.
- **`npm run citations`:** PASS.
  - Provenance: 532 formulas (457 verified, 75 unverified).
  - Tooling: 41 assertions.
- **`node tools/comment_quotation_check.js`:** 0 missing.
- **`node tools/test_list_audit.js`:** "Every test is accounted for in both directions."
- **`node tools/generate_preset_stdev.js --check`:** 0 lines would change.
- **`git diff --check`:** clean.
- **Not run:** the paused UI suites 5-12.

## Visualization

[T04 flow](T04-engineering-grants-flow.svg) shows:
- selection, the domain and the four refusals;
- coverage;
- `pilot.prepare`'s creation writes, including Artificer's new Fantastic term;
- the per-pass writes, including the `d:pneumaField` fix.

Drawn dashed red: the F279.5-owned flat fallback, the unmodelled Obsolescence pass and the drone summon.

## To close T04

These are deferred to the sequence's `To close the sequence` block, because nothing in T05 or T06 waits on them.

1. Accept the qualified T04 domain: the seven keys run native, and the four named refusals stay flat? **Recommendation: yes.**
2. Accept that Artificer writes nothing on a permanently Fantastic card? This is the F341 rule. It moves the `artificerFantasticRefusedWarlord` scenario from 2.000 to 1.000. **Recommendation: yes.**
3. Accept the native `d:pneumaField` `attackflags` fix and the two tooltip corrections? **Recommendation: yes.**
4. File filing 1 as a decision (an Obsolescence Rearmament input, or a fresh-unit ruling that excludes the upgrade pass)? **Recommendation: yes.**
5. File filing 2 (Destiny on an already-Fantastic card, native against flat)? **Recommendation: yes.**
