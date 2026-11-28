# INSTRUMENT: unit records of a modern version (CoM2 1.05.11, Warlord 1.5.12.9) computed by Caster.exe itself under CPU emulation, after stated units, wizards, a city, combat globals and spell requests. Read by whoever checks a modern port's stats or request outcomes against the game.
"""Run Caster.exe's own unit and spell routines over a stated engine state.

This executes the game's code, not a reconstruction of it, on the machine of
`tools/caster_machine.py` (which owns the binary's identity check, the virtual install of each
version's INI and .CAS files, and the post-startup cache). Every address below is a virtual
address in that one executable; TD32 names are the executable's own.

Records. `Units[i]` and `BaseUnits[i]` (1-based) are `unitT` records of stride $784 at
`[$709188] + $6426898 + i*$784` and `[$709188] + $1AC1798 + i*$784`; the unit count `Maxunits` is
the dword at `[$709188] + $1AC1F18` (`Units.RecalculateUnits.pas`, var section). Field names and
offsets are `tools/caster_record_layout.py`'s `unitT`, which the reconstruction validates.
`Wizards[w]` (0..13) is the corrected `WizardT` of that module at `[$709188] + w*$32997*8`
(`Units.RecalculateUnits.pas`, `Wizards`). `RecalculateUnits` copies each `BaseUnits[i]` into
`Units[i]` and recomputes it, so a stated field is written to `BaseUnits`, the persistent record.
`Cities[c]` (1-based) is a `CityT` of stride $7B8 at `[$709188] + $ADADC50 + c*$7B8`, counted by
`MaxCities` at `[$709188] + $ADAE404`; its fields are `caster_record_layout.py`'s `CITYT`
(`F827.evidence.md`). Tiles are `(plane, x, y)` with plane 1 or 2 (`@Map@ValidCoords` $5DAD10), and
the map and the tile tables are declared `[1..2, 1..200, 1..200]` (`F827.evidence.md`), so a tile
outside those bounds halts the spec.

Protocol (`run`), each step the game's own routine unless marked CONVENTION:
  1. The machine after startup (`caster_machine.boot_cached`).
  2. CONVENTION wizards: each stated wizard's `Retorts[k]`, `GlobalEnchantments[k]` and any other
     `WizardT` field are written into its record. Nothing else of a wizard is stated.
  2a. CONVENTION game data: the stated `GD.Maxwizards`, the highest player the wizard loops visit
     (startup leaves 0), each stated `GD.Events[k].startturn`, the turn event k began (0, none
     under way, after startup), each stated `GD.options[k]`, the game option a script's
     `SCORINGOPTION(k)` reads (F929 T8; 0 after startup), `GD.Climate`, which `CLIMATE()` reads, and
     `GD.CurrentTurn`, which `BASETURN()` and `OVERLANDTURN()` read (F929 T3, T6, T7; 0 after
     startup), are written. Nothing else of `GameDataType` is stated but "difficulty" (step 10).
  2b. CONVENTION master variables (CLAUDE.md, Rulings: in Warlord the master variables a script
     reads hold what their writers left in the sequence the Rulings state): `MASTER.CAS` defines
     each at startup (`TACTICALCOMBAT`, `COMBATTURN`, `COMBATACTIVESIDE`, `SNEAKATTACK`, the terrain
     flags and the global counts 0, as the game's load leaves them); each stated "master" value is
     written to its level-0 variable, and in Warlord `OVERLANDACTIVEPLAYER` is the strategic
     attacker, the combat's "attacker", unless stated (a Warlord spec without "combat" states it).
     A count the Rulings derive from the holders (`ETERNALNIGHTCOUNT`, `ICEAGECOUNT`) is stated,
     not derived from "wizards".
  3. CONVENTION map: the map is the zeroed one startup leaves, every tile `LandType` 0, ocean
     (`SharedConstants.pas` `LTOCean`), on which `@Game@Checkfordrowning` ($5F298C, run by
     `SpellEffect`) drowns a unit. Each stated tile's `LandType`, and `LTGrassland` (4) on every
     unit's tile, the city's tile and the combat tile that no tile states, is written where
     `@Map@IsNonlandTile` ($5DAAF8) reads it: `[$709188] + $13D6400 + plane*$249F00 + x*$2EE0 +
     y*$3C`, `GameDataType.Map[plane, x, y].LandType`. The plane sizes `PlaneSizeX`/`PlaneSizeY`
     read 0 after startup and are not stated, so `ValidCoords` refuses every tile. A tile's
     "river_direction", where stated, is its `Riverdirection` byte (`MapTileT +$14`), 1..4;
     unstated it reads 0, on which `GenerateCombatTerrain` calls `BoundErr` ($540EF5) for a River
     or River Start combat tile (F946.evidence.md).
     `@Vars@NodeAuraOn`, which `InitNodeAuraOn` fills only for a new or loaded game, reads 0, no
     aura, on every tile; CONVENTION each "node_auras" entry's `aura` is written to its tile's
     `NodeAuraOn[plane, x, y]`, the cell `RecalculateUnits` reads through `@Map@NodeAuraType`
     ($005A2671, F897.evidence.md): 1 Nature, 2 Sorcery, 3 Chaos.
  3a. With `city`, the city in slot 1, stated as `F827.evidence.md` (*What a harness must state for
     a city*) says: CONVENTION `MaxCities` := 1, as `@Game@Settlewith` increments it ($5F04AE);
     `@City@EmptyCitySlot(1)` ($534628), the game's empty record (every enchantment -1, buildings
     `1..Maxbuildings` 0); CONVENTION the stated `plane`, `x`, `y`, `Owner`, `Race` and `Buildings`
     are written to the record (`Settlewith` writes the first five, $5F0517..$5F0702; a building is
     present at 1, absent at 0, walls `BCityWalls` 37); `@Castercore@SetCityEnchantmentOwner(1,
     ce, owner)` ($643384) for each stated enchantment, the owning player (`>= 0`) where -1 is
     absent; CONVENTION any other stated `CityT` field ("fields", such as `Population`);
     CONVENTION `@City@refreshreplacedbuildings(1)` ($534E60), as a production step leaves the
     buildings (`F938.evidence.md`), so a building another replaces is 2; then
     `@City@ResetAllCityData` ($536FF0) and `@Map@RefreshCityNodeLairStatus`
     ($5D8D38), which `Settlewith` calls after founding ($5F089B..$5F08AF) and which writes
     `CityOn[plane, x, y]` := 1 for `@Map@cityontile`. Nothing else of a city is stated: no name
     but `EmptyCitySlot`'s, no population, queue or production. A unit on the city's tile is made by
     `NewUnit`, not by `@Units@Newunitfromcity`, so the `CreateUnit` script a city-built unit runs
     is not run (`F854.1.evidence.md`).
  4. Units, in spec order: `@Units@NewUnit(t, owner, plane, x, y)` ($596848; parameters
     `F273.1e.reconstruction.md`, *NewUnit entry*) copies template `t` of the `UNITS.INI` table
     `[$70A1C0]` into the next `BaseUnits` slot. CONVENTION: a unit without `type` takes the next
     slot, zeroed, as `NewUnit` counts it ($59685F). Then the unit's stated `record` fields are
     written to its `BaseUnits` record. CONVENTION: a unit's overland tile defaults to plane 1,
     x 10, y 10 (every unit on one tile).
  5. `@Combat@SetOutsideCombat(False)` ($5B9A6C): combat X, Y and plane -1, every unit's
     `incombat` and `laircontent` 0. After startup the combat plane reads 0, which `Iscombat`
     ($5B9C54) takes as in combat; this is the game's own routine for leaving combat.
  6. Overland requests, each: CONVENTION the records are recalculated first,
     `RecalculateUnits(False, -1, -1, -1)` ($599920), as the game keeps them current;
     `SpellTargetUnit^` (`[$70802C]`) is the target; CONVENTION `SpellHadEffect^` (`[$7096E4]`)
     is cleared, as the cast-start routine `@Spells@InitializeSpellCasting` does ($5BEF4A), whose
     remainder is not run; the admission is `@Spelltargeting@ValidUnitSpellTarget(w, u, sp)`
     ($53DB78), and a result other than `SPTValid` refuses the cast; an admitted cast runs
     `@Spells@SpellEffect(sp, w)` ($5C47E4). Which caller admits an overland target is not
     established (`F346.evidence.md`, *Spell-93 admission*): CONVENTION, the admission named.
  7. Without `combat`: `RecalculateUnits(False, -1, -1, -1)`, and the records are read.
  8. With `combat`, the end of the attacking stack's move (`@Renderui@ShowAnimation` arm 1,
     `F459.11.evidence.md` T2), which leaves the moving units on the combat tile; the spec puts
     on that tile whichever units take part: `@Map@RefreshUnitsOnMapStatus(True)` ($677DCD),
     which rebuilds the tile unit lists and writes each unit's `otherplanex`/`otherplaney`, and
     `RecalculateUnits(False, plane, x, y)` on the combat tile ($677DF2). The move's start tile
     is not stated, so its recalculation ($677E10) is not run. The combat tile defaults to the
     first unit's overland tile.
  9. Combat entry (`F459.1.evidence.md`, *Combat-entry schedule*). CONVENTION combat X, Y and
     plane are written as `@Preparecombat@Movetocombat` writes them ($594583..$594597), and the
     attacker and defender players to `[$7092AC]^` and `[$70A22C]^` as
     `@Preparecombat@nonlaircombat` writes them ($5942BC, $594343), with the attacker's
     `Diplomacy[defender]` hostile (`Hostility` 2) and holding no treaty (`Treaty` 0), CLAUDE.md's
     Ruling, which its stops B and C read ($5943D4, $594487); its stops are not run, and a spec
     its first stop or its city store contradicts halts: attacker and
     defender equal (Stop A, $594354), or a city on the combat tile not owned by the defender
     ($594315). One side is player 0, the human, whose click this is (`F459.8.evidence.md`,
     *Which half-turn holds the click*); a spec without one halts. Then the game's own
     `@Preparecombat@ContinueAttacking` ($5946F4): `CombatInitialize` ($594D4C) whole (the clear
     of the combat enchantments, `CombatCity` and the city's combat-state seeds, the Sky Fires
     schedules, `CombatNode`, `InitIncombatStatus`'s `incombat`, which admits the units on the
     combat tile, a recalculation, the combat skills and the EnterCombat script), then, the
     battle not being strategic, `ContinueAttacking2(True)` and `@Combat@Normalcombat` ($5BE6C8):
     the combat terrain, the combat city, `CombatUnitStartingPosition`'s squares, moves,
     ammunition, mana and charges, and `RecalculateUnits(True, -1, -1, -1)`. A run in which
     `Normalcombat` does not store `CD.Turn` 1 ($5BE6FF) halts. CONVENTION: each stated wall
     segment's state ("wall_states", `CD.Wallstate[i]`, i in 1..12, which `GenerateCombatCity`
     leaves 1 for an intact wall; 2 is a segment Wall Crusher, Disrupt or Cracks Call damaged) is
     written after combat entry, as damage the walls took in the combat; so is each stated square
     of the combat map ("terrain", `CD.Terrain[x, y]` keyed "x,y", x and y in 1..29), the kinds
     CLAUDE.md's Warlord terrain Ruling states over the map `GenerateCombatTerrain` made. The EnterCombat script is
     `MODDING.INI`'s `EnterCombat` (`[$70A260]^`, $6352D6..$6352FA); CoM2's is comment-only.
     CONVENTION, CLAUDE.md's Ruling that the battle is tactical combat: the script's own test of
     it, Warlord `EnterCombat.CAS~"MASTERVARSET TACTICALCOMBAT = TACTICALCOMBAT + 1"`, is taken as
     true. The condition is evaluated as written (`@Scripts@EvaluateBoolean` $58347C, the `IF`
     handler's) and its result replaced by 1 on return; the script's other reads are untouched,
     and every later test of tactical combat reads the `TACTICALCOMBAT` switch the script raises.
     A script with no such test runs unchanged; a test found other than once halts. Warlord's
     outcomes hashed from the turn, the combat tile and the unit's index are *Warlord scripts*'.
 10. The half-turns before the click (CLAUDE.md, Rulings: in CoM2 and Warlord the half-turns are
     made by `CombatEndTurn`): player 0's, then the other side's, then the click's, player 0's.
     Round 1 opens with the defender's half-turn and each `@Combat@CombatEndTurn` ($5BB9DC) starts the
     other side's (`F459.8.evidence.md`), so with player 0 the attacker a first one starts its
     earlier half-turn, and with player 0 the defender round 1's is it; two more start the other
     side's and the click's. Each `CombatEndTurn` is followed by the `@Combat@CETProcess`
     phases ($5BD2AC), one call per frame as `@Ui@ProcessUI` makes them while
     `CD.CombatEndPhase > 0` (`F459.10.evidence.md`), until the phase returns to 0. CLAUDE.md,
     Rulings (Damage Taken, the damage the unit has at the click): `CombatEndTurn`'s Dark Force
     damage ($5BCBB0) is not dealt; the call is skipped. A phase that fires sets a trigger, or
     moves a vortex, and returns without advancing; its damage or healing and its advance are made
     by an animation (`F459.10c.evidence.md`), which the instrument does
     not run. CLAUDE.md, Rulings: a phase before the click that would deal damage or heal is taken
     as not firing. So `CD.CombatEndPhase` is advanced in place of the call where the phase's gate
     admits its effect: phase 2 (`NofVortex[i] >= VortexCounter`, $5BD3A1), 3 (side i's Gate of
     Hades and `HadesID < Maxunits`, $5BD3FB, $5BD420), 5 (side i's Call Lightning and
     `Callligcounter > 0`, $5BD8CA, $5BD8E6) and 7 (`Skyfire[3 - i, j] = Turn`, $5BDDF7), with i
     `CGADEnemy`; and phases 4 and 8, whose gates read routines (`fortress`, the `FortLigScript`,
     `ValidHealingAuraTarget`), are called, and where one returns without advancing its trigger
     (`FortressLightningTrigger`, `HealingAuraTrigger`) is cleared, phase 4's `SpellTargetUnit`,
     `SpellTargetX` and `SpellTargetY` are restored, and the phase is advanced. Another phase that
     does not advance halts, naming it. Phase 4 reads `GD.Difficulty` (GD+0, 1..9, $5BD6EF) for
     a computer defender, which startup leaves 0: the spec states it as "difficulty". Unstated,
     CONVENTION with no city on the combat tile it reads 1 for that call and 0 again after it:
     the phase's next test, `c > 0` ($5BD71D), fails before the product is read. Unstated with a
     city, the run halts there. Nothing the half-turns' units did is run:
     CONVENTION each unit's stated "square" (`cox`, `coy`; unstated, the square
     `CombatUnitStartingPosition` gave it) and each side's stated combat enchantments, the combat
     state `[$70969C]^`, side s (`CGDefender` 1, `CGAttacker` 2) element k at
     `+ s*$190 - $190 + (k-1)*4` (`Units.RecalculateUnits.pas`, `inferred_CombatStateT`), are
     written at the start of player 0's earlier half-turn, before any combat request, followed,
     where any is stated, by `RecalculateUnits(True, -1, -1, -1)`, the call a move's ($6774EF)
     and a cast's ($5CBBDC) tails make. The combat requests (step 11) are cast in their
     half-turns, each in spec order: in player 0's earlier half-turn those player 0 casts on a
     unit of its own (a globals-frame combat enchantment states a target of its caster's side);
     in the other side's those its players cast; and in the click's those player 0 casts on
     another player's unit. In Warlord each `CombatEndTurn` runs `CombatEndTurn.CAS` before its
     reset of the side whose turn starts (`$5BBABF`, CLAUDE.md, Rulings), under the conventions of
     *Warlord scripts*.
 11. Combat requests, each: `TargetIndex` (`[$70802C]^`) is the target and the casting player
     `[$7084BC]^` the caster wizard (`@Spells@MainCaster` $5C328C returns it when nonnegative);
     CONVENTION `SpellHadEffect^` is cleared, as `@Spells@InitializeCombatSpellcasting` does at
     $5CC4BB, whose remainder (cost, skill) is not run; without the clear `CombatSpellEffect`
     returns at once ($5C9AE1); the admission is `@Spelltargeting@ValidCombatSpellTarget(sp,
     cox, coy)` ($53C754) on the target's square, and a result other than `SPTValid` refuses the
     cast; an admitted cast runs `@Spells@CombatSpellEffect(sp)` ($5C9AAC), whose tail runs the
     combat spell script and `RecalculateUnits(True, -1, -1, -1)` itself. A spell
     `@Spelltargeting@UntargetedSpell` ($53D6E0) calls untargeted, a combat global among them,
     has no target screen (`@Ui@ProcessUI` hands it to `CastSpell`, $6E05FB..$6E0613): CONVENTION
     `TargetIndex` is -1 and its admission is `SPTValid`.
 12. CONVENTION, CLAUDE.md's Damage Taken Ruling (the damage is received after the combat-start
     passes and before the click, and healing before the click does not reduce it): each unit's
     stated "click_record" fields are written to its `BaseUnits` record, followed, where any is
     stated, by `RecalculateUnits(True, -1, -1, -1)`, the call that closes the attack that dealt
     it ($5B3E4F). Then the records are read.

Admission. CONVENTION, CLAUDE.md's Ruling that a unit-targeted spell's immunity screen runs:
`@Spelltargeting@Immunitycheck(w)` ($53C714) returns True at its entry, so the target screens'
immunity tail runs whoever casts (`F347.evidence.md`).

Spec conventions that hold for the whole run, from the first unit made (`unhook(spec=False)`
keeps them for a caller that runs more of the game on the machine, as the attack oracle does):
  "received", [[unit index, kind, value]] (CLAUDE.md, Rulings: received holy bonus and resistance
      to all): CONVENTION after each `BuildAuraTable`'s clear of `AuraCount` ($5976D9), the
      entries the off-card providers' `AddtoAuraTable` calls ($5973A4) append to an empty table:
      each positive value under its kind (1 Holy Bonus, 3 Prayermaster), on the unit's overland
      tile, with the unit's owner as its owner; `AuraCount` the number of entries. A unit not yet
      made is skipped.
  "island", [player] (CLAUDE.md, Rulings: the Wind Walking ally): CONVENTION where
      `InitIncombatStatus` reaches its participation pass on a water tile ($594ABD), each stated
      player's side has an island (`CD.DefenderIsland`, `CD.Attackerisland`, the stores a Wind
      Walking unit of that side makes, $594894, $594906).

Draws. Every `@System@Random` ($40495C) call during a request or the combat's own passes is
answered by the instrument, and `RandSeed` does not advance, except inside
`@Combatterrain@GenerateCombatTerrain` ($53FD28..$541BE2), which reseeds `RandSeed` from the
combat tile and restores it before returning (`F459.3.evidence.md` and `F459.5.evidence.md`,
*RNG*): its draws are the game's own generator's. In a request, a draw whose caller is
`@Units@ResistanceRoll` ($595CEC, which returns `max(Random(10) + 1 - resistance, 0)`,
`CoM2 binary - resolution helpers.md`) is answered with its top face, `range - 1`: CONVENTION,
the modern counterpart of the DOS Ruling that a curse landed; whether any face lands is still the
routine's own arithmetic. Every other draw of a request takes the request's next `draws` value.
In the combat's own passes (steps 9 and 10), CONVENTION:
  - `CombatEndTurn`'s Terror roll (its `ResistanceRoll`, returning to $5BC741) takes face 0, and
    that `ResistanceRoll` returns 0, the CoM2 Ruling that every Terror cower roll before the click
    is resisted: face 0 alone leaves a positive margin, a cower, for a unit whose resistance is
    below 1. Its caller passes `fate` False (`push 0` before $5BC73C), so the roll draws once,
    and reads the result only by `test eax,eax; jle` ($5BC741), skipping the cower's stores,
    `combatmovesleft := 0` ($5BC769) and `combatattacksdone := 2` ($5BC797);
  - phase 1's `Callligcounter := Random(3) + 3` ($5BD355) takes face 0: only Call Lightning's
    bolts read the counter, and they do not fire;
  - phase 6's `Random(2) = 1` ($5BDA68) takes face 0 for a unit whose `PandoraBoxBudget` is
    below 30, where the conjunction's next test fails whatever the face;
  - `SetCallLightningtarget`'s target draw ($5B1088), which only phase 4's fortress lightning
    makes before the click, takes face 0: the lightning does not fire, and its target is restored;
  - every other draw takes the next value of the combat's "draws".
A draw with no value left halts, naming its caller; so does a draw outside a request and these
passes. Warlord's `EnterCombat.CAS` draws none. Warlord's first-turn combat-map blocks,
`UnitCalc.CAS!NOTSNEAKATTACK!+2..+280 ": more rocks in the hill :" "NEXT X;"`, draw `RND` when a
terrain switch the script raises from its `GETTERRAIN`/`CLIMATE` reads is set (a hill, volcano,
chaos node, river, wet, frozen or corrupted combat tile), each a square's rewrite; such a draw is
answered on its line by `FIRST_TURN_DRAWS`, with the face that rewrites nothing (CLAUDE.md,
Rulings: the Warlord terrain Ruling takes the rewrites to leave each card's square the stated
kind, and no other square is read). A line the table does not settle halts. Warlord's
`CombatEndTurn.CAS` draws are *Warlord scripts*'.

Warlord scripts. The `.CAS` files are the game's own, loaded by `GameInitialize`; a spec's
"scripts" replaces some before the load (below). Before a run relies on a script's lines,
`Loadscript`'s compaction (`tools/caster_scripts.py`) of the file it loaded is checked to be the
text it loaded, and the running script's position (`[$1A6CFB10 + 4*level]`, in the script
`[$1A6CFA04]`) is read as a line of that file. The sites are named by CAS citations
(`CET_DRAWS`, `EC_FORCED`, `EC_HASHES`, `EC_UNREACHABLE`), resolved against the shipped files;
a script set keeps every line where it was, so they hold for a cut script too.
  - CLAUDE.md, Rulings: each `CombatEndTurn`'s `CombatEndTurn.CAS` run (`MODDING.INI`
    `CombatEndTurn`, `[$7086A8]^`) executes no `DEALCOMBATDAMAGE` and no `COMBATHEAL`: the arm's
    `@Combat@Dealdamage` call ($58B4FC, two pushed arguments) or `@Combat@Combatheal` call
    ($58C7BA, one) is skipped, its arguments popped, and the arm runs on to the statement loop
    ($58B501, $58C7BF); the arguments, the `RND`s among them, are evaluated as written.
  - CLAUDE.md, Rulings: each `RND` draw of that run (`@System@Random` returning to the `RND` arm,
    $5840AD) is answered on its line by `CET_DRAWS`, with the face that stores nothing; each
    entry gives why. Freezing Rain's `FREEZE=RND(2)` takes the unit's `BaseUnits`
    `EnchantmentFlags[EncFrozen]`, the value its next statement rewrites, and halts where that is
    neither 0 nor 1. A line the table does not settle, and an `RND` the shipped script holds on a
    line it does not cover, halts.
  - CLAUDE.md, Rulings: `EnterCombat.CAS`'s outcomes hashed from the turn, the combat tile and the
    unit's index are stated. The storm's tests, and the `IF (RE<CONFUSE)` and `IF (RE<STOP)` of
    Great Unbinding's Confusion and Time Stop's Stasis (`EC_FORCED`), are evaluated as written
    and their results replaced by 0 on return (`EvaluateBoolean`, as above): the storm's Hurricane
    is stated by the Hurricane holders, its Call Lightning stores nothing (user, 2026-11-22), and
    the Confusion and the Stasis are not drawn. Each other
    hash (`EC_HASHES`) is the spec's "hashes" value, written in place of the value its assignment
    computed (the assignment arm's `SetNumVar(name, a, b, lv)`, $58A7D4, receives `a` = the value,
    `b` = 1), so the script's own tests read it; a per-unit hash is stated by the unit index of
    the loop's `U`. An assignment reached with no value stated, or a value the expression cannot
    take, halts. The strategic-combat Death Reckoning blocks (`EC_UNREACHABLE`) halt if reached.
    A hash the shipped script reads on a line no table covers halts.
  - "scripts", {file: "empty" | {"keep": [extent, ...]}} (Warlord only): the script set the run
    uses, so a partial port can be compared with the game. Each named file is replaced in the
    virtual install before startup (`caster_machine.game_files`; the machine of each set is
    booted once and cached): "empty" by a file of no bytes, "keep" by the file with every other
    line cut. An extent is [first, last] (1-based lines), a label name (its line to the line
    before the next label) or "(head)". A cut line keeps only its comment characters, so lines
    and `Loadscript`'s states stay where they were, and it executes nothing: control flows through
    it to the next kept line, and a label on it is not registered. The kept lines' own control
    flow is the script's: a run of cut lines that closes a `{`, `FOR` or `LOOP` it does not open,
    or leaves one open, halts, and so does a kept `GOTO` whose label's line is cut (keep a label's
    line alone to keep a jump to it). `tools/caster_scripts.py` states the cut exactly.

A halted run (a Delphi range or overflow error, an unimplemented import, an unanswered draw)
reports its message and the call chain instead of records.

Usage:
    python tools/caster_oracle.py --version com2_1.05.11|com2_warlord_1.5.12.9 spec.json|- [--all-fields]

A JSON list of specs runs as a batch; each spec starts from the post-startup machine of its script
set.

Spec (JSON; integers may be "0x.." strings; enchantment, retort and spell ids are the
executable's, which are the INI and MASTER.CAS numbers):
    {"wizards": {"0": {"retorts": {"4": 1}, "global_enchantments": {"30": 1},
                       "fields": {"Mana": 100}}},
     "tiles": [{"plane": 1, "x": 10, "y": 10, "land_type": 4, "ore_type": 3}],
     "node_auras": [{"plane": 1, "x": 10, "y": 10, "aura": 1}],
     "city": {"owner": 1, "race": 0, "plane": 1, "x": 10, "y": 10,
              "buildings": {"37": 1}, "enchantments": {"9": 1}, "fields": {"Population": 1000}},
     "units": [{"type": 150 | "Spearmen", "owner": 0, "plane": 1, "x": 10, "y": 10,
                "record": {"experience": 120, "level": 3, "OverlandEnchantmentFlags": {"40": 1}},
                "square": [3, 4], "click_record": {"Totaldamage": 2}}],
     "difficulty": 3,
     "game": {"Maxwizards": 3, "Events[5].startturn": 1, "options[36]": 1, "Climate": 3,
              "CurrentTurn": 1},
     "master": {"OVERLANDACTIVEPLAYER": 0},
     "scripts": {"EnterCombat.CAS": "empty", "UnitCalcPre.CAS": {"keep": [[1, 81], [829, 1915]]}},
     "hashes": {"dice": {"0": 95}, "souls_chaos": 1},
     "combat": {"attacker": 0, "defender": 1, "plane": 1, "x": 10, "y": 10,
                "enchantments": {"attacker": {"8": 1}, "defender": {}},
                "wall_states": {"1": 2}, "draws": [1]},
     "requests": [{"spell": 126 | "Holy Armor", "target": 0, "caster": 0,
                   "stage": "overland" | "combat", "draws": [2], "destroyed_web": true}]}
A unit index is its position in "units"; its slot is reported. A type name must name one
`UNITS.INI` template only (several races share names such as Shaman). A record field names a
`caster_record_layout.UNITT` field; an array field takes {1-based index: value}. The city's
"owner" and "race" are required; its tile defaults to the combat tile, else to the first unit's;
"buildings" maps a building id (1..Maxbuildings) to its state, "enchantments" a city enchantment
id (1..100) to its owning player, "fields" any other `caster_record_layout.CITYT` field to its
value. A tile's "ore_type", where stated, is its `OreType`, and its "river_direction" its
`Riverdirection`. "game" names `Maxwizards` (0..13), `Events[k].startturn` (k in 1..100), `options[k]` (k in
1..100, a byte), `Climate` (a byte) and `CurrentTurn`. "master" names a `MASTER.CAS` variable.
"hashes" names an `EC_HASHES` outcome: a number, or {unit index: number} for one that depends on
the unit. "square" and "click_record" need "combat"; "click_record" is a
"record" written at step 12. A "destroyed_web" request states, after a Web cast that left the
target a web, what `CombatEndTurn`'s web burn leaves once the web is destroyed ($5BC48A..$5BC5D2;
the calculator's convention for its Webbed control, `state_destroyed_web`,
native/caster/requests.c): `BaseUnits` `webleft` 0, then the burn's call's
`RecalculateUnits(True, -1, -1, -1)` ($5BC9DA).

Output: {"version", "protocol": [steps], "casts": [{"spell", "name", "stage", "target",
"admission", "refused", "draws", "target_base_writes"}], "combat_draws", "units": [{"slot", "calculated": {...},
"base": {...}}], "city"}. "city", with a stated city, is its record after the run (`Buildings`
nonzero, `Enchantments` above -1) and, with `combat`, `CombatCity` and the returns of
`@Combat@HasWall` ($5B40AC) and `@Combat@HasWallOfFire` ($5B403C), which read the combat tile's
city. "combat_draws" lists each draw of steps 9 and 10 with its answer and caller. "admission" is the admission routine's return and "refused" its `SPT` name. An admitted
cast can still write nothing (`CombatSpellEffect`'s own immunity gates, $5C9B3B..), which
"target_base_writes", the target's `BaseUnits` fields the cast changed as [before, after], shows.
A record shows every field that is not a PLACEHOLDER; an array shows its nonzero elements.
Without --all-fields, "base" shows only the fields that differ from "calculated".

Requires: pip install unicorn pefile capstone (measured with unicorn 2.1.4).
"""
import argparse
import hashlib
import json
import os
import re
import struct
import sys

from unicorn.x86_const import (UC_X86_REG_EAX, UC_X86_REG_EBP, UC_X86_REG_ECX, UC_X86_REG_EDX,
                               UC_X86_REG_ESP, UC_X86_REG_EIP)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import caster_machine  # noqa: E402
import caster_record_layout as layout  # noqa: E402
import caster_scripts as cs  # noqa: E402

VERSIONS = sorted(caster_machine.FILE_SETS)
WARLORD = 'com2_warlord_1.5.12.9'

GD = 0x709188                  # pointer to the runtime data block
MAXUNITS = 0x1AC1F18
BASEUNITS = 0x1AC1798          # element-zero displacement; record i at + i*STRIDE
UNITS = 0x6426898
STRIDE = 0x784
MAXUNITSLOTS = 40000
TEMPLATES = 0x70A1C0           # pointer to the UNITS.INI template table, t in 0..400
TEMPLATE_MAX = 400
WIZARD_STRIDE = layout.WIZARD_SIZE
WIZARDS = 14

# Pointer globals: each holds the address of the value.
P_ATTACKER = 0x7092AC
P_DEFENDER = 0x70A22C
P_TARGET = 0x70802C            # SpellTargetUnit / TargetIndex
P_CASTER = 0x7084BC
P_HAD_EFFECT = 0x7096E4        # @Vars@SpellHadEffect, a byte
P_COMBAT_X = 0x7089E4
P_COMBAT_Y = 0x7086D8
P_COMBAT_PLANE = 0x708324
P_COMBAT_STATE = 0x70969C
P_ENTER_COMBAT = 0x70A260      # the EnterCombat script's name (MODDING.INI), stored at $6352FA
SIDE_STRIDE = 0x190
SIDES = {'defender': 1, 'attacker': 2}
COMBAT_ENCHANTMENTS = 100

P_COMBAT_CITY = 0x709F14      # @Vars@CombatCity
P_MAXBUILDINGS = 0x709518      # @Vars@Maxbuildings

MAXCITIES = 0xADAE404
CITIES = 0xADADC50             # element-zero displacement; city c at + c*CITY_STRIDE
CITY_STRIDE = layout.CITY_SIZE
CITY_SLOT = 1
CITY_ENCHANTMENTS = 100

# The `GameDataType` fields "game" states (step 2a), at GD + their compiled offset.
GD_MAXWIZARDS = layout.GAMEDATA_COMPILED['Maxwizards']     # a byte
GD_EVENTS = layout.GAMEDATA_COMPILED['Events']             # `Events[1..100]`, `startturn` first
EVENT_STRIDE = layout.COMPILED_SIZES['Event']
EVENTS = 100
EVENT_FIELD = re.compile(r'Events\[(\d+)\]\.startturn')
GD_OPTIONS = layout.GAMEDATA_COMPILED['options']           # `options[1..100]`, a byte each
OPTION_FIELD = re.compile(r'options\[(\d+)\]')
GD_CLIMATE = layout.GAMEDATA_COMPILED['Climate']           # a byte
GD_CURRENT_TURN = layout.GAMEDATA_COMPILED['CurrentTurn']  # a dword

# The combat state `CD` (`[$70969C]^`) fields steps 9 and 10 read (`F459.8.evidence.md`,
# `F459.10.evidence.md`), and `GD.Difficulty`, GD+0, a byte (`$5BD6EF`).
CD_TURN = 0x44DC               # dword, := 1 by `Normalcombat` ($5BE6FF)
CD_ATTACKERTURN = 0x44E4       # byte, flipped by `CombatEndTurn` ($5BBA1E)
CD_END_PHASE = 0x4520          # dword `CombatEndPhase`, := 1 by `CombatEndTurn` ($5BCBE4)
CD_WALLSTATE = layout.COMBATDATA_COMPILED['Wallstate']   # `Wallstate[1..12]`, dwords
CD_TERRAIN = layout.COMBATDATA_COMPILED['Terrain']       # `Terrain[1..29, 1..29]`, dwords, x major
WALL_SEGMENTS = 12
# The fields the gates of the phases that would deal damage or heal read (`F459.10.evidence.md`).
CD_HADES_ID = 0x4524
CD_CALLLIG_COUNTER = 0x4530
CD_VORTEX_COUNTER = 0x4534
CD_NOF_VORTEX = 0x4538         # NofVortex[s] at + s*4, s in 1..2
CD_SKYFIRE = 0x458C            # Skyfire[s, k] at + 12*s + 4*k, s in 1..2, k in 1..3
CG_GATE_OF_HADES = 14
CG_CALL_LIGHTNING = 1
# The pointer cells of the phases' triggers and of the target `SetCallLightningtarget` stores.
P_FORTRESS_LIGHTNING_TRIGGER = 0x7098F4
P_HEALING_AURA_TRIGGER = 0x709ADC
P_SPELL_TARGET_X = 0x7085B8
P_SPELL_TARGET_Y = 0x7082F8
DIFFICULTY = 0x0
DIFFICULTIES = range(1, 10)    # `AILightningMultiplier[1..9]`, range-checked at $5BD6F3
END_PHASE_CALLS = 20           # bound on `CETProcess` calls per `CombatEndTurn`; each advances
# `GenerateCombatTerrain`'s span, from its entry to its one `ret`, after `Loadseed` ($541BDA).
TERRAIN_RET = 0x541BE2
# Draws of the combat's own passes answered by CONVENTION (the module docstring, *Draws*): the
# return address of the `Random` call, or of the `ResistanceRoll` call for the Terror roll.
TERROR_ROLL_RETURN = 0x5BC741  # `CombatEndTurn`'s `ResistanceRoll` call at $5BC73C
AURA_CLEARED = 0x5976DB        # `BuildAuraTable`, after `AuraCount := 0` at $5976D9
P_AURA_COUNT = 0x707FA8
P_AURA_TABLE = 0x709BF4        # `array[1..10000] of {plane, x, y, kind, value, owner}`, dwords
AURA_STRIDE = 0x18
PARTICIPATION_PASS = 0x594ABD  # `InitIncombatStatus`'s water test before its participation pass
CD_ISLAND = {'defender': layout.COMBATDATA_COMPILED['DefenderIsland'],
             'attacker': layout.COMBATDATA_COMPILED['Attackerisland']}
CALLLIG_RETURN = 0x5BD35A      # phase 1, `Random(3)` at $5BD355
LIGHTNING_TARGET_RETURN = 0x5B108D  # `SetCallLightningtarget`'s `Random(j)` at $5B1088
DARK_FORCE_CALL = 0x5BCBB0     # `CombatEndTurn`'s `Dealdamage(j, 0, 0, 1, 0)` of a Dark Force unit:
                               # `push 1; push 0` ($5BCBA5), the 5-byte call, then $5BCBB5
PANDORA_RETURN = 0x5BDA6D      # phase 6, `Random(2)` at $5BDA68; the unit `i` is CETProcess's [ebp-8]
PANDORA_MIN = 30               # `PandoraBoxBudget >= 30` ($5BDA98)

SPT_VALID = 0
PLANES = (1, 2)                # `@Map@ValidCoords` $5DAD10
MAP_SIDE = 200                 # `Map`, `CityOn`: [1..2, 1..200, 1..200] (`F827.evidence.md`)
DEFAULT_TILE = (1, 10, 10)     # plane, x, y
MAP = 0x13D6400                # LandType of tile (plane, x, y) at + plane*MAP_PLANE + x*MAP_X + y*MAP_Y
MAP_PLANE, MAP_X, MAP_Y = 0x249F00, 0x2EE0, 0x3C
LT_GRASSLAND = 4
# `MapTileT.Riverdirection`, the index of `@Sharedconstants@Dirx`/`Diry` (`array[1..4]`), which
# `GenerateCombatTerrain` reads range-checked for a River or River Start combat tile ($540EF0,
# F946.evidence.md).
RIVER_DIRECTIONS = range(1, 5)
# `@Vars@NodeAuraOn[plane, x, y]`, a dword at [cell] + plane*$27100 + x*$320 + y*4 - $27424
# (`@Map@NodeAuraType`, $005D94CD..$005D94F0, F897.evidence.md T1).
NODE_AURA_CELL = 0x7093B8
NODE_AURA_PLANE, NODE_AURA_X, NODE_AURA_Y, NODE_AURA_BIAS = 0x27100, 0x320, 4, 0x27424
NODE_AURAS = (-1, 0, 1, 2, 3)  # `InitNodeAuraOn`'s -1 off a node, and the three realms (F897)

# The script interpreter (`@Scripts@GetNext` $5826B0, `@Scripts@RunScript` $582C14): the loaded
# scripts are records of stride $5C from `[$708234]`, script j (1-based) at + (j-1)*$5C, its text
# at the pointer + $54 and its length at + $58; the running script's index is at $1A6CFA04, the
# call level at $1A8EFC20 and the level's text position at $1A6CFB10 + level*4.
P_SCRIPTS = 0x708234
P_SCRIPT_COUNT = 0x708A88
SCRIPT_STRIDE = 0x5C
CURRENT_SCRIPT, SCRIPT_LEVEL, SCRIPT_POSITION = 0x1A6CFA04, 0x1A8EFC20, 0x1A6CFB10
# `@Scripts@EvaluateBoolean` ($58347C), the IF handler's condition (its one call, `@Scripts@Run`
# $58A4CE): `mov esp,ebp` after `sete al` ($5834C8), its result in AL.
EVALUATE_BOOLEAN_RESULT = 0x5834CB
# Warlord `EnterCombat.CAS~"MASTERVARSET TACTICALCOMBAT = TACTICALCOMBAT + 1"`, the script's test
# of whether the battle is tactical.
TACTICAL_TEST = b'(SCORINGOPTION(SStrategicCombat)=0) %AND ( (A=0) %OR (D=0) ) THEN'

# Warlord's `EnterCombat.CAS`, `CombatEndTurn.CAS` and `UnitCalc.CAS` (the module docstring, *Draws*
# and *Warlord scripts*).
P_COMBAT_END_TURN = 0x7086A8   # the CombatEndTurn script's name (MODDING.INI), RunScript at $5BBABF
P_UNIT_RECALCULATE = 0x708F68  # the UnitRecalculate script's name (MODDING.INI), RunScript at $5A65D7
RND_RETURN = 0x5840AD          # `EvaluateExpression`'s `RND` arm, after `Random` at $5840A8 (F929 T1)
# The `DEALCOMBATDAMAGE` arm's `Dealdamage` call, two arguments pushed (F930 T2), and the
# `COMBATHEAL` arm's `Combatheal` call, one (F930 T5); each arm then jumps to the statement loop.
DEALCOMBATDAMAGE_CALL, DEALCOMBATDAMAGE_NEXT, DEALCOMBATDAMAGE_ARGS = 0x58B4FC, 0x58B501, 8
COMBATHEAL_CALL, COMBATHEAL_NEXT, COMBATHEAL_ARGS = 0x58C7BA, 0x58C7BF, 4
ASSIGNMENT_RETURN = 0x58A7D9   # the assignment arm's `SetNumVar(name, a, b, lv)` at $58A7D4 (F854.3d T6)
SET_NUM_VAR = 0x589820         # `@Scripts@SetNumVar`: name eax, a edx, b ecx
MASTER_LEVEL = 0               # MASTER.CAS's variables (`F854.3d.evidence.md`: varc 742, all Lv 0)
MAX_OPTIONS = 100              # `GD.options[1..100]`, a byte each (F929 T8)

# `CombatEndTurn.CAS`'s draws, each answered so that it stores nothing (CLAUDE.md, Rulings: "Each of
# its `RND` draws is taken to store nothing"): the cited lines, the face, and why that face stores
# nothing. A range names every line of it that holds an `RND`, each of which must hold `form`.
FROZEN = 'frozen'
CET_DRAWS = [
    ('CombatEndTurn.CAS~"MAZELUCK=RND(4);"', 1, None,
     'MAZELUCK is read by the Fairy Maze clear, `IF (MAZELUCK=3)`, and set, `IF (MAZELUCK>0) THEN '
     '{ GOTO`: face 1 makes neither store'),
    ('CombatEndTurn.CAS!NOTABULARASA!-134..-3 "IF (RND(3)=0)" "IF (RND(3)=0)"', 1,
     'IF (RND(3)=0) THEN { SETCOMBATGLOBAL(W,',
     'each Tabula Rasa clear is made on face 0 only'),
    ('CombatEndTurn.CAS!NOTTOUCHLAVA!-17 "PERCENT=(RND(100));"', 99, None,
     'a lava attack roll: face 99 misses (`< (HIT+1)`, HIT 60), and the damage is not dealt'),
    ('CombatEndTurn.CAS!NOTTOUCHLAVA!-7 "PERCENT=(RND(100));"', 0, None,
     'a lava defense roll, reached only after a hit: face 0 blocks, and the damage is not dealt'),
    ('CombatEndTurn.CAS!NOTTRAPTILE!-64 "PERCENT=(RND(100));"', 99, None,
     "an attacker's trap attack roll: face 99 misses, so DAMAGE stays 0 and the trap's Trapped "
     'and Enabler stores, under `IF (DAMAGE>0)`, are not made'),
    ('CombatEndTurn.CAS!NOTTRAPTILE!-54 "PERCENT=(RND(100));"', 0, None,
     "an attacker's trap defense roll, reached only after a hit: face 0 blocks"),
    ('CombatEndTurn.CAS!NOTTRAPTILE!-26 "PERCENT=(RND(100));"', 99, None,
     "a defender's trap attack roll: face 99 misses, as for the attacker's"),
    ('CombatEndTurn.CAS!NOTTRAPTILE!-16 "PERCENT=(RND(100));"', 0, None,
     "a defender's trap defense roll: face 0 blocks"),
    ('CombatEndTurn.CAS~"RADIATE=1+RND(10);"', 0, None,
     'the corruption roll feeds only a `GOTO` and the damage, which is not dealt: no face stores'),
    ('CombatEndTurn.CAS!NOFREEZINGRAIN!-25 "PERCENT=(RND(100));"', 99, None,
     'a Freezing Rain attack roll: face 99 misses, and the damage is not dealt'),
    ('CombatEndTurn.CAS!NOFREEZINGRAIN!-15 "PERCENT=(RND(100));"', 0, None,
     'a Freezing Rain defense roll, reached only after a hit: face 0 blocks'),
    ('CombatEndTurn.CAS~"FREEZE=RND(2);"', FROZEN, None,
     "Freezing Rain's Frozen: `SETENCHANTMENTFLAG(U,EncFrozen,1,FREEZE)` writes `ord(FREEZE <> 0)` "
     "to the unit's `BaseUnits` flag (F854.3a E20), so the face is the flag's value, 0 or 1"),
    ('CombatEndTurn.CAS~"DDAMAGE=RND(4)+1;"', 0, None,
     "Death Reckoning's undead damage, which is not dealt: no face stores"),
    ('CombatEndTurn.CAS~"IF ( RND(100) < 13 )"', 99, None,
     "Death Reckoning's Soul Flay or Weakness is stored below 13: face 99 stores neither"),
    ('CombatEndTurn.CAS~"%AND ((RND(5))>2)"', 0, None, "the sorcery node's swamp to grass: above 2"),
    ('CombatEndTurn.CAS~"%AND ((RND(5))>0)"', 0, None, "the sorcery node's centre to swamp: above 0"),
    ('CombatEndTurn.CAS~"%AND ((RND(5))=0)"', 4, None, "the sorcery node's swamp to centre: 0"),
    ('CombatEndTurn.CAS~"%AND ((RND(5))<2)"', 4, None, "the sorcery node's grass to swamp: below 2"),
]

# `UnitCalc.CAS`'s first-turn combat-map draws (`UnitCalc.CAS!NOTSNEAKATTACK!` up to
# `UnitCalc.CAS!NOTCORRUPTTILE!`), each a square's rewrite. CLAUDE.md, Rulings (the Warlord terrain
# Ruling): the rewrites are taken to leave each card's square the stated kind, and no other square
# is read, so no face changes what the click reads; each draw takes the face that rewrites
# nothing, and the stated squares are written over the map it leaves (step 9). As `CET_DRAWS`.
FIRST_TURN_DRAWS = [
    ('UnitCalc.CAS!NOTHILL!-26..-17 "EROSION=RND(5);" "EROSION=RND(5);"', 1, 'EROSION=RND(5);',
     "the hill's rock: `IF (EROSION=0)` stores on face 0 only"),
    ('UnitCalc.CAS!NOTRIVER!-29..-18 "EROSION=RND(3);" "EROSION=RND(3);"', 2, 'EROSION=RND(3);',
     "the river's swamp: `IF (EROSION<SWAMP)`, SWAMP 1 or 2, stores below 2"),
    ('UnitCalc.CAS!NOTWETGRASS!-22..-11 "EROSION=RND(3);" "EROSION=RND(3);"', 2, 'EROSION=RND(3);',
     "the wet grassland's swamp: `IF (EROSION<1)` stores on face 0 only"),
    ('UnitCalc.CAS!NOTICYSEA!-11 "GLACIR=RND(10);"', 0, None,
     "the icy sea's glaciers: face 9 stores a mountain and faces 6 to 8 ice"),
    ('UnitCalc.CAS!CORRUPTROCKDEPLOYMENTZONE!-2 "IF (RND(3)=0)"', 1, None,
     "the corrupted tile's rock: stored on face 0 only"),
    ('UnitCalc.CAS!CORRUPTSANDDEPLOYMENTZONE!-2 "IF (RND(4)=0)"', 1, None,
     "the corrupted tile's desert: stored on face 0 only"),
]

# `EnterCombat.CAS`'s outcomes hashed from the turn, the combat tile and the unit's index (CLAUDE.md,
# Rulings: stated as the random-outcome Ruling states a draw). Forced: the hash's assignment and
# its tests, each test taken as false, so that the outcome stores nothing; and why.
EC_FORCED = [
    ('EnterCombat.CAS~"STORM=100 * %F("',
     'EnterCombat.CAS!NOWETMODIFY!-19..-6 "IF (STORM<20) THEN {" "IF (STORM<2) THEN {"',
     "the storm stores nothing: its Hurricane is stated by the Hurricane holders (CLAUDE.md, "
     "Rulings), and its Call Lightning, which Warlord does not offer, by no control (user, "
     "2026-11-22)"),
    ('EnterCombat.CAS!NOGREATUNBINDING!-8 "CONFUSE=4+%I(10*%F(TILESUM*U/10));"',
     'EnterCombat.CAS!NOGREATUNBINDING!-4 "IF (RE<CONFUSE) THEN {"',
     "Great Unbinding's Confusion is taken as not drawn (CLAUDE.md, Rulings)"),
    ('EnterCombat.CAS!NOGREATUNBINDINGLAIR!-8 "CONFUSE=4+%I(10*%F(TILESUM*U/10));"',
     'EnterCombat.CAS!NOGREATUNBINDINGLAIR!-4 "IF (RE<CONFUSE) THEN {"',
     "Great Unbinding's Confusion in a lair, likewise"),
    ('EnterCombat.CAS~"STOP=7+%I(10*%F(TILESUM*U/10));"', 'EnterCombat.CAS~"IF (RE<STOP) THEN {"',
     "Time Stop's Stasis is taken as not drawn (CLAUDE.md, Rulings)"),
]
# Stated: the spec's "hashes" names each outcome's value, which replaces what the assignment
# computed; the script's own tests then read it. (name, the assignment, its variable, the values
# the expression can take, whether it depends on the unit.)
EC_HASHES = [
    ('souls_chaos', 'EnterCombat.CAS!NOTSOULCHAOSNODE!-15 "CG=%R( 3 * %F( NODESUM/3 ) );"', 'CG',
     (0, 2), False),
    ('souls_nature', 'EnterCombat.CAS!NOTSOULNATURENODE!-11 "CG=%R( 2 * %F( NODESUM/2 ) );"',
     'CG', (0, 1), False),
    ('souls_sorcery', 'EnterCombat.CAS!NOTSOULSORCERYNODE!-15 "CG=%R( 3 * %F( NODESUM/3 ) );"',
     'CG', (0, 2), False),
    ('dice', 'EnterCombat.CAS!GODSARENOTGAMBLERS!-18 "DICE=%I(100*%F(TILESUM*U/100));"', 'DICE',
     (0, 99), True),
    ('witch', 'EnterCombat.CAS~"LUCK=%I((100/4)*%F(TILESUM*U/100));"', 'LUCK', (0, 24), True),
    ('moon', 'EnterCombat.CAS~"LUCK=%I((100/8)*%F(TILESUM*U/100));"', 'LUCK', (0, 12), True),
    ('chessboard_cg', 'EnterCombat.CAS~"CG=%I((100/7)*%F(TILESUM*U/100));"', 'CG', (0, 14), True),
    ('chessboard_buff', 'EnterCombat.CAS~"BUFF=%I((100/25)*%F(TILESUM*U/100));"', 'BUFF', (0, 3),
     True),
    ('node_buff', 'EnterCombat.CAS~"BUFF=%I((100/25)*%F(NODESUM*U/100));"', 'BUFF', (0, 3), True),
    ('dice_lair', 'EnterCombat.CAS!GODSARENOTGAMBLERSLAIR!-18 "DICE=%I(100*%F(TILESUM*U/100));"',
     'DICE', (0, 99), True),
]
# Unreachable: the strategic-combat Death Reckoning blocks, behind `IF (TACTICALCOMBAT>0)`, which
# the tactical-combat Ruling makes true; a test or an assignment in them halts.
EC_UNREACHABLE = [
    'EnterCombat.CAS!NOTSTRATEGICCOMBAT!-50..-2 "IF (HASGLOBAL(OPPONENT,GEDeathReckoning)=0)" '
    '"!NODEATHRECKONING!"',
    'EnterCombat.CAS!NOTSTRATEGICCOMBATLAIR!-50..-2 "IF (HASGLOBAL(OPPONENT,GEDeathReckoning)=0)" '
    '"!NODEATHRECKONINGLAIR!"',
]
HASH_WORDS = re.compile(r'\b(?:TILESUM|NODESUM|STORM)\b')
HASH_DEFINITIONS = re.compile(r'^\s*(?:TILESUM|NODESUM)=|^\s*DEBUGLOG\b')

UNIT_FIELDS = {n: (o, s, c) for n, o, s, c in layout.flatten(layout.UNITT)}
WIZARD_FIELDS = {n: (o, s, c) for n, o, s, c in layout.wizard_flat()}
CITY_FIELDS = {n: (o, s, c) for n, o, s, c in layout.flatten(layout.CITYT)}


def num(v):
    return int(v, 0) if isinstance(v, str) else int(v)


def signed32(v):
    return struct.unpack('<i', struct.pack('<I', v & 0xFFFFFFFF))[0]


# Warlord's scripts (the module docstring, *Warlord scripts*) --------------------------------------

_SITES = {}


def warlord_sites():
    """The site tables resolved to lines of the shipped scripts, checked to cover every `RND` of
    `CombatEndTurn.CAS` and `UnitCalc.CAS` and every read of a hash in `EnterCombat.CAS`."""
    if _SITES:
        return _SITES
    lines = lambda c: range(cs.resolve(c)[0], cs.resolve(c)[1] + 1)  # noqa: E731
    def settled(name, table):
        code = cs.code_by_line(cs.Script(name, cs.shipped(name)), True)
        draws = {}
        for citation, face, form, why in table:
            for line in lines(citation):
                if 'RND(' not in code[line - 1]:
                    continue
                if form and form not in ' '.join(code[line - 1].split()):
                    raise SystemExit(f'{citation}: line {line} does not hold "{form}"')
                draws[line] = (face, citation, why)
        for line, text in enumerate(code, 1):
            if text.count('RND(') != (1 if line in draws else 0):
                raise SystemExit(f'{name} line {line}: an RND site the oracle does not settle')
        return draws
    draws = settled('CombatEndTurn.CAS', CET_DRAWS)
    first_turn = settled('UnitCalc.CAS', FIRST_TURN_DRAWS)
    ec_code = cs.code_by_line(cs.Script('EnterCombat.CAS', cs.shipped('EnterCombat.CAS')), True)
    forced, hashes, unreachable, covered = {}, {}, {}, set()
    for assignment, tests, why in EC_FORCED:
        covered.update(lines(assignment))
        for line in lines(tests):
            if re.search(r'\bIF\b', ec_code[line - 1]):
                forced[line] = (tests, why)
                covered.add(line)
    for name, citation, var, values, per_unit in EC_HASHES:
        line = cs.resolve(citation)[0]
        hashes[line] = (name, var, values, per_unit, citation)
        covered.add(line)
    for citation in EC_UNREACHABLE:
        for line in lines(citation):
            unreachable[line] = citation
            covered.add(line)
    for line, text in enumerate(ec_code, 1):
        if HASH_WORDS.search(text) and not HASH_DEFINITIONS.search(text) and line not in covered:
            raise SystemExit(f'EnterCombat.CAS line {line}: a hashed outcome the oracle does not '
                             'settle')
    _SITES.update(draws=draws, first_turn=first_turn, forced=forced, hashes=hashes,
                  unreachable=unreachable)
    return _SITES


class LoadedScript:
    """A script the game loaded: its record index and the model of the file it loaded."""

    def __init__(self, m, name):
        self.name = name
        rec = m.u32(P_SCRIPTS)
        found = [j for j in range(1, m.i32(m.u32(P_SCRIPT_COUNT)) + 1)
                 if raw_script_name(m, rec, j) == self.name]
        if len(found) != 1:
            raise SystemExit(f'{len(found)} loaded scripts are named {self.name!r}')
        self.index = found[0]
        src = m.win.files[caster_machine.resolve('\\'.join((caster_machine.GAME_DIR, 'data',
                                                            self.name + '.cas')))]
        self.model = cs.Script(self.name, src)
        base = rec + (self.index - 1) * SCRIPT_STRIDE
        if self.model.text != m.read(m.u32(base + 0x54), m.i32(base + 0x58)):
            raise SystemExit(f'{self.name}: the compaction model is not the text Loadscript loaded')

    def line(self, m):
        """The file line the running script's position is on, where this script runs."""
        if m.i32(CURRENT_SCRIPT) != self.index:
            return None
        return self.model.line_at(m.i32(SCRIPT_POSITION + 4 * m.i32(SCRIPT_LEVEL)))


def raw_script_name(m, rec, j):
    raw = m.read(rec + (j - 1) * SCRIPT_STRIDE, 32)
    return raw[1:1 + raw[0]].decode('latin-1')


def warlord_scripts(m):
    warlord_sites()
    named = lambda cell: caster_machine.wstr(m, m.u32(m.u32(cell)))  # noqa: E731
    return {'EnterCombat': LoadedScript(m, named(P_ENTER_COMBAT)),
            'CombatEndTurn': LoadedScript(m, named(P_COMBAT_END_TURN)),
            'UnitCalc': LoadedScript(m, named(P_UNIT_RECALCULATE))}


def script_key(scripts):
    """A script set's identity: each replaced file's name and digest."""
    return tuple(sorted((n, hashlib.sha256(b).hexdigest()) for n, b in (scripts or {}).items()))


def spec_scripts(spec, version):
    """The spec's "scripts" (`tools/caster_scripts.py`), which only Warlord states."""
    if not spec.get('scripts'):
        return {}
    if version != WARLORD:
        raise SystemExit(f'"scripts" states a Warlord script set, not one of {version}')
    return cs.script_set(spec)


def check_tile(t, what):
    plane, x, y = t
    if plane not in PLANES or not (1 <= x <= MAP_SIDE and 1 <= y <= MAP_SIDE):
        raise SystemExit(f'{what}: tile {t} is outside planes {PLANES} x 1..{MAP_SIDE} x 1..{MAP_SIDE}')
    return t


# Records ----------------------------------------------------------------------------------------

def read_field(m, base, name):
    off, size, count = UNIT_FIELDS[name]
    raw = m.read(base + off, size * count)
    if size == 31:                           # str30: a Delphi short string
        return raw[1:1 + raw[0]].decode('latin-1')
    if size == 1:
        fmt = 'b' if name.rsplit('.', 1)[-1] in layout.UNITT_SHORTINT else 'B'
    elif size == 2:
        fmt = 'H' if name in layout.UNITT_WORD else 'h'
    else:
        fmt = 'i'
    vals = struct.unpack('<%d%s' % (count, fmt), raw)
    if count == 1:
        return vals[0]
    return {k + 1: v for k, v in enumerate(vals) if v}


def read_record(m, base):
    return {n: read_field(m, base, n) for n in UNIT_FIELDS if not n.endswith('PLACEHOLDER')}


def write_fields(m, base, fields, table, what):
    for name, value in fields.items():
        if name not in table:
            raise SystemExit(f'{what}: no field {name!r}')
        off, size, count = table[name]
        if size not in (1, 2, 4):
            raise SystemExit(f'{what}: field {name!r} is not a number')
        items = value.items() if isinstance(value, dict) else [(1, value)]
        if count > 1 and not isinstance(value, dict):
            raise SystemExit(f'{what}: field {name!r} is an array; state {{index: value}}')
        for k, v in items:
            k, v = num(k), num(v)
            if not 1 <= k <= count:
                raise SystemExit(f'{what}: {name}[{k}] is outside 1..{count}')
            if not -(1 << (8 * size - 1)) <= v < (1 << (8 * size)):
                raise SystemExit(f'{what}: {name} = {v} does not fit {size} bytes')
            m.write(base + off + (k - 1) * size, (v & ((1 << (8 * size)) - 1)).to_bytes(size, 'little'))


# The run ----------------------------------------------------------------------------------------

class Oracle:
    def __init__(self, m, version):
        self.m = m
        self.version = version
        self.scripts = warlord_scripts(m) if version == WARLORD else {}
        self.gd = m.u32(GD)
        self.trace = []
        self.cast = None
        self.casts = []
        self.passes = None          # the combat's own draws while steps 9 and 10 run, else None
        self.combat_draws = []
        self.native = False         # inside `GenerateCombatTerrain`: the game's own generator
        self.entering = False
        rr_va, _fo, rr_len, _mod = m.sym.procs['@Units@ResistanceRoll']
        self.resistance_roll = (rr_va, rr_va + rr_len)
        self.random_hook = m.hook_code(m.sym.addr('@System@Random'), self.random)
        self.terror_resisted_hook = m.hook_code(TERROR_ROLL_RETURN, self.terror_resisted)
        self.immunitycheck_hook = m.hook_code(m.sym.addr('@Spelltargeting@Immunitycheck'),
                                              self.immunitycheck_true)
        self.spec_hooks = []
        self.slots_by_index = {}
        self.cet = None             # the CombatEndTurn script, while a `CombatEndTurn` runs

    # globals
    def g(self, pointer):
        return self.m.u32(pointer)

    def set_global(self, pointer, value):
        self.m.w32(self.g(pointer), value)

    def base(self, slot):
        return self.gd + BASEUNITS + slot * STRIDE

    def units(self, slot):
        return self.gd + UNITS + slot * STRIDE

    def maxunits(self):
        return self.m.i32(self.gd + MAXUNITS)

    def cd(self, off, size=4):
        raw = self.m.read(self.g(P_COMBAT_STATE) + off, size)
        return int.from_bytes(raw, 'little', signed=True)

    def call(self, name, **kw):
        def signed(v):
            return [signed(x) for x in v] if isinstance(v, list) else \
                struct.unpack('<i', struct.pack('<I', v & 0xFFFFFFFF))[0]
        self.trace.append(name if not kw else '%s(%s)' % (name, ', '.join(
            '%s=%s' % (k, signed(v)) for k, v in kw.items())))
        return self.m.call(name, **kw)

    def unhook(self, spec=True):
        """Remove the hooks `__init__` adds, and with `spec` those of the spec's conventions."""
        self.m.uc.hook_del(self.random_hook)
        self.m.uc.hook_del(self.terror_resisted_hook)
        self.m.uc.hook_del(self.immunitycheck_hook)
        if spec:
            for h in self.spec_hooks:
                self.m.uc.hook_del(h)
            self.spec_hooks = []

    # the spec's conventions (the module docstring)
    def received(self, uc, *a):
        m = self.m
        table = m.u32(P_AURA_TABLE)
        n = 0
        for index, kind, value in self.spec['received']:
            slot = self.slots_by_index.get(index)
            if slot is None or slot > self.maxunits() or value <= 0:
                continue
            b = self.base(slot)
            entry = [read_field(m, b, 'plane'), read_field(m, b, 'overlandx'),
                     read_field(m, b, 'overlandy'), kind, value,
                     read_field(m, self.units(slot), 'owner')]
            n += 1
            for j, v in enumerate(entry):
                m.w32(table + (n - 1) * AURA_STRIDE + 4 * j, v)
        m.w32(m.u32(P_AURA_COUNT), n)

    def island(self, uc, *a):
        cd = self.g(P_COMBAT_STATE)
        for player in self.spec['island']:
            for cell, pointer in (('defender', P_DEFENDER), ('attacker', P_ATTACKER)):
                if self.m.i32(self.g(pointer)) == player:
                    self.m.write(cd + CD_ISLAND[cell], b'')

    # draws
    def terror_resisted(self, uc, addr, size, user):
        """The Terror roll's `ResistanceRoll` returns 0 (the module docstring, *Draws*)."""
        uc.reg_write(UC_X86_REG_EAX, 0)

    def immunitycheck_true(self, uc, addr, size, user):
        """`Immunitycheck(w)` returns True (the module docstring, *Admission*)."""
        esp = uc.reg_read(UC_X86_REG_ESP)
        uc.reg_write(UC_X86_REG_EAX, (uc.reg_read(UC_X86_REG_EAX) & ~0xFF) | 1)
        uc.reg_write(UC_X86_REG_ESP, esp + 4)
        uc.reg_write(UC_X86_REG_EIP, self.m.u32(esp))

    def random(self, uc, addr, size, user):
        m = self.m
        if self.native:
            return
        esp = uc.reg_read(UC_X86_REG_ESP)
        ret = m.u32(esp)
        rng = uc.reg_read(UC_X86_REG_EAX)
        site = m.sym.name(ret)
        in_roll = self.resistance_roll[0] <= ret < self.resistance_roll[1]
        cast, value, why = self.cast, None, ''
        cet_line = self.cet.line(m) if self.cet and ret == RND_RETURN else None
        uc_line = (self.scripts['UnitCalc'].line(m)
                   if self.scripts and ret == RND_RETURN and cet_line is None else None)
        if cast is not None:
            stated, log, whose = cast['_draws'], cast['draws'], 'the request'
            if in_roll:
                value = rng - 1
        elif self.passes is not None:
            stated, log, whose = self.passes, self.combat_draws, 'the combat'
            ebp = uc.reg_read(UC_X86_REG_EBP)
            if cet_line is not None:
                value, why = self.cet_draw(cet_line, rng)
                if value is None:
                    uc.emu_stop()
                    return
            elif uc_line is not None:
                value, why = self.first_turn_draw(uc_line, rng)
                if value is None:
                    uc.emu_stop()
                    return
            elif in_roll and m.u32(ebp + 4) == TERROR_ROLL_RETURN:
                value, why = 0, ' (Terror roll resisted)'
            elif ret == CALLLIG_RETURN:
                value, why = 0, ' (Callligcounter)'
            elif ret == LIGHTNING_TARGET_RETURN:
                value, why = 0, ' (the fortress lightning, not firing)'
            elif ret == PANDORA_RETURN and read_field(
                    m, self.base(m.i32(ebp - 8)), 'PandoraBoxBudget') < PANDORA_MIN:
                value, why = 0, ' (PandoraBoxBudget below 30)'
        else:
            m.halt = f'Random({rng}) outside a request and the combat\'s passes, called from {site}'
            uc.emu_stop()
            return
        if value is None:
            if not stated:
                m.halt = f'Random({rng}) at {site}' + (
                    ' during combat entry' if self.entering else '') + \
                    f': {whose} states no draw for it'
                uc.emu_stop()
                return
            value = stated.pop(0)
            if not 0 <= value < rng:
                m.halt = f'stated draw {value} is outside Random({rng}) at {site}'
                uc.emu_stop()
                return
        log.append(f'Random({rng})={value}<-{site}{why}')
        uc.reg_write(UC_X86_REG_EAX, value)
        uc.reg_write(UC_X86_REG_ESP, esp + 4)
        uc.reg_write(UC_X86_REG_EIP, ret)

    # Warlord's scripts (the module docstring, *Warlord scripts*)
    def cet_draw(self, line, rng):
        """The face of the `CombatEndTurn.CAS` draw on `line` that stores nothing, and its note;
        (None, '') after setting the halt where none is settled."""
        m = self.m
        site = _SITES['draws'].get(line)
        if site is None:
            m.halt = f'CombatEndTurn.CAS line {line}: an RND the oracle does not settle'
            return None, ''
        face, citation, _why = site
        if face == FROZEN:
            level = m.i32(SCRIPT_LEVEL)
            u = cs.int_var(m, 'U', level)
            flag = cs.int_var(m, 'EncFrozen', MASTER_LEVEL)
            face = read_field(m, self.base(u), 'EnchantmentFlags').get(flag, 0)
            if face not in (0, 1):
                m.halt = (f'{citation}: unit {u} holds EnchantmentFlags[{flag}] = {face}, which no '
                          'face of RND(2) leaves unchanged')
                return None, ''
        if not 0 <= face < rng:
            m.halt = f'{citation}: face {face} is outside RND({rng})'
            return None, ''
        return face, f' (RULING CombatEndTurn.CAS line {line}, stores nothing: {citation})'

    def first_turn_draw(self, line, rng):
        """The face of the `UnitCalc.CAS` first-turn draw on `line` that rewrites nothing
        (`FIRST_TURN_DRAWS`), and its note; (None, '') after setting the halt where none is
        settled."""
        site = _SITES['first_turn'].get(line)
        if site is None:
            self.m.halt = f'UnitCalc.CAS line {line}: an RND the oracle does not settle'
            return None, ''
        face, citation, _why = site
        if not 0 <= face < rng:
            self.m.halt = f'{citation}: face {face} is outside RND({rng})'
            return None, ''
        return face, f' (RULING UnitCalc.CAS line {line}, rewrites nothing: {citation})'

    def script_statement_skipped(self, what, next_eip, args):
        """A hook skipping the `DEALCOMBATDAMAGE` or `COMBATHEAL` statement's call while
        `CombatEndTurn.CAS` runs it (CLAUDE.md, Rulings: taken as not executed)."""
        def hook(uc, addr, size, user):
            line = self.cet.line(self.m) if self.cet else None
            if line is None:
                return
            self.trace.append(f'RULING CombatEndTurn.CAS line {line}: {what}(unit '
                              f'{uc.reg_read(UC_X86_REG_EAX)}, {signed32(uc.reg_read(UC_X86_REG_EDX))}, '
                              f'...) not executed')
            uc.reg_write(UC_X86_REG_ESP, uc.reg_read(UC_X86_REG_ESP) + args)
            uc.reg_write(UC_X86_REG_EIP, next_eip)
        return hook

    def enter_combat_sites(self):
        """The hooks of `EnterCombat.CAS`'s hashed outcomes (EC_FORCED, EC_HASHES,
        EC_UNREACHABLE), for the run of combat entry."""
        m, ec = self.m, self.scripts['EnterCombat']
        sites, pending = _SITES, []
        stated = self.spec.get('hashes') or {}

        def unreachable(uc, line):
            m.halt = (f'{sites["unreachable"][line]} (line {line}) was reached, which the '
                      'tactical-combat Ruling makes unreachable')
            uc.emu_stop()

        def entry(uc, addr, size, user):
            line = ec.line(m)
            if line in sites['unreachable']:
                unreachable(uc, line)
            pending.append(sites['forced'].get(line) and line)

        def result(uc, addr, size, user):
            line = pending.pop()
            if line:
                eax = uc.reg_read(UC_X86_REG_EAX)
                uc.reg_write(UC_X86_REG_EAX, eax & ~0xFF)
                self.trace.append(f'RULING EnterCombat.CAS line {line}: evaluated {eax & 0xFF}, '
                                  f'taken as 0: {sites["forced"][line][1]}')

        def assignment(uc, addr, size, user):
            if m.u32(uc.reg_read(UC_X86_REG_ESP)) != ASSIGNMENT_RETURN:
                return
            line = ec.line(m)
            if line in sites['unreachable']:
                unreachable(uc, line)
                return
            site = sites['hashes'].get(line)
            if site is None:
                return
            name, var, (lo, hi), per_unit, citation = site
            raw = m.read(uc.reg_read(UC_X86_REG_EAX), 32)
            if raw[1:1 + raw[0]].decode('latin-1').upper() != var:
                return
            computed = (signed32(uc.reg_read(UC_X86_REG_EDX)), signed32(uc.reg_read(UC_X86_REG_ECX)))
            value, whose = stated.get(name), ''
            if isinstance(value, dict) and not per_unit:
                m.halt = f'hashes: "{name}" does not depend on the unit; state a number'
                uc.emu_stop()
                return
            if isinstance(value, dict):
                slot = cs.int_var(m, 'U', m.i32(SCRIPT_LEVEL))
                index = {s: k for k, s in self.slots_by_index.items()}.get(slot)
                whose = f' for unit {index} (slot {slot})'
                value = {num(k): v for k, v in value.items()}.get(index)
            if value is None:
                m.halt = f'hashes: {citation} (line {line}) is reached{whose}; state "{name}"'
                uc.emu_stop()
                return
            value = num(value)
            if not lo <= value <= hi:
                m.halt = f'hashes: "{name}" {value}{whose} is outside {lo}..{hi}'
                uc.emu_stop()
                return
            uc.reg_write(UC_X86_REG_EDX, value & 0xFFFFFFFF)
            uc.reg_write(UC_X86_REG_ECX, 1)
            self.trace.append(f'CONVENTION EnterCombat.CAS line {line}: {var} := {value}{whose}, '
                              f'stated (the game computed {computed[0]}/{computed[1]})')
        return [m.hook_code(m.sym.addr('@Scripts@EvaluateBoolean'), entry),
                m.hook_code(EVALUATE_BOOLEAN_RESULT, result),
                m.hook_code(SET_NUM_VAR, assignment)]

    def master(self, spec):
        """Step 2b: the stated master variables, and Warlord's OVERLANDACTIVEPLAYER."""
        stated = {k.upper(): num(v) for k, v in (spec.get('master') or {}).items()}
        if self.version == WARLORD and 'OVERLANDACTIVEPLAYER' not in stated:
            if not spec.get('combat'):
                raise SystemExit('Warlord: OVERLANDACTIVEPLAYER is the strategic attacker\'s '
                                 'player (CLAUDE.md, Rulings); without "combat", state it in "master"')
            stated['OVERLANDACTIVEPLAYER'] = num(spec['combat']['attacker'])
        for name, v in stated.items():
            if not cs.find_var(self.m, name, MASTER_LEVEL):
                raise SystemExit(f'master: MASTER.CAS defines no {name}')
            cs.set_num_var(self.m, name, MASTER_LEVEL, v)
        if stated:
            self.trace.append(f'CONVENTION master variables {stated}')

    # steps
    def wizards(self, spec):
        for w, st in (spec or {}).items():
            w = num(w)
            if not 0 <= w < WIZARDS:
                raise SystemExit(f'wizard {w} is outside 0..{WIZARDS - 1}')
            base = self.gd + w * WIZARD_STRIDE
            fields = dict(st.get('fields', {}))
            for key, name in (('retorts', 'Retorts'), ('global_enchantments', 'GlobalEnchantments')):
                if key in st:
                    if name in fields:
                        raise SystemExit(f'wizard {w}: {name} is stated twice')
                    fields[name] = st[key]
            write_fields(self.m, base, fields, WIZARD_FIELDS, f'wizard {w}')
            self.trace.append(f'CONVENTION wizard {w}: {sorted(fields)}')

    def game(self, st):
        """Step 2a."""
        for name, v in (st or {}).items():
            v = num(v)
            event = EVENT_FIELD.fullmatch(name)
            option = OPTION_FIELD.fullmatch(name)
            if name == 'Maxwizards':
                if not 0 <= v < WIZARDS:
                    raise SystemExit(f'game: Maxwizards {v} is outside 0..{WIZARDS - 1}')
                self.m.write(self.gd + GD_MAXWIZARDS, bytes([v]))
            elif event and 1 <= int(event.group(1)) <= EVENTS:
                self.m.w32(self.gd + GD_EVENTS + (int(event.group(1)) - 1) * EVENT_STRIDE,
                           v & 0xFFFFFFFF)
            elif option and 1 <= int(option.group(1)) <= MAX_OPTIONS and 0 <= v <= 255:
                self.m.write(self.gd + GD_OPTIONS + int(option.group(1)) - 1, bytes([v]))
            elif name == 'Climate' and 0 <= v <= 255:
                self.m.write(self.gd + GD_CLIMATE, bytes([v]))
            elif name == 'CurrentTurn':
                self.m.w32(self.gd + GD_CURRENT_TURN, v & 0xFFFFFFFF)
            else:
                raise SystemExit(f'game: no field {name!r} = {v}; Maxwizards, Events[k].startturn '
                                 f'(k in 1..{EVENTS}), options[k] (k in 1..{MAX_OPTIONS}, a byte), '
                                 'Climate (a byte) or CurrentTurn')
        if st:
            self.trace.append(f'CONVENTION game data: {st}')

    def template(self, t):
        if isinstance(t, str) and not t.lower().startswith('0x'):
            table = self.g(TEMPLATES)
            hits = []
            for k in range(TEMPLATE_MAX + 1):
                raw = self.m.read(table + k * STRIDE, 31)
                if raw[1:1 + raw[0]].decode('latin-1').lower() == t.lower():
                    hits.append(k)
            if len(hits) != 1:
                raise SystemExit(f'UNITS.INI templates named {t!r}: {hits}; state the type number')
            return hits[0]
        t = num(t)
        if not 0 <= t <= TEMPLATE_MAX:
            raise SystemExit(f'type {t} is outside 0..{TEMPLATE_MAX}')
        return t

    def make_units(self, units, first=0):
        """`first`: the spec index of `units[0]`."""
        slots = []
        for k, u in enumerate(units):
            owner, plane = num(u.get('owner', 0)), num(u.get('plane', DEFAULT_TILE[0]))
            x, y = num(u.get('x', DEFAULT_TILE[1])), num(u.get('y', DEFAULT_TILE[2]))
            if u.get('type') is not None:
                t = self.template(u['type'])
                self.call('@Units@NewUnit', eax=t, edx=owner, ecx=plane, stack=[x, y])
                slot = self.maxunits()
            else:
                slot = self.maxunits() + 1
                if slot > MAXUNITSLOTS:
                    raise SystemExit('no unit slot is left')
                self.m.w32(self.gd + MAXUNITS, slot)
                self.m.write(self.base(slot), bytes(STRIDE))
                write_fields(self.m, self.base(slot), {'owner': owner, 'plane': plane,
                                                       'overlandx': x, 'overlandy': y},
                             UNIT_FIELDS, f'unit {k}')
                self.trace.append(f'CONVENTION unit {k}: zeroed record in slot {slot}')
            if u.get('record'):
                write_fields(self.m, self.base(slot), u['record'], UNIT_FIELDS, f'unit {k}')
                self.trace.append(f'unit {k} (slot {slot}): stated {sorted(u["record"])}')
            slots.append(slot)
            self.slots_by_index[first + k] = slot
        return slots

    def spell(self, s):
        table = self.m.win.ini['spells.ini']
        if isinstance(s, str) and not s.lower().startswith('0x'):
            hits = [int(k) for k, sec in table.items() if k.isdigit() and
                    sec.get('name', '').lower() == s.lower()]
            if len(hits) != 1:
                raise SystemExit(f'spells.ini names {s!r} {len(hits)} times')
            return hits[0], s
        s = num(s)
        if str(s) not in table:
            raise SystemExit(f'spells.ini has no spell [{s}]')
        return s, table[str(s)].get('name', '')

    def request(self, k, r, slots, stage):
        sp, name = self.spell(r['spell'])
        target = num(r['target'])
        if not 0 <= target < len(slots):
            raise SystemExit(f'request {k}: target {target} is not a unit')
        caster = num(r['caster'])
        u = slots[target]
        self.cast = cast = {'spell': sp, 'name': name, 'stage': stage, 'target': target,
                            'admission': None, 'refused': None, 'draws': [],
                            '_draws': [num(v) for v in r.get('draws', [])]}
        self.casts.append(cast)
        self.set_global(P_TARGET, u)
        self.m.write(self.g(P_HAD_EFFECT), b'\0')
        before = read_record(self.m, self.base(u))
        if stage == 'overland':
            res = self.call('@Spelltargeting@ValidUnitSpellTarget', eax=caster, edx=u, ecx=sp)
        else:
            self.set_global(P_CASTER, caster)
            if self.call('@Spelltargeting@UntargetedSpell', eax=sp) & 0xFF:
                self.set_global(P_TARGET, -1 & 0xFFFFFFFF)
                res = SPT_VALID
            else:
                res = self.call('@Spelltargeting@ValidCombatSpellTarget', eax=sp,
                                edx=self.m.i32(self.base(u) + UNIT_FIELDS['cox'][0]),
                                ecx=self.m.i32(self.base(u) + UNIT_FIELDS['coy'][0]))
        res = struct.unpack('<i', struct.pack('<I', res))[0]
        cast['admission'] = res
        if res != SPT_VALID:
            cast['refused'] = SPT_NAMES.get(res, res)
        elif stage == 'overland':
            self.call('@Spells@SpellEffect', eax=sp, edx=caster)
        else:
            self.call('@Spells@CombatSpellEffect', eax=sp)
            if r.get('destroyed_web') and read_field(self.m, self.base(u), 'webleft') > 0:
                write_fields(self.m, self.base(u), {'webleft': 0}, UNIT_FIELDS, f'request {k}')
                self.recalculate(True)
        after = read_record(self.m, self.base(u))
        cast['target_base_writes'] = {f: [before[f], after[f]] for f in before if before[f] != after[f]}
        if cast['_draws']:
            raise SystemExit(f'request {k}: {len(cast["_draws"])} stated draws were not drawn')
        del cast['_draws']
        self.cast = None

    def recalculate(self, com):
        self.call('@Units@RecalculateUnits', eax=int(com), edx=-1, ecx=-1, stack=[-1 & 0xFFFFFFFF])

    def combat_state(self, enchantments):
        state = self.g(P_COMBAT_STATE)
        for side, table in (enchantments or {}).items():
            if side not in SIDES:
                raise SystemExit(f'combat enchantments: no side {side!r}; {sorted(SIDES)}')
            for kk, v in table.items():
                kk = num(kk)
                if not 1 <= kk <= COMBAT_ENCHANTMENTS:
                    raise SystemExit(f'combat enchantment {kk} is outside 1..{COMBAT_ENCHANTMENTS}')
                self.m.w32(state + SIDES[side] * SIDE_STRIDE - SIDE_STRIDE + (kk - 1) * 4, num(v))

    def enter_combat(self, spec, units, slots):
        """Steps 8 and 9: the end of the move, and combat entry."""
        m, c = self.m, spec['combat']
        plane, x, y = num(c['plane']), num(c['x']), num(c['y'])
        attacker, defender = num(c['attacker']), num(c['defender'])
        if attacker == defender:
            raise SystemExit(f'combat: attacker and defender are both player {attacker}; '
                             '`nonlaircombat` cancels the attack (Stop A, $594354)')
        if 0 not in (attacker, defender):
            raise SystemExit('combat: neither side is player 0, so no click is made '
                             '(`F459.8.evidence.md`, *Which half-turn holds the click*)')
        city = spec.get('city')
        if city is not None and (num(city['plane']), num(city['x']), num(city['y'])) == \
                (plane, x, y) and num(city['owner']) != defender:
            raise SystemExit(f'combat: the city on the combat tile is player {num(city["owner"])}\'s; '
                             f'`nonlaircombat` makes its owner the defender ($594315), not {defender}')
        self.call('@Map@RefreshUnitsOnMapStatus', eax=1)
        self.call('@Units@RecalculateUnits', eax=0, edx=plane, ecx=x, stack=[y])
        for p, v in ((P_COMBAT_X, x), (P_COMBAT_Y, y), (P_COMBAT_PLANE, plane)):
            self.set_global(p, v)
        self.set_global(P_ATTACKER, attacker)
        self.set_global(P_DEFENDER, defender)
        # CLAUDE.md's Ruling: the strategic attacker's wizard is hostile to the strategic
        # defender's (MASTER.CAS `HosHostile`) and holds no treaty with it (`TSNone`).
        if attacker != 15 and 0 <= defender < WIZARDS:
            write_fields(m, self.gd + attacker * WIZARD_STRIDE,
                         {f'Diplomacy[{defender}].Hostility': 2,
                          f'Diplomacy[{defender}].Treaty': 0}, WIZARD_FIELDS, f'wizard {attacker}')
        self.trace.append(f'CONVENTION Movetocombat/nonlaircombat: combat tile ({plane},{x},{y}), '
                          f'Attacker {attacker}, Defender {defender}, the attacker hostile with no treaty')
        sym = m.sym
        hooks = [m.hook_code(sym.addr('@Combatterrain@GenerateCombatTerrain'),
                             lambda *a: setattr(self, 'native', True)),
                 m.hook_code(TERRAIN_RET, lambda *a: setattr(self, 'native', False))]
        if self.scripts:
            hooks += self.enter_combat_sites()
        self.passes = [num(v) for v in c.get('draws', [])]
        try:
            self.tactical_test(lambda: self.call('@Preparecombat@ContinueAttacking'))
        finally:
            for h in hooks:
                m.uc.hook_del(h)
            self.native = False
            self.passes, passes = None, self.passes
        if self.cd(CD_TURN) != 1 or self.cd(CD_ATTACKERTURN, 1) != 0:
            raise SystemExit('combat: `ContinueAttacking` did not reach `Normalcombat` '
                             f'(CD.Turn {self.cd(CD_TURN)}, attackerturn '
                             f'{self.cd(CD_ATTACKERTURN, 1)})')
        walls = c.get('wall_states') or {}
        for i, v in walls.items():
            i = num(i)
            if not 1 <= i <= WALL_SEGMENTS:
                raise SystemExit(f'combat: wall segment {i} is outside 1..{WALL_SEGMENTS}')
            m.w32(self.g(P_COMBAT_STATE) + CD_WALLSTATE + (i - 1) * 4, num(v) & 0xFFFFFFFF)
        if walls:
            self.trace.append(f'CONVENTION CD.Wallstate {walls}')
        terrain = c.get('terrain') or {}
        for key, v in terrain.items():
            x, y = (num(k) for k in key.split(','))
            if not (1 <= x <= 29 and 1 <= y <= 29):
                raise SystemExit(f'combat: terrain square {key} is outside 1..29')
            m.w32(self.g(P_COMBAT_STATE) + CD_TERRAIN + ((x - 1) * 29 + (y - 1)) * 4,
                  num(v) & 0xFFFFFFFF)
        if terrain:
            self.trace.append(f'CONVENTION CD.Terrain {terrain}')
        return passes

    def stated_combat_state(self, c, units, slots):
        """Step 10's stated squares and combat enchantments."""
        stated = False
        for k, (u, slot) in enumerate(zip(units, slots)):
            if 'square' in u:
                sq = u['square']
                write_fields(self.m, self.base(slot), {'cox': num(sq[0]), 'coy': num(sq[1])},
                             UNIT_FIELDS, f'unit {k}')
                self.trace.append(f'CONVENTION unit {k} (slot {slot}): square {sq}')
                stated = True
        if c.get('enchantments'):
            self.combat_state(c['enchantments'])
            self.trace.append(f'CONVENTION combat enchantments {c["enchantments"]}')
            stated = True
        if stated:
            self.recalculate(True)

    def end_turn(self, passes):
        """One `CombatEndTurn` and its `CETProcess` phases (step 10)."""
        m = self.m
        self.passes = passes
        hooks = [m.hook_code(DARK_FORCE_CALL, self.dark_force_not_dealt)]
        if self.scripts:
            self.cet = self.scripts['CombatEndTurn']
            hooks += [m.hook_code(DEALCOMBATDAMAGE_CALL, self.script_statement_skipped(
                          'DEALCOMBATDAMAGE', DEALCOMBATDAMAGE_NEXT, DEALCOMBATDAMAGE_ARGS)),
                      m.hook_code(COMBATHEAL_CALL, self.script_statement_skipped(
                          'COMBATHEAL', COMBATHEAL_NEXT, COMBATHEAL_ARGS))]
        try:
            self.call('@Combat@CombatEndTurn')
            for _ in range(END_PHASE_CALLS):
                phase = self.cd(CD_END_PHASE)
                if phase == 0:
                    break
                stand_in = phase == 4 and m.i32(self.g(P_DEFENDER)) != 0 and \
                    m.read(self.gd + DIFFICULTY, 1)[0] not in DIFFICULTIES
                if stand_in and m.i32(self.g(P_COMBAT_CITY)) > 0:
                    raise SystemExit('CETProcess phase 4 reads GD.Difficulty (1..9, $5BD6EF) for a '
                                     'computer defender of a city; state "difficulty"')
                if stand_in:
                    m.write(self.gd + DIFFICULTY, bytes([DIFFICULTIES[0]]))
                    self.trace.append('CONVENTION GD.Difficulty := 1 for phase 4, whose product '
                                      'the test `c > 0` ($5BD71D) leaves unread without a city')
                if self.gate_admits(phase):
                    self.advance_phase(phase)
                    continue
                targets = [m.u32(self.g(p)) for p in (P_TARGET, P_SPELL_TARGET_X, P_SPELL_TARGET_Y)]
                self.call('@Combat@CETProcess')
                if stand_in:
                    m.write(self.gd + DIFFICULTY, b'\0')
                if self.cd(CD_END_PHASE) == phase and phase in (4, 8):
                    m.write(self.g(P_FORTRESS_LIGHTNING_TRIGGER if phase == 4
                                   else P_HEALING_AURA_TRIGGER), b'\0')
                    if phase == 4:
                        for p, v in zip((P_TARGET, P_SPELL_TARGET_X, P_SPELL_TARGET_Y), targets):
                            m.w32(self.g(p), v)
                    self.advance_phase(phase)
                elif self.cd(CD_END_PHASE) == phase:
                    raise SystemExit(f'CETProcess phase {phase} fired: its effect and its advance '
                                     'wait on an animation the instrument does not run '
                                     '(F459.10, F459.10c)')
            else:
                raise SystemExit(f'CETProcess did not return to phase 0 in {END_PHASE_CALLS} calls')
        finally:
            for h in hooks:
                m.uc.hook_del(h)
            self.passes = None
            self.cet = None
        self.trace.append(f'CD.Turn {self.cd(CD_TURN)}, attackerturn {self.cd(CD_ATTACKERTURN, 1)}')

    def dark_force_not_dealt(self, uc, addr, size, user):
        """`CombatEndTurn`'s Dark Force damage, taken as not dealt (step 10): the call's two pushed
        arguments are popped, as the callee's `ret 8` would, and the routine runs on."""
        uc.reg_write(UC_X86_REG_ESP, uc.reg_read(UC_X86_REG_ESP) + 8)
        uc.reg_write(UC_X86_REG_EIP, DARK_FORCE_CALL + 5)
        self.trace.append(f'RULING Dark Force damage of unit {uc.reg_read(UC_X86_REG_EAX)} not '
                          f'dealt ($5BCBB0)')

    def gate_admits(self, phase):
        """Whether phase 2, 3, 5 or 7's gate admits its damage (step 10)."""
        i = 1 if self.cd(CD_ATTACKERTURN, 1) else 2
        enchantment = lambda k: self.cd((i - 1) * SIDE_STRIDE + (k - 1) * 4)
        if phase == 2:
            return self.cd(CD_NOF_VORTEX + i * 4) >= self.cd(CD_VORTEX_COUNTER)
        if phase == 3:
            return enchantment(CG_GATE_OF_HADES) > 0 and self.cd(CD_HADES_ID) < self.maxunits()
        if phase == 5:
            return enchantment(CG_CALL_LIGHTNING) > 0 and self.cd(CD_CALLLIG_COUNTER) > 0
        if phase == 7:
            return any(self.cd(CD_SKYFIRE + 12 * (3 - i) + 4 * k) == self.cd(CD_TURN)
                       for k in (1, 2, 3))
        return False

    def advance_phase(self, phase):
        """A phase that would deal damage or heal, taken as not firing (step 10)."""
        self.m.w32(self.g(P_COMBAT_STATE) + CD_END_PHASE, phase + 1)
        self.trace.append(f'RULING CETProcess phase {phase} not firing: CD.CombatEndPhase := '
                          f'{phase + 1}')

    def click_records(self, units, slots):
        """Step 12."""
        stated = False
        for k, (u, slot) in enumerate(zip(units, slots)):
            if u.get('click_record'):
                write_fields(self.m, self.base(slot), u['click_record'], UNIT_FIELDS, f'unit {k}')
                self.trace.append(f'CONVENTION unit {k} (slot {slot}): click_record '
                                  f'{sorted(u["click_record"])}')
                stated = True
        if stated:
            self.recalculate(True)

    def city_base(self):
        return self.gd + CITIES + CITY_SLOT * CITY_STRIDE

    def city(self, c):
        """The city of step 3a, in slot `CITY_SLOT`."""
        m = self.m
        for key in ('owner', 'race'):
            if key not in c:
                raise SystemExit(f'city: "{key}" is not stated')
        unknown = set(c) - {'owner', 'race', 'plane', 'x', 'y', 'buildings', 'enchantments',
                            'fields'}
        if unknown:
            raise SystemExit(f'city: no key {sorted(unknown)}')
        maxbuildings = m.i32(self.g(P_MAXBUILDINGS))
        buildings = {num(b): num(v) for b, v in c.get('buildings', {}).items()}
        for b in buildings:
            if not 1 <= b <= maxbuildings:
                raise SystemExit(f'city: building {b} is outside 1..Maxbuildings {maxbuildings}')
        m.w32(self.gd + MAXCITIES, CITY_SLOT)
        self.trace.append(f'CONVENTION city: MaxCities := {CITY_SLOT}')
        self.call('@City@EmptyCitySlot', eax=CITY_SLOT)
        fields = {'plane': num(c['plane']), 'x': num(c['x']), 'y': num(c['y']),
                  'Owner': num(c['owner']), 'Race': num(c['race'])}
        if buildings:
            fields['Buildings'] = buildings
        for name, v in c.get('fields', {}).items():
            if name in fields or name in ('Buildings', 'Enchantments'):
                raise SystemExit(f'city: {name} is not stated through "fields"')
            fields[name] = v
        write_fields(m, self.city_base(), fields, CITY_FIELDS, 'city')
        self.trace.append(f'CONVENTION city {CITY_SLOT}: stated ' + ', '.join(
            f'{k}={v}' for k, v in fields.items()))
        for ce, owner in c.get('enchantments', {}).items():
            ce, owner = num(ce), num(owner)
            if not 1 <= ce <= CITY_ENCHANTMENTS:
                raise SystemExit(f'city enchantment {ce} is outside 1..{CITY_ENCHANTMENTS}')
            if owner < 0:
                raise SystemExit(f'city enchantment {ce}: owner {owner} is not a player')
            self.call('@Castercore@SetCityEnchantmentOwner', eax=CITY_SLOT, edx=ce, ecx=owner)
        # Its buildings as a production step's refresh leaves them, as the port states them
        # (native/caster/prepare.c).
        self.call('@City@refreshreplacedbuildings', eax=CITY_SLOT)
        self.call('@City@ResetAllCityData')
        self.call('@Map@RefreshCityNodeLairStatus')

    def city_readout(self, combat):
        m, base = self.m, self.city_base()

        def arr(name, keep):
            off, _size, count = CITY_FIELDS[name]
            vals = struct.unpack(f'<{count}b', m.read(base + off, count))
            return {k + 1: v for k, v in enumerate(vals) if keep(v)}
        out = {'slot': CITY_SLOT, 'Buildings': arr('Buildings', lambda v: v != 0),
               'Enchantments': arr('Enchantments', lambda v: v > -1)}
        if combat:
            out['CombatCity'] = m.i32(self.g(P_COMBAT_CITY))
            for name in ('@Combat@HasWall', '@Combat@HasWallOfFire'):
                out[name.split('@')[-1]] = bool(self.call(name) & 0xFF)
        return out

    def script_name(self, j):
        raw = self.m.read(self.g(P_SCRIPTS) + (j - 1) * SCRIPT_STRIDE, 32)
        return raw[1:1 + raw[0]].decode('latin-1')

    def script_text(self, j):
        rec = self.g(P_SCRIPTS) + (j - 1) * SCRIPT_STRIDE
        return self.m.read(self.m.u32(rec + 0x54), self.m.i32(rec + 0x58))

    def tactical_test(self, run):
        """`run()`, which reaches `CombatInitialize`'s `RunScript([$70A260]^, True)`
        ($594FCF..$594FD8), with the EnterCombat script's tactical-combat test taken as true
        (the module docstring, step 9)."""
        m = self.m
        name = m.u32(self.g(P_ENTER_COMBAT))
        # The loaded script RunScript runs: the record whose name equals the string (its loop,
        # $582C5A..$582C79). The interpreter rewrites keywords in the text in place as it runs
        # them, keeping their positions, so the test is found before the run.
        script = caster_machine.wstr(m, name)
        found = [k for k in range(1, m.i32(self.g(P_SCRIPT_COUNT)) + 1)
                 if self.script_name(k) == script]
        if len(found) > 1:
            raise SystemExit(f'EnterCombat: {len(found)} loaded scripts are named {script!r}')
        test = re.compile(rb'\s+'.join(re.escape(t) for t in TACTICAL_TEST.split()))
        text = self.script_text(found[0]) if found else b''
        starts = [t.start() for t in test.finditer(text)]
        if len(starts) > 1:
            raise SystemExit(f'EnterCombat: {script!r} holds the tactical-combat test '
                             f'{len(starts)} times')
        pending, taken = [], []

        def entry(uc, addr, size, user):
            at = m.i32(SCRIPT_POSITION + 4 * m.i32(SCRIPT_LEVEL))
            pending.append(bool(starts) and m.i32(CURRENT_SCRIPT) == found[0] and
                           at <= starts[0] and not text[at:starts[0]].strip())

        def result(uc, addr, size, user):
            if pending.pop():
                eax = uc.reg_read(UC_X86_REG_EAX)
                taken.append(eax & 0xFF)
                uc.reg_write(UC_X86_REG_EAX, (eax & ~0xFF) | 1)
        hooks = [m.hook_code(m.sym.addr('@Scripts@EvaluateBoolean'), entry),
                 m.hook_code(EVALUATE_BOOLEAN_RESULT, result)]
        self.entering = True
        try:
            run()
        finally:
            self.entering = False
            for h in hooks:
                m.uc.hook_del(h)
        if pending or len(taken) != len(starts):
            raise SystemExit(f'EnterCombat: the tactical-combat test of {script!r} was evaluated '
                             f'{len(taken)} times, not {len(starts)}')
        self.trace.append(f'CONVENTION EnterCombat ({script!r}): ' + (
            f'its tactical-combat test evaluated {taken[0]}, taken as 1' if taken
            else 'the script has no tactical-combat test'))

    def tile(self, plane, x, y):
        return self.gd + MAP + plane * MAP_PLANE + x * MAP_X + y * MAP_Y

    def map(self, spec, units):
        stated = {}
        ores = {}
        rivers = {}
        for t in spec.get('tiles', []):
            stated[(num(t['plane']), num(t['x']), num(t['y']))] = num(t['land_type'])
            if 'ore_type' in t:
                ores[(num(t['plane']), num(t['x']), num(t['y']))] = num(t['ore_type'])
            if 'river_direction' in t:
                rivers[(num(t['plane']), num(t['x']), num(t['y']))] = num(t['river_direction'])
        tiles = [(num(u.get('plane', DEFAULT_TILE[0])), num(u.get('x', DEFAULT_TILE[1])),
                  num(u.get('y', DEFAULT_TILE[2]))) for u in units]
        first = tiles[0] if tiles else DEFAULT_TILE
        c = spec.get('combat')
        if c:
            for key, k in (('plane', 0), ('x', 1), ('y', 2)):
                c.setdefault(key, first[k])
            tiles.append((num(c['plane']), num(c['x']), num(c['y'])))
        city = spec.get('city')
        if city is not None:
            at = tiles[-1] if c else first
            for key, k in (('plane', 0), ('x', 1), ('y', 2)):
                city.setdefault(key, at[k])
            tiles.append((num(city['plane']), num(city['x']), num(city['y'])))
        for t in list(stated) + tiles:
            check_tile(t, 'map')
        for t in tiles:
            stated.setdefault(t, LT_GRASSLAND)
        for (plane, x, y), lt in sorted(stated.items()):
            self.m.w32(self.tile(plane, x, y), lt)
        self.trace.append('CONVENTION map: LandType ' + ', '.join(
            f'({p},{x},{y})={lt}' for (p, x, y), lt in sorted(stated.items())))
        tile_fields = layout.offsets(layout.MAPTILET)
        for (plane, x, y), ore in sorted(ores.items()):
            self.m.w32(self.tile(plane, x, y) - tile_fields['LandType'] + tile_fields['OreType'], ore)
            self.trace.append(f'CONVENTION map: OreType ({plane},{x},{y})={ore}')
        for (plane, x, y), d in sorted(rivers.items()):
            if d not in RIVER_DIRECTIONS:
                raise SystemExit(f'tiles: river_direction {d} is none of {list(RIVER_DIRECTIONS)}')
            self.m.write(self.tile(plane, x, y) - tile_fields['LandType'] + tile_fields['Riverdirection'], bytes([d]))
            self.trace.append(f'CONVENTION map: Riverdirection ({plane},{x},{y})={d}')
        for t in spec.get('node_auras', []):
            at = (num(t['plane']), num(t['x']), num(t['y']))
            check_tile(at, 'node_auras')
            aura = num(t['aura'])
            if aura not in NODE_AURAS:
                raise SystemExit(f'node_auras: aura {aura} is none of {NODE_AURAS}')
            cell = self.m.u32(NODE_AURA_CELL)
            self.m.w32(cell + at[0] * NODE_AURA_PLANE + at[1] * NODE_AURA_X + at[2] * NODE_AURA_Y
                       - NODE_AURA_BIAS, aura)
            self.trace.append(f'CONVENTION NodeAuraOn[{at[0]},{at[1]},{at[2]}] := {aura}')

    def run(self, spec):
        self.spec = spec
        if script_key(spec_scripts(spec, self.version)) != getattr(self.m, 'script_set', ()):
            raise SystemExit('the machine was not booted with the spec\'s "scripts"')
        unknown = set(spec.get('hashes') or {}) - ({h[0] for h in EC_HASHES} if self.scripts else set())
        if unknown:
            raise SystemExit(f'hashes: {self.version} has no outcome {sorted(unknown)}')
        if spec.get('received'):
            self.spec_hooks.append(self.m.hook_code(AURA_CLEARED, self.received))
        if spec.get('island'):
            self.spec_hooks.append(self.m.hook_code(PARTICIPATION_PASS, self.island))
        self.wizards(spec.get('wizards'))
        self.game(spec.get('game'))
        self.master(spec)
        if spec.get('difficulty') is not None:
            d = num(spec['difficulty'])
            if d not in DIFFICULTIES:
                raise SystemExit(f'difficulty {d} is outside 1..9')
            self.m.write(self.gd + DIFFICULTY, bytes([d]))
            self.trace.append(f'CONVENTION GD.Difficulty := {d}')
        units = spec.get('units', [])
        spec = dict(spec)
        for key in ('combat', 'city'):
            if spec.get(key) is not None:
                spec[key] = dict(spec[key])
        self.map(spec, units)
        if spec.get('city') is not None:
            self.city(spec['city'])
        slots = self.make_units(units)
        self.call('@Combat@SetOutsideCombat', eax=0)
        requests = spec.get('requests', [])
        for r in requests:
            if r.get('stage') not in ('overland', 'combat'):
                raise SystemExit(f'request {r}: "stage" is "overland" or "combat"')
            if r['stage'] == 'combat' and not spec.get('combat'):
                raise SystemExit('a combat request needs "combat"')
        stages = [r['stage'] for r in requests]
        if stages != sorted(stages, key=lambda s: s == 'combat'):
            raise SystemExit('overland requests come before combat requests')
        for k, r in enumerate(requests):
            if r['stage'] == 'overland':
                self.recalculate(False)
                self.request(k, r, slots, 'overland')
        c = spec.get('combat')
        if not c:
            for k, u in enumerate(units):
                if 'square' in u or 'click_record' in u:
                    raise SystemExit(f'unit {k}: "square" and "click_record" need "combat"')
            self.recalculate(False)
            return slots
        passes = self.enter_combat(spec, units, slots)

        # Step 10: the half-turn of each combat request, 0 player 0's earlier one, 1 the other
        # side's, 2 the click's.
        def half_turn(r):
            if num(r['caster']) != 0:
                return 1
            return 0 if num(units[num(r['target'])].get('owner', 0)) == 0 else 2

        # The `CombatEndTurn` calls before player 0's click (step 10).
        if num(c['attacker']) == 0:
            self.end_turn(passes)
        self.stated_combat_state(c, units, slots)
        for half in range(3):
            if half:
                self.end_turn(passes)
            for k, r in enumerate(requests):
                if r['stage'] == 'combat' and half_turn(r) == half:
                    self.request(k, r, slots, 'combat')
        if passes:
            raise SystemExit(f'combat: {len(passes)} stated draws were not drawn')
        self.click_records(units, slots)
        return slots


SPT_NAMES = {}


_STARTS = {}


def fingerprint(version):
    """What a cached oracle result depends on beside its spec and arguments: the version, the
    sha256 of each Python source under tools/ this process has imported, the executable's md5,
    the sha256 of each file of the version's virtual install, and unicorn's version."""
    here = os.path.dirname(os.path.abspath(__file__))
    sha = lambda b: hashlib.sha256(b).hexdigest()  # noqa: E731
    sources = {}
    for mod in list(sys.modules.values()):
        f = getattr(mod, '__file__', None)
        if f and os.path.dirname(os.path.abspath(f)) == here:
            sources[os.path.basename(f)] = sha(open(f, 'rb').read())
    files, _ini = caster_machine.game_files(version)
    return {'version': version, 'sources': dict(sorted(sources.items())),
            'Caster.exe md5': caster_machine.identity()[1],
            'virtual install': {k: sha(v) for k, v in sorted(files.items())},
            'unicorn': sys.modules['unicorn'].__version__}


def machine(version, scripts=None):
    """The post-startup machine of `version` with the script set `scripts` and its snapshot, from
    which each spec starts; one per process for each set."""
    key = (version, script_key(scripts))
    if key in _STARTS:
        return _STARTS[key]
    m, _cached = caster_machine.boot_cached(version, scripts=scripts or None)
    m.script_set = key[1]
    if not SPT_NAMES:
        for name, v in m.sym.consts.items():
            if name.startswith('@Sharedconstants@SPT'):
                SPT_NAMES[struct.unpack('<i', struct.pack('<I', v))[0]] = name.split('@')[-1]
    _STARTS[key] = m, m.snapshot()
    return _STARTS[key]


def start_for(spec, version, start=None):
    """`start` where its machine has the spec's script set, else `machine` of that set."""
    scripts = spec_scripts(spec, version)
    if start is not None and getattr(start[0], 'script_set', ()) == script_key(scripts):
        return start
    return machine(version, scripts)


def run(spec, version, all_fields=False, start=None):
    """One spec's result; `start` is `machine(version)`, restored first, where the spec states
    no other script set."""
    try:
        m, snap = start_for(spec, version, start)
    except SystemExit as err:
        return {'version': version, 'protocol': [], 'casts': [], 'error': f'SystemExit: {err}'}
    m.restore(snap)
    try:
        o = Oracle(m, version)
    except SystemExit as err:
        return {'version': version, 'protocol': [], 'casts': [], 'error': f'SystemExit: {err}'}
    try:
        slots = o.run(spec)
    except (caster_machine.Halt, SystemExit) as err:
        return {'version': version, 'protocol': o.trace, 'casts': o.casts,
                'error': f'{type(err).__name__}: {err}'}
    finally:
        o.unhook()
        for c in o.casts:
            c.pop('_draws', None)
    out = []
    for slot in slots:
        calc = read_record(m, o.units(slot))
        base = read_record(m, o.base(slot))
        if not all_fields:
            base = {k: v for k, v in base.items() if v != calc[k]}
        out.append({'slot': slot, 'calculated': calc, 'base': base})
    result = {'version': version, 'protocol': o.trace, 'casts': o.casts,
              'combat_draws': o.combat_draws, 'units': out}
    if spec.get('city') is not None:
        result['city'] = o.city_readout(bool(spec.get('combat')))
    return result


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec')
    ap.add_argument('--version', required=True, choices=VERSIONS)
    ap.add_argument('--all-fields', action='store_true', help='show every base field')
    a = ap.parse_args()
    spec = json.load(sys.stdin if a.spec == '-' else open(a.spec))
    batch = spec if isinstance(spec, list) else [spec]
    start = machine(a.version)
    results = [run(one, a.version, a.all_fields, start) for one in batch]
    print(json.dumps(results if isinstance(spec, list) else results[0], indent=1))


if __name__ == '__main__':
    main()
