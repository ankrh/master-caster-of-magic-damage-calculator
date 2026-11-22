# Warlord script census

Which Warlord 1.5.12.9 `.CAS` scripts a click's path can run, the compiled site that runs each,
the label extents of those scripts, the interpreter arms they use, and the INI values Warlord
changes from CoM2 1.05.11. Reference tier: evidence for sizing the Warlord port, not binding.

A script is cited by label anchor (`Reference docs/CAS citation grammar.md`). The line extents in
the tables are the sizes of the 1.5.12.9 files, for sizing, not citations. "Logic lines" counts
lines that are not blank, comment, label or a lone brace. "The Rulings" are CLAUDE.md's.

Scope marks: **H** hero-only (behind an `ISHERO(U)` gate); **I** hero equipment (`GETITEMPOWER`
of a power only items carry); **HD** needs an own-side hero alive in the combat stack
(`HEROINCOMBAT>0`); **S** strategic (auto) combat only, unreachable under the tactical-combat
Ruling; **Off** reachable only off the click's path, reason given.

## 1. Scripts and their runners

`[Scripts]` is `MODDING.INI` from `[Scripts]` (line 1049) to `[System]`. A script runs through
`RunScript(name, True)` (`$00582C14`, `F855.reconstruction.md` §2.14), which matches the name
`GameInitialize` loaded under that key, case-sensitively (§2.15). Two keys the binary reads are
not in either `MODDING.INI`, so their defaults apply: `CracksCallEffectScript` (default
`SpellCracksCall`) and `MysticSurgeScript` (default `SpellMysticSurge`) (§2.7). The binary reads
the settler script from key `SettlerScript`, default `Settler` (`F854.1.evidence.md`:303); the
`NewSettler=Settler` line is not read and names the same script.

Warlord's file set is CoM2's overlaid by `Reference docs/Script source/Warlord 1.5.12.9/` and
`Unit rosters/Warlord mod unit data/UNITS.INI` (`tools/caster_machine.py`:13–17, :61–65). Warlord
ships no `DISPEL.CAS`, `DISJUNCT.CAS`, `FortLig.CAS`, `ELEVATION.INI` or `tax.ini`; those come
from the CoM2 base.

| Key → script | Runner | On the click's path |
|---|---|---|
| `UnitRecalculateEarly` → `UnitCalcPre.CAS` | `RecalculateUnits`, `$0059A019` `SetScriptNumVar('U')`, `$0059A027` `RunScript` (`Units.RecalculateUnits.pas`:782–791) | **Yes**: every `RecalculateUnits` pass, per unit: preparation, requests, combat entry, half-turns, the closing pass |
| `UnitRecalculate` → `UnitCalc.CAS` | `RecalculateUnits`, `$005A65C9`, `$005A65D7` (`Units.RecalculateUnits.pas`:2433–2446) | **Yes**, as above |
| `CreateUnit` → `CreateUnit.CAS` | `Newunitfromcity` `$00597158`, its only runner (`F854.1.evidence.md`:127, :324–329) | **Yes**: a card built in a stated city |
| `SettlerScript` (default) → `settler.CAS` | `TurnToSettler` `$005A8B67`, from `Newunitfromcity`'s `t = 44` branch via `CreateSettler` (`F854.1.evidence.md`:108–117, :196) | **Yes**: a Settlers card built in a stated city; both scripts run, Settler first (`F854.1.evidence.md`:342–344). The port halts on this branch (`native/caster/units.c`:110) |
| `EnterCombat` → `EnterCombat.CAS` | `CombatInitialize` `$00594FCF..$00594FD8`, no gate (`F855.reconstruction.md` §2.18; `F899.evidence.md`) | **Yes**: combat entry, once |
| `CombatEndTurn` → `CombatEndTurn.CAS` | `CombatEndTurn` `$005BBAB1` `SetScriptNumVar('ACTIVEPLAYER')`, `$005BBABF` `RunScript`, before the half-turn reset (`F857.1.evidence.md`:177–181) | **Yes**: each `CombatEndTurn` before the click (the half-turn Ruling, CoM2 and Warlord) |
| `OverlandSpellEffect` → `OLSpell.CAS` | `SpellEffect`'s common tail `$005C855E`, `$005C856C`, no gate (`F855.reconstruction.md` §2.18; `F346.evidence.md`:126–145) | **Yes**: each overland request |
| `CombatSpellEffect` → `COSpell.CAS` | `CallCombatSpellEffectScript` `$005C9948..$005C9A29`, `RunScript` at `$005C9A21` (`F250.2.combat.reconstruction.md`, `CallCombatSpellEffectScript`; `F855.reconstruction.md` §2.18); called from `CombatSpellEffect`'s common tail `$005CBBCD` and from `CombatSummonUnit` `$005CC3C9` before its last `RecalculateUnits` (`Spells.CombatSummonUnit.pas`:152) | **Yes**: each combat request, and each combat summon (a Combat Summoned card). Whether every `CombatSpellEffect` arm reaches the common tail is not established here |
| `MysticSurgeScript` (default) → `SpellMysticSurge.CAS` | `CombatSpellEffect` `$005C9FF3`, `$005C9FF8..$005CA001`, under the Mystic Surge gate `$005C9F90`/`$005C9FDF` (`F855.reconstruction.md` §2.18) | **Yes**: a Mystic Surge request; its draws are the Mystic Surge deviation |
| `CracksCallEffectScript` (default) → `SpellCracksCall.CAS` | `CombatSpellEffect`'s Cracks Call body, `$005CB75D`, `$005CB76B` (`F856.3.evidence.md`:12, :201) | Only through a Cracks Call request on a unit; whether one is offered is F919's |
| `EffectiveCastingCost` → `CCost.CAS` | `EffectiveCastingCost` `$005C2B60..$005C2D40` (its `RunScript` address not located), from `InitializeCombatSpellcasting` `$005CC4F7` (`F856.5.evidence.md`:78) and `CanAffordCombatSpell` (`F853.2.evidence.md`:128) | Runs on a combat cast, but writes no record: its statements are assignments, `IF` and `FOR` only; its result feeds the mana and skill debit and the cost test, which the Rulings take as passing |
| `FortLig` → `FortLig.CAS` (CoM2 base) | `CETProcess` phase 4, `$005BD659..$005BD662` (`F459.10.evidence.md`:306) | Off: it computes the fortress lightning's strength only; the lightning does not fire before the click (`native/caster/combat_start.c`:606–617) |
| `EndOfCombat` → `EndofCombat.CAS` | `Combatend` `$005B4F52` (`F867.2.evidence.md`:210–219) | Off: end of combat. Its unit writes are `ANoHealing`, `EncFrozen`, `EncInCombat`, `EncTrapped`, `SEnabler`, `SRechargeCounter`, `SSpellAbility`, `SSpellCharges` (`EndofCombat.CAS!NOTROT!-3 "SETSTAT(U,ANoHealing,1,0);"`, `EndofCombat.CAS!NOTFROZEN!-4..-2 "SETENCHANTMENTFLAG(U,EncFrozen,1,0);" "SETCOMBATENCHANTMENTFLAG(U,EncFrozen,1,0);"`); no `EncUndead` or `EncAnimated` write, so the earlier-combat conversions (F466.c) get nothing from it |
| `System` → `MASTER.CAS` | `RunMaster` `$00582D60` at startup (`F854.3d.evidence.md` T4); its caller not located | Startup: defines the constants and master variables every script reads (§4) |
| `EnterGame` → `EnterGame.CAS` | not located | Off: new game or load. Writes master variables the path reads (below) |
| `OverlandEndTurn` → `OverlandEndTurn.CAS` | not located | Off: end of turn, not simulated (F919's Obsolescence Rearmament item) |
| `DisplayUnitAbilitiy` → `DisAbil.CAS`; `CombatInfo` → `DisInfo.CAS` | not located | Off: display. Neither holds a `SET…`, `DEALCOMBATDAMAGE` or `COMBATHEAL` statement |
| `DispelResistance` → `DResist.CAS`; `DispelPower` → `DPower.CAS`; `DispelRoll` → `DISPEL.CAS` (base); `DisjunctionRoll` → `DISJUNCT.CAS` (base) | not located | Off: dispel and disjunction rolls; a roll that would cancel a marked cast is taken as failed. No `SET…` statement in Warlord's two |
| `TreasureRareSpell` → `TreaSpell.CAS`; `ProductionCostReduction` → `ProdCost.CAS`; `EconomySkill`, `EconomyUnrest`, `EconomyGold`, `EconomyProd`, `EconomyPower`, `EconomyResearch`, `EconomyFood`, `EconomyMaxPop`, `EconomyGrowth` → `Eco*.CAS` | not located | Off: treasure, production and city economy (overland play) |
| `AIStartingSpell`, `AIResearch`, `AIHomeRace`, `AIPersonalityObjective`, `AICustomWizard`, `AIProducion`, `AIBuildPrio`, `AIPreHousing` → `AI*.CAS` | not located | Off: the computer's overland choices |

`UnitRecalculateEnabled` is 1 in Warlord and 0 in CoM2 (`MODDING.INI` diff), and both hooks test
it (`Units.RecalculateUnits.pas`:788, :2443), so CoM2 never runs either stat script.

### Master variables the path reads but other scripts write

A master variable is one `MASTER.CAS` defines; `MASTERVARSET` overwrites it for every later script
(`F854.3d.evidence.md`:650). The translation states these, or runs their writer.

| Variable | Read on the path (block) | Written by |
|---|---|---|
| `OVERLANDACTIVEPLAYER` | `UnitCalcPre.CAS` head, `!NOSPIRITLINK!`, `!NOTRANSMUTEEQUIP!`, `!NOREBUILD!`, `!NOTSPECIALIST!`, `!NOTCOMBAT!`, `!NOTPLANECARRY!` (`HALT` unless the owner's turn); `UnitCalc.CAS!NOTOVERLANDSUBMARINE!` | `EnterGame.CAS`, `OverlandEndTurn.CAS` |
| `ETERNALNIGHTCOUNT`, `ICEAGECOUNT`, `TIMESTOPCOUNT` | `UnitCalcPre.CAS!NOTUPHILL!`, `!NOBLOODANDIRON!`; `UnitCalc.CAS!NOANGELICGUARDIAN!`, first-turn terrain blocks, `!NOTHEAVY!`, `!NOTSAIL!` | `OLSpell.CAS!GLOBALCOUNT!`, `OLSpell.CAS!NOTRAISEVOLCANO!` (Time Stop), `EnterGame.CAS`, `OverlandEndTurn.CAS` |
| `TACTICALCOMBAT`, `COMBATTURN`, `COMBATACTIVESIDE`, `SNEAKATTACK`, the terrain flags (`ROCKYHILLCOMBAT` … `WINTERFOREST`, `HILLFORTCOMBAT`, `MOATCOMBAT`, `BARAYCOMBAT`) | `UnitCalcPre.CAS!NOJUSTCAUSE!` (HD), `!NOTCITY!`; `UnitCalc.CAS!NOHERO!`, `!NOTCITY!`, `!NOTSACREDANCIENT!`, `!DROPSHIP!`, terrain blocks, `!IMMUNETOROT!` | `EnterCombat.CAS` (combat entry), `CombatEndTurn.CAS` head (`COMBATTURN`+1, `COMBATACTIVESIDE`), `UnitCalc.CAS` (terrain flags reset), `EndofCombat.CAS`, `EnterGame.CAS` |

## 2. Label extents

### `UnitCalcPre.CAS` (1915 lines; 1128 logic lines, 595 outside H, HD and S)

Writes are to the calculated record unless "base" or "OL" (the overland layer) is stated.

| Label | Lines | Gate → writes | Scope |
|---|---|---|---|
| (head) | 1–40 | Dummy Armor base flag → OL Holy Armor; Spirit Link → `AFantastic` 0, OL Spirit Link set or cleared by `INCOMBAT`/`OVERLANDACTIVEPLAYER` | |
| `!NOSPIRITLINK!` | 41–53 | Transmute Equipment base flag → OL flag by the same test | |
| `!NOTRANSMUTEEQUIP!` | 54–65 | Rebuild, likewise | |
| `!NOREBUILD!` | 66–77 | Vampirism, likewise | |
| `!NOVAMPIRISM!` | 78–117 | `ISHERO(U)=0` → `!NOTHERO!`; Marionette (hero 48) with Channeler: stats from base skill | H |
| `!NOTNATUREMARIONETTESPELL!`, `!NOTSORCERYMARIONETTESPELL!`, `!NOTCHAOSMARIONETTESPELL!`, `!NOTLIFEMARIONETTESPELL!`, `!NOTDEATHMARIONETTESPELL!` | 118–135, 136–153, 154–171, 172–189, 190–191 | Marionette spell ability by primary realm | H |
| `!ENDOFMARIONETTESPELLSELECT!` | 192–357 | Marionette abilities by `BOOKS`; `SETHEAB` | H |
| `!NOTMARIONETTEASCENSION!`, `!STRAYEDMARIONETTE!`, `!NOLONGERSTRAYEDMARIONETTE!` | 358–363, 364–391, 392–395 | Marionette charges, stray state | H |
| `!NOTMARIONETTE!` | 396–435 | Righteous Ward → base Bless, Dummy Armor, Divine Protection, True Sight, Invulnerability, Magic Immunity, race | H |
| `!NOTRIGHTEOUSWARD!` | 436–476 | Arcane Ward → base Resist Magic … Iron Skin, Magic Immunity | H |
| `!NOTARCANEWARD!` | 477–522 | Chaos Boon → base Fiery Fury, Immolation, Berserk, Chaos Channels, resistance | H |
| `!NOTCHAOSBOON!` | 523–568 | Death Ascension → race, Bloodsucker, immunities, base Wraith Form etc. | H |
| `!NOTDEATHLORD!`, `!NOMYSTICPOWER!`, `!NOVAMPIRICWEAPON!`, `!NOSACRED!` | 569–618, 619–641, 642–656, 657–679 | item powers 37–84 | H, I |
| `!NOHEROAUGMENT!`, `!NOHEROREBUILD!` | 680–691, 692–705 | hero Rebuild; Benefactor | H |
| `!NOTBENEFACTOR!` | 706–718 | Doom Mastery → base Chaos Channels set | H; Doom Mastery absent |
| `!NODOOMASTERY!`, `!HERONOJUSTCAUSE!`, `!NOTPLANEWALKERHERO!` | 719–734, 735–753, 754–770 | Just Cause, Planewalker (284), Tactician | H |
| `!NOTTACTICIANHERO!`, `!NOCHAOSCONDUIT!`, `!NOTWITHSTORM!` | 771–784, 785–810, 811–823 | item 84–86 → `SETCOMBATGLOBAL` storms, base combat Eye of Storm | H, I |
| `!NOEYEOFSTORM!`, `!HERONOTINCOMBAT!` | 824–825, 826–828 | join | H |
| `!NOTHERO!` | 829–846 | Fiery Fury: Fantastic → First Strike, race Chaos; else Flame Blade, ranged +2 for types 10–19 | |
| `!NOFIERYFURY!` | 847–870 | Insulation (with `GETITEMPOWER(U,37)=0`) → immunities; Discipline → OL `EncDisciplineOld`; Khan the Conqueror (scoring option, neutral) → level +1 | |
| `!NOKHAN!` | 871–883 | Divine Protection (or item 52) → Death Immunity, Lucky | |
| `!NODIVINEPROTECT!` | 884–893 | Land Link (or item 55) → resistance | |
| `!NOTNATURELINK!` | 894–911 | Zombie Mastery on Undead or type 174 → attack, ranged, resistance, moves | |
| `!NOZOMBIEMASTERY!` | 912–958 | Outlander (`WDMuggleWizard`): Anti-Gravity Drive, overland, counts transports on the tile | |
| `!NOTTRANSPORT!` | 959–965 | loop join; Stealth when a transport is found | |
| `!NOTEMPORALDRIVE!` | 966–975 | Outlander Nursing and Surgery → Healer (non-Fantastic) | |
| `!NOOUTLANDER!` | 976–1017 | `INCOMBAT(U)=0` → `!NOTCOMBAT!`; combat variables; loop over the combat tile: own heroes, Elemental Master, Irresistible Charge | |
| `!NOTOURHERO!`, `!NOTOURGUY!` | 1018–1021, 1022–1023 | loop: count Lucky Star units | |
| `!COMRADENOTSURVIVE!` | 1024–1048 | loop end; theoretical level (Heroism, Warlord, Crusade); Outlander Xenoveterinary → HP, To Hit | |
| `!NOXENOVET!` | 1049–1059 | Outlander Power Engine → moves, To Defend, Large Shield | |
| `!NOMAGITEKENGINE!` | 1060–1079 | Outlander Explosive (non-Fantastic) → Thrown, Wall Crusher, ranged, Fire Breath | |
| `!NOEXPLOSIVE!` | 1080–1087 | Ballistics Training → To Ranged, To Breath, To Thrown | |
| `!NOBALLISTICS!` | 1088–1101 | Xenopsychology → resistance; Radio → To Hit, To Defend | |
| `!NOTSAPIENS!`, `!NOARMORCLAD!` | 1102–1115, 1116–1117 | Armorclad → defense (non-Fantastic) | |
| `!NOTCOMBATOUTLANDER!` | 1118–1128 | Berserk → To Hit, defense penalty, combat moves | |
| `!NOBERSERK!` | 1129–1140 | Conjuring Pact base combat flag: Fantastic → base combat Creature Binding; else To Hit/To Defend penalty | |
| `!NOCONJURERINGPACT!` | 1141–1154 | Uphill Battle (scoring option, a human side) → To Hit, To Defend, resistance | |
| `!NOTUPHILL!` | 1155–1176 | Lucky Star → Lucky; Fiery Fury on a Death unit under Eternal Night | |
| `!NOFIERYETERNALNIGHT!` | 1177–1191 | the same under Darkness | |
| `!NOFIERYDARKNESS!` | 1192–1205 | opponent's Doom Mastery → combat warp curses | Doom Mastery absent |
| `!NOCHAOSEMBRACE!` | 1206–1253 | opponent's Domain of Enchanter → each combat curse copied to the base flag | |
| `!NODOMAINOFENCHANTER!` | 1254–1263 | Sanctify → race; custom attribute 2 → Fantastic | |
| `!NOTSANCTIFY!` | 1264–1289 | Mariner → Fire Immunity, combat moves, Invisibility, To Defend | |
| `!NOTMARINER!` | 1290–1306 | Submarine (361) on a sea combat map → immunities, Invisibility | |
| `!NOTCOMBATSUBMARINE!` | 1307–1322 | Soul Flay → attack, ranged, defense, resistance penalties | |
| `!NOSOULFLAY!` | 1323–1345 | Blood and Iron (non-Fantastic): home race bonus, else penalties | |
| `!NOBLOODANDIRON!` | 1346–1359 | Eternal Night held by others, own wizard not holding → ranged penalty | |
| `!NOETERNALNIGHT!` | 1360–1381 | opponent's Great Unbinding → To Hit, To Defend, resistance penalty | |
| `!NOTUNBINDING!` | 1382–1403 | `HEROINCOMBAT=0` → `!NOHEROCOMBAT!`; Elemental Master | HD |
| `!NOTELEMENTAL!`, `!NOJUSTCAUSE!`, `!NOIRRESISTIBLECHARGEHERO!`, `!NOTREGULARACTIVETURN!` | 1404–1423, 1424–1437, 1438–1439, 1440–1441 | Just Cause +1 with a hero present; Irresistible Charge (`COMBATACTIVESIDE`) | HD |
| `!NOTREGULARUNIT!`, `!NORAMPAGE!`, `!NOTCOMBATHERO!` | 1442–1470, 1471–1472, 1473–1474 | Rampage | H |
| `!NOHEROCOMBAT!` | 1475–1490 | Rage (base `SRage`) → attack, ranged per fallen figure | |
| `!NORAGE!` | 1491–1506 | Prayer and High Prayer stacked → attack, ranged, defense, resistance | |
| `!NOPRAYER!` | 1507–1514 | Rally → resistance | |
| `!NOUPLIFTSPEECH!` | 1515–1548 | True Light by race → stat changes, To Hit | |
| `!NOTRUELIGHT!` | 1549–1562 | Plague → penalties, To Hit | |
| `!NOPLAGUE!` | 1563–1584 | Goblin Pox → penalties; Goblins resist | |
| `!NOGOBLINPOX!` | 1585–1601 | Specialist retort (Gaia Mastery) → To Hit, To Defend, resistance | |
| `!NOTSPECIALIST!` | 1602–1619 | Guardian retort (Lord Protector) → likewise | |
| `!NOTGUARDIAN!` | 1620–1633 | Lucky Star count → stats | |
| `!NOLUCKYSTAR!` | 1634–1661 | city: defender: Dishearten Prophecy → resistance; Wall of Fire (non-Fantastic) → magic weapon, melee, ranged, thrown | |
| `!NOWALLOFFIRE!` | 1662–1673 | attacker's Gospel of Evangelism → To Hit, resistance by unrest | |
| `!NOTGOSPEL!`, `!NOLIBERATOR!`, `!NOTDEFENDER!` | 1674–1697, 1698–1699, 1700–1701 | attacker's Lord Liberator → defenders' penalties | |
| `!NOTCITY!` | 1702–1726 | `TACTICALCOMBAT=0` → `!NOTTACTICALCOMBAT!`; Gods Play Dices dice flags → resistance | |
| `!GODNOTPLAYDICE!` | 1727–1750 | Water Elemental (158, 285) on ice or sea → attack, ranged, thrown | |
| `!NOTWATERELEMENTALTACTIC!` | 1751–1759 | Inner Power → Mountaineer | |
| `!NOINNERPOWER!` | 1760–1776 | Eye of Storm base flag → Lord of Storm, Cold Immunity; Revenant → Death Touch, Regeneration | |
| `!NOTREVENANT!`, `!NOMARINERMASTERY!` | 1777–1788, 1789–1792 | Mariner Mastery on water walkers → combat moves; `GOTO "ENDOFCOMBAT"` | |
| `!NOTTACTICALCOMBAT!` | 1793–1818 | Water Elemental in auto combat | S |
| `!NOTWATERELEMENTALAUTO!` | 1819–1847 | Tactician (or Khan neutral) → First Strike, attack; city defender with Moats/Hillfort → defense, Missile Immunity or Large Shield | S |
| `!ENDOFCOMBAT!` | 1848–1858 | Eye of Heaven → True Sight; `HALT` | |
| `!NOTCOMBAT!` | 1859–1875 | overland: clear OL Strategic Recall; Plane Carry → Plane Shifting, base flag | |
| `!NOTPLANECARRY!` | 1876–1889 | `HALT` unless the owner's overland turn; Holy Mother (323) → base Wind Walking, moves | |
| `!NOTHOLYMOTHER!`, `!NOTSQUIRE!`, `!NOTGLIDER!` | 1890–1901, 1902–1911, 1912–1915 | Squire (212) → base caravan moves; Glider (360) → base Guardian Wind | |

### `UnitCalc.CAS` (1659 lines; 902 logic lines, 848 outside H and HD)

| Label | Lines | Gate → writes | Scope |
|---|---|---|---|
| (head) | 1–44 | Guardian Wind base flag → Missile Immunity; Chaos Channels breath → Fire Breath | |
| `!NOTCCBREATH!` | 45–59 | Invisibility (or item 65) → Stealth; Planewalking → Teleporting, Plane Shifting | |
| `!NOTPLANEWALK!` | 60–71 | Venom → Poison Immunity, poison strength | |
| `!NOVENOM!` | 72–90 | Focus Magic → spell charges, MP | |
| `!NOOLFOCUSMAGIC!`, `!NOTSANCTIFYCLERIC!` | 91–102, 103–104 | Sanctify → race Life, MP | |
| `!NOTSANCTIFY!`, `!NOTRIGHTEOUSWARD!`, `!NOTDEATHLORD!` | 105–120, 121–130, 131–156 | `ISHERO(U)=0` → `!NOTHEROMP!`; Righteous Ward, Death Ascension, Archmage and item MP | H (I in 131–156) |
| `!NOTHEROMP!` | 157–166 | base Undead → spell ability 125 becomes 256 (base) | |
| `!NOTUNDEAD!` | 167–230 | Lifted Ship base → Flying; `INCOMBAT(U)=0` → `!NOCOMBAT!`; combat-tile loop over own heroes' abilities | |
| `!NOTOURHERO!` | 231–248 | loop end; Goblin count over the stack | |
| `!NOTCOUNTGOBLIN!`, `!NOWARBOSS!` | 249–272, 273–274 | Goblin race → base `AFantastic` 0; Goblin Poxbearers (358) → `SETCOMBATGLOBAL` Goblin Pox; Warboss → To Hit, To Defend | |
| `!NOTGOBLINCOUNT!` | 275–299 | mechanical units (custom attribute 1): count engineers | |
| `!NOTCOUNTMECHANIC!` | 300–308 | engineers → To Hit, To Defend | |
| `!NOTENGINEERCOUNT!` | 309–316 | Weakness → breath strengths | |
| `!NOTWEAKNESS!` | 317–324 | Zeal (unless item 78) → First Strike, Negate First Strike | |
| `!NOTZEAL!` | 325–347 | True Sight → To Ranged; Flame Blade combat flag → Fire Breath; Exorcise | |
| `!NOANGELICGUARDIAN!` | 348–360 | Night Goblin (356) under Eternal Night → To Hit, To Defend | |
| `!NOTNIGHTGOBLIN!` | 361–371 | `HEROINCOMBAT=0` → `!NOHERO!`; Mechanical Master | HD |
| `!NOTMECHANICWITHHERO!`, `!NOTWITHGAIA!`, `!NOTWITHAETHER!`, `!NOTWITHCHAOS!`, `!NOTWITHLIFE!`, `!NOTWITHDEATH!`, `!NOTMAGICALRACE!` | 372–437 | Chosen of each realm → To Hit, To Defend | HD |
| `!NOHERO!` | 438–466 | city defender: Tree of Life → Regeneration; Hive Network → Merging; Baray → Water Walking | |
| `!NOTDEFENDER!` | 467–473 | Cloud of Shadow (attacker's side) → To Defend −10 | |
| `!NOTCITY!` | 474–495 | `TACTICALCOMBAT=0` → `!ENDOFTACTICALCOMBAT!`; Rust → attack, thrown, ranged penalty, Large Shield | |
| `!NOTRUST!` | 496–514 | Focus Magic in combat → Stoning and Death Touch strengths | |
| `!NOTFOCUSMAGIC!` | 515–525 | Frenzy → Blood Lust; combat Frenzy → base combat No Heal | |
| `!NOTFRENZY!` | 526–546 | Buried combat flag → To Defend; Aether Surge → MP, recharge | |
| `!NOAETHERSURGE!` | 547–569 | Hurricane (unless Lord of Storm) → Flying, To Breath/Thrown/Ranged, combat moves | |
| `!NOHURRICANE!` | 570–587 | opponent's Temporal Twist; Entangle → First Strike, Teleporting, combat moves | |
| `!NOTEMPORALTWIST!`, `!NOTANGLINGBIND!` | 588–614, 615–618 | Tangling Root (custom attribute 3), loop over units → Sailing, Water Walking | |
| `!NOTANGLINGROOT!` | 619–637 | Tactician or Khan neutral → `!TACTICIANEFFECT!`; else Forester in trees etc. → To Hit, defense (unbalanced `IF`, `UnitCalc.CAS!NOTANGLINGROOT!+7 "IF ( (RETORT(W,Tactician)>0) %OR"`) | |
| `!TACTICIANEFFECT!` | 638–662 | terrain → First Strike, Negate First Strike, To Hit, defense | |
| `!ENDOFTACTICIANEFFECT!` | 663–673 | Sacred Ancient (270) without Wind Mastery or Flight → Sailing, moves | |
| `!NOTSACREDANCIENT!` | 674–684 | `COMBATTURN>0` → `!NOTFIRSTTURN!`; Lifted Ship base → cleared, Flying | first turn |
| `!DROPSHIP!` | 685–698 | defender in Stasis, or sneak attack (`SNEAKATTACK`) on the defender | first turn |
| `!SKIPFIRSTTURN!` | 699–709 | combat moves 0, Flying off, Sailing on sea | first turn |
| `!NOTSNEAKATTACK!`, `!NOTWINTERHILL!`, `!NOTHILL!`, `!NOTWINTERRIVER!`, `!NOTRIVER!`, `!NOTWETGRASS!`, `!NOTJUNGLE!`, `!SEADEPLOYMENTZONE!`, `!NOTICYSEA!`, `!NOTICYMOUNTAIN!`, `!NOTGREENVOLCANO!`, `!VOLCANODEPLOYMENTZONE!`, `!NOTDEADLYVOLCANO!`, `!NOTWINTERFOREST!`, `!CORRUPTROCKDEPLOYMENTZONE!`, `!CORRUPTTODESERT!`, `!CORRUPTSANDDEPLOYMENTZONE!`, `!NOTCORRUPTTILE!` | 710–993 | the combat map rewritten by the `EnterCombat` terrain flags: `SETTERRAIN` over the 21×21 grid, some cells by `RND`; each flag reset by `MASTERVARSET` | first turn |
| `!NOTFIRSTTURN!` | 994–1035 | city: Hillfort → Missile Immunity for defenders inside; map | |
| `!HIGHFORT!` | 1036–1058 | Hillfort map | |
| `!NOHILLFORT!` | 1059–1118 | Moats → Missile Immunity or Large Shield; map | |
| `!FORTIFICATIONWITHHILLFORT!` | 1119–1178 | map (Ice Age) | |
| `!NOFORTIFICATION!`, `!NOBARAY!`, `!ENDOFTACTICALCOMBAT!` | 1179–1207, 1208–1209, 1210–1214 | Baray → Fire Immunity inside the city; map | |
| `!NOCOMBAT!` | 1215–1234 | Colossal Strength → attack, ranged, thrown | |
| `!NOCOLOSSALSTRENGTH!` | 1235–1251 | Vampirism → **base `EncUndead`**, Create Undead, Bloodsucker; breaths and thrown to 1 | |
| `!NOVAMPIRISM!` | 1252–1259 | Shadow Strike → thrown | |
| `!NOSHADOWSTRIKE!` | 1260–1267 | Destiny (or item 82) on a base Undead → No Healing | |
| `!NOTDESTINY!` | 1268–1281 | types 189, 260, 261, 331 with Flying → lose Flying, Thrown +1 | |
| `!NOTHEAVY!` | 1282–1294 | Ice Age: Nature units of its holder → Cold Immunity, moves | |
| `!NOTICEAGE!` | 1295–1318 | Spirit Link → `AFantastic` 0; `INCOMBAT` → `!COMBATOVERRIDE!`; overland: Astral Gate, Submarine | |
| `!NOTOVERLANDSUBMARINE!`, `!THEIRTURN!`, `!NOWWCOUNTING!` | 1319–1343, 1344–1365, 1366–1378 | overland Lifted Ship (base flag) by Wind Walking in the stack | |
| `!NOTSAIL!`, `!NOTIMESTOP!` | 1379–1385, 1386–1391 | Time Stop → end-of-turn heal; `HALT` | |
| `!COMBATOVERRIDE!` | 1392–1419 | Outlander: Doom, To Hit, To Defend, Life Steal | |
| `!NOTOUTLANDERSOLDIER!`, `!NOPOWERENGINE!` | 1420–1437, 1438–1439 | Power Engine with Beam Weapon → Destruction | |
| `!NOTCOMBATOUTLANDER!` | 1440–1451 | Unstoppable Stampede (scoring option, neutral) → Regeneration | |
| `!NOTUNSTOPPABLE!` | 1452–1467 | opponent's State of Rot → base Supreme Light regen cleared, Regeneration, No Healing | |
| `!IMMUNETOROT!` | 1468–1498 | `TACTICALCOMBAT=0` → `HALT`; opponent's Eye of Heaven → gazes off; Blaze of Glory → attack, defense, thrown, ranged, ammo, Wall Crusher, Armor Piercing | |
| `!NOBLAZEOFGLORY!` | 1499–1514 | Beat of Swiftness → defense penalty, moves | |
| `!NOBEATOFSWIFTNESS!` | 1515–1544 | Submarine on a sea map → Flying, Sailing, thrown, ranged, ammo | |
| `!NOTCOMBATSUBMARINE!` | 1545–1573 | Hierophany combat flag → defense penalty, immunities stripped | |
| `!NOEPIPHANY!` | 1574–1589 | Trapped base flag → moves 0, Flying off, Sailing | |
| `!NOTRAP!` | 1590–1601 | Red Button (294) → base charges by damage | |
| `!NOREDBOTTON!`, `!NOTOURSIDE!` | 1602–1618, 1619–1644 | Tactical Retreat ability → base charges (a `W<>0` test); retreat flag → `EncUndead` and `DEALCOMBATDAMAGE (U,1000,0,0)` | |
| `!NOTACTICRETREAT!`, `!THEEND!` | 1645–1654, 1655–1659 | retreat flag → `EncUndead`, `DEALCOMBATDAMAGE`; `HALT` | |

### `CreateUnit.CAS` (749 lines; 489 logic lines)

| Label | Lines | Content |
|---|---|---|
| (head) | 1–25 | `W`, `RACE`, Tattoo Magic; Strategic Logistic ore access over cities |
| `!NOTLINK!` | 26–29 | loop join |
| `!NOLOGISTIC!` | 30–210 | Alchemist retort, Sorcerer Stone or Alchemist's Guild weapons and ores; Artificer; base Transmute Equipment for Adamantium with Orihalcon; generic units converted to racial units |
| `!NOTGENERIC!` | 211–272 | Holy Mother, Squire, Glider, Midget Submarine innate grants; Caravanserai; Military Workshop or Rocketry |
| `!NOMILITARYWORKSHOP!` | 273–285 | Baray: type 219 Water Walking, Mariner |
| `!NOBARAY!`, `!NODRAGONMOUND!`, `!NOAGOGE!`, `!NOALTAROFTHESUN!`, `!NOALTAROFTHEMOON!`, `!NOFROSTCLUB!`, `!NOBASILICA!`, `!NOMOTHERFUNGUS!`, `!NOACADEMY!`, `!NOLAVASMELTER!` | 286–503 | unique racial buildings (Altar of Storm, Heavenly Bull, Pool of Repentance, Dragon Mound, Agoge, Altar of the Sun, Altar of the Moon, Frost Club, Basilica, Mother Fungus, Academy, Lava Smelter) |
| `!ENDOFUNIQUEBUILDING!` | 504–520 | Archmage tuition in the fortress |
| `!NOTARCHMAGE!` | 521–561 | Survival Instinct, Natural Selection |
| `!NOTSURVIVALTHEFITTEST!` | 562–596 | Mariner Mastery moves; Pillar of Faith → Power of Faith, Lucky |
| `!NOPILLAROFFAITH!`, `!NOTREEOFMAGIC!` | 597–608, 609–611 | Tree of Magic → MP, ammo |
| `!HASEVILPRESENCE!` | 612–710 | famine penalty; city enchantment grants (Nature Embrace, Consecration, Crusade, Enlightenment or Military Drilling), Chaos Blessing or Doom Mastery (`APPLYCHAOSCHANNEL`), Heat Power Engine, Armorclad |
| `!NOMECHUPGRADE!` | 711–749 | Chaos Rift warp by `RND`; veterancy from Altar of Battle, War College, Barracks; Necropolis → Undead |

### `settler.CAS` (118 lines)

| Label | Lines | Content |
|---|---|---|
| (head) | 1–115 | per-race Settlers stats on the base record, by `RACE` |
| `!END!` | 116–118 | end |

### `EnterCombat.CAS` (662 lines; 377 logic lines)

| Label | Lines | Gate → writes | Scope |
|---|---|---|---|
| (head) | 1–45 | `COMBATTURN` 0; `TACTICALCOMBAT`+1 unless the Strategic Combat option or no human side; `COMBATACTIVESIDE`; sneak attack (`SA`) for a Tactician attacker | |
| `!NOSNEAKATTACK!` | 46–72 | `TACTICALCOMBAT`: the terrain flags from the overland tile and climate | |
| `!NOFROSTMODIFY!`, `!NOTTACTICALSIEGE!` | 73–82, 83–84 | corruption flag; city siege flags | |
| `!NOTTACTICALCOMBAT!` | 85–113 | wet climate, no city → Hurricane, Call Lightning by a hash of turn and position | |
| `!NOWETMODIFY!` | 114–153 | Ice Age → Freezing Rain per side; city siege effects → combat globals, `SETCITYENCHANTOWNER` | |
| `!NOTSIEGE!`, `!NOTSOULCHAOSNODE!`, `!NOTSOULNATURENODE!`, `!NOTSOULSORCERYNODE!` | 154–212 | Nodeborne Souls (scoring option) at a node with a neutral defender → combat globals | Reached when a card's side is neutral (`CLAUDE.md`, the Warlord neutral-side Ruling) |
| `!NODEISSOULESS!` | 213–251 | loop over units on the combat tile: base combat `EncInCombat`; Gods Play Dices flags by hash | |
| `!GODSARENOTGAMBLERS!` | 252–262 | tactical: base recharge counter | |
| `!NOTTACTICALFIRSTTURN!` | 263–278 | opponent's Great Unbinding: Fantastic → base combat Confusion by hash | |
| `!NOGREATUNBINDING!`, `!IMMUNEDEBUFFRECKONING!`, `!NODEATHRECKONING!` | 279–334 | Death Reckoning | S |
| `!NOTSTRATEGICCOMBAT!`, `!NOTIMESTOP!`, `!NOTMANTHEWALL!`, `!NOTCITYDEFEND!` | 335–372 | defender: sneak-attack immunity; attacker's Time Stop → base combat Stasis by hash; walled city → Disrupt spell ability | |
| `!NOTDEFENDERONLY!` | 373–410 | attacker of a city with Witches' Convent → base combat curses by hash | |
| `!NOTCURSEDBYWITCH!`, `!NOTCURSEDBYMOON!`, `!NOTCITYATTACK!` | 411–459 | Altar of the Moon → base combat curses by hash | |
| `!ENDOFUNIT!` | 460–509 | loop end; `D<NeutralPlayerID` → `!NONEUTRALREAPPLY!`; neutral lair re-buff | Off: as for 154–212 |
| `!GODABANDONLAIR!`, `!NOTNEUTRALNODEDEFEND!`, `!GODSARENOTGAMBLERSLAIR!`, `!NOGREATUNBINDINGLAIR!`, `!IMMUNEDEBUFFRECKONINGLAIR!`, `!NODEATHRECKONINGLAIR!`, `!NOTSTRATEGICCOMBATLAIR!`, `!NOTTACTICALFIRSTTURNLAIR!`, `!NOTNEUTRALLAIR!` | 510–652 | the lair copies of the blocks above | Off: as for 154–212 |
| `!NONEUTRALREAPPLY!` | 653–662 | `SNEAKATTACK` from `SA` | |

### `CombatEndTurn.CAS` (656 lines; 389 logic lines)

One run per `CombatEndTurn`, with `ACTIVEPLAYER`; it loops over every unit in combat.

| Label | Lines | Gate → writes |
|---|---|---|
| (head) | 1–47 | `COMBATTURN`+1, `COMBATACTIVESIDE`; unit loop; Poxbearer count; mechanical repair → `COMBATHEAL` |
| `!NOREPAIR!` | 48–51 | inner loop join |
| `!CANNOTREPAIR!` | 52–65 | own half-turn start: Military Drilling → `COMBATHEAL` |
| `!NODAMAGECONTROL!` | 66–205 | Tabula Rasa: each combat global cleared by `RND` |
| `!NOTABULARASA!` | 206–215 | Trapped: base Enabler, base Trapped |
| `!NOTINTRAP!` | 216–227 | Fairy Maze combat flag cleared by `RND` |
| `!NOTINMAZE!` | 228–300 | Water Elemental off sea → `COMBATHEAL`, ammo |
| `!NOTWATERELEMENTAL!` | 301–329 | spell-ability recharge → base counter, charges |
| `!NORECHARGE!`, `!NOAETHERSURGE!` | 330–342, 343–346 | Aether Surge → base MP |
| `!MYTURNEND!` | 347–366 | volcano tile → `DEALCOMBATDAMAGE` |
| `!NOTTOUCHPOISONFUME!`, `!NOTTOUCHLAVA!` | 367–400, 401–402 | lava → `DEALCOMBATDAMAGE` |
| `!NOTDEATHSMOG!` | 403–422 | nature node → base combat Fairy Maze by `RND` |
| `!NOTFAIRYMAZE!` | 423–514 | trap tiles → `DEALCOMBATDAMAGE`, Trapped, `SETTERRAIN` |
| `!NOTTRAPTILE!` | 515–541 | corrupted battlefield → `DEALCOMBATDAMAGE` |
| `!NOCORRUPTIONCOMBAT!` | 542–583 | Freezing Rain → `DEALCOMBATDAMAGE`, base Frozen |
| `!NOFREEZINGRAIN!`, `!NODEATHRECKONING!` | 584–602, 603–605 | Death Reckoning → `DEALCOMBATDAMAGE`, base combat Soul Flay, Weakness |
| `!JUMPOVERTHIS!`, `!NOTSORCERYNODE!` | 606–653, 654–656 | loop end; Goblin Pox globals from the Poxbearer counts; map; `HALT` |

### `SpellMysticSurge.CAS` (98 lines, no label: one function)

From `SpellMysticSurge.CAS~"LOOP {"` to `SpellMysticSurge.CAS~"} ENDLP (RND(100)>=77);"`: the
random draws, unmodelled by deviation. Then the deterministic tail: base Transmute Equipment for
Adamantium with Orihalcon, and Doom Mastery's three Chaos Channels (Doom Mastery absent).

### `SpellCracksCall.CAS` (67 lines)

| Label | Lines | Content |
|---|---|---|
| (head) | 1–33 | not Merging, Flying or Non-Corporeal: base combat Buried by `RND` against 4 × defense; Buried damage by `RND` |
| `!NOTBURIED!` | 34–64 | further damage by `RND`; Magical Physics doubles |
| `!END!` | 65–67 | end |

### `OLSpell.CAS` (1173 lines; 749 logic lines), by spell

| Blocks | Lines | Spells and effect | Path |
|---|---|---|---|
| (head) | 1–55 | every cast: Time Stop counters (`MASTERVARSET`); Spell of Return: city buildings, fortress move | counters yes; Spell of Return off |
| `!NOTTARGETCITY!` | 56–62 | Spell of Return loop | Off |
| `!NOTSPELLOFRETURN!` | 63–143 | Stasis under Domain of Enchanter → base Stasis; Tattoo Magic makes Resist Elements, Water Walking, Resist Magic, Guardian Wind, Fiery Fury, Bless, Holy Weapon, Holy Armor (Dummy Armor), Heroism, Cloak of Fear, Wraith Form permanent (base flag, OL cleared); Tactical Drill → base Discipline, OL `EncDisciplineOld` cleared | yes |
| `!NOPERMENCHANT!`, `!NOTMARIONETTE!` | 144–178 | Marionette summon; Resurrection of the Marionette | H |
| `!NOTRESURRECTION!` … `!NOBEAMCANNON!` (13 labels) | 179–486 | Air Support Doctrine: the new unit `NEWU` gets Artificer, Discipline, Power Engine, Armorclad, Rocketry, Mariner Mastery and fortress-city grants (ores, Pillar of Faith, Animist, Baray, Chaos Blessing, Anti-Gravity, Beam Weapon) | an overland summon; F919/F920 |
| `!NOTAIRSUPPORT!` | 487–500 | Spirit Link → base flag, resistance +2, Fantastic off | yes |
| `!NOTSENTIENTGRANTING!` … `!NOTDENOUCEMENT!` (6 labels) | 501–571 | Divine Judgement, Denouncement, Wall of Stone | Off |
| `!NOTWALLOFSTONE!` | 572–578 | Mark of Conqueror | Off |
| `!NOTMARKOFCONQUEROR!` | 579–596 | Rebuild → base flag, attack, defense, Armor Piercing, immunities | yes |
| `!NOTREBUILD!` | 597–706 | Strategic Recall: moves units | Off |
| `!NORECALL!`, `!NOTCITYNEARVOLCANO!` | 707–787 | Raise Volcano | Off |
| `!NOTRAISEVOLCANO!` | 788–796 | Time Stop counters | stated |
| `!NOTTIMESTOP!` | 797–814 | Chaos Channels: Doom Mastery → all three, else the OL outcome copied to base (unbalanced `IF`) | yes (F466.c) |
| `!NOTCHAOSCHANNELS!` | 815–828 | Transmute Equipment → base flags, Magic, Adamant, Orihalcon (non-hero) | yes |
| `!NOTTRANSMUTEEQUIPMENT!` | 829–838 | Vampirism → base Undead, base Vampirism | yes |
| `!NOTVAMPIRISM!` | 839–852 | Floating Island summon: Mariner Mastery moves | an overland summon |
| `!NOTFLOATINGISLAND!` | 853–920 | Earth Elemental summon: grants by the tile's ore | an overland summon |
| `!NOTEARTHELEMENTAL!` … `!NOPHYSICSFIRESTORM!` (5 labels) | 921–1107 | Blizzard, Fire Storm: damage to stacks, terrain | Off (damage is Damage Taken) |
| `!NOTFIRESTORM!` | 1108–1129 | gate to the count for nine global spells; else `HALT` | stated |
| `!GLOBALCOUNT!`, `!ENDOFOLSPELL!` | 1130–1173 | recount of Armageddon … Ice Age holders into master variables | stated |

`OLSpell.CAS` 180–486 and `COSpell.CAS` 207–513 are the same text.

### `COSpell.CAS` (1718 lines; 1063 logic lines), by spell

| Blocks | Lines | Spells and effect | Path |
|---|---|---|---|
| (head) | 1–145 | every cast: Time Stop counter; Budding summons (`SBuddingSpearmen`…`SBuddingHobgoblins`): goblin race, OL Chaos Channels or traits copied from the item's unit | counter yes; Budding a combat summon |
| `!NOTBUDDING!` | 146–205 | Earth Elemental combat summon: grants by ore | combat summon |
| `!NOTEARTHELEMENTAL!` … `!NOBEAMCANNON!` (13 labels) | 206–513 | Air Support Doctrine (as `OLSpell.CAS`) | combat summon; F919 |
| `!NOTAIRSUPPORT!` … `!NOTDAYOFLIFE!` (5 labels) | 514–566 | Force of Nature, Mystery of Sorcery, Conduit of Chaos, Day of Life, Night of Death → `SETCOMBATGLOBAL` sets | yes |
| `!NOTNIGHTOFDEATH!`, `!POWEROFNATURE!`, `!POWEROFSORCERY!`, `!POWEROFCHAOS!`, `!POWEROFLIFE!` | 567–633 | Power of Nature, Sorcery, Chaos, Life, Death → combat flags on `TU` (and base Undead for Death) | yes |
| `!POWEROFDEATH!` | 634–645 | Focus Magic → ammo 4, MP +15 | yes |
| `!NOTFOCUSMAGIC!`, `!NOTPERSUASIVEUNIT!` | 646–706 | Sea Serpent (terrain); Revenant → base Undead; Persuasive Whisperer: resistance rolls → Creature Binding, Possession, Confusion | Revenant yes; Persuasive Whisperer only moves units (Rulings) |
| `!NOTPERSUASIVE!` | 707–723 | Hierophany: `RND` resistance roll clears the flag | yes (landed-curse Ruling) |
| `!NOTHIEROPHANY!` | 724–747 | Rust: `RND` roll → base weapon and armor flags cleared | yes (Rust deviation) |
| `!NOTRUST!` | 748–795 | Fairy Dust: Frozen by `RND`, damage | F919 |
| `!NOTFAIRYDUST!` … `!NOTCORROSIVEBLAST!` (17 labels) | 796–1607 | Reaper Slash, Ice Bolt, Ice Comet, Incinerate, Install Trap, Disruption, Fire Bolt, Fireball, Flame Strike, Lightning Bolt, Chain Lightning, Warp Lightning, Corrosive Blast, Red Button: `DEALCOMBATDAMAGE`, plus Frozen, Trap globals | Off unless F919 offers them (damage is Damage Taken) |
| `!NOTFORSELFDESTRUCT!`, `!SELFPRESERVE!`, `!RETREATISCOWARD!` | 1608–1633 | self-destruct; Tactical Retreat, Tactical Recall → combat flags | F919 |
| `!NORECALL!`, `!SKIPTHISUNIT!`, `!NOABILITYRECHECK!`, `!ENDOFCOSPELL!` | 1634–1718 | Raise Dead or Animate Dead: recount goblins, mechanics, heroes per side into master variables | yes (returns) |

## 3. Interpreter arms

| Arm | Reconstruction |
|---|---|
| `Run` statement loop, dispatch, `HALT`, end of text | `F854.3a.evidence.md` E19, E23 |
| assignment, `MASTERVARSET` | `F854.3d.evidence.md` T6 |
| `IF`, `ELSE` (`skipblock`, `skipblock2`) | `F854.3d.evidence.md` T2, T3, T8, T9 |
| expressions: operands, comparisons, `/`, `%AND`, `%OR`, `%R`, `%I`, `%F`, `%N`; identifier path; function path | `F854.3b.evidence.md`; `F854.3a.evidence.md` E15–E18; `F459.7.evidence.md` G1, G3, G4 |
| `SETENCHANTMENTFLAG` (both records) | `F854.3a.evidence.md` E20 |
| `SETCOMBATENCHANTMENTFLAG` | `F464.2.evidence.md` |
| `SETSTAT`: selector dispatch (0 and 99, and outside 0..119, write nothing) and selector 26 | `F854.3a.evidence.md` E21, E22 |
| `RETORT`, `HASGLOBAL`, `ISBUILT`, `CITYENCHANT`, `CITYOWNER`, `OREINRANGE`, `CITYRACE` | `F854.3c.evidence.md` |
| `GETTERRAIN` | `F459.7.evidence.md` G2 |
| `GETENCHANTMENTFLAG`, `GETCOMBATENCHANTMENTFLAG`, `GETOLENCHANTMENTFLAG`, `SETOLENCHANTMENTFLAG` | `F926.evidence.md` |
| `HASCOMBATGLOBAL`, `SETCOMBATGLOBAL` (side mapping) | `F927.evidence.md` |
| `RND`, `ABS`, `CLIMATE`, `HOMERACE`, `SPELLSTATE`, `OVERLANDTURN`, `BASETURN`, `SCORINGOPTION`, `BANISHED`, `GETCITYDATA`, `GETWIZARDDATA`, `BUILDINGSOWNED`, `POPUNITS`, `ISFORTRESS`, `MAXCITY` | `F929.evidence.md` |
| `SETTERRAIN`, `DEALCOMBATDAMAGE`, `APPLYCHAOSCHANNEL`, `SETCITYENCHANTOWNER`, `COMBATHEAL` | `F930.evidence.md` |
| `GETSTAT`'s arguments, dispatch and exit; `GETSTAT` 1–3, 5–7, 9, 10, 12, 13, 15–17, 23, 26, 40, 45, 47–49, 52, 56, 67, 70, 75, 76, 78–80, 82, 83, 85, 88, 94–96, 100–119; `SETSTAT` 2, 15, 16, 40, 56, 70, 93–96, 100–119 | `F925.1.evidence.md` |
| `GETSTAT` 4, 11, 14, 21, 22, 27, 32, 33, 55, 69, 72–74, 77; `SETSTAT` 1, 4, 6, 9, 11, 12, 17, 21–24, 32, 33, 49, 55, 69, 77, 79, 85, 87, 88, 98 | `F925.2.evidence.md` |
| `GETSTAT` 24, 25, 28–31, 34–38, 89, 91; `SETSTAT` 5, 8, 10, 13, 14, 25, 27–31, 34–37, 48, 50, 51, 53, 67, 89, 91 | `F925.3.evidence.md` |
| `GETSTAT` 8, 18–20, 39, 41–44, 54, 58–66 (the four-argument ability-strength form), 86; `SETSTAT` 18–20, 42–45, 47, 52, 54, 58–66 (the five-argument ability-strength form), 86, 97 | `F925.4.evidence.md` |
| `GETSTAT` 46, 50, 51, 53, 57, 68, 71, 81, 84, 87, 90, 92, 93, 97, 98; `SETSTAT` 3, 7, 38, 39, 41, 46, 57, 68, 71–76, 78, 80–84 | `F925.5.evidence.md` |
| `SETSTAT` 90, 92 | `F925.6.evidence.md` |
| `BASEFANTASTIC`, `FANTASTIC`, `ISHERO`, `INCOMBAT`, `ALIVE`, `ATTACKER`, `DEFENDER`, `COMBATX`/`COMBATY`/`COMBATP`, `CITYONTILE` (both forms), `NOFUNITSONTILE`, `UNITONTILE`, `MAXUNIT`, `GETDAMAGE`, `GETHEAB`, `GETITEMPOWER`; the call-parsing rules | `F928.evidence.md` |
| `GOTO`, `FOR`/`NEXT` (`AddToForStack`), `LOOP`/`ENDLP` (with E19's block-end handling), `findlabel` | `F924.evidence.md` |
| a statement's last argument with an unclosed `(` at its `;` or at the next statement (read as if closed there); the `(` operand itself is F854.3b T1 | `F932.evidence.md` |

Used only in H, Off or display blocks: `SETHEAB`, `BOOKS`, `PRIMARYREALM`, `SETBUILDINGSTATE`,
`SETWIZARDDATA`, `SETSPELLDATA`, `SETDIPVAR`, `GETDIPVAR`, `NOFWIZARDS`, `GARRISON`, `PLANESIZEX`,
`PLANESIZEY`, `STRS`, `DEBUGLOG`. No path script uses `CALL`.

Not reconstructed, and on the path: `EVENTTURN` and `EVENTVAL`, which `EnterCombat.CAS`'s siege
block reads in every combat at a city of the strategic defender
(`EnterCombat.CAS~"%OR ( (EVENTTURN(EvPlague)>0) %AND ((EVENTVAL(EvPlague))=C) ) )"`).

## 4. INI and constant differences

The modern data products read `modding.ini`, `spells.ini`, `levelbonus.ini`, `races.ini`,
`buildings.ini` and `rangedtype.ini` (`tools/generate_com2_engine_data.py`:67–68), and `UNITS.INI`
through `@Init@LoadUnitsINI`. All seven differ in Warlord.

**`MODDING.INI`.** Differing keys that the port reads (a search of `native/caster/`,
`Calculator/caster_abi.js`, `Calculator/caster_translate.js` and the generator for the key name):

| Key | CoM2 | Warlord |
|---|---|---|
| `[DataSize] MaxSpells` | 236 | 400 |
| `[DataSize] MaxCombatEnchantment` (`@Vars@MaxCombatEnchantments`, `F459.10b.evidence.md`:686–687) | 16 | 33 |
| `[Spells] BlurInvisibilityTotalReduction` | 30 | 40 |
| `[Spells] ImmolationWebBurn` | 4 | 10 |
| `[Spells] CounterMagicStartingStrength` | 70 | 60 |
| `[Spells] BlessResistBonus` | 5 | 4 |
| `[Spells] BlessDefenseBonus` | 5 | 7 |
| `[Spells] FlameBladeThrownBonus` | 0 | 2 |
| `[Spells] BlazingMarchThrownBonus` | 0 | 3 |
| `[Gameplay] BloodsuckerDamage` | 3 | 2 |
| `[Gameplay] BloodsuckerHealing` | 3 | 2 |
| `[Gameplay] WeaponImmunityDefenseBonus` | 8 | 10 |
| `[Scripts] UnitRecalculateEnabled` | 0 | 1 |
| `[Scripts] CombatSpellEffect` | `CoSpell` | `COSpell` |

Other `[DataSize]` sizes grow (`Unittypes` 200 → 364, `HeroTypes`, `BuildingTypes`, `MaxRaces`,
`MaxItemPowers`, `MaxCustomEnchants` 0 → 14, `HeroAbilities`). The remaining differences (lair and
tower budgets, treasure, AI, monsters, terrain generation, movement costs, economy, elimination)
are not read by the port.

**`spells.ini`.** 244 → 408 sections (164 new, 237–400; 30 new rows have `SummonedUnit`, 20 are
group 10). In shared rows: `ResearchCost`, `TradeValue`, `CastingCost` and AI keys changed widely;
mechanical changes are `SpellTypeGroup` (Fiery Fury [86] 15 → 1, Weakness [162] 13 → 14),
`EnchantmentID` (Fiery Fury [86] 31 → 84, Rust [88] 11 → 83, Magic Perimeter [217] 27 → 42),
`SummonedUnit` (Killer Wasps [9], Water Elemental [12], Coatl [55], Cloud Giant [65], Spirit of
Chivalry [153]), `CastingLocation` (Nature Link [16], Focus Magic [47], Magic Immunity [69], Haste
[77], Wall of Fire [87], Holy Armor [126], Tactical Drill [221]), `Attack` of 16 damage spells,
`SavePenalty` (Confusion, Banish, Stasis, Creature Binding, Rust, Final Wave; removed from
Weakness), `Realm` of six, Wall of Fire's `Area` removed and Tactical Drill's `NonHero` removed.
Keys only Warlord uses: `HitChance` (11 rows, all 60), `UndeadDamage` and `Cold` (Reaper Slash
[177], which loses `Poison`), `Custom`, `CustomAnimation`, `CustomPriorityCombat`, `Disabled`
(Fairy Dust, Great Unsummoning, Sapping Wall, Lightning Rage, Blood Lust, Final Wave),
`Irrecoverable`, `Common6`/`Common7`, `TotalRareBook11..13`, `TotalVeryRareBook11`, and
`[RetortBonusSpell]` `Conjurer`, `Runemaster`, `Benefactor`. Which keys the per-spell loader
`LoadSpellsINI` reads is not established: only its `SpellTypeGroup` and `EnchantmentID` fragments
are reconstructed (`F250.2.loader.reconstruction.md`); the generator reads the table the loader
leaves.

**`UNITS.INI`.** 201 → 365 sections (164 new, 201–364); 198 shared sections change, chiefly cost,
upkeep, resistance, defense, attack, to-hit, moves, HP and buildings. Keys Warlord uses and CoM2's
does not: `Amplifier`, `Custom1`, `Custom2`, `Custom13`, `Custom16`, `Custom17`, `Custom19`,
`DarkForce`, `DeathTouch`, `Egoism`. Each is in `@Init@LoadUnitsINI`'s key table
(`F273.1e.reconstruction.md`: `DeathTouch` row at `$6296C8`, `Custom1..20` at :524, `Egoism`,
`DarkForce`, `Amplifier` at :667–670). The keys that table's rows do not name are the same in both
files.

**`races.ini`.** 22 → 26 races: 22 Xuanyuan, 23 Rakhshasa, 24 Hawkmen, 25 Goblin. New keys
`DisallowedBuilding11..38` and `Unrest22..25`; most races' `DisallowedBuilding*`,
`NeutralStartingBuilding*`, `StartingUnit` and `Unrest*` change. The city-build Ruling reads the
disallowed buildings; which of the new keys the loader reads is not established.

**`buildings.ini`.** 37 → 74 buildings; shared rows change `Cost`, `Upkeep`, `Requirement1`/`2`,
`Replaces`, `Name`.

**`Levelbonus.INI`.** `[Normal]`: Hit5 0 → 5, Attack6 3 → 4, MissileRanged6 and MagicRanged6
3 → 4, Defense6 3 → 5, Resistance6 2 → 3, hp6 2 → 1, Thrown5/6 and Breath5/6 1 → 2, mp2 0 → 1,
mp4 5 → 3, mp5 5 → 4. `[Hero]`: Hit3/4 0 → 5, Hit7/8 10 → 15.

**`RangedType.INI`.** New ids 12, 13, 14 (boulder icon, no `IsMissile`/`IsMagic`), 22 (missile),
40 (magic); shared ids unchanged.

**`MASTER.CAS` constants.** CoM2 defines 741 names, Warlord 1187; eight CoM2 names are gone
(`ALCHEMY` among them: Warlord's is `Alchemist=1`) and eleven values change: `EncDiscipline` 56 → 87
(Warlord's `EncDisciplineOld` is 56), `GEPowerLink` 6 → 48, `BShipyard` 12 → 42, and spell ids
`SFlameBlade` 86 → 281, `SShatter` 88 → 272, `SSprites`, `SConstructCatapult`, `SWaterElemental`,
`SStormGiant`, `SPowerLink`, `SWarpLightning`. The port's script constants
(`Calculator/caster_abi.js`:275–281) are CoM2's.

Other files Warlord changes (`UnitAura.INI`, `TERRAIN.INI`, `itempow.ini`, `heroabil.ini`,
`herodata.ini`, `HERO.INI`, `ITEMS.INI`, `retorts.ini`, `ore.ini`, `wizards.ini`, `difficulty.ini`,
`upkeep.ini`, the AI files and text files) feed no data product of the port.
