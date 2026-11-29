# INSTRUMENT: CoM2 1.05.11 and Warlord 1.5.12.9 unit records after a card's preparation, computed by Caster.exe itself: `caster_oracle.py`'s protocol with the further steps a card's preparation needs. Read by tools/caster_records_compare.js.
"""`tools/caster_oracle.py`'s protocol, extended by the steps a card's preparation needs.

It is a separate module, not an edit of `caster_oracle.py`, so that the attack oracle's result
cache, keyed by the sources of the modules it loads (`caster_oracle.fingerprint`), is not
invalidated by it, but for the attack specs that run on it (a summoned card's). Each step is the game's own routine unless marked CONVENTION. Addresses are
`Caster.exe`'s; CLAUDE.md is the project contract, whose Rulings the conventions state.

Spec additions to `caster_oracle.py`'s:
  "units_ini", {row: {key: value}} (step 3b): CONVENTION each stated section replaces section
      `[row]` of the virtual `UNITS.INI` (`caster_machine.Win`, which answers
      `GetPrivateProfileStringW`), a value `true` read as `Yes`; then `@Init@LoadUnitsINI`
      ($628D34) runs once more over the table. The loader reads rows 0..`Maxunittypes`
      (`[$708AF8]^`, read once at $628D88, F273.1e.reconstruction.md); CONVENTION, where a stated
      row lies above it, `Maxunittypes` is raised to that row for the call and restored after it.
      Rows the spec does not state reload as startup loaded them. The section stays replaced for
      the rest of the spec only.
  "build_city", {"owner", "race", "plane", "x", "y", "buildings": {b: state},
      "enchantments": {ce: player}, "fields": {name: value}, "plane_size": [x, y],
      "ores": [{"x", "y", "ore"}], "draws": [face]} (step 3c, after the map): the city that
      built a unit, in slot 1, stated as step 3a states a city (`EmptyCitySlot`, the stated tile,
      owner, race and buildings, any other stated `CityT` field, `SetCityEnchantmentOwner` for
      each enchantment, `ResetAllCityData`, `RefreshCityNodeLairStatus`), its tile Grassland;
      CONVENTION the plane's `PlaneSizeX`/`PlaneSizeY` (`GameDataType`, a word per plane), which
      `ValidCoords` reads, and each ore tile's `OreType` with `Corruption` 0 (`MapTileT`), which
      `CreateUnit.CAS`'s `OREINRANGE` reads. CONVENTION each `@System@Random` call while the city
      builds the unit (`CreateUnit.CAS`'s `RND`s) takes the next of "draws", in order; one with no
      draw left halts. With "city" too, the combat city is CONVENTION city 2, made as step 3a
      makes city 1 (`caster_oracle.CITY_SLOT` is 2 for the run), after the build city.
  a unit's "built": `@City@refreshreplacedbuildings(1)` ($534E60), the production step's
      refresh before `ProductionCompleted` (`CityProductionProgress` $5F59BB, F938.evidence.md),
      then `@Units@Newunitfromcity(1, type, False)` ($596D64) in place of `NewUnit`,
      which runs the city's `CreateUnit` script; CONVENTION the unit has since moved to its stated
      tile (`plane`, `overlandx`, `overlandy`).
  a unit's "experience": CONVENTION its `BaseUnits` `experience`, written after its "record", then
      `@Units@UnitEXPToLevel(slot)` ($5A7F30), the stored level of it (F854.1.evidence.md).
  a unit's "damage" (step 12b, after step 12), the damage it holds at the click (CLAUDE.md,
      Rulings: Damage Taken). It is reached from the damage the unit holds then (`Totaldamage`),
      which a return and the requests may have left (`CombatEndTurn`'s Dark Force damage is not
      dealt, `caster_oracle.py` step 10): damage above it is dealt, where the unit is `incombat`,
      by `@Combat@Dealdamage(slot, damage - held, 0, 0, False)` ($5B41C0), and damage below it was
      healed, for a unit a return brought back, by one `@Combat@Combatheal(u, held - damage,
      False, True)`, the Herb Mastery and Regeneration heal ($5BCB0A, $5BCB72; CLAUDE.md,
      Rulings); a unit no return brought back that holds more halts. Then
      `RecalculateUnits(True, -1, -1, -1)`, the call that closes the attack that dealt it
      ($5B3E4F).
      A spec's "summoned_damage" is the summoned unit's.
  "summoned_click_record" (step 12): the summoned unit's "click_record", written with the spec's
      units' before the recalculation that follows them.
"received" and "island" are `caster_oracle.py`'s.

Requests (steps 6 and 11). Every cast's admission is CLAUDE.md's Ruling on the target screen: "In
CoM2 a request's admission likewise runs the human's cast: `SpellInvalidConditions`, with its cost
test (C1a) and its test of an overland spell already being cast (O1b) taken as passing, then the
target screen ... each takes the caster's side's player in place of the 0 the human's cast passes
as its caster". So `@Uispell@SpellInvalidConditions(sp)` ($6590A4, F853.2.evidence.md) runs first,
with `Caster` (`[$7084BC]^`) the caster for a combat cast, and CONVENTION its literal player 0 is
the caster `w`: each call it passes 0 as a player receives `w` (`SIC_PLAYER_ARGS`), and each
player it reads to compare with 0 (`UnitOwner`, `CityOwner`, `Defender`; `SIC_PLAYER_READS`) is
read with 0 and `w` exchanged; C1a's cost test ($659106..$65914A, `CanAffordCombatSpell`, whose
`RangePenalty` reads a fortress city no spec states) is skipped, as passing, and O1b's
`CurrentCasting` returns 0 ($659531). A cast it refuses reports "SpellInvalidConditions". Then the
protocol's own admission and effect. A request may also be:
  "draws" not drawn: CONVENTION a stated draw the cast did not draw (its admission refused it, or
      its effect ended before the draw) is reported as "undrawn" instead of halting the run.
  "on_summoned": the request's unit is the summoned one; its "target" names a unit of the spec
      for the protocol's half-turn assignment only.
  "if_returned": cast only once a combat-stage conversion stored, a return or a request marked
      "combat_conversion" (CLAUDE.md, Rulings: after one, a request for a spell that can be cast
      in combat runs again as a combat cast).
  "combat_conversion": a plain combat cast that is a conversion of the combat stage (Warlord's
      Revenant); it stored where its admission admitted it and it changed the target's
      `BaseUnits` record.
  "kind", a stated stage rather than a plain cast:
    "undead_marker": the raising's stores of base `EncUndead` and Death Immunity ($5B6718,
        $5B6744, F867.evidence.md), then `@Units@RecalculateUnit(u)` (CLAUDE.md, Rulings: the
        CoM2 Undead marker; its admission is the caller's, on a trial).
    "animated_necromancy": Necromancy's base `EncAnimated` ($5B5B2D) and the raising's stores as
        above, then `RecalculateUnit`; refused at $5B5A11 on a calculated hero.
    "animated_dead": the return's overland `EncAnimated` and `EncUndead` stores ($5CD41B,
        $5CD44B, F856.1.evidence.md), then `RecalculateUnit`; admitted where `GetReviveTargets`'
        candidate tests ($5BF2EC..$5BF3B0, as `revive_candidate_refusal` reads them) admit the unit
        on its records at this stage, the Magic Immunity test with no waiver (see below).
    "experience": the unit's "experience" statement, after a Werewolves card's conversion.
    "statement": Warlord's "statement" of a state the other side left on the unit (CLAUDE.md,
        Rulings: the Warlord Frozen control), cast where a curse of the "caster" is: CONVENTION
        refused, where the unit is not `incombat`, at the first of the draw's own tests, read here
        on the records, that skips it, and otherwise its stores on `BaseUnits`, then
        `RecalculateUnits(True, -1, -1, -1)`. "frozen": refused on a calculated Cold Immune,
        Non-Corporeal or `EncImmolation` unit; Freezing Rain's `EnchantmentFlags[EncFrozen]`.
    "obsolescence_rearmament": Warlord's `OverlandEndTurn.CAS` at an end of the turn of the
        "caster", the unit's owner (CLAUDE.md, Rulings: the Obsolescence Rearmament control), as
        `@Game@Endturn(w)` calls it ($5F1608..$5F1632, F941.evidence.md): `NofReports := 0` where
        w is 0, `@Scripts@SetScriptNumVar('W' {$5F1C10}, w, 1)`, then
        `@Scripts@RunScript(@Vars@OverlandEndTurnScript, True)`. CONVENTION the rest of
        `Endturn` is not run: the Ruling states the script's pass alone. The spec's "scripts" cut
        the file to the lines the port runs.
    "summon": the combat summon "spell" of the caster's side (CLAUDE.md, Rulings: Combat
        Summoned): `SpellInvalidConditions`, then the placement square, then
        `@Spells@InitializeCombatSpellcasting(sp)` ($5CC49C), whose summon case runs
        `CombatSummonUnit`. CONVENTION its cost block ($5CC4E3..$5CCA38) and its counter tests
        ($5CCA72..$5CD05C) are skipped: the Ruling takes the cast as landed and the port makes
        neither. With "lesser_demon", CONVENTION `CombatSummonUnit`'s test of a Demon Lord caster
        ($5CC204..$5CC241) is taken as passed (CLAUDE.md, Rulings: the Lesser Demon control). The
        unit it makes is read after the spec's units.
    "return": Raise Dead or Animate Dead on the unit (CLAUDE.md, Rulings): where it takes part,
        it is killed by `Dealdamage(u, TotalHpLeft(u), 0, 0, False)` and `RecalculateUnits(True)`;
        `SpellInvalidConditions`; the placement square; `SpellTargetUnit` := u (the unit list
        picks the card's unit); `InitializeCombatSpellcasting(sp)` as above. A refused return
        leaves the machine as it was before the kill.
  With "city_position" ("outside", "wall" or "inner") and "walls" (whether the city has intact or
  damaged walls), CONVENTION, CLAUDE.md's Warlord City-position Ruling (the unit stands on a square
  of its card's City position at every recalculation after a summon or a return places it): once
  the placement's `cox`/`coy` stores have run (`CombatSummonUnit` $5CBFC6, Raise Dead $5CD2C8,
  Animate Dead $5CD4FA), a unit whose square is not of that kind is stood on the first square of
  it, by rows and then columns on `Isvalidcombattile`'s diamond, not a corner of walls and held by
  no other unit in combat. `SpellTargetX`/`SpellTargetY` keep the placement square.
  The placement square (CONVENTION, CLAUDE.md, Rulings: the square a return's caster clicks is one
  the screen's no-unit arm admits on the caster's half): the first square, x 1..29 outer and y
  inner, on the caster's half (not x > 11 for the defender, not x < 13 for the attacker) that
  `@Combat@Isvalidcombattile` admits and `ValidCombatSpellTarget(sp, x, y)` returns 0 or more for,
  stored in `SpellTargetX`/`SpellTargetY`.

DEVIATION, CLAUDE.md's deviation that Magic Immune units are not animated: `GetReviveTargets`'
test of a calculated owner literally 0 ($5BF382..$5BF390), which waives its Magic Immunity test,
is skipped, so the Magic Immunity test runs for every owner.

CONVENTION, CLAUDE.md's Ruling that a curse's caster is taken to have been able to target it:
`@Combat@Cansee(w, u)` ($5B0C30) returns True without running.

CONVENTION, CLAUDE.md's Ruling that a card's unit on water stands in a stack `Checkfordrowning`
finds seaworthy: `@Overlandmovement@SeaworthyStack`'s return to `Checkfordrowning` ($5F2AA9) is
True, so no unit drowns.

CONVENTION, CLAUDE.md's Ruling that a request's admission runs the human's cast: a targeted combat
cast's `SpellTargetX` and `SpellTargetY` are its target's square, the square the human clicks.

CONVENTION, CLAUDE.md's Rulings on the CoM2 and Warlord Buried controls: while a combat cast of
Cracks Call [11] runs, `SpellCracksCall.CAS`'s `DEALCOMBATDAMAGE` is not executed, its `Dealdamage`
call ($58B4FC) skipped as `caster_oracle.py` skips `CombatEndTurn.CAS`'s, and its `RND` draws take
the request's "draws"; a cast whose target square's wall segment is intact (`@Combat@GetWallState` 1, where
`@Vars@CracksCallDestroyWall` is positive) is refused, "intact wall segment".

CONVENTION, CLAUDE.md's Ruling on the CoM2 Frozen control: while a CoM2 combat cast of Ice Bolt [13]
runs, `@Spells@ApplyDamageSpell(u, 13, 0)`'s `DamageSpell`, `AmplifiedDamage` and `Dealdamage`
(`$5C1983..$5C19EF`, F933.evidence.md) are not executed: control passes from the first to the
instruction after the last, whose Frozen store and later code read none of the damage locals.

Each cast record carries "request", the index of the spec request it is.

Usage:
    python tools/caster_preparation_oracle.py [--version com2_1.05.11|com2_warlord_1.5.12.9] spec.json|-
The version is CoM2's unless stated. A JSON list of specs runs as a batch, each from the
post-startup machine of its script set (`caster_oracle.py`, "scripts"); the records are read as
`caster_oracle.py --all-fields` reads them, the summoned unit's last.
"""
import argparse
import contextlib
import hashlib
import json
import os
import sys

from unicorn.x86_const import UC_X86_REG_EAX, UC_X86_REG_EBP, UC_X86_REG_EIP, UC_X86_REG_ESP

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import caster_machine  # noqa: E402
import caster_oracle as co  # noqa: E402
from attack_oracle import Workers  # noqa: E402

COM2 = 'com2_1.05.11'
P_MAXUNITTYPES = 0x708AF8      # pointer to `Maxunittypes`, read by the loader at $628D88
BUILD_CITY = 1
COMBAT_CITY_WITH_BUILD_CITY = 2
PLANE_SIZE_X = co.layout.GAMEDATA_COMPILED['PlaneSizeX']
PLANE_SIZE_Y = co.layout.GAMEDATA_COMPILED['PlaneSizeY']
_TILE = co.layout.offsets(co.layout.MAPTILET)
TILE_LANDTYPE, TILE_ORETYPE, TILE_CORRUPTION = _TILE['LandType'], _TILE['OreType'], _TILE['Corruption']

# `@Uispell@SpellInvalidConditions` (F853.2.evidence.md): the calls that pass the literal player 0
# in EAX (`xor eax, eax` before each): ownedvortexes, GetReviveTargets (2),
# HasGlobalEnchantment (C12, O9, O11), CurrentCasting (O1, O1b), Heroesowned, SpellBindingCooldown
# (2), SpellBindingUses, TreeCast, GetResurrectTargets, DiplomaticContact.
SIC_PLAYER_ARGS = (0x659152, 0x659362, 0x65938F, 0x6594EB, 0x659517, 0x65952C,
                   0x659561, 0x659582, 0x659592, 0x6595EA, 0x65965A, 0x659758, 0x659782,
                   0x6597D1, 0x659811)
# The instruction after each read of a player that the routine compares with 0: Defender (C3b),
# UnitOwner (C4, C5, C10, C11, O6), CityOwner (O12).
SIC_PLAYER_READS = (0x6591B3, 0x659262, 0x6592D8, 0x659442, 0x6594B6, 0x659699, 0x659866)
SIC_C1A = (0x659106, 0x65914A)  # C1a's `CanAffordCombatSpell` call and test, skipped as passing
SIC_O1B_RESULT = 0x659531      # after O1b's CurrentCasting: EAX
# `InitializeCombatSpellcasting`'s blocks skipped (see the module docstring).
ICS_COST = (0x5CC4E3, 0x5CCA38)
ICS_COUNTERS = (0x5CCA72, 0x5CD05C)
DEMON_LORD_TEST = (0x5CC204, 0x5CC247)
SEAWORTHY_STACK_RESULT = 0x5F2AAE  # `Checkfordrowning`, after `SeaworthyStack` at $5F2AA9
# `GetReviveTargets`' test of a calculated owner literally 0, which waives Animate Dead's Magic
# Immunity test (`je $5BF3C0` at $5BF390), and the Magic Immunity test it skips to.
REVIVE_OWNER_ZERO = (0x5BF382, 0x5BF392)
# `@Game@Endturn`'s call of the OverlandEndTurn script (F941.evidence.md): its ShortString 'W', the
# slot of `@Vars@OverlandEndTurnScript` and the slot of `@Vars@NofReports`.
ENDTURN_W = 0x5F1C10
P_OVERLAND_END_TURN = 0x7090EC
P_NOF_REPORTS = 0x7082D0
ENC_UNDEAD = 5                 # MASTER.CAS `EncUndead`
ENC_ANIMATED = 50              # MASTER.CAS `EncAnimated`
SP_ANIMATE_DEAD = 195
COMBAT_SIDE = 29
DEAD_FIELDS = ('Totaldamage', 'Irrecoverabledamage', 'Undeaddamage')
# The instruction after each placement's `coy` store, where a stated City position stands the unit.
SUMMON_PLACED = 0x5CBFC6
RAISE_DEAD_PLACED = 0x5CD2C8
ANIMATE_DEAD_PLACED = 0x5CD4FA
SP_RAISE_DEAD = 137
# Warlord's statement (MASTER.CAS): `EncImmolation` and `EncFrozen`; and Buried's Cracks Call.
ENC_IMMOLATION = 36
ENC_FROZEN = 61
SP_CRACKS_CALL = 11
P_CRACKS_CALL_DESTROY_WALL = 0x708B20   # @Vars@CracksCallDestroyWall (F855.evidence.md)
# CoM2 Frozen's Ice Bolt: `@Spells@ApplyDamageSpell` from its `DamageSpell` call's argument setup to
# the instruction after its `Dealdamage` call (F933.evidence.md); its `sp` is `[ebp-8]`.
SP_ICE_BOLT = 13
ICE_BOLT_DAMAGE = (0x5C1983, 0x5C19EF)


def signed(v):
    v &= 0xFFFFFFFF
    return v - (1 << 32) if v & 0x80000000 else v


class PreparationOracle(co.Oracle):
    def __init__(self, m, version):
        super().__init__(m, version)
        self.hooks = []
        # CLAUDE.md, Rulings: a curse's caster was able to target it.
        self.hook(m.sym.addr('@Combat@Cansee'), self.cansee)
        # CLAUDE.md, Rulings: the card's unit on water stands in a seaworthy stack.
        self.hook(SEAWORTHY_STACK_RESULT, lambda uc, *a: uc.reg_write(
            UC_X86_REG_EAX, (uc.reg_read(UC_X86_REG_EAX) & ~0xFF) | 1))
        # CLAUDE.md, Deliberate deviations: Magic Immune units are not animated, whichever side
        # owns them; `GetReviveTargets` runs its Magic Immunity test for an owner 0 too.
        self.hook(REVIVE_OWNER_ZERO[0], lambda uc, *a: uc.reg_write(UC_X86_REG_EIP,
                                                                   REVIVE_OWNER_ZERO[1]))
        self.summoned = None
        self.returned = set()
        self.converted = set()
        self.saved_sections = {}

    def hook(self, addr, callback):
        h = self.m.hook_code(addr, callback)
        self.hooks.append(h)
        return h

    def drop_hook(self, h):
        self.m.uc.hook_del(h)
        self.hooks.remove(h)

    def run(self, spec):
        self.spec = spec
        slots = super().run(spec)
        return slots + ([self.summoned] if self.summoned else [])

    # The map, then the build city, then the combat city in slot 2.
    def map(self, spec, units):
        super().map(spec, units)
        if spec.get('build_city'):
            self.build_city(spec['build_city'])

    def city(self, c):
        if not self.spec.get('build_city'):
            return super().city(c)
        co.CITY_SLOT = COMBAT_CITY_WITH_BUILD_CITY
        self.trace.append(f'CONVENTION the combat city is city {co.CITY_SLOT}')
        return super().city(c)

    def build_city(self, c):
        m = self.m
        plane, x, y = co.num(c['plane']), co.num(c['x']), co.num(c['y'])
        m.w32(self.gd + co.MAXCITIES, BUILD_CITY)
        self.call('@City@EmptyCitySlot', eax=BUILD_CITY)
        base = self.gd + co.CITIES + BUILD_CITY * co.CITY_STRIDE
        fields = {'plane': plane, 'x': x, 'y': y, 'Owner': co.num(c['owner']),
                  'Race': co.num(c['race'])}
        if c.get('buildings'):
            fields['Buildings'] = {co.num(b): co.num(v) for b, v in c['buildings'].items()}
        for name, v in c.get('fields', {}).items():
            if name in fields or name in ('Buildings', 'Enchantments'):
                raise SystemExit(f'build city: {name} is not stated through "fields"')
            fields[name] = v
        co.write_fields(m, base, fields, co.CITY_FIELDS, 'build city')
        for ce, owner in c.get('enchantments', {}).items():
            self.call('@Castercore@SetCityEnchantmentOwner', eax=BUILD_CITY, edx=co.num(ce),
                      ecx=co.num(owner))
        self.call('@City@ResetAllCityData')
        self.call('@Map@RefreshCityNodeLairStatus')
        m.w32(self.tile(plane, x, y), co.LT_GRASSLAND)
        sx, sy = c['plane_size']
        m.write(self.gd + PLANE_SIZE_X + (plane - 1) * 2, co.num(sx).to_bytes(2, 'little'))
        m.write(self.gd + PLANE_SIZE_Y + (plane - 1) * 2, co.num(sy).to_bytes(2, 'little'))
        for ore in c.get('ores', []):
            t = self.tile(plane, co.num(ore['x']), co.num(ore['y']))
            m.w32(t - TILE_LANDTYPE + TILE_ORETYPE, co.num(ore['ore']))
            m.write(t - TILE_LANDTYPE + TILE_CORRUPTION, b'\0')
        self.trace.append(f'CONVENTION build city {BUILD_CITY}: {c}')

    def units_ini(self, sections):
        if not sections:
            return
        table = self.m.win.ini['units.ini']
        cell = self.m.u32(P_MAXUNITTYPES)
        top = self.m.i32(cell)
        high = top
        for row, keys in sections.items():
            row = co.num(row)
            if not 0 <= row <= co.TEMPLATE_MAX:
                raise SystemExit(f'units_ini: row {row} is outside 0..{co.TEMPLATE_MAX}')
            self.saved_sections.setdefault(str(row), table.get(str(row)))
            table[str(row)] = {k.lower(): ('Yes' if v is True else str(v)) for k, v in keys.items()}
            high = max(high, row)
            self.trace.append(f'CONVENTION UNITS.INI [{row}] := {keys}')
        self.m.w32(cell, high)
        try:
            self.call('@Init@LoadUnitsINI')
        finally:
            self.m.w32(cell, top)

    def make_units(self, units):
        # Out of combat before the units are made, as the game is when it makes one (a city builds
        # it overland): after startup the combat plane reads 0, which `Iscombat` takes as in combat
        # (caster_oracle.py, step 5), so without this the recalculation `NewUnit` and
        # `Newunitfromcity` run, and `CreateUnit.CAS`, would run the scripts' combat parts.
        self.call('@Combat@SetOutsideCombat', eax=0)
        self.units_ini(self.spec.get('units_ini'))
        slots = []
        for k, u in enumerate(units):
            if not u.get('built'):
                slots += super().make_units([u], k)
                continue
            draws = [co.num(v) for v in self.spec['build_city'].get('draws', [])]
            self.cast = {'_draws': draws, 'draws': []}
            self.call('@City@refreshreplacedbuildings', eax=BUILD_CITY)
            try:
                self.call('@Units@Newunitfromcity', eax=BUILD_CITY, edx=self.template(u['type']),
                          ecx=0)
            finally:
                self.cast = None
            if draws:
                raise SystemExit(f'unit {k}: the build city states draws {draws} it did not draw')
            slot = self.maxunits()
            if co.read_field(self.m, self.base(slot), 'owner') != co.num(u.get('owner', 0)):
                raise SystemExit(f'unit {k}: the building city is not its owner\'s')
            co.write_fields(self.m, self.base(slot), {
                'plane': co.num(u.get('plane', co.DEFAULT_TILE[0])),
                'overlandx': co.num(u.get('x', co.DEFAULT_TILE[1])),
                'overlandy': co.num(u.get('y', co.DEFAULT_TILE[2]))}, co.UNIT_FIELDS, f'unit {k}')
            self.trace.append(f'CONVENTION unit {k} (slot {slot}): moved from the city to its tile')
            if u.get('record'):
                co.write_fields(self.m, self.base(slot), u['record'], co.UNIT_FIELDS, f'unit {k}')
            slots.append(slot)
            self.slots_by_index[k] = slot
        for k, (u, slot) in enumerate(zip(units, slots)):
            if u.get('experience') is not None:
                self.experience(slot, u['experience'])
        return slots

    def experience(self, slot, xp):
        co.write_fields(self.m, self.base(slot), {'experience': co.num(xp)}, co.UNIT_FIELDS,
                        f'slot {slot}')
        self.trace.append(f'CONVENTION slot {slot}: experience {xp}')
        self.call('@Units@UnitEXPToLevel', eax=slot)

    # Hooks -------------------------------------------------------------------------------------
    def cansee(self, uc, *a):
        esp = uc.reg_read(UC_X86_REG_ESP)
        uc.reg_write(UC_X86_REG_EAX, 1)
        uc.reg_write(UC_X86_REG_EIP, self.m.u32(esp))
        uc.reg_write(UC_X86_REG_ESP, esp + 4)

    # SpellInvalidConditions, judged for the caster `w` (see the module docstring).
    def invalid_conditions(self, sp, w):
        uc = self.m.uc
        hooks = []

        def player_arg(uc, *a):
            uc.reg_write(UC_X86_REG_EAX, w & 0xFFFFFFFF)

        def player_read(uc, *a):
            v = signed(uc.reg_read(UC_X86_REG_EAX))
            uc.reg_write(UC_X86_REG_EAX, (w if v == 0 else 0 if v == w else v) & 0xFFFFFFFF)
        try:
            hooks += [self.hook(a, player_arg) for a in SIC_PLAYER_ARGS]
            hooks += [self.hook(a, player_read) for a in SIC_PLAYER_READS]
            hooks.append(self.hook(SIC_C1A[0], lambda uc, *a: uc.reg_write(UC_X86_REG_EIP,
                                                                          SIC_C1A[1])))
            hooks.append(self.hook(SIC_O1B_RESULT, lambda uc, *a: uc.reg_write(UC_X86_REG_EAX, 0)))
            return bool(self.call('@Uispell@SpellInvalidConditions', eax=sp) & 0xFF)
        finally:
            for h in hooks:
                self.drop_hook(h)

    def initialize_combat_spellcasting(self, sp, lesser_demon=False):
        jumps = [ICS_COST, ICS_COUNTERS] + ([DEMON_LORD_TEST] if lesser_demon else [])
        hooks = [self.hook(a, lambda uc, *x, to=to: uc.reg_write(UC_X86_REG_EIP, to))
                 for a, to in jumps]
        try:
            self.call('@Spells@InitializeCombatSpellcasting', eax=sp)
        finally:
            for h in hooks:
                self.drop_hook(h)

    @contextlib.contextmanager
    def city_stand(self, r, at, u):
        """The City position stand of request `r` (see the module docstring) at the instruction
        `at`, of unit `u` or, for None, of the unit the summon made."""
        if 'city_position' not in r:
            yield
            return
        position, walls = r['city_position'], bool(r['walls'])
        if position not in ('outside', 'wall', 'inner'):
            raise SystemExit(f'city_position {position!r}')

        def inside(x, y):
            return 6 <= x <= 9 and 10 <= y <= 13

        def of(x, y):
            edge = inside(x, y) and (x in (6, 9) or y in (10, 13))
            return (not inside(x, y) if position == 'outside'
                    else edge if position == 'wall' else inside(x, y) and not edge)

        def stand(uc, *a):
            m = self.m
            slot = self.maxunits() if u is None else u
            b = self.base(slot)
            if of(co.read_field(m, b, 'cox'), co.read_field(m, b, 'coy')):
                return
            held = {(co.read_field(m, self.base(i), 'cox'), co.read_field(m, self.base(i), 'coy'))
                    for i in range(1, self.maxunits() + 1)
                    if i != slot and co.read_field(m, self.base(i), 'incombat')}
            for y in range(1, COMBAT_SIDE + 1):
                for x in range(1, COMBAT_SIDE + 1):
                    if not (13 <= x + y <= 31 and abs(x - y) <= 9) or not of(x, y):
                        continue
                    if walls and x in (6, 9) and y in (10, 13):
                        continue
                    if (x, y) in held:
                        continue
                    co.write_fields(m, b, {'cox': x, 'coy': y}, co.UNIT_FIELDS, 'city position')
                    self.trace.append(f'CONVENTION slot {slot} stands on ({x}, {y}), its City '
                                      f'position {position}')
                    return
            raise SystemExit(f'City position {position} has no square')

        h = self.hook(at, stand)
        try:
            yield
        finally:
            self.drop_hook(h)

    def placement(self, sp, w):
        attacker, defender = signed(self.m.u32(self.g(co.P_ATTACKER))), signed(self.m.u32(self.g(co.P_DEFENDER)))
        for x in range(1, COMBAT_SIDE + 1):
            if (defender == w and x > 11) or (attacker == w and x < 13):
                continue
            for y in range(1, COMBAT_SIDE + 1):
                if not self.call('@Combat@Isvalidcombattile', eax=x, edx=y) & 0xFF:
                    continue
                if signed(self.call('@Spelltargeting@ValidCombatSpellTarget', eax=sp, edx=x, ecx=y)) < 0:
                    continue
                self.set_global(co.P_SPELL_TARGET_X, x)
                self.set_global(co.P_SPELL_TARGET_Y, y)
                return (x, y)
        return None

    # Requests ----------------------------------------------------------------------------------
    def request(self, k, r, slots, stage):
        if r.get('if_returned') and not (self.returned or self.converted):
            return
        if r.get('on_summoned'):
            if self.summoned is None:
                return
            slots = list(slots)
            slots[co.num(r['target'])] = self.summoned
        n = len(self.casts)
        try:
            if r.get('kind'):
                self.stated(k, r, slots, stage)
                return
            sp, name = self.spell(r['spell'])
            w = co.num(r['caster'])
            if stage == 'combat':
                self.set_global(co.P_CASTER, w)
            if not self.invalid_conditions(sp, w):
                self.casts.append({'spell': sp, 'name': name, 'stage': stage,
                                   'target': co.num(r['target']), 'admission': None,
                                   'refused': 'SpellInvalidConditions', 'draws': [],
                                   'undrawn': r.get('draws', []), 'target_base_writes': {}})
                return
            if stage == 'combat':
                b = self.base(slots[co.num(r['target'])])
                x, y = co.read_field(self.m, b, 'cox'), co.read_field(self.m, b, 'coy')
                self.set_global(co.P_SPELL_TARGET_X, x)
                self.set_global(co.P_SPELL_TARGET_Y, y)
                if sp == SP_CRACKS_CALL and self.m.i32(self.g(P_CRACKS_CALL_DESTROY_WALL)) > 0 \
                        and signed(self.call('@Combat@GetWallState', eax=x, edx=y)) == 1:
                    self.casts.append({'spell': sp, 'name': name, 'stage': stage,
                                       'target': co.num(r['target']), 'admission': None,
                                       'refused': 'intact wall segment', 'draws': [],
                                       'undrawn': r.get('draws', []), 'target_base_writes': {}})
                    return
            skip = None
            if stage == 'combat' and sp == SP_CRACKS_CALL:
                skip = (co.DEALCOMBATDAMAGE_CALL, self.cracks_call_damage_skipped)
            elif stage == 'combat' and sp == SP_ICE_BOLT and self.version == COM2:
                skip = (ICE_BOLT_DAMAGE[0], self.ice_bolt_damage_skipped)
            if skip:
                h = self.hook(*skip)
                try:
                    super().request(k, r, slots, stage)
                finally:
                    self.drop_hook(h)
            else:
                super().request(k, r, slots, stage)
            if r.get('combat_conversion') and len(self.casts) > n:
                cast = self.casts[n]
                if not cast.get('refused') and cast.get('target_base_writes'):
                    self.converted.add(slots[co.num(r['target'])])
        except SystemExit as err:
            if len(self.casts) == n or 'stated draws were not drawn' not in str(err):
                raise
            cast = self.casts[n]
            cast['undrawn'] = cast.pop('_draws')
            self.cast = None
        finally:
            if len(self.casts) > n:
                self.casts[n]['request'] = k

    def cracks_call_damage_skipped(self, uc, addr, size, user):
        """`SpellCracksCall.CAS`'s `DEALCOMBATDAMAGE` call, skipped (see the module docstring)."""
        self.trace.append(f'RULING SpellCracksCall.CAS: DEALCOMBATDAMAGE(unit '
                          f'{uc.reg_read(UC_X86_REG_EAX)}, ...) not executed')
        uc.reg_write(UC_X86_REG_ESP, uc.reg_read(UC_X86_REG_ESP) + co.DEALCOMBATDAMAGE_ARGS)
        uc.reg_write(UC_X86_REG_EIP, co.DEALCOMBATDAMAGE_NEXT)

    def ice_bolt_damage_skipped(self, uc, addr, size, user):
        """`ApplyDamageSpell(u, 13, 0)`'s `DamageSpell`, `AmplifiedDamage` and `Dealdamage`, skipped
        (see the module docstring)."""
        ebp = uc.reg_read(UC_X86_REG_EBP)
        if self.m.i32(ebp - 8) != SP_ICE_BOLT:
            return
        self.trace.append(f'RULING CoM2 Frozen: ApplyDamageSpell(unit {self.m.i32(ebp - 4)}, '
                          f'{SP_ICE_BOLT}, 0) $5C1983..$5C19EF not executed')
        uc.reg_write(UC_X86_REG_EIP, ICE_BOLT_DAMAGE[1])

    def stated(self, k, r, slots, stage):
        m, kind = self.m, r['kind']
        u = slots[co.num(r['target'])]
        cast = {'kind': kind, 'stage': stage, 'target': co.num(r['target']), 'refused': None,
                'target_base_writes': {}}
        self.casts.append(cast)
        before = co.read_record(m, self.base(u))
        if kind in ('undead_marker', 'animated_necromancy'):
            if kind == 'animated_necromancy' and co.read_field(m, self.units(u), 'ishero'):
                cast['refused'] = '$5B5A11 hero'
            else:
                flags = {ENC_UNDEAD: 1}
                if kind == 'animated_necromancy':
                    flags[ENC_ANIMATED] = 1
                co.write_fields(m, self.base(u), {'EnchantmentFlags': flags, 'deathimmunity': 1},
                                co.UNIT_FIELDS, kind)
                self.call('@Units@RecalculateUnit', eax=u)
        elif kind == 'animated_dead':
            c, b = self.units(u), self.base(u)
            refusal = ('$5BF2EC hero' if co.read_field(m, c, 'ishero')
                       else '$5BF31E combat summoned' if co.read_field(m, b, 'combatsummoned')
                       else '$5BF350 Undead' if co.read_field(m, c, 'EnchantmentFlags').get(ENC_UNDEAD)
                       else '$5BF3B0 Magic Immune' if co.read_field(m, c, 'magicimmunity') else None)
            if refusal:
                cast['refused'] = refusal
            else:
                co.write_fields(m, b, {'OverlandEnchantmentFlags': {ENC_ANIMATED: 1, ENC_UNDEAD: 1}},
                                co.UNIT_FIELDS, kind)
                self.call('@Units@RecalculateUnit', eax=u)
        elif kind == 'statement':
            self.statement(r, u, cast)
        elif kind == 'experience':
            self.experience(u, r['experience'])
        elif kind == 'obsolescence_rearmament':
            if m.read(ENDTURN_W, 2) != b'\x01W':
                raise SystemExit(f'${ENDTURN_W:X} holds no ShortString W')
            w = co.num(r['caster'])
            if w == 0:
                self.set_global(P_NOF_REPORTS, 0)
            self.call('@Scripts@SetScriptNumVar', eax=ENDTURN_W, edx=w, ecx=1)
            self.call('@Scripts@RunScript', eax=m.u32(self.g(P_OVERLAND_END_TURN)), edx=1)
        elif kind == 'summon':
            sp, w = co.num(r['spell']), co.num(r['caster'])
            self.set_global(co.P_CASTER, w)
            if not self.invalid_conditions(sp, w):
                cast['refused'] = 'SpellInvalidConditions'
            elif self.placement(sp, w) is None:
                cast['refused'] = 'no placement square'
            else:
                self.m.write(self.g(co.P_HAD_EFFECT), b'\0')
                with self.city_stand(r, SUMMON_PLACED, None):
                    self.initialize_combat_spellcasting(sp, bool(r.get('lesser_demon')))
                self.summoned = self.maxunits()
                cast['slot'] = self.summoned
        elif kind == 'return':
            sp, w = co.num(r['spell']), co.num(r['caster'])
            start = m.snapshot()
            b = self.base(u)
            if co.read_field(m, b, 'incombat') and not co.read_field(m, b, 'dead'):
                hp = signed(self.call('@Units@TotalHpLeft', eax=u))
                self.call('@Combat@Dealdamage', eax=u, edx=hp, ecx=0, stack=[0, 0])
                self.recalculate(True)
            self.set_global(co.P_CASTER, w)
            if not self.invalid_conditions(sp, w):
                cast['refused'] = 'SpellInvalidConditions'
            elif self.placement(sp, w) is None:
                cast['refused'] = 'no placement square'
            if cast['refused']:
                m.restore(start)
                return
            self.set_global(co.P_TARGET, u)
            with self.city_stand(r, RAISE_DEAD_PLACED if sp == SP_RAISE_DEAD
                                 else ANIMATE_DEAD_PLACED, u):
                self.initialize_combat_spellcasting(sp)
            self.returned.add(u)
        else:
            raise SystemExit(f'request {k}: no stated kind {kind!r}')
        after = co.read_record(m, self.base(u))
        cast['target_base_writes'] = {f: [before[f], after[f]] for f in before if before[f] != after[f]}

    def statement(self, r, u, cast):
        """A Warlord statement (see the module docstring): refused at the first test that skips the
        unit, else its stores and `RecalculateUnits(True, -1, -1, -1)`."""
        m, b, c = self.m, self.base(u), self.units(u)
        calc = lambda name: co.read_field(m, c, name)
        which = r['statement']
        refusal = None
        stores = {}
        if not co.read_field(m, b, 'incombat'):
            refusal = 'not in combat'
        elif which == 'frozen':
            refusal = ('Cold Immune' if calc('coldimmunity') else 'Non-Corporeal'
                       if calc('noncorporeal') else 'Immolation'
                       if calc('EnchantmentFlags').get(ENC_IMMOLATION) else None)
            stores = {'EnchantmentFlags': {ENC_FROZEN: 1}}
        else:
            raise SystemExit(f'statement {which!r} is not one of the instrument\'s')
        if refusal:
            cast['refused'] = refusal
            return
        co.write_fields(m, b, stores, co.UNIT_FIELDS, f'statement {which}')
        self.recalculate(True)

    # Step 12b ----------------------------------------------------------------------------------
    def click_records(self, units, slots):
        stated = self.spec.get('summoned_click_record')
        if stated and self.summoned is None:
            raise SystemExit('"summoned_click_record" states a unit no summon made')
        if stated:
            super().click_records(list(units) + [{'click_record': stated}],
                                  list(slots) + [self.summoned])
        else:
            super().click_records(units, slots)
        targets = [(slot, u['damage']) for u, slot in zip(units, slots) if 'damage' in u]
        if self.summoned is not None and 'summoned_damage' in self.spec:
            targets.append((self.summoned, self.spec['summoned_damage']))
        dealt = False
        for slot, damage in targets:
            b = self.base(slot)
            held = {f: co.read_field(self.m, b, f) for f in DEAD_FIELDS}
            if held['Totaldamage'] > damage:
                if slot not in self.returned:
                    raise SystemExit(f'slot {slot} holds damage {held} before the click, above its '
                                     f'stated damage {damage}, and no return left it')
                self.call('@Combat@Combatheal', eax=slot, edx=held['Totaldamage'] - damage, ecx=0,
                          stack=[1])
                dealt = True
                continue
            damage -= held['Totaldamage']
            if damage <= 0:
                continue
            if not co.read_field(self.m, b, 'incombat'):
                self.trace.append(f'slot {slot}: not in combat, no damage dealt')
                continue
            self.call('@Combat@Dealdamage', eax=slot, edx=damage, ecx=0, stack=[0, 0])
            dealt = True
        if dealt:
            self.recalculate(True)


def run(spec, start, version):
    try:
        m, snap = co.start_for(spec, version, start)
    except SystemExit as err:
        return {'protocol': [], 'casts': [], 'error': f'SystemExit: {err}'}
    m.restore(snap)
    try:
        o = PreparationOracle(m, version)
    except SystemExit as err:
        return {'protocol': [], 'casts': [], 'error': f'SystemExit: {err}'}
    slot0 = co.CITY_SLOT
    try:
        slots = o.run(spec)
    except (caster_machine.Halt, SystemExit) as err:
        return {'protocol': o.trace, 'casts': o.casts, 'error': f'{type(err).__name__}: {err}'}
    finally:
        co.CITY_SLOT = slot0
        o.unhook()
        for h in list(o.hooks):
            o.drop_hook(h)
        for c in o.casts:
            c.pop('_draws', None)
        table = m.win.ini['units.ini']
        for row, section in o.saved_sections.items():
            if section is None:
                table.pop(row, None)
            else:
                table[row] = section
    units = [{'slot': slot, 'calculated': co.read_record(m, o.units(slot)),
              'base': co.read_record(m, o.base(slot))} for slot in slots]
    return {'protocol': o.trace, 'casts': o.casts, 'units': units}


# A batch's specs are independent: each run restores the started machine's snapshot and undoes its
# `UNITS.INI` sections and city slot. So a batch runs on up to --jobs worker processes, each with
# its own started machine, and each result is cached, one file per key, outside the repository:
# --cache DIR, else $CASTER_PREPARATION_ORACLE_CACHE, else ~/.cache/caster-preparation-oracle;
# --no-cache neither reads nor writes it. The key is the sha256 of the spec, the version and
# `caster_oracle.fingerprint(version)`. A result with an error is not cached.
_worker = None


def _start_worker(version):
    global _worker
    _worker = (co.machine(version), version)


def _run_one(spec):
    return run(spec, *_worker)


def cache_dir(arg):
    return arg or os.environ.get('CASTER_PREPARATION_ORACLE_CACHE') or os.path.join(
        os.path.expanduser('~'), '.cache', 'caster-preparation-oracle')


def run_batch(batch, version, jobs, directory):
    results = [None] * len(batch)
    paths = [None] * len(batch)
    if directory:
        fp = co.fingerprint(version)
        for k, one in enumerate(batch):
            key = hashlib.sha256(json.dumps([one, version, fp], sort_keys=True).encode())
            paths[k] = os.path.join(directory, key.hexdigest() + '.json')
            if os.path.exists(paths[k]):
                results[k] = json.load(open(paths[k]))
    todo = [k for k, r in enumerate(results) if r is None]
    if len(todo) > 1 and jobs > 1:
        pool = Workers(min(jobs, len(todo)), _start_worker, (version,))
        try:
            outs = list(pool.map(_run_one, [batch[k] for k in todo]))
        finally:
            pool.close()
    else:
        start = co.machine(version) if todo else None
        outs = [run(batch[k], start, version) for k in todo]
    for k, res in zip(todo, outs):
        results[k] = res
        if paths[k] and 'error' not in res:
            os.makedirs(directory, exist_ok=True)
            tmp = f'{paths[k]}.{os.getpid()}.tmp'
            with open(tmp, 'w') as f:
                json.dump(res, f)
            os.replace(tmp, paths[k])
    return results


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('spec', nargs='?', default='-')
    ap.add_argument('--version', default=COM2, choices=co.VERSIONS)
    ap.add_argument('--jobs', type=int, default=os.cpu_count())
    ap.add_argument('--cache', help='the cache directory (the comment above)')
    ap.add_argument('--no-cache', action='store_true')
    a = ap.parse_args()
    spec = json.load(sys.stdin if a.spec == '-' else open(a.spec))
    batch = spec if isinstance(spec, list) else [spec]
    results = run_batch(batch, a.version, a.jobs, None if a.no_cache else cache_dir(a.cache))
    print(json.dumps(results if isinstance(spec, list) else results[0]))


if __name__ == '__main__':
    main()
