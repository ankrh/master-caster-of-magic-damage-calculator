# F340: T02 rulings on race and type-id matching

Method C, 2026-09-22. No reviewer was launched. Category: faithfulness.

## Outcome

**Finished.** T02's refusals 2-4 are gone. The code now follows the three user rulings (CLAUDE.md, *Damage calculator purpose and non-goals*):

- **Off-race building.** A unique building ticked on a unit of another race runs native and writes nothing.
- **Generic unit.** A generic (`Special`) unit runs native and receives any ticked unique building.
- **Type-id arms.** The Altar of the Moon arms and the Ludus Agoge Legionary branch read the template id (`unittype`), not the card name.

Two narrow refusals remain for generic cards, and each is a decision below:

- Military Workshop or Pillar of Faith on a generic card, which the ruling does not name.
- Two unique buildings on one generic card: the script's chain applies only the first.

**Corpus coverage.** 62 fixture sides state a T02 key, and 51 now run native. That count comes from a scratch probe, deleted. The 11 that stay flat:

- 8 hero sides;
- 1 Fantastic side;
- 1 faith-12 side;
- 1 Pillar-plus-Basilica side;
- 1 `explosive` side, which is T04/T05's.

## Claims re-derived from source

The scripts are under `Reference docs/Script source/Warlord 1.5.12.9/`.

- **The type ids.** `Unit rosters/Warlord mod unit data/UNITS.INI` has the following sections. `races.ini` gives race 5 as Gnoll and race 12 as Orc; `units_warlord.js` has the same ids and names.
  - `[210]`: `Name=Hunters`, `Race=5`
  - `[203]`: `Name=Witchdoctors`, `Race=5`
  - `[139]`: `Name=Legionary`, `Race=12`
- **The arms, from `CreateUnit.CAS`.**
  - *Altar of the Moon block:*
    - `IF (GetStat(U,STypeID,1)=210) THEN { SETSTAT(U,AFPoison,1,2,1); GOTO "ENDOFUNIQUEBUILDING"; }`
    - `IF (GetStat(U,STypeID,1)=203) THEN { SETSTAT(U,AFPoison,1,100,1); SETSTAT(U,AFLifeSteal,1,-1,1); GOTO ... }`
    - Both are at `!NOALTAROFTHESUN!+12..+20`.
  - *Agoge block:* `IF (GetStat(U,STypeID,1)=139) THEN {` leads to movement writes and a GOTO, `} ELSE {` leads to Attack, Resist, HP and ranged +1 (`!NODRAGONMOUND!+6..+17`).
  - No arm reads the unit name.
- **The generic conversion.** `IF (GETSTAT(U,SRace,1)<>RCGeneric) %OR (GETSTAT(U,STypeID,1)=44) THEN { GOTO "NOTGENERIC"; }` stands under the `: Convert generic units to racial units :` comment. For each city race, `RACE=CITYRACE(C)` is followed by `SETSTAT(U,SRace,1,RC<race>)` and that race's arm. All of this comes before the Workshop and unique-building blocks. `RCGeneric = 14` is in `MASTER.CAS`.
- **The unique-building chain.** Pool, Dragon Mound, Agoge (both branches), Altar of the Sun, Altar of the Moon (all three exits), Basilica (all five exits) and Mother Fungus each end `GOTO "ENDOFUNIQUEBUILDING"`, so only the first open arm writes. I checked this by reading `CreateUnit.CAS` from `!NOBARAY!` to `!ENDOFUNIQUEBUILDING!`.
- **The roster's generic units.** Six units have `race: 'Special'` in `units_warlord.js`: Trireme 35, Galley 36, Catapult 37, Warship 38, Ballista 218 and Fire Galley 257. All of them are `Race=14` in `UNITS.INI`, as is Settlers 44, which the calculator roster does not carry.

## Which reads the generic conversion reaches (reported, not modelled)

The conversion is not modelled: the card states no city race. In the script it reaches the following.

- **Its own writes, per city race.** Only the six T02 races are listed, because only their cities can hold these buildings (D38's `races.ini` census):
  - Rakhshasa: Forester, Defense +1, movement;
  - Draconian: Resistance +1;
  - Orc: Tactical Retreat, 1 charge;
  - Gnoll: Attack +2, movement;
  - High Men: Resistance -1;
  - Goblin: Attack and Ranged -trunc(x/5), To Defend -10, Figures +2, HP -trunc(HP/2).
- **Later reads in `CreateUnit.CAS`:**
  - the Military Workshop block, which reads `SRanged`, `SRangedType`, `SThrown` and `SFireBreath`. The Dark Elf arm's `SETSTAT(U,SRangedType,1,30)` turns off its ranged branch; that is a Rocketry case, because Workshop alone is Xuanyuan-only.
  - the ranged +1/+2 terms in the chain arms (`SRanged>0`);
  - Academy (`SRanged`, `SRangedType`);
  - Pillar of Faith: `RESIST=GETSTAT(U,SResist,ABase)` and `GETSTAT(U,ALucky,ABase)=0`, where the Halfling arm writes `ALucky`;
  - Natural Selection's `RESIST`, `RNG`, `ATK` and `DEF` base reads.
- **Every later `SRace` read of the permanent record:**
  - `UnitCalc.CAS:235`, `:244` and `:253` (Goblin counting);
  - `UnitCalcPre.CAS:1328` (Blood and Iron home race);
  - `UnitCalcPre.CAS:1567` (Goblin Pox);
  - `UnitCalcPre.CAS:1612` (Guardian home race);
  - `COSpell.CAS:1644` (Goblin count);
  - on the calculator side, `stats.js` `poxHostIsGoblin` and the other `baseUnitRace` gates.

So a generic card that receives a building still lacks its conversion writes: a Gnoll-city generic lacks +2 Attack, for example. That is decision 1 below.

**T03's "Wild game on a generic card" refusal is not settled by the ruling.** The ruling covers racial buildings, and Wild game is a Natural Selection resource. Reading the conversion arms, only two touch `SRanged`:
- Dark Elf zeroes it for `STypeID` 37 only;
- Goblin subtracts `trunc(SRanged/5)`, which leaves any positive value positive.

So `RNG>0` differs from the unconverted card only for type 37 in a Dark Elf city. The refusal stays; narrowing it is decision 4.

## What changed

- **`Calculator/stats.js`**:
  - a new `racialBuildingReaches(race)`, which admits the building's own race or `Special`;
  - the six T02 gates read it;
  - `altarHunter`/`altarWitchdoctor` read `unittype === 210` or `=== 203`, and `ludusAgoge` reads `unittype !== 139`, in place of `unitName.endsWith(...)`;
  - the shared comment is updated.
- **`Calculator/cast_execution.js`**:
  - `WARLORD_T02_TYPE_ARMS` and the off-race and name-arm refusals are removed;
  - the generic refusal is narrowed to cards that also state `militaryWorkshop`/`pillarOfFaithRes`/`pillarOfFaithLucky`;
  - a new refusal covers two reaching unique buildings;
  - the Lava refusal now ranges over reaching buildings.
- **Fixtures** (`Calculator/presets_buildings_and_machines.js`, `Calculator/test_tree.js`). The three custom-named fixtures moved:
  - `altarOfTheMoonHunterPoisonWarlord` -> `altarOfTheMoonCustomHuntersNameWarlord`, B 1.2 -> 0;
  - `altarOfTheMoonWitchdoctorLifeStealWarlord` -> `altarOfTheMoonCustomWitchdoctorsNameWarlord`, B 2.1 -> 1.2 (Poison 2 kept, no Life Steal);
  - `ludusAgogeCustomLegionaryNameWarlord`, new, B 4.0: the old custom Legionary card, now on the ELSE branch.
- **Other fixture changes:**
  - `ludusAgogeLegionaryExcludedWarlord` is now the roster Orc Legionary (139) as defender, B 8.100;
  - new: `poolOfRepentanceGenericTriremeWarlord`, B 4.500;
  - the six off-race vacuity notes now cite the ruling.
- **`tools/unit_checks/derivation_stages.js`**. In the T02 block:
  - the off-race and name-arm "stays flat" checks are replaced by native checks that a building on another race writes nothing, a generic card gets the Pool, 210 gets Poison 2 and a custom "Gnoll Hunters" gets none, and 139 gets no Attack while a custom "Orc Legionary" gets +1;
  - new "stays flat" checks cover a generic card with Workshop, with Pillar, and with two unique buildings.
- **`tools/derivation_equivalence.js`** (the paused instrument) and **`tools/unit_checks/backlog_checks.js`**:
  - the three removed name gates leave `NAME_GATE_PAIRINGS`;
  - the backlog floor on read name gates drops from 4 to 2 (Holy Mother, Rocs).
- **Reference docs:**
  - the D38 closing paragraph (`Engine verification evidence.md`);
  - the T02 completed-work row (`F279.4.migration-plan.md`:24);
  - the WS-B census row (`Stat derivation control census.md`).
- **`TASKS.md`**: priority row 36 and the `## F340` body are deleted.

## What was measured

**New and moved fixture means**, derived by hand:
- *Roster Legionary as defender.* Res 7, 9 figures, 3 HP. Death Gaze 0 gives p 0.3, so 3 x 9 x 0.3 = 8.1, sd 3*sqrt(9*0.21) = 4.124. Had the ELSE branch run, the result would be 7.2.
- *Trireme.* Res 6 + 1 = 7, 15 HP: 15 x 0.3 = 4.5, sd 15*sqrt(0.21) = 6.874. Without the ruling it would be 6.0.

**Mutations.** Each was applied, run and reverted:
- `ludusAgoge` without `unittype !== 139`: only `ludusAgogeLegionaryExcludedWarlord` fails (7.2).
- `altarHunter` back to `unitName.endsWith('Hunters')`: only `altarOfTheMoonCustomHuntersNameWarlord` fails (1.2).
- `racialBuildingReaches` without the `Special` term: only `poolOfRepentanceGenericTriremeWarlord` fails (6.0).
- The two-building refusal disabled: "a generic unit with two unique buildings stays flat" fails.
- The generic Workshop/Pillar refusal disabled: "a generic unit with Military Workshop stays flat" fails.

**Native versus flat** (scratch instrument, not committed). It covered 114 cards:
- the six buildings, each off-race and each generic, on melee, ranged, breath and thrown shapes, with and without innate Poison 2;
- each building on roster generics 35, 36, 38, 218 and 257;
- custom-named Hunters, Witchdoctors and Legionary;
- roster 210, 203 and 139.

All 114 qualified. Every one matched the flat run on atk, def, res, hp, figs, To Block, To Hit, the attack channels and the ability map. The published Global poison and Life Steal values agreed with the ability map.

The generic Catapult (37) is not a usable generic witness: it stays flat on the existing "special unit constructor or conversion" refusal.

## Left unproven or unresolved

- **The generic conversion writes and race change are not modelled.** A generic card receiving a building is the ruling's answer without the conversion (decision 1).
- **Military Workshop and Pillar of Faith on a generic card stay flat** (decision 2).
- **Two unique buildings on one generic card stay flat.** Under the city-could-build-it ruling the combination is unreachable, because each building is allowed for one race only (decision 3; it overlaps F342).
- **Altar of the Sun and Alumni of Academy are untouched.** Both are F243's cells. They still read the name ("Holy Mother", "Rocs") and exclude generic units, although the ruling in CLAUDE.md covers every racial building (filing A).
- **An unrelated comment may be stale.** The Dragon Mound comment in `stats.js` says it "boosts an existing fire breath rather than granting one". The script's `SETSTAT(U,SFireBreath,1,(GETSTAT(U,SFireBreath,1)+2)` has no `>0` test, and `warlord_abilities.js` asserts that a breath is created. I did not re-derive this; it is noted only as a possibly stale comment.

## Possible filings (not written to TASKS.md)

- **A (faithfulness).** Apply the three rulings to Altar of the Sun: generic admitted, Holy Mother by `STypeID` 323, and the Settlers `<>44` term. Fold them into F243 or file them separately. Recommendation: fold into F243.
- **B (faithfulness, only if decision 1 is yes).** Model the generic-unit conversion for a stated training-city race.

## Verification

Node v24.19.0.

- **`npm test`** passes:
  - citations: 530 formulas (455 verified, 75 unverified);
  - comment quotations: 483 exact, 22 reflowed, 46 prose, 0 missing;
  - presets: 1,352 fixtures, 5,376 comparisons, 27,040 category comparisons, all passed;
  - node unit checks: 49,306 assertions, all passed.
- **`npm run citations`**: PASS.
- **`node tools/comment_quotation_check.js`**: 0 missing.
- **`node tools/test_list_audit.js`**: "Every test is accounted for in both directions."
- **`node tools/generate_preset_stdev.js --check`**: 0 lines would change.
- **`git diff --check`**: clean.
- **The diagram** parses as XML.
- **Not run:** the paused UI suites 5-12.

## Visualization

[F340 racial-building rulings flow](F340-racial-building-rulings-flow.svg) shows the gate changes in `stats.js`, the refusals removed, narrowed and added in `warlordT02Refusals`, the native path, and the F279.5-owned flat fallback (orange, dashed). It also covers the unmodelled conversion and the reads it reaches.

## To close F340

1. Model the generic unit's conversion to the training-city race? That means a stated city race, plus the race write and the arm writes before the building blocks. It is currently not modelled, so a generic card receiving e.g. Altar of the Moon lacks the Gnoll arm's +2 Attack. **Recommendation: no for now.** The card has no city race to read; if wanted, file it as filing B, which needs a new input.
2. Extend the generic ruling to Military Workshop and Pillar of Faith on a generic card, so both run native without conversion? **Recommendation: yes for Pillar, no for Workshop.** Pillar's own writes (`+FAITH`, Lucky) are independent of the conversion. The Workshop's ranged branch depends on the converted ranged type.
3. Keep refusing two unique buildings on one generic card (flat), rather than implementing the chain's first-arm-only GOTO? **Recommendation: yes.** Under "that city could build it" the combination is unreachable. Handle it with F342's GOTO work if at all.
4. Narrow T03's "Wild game on a generic card" refusal to `STypeID` 37, the only type whose `RNG>0` the conversion can change? **Recommendation: yes, as a small follow-on within T03's scope.** It is not settled by this ruling.
5. Fold filing A (the rulings applied to Altar of the Sun) into F243? **Recommendation: yes.**
