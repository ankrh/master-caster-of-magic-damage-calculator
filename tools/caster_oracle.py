# INSTRUMENT: unit records of a modern version (CoM2 1.05.11, Warlord 1.5.12.9) computed by Caster.exe itself under CPU emulation, after stated units, wizards, combat globals and spell requests. Read by whoever checks a modern port's stats or request outcomes against the game.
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

Protocol (`run`), each step the game's own routine unless marked CONVENTION:
  1. The machine after startup (`caster_machine.boot_cached`).
  2. CONVENTION wizards: each stated wizard's `Retorts[k]`, `GlobalEnchantments[k]` and any other
     `WizardT` field are written into its record. Nothing else of a wizard is stated.
  3. CONVENTION map: the map is the zeroed one startup leaves, every tile `LandType` 0, ocean
     (`SharedConstants.pas` `LTOCean`), on which `@Game@Checkfordrowning` ($5F298C, run by
     `SpellEffect`) drowns a unit. Each stated tile's `LandType`, and `LTGrassland` (4) on every
     unit's tile and the combat tile that no tile states, is written where `@Map@IsNonlandTile`
     ($5DAAF8) reads it: `[$709188] + $13D6400 + plane*$249F00 + x*$2EE0 + y*$3C`.
  4. Units, in spec order: `@Units@NewUnit(t, owner, plane, x, y)` ($596848; parameters
     `F273.1e.reconstruction.md`, *NewUnit entry*) copies template `t` of the `UNITS.INI` table
     `[$70A1C0]` into the next `BaseUnits` slot. CONVENTION: a unit without `type` takes the next
     slot, zeroed, as `NewUnit` counts it ($59685F). Then the unit's stated `record` fields are
     written to its `BaseUnits` record. CONVENTION: a unit's overland tile defaults to plane 0,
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
     `[$70A22C]^` (`F250.2.combat.reconstruction.md`); every unit's `BaseUnits.incombat` is 1 and
     its combat square `cox`, `coy` is its stated `square`, default (11 + unit index, 11), squares
     `@Combat@Isvalidcombattile` ($5B15C0: 13 <= x + y <= 31, |x - y| <= 9) admits; each side's
     stated combat enchantments are written to the combat state `[$70969C]^`, side s
     (`CGDefender` 1, `CGAttacker` 2) element k at `+ s*$190 - $190 + (k-1)*4`
     (`Units.RecalculateUnits.pas`, `inferred_CombatStateT`). The game's own combat
     initialization, `@Preparecombat@CombatInitialize` ($594D4C), is not run: on this state it
     leaves CoM2's target off its square and halts Warlord in a script error. Then
     `RecalculateUnits(True, -1, -1, -1)`, the call `CombatSpellEffect`'s tail makes ($5CBBDC).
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
a request halts.

A halted run (a Delphi range or overflow error, an unimplemented import, an unanswered draw)
reports its message and the call chain instead of records.

Usage:
    python tools/caster_oracle.py --version com2_1.05.11|com2_warlord_1.5.12.9 spec.json|- [--all-fields]

A JSON list of specs runs as a batch; each spec starts from the same post-startup machine.

Spec (JSON; integers may be "0x.." strings; enchantment, retort and spell ids are the
executable's, which are the INI and MASTER.CAS numbers):
    {"wizards": {"0": {"retorts": {"4": 1}, "global_enchantments": {"30": 1},
                       "fields": {"Mana": 100}}},
     "tiles": [{"plane": 0, "x": 10, "y": 10, "land_type": 4}],
     "units": [{"type": 150 | "Spearmen", "owner": 0, "plane": 0, "x": 10, "y": 10,
                "record": {"experience": 120, "level": 3, "OverlandEnchantmentFlags": {"40": 1}},
                "square": [3, 4]}],
     "combat": {"attacker": 0, "defender": 1, "plane": 0, "x": 10, "y": 10,
                "enchantments": {"attacker": {"8": 1}, "defender": {}}},
     "requests": [{"spell": 126 | "Holy Armor", "target": 0, "caster": 0,
                   "stage": "overland" | "combat", "draws": [2]}]}
A unit index is its position in "units"; its slot is reported. A type name must name one
`UNITS.INI` template only (several races share names such as Shaman). A record field names a
`caster_record_layout.UNITT` field; an array field takes {1-based index: value}.

Output: {"version", "protocol": [steps], "casts": [{"spell", "name", "stage", "target",
"admission", "refused", "draws", "target_base_writes"}], "units": [{"slot", "calculated": {...},
"base": {...}}]}. "admission" is the admission routine's return and "refused" its `SPT` name. An
admitted cast can still write nothing (`CombatSpellEffect`'s own immunity gates, $5C9B3B..), which
"target_base_writes", the target's `BaseUnits` fields the cast changed as [before, after], shows.
A record shows every field that is not a PLACEHOLDER; an array shows its nonzero elements.
Without --all-fields, "base" shows only the fields that differ from "calculated".

Requires: pip install unicorn pefile capstone (measured with unicorn 2.1.4).
"""
import argparse
import json
import os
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
SIDE_STRIDE = 0x190
SIDES = {'defender': 1, 'attacker': 2}
COMBAT_ENCHANTMENTS = 100

SPT_VALID = 0
DEFAULT_TILE = (0, 10, 10)     # plane, x, y
MAP = 0x13D6400                # LandType of tile (plane, x, y) at + plane*MAP_PLANE + x*MAP_X + y*MAP_Y
MAP_PLANE, MAP_X, MAP_Y = 0x249F00, 0x2EE0, 0x3C
LT_GRASSLAND = 4

UNIT_FIELDS = {n: (o, s, c) for n, o, s, c in layout.flatten(layout.UNITT)}
WIZARD_FIELDS = {n: (o, s, c) for n, o, s, c in layout.wizard_flat()}


def num(v):
    return int(v, 0) if isinstance(v, str) else int(v)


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
            m.halt = f'Random({rng}) outside a request, called from {site}'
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
        for k, (u, slot) in enumerate(zip(units, slots)):
            sq = u.get('square', [11 + k, 11])
            write_fields(self.m, self.base(slot), {'incombat': 1, 'cox': num(sq[0]), 'coy': num(sq[1])},
                         UNIT_FIELDS, f'unit {k}')
        self.combat_state(c.get('enchantments'))
        self.trace.append('CONVENTION combat entry: combat tile, players, incombat, squares, '
                          'combat enchantments')
        self.recalculate(True)

    def tile(self, plane, x, y):
        return self.gd + MAP + plane * MAP_PLANE + x * MAP_X + y * MAP_Y

    def map(self, spec, units):
        stated = {}
        for t in spec.get('tiles', []):
            stated[(num(t['plane']), num(t['x']), num(t['y']))] = num(t['land_type'])
        tiles = [(num(u.get('plane', DEFAULT_TILE[0])), num(u.get('x', DEFAULT_TILE[1])),
                  num(u.get('y', DEFAULT_TILE[2]))) for u in units]
        c = spec.get('combat')
        if c:
            first = tiles[0] if tiles else DEFAULT_TILE
            for key, k in (('plane', 0), ('x', 1), ('y', 2)):
                c.setdefault(key, first[k])
            tiles.append((num(c['plane']), num(c['x']), num(c['y'])))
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
        if spec.get('combat'):
            spec['combat'] = dict(spec['combat'])
        self.map(spec, units)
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
    return {'version': version, 'protocol': o.trace, 'casts': o.casts, 'units': out}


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
