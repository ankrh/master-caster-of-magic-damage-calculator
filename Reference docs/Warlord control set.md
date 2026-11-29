# Warlord control set

Reference tier: evidence for F919, the user's decision on Warlord 1.5.12.9's controls, as F850 was
CoM2's (`Reference docs/CoM2 control set.md`). Not binding. `WARLORD_CONTROLS`
(`Calculator/control_tables.js`) applies these verdicts as `unportedControls`, which carry no kind;
the inputs only a ported script defines (D1's creation city and the neutral options' drawn
outcomes) are added by the rows that port those scripts (user, 2026-11-21); D1's creation
city is the card's `creationCity` rows (`WARLORD_CREATION_BUILDINGS` and its siblings in
`Calculator/enchantments.js`) and the research and retort rows `CreateUnit.CAS` reads; Gospel of
Evangelism with the combat city's unrest, Pestilence (user, 2026-11-23), the combat city's race,
and the home race are `gospelOfEvangelism`, `pestilence`, `cityRace` and `homeRace`; D2's terrain is the globals' `combatTile` and
`combatMineral` and the card's `combatSquare` and `earthElementalSquare`. The kinds named here are those of
`control_tables.js`'s header, plus:

- **research**: the owning wizard's `SPELLSTATE(W, ST…)=2` (an Outlander reform or a Mastery);
- **wizardData**: `GETWIZARDDATA(W, WDMuggleWizard)`, the Outlander wizard;
- **creation city**: the city whose `CreateUnit.CAS` run made the card's unit (its buildings,
  city enchantments, ores in range, famine), with the research and retorts that run reads;
- **combat city**: a building or city enchantment of the stated combat city, a globals control;
- **option**: a `SCORINGOPTION` game option;
- **state**: a record flag a random draw or an off-click event left (Frozen, Trapped, Buried).

"Cast" says who writes the request's flag: **compiled** is `SpellEffect`/`CombatSpellEffect`'s
store of the spell's `EnchantmentID` (`native/caster/spelltargeting.c`, `SpellIDToUnitEnchantment`),
**script** is an `OLSpell.CAS`/`COSpell.CAS` block for the spell. Spell ids are Warlord
`spells.ini`'s; "group" is its `SpellTypeGroup`, "D" marks `Disabled=True` (the file's legend:
"remove a spell from the game"). CoM2 ids differ where noted. The scripts are cited from
`Reference docs/Script source/Warlord 1.5.12.9/`.

## 1. Existing controls

Counts: keep 156, change type 8, move to globals 8, drop 21, needs user decision 36 (229).

### 1a. Unit abilities

| Keys | Verdict | Engine state | Source; vs CoM2 |
|---|---|---|---|
| `stoningGaze` `stoningTouch` `deathGaze` `deathTouch` `doomGaze` `createUndead` `lifeSteal` `poison` `holyBonus` `resistanceToAll` `exorcise` `destruction` `armorPiercing` `largeShield` `lightningResist` `fear` `longRange` `lucky` `magicImmunity` `deathImmunity` `missileImmunity` `merging` `doom` `negateFirstStrike` `fireImmunity` `nonCorporeal` `firstStrike` `poisonImmunity` `flying` `stoningImmunity` `illusion` `supernatural` `illusionImmunity` `teleporting` `immolation` `invisibility` `weaponImmunity` `amplifier` `bloodSucker` `sailing` `waterWalking` | keep | unitsIni, CoM2's keys | As CoM2 (`Caster binary/CoM2 custom-card keys.md`). Warlord's scripts read several more: Teleporting gives First Strike under Tactician (`UnitCalc.CAS~"IF (GETSTAT(U,ATeleporting,0)>0)"`); Water Walking is read by favored terrain (D2) and Baray |
| `rage` | keep | unitsIni `Custom17` = `SRage` (`MASTER.CAS~"SRage=116;"`) | `UnitCalcPre.CAS~"IF (GetStat(U,SRage,1)=0) THEN"`: attack and ranged per lost figure. No CoM2 control |
| `sapiens` | keep | unitsIni `Custom13=14` = `SMultiLabel` 14 (`MASTER.CAS~"SMultiLabel=112;"`) | `UnitCalcPre.CAS~"%AND (GETSTAT(U,SMultiLabel,1)<>14)"`: a Fantastic unit with 14 takes the Outlander reforms. Only value 14 is read on the path |
| `lordOfStorm` | keep | unitsIni `Custom2` = `SLordOfStorm` | `UnitCalc.CAS~"IF (GETSTAT(U,SLordOfStorm,0)>0) THEN"`: Hurricane does not apply |
| `clergy`, `mechanical` | change type | one select of unitsIni `Custom19` = `SCustomAttribute`: none, 1 Mechanical, 2 Clergy, 3 Tangling Root (`MASTER.CAS~"SCustomAttribute=118;"`); the two checkboxes state one key | Mechanical: engineers `UnitCalc.CAS!NOTGOBLINCOUNT!`, Armorclad `UnitCalcPre.CAS~"%AND (GetStat(U,SCustomAttribute,1)<>1)"`, creation `CreateUnit.CAS~"IF (GetStat(U,SCustomAttribute,1)<>1) THEN"`. Clergy: Sanctify `UnitCalcPre.CAS~"IF (GETSTAT(U,SCustomAttribute,1)=2) %AND"`. Tangling Root `UnitCalc.CAS~"IF (GETSTAT(U,SCustomAttribute,1)<>3) THEN"` sets adjacent enemies' Sailing/Water Walking by square, which positions do not state: not established that a click reads it |
| `mountaineer`, `forester` | keep (D2) | unitsIni `Mountainwalk`, `Forester`; the unit's combat square, `CT`, is the card's `combatSquare` (`UnitCalc.CAS!NOTUNDEAD!` block reads it with `GETTERRAIN`) | Read only by favored terrain, `UnitCalc.CAS!NOTANGLINGROOT!` block; compiled code reads neither ability in combat (CoM2: no click reads them) |
| `mechanicalExpert` | change type: ally, an engineer of the card's side on the combat square | the scan over the combat square's units owned by `W` | `UnitCalc.CAS!NOTGOBLINCOUNT!` block; the control states the scan's outcome, not a unit |
| `charmed` | drop | — | CoM2: hero-only (`Combat.ResolutionHelpers.pas`:114–116). Warlord's only script read is a caster hero's `HACharmed` for Persuasive Whisperer (`COSpell.CAS~"%OR ( (CASTER<0) %AND ( GETHEAB( CASTERU , HACharmed ) > 0 )"`), not offered |
| `coldImmunity` | keep (D6, F920: user 2026-11-21) | unitsIni `ColdImmunity` | CoM2 offers it: it blocks CoM2's Frozen (F933). Warlord's one pre-click reader is Freezing Rain in `CombatEndTurn.CAS` (`CombatEndTurn.CAS~"IF (GETSTAT(U,AColdImmunity,0)>0) THEN { GOTO"`), whose Frozen store removes Flying (`Units.RecalculateUnits.pas`:2354). Fairy Dust and Ice Comet also test it; the Frozen control is refused on a Cold Immune unit (`CLAUDE.md`, *Rulings*) |
| `undeadEarlier` | keep (F994: user 2026-11-28) | request, Undead earlier, as CoM2: the Undead marker or Animated earlier's ways, one select | Scripts read base `EncUndead`: `UnitCalc.CAS!NOTHEROMP!` block and Destiny's No Healing (`UnitCalc.CAS!NOSHADOWSTRIKE!` block). The marker's admission for Warlord is in `CLAUDE.md`'s *Rulings* |
| `summonedInCombat` | keep (F995: user 2026-11-28) | summon, Combat Summoned, as CoM2: No, Yes or Yes, by a Demon Lord, one select | Combat summons run `COSpell.CAS` (census §1). Covers F364 (section 2) |
| `darkForce` | change type | unitsIni `DarkForce` (CoM2's `innateDarkForce`) | Warlord `UNITS.INI` has `DarkForce=Yes`; the item-power Dark Force CoM2 dropped is hero equipment |

### 1b. Wizard state, retorts, received bonuses

| Keys | Verdict | Engine state | Source; vs CoM2 |
|---|---|---|---|
| `holyArms` `charmOfLife` `crusade` `survivalInstinct` `innerPower` `reinforceMagic` | keep | wizardGlobal 20, 22, 18, 24, 33, 29 | As CoM2. Warlord adds: Crusade and Survival Instinct at creation (D1); Inner Power gives Mountaineer (`UnitCalcPre.CAS~"IF (HASGLOBAL(W,GEInnerPower)=0) THEN"`), read only by favored terrain (D2) |
| `angelicGuardians` | keep | wizardGlobal 45 (`spells.ini` [261]) | `UnitCalc.CAS~"IF (HASGLOBAL(W,GEAngelicGuardians)=0) THEN"`: Exorcise grant and strength |
| `eternalNight`, `rulerOfUnderworld` | keep | perSide 1, 30 | As CoM2. Warlord also reads `ETERNALNIGHTCOUNT` (`UnitCalcPre.CAS!NOBLOODANDIRON!`, Fiery Fury, Night Goblin), a master variable `CLAUDE.md`'s *Rulings* state; add the CoM2 "other holders" globals (section 2) |
| `greatUnbinding` | keep | perSide 50 (`spells.ini` [302]) | `UnitCalcPre.CAS!NOETERNALNIGHT!` block: the opponent's holder penalises; the unit's own holder exempts it, so both cards' perSide state is read (`CLAUDE.md`, *Rulings*) |
| `guardian`, `tactician`, `warlordRetort` | keep | retort 8, 6, 4 | Compiled as CoM2. Warlord adds: Guardian's Lord Protector block (needs the research and home race, section 2; `UnitCalcPre.CAS~"IF (SPELLSTATE(W,SLordProtector)<>2)"`); Tactician's terrain block and its unconditional Teleporting→First Strike and Non-Corporeal→Negate First Strike (`UnitCalc.CAS!TACTICIANEFFECT!`), and the sneak attack (`CLAUDE.md`, *Rulings*). The Tactician arm at `UnitCalcPre.CAS!NOTWATERELEMENTALAUTO!` is strategic-only (section 5) |
| `enchantment_resistanceToAll`, `enchantment_holyBonus` | keep | receivedBonus, as CoM2 | — |
| `artificer` | keep (D1) | retort 13 | Read at creation (`CreateUnit.CAS~"IF RETORT(W,Artificer) %AND (GetStat(U,SCustomAttribute,1)=1) THEN {"`) and by the Air Support drone summon; its Marionette read is hero-only |
| `outlanderWizard` | keep | wizardData `WDMuggleWizard` | `UnitCalcPre.CAS!NOZOMBIEMASTERY!` and `UnitCalc.CAS!COMBATOVERRIDE!` blocks gate every reform |
| `ballisticsTraining` `explosive` `magitekEngineering` `radio` `xenopsychology` `xenoveterinary` | keep | research 387, 386, 395, 379, 377, 396 | `UnitCalcPre.CAS!COMRADENOTSURVIVE!`..`!NOTCOMBATOUTLANDER!` blocks (combat). `magitekEngineering` is `STMagitekPowerEngine` and also needs base `EncPowerEngine` (a creation grant, D1). All but `xenoveterinary`, which the Obsolescence Rearmament pass also reads, are read only there and state the Outlander wizard |
| `energyBeamWeapons` `psychoConverter` `pneumaReactor` | keep | research 398, 399, 400 | `UnitCalc.CAS!COMBATOVERRIDE!` block; 398 and 400 are also read at creation (D1). `psychoConverter` is read only there and states the Outlander wizard |
| `godsPlayDices` | keep | a select of the unit's dice flag (`EncDICE1..4`: −1, −2, +1, +2, or none); option 36 is on where either card states a flag (user, 2026-11-26) | Flags drawn by a hash at entry (`EnterCombat.CAS!NODEISSOULESS!` block), read at `UnitCalcPre.CAS!NOTCITY!` block. The hash's Ruling is in `CLAUDE.md`'s *Rulings* |

### 1c. Spells cast on the unit (requests)

All keep unless marked. Group-1 and group-15 casts are compiled stores; group 15 refuses a
permanently Fantastic target (F293).

| Key (label) | `spells.ini` | Cast; effect | Source; vs CoM2 |
|---|---|---|---|
| `resistElements` `elementalArmor` `trueSight` `bless` `invulnerability` `lionheart` `ironSkin` `enchantment_invisibility` `enchantment_magicImmunity` `guardianWind` `resistMagic` `haste` `endurance` `enchantment_fear` `wraithForm` `enchantment_immolation` `spellLock` `mysticSurge` | 2, 21, 131, 121, 143, 141, 24, 62, 69, 44, 41, 77, 123, 164, 168, 99, 54, 94 | compiled; compiled effects, plus script for Invisibility (Stealth), Guardian Wind (base flag → Missile Immunity) | Same ids as CoM2. `MODDING.INI` changes Bless (+4 res, +7 def). Haste [77] gains an overland arm (`CastingLocation=6`). Under Tattoo Magic the overland casts go to the base layer (`OLSpell.CAS!NOTSPELLOFRETURN!` block; D3) |
| `holyWeapon`, `holyArmor` | 124, 126 (group 15) | compiled; Holy Armor under Tattoo Magic becomes base `EncDummyArmor` | as CoM2 |
| `prayer`, `highPrayer`, `supremeLight`, `blazingMarch` | 140, 151, 152, 102 (group 10) | compiled combat global, own side | Warlord adds Prayer with High Prayer: `UnitCalcPre.CAS!NORAGE!` block |
| `breakthrough` | 236 (group 10) | compiled | As CoM2's checkbox; saved-state migration is D4 |
| `blackSleep`, `vertigo`, `shatter`, `warpAttack`/`warpDefense`/`warpResist`, `mindStorm`, `weakness`, `blackPrayer` | 165, 53, **272**, 89, 67, 162, 174 | compiled | Shatter is [272] (CoM2 [88]). Weakness is group 14 in Warlord (13 in CoM2): no resistance roll, cast-order group 1 (census §4) |
| `liability` (Liability) | 230 (group 16) | compiled `EncMisfortune` 58 | CoM2's `mislead` [230]; relabel only |
| `apotheosis` (Apotheosis) | 229 (group 15) | compiled `EncDestiny` 57 | CoM2's `destiny` conversion; Warlord adds No Healing for base Undead (`UnitCalc.CAS!NOSHADOWSTRIKE!` block) |
| `natureLink` (Nature Link) | 16 | compiled `EncLandLink` | CoM2's `landLinking`; Warlord adds +1 resistance (`UnitCalcPre.CAS!NODIVINEPROTECT!` block) |
| `flameBladeWarlord` (Flame Blade) | **281** D (group 15) | compiled flag 31 | CoM2's `flameBlade` is [86]; Warlord's [86] is Fiery Fury. D: D7 |
| `bloodLust` (Blood Lust) | **237** "Bloodlust" (group 1, `EncFrenzy` 71) | compiled; script sets calculated `EncBloodLust` and, cast in combat, No Heal (`UnitCalc.CAS!NOTFOCUSMAGIC!` block) | CoM2 casts [179], a conversion; Warlord's [179] is D, and [237] makes no unit Undead (the block's comment), so it is no conversion |
| `animated`, `raiseDead` | 195, 137 | compiled | As CoM2; Raise/Animate recount `COSpell.CAS!NORECALL!` block |
| `ccDefense`/`ccFireBreath`/`ccFlight` | 93 | script `OLSpell.CAS!NOTTIMESTOP!` block | As CoM2; the block copies the overland outcome to the base layer, where Apotheosis' `RemoveNormalUniteffects` does not reach it |
| `focusMagic` | 47 (`CastingLocation=0`) | compiled; script `COSpell.CAS!POWEROFDEATH!` block (ammo 4, MP +15) and `UnitCalc.CAS!NOTRUST!` block | Location changes from CoM2 |
| `disciplineWarlord` (Discipline) | 221 Tactical Drill (overland, `EncDisciplineOld` 56) and **271** D (combat, `EncDiscipline` 87) | script `OLSpell.CAS!NOTSPELLOFRETURN!` block; `UnitCalcPre.CAS!NOFIERYFURY!` block maps 87 to overland 56 | needs user decision (D3) |
| `rebuild` | 338 (overland) | compiled; script `OLSpell.CAS!NOTMARKOFCONQUEROR!` block | Warlord only |
| `spiritLink` | 344 (overland) | compiled; script `OLSpell.CAS!NOTAIRSUPPORT!` block, `UnitCalc.CAS!NOTICEAGE!` block | Warlord only |
| `transmuteEquipment` | 264 (group 15) | compiled; script `OLSpell.CAS!NOTCHAOSCHANNELS!` block | Warlord only (F283, F293) |
| `vampirism` | 257 (group 15) | compiled; script `OLSpell.CAS!NOTTRANSMUTEEQUIPMENT!` block writes base Undead | a conversion |
| `revenant` | 256 (combat) | compiled; script `COSpell.CAS~"IF (SP=SRevenant) THEN {"` writes base Undead; effect `UnitCalcPre.CAS!NOINNERPOWER!` block | a conversion of the combat stage |
| `divineProtection` | 278 (group 15) | compiled; `UnitCalcPre.CAS!NOKHAN!` block | Warlord only |
| `sanctify` | 138 | compiled; `UnitCalcPre.CAS!NODOMAINOFENCHANTER!` block, `UnitCalc.CAS!NOOLFOCUSMAGIC!` block | CoM2 does not offer Sanctify (no click read); Warlord's scripts read it |
| `zeal` | 240 D | compiled; `UnitCalc.CAS!NOTWEAKNESS!` block | D7 |
| `berserkWarlord` | 280 D | compiled; `UnitCalcPre.CAS!NOTCOMBATOUTLANDER!` block | D7 |
| `fieryFury` | 86 (group 1, `EncFieryFury` 84) | compiled; `UnitCalcPre.CAS!NOTHERO!` block | Warlord only |
| `insulation` `shadowStrike` `colossalStrength` `venom` `planewalking` `blazeOfGlory` | 252, 255, 246, 244, 265, 253 | compiled; `UnitCalcPre.CAS!NOFIERYFURY!` block, `UnitCalc.CAS!NOVAMPIRISM!` block, `UnitCalc.CAS!NOCOMBAT!` block, `UnitCalc.CAS!NOTPLANEWALK!` block (Venom precedes `!NOVENOM!`), `UnitCalc.CAS!NOTCCBREATH!` block, `UnitCalc.CAS!IMMUNETOROT!` block | Warlord only. Insulation's Cold Immunity is read only as D6 says |
| `soulFlay`, `hierophany` | 268, 239 (group 14, no compiled roll) | compiled; `UnitCalcPre.CAS!NOTCOMBATSUBMARINE!` block, `UnitCalc.CAS!NOTCOMBATSUBMARINE!` block. Hierophany's cast runs a script resistance roll that clears the flag (`COSpell.CAS!NOTPERSUASIVE!` block), taken as failed under the landed-curse Ruling | Warlord only; Hierophany is cast-order group 2 if the script roll counts as its resistance roll |
| `rust` | 88 (group 16) | compiled; script `COSpell.CAS!NOTHIEROPHANY!` block; effect `UnitCalc.CAS!NOTCITY!` block | Warlord only; Rust deviation (CLAUDE.md) |
| `nausea` → label Conjuring Pact | 343 (group 13, `EncConjuringPact` 94) | compiled; `UnitCalcPre.CAS!NOBERSERK!` block: non-Fantastic −10 To Hit and To Defend; Fantastic → base combat Creature Binding (D9) | "Nausea" names no Warlord record (`Caster binary/F250.1.spell-classification.evidence.md`) |
| `rally`, `eyeOfHeaven`, `beatOfSwiftness` | 345, 279, 254 (group 10) | compiled combat global, own side; `UnitCalcPre.CAS!NOPRAYER!` block; `UnitCalcPre.CAS!ENDOFCOMBAT!` block and `UnitCalc.CAS!IMMUNETOROT!` block (Eye of Heaven's opponent side drops gazes); `UnitCalc.CAS!NOBLAZEOFGLORY!` block | Warlord only |
| `plague` | 282 D (group 10, `CGPlague` 22) | compiled combat global; read as the unit's own side's slot (`UnitCalcPre.CAS!NOTRUELIGHT!` block) | which slot a curse cast stores is F927's |
| `temporalTwist` | 273 (group 10, `CGTemporalTwist` 20) | compiled; read as the opponent's slot (`UnitCalc.CAS!NOHURRICANE!` block) | a curse (enemy holds it), as CoM2's Black Prayer |
| `luckyStar` | 341 | change type: the request (the unit's own Lucky, `UnitCalcPre.CAS!NOTUPHILL!` block) and an ally control (any unit of the side with it: `UnitCalcPre.CAS!NOTOURHERO!` block counts, `!NOTGUARDIAN!` block applies) | The two are distinct engine states |

### 1d. Creation-city grants (`CreateUnit.CAS`)

| Keys | Verdict | Engine state | Source |
|---|---|---|---|
| `lavaSmelterWeaponImmunity`, `lavaSmelterMissileImmunity`, `lavaSmelterResistElements`, `lavaSmelterElementalArmor`, `lavaSmelterFieryBlade`, `pillarOfFaithRes`, `pillarOfFaithLucky`, `powerMinerals`, `survivalInstinctToBlock`, `coal`, `iron`, `wildGame`, `nightshade`, `altarOfTheMoon`, `altarOfTheSun`, `alumniOfAcademy`, `dragonMound`, `ludusAgoge`, `lightningBlade`, `motherFungus`, `poolOfRepentance`, `sanctaBasilica`, `militaryWorkshop`, `rocketry`, `armorcladReform`, `heatPowerEngine`, `magitekScience`, `militaryDrilling`, `temporalEngineering`, `malnourished` | retired (D1 (a)): the creation-city inputs replace them | each states one grant's outcome, not engine state: the engine state is the creation city's buildings (`ISBUILT`), city enchantments (`CITYENCHANT`), ore counts (`OREINRANGE`), famine (`GETCITYDATA(C,CDFOOD)`, `POPUNITS`), `RND` outcomes (Pillar of Faith's luck, Chaos Rift), and the owner's research and retorts | `CreateUnit.CAS!NOLOGISTIC!` … `!NOMECHUPGRADE!` blocks (census §2). `temporalEngineering` is `STMagitekAntiGravityDrive`, read only here and overland (`UnitCalcPre.CAS!NOZOMBIEMASTERY!` block skips combat) |

### 1e. Moves and drops

| Keys | Verdict | Source |
|---|---|---|
| `badMoon`, `goodMoon`, `natureConjunction` | move to globals | as CoM2 (F380): no owner test (`Globals-frame control census.md`) |
| `blur` | move to globals, as CoM2's `defenderBlur` [48] | F378; `BlurInvisibilityTotalReduction` is 40 in Warlord (census §4) |
| `hillfort`, `fortification` | move to globals: combat city, `BHillfort` 50, and `BMoats` 41 as City walls' Damaged + Moats and Intact + Moats options | strategic defender (`W=D`) inside the city square range: `UnitCalc.CAS!NOTFIRSTTURN!` block, `UnitCalc.CAS!NOHILLFORT!` block. Whether `SCoX` 6..9, `SCoY` 10..13 is the City positions Ruling's Inner/Wall set is not established. Moats is offered only with walls (user, 2026-11-28): Fortification requires and replaces City Walls (`buildings.ini` [41] `Requirement1=37`, `Replaces=37`; `@City@refreshreplacedbuildings` `$005350D1`, `Caster binary/F938.evidence.md`) |
| `disheartenProphecy` | move to globals: combat city enchantment 40 ([342], group 3) | `UnitCalcPre.CAS!NOLUCKYSTAR!` block: strategic defender's units −2 resistance, where the enchantment's owner is above player 0 (`UnitCalcPre.CAS~"IF (CITYENCHANT(C,CEDisheartenProphesy)>0) THEN {"`): its holder is player 2 (user, 2026-11-28), so it applies whichever card is the strategic defender |
| `uphillBattle` | move to globals: option 35, a select None, AI attacker, AI defender (user, 2026-11-28) | `UnitCalcPre.CAS!NOCONJURERINGPACT!` block tests `(A=0) %OR (D=0)` and owner `>0`; the port gives its bonus to the units of the strategic side the control names (CLAUDE.md, *Rulings*) |
| `wallOfFireBoost` | drop | `UnitCalcPre.CAS!NOLUCKYSTAR!` block's Wall of Fire arm reads only the combat city's enchantment 1, the side (`W=A` skips) and base Fantastic: the `wallOfFire` and Overland defender globals state it. CLAUDE.md's exception (*Input/output contract*) is deleted |
| `guidingBeaconAura` `prayermasterAura` `divineBarrierAura` `soulLinkerAura` `leadershipAura` | drop | heroes supply them (CoM2, `Units.RecalculateUnits.pas`:2811) |
| `channeler` `sageMaster` `astrologer` `charismatic` `enchanter` `marionetteBaseSkill` `marionettePrimary` `marionetteNatureBooks` `marionetteSorceryBooks` `marionetteChaosBooks` `marionetteLifeBooks` `marionetteDeathBooks` `marionetteAscension` `marionetteConjurer` | drop | the Marionette hero (type 48) only: `UnitCalcPre.CAS!NOVAMPIRISM!` … `!NOTMARIONETTE!` blocks (census: H) |

### 1f. Globals frame

| Key | Verdict | Engine state | Source; vs CoM2 |
|---|---|---|---|
| `nodeAura`, `cityWalls`, `wallOfDarkness`, `heavenlyLight`, `strategicDefender`, `rangedCheck`, `rangedDist`, `chaosConjunction` | keep | as CoM2 | — |
| `wallOfFire` | keep | combat city enchantment 1 | Compiled damage as CoM2, plus the defenders' script boost (above). A Lava Smelter city makes its owner the enchantment's owner (`EnterCombat.CAS!NOWETMODIFY!` block) |
| `darkness`, `warpReality` | keep | globalRequest 169, 117 | Darkness's own slot is read for Fiery Fury (`UnitCalcPre.CAS!NOFIERYETERNALNIGHT!` block); stored for card A's side, as CoM2 (`CLAUDE.md`, *Rulings*) |
| `trueLight` | move to each card: "own side holds True Light" (user, 2026-11-21) | globalRequest 270, the card's side's slot | True Light reads both slots, and only the opponent's for the Illusion penalty (`UnitCalcPre.CAS!NOUPLIFTSPEECH!` block) |
| `chaosSurge` | change type: holders 0–14, as CoM2 | — | relabel "Chaos Surge holders" |
| `blazingEyes` | keep, relabel "Chaos Embrace holders" | `GEBlazingEyes` 32 is Warlord's Chaos Embrace [227] | `Globals-frame control census.md`, BE |
| `hurricane` | change type: holders 0–2 | global `hurricaneHolders`: `CGHurricane` 24 slots, stated where the storm stores them (`EnterCombat.CAS!NOWETMODIFY!`) | `UnitCalc.CAS!NOAETHERSURGE!` block: strength 1 + holders, every unit alike |
| `poxHost` | keep, relabel "Off-card Poxbearers in the combat" (F920, user 2026-11-21) | `CGGoblinPox` 25 for card A's side; a fixed setting, also on when either card's unit is Poxbearers (type 358) | `UnitCalcPre.CAS!NOPLAGUE!` block; a Poxbearer raises its side's (`UnitCalc.CAS!NOTCOUNTGOBLIN!` block), and `CombatEndTurn.CAS` recounts |
| `spellWard` | change type: five checkboxes, as CoM2 | city enchantments 10–14 | F381; the ward-counter deviation (CLAUDE.md) |

## 2. Controls to add

| Control | Kind; state | Source |
|---|---|---|
| Caster, Transport, Wall Crusher, No Healing, Wind Walking (ability) | unitsIni, as CoM2 | CoM2 F850; Explosive and Blaze of Glory also write Wall Crusher |
| Water Walking (spell), Wind Walking (spell), Ally has Wind Walking | request [8], [63]; ally | F365: `$0059E6A1` (`Units.RecalculateUnits.pas`:1466–1468) as CoM2; Warlord also reads Water Walking for favored terrain (D2). The ally reaches no click through `UnitCalc.CAS`'s Lifted Ship count (`UnitCalc.CAS!THEIRTURN!` onward): a unit in combat skips it (`UnitCalc.CAS~"IF (INCOMBAT(U)>0) THEN { GOTO"`; `InitIncombatStatus` sets `incombat` before the recalculation, `Caster binary/F897.evidence.md`), and outside combat its loop finds no unit. Only a card unit left out of the combat, whose matchup is invalid, counts the ally |
| Heroism, Exaltation, Terror, Flight, Mass Invisibility, Web | request [130], [148], [181], [56], [74], [5] | CoM2 F850 parity; same ids. Web [5] is group 14; `ImmolationWebBurn` 10 in Warlord |
| Lesser Demon, Undead earlier's Animated earlier ways | summon; request | CoM2 parity. Warlord's `EndofCombat.CAS` writes no `EncUndead`/`EncAnimated` (census §1) |
| Wind Mastery | wizardGlobal 27 | compiled as CoM2; also `UnitCalc.CAS!ENDOFTACTICIANEFFECT!` block (Sacred Ancient, type 270) |
| Eternal Night other holders, Ruler of Underworld another holder, Flying Fortress | globals, as CoM2 | CoM2 F850 |
| Cloud of Shadow | combat city enchantment 7 | compiled as CoM2 (`Caster binary/F899.evidence.md`), plus the strategic attacker's units −10 To Defend (`UnitCalc.CAS!NOTDEFENDER!` block). Its reader is confirmed |
| Mariner | unitsIni `Custom1` = `SMariner`: none, 1 Mariner, 2 Echo of Abyss | `UnitCalcPre.CAS!NOTSANCTIFY!` block, on a sea combat map (D2). Baray also grants it at creation |
| Baray | combat city building 49; creation city (D1) | F367: defenders' Water Walking (`UnitCalc.CAS!NOHERO!` block) and Fire Immunity inside (`UnitCalc.CAS!NOFORTIFICATION!` block); type-219 Water Walking and every unit's Mariner at creation (`CreateUnit.CAS!NOMILITARYWORKSHOP!` block) |
| Hive Network | combat city building 48 | defenders' Merging (`UnitCalc.CAS!NOHERO!` block) |
| Gospel of Evangelism | combat city enchantment 38 owned by the strategic attacker, with the city's unrest count | `UnitCalcPre.CAS!NOWALLOFFIRE!` block |
| Pestilence (user, 2026-11-23) | combat city enchantment 6 owned by the strategic attacker | `EnterCombat.CAS`'s siege block stores the strategic defender's `CGPLAGUE`; `UnitCalcPre.CAS!NOTRUELIGHT!` block: its units −3 attack, ranged and defense, −6 resistance, −10 To Hit |
| Lord Liberator | the strategic attacker's research 331, the combat city's race, the attacker's home race and whether it owns a city of that race | `UnitCalcPre.CAS!NOTGOSPEL!` block. Not offered (user, 2026-11-24): no input states research 331, so the block's first test always skips it |
| Home race | per card: `HOMERACE(W)` | Blood and Iron, Guardian/Lord Protector, Lord Liberator |
| Zombie Mastery | wizardGlobal 3 | `UnitCalcPre.CAS!NOTNATURELINK!` block: Undead or type 174 |
| Blood and Iron | wizardGlobal 46 | `UnitCalcPre.CAS!NOSOULFLAY!` block |
| State of Rot | perSide 47 | `UnitCalc.CAS!NOTUNSTOPPABLE!` block: the opponent's holder, own holder exempt |
| Specialist retort with each of the five Masteries researched, one control per Mastery (user, 2026-11-28) | retort 3 and research 320–324 | `UnitCalcPre.CAS!NOGOBLINPOX!` block; no other read on the click's path takes the retort |
| Lord Protector researched | research 332 | Guardian's block, `UnitCalcPre.CAS!NOTSPECIALIST!` block; it also tests `OVERLANDACTIVEPLAYER` (`CLAUDE.md`, *Rulings*) |
| Goblin count and Warboss present | ally: Goblins and a type-350 Warboss of the side on the combat square | `UnitCalc.CAS!NOTOURHERO!` block |
| Engineer present (replaces `mechanicalExpert`'s outcome) | ally | `UnitCalc.CAS!NOTGOBLINCOUNT!` block; the type list there |
| Frozen, Trapped, Buried | state: base `EncFrozen` (Flying off, compiled), base `EncTrapped` (`UnitCalc.CAS!NOEPIPHANY!` block), combat `EncBuried` (−10 To Defend, `UnitCalc.CAS!NOTFRENZY!` block) | drawn by Freezing Rain, trap tiles, Cracks Call (`SpellCracksCall.CAS`), whose damage is Damage Taken: D8. Trapped is not offered (user, 2026-11-28): Web states its loss of Flying |
| Clairvoyance | wizardGlobal 26 → `U.forester` | F366: `$005A18AA` (`Units.RecalculateUnits.pas`:1852–1855); only favored terrain reads it (D2) |
| Air Support Doctrine drone | existing Combat Summoned on roster type 364, summon [380] | F364: `COSpell.CAS!NOTEARTHELEMENTAL!` … `!NOBEAMCANNON!` blocks; clears Fantastic and grants by research, retorts and the fortress city (`HQ`), which no input states |
| Earth Elemental combat summon | globals: the combat tile's mineral (none, Adamantium, Mithril, Orihalcon, Iron, Coal, Nightshade, Crysx, Quork); per card: the square kind it was summoned on (F920, user 2026-11-21) | `COSpell.CAS!NOTBUDDING!` block |
| Tattoo Magic researched | research 347 | layer of overland casts. Not offered (user, 2026-11-28; D3) |
| Aether Surge | per card: own side holds it, `CGAetherSurge` slot 1 (F920, user 2026-11-21) | `UnitCalc.CAS~"all friendly units gain +10 Max MP :"`: +10 maximum MP to every in-combat unit of the side, which Supreme Light's mana test then reads (`$005A714B`) |
| Khan the Conqueror, Unstoppable Stampede, Nodeborne Souls and Cosmic Chessboard (and their outcomes) | not offered: no card's side is the neutral player, and other controls state their effects at the click (user, 2026-11-26) | `UnitCalcPre.CAS!NOKHAN!` block, `UnitCalc.CAS!NOTUNSTOPPABLE!` block, `EnterCombat.CAS!NOTSIEGE!` onward and `EnterCombat.CAS!ENDOFUNIT!` onward |

## 3. Decisions for the user

The user's answers (2026-11-20): D1 (a); D2 modelled, not dropped; D3 (2026-11-21) two checkboxes,
Tactical Drill [221] and Discipline [271], which the engine admits together; D4 no
migration; D5 (a), as a card control (`obsolescenceRearmament`, research 384, whose mark runs the pass as a
stage, `native/caster/prepare.c`); D6 resolved; D7 a Ruling that the request is
the casting unit's cast, Plague not offered; D8 offered as statements; D9 refused; D10 not
offered.

**D1. Creation city.** 31 controls state `CreateUnit.CAS` outcomes, not engine state.
(a) Replace them with creation-city inputs per card (buildings, city enchantments, ore counts,
famine, the Pillar of Faith and Chaos Rift draws) and the owner's research and retorts, and run
`CreateUnit.CAS` under the city-build Ruling. Faithful; the same inputs serve the Air
Support drone's fortress city; costs a new card section and retires 31 saved keys. (b) Keep the
outcome controls: no port of the grants' conditions, against CLAUDE.md's *Architecture*.
The city has the unit's required buildings and the marked ones, with every building each
requires, transitively (`buildings.ini` `Requirement1`/`Requirement2`; user, 2026-11-27); the
preparation's `refreshreplacedbuildings` then marks the buildings they replace
(`Caster binary/F938.evidence.md`). Every Warlord building's `Replaces` is one of its
prerequisites, so the refresh makes no building present that the closure lacks.
The fifteen racial buildings are one control, Racial building (user, 2026-11-28): `races.ini`
allows each to exactly one playable race and none to the High Elf, Klackon and Nomad, so the
creation city's race decides the building (`WARLORD_RACIAL_BUILDINGS`, `Calculator/enchantments.js`).
Any marked creation-city control but Creation city race states the unit built in a city, as
Built in a city does (user, 2026-11-28).

**D2. The unit's combat tile.** The Rulings take an engine terrain test as selecting none. Under
that, favored terrain, Mountaineer, Forester, Clairvoyance, Inner Power's Mountaineer, Baray's
Water Walking and Mariner change nothing: drop `mountaineer`, `forester`, `favoredTerrain`. Or
add a per-card combat-tile kind (forest, rock, ice/swamp, sea, other), which keeps them and also
decides Mariner, Water Elemental (types 158, 285) and Submarine (361). `CLAUDE.md`'s terrain Ruling owns the map rewrite.
The user chose to model it. What the scripts read: `CT=GETTERRAIN(CBX,CBY,0)`, the kind of the
unit's own square on the tactical map (`UnitCalc.CAS!NOTUNDEAD!+18 "CT=GETTERRAIN(CBX,CBY,0);"`, `UnitCalcPre.CAS!NOOUTLANDER!+15 "CT=GETTERRAIN(CBX,CBY,0);"`), so it differs
per unit (`GETTERRAIN`'s plane 0 reads `CD.Terrain[x, y]`, `Caster binary/F459.7.evidence.md`
G2); `LT`, the overland combat tile (`UnitCalc.CAS~"LT=GETTERRAIN(combatX(),combatY()"`: corruption, the Chaos-node and
Highfort rewrites from `UnitCalc.CAS!NOTGREENVOLCANO!+10 "IF (LT=LTChaosNode) THEN {"`); `OLT`, the unit's overland tile (`UnitCalc.CAS~"OLT=GETTERRAIN(OX,OY,P);"`, read at
`UnitCalc.CAS!NOTOVERLANDSUBMARINE!+17 "IF (OLT>LTRiverMouth) THEN {"`), which the combat-tile Ruling makes `LT`; and the sea-map squares (1,11) and (1,12)
(`UnitCalcPre.CAS!NOTSANCTIFY!+8 "%AND (GETTERRAIN(1,11,0)=CTSea)"`, `UnitCalcPre.CAS!NOTMARINER!+5 "IF (GETTERRAIN(1,11,0)=CTSea)"`,
`UnitCalc.CAS!NOBEATOFSWIFTNESS!+8 "IF (GETTERRAIN(1,11,0)=CTSea) THEN {"`). `UnitCalc.CAS` rewrites squares (`SETTERRAIN`) from
`UnitCalc.CAS!SKIPFIRSTTURN!` on, some under `RND`.

**D3. Discipline (C13.b).** The compiled level-4 tiers read flag 56: overland layer → movement,
combat layer → Negate First Strike (`Units.RecalculateUnits.pas`:1555–1566). Warlord's combat
Discipline [271] stores flag 87, and `UnitCalcPre.CAS!NOFIERYFURY!` block copies a calculated 87
to the *overland* 56. If nothing sets combat-layer 56, the Negate First Strike tier is unreachable
and the overland/combat select moves no number: (a) a checkbox, cast as Tactical Drill [221]; (b)
keep CoM2's select. Lead only: `SETOLENCHANTMENTFLAG` is not reconstructed (F926); the pre-port
tooltip claimed Negate First Strike in combat.

**Archmage, Archmage's Tutition and Tattoo Magic are not offered** (user, 2026-11-28: "I
understand but in the interest of simplifying the warlord controls I will decide that these cases
are so niche that we don't need those controls"). The wizard holds neither the retort nor either
research, so the port's reads of them always take the arm without them. The clicks they change:
- Archmage with Archmage's Tutition, on a Catapult built in a Dark Elf fortress. The race block
  leaves the Catapult with magic ranged type 30, ranged strength 0 and no ammunition
  (`CreateUnit.CAS~"IF (GetStat(U,STypeID,1)=37) THEN {"`), and Tutition's +2 ammunition
  (`CreateUnit.CAS!NOTARCHMAGE!-3 "SETSTAT(U,SMaxAmmo,1,GETSTAT(U,SMaxAmmo,1)+2);"`) lets it shoot
  once a magical ranged bonus gives it strength (Transmute Equipment's Orihalcon, $005A0E4B;
  `BaseUnits[au].ammo > 0`, $005B342C). The port gives 0.533 against High Men Spearmen at
  distance 2, and 0 without either control or the fortress.
- Tattoo Magic, with Apotheosis. Tattoo Magic stores Holy Weapon, Holy Armor (`EncDummyArmor`),
  Heroism and Tactical Drill (`EncDiscipline`) on the base layer (`OLSpell.CAS!NOPERMENCHANT!`),
  and Apotheosis's `RemoveNormalUniteffects` ($005C4353..$005C4537) clears them only from the
  overland layer, so they survive it. Without Tattoo Magic they are cleared, and the
  recast after the conversion is refused on the now-Fantastic unit.

Creation city is the fortress is retired with them (user, 2026-11-28): on a click's path only the
Archmage block reads the creation city's `ISFORTRESS`, so the creation city is no wizard's
fortress.

The card's Weapon and Armor state the creation city's weapon grants (user, 2026-11-28; CLAUDE.md,
the city-build Ruling): the Magic Perimeter, Sorcerer's Stone and Alchemist's Guild controls and the
Alchemist retort are retired, and the translation (`casterCreationCity`,
`casterCreationCompletion`, `Calculator/caster_translate.js`) completes the city, Built in a city
and ores in range among it, with the fewest additions under which the port's `CreateUnit_CAS`
(`native_create_unit`) grants the stated weapons and Orihalcon and leaves the unit's persistent
record otherwise as the stated city's (or no city's) creation leaves it; a Weapon or Armor none
grants has no effect. The retired inputs are read on a click's path
only by `CreateUnit.CAS`'s weapon blocks, so completions with the same grant leave the same unit.

**D4. Breakthrough (F334).** Warlord saved states hold `melee`/`meleeDef`/`none`; the checkbox
retires them. CoM2 decided "no saved-state migrations". Same for Warlord, or a migration.

**D5. Obsolescence Rearmament (F345).** `OverlandEndTurn.CAS`'s pass behind
`STObsolescenceRearmament` 384 grants Armorclad, Heat Power Engine, Magitek Science, Temporal
Engineering and Xenoveterinary's Armorclad, and Frenzy under Pneuma Reactor. (a) An input stating
the research, running the pass's grants on the card: moves base `EncArmorClad`/`EncPowerEngine`
for units not city-built with them. (b) A Ruling that the fresh-unit convention excludes the
end-of-turn pass: moves nothing; a card states those flags only through D1.
The pass (`OverlandEndTurn.CAS!SKIPCHAOSEMBRACE!+8 "IF (SPELLSTATE(W,STObsolescenceRearmamen"` to
`OverlandEndTurn.CAS!SKIPOBSOLESCENCEUPGRADE!`, the turn owner's units) reaches states creation cannot:
Armorclad (+6 defense) on a Fantastic unit under Xenoveterinary (`OverlandEndTurn.CAS!NOPNEUMA!+2 "IF (SPELLSTATE(W,STMagitekXenoveterinary"`; `CreateUnit.CAS`'s grant
is mechanical units only, `CreateUnit.CAS!HASEVILPRESENCE!+65 "IF (GetStat(U,SCustomAttribute,1)<>1) TH"`); Frenzy on any Undead unit under Pneuma Reactor (`OverlandEndTurn.CAS!SKIPCHAOSEMBRACE!+10 "IF (SPELLSTATE(W,STMagitekPneumaReactor)"`; creation
grants it only with Necropolis, `CreateUnit.CAS!NOMECHUPGRADE!+35 "IF (SPELLSTATE(W,STMagitekPneumaReactor)"`); Resist Magic on any Armorclad unit
(`OverlandEndTurn.CAS!NOMECHANICALUPGRADE!+2 "IF (GETENCHANTMENTFLAG(U,EncArmorClad,1)"`); and, for units built before the research or not in a city, Power Engine, Armorclad,
Discipline under Military Drilling, Rocketry's blackpowder upgrade (`OverlandEndTurn.CAS!NOMAGITEKSCI!+11 ": Rocketry give blackpowder upgrade :"`), the Anti-Gravity and
Beam Weapon upgrades (`OverlandEndTurn.CAS!NOOUTLANDERUPGRADE!+2 "IF (SPELLSTATE(W,STMagitekAntiGravityDri"` to `OverlandEndTurn.CAS!NOBEAMCANNON!`).

**D6. Freezing Rain before the click.** Resolved (F920, user 2026-11-21): keep `coldImmunity`; the
Frozen control is refused on a unit no freeze reaches; Freezing Rain and Ice Age are not offered.

**D7. Disabled spells as requests.** Flame Blade [281], Discipline [271], Zeal [240], Berserk
[280] and Plague [282] are `Disabled=True`; units cast them as spell abilities. Whether the
human's cast path (`SpellInvalidConditions`) refuses a disabled spell is not established. If it
does: a Ruling that the request is the unit ability's cast, or drop them.
`spells.ini`:711–712: such spells "cannot be cast by human or AI players". `SpellInvalidConditions`
($006590A4..$006598CE, `native/caster/spelltargeting.c`:147) has no `Disabled` test. The casters,
`UNITS.INI` `SpellAbility`: Centurion [6] Discipline; Combat Engineers [78] Flame Blade;
Medicinemans [150] and War Chief [283] Berserk; Inquisitors [231] and Grand Inquisitor [276] Zeal.
No unit casts Plague; it comes from the Plague Lord item power (`itempow.ini`:2249), hero
equipment.

**D8. Off-click states.** Frozen, Trapped and Buried come from draws and damage before the
click. Offer each as a statement (as the random-outcome Ruling does), or not at all. Direct-damage
spells are not offered either way (F466.b.3 is then not needed).

**D9. Conjuring Pact on a Fantastic unit** sets Creature Binding, a side change. Refuse the
request on a Fantastic unit, or treat it as no effect.

**D10. Power and Conjunction-style spells.** Power of Nature/Sorcery/Chaos/Life/Death [364–368]
set eight to eleven combat flags on one unit (`COSpell.CAS!NOTNIGHTOFDEATH!` block); Force of
Nature … Night of Death [359–363] set combat globals. Not offered, stated by the individual
controls (recommended), or offered as requests. The combat-layer flags differ from overland casts
only as D3 says.

Resolved: `wallOfFireBoost` drops; `cloudOfShadow` is added (reader
confirmed).

## 4. Custom card

As CoM2 (`Caster binary/CoM2 custom-card keys.md`; "A custom card states every `UNITS.INI` key a
click reads and nothing else"), with Warlord's changes:

- Keys Warlord's scripts read that CoM2's click does not: `Custom1` (Mariner), `Custom2` (Lord of
  Storm), `Custom13` (value 14 only), `Custom17` (Rage), `Custom19` (one select), `Forester` and
  `Mountainwalk` (D2), `ColdImmunity` (D6).
- `Createpower` is not offered (user, 2026-11-28): above 10 it calls off the sneak attack
  (`EnterCombat.CAS!NOTSTRATEGICCOMBAT!` block), whose only effect on a click is the defender's
  lost Flying in the first turn (`UnitCalc.CAS!DROPSHIP!` up to
  `UnitCalc.CAS!NOTSNEAKATTACK!`), which Web states.
- Read only off the click's outcome, so not offered: `Custom16` (spell recharge), `SpellAbility`
  and `Spellcharges` (charges; Undead's 125→256 rewrite; Red Button and Tactical Retreat charges),
  `Healer`, `Stealth`, `Regeneration` (Tree of Life and Unstoppable Stampede set it; its healing is
  before the click), `PlaneShifting`, `CounterImmunity`, `Egoism`.
- `RangedType`: Warlord's scripts tell ids apart: 10–19 (`UnitCalcPre.CAS!NOTHERO!` block,
  Fiery Fury), below 30 (Wall of Fire, Rust, Colossal Strength), 40 (`UnitCalc.CAS!NOTOUTLANDERSOLDIER!`
  block, Beam Weapons). The select needs 10, 20, a magic id and 30. Id 40 is not offered (user,
  2026-11-28): only the Beam Weapons upgrade stores it, with its +50% ranged and Doom
  (`OverlandEndTurn.CAS!NOBEAMCANNON!` block), which the Obsolescence Rearmament control states.
- `Race`: Warlord's races 22–25; Goblin (25) is read by Goblin Pox and the Warboss count.
- `DeathTouch` and `Amplifier`, `DarkForce` are in Warlord's `UNITS.INI` (census §4) and already
  CoM2 controls.
- Type-id tests (174, 189, 212, 260, 261, 270, 285, 294, 323, 331, 350, 356, 358, 360, 361, 158 and
  the engineer list) match no custom card (CLAUDE.md, *Rulings*).

## 5. Not offered in Warlord

Carried from CoM2 and re-checked: Ruler of Heaven, Darkest Hour, Evil Omens, Roots of Genesis,
Sorcery Conjunction (no path read); Call the Wild, Consecration, Alchemy, Altar of Battle (creation
only: D1, or the Weapon and experience controls); Entangle (movement; Temporal Twist's read of it
is movement); Confusion, Possession, Creature Binding (side change); Stasis (stops the unit; its
first-turn arm is in `CLAUDE.md`'s *Rulings*); Counter Magic, Mana Leak, Call Lightning, Gate of Hades (taken as
landed or off the click); Fate Mastery (read only by Hierophany's roll, taken as failed); Egoism.

Warlord's own: Mariner Mastery (movement only); Tactical Retreat [300], Tactical Recall [328],
Strategic Recall [349] (the unit leaves); Whispering Echo [346] (Persuasive Whisperer: side
changes and Confusion); Time Stop (stops the unit); Tabula Rasa [358] (clears globals before the
click, stated by them); Death Reckoning (strategic, and pre-click damage); Domain of Enchanter
(copies curses to the base layer); Tree of Life, Nursing and Surgery, Regeneration (healing before
the click); Floating Island (movement); every direct-damage spell (Damage Taken);
Strategic Combat (tactical Ruling); Power and super-global spells (D10).

## 6. Against `TASKS.md` and the census

- `UnitCalcPre.CAS!NOTWATERELEMENTALAUTO!` (Tactician's First Strike and +1/+1, Moats and Hillfort
  defense) is reached only from `UnitCalcPre.CAS!NOTTACTICALCOMBAT!`: the tactical path ends in
  `GOTO "ENDOFCOMBAT"` before it. The census marks only 1793–1818 strategic.
- F466.a.2: Air Support Doctrine [380] and Earth Elemental [30] have `CastingLocation=255`
  (combat only), so `OLSpell.CAS`'s copies are unreachable by a cast, and Floating Island's block
  writes movement only. No overland summon changes a click.
- CoM2's conversions include Blood Lust [179] (CLAUDE.md, *Rulings*); Warlord's Blood Lust is
  cast as [237] and makes no unit Undead, so F466.c has no Blood Lust conversion.
- F466.b.3 (direct-damage spells) is not needed: D8 offers none.
