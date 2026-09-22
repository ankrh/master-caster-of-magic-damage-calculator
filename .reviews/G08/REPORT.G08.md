# G08: Breakthrough, Inner Power and related scripted grants (modern)

Method C, 2026-09-22. No reviewer was launched.

## Outcome

**Finished.** All nine G08 cells now qualify for native execution: five controls across the two modern builds. Each control qualifies on its own, and all four calc keys qualify together.

None of the four calc keys is a unit cast.
- Three are wizard globals: Inner Power, Blazing Eyes/Chaos Embrace and Reinforce Magic.
- One is a combat global: Breakthrough.

So, as in G01.M and G03.M, the row adds no carrier, no handler, no cast request and no `castMarks` clear.

Beyond admission, the source join turned up three writer/reader gaps, and all three are now implemented:

1. **Warlord's Inner Power script arm.** It grants `AMountaineer` in combat. It is now the positioned step `b:innerPower:mountaineer`.
2. **Breakthrough's normal package.** It ends with `U.wallcrusher := True`, and the calculator never made that write. It does now.
3. **Breakthrough's Non-Corporeal package and combat guard.**
   - The package reads the calculated `U.noncorporeal`. Cast mode now reads the record rather than the template mark.
   - All three packages sit behind `if not B.incombat then goto R5_1b_End`. Cast mode now honours that guard.

## Cells and dependencies

**Full G08 list.** I grepped the whole of `Reference docs/F279.4.migration-plan.md` for `G08` and got 10 lines:
- `:169` and `:281`: group rows;
- `:429`: F279.5b15;
- `:476` and `:477`: F279.5c17 and F279.5c18;
- five appendix rows.

The appendix rows are the complete cell list:

| Control | Versions | Line |
|---|---|---|
| `enchantment:breakthrough` | C2,W | `:622` |
| `enchantment:innerPower` | C2,W | `:637` |
| `enchantment:blazingEyes` | C2 | `:638` |
| `enchantment:reinforceMagic` | C2,W | `:639` |
| `enchantment:chaosEmbrace` | W | `:642` |

That makes 9 cells. `chaosEmbrace` has `calcKey: 'blazingEyes'` (`Calculator/enchantments.js:104`), and `card_state.js:135` folds a control onto its calc key. So the Warlord cell reaches the executor as `markedAbilities.blazingEyes`.

**Dependencies are closed.**
- N01.a.M, N01.b.M, N06.a, N06.b and N06.c were closed together by `14f63d9` ("Close N01.a.M through N06.c and G06.D native-record migrations").
- C08.M was closed by `2d626b4` ("Close C08.M: modern blade/wind casts use native execution, Fiery Fury held back").
- None of them has a row in `TASKS.md` any more.

## Claims re-derived from source

Every claim was re-read against the file named. Line numbers are as of this commit.

**Inner Power.** `Caster binary/Units.RecalculateUnits.pas:1863-1885`, $005A1957..$005A1E16.
- The gate is `(U.owner <> 15) and (U.Fireimmunity or U.lightningresist) and Wizards[U.owner].GlobalEnchantments[GEInnerPower]`.
- It gives +2 Resistance and +2 Defense.
- It gives +3 melee when `B.attack > 0`.
- It gives +3 to `U.ranged`, `U.firebreath` and `U.lightningbreath`, each when positive. Thrown is untouched.
- This matches the existing `c:innerPower`: the `innerPowerActiveForUnit` record read, the `melee` slot gate, and `rangedOrBreath` with `> 0`. **Unchanged.**
- Warlord `UnitCalcPre.CAS:1753-1760` adds `IF (HASGLOBAL(W,GEInnerPower)=0) THEN { GOTO "NOINNERPOWER"; }` and then `SETSTAT(U,AMountaineer,0,1)`.
  - That arm sits inside `IF (INCOMBAT(U)=0) THEN {GOTO "NOTCOMBAT";}` (`:979`) and `IF (TACTICALCOMBAT=0) THEN { GOTO "NOTTACTICALCOMBAT"; }` (`:1705`).
  - `W` is the unit's owner (`:7`).
  - `INCOMBAT` means "Returns 1 if unit U is in the current battle" (`CAS reference/Scripts.TXT:465-467`).

**Blazing Eyes / Chaos Embrace.** `Units.RecalculateUnits.pas:1887-1897`, $005A1E16..$005A1F12.
- The block runs `if IsChaosUnit(i)` and then loops `for j := 0 to inferred_LastWizardIndex_DataBlockByte3`.
- For **every** wizard holding `GEBlazingEyes`, it adds 3 when Doom Gaze is 0, and 1 otherwise. No owner test applies.
- This matches the existing `c:blazingEyes`, which applies one copy per card mark. **Unchanged.**
- Warlord `spells.ini:4111` renames [227] "Chaos Embrace" and keeps `EnchantmentID=32`.
- No Warlord UnitCalc or UnitCalcPre block reads `GEBlazingEyes`. My grep over the whole script set found only these readers:
  - `OverlandEndTurn.CAS:368-381`: garrison damage;
  - `EcoPower.CAS:570-581`: power;
  - `OLSpell.CAS`, `OverlandEndTurn.CAS` and `EnterGame.CAS`: the counter;
  - `DResist.CAS`: AI weighting.
- The `!NOCHAOSEMBRACE!` label at `UnitCalcPre.CAS:1195-1206` is Doom Mastery's block, not this global.

**Reinforce Magic.** `Units.RecalculateUnits.pas:1899-1909`, $005A1F12..$005A212B.
- The gate is the owner's global.
- It gives +2 Resistance, and +2 Ranged when `Ismagicalranged(U.rangedtype)`.
- This matches `c:reinforceMagic`. **Unchanged.**
- No Warlord unit-calc script names it.

**Breakthrough.** `Units.RecalculateUnits.pas:2078-2123`, $005A376D..$005A3DDE, with the guard at `:2013-2023` ($005A2F0E).
- **Guard:** `if not B.incombat then goto R5_1b_End`. The Inner Power, Blazing Eyes and Reinforce Magic blocks stand **before** it (`:1863-1909`), so they run on overland passes too.
- **Normal package:**
  - Admission is `((not ((U.ranged > 0) and (U.ammo > 0))) or (BreakthroughAffectRanged > 0)) and (not U.combatsummoned) and (not B.Fantastic)`.
  - Both `MODDING.INI` files set `BreakthroughAffectRanged=1` (`:548`), so the ammunition term is always true.
  - The package gives +1 melee when `B.attack > 0`. It gives Defense `+BreakthroughDefenseBonus`, and that value is 0 (`:544`).
  - It then sets `U.wallcrusher := True`. **The calculator never made that write before.**
- **Second package:** `if U.noncorporeal`, +1 melee and +1 Defense (`MODDING.INI:542,545`).
- **Third package:** `if U.combatsummoned`, +1 melee and +1 Defense (`:543,546`).
- **Constants:** `CGBreakthrough = 16` in both builds' `MASTER.CAS` (C2 `:583`, W `:948`).
- **spells.ini [236]** (C2 `:3893`, W `:4250`): `SpellTypeGroup=10`, `ACGlobalEffect=1`, `EnchantmentID=16`.
- **Warlord's other producers of the same global:** `COSpell.CAS:541` (Conduit of Chaos), `EnterCombat.CAS:164` (the Nodeborne Souls roll), and `UnitCalcPre.CAS:776-781` (item power 84, which is hero equipment and deferred). All three state the same "global is up" fact that the control states. `CombatEndTurn.CAS:125-126` is the decay.
- **The control's two non-`none` values are one engine fact.** No reader consults which option was chosen.

**Other spells.ini records.**
- [224]: `SpellTypeGroup=9`, `EnchantmentID=29`, `CastingLocation=1`, in both builds.
- [227]: `SpellTypeGroup=9`, `EnchantmentID=32`, `CastingLocation=1`, in both builds.
- [228]: `SpellTypeGroup=9`, `EnchantmentID=33`, `CastingLocation=1`, in both builds.
- The record starts are C2 `:3711/3759/3775` and W `:4063/4111/4128`.
- `MASTER.CAS` has `GEReinforceMagic = 29`, `GEBlazingEyes = 32` and `GEInnerPower = 33` (C2 `:396-400`, W `:641-645`).

**Record field spelling (measured).** In cast mode the running record carries `noncorporeal` and not `nonCorporeal`. I checked this with a probe that logged the record's keys at the step. So `nonCorporealAt` reads `u.nonCorporeal ?? u.noncorporeal`, the same rule the publication's `nativeValue` uses.

## What was changed

- **`Calculator/cast_execution.js`**
  - Adds `MODERN_G08_MARKED_KEYS`, `modernG08AbilityKeyInScope` and `modernG08Evidence`, plus a comment block holding the source join.
  - Adds `modernG08Domain` to `selectUnitCastExecution`.
  - Adds the skip clause in `unitCastDomain`.
  - Adds the marked-cell coverage.
  - Adds producer-cell coverage for `step:c:breakthrough:normal`: implemented when marked, inert otherwise.
  - Adds `step:b:innerPower:mountaineer` to the non-blocking producer list, as the `b:fieryFury` precedent does.
- **`Calculator/combat_abilities.js`**: the Breakthrough steps.
  - The normal package writes `wallCrusher`.
  - All three steps gate on `breakthroughInCombatAt`.
  - The Non-Corporeal step is built in cast mode and gates on `nonCorporealAt(u)`.
  - The comment now states the ammunition term, the `DefenseBonus=0` term and the Wall Crusher deviation.
- **`Calculator/stats.js`**
  - `baseInCombatAt` now takes the site it is guarding for, which the halt message names.
  - Adds `innerPowerMountaineerActiveAt`.
  - Adds `nonCorporealAt` and `breakthroughInCombatAt` to the identity predicates; both are cast-only.
- **`Calculator/stats_sequence.js`**: adds `b:innerPower:mountaineer` (PROVENANCE VERIFIED, `UnitCalcPre.CAS@span:8:bc35e8f7...`).
- **`Calculator/stats_manifests.js`**: places the step in the Warlord b-chain after `b:godsPlayDices` and before `b:revenant:deathTouch`, in script order.
- **`Calculator/steps.js`**: the step's scope is `SCOPE_WARLORD`.
- **`Calculator/stats_origins.js`**
  - `mountaineer` gains the new producer and admits `innerPower`.
  - `wallCrusher` gains a `regionC`/`SCOPE_MODERN` row for `step:c:breakthrough:normal`.
  - The `blazingEyes` producer text now says "a wizard holds", not "the owner holds".
- **`Calculator/enchantments.js`**: the Inner Power tooltip no longer says `Not modeled: Mountaineer/Pathfinding movement perks (Warlord).` No source mentions Pathfinding. It now says `Not modeled: Mountaineer movement.`
- **`Calculator/presets_immunities_and_abilities.js`** and **`Calculator/test_tree.js`**: three new fixtures (listed below).
- **`tools/unit_checks/derivation_stages.js`**: the G08 structural checks (listed below).
- **`tools/provenance_verified_anchors.json`**: one new binding, `innerPower:mountaineer`. No existing binding moved.
- **`Reference docs/Stat derivation control census.md`**: the rows for `ability:nonCorporeal`, `enchantment:breakthrough` and `enchantment:innerPower`, and the captured-inputs note, now describe the current readers.
- **`TASKS.md`**: priority row 31 (G08) is deleted.

## What was measured

**Fixtures now running native.** I counted with a scratch census over the corpus, since deleted. It walks every fixture through `presetToCardState` and `cardStateToDerivationInput`, starting each from a fresh base rather than the chained one.
- 29 fixture sides state a G08 key. 24 of them run in cast mode. All still pass.
- The other 5 stay flat, because they combine a G08 key with a cell another open row owns:
  - `ccDefense` (C04.M): `breakthroughLiveFantasticStillNormal` in both builds, `blazingEyesChaosChannelsEligibleCoM2`, `blazingEyesReachesChaosChannelsUndeadCoM2`;
  - CoM2 `destiny` (C12.M): `breakthroughRefusedByDestinyPermanentFantasticCoM2`.

**New fixtures.** All three run in cast mode.

| Fixture | Build | Result | What it shows |
|---|---|---|---|
| `breakthroughNonCorporealAttackWarlord` | W | 3.000 | Normal package plus Non-Corporeal package on the attack. |
| `breakthroughNonCorporealDefenseCoM2` | C2 | 0.000 | Defense +1 from the Non-Corporeal package only. The sibling without Non-Corporeal takes 1.000. |
| `breakthroughNormalRefusedOnFantasticCoM2` | C2 | 1.000 | The `not B.Fantastic` refusal on the native path. |

Existing native cases that now discriminate:
- **Admitted and refused:** `innerPowerNoTraitNoBonusCoM2`, `blazingEyesNonChaosNoUpgradeCoM2`, `reinforceMagicMissileNoBonusCoM2`.
- **Order:**
  - `insulationEnablesInnerPowerWarlord`: C11's `b:insulation` precedes `c:innerPower`.
  - `blazingEyesLandsAfterFocusMagicCoM2` and `chaosEmbraceLandsAfterFocusMagicWarlord`: C10.b precedes Blazing Eyes.
  - `breakthroughReachesSpiritLinkedFantasticWarlord`: C12's Spirit Link clears `B.Fantastic` before the copy.
- **N01 feeding G08:** `blazingEyesChaosCreatureUpgradesDoomGazeCoM2`, where an innate Doom Gaze is raised by 1.

**Structural checks added to `derivation_stages`:**
- In both builds, each of the four keys selects native execution alone and creates no admissions, and all four qualify together.
- The normal package writes Wall Crusher, and a Fantastic unit gets none.
- Only Warlord's Inner Power grants Mountaineer.
- A Warlord run with Vampirism, Inner Power and Breakthrough shows this per-pass ledger:
  - `breakthrough:normal` and `innerPower:mountaineer`: `skipped:false ×3, applied:true`;
  - `innerPower`: `applied` on all four passes.
- In region b the order is `godsPlayDices < innerPower:mountaineer < revenant:deathTouch`, all before region c's `innerPower`.

**Mutations.** Each was applied, run, and then reverted.

| Mutation | Preset result | Structural result |
|---|---|---|
| Normal-package `!ctx.base.fantastic` removed | `breakthroughNormalRefusedOnFantasticCoM2` and `breakthroughRefusedByDestinyPermanentFantasticCoM2` fail | Wall Crusher check fails |
| Breakthrough combat guard removed | All pass | Pass-ledger check fails |
| Cast-mode `nonCorporealAt` forced false | Both new Non-Corporeal fixtures fail | Not asserted |
| Mountaineer write made a no-op | All pass | Mountaineer check fails |

The guard and the Mountaineer write are therefore visible only structurally, which is why those checks exist.

## Left unproven or unresolved (not filled with defaults)

- **Blazing Eyes copy count and cross-side reach.**
  - The engine applies the block once per wizard holding the global, whoever owns the unit.
  - The control is a per-card boolean, so it states exactly one copy that reaches this unit.
  - Two or more copies cannot be stated.
  - A copy held by the other side's wizard is not projected across sides. Eternal Night's `enemyEternalNight` is projected across; this one is not.
  - This pre-dates G08 and the existing step comment already states it. It is listed as decision 1 below.
- **`TACTICALCOMBAT` is taken as true** for the Mountaineer arm. That is the standing assumption for every block in that script section, `b:godsPlayDices` included.
- **Item power 84 (Chaos Conduit)** can raise `CGBreakthrough` from a hero's equipment. Hero equipment is deferred by the contract, and heroes are outside the domain anyway.
- **The same `B.incombat` guard covers every block from $005A2F0E**, including Prayer, High Prayer, Blazing March and Mass Invisibility. G01.M and G03.M left those steps unguarded, so in an overland-request run they apply on the overland passes as well.
  - Their writes are calculated-only, so no published number differs today.
  - Fixing it is those rows' scope, not this one. It is listed under possible filings.
- **Cross-group combinations.** Any G08 key combined with another qualified input runs natively, because selection is whole-run. I claim only:
  - the single-group domain;
  - the orderings named above (C11→G08, C10→G08, C12→G08, N01→G08);
  - the Vampirism combination as far as the combat guard goes.

  F279.5c17 (`C08 → G08`, `G08 → C08`, `N01 → G08`) and F279.5c18 (`N06 → G08`) remain the audits of record. I did not prove the C08 or N06 interactions.
- **Wall Crusher** is written and published but read by nothing modelled. It is not applied to city walls; CLAUDE.md lists that as a deliberate deviation.
- **Mountaineer** is written and published but read by nothing, since movement is out of scope.
- **The redundant Breakthrough select** (`melee` and `meleeDef`) is left alone. Retiring an option has state-restore consequences.

## Duplication noticed (not fixed)

`Calculator/enchantments.js:79` offers two non-`none` Breakthrough values for one engine fact. The census row `Stat derivation control census.md:134` records the same vocabulary. It is not a code-level duplication, but the UI offers a distinction the engine does not make. See possible filings.

## Possible filings (not written to TASKS.md)

1. **Guard the combat-global steps (faithfulness, low priority).** Put the other combat-global steps behind the `if not B.incombat` guard: Prayer, High Prayer, Blazing March, Mass Invisibility and any other block after $005A2F0E. Reuse `baseInCombatAt`. Recommendation: file it. It is cheap, and it would become observable if a later overland continuation ever reads a calculated stat.
2. **Collapse the Breakthrough control (other).** Make it a boolean, with a state migration that maps `melee` and `meleeDef` to `true`. Recommendation: file it with the next UI-state work. It is not urgent.
3. **Blazing Eyes copy count and cross-side projection (decision, then faithfulness).** Only if decision 1 below is answered "no".

## Verification

Node v24.19.0.

- **`npm test`** passes:
  - citations: 521 formulas (445 verified, 76 unverified);
  - comment quotations: 0 missing;
  - presets: 1,342 fixtures, 5,336 moment and 26,840 category comparisons;
  - node unit checks: 48,971 assertions.
- **`npm run citations`**: pass.
- **`node tools/comment_quotation_check.js`**: pass.
- **`node tools/test_list_audit.js`**: pass, every test accounted for.
- **`git diff --check`**: clean.
- **The diagram** parses as XML.
- **Not run:** the paused UI suites 5-12. The Inner Power tooltip change and the two newly published abilities are therefore unvalidated on the page.

## Visualization

[G08 globals flow](G08-globals-flow.svg) covers selection, domain and coverage, the region-b Mountaineer arm, the region-c wizard-global blocks, the guarded combat-global Breakthrough packages, publication and the checks. The temporary flat fallback that F279.5 removes is marked in red.

## To close G08

1. Keep Blazing Eyes/Chaos Embrace as a per-card "one copy reaches this unit" boolean? The engine counts every wizard's copy and ignores ownership, so two copies, or a copy only the enemy wizard holds, cannot be stated. Recommendation: yes. Revisit only if a cross-side projection like `enemyEternalNight` is wanted.
2. Accept closing G08 with `TACTICALCOMBAT` taken as true for Inner Power's Mountaineer arm, the same assumption as the rest of that script section? Recommendation: yes.
