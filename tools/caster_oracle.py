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
  3. CONVENTION map: the map is the zeroed one startup leaves, every tile `LandType` 0, ocean
     (`SharedConstants.pas` `LTOCean`), on which `@Game@Checkfordrowning` ($5F298C, run by
     `SpellEffect`) drowns a unit. Each stated tile's `LandType`, and `LTGrassland` (4) on every
     unit's tile, the city's tile and the combat tile that no tile states, is written where
     `@Map@IsNonlandTile` ($5DAAF8) reads it: `[$709188] + $13D6400 + plane*$249F00 + x*$2EE0 +
     y*$3C`, `GameDataType.Map[plane, x, y].LandType`. The plane sizes `PlaneSizeX`/`PlaneSizeY`
     read 0 after startup and are not stated, so `ValidCoords` refuses every tile.
  3a. With `city`, the city in slot 1, stated as `F827.evidence.md` (*What a harness must state for
     a city*) says: CONVENTION `MaxCities` := 1, as `@Game@Settlewith` increments it ($5F04AE);
     `@City@EmptyCitySlot(1)` ($534628), the game's empty record (every enchantment -1, buildings
     `1..Maxbuildings` 0); CONVENTION the stated `plane`, `x`, `y`, `Owner`, `Race` and `Buildings`
     are written to the record (`Settlewith` writes the first five, $5F0517..$5F0702; a building is
     present at 1, absent at 0, walls `BCityWalls` 37); `@Castercore@SetCityEnchantmentOwner(1,
     ce, owner)` ($643384) for each stated enchantment, the owning player (`>= 0`) where -1 is
     absent; then `@City@ResetAllCityData` ($536FF0) and `@Map@RefreshCityNodeLairStatus`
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
  8. With `combat`, CONVENTION combat entry, which `TASKS.md` F459 has not reconstructed:
     combat X, Y and plane are written as `@Preparecombat@Movetocombat` writes them
     ($59457B..$594597); the attacker and defender players are written to `[$7092AC]^` and
     `[$70A22C]^` (`F250.2.combat.reconstruction.md`); `@Vars@CombatCity` (`[$709F14]^`) :=
     `@Map@cityontile(plane, x, y)` ($5D8F20) on the combat tile, `CombatInitialize`'s store
     ($594DB9..$594DDB) and the only write of it; with `CombatCity > 0`, `CombatInitialize`'s two
     city-gated stores into the combat state `[$70969C]^` ($594DE2..$594E8B): city enchantment 27
     present (`> -1`) writes dword +$10 := 70, and city enchantment 7 present writes dwords +$28,
     +$38, +$30, +$2C := 2, in that order (its clear of that state before them, $594D52..$594DB7,
     clears what startup already left zero); every unit's `BaseUnits.incombat` is 1 and
     its combat square `cox`, `coy` is its stated `square`, default (11 + unit index, 11), squares
     `@Combat@Isvalidcombattile` ($5B15C0: 13 <= x + y <= 31, |x - y| <= 9) admits; each side's
     stated combat enchantments are written to the combat state `[$70969C]^`, side s
     (`CGDefender` 1, `CGAttacker` 2) element k at `+ s*$190 - $190 + (k-1)*4`
     (`Units.RecalculateUnits.pas`, `inferred_CombatStateT`), after the city-gated stores. The
     game's own combat initialization, `@Preparecombat@CombatInitialize` ($594D4C), is not run as
     a whole: on this
     state it leaves CoM2's target off its square and halts Warlord in a script error. Then
     `RecalculateUnits(True, -1, -1, -1)`, the call `CombatSpellEffect`'s tail makes ($5CBBDC).
     Then the EnterCombat script, which is `CombatInitialize`'s last call, after its own
     `RecalculateUnits(True, -1, -1, -1)` ($594F9C): `@Scripts@RunScript([$70A260]^, True)`
     ($594FCF..$594FD8; `[$70A260]^` is the name `GameInitialize` reads from `MODDING.INI`'s
     `EnterCombat` key, $6352D6..$6352FA). `CombatInitialize` exports no script variable to it.
     CoM2's `EnterCombat.CAS` is comment-only. Before it, CONVENTION the map's unit tables are
     current, as the game keeps them: `@Map@RefreshUnitsOnMapStatus(True)` ($5D8FB0, which the
     game calls after loading a game and at the end of each turn) rebuilds the tile unit lists
     the script's `NOFUNITSONTILE` and `UNITONTILE` read, and writes each unit's `otherplanex`
     and `otherplaney`. CONVENTION, CLAUDE.md's Ruling that the battle is tactical combat: the
     script's own test of it, Warlord `EnterCombat.CAS`:27 `IF (SCORINGOPTION(SStrategicCombat)=0)
     %AND ( (A=0) %OR (D=0) )`, is taken as true. The condition is evaluated as written
     (`@Scripts@EvaluateBoolean` $58347C, the `IF` handler's) and its result replaced by 1 on
     return; the script's other reads of `A`, `D` and the scoring options are untouched, and
     every later test of tactical combat reads the `TACTICALCOMBAT` switch the script raises. A
     script with no such test runs unchanged; a test found other than once halts. Then
     CONVENTION `RecalculateUnits(True, -1, -1, -1)`, so that the records reflect the script:
     where the game next recalculates before a click is not reconstructed (F459). No round is
     run after entry, so the scripts read the first turn as `EnterCombat.CAS` leaves it
     (`COMBATTURN` 0, `COMBATACTIVESIDE` 1 under the Ruling); `CombatEndTurn.CAS` is not run.
     The units the script's per-unit loop visits are those on the combat tile's overland stack.
     The combat tile defaults to the first unit's overland tile.
  9. Combat requests, each: `TargetIndex` (`[$70802C]^`) is the target and the casting player
     `[$7084BC]^` the caster wizard (`@Spells@MainCaster` $5C328C returns it when nonnegative);
     CONVENTION `SpellHadEffect^` is cleared, as `@Spells@InitializeCombatSpellcasting` does at
     $5CC4BB, whose remainder (cost, skill) is not run; without the clear `CombatSpellEffect`
     returns at once ($5C9AE1); the admission is `@Spelltargeting@ValidCombatSpellTarget(sp,
     cox, coy)` ($53C754) on the target's square, and a result other than `SPTValid` refuses the
     cast; an admitted cast runs `@Spells@CombatSpellEffect(sp)` ($5C9AAC), whose tail runs the
     combat spell script and `RecalculateUnits(True, -1, -1, -1)` itself.
  10. The records are read.

Draws. Every `@System@Random` ($40495C) call during a request is answered by the instrument;
`RandSeed` does not advance. A draw whose caller is `@Units@ResistanceRoll` ($595CEC, which
returns `max(Random(10) + 1 - resistance, 0)`, `CoM2 binary - resolution helpers.md`) is answered
with its top face, `range - 1`: CONVENTION, the modern counterpart of the DOS Ruling that a curse
landed; whether any face lands is still the routine's own arithmetic. Every other draw takes the
request's next `draws` value, and a draw with none left halts, naming its caller. A draw outside
a request halts. Warlord's `EnterCombat.CAS` draws none. `UnitCalc.CAS`'s first-turn combat-map
blocks (:712..:990) draw `RND` when a terrain switch the script raises from its
`GETTERRAIN`/`CLIMATE` reads is set (a hill, volcano, chaos node, river, wet, frozen or corrupted
combat tile); a run that reaches one halts. `GETTERRAIN` does not read the `LandType` step 3
writes (a stated hill tile's `T=LTHill` test is false), so no stated map raises them.

A halted run (a Delphi range or overflow error, an unimplemented import, an unanswered draw)
reports its message and the call chain instead of records.

Usage:
    python tools/caster_oracle.py --version com2_1.05.11|com2_warlord_1.5.12.9 spec.json|- [--all-fields]

A JSON list of specs runs as a batch; each spec starts from the same post-startup machine.

Spec (JSON; integers may be "0x.." strings; enchantment, retort and spell ids are the
executable's, which are the INI and MASTER.CAS numbers):
    {"wizards": {"0": {"retorts": {"4": 1}, "global_enchantments": {"30": 1},
                       "fields": {"Mana": 100}}},
     "tiles": [{"plane": 1, "x": 10, "y": 10, "land_type": 4}],
     "city": {"owner": 1, "race": 0, "plane": 1, "x": 10, "y": 10,
              "buildings": {"37": 1}, "enchantments": {"9": 1}},
     "units": [{"type": 150 | "Spearmen", "owner": 0, "plane": 1, "x": 10, "y": 10,
                "record": {"experience": 120, "level": 3, "OverlandEnchantmentFlags": {"40": 1}},
                "square": [3, 4]}],
     "combat": {"attacker": 0, "defender": 1, "plane": 1, "x": 10, "y": 10,
                "enchantments": {"attacker": {"8": 1}, "defender": {}}},
     "requests": [{"spell": 126 | "Holy Armor", "target": 0, "caster": 0,
                   "stage": "overland" | "combat", "draws": [2]}]}
A unit index is its position in "units"; its slot is reported. A type name must name one
`UNITS.INI` template only (several races share names such as Shaman). A record field names a
`caster_record_layout.UNITT` field; an array field takes {1-based index: value}. The city's
"owner" and "race" are required; its tile defaults to the combat tile, else to the first unit's;
"buildings" maps a building id (1..Maxbuildings) to its state, "enchantments" a city enchantment
id (1..100) to its owning player.

Output: {"version", "protocol": [steps], "casts": [{"spell", "name", "stage", "target",
"admission", "refused", "draws", "target_base_writes"}], "units": [{"slot", "calculated": {...},
"base": {...}}], "city"}. "city", with a stated city, is its record after the run (`Buildings`
nonzero, `Enchantments` above -1) and, with `combat`, `CombatCity` and the returns of
`@Combat@HasWall` ($5B40AC) and `@Combat@HasWallOfFire` ($5B403C), which read the combat tile's
city. "admission" is the admission routine's return and "refused" its `SPT` name. An admitted
cast can still write nothing (`CombatSpellEffect`'s own immunity gates, $5C9B3B..), which
"target_base_writes", the target's `BaseUnits` fields the cast changed as [before, after], shows.
A record shows every field that is not a PLACEHOLDER; an array shows its nonzero elements.
Without --all-fields, "base" shows only the fields that differ from "calculated".

Requires: pip install unicorn pefile capstone (measured with unicorn 2.1.4).
"""
import argparse
import json
import os
import re
import struct
import sys

from unicorn.x86_const import UC_X86_REG_EAX, UC_X86_REG_ESP, UC_X86_REG_EIP

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import caster_machine  # noqa: E402
import caster_record_layout as layout  # noqa: E402

VERSIONS = sorted(caster_machine.FILE_SETS)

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
# `CombatInitialize`'s stores into the combat state `[$70969C]^` when `Cities[CombatCity]
# .Enchantments[ce] > -1`: (ce, ((dword offset, value), ...)) in code order ($594DE2..$594E8B).
CITY_COMBAT_STORES = ((27, ((0x10, 70),)),
                      (7, ((0x28, 2), (0x38, 2), (0x30, 2), (0x2C, 2))))

SPT_VALID = 0
PLANES = (1, 2)                # `@Map@ValidCoords` $5DAD10
MAP_SIDE = 200                 # `Map`, `CityOn`: [1..2, 1..200, 1..200] (`F827.evidence.md`)
DEFAULT_TILE = (1, 10, 10)     # plane, x, y
MAP = 0x13D6400                # LandType of tile (plane, x, y) at + plane*MAP_PLANE + x*MAP_X + y*MAP_Y
MAP_PLANE, MAP_X, MAP_Y = 0x249F00, 0x2EE0, 0x3C
LT_GRASSLAND = 4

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
# Warlord `EnterCombat.CAS`:27, the script's test of whether the battle is tactical.
TACTICAL_TEST = b'(SCORINGOPTION(SStrategicCombat)=0) %AND ( (A=0) %OR (D=0) ) THEN'

UNIT_FIELDS = {n: (o, s, c) for n, o, s, c in layout.flatten(layout.UNITT)}
WIZARD_FIELDS = {n: (o, s, c) for n, o, s, c in layout.wizard_flat()}
CITY_FIELDS = {n: (o, s, c) for n, o, s, c in layout.flatten(layout.CITYT)}


def num(v):
    return int(v, 0) if isinstance(v, str) else int(v)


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
    def __init__(self, m):
        self.m = m
        self.gd = m.u32(GD)
        self.trace = []
        self.cast = None
        self.casts = []
        self.entering = False
        rr_va, _fo, rr_len, _mod = m.sym.procs['@Units@ResistanceRoll']
        self.resistance_roll = (rr_va, rr_va + rr_len)
        self.random_hook = m.hook_code(m.sym.addr('@System@Random'), self.random)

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

    def call(self, name, **kw):
        def signed(v):
            return [signed(x) for x in v] if isinstance(v, list) else \
                struct.unpack('<i', struct.pack('<I', v & 0xFFFFFFFF))[0]
        self.trace.append(name if not kw else '%s(%s)' % (name, ', '.join(
            '%s=%s' % (k, signed(v)) for k, v in kw.items())))
        return self.m.call(name, **kw)

    # draws
    def random(self, uc, addr, size, user):
        m = self.m
        esp = uc.reg_read(UC_X86_REG_ESP)
        ret = m.u32(esp)
        rng = uc.reg_read(UC_X86_REG_EAX)
        site = m.sym.name(ret)
        cast = self.cast
        if cast is None:
            m.halt = f'Random({rng}) outside a request, called from {site}' + (
                ' while EnterCombat runs' if self.entering else '')
            uc.emu_stop()
            return
        if self.resistance_roll[0] <= ret < self.resistance_roll[1]:
            value = rng - 1
        elif cast['_draws']:
            value = cast['_draws'].pop(0)
            if not 0 <= value < rng:
                m.halt = f'stated draw {value} is outside Random({rng}) at {site}'
                uc.emu_stop()
                return
        else:
            m.halt = f'Random({rng}) at {site}: the request states no draw for it'
            uc.emu_stop()
            return
        cast['draws'].append(f'Random({rng})={value}<-{site}')
        uc.reg_write(UC_X86_REG_EAX, value)
        uc.reg_write(UC_X86_REG_ESP, esp + 4)
        uc.reg_write(UC_X86_REG_EIP, ret)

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

    def make_units(self, units):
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

    def enter_combat(self, c, units, slots):
        for p, key in ((P_COMBAT_X, 'x'), (P_COMBAT_Y, 'y'), (P_COMBAT_PLANE, 'plane')):
            self.set_global(p, num(c[key]))
        self.set_global(P_ATTACKER, num(c['attacker']))
        self.set_global(P_DEFENDER, num(c['defender']))
        self.combat_city(c)
        for k, (u, slot) in enumerate(zip(units, slots)):
            sq = u.get('square', [11 + k, 11])
            write_fields(self.m, self.base(slot), {'incombat': 1, 'cox': num(sq[0]), 'coy': num(sq[1])},
                         UNIT_FIELDS, f'unit {k}')
        self.combat_state(c.get('enchantments'))
        self.trace.append('CONVENTION combat entry: combat tile, players, CombatCity, incombat, '
                          'squares, combat enchantments')
        self.recalculate(True)
        self.call('@Map@RefreshUnitsOnMapStatus', eax=1)
        self.enter_combat_script()
        self.recalculate(True)

    def city_base(self):
        return self.gd + CITIES + CITY_SLOT * CITY_STRIDE

    def city(self, c):
        """The city of step 3a, in slot `CITY_SLOT`."""
        m = self.m
        for key in ('owner', 'race'):
            if key not in c:
                raise SystemExit(f'city: "{key}" is not stated')
        unknown = set(c) - {'owner', 'race', 'plane', 'x', 'y', 'buildings', 'enchantments'}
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
        self.call('@City@ResetAllCityData')
        self.call('@Map@RefreshCityNodeLairStatus')

    def combat_city(self, c):
        """`CombatInitialize`'s `CombatCity` store and its city-gated stores (step 8)."""
        cc = struct.unpack('<i', struct.pack('<I', self.call(
            '@Map@cityontile', eax=num(c['plane']), edx=num(c['x']), ecx=num(c['y']))))[0]
        self.set_global(P_COMBAT_CITY, cc)
        if cc <= 0:
            return
        state = self.g(P_COMBAT_STATE)
        ench = self.gd + CITIES + cc * CITY_STRIDE + CITY_FIELDS['Enchantments'][0]
        for ce, stores in CITY_COMBAT_STORES:
            if struct.unpack('<b', self.m.read(ench + ce - 1, 1))[0] > -1:
                for off, v in stores:
                    self.m.w32(state + off, v)
                self.trace.append(f'CONVENTION CombatInitialize: city enchantment {ce} present, '
                                  'combat state ' + ', '.join(f'+${o:X}:={v}' for o, v in stores))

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

    def enter_combat_script(self):
        """`RunScript([$70A260]^, True)`, as `CombatInitialize` ends ($594FCF..$594FD8), with the
        tactical-combat test taken as true (the module docstring, step 8)."""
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
            self.call('@Scripts@RunScript', eax=name, edx=1)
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
        for t in spec.get('tiles', []):
            stated[(num(t['plane']), num(t['x']), num(t['y']))] = num(t['land_type'])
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

    def run(self, spec):
        self.wizards(spec.get('wizards'))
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
        if spec.get('combat'):
            self.enter_combat(spec['combat'], units, slots)
            for k, r in enumerate(requests):
                if r['stage'] == 'combat':
                    self.request(k, r, slots, 'combat')
        else:
            self.recalculate(False)
        return slots


SPT_NAMES = {}


def machine(version):
    """The post-startup machine of `version` and its snapshot, from which each spec starts."""
    m, _cached = caster_machine.boot_cached(version)
    if not SPT_NAMES:
        for name, v in m.sym.consts.items():
            if name.startswith('@Sharedconstants@SPT'):
                SPT_NAMES[struct.unpack('<i', struct.pack('<I', v))[0]] = name.split('@')[-1]
    return m, m.snapshot()


def run(spec, version, all_fields=False, start=None):
    """One spec's result; `start` is `machine(version)`, restored first."""
    m, snap = start or machine(version)
    m.restore(snap)
    o = Oracle(m)
    try:
        slots = o.run(spec)
    except (caster_machine.Halt, SystemExit) as err:
        return {'version': version, 'protocol': o.trace, 'casts': o.casts,
                'error': f'{type(err).__name__}: {err}'}
    finally:
        m.uc.hook_del(o.random_hook)
        for c in o.casts:
            c.pop('_draws', None)
    out = []
    for slot in slots:
        calc = read_record(m, o.units(slot))
        base = read_record(m, o.base(slot))
        if not all_fields:
            base = {k: v for k, v in base.items() if v != calc[k]}
        out.append({'slot': slot, 'calculated': calc, 'base': base})
    result = {'version': version, 'protocol': o.trace, 'casts': o.casts, 'units': out}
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
