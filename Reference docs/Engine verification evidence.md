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

- **MoM 1.31 only** ([F424](DOS%20reconstructed/F424.combat-entry.evidence.md)): the one direct
  writer of `DS:0xC520` is 131:0x6B22F in the F399 combat routine, storing `0x9E8C0(…, 0)`, which
  cannot return 1 when its last argument is 0. The routine's 1.31 callers are 0x6B25A and 0x6C65C
  (with `DS:0xC520`) and 0x7EB8E, which passes `0x9E8C0(…, 1)`'s result and so can pass 1. Not
  established: that 0x6B110 is the only tactical path, that 0x7EA24's routine is strategic combat,
  and whether a register-indirect write reaches `DS:0xC520`. CP 1.60 and CoM 1 were not examined.
- CoM 1 adds two callers, at the cast exit (com1:0x82AA0) and on a unit's death (com1:0x8753C).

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

Evidence: `Caster binary/Combat.ApplyAttack.pas` (R5.2c); `Caster binary/CoM2 binary - combat flow.md`,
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
declared inference.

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

**The compiled half is answered by F346** (2026-09-23, Method B;
`Caster binary/F346.evidence.md`), for both builds since they share `Caster.exe`. The filing's four
questions (layer, single mutation and draw domain, exclusions, other writes) and the C04.M additions (the `$0053E37E..$0053E40F` admission body and the hook order),
are answered there: the helper writes exactly one of `BaseUnits.OverlandEnchantmentFlags[33..35]`
per call, chosen uniformly by redrawing `Random(3)` among the admissible outcomes (Flight excluded
by base `flying`, Breath by base `firebreath > 0` or by base `ranged > 0` while
`CCRangedFBAllowed = 0`), is a no-op when any of the three base overland flags is already set, and
writes no other field; spell-93 admission refuses only base `Fantastic` (`SPTMustBeNormal`) and a
set calculated CC flag (`SPTAlreadyHasBuff`, later and winning) with the shipped data; the overland
cast runs the helper, then `RecalculateUnit`, then the `OverlandSpellEffect` (`OLSpell`) hook.

The calculator's modern card offers `ccDefense`, `ccFlight` and `ccFireBreath` as three independent
marks and forms `ChaosChannel(u)` from any of them (`Calculator/stats.js`, `chaosChannelFlag`). No
Doom Mastery control exists.

Script leads, now read against F346: Warlord's creation hook sets all three base generic flags
under Chaos' Blessing with Doom Mastery and still calls the command afterwards
(`CreateUnit.CAS~": Effect of Chaos' Blessing and/or Doom Mastery :"+1..+8 "%AND (HASGLOBAL(W,GEDoomMastery))" "APPLYCHAOSCHANNEL(U);"`);
the helper's no-op guard reads only the overland layer, so those generic flags do not suppress its
draw. Warlord's Chaos Channels cast hook, without Doom Mastery, sets the base unit's generic flag
for each mutation already present in its overland layer
(`OLSpell.CAS!NOTCHAOSCHANNELS!-13..-5 "IF (HASGLOBAL(W,GEDoomMastery) THEN {" "IF GETOLENCHANTMENTFLAG(TU,EncCCBreath,1)"`);
F346 places that hook after the helper's overland write.

Still open, all outside the F346 extents:

- whether `@Scripts@Run` recalculates the unit after the `APPLYCHAOSCHANNEL` call (`jmp $590B60`),
  and the command-name dispatch into `$58BABF`;
- runtime writers of `SpellTable[93].+$2C`/`+$5D` other than the INI loader;
- the combat caller `$5CB1A1` in `@Spells@CombatSpellEffect`.

**Doom Mastery ruled absent (CLAUDE.md, 2026-09-23; applied by F371).** The base CoM2 creation
call and Warlord's creation, `UnitCalcPre.CAS` and Mystic Surge Doom Mastery blocks do not fire.
Warlord's creation block (`CreateUnit.CAS~": Effect of Chaos' Blessing and/or Doom Mastery :"`)
reduces to its Chaos' Blessing test, which the ruling does not cover. The OLSpell arm below is
still open.

**E02.a decision (2026-09-23), base CoM2 only.** A stated `cc*` mark describes the whole record
Doom Mastery creation writes, provided the migrated mark lands where the helper writes. No Doom
Mastery input is needed. What the global fixes is the *position* of that write, and one ordering
serves both origins.

- *Record.* Creation runs the helper once (the call quoted above; `W` from
  `Reference docs/Script source/CoM2 1.05.11 base/CreateUnit.CAS~"W=CITYOWNER(C);"`). Per F346
  the helper writes exactly one byte, `BaseUnits.OverlandEnchantmentFlags[33|34|35]`, and nothing
  else, so one mark in that layer is the complete record. Its race, Fantastic, flight and breath
  consequences come from recalculation, as for a cast. Before the call the script writes only
  `EncMagic`/`EncMithril`/`EncAdamant`/`EncOrihalcon` (the Alchemy and ore blocks quoted above), and `UNITS.INI` carries no
  enchantment-flag key. The helper's inputs at creation are therefore the template's `flying`,
  `firebreath` and `ranged` with all three CC bytes clear, and its no-op guard cannot fire.
- *Draw.* The mark states which admissible outcome was drawn, the same kind of statement a cast
  mark makes. The helper's exclusions (base `flying`, base `firebreath > 0`, base `ranged > 0`
  with `CCRangedFBAllowed=0`, `MODDING.INI`:439) apply to both origins because both run the same
  routine. Marking an outcome the helper excludes has no reachable record under either origin.
- *Admission.* Creation bypasses `ValidUnitSpellTarget`. Its two spell-93 refusals do not fire
  over the creation domain. Base `Fantastic` is false by the city-build ruling (CLAUDE.md,
  "Fantastic units cannot be built in a city"), and no calculated CC flag is set before the call.
- *Position.* Creation precedes every cast. Chaos Channels is `CastingLocation=1` (`spells.ini`:1817),
  so a cast of it also precedes every combat request. Among overland requests, Destiny
  (`spells.ini`:3800-3801, group 15, location 1) writes base `Fantastic` during recalculation
  (`Caster binary/Units.RecalculateUnits.pas`:852-853). The group-15 and spell-93 `SPTMustBeNormal`
  arms both read base `Fantastic` (`Caster binary/F347.evidence.md`, arm A3; F346, `$0053DD65`). So
  a Chaos Channels cast after Destiny is refused, and Destiny after Chaos Channels is admitted.
  CC-then-Destiny is therefore the only order in which the pair coexists, and it is the order Doom
  Mastery fixes. (Superseded below: Destiny's `RemoveNormalUniteffects` then clears the mutation.)
- *Consequence for C04.M.* Carry the marks in the base overland layer, and attempt them ahead of
  every other modern request, including `destiny`. Admit them with the helper's exclusions and the
  spell-93 arms. That serves both origins, subject to the conditions below.

Conditions not proven here:

- ~~no spell-specific `ValidUnitSpellTarget` arm for Destiny or the other overland requests reads
  state that Chaos Channels changes~~ — resolved by F368 (`Caster binary/F368.evidence.md`): the
  slot-229 arm reads only `BaseUnits.createoutpost`, and no Destiny/Apotheosis admission read is a
  byte Chaos Channels changes;
- `ValidUnitSpellTarget` is the overland admission at all (F346: `SpellEffect` does not call it on
  the supplied path);
- which engine callers run the `CreateUnit` hook (the city-build ruling covers the domain).

The recalculation after `$590B60` does not change the record. It could matter only for a cast
admitted before the next recalculation, and the calculator has no such history. The combat caller
`$5CB1A1` is unreachable for spell 93 with the shipped `CastingLocation=1`. Warlord's creation hook
(three generic flags plus the helper) is a different record and is outside this decision.

**C04.M implementation (2026-09-23), partial.** The three marks are native [93] requests on both
modern builds (`Calculator/cast_execution.js`, `modernC04*`). Two findings qualify the E02.a
decision above, which C04.M implements pending the user's answer:

- *The Destiny pair does not coexist in base CoM2.* Slot 229's continuation calls
  `RemoveNormalUniteffects`, which clears the three **overland** CC flags
  (`Caster binary/F276-source.evidence.md`, stores `$5C4403`, `$5C442F`, `$5C445B`), the layer the
  helper writes. So Chaos Channels then Destiny loses the mutation if Destiny is admitted, and
  Destiny then Chaos Channels is refused by `SPTMustBeNormal`. Base CoM2 runs the pair native
  (C04.M, second remainder run); `cc*ClearedByDestinyCoM2` carry the clear. On Warlord the pair
  can coexist through the OLSpell copy into the generic layer (below), so it stays flat.
- *Whether Destiny admits a Chaos-Channelled unit* — resolved by F368
  (`Caster binary/F368.evidence.md`, arm C9): the slot-229 body `$0053DF8B..$0053DFC0` refuses with
  `SPTNoSettlers` (−37) iff `BaseUnits.createoutpost`, which Chaos Channels does not write. No other
  overland request in either chain has a slot arm: the routine's constant-`sp` compares are
  2, 5, 31, 41, 44, 56, 62, 68, 69, 73, 89, 93, 99, 125, 130, 131, 164, 168, 172, 173 and 229
  (`Caster binary/F368.evidence.md`), against overland slots 16, 54, 123, 138, 179, 257, 264, 338 and 344.
  Six migrated combat requests have one (2, 41, 44, 99, 131, 164); their handlers already omit it
  for every identity.
- *Warlord's OLSpell arm is unresolved.* It branches on `IF (HASGLOBAL(W,GEDoomMastery) THEN {`,
  which lacks a closing parenthesis, and either sets or copies the permanent generic CC flags.
  No step is made. CLAUDE.md rules the global false (F371), but that does not settle the branch:
  how `@Scripts@Run` (`$0058A400`) and `@Scripts@EvaluateExpression` (`$00583B94`) treat the
  unbalanced line is not reconstructed, and the ELSE copy, the THEN writes and an abandoned
  statement differ. Over the qualified domain it is inert only if the line does not reach the THEN
  writes, which would add the other two outcomes to every Warlord cast. Apotheosis's overland clear
  is the only reader that tells the layers apart, so a Warlord card marking Apotheosis beside a CC
  mark stays flat. The reading of unbalanced lines is ruled by intended behaviour instead of a
  reconstruction (CLAUDE.md ruling, 2026-09-24; `Script source/Unbalanced IF conditions.md`, Readings),
  which selects the ELSE copy here; F375 models this arm under it.
- *Base CoM2 Flying.* The helper's `BaseUnits.flying` is the byte `LoadUnitsINI` fills from the
  template's `Flying` key (`Caster binary/F273.1e.reconstruction.md`, offset `BC`). Both modern
  builds offer the Flying control, which a roster card locks to that row, and the cast program's
  permanent record carries it, so a flying unit's Flight request is refused natively. This is also
  the user's ruling of 2026-09-23 (TASKS C04.M): "For a flying unit that has chaos channels flight,
  treat as if the enchantment is not checked."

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

Per question:

1. **Mind Storm on a Magic-Immune target — answered by F347
   (2026-09-23, Method B; `Caster binary/F347.evidence.md`), with a new open condition.** The unit-target tail
   (`$0053E65A`, reached for groups {4,13,14,16} and slots {5,68,89}) ends with a calculated
   `magicimmunity` test that writes `SPTHasImmunity` unless the spell's `NonMagic` byte is set. It
   fires for Mind Storm, Vertigo, Warp Creature and Weakness (CoM2 group 13, Warlord group 14) in
   both builds, and calculated `illusionimmunity` also refuses Vertigo and Mind Storm. But the tail
   runs only when `Immunitycheck(w)` is true: caster `w > 0`, or combat auto mode, or game option 8
   (the manual's "Targeting Aid", a naming lead). Otherwise nothing in `ValidUnitSpellTarget`
   refuses a Magic-Immune target. **Still open:** what each caller of `ValidUnitSpellTarget` does
   with a nonzero result, what `CombatSpellEffect` does with a Magic-Immune group-14 target when the
   tail did not run, and which side of `Immunitycheck` the calculator models, given that it has
   no caster identity, auto mode or option state. The last is a decision.
2. **Warp Creature's outcome domain — answered by F347.** `$40495C` is Delphi's `Random`, a
   full-period LCG, so `Random(3)` returns 0, 1 and 2. `WarpCreatureEffect` sets exactly one
   currently clear `BaseUnits.CombatEnchantmentFlags[6..8]`, and does nothing if all three are set.
   Neither the tail nor any supplied pre-tail arm that slot 89 executes tests realm, Chaos or unit
   kind. Admission reads the calculated `Units.EnchantmentFlags[6..8]` (all three set gives
   `SPTAlreadyHasBuff`); the effect uses the base combat layer.
3. **The calculated immunity bytes on the native record.** Measured on the cast path
   (2026-09-23, `selectUnitCastExecution` / `executeCastRequests`, High Men template 50):
   - a marked Undead (native) gives calculated `EncUndead` but no calculated
     `illusionImmunity`. The engine sets it in recalculation
     (`Caster binary/Units.RecalculateUnits.pas`:1645-1653); the calculator applies it at combat
     time (`Calculator/combat_effects.js` `applyUndeadImmunities`).
   - Warlord Hierophany (native) leaves calculated `illusionImmunity`/`magicImmunity` set. The
     script clears both on the calculated record in `UnitCalc.CAS`'s Hierophany block
     (`UnitCalc.CAS!NOEPIPHANY!-17..-11 "SETSTAT(U,AIllusionImmunity,0,0)" "SETSTAT(U,AMagicImmunity,0,0)"`); the calculator stripped them after the chain.
   - The migrated modern curse handlers read Magic Immunity from the permanent record
     (`Calculator/cast_execution.js`, `curseRefusedByImmunity(permanent, ...)`), so Warlord
     Hierophany followed by Black Sleep or Shatter on an innately Magic-Immune target is refused
     (measured), where the engine's calculated read would admit it under the manifest's order.
   - **C01.M.c (2026-09-23) put the first two on the calculated record**: `c:undead:immunities`
     (modern, $0059FBD0) and `d:hierophany:immunities` (Warlord, the `NOEPIPHANY` block). The third
     is F348's, done the same day: the modern C02 handler asks `modernUnitCurseImmunityRefusal`
     (the tail's T8/T9, then `$5C9C43`/`$5C9D2D`) of the calculated record. Under the
     `Immunitycheck` ruling (CLAUDE.md) the tail runs, so T9 refuses Warlord's group-14 Weakness on
     a calculated-Magic-Immune target, and that cell runs native.
4. **C03.M (2026-09-23, second attempt) migrated the three spells on this record.** Vertigo and
   Warp are decided by `CombatSpellEffect`'s guards whichever way `Immunitycheck` goes: the tail's
   T8/T9 refuse the same calculated immunities `$5C9C43`/`$5C9D2D` do, and no other guard's spell
   flag is set on these rows. The C03.M remainder (2026-09-23) applied the `Immunitycheck`
   ruling to Mind Storm: its handler asks `modernUnitCurseImmunityRefusal`, so T9 refuses the
   group-14 row on a calculated-Magic-Immune target and that cell runs native. Question 1's caller and
   `CombatSpellEffect` follow-up remains open.
