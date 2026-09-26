# Globals-frame control census

Reference tier. Measured 2026-09-24 at `71c3080` (F338). Every unit-card control classified
against this `CLAUDE.md` rule (Input/output contract):

> A condition that always applies equally to both sides, or always to the tactical attacker, or always
> to the tactical defender, is a control in the globals frame, not on the unit card.

Classes: **both** (every unit in the combat is tested the same way, whoever owns it), **tactical
attacker**, **tactical defender**, or **none** (the value belongs to one unit, or to one side chosen
by ownership: owner, strategic attacker/defender, friendly scan, opponent). Strategic sides are not
tactical roles: a unit of the city-defending army can be the clicking unit.

## Enumeration

- **Definitions:** `abilityUiDefs()` filtered per version by `abilityVersionGated()`
  (`Calculator/ability_gating.js`), evaluated headlessly over `units_*.js`, `data.js`,
  `abilities.js`, `enchantments.js`, `ability_gating.js`, `engine.js`, `steps.js`. Result: **228
  definition rows** (52 ability, 176 enchantment); offered pairs 131:86, 160:86, C1:97, C2:112,
  W:213.
- **Card rows:** the 31 side-A input ids of `index.html` (`aUnit` … `aDmg`, plus the generated
  `aDosSpecial`); display-only `*Mod`/`*Disp` spans and the hidden `aAbil_unitType` are excluded.
- **Globals frame today** (`index.html` `.combat-enchantments`): `trueLight`, `darkness`,
  `wallOfFire`, `warpReality`, `chaosConjunction`, `hurricane`, `chaosSurge`, `nodeAura`,
  `poxHost`, `rangedCheck`, `rangedDist`.

Version abbreviations: **131** = MoM 1.31 (`mom_1.31`), **160** = MoM CP 1.60 (`mom_cp_1.60.00`), **C1** = CoM 6.08 (`com_6.08`), **C2** = CoM2 1.05.11 (`com2_1.05.11`), **W** = Warlord 1.5.12.9 (`com2_warlord_1.5.12.9`).

## Controls the rule moves

| Control | Versions | Class | Source |
|---|---|---|---|
| `blazingEyes` | C2 | both | BE |
| `chaosEmbrace` | W | both | BE |
| `badMoon` | C1, C2, W | both | `DOS reconstructed/unitcalc.c:3537` `if (events_table->Bad_Moon.status == EVENT_ACTIVE) {` with no unit or side test; `Caster binary/Units.RecalculateUnits.pas:1970` `if (inferred_BadMoon_State <> 0) and B.incombat and (not B.Fantastic) then` |
| `goodMoon` | C2, W | both | `Units.RecalculateUnits.pas:1979` `if (inferred_GoodMoon_State <> 0) and (not B.Fantastic) then` |
| `natureConjunction` | C1, C2, W | both | `unitcalc.c:3542` `if (events_table->Conjunction_Nature.status == EVENT_ACTIVE) {` (realm test at `unitcalc.c:3544` only); `Units.RecalculateUnits.pas:1997` `if (inferred_NatureConjunction_State <> 0) and B.Fantastic then` |
| `spellWard` | C2, W | both | `Units.RecalculateUnits.pas:2377-2388`: the combat settlement `global_00709F14^`'s five ward bytes against the unit's realm; no owner test |
| `realmWard` | C1 | both | `unitcalc.c:3966-3969`: `battlefield->city_enchantments[CITY_ENCHANT_WARD_FIRST + (bu->race - rt_Nature)]` for a realm-race unit; no controller test |
| `eternalNight` | 131, 160 only | both | EN |
| `blur` | C2, W only | tactical defender | BLUR |

The modern Moon and Conjunction state dwords are named `[inferred: event name]` in the
reconstruction; the classification does not depend on the names, only on the absent owner test.
Every other row below is **none**. No control was classified tactical attacker. No row is
unresolved: each classification rests on an existing reconstruction or a version-matched script.

### BE — Blazing Eyes (CoM2) and Chaos Embrace (Warlord), confirmed for F339

`Units.RecalculateUnits.pas:1887-1898` ($005A1E16..$005A1F12), both modern configurations:

```pascal
if IsChaosUnit(i) then
  for j := 0 to inferred_LastWizardIndex_DataBlockByte3 do
    if Wizards[j].GlobalEnchantments[GEBlazingEyes] then
```

No owner term. `IsChaosUnit` (`Caster binary/Q31.evidence.md:34-39`) tests only the unit's race
and Chaos Channels/Undead flags. Warlord `spells.ini:4111-4125` `[227]` `Name=Chaos Embrace`,
`EnchantmentID=32`; `MASTER.CAS~"GEBlazingEyes = 32;"`. No Warlord `UnitCalc.CAS` or
`UnitCalcPre.CAS` line names `GEBlazingEyes`; its script readers are `AIRes.CAS`, `DisInfo.CAS`
(display: `DisInfo.CAS!NOORDER!-25 "IF HasGlobal(W,GEBlazingEyes) THEN { AddAbilityLine J,28,"`), `DResist.CAS`, `EcoPower.CAS`, `EnterGame.CAS`, `OLSpell.CAS` and
`OverlandEndTurn.CAS`. **Confirmed: `blazingEyes` (C2) and `chaosEmbrace` (W) apply equally to both
sides.** One copy per holding wizard: the first copy makes a zero Doom Gaze 3, each further copy
adds 1 (`Units.RecalculateUnits.pas:1894-1897`). A global control states which count of copies is in play, not who owns
them.

**Moved by F339.** Both card controls are retired; the globals frame and the matrix global list
carry the holder count `blazingEyes` (0..14, the size of the `Wizards` table,
`Caster binary/Combat.CallClosureHelpers.pas:34`), with a saved-state, share-link and matrix-state
migration from the old per-card ticks.

### EN — Eternal Night

- **131, 160: both.** `DOS reconstructed/combat.c:3692-3716`: for every player holding the
  global, provided `combat_enchantments[CE_TRUE_LIGHT_DEFENDER] != COMBAT_ENCHANTMENT_FROM_CITY`,
  the Darkness slot of that player's combat side (or both, for a third party) is set. Every
  Darkness reader ORs both slots (`unitcalc.c:3490-3491`, `unitcalc.c:3505-3506`). The effect is the
  combat's Darkness for every unit, suppressed only by a city True Light.
- **C1: none.** The same Darkness import, plus `unitcalc.c:4055-4058`: each holder `p` gives
  `bu->resist--` only where `bu->controller_idx != p` and the unit is not Death.
- **C2, W: none.** `Units.RecalculateUnits.pas:1926-1928` penalises only units with
  `U.owner <> j`. The same global's Darkness doubling (`Units.RecalculateUnits.pas:2166-2173`) is holder-independent, but
  the control as a whole is not.

### BLUR — Blur

- **131, 160, C1: none.** The Blur slot is chosen by the damaged unit's own side:
  `combat.c:5340-5370` (131/160) pairs `_battle_units[defender_battle_unit_idx].controller_idx`
  with `BLUR_ATTKR`/`BLUR_DFNDR`, and `combat.c:5305-5314` (C1) does the same through
  `blur_defender->controller_idx`.
- **C2, W: tactical defender.** `Caster binary/Combat.ApplyAttack.pas:565-569` reads
  `inferred_CombatGlobals[CGADEnemy][CGBlur]`. `Combat.ApplyAttack.R5.2c.evidence.md:222-237`:
  `CGADEnemy` returns the side opposite the side whose turn it is, the clicking unit is always on
  the active side, and the counterattack keeps the same turn. The tactical defender's army Blur
  therefore reduces every hit of the exchange, including those the counterattack deals to the
  attacker; the attacker's own Blur is never read.

## Family sources

A row citing a code below is **none**: the value lives in the unit's own record and is read per
unit.

| Code | Source |
|---|---|
| IN-D | `DOS reconstructed/unitcalc.c:2372` `bu->Abilities = unit_types[type].Abilities;` (with `unitcalc.c:2308` To Hit, `unitcalc.c:2347` Resist): each battle unit loads its own type's fields |
| IN-M | `Caster binary/Units.RecalculateUnits.pas:723` `Units[i] := BaseUnits[i];`: each unit's calculated record starts from its own permanent record |
| UE-D | `unitcalc.c:2451-2452` `ench_lo = _UNITS[si].enchantments_lo \| bu->item_enchantments_lo;`: the unit's own enchantment words |
| UE-M | IN-M plus the unit's own `U.EnchantmentFlags[…]` tests, e.g. `Units.RecalculateUnits.pas:2261` `if U.EnchantmentFlags[EncHaste] then` |
| SC-W | Warlord `UnitCalc.CAS~"INPUT - U, the unit being calculated."`, `UnitCalcPre.CAS~"INPUT - U, the unit being calculated."`; the effect is `U`'s own flag (`GETENCHANTMENTFLAG(U,…)`) |
| CU-W | Warlord `CreateUnit.CAS!NOTLINK!-25..-24 ": INPUT C - The city that produced the unit" "U - The unit being produced."` `INPUT C - The city that produced the unit` / `U - The unit being produced.` |
| AURA | received auras: `combat.c:3779-3781` (131/160) and `combat.c:3917-3919` (C1) maxima per `controller`; `Units.RecalculateUnits.pas:2515` `if Units[i].owner <> A.owner then Continue;` |

Paths are under `Reference docs/`: `.c` files in `DOS reconstructed/`, `.pas` files in `Caster
binary/`, `.CAS` files in `Script source/Warlord 1.5.12.9/`.

## Pillar of Faith range and floor (from T02 filing 6)

`CreateUnit.CAS!NOTSURVIVALTHEFITTEST!+13..+30 "IF (CITYENCHANT(C,CEPillarOfFaith)=-1) THEN { GOTO" "SETSTAT(U,SResist,ABase,RESIST+FAITH);"` (Warlord):

- **Range 0..11.** `CreateUnit.CAS~"FAITH=0"`, then eleven `FAITH=FAITH+1` terms (`CreateUnit.CAS!NOPILLAROFFAITH!-17..-7 "IF CITYENCHANT(C,CEHeavenlyLight)>-1 THEN { FAITH=FAITH+1; }" "IF ISBUILT(C,BBasilica) THEN { FAITH=FAITH+1; }"`), then
  `CreateUnit.CAS~"SETSTAT(U,SResist,ABase,RESIST+FAITH);"`. The `pillarOfFaithRes` control offers any
  non-negative integer (`enchantments.js:133` has no `max`; `stats.js:1494`
  `Math.max(0, parseInt(abilities.pillarOfFaithRes) || 0)`), and its tooltip says the script has
  no cap. The script caps the count at 11; it does not cap the resulting Resistance.
- **Floor.** Four of the terms are unique buildings the card can also state:
  `ISBUILT(C,BAltarOfStorm)` (`CreateUnit.CAS~"IF ISBUILT(C,BAltarOfStorm) THEN { FAITH=FAITH+1; }"`; control `lightningBlade`, block `CreateUnit.CAS!NOBARAY!+11 "IF ISBUILT(C,BAltarOfStorm) THEN {"`),
  `BAltarOfTheSun` (`CreateUnit.CAS~"IF ISBUILT(C,BAltarOfTheSun) THEN { FAITH=FAITH+1; }"`; `altarOfTheSun`, `CreateUnit.CAS!NOAGOGE!+3 "IF (ISBUILT(C,BAltarOfTheSun)=0) THEN { GOTO"`), `BAltarOfTheMoon` (`CreateUnit.CAS~"IF ISBUILT(C,BAltarOfTheMoon) THEN { FAITH=FAITH+1; }"`;
  `altarOfTheMoon`, `CreateUnit.CAS!NOALTAROFTHESUN!+3 "IF (ISBUILT(C,BAltarOfTheMoon)=0) THEN { GOTO"`) and `BBasilica` (`CreateUnit.CAS~"IF ISBUILT(C,BBasilica) THEN { FAITH=FAITH+1; }"`; `sanctaBasilica`, `CreateUnit.CAS!NOFROSTCLUB!+3 "IF (ISBUILT(C,BBasilica)=0) THEN { GOTO"`). A Pillar city
  holding k of them has `FAITH >= k`. The terms test `ISBUILT` directly, so the floor holds
  whether or not the unique-building chain reached its own block. Heavenly Light (`CreateUnit.CAS~"IF CITYENCHANT(C,CEHeavenlyLight)>-1 THEN { FAITH=FAITH+1; }"`) is the
  training city's enchantment; the `heavenlyLight` control states the combat location, so it sets
  no floor. The current T02 refusal (`Calculator/cast_execution.js:1879-1886`) checks only
  Moon and Basilica, and only `>= 1`.

Not bounded here; filed with the report.

## Every control

Class and one source per row. Codes as above; "D:"/"M:"/"C1:" split a row by engine family.

| Control | Offered | Class | Source |
|---|---|---|---|
| ability:stoningGaze | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:stoningTouch | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:deathGaze | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:deathTouch | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:doomGaze | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:createUndead | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:lifeSteal | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:poison | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:holyBonus | 131,160,C1,C2,W | none | provider unit: M `Units.RecalculateUnits.pas`:2790 `if Units[i].HolyBonus > 0 then` adds it under `Units[i].owner`; D: IN-D |
| ability:resistanceToAll | 131,160,C1,C2,W | none | provider unit: M `Units.RecalculateUnits.pas`:2804 `if Units[i].ResistToAll > 0 then` adds it under `Units[i].owner`; D: IN-D |
| ability:exorcise | C1,C2,W | none | IN-D; IN-M |
| ability:destruction | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:armorPiercing | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:largeShield | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:caster | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:lightningResist | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:fear | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:longRange | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:charmed | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:lucky | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:coldImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:magicImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:deathImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:missileImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:dispelEvil | 131,160 | none | IN-D |
| ability:merging | C2,W | none | IN-M |
| ability:doom | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:negateFirstStrike | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:fireImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:nonCorporeal | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:firstStrike | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:poisonImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:flying | C2,W | none | IN-M |
| ability:stoningImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:illusion | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:supernatural | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:illusionImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:teleporting | C2,W | none | IN-M |
| ability:immolation | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:undead | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:invisibility | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:weaponImmunity | 131,160,C1,C2,W | none | IN-D; IN-M |
| ability:amplifier | W | none | IN-M |
| ability:mountaineer | W | none | IN-M |
| ability:bloodSucker | W | none | IN-M |
| ability:rage | W | none | IN-M |
| ability:clergy | W | none | IN-M |
| ability:sailing | W | none | IN-M |
| ability:forester | W | none | IN-M |
| ability:sapiens | W | none | IN-M |
| ability:mechanical | W | none | IN-M |
| ability:waterWalking | W | none | IN-M |
| enchantment:combatSummoned | 131,160,C1,C2,W | none | D: `combat.c:4188` `Battle_Unit_Is_Summoned_Creature(int16_t battle_unit_idx)`; M: `Units.RecalculateUnits.pas`:2093 `(not U.combatsummoned)` |
| enchantment:resistanceToAll | 131,160,C1,C2,W | none | AURA |
| enchantment:holyBonus | 131,160,C1,C2,W | none | AURA |
| enchantment:holyArms | 131,160,C1,C2,W | none | D: `unitcalc.c:2606` (131) `players[_UNITS[si].owner_idx].holy_arms`, `:926` (160) and `:1170` (C1) `players[bu->controller_idx].holy_arms`; M: `Units.RecalculateUnits.pas`:1796-1797 `Wizards[U.owner].GlobalEnchantments[GEHolyArms]` |
| enchantment:resistElements | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:elementalArmor | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:prayer | 131,160,C1,C2,W | none | D: `unitcalc.c:3452-3455` slot by `bu->controller_idx`; M: `Units.RecalculateUnits.pas`:2047 `inferred_CombatGlobals[ownCG][CGPrayer]` |
| enchantment:highPrayer | 131,160,C1,C2,W | none | D: `unitcalc.c:3425-3428` slot by `bu->controller_idx`; M: `Units.RecalculateUnits.pas`:2034 `inferred_CombatGlobals[ownCG][CGHighPrayer]` |
| enchantment:trueSight | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:bless | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:invulnerability | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:holyWeapon | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:lionheart | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:holyArmor | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:charmOfLife | 131,160,C1,C2,W | none | D: `unitcalc.c:1622` `players[owner].Globals[OE_CHARM_OF_LIFE]`; M: `Units.RecalculateUnits.pas`:1937-1938 owner `GECharmofLife` |
| enchantment:fear | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:animated | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:blackSleep | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:blackPrayer | 131,160,C1,C2,W | none | D: `unitcalc.c:3717-3720` (131/160), `:3602-3605` (C1), slot by controller; M: `Units.RecalculateUnits.pas`:2143 `inferred_CombatGlobals[3 - ownCG][CGBlackPrayer]` |
| enchantment:raiseDead | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:weakness | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:wraithForm | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:eternalNight | 131,160,C1,C2,W | 131,160: **both**; C1,C2,W: none | EN (below) |
| enchantment:ccDefense | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:ccFireBreath | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:ccFlight | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:immolation | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:flameBlade | 131,160,C1,C2 | none | UE-D; UE-M |
| enchantment:shatter | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:warpAttack | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:warpDefense | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:warpResist | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:ironSkin | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:invisibility | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:magicImmunity | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:guardianWind | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:blur | 131,160,C1,C2,W | 131,160,C1: none; C2,W: **tactical defender** | BLUR (below) |
| enchantment:resistMagic | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:haste | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:vertigo | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:mindStorm | 131,160,C1,C2,W | none | UE-D; UE-M |
| enchantment:righteousness | 131,160 | none | UE-D |
| enchantment:berserk | 131,160 | none | UE-D |
| enchantment:blackChannels | 131,160 | none | UE-D |
| enchantment:metalFires | 131,160 | none | `unitcalc.c:3681-3684` slot by `_combat_attacker_player` |
| enchantment:eldritchWeapon | 131,160 | none | UE-D |
| enchantment:giantStrength | 131,160 | none | UE-D |
| enchantment:stoneSkin | 131,160 | none | UE-D |
| enchantment:guardian | C1,C2,W | none | C1: `unitcalc.c:3624-3625` `_combat_environ == 1 && bu->controller_idx == _combat_defender_player`; M: `Units.RecalculateUnits.pas`:2230-2233 unit owned by the strategic defender `global_0070A22C^` |
| enchantment:tactician | C1,C2,W | none | C1: `unitcalc.c:3978` Tactician byte of `players[bu->controller_idx]`; M: `Units.RecalculateUnits.pas`:2414 `Wizards[U.owner].Retorts[6 { Tactician }]` |
| enchantment:supremeLight | C1,C2,W | none | C1: `unitcalc.c:3942-3945` slot by `_combat_attacker_player`; M: `Units.RecalculateUnits.pas`:2620 `inferred_CombatGlobals[ownCG][CGSupremeLight]` |
| enchantment:endurance | C1,C2,W | none | UE-D; UE-M |
| enchantment:bloodLust | C1,C2,W | none | UE-D; UE-M |
| enchantment:mysticSurge | C1,C2,W | none | UE-D; UE-M |
| enchantment:blazingMarch | C1,C2,W | none | C1: `unitcalc.c:3560-3563` slot by `_combat_attacker_player`; M: `Units.RecalculateUnits.pas`:2059 `inferred_CombatGlobals[ownCG][CGBlazingMarch]` |
| enchantment:survivalInstinct | C1,C2,W | none | C1: `unitcalc.c:2653` `players[bu->controller_idx].survival_instinct`; M: `Units.RecalculateUnits.pas`:1848-1849 owner `GESurvivalInstinct` |
| enchantment:landLinking | C1,C2 | none | UE-D; UE-M |
| enchantment:focusMagic | C1,C2,W | none | UE-D; UE-M |
| enchantment:realmWard | C1 | **both** | `unitcalc.c:3966-3969`: every Fantastic unit whose realm has a ward in `battlefield->city_enchantments`; no controller test |
| enchantment:spellLock | C1,C2,W | none | UE-D; UE-M |
| enchantment:discipline | C2 | none | UE-M |
| enchantment:disciplineWarlord | W | none | SC-W |
| enchantment:breakthrough | C2,W | none | `Units.RecalculateUnits.pas`:2086 `inferred_CombatGlobals[ownCG][CGBreakthrough]` |
| enchantment:spellWard | C2,W | **both** | `Units.RecalculateUnits.pas`:2377-2388: the combat city `global_00709F14^` ward bytes against the unit realm; no owner test |
| enchantment:guidingBeaconAura | C1,C2,W | none | AURA |
| enchantment:prayermasterAura | C2,W | none | AURA |
| enchantment:divineBarrierAura | C1,C2,W | none | AURA |
| enchantment:soulLinkerAura | C1,C2,W | none | AURA |
| enchantment:leadershipAura | C2,W | none | AURA |
| enchantment:heavenlyLight | C1,C2,W | none | C1: `unitcalc.c:3639-3640` `bu->controller_idx == _combat_defender_player`; M: `Units.RecalculateUnits.pas`:1411 `if Iscombat and (U.owner = global_0070A22C^)` |
| enchantment:darkForce | C2,W | none | per unit: `Units.RecalculateUnits.pas`:1084-1085 an item power writes `U.darkforce`, read at :1395; Warlord `UNITS.INI:8034` `DarkForce=Yes` is a unit-type key |
| enchantment:badMoon | C1,C2,W | **both** | C1: `unitcalc.c:3537` `events_table->Bad_Moon.status == EVENT_ACTIVE`, no unit test; M: `Units.RecalculateUnits.pas`:1970 `(inferred_BadMoon_State <> 0) and B.incombat and (not B.Fantastic)` |
| enchantment:goodMoon | C2,W | **both** | `Units.RecalculateUnits.pas`:1979 `(inferred_GoodMoon_State <> 0) and (not B.Fantastic)` |
| enchantment:natureConjunction | C1,C2,W | **both** | C1: `unitcalc.c:3542-3544` event, realm test only; M: `Units.RecalculateUnits.pas`:1997 `(inferred_NatureConjunction_State <> 0) and B.Fantastic` |
| enchantment:destiny | C2 | none | UE-M |
| enchantment:rulerOfUnderworld | C2,W | none | `Units.RecalculateUnits.pas`:1515-1516 owner `GEKingOfUnderworld`; :613-615 a rival holder suppresses |
| enchantment:mislead | C2 | none | UE-M |
| enchantment:innerPower | C2,W | none | `Units.RecalculateUnits.pas`:1866-1867 owner `GEInnerPower` |
| enchantment:blazingEyes | C2 | **both** | BE (below) |
| enchantment:reinforceMagic | C2,W | none | `Units.RecalculateUnits.pas`:1901-1902 owner `GEReinforceMagic` |
| enchantment:apotheosis | W | none | SC-W |
| enchantment:liability | W | none | SC-W |
| enchantment:chaosEmbrace | W | **both** | BE (below) |
| enchantment:natureLink | W | none | SC-W |
| enchantment:lavaSmelterWeaponImmunity | W | none | CU-W `CreateUnit.CAS!NOACADEMY!+3..+17 "IF (ISBUILT(C,BLavaSmelter)=0) THEN { GOTO" "IF (OREINRANGE(C,OreCrysx)>0)"` |
| enchantment:lavaSmelterMissileImmunity | W | none | CU-W `CreateUnit.CAS!NOACADEMY!+3..+17 "IF (ISBUILT(C,BLavaSmelter)=0) THEN { GOTO" "IF (OREINRANGE(C,OreCrysx)>0)"` |
| enchantment:lavaSmelterResistElements | W | none | CU-W `CreateUnit.CAS!NOACADEMY!+3..+17 "IF (ISBUILT(C,BLavaSmelter)=0) THEN { GOTO" "IF (OREINRANGE(C,OreCrysx)>0)"` |
| enchantment:lavaSmelterElementalArmor | W | none | CU-W `CreateUnit.CAS!NOACADEMY!+3..+17 "IF (ISBUILT(C,BLavaSmelter)=0) THEN { GOTO" "IF (OREINRANGE(C,OreCrysx)>0)"` |
| enchantment:lavaSmelterFieryBlade | W | none | CU-W `CreateUnit.CAS!NOACADEMY!+3..+17 "IF (ISBUILT(C,BLavaSmelter)=0) THEN { GOTO" "IF (OREINRANGE(C,OreCrysx)>0)"` |
| enchantment:godsPlayDices | W | none | per unit: `EnterCombat.CAS!GODSARENOTGAMBLERS!-16..-4 "SETCOMBATENCHANTMENTFLAG(U,EncDICE4,1,1);" "SETCOMBATENCHANTMENTFLAG(U,EncDICE1,1,1);"` rolls `SETCOMBATENCHANTMENTFLAG(U,EncDICE…)` for each unit; read at `UnitCalcPre.CAS!NOTCITY!+8..+13 "IF (GetCombatEnchantmentFlag(U,EncDICE1,0)>0) THEN {" "SETSTAT(U,SResist,0,(GETSTAT(U,SResist,0)-2);"` |
| enchantment:sageMaster | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"`; `UnitCalcPre.CAS~"IF RETORT(W,SageMaster) THEN {"` `RETORT(W,SageMaster)` |
| enchantment:astrologer | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"`; `UnitCalcPre.CAS~"IF RETORT(W,Astrologer) THEN {"` `RETORT(W,Astrologer)` |
| enchantment:charismatic | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"`; `UnitCalcPre.CAS~"IF RETORT(W,Charismatic) THEN {"` `RETORT(W,Charismatic)` |
| enchantment:enchanter | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"`; `UnitCalcPre.CAS~"IF RETORT(W,Enchanter) THEN {"` `RETORT(W,Enchanter)` |
| enchantment:channeler | W | none | `UnitCalcPre.CAS!NOVAMPIRISM!+8 "IF (RETORT(W,Channeler)=0) THEN { GOTO"` `IF (RETORT(W,Channeler)=0) THEN { GOTO "STRAYEDMARIONETTE"; }` |
| enchantment:marionetteBaseSkill | W | none | `UnitCalcPre.CAS~"MATK=%I(GETWIZARDDATA(W,WDBaseSkill))/30;"` `GETWIZARDDATA(W,WDBaseSkill)` |
| enchantment:marionettePrimary | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:marionetteNatureBooks | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:marionetteSorceryBooks | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:marionetteChaosBooks | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:marionetteLifeBooks | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:marionetteDeathBooks | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:marionetteAscension | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:marionetteConjurer | W | none | owner Marionette block `UnitCalcPre.CAS!NOVAMPIRISM!+6..+8 "IF (GETSTAT(U,SHeroID,1)<>48) THEN { GOTO" "IF (RETORT(W,Channeler)=0) THEN { GOTO"` |
| enchantment:pillarOfFaithRes | W | none | CU-W `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!+13..+30 "IF (CITYENCHANT(C,CEPillarOfFaith)=-1) THEN { GOTO" "SETSTAT(U,SResist,ABase,RESIST+FAITH);"` |
| enchantment:powerMinerals | W | none | CU-W `CreateUnit.CAS!NOTARCHMAGE!+11..+12 "IF (HASGLOBAL(W,GENaturalSelection)=0) THEN { GOTO" "OREPOWER=%I(((1*(OREINRANGE(C,OreMithril))/2)+(2*(OREINRANGE"` owner `GENaturalSelection` and city ores |
| enchantment:survivalInstinctToBlock | W | none | CU-W `CreateUnit.CAS!NOTARCHMAGE!+3 "OREGUILED=%I(((7*OREINRANGE(C,OreGems))/2)+((5*OREINRANGE(C,"` |
| enchantment:altarOfTheMoon | W | none | CU-W `CreateUnit.CAS!NOALTAROFTHESUN!+3 "IF (ISBUILT(C,BAltarOfTheMoon)=0) THEN { GOTO"` |
| enchantment:altarOfTheSun | W | none | CU-W `CreateUnit.CAS!NOAGOGE!+3 "IF (ISBUILT(C,BAltarOfTheSun)=0) THEN { GOTO"` |
| enchantment:alumniOfAcademy | W | none | CU-W `CreateUnit.CAS!NOMOTHERFUNGUS!+3 "IF (ISBUILT(C,BAcademy)=0) THEN { GOTO"` |
| enchantment:armorcladReform | W | none | CU-W `CreateUnit.CAS~"IF (SPELLSTATE(W,STArmorClad)=2) THEN {"` `SPELLSTATE(W,STArmorClad)` |
| enchantment:ballisticsTraining | W | none | `UnitCalcPre.CAS!NOEXPLOSIVE!+2 "IF (SPELLSTATE(W,STBallisticsTraining)<>2) THEN { GOTO"` `SPELLSTATE(W,STBallisticsTraining)` |
| enchantment:artificer | W | none | CU-W `CreateUnit.CAS!NOLOGISTIC!+8 "IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1"` `RETORT(W,Artificer)` |
| enchantment:dragonMound | W | none | CU-W `CreateUnit.CAS!NODRAGONMOUND!-13 "IF (ISBUILT(C,BDragonMound)=0) THEN { GOTO"` |
| enchantment:energyBeamWeapons | W | none | `UnitCalc.CAS~"IF (SPELLSTATE(W,STMagitekBeamWeapon)=2) THEN {"` `SPELLSTATE(W,STMagitekBeamWeapon)` |
| enchantment:explosive | W | none | `UnitCalcPre.CAS!NOMAGITEKENGINE!+6 "IF (SPELLSTATE(W,STExplosive)<>2) THEN { GOTO"` `SPELLSTATE(W,STExplosive)` |
| enchantment:favoredTerrain | W | none | `UnitCalc.CAS!NOTANGLINGROOT!+2..+14 ": new bonus for Terrain bonus module, First Strike and Nagat" "SETSTAT( U,SDefense,0,(GetStat(U,SDefense,0)+1) );"`: the unit's own combat tile against its own terrain flags |
| enchantment:fortification | W | none | `UnitCalc.CAS!NOHILLFORT!+6 "IF (W=D) %AND (GETSTAT(U,SCoX,1)>5) %AND (GETSTAT(U,SCoX,1)<"` `IF (W=D) %AND` city-area coordinates (strategic defender) |
| enchantment:heatPowerEngine | W | none | CU-W `CreateUnit.CAS~"IF (SPELLSTATE(W,STHeatPowerEngine)=2) THEN {"` `SPELLSTATE(W,STHeatPowerEngine)` |
| enchantment:hillfort | W | none | `UnitCalc.CAS!NOTFIRSTTURN!+9 "IF (W=D) %AND (GETSTAT(U,SCoX,1)>5) %AND (GETSTAT(U,SCoX,1)<"` `IF (W=D) %AND` city-area coordinates (strategic defender) |
| enchantment:lightningBlade | W | none | CU-W `CreateUnit.CAS!NOBARAY!+11 "IF ISBUILT(C,BAltarOfStorm) THEN {"` `ISBUILT(C,BAltarOfStorm)` |
| enchantment:ludusAgoge | W | none | CU-W `CreateUnit.CAS!NODRAGONMOUND!+3 "IF (ISBUILT(C,BAgoge)=0) THEN { GOTO"` |
| enchantment:magitekEngineering | W | none | `UnitCalcPre.CAS~"%OR (SPELLSTATE(W,STMagitekPowerEngine)<>2)"` `SPELLSTATE(W,STMagitekPowerEngine)` |
| enchantment:magitekScience | W | none | CU-W `CreateUnit.CAS~"IF (SPELLSTATE(W,STMagitekMaterialScience)=2) THEN {"` `SPELLSTATE(W,STMagitekMaterialScience)` |
| enchantment:malnourished | W | none | CU-W `CreateUnit.CAS!HASEVILPRESENCE!+5 "IF (BASETURN()>0) %AND ( GETCITYDATA(C,CDFOOD) < 2*(POPUNITS"` training-city famine |
| enchantment:mechanicalExpert | W | none | `UnitCalc.CAS!NOTUNDEAD!+33..+41 "FOR N=1 TO NMAXCOMBAT;" "IF (GETSTAT(UOT,SOwner,0)<>W) THEN { GOTO"` scan of units with `GETSTAT(UOT,SOwner,0)=W` (friendly side) |
| enchantment:militaryWorkshop | W | none | CU-W `CreateUnit.CAS!NOMILITARYWORKSHOP!-24..-23 "IF (ISBUILT(C,BMilitaryWorkshop)=0)" "%AND (SPELLSTATE(W,STRocketry)<>2)"` |
| enchantment:militaryDrilling | W | none | CU-W `CreateUnit.CAS~"%OR (SPELLSTATE(W,STMilitaryDrilling)=2)"` `SPELLSTATE(W,STMilitaryDrilling)` |
| enchantment:motherFungus | W | none | CU-W `CreateUnit.CAS!NOBASILICA!+3 "IF (ISBUILT(C,BMotherFungus)=0) THEN { GOTO"` |
| enchantment:pneumaReactor | W | none | `UnitCalc.CAS~"IF (SPELLSTATE(W,STMagitekPneumaReactor)=2) THEN {"` `SPELLSTATE(W,STMagitekPneumaReactor)` |
| enchantment:poolOfRepentance | W | none | CU-W `CreateUnit.CAS~"IF ISBUILT(C,BPoolOfRepentance) THEN {"` |
| enchantment:psychoConverter | W | none | `UnitCalc.CAS~"IF (SPELLSTATE(W,STMagitekPsycheForceConverter)=2) THEN {"` `SPELLSTATE(W,STMagitekPsycheForceConverter)` |
| enchantment:radio | W | none | `UnitCalcPre.CAS~"IF (SPELLSTATE(W,STRadio)=2) THEN {"` `SPELLSTATE(W,STRadio)` |
| enchantment:rocketry | W | none | CU-W `CreateUnit.CAS!NOMILITARYWORKSHOP!-24..-23 "IF (ISBUILT(C,BMilitaryWorkshop)=0)" "%AND (SPELLSTATE(W,STRocketry)<>2)"` `SPELLSTATE(W,STRocketry)` |
| enchantment:sanctaBasilica | W | none | CU-W `CreateUnit.CAS!NOFROSTCLUB!+3 "IF (ISBUILT(C,BBasilica)=0) THEN { GOTO"` |
| enchantment:temporalEngineering | W | none | `UnitCalcPre.CAS!NOZOMBIEMASTERY!+5 "IF (SPELLSTATE(W,STMagitekAntiGravityDrive)<>2) THEN { GOTO"` `SPELLSTATE(W,STMagitekAntiGravityDrive)` |
| enchantment:uphillBattle | W | none | `UnitCalcPre.CAS!NOCONJURERINGPACT!+3..+6 "IF (SCORINGOPTION(SUphillBattle)=0) THEN { GOTO" "%AND (GetStat(U,SOwner,0)>0)"` `(A=0) %OR (D=0)` and `GetStat(U,SOwner,0)>0` (non-human side) |
| enchantment:xenopsychology | W | none | `UnitCalcPre.CAS~"IF (SPELLSTATE(W,STXenopsychology)=2) THEN {"` `SPELLSTATE(W,STXenopsychology)` |
| enchantment:xenoveterinary | W | none | `UnitCalcPre.CAS!NOXENOVET!-11 "IF (SPELLSTATE(W,STMagitekXenoveterinary)<>2) THEN { GOTO"` `SPELLSTATE(W,STMagitekXenoveterinary)` |
| enchantment:outlanderWizard | W | none | `UnitCalcPre.CAS!NOZOMBIEMASTERY!+3 "IF (GETWIZARDDATA(W,WDMuggleWizard)<1) THEN { GOTO"` `GETWIZARDDATA(W,WDMuggleWizard)` |
| enchantment:flameBladeWarlord | W | none | SC-W |
| enchantment:rebuild | W | none | SC-W |
| enchantment:spiritLink | W | none | SC-W |
| enchantment:luckyStar | W | none | `UnitCalcPre.CAS!NOTOURHERO!-13 "IF (GETSTAT(UOT,SOwner,0)<>W) THEN { GOTO"`, `UnitCalcPre.CAS!NOTOURHERO!+2 "IF (GETENCHANTMENTFLAG(UOT,EncLuckyStar,0)>0) THEN { LUCKYST"` counts `EncLuckyStar` on units owned by `W` (friendly side) |
| enchantment:rally | W | none | `UnitCalcPre.CAS!NOPRAYER!+3 "IF (HASCOMBATGLOBAL(W,CGRally,1)=0) THEN { GOTO"` `HASCOMBATGLOBAL(W,CGRally,1)` (own side) |
| enchantment:nausea | W | none | `UnitCalcPre.CAS!NOBERSERK!+3 "IF (GETCOMBATENCHANTMENTFLAG(U,EncConjuringPact,1)=0) THEN {"` `GETCOMBATENCHANTMENTFLAG(U,EncConjuringPact,1)` (per unit) |
| enchantment:disheartenProphecy | W | none | `UnitCalcPre.CAS!NOLUCKYSTAR!+4..+7 "IF (W=A) THEN { GOTO" "IF (CITYENCHANT(C,CEDisheartenProphesy)>0) THEN {"` `IF (W=A) THEN { GOTO "NOTDEFENDER"; }` (city defender) |
| enchantment:divineProtection | W | none | SC-W |
| enchantment:angelicGuardians | W | none | `UnitCalc.CAS!NOANGELICGUARDIAN!-10 "IF (HASGLOBAL(W,GEAngelicGuardians)=0) THEN { GOTO"` `HASGLOBAL(W,GEAngelicGuardians)` (owner) |
| enchantment:eyeOfHeaven | W | none | `UnitCalcPre.CAS~"IF (HASCOMBATGLOBAL(W,CGEyeOfHeaven,1)>0) THEN {"` `HASCOMBATGLOBAL(W,CGEyeOfHeaven,1)`; `UnitCalc.CAS~"IF (HASCOMBATGLOBAL(W,CGEyeOfHeaven,2)>0) THEN {"` the same with `2` (own side / opponent side) |
| enchantment:sanctify | W | none | SC-W |
| enchantment:zeal | W | none | SC-W |
| enchantment:hierophany | W | none | SC-W |
| enchantment:pillarOfFaithLucky | W | none | CU-W `CreateUnit.CAS!NOPILLAROFFAITH!-4..-3 "IF (GETSTAT(U,ALucky,ABase)=0) %AND (LUCK=5) THEN {" "SETSTAT(U,ALucky,ABase,1);"` |
| enchantment:shadowStrike | W | none | SC-W |
| enchantment:revenant | W | none | SC-W |
| enchantment:vampirism | W | none | SC-W |
| enchantment:soulFlay | W | none | SC-W |
| enchantment:plague | W | none | `UnitCalcPre.CAS!NOTRUELIGHT!+2 "IF (HASCOMBATGLOBAL(W,CGPlague,1)=0) THEN { GOTO"` `HASCOMBATGLOBAL(W,CGPlague,1)` (own side) |
| enchantment:berserkWarlord | W | none | SC-W |
| enchantment:blazeOfGlory | W | none | SC-W |
| enchantment:fieryFury | W | none | SC-W |
| enchantment:insulation | W | none | SC-W |
| enchantment:beatOfSwiftness | W | none | `UnitCalc.CAS!NOBLAZEOFGLORY!+3 "IF (HASCOMBATGLOBAL(W,CGBeatOfSwiftness,1)=0) THEN { GOTO"` `HASCOMBATGLOBAL(W,CGBeatOfSwiftness,1)` (own side) |
| enchantment:rust | W | none | SC-W |
| enchantment:wallOfFireBoost | W | none | `UnitCalcPre.CAS!NOLUCKYSTAR!+4 "IF (W=A) THEN { GOTO"`, `UnitCalcPre.CAS!NOWALLOFFIRE!-13 "IF (BASEFANTASTIC(U)>0) THEN { GOTO"`: city defender (`W=A` skips), non-Fantastic |
| enchantment:colossalStrength | W | none | SC-W |
| enchantment:venom | W | none | SC-W |
| enchantment:transmuteEquipment | W | none | SC-W |
| enchantment:coal | W | none | CU-W `CreateUnit.CAS~"IF OREINRANGE(C,OreCoal)>0 THEN {"` |
| enchantment:iron | W | none | CU-W `CreateUnit.CAS~"IF OREINRANGE(C,OreIron)>0 THEN {"` |
| enchantment:wildGame | W | none | CU-W `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!-16..-12 "IF OREINRANGE(C,OreWildgame)>0 %AND (RNG>0) THEN {" "IF OREINRANGE(C,OreWildgame)>0 THEN {"` |
| enchantment:nightshade | W | none | CU-W `CreateUnit.CAS!NOTSURVIVALTHEFITTEST!-20..-18 "IF (OREINRANGE(C,OreNightshade))>0 THEN {" "SETSTAT( U,SNaturalResist,ABase,(1*(OREINRANGE(C,OreNightsha"` |
| enchantment:planewalking | W | none | SC-W |
| enchantment:temporalTwist | W | none | `UnitCalc.CAS!NOHURRICANE!+3 "IF ((HASCOMBATGLOBAL(W,CGTemporalTwist,2))=0) THEN { GOTO"` `HASCOMBATGLOBAL(W,CGTemporalTwist,2)` (opponent side) |
| enchantment:greatUnbinding | W | none | `UnitCalcPre.CAS!NOETERNALNIGHT!+3..+5 "IF (HASGLOBAL(W,GEGreatUnbinding)) %OR (GETENCHANTMENTFLAG(U" "IF (HASGLOBAL(OPPONENT,GEGreatUnbinding)=0) THEN { GOTO"` `HASGLOBAL(OPPONENT,GEGreatUnbinding)`; a holder's own units are exempt |
| card:Unit | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:BaseHero | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:BaseFantastic | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:BaseRace | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:SpecialUnit | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:Figs | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:Atk | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:RtbType | 131,160,C1 | none | IN-D |
| card:Rtb | 131,160,C1 | none | IN-D |
| card:DosSpecial | 131,160,C1 | none | IN-D |
| card:ModernRangedType | C2,W | none | IN-M |
| card:ModernRanged | C2,W | none | IN-M |
| card:ModernThrown | C2,W | none | IN-M |
| card:ModernFireBreath | C2,W | none | IN-M |
| card:ModernLightningBreath | C2,W | none | IN-M |
| card:ToHitMod | 131,160,C1 | none | IN-D |
| card:ToHitRtbMod | 131,160,C1 | none | IN-D |
| card:HitChance | C2,W | none | IN-M |
| card:HitMelee | C2,W | none | IN-M |
| card:HitRanged | C2,W | none | IN-M |
| card:HitThrown | C2,W | none | IN-M |
| card:HitBreath | C2,W | none | IN-M |
| card:ToBlkMod | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:Def | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:Res | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:HP | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:CityWalls | 131,160,C1,C2,W | none | D: `combat.c:3753-3769` city defense for `bu->controller_idx == _combat_defender_player`; M: `Combat.ApplyAttack.pas:434` `if HasWall and Insidewalls(du) and not Insidewalls(au)` |
| card:Level | 131,160,C1,C2,W | none | IN-D; IN-M |
| card:Weapon | 131,160,C1,C2,W | none | D: `unitcalc.c:646` `_UNITS[_units].mutations = (uint8_t)best_weapon`; M: IN-M |
| card:Armor | C1,C2,W | none | IN-D; IN-M |
| card:Dmg | 131,160,C1,C2,W | none | IN-D; IN-M |
