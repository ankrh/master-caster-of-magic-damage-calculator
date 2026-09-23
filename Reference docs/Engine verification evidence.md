# Engine verification evidence

Unresolved or partially resolved evidence dossiers for calculator behavior that still rests on
prose, inference, or an incomplete engine read. This file records the claim, the evidence already
in hand, and the missing proof. It is not a backlog: priority, cost, status, blockers, and next
actions live only in `TASKS.md`.

The IDs are stable historical identifiers. Sections A–C concern the DOS `WIZARDS.EXE` builds
(MoM 1.31, MoM CP 1.60, and CoM 1); section D concerns the modern engine (CoM2 and Warlord).
Resolved findings belong in `MoM binary analysis.md`, the modern subsystem documents indexed by
`Caster binary/CoM2 binary analysis.md`, or `CoM2 data tables.md` and are deliberately not
repeated here.

Calculator version IDs are `mom_1.31`, `mom_cp_1.60.00`, `com_6.08`, `com2_1.05.11`, and
`com2_warlord_1.5.12.9`. Binary identities, paths, and address-drift notes live in the DOS
analysis and the modern analysis index.

## A. DOS version-branch claims

### A32. Shatter in CP 1.60 and CoM 1

Resolved 2026-08-11. MoM 1.31, CP 1.60, and CoM 1 all restrict Shatter admission to enemy
`race < 0x0F`, which includes normal units and heroes but excludes Fantastic units. CP's changed
recompute bytes correct only the two `Grey_*` accounting writes; CoM's recompute consumer has no
additional unit-kind gate. Existing calculator behavior is correct. Owning evidence:
`DOS reconstructed/A32.evidence.md`.

### A33. Unidentified CoM 1 per-realm debuff

The block at `0x90A87` applies −2 To Hit, −3 Defense, and −3 Resistance to creatures of one
realm. It indexes a global array with `realm − 0x10` for realms `0x10`–`0x14` and skips realm
`0x15`. The calculator does not model it. Identification requires tracing
`[0x9274] + 0x1587 + (realm − 0x10)` to its global enchantment or spell.

### A34. `Calc_Battlefield_Bonuses`' city-defense term is taken to be strategic combat

**Adopted as an assumption on 2026-09-19, by the user, rather than proved from the binary.**

The routine writes `bu->defense` once per active battle unit under
`combat_structure == CITY && controller_idx == _combat_defender_player` — `+3` on MoM 1.31
(131:0x9A98F..0x9A9CF), and `+2` on CP 1.60 and CoM 1 with an added
`(battlefield->walled || battlefield->wall_of_fire)` disjunct (160:=, com1:0x9A98F..0x9A9CA).
`DOS reconstructed/R6.5d.evidence.md` finding 2 owns the bytes.

**The assumption: that branch belongs to the strategic (auto-resolved) combat path, and is
therefore out of the calculator's scope.** It is not a second, stacking tactical city wall bonus.
Nothing in the calculator models it and nothing should.

Evidence in hand, all of it prose:

- Insecticide **IW084**: "Defending units now get Defense **+2** during sieges **in strategic
  combat** if the City has either City Walls or a Wall of Fire." The value, the side and the
  disjunct all three match, and CP 1.60 inherits Insecticide through Unofficial Patch 1.50 — which
  is what the 1.31-versus-later difference in this branch is. 1.31's unconditional `+3` is the same
  term before that patch.
- The Fandom *Defense* order of operations lists exactly one city wall entry, step 13, "Behind City
  Walls (Damaged): Add Defense +3 (+1)" — `BU_ProcessAttack`'s per-attack block
  (131:0x99EFA..0x99F52), which the calculator does model. A stacking second bonus would contradict
  that list, and no wiki or manual describes one.

Missing proof:

- **No writer of `DS:0xC520` is located**, the word this gate compares against 1. R6.5d named it
  the combat-structure selector *from this branch*, which is circular.
- **No caller of the routine is located in MoM 1.31 or CP 1.60 at all.** The only two located are
  CoM 1's, at the cast exit (com1:0x82AA0) and on a unit's death (com1:0x8753C), both added by
  CoM 1. A setup caller must exist in all three builds, since the side maxima work.

What is *not* in doubt: the routine is live, not an AI-only simulator. It produces the
`combat_enchantments[]` Darkness and True Light imports and the Leadership / Holy Bonus /
Resist-Prayer side maxima at dseg 0xC896 / 0xC89A / 0xC89E, which `BU_Apply_Battlefield_Effects`
reads in the real recompute (`unitcalc.c`:3361-3403, com1:0x900C5..0x9019E). The assumption is
about this one branch's reach, not the routine's.

**What would overturn it:** a located writer of `DS:0xC520` showing the word set to 1 on the
tactical path. The calculator's single home for the finding is the `card:CityWalls` comment in
`Calculator/cast_execution.js`.

## B. DOS/shared-formula claims

### B1. To-Hit floor and ceiling (resolved 2026-08-07)

`CMB_AttackRoll` is byte-identical in MoM 1.31, CP 1.60, and CoM 1. For every attack die it tests
`roll >= 8 - to_hit` (`0x98F7B..0x98F84`) and, if that fails, separately accepts `roll == 10`
(`0x98F86..0x98F8A`). `Random(10)` returns 1–10. A natural 10 therefore guarantees a 10% floor in
all three builds, including under Warp Reality; sufficiently high To Hit makes every possible
roll meet the threshold, establishing the 100% ceiling. The engine implements the lower bound as
a natural-roll clause rather than by clamping the intermediate percentage, but the calculator's
10%–100% result boundary is correct. Full reconstruction and review provenance:
`DOS reconstructed/R6.2d.evidence.md`.

### B4. Damage rollover

Resolved for MoM 1.31, CP 1.60 and CoM 1. Conventional and non-Area spell excess crosses figure
boundaries and receives a fresh Defense roll at every new figure. Area damage instead makes one
capped outer attack per current figure and never enters the rollover loop. Existing calculator
behavior is correct. Owning evidence: `DOS reconstructed/B4_B5_B6.evidence.md`.

### B5. Armor Piercing rounding and Immolation exclusion

Resolved for all three DOS builds. Armor Piercing uses signed division by two with truncation
toward zero. Immolation passes Fireball's own `0x1000` flags, whose Armor Piercing bit is clear,
and receives no initiating-attack flag word. The calculator's reachable results were already
correct; its DOS halving expression now states the exact arithmetic. Owning evidence:
`DOS reconstructed/B4_B5_B6.evidence.md`.

### B6. Invulnerability during rollover

Resolved for all three DOS builds. Every conventional or non-Area spell boundary repeats the
fresh Defense roll and then Invulnerability's −2 subtraction. Automatic/Doom damage bypasses both.
Existing calculator behavior is correct. Owning evidence:
`DOS reconstructed/B4_B5_B6.evidence.md`.

### B7. Touch-effect phase mapping

The reconstructed DOS dispatcher has general, melee and ranged attack-attribute masks, but one
shared special-attack modifier byte. It starts with general flags, selects melee flags for melee,
and selects ranged flags for every DOS non-melee attack mode (conventional ranged, Thrown, Breath
and Gaze). The open work is to compare those routes and shared values against all three DOS
rosters, then correct calculator DOS delivery where necessary. Q4 carries the remaining Chaos
Spawn poison-touch case.

Evidence: `MoM binary analysis.md`, touch/effect-dispatch findings.

### B9. Dispel Evil and `UM_UNDEAD`

Resolved by reconstructing `Create_Unit` in MoM 1.31, CP 1.60 and CoM 1. The constructor zeroes
the dynamic unit instance's `mutations` byte for every unit type, and its complete downstream write
set cannot add `UM_UNDEAD`. Natural Death creatures therefore do not receive the created-undead
extra penalty; the calculator's existing classification is correct. Owning evidence:
`DOS reconstructed/B9.evidence.md`; merged source: `DOS reconstructed/unitcalc.c`.

### B10. Does `BU_Apply_Specials` run a second time for a combat-cast Berserk?

Open. The recompute calls `BU_Apply_Specials` a second time at `131:0x90A1D` with
`ench = (persistent ^ battle) & battle` (`DOS reconstructed/unitcalc.c:3830-3842`) — the
enchantments present on the battle unit but not on the persistent record. For a Berserk **cast
during combat** that delta includes `UE_BERSERK` (`0x00000004`), so the Berserk block at
`131:0x8F832` would execute a second time, after `BU_Apply_Battlefield_Effects` has already run:
it would double melee again (`0x8F860`) and re-store `-20` (`0x8F879`), discarding High Prayer's
`+2`. A Berserk already on the persistent record cancels out of the delta and runs once.

The calculator models one invocation, which matches the already-persistent case. Resolving this
requires confirming whether a combat cast writes the battle unit's enchantment word before this
recompute, and whether any intervening write clears the bit. No behaviour change has been made.

### C1. Animate Dead's DOS ranged bonus

The modern engine is settled: Animated adds +1 to ordinary ranged whenever current
`rangedtype > 0` (`Caster binary/CoM2 binary - unit recalculation.md`, *Unit enchantment effects*). The
corresponding DOS behavior remains unverified, which is the unresolved half of Q11. The former
invalid-version-id defect in this area is fixed and is not part of this dossier.

## D. Modern-engine partial dossiers

### D2. Weapon Immunity eligibility mapping

Resolved 2026-08-11. `EffectiveDefense` adds the configured bonus when the attack is not magical
and the defender's calculated `weaponimmunity` flag is set (`$0059681A..$00596833`). `ApplyAttack`
supplies magic as calculated `EncMagic or magicranged` (`$005B28ED..$005B292A`). There is no
generic-hull or final-unit-type test in those consumers. The magnitude and additive position are
8 for CoM2 and 10 for Warlord.

The calculator now carries calculated `EncMagic` separately from weapon display state and final
Fantastic identity, and combines it with the attack-local `magicranged` classification at the
modern defense boundary. The audit covered every represented source. Identity coverage
distinguishes natural Fantastic, generic Combat Summoned, Chosen, Construct Catapult, Call to
Arms Paladins, all three Chaos Channels variants, Destiny/Apotheosis, Blood Lust, Undead, Animated,
Mystic Surge, Raise Dead and Sanctify Clergy, including the negative Warlord Blood Lust and
non-Clergy Sanctify branches.
Direct coverage includes weapon material, hero standing, Flame Blade/Fiery Blade/Fiery Fury,
Holy Weapon, Wraith Form, Ruler of Underworld, Blazing March, Wall of Fire's garrison grant and
Artificer. Attack-local coverage distinguishes physical ranged and Thrown from magical
conventional ranged, both Breaths and all three Gazes.

The proxy audit corrected three mismatches. Warlord Spirit Link clears `Fantastic` in region `d` but
does not clear the `EncMagic` already granted by region `c`, so its physical attacks still bypass
Weapon Immunity. Base CoM2 Blazing March grants unit-wide `EncMagic`; its Thrown channel therefore
bypasses Weapon Immunity even though that version adds no Thrown strength. King/Ruler of
Underworld suppresses only the grant made by `ApplyMagicWeapons`; an independent source survives
whether it is earlier, such as Warlord Wall of Fire in region `b`, or later, such as Flame Blade.

Evidence: `Caster binary/CoM2 binary - resolution helpers.md`, *Resolution-time modifiers*;
`Caster binary/CoM2 binary - combat flow.md`, *ApplyAttack riders, damage loop and result routing*;
`CoM2 data tables.md`, *Combat constants*.

### D18. Warlord touch-flag placement

Resolved 2026-08-10. The compiled dispatcher admits attack types 1–5 to the full Exorcise →
Stoning Touch → Death Touch → Life Steal → Destruction → Poison package and skips gaze types 6–8.
It begins with general flags and merges ranged flags for conventional ranged, melee flags for
melee and Thrown, and no channel record for either Breath. Warlord `UNITS.INI` supplies intrinsic
Stoning/Death Touch through the general record; Great Gaia Lord and Gambler prove that this reaches
physical ranged. Nature Marionette's global Stoning Touch plus created magical ranged proves there
is no blanket magical-ranged gate.

The apparent exclusion is source placement. Focus Magic moves existing general Stoning/Death
values to melee and clears general/ranged (`UnitCalc.CAS!NOTRUST!+5..+16 ": Disable ranged touch ability when enchanted unit with focus magic :" "SETSTAT(U,AFDeathTouch,0,DEATHT,2);"`). Revenant clears general/ranged
Death Touch and unconditionally writes melee value 0 (`UnitCalcPre.CAS!NOINNERPOWER!+8..+13 ", gain death touch 0 (melee only), regeneration 1, and permanently become undead :" "SETSTAT(U,AFDeathTouch,0,0,2);"`). Because Thrown
uses melee flags, both spell-specific placements fire on melee and Thrown only. The contradictory
manual/helptext statement is retained in `Source discrepancies.md`.

Evidence: `Touch attack trigger matrix.md`; `Caster binary/CoM2 binary - combat flow.md`,
*ApplyAttack riders, damage loop and result routing*.

### D21. Level bonuses for gazes — resolved 2026-08-10

The complete `$005981F8..$00598D86` reconstruction proves that `ApplyLevelBonus` never reads or
writes Death Gaze, Stoning Gaze or Doom Gaze. Modern gazes therefore receive no level strength in
either CoM2 or Warlord. The helper has 21 checked writes across ten other calculated channels;
its only ranged writes target conventional `ranged +$24`. The loader also fills the normal path's
To Defend pointer from `[Hero]ToDefend`, though current shipped values are zero in both sections.

Evidence: `Caster binary/D21.evidence.md`; `Caster binary/Units.RecalculateUnits.pas`,
`ApplyLevelBonus`; `Caster binary/CoM2 binary - unit recalculation.md`, *Experience, Destiny and
the named stat helpers*. The calculator correction is tracked separately by F56.

### D22. Plain versus gold stat icons on the unit display

CoM2 draws a unit's stat row as icon pips and distinguishes two kinds of bonus: some additions
render as ordinary pips indistinguishable from the roster base, others render gold. The rule
selecting between them is not yet derived, and no calculator-side classification of modifier
sources exists.

Two anchors, both in-game observation (AKH, 2026-08-03), not yet binary-confirmed:
- experience level bonuses render as **ordinary** pips;
- node aura bonuses render as **gold**.

These are consistent with a permanent-property versus temporary-effect split, but do not establish
it: node aura is both temporary and positional, so either property alone explains it. A tier
assignment for every modifier source requires reading the display path in `Caster.exe` rather than
extrapolating from two points.

Note that the tier is a *display* classification and need not follow the transform sequence in
`stats_sequence.js` — two effects writing the same stat at the same phase may still render differently.

### D37. Does `ApplyHeroBonus` fold `HALucky` into `U.Lucky`?

Filed 2026-09-09 out of F257.1. Warlord 1.5.12.9 (and, for the compiled half, CoM2).

The Charismatic retort's arm of the Marionette ascension tail writes
`SETHEAB(W,48,HALucky,1)` — a rank in `WizardT.Hero[herotype][HALucky]`, not a unit field. The
block that spends Lucky is `if U.Lucky then` at `$0059DDC3..$0059DEC2`
(`Caster binary/Units.RecalculateUnits.pas`), +10 common To Hit, +10 To Block and +1 Resistance,
and its own comment records that Lucky is a direct unit boolean rather than an enchantment-array
test at that point. Nothing in the tree establishes the bridge between the two.

The candidate — the only one this reading found, not the only one that could exist — is
`@Units@ApplyHeroBonus` at `$005992CC..$0059991F`, called at `$0059ACB7` from `RecalculateUnits`
(`Caster binary/Units.RecalculateUnits.pas`), region `c` and therefore after the `UnitCalcPre` hook
that makes the write. Its body is unreconstructed. Its extent appears in
`Caster binary/D29.evidence.md`'s TD32 adjacency table, but that dossier locates and bounds
`@Units@ApplyMagicWeapons`, and the two callers it enumerates are that routine's.

Contrast `HACharmed`, which needs no fold: `$00595BC0` reads
`Wizards[BaseUnits[u].owner].Hero[Units[u].herotype][HACharmed] > 0` directly
(`Caster binary/Combat.ResolutionHelpers.R5.2e.evidence.md`).

Missing proof: a Method B reconstruction of `ApplyHeroBonus`'s body, specifically which
`heroabil.ini` entries it maps onto unit fields and whether the `Bonus=0 / Super=No` flag abilities
(`Lucky` `[18]`, `Charmed` `[14]`) are among them. Until then any step positioning that write is a
declared inference. Reading: `Caster binary/F257.1 Marionette retort tail.md`.

### D38. Warlord race-building eligibility

Warlord 1.5.12.9. The seven unit-race comparisons in `Calculator/stats.js` substitute the
unit's template race for the training city's building eligibility. They are retained in this
evidence pass; a city-exclusive building alone does not prove that substitution for every unit.
The six positioned Sancta Basilica training grants share that retained High Men comparison
with the common Resistance step. Hero terms are assessed separately below.

| Building / calculator race | Training block in `CreateUnit.CAS` | Version-matched prose |
|---|---|---|
| Altar of the Moon / Gnoll | `CreateUnit.CAS~": new effect of Altar of the Moon :"` | Manual PDF p. 51: Gnoll unique building, grants to new units. Changelog v1.5.4.3 explicitly names Gnoll recipients of Rage. |
| Altar of the Sun / Hawkmen | `CreateUnit.CAS~": new effect of Altar of the Sun :"` | Manual PDF p. 52: Hawkman unique building, new units trained in the city except Holy Mother. |
| Dragon Mound / Draconian | `CreateUnit.CAS~": new effect of Dragon Mound :"` | Manual PDF p. 51: Draconian unique building, newly trained units from the city. |
| Ludus Agoge / Orc | `CreateUnit.CAS~": new effect of Agoge :"` | Manual PDF p. 52: Orc unique building, new units; Legionary receives a different bonus. |
| Mother Fungus / Goblin | `CreateUnit.CAS~": new effect of Mother Fungus :"` | Manual PDF p. 52 explicitly describes Goblin new units. |
| Pool of Repentance / Rakhshasa | `CreateUnit.CAS~": new effect of Pool of Repentance :"` | Manual PDF p. 52: Rakhshasa unique building, new units produced in the city. |
| Sancta Basilica / High Men | `CreateUnit.CAS~": new effect of Sancta Basilica :"` | Manual PDF p. 51: High Man unique building, all units trained here. Changelog v1.5.4.3 explicitly names High Man recipients of +3 Resistance. |

Prose source: `Warlord manual v1.5.12.9.html`, named building entries and embedded changelog
(v1.5.4.3, PDF p. 126). The manual and its changelog were searched for all seven names. These
establish race association and, for Moon, Fungus and Basilica, describe racial recipients;
none establishes a general unit-race rejection test equivalent to the calculator's comparison.

The training blocks read `ISBUILT(C,B...)`, not unit race. `RACE=CITYRACE(C)` at
`CreateUnit.CAS~"RACE=CITYRACE(C);"`; the preceding city-race exclusion skips Dark Elf,
High Elf and Klackon cities
(`CreateUnit.CAS!NOBARAY!+3..+8 "IF (RACE=RCDarkElf)" "}"`). The generic conversion at
`CreateUnit.CAS~": Convert generic units to racial units :"` changes generic units to the
city race before building grants. The calculator instead tests the pre-conversion template
race: roster Trireme `[35]`, Galley `[36]` and Catapult `[37]` have `Race=14` in
`Unit rosters/Warlord mod unit data/UNITS.INI`, rendered as `Special` in `units_warlord.js`.
For those inputs the calculator rejects all seven race gates, while the script can convert
the unit and reach the corresponding city-building grant. This is a concrete conditional
non-equivalence, not merely missing proof. In the other direction, type 44 is excluded from
conversion: Settlers `[44]` retains `Race=14`, yet only the Sun block excludes that type.
`MASTER.CAS~"RCGeneric = 14;"` identifies the generic race. These comparisons do not establish
which particular unit/city/building combinations are reachable in game.

The same roster identifies the named branches (Hunters `[210]`, Witchdoctors `[203]`,
Legionary `[139]`, Holy Mother `[323]`, and Basilica's `[108]`, `[231]`, `[111]`, `[113]`);
roster identity does not supply a universal creation eligibility rule. The checked
`Script source/Warlord 1.5.12.9/buildings.ini` entries `[57]`, `[58]`, `[60]` through `[62]`,
`[64]`, `[65]` describe building requirements. The companion `races.ini` provides direct
city-race association through `DisallowedBuildingN`: among these seven buildings, sections
`[3]`, `[5]`, `[8]`, `[12]`, `[23]`, `[24]`, `[25]` leave only 58, 62, 64, 60, 57, 61, 65
respectively not disallowed. Race mapping is `MASTER.CAS~"RCDraconian = 3;"`,
`MASTER.CAS~"RCGnoll =5;"`, `MASTER.CAS~"RCHighMen = 8;"`, `MASTER.CAS~"RCOrc = 12;"`,
`MASTER.CAS~"RCRakhshasa = 23;"`, `MASTER.CAS~"RCHawkmen = 24;"`,
`MASTER.CAS~"RCGoblin = 25;"`. This data supports city exclusivity, not produced-unit race;
compiled enforcement of the field was not read here. The unresolved scope of all seven proxies is the
relationship between the city-based creation condition and the calculator's unit-race proxy
over the supported input domain. The off-race preset reasons in
`Calculator/presets_buildings_and_machines.js` describe current calculator behavior, not that proof.
For the six T02 buildings (all but Altar of the Sun) the user has since ruled the comparison
(CLAUDE.md, *Damage calculator purpose and non-goals*): a racial building cannot reach a unit of
another race, a generic unit benefits from any ticked racial building, and a script `STypeID`
test matches a custom card by type id. F340 implements the three and runs such cards native. The
generic conversion itself (race write and the arm's stat writes) is still not modelled.
T05 applies the same rulings to the Altar of Storm, building 59, the first arm of the chain
(`CreateUnit.CAS~": new effect of Altar of Storm, all units recruit from the city gains +1 lightning breath"`). The `races.ini` city-race sections `[1]`-`[13]` and `[22]`-`[25]` each list
`DisallowedBuildingN=59` and `[0]` Barbarian does not, so it is Barbarian's. Before T05 the calculator's Lightning Blade gate had
no race term.


#### Hero terms

All eight exclusions are retained. The seven race-building `!isHero` terms have an evidence
home here, not a verified script predicate. The same applies to the shared Sancta Basilica training-grant gate. `CreateUnit.CAS` contains no `ISHERO` (case-insensitive, whole
file); its input comment names a city and the unit it produced. The seven training blocks
listed above have no hero check. Neither that interface description nor the absence of a
script check establishes which heroes, if any, the engine can pass to this hook.

| Calculator term | Hero evidence / remaining gap |
|---|---|
| Altar of the Moon | Manual p. 51 says all new units; no explicit hero exclusion found in its entry or named changelog updates. Creation-hook eligibility remains unproved. |
| Altar of the Sun | Manual p. 52 excludes Holy Mother from the figure grant, not heroes as a class. Creation-hook eligibility remains unproved. |
| Dragon Mound | Manual p. 51 says newly trained units from the city; no explicit hero exclusion found. Creation-hook eligibility remains unproved. |
| Ludus Agoge | Manual p. 52 gives Legionaries an alternative benefit, not a hero-class exclusion. Creation-hook eligibility remains unproved. |
| Mother Fungus | Manual p. 52 names new Goblin units; a race designation is not a hero test. Creation-hook eligibility remains unproved. |
| Pool of Repentance | Manual p. 52 says new units produced in the city; no explicit hero exclusion found. Creation-hook eligibility remains unproved. |
| Sancta Basilica | Manual p. 51 says all units trained here; the named clergy/Crusader/Paladin branches do not establish a blanket hero exclusion. Creation-hook eligibility remains unproved. |
| Military Workshop (`baseNormalTrainingUnit`) | Direct script support for the garrison upgrade, below; the common calculator gate covers additional paths whose equivalence is not established. |

The manual and embedded changelog were searched by all eight building names and the relevant
entries read. The Workshop changelog v1.5.7.4 (PDF p. 122) describes "base normal units" for
Armor Piercing and Fire Breath, but separately says "any defending units" for the city upgrade.
This is prose evidence for a normal-unit restriction, not proof of the calculator's common
hero gate over every acquisition path.

There is stronger, path-specific evidence:
`OverlandEndTurn.CAS~"IF ISHERO(U) %OR BASEFANTASTIC(U) THEN"` skips the garrison
unit before `OverlandEndTurn.CAS~": Garrison without blackpowder upgrade get one from Military Workshop :"`.
This directly supports the Workshop hero exclusion for that overland garrison upgrade.
The creation block `CreateUnit.CAS~": new effect of Military Workshop or have Rocketry :"`
has neither a hero nor a Fantastic test. The separate
`OverlandEndTurn.CAS~": Rocketry give blackpowder upgrade :"` block is behind
`OverlandEndTurn.CAS~"IF (BASEFANTASTIC(U)>0) THEN"`; the preceding hero read
`OverlandEndTurn.CAS~"IF ISHERO(U) THEN { HEROES=HEROES+1; }"` counts heroes rather
than excluding them. The enclosing per-unit loop checks ownership and
`OverlandEndTurn.CAS~"IF (SPELLSTATE(W,STObsolescenceRearmament)<>2) THEN"`
before the Rocketry block. With that research and Rocketry both at state 2, an owned hero
whose base Fantastic flag is clear and who has an eligible attack receives the upgrade
if it is not already present. The calculator rejects that same hero through
`baseNormalTrainingUnit`. This is a script-backed conditional non-equivalence for overland
Rocketry, not merely missing proof. The common hero gate is retained under this task.
`DisAbil.CAS~": new effect of Military Workshop :"` only adds a display line and cannot
supply a grant rule. These distinctions do not change Rocketry or Workshop behavior in this pass.

**Blackpowder retype range per entrance (T05, from T02 filing 7).** The three Blackpowder
entrances retype a different projectile band to `13`:

| Entrance | Gate | Retype |
|---|---|---|
| Creation, `CreateUnit.CAS~": new effect of Military Workshop or have Rocketry :"` | `ISBUILT(C,BMilitaryWorkshop)` or `SPELLSTATE(W,STRocketry)=2` | `CreateUnit.CAS!NOMILITARYWORKSHOP!-11 "(GetStat(U,SRangedType,1)>19)"`, `>19 %AND <30` |
| Garrison, `OverlandEndTurn.CAS~": Garrison without blackpowder upgrade get one from Military Workshop :"` | city holds Military Workshop or Caravanserai (`OverlandEndTurn.CAS~"IF (ISBUILT(CITY,BMilitaryWorkshop)=0) %AND (ISBUILT(CITY,BCaravanserai)=0)"`), no hero or base-Fantastic unit (`OverlandEndTurn.CAS~"IF ISHERO(U) %OR BASEFANTASTIC(U) THEN"`), Workshop built (`OverlandEndTurn.CAS~"IF (ISBUILT(CITY,BMilitaryWorkshop)=0) THEN"`) | `OverlandEndTurn.CAS!NOMILITARYWORKSHOP!-10 "(GetStat(U,SRangedType,1)>13)"`, `>13 %AND <30` |
| Obsolescence Rocketry, `OverlandEndTurn.CAS~": Rocketry give blackpowder upgrade :"` | `STRocketry=2` inside the `STObsolescenceRearmament=2` pass, past the `BASEFANTASTIC(U)>0` exit | `OverlandEndTurn.CAS!NOROCKETRY!-10 "(GetStat(U,SRangedType,1)>13)"`, `>13 %AND <30` |

All three skip a unit that already has `SBlackpowderUpgrade`. So a unit keeps whichever retype it
received first.

The one id in the band the upgrade routes add is 14. `RangedType.INI` gives both `[13]` and `[14]` `StatIcon=2` with no
`IsMissile`/`IsMagic` flag, so they differ only in image and sound. `tools/ranged_types.py` maps
both to the calculator's `boulder`, and the only shipped Warlord unit with `RangedType=14` is
`UNITS.INI [361]` Midget Submarine. The difference therefore moves no modelled value. The
calculator writes one retype at the creation position (`training:militaryWorkshop`), which is
the `>19` band.

`UNITS.INI` also does not establish the exclusion: hero entries retain ordinary race IDs.
Examples are Draconian `[17]` (`HeroType=18`, `Race=3`), Warmaster `[272]`
(`HeroType=36`, `Race=5`), Crone `[277]` (`HeroType=41`, `Race=12`), and Healer `[7]`
(`HeroType=8`, `Race=8`). The matching constants are
`MASTER.CAS~"RCDraconian = 3;"`, `MASTER.CAS~"RCGnoll =5;"`,
`MASTER.CAS~"RCOrc = 12;"`, and `MASTER.CAS~"RCHighMen = 8;"`.
A roster identity is not proof of creation-hook reachability. No caller reconstruction was
added: this task accepts an evidence home for the missing fact and makes no binary claim.

The hero-excluded reasons in `Calculator/presets_buildings_and_machines.js` preserve the
calculator's current results; they do not turn these missing equivalences into game evidence.

### D39. Base CoM2 Doom Mastery creation mutation (`APPLYCHAOSCHANNEL`)

Filed 2026-09-23 out of E02.a. CoM2 1.05.11 base; the Warlord call sites below are leads only.

The script half is established. Base CoM2's creation hook, run per city-built unit with `W` the
city owner, reads
`Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"IF HASGLOBAL(W,GEDoomMastery)"`:
`IF HASGLOBAL(W,GEDoomMastery) THEN { APPLYCHAOSCHANNEL U;}`. It sits after the Alchemy and
Philosopher's Stone/Alchemist's Guild material writes and before the Altar of Battle/War
College/Barracks `ALevel` block. The command's only argument is the unit; `Scripts.TXT` documents it
as "Applies the effect of the Chaos Channels spell to the unit U."

The dispatch is located, not reconstructed. In `Caster.exe` (identity: `Caster binary/README.md`),
`@Scripts@Run` (`$58A400..$590CF0`) evaluates one integer argument through `@Scripts@GetIntVal`
(`call $583B34` at `$58BABF`) and passes it directly to `@Spells@ChaosChannelsEffect`
(`call $5C4070` at `$58BACA`). A whole-code rel32 scan finds exactly three callers of that routine:
`$58BACA` (the script command), `$5C5049` in `@Spells@SpellEffect` and `$5CB1A1` in
`@Spells@CombatSpellEffect`. The Doom Mastery creation outcome is therefore written by the same
routine as an overland or combat Chaos Channels cast, without either spell path's own targeting.

`@Spells@ChaosChannelsEffect` is `$5C4070..$5C4326` (TD32 length `$2B6`, 181 instructions; locals
`u`, `i`, `b`). Its body is unreconstructed. Its only non-runtime-check callee is `@System@Random`
(`$5C4118`), so the outcome is selected at random; which outcomes, and from what, is not known.

The calculator's modern card offers `ccDefense`, `ccFlight` and `ccFireBreath` as three independent
marks and forms `ChaosChannel(u)` from any of them (`Calculator/stats.js`, `chaosChannelFlag`). No
Doom Mastery control exists.

Leads, not proof: Warlord's creation hook sets all three base generic flags
under Chaos' Blessing with Doom Mastery and still call the command afterwards
(`CreateUnit.CAS~": Effect of Chaos' Blessing and/or Doom Mastery :"+1..+8 "%AND (HASGLOBAL(W,GEDoomMastery))" "APPLYCHAOSCHANNEL(U);"`),
and Warlord's Chaos Channels cast hook, without Doom Mastery, sets the base unit's generic flag for each mutation already present in its overland layer
(`OLSpell.CAS!NOTCHAOSCHANNELS!-13..-5 "IF (HASGLOBAL(W,GEDoomMastery) THEN {" "IF GETOLENCHANTMENTFLAG(TU,EncCCBreath,1)"`).
Both suggest the helper writes a layer other than the generic flags, but neither shows which.

Missing proof: a Method B reconstruction of `$5C4070..$5C4326`, answering exactly:

1. which flag layer or layers it writes (overland, generic or combat; base or current unit) and for
   which of `EncCCBreath`/`EncCCFlight`/`EncCCArmor`;
2. whether it writes exactly one mutation per call, and what the `Random` range selects among;
3. whether any read of the unit record (existing mutation flags, Fire Breath, flight, unit kind,
   material flags) excludes or redirects an outcome;
4. whether it writes any other field (race, `Fantastic`, movement) directly rather than leaving
   those to `RecalculateUnits`.

Until then, whether the stated per-mutation marks reach the record Doom Mastery creates is an
open question, not an equivalence.

C04.M (2026-09-23) adds the cast path's own gaps. Both builds' `spells.ini` [93] is Chaos Channels,
`SpellTypeGroup=5`, `CastingLocation=1`, with no `EnchantmentID`, so no generic enchantment store
applies and the overland cast's only writer is the call at `$5C5049`. Its admission in
`@Spelltargeting@ValidUnitSpellTarget` has two slot-93 arms. The first, `$0053DD31..$0053DD6C`,
assigns `SPTMustBeNormal` when the permanent `BaseUnits.Fantastic` byte is set (`Caster binary/P2.1.raw.md`
around `$0053DD5B`; inside the F264.1 extent). The second is a gate at `$0053E374` whose body
`$0053E37E..$0053E40F` (145 bytes) `Caster binary/P2.1.reconstruction.md` records as an external
fall-through, not reconstructed. The position of the `OverlandSpellEffect=OLSpell` hook call
relative to `$5C5049` inside `@Spells@SpellEffect` is also unreconstructed; Warlord's
`OLSpell.CAS!NOTCHAOSCHANNELS!` non-Doom-Mastery arm reads the overland layer, so its effect
depends on that order and on question 1. A Method B packet for the helper should include the
`$0053E37E..$0053E40F` body and the `SpellEffect` span from the slot-93 dispatch to the hook call.

### D40. Modern Vertigo, Mind Storm and Warp Creature admission

Filed 2026-09-23 out of C03.M. CoM2 1.05.11 and Warlord 1.5.12.9. Nothing here changes the
calculator.

What is established. Both `spells.ini` files carry [53] Vertigo (group 13, `EnchantmentID=25`,
`Illusion=True`), [67] Mind Storm (group 14, `EnchantmentID=14`, `Illusion=True`) and [89] Warp
Creature (group 5, `Realm=3`, no `EnchantmentID`); all three are `CastingLocation=255`. The
generic combat store and `WarpCreatureEffect` write `BaseUnits[u].CombatEnchantmentFlags`
(`Caster binary/F250.2.combat.evidence.md`). `CombatSpellEffect`'s guards read the **calculated**
`Units` record: Illusion at `$5C9C43` against `illusionimmunity` (+0xC4) and Magic Immunity at
`$5C9D2D` against `magicimmunity` (+0xC6) (`Caster binary/F250.2.combat.reconstruction.md`:301,
:312). Group 14 skips the Magic Immunity gate and the resistance call
(`F250.2.combat.reconstruction.md`:307).

Missing proof, per question:

1. **Mind Storm on a Magic-Immune target.** Inside the reconstructed extent nothing refuses it.
   The calculator's `MAGIC_IMMUNITY_GATED_CURSES` refusal can only be right if the unit-target
   tail after `ValidUnitSpellTarget`'s `Immunitycheck`, external `$0053E65A` for groups
   {4,13,14,16} and slots {5,68,89} (`Caster binary/P2.1.reconstruction.md`:222-229, :243), refuses
   it. The same question applies to Warlord Weakness ([162] is group 14 there), whose migrated
   admission refuses a Magic-Immune target today.
2. **Warp Creature's outcome domain.** `WarpCreatureEffect` selects the index from opaque
   `$40495C(EAX=3)` and retries until it finds an unset combat flag
   (`F250.2.combat.reconstruction.md`:171-183). Whether each of the three results is reachable
   rests on the TD32 name `System.Random` alone. The slot-89 target tail (question 1's `$0053E65A`)
   is the only place a realm or Chaos-unit test (`Caster binary/Q31.evidence.md`) could refuse
   the Chaos-realm spell.
3. **The calculated immunity bytes on the native record.** Measured on the cast path
   (2026-09-23, `selectUnitCastExecution` / `executeCastRequests`, High Men template 50):
   - a marked Undead (native) gives calculated `EncUndead` but no calculated
     `illusionImmunity`. The engine sets it in recalculation
     (`Caster binary/Units.RecalculateUnits.pas`:1645-1653); the calculator applies it at combat
     time (`Calculator/combat_effects.js` `applyUndeadImmunities`).
   - Warlord Hierophany (native) leaves calculated `illusionImmunity`/`magicImmunity` set. The
     script clears both on the calculated record in `UnitCalc.CAS`'s Hierophany block
     (`UnitCalc.CAS!NOEPIPHANY!-17..-11 "SETSTAT(U,AIllusionImmunity,0,0)" "SETSTAT(U,AMagicImmunity,0,0)"`); the calculator strips them after the chain
     (`Calculator/stats_identity.js` `applyHierophanyAbilityStrip`).
   - The migrated modern curse handlers read Magic Immunity from the permanent record
     (`Calculator/cast_execution.js`, `curseRefusedByImmunity(permanent, ...)`), so Warlord
     Hierophany followed by Black Sleep or Shatter on an innately Magic-Immune target is refused
     (measured), where the engine's calculated read would admit it under the manifest's order.
